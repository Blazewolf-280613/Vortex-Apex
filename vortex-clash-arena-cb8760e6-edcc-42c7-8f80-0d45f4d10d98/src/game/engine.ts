import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EventEmitter } from 'eventemitter3';

import {
  BOT_PALETTES,
  BOUNTY_GEM_REWARD,
  MELEE_SKINS,
  MELEE_WEAPONS,
  SPELLS,
  WEAPONS,
  WEAPON_SKINS,
  generateMatchBotNames,
  getAbilityById,
  getClanUpgradeBonuses,
  getEffectiveArmorStats,
  getEffectivePetMultipliers,
  getEffectiveWeaponSkinForWeapon,
  getEnchantmentById,
  getEvoGunLevel,
  getEvoGunStats,
  getEvoSkinLevel,
  getMapById,
  getMeleeSkinById,
  getMeleeWeaponById,
  getPetById,
  getPetSkinById,
  getPlayerLevelInfo,
  getRankDifficultyScale,
  getRankLabel,
  getServerCountryById,
  getSkinById,
  getSpellById,
  getTrailById,
  getWeaponById,
  getWeaponSkinById,
  rollBossRaidLoot,
  getBossRaidSchedule,
} from '../data/catalog';
import type { AudioManager } from '../audio';
import { isPermanentOwner, isPlayerTop10Global, reportAntiCheatCheck, reportAntiCheatFlag, setTouchControls } from '../platform';
import type {
  AbilityId,
  AccessoryId,
  ArmorEnchantmentId,
  BotDifficulty,
  EmoteId,
  EspTargetInfo,
  GameStateSnapshot,
  GraphicsQuality,
  HairHelmetId,
  HudSnapshot,
  KillCamInfo,
  MapId,
  MatchSummary,
  MeleeWeaponId,
  OutfitType,
  PantsType,
  PetArchetype,
  PlayerCustomization,
  RoomConfig,
  SaveData,
  ScreenState,
  ShoeType,
  SpellId,
  TrailDef,
  WeaponDef,
  WeaponEnchantmentId,
  WeaponId,
} from '../types';
import { ARENA_RADIUS, ArenaWorld, type CoverBarrier, getTowerFloorTheme } from './arena';
import {
  type Afterimage,
  type ArmorPlatePickup,
  type BeamVisual,
  type Combatant,
  type DebrisParticle,
  type FirstPersonViewmodel,
  type GravityTrap,
  type GrenadeEntity,
  type GunfirePing,
  type HealPack,
  type PetCompanion,
  type Projectile,
  type ShockwaveRing,
  type SupplyDrop,
  type WeaponInspectState,
  animateCombatant,
  animatePet,
  animateWeaponViewmodelFx,
  applyCustomizationToRig,
  buildHeldWeaponMesh,
  createArmorPlateMesh,
  createCombatant,
  createFirstPersonViewmodel,
  createPetCompanion,
  createWeaponInspectState,
  stepWeaponInspect,
  updateFirstPersonViewmodelAppearance,
  updatePetColors,
} from './entities';
import { applyCelStyle, getOutlineMaterial, getToonGradientMap } from './toon';

interface EvoCombatVfx {
  kind: 'kill_pillar' | 'death_implosion';
  x: number;
  y: number;
  z: number;
  life: number;
  maxLife: number;
  evoLevel: number;
  primaryColor: number;
  secondaryColor: number;
  group: THREE.Group;
  disposables: Array<THREE.BufferGeometry | THREE.Material>;
  pillar?: THREE.Mesh;
  coreBeam?: THREE.Mesh;
  pillarHeight?: number;
  ascendRings?: THREE.Mesh[];
  collapseRings?: THREE.Mesh[];
  singularityCore?: THREE.Mesh;
  innerVoid?: THREE.Mesh;
  motes?: Array<{ mesh: THREE.Mesh; dir: THREE.Vector3; radius: number; speed: number; angle: number }>;
  dissipationTriggered?: boolean;
}

export interface EngineEvents {
  hud: (snapshot: HudSnapshot) => void;
  killFeed: (text: string) => void;
  broadcast: (payload: { kind: 'global' | 'server' | 'god'; title: string; message: string }) => void;
  damagePopup: (payload: { x: number; y: number; text: string; kind: 'dmg' | 'crit' | 'heal' | 'vortex' }) => void;
  hitmarker: (payload: { crit: boolean; elim: boolean }) => void;
  directionalDamage: (payload: { angleRad: number; amount: number }) => void;
  streakBanner: (payload: { title: string; sub: string; color: string }) => void;
  victoryBanner: (payload: { title: string; sub: string; placement: number; isRaid?: boolean; isTower?: boolean }) => void;
  towerFloorCleared: (payload: {
    floor: number;
    nextFloor: number;
    coinsEarned: number;
    gemsEarned: number;
    evoCoresEarned: number;
    xpEarned: number;
  }) => void;
  matchEnd: (summary: MatchSummary) => void;
  stateChange: (screen: ScreenState) => void;
  supplyDropClaimed: (payload: { coins: number }) => void;
  barrierShattered: () => void;
  adminBossEliminated: (bossName: string) => void;
  bountyEliminated: (payload: { targetName: string; gemsEarned: number }) => void;
  kickedByOwner: (payload: { targetName: string; isPlayer: boolean }) => void;
}

interface ZonePhase {
  targetRadius: number;
  waitTime: number;
  shrinkTime: number;
  dps: number;
}

const ZONE_PHASES: ZonePhase[] = [
  { targetRadius: 38, waitTime: 7, shrinkTime: 12, dps: 8 },
  { targetRadius: 25, waitTime: 6, shrinkTime: 12, dps: 12 },
  { targetRadius: 14, waitTime: 5, shrinkTime: 11, dps: 18 },
  { targetRadius: 6.0, waitTime: 3, shrinkTime: 12, dps: 26 },
];

const PLAYER_BASE_SPEED = 11.4;
const BOT_BASE_SPEED = 9.4;
const DASH_ROLL_DURATION = 0.4;
const DASH_ROLL_IFRAMES = 0.36;
const DASH_ROLL_COOLDOWN = 3.0;

export class GameEngine extends EventEmitter<EngineEvents> {
  private canvas: HTMLCanvasElement;
  private audio: AudioManager;
  private getSave: () => SaveData;
  private onSaveMatchResult: (summary: MatchSummary) => void;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private composer!: EffectComposer;
  private bloomPass!: UnrealBloomPass;
  private hemiLight!: THREE.HemisphereLight;
  private dirLight!: THREE.DirectionalLight;
  private muzzleLight!: THREE.PointLight;
  private muzzleLightTimer = 0;

  private arena!: ArenaWorld;
  private fighterTemplate!: THREE.Group;
  private petTemplates!: Record<PetArchetype, THREE.Group>;
  private coverTemplate!: THREE.Group;
  private healTemplate!: THREE.Group;
  private blasterTemplate!: THREE.Group;

  private combatants: Combatant[] = [];
  private player!: Combatant;
  private playerPet!: PetCompanion;
  private fpsViewmodel!: FirstPersonViewmodel;
  private fpsShieldBubble!: THREE.Mesh;

  private projectiles: Projectile[] = [];
  private grenades: GrenadeEntity[] = [];
  private beams: BeamVisual[] = [];
  private traps: GravityTrap[] = [];
  private shockwaves: ShockwaveRing[] = [];
  private healPacks: HealPack[] = [];
  private armorPlatePickups: ArmorPlatePickup[] = [];
  private supplyDrops: SupplyDrop[] = [];
  private debris: DebrisParticle[] = [];
  private afterimages: Afterimage[] = [];
  private shellCasings: DebrisParticle[] = [];
  private gunfirePings: GunfirePing[] = [];
  private spellProjectiles: Array<{
    kind: 'bolt' | 'hex';
    ownerId: string;
    team: 'solo' | 'blue' | 'red';
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    life: number;
    damage: number;
    mesh: THREE.Mesh;
  }> = [];
  private hexZones: Array<{
    ownerId: string;
    team: 'solo' | 'blue' | 'red';
    x: number;
    y: number;
    z: number;
    radius: number;
    life: number;
    maxLife: number;
    group: THREE.Group;
  }> = [];
  private spellCds: Record<SpellId, number> = { arcane_bolt: 0, slow_hex: 0, speed_surge: 0 };
  private speedSurgeTimer = 0;
  private meteors: Array<{
    x: number;
    y: number;
    z: number;
    vy: number;
    mesh: THREE.Mesh;
    ringMesh: THREE.Mesh;
  }> = [];
  private sharedBasicMats = new Map<number, THREE.MeshBasicMaterial>();
  private sharedTransBasicMats = new Map<string, THREE.MeshBasicMaterial>();
  private sharedGrenadeBodyMat: THREE.MeshToonMaterial | null = null;
  private sharedGrenadeBodyGeom = new THREE.OctahedronGeometry(0.24, 1);
  private sharedGrenadeBandGeom = new THREE.TorusGeometry(0.22, 0.045, 6, 12);
  private sharedGrenadeBlinkGeom = new THREE.SphereGeometry(0.11, 8, 6);
  private sharedCasingGeom = new THREE.CylinderGeometry(0.025, 0.025, 0.09, 6);
  private sharedAfterimageGeom = new THREE.CapsuleGeometry(0.42, 0.9, 4, 6);
  private sharedShockwaveRingGeom = new THREE.RingGeometry(0.6, 1.0, 28).rotateX(-Math.PI / 2);
  private sharedMeteorGeom = new THREE.DodecahedronGeometry(0.95, 0);
  private sharedMeteorRingGeom = new THREE.RingGeometry(0.6, 5.2, 24).rotateX(-Math.PI / 2);
  private sharedSpellBoltGeom = new THREE.SphereGeometry(0.3, 10, 8);
  private sharedSpellHexGeom = new THREE.SphereGeometry(0.34, 10, 8);
  private sharedSpellHaloGeom = new THREE.TorusGeometry(0.38, 0.06, 6, 14);
  private sharedFireworkGeom = new THREE.SphereGeometry(0.24, 8, 8);
  private projMeshPool: THREE.Mesh[] = [];
  private debrisMeshPool: THREE.Mesh[] = [];
  private casingMeshPool: THREE.Mesh[] = [];
  private shockwavePool: THREE.Mesh[] = [];
  private afterimagePool: THREE.Mesh[] = [];
  private footstepRipples: Array<{ x: number; y: number; z: number; life: number; maxLife: number; mesh: THREE.Mesh }> = [];
  private footstepPool: THREE.Mesh[] = [];
  private sharedFootstepGeom = new THREE.RingGeometry(0.14, 0.34, 14).rotateX(-Math.PI / 2);
  private maxDebrisCap = 56;
  private maxProjCap = 80;
  private modalOpen = false;
  private botAiTick = 0;
  private botLosCache = new Map<string, boolean>();
  private _combatantPushedFlags: boolean[] = [];
  private _tmpV1 = new THREE.Vector3();
  private _tmpV2 = new THREE.Vector3();
  private _tmpV3 = new THREE.Vector3();
  private _tmpV4 = new THREE.Vector3();
  private _aimDir = new THREE.Vector3();
  private _aimEye = new THREE.Vector3();
  private _aimEnd = new THREE.Vector3();
  private _tmpEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  private _tmpColor = new THREE.Color();
  private _hbSelf = {
    scale: 1,
    stanceScale: 1,
    bottomY: 0,
    bodyTop: 0,
    headBottom: 0,
    headTop: 0,
    bodyRadius: 0.46,
    headRadius: 0.34,
    chestY: 0,
    headCenterY: 0,
  };
  private _hbOther = {
    scale: 1,
    stanceScale: 1,
    bottomY: 0,
    bodyTop: 0,
    headBottom: 0,
    headTop: 0,
    bodyRadius: 0.46,
    headRadius: 0.34,
    chestY: 0,
    headCenterY: 0,
  };
  private fireworks: Array<{
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    fuse: number;
    color: number;
    mesh: THREE.Mesh;
  }> = [];
  private lobbyMotes: Array<{
    mesh: THREE.Mesh;
    angle: number;
    radius: number;
    speed: number;
    baseY: number;
    phase: number;
  }> = [];

  private screen: ScreenState = 'title';
  private paused = false;
  private matchActive = false;
  private matchCountdown = 0;
  private customizePreview = false;
  private customizeOrbitYaw = 0.25;
  private customizeDragging = false;
  private lastDragX = 0;
  private lobbyInspectState: WeaponInspectState = createWeaponInspectState();
  private lobbyInspectWasActive = false;
  private onLobbyInspectChange?: (active: boolean) => void;
  private evoCombatVfx: EvoCombatVfx[] = [];
  private playerEvoDeathCamTimer = 0;

  private roomConfig: RoomConfig = {
    mode: 'solo',
    mapId: 'cyber',
    roomCode: 'VRTX42',
    privateSubMode: 'solo',
    botCount: 11,
    botDifficulty: 'auto',
    invitedFriends: [],
  };

  private matchTime = 0;
  private phaseIndex = 0;
  private phaseState: 'wait' | 'shrink' = 'wait';
  private phaseTimer = ZONE_PHASES[0].waitTime;
  private phaseStartRadius = ARENA_RADIUS - 2;
  private zoneRadius = ARENA_RADIUS - 2;
  private zoneCenterX = 0;
  private zoneCenterZ = 0;
  private phaseStartCenterX = 0;
  private phaseStartCenterZ = 0;
  private nextCenterX = 0;
  private nextCenterZ = 0;
  private zoneFinalHold = false;
  private overtime = false;
  private skyDropTimer = 2.5;
  private supplyDropTimer = 11.0;
  private nextSupplyDropId = 1;
  private titleOrbitAngle = 0;
  private cameraShake = 0;
  private damageFlash = 0;
  private impactPulse = 0;
  private impactKind: 'heavy' | 'vortex' | 'blast' = 'heavy';
  private stormDamageTickTimer = 0;
  private lowHpPulseTimer = 0;
  private zoneSirenTimer = 0;
  private dashRollSideSign = 1;
  private dashDodgeFeedbackCd = 0;
  private meleeCd = 0;
  private meleeComboStep = 0;
  private lastMatchBotNames = new Set<string>();

  // Weapons, Ammo, Reloading, Recoil, Grenades, Armor Plates & Combos
  private activeWeapon: WeaponId = 'rifle';
  private prevWeapon: WeaponId = 'pistol';
  private previewWeapon: WeaponId = 'rifle';
  private weaponAmmo: Record<WeaponId, { mag: number; reserve: number }> = {
    rifle: { mag: 28, reserve: 140 },
    shotgun: { mag: 8, reserve: 48 },
    sniper: { mag: 5, reserve: 30 },
    smg: { mag: 36, reserve: 180 },
    pistol: { mag: 12, reserve: 84 },
  };
  private reloading = false;
  private reloadTimer = 0;
  private reloadDuration = 1.4;
  private recoilPitchOffset = 0;
  private crosshairSpread = 0;
  private playerGrenades = 3;
  private maxGrenades = 3;
  private grenadeCd = 0;
  private armorPlates = 1;
  private maxArmorPlates = 3;
  private plateUseCd = 0;
  private platesUsedCount = 0;
  private nextShotGroupId = 1;
  private comboCount = 0;
  private comboTimer = 0;
  private readonly comboMaxTimer = 4.2;
  private bestCombo = 0;
  private killStreak = 0;
  private peakKillStreak = 0;
  private lastElimTime = -10;
  private adsZoom = false;
  private crouching = false;
  private overchargeTimer = 0;
  private supplyDropsOpened = 0;
  private barriersShattered = 0;

  // Detailed Match Telemetry & DPS Meter
  private shotsFired = 0;
  private shotsHit = 0;
  private shotHitGroups = new Set<number>();
  private headshots = 0;
  private distanceTraveled = 0;
  private abilitiesUsed = 0;
  private assists = 0;
  private weaponElims: Partial<Record<WeaponId, number>> = {};
  private incomingDamageMap = new Map<string, number>();
  private recentPlayerDamageEvents: Array<{ ts: number; amount: number }> = [];
  private playerHitBotTime = new Map<string, number>();
  private playerStepDist = 0;
  private fpsSamples = 0;
  private fpsAccum = 0;
  private measuredFps = 60;

  // Kill-Cam / Victory Slow-Mo / Drop Special State
  private killCamTimer = 0;
  private killCamInfo: KillCamInfo | null = null;
  private killCamKillerId: string | null = null;
  private pendingPlacement = 0;
  private pendingTeamWon: boolean | undefined = undefined;
  private victorySlowMoTimer = 0;
  private victorySlowMoPlacement = 1;
  private victorySlowMoTeamWon: boolean | undefined = undefined;

  // Owner / Admin Controls
  private godMode = false;
  private aimbotEnabled = false;
  private aimbotTargetId: string | null = null;
  private espEnabled = false;
  private zeroCooldowns = false;
  private rapidFire = false;
  private lowGravity = false;
  private superSpeed = false;
  private oneShotKill = false;
  private botsFrozen = false;
  private zoneSpeedMult = 1;
  private dropSpecialEnabled = false;
  private dropSpecialWinnerName: string | null = null;
  private bigHeadMode = false;
  private infiniteAmmo = false;
  private infiniteGrenades = false;
  private noRecoil = false;
  private instantReload = false;
  private fireRateMult = 1;
  private botFrenzy = false;
  private nightMode = false;
  private rainbowTrails = false;
  private fogOfWar = false;
  private doubleRewards = false;
  private zoneFrozen = false;
  private chaosMode = false;
  private autoRegen = false;
  private botDifficultyOverride: BotDifficulty | 'auto' = 'auto';
  private rainbowHue = 0;

  // Mode State (Flag Capture / Hill Control & Weapon Escalation)
  private kothScore = 0;
  private readonly kothTarget = 100;
  private kothHillX = 0;
  private kothHillZ = 0;
  private kothHillRadius = 7.5;
  private kothRotateTimer = 22;
  private kothInHill = false;
  private escalationTier = 0;
  private readonly escalationLadder: WeaponId[] = ['rifle', 'smg', 'shotgun', 'sniper', 'pistol', 'rifle'];
  private bountyTargetId: string | null = null;
  private bountyElims = 0;
  private bountyGemsEarned = 0;
  private bountyMarkerGroup: THREE.Group | null = null;
  private bountyMarkerPhase = 0;
  private matchStartCount = 0;
  private weaponSwapTimer = 0;
  private adsBlend = 0;
  private antiCheatTimer = 0;

  // Timed Boss Raid & Apex Spire Tower State
  private bossRaidForced = false;
  private bossPhase: 1 | 2 | 3 = 1;
  private bossId: string | null = null;
  private raidDamageDealt = 0;
  private bossTimeLeft = 180;
  private bossEnrageTrapTimer = 4.5;
  private towerFloor = 1;
  private towerWaveTotal = 0;
  private towerPortalActive = false;
  private towerPortalAutoTimer = 0;
  private towerTeleportTransitionTimer = 0;
  private towerFloorsClearedThisRun = 0;
  private towerBankedCoins = 0;
  private towerBankedGems = 0;
  private towerThemeName = 'CRYSTAL CITADEL';

  // First-Person Camera & Input state
  private cameraYaw = 0;
  private cameraPitch = -0.04;
  private pointerLocked = false;
  private keys = new Set<string>();
  private mouseDown = false;
  private dragLookActive = false;
  private lastLookX = 0;
  private lastLookY = 0;
  private baseFov = 70;
  private mobileMoveX = 0;
  private mobileMoveY = 0;
  private mobileFireActive = false;
  private mobileJumpQueued = false;
  private mobileSprintActive = false;
  private mobileSlideQueued = false;
  private touchDeviceFlag =
    typeof window !== 'undefined' &&
    (('ontouchstart' in window && navigator.maxTouchPoints > 0) ||
      (window.matchMedia?.('(pointer: coarse)')?.matches ?? false));
  private touchLookRecentlyUsedAt = -10;
  private lastPointerWasMouse = false;

  // Stamina, Sprint, Exhaustion & Slide State
  private stamina = 100;
  private readonly maxStamina = 100;
  private staminaRegenDelay = 0;
  private isSprinting = false;
  private exhausted = false;
  private slideTimer = 0;
  private slideCd = 0;
  private slideDirX = 0;
  private slideDirZ = -1;
  private currentEyeHeight = 1.68;

  private timer = new THREE.Timer();
  private accumulator = 0;
  private rafId = 0;
  private disposed = false;
  private hudEmitAccum = 0;
  private onResizeBound: () => void;

  private projGeom = new THREE.SphereGeometry(0.22, 10, 8);
  private shardGeom = new THREE.BoxGeometry(0.32, 0.24, 0.28);

  private ready = false;
  private pendingStart = false;

  constructor(
    canvas: HTMLCanvasElement,
    audio: AudioManager,
    getSave: () => SaveData,
    onSaveMatchResult: (summary: MatchSummary) => void,
  ) {
    super();
    this.canvas = canvas;
    this.audio = audio;
    this.getSave = getSave;
    this.onSaveMatchResult = onSaveMatchResult;
    this.onResizeBound = () => this.handleResize();
    this.roomConfig.mapId = getSave().selectedMap || 'cyber';
  }

  async init(): Promise<void> {
    this.setupRenderer();
    this.handleResize();
    this.bindInput();

    this.timer.reset();
    const tick = (now: number) => {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(tick);
      if (this.screen === 'title' && this.modalOpen && !this.customizePreview) {
        this.timer.update(now);
        return;
      }
      this.timer.update(now);
      const rawDt = Math.min(0.05, this.timer.getDelta());
      if (this.ready) {
        this.stepFrame(rawDt);
      }
      if (this.bloomPass.enabled) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
    };
    this.rafId = requestAnimationFrame(tick);

    await this.loadAssets();
    this.handleResize();
    this.applyMapAtmosphere(this.roomConfig.mapId);
    this.spawnMatchEntities(true);
    this.ready = true;

    if (this.pendingStart) {
      this.pendingStart = false;
      this.startMatch();
    }

    this.stepFrame(0.016);
    if (this.bloomPass.enabled) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private getSharedBasicMat(color: number): THREE.MeshBasicMaterial {
    let mat = this.sharedBasicMats.get(color);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color });
      this.sharedBasicMats.set(color, mat);
    }
    return mat;
  }

  private getSharedTransBasicMat(color: number, opacity: number): THREE.MeshBasicMaterial {
    const key = `${color}_${opacity.toFixed(2)}`;
    let mat = this.sharedTransBasicMats.get(key);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        side: THREE.DoubleSide,
      });
      this.sharedTransBasicMats.set(key, mat);
    }
    return mat;
  }

  private acquireDebrisMesh(mat: THREE.MeshBasicMaterial, scale = 1): THREE.Mesh {
    let mesh = this.debrisMeshPool.pop();
    if (mesh) {
      mesh.material = mat;
      mesh.rotation.set(0, 0, 0);
      mesh.scale.setScalar(scale);
    } else {
      mesh = new THREE.Mesh(this.shardGeom, mat);
      if (scale !== 1) mesh.scale.setScalar(scale);
    }
    return mesh;
  }

  private releaseDebrisMesh(mesh: THREE.Mesh): void {
    if (this.debrisMeshPool.length < 80) {
      this.debrisMeshPool.push(mesh);
    }
  }

  private releaseAfterimageMesh(mesh: THREE.Mesh): void {
    if (this.afterimagePool.length < 20) {
      this.afterimagePool.push(mesh);
    } else {
      (mesh.material as THREE.Material).dispose();
    }
  }

  private acquireShockwaveRing(color: number, opacity: number): THREE.Mesh {
    let mesh = this.shockwavePool.pop();
    if (mesh) {
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(color);
      mat.opacity = opacity;
      mesh.rotation.set(0, 0, 0);
      mesh.scale.setScalar(1);
    } else {
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        side: THREE.DoubleSide,
      });
      mesh = new THREE.Mesh(this.sharedShockwaveRingGeom, mat);
      mesh.userData.pooledShockwave = true;
    }
    return mesh;
  }

  private releaseShockwaveRing(mesh: THREE.Mesh): void {
    if (mesh.userData.pooledShockwave && this.shockwavePool.length < 32) {
      this.shockwavePool.push(mesh);
      return;
    }
    if (!mesh.userData.pooledShockwave) {
      mesh.geometry.dispose();
    }
    (mesh.material as THREE.Material).dispose();
  }

  private isCompactTouchViewport(): boolean {
    return (
      this.touchDeviceFlag ||
      (typeof window !== 'undefined' && window.innerWidth <= 1024)
    );
  }

  private isZoneMode(): boolean {
    return (
      this.roomConfig.mode !== 'koth' &&
      this.roomConfig.mode !== 'escalation' &&
      this.roomConfig.mode !== 'training' &&
      this.roomConfig.mode !== 'boss_raid' &&
      this.roomConfig.mode !== 'apex_spire'
    );
  }

  applyGraphicsQuality(quality: GraphicsQuality): void {
    if (!this.renderer || !this.dirLight || !this.bloomPass) return;
    const dpr = window.devicePixelRatio || 1;
    const compact = this.isCompactTouchViewport();
    if (quality === 'low') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.dirLight.castShadow = false;
      this.bloomPass.enabled = false;
      this.maxDebrisCap = 14;
      this.maxProjCap = 36;
    } else if (quality === 'medium') {
      this.renderer.setPixelRatio(compact ? Math.min(dpr, 1.1) : Math.min(dpr, 1.25));
      this.renderer.shadowMap.enabled = !compact;
      this.dirLight.castShadow = !compact;
      if (!compact) {
        this.dirLight.shadow.mapSize.set(512, 512);
        if (this.dirLight.shadow.map) {
          this.dirLight.shadow.map.dispose();
          this.dirLight.shadow.map = null;
        }
      }
      this.bloomPass.enabled = !compact;
      this.bloomPass.strength = 0.12;
      this.maxDebrisCap = compact ? 24 : 48;
      this.maxProjCap = compact ? 52 : 72;
    } else {
      this.renderer.setPixelRatio(Math.min(dpr, compact ? 1.25 : 1.5));
      this.renderer.shadowMap.enabled = true;
      this.dirLight.castShadow = true;
      this.dirLight.shadow.mapSize.set(compact ? 512 : 1024, compact ? 512 : 1024);
      if (this.dirLight.shadow.map) {
        this.dirLight.shadow.map.dispose();
        this.dirLight.shadow.map = null;
      }
      this.bloomPass.enabled = true;
      this.bloomPass.strength = 0.16;
      this.maxDebrisCap = compact ? 36 : 68;
      this.maxProjCap = compact ? 64 : 96;
    }
    this.handleResize();
  }

  private setupRenderer(): void {
    const compact = this.isCompactTouchViewport();
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !compact,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact ? 1.0 : 1.25));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !compact;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1f6feb);
    this.scene.fog = new THREE.FogExp2(0x2867d6, 0.0046);

    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(70, w / h, 0.08, 260);
    this.camera.rotation.order = 'YXZ';
    this.camera.position.set(0, 11, 46);
    this.scene.add(this.camera);

    this.hemiLight = new THREE.HemisphereLight(0xd4eeff, 0x263459, 1.38);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfff6dc, 2.15);
    this.dirLight.position.set(18, 34, 22);
    this.dirLight.castShadow = !compact;
    this.dirLight.shadow.mapSize.set(512, 512);
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 75;
    const d = 22;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0008;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    this.muzzleLight = new THREE.PointLight(0x24e5ff, 0, 12, 2);
    this.muzzleLight.position.set(0.25, -0.15, -0.85);
    this.camera.add(this.muzzleLight);

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(128, Math.floor(w * 0.35)), Math.max(128, Math.floor(h * 0.35))),
      0.14,
      0.3,
      1.02
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    this.applyGraphicsQuality(this.getSave().settings?.graphicsQuality ?? 'medium');
  }

  private async loadAssets(): Promise<void> {
    const gltfLoader = new GLTFLoader();
    const texLoader = new THREE.TextureLoader();

    const [
      fighterGltf,
      petBeastGltf,
      petAvianGltf,
      petDragonGltf,
      petSeraphGltf,
      coverGltf,
      healGltf,
      blasterGltf,
      cyberTex,
      magmaTex,
      frostTex,
      skylineTex,
      voidTex,
      sanctumTex,
      coverTex,
    ] = await Promise.all([
      gltfLoader.loadAsync('assets/models/fighter.glb'),
      gltfLoader.loadAsync('assets/models/pet_beast.glb'),
      gltfLoader.loadAsync('assets/models/pet_avian.glb'),
      gltfLoader.loadAsync('assets/models/pet_dragon.glb'),
      gltfLoader.loadAsync('assets/models/pet_seraph.glb'),
      gltfLoader.loadAsync('assets/models/cover_barrier.glb'),
      gltfLoader.loadAsync('assets/models/heal_pack.glb'),
      gltfLoader.loadAsync('assets/models/fps_blaster.glb'),
      texLoader.loadAsync('assets/textures/arena_floor.png'),
      texLoader.loadAsync('assets/textures/magma_floor.png'),
      texLoader.loadAsync('assets/textures/frost_floor.png'),
      texLoader.loadAsync('assets/textures/skyline_floor.png'),
      texLoader.loadAsync('assets/textures/void_floor.png'),
      texLoader.loadAsync('assets/textures/sanctum_floor.png'),
      texLoader.loadAsync('assets/textures/cover_wall.png'),
    ]);

    this.fighterTemplate = fighterGltf.scene;
    this.petTemplates = {
      beast: petBeastGltf.scene,
      avian: petAvianGltf.scene,
      dragon: petDragonGltf.scene,
      seraph: petSeraphGltf.scene,
    };
    this.coverTemplate = coverGltf.scene;
    this.healTemplate = healGltf.scene;
    this.blasterTemplate = blasterGltf.scene;

    this.arena = new ArenaWorld(
      {
        cyberFloor: cyberTex,
        magmaFloor: magmaTex,
        frostFloor: frostTex,
        skylineFloor: skylineTex,
        voidFloor: voidTex,
        sanctumFloor: sanctumTex,
        coverWall: coverTex,
      },
      this.coverTemplate,
      this.roomConfig.mapId,
    );
    this.scene.add(this.arena.group);

    const save = this.getSave();
    this.fpsViewmodel = createFirstPersonViewmodel(
      this.blasterTemplate,
      getWeaponSkinById(save.equippedWeaponSkin),
      save.customization,
    );
    this.fpsViewmodel.root.visible = false;
    this.camera.add(this.fpsViewmodel.root);

    this.fpsShieldBubble = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.01, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0x24e5ff, visible: false }),
    );
    this.fpsShieldBubble.visible = false;
  }

  private applyMapAtmosphere(mapId: MapId): void {
    const def = getMapById(mapId);
    const isRaidOrSpire =
      this.screen === 'playing' &&
      (this.roomConfig.mode === 'boss_raid' || this.roomConfig.mode === 'apex_spire');
    if (this.scene) {
      const skyHex = this.nightMode
        ? 0x090d1f
        : isRaidOrSpire
          ? this.roomConfig.mode === 'boss_raid'
            ? 0x2b0a2e
            : 0x1a103d
          : def.skyColor;
      const fogHex = this.fogOfWar
        ? 0x0b1022
        : this.nightMode
          ? 0x101736
          : isRaidOrSpire
            ? this.roomConfig.mode === 'boss_raid'
              ? 0x420e3f
              : 0x281759
            : def.fogColor;
      const fogDensity = this.fogOfWar ? 0.044 : this.nightMode ? 0.0085 : 0.0046;
      this.scene.background = new THREE.Color(skyHex);
      this.scene.fog = new THREE.FogExp2(fogHex, fogDensity);
    }
    if (this.hemiLight && this.dirLight) {
      this.hemiLight.intensity = this.nightMode ? 0.78 : isRaidOrSpire ? 1.15 : 1.38;
      this.dirLight.intensity = this.nightMode ? 0.95 : isRaidOrSpire ? 1.85 : 2.15;
    }
  }

  private applyTowerFloorAtmosphere(floor: number): void {
    const theme = getTowerFloorTheme(floor);
    this.towerThemeName = theme.name;
    if (this.scene) {
      const skyHex = this.nightMode ? 0x090d1f : theme.skyColor;
      const fogHex = this.fogOfWar ? 0x0b1022 : this.nightMode ? 0x101736 : theme.fogColor;
      const fogDensity = this.fogOfWar ? 0.044 : this.nightMode ? 0.0085 : 0.0052;
      this.scene.background = new THREE.Color(skyHex);
      this.scene.fog = new THREE.FogExp2(fogHex, fogDensity);
    }
    if (this.hemiLight && this.dirLight) {
      this.hemiLight.intensity = this.nightMode ? 0.85 : 1.25;
      this.dirLight.intensity = this.nightMode ? 1.05 : 1.95;
    }
  }

  triggerTowerPortalWarp(): void {
    if (this.screen === 'playing' && this.roomConfig.mode === 'apex_spire' && this.towerPortalActive) {
      this.beginTowerTeleportTransition();
    }
  }

  private bindInput(): void {
    window.addEventListener('resize', this.onResizeBound);

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.canvas;
      if (this.pointerLocked) this.lastPointerWasMouse = true;
      this.emitHud();
    });

    window.addEventListener('keydown', (e) => {
      if (this.isTypingInInput(e.target)) return;
      this.keys.add(e.code);
      if (this.screen === 'playing' && !this.paused) {
        if (this.killCamTimer > 0 && e.code === 'Space') {
          this.skipKillCam();
          return;
        }
        if (e.code === 'KeyQ') this.triggerAbilitySlot(0);
        else if (e.code === 'AltLeft' || e.code === 'AltRight') {
          e.preventDefault();
          this.triggerDashRoll();
        }
        else if (e.code === 'KeyZ') this.triggerAbilitySlot(1);
        else if (e.code === 'KeyX') this.triggerAbilitySlot(2);
        else if (e.code === 'KeyC') {
          if (this.isSprinting || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) {
            this.tryStartSlide();
          } else {
            this.triggerAbilitySlot(3);
          }
        } else if (e.code === 'ControlLeft' || e.code === 'ControlRight') {
          const spd = this.player ? Math.hypot(this.player.vx, this.player.vz) : 0;
          if (this.isSprinting || spd > 8.5) {
            this.tryStartSlide();
          } else {
            this.crouching = !this.crouching;
          }
        } else if (e.code === 'KeyV') this.triggerAbilitySlot(4);
        else if (e.code === 'KeyT') this.castSpell('arcane_bolt');
        else if (e.code === 'KeyY') this.castSpell('slow_hex');
        else if (e.code === 'KeyU') this.castSpell('speed_surge');
        else if (e.code === 'KeyR') {
          if (!this.isMeleeOnlyMap()) this.startReload();
        } else if (e.code === 'KeyG') {
          if (!this.isMeleeOnlyMap()) this.throwGrenade();
        } else if (e.code === 'KeyE') {
          if (this.roomConfig.mode === 'apex_spire' && this.towerPortalActive) {
            this.beginTowerTeleportTransition();
          } else {
            this.useArmorPlate();
          }
        } else if (e.code === 'KeyF') {
          if (this.roomConfig.mode === 'apex_spire' && this.towerPortalActive) {
            this.beginTowerTeleportTransition();
          } else {
            this.triggerWeaponInspect();
          }
        }
        else if (e.code === 'KeyK' || e.code === 'KeyM') this.triggerMeleeAttack();
        else if (e.code === 'Tab') {
          e.preventDefault();
          if (!this.isMeleeOnlyMap() && !this.isSingleGunMatch()) this.quickSwapWeapon();
        } else if (e.code === 'Digit1' && !this.isMeleeOnlyMap() && !this.isSingleGunMatch() && this.roomConfig.mode !== 'escalation') this.setWeapon('rifle');
        else if (e.code === 'Digit2' && !this.isMeleeOnlyMap() && !this.isSingleGunMatch() && this.roomConfig.mode !== 'escalation') this.setWeapon('shotgun');
        else if (e.code === 'Digit3' && !this.isMeleeOnlyMap() && !this.isSingleGunMatch() && this.roomConfig.mode !== 'escalation') this.setWeapon('sniper');
        else if (e.code === 'Digit4' && !this.isMeleeOnlyMap() && !this.isSingleGunMatch() && this.roomConfig.mode !== 'escalation') this.setWeapon('smg');
        else if (e.code === 'Digit5' && !this.isMeleeOnlyMap() && !this.isSingleGunMatch() && this.roomConfig.mode !== 'escalation') this.setWeapon('pistol');
      }
      if (e.code === 'Escape' && this.screen === 'playing' && !this.pointerLocked) {
        if (this.paused) this.resume();
        else this.pause();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener(
      'wheel',
      (e) => {
        if (this.screen !== 'playing' || this.paused) return;
        if (this.isMeleeOnlyMap() || this.isSingleGunMatch()) return;
        const effectiveMode =
          this.roomConfig.mode === 'private' ? this.roomConfig.privateSubMode : this.roomConfig.mode;
        const owned = this.getSave().unlockedWeapons ?? ['rifle'];
        const pool =
          effectiveMode === 'escalation' || effectiveMode === 'training'
            ? WEAPONS
            : WEAPONS.filter((w) => owned.includes(w.id));
        if (pool.length <= 1) return;
        const idx = Math.max(0, pool.findIndex((w) => w.id === this.activeWeapon));
        const dir = e.deltaY > 0 ? 1 : -1;
        const nextIdx = (idx + dir + pool.length) % pool.length;
        this.setWeapon(pool[nextIdx].id);
      },
      { passive: true },
    );

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDown = false;
      this.adsZoom = false;
      this.dragLookActive = false;
      this.customizeDragging = false;
      this.mobileFireActive = false;
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      this.audio.unlockAndPlayBgm();
      this.lastPointerWasMouse = e.pointerType === 'mouse';
      if (!this.lastPointerWasMouse) {
        this.touchLookRecentlyUsedAt = this.matchTime;
      }

      if (this.customizePreview || this.screen === 'title') {
        this.customizeDragging = true;
        this.lastDragX = e.clientX;
        return;
      }

      if (this.screen === 'playing' && !this.paused) {
        if (!this.pointerLocked && e.pointerType === 'mouse') {
          try {
            const p = this.canvas.requestPointerLock?.() as unknown as Promise<void> | undefined;
            if (p && typeof p.catch === 'function') p.catch(() => {});
          } catch {
            // Pointer lock may be unavailable
          }
        }
        if (e.button === 0) {
          this.mouseDown = true;
          this.dragLookActive = true;
          this.lastLookX = e.clientX;
          this.lastLookY = e.clientY;
          if (this.isMeleeOnlyMap() && this.matchCountdown <= 0) {
            this.cancelEmote();
            this.triggerMeleeAttack();
          }
        } else if (e.button === 2) {
          if (!this.isMeleeOnlyMap()) this.adsZoom = true;
          this.dragLookActive = true;
          this.lastLookX = e.clientX;
          this.lastLookY = e.clientY;
        }
      }
    });

    window.addEventListener('pointermove', (e) => {
      if ((this.customizePreview || this.screen === 'title') && this.customizeDragging) {
        const dx = e.clientX - this.lastDragX;
        this.lastDragX = e.clientX;
        this.customizeOrbitYaw += dx * 0.012;
        return;
      }

      if (this.screen !== 'playing' || this.paused) return;
      if (this.aimbotEnabled && this.aimbotTargetId !== null) return;
      if (e.pointerType === 'mouse') this.lastPointerWasMouse = true;

      const userSens = this.getSave().settings?.aimSensitivity ?? 1.0;
      const sensScale = (this.adsZoom ? (this.activeWeapon === 'sniper' ? 0.55 : 0.78) : 1.0) * userSens;
      if (this.pointerLocked) {
        const sensitivity = 0.0023 * sensScale;
        this.cameraYaw -= e.movementX * sensitivity;
        this.cameraPitch = Math.max(-1.05, Math.min(1.05, this.cameraPitch - e.movementY * sensitivity));
        if (this.fpsViewmodel) {
          this.fpsViewmodel.swayX = Math.max(-0.04, Math.min(0.04, this.fpsViewmodel.swayX - e.movementX * 0.0005));
          this.fpsViewmodel.swayY = Math.max(-0.04, Math.min(0.04, this.fpsViewmodel.swayY + e.movementY * 0.0005));
        }
      } else if (this.dragLookActive) {
        const dx = e.clientX - this.lastLookX;
        const dy = e.clientY - this.lastLookY;
        this.lastLookX = e.clientX;
        this.lastLookY = e.clientY;
        this.cameraYaw -= dx * 0.005 * sensScale;
        this.cameraPitch = Math.max(-1.05, Math.min(1.05, this.cameraPitch - dy * 0.004 * sensScale));
      }
    });

    window.addEventListener('pointerup', (e) => {
      this.customizeDragging = false;
      if (e.button === 0) {
        this.mouseDown = false;
        this.dragLookActive = false;
      } else if (e.button === 2) {
        this.adsZoom = false;
        this.dragLookActive = false;
      }
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private isTypingInInput(target: EventTarget | null): boolean {
    if (!target || !(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  }

  handleResize(): void {
    const parent = this.canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    if (w <= 0 || h <= 0) return;

    this.camera.aspect = w / h;
    this.baseFov = w < h ? 76 : 68;
    this.camera.fov = this.screen === 'playing' ? this.baseFov : 54;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    const quality = this.getSave().settings?.graphicsQuality ?? 'medium';
    const bloomScale = quality === 'high' ? 0.5 : 0.35;
    this.bloomPass.setSize(Math.max(128, Math.floor(w * bloomScale)), Math.max(128, Math.floor(h * bloomScale)));
  }

  setRoomConfig(config: Partial<RoomConfig>): void {
    this.roomConfig = { ...this.roomConfig, ...config };
  }

  getRoomConfig(): RoomConfig {
    return { ...this.roomConfig };
  }

  isMeleeOnlyMap(): boolean {
    if (this.roomConfig.mode === 'apex_spire') return false;
    return Boolean(getMapById(this.roomConfig.mapId).meleeOnly);
  }

  getEffectivePlayerMeleeId(save: SaveData): MeleeWeaponId {
    const eq = save.equippedMeleeWeapon;
    if (eq && MELEE_WEAPONS.some((m) => m.id === eq)) {
      return eq;
    }
    return 'cyber_katana';
  }

  setMap(mapId: MapId): void {
    if (this.roomConfig.mapId === mapId && this.arena?.getMapId() === mapId) return;
    this.roomConfig.mapId = mapId;
    if (this.arena) {
      this.arena.buildMap(mapId);
      this.applyMapAtmosphere(mapId);
      if (this.screen === 'title') {
        this.spawnMatchEntities(true);
      } else if (this.screen === 'playing') {
        for (const c of this.combatants) {
          c.y = this.arena.getGroundHeight(c.x, c.z, 10);
          this.arena.resolveCircleCollisions(c, 0.72);
        }
        this.resetWeaponAmmo();
        this.refreshLoadout();
      }
      this.emitHud();
    }
  }

  private isSingleGunMatch(): boolean {
    return this.roomConfig.mode !== 'escalation' && this.roomConfig.mode !== 'training';
  }

  setWeapon(weaponId: WeaponId): void {
    if (this.isMeleeOnlyMap()) return;
    const save = this.getSave();
    const effectiveMode =
      this.roomConfig.mode === 'private' ? this.roomConfig.privateSubMode : this.roomConfig.mode;
    if (this.screen === 'playing' && this.isSingleGunMatch()) {
      const equipped = save.equippedWeapon ?? 'rifle';
      if (weaponId !== equipped) return;
    }
    const owned = save.unlockedWeapons ?? ['rifle'];
    if (effectiveMode !== 'escalation' && effectiveMode !== 'training' && !owned.includes(weaponId)) {
      const def = getWeaponById(weaponId);
      this.emit('killFeed', `🔒 ${def.name.toUpperCase()} LOCKED — BUY IN SHOP (${def.price} COINS)!`);
      this.audio.play('ui', -0.2);
      return;
    }
    if (this.activeWeapon === weaponId) return;
    this.prevWeapon = this.activeWeapon;
    this.activeWeapon = weaponId;
    this.reloading = false;
    this.reloadTimer = 0;
    if (this.player) {
      this.player.activeWeapon = weaponId;
      buildHeldWeaponMesh(
        this.player.rig.handAttachmentGroup,
        weaponId,
        getWeaponSkinById(save.equippedWeaponSkin),
        save.equippedWeaponEnchant ?? 'none',
        getEvoGunLevel(save, weaponId),
        true,
        save.equippedCharm ?? 'none',
      );
    }
    if (this.fpsViewmodel) {
      this.fpsViewmodel.inspectTimer = 0;
      updateFirstPersonViewmodelAppearance(
        this.fpsViewmodel,
        getWeaponSkinById(save.equippedWeaponSkin),
        save.customization,
        weaponId,
        save.equippedWeaponEnchant ?? 'none',
        getEvoGunLevel(save, weaponId),
        undefined,
        save.equippedCharm ?? 'none',
      );
      this.fpsViewmodel.abilityPulse = 0.25;
    }
    this.weaponSwapTimer = 0.28;
    this.audio.play('ui', 0.05);
    this.emitHud();
  }

  quickSwapWeapon(): void {
    if (this.isMeleeOnlyMap()) return;
    if (this.screen !== 'playing' || this.paused) return;
    const effectiveMode =
      this.roomConfig.mode === 'private' ? this.roomConfig.privateSubMode : this.roomConfig.mode;
    if (effectiveMode === 'escalation') return;
    const target = this.prevWeapon && this.prevWeapon !== this.activeWeapon ? this.prevWeapon : 'pistol';
    this.setWeapon(target);
  }

  private buildVariedBotCustomization(
    idx: number,
    pal: { primary: number; secondary: number; accent: number; visor: number },
  ): PlayerCustomization {
    const outfits: OutfitType[] = ['jacket', 'armor', 'cyber_suit', 'hoodie', 'trench_coat', 'samurai_vest', 'shirt', 'dress', 'sundress', 'cyber_kimono', 'tactical_dress', 'crop_jacket'];
    const pants: PantsType[] = ['tactical', 'cargo', 'cyber_leggings', 'shorts', 'skirt'];
    const shoes: ShoeType[] = ['sneakers', 'combat_boots', 'hover_boots', 'cyber_greaves', 'high_tops'];
    const hairs: HairHelmetId[] = ['helmet', 'spiky_hair', 'ponytail', 'bob_cut', 'mohawk', 'mech_helm', 'tactical_beret', 'cyber_visor_hair'];
    const accessories: AccessoryId[] = ['none', 'visor', 'cap', 'horns', 'headset', 'scarf', 'backpack', 'katana_back', 'cat_ears', 'wings', 'tiara', 'ribbon_bow', 'tech_goggles', 'fox_ears'];
    const skinTones = [0xffd2b3, 0xf2b98f, 0xd89262, 0xa8643c, 0x6e3f24];
    const bottomColors = [0x1e2538, 0x2a334d, 0x161b29, 0x3b2a4a, 0x1a3a4a];
    const isFemale = idx % 2 === 1;
    return {
      bodyStyle: isFemale ? 'female' : 'male',
      outfitType: outfits[idx % outfits.length],
      pantsType: isFemale && idx % 4 === 1 ? 'skirt' : pants[idx % (pants.length - 1)],
      shoeType: shoes[(idx * 2) % shoes.length],
      shoeColor: idx % 2 === 0 ? pal.accent : pal.primary,
      hairHelmet: hairs[(idx * 3) % hairs.length],
      hairColor: idx % 2 === 0 ? pal.accent : pal.secondary,
      topColor: pal.primary,
      bottomColor: bottomColors[idx % bottomColors.length],
      accentColor: pal.accent,
      skinTone: skinTones[idx % skinTones.length],
      accessory: accessories[(idx * 5) % accessories.length],
    };
  }

  setPreviewWeapon(weaponId: WeaponId): void {
    if (this.previewWeapon !== weaponId) {
      this.cancelLobbyInspect(true);
    }
    this.previewWeapon = weaponId;
    this.refreshLoadout();
  }

  getPreviewWeapon(): WeaponId {
    return this.previewWeapon;
  }

  setBossRaidForced(enabled: boolean): void {
    this.bossRaidForced = enabled;
    this.emit('killFeed', enabled ? '👑 OWNER FORCE-ACTIVATED BOSS RAID EVENT!' : '⏳ BOSS RAID RETURNED TO 2-HOUR SCHEDULE');
    this.emitHud();
  }

  isBossRaidForced(): boolean {
    return this.bossRaidForced;
  }

  isBossRaidActive(): boolean {
    return getBossRaidSchedule(Date.now(), this.bossRaidForced).active;
  }

  setTowerFloor(floor: number): void {
    this.towerFloor = Math.max(1, Math.min(999, Math.floor(floor)));
  }

  getTowerFloor(): number {
    return this.towerFloor;
  }

  getMobileAimAssistStrength(): number {
    if (!this.touchDeviceFlag) return 0;
    const save = this.getSave();
    if (save.settings?.mobileAimAssist === false) return 0;
    const lvl = Math.max(1, save.level ?? getPlayerLevelInfo(save.xp ?? 0).level);
    return Math.max(0.1, Number((1 / (1 + (lvl - 1) * 0.065)).toFixed(2)));
  }

  isTouchAimDevice(): boolean {
    return this.touchDeviceFlag;
  }

  // Owner / Admin Methods
  setDropSpecial(enabled: boolean): void {
    this.dropSpecialEnabled = enabled;
    if (this.player) {
      this.player.dropSpecialActive = enabled;
    }
    if (enabled) {
      this.emit('killFeed', '🎁 OWNER ACTIVATED DROP SPECIAL BOUNTY!');
      this.emit('broadcast', {
        kind: 'god',
        title: '🎁 DROP SPECIAL ACTIVATED!',
        message: 'ELIMINATE THE ADMIN/OWNER FOR ADMIN SLAYER +300 COINS +35 GEMS +1 TICKET +35 RP!',
      });
    } else {
      this.emit('killFeed', '🎁 DROP SPECIAL BOUNTY DEACTIVATED');
    }
    this.emitHud();
  }

  isDropSpecialEnabled(): boolean {
    return this.dropSpecialEnabled;
  }

  setGodMode(enabled: boolean): void {
    this.godMode = enabled;
    if (enabled && this.player && this.player.alive) {
      this.player.hp = this.player.maxHp;
      this.player.dashCd = 0;
      this.player.gravityCd = 0;
      this.player.pulseCd = 0;
      this.player.shieldCd = 0;
      this.player.beamCd = 0;
    }
    this.emitHud();
  }

  isGodMode(): boolean {
    return this.godMode;
  }

  setAimbotEnabled(enabled: boolean): void {
    this.aimbotEnabled = enabled;
    if (!enabled) {
      this.aimbotTargetId = null;
    }
    this.emitHud();
  }

  isAimbotEnabled(): boolean {
    return this.aimbotEnabled;
  }

  setEspEnabled(enabled: boolean): void {
    this.espEnabled = enabled;
    this.emitHud();
  }

  isEspEnabled(): boolean {
    return this.espEnabled;
  }

  setZoneSpeedMultiplier(mult: number): void {
    this.zoneSpeedMult = Math.max(0.25, Math.min(6, mult));
    this.emitHud();
  }

  getZoneSpeedMultiplier(): number {
    return this.zoneSpeedMult;
  }

  setBigHeadMode(enabled: boolean): void {
    this.bigHeadMode = enabled;
    for (const c of this.combatants) {
      if (c.rig.headPivot) {
        c.rig.headPivot.scale.setScalar(enabled ? 2.15 : 1.0);
      }
    }
    this.emit('killFeed', enabled ? '🗿 OWNER ACTIVATED BIG HEAD MODE!' : '🗿 BIG HEAD MODE OFF');
    this.emitHud();
  }

  isBigHeadMode(): boolean {
    return this.bigHeadMode;
  }

  setInfiniteAmmo(enabled: boolean): void {
    this.infiniteAmmo = enabled;
    if (enabled) {
      this.reloading = false;
      this.reloadTimer = 0;
      const wDef = getWeaponById(this.activeWeapon);
      this.weaponAmmo[this.activeWeapon] = { mag: wDef.magSize, reserve: wDef.reserveMax };
    }
    this.emit('killFeed', enabled ? '♾️ OWNER ENABLED INFINITE AMMO!' : '♾️ INFINITE AMMO OFF');
    this.emitHud();
  }

  isInfiniteAmmo(): boolean {
    return this.infiniteAmmo;
  }

  setNoRecoil(enabled: boolean): void {
    this.noRecoil = enabled;
    this.emit('killFeed', enabled ? '🎯 OWNER ENABLED NO RECOIL!' : '🎯 NO RECOIL OFF');
    this.emitHud();
  }

  isNoRecoil(): boolean {
    return this.noRecoil;
  }

  setInstantReload(enabled: boolean): void {
    this.instantReload = enabled;
    if (enabled && this.reloading) {
      this.finishReload();
    }
    this.emit('killFeed', enabled ? '⚡ OWNER ENABLED INSTANT RELOAD!' : '⚡ INSTANT RELOAD OFF');
    this.emitHud();
  }

  isInstantReload(): boolean {
    return this.instantReload;
  }

  setFireRateMultiplier(mult: number): void {
    this.fireRateMult = Math.max(1, Math.min(5, mult));
    this.emit('killFeed', `🔥 OWNER SET FIRE RATE TO ${this.fireRateMult}x!`);
    this.emitHud();
  }

  getFireRateMultiplier(): number {
    return this.fireRateMult;
  }

  setBotFrenzy(enabled: boolean): void {
    this.botFrenzy = enabled;
    this.emit('killFeed', enabled ? '😡 OWNER ACTIVATED BOT FRENZY!' : '😌 BOT FRENZY OFF');
    this.emitHud();
  }

  isBotFrenzy(): boolean {
    return this.botFrenzy;
  }

  setNightMode(enabled: boolean): void {
    this.nightMode = enabled;
    this.applyMapAtmosphere(this.roomConfig.mapId);
    this.emit('killFeed', enabled ? '🌙 OWNER ENABLED NIGHT ARENA!' : '☀️ DAYLIGHT RESTORED');
    this.emitHud();
  }

  isNightMode(): boolean {
    return this.nightMode;
  }

  setRainbowTrails(enabled: boolean): void {
    this.rainbowTrails = enabled;
    this.emit('killFeed', enabled ? '🌈 OWNER ENABLED RAINBOW TRAILS!' : '🌈 RAINBOW TRAILS OFF');
    this.emitHud();
  }

  isRainbowTrails(): boolean {
    return this.rainbowTrails;
  }

  setFogOfWar(enabled: boolean): void {
    this.fogOfWar = enabled;
    this.applyMapAtmosphere(this.roomConfig.mapId);
    this.emit('killFeed', enabled ? '🌫️ OWNER ENABLED FOG OF WAR!' : '🌫️ FOG OF WAR CLEARED');
    this.emitHud();
  }

  isFogOfWar(): boolean {
    return this.fogOfWar;
  }

  healPlayerFull(): void {
    if (!this.player || !this.player.alive) return;
    this.player.hp = this.player.maxHp;
    this.player.armorHp = 100;
    this.player.shieldMaxHp = 100;
    this.player.shieldHp = 100;
    this.player.shieldTime = 6.0;
    this.audio.play('heal');
    this.emitHud();
  }

  healAllCombatants(): void {
    if (!this.ready || this.screen !== 'playing') return;
    for (const c of this.combatants) {
      if (!c.alive) continue;
      c.hp = c.maxHp;
      c.armorHp = 100;
      c.shieldHp = 100;
      c.shieldMaxHp = 100;
      if (c.billboard) c.billboard.update(1);
    }
    this.audio.play('heal');
    this.emit('killFeed', '💚 OWNER HEALED & SHIELDED ALL FIGHTERS!');
    this.emitHud();
  }

  giveFullArmorPlayer(): void {
    if (!this.player || !this.player.alive) return;
    this.player.armorHp = 100;
    this.player.shieldMaxHp = 100;
    this.player.shieldHp = 100;
    this.armorPlates = this.maxArmorPlates;
    this.audio.play('plate');
    this.emit('killFeed', '🛡️ OWNER GRANTED 100 SHIELD + 3 ARMOR PLATES!');
    this.emitHud();
  }

  refillGrenadesAdmin(): void {
    this.playerGrenades = this.maxGrenades;
    this.audio.play('ui', 0.2);
    this.emit('killFeed', '💣 OWNER REFILLED ALL GRENADES!');
    this.emitHud();
  }

  boostComboAdmin(): void {
    this.comboCount = Math.max(15, this.comboCount + 15);
    this.bestCombo = Math.max(this.bestCombo, this.comboCount);
    this.comboTimer = this.comboMaxTimer;
    this.audio.play('rank_up', 0.2);
    this.emit('killFeed', `🔥 OWNER ACTIVATED ${this.comboCount}x COMBO SURGE!`);
    this.emitHud();
  }

  triggerMeteorShower(count = 7): void {
    if (!this.ready || this.screen !== 'playing') return;
    const meteorMat = this.getSharedBasicMat(0xff551a);
    const ringMat = this.getSharedTransBasicMat(0xff3b9a, 0.45);
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const maxR = this.isZoneMode() ? Math.max(6, this.zoneRadius * 0.85) : 26;
      const dist = Math.random() * maxR;
      const mx = (this.isZoneMode() ? this.zoneCenterX : 0) + Math.cos(ang) * dist;
      const mz = (this.isZoneMode() ? this.zoneCenterZ : 0) + Math.sin(ang) * dist;
      const gy = this.arena.getGroundHeight(mx, mz, 8);

      const mesh = new THREE.Mesh(this.sharedMeteorGeom, meteorMat);
      mesh.position.set(mx, gy + 24 + i * 3.5, mz);
      this.scene.add(mesh);

      const ringMesh = new THREE.Mesh(this.sharedMeteorRingGeom, ringMat);
      ringMesh.position.set(mx, gy + 0.1, mz);
      this.scene.add(ringMesh);

      this.meteors.push({ x: mx, y: gy + 24 + i * 3.5, z: mz, vy: 22 + Math.random() * 8, mesh, ringMesh });
    }
    this.audio.play('vortex', -0.2);
    this.emit('killFeed', `☄️ OWNER SUMMONED ${count}-METEOR SHOWER!`);
    this.emitHud();
  }

  spawnTrainingDummyAdmin(): void {
    if (!this.ready || this.screen !== 'playing') return;
    const ang = this.cameraYaw;
    const bx = Math.max(-this.arena.boundsHalfX + 3, Math.min(this.arena.boundsHalfX - 3, this.player.x - Math.sin(ang) * 9));
    const bz = Math.max(-this.arena.boundsHalfZ + 3, Math.min(this.arena.boundsHalfZ - 3, this.player.z - Math.cos(ang) * 9));
    const gy = this.arena.getGroundHeight(bx, bz, 8);
    const pal = { primary: 0xff7b24, secondary: 0xf8fbff, accent: 0xffd62e, visor: 0x24e5ff };
    const dummy = createCombatant(
      `dummy_${Date.now()}_${Math.random()}`,
      'TARGET DUMMY',
      false,
      'red',
      bx,
      gy,
      bz,
      this.fighterTemplate,
      pal,
      getTrailById('cyan_streak'),
      120,
      'pistol',
    );
    dummy.isDummy = true;
    dummy.dummyBaseX = bx;
    dummy.dummyBaseZ = bz;
    dummy.dummyMoveAmp = 3.5;
    dummy.dummyMoveSpeed = 1.8;
    dummy.dummyPhase = 0;
    if (this.bigHeadMode && dummy.rig.headPivot) dummy.rig.headPivot.scale.setScalar(2.15);
    this.scene.add(dummy.rig.root);
    this.combatants.push(dummy);
    this.emit('killFeed', '🎯 OWNER SPAWNED MOVING TARGET DUMMY!');
    this.emitHud();
  }

  resetMatchAdmin(): void {
    this.startMatch();
  }

  forceVictoryAdmin(): void {
    if (this.screen !== 'playing' || !this.matchActive) return;
    this.finishMatch(1, this.roomConfig.mode === 'teams' ? true : undefined);
  }

  spawnSupplyDropAdmin(): void {
    if (!this.ready || this.screen !== 'playing') return;
    const ang = Math.random() * Math.PI * 2;
    const dist = Math.min(this.zoneRadius * 0.45, 10 + Math.random() * 8);
    this.spawnSupplyDrop(
      this.zoneCenterX + Math.cos(ang) * dist,
      this.zoneCenterZ + Math.sin(ang) * dist,
    );
    this.emit('killFeed', '📦 OWNER DEPLOYED ORBITAL SUPPLY DROP!');
  }

  spawnExtraBots(count: number): void {
    if (!this.ready || this.screen !== 'playing') return;
    const save = this.getSave();
    const skillScale = getRankDifficultyScale(save.mmr);
    const trail = getTrailById(save.equippedTrail);
    const country = getServerCountryById(save.selectedCountry);
    const localNames = country.localBotNames;
    const effectiveMode =
      this.roomConfig.mode === 'private' ? this.roomConfig.privateSubMode : this.roomConfig.mode;
    const isTeams = effectiveMode === 'teams';

    const existing = this.combatants.length;
    for (let i = 0; i < count; i++) {
      const idx = existing + i;
      const ang = Math.random() * Math.PI * 2;
      const r = Math.max(8, Math.min(this.zoneRadius - 4, 22 + Math.random() * 14));
      const bx = this.zoneCenterX + Math.cos(ang) * r;
      const bz = this.zoneCenterZ + Math.sin(ang) * r;
      const team: 'solo' | 'blue' | 'red' = isTeams ? (idx % 2 === 0 ? 'red' : 'blue') : 'solo';
      const pal =
        team === 'blue'
          ? { primary: 0x1ea8ff, secondary: 0xf4fbff, accent: 0x24e5ff, visor: 0xffe66d }
          : team === 'red'
            ? { primary: 0xff3355, secondary: 0x22182b, accent: 0xff8a24, visor: 0xffd23f }
            : BOT_PALETTES[idx % BOT_PALETTES.length];
      const botWeapon = WEAPONS[idx % WEAPONS.length].id;
      const bot = createCombatant(
        `bot_extra_${Date.now()}_${i}`,
        `${localNames[idx % localNames.length]}`,
        false,
        team,
        bx,
        this.arena.getGroundHeight(bx, bz, 8),
        bz,
        this.fighterTemplate,
        pal,
        trail,
        Math.round(100 + skillScale * 25),
        botWeapon,
      );
      applyCustomizationToRig(
        bot.rig,
        this.buildVariedBotCustomization(idx, pal),
        { id: 'bot', name: 'Bot', price: 0, primary: pal.primary, secondary: pal.secondary, accent: pal.accent, visor: pal.visor, desc: '' },
        botWeapon,
        getWeaponSkinById('cyber_cyan'),
        'none',
        1,
        1,
        false,
      );
      if (this.bigHeadMode && bot.rig.headPivot) {
        bot.rig.headPivot.scale.setScalar(2.15);
      }
      bot.aiSkillScale = skillScale;
      bot.speedMult = 0.98 + skillScale * 0.18;
      bot.damageMult = 0.92 + skillScale * 0.25;
      this.arena.resolveCircleCollisions(bot, 0.72);
      this.scene.add(bot.rig.root);
      this.combatants.push(bot);
    }
    this.emit('killFeed', `🔧 OWNER SPAWNED +${count} BOTS!`);
    this.emitHud();
  }

  setZeroCooldowns(enabled: boolean): void {
    this.zeroCooldowns = enabled;
    if (enabled && this.player) {
      this.player.dashCd = 0;
      this.player.gravityCd = 0;
      this.player.pulseCd = 0;
      this.player.shieldCd = 0;
      this.player.beamCd = 0;
      this.player.abilityCds = {};
    }
    this.emitHud();
  }

  isZeroCooldowns(): boolean {
    return this.zeroCooldowns;
  }

  setRapidFire(enabled: boolean): void {
    this.rapidFire = enabled;
    this.emitHud();
  }

  isRapidFire(): boolean {
    return this.rapidFire;
  }

  setLowGravity(enabled: boolean): void {
    this.lowGravity = enabled;
    this.emitHud();
  }

  isLowGravity(): boolean {
    return this.lowGravity;
  }

  setSuperSpeed(enabled: boolean): void {
    this.superSpeed = enabled;
    this.emitHud();
  }

  isSuperSpeed(): boolean {
    return this.superSpeed;
  }

  setOneShotKill(enabled: boolean): void {
    this.oneShotKill = enabled;
    this.emitHud();
  }

  isOneShotKill(): boolean {
    return this.oneShotKill;
  }

  setBotsFrozen(enabled: boolean): void {
    this.botsFrozen = enabled;
    if (enabled) {
      for (const c of this.combatants) {
        if (!c.isPlayer) {
          c.vx = 0;
          c.vz = 0;
        }
      }
    }
    this.emit('killFeed', enabled ? '❄️ OWNER FROZE ALL BOTS!' : '🔥 OWNER UNFROZE ALL BOTS!');
    this.emitHud();
  }

  isBotsFrozen(): boolean {
    return this.botsFrozen;
  }

  shrinkZoneNow(): void {
    if (!this.ready || this.screen !== 'playing') return;
    if (!this.isZoneMode()) return;

    let phase = ZONE_PHASES[Math.min(this.phaseIndex, ZONE_PHASES.length - 1)];
    if (this.zoneRadius <= phase.targetRadius + 0.5 && this.phaseIndex < ZONE_PHASES.length - 1) {
      this.phaseIndex++;
      phase = ZONE_PHASES[this.phaseIndex];
      const nextAng = Math.random() * Math.PI * 2;
      const maxShift = Math.max(2, phase.targetRadius * 0.25);
      this.nextCenterX = Math.max(-16, Math.min(16, this.zoneCenterX + Math.cos(nextAng) * maxShift));
      this.nextCenterZ = Math.max(-16, Math.min(16, this.zoneCenterZ + Math.sin(nextAng) * maxShift));
    }

    const nextRadius = Math.max(6.5, Math.min(this.zoneRadius - 10, phase.targetRadius));
    this.zoneFinalHold = false;
    this.zoneRadius = nextRadius;
    this.phaseStartRadius = nextRadius;
    this.phaseStartCenterX = this.zoneCenterX;
    this.phaseStartCenterZ = this.zoneCenterZ;
    this.phaseState = 'shrink';
    this.phaseTimer = Math.min(phase.shrinkTime, 1.0);
    this.arena.update(
      0,
      this.zoneRadius,
      this.zoneCenterX,
      this.zoneCenterZ,
      this.getNextZoneRadius(),
      this.nextCenterX,
      this.nextCenterZ,
      this.overtime,
    );
    this.emit('killFeed', `⚠️ OWNER SHRUNK ENERGY ZONE TO ${Math.round(this.zoneRadius)}m!`);
    this.emitHud();
  }

  spawnBossBot(): void {
    if (!this.ready || this.screen !== 'playing') return;
    const save = this.getSave();
    const trail = getTrailById(save.equippedTrail);
    const ang = Math.random() * Math.PI * 2;
    const r = Math.min(this.zoneRadius * 0.55, 16);
    const bx = this.zoneCenterX + Math.cos(ang) * r;
    const bz = this.zoneCenterZ + Math.sin(ang) * r;
    const boss = createCombatant(
      `boss_${Date.now()}`,
      '👑 TITAN-OMEGA',
      false,
      this.roomConfig.mode === 'teams' ? 'red' : 'solo',
      bx,
      this.arena.getGroundHeight(bx, bz, 10),
      bz,
      this.fighterTemplate,
      { primary: 0xffb703, secondary: 0x1a1026, accent: 0xff3b9a, visor: 0x24e5ff },
      trail,
      500,
      'sniper',
    );
    boss.isBoss = true;
    boss.aiSkillScale = 0.95;
    boss.speedMult = 1.05;
    boss.damageMult = 1.45;
    boss.rig.root.scale.setScalar(1.85);
    if (this.bigHeadMode && boss.rig.headPivot) boss.rig.headPivot.scale.setScalar(2.15);
    this.arena.resolveCircleCollisions(boss, 1.1);
    this.scene.add(boss.rig.root);
    this.combatants.push(boss);
    this.audio.play('rank_up');
    this.emit('killFeed', '👑 OWNER SPAWNED TITAN-OMEGA BOSS BOT (500 HP)!');
    this.emitHud();
  }

  eliminateAllBots(): void {
    if (!this.ready || this.screen !== 'playing') return;
    let count = 0;
    for (const c of this.combatants) {
      if (!c.isPlayer && c.alive) {
        if (this.player.team !== 'solo' && c.team === this.player.team) continue;
        this.eliminateCombatant(c, 'player', 'OWNER COMMAND');
        count++;
      }
    }
    this.emit('killFeed', `💀 OWNER ELIMINATED ${count} ENEMY BOTS!`);
    this.emitHud();
  }

  spawnSupplyDropStorm(count = 5): void {
    if (!this.ready || this.screen !== 'playing') return;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const dist = Math.min(this.zoneRadius * 0.6, 8 + Math.random() * 14);
      this.spawnSupplyDrop(
        this.zoneCenterX + Math.cos(ang) * dist,
        this.zoneCenterZ + Math.sin(ang) * dist,
      );
    }
    this.emit('killFeed', `📦 OWNER DEPLOYED ${count} ORBITAL SUPPLY DROPS!`);
    this.emitHud();
  }

  setInfiniteGrenades(enabled: boolean): void {
    this.infiniteGrenades = enabled;
    if (enabled && this.playerGrenades < this.maxGrenades) {
      this.playerGrenades = this.maxGrenades;
    }
    this.emit('killFeed', enabled ? '💣 OWNER ENABLED INFINITE GRENADES!' : '💣 INFINITE GRENADES OFF');
    this.emitHud();
  }

  isInfiniteGrenades(): boolean {
    return this.infiniteGrenades;
  }

  setDoubleRewards(enabled: boolean): void {
    this.doubleRewards = enabled;
    this.emit('killFeed', enabled ? '💎 OWNER ACTIVATED 2x COINS & GEMS EVENT!' : '💎 2x REWARDS EVENT ENDED');
    this.emitHud();
  }

  isDoubleRewards(): boolean {
    return this.doubleRewards;
  }

  setZoneFrozen(enabled: boolean): void {
    this.zoneFrozen = enabled;
    this.emit('killFeed', enabled ? '🛑 OWNER FROZE ENERGY ZONE TIMER!' : '▶ ENERGY ZONE TIMER RESUMED');
    this.emitHud();
  }

  isZoneFrozen(): boolean {
    return this.zoneFrozen;
  }

  setBotDifficultyOverride(diff: BotDifficulty | 'auto'): void {
    this.botDifficultyOverride = diff;
    const diffMap: Record<string, number> = {
      chill: 0.16,
      standard: 0.45,
      pro: 0.78,
      nightmare: 1.0,
    };
    const saveScale = getRankDifficultyScale(this.getSave().mmr);
    const nextSkill = diff === 'auto' ? saveScale : (diffMap[diff] ?? saveScale);
    for (const c of this.combatants) {
      if (!c.isPlayer && !c.isBoss && !c.isAdminBot && !c.isDummy) {
        c.aiSkillScale = nextSkill;
        c.speedMult = 0.96 + nextSkill * 0.2;
        c.damageMult = 0.92 + nextSkill * 0.3;
      }
    }
    this.emit('killFeed', `🤖 OWNER SET BOT DIFFICULTY: ${diff.toUpperCase()}!`);
    this.emitHud();
  }

  getBotDifficultyOverride(): BotDifficulty | 'auto' {
    return this.botDifficultyOverride;
  }

  spawnRogueAdminBot(): void {
    if (!this.ready || this.screen !== 'playing') return;
    const save = this.getSave();
    const trail = getTrailById(save.equippedTrail);
    const ang = Math.random() * Math.PI * 2;
    const r = Math.min(Math.max(8, this.zoneRadius * 0.5), 18);
    const bx = Math.max(-this.arena.boundsHalfX + 4, Math.min(this.arena.boundsHalfX - 4, this.zoneCenterX + Math.cos(ang) * r));
    const bz = Math.max(-this.arena.boundsHalfZ + 4, Math.min(this.arena.boundsHalfZ - 4, this.zoneCenterZ + Math.sin(ang) * r));
    const adminBot = createCombatant(
      `admin_bot_${Date.now()}`,
      '🛡️ ADMIN-VANGUARD',
      false,
      this.roomConfig.mode === 'teams' ? 'red' : 'solo',
      bx,
      this.arena.getGroundHeight(bx, bz, 10),
      bz,
      this.fighterTemplate,
      { primary: 0xdc2626, secondary: 0x0f172a, accent: 0xffd62e, visor: 0x24e5ff },
      trail,
      320,
      'rifle',
    );
    adminBot.isAdminBot = true;
    adminBot.armorHp = 100;
    adminBot.shieldHp = 100;
    adminBot.shieldMaxHp = 100;
    adminBot.grenades = 5;
    adminBot.aiSkillScale = 0.92;
    adminBot.speedMult = 1.12;
    adminBot.damageMult = 1.25;
    adminBot.rig.root.scale.setScalar(1.22);
    applyCustomizationToRig(
      adminBot.rig,
      {
        bodyStyle: 'male',
        outfitType: 'armor',
        pantsType: 'cyber_leggings',
        shoeType: 'hover_boots',
        shoeColor: 0xffd62e,
        hairHelmet: 'mech_helm',
        hairColor: 0xffd62e,
        topColor: 0xdc2626,
        bottomColor: 0x0f172a,
        accentColor: 0xffd62e,
        skinTone: 0xf2b98f,
        accessory: 'flame_halo',
      },
      { id: 'admin_slayer_suit', name: 'Admin Bot', price: 0, primary: 0xdc2626, secondary: 0x0f172a, accent: 0xffd62e, visor: 0x24e5ff, desc: '' },
      'rifle',
      getWeaponSkinById('admin_slayer_gun'),
      'none',
      1,
      1,
      false,
    );
    if (this.bigHeadMode && adminBot.rig.headPivot) adminBot.rig.headPivot.scale.setScalar(2.15);
    this.arena.resolveCircleCollisions(adminBot, 0.85);
    this.scene.add(adminBot.rig.root);
    this.combatants.push(adminBot);
    this.audio.play('rank_up', -0.1);
    this.emit('broadcast', {
      kind: 'god',
      title: '⚔️ ROGUE ADMIN ENFORCER DEPLOYED!',
      message: 'ELIMINATE 🛡️ ADMIN-VANGUARD FOR +300 COINS, +35 GEMS, +1 TICKET & ADMIN SLAYER GEAR!',
    });
    this.emit('killFeed', '🛡️ OWNER SPAWNED ROGUE ADMIN-VANGUARD BOUNTY!');
    this.emitHud();
  }

  spawnGravityVortexStorm(count = 5): void {
    if (!this.ready || this.screen !== 'playing') return;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 5 + Math.random() * 16;
      const tx = Math.max(-this.arena.boundsHalfX + 4, Math.min(this.arena.boundsHalfX - 4, this.zoneCenterX + Math.cos(ang) * dist));
      const tz = Math.max(-this.arena.boundsHalfZ + 4, Math.min(this.arena.boundsHalfZ - 4, this.zoneCenterZ + Math.sin(ang) * dist));
      this.spawnGravityTrap('env', 'env', tx, tz, true);
    }
    this.audio.play('vortex', 0.2);
    this.emit('killFeed', `🌀 OWNER UNLEASHED ${count} SKY GRAVITY VORTEXES!`);
    this.emitHud();
  }

  teleportSafeCenter(): void {
    if (!this.ready || !this.player || !this.player.alive) return;
    this.player.x = this.zoneCenterX;
    this.player.z = this.zoneCenterZ;
    this.player.y = this.arena.getGroundHeight(this.zoneCenterX, this.zoneCenterZ, 12) + 0.2;
    this.player.vy = 0;
    this.arena.resolveCircleCollisions(this.player, 0.72);
    this.audio.play('dash', 0.25);
    this.emit('killFeed', '🛸 OWNER TELEPORTED TO SAFE ZONE CENTER!');
    this.emitHud();
  }

  respawnAllBarriers(): void {
    if (!this.ready || !this.arena) return;
    this.arena.resetBarriers();
    this.audio.play('plate', 0.2);
    this.emit('killFeed', '🧱 OWNER REBUILT ALL ARENA BARRIERS!');
    this.emitHud();
  }

  shatterAllBarriers(): void {
    if (!this.ready || !this.arena) return;
    let count = 0;
    for (const b of this.arena.barriers) {
      if (b.alive && this.arena.damageBarrier(b, 9999)) {
        this.onBarrierShattered(b, false);
        count++;
      }
    }
    this.emit('killFeed', `💥 OWNER SHATTERED ${count} COVER BARRIERS!`);
    this.emitHud();
  }

  private spawnRaidOrMonsterBot(
    id: string,
    name: string,
    x: number,
    z: number,
    maxHp: number,
    skillScale: number,
    isHeavyWarden: boolean,
    meleeOnly: boolean,
    trail: TrailDef,
    palOverride?: { primary: number; secondary: number; accent: number; visor: number },
    dmgMult = 0.92,
    weaponPool?: WeaponId[],
  ): Combatant {
    const px = Math.max(-this.arena.boundsHalfX + 4, Math.min(this.arena.boundsHalfX - 4, x));
    const pz = Math.max(-this.arena.boundsHalfZ + 4, Math.min(this.arena.boundsHalfZ - 4, z));
    const gy = this.arena.getGroundHeight(px, pz, 12);
    const pal = palOverride ?? { primary: 0x9333ea, secondary: 0x1e1b4b, accent: 0xff3b9a, visor: 0x24e5ff };
    const pool = weaponPool && weaponPool.length > 0 ? weaponPool : WEAPONS.filter((w) => !w.isEvo).map((w) => w.id);
    const botWeapon = pool[Math.floor(Math.random() * pool.length)];
    const bot = createCombatant(
      id,
      name,
      false,
      'red',
      px,
      gy,
      pz,
      this.fighterTemplate,
      pal,
      trail,
      maxHp,
      botWeapon,
    );
    bot.armorHp = isHeavyWarden ? 110 : Math.round(12 + skillScale * 25);
    bot.shieldHp = bot.armorHp;
    bot.shieldMaxHp = Math.max(80, bot.armorHp);
    bot.grenades = meleeOnly ? 0 : 2;
    bot.grenadeThrowCd = 4.0 + Math.random() * 2.5;
    bot.meleeWeaponId = MELEE_WEAPONS[0].id;
    bot.meleeSkinId = MELEE_SKINS[0].id;
    bot.meleeCd = 0.6;
    bot.meleeSwingTimer = 0;
    bot.meleeSwingDur = 0.28;
    bot.meleeComboStep = 0;
    bot.aiSkillScale = skillScale;
    bot.speedMult = isHeavyWarden ? 1.08 : 0.96 + skillScale * 0.14;
    bot.damageMult = dmgMult;
    bot.aiTargetId = 'player';
    if (isHeavyWarden) bot.rig.root.scale.setScalar(1.38);
    applyCustomizationToRig(
      bot.rig,
      {
        bodyStyle: 'male',
        outfitType: 'armor',
        pantsType: 'cyber_leggings',
        shoeType: 'combat_boots',
        shoeColor: pal.accent,
        hairHelmet: 'mech_helm',
        hairColor: pal.accent,
        topColor: pal.primary,
        bottomColor: pal.secondary,
        accentColor: pal.accent,
        skinTone: 0x231d32,
        accessory: isHeavyWarden ? 'flame_halo' : 'horns',
      },
      { id: 'monster', name: 'Monster', price: 0, primary: pal.primary, secondary: pal.secondary, accent: pal.accent, visor: pal.visor, desc: '' },
      botWeapon,
      WEAPON_SKINS[0],
      'none',
      1,
      1,
      false,
      meleeOnly ? { meleeId: MELEE_WEAPONS[0].id, meleeSkin: MELEE_SKINS[0] } : undefined,
    );
    if (this.bigHeadMode && bot.rig.headPivot) bot.rig.headPivot.scale.setScalar(2.15);
    this.arena.resolveCircleCollisions(bot, isHeavyWarden ? 0.92 : 0.72);
    this.scene.add(bot.rig.root);
    this.combatants.push(bot);
    return bot;
  }

  private triggerImpactEffect(shake: number, pulse: number, kind: 'heavy' | 'vortex' | 'blast'): void {
    this.cameraShake = Math.max(this.cameraShake, shake);
    this.impactPulse = Math.max(this.impactPulse, pulse);
    this.impactKind = kind;
  }

  teleportBotsToPlayer(): void {
    if (!this.ready || !this.player || this.screen !== 'playing') return;
    const bots = this.combatants.filter((c) => !c.isPlayer && c.alive);
    if (bots.length === 0) return;
    const limX = Math.max(8, this.arena.boundsHalfX - 2.5);
    const limZ = Math.max(8, this.arena.boundsHalfZ - 2.5);
    bots.forEach((b, idx) => {
      const ang = (idx / bots.length) * Math.PI * 2;
      const dist = 6.5 + (idx % 2) * 1.8;
      const nx = Math.max(-limX, Math.min(limX, this.player.x + Math.cos(ang) * dist));
      const nz = Math.max(-limZ, Math.min(limZ, this.player.z + Math.sin(ang) * dist));
      b.x = nx;
      b.z = nz;
      b.y = this.arena.getGroundHeight(nx, nz, 12) + 0.15;
      b.vx = 0;
      b.vz = 0;
      b.vy = 0;
      this.arena.resolveCircleCollisions(b, 0.72);
      b.rig.root.position.set(b.x, b.y, b.z);
      this.spawnSparks(b.x, b.y + 1.0, b.z, 0x24e5ff, 6);
    });
    this.audio.play('dash', 0.15);
    this.emit('killFeed', `🧲 OWNER TELEPORTED ${bots.length} BOTS TO PLAYER!`);
    this.emitHud();
  }

  clearArenaHazards(): void {
    if (!this.ready || !this.scene) return;
    for (const p of this.projectiles) {
      this.scene.remove(p.mesh);
      if (this.projMeshPool.length < 100) this.projMeshPool.push(p.mesh);
    }
    this.projectiles = [];
    for (const g of this.grenades) this.scene.remove(g.mesh);
    this.grenades = [];
    for (const t of this.traps) this.scene.remove(t.group);
    this.traps = [];
    for (const m of this.meteors) {
      this.scene.remove(m.mesh);
      this.scene.remove(m.ringMesh);
    }
    this.meteors = [];
    for (const sp of this.spellProjectiles) {
      this.scene.remove(sp.mesh);
    }
    this.spellProjectiles = [];
    for (const hz of this.hexZones) this.scene.remove(hz.group);
    this.hexZones = [];
    this.audio.play('plate', 0.2);
    this.emit('killFeed', '🧹 OWNER CLEARED ALL PROJECTILES, TRAPS & HAZARDS!');
    this.emitHud();
  }

  setChaosMode(enabled: boolean): void {
    this.chaosMode = enabled;
    this.emit('killFeed', enabled ? '🔥 OWNER ACTIVATED BOT CHAOS FFA!' : '🕊️ CHAOS MODE OFF');
    this.emitHud();
  }

  isChaosMode(): boolean {
    return this.chaosMode;
  }

  maxOutPlayerLoadout(): void {
    const save = this.getSave();
    save.unlockedWeapons = WEAPONS.map((w) => w.id);
    save.armorTier = 5;
    save.plateTier = 4;
    this.resetWeaponAmmo();
    if (this.player) {
      this.player.hp = this.player.maxHp;
      this.player.armorHp = 200;
      this.player.shieldMaxHp = 200;
      this.player.shieldHp = 200;
      this.player.shieldTime = 12.0;
    }
    this.armorPlates = this.maxArmorPlates;
    this.playerGrenades = this.maxGrenades;
    this.overchargeTimer = Math.max(this.overchargeTimer, 12.0);
    this.speedSurgeTimer = Math.max(this.speedSurgeTimer, 10.0);
    this.refreshLoadout();
    this.audio.play('rank_up', 0.15);
    this.emit('killFeed', '🚀 OWNER MAXED OUT LOADOUT, ARMOR TIER & OVERCHARGE!');
    this.emitHud();
  }

  setAllBotsWeapon(mode: WeaponId | 'mixed'): void {
    if (!this.ready) return;
    const bots = this.combatants.filter((c) => !c.isPlayer && c.alive);
    const wSkin = getWeaponSkinById('cyber_cyan');
    bots.forEach((b, idx) => {
      const nextW: WeaponId = mode === 'mixed' ? WEAPONS[idx % WEAPONS.length].id : mode;
      const wDef = getWeaponById(nextW);
      b.activeWeapon = nextW;
      b.ammoMag = wDef.magSize;
      b.reloadTimer = 0;
      const custom = this.buildVariedBotCustomization(idx + 1, {
        primary: b.primaryColor,
        secondary: 0xf4f8ff,
        accent: b.trailColor,
        visor: 0x24e5ff,
      });
      applyCustomizationToRig(
        b.rig,
        custom,
        { id: 'bot', name: 'Bot', price: 0, primary: b.primaryColor, secondary: 0xf4f8ff, accent: b.trailColor, visor: 0x24e5ff, desc: '' },
        nextW,
        wSkin,
        'none',
        1,
        1,
        false,
      );
    });
    this.audio.play('reload', 0.1);
    this.emit('killFeed', `🔫 OWNER EQUIPPED ALL BOTS: ${mode.toUpperCase()}!`);
    this.emitHud();
  }

  setAutoRegenMode(enabled: boolean): void {
    this.autoRegen = enabled;
    this.emit('killFeed', enabled ? '❤️‍🔥 OWNER ENABLED AUTO-REGEN AURA!' : '❤️‍🔥 AUTO-REGEN AURA OFF');
    this.emitHud();
  }

  isAutoRegenMode(): boolean {
    return this.autoRegen;
  }

  triggerCarpetAirstrike(): void {
    if (!this.ready || !this.player || this.screen !== 'playing') return;
    const fwdX = -Math.sin(this.cameraYaw);
    const fwdZ = -Math.cos(this.cameraYaw);
    const limX = Math.max(8, this.arena.boundsHalfX - 2);
    const limZ = Math.max(8, this.arena.boundsHalfZ - 2);
    const meteorMat = this.getSharedBasicMat(0xff3b9a);
    const ringMat = this.getSharedTransBasicMat(0xffd62e, 0.52);
    for (let i = 1; i <= 6; i++) {
      const tx = Math.max(-limX, Math.min(limX, this.player.x + fwdX * (i * 4.8) + (Math.random() - 0.5) * 2.2));
      const tz = Math.max(-limZ, Math.min(limZ, this.player.z + fwdZ * (i * 4.8) + (Math.random() - 0.5) * 2.2));
      const gy = this.arena.getGroundHeight(tx, tz, 10);
      const mesh = new THREE.Mesh(this.sharedMeteorGeom, meteorMat);
      mesh.position.set(tx, gy + 16 + i * 3.5, tz);
      this.scene.add(mesh);

      const ringMesh = new THREE.Mesh(this.sharedMeteorRingGeom, ringMat);
      ringMesh.position.set(tx, gy + 0.12, tz);
      this.scene.add(ringMesh);
      this.meteors.push({ x: tx, y: gy + 16 + i * 3.5, z: tz, vy: 28, mesh, ringMesh });
    }
    this.triggerImpactEffect(0.28, 0.42, 'blast');
    this.audio.play('explosion', 0.1);
    this.emit('killFeed', '💣 OWNER CALLED CARPET AIRSTRIKE!');
    this.emitHud();
  }

  reviveAllBotsAdmin(): void {
    if (!this.ready || this.screen !== 'playing') return;
    const deadBots = this.combatants.filter((c) => !c.isPlayer && !c.alive && !c.isDummy);
    const safeSpanX = Math.max(8, this.arena.boundsHalfX - 5);
    const safeSpanZ = Math.max(8, this.arena.boundsHalfZ - 5);
    for (const c of deadBots) {
      const ang = Math.random() * Math.PI * 2;
      const r = this.isZoneMode() ? Math.min(safeSpanX * 0.75, Math.max(6, this.zoneRadius * 0.65)) : safeSpanX * 0.65;
      c.x = Math.max(-safeSpanX, Math.min(safeSpanX, this.zoneCenterX + Math.cos(ang) * r));
      c.z = Math.max(-safeSpanZ, Math.min(safeSpanZ, this.zoneCenterZ + Math.sin(ang) * r));
      c.y = this.arena.getGroundHeight(c.x, c.z, 10);
      c.hp = c.maxHp;
      c.armorHp = 50;
      c.shieldHp = 50;
      c.alive = true;
      c.respawnTimer = 0;
      c.rig.root.visible = true;
      c.rig.root.position.set(c.x, c.y, c.z);
      if (c.billboard) c.billboard.update(1);
      this.arena.resolveCircleCollisions(c, 0.72);
      this.spawnSparks(c.x, c.y + 1.0, c.z, 0x39f076, 8);
    }
    if (deadBots.length === 0 && this.combatants.filter((c) => !c.isPlayer && c.alive).length < 4) {
      this.spawnExtraBots(5);
    } else {
      this.audio.play('heal', 0.1);
      this.emit('killFeed', `🤖 OWNER REVIVED ${deadBots.length} ELIMINATED BOTS!`);
      this.emitHud();
    }
  }

  forceFinalCircleAdmin(): void {
    if (!this.ready || this.screen !== 'playing') return;
    if (this.isZoneMode()) {
      this.phaseIndex = ZONE_PHASES.length - 1;
      this.zoneRadius = 7.5;
      this.phaseStartRadius = 7.5;
      this.zoneFinalHold = true;
      this.phaseState = 'wait';
      this.phaseTimer = 0;
      this.arena.update(0, this.zoneRadius, this.zoneCenterX, this.zoneCenterZ, this.zoneRadius, this.zoneCenterX, this.zoneCenterZ, true);
    }
    this.triggerOvertime();
    this.triggerImpactEffect(0.35, 0.6, 'vortex');
    this.emit('killFeed', '⚡ OWNER SNAPPED ZONE TO FINAL CIRCLE + OVERTIME!');
    this.emitHud();
  }

  evolveEquippedPetDiamondAdmin(): void {
    const save = this.getSave();
    const pet = getPetById(save.equippedPet);
    if (!save.petStars) save.petStars = {};
    if (!save.petCopies) save.petCopies = {};
    if (!save.petVariants) save.petVariants = {};
    save.petStars[pet.id] = 5;
    save.petCopies[pet.id] = Math.max(save.petCopies[pet.id] ?? 1, 10);
    save.petVariants[pet.id] = 'Diamond';
    this.refreshLoadout();
    this.audio.play('rank_up', 0.25);
    this.emit('killFeed', `💎 OWNER EVOLVED ${pet.name.toUpperCase()} TO ★5 DIAMOND!`);
    this.emitHud();
  }

  getLiveCombatantsAdmin(): Array<{
    id: string;
    name: string;
    isPlayer: boolean;
    team: string;
    hp: number;
    maxHp: number;
    shieldHp: number;
    elims: number;
    grenades: number;
    alive: boolean;
  }> {
    return this.combatants.map((c) => ({
      id: c.id,
      name: c.name,
      isPlayer: c.isPlayer,
      team: c.team,
      hp: Math.round(c.hp),
      maxHp: Math.round(c.maxHp),
      shieldHp: Math.round(c.shieldHp),
      elims: c.elims,
      grenades: c.isPlayer ? this.playerGrenades : c.grenades,
      alive: c.alive,
    }));
  }

  setCombatantStatsAdmin(
    id: string,
    patch: { hp?: number; maxHp?: number; shieldHp?: number; grenades?: number; speedMult?: number; damageMult?: number },
  ): void {
    const c = this.combatants.find((x) => x.id === id);
    if (!c) return;
    if (isPermanentOwner(c.name)) {
      const reducesStats =
        (patch.hp !== undefined && patch.hp < c.hp) ||
        (patch.maxHp !== undefined && patch.maxHp < c.maxHp) ||
        (patch.shieldHp !== undefined && patch.shieldHp < c.shieldHp) ||
        (patch.speedMult !== undefined && patch.speedMult < c.speedMult) ||
        (patch.damageMult !== undefined && patch.damageMult < c.damageMult);
      if (reducesStats) {
        this.emit('killFeed', '🛡️ Cannot reduce or strip stats of the permanent Owner!');
        return;
      }
    }
    if (patch.maxHp !== undefined) c.maxHp = Math.max(10, Math.min(2000, patch.maxHp));
    if (patch.hp !== undefined) c.hp = Math.max(0, Math.min(c.maxHp, patch.hp));
    if (patch.shieldHp !== undefined) {
      c.shieldMaxHp = Math.max(c.shieldMaxHp, patch.shieldHp);
      c.shieldHp = Math.max(0, Math.min(250, patch.shieldHp));
      c.armorHp = c.shieldHp;
    }
    if (patch.grenades !== undefined) {
      if (c.isPlayer) this.playerGrenades = Math.max(0, Math.min(99, patch.grenades));
      else c.grenades = Math.max(0, Math.min(99, patch.grenades));
    }
    if (patch.speedMult !== undefined) c.speedMult = Math.max(0.2, Math.min(3.5, patch.speedMult));
    if (patch.damageMult !== undefined) c.damageMult = Math.max(0.2, Math.min(5.0, patch.damageMult));
    if (c.billboard) c.billboard.update(c.hp / c.maxHp);
    this.emit('killFeed', `🛠️ OWNER UPDATED ${c.name.toUpperCase()} LIVE STATS!`);
    this.emitHud();
  }

  kickCombatantById(id: string): boolean {
    const c = this.combatants.find((x) => x.id === id);
    if (!c) return false;
    if (isPermanentOwner(c.name)) {
      this.emit('killFeed', '🛡️ Cannot ban or kick the permanent Owner!');
      return false;
    }

    if (this.screen === 'playing') {
      if (c.isPlayer) {
        this.emit('killFeed', '⛔ KICKED BY OWNER — DISCONNECTED FROM MATCH!');
        this.emit('kickedByOwner', { targetName: c.name, isPlayer: true });
        this.returnToLobby();
        return true;
      }
      c.alive = false;
      c.respawnTimer = 99999;
      this.spawnSparks(c.x, c.y + 1.1, c.z, c.primaryColor, 12);
      this.scene.remove(c.rig.root);
      this.combatants = this.combatants.filter((x) => x.id !== id);
      for (const other of this.combatants) {
        if (other.aiTargetId === id) other.aiTargetId = null;
      }
      if (this.bountyTargetId === id) {
        this.bountyTargetId = null;
        this.assignNextBountyTarget(true);
      }
      this.emit('killFeed', `👢 ${c.name.toUpperCase()} KICKED BY OWNER!`);
      this.emit('kickedByOwner', { targetName: c.name, isPlayer: false });
      this.emitHud();
      return true;
    }

    if (c.isPlayer) {
      this.emit('kickedByOwner', { targetName: c.name, isPlayer: true });
      return true;
    }
    c.alive = false;
    this.scene.remove(c.rig.root);
    this.combatants = this.combatants.filter((x) => x.id !== id);
    this.emit('kickedByOwner', { targetName: c.name, isPlayer: false });
    return true;
  }

  kickCombatantByName(nickname: string): boolean {
    if (isPermanentOwner(nickname)) {
      this.emit('killFeed', '🛡️ Cannot ban or kick the permanent Owner!');
      return false;
    }
    const lower = nickname.trim().toLowerCase();
    if (!lower) return false;
    const matches = this.combatants.filter(
      (c) =>
        !isPermanentOwner(c.name) &&
        (c.name.trim().toLowerCase() === lower || c.name.trim().toLowerCase().includes(lower)),
    );
    if (matches.length === 0) return false;
    let kickedAny = false;
    for (const m of matches) {
      if (this.kickCombatantById(m.id)) kickedAny = true;
    }
    return kickedAny;
  }

  private ensureBountyMarker(): THREE.Group {
    if (this.bountyMarkerGroup) return this.bountyMarkerGroup;
    const g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.065, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xffd62e, transparent: true, opacity: 0.92 }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.08;
    ring.name = 'bountyRing';
    g.add(ring);

    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.22, 0.035, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xff3b9a, transparent: true, opacity: 0.8 }),
    );
    outerRing.rotation.x = Math.PI / 2;
    outerRing.position.y = 0.1;
    outerRing.name = 'bountyOuterRing';
    g.add(outerRing);

    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.28, 3.8, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffd62e,
        transparent: true,
        opacity: 0.26,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    pillar.position.y = 1.9;
    pillar.name = 'bountyPillar';
    g.add(pillar);

    const diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshBasicMaterial({ color: 0xffd62e }),
    );
    diamond.position.y = 2.65;
    diamond.name = 'bountyDiamond';
    g.add(diamond);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.045, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xff3b9a }),
    );
    halo.position.y = 2.65;
    halo.name = 'bountyHalo';
    g.add(halo);

    g.visible = false;
    this.scene.add(g);
    this.bountyMarkerGroup = g;
    return g;
  }

  private assignNextBountyTarget(announce = false): void {
    if (this.roomConfig.mode !== 'bounty') {
      this.bountyTargetId = null;
      if (this.bountyMarkerGroup) this.bountyMarkerGroup.visible = false;
      return;
    }
    const candidates = this.combatants.filter(
      (c) => !c.isPlayer && c.alive && !c.isDummy && (this.player?.team === 'solo' || c.team !== this.player?.team),
    );
    if (candidates.length === 0) {
      this.bountyTargetId = null;
      if (this.bountyMarkerGroup) this.bountyMarkerGroup.visible = false;
      return;
    }
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    this.bountyTargetId = pick.id;
    const marker = this.ensureBountyMarker();
    marker.visible = true;
    marker.position.set(pick.x, pick.y, pick.z);
    if (announce) {
      this.emit('killFeed', `🎯 NEW BOUNTY TARGET: ${pick.name.toUpperCase()} (+${BOUNTY_GEM_REWARD} 💎)!`);
    }
  }

  private updateBountyMarker(dt: number): void {
    if (this.roomConfig.mode !== 'bounty' || this.screen !== 'playing') {
      if (this.bountyMarkerGroup) this.bountyMarkerGroup.visible = false;
      return;
    }
    let target = this.bountyTargetId
      ? this.combatants.find((c) => c.id === this.bountyTargetId && c.alive)
      : undefined;
    if (!target) {
      this.assignNextBountyTarget(false);
      target = this.bountyTargetId
        ? this.combatants.find((c) => c.id === this.bountyTargetId && c.alive)
        : undefined;
    }
    if (!target) {
      if (this.bountyMarkerGroup) this.bountyMarkerGroup.visible = false;
      return;
    }
    const marker = this.ensureBountyMarker();
    marker.visible = true;
    this.bountyMarkerPhase += dt * 4.5;
    const scale = target.isBoss ? 1.65 : 1.0;
    marker.position.set(target.x, target.y, target.z);
    marker.scale.setScalar(scale);

    const ring = marker.getObjectByName('bountyRing');
    const outer = marker.getObjectByName('bountyOuterRing');
    const diamond = marker.getObjectByName('bountyDiamond');
    const halo = marker.getObjectByName('bountyHalo');
    const pulse = 1 + Math.sin(this.bountyMarkerPhase * 1.6) * 0.14;
    if (ring) {
      ring.scale.setScalar(pulse);
      ring.rotation.z += dt * 2.5;
    }
    if (outer) {
      outer.scale.setScalar(1.06 - Math.sin(this.bountyMarkerPhase * 1.6) * 0.1);
      outer.rotation.z -= dt * 1.8;
    }
    if (diamond) {
      diamond.position.y = 2.65 + Math.sin(this.bountyMarkerPhase) * 0.18;
      diamond.rotation.y += dt * 3.4;
    }
    if (halo) {
      halo.position.y = 2.65 + Math.sin(this.bountyMarkerPhase) * 0.18;
      halo.rotation.x += dt * 2.8;
      halo.rotation.y += dt * 2.1;
    }
  }

  // Mobile Touch Input Bridges
  setMobileMoveInput(x: number, y: number): void {
    this.mobileMoveX = Math.max(-1, Math.min(1, x));
    this.mobileMoveY = Math.max(-1, Math.min(1, y));
  }

  setMobileFire(active: boolean): void {
    this.mobileFireActive = active;
  }

  triggerMobileJump(): void {
    this.mobileJumpQueued = true;
  }

  setMobileSprint(active: boolean): void {
    this.mobileSprintActive = active;
  }

  triggerMobileSlide(): void {
    this.mobileSlideQueued = true;
    this.tryStartSlide();
  }

  triggerMobileReload(): void {
    this.startReload();
  }

  triggerMobileGrenade(): void {
    this.throwGrenade();
  }

  setOnLobbyInspectChange(cb?: (active: boolean) => void): void {
    this.onLobbyInspectChange = cb;
  }

  isLobbyInspecting(): boolean {
    return this.lobbyInspectState.active;
  }

  cancelLobbyInspect(immediate = false): void {
    this.lobbyInspectState.active = false;
    if (immediate) {
      this.lobbyInspectState.elapsed = 0;
      this.lobbyInspectState.weight = 0;
      this.lobbyInspectState.sparkAccum = 0;
    }
    if (this.lobbyInspectWasActive !== this.lobbyInspectState.active) {
      this.lobbyInspectWasActive = this.lobbyInspectState.active;
      this.onLobbyInspectChange?.(false);
    }
  }

  triggerWeaponInspect(): void {
    if (this.screen === 'title' && !this.customizePreview && this.player) {
      this.cancelEmote();
      if (this.lobbyInspectState.active) {
        this.lobbyInspectState.active = false;
        this.audio.play('ui', -0.1);
      } else {
        this.lobbyInspectState.active = true;
        this.lobbyInspectState.elapsed = 0;
        this.lobbyInspectState.sparkAccum = 0;
        const save = this.getSave();
        if (this.isMeleeOnlyMap()) {
          const mDef = getMeleeWeaponById(this.getEffectivePlayerMeleeId(save));
          const mSkin = getMeleeSkinById(save.equippedMeleeSkin ?? 'steel_edge');
          const isEvoMelee = mDef.rarity === 'Evo' || mSkin.rarity === 'Evo';
          this.audio.play(isEvoMelee ? 'enchant' : 'melee_slash', 0.25);
          this.spawnSparks(
            this.player.x,
            this.player.y + 1.45,
            this.player.z + 0.35,
            isEvoMelee ? 0xffd62e : mSkin.glowColor || mDef.glowColor,
            isEvoMelee ? 12 : 7,
          );
        } else {
          const wDef = getWeaponById(this.previewWeapon || this.activeWeapon);
          if (wDef.isEvo) {
            this.audio.play('enchant');
          } else {
            this.audio.play('ui', 0.28);
          }
          const sparkCol = wDef.isEvo ? wDef.color : getWeaponSkinById(save.equippedWeaponSkin).glowColor;
          this.spawnSparks(this.player.x, this.player.y + 1.45, this.player.z + 0.35, sparkCol, wDef.isEvo ? 12 : 6);
        }
      }
      if (this.lobbyInspectWasActive !== this.lobbyInspectState.active) {
        this.lobbyInspectWasActive = this.lobbyInspectState.active;
        this.onLobbyInspectChange?.(this.lobbyInspectState.active);
      }
      return;
    }
    if (this.screen !== 'playing' || this.paused || !this.player?.alive || this.reloading) return;
    if (this.fpsViewmodel) {
      this.fpsViewmodel.inspectTimer = 1.5;
      this.audio.play(this.isMeleeOnlyMap() ? 'melee_slash' : 'ui', 0.25);
    }
  }

  triggerEmote(emote: EmoteId): void {
    if (!this.player) return;
    if (this.screen === 'playing' && (!this.player.alive || this.killCamTimer > 0)) return;
    this.cancelLobbyInspect(true);
    this.player.emoteId = emote;
    this.player.emoteTimer = 2.6;
    this.player.emotePhase = 0;
    this.audio.play('ui', 0.3);
    if (this.screen === 'playing') {
      this.emit('killFeed', `💃 ${this.player.name} performed ${emote.toUpperCase()}!`);
    }
    this.emitHud();
  }

  cancelEmote(): void {
    if (this.player && (this.player.emoteTimer ?? 0) > 0) {
      this.player.emoteTimer = 0;
      this.player.emoteId = null;
    }
  }

  useArmorPlate(): void {
    if (this.screen !== 'playing' || this.paused || !this.player?.alive) return;
    if (this.plateUseCd > 0) return;
    const armorStats = getEffectiveArmorStats(this.getSave());
    const maxS = Math.max(100, armorStats.maxShield);
    if (this.armorPlates <= 0 && !this.godMode) {
      this.emit('killFeed', '🛡️ NO ARMOR PLATES LEFT — LOOT ENEMIES OR DROPS!');
      this.audio.play('ui', -0.3);
      return;
    }
    if (this.player.armorHp >= maxS && this.player.shieldHp >= maxS) {
      this.emit('killFeed', '🛡️ SHIELD ALREADY FULL!');
      return;
    }
    if (!this.godMode) this.armorPlates = Math.max(0, this.armorPlates - 1);
    this.plateUseCd = 0.75;
    this.platesUsedCount += 1;
    this.player.armorHp = Math.min(maxS, this.player.armorHp + 45);
    this.player.shieldMaxHp = maxS;
    this.player.shieldHp = Math.min(maxS, Math.max(this.player.shieldHp, this.player.armorHp));
    if (this.fpsViewmodel) this.fpsViewmodel.abilityPulse = 0.35;
    this.audio.play('plate');
    this.emitWorldPopup(this.player.x, this.player.y + 2.0, this.player.z, '+45 ARMOR SHIELD!', 'vortex');
    this.emitHud();
  }

  skipKillCam(): void {
    if (this.killCamTimer <= 0) return;
    this.killCamTimer = 0;
    this.killCamInfo = null;
    this.finishMatch(this.pendingPlacement, this.pendingTeamWon);
  }

  private resetWeaponAmmo(): void {
    const save = this.getSave();
    const armorStats = getEffectiveArmorStats(save);
    const clanBonus = getClanUpgradeBonuses(save);
    const meleeOnly = this.isMeleeOnlyMap();
    for (const w of WEAPONS) {
      this.weaponAmmo[w.id] = { mag: w.magSize, reserve: w.reserveMax };
    }
    this.reloading = false;
    this.reloadTimer = 0;
    this.maxGrenades = meleeOnly ? 0 : 3 + clanBonus.extraGrenades;
    this.playerGrenades = this.maxGrenades;
    this.grenadeCd = 0;
    this.maxArmorPlates = armorStats.maxPlates;
    this.armorPlates = armorStats.startPlates;
    this.plateUseCd = 0;
  }

  private refillAmmoFromPickup(magCount = 1, addGrenade = false): void {
    for (const w of WEAPONS) {
      const slot = this.weaponAmmo[w.id];
      slot.reserve = Math.min(w.reserveMax, slot.reserve + w.magSize * magCount);
    }
    if (addGrenade && !this.isMeleeOnlyMap()) {
      this.playerGrenades = Math.min(this.maxGrenades, this.playerGrenades + 1);
    }
  }

  startReload(): void {
    if (this.isMeleeOnlyMap()) return;
    if (this.screen !== 'playing' || this.paused || !this.player?.alive) return;
    if (this.reloading) return;
    const wDef = getWeaponById(this.activeWeapon);
    const slot = this.weaponAmmo[this.activeWeapon];
    if (slot.mag >= wDef.magSize) return;
    const isTraining = this.roomConfig.mode === 'training';
    if (!this.godMode && !this.infiniteAmmo && !isTraining && slot.reserve <= 0) {
      this.emit('killFeed', `⚠️ OUT OF RESERVE AMMO FOR ${wDef.shortName}! SWITCH TO PISTOL [5]!`);
      this.audio.play('ui', -0.35);
      return;
    }
    if (this.fpsViewmodel) this.fpsViewmodel.inspectTimer = 0;
    this.reloading = true;
    const streakReloadScale = this.killStreak >= 3 ? 0.72 : 1.0;
    const enchantReloadScale = (this.getSave().equippedWeaponEnchant ?? 'none') === 'swift_reload' ? 0.72 : 1.0;
    const evoReloadScale = wDef.isEvo ? getEvoGunStats(wDef, getEvoGunLevel(this.getSave(), wDef.id)).reloadMult : 1.0;
    const dur = this.instantReload ? 0.05 : wDef.reloadTime * streakReloadScale * enchantReloadScale * evoReloadScale;
    this.reloadDuration = dur;
    this.reloadTimer = dur;
    this.audio.play('reload', 0.05);
    this.emitHud();
  }

  private finishReload(): void {
    const wDef = getWeaponById(this.activeWeapon);
    const slot = this.weaponAmmo[this.activeWeapon];
    const needed = wDef.magSize - slot.mag;
    const isTraining = this.roomConfig.mode === 'training';
    if (this.godMode || this.infiniteAmmo || isTraining) {
      slot.mag = wDef.magSize;
    } else {
      const loaded = Math.min(needed, slot.reserve);
      slot.mag += loaded;
      slot.reserve -= loaded;
    }
    this.reloading = false;
    this.reloadTimer = 0;
    this.audio.play('reload', 0.25);
    this.emitHud();
  }

  private spawnGrenadeFromCombatant(
    c: Combatant,
    dir: THREE.Vector3,
    sx: number,
    sy: number,
    sz: number,
    throwSpeed = 23.5,
  ): void {
    const gGroup = new THREE.Group();
    if (!this.sharedGrenadeBodyMat) {
      this.sharedGrenadeBodyMat = new THREE.MeshToonMaterial({ color: 0x222c3c, gradientMap: getToonGradientMap() });
    }
    const body = new THREE.Mesh(this.sharedGrenadeBodyGeom, this.sharedGrenadeBodyMat);
    gGroup.add(body);
    const band = new THREE.Mesh(
      this.sharedGrenadeBandGeom,
      this.getSharedBasicMat(c.isPlayer ? 0xff4c29 : 0xff3b9a),
    );
    band.rotation.x = Math.PI / 2;
    gGroup.add(band);
    const blinkMesh = new THREE.Mesh(
      this.sharedGrenadeBlinkGeom,
      new THREE.MeshBasicMaterial({ color: 0xffd62e }),
    );
    blinkMesh.position.y = 0.24;
    gGroup.add(blinkMesh);
    gGroup.position.set(sx, sy, sz);
    this.scene.add(gGroup);

    this.grenades.push({
      ownerId: c.id,
      team: c.team,
      x: sx,
      y: sy,
      z: sz,
      vx: dir.x * throwSpeed + c.vx * 0.25,
      vy: dir.y * throwSpeed + 6.5,
      vz: dir.z * throwSpeed + c.vz * 0.25,
      fuse: 1.55,
      bounced: false,
      mesh: gGroup,
      blinkMesh,
    });
    if (c.isPlayer || Math.hypot(c.x - this.player.x, c.z - this.player.z) < 28) {
      this.audio.play('grenade_throw', c.isPlayer ? 0.05 : -0.1);
    }
  }

  throwGrenade(): void {
    if (this.isMeleeOnlyMap()) return;
    if (this.screen !== 'playing' || this.paused || !this.player?.alive) return;
    if (this.matchCountdown > 0 || this.grenadeCd > 0) return;
    const isTraining = this.roomConfig.mode === 'training';
    if (!this.godMode && !this.infiniteGrenades && !isTraining && this.playerGrenades <= 0) {
      this.emit('killFeed', '💣 NO GRENADES LEFT — ELIMINATE ENEMIES OR LOOT SUPPLY DROPS!');
      this.audio.play('ui', -0.3);
      return;
    }
    if (!this.godMode && !this.infiniteGrenades && !isTraining) {
      this.playerGrenades -= 1;
    }
    this.grenadeCd = 0.65;

    const p = this.player;
    this._tmpEuler.set(this.cameraPitch, this.cameraYaw, 0, 'YXZ');
    const dir = this._tmpV1.set(0, 0, -1).applyEuler(this._tmpEuler).normalize();
    const sx = p.x + dir.x * 0.6;
    const sy = p.y + this.currentEyeHeight - 0.15;
    const sz = p.z + dir.z * 0.6;
    this.spawnGrenadeFromCombatant(p, dir, sx, sy, sz, 23.5);
    if (this.fpsViewmodel) this.fpsViewmodel.abilityPulse = 0.3;
    this.emitHud();
  }

  private updateGrenades(dt: number): void {
    this.grenadeCd = Math.max(0, this.grenadeCd - dt);
    const grav = this.lowGravity ? 9.2 : 24;
    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const g = this.grenades[i];
      g.fuse -= dt;
      g.vy -= grav * dt;

      const nx = g.x + g.vx * dt;
      const ny = g.y + g.vy * dt;
      const nz = g.z + g.vz * dt;

      // Bounce off walls/barriers
      if (this.arena.hitBarrierAtPoint(nx, g.y, nz, 0.24) || this.arena.hitSolidDeckAtPoint(nx, g.y, nz)) {
        g.vx *= -0.45;
        g.vz *= -0.45;
      } else {
        g.x = nx;
        g.z = nz;
      }

      const groundY = this.arena.getGroundHeight(g.x, g.z, g.y + 0.3) + 0.2;
      if (ny <= groundY) {
        g.y = groundY;
        if (!g.bounced && Math.abs(g.vy) > 3.5) {
          g.vy = -g.vy * 0.42;
          g.vx *= 0.68;
          g.vz *= 0.68;
          g.bounced = true;
          this.audio.play('hit', -0.2);
        } else {
          g.vy = 0;
          g.vx *= Math.exp(-8 * dt);
          g.vz *= Math.exp(-8 * dt);
        }
      } else {
        g.y = ny;
      }

      g.mesh.position.set(g.x, g.y, g.z);
      g.mesh.rotation.x += dt * 7;
      g.mesh.rotation.z += dt * 5;
      const blinkOn = Math.floor(g.fuse * 14) % 2 === 0;
      (g.blinkMesh.material as THREE.MeshBasicMaterial).color.setHex(blinkOn ? 0xff2244 : 0xffd62e);

      // Direct hit on an enemy detonates immediately
      let directHit = false;
      for (const c of this.combatants) {
        if (!c.alive || c.id === g.ownerId) continue;
        if (g.team !== 'solo' && c.team === g.team) continue;
        if (Math.hypot(c.x - g.x, c.z - g.z) < 1.15 && Math.abs(c.y + 1.0 - g.y) < 1.15) {
          directHit = true;
          break;
        }
      }

      if (g.fuse <= 0 || directHit) {
        this.explodeGrenade(g);
        this.scene.remove(g.mesh);
        this.grenades.splice(i, 1);
      }
    }
  }

  private explodeGrenade(g: GrenadeEntity): void {
    const clanBonus = g.ownerId === 'player' ? getClanUpgradeBonuses(this.getSave()) : null;
    const blastRadius = 6.8 * (clanBonus?.grenadeRadiusMult ?? 1);
    const owner = this.combatants.find((c) => c.id === g.ownerId);
    const dmgMult = owner ? owner.damageMult : 1.0;

    const ringMesh = this.acquireShockwaveRing(0xff5a1f, 0.9);
    ringMesh.position.set(g.x, g.y + 0.15, g.z);
    this.scene.add(ringMesh);
    this.shockwaves.push({ x: g.x, y: g.y + 0.15, z: g.z, life: 0.45, maxLife: 0.45, maxRadius: blastRadius, mesh: ringMesh });
    this.spawnSparks(g.x, g.y + 0.4, g.z, 0xff7b24, 14);
    this.spawnSparks(g.x, g.y + 0.6, g.z, 0xffd62e, 8);
    this.audio.play('explosion', -0.05);

    const distToPlayer = Math.hypot(this.player.x - g.x, this.player.z - g.z);
    if (distToPlayer < 24) {
      this.triggerImpactEffect(
        Math.max(0.24, 0.62 * (1 - distToPlayer / 24)),
        Math.max(0.25, 0.88 * (1 - distToPlayer / 24)),
        'blast',
      );
    }

    for (const c of this.combatants) {
      if (!c.alive) continue;
      if (this.roomConfig.mode === 'apex_spire' && g.ownerId !== 'player' && !c.isPlayer) continue;
      if (!(this.chaosMode && g.ownerId !== 'player') && g.team !== 'solo' && c.team === g.team && c.id !== g.ownerId) continue;
      const dist = Math.hypot(c.x - g.x, c.y + 0.9 - g.y, c.z - g.z);
      if (dist <= blastRadius) {
        if (c.invulnTime > 0) {
          if (c.isPlayer) this.emitDodgeFeedback(c);
          continue;
        }
        const falloff = 1 - (dist / blastRadius) * 0.65;
        const selfScale = c.id === g.ownerId ? 0.45 : 1.0;
        const dmg = 82 * falloff * dmgMult * selfScale;
        this.applyDamage(c, dmg, g.ownerId, true, dist < 2.2, 'Frag Grenade');
        if (dist > 0.05) {
          const push = 14 * falloff;
          c.knockVx += ((c.x - g.x) / dist) * push;
          c.knockVz += ((c.z - g.z) / dist) * push;
          c.vy = Math.max(c.vy, 5.5 * falloff);
        }
      }
    }

    // Shatter nearby destructible cover barriers
    for (const b of this.arena.barriers) {
      if (!b.alive) continue;
      if (Math.hypot(b.x - g.x, b.z - g.z) <= blastRadius + 1.2) {
        const broken = this.arena.damageBarrier(b, 85);
        if (broken) {
          this.onBarrierShattered(b, g.ownerId === 'player');
        }
      }
    }
  }

  tryStartSlide(): void {
    if (this.screen !== 'playing' || this.paused || !this.player?.alive) return;
    if (this.slideTimer > 0 || this.slideCd > 0) return;
    if (!this.godMode && (this.exhausted || this.stamina < 18)) return;
    const p = this.player;
    const groundY = this.arena.getGroundHeight(p.x, p.z, p.y + 0.25);
    if (p.y > groundY + 0.35) return; // Must be grounded to slide

    if (!this.godMode) {
      this.stamina = Math.max(0, this.stamina - 20);
      this.staminaRegenDelay = 0.65;
      if (this.stamina <= 0.5) this.exhausted = true;
    }
    this.slideTimer = 0.54;
    this.slideCd = 0.85;

    const spd = Math.hypot(p.vx, p.vz);
    if (spd > 1.5) {
      this.slideDirX = p.vx / spd;
      this.slideDirZ = p.vz / spd;
    } else {
      this.slideDirX = -Math.sin(this.cameraYaw);
      this.slideDirZ = -Math.cos(this.cameraYaw);
    }
    this.spawnSparks(p.x, p.y + 0.2, p.z, p.trailColor, 8);
    this.audio.play('dash', -0.2);
  }

  applyMobileLook(dx: number, dy: number): void {
    if (this.screen !== 'playing' || this.paused) return;
    if (this.aimbotEnabled && this.aimbotTargetId !== null) return;
    this.lastPointerWasMouse = false;
    this.touchLookRecentlyUsedAt = this.matchTime;
    const sens = this.getSave().settings?.aimSensitivity ?? 1.0;
    this.cameraYaw -= dx * 0.0055 * sens;
    this.cameraPitch = Math.max(-1.05, Math.min(1.05, this.cameraPitch - dy * 0.0045 * sens));
  }

  refreshTouchControls(): void {
    this.updateTouchControls();
  }

  setCustomizePreview(active: boolean): void {
    this.customizePreview = active;
    if (active) this.cancelLobbyInspect(true);
    if (active && this.player) {
      this.player.rig.root.visible = true;
      this.fpsViewmodel.root.visible = false;
      this.refreshLoadout();
    } else if (!active) {
      const save = this.getSave();
      if (save.equippedWeapon && save.unlockedWeapons.includes(save.equippedWeapon)) {
        this.previewWeapon = save.equippedWeapon;
      }
      this.refreshLoadout();
    }
  }

  getPreviewAssets(): {
    fighterTemplate: THREE.Group | null;
    petTemplate: THREE.Group | null;
    petTemplates: Record<PetArchetype, THREE.Group> | null;
  } {
    return {
      fighterTemplate: this.ready ? this.fighterTemplate : null,
      petTemplate: this.ready ? this.petTemplates.beast : null,
      petTemplates: this.ready ? this.petTemplates : null,
    };
  }

  private clearTransientWorldEntities(): void {
    this.botLosCache.clear();
    for (const p of this.projectiles) {
      this.scene.remove(p.mesh);
      if (this.projMeshPool.length < 100) this.projMeshPool.push(p.mesh);
    }
    this.projectiles = [];
    for (const g of this.grenades) this.scene.remove(g.mesh);
    this.grenades = [];
    for (const b of this.beams) this.scene.remove(b.mesh);
    this.beams = [];
    for (const t of this.traps) this.scene.remove(t.group);
    this.traps = [];
    for (const s of this.shockwaves) {
      this.scene.remove(s.mesh);
      this.releaseShockwaveRing(s.mesh);
    }
    this.shockwaves = [];
    for (const h of this.healPacks) this.scene.remove(h.group);
    this.healPacks = [];
    for (const ap of this.armorPlatePickups) this.scene.remove(ap.group);
    this.armorPlatePickups = [];
    for (const sd of this.supplyDrops) this.scene.remove(sd.group);
    this.supplyDrops = [];
    for (const d of this.debris) {
      this.scene.remove(d.mesh);
      this.releaseDebrisMesh(d.mesh);
    }
    this.debris = [];
    for (const sc of this.shellCasings) {
      this.scene.remove(sc.mesh);
      if (this.casingMeshPool.length < 36) this.casingMeshPool.push(sc.mesh);
    }
    this.shellCasings = [];
    for (const a of this.afterimages) {
      this.scene.remove(a.mesh);
      this.releaseAfterimageMesh(a.mesh);
    }
    this.afterimages = [];
    for (const f of this.footstepRipples) {
      this.scene.remove(f.mesh);
      if (this.footstepPool.length < 24) this.footstepPool.push(f.mesh);
      else (f.mesh.material as THREE.Material).dispose();
    }
    this.footstepRipples = [];
    for (const m of this.meteors) {
      this.scene.remove(m.mesh);
      this.scene.remove(m.ringMesh);
    }
    this.meteors = [];
    this.gunfirePings = [];
    for (const fw of this.fireworks) {
      this.scene.remove(fw.mesh);
    }
    this.fireworks = [];
    for (const lm of this.lobbyMotes) {
      this.scene.remove(lm.mesh);
      (lm.mesh.material as THREE.Material).dispose();
    }
    this.lobbyMotes = [];
    for (const sp of this.spellProjectiles) {
      this.scene.remove(sp.mesh);
    }
    this.spellProjectiles = [];
    for (const hz of this.hexZones) {
      this.scene.remove(hz.group);
    }
    this.hexZones = [];
    for (const vfx of this.evoCombatVfx) {
      this.scene.remove(vfx.group);
      for (const d of vfx.disposables) d.dispose();
    }
    this.evoCombatVfx = [];
    this.bountyTargetId = null;
    if (this.bountyMarkerGroup) this.bountyMarkerGroup.visible = false;
  }

  private clearDynamicEntities(): void {
    for (const c of this.combatants) {
      this.scene.remove(c.rig.root);
    }
    this.combatants = [];
    if (this.playerPet) this.scene.remove(this.playerPet.group);
    this.clearTransientWorldEntities();
  }

  private spawnMatchEntities(isLobbyPreview: boolean): void {
    this.clearDynamicEntities();
    const isApexSpireMatch = this.roomConfig.mode === 'apex_spire' && !isLobbyPreview;
    if (isApexSpireMatch) {
      const theme = this.arena.buildTowerFloor(this.towerFloor);
      this.towerThemeName = theme.name;
      this.applyTowerFloorAtmosphere(this.towerFloor);
    } else if (this.arena.getMapId() !== this.roomConfig.mapId) {
      this.arena.buildMap(this.roomConfig.mapId);
      this.applyMapAtmosphere(this.roomConfig.mapId);
    } else {
      this.arena.resetBarriers();
    }
    const spawnZ = isApexSpireMatch
      ? 21.5
      : Math.min(27.5, Math.max(16, this.arena.boundsHalfZ - 8.5));
    this.arena.setLobbyPedestal(isLobbyPreview, this.roomConfig.mapId, 0, spawnZ);

    const save = this.getSave();
    const skin = getSkinById(save.equippedSkin);
    const weaponSkin = getWeaponSkinById(save.equippedWeaponSkin);
    const trail = getTrailById(save.equippedTrail);
    const petDef = getPetById(save.equippedPet);
    const petStars = save.petStars?.[petDef.id] ?? 1;
    const petVariant = save.petVariants?.[petDef.id] ?? 'Normal';
    const petMults = getEffectivePetMultipliers(petDef, petStars, petVariant);
    const clanBonus = getClanUpgradeBonuses(save);
    const armorStats = getEffectiveArmorStats(save);

    const diffMap: Record<string, number> = {
      chill: 0.15,
      standard: 0.45,
      pro: 0.78,
      nightmare: 1.0,
    };
    let skillScale = getRankDifficultyScale(save.mmr);
    if (this.botDifficultyOverride && this.botDifficultyOverride !== 'auto') {
      skillScale = diffMap[this.botDifficultyOverride] ?? skillScale;
    } else if (this.roomConfig.mode === 'private' && this.roomConfig.botDifficulty && this.roomConfig.botDifficulty !== 'auto') {
      skillScale = diffMap[this.roomConfig.botDifficulty] ?? skillScale;
    }

    const country = getServerCountryById(save.selectedCountry);
    const localNames = country.localBotNames;

    const effectiveMode =
      this.roomConfig.mode === 'private' ? this.roomConfig.privateSubMode : this.roomConfig.mode;
    const isTeams = effectiveMode === 'teams';
    const isTraining = this.roomConfig.mode === 'training';

    const ownedWeapons = save.unlockedWeapons ?? ['rifle'];
    const equippedPrimary: WeaponId =
      save.equippedWeapon && ownedWeapons.includes(save.equippedWeapon)
        ? save.equippedWeapon
        : (ownedWeapons[0] ?? 'rifle');
    if (effectiveMode !== 'escalation') {
      this.activeWeapon = equippedPrimary;
      this.previewWeapon = equippedPrimary;
    }

    const playerGroundY = this.arena.getGroundHeight(0, spawnZ, 10);
    const playerMaxHp = Math.round(105 * petMults.hpMult);
    this.player = createCombatant(
      'player',
      save.nickname,
      true,
      isTeams ? 'blue' : 'solo',
      0,
      playerGroundY,
      spawnZ,
      this.fighterTemplate,
      {
        primary: save.customization.topColor,
        secondary: skin.secondary,
        accent: save.customization.accentColor,
        visor: save.customization.accentColor,
      },
      trail,
      playerMaxHp,
      this.activeWeapon,
    );
    const meleeOnly = this.isMeleeOnlyMap();
    const playerMeleeId = this.getEffectivePlayerMeleeId(save);
    const playerMeleeSkin = getMeleeSkinById(save.equippedMeleeSkin ?? 'steel_edge');
    const meleeOverride = meleeOnly ? { meleeId: playerMeleeId, meleeSkin: playerMeleeSkin } : undefined;
    this.player.meleeWeaponId = playerMeleeId;
    this.player.meleeSkinId = playerMeleeSkin.id;
    this.player.meleeCd = 0;
    this.player.meleeSwingTimer = 0;
    this.player.meleeSwingDur = 0.28;
    this.player.meleeComboStep = 0;

    const initialRigWeapon = isLobbyPreview ? this.previewWeapon : this.activeWeapon;
    const initialWeaponSkin = getEffectiveWeaponSkinForWeapon(save.equippedWeaponSkin, initialRigWeapon);
    applyCustomizationToRig(
      this.player.rig,
      save.customization,
      skin,
      initialRigWeapon,
      initialWeaponSkin,
      save.equippedWeaponEnchant ?? 'none',
      getEvoGunLevel(save, initialRigWeapon),
      getEvoSkinLevel(save, skin.id),
      true,
      meleeOverride,
      save.equippedCharm ?? 'none',
    );
    this.player.speedMult = petMults.speedMult;
    this.player.damageMult = petMults.damageMult * clanBonus.damageMult;
    this.player.cooldownMult = petMults.cooldownMult * clanBonus.cooldownMult;
    this.player.healBonus = petMults.healBonus;
    this.player.yaw = Math.PI;
    const startShield = Math.min(armorStats.maxShield, armorStats.startShield + clanBonus.bonusShield);
    this.player.armorHp = startShield;
    this.player.shieldHp = startShield;
    this.player.shieldMaxHp = armorStats.maxShield;
    this.player.grenades = meleeOnly ? 0 : 3 + clanBonus.extraGrenades;
    this.player.dropSpecialActive = this.dropSpecialEnabled;
    if (this.bigHeadMode && this.player.rig.headPivot) {
      this.player.rig.headPivot.scale.setScalar(2.15);
    }
    this.arena.resolveCircleCollisions(this.player, 0.72);
    this.scene.add(this.player.rig.root);
    this.combatants.push(this.player);

    const petSkin = getPetSkinById(save.equippedPetSkin || 'classic');
    const petTmpl = this.petTemplates[petDef.archetype ?? 'beast'] ?? this.petTemplates.beast;
    this.playerPet = createPetCompanion(petTmpl, petDef, petVariant, petSkin);
    this.playerPet.x = this.player.x - 1.4;
    this.playerPet.y = 1.45;
    this.playerPet.z = this.player.z - 0.8;
    this.scene.add(this.playerPet.group);

    if (isLobbyPreview) {
      const moteColors = [0x24e5ff, 0xffd62e, 0xff3b9a, skin.accent];
      for (let m = 0; m < 16; m++) {
        const ang = (m / 16) * Math.PI * 2;
        const rad = 1.65 + (m % 4) * 0.35;
        const baseY = 0.4 + (m % 5) * 0.65;
        const mote = new THREE.Mesh(
          this.shardGeom,
          new THREE.MeshBasicMaterial({ color: moteColors[m % moteColors.length] }),
        );
        mote.scale.setScalar(0.16 + (m % 3) * 0.06);
        mote.position.set(this.player.x + Math.cos(ang) * rad, baseY, this.player.z + Math.sin(ang) * rad);
        this.scene.add(mote);
        this.lobbyMotes.push({
          mesh: mote,
          angle: ang,
          radius: rad,
          speed: 0.45 + (m % 4) * 0.18,
          baseY,
          phase: m * 0.7,
        });
      }
    }

    if (this.fpsViewmodel) {
      updateFirstPersonViewmodelAppearance(
        this.fpsViewmodel,
        weaponSkin,
        save.customization,
        this.activeWeapon,
        save.equippedWeaponEnchant ?? 'none',
        getEvoGunLevel(save, this.activeWeapon),
        meleeOverride,
        save.equippedCharm ?? 'none',
      );
      this.fpsViewmodel.root.visible = !isLobbyPreview;
      this.fpsViewmodel.inspectTimer = 0;
      this.fpsViewmodel.meleeSwingTimer = 0;
    }
    this.player.rig.root.visible = isLobbyPreview;

    if (isTraining && !isLobbyPreview) {
      // Spawn 6 Firing Range Target Dummies (3 stationary, 3 strafing)
      const dummyConfigs = [
        { x: -9, z: spawnZ - 12, amp: 0, spd: 0, label: 'TARGET 12m' },
        { x: 0, z: spawnZ - 16, amp: 0, spd: 0, label: 'TARGET 16m' },
        { x: 9, z: spawnZ - 22, amp: 0, spd: 0, label: 'TARGET 22m' },
        { x: -11, z: spawnZ - 20, amp: 4.5, spd: 1.7, label: 'STRAFER A' },
        { x: 0, z: spawnZ - 26, amp: 5.5, spd: 2.2, label: 'STRAFER B' },
        { x: 11, z: spawnZ - 30, amp: 4.0, spd: 1.5, label: 'STRAFER C' },
      ];
      for (let i = 0; i < dummyConfigs.length; i++) {
        const dc = dummyConfigs[i];
        const bx = Math.max(-this.arena.boundsHalfX + 3, Math.min(this.arena.boundsHalfX - 3, dc.x));
        const bz = Math.max(-this.arena.boundsHalfZ + 3, Math.min(this.arena.boundsHalfZ - 3, dc.z));
        const gy = this.arena.getGroundHeight(bx, bz, 8);
        const pal = { primary: 0xff7b24, secondary: 0xf8fbff, accent: 0xffd62e, visor: 0x24e5ff };
        const dummy = createCombatant(
          `dummy_${i}`,
          dc.label,
          false,
          'red',
          bx,
          gy,
          bz,
          this.fighterTemplate,
          pal,
          trail,
          140,
          'pistol',
        );
        dummy.isDummy = true;
        dummy.dummyBaseX = bx;
        dummy.dummyBaseZ = bz;
        dummy.dummyMoveAmp = dc.amp;
        dummy.dummyMoveSpeed = dc.spd;
        dummy.dummyPhase = i * 1.1;
        dummy.yaw = 0;
        if (this.bigHeadMode && dummy.rig.headPivot) dummy.rig.headPivot.scale.setScalar(2.15);
        this.arena.resolveCircleCollisions(dummy, 0.72);
        this.scene.add(dummy.rig.root);
        this.combatants.push(dummy);
      }
    } else if (this.roomConfig.mode === 'tournament' && !isLobbyPreview) {
      const opp = this.roomConfig.tournamentOpponent;
      const oppName = opp?.name ?? localNames[0];
      const oppWeapon = opp?.weapon ?? WEAPONS[0].id;
      const oppRound = opp?.round ?? 1;
      const oppMmr = opp?.mmr ?? Math.max(950, save.mmr);
      const pal = BOT_PALETTES[(opp?.paletteIndex ?? (oppRound - 1)) % BOT_PALETTES.length];
      const roundSkill = Math.min(1.0, Math.max(0.45, 0.48 + oppRound * 0.16 + getRankDifficultyScale(oppMmr) * 0.16));

      // Place player and tournament opponent on opposite halves for a fast, high-stakes duel
      this.player.x = 0;
      this.player.z = Math.min(24, Math.max(16, this.arena.boundsHalfZ * 0.56));
      this.player.y = this.arena.getGroundHeight(this.player.x, this.player.z, 10);
      this.arena.resolveCircleCollisions(this.player, 0.72);

      const ox = 0;
      const oz = -this.player.z;
      const gy = this.arena.getGroundHeight(ox, oz, 10);
      const oppMaxHp = Math.round(105 + oppRound * 12);
      const bot = createCombatant(
        opp?.id ?? `tourney_opp_${Date.now()}`,
        `[SEED #${opp?.seed ?? 2}] ${oppName}`,
        false,
        'solo',
        ox,
        gy,
        oz,
        this.fighterTemplate,
        pal,
        trail,
        oppMaxHp,
        oppWeapon,
      );
      bot.armorHp = 30 + oppRound * 15;
      bot.shieldHp = bot.armorHp;
      bot.shieldMaxHp = 100;
      bot.grenades = meleeOnly ? 0 : 3;
      bot.grenadeThrowCd = 3.0;
      const oppMeleeDef = MELEE_WEAPONS[(oppRound + 1) % MELEE_WEAPONS.length];
      const oppMeleeSkin = MELEE_SKINS[oppRound % MELEE_SKINS.length];
      bot.meleeWeaponId = oppMeleeDef.id;
      bot.meleeSkinId = oppMeleeSkin.id;
      bot.meleeCd = 0.5;
      bot.meleeSwingTimer = 0;
      bot.meleeSwingDur = 0.28;
      bot.meleeComboStep = 0;
      const botCustom = this.buildVariedBotCustomization(oppRound + 2, pal);
      applyCustomizationToRig(
        bot.rig,
        botCustom,
        { id: 'bot', name: 'Bot', price: 0, primary: pal.primary, secondary: pal.secondary, accent: pal.accent, visor: pal.visor, desc: '' },
        oppWeapon,
        getWeaponSkinById('cyber_cyan'),
        'none',
        1,
        1,
        false,
        meleeOnly ? { meleeId: oppMeleeDef.id, meleeSkin: oppMeleeSkin } : undefined,
      );
      if (this.bigHeadMode && bot.rig.headPivot) {
        bot.rig.headPivot.scale.setScalar(2.15);
      }
      bot.aiSkillScale = roundSkill;
      bot.speedMult = 1.0 + roundSkill * 0.16;
      bot.damageMult = 0.96 + roundSkill * 0.24;
      bot.fireCd = 0.45;
      bot.gravityCd = 2.0;
      bot.shieldCd = 2.5;
      bot.beamCd = 3.5;
      bot.yaw = 0;
      bot.aiTargetId = 'player';
      this.arena.resolveCircleCollisions(bot, 0.72);
      this.scene.add(bot.rig.root);
      this.combatants.push(bot);
    } else if (this.roomConfig.mode === 'boss_raid' && !isLobbyPreview) {
      this.bossPhase = 1;
      this.raidDamageDealt = 0;
      this.bossTimeLeft = 180;
      this.bossEnrageTrapTimer = 4.5;
      const bossX = 0;
      const bossZ = -Math.min(20, Math.max(12, this.arena.boundsHalfZ * 0.45));
      const bossY = this.arena.getGroundHeight(bossX, bossZ, 12);
      const bossPal = { primary: 0xdc2626, secondary: 0x111827, accent: 0xffd62e, visor: 0xff3b9a };
      const boss = createCombatant(
        'raid_boss',
        'APEX VORTEX TITAN',
        false,
        'red',
        bossX,
        bossY,
        bossZ,
        this.fighterTemplate,
        bossPal,
        trail,
        1850,
        'rifle',
      );
      boss.isBoss = true;
      boss.armorHp = 250;
      boss.shieldHp = 250;
      boss.shieldMaxHp = 650;
      boss.grenades = 5;
      boss.grenadeThrowCd = 3.5;
      boss.aiSkillScale = 0.86;
      boss.speedMult = 1.05;
      boss.damageMult = 1.38;
      boss.rig.root.scale.setScalar(1.9);
      applyCustomizationToRig(
        boss.rig,
        {
          bodyStyle: 'male',
          outfitType: 'armor',
          pantsType: 'cyber_leggings',
          shoeType: 'combat_boots',
          shoeColor: 0xffd62e,
          hairHelmet: 'mech_helm',
          hairColor: 0xffd62e,
          topColor: 0xdc2626,
          bottomColor: 0x111827,
          accentColor: 0xffd62e,
          skinTone: 0x2a1e2e,
          accessory: 'flame_halo',
        },
        { id: 'raid_boss_skin', name: 'Apex Titan', price: 0, primary: 0xdc2626, secondary: 0x111827, accent: 0xffd62e, visor: 0xff3b9a, desc: '' },
        'rifle',
        getWeaponSkinById('solar_flare'),
        'none',
        1,
        1,
        false,
        meleeOnly ? { meleeId: 'neon_scythe', meleeSkin: MELEE_SKINS[0] } : undefined,
      );
      this.arena.resolveCircleCollisions(boss, 1.15);
      this.scene.add(boss.rig.root);
      this.combatants.push(boss);
      this.bossId = boss.id;

      // Two initial escort drones
      for (let m = 0; m < 2; m++) {
        this.spawnRaidOrMonsterBot(`raid_escort_${m}`, `TITAN DRONE ${m + 1}`, m === 0 ? -9 : 9, bossZ + 3, 145, 0.72, false, meleeOnly, trail);
      }
    } else if (this.roomConfig.mode === 'apex_spire' && !isLobbyPreview) {
      this.bossId = null;
      this.spawnApexSpireWave(this.towerFloor);
    } else {
      this.bossId = null;
      this.towerWaveTotal = 0;
      // Guarantee at least 3 bots; NO auto-appointed Admin/Owner bots — Admin/Owner status is exclusive!
      const rawBots = this.roomConfig.mode === 'private' ? this.roomConfig.botCount : 11;
      const botCount = Math.max(3, Math.min(14, rawBots));
      const invited = this.roomConfig.mode === 'private' ? this.roomConfig.invitedFriends : [];
      const playerLevel = save.level ?? getPlayerLevelInfo(save.xp ?? 0).level;
      const levelScale = Math.max(0, Math.min(1, (playerLevel - 1) / 200));
      const combinedBotSkill = Math.max(0.08, Math.min(1.0, skillScale * 0.6 + levelScale * 0.4));
      const freshBotNames = generateMatchBotNames(botCount, localNames, this.lastMatchBotNames);
      const nextUsedBotNames = new Set<string>();
      const matchVisualSeed = Math.floor(Math.random() * 97);

      const spawnedBots: Combatant[] = [];
      for (let i = 0; i < botCount; i++) {
        const clusterIdx = Math.floor(i / 2);
        const clusterCount = Math.max(2, Math.ceil(botCount / 2));
        const baseAng = (clusterIdx / clusterCount) * Math.PI * 2 + 0.35;
        const pairSpread = i % 2 === 0 ? -0.18 : 0.18;
        const ang = baseAng + pairSpread;
        const r = 14 + (clusterIdx % 3) * 7 + (i % 2) * 3.5;
        let bx = Math.max(-this.arena.boundsHalfX + 4, Math.min(this.arena.boundsHalfX - 4, Math.cos(ang) * r));
        let bz = Math.max(-this.arena.boundsHalfZ + 4, Math.min(this.arena.boundsHalfZ - 4, Math.sin(ang) * r));
        if (Math.hypot(bx - this.player.x, bz - this.player.z) < 16) {
          bx = -bx;
          bz = -bz;
        }

        let team: 'solo' | 'blue' | 'red' = 'solo';
        if (isTeams) {
          team = i < Math.floor((botCount - 1) / 2) ? 'blue' : 'red';
        }

        const pal =
          team === 'blue'
            ? { primary: 0x1ea8ff, secondary: 0xf4fbff, accent: 0x24e5ff, visor: 0xffe66d }
            : team === 'red'
              ? { primary: 0xff3355, secondary: 0x22182b, accent: 0xff8a24, visor: 0xffd23f }
              : BOT_PALETTES[(i + matchVisualSeed) % BOT_PALETTES.length];

        const botName = i < invited.length ? invited[i] : (freshBotNames[i] ?? localNames[i % localNames.length]);
        if (i >= invited.length) nextUsedBotNames.add(botName);
        const botWeapon = WEAPONS[(i + matchVisualSeed) % WEAPONS.length].id;
        const groundY = this.arena.getGroundHeight(bx, bz, 8);
        const botMaxHp = Math.round(100 + combinedBotSkill * 32);
        const bot = createCombatant(
          `bot_${i}`,
          botName,
          false,
          team,
          bx,
          groundY,
          bz,
          this.fighterTemplate,
          pal,
          trail,
          botMaxHp,
          botWeapon,
        );
        bot.isAdminBot = false;
        const botArmor = Math.round(25 + combinedBotSkill * 55);
        bot.armorHp = botArmor;
        bot.shieldHp = botArmor;
        bot.shieldMaxHp = 100;
        bot.grenades = meleeOnly ? 0 : combinedBotSkill > 0.2 ? 3 : 2;
        bot.grenadeThrowCd = 2.0 + Math.random() * 2.0;
        const botMeleeDef = MELEE_WEAPONS[(i + matchVisualSeed) % MELEE_WEAPONS.length];
        const botMeleeSkin = MELEE_SKINS[(i * 2 + matchVisualSeed) % MELEE_SKINS.length];
        bot.meleeWeaponId = botMeleeDef.id;
        bot.meleeSkinId = botMeleeSkin.id;
        bot.meleeCd = 0.4 + Math.random() * 0.45;
        bot.meleeSwingTimer = 0;
        bot.meleeSwingDur = 0.28;
        bot.meleeComboStep = 0;
        const botCustom = this.buildVariedBotCustomization(i + 1 + matchVisualSeed, pal);
        const botWeaponSkin = WEAPON_SKINS[(i * 3 + matchVisualSeed) % WEAPON_SKINS.length];
        applyCustomizationToRig(
          bot.rig,
          botCustom,
          { id: 'bot', name: 'Bot', price: 0, primary: pal.primary, secondary: pal.secondary, accent: pal.accent, visor: pal.visor, desc: '' },
          botWeapon,
          botWeaponSkin,
          'none',
          1,
          1,
          false,
          meleeOnly ? { meleeId: botMeleeDef.id, meleeSkin: botMeleeSkin } : undefined,
        );
        if (this.bigHeadMode && bot.rig.headPivot) {
          bot.rig.headPivot.scale.setScalar(2.15);
        }
        bot.aiSkillScale = combinedBotSkill;
        bot.speedMult = 0.98 + combinedBotSkill * 0.2;
        bot.damageMult = 0.94 + combinedBotSkill * 0.3;
        bot.fireCd = 0.4 + Math.random() * 0.5;
        bot.gravityCd = 2.0 + Math.random() * 2.5;
        bot.shieldCd = 3.0 + Math.random() * 3.0;
        bot.beamCd = 4.0 + Math.random() * 3.0;
        bot.yaw = Math.atan2(-bx, -bz);
        this.arena.resolveCircleCollisions(bot, 0.72);
        this.scene.add(bot.rig.root);
        this.combatants.push(bot);
        spawnedBots.push(bot);
      }
      if (!isLobbyPreview && nextUsedBotNames.size > 0) {
        this.lastMatchBotNames = nextUsedBotNames;
      }

      for (let i = 0; i < spawnedBots.length; i++) {
        const b = spawnedBots[i];
        const partner = spawnedBots[(i + 1) % spawnedBots.length];
        if (partner && partner.id !== b.id && (b.team === 'solo' || partner.team !== b.team)) {
          b.aiTargetId = partner.id;
        }
      }
    }

    const zoneEnabled = this.isZoneMode();
    if (this.arena) {
      this.arena.setPerimeterEnclosed(!zoneEnabled);
    }

    this.aimbotTargetId = null;
    this.zoneRadius = zoneEnabled
      ? this.roomConfig.mode === 'tournament' && !isLobbyPreview
        ? Math.min(34, Math.max(this.arena.boundsHalfX, this.arena.boundsHalfZ) * 0.72)
        : Math.max(this.arena.boundsHalfX, this.arena.boundsHalfZ) + 2
      : 0;
    this.phaseStartRadius = this.zoneRadius;
    this.zoneCenterX = 0;
    this.zoneCenterZ = 0;
    this.phaseStartCenterX = 0;
    this.phaseStartCenterZ = 0;
    this.zoneFinalHold = false;
    const shiftAng = Math.random() * Math.PI * 2;
    this.nextCenterX = !zoneEnabled ? 0 : Math.cos(shiftAng) * (this.roomConfig.mode === 'tournament' ? 4 : 8);
    this.nextCenterZ = !zoneEnabled ? 0 : Math.sin(shiftAng) * (this.roomConfig.mode === 'tournament' ? 4 : 8);

    this.phaseIndex = 0;
    this.phaseState = 'wait';
    this.phaseTimer =
      this.roomConfig.mode === 'blitz'
        ? ZONE_PHASES[0].waitTime * 0.45
        : this.roomConfig.mode === 'tournament'
          ? ZONE_PHASES[0].waitTime * 0.5
          : ZONE_PHASES[0].waitTime;
    this.overtime = false;
    this.matchTime = 0;
    this.skyDropTimer = 2.0;
    this.supplyDropTimer = this.roomConfig.mode === 'blitz' || this.roomConfig.mode === 'tournament' ? 6.0 : 11.0;

    this.kothScore = 0;
    this.kothHillX = 0;
    this.kothHillZ = 0;
    this.kothHillRadius = 7.5;
    this.kothRotateTimer = 22;
    this.kothInHill = false;
    this.escalationTier = 0;
    this.antiCheatTimer = 0;
    if (this.roomConfig.mode === 'escalation' && !meleeOnly) {
      this.activeWeapon = this.escalationLadder[0];
      this.player.activeWeapon = this.activeWeapon;
    }
    if (this.roomConfig.mode === 'blitz' || isTraining) {
      this.player.cooldownMult *= isTraining ? 0.5 : 0.72;
    }
    if (this.arena) {
      this.arena.setKothHill(
        !isLobbyPreview && this.roomConfig.mode === 'koth',
        this.kothHillX,
        this.arena.getGroundHeight(this.kothHillX, this.kothHillZ, 8),
        this.kothHillZ,
        this.kothHillRadius,
        false,
      );
    }

    this.resetWeaponAmmo();
    this.comboCount = 0;
    this.comboTimer = 0;
    this.bestCombo = 0;
    this.killStreak = 0;
    this.peakKillStreak = 0;
    this.lastElimTime = -10;
    this.overchargeTimer = 0;
    this.supplyDropsOpened = 0;
    this.barriersShattered = 0;
    this.platesUsedCount = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.shotHitGroups.clear();
    this.headshots = 0;
    this.distanceTraveled = 0;
    this.abilitiesUsed = 0;
    this.assists = 0;
    this.weaponElims = {};
    this.incomingDamageMap.clear();
    this.recentPlayerDamageEvents = [];
    this.playerHitBotTime.clear();
    this.playerStepDist = 0;
    this.killCamTimer = 0;
    this.killCamInfo = null;
    this.killCamKillerId = null;
    this.playerEvoDeathCamTimer = 0;
    this.cancelLobbyInspect(true);
    this.victorySlowMoTimer = 0;
    this.dropSpecialWinnerName = null;
    this.crosshairSpread = 0;
    this.crouching = false;

    this.mobileMoveX = 0;
    this.mobileMoveY = 0;
    this.mobileFireActive = false;
    this.mobileJumpQueued = false;
    this.mobileSprintActive = false;
    this.mobileSlideQueued = false;
    this.stamina = this.maxStamina;
    this.staminaRegenDelay = 0;
    this.isSprinting = false;
    this.exhausted = false;
    this.damageFlash = 0;
    this.impactPulse = 0;
    this.stormDamageTickTimer = 0;
    this.lowHpPulseTimer = 0;
    this.zoneSirenTimer = 0;
    this.recoilPitchOffset = 0;
    this.slideTimer = 0;
    this.slideCd = 0;
    this.spellCds = { arcane_bolt: 0, slow_hex: 0, speed_surge: 0 };
    this.speedSurgeTimer = 0;
    this.currentEyeHeight = 1.68;
    this.cameraYaw = 0;
    this.cameraPitch = -0.03;
    this.adsBlend = 0;
    this.weaponSwapTimer = 0.25;
    this.bountyElims = 0;
    this.bountyGemsEarned = 0;
    this.bountyTargetId = null;
    this.matchStartCount = this.combatants.length;
    if (!isLobbyPreview && this.roomConfig.mode === 'bounty') {
      this.assignNextBountyTarget(false);
    } else if (this.bountyMarkerGroup) {
      this.bountyMarkerGroup.visible = false;
    }
  }

  private spawnApexSpireWave(floorNum: number): void {
    const save = this.getSave();
    const trail = getTrailById(save.equippedTrail);
    const meleeOnly = this.isMeleeOnlyMap();
    const floor = Math.max(1, floorNum);
    const waveCount = Math.min(10, 3 + Math.floor(floor * 0.75));
    this.towerWaveTotal = waveCount;
    const monsterNames = ['VOID CRAWLER', 'PLASMA STALKER', 'OBSIDIAN BRUTE', 'SPIRE SENTINEL'];
    const monsterPals = [
      { primary: 0x7c3aed, secondary: 0x1e1b4b, accent: 0x24e5ff, visor: 0xff3b9a },
      { primary: 0x059669, secondary: 0x064e3b, accent: 0xa3e635, visor: 0xffd62e },
      { primary: 0xdc2626, secondary: 0x27131a, accent: 0xff7b24, visor: 0xfef08a },
      { primary: 0x0284c7, secondary: 0x0f172a, accent: 0x38bdf8, visor: 0xf43f5e },
    ];
    for (let i = 0; i < waveCount; i++) {
      const isWarden = floor % 3 === 0 && i === waveCount - 1;
      // Spread monsters across the north & flank arcs of the tower chamber away from player spawn (z=21.5)
      const spreadT = waveCount === 1 ? 0.5 : i / (waveCount - 1);
      const ang = -Math.PI * 0.92 + spreadT * Math.PI * 0.84;
      const dist = isWarden ? 17 : 13 + (i % 3) * 4.5;
      const mx = Math.max(-this.arena.boundsHalfX + 4, Math.min(this.arena.boundsHalfX - 4, Math.cos(ang) * dist));
      const mz = Math.max(-this.arena.boundsHalfZ + 4, Math.min(this.arena.boundsHalfZ - 4, Math.sin(ang) * dist - 2));
      const name = isWarden ? `APEX SPIRE WARDEN (FL.${floor})` : `${monsterNames[i % monsterNames.length]} #${i + 1}`;
      const hp = Math.round((78 + floor * 24) * (isWarden ? 1.85 : 1.0));
      const dmg = Math.min(1.65, (0.48 + floor * 0.08) * (isWarden ? 1.18 : 1.0));
      const weaponPool: WeaponId[] =
        floor <= 2
          ? ['rifle', 'smg', 'shotgun']
          : floor <= 5
            ? ['rifle', 'smg', 'shotgun', 'sniper']
            : ['rifle', 'smg', 'shotgun', 'sniper', 'launcher'];
      const bot = this.spawnRaidOrMonsterBot(
        `monster_fl${floor}_${i}`,
        name,
        mx,
        mz,
        hp,
        Math.min(0.95, 0.28 + floor * 0.045),
        isWarden,
        meleeOnly,
        trail,
        monsterPals[(i + floor) % monsterPals.length],
        dmg,
        weaponPool,
      );
      if (isWarden) {
        bot.shieldHp = 120 + floor * 12;
        bot.shieldMaxHp = bot.shieldHp;
        bot.armorHp = bot.shieldHp;
      }
      bot.aiTargetId = 'player';
    }
  }

  refreshLoadout(): void {
    const save = this.getSave();
    const skin = getSkinById(save.equippedSkin);
    const weaponSkin = getWeaponSkinById(save.equippedWeaponSkin);
    const petDef = getPetById(save.equippedPet);
    const petStars = save.petStars?.[petDef.id] ?? 1;
    const petVariant = save.petVariants?.[petDef.id] ?? 'Normal';
    const petSkin = getPetSkinById(save.equippedPetSkin || 'classic');
    const petMults = getEffectivePetMultipliers(petDef, petStars, petVariant);
    const clanBonus = getClanUpgradeBonuses(save);
    const trail = getTrailById(save.equippedTrail);
    const meleeOnly = this.isMeleeOnlyMap();
    const playerMeleeId = this.getEffectivePlayerMeleeId(save);
    const playerMeleeSkin = getMeleeSkinById(save.equippedMeleeSkin ?? 'steel_edge');
    const meleeOverride = meleeOnly ? { meleeId: playerMeleeId, meleeSkin: playerMeleeSkin } : undefined;

    if (this.player) {
      const prevPlayerWeapon = this.player.activeWeapon;
      const prevMeleeId = this.player.meleeWeaponId;
      if (save.equippedWeapon && save.unlockedWeapons.includes(save.equippedWeapon)) {
        if (this.screen === 'title' && !this.customizePreview) {
          this.previewWeapon = save.equippedWeapon;
          this.activeWeapon = save.equippedWeapon;
          this.player.activeWeapon = save.equippedWeapon;
        } else if (this.screen === 'title' && this.customizePreview) {
          this.activeWeapon = save.equippedWeapon;
          this.player.activeWeapon = save.equippedWeapon;
        } else if (this.screen === 'playing' && this.isSingleGunMatch()) {
          this.activeWeapon = save.equippedWeapon;
          this.player.activeWeapon = save.equippedWeapon;
        }
      }
      this.player.meleeWeaponId = playerMeleeId;
      this.player.meleeSkinId = playerMeleeSkin.id;
      if (meleeOnly && this.screen === 'playing') {
        this.player.grenades = 0;
        this.playerGrenades = 0;
        this.maxGrenades = 0;
        this.reloading = false;
      }
      const rigWeaponId = this.customizePreview ? this.previewWeapon : this.activeWeapon;
      if (prevPlayerWeapon !== rigWeaponId || (meleeOnly && prevMeleeId !== playerMeleeId)) {
        this.cancelLobbyInspect(true);
      }
      const rigWeaponSkin = getEffectiveWeaponSkinForWeapon(save.equippedWeaponSkin, rigWeaponId);
      this.player.name = save.nickname;
      applyCustomizationToRig(
        this.player.rig,
        save.customization,
        skin,
        rigWeaponId,
        rigWeaponSkin,
        save.equippedWeaponEnchant ?? 'none',
        getEvoGunLevel(save, rigWeaponId),
        getEvoSkinLevel(save, skin.id),
        true,
        meleeOverride,
        save.equippedCharm ?? 'none',
      );
      this.player.trailColor = trail.color;
      this.player.trailGlow = trail.glow;
      this.player.speedMult = petMults.speedMult;
      this.player.damageMult = petMults.damageMult * clanBonus.damageMult;
      this.player.cooldownMult = petMults.cooldownMult * clanBonus.cooldownMult;
      this.player.healBonus = petMults.healBonus;
      this.player.primaryColor = save.customization.topColor;
    }
    if (this.playerPet) {
      const targetArch = petDef.archetype ?? 'beast';
      if (this.playerPet.archetype !== targetArch && this.petTemplates?.[targetArch]) {
        const prevPos = { x: this.playerPet.x, y: this.playerPet.y, z: this.playerPet.z };
        this.scene.remove(this.playerPet.group);
        this.playerPet = createPetCompanion(this.petTemplates[targetArch], petDef, petVariant, petSkin);
        this.playerPet.x = prevPos.x;
        this.playerPet.y = prevPos.y;
        this.playerPet.z = prevPos.z;
        this.scene.add(this.playerPet.group);
      } else {
        updatePetColors(this.playerPet, petDef, petVariant, petSkin);
      }
    }
    if (this.fpsViewmodel) {
      const fpsWeaponSkin = getEffectiveWeaponSkinForWeapon(save.equippedWeaponSkin, this.activeWeapon);
      updateFirstPersonViewmodelAppearance(
        this.fpsViewmodel,
        fpsWeaponSkin,
        save.customization,
        this.activeWeapon,
        save.equippedWeaponEnchant ?? 'none',
        getEvoGunLevel(save, this.activeWeapon),
        meleeOverride,
        save.equippedCharm ?? 'none',
      );
    }
  }

  startMatch(): void {
    this.audio.unlockAndPlayBgm();
    this.modalOpen = false;
    if (!this.ready) {
      this.pendingStart = true;
      this.screen = 'playing';
      this.emit('stateChange', 'playing');
      return;
    }
    this.paused = false;
    this.customizePreview = false;
    this.screen = 'playing';
    this.matchActive = true;
    this.matchCountdown = this.roomConfig.mode === 'training' ? 0.5 : 1.6;
    this.towerPortalActive = false;
    this.towerPortalAutoTimer = 0;
    this.towerTeleportTransitionTimer = 0;
    this.towerFloorsClearedThisRun = 0;
    this.towerBankedCoins = 0;
    this.towerBankedGems = 0;
    this.mouseDown = false;
    this.adsZoom = false;
    this.keys.clear();
    this.spawnMatchEntities(false);
    if (this.roomConfig.mode === 'apex_spire') {
      this.applyTowerFloorAtmosphere(this.towerFloor);
    } else {
      this.applyMapAtmosphere(this.roomConfig.mapId);
    }
    this.handleResize();
    this.updateTouchControls();
    this.emit('stateChange', 'playing');
    const save = this.getSave();
    const country = getServerCountryById(save.selectedCountry);
    if (this.isMeleeOnlyMap() && this.roomConfig.mode !== 'apex_spire') {
      const mDef = getMeleeWeaponById(this.getEffectivePlayerMeleeId(save));
      this.emit(
        'killFeed',
        `⚔️ BLADE SANCTUM · MELEE-ONLY DUEL! EQUIPPED: ${mDef.name.toUpperCase()} — GUNS & GRENADES LOCKED!`,
      );
    } else if (this.roomConfig.mode === 'training') {
      this.emit('killFeed', '🎯 FIRING RANGE READY — ALL WEAPONS UNLOCKED · INFINITE AMMO!');
    } else if (this.roomConfig.mode === 'tournament') {
      const opp = this.roomConfig.tournamentOpponent;
      const roundLabel = opp?.round === 3 ? 'FINALS' : opp?.round === 2 ? 'SEMIFINALS' : 'QUARTERFINALS';
      this.emit('killFeed', `🏆 TOURNAMENT ${roundLabel}: ${save.nickname} VS ${opp?.name ?? 'RIVAL'}!`);
      this.audio.announce(opp?.round === 3 ? 'tourney_finals' : 'tourney_start');
    } else if (this.roomConfig.mode === 'boss_raid') {
      this.emit('killFeed', '👹 BOSS RAID ACTIVE! DEFEAT APEX VORTEX TITAN WITHIN 3:00 FOR RARE LOOT!');
      this.emit('broadcast', {
        kind: 'god',
        title: '👹 APEX VORTEX TITAN AWAKENS!',
        message: 'PHASE 1 ENGAGED — BREAK THE BOSS SHIELD & MINION WAVES FOR BONUS RAID LOOT!',
      });
    } else if (this.roomConfig.mode === 'apex_spire') {
      this.emit(
        'killFeed',
        `🗼 APEX SPIRE · FLOOR ${this.towerFloor} (${this.towerThemeName}): CLEAR ALL MONSTERS TO OPEN THE ASCEND PORTAL!`,
      );
    } else if (this.roomConfig.mode === 'bounty') {
      const bTarget = this.combatants.find((c) => c.id === this.bountyTargetId);
      this.emit(
        'killFeed',
        bTarget
          ? `🎯 BOUNTY HUNTER: HUNT ${bTarget.name.toUpperCase()} FOR +${BOUNTY_GEM_REWARD} 💎 GEMS!`
          : '🎯 BOUNTY HUNTER STARTING — HUNT YOUR DESIGNATED TARGETS!',
      );
    } else {
      this.emit('killFeed', `⚔️ MATCH STARTING [${country.flag} ${country.name.toUpperCase()} SERVER] — PREPARE FOR BATTLE!`);
    }
    if (this.dropSpecialEnabled) {
      this.emit('broadcast', {
        kind: 'god',
        title: '🎁 DROP SPECIAL BOUNTY ACTIVE!',
        message: `ELIMINATE ${save.nickname} TO CLAIM ADMIN SLAYER + 250 COINS + 50 RP!`,
      });
    } else if (isPlayerTop10Global(save)) {
      this.emit('broadcast', {
        kind: 'god',
        title: '⚡ TOP 10 GLOBAL LEGEND ⚡',
        message: `A GOD HAS ARRIVED: ${save.nickname}!`,
      });
    }
    this.emitHud();
  }

  returnToLobby(): void {
    if (this.pointerLocked) {
      document.exitPointerLock?.();
    }
    this.modalOpen = false;
    this.paused = false;
    this.matchActive = false;
    this.matchCountdown = 0;
    this.towerPortalActive = false;
    this.towerPortalAutoTimer = 0;
    this.towerTeleportTransitionTimer = 0;
    this.arena?.setAscendPortalActive(false);
    this.killCamTimer = 0;
    this.killCamInfo = null;
    this.victorySlowMoTimer = 0;
    this.customizePreview = false;
    this.screen = 'title';
    this.mouseDown = false;
    this.adsZoom = false;
    this.keys.clear();
    this.spawnMatchEntities(true);
    this.handleResize();
    this.updateTouchControls();
    this.emit('stateChange', 'title');
  }

  pause(): void {
    if (this.screen !== 'playing' || this.paused) return;
    if (this.pointerLocked) document.exitPointerLock?.();
    this.paused = true;
    this.mouseDown = false;
    this.adsZoom = false;
    this.mobileFireActive = false;
    this.keys.clear();
    this.updateTouchControls();
  }

  resume(): void {
    if (this.screen !== 'playing' || !this.paused) return;
    this.paused = false;
    this.updateTouchControls();
  }

  setModalOpen(open: boolean): void {
    this.modalOpen = open;
    if (open) {
      if (this.pointerLocked) document.exitPointerLock?.();
      setTouchControls(null);
    } else {
      this.updateTouchControls();
    }
  }

  private updateTouchControls(): void {
    // Use our single custom responsive #mobile-touch-overlay across both Netlify & Pillowfort
    // so mobile/tablet players never see duplicate overlapping joysticks/buttons.
    setTouchControls(null);
  }

  triggerDashRoll(): void {
    this.triggerAbility('dash');
  }

  triggerMeleeAttack(): void {
    if (this.screen !== 'playing' || this.paused || !this.player?.alive || this.matchCountdown > 0) return;
    if (this.meleeCd > 0 && !this.godMode && !this.zeroCooldowns) return;
    const p = this.player;
    const save = this.getSave();
    const meleeId = this.getEffectivePlayerMeleeId(save);
    const meleeDef = getMeleeWeaponById(meleeId);
    const meleeSkin = getMeleeSkinById(save.equippedMeleeSkin ?? 'steel_edge');
    const isEvo = meleeDef.rarity === 'Evo' || meleeSkin.rarity === 'Evo';
    const meleeOnly = this.isMeleeOnlyMap();

    this.meleeComboStep = (this.meleeComboStep + 1) % 3;
    const isFinisher = this.meleeComboStep === 2;
    const swingDur = Math.max(0.18, Math.min(0.32, meleeDef.cooldown * 0.72));
    this.meleeCd = meleeDef.cooldown * p.cooldownMult;
    p.meleeCd = this.meleeCd;
    p.meleeSwingTimer = swingDur;
    p.meleeSwingDur = swingDur;
    p.meleeComboStep = this.meleeComboStep;
    this.cancelEmote();

    const fwdX = -Math.sin(this.cameraYaw);
    const fwdZ = -Math.cos(this.cameraYaw);
    // Responsive forward micro-lunge on sword swings so melee duels feel kinetic
    const lungeBoost = meleeOnly ? (isFinisher ? 4.4 : 3.2) : 2.0;
    p.knockVx += fwdX * lungeBoost;
    p.knockVz += fwdZ * lungeBoost;

    const effectiveRange = meleeDef.range * (isFinisher ? 1.12 : 1.0);
    const slashX = p.x + fwdX * (effectiveRange * 0.54);
    const slashY = p.y + 1.15;
    const slashZ = p.z + fwdZ * (effectiveRange * 0.54);

    const arcGeom = new THREE.RingGeometry(
      effectiveRange * 0.34,
      effectiveRange * (isFinisher ? 0.82 : 0.74),
      22,
      1,
      -Math.PI * 0.46,
      Math.PI * 0.92,
    );
    arcGeom.rotateX(-Math.PI / 2);
    const slashCol = isEvo ? 0x24e5ff : meleeSkin.id === 'steel_edge' ? meleeDef.glowColor : meleeSkin.glowColor;
    const arcMat = new THREE.MeshBasicMaterial({
      color: slashCol,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
    });
    const arcMesh = new THREE.Mesh(arcGeom, arcMat);
    arcMesh.position.set(slashX, slashY, slashZ);
    arcMesh.rotation.order = 'YXZ';
    arcMesh.rotation.y = this.cameraYaw;
    arcMesh.rotation.z = this.meleeComboStep === 0 ? -0.34 : this.meleeComboStep === 1 ? 0.34 : 0.08;
    arcMesh.rotation.x = isFinisher ? 0.28 : -0.06;
    this.scene.add(arcMesh);
    this.shockwaves.push({
      x: slashX,
      y: slashY,
      z: slashZ,
      life: 0.24,
      maxLife: 0.24,
      maxRadius: effectiveRange * 0.9,
      mesh: arcMesh,
    });

    if (this.fpsViewmodel) {
      this.fpsViewmodel.meleeSwingTimer = swingDur;
      this.fpsViewmodel.meleeSwingDuration = swingDur;
      this.fpsViewmodel.meleeComboStep = this.meleeComboStep;
      this.fpsViewmodel.abilityPulse = 0.75;
      this.fpsViewmodel.recoil = 0.72;
    }
    this.cameraShake = Math.max(this.cameraShake, isEvo ? 0.24 : isFinisher ? 0.18 : 0.13);
    this.audio.play(isEvo ? 'evo_fire' : 'melee_slash', (this.meleeComboStep - 1) * 0.09);
    this.spawnSparks(slashX, slashY, slashZ, isEvo ? 0xffd62e : meleeSkin.bladeColor, isEvo || isFinisher ? 12 : 7);

    const comboMult = isFinisher ? 1.18 : 1.0;
    const dmg = meleeDef.damage * comboMult * p.damageMult * (this.oneShotKill ? 20 : 1);
    let hitAny = false;
    for (const c of this.combatants) {
      if (!c.alive || c.id === p.id) continue;
      if (p.team !== 'solo' && c.team === p.team) continue;
      const dx = c.x - p.x;
      const dz = c.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= effectiveRange && Math.abs(c.y - p.y) < 2.5) {
        const dot = dist > 0.01 ? (dx * fwdX + dz * fwdZ) / dist : 1;
        if (dot > 0.12 || dist < 1.45) {
          const elim = this.applyDamage(c, dmg, p.id, true, isEvo || isFinisher, meleeDef.name, {
            rarity: meleeDef.rarity,
            evoLevel: isEvo ? 7 : 0,
          });
          const kb = (isEvo ? 12 : 7.5) * (isFinisher ? 1.25 : 1.0);
          c.knockVx += fwdX * kb;
          c.knockVz += fwdZ * kb;
          this.spawnSparks(c.x, c.y + 1.1, c.z, isEvo ? 0xff3b9a : slashCol, 10);
          hitAny = true;
          if (elim) this.audio.play('elim');
        }
      }
    }
    for (const b of this.arena.barriers) {
      if (!b.alive) continue;
      const dist = Math.hypot(b.x - slashX, b.z - slashZ);
      if (dist <= effectiveRange * 0.85) {
        const broken = this.arena.damageBarrier(b, dmg * 1.15);
        if (broken) this.onBarrierShattered(b, true);
        hitAny = true;
      }
    }
    if (hitAny) {
      this.audio.play('shatter', 0.18);
      this.cameraShake = Math.max(this.cameraShake, 0.22);
    }
  }

  private performBotMeleeAttack(bot: Combatant): void {
    if (!bot.alive || (bot.meleeCd ?? 0) > 0) return;
    const meleeId = bot.meleeWeaponId ?? 'cyber_katana';
    const meleeDef = getMeleeWeaponById(meleeId);
    const meleeSkin = getMeleeSkinById(bot.meleeSkinId ?? 'steel_edge');
    const isEvo = meleeDef.rarity === 'Evo' || meleeSkin.rarity === 'Evo';

    bot.meleeComboStep = ((bot.meleeComboStep ?? 0) + 1) % 3;
    const isFinisher = bot.meleeComboStep === 2;
    const swingDur = Math.max(0.2, Math.min(0.32, meleeDef.cooldown * 0.72));
    bot.meleeSwingTimer = swingDur;
    bot.meleeSwingDur = swingDur;
    const skillScale = Math.max(0.75, 1.22 - bot.aiSkillScale * 0.36);
    bot.meleeCd = meleeDef.cooldown * skillScale * bot.cooldownMult;

    const fwdX = Math.sin(bot.yaw);
    const fwdZ = Math.cos(bot.yaw);
    const effectiveRange = meleeDef.range * (isFinisher ? 1.08 : 0.98);
    const slashX = bot.x + fwdX * (effectiveRange * 0.5);
    const slashY = bot.y + 1.12;
    const slashZ = bot.z + fwdZ * (effectiveRange * 0.5);

    const nearPlayer = Math.hypot(bot.x - this.player.x, bot.z - this.player.z) < 28;
    const slashCol = isEvo ? 0x24e5ff : meleeSkin.id === 'steel_edge' ? meleeDef.glowColor : meleeSkin.glowColor;
    if (nearPlayer) {
      const arcGeom = new THREE.RingGeometry(
        effectiveRange * 0.35,
        effectiveRange * 0.74,
        18,
        1,
        -Math.PI * 0.44,
        Math.PI * 0.88,
      );
      arcGeom.rotateX(-Math.PI / 2);
      const arcMat = new THREE.MeshBasicMaterial({
        color: slashCol,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
      });
      const arcMesh = new THREE.Mesh(arcGeom, arcMat);
      arcMesh.position.set(slashX, slashY, slashZ);
      arcMesh.rotation.order = 'YXZ';
      arcMesh.rotation.y = bot.yaw + Math.PI;
      arcMesh.rotation.z = bot.meleeComboStep === 0 ? -0.32 : bot.meleeComboStep === 1 ? 0.32 : 0.08;
      this.scene.add(arcMesh);
      this.shockwaves.push({
        x: slashX,
        y: slashY,
        z: slashZ,
        life: 0.2,
        maxLife: 0.2,
        maxRadius: effectiveRange * 0.85,
        mesh: arcMesh,
      });
      this.audio.play('melee_slash', (Math.random() - 0.5) * 0.14);
      this.spawnSparks(slashX, slashY, slashZ, slashCol, 6);
    }

    const dmg = meleeDef.damage * 0.56 * bot.damageMult * (isFinisher ? 1.15 : 1.0);
    for (const c of this.combatants) {
      if (!c.alive || c.id === bot.id) continue;
      if (this.roomConfig.mode === 'apex_spire' && !c.isPlayer) continue;
      if (!this.chaosMode && bot.team !== 'solo' && c.team === bot.team) continue;
      const dx = c.x - bot.x;
      const dz = c.z - bot.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= effectiveRange && Math.abs(c.y - bot.y) < 2.4) {
        const dot = dist > 0.01 ? (dx * fwdX + dz * fwdZ) / dist : 1;
        if (dot > 0.12 || dist < 1.35) {
          this.applyDamage(c, dmg, bot.id, false, isFinisher, meleeDef.name);
          c.knockVx += fwdX * 6.5;
          c.knockVz += fwdZ * 6.5;
          if (nearPlayer) {
            this.spawnSparks(c.x, c.y + 1.05, c.z, slashCol, 7);
            if (c.isPlayer) this.audio.play('hit', -0.05);
          }
          break;
        }
      }
    }
    for (const b of this.arena.barriers) {
      if (!b.alive) continue;
      if (Math.hypot(b.x - slashX, b.z - slashZ) <= effectiveRange * 0.85) {
        const broken = this.arena.damageBarrier(b, dmg * 1.4);
        if (broken) this.onBarrierShattered(b, false);
      }
    }
  }

  spawnEvoBossAdmin(): void {
    this.spawnRogueAdminBot();
    const boss = [...this.combatants].reverse().find((c) => c.isAdminBot && c.alive);
    if (boss) {
      boss.name = '⚡ EVO SINGULARITY BOSS';
      boss.activeWeapon = 'evo_singularity';
      boss.maxHp = 650;
      boss.hp = 650;
      boss.shieldHp = 250;
      boss.shieldMaxHp = 250;
      this.emit('killFeed', '⚡ OWNER SPAWNED THE EVO SINGULARITY BOSS!');
      this.emitHud();
    }
  }

  triggerAbilitySlot(slotIndex: number): void {
    const equipped = this.getSave().equippedAbilities ?? ['dash', 'gravity', 'pulse', 'shield', 'beam'];
    const id = equipped[slotIndex];
    if (id) this.triggerAbility(id);
  }

  triggerAbility(id: AbilityId): void {
    if (this.screen !== 'playing' || this.paused || !this.player?.alive || this.matchCountdown > 0) return;
    this.cancelEmote();
    const p = this.player;
    const before =
      (id === 'dash' ? p.dashCd : id === 'gravity' ? p.gravityCd : id === 'pulse' ? p.pulseCd : id === 'shield' ? p.shieldCd : id === 'beam' ? p.beamCd : p.abilityCds[id] ?? 0);
    if (id === 'dash') this.castDash(p);
    else if (id === 'gravity') this.castGravityTrap(p);
    else if (id === 'pulse') this.castShockwave(p);
    else if (id === 'shield') this.castShield(p);
    else if (id === 'beam') this.castVortexBeam(p);
    else if (id === 'frost_nova') this.castFrostNova(p);
    else if (id === 'blink') this.castBlink(p);
    else if (id === 'orbital_strike') this.castOrbitalStrike(p);
    else if (id === 'overcharge') this.castOvercharge(p);
    const after =
      (id === 'dash' ? p.dashCd : id === 'gravity' ? p.gravityCd : id === 'pulse' ? p.pulseCd : id === 'shield' ? p.shieldCd : id === 'beam' ? p.beamCd : p.abilityCds[id] ?? 0);
    if (before <= 0 && (after > 0 || this.godMode || this.zeroCooldowns)) {
      this.abilitiesUsed += 1;
    }
  }

  triggerOvertime(): void {
    if (this.overtime) return;
    this.overtime = true;
    this.skyDropTimer = 0.2;
    this.audio.announce('overtime');
    this.triggerImpactEffect(0.26, 0.45, 'vortex');
    this.emit('killFeed', '⚡ FINAL OVERTIME! SKY VORTEXES!');
  }

  private stepFrame(rawDt: number): void {
    if (rawDt > 0.0001) {
      this.fpsSamples += 1;
      this.fpsAccum += rawDt;
      if (this.fpsAccum >= 0.5) {
        this.measuredFps = Math.round(this.fpsSamples / this.fpsAccum);
        this.fpsSamples = 0;
        this.fpsAccum = 0;
      }
    }

    if (this.screen === 'title') {
      this.arena.update(rawDt, this.zoneRadius, this.zoneCenterX, this.zoneCenterZ, this.zoneRadius, this.zoneCenterX, this.zoneCenterZ, false);
      const inspectW = !this.customizePreview ? stepWeaponInspect(this.lobbyInspectState, rawDt) : 0;
      if (this.lobbyInspectWasActive !== this.lobbyInspectState.active) {
        this.lobbyInspectWasActive = this.lobbyInspectState.active;
        this.onLobbyInspectChange?.(this.lobbyInspectState.active);
      }
      animateCombatant(this.player, rawDt, !this.customizePreview ? this.lobbyInspectState : undefined);
      animatePet(this.playerPet, this.player, rawDt, false);
      this.updateFireworks(rawDt);
      this.updateParticles(rawDt);

      if (!this.customizePreview && inspectW > 0.35 && this.player) {
        this.lobbyInspectState.sparkAccum += rawDt;
        const evoLv = (this.player.rig.handAttachmentGroup.userData.weaponEvoLevel as number | undefined) ?? 0;
        const interval = evoLv >= 6 ? 0.16 : evoLv >= 3 ? 0.24 : 0.32;
        if (this.lobbyInspectState.sparkAccum >= interval) {
          this.lobbyInspectState.sparkAccum = 0;
          const glowCol =
            (this.player.rig.handAttachmentGroup.userData.weaponGlowColor as number | undefined) ?? 0x24e5ff;
          const accentCol =
            (this.player.rig.handAttachmentGroup.userData.weaponAccentColor as number | undefined) ?? 0xffd62e;
          const handWorldPos = this._tmpV1;
          this.player.rig.handAttachmentGroup.getWorldPosition(handWorldPos);
          this.spawnLobbyInspectSpark(handWorldPos.x, handWorldPos.y + 0.12, handWorldPos.z, glowCol, evoLv >= 5 ? 2 : 1);
          if (evoLv >= 7) {
            this.spawnLobbyInspectSpark(handWorldPos.x, handWorldPos.y + 0.16, handWorldPos.z, accentCol, 2);
          }
        }
      }

      for (const lm of this.lobbyMotes) {
        lm.angle += lm.speed * rawDt;
        lm.phase += rawDt * 2.4;
        lm.mesh.position.set(
          this.player.x + Math.cos(lm.angle) * lm.radius,
          lm.baseY + Math.sin(lm.phase) * 0.25,
          this.player.z + Math.sin(lm.angle) * lm.radius,
        );
        lm.mesh.rotation.y += rawDt * 1.8;
        lm.mesh.rotation.x += rawDt * 1.1;
      }

      if (this.customizePreview) {
        this.player.rig.root.visible = true;
        this.player.yaw = this.customizeOrbitYaw;
        const camX = this.player.x - 1.15;
        const camZ = this.player.z + 4.3;
        this.camera.position.set(camX, this.player.y + 1.48, camZ);
        this.camera.lookAt(this.player.x - 1.15, this.player.y + 1.02, this.player.z);
        return;
      }

      if (!this.customizeDragging && !this.lobbyInspectState.active) {
        this.customizeOrbitYaw += rawDt * 0.38;
      }
      this.player.rig.root.visible = true;
      this.player.yaw = this.customizeOrbitYaw;
      this.titleOrbitAngle += rawDt * 0.55;
      for (const c of this.combatants) {
        if (!c.isPlayer) animateCombatant(c, rawDt);
      }
      const vw = this.canvas.clientWidth || window.innerWidth;
      const vh = this.canvas.clientHeight || window.innerHeight;
      const isPortrait = vw < 900 && vh > vw;
      const isCompactLandscape = vw < 920 && vh <= 540;
      const offsetX = isPortrait ? 0 : isCompactLandscape ? -1.15 : -1.55;
      const swayX = Math.sin(this.titleOrbitAngle * 0.7) * 0.24 * (1 - 0.65 * inspectW);
      const swayY = Math.cos(this.titleOrbitAngle * 0.9) * 0.08 * (1 - 0.65 * inspectW);
      const camY = this.player.y + THREE.MathUtils.lerp(isPortrait ? 1.58 : 1.85, 1.56, inspectW) + swayY;
      const camZ = this.player.z + THREE.MathUtils.lerp(isPortrait ? 6.1 : 5.2, isPortrait ? 4.9 : 4.25, inspectW);
      const lookY = this.player.y + THREE.MathUtils.lerp(isPortrait ? 0.12 : 1.15, isPortrait ? 0.65 : 1.24, inspectW);
      const lookZ = this.player.z + THREE.MathUtils.lerp(-2.2, -0.15, inspectW);
      this.camera.position.set(this.player.x + offsetX + swayX, camY, camZ);
      this.camera.lookAt(this.player.x + offsetX * 0.9, lookY, lookZ);
      return;
    }

    if (this.paused || this.screen === 'gameover') {
      this.updateFireworks(rawDt);
      this.updateParticles(rawDt);
      this.updateCamera(rawDt);
      return;
    }

    const simScale = this.victorySlowMoTimer > 0 ? 0.32 : 1.0;
    this.accumulator += rawDt * simScale;
    const fixedDt = 1 / 60;
    while (this.accumulator >= fixedDt) {
      this.simStep(fixedDt);
      this.accumulator -= fixedDt;
    }
    this.updateCamera(rawDt);

    this.hudEmitAccum += rawDt;
    if (this.hudEmitAccum >= 0.066) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  sim(seconds: number): void {
    const steps = Math.max(1, Math.round(seconds * 60));
    const fixedDt = 1 / 60;
    for (let i = 0; i < steps; i++) {
      this.simStep(fixedDt);
    }
    this.updateCamera(fixedDt);
    this.emitHud();
  }

  private simStep(dt: number): void {
    if (this.screen !== 'playing' || !this.matchActive) return;

    this.cameraShake = Math.max(0, this.cameraShake - dt * 2.8);
    this.impactPulse = Math.max(0, this.impactPulse - dt * 2.5);
    this.damageFlash = Math.max(0, this.damageFlash - dt * 2.2);
    this.plateUseCd = Math.max(0, this.plateUseCd - dt);
    this.crosshairSpread = Math.max(0, this.crosshairSpread - dt * 3.4);

    if (this.muzzleLightTimer > 0) {
      this.muzzleLightTimer = Math.max(0, this.muzzleLightTimer - dt);
      this.muzzleLight.intensity = this.muzzleLightTimer > 0 ? 4.2 : 0;
    }

    if (this.victorySlowMoTimer > 0) {
      this.victorySlowMoTimer = Math.max(0, this.victorySlowMoTimer - dt * 3.0);
      this.updateFireworks(dt);
      this.updateParticles(dt);
      this.updateShellCasings(dt);
      if (this.victorySlowMoTimer <= 0) {
        this.finishMatch(this.victorySlowMoPlacement, this.victorySlowMoTeamWon);
      }
      return;
    }

    if (this.killCamTimer > 0) {
      this.killCamTimer = Math.max(0, this.killCamTimer - dt);
      if (this.killCamInfo) {
        this.killCamInfo.remainingSec = this.killCamTimer;
        const k = this.combatants.find((c) => c.id === this.killCamKillerId);
        if (k) {
          this.killCamInfo.killerHp = Math.ceil(k.hp);
          this.killCamInfo.killerShield = Math.ceil(k.shieldHp);
          this.killCamInfo.killerElims = k.elims;
        }
      }
      this.updateCombatants(dt);
      this.updateParticles(dt);
      this.updateShellCasings(dt);
      if (this.killCamTimer <= 0) {
        this.killCamInfo = null;
        this.finishMatch(this.pendingPlacement, this.pendingTeamWon);
      }
      return;
    }

    if (this.towerTeleportTransitionTimer > 0) {
      this.towerTeleportTransitionTimer = Math.max(0, this.towerTeleportTransitionTimer - dt);
      if (this.player) {
        this.player.y += dt * 4.5;
        if (Math.random() < 0.7) {
          this.spawnSparks(this.player.x, this.player.y + 0.4, this.player.z, 0x24e5ff, 3);
        }
      }
      this.updateParticles(dt);
      this.updateFireworks(dt);
      this.arena.update(dt, 0, 0, 0, 0, 0, 0, false, false);
      if (this.towerTeleportTransitionTimer <= 0) {
        this.completeAscendToNextFloor();
      }
      return;
    }

    if (this.recoilPitchOffset > 0.0005) {
      const recDrop = Math.min(this.recoilPitchOffset, dt * 0.28);
      this.recoilPitchOffset -= recDrop;
      this.cameraPitch = Math.max(-1.05, Math.min(1.05, this.cameraPitch - recDrop * 0.58));
    }

    if (this.reloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.finishReload();
      }
    }

    if (this.rainbowTrails) {
      this.rainbowHue = (this.rainbowHue + dt * 0.65) % 1;
      const col = this._tmpColor.setHSL(this.rainbowHue, 0.95, 0.58).getHex();
      for (const c of this.combatants) {
        c.trailColor = col;
        c.trailGlow = col;
      }
    }

    const zoneEnabled = this.isZoneMode();

    if (this.matchCountdown > 0) {
      this.matchCountdown = Math.max(0, this.matchCountdown - dt);
      this.handlePlayerInput(dt, true);
      this.updateCombatants(dt);
      this.updateBountyMarker(dt);
      this.arena.update(
        dt,
        zoneEnabled ? this.zoneRadius : 0,
        this.zoneCenterX,
        this.zoneCenterZ,
        zoneEnabled ? this.getNextZoneRadius() : 0,
        !zoneEnabled ? this.zoneCenterX : this.nextCenterX,
        !zoneEnabled ? this.zoneCenterZ : this.nextCenterZ,
        false,
      );
      if (this.matchCountdown <= 0) {
        this.emit('killFeed', '🔥 WEAPONS LIVE!');
      }
      return;
    }

    this.matchTime += dt;

    // Prune 3-second sliding window for DPS meter
    while (this.recentPlayerDamageEvents.length > 0 && this.matchTime - this.recentPlayerDamageEvents[0].ts > 3.0) {
      this.recentPlayerDamageEvents.shift();
    }

    if (this.overchargeTimer > 0) {
      this.overchargeTimer = Math.max(0, this.overchargeTimer - dt);
    }
    if (this.speedSurgeTimer > 0) {
      this.speedSurgeTimer = Math.max(0, this.speedSurgeTimer - dt);
    }
    const spellCdScale = this.killStreak >= 5 ? 1.43 : 1.0;
    this.meleeCd = Math.max(0, this.meleeCd - dt * spellCdScale);
    for (const spKey of Object.keys(this.spellCds) as SpellId[]) {
      this.spellCds[spKey] = this.godMode || this.zeroCooldowns ? 0 : Math.max(0, this.spellCds[spKey] - dt * spellCdScale);
    }

    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer <= 0) {
        this.comboCount = 0;
      }
    }

    // Low HP heartbeat pulse feedback
    if (this.player.alive && !this.godMode && this.player.hp <= this.player.maxHp * 0.3) {
      this.lowHpPulseTimer += dt;
      if (this.lowHpPulseTimer >= 0.85) {
        this.lowHpPulseTimer = 0;
        this.damageFlash = Math.max(this.damageFlash, 0.34);
        this.audio.play('hit', -0.45);
      }
    } else {
      this.lowHpPulseTimer = 0;
    }

    // Decay radar gunfire pings
    for (let i = this.gunfirePings.length - 1; i >= 0; i--) {
      this.gunfirePings[i].life -= dt;
      if (this.gunfirePings[i].life <= 0) {
        this.gunfirePings.splice(i, 1);
      }
    }

    this.updateZone(dt);
    if (this.aimbotEnabled) {
      this.applyAimbotAssist(dt);
    } else if (
      this.touchDeviceFlag &&
      !this.pointerLocked &&
      !this.lastPointerWasMouse &&
      this.getSave().settings?.mobileAimAssist !== false
    ) {
      this.applyMobileAimAssist(dt);
    }
    this.handlePlayerInput(dt, false);
    this.updateBots(dt);
    this.updateCombatants(dt);
    this.updateBountyMarker(dt);
    this.updateProjectiles(dt);
    this.updateSpells(dt);
    this.updateGrenades(dt);
    this.updateBeams(dt);
    this.updateTraps(dt);
    this.updateShockwaves(dt);
    this.updateHealPacks(dt);
    this.updateArmorPlates(dt);
    this.updateSupplyDrops(dt);
    this.updateMeteors(dt);
    this.updateShellCasings(dt);
    this.updateParticles(dt);

    const isTraining = this.roomConfig.mode === 'training';

    if (!isTraining) {
      this.supplyDropTimer -= dt;
      if (this.supplyDropTimer <= 0 && this.supplyDrops.length < 3) {
        this.supplyDropTimer = 24;
        const maxSpan = zoneEnabled
          ? Math.max(4, this.zoneRadius * 0.65)
          : Math.max(10, Math.min(this.arena.boundsHalfX, this.arena.boundsHalfZ) - 8);
        const ang = Math.random() * Math.PI * 2;
        const dist = Math.random() * maxSpan;
        this.spawnSupplyDrop(
          (zoneEnabled ? this.zoneCenterX : 0) + Math.cos(ang) * dist,
          (zoneEnabled ? this.zoneCenterZ : 0) + Math.sin(ang) * dist,
        );
        this.emit('killFeed', '📦 INCOMING ORBITAL SUPPLY DROP!');
      }
    }

    const alive = this.combatants.filter((c) => c.alive);
    const isRespawnMode = this.roomConfig.mode === 'koth' || this.roomConfig.mode === 'escalation' || isTraining;

    if (isRespawnMode) {
      const safeSpanX = Math.max(8, this.arena.boundsHalfX - 6);
      const safeSpanZ = Math.max(8, this.arena.boundsHalfZ - 6);
      for (const c of this.combatants) {
        if (c.alive) continue;
        c.respawnTimer -= dt;
        if (c.respawnTimer <= 0) {
          if (c.isDummy && c.dummyBaseX !== undefined && c.dummyBaseZ !== undefined) {
            c.x = c.dummyBaseX;
            c.z = c.dummyBaseZ;
            c.dummyPhase = 0;
          } else {
            c.x = (Math.random() * 2 - 1) * safeSpanX * 0.75;
            c.z = (Math.random() * 2 - 1) * safeSpanZ * 0.75;
          }
          c.y = this.arena.getGroundHeight(c.x, c.z, 10);
          c.fallPeakY = c.y;
          c.wasAirborne = false;
          c.vx = 0;
          c.vy = 0;
          c.vz = 0;
          c.hp = c.maxHp;
          c.armorHp = c.isDummy ? 0 : 35;
          c.shieldHp = c.isDummy ? 0 : 35;
          c.alive = true;
          c.invulnTime = c.isDummy ? 0.2 : 1.6;
          c.rig.root.visible = !c.isPlayer;
          if (c.billboard) c.billboard.update(1);
          this.arena.resolveCircleCollisions(c, 0.72);
          if (c.isPlayer) {
            this.resetWeaponAmmo();
            this.stamina = this.maxStamina;
            this.exhausted = false;
            this.emit('killFeed', '🔄 RESPAWNED — BACK IN ACTION!');
          }
        }
      }
    }

    if (this.roomConfig.mode === 'koth') {
      this.kothRotateTimer -= dt;
      if (this.kothRotateTimer <= 0) {
        this.kothRotateTimer = 22;
        const ang = Math.random() * Math.PI * 2;
        const r = Math.min(Math.min(this.arena.boundsHalfX, this.arena.boundsHalfZ) * 0.45, 18);
        this.kothHillX = Math.cos(ang) * r;
        this.kothHillZ = Math.sin(ang) * r;
        this.emit('killFeed', '🚩 FLAG CAPTURE POINT RELOCATED!');
      }
      const pDist = Math.hypot(this.player.x - this.kothHillX, this.player.z - this.kothHillZ);
      this.kothInHill = this.player.alive && pDist <= this.kothHillRadius;
      if (this.kothInHill) {
        this.kothScore = Math.min(this.kothTarget, this.kothScore + dt * 8.5);
      }
      this.arena.setKothHill(
        true,
        this.kothHillX,
        this.arena.getGroundHeight(this.kothHillX, this.kothHillZ, 8),
        this.kothHillZ,
        this.kothHillRadius,
        this.kothInHill,
      );
    } else {
      this.arena.setKothHill(false, 0, 0, 0, 7.5, false);
    }

    const isTourney = this.roomConfig.mode === 'tournament';
    if (
      zoneEnabled &&
      !isRespawnMode &&
      !this.overtime &&
      (isTourney
        ? this.phaseIndex >= 1 || this.zoneRadius <= 20
        : alive.length <= 4 || this.phaseIndex >= ZONE_PHASES.length - 1)
    ) {
      this.triggerOvertime();
    }

    if (this.overtime && zoneEnabled) {
      this.skyDropTimer -= dt;
      if (this.skyDropTimer <= 0) {
        this.skyDropTimer = 2.8;
        const ang = Math.random() * Math.PI * 2;
        const dist = Math.random() * Math.max(2, this.zoneRadius - 2.0);
        this.spawnGravityTrap(
          'env',
          'env',
          this.zoneCenterX + Math.cos(ang) * dist,
          this.zoneCenterZ + Math.sin(ang) * dist,
          true,
        );
      }
    }

    this.antiCheatTimer += dt;
    if (this.antiCheatTimer >= 1.2) {
      this.antiCheatTimer = 0;
      const adminOverride = this.godMode || this.superSpeed || this.zeroCooldowns || this.oneShotKill || this.rapidFire;
      if (!adminOverride && this.player) {
        const maxAllowedSpeed = PLAYER_BASE_SPEED * 4.4;
        const curSpd = Math.hypot(this.player.vx, this.player.vz);
        if (this.player.hp > this.player.maxHp * 1.25 || this.player.speedMult > 2.4 || curSpd > maxAllowedSpeed) {
          this.player.hp = Math.min(this.player.hp, this.player.maxHp);
          this.player.speedMult = Math.min(this.player.speedMult, 1.45);
          reportAntiCheatFlag('Runtime stat anomaly clamped by Anti-Cheat watchdog.');
        } else {
          reportAntiCheatCheck();
        }
      }
    }

    this.arena.update(
      dt,
      zoneEnabled ? this.zoneRadius : 0,
      this.zoneCenterX,
      this.zoneCenterZ,
      zoneEnabled ? this.getNextZoneRadius() : 0,
      !zoneEnabled || this.zoneFinalHold ? this.zoneCenterX : this.nextCenterX,
      !zoneEnabled || this.zoneFinalHold ? this.zoneCenterZ : this.nextCenterZ,
      this.overtime,
      zoneEnabled && this.phaseState === 'shrink' && !this.zoneFrozen,
    );

    if (isTraining) return;
    if (this.matchTime < 0.4 || this.matchStartCount < 2) return;

    if (this.roomConfig.mode === 'koth') {
      if (this.kothScore >= this.kothTarget) {
        this.triggerVictoryTransition(1);
      }
      return;
    }

    if (this.roomConfig.mode === 'escalation') {
      if (this.escalationTier >= this.escalationLadder.length) {
        this.triggerVictoryTransition(1);
      }
      return;
    }

    if (this.roomConfig.mode === 'boss_raid') {
      this.bossTimeLeft = Math.max(0, this.bossTimeLeft - dt);
      const boss = this.bossId ? this.combatants.find((c) => c.id === this.bossId) : null;
      if (!boss || !boss.alive) {
        this.triggerVictoryTransition(1);
        return;
      }
      if (!this.player.alive) {
        this.enterKillCamOrFinish(2);
        return;
      }
      if (this.bossTimeLeft <= 0) {
        this.emit('killFeed', '⏱️ BOSS RAID TIME EXPIRED! RAID REWARD BASED ON DAMAGE DEALT.');
        this.finishMatch(2);
        return;
      }
      const hpRatio = boss.hp / Math.max(1, boss.maxHp);
      const meleeOnly = this.isMeleeOnlyMap();
      const trail = getTrailById(this.getSave().equippedTrail);
      if (this.bossPhase === 1 && hpRatio <= 0.65) {
        this.bossPhase = 2;
        boss.shieldMaxHp = 650;
        boss.shieldHp = 650;
        boss.armorHp = 650;
        for (let m = 0; m < 3; m++) {
          const ang = (m / 3) * Math.PI * 2;
          this.spawnRaidOrMonsterBot(
            `raid_p2_${m}_${Math.round(this.matchTime * 10)}`,
            `VORTEX SENTINEL ${m + 1}`,
            boss.x + Math.cos(ang) * 7,
            boss.z + Math.sin(ang) * 7,
            155,
            0.78,
            false,
            meleeOnly,
            trail,
          );
        }
        this.audio.play('shield');
        this.emit('killFeed', '🛡️ BOSS PHASE 2: ENERGY SHIELD +650 & 3 MINIONS DEPLOYED!');
        this.emit('broadcast', {
          kind: 'god',
          title: '🛡️ TITAN SHIELD PHASE!',
          message: 'SHATTER THE 650 SHIELD & CLEAR THE SENTINEL WAVE!',
        });
      } else if (this.bossPhase === 2 && hpRatio <= 0.3) {
        this.bossPhase = 3;
        boss.damageMult = 1.68;
        boss.speedMult = 1.24;
        for (let m = 0; m < 2; m++) {
          const ang = m * Math.PI + 0.6;
          this.spawnRaidOrMonsterBot(
            `raid_p3_${m}_${Math.round(this.matchTime * 10)}`,
            `APEX ENFORCER ${m + 1}`,
            boss.x + Math.cos(ang) * 8,
            boss.z + Math.sin(ang) * 8,
            180,
            0.86,
            true,
            meleeOnly,
            trail,
          );
        }
        this.audio.play('rank_up', -0.1);
        this.emit('killFeed', '🔥 BOSS PHASE 3: ENRAGE! GRAVITY VORTEXES INCOMING!');
      }
      if (this.bossPhase === 3) {
        this.bossEnrageTrapTimer -= dt;
        if (this.bossEnrageTrapTimer <= 0) {
          this.bossEnrageTrapTimer = 4.2;
          const ang = Math.random() * Math.PI * 2;
          const dist = 4 + Math.random() * 14;
          this.spawnGravityTrap(
            'env',
            'env',
            Math.max(-this.arena.boundsHalfX + 4, Math.min(this.arena.boundsHalfX - 4, this.player.x + Math.cos(ang) * dist)),
            Math.max(-this.arena.boundsHalfZ + 4, Math.min(this.arena.boundsHalfZ - 4, this.player.z + Math.sin(ang) * dist)),
            true,
          );
        }
      }
      return;
    }

    if (this.roomConfig.mode === 'apex_spire') {
      if (!this.player.alive) {
        this.enterKillCamOrFinish(2);
        return;
      }
      if (this.towerPortalActive) {
        this.towerPortalAutoTimer = Math.max(0, this.towerPortalAutoTimer - dt);
        const portalDist = Math.hypot(this.player.x, this.player.z);
        if ((portalDist <= 3.6 && this.player.y <= 3.2) || this.towerPortalAutoTimer <= 0) {
          this.beginTowerTeleportTransition();
        }
        return;
      }
      const monstersAlive = alive.filter((c) => !c.isPlayer).length;
      if (monstersAlive === 0 && this.towerTeleportTransitionTimer <= 0) {
        this.activateTowerAscendPortal();
      }
      return;
    }

    const isTeams =
      this.roomConfig.mode === 'teams' ||
      (this.roomConfig.mode === 'private' && this.roomConfig.privateSubMode === 'teams');

    if (isTeams) {
      const blueAlive = alive.filter((c) => c.team === 'blue').length;
      const redAlive = alive.filter((c) => c.team === 'red').length;
      if (!this.player.alive && blueAlive === 0) {
        this.enterKillCamOrFinish(2, false);
      } else if (redAlive === 0) {
        this.triggerVictoryTransition(1, true);
      } else if (!this.player.alive) {
        this.enterKillCamOrFinish(blueAlive > redAlive ? 2 : 3, false);
      }
    } else {
      if (!this.player.alive) {
        this.enterKillCamOrFinish(alive.length + 1);
      } else if (alive.length === 1 && alive[0].isPlayer) {
        this.triggerVictoryTransition(1);
      }
    }
  }

  private activateTowerAscendPortal(): void {
    if (this.towerPortalActive || this.towerTeleportTransitionTimer > 0) return;
    const floor = Math.max(1, this.towerFloor);
    const eventMult = this.doubleRewards ? 2.0 : 1.0;
    const coinsEarned = Math.round((45 + floor * 28) * eventMult);
    const gemsEarned = Math.round((4 + Math.floor(floor * 1.5)) * eventMult);
    const evoCoresEarned = Math.round((4 + Math.floor(floor * 0.8)) * eventMult);
    const xpEarned = 65 + floor * 25;

    this.towerPortalActive = true;
    this.towerPortalAutoTimer = 3.8;
    this.towerFloorsClearedThisRun += 1;
    this.towerBankedCoins += coinsEarned;
    this.towerBankedGems += gemsEarned;

    this.arena.setAscendPortalActive(true, floor);
    this.spawnSparks(0, 1.4, 0, 0x24e5ff, 22);
    this.spawnSparks(0, 2.2, 0, 0xa855f7, 16);
    this.audio.play('victory');
    this.triggerCelebrationFireworks();

    this.emit('towerFloorCleared', {
      floor,
      nextFloor: floor + 1,
      coinsEarned,
      gemsEarned,
      evoCoresEarned,
      xpEarned,
    });
    this.emit('streakBanner', {
      title: `🗼 FLOOR ${floor} CLEARED!`,
      sub: `ASCEND PORTAL OPEN (+${coinsEarned} COINS · +${gemsEarned} GEMS) — TELEPORTING TO FLOOR ${floor + 1}!`,
      color: '#24e5ff',
    });
    this.emit(
      'killFeed',
      `🌀 ASCEND PORTAL OPEN AT CENTER! STEP IN OR PRESS [F] TO TELEPORT TO FLOOR ${floor + 1}!`,
    );
    this.emitHud();
  }

  private beginTowerTeleportTransition(): void {
    if (!this.towerPortalActive || this.towerTeleportTransitionTimer > 0) return;
    this.towerPortalActive = false;
    this.towerPortalAutoTimer = 0;
    this.towerTeleportTransitionTimer = 0.85;
    this.arena.setAscendPortalActive(false);
    this.audio.play('dash', 0.35);
    this.audio.play('rank_up', 0.2);
    if (this.player) {
      this.spawnSparks(this.player.x, this.player.y + 1.0, this.player.z, 0x24e5ff, 20);
      this.spawnSparks(this.player.x, this.player.y + 1.4, this.player.z, 0xffd62e, 14);
    }
    this.emitHud();
  }

  private completeAscendToNextFloor(): void {
    this.towerTeleportTransitionTimer = 0;
    this.towerPortalActive = false;
    this.towerFloor = Math.min(999, Math.max(1, this.towerFloor + 1));

    // Remove previous floor monsters while keeping player & pet alive
    for (const c of this.combatants) {
      if (!c.isPlayer) {
        this.scene.remove(c.rig.root);
      }
    }
    this.combatants = this.player ? [this.player] : [];
    this.clearTransientWorldEntities();

    const theme = this.arena.buildTowerFloor(this.towerFloor);
    this.towerThemeName = theme.name;
    this.applyTowerFloorAtmosphere(this.towerFloor);

    const p = this.player;
    if (p) {
      p.x = 0;
      p.z = 21.5;
      p.y = this.arena.getGroundHeight(0, 21.5, 10);
      p.vx = 0;
      p.vy = 0;
      p.vz = 0;
      p.knockVx = 0;
      p.knockVz = 0;
      p.yaw = Math.PI;
      p.fallPeakY = p.y;
      p.wasAirborne = false;
      p.invulnTime = 2.5;
      // Floor clear restoration & boost
      const healAmt = Math.round(p.maxHp * 0.45);
      p.hp = Math.min(p.maxHp, p.hp + healAmt);
      p.shieldHp = Math.min(p.shieldMaxHp, p.shieldHp + 45);
      p.armorHp = Math.max(p.armorHp, p.shieldHp);
      p.dashCd *= 0.5;
      p.gravityCd *= 0.5;
      p.pulseCd *= 0.5;
      p.shieldCd *= 0.5;
      p.beamCd *= 0.5;
      for (const k of Object.keys(p.abilityCds)) p.abilityCds[k] *= 0.5;
      this.arena.resolveCircleCollisions(p, 0.72);
    }

    if (this.playerPet && p) {
      this.playerPet.x = p.x - 1.4;
      this.playerPet.y = p.y + 1.45;
      this.playerPet.z = p.z - 0.8;
    }

    // Top up ammo, plates & grenades between floors
    this.armorPlates = Math.min(this.maxArmorPlates, this.armorPlates + 1);
    this.playerGrenades = Math.min(this.maxGrenades, this.playerGrenades + 1);
    this.reloading = false;
    this.reloadTimer = 0;
    for (const w of WEAPONS) {
      const slot = this.weaponAmmo[w.id];
      if (slot) {
        slot.mag = w.magSize;
        slot.reserve = Math.min(w.reserveMax, slot.reserve + Math.round(w.reserveMax * 0.5));
      }
    }
    this.speedSurgeTimer = Math.max(this.speedSurgeTimer, 4.0);
    this.cameraYaw = 0;
    this.cameraPitch = -0.03;
    this.matchCountdown = 0.9;

    this.spawnApexSpireWave(this.towerFloor);
    this.matchStartCount = Math.max(this.matchStartCount, this.combatants.length);
    this.audio.play('shield');
    this.emit(
      'killFeed',
      `🗼 WELCOME TO FLOOR ${this.towerFloor} · ${this.towerThemeName}! (${this.towerWaveTotal} MONSTERS)`,
    );
    this.emitHud();
  }

  private triggerVictoryTransition(placement: number, teamWon?: boolean): void {
    if (this.victorySlowMoTimer > 0) return;
    this.victorySlowMoTimer = 1.45;
    this.victorySlowMoPlacement = placement;
    this.victorySlowMoTeamWon = teamWon;
    if (this.player) {
      this.player.emoteId = 'dance';
      this.player.emoteTimer = 3.0;
      this.player.emotePhase = 0;
    }
    this.audio.play('victory');
    const title =
      this.roomConfig.mode === 'boss_raid'
        ? 'TITAN VANQUISHED!'
        : this.roomConfig.mode === 'apex_spire'
          ? `FLOOR ${this.towerFloor} CLEARED!`
          : 'VICTORY ROYALE!';
    const sub =
      this.roomConfig.mode === 'boss_raid'
        ? 'RAID LOOT UNLOCKED!'
        : this.roomConfig.mode === 'apex_spire'
          ? 'ASCEND TO THE NEXT SPIRE LEVEL!'
          : 'APEX CHAMPION OF THE ARENA!';
    this.emit('victoryBanner', {
      title,
      sub,
      placement,
      isRaid: this.roomConfig.mode === 'boss_raid',
      isTower: this.roomConfig.mode === 'apex_spire',
    });
    this.triggerCelebrationFireworks();
  }

  private enterKillCamOrFinish(placement: number, teamWon?: boolean): void {
    const killer = this.combatants.find((c) => c.id === this.player.lastDamagerId && c.id !== 'player');
    if (killer && this.killCamTimer <= 0) {
      this.killCamKillerId = killer.id;
      this.pendingPlacement = placement;
      this.pendingTeamWon = teamWon;
      this.killCamTimer = 2.8;
      const recapEntries = Array.from(this.incomingDamageMap.entries())
        .map(([source, amount]) => ({ source, amount: Math.round(amount) }))
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 4);
      this.killCamInfo = {
        killerName: killer.name,
        weaponName: getWeaponById(killer.activeWeapon).name,
        killerHp: Math.ceil(killer.hp),
        killerMaxHp: killer.maxHp,
        killerShield: Math.ceil(killer.shieldHp),
        killerElims: killer.elims,
        remainingSec: this.killCamTimer,
        dropSpecialClaimed: Boolean(killer.wonDropSpecial),
        damageRecap: recapEntries,
      };
      return;
    }
    this.finishMatch(placement, teamWon);
  }

  private getCombatantHitbox(
    c: Combatant,
    out: {
      scale: number;
      stanceScale: number;
      bottomY: number;
      bodyTop: number;
      headBottom: number;
      headTop: number;
      bodyRadius: number;
      headRadius: number;
      chestY: number;
      headCenterY: number;
    } = {
      scale: 1,
      stanceScale: 1,
      bottomY: 0,
      bodyTop: 0,
      headBottom: 0,
      headTop: 0,
      bodyRadius: 0.46,
      headRadius: 0.34,
      chestY: 0,
      headCenterY: 0,
    },
  ) {
    const scale = c.isBoss ? 1.85 : 1.0;
    const isSliding = c.slideTimer > 0 || (c.isPlayer && this.slideTimer > 0);
    const isRolling = c.dashTime > 0;
    const isCrouching = c.isPlayer && this.crouching;
    const stanceScale = isSliding ? 0.6 : isRolling ? 0.72 : isCrouching ? 0.76 : 1.0;
    const bodyTop = c.y + 1.38 * scale * stanceScale;
    const headBottom = c.y + 1.34 * scale * stanceScale;
    const headTop = c.y + 1.96 * scale * stanceScale;
    out.scale = scale;
    out.stanceScale = stanceScale;
    out.bottomY = c.y;
    out.bodyTop = bodyTop;
    out.headBottom = headBottom;
    out.headTop = headTop;
    out.bodyRadius = 0.46 * scale;
    out.headRadius = (this.bigHeadMode ? 0.52 : 0.34) * scale;
    out.chestY = c.y + 1.08 * scale * stanceScale;
    out.headCenterY = c.y + 1.66 * scale * stanceScale;
    return out;
  }

  private testSegmentVsCylinder(
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    cx: number,
    cz: number,
    radius: number,
    yMin: number,
    yMax: number,
  ): number | null {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dz = z2 - z1;
    const fx = x1 - cx;
    const fz = z1 - cz;

    const a = dx * dx + dz * dz;
    const c0 = fx * fx + fz * fz - radius * radius;
    let tEnterXZ = 0;
    let tExitXZ = 1;

    if (a < 1e-8) {
      if (c0 > 0) return null;
    } else {
      const b = 2 * (fx * dx + fz * dz);
      const disc = b * b - 4 * a * c0;
      if (disc < 0) return null;
      const sqrtD = Math.sqrt(disc);
      tEnterXZ = Math.max(0, (-b - sqrtD) / (2 * a));
      tExitXZ = Math.min(1, (-b + sqrtD) / (2 * a));
      if (tEnterXZ > tExitXZ) return null;
    }

    let tEnterY = 0;
    let tExitY = 1;
    if (Math.abs(dy) < 1e-8) {
      if (y1 < yMin || y1 > yMax) return null;
    } else {
      const ta = (yMin - y1) / dy;
      const tb = (yMax - y1) / dy;
      tEnterY = Math.max(0, Math.min(ta, tb));
      tExitY = Math.min(1, Math.max(ta, tb));
    }

    const tEnter = Math.max(tEnterXZ, tEnterY);
    const tExit = Math.min(tExitXZ, tExitY);
    if (tEnter > tExit || tExit < 0 || tEnter > 1) return null;
    return Math.max(0, tEnter);
  }

  private testSegmentHitCombatant(
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    c: Combatant,
    extraRadius = 0,
  ): { t: number; isHead: boolean } | null {
    const hb = this.getCombatantHitbox(c, this._hbOther);
    const tHead = this.testSegmentVsCylinder(
      x1,
      y1,
      z1,
      x2,
      y2,
      z2,
      c.x,
      c.z,
      hb.headRadius + extraRadius,
      hb.headBottom,
      hb.headTop,
    );
    const tBody = this.testSegmentVsCylinder(
      x1,
      y1,
      z1,
      x2,
      y2,
      z2,
      c.x,
      c.z,
      hb.bodyRadius + extraRadius,
      hb.bottomY - 0.04,
      hb.bodyTop,
    );

    if (tHead === null && tBody === null) return null;
    if (tHead !== null && tBody !== null) {
      if (tHead <= tBody + 0.08) return { t: tHead, isHead: true };
      return { t: tBody, isHead: false };
    }
    if (tHead !== null) return { t: tHead, isHead: true };
    return { t: tBody!, isHead: false };
  }

  private applyAimbotAssist(dt: number): void {
    const p = this.player;
    if (!p || !p.alive) {
      this.aimbotTargetId = null;
      return;
    }

    let locked: Combatant | null = null;
    if (this.aimbotTargetId !== null) {
      const candidate = this.combatants.find((c) => c.id === this.aimbotTargetId) ?? null;
      if (
        candidate &&
        candidate.alive &&
        !candidate.isPlayer &&
        (p.team === 'solo' || candidate.team !== p.team)
      ) {
        locked = candidate;
      } else {
        this.aimbotTargetId = null;
      }
    }

    const eyeY = p.y + this.currentEyeHeight;
    if (!locked) {
      let best: Combatant | null = null;
      let bestScore = Infinity;
      for (const c of this.combatants) {
        if (!c.alive || c.isPlayer) continue;
        if (p.team !== 'solo' && c.team === p.team) continue;
        const cHb = this.getCombatantHitbox(c, this._hbOther);
        const dist = Math.hypot(c.x - p.x, c.z - p.z);
        const los = this.arena.hasLineOfSight(p.x, eyeY, p.z, c.x, cHb.chestY, c.z);
        const score = dist + (los ? 0 : 35);
        if (score < bestScore) {
          bestScore = score;
          best = c;
        }
      }
      if (!best) return;
      this.aimbotTargetId = best.id;
      locked = best;
    }

    const lockedHb = this.getCombatantHitbox(locked, this._hbOther);
    const aimTargetY = lockedHb.chestY + (lockedHb.headCenterY - lockedHb.chestY) * 0.45;
    const dx = locked.x - p.x;
    const dz = locked.z - p.z;
    const dy = aimTargetY - eyeY;
    const horiz = Math.max(0.05, Math.hypot(dx, dz));
    const targetYaw = Math.atan2(-dx, -dz);
    const targetPitch = Math.max(-1.05, Math.min(1.05, Math.atan2(dy, horiz)));

    let diffYaw = targetYaw - this.cameraYaw;
    while (diffYaw > Math.PI) diffYaw -= Math.PI * 2;
    while (diffYaw < -Math.PI) diffYaw += Math.PI * 2;

    const diffPitch = targetPitch - this.cameraPitch;
    const angErr = Math.hypot(diffYaw, diffPitch);
    const trackRate = angErr > 0.14 ? 20 : 44;
    const snap = 1 - Math.exp(-trackRate * dt);
    this.cameraYaw += diffYaw * snap;
    while (this.cameraYaw > Math.PI) this.cameraYaw -= Math.PI * 2;
    while (this.cameraYaw < -Math.PI) this.cameraYaw += Math.PI * 2;
    this.cameraPitch = Math.max(-1.05, Math.min(1.05, this.cameraPitch + diffPitch * snap));
  }

  private applyMobileAimAssist(dt: number): void {
    const strength = this.getMobileAimAssistStrength();
    if (strength <= 0.01) return;
    const p = this.player;
    if (!p || !p.alive) return;
    const recentlyAiming =
      this.mobileFireActive ||
      Math.hypot(this.mobileMoveX, this.mobileMoveY) > 0.05 ||
      this.matchTime - this.touchLookRecentlyUsedAt < 2.5;
    if (!recentlyAiming) return;

    const eyeY = p.y + this.currentEyeHeight;
    const fwdX = -Math.sin(this.cameraYaw) * Math.cos(this.cameraPitch);
    const fwdY = Math.sin(this.cameraPitch);
    const fwdZ = -Math.cos(this.cameraYaw) * Math.cos(this.cameraPitch);
    const maxConeRad = 0.24;
    let bestTarget: Combatant | null = null;
    let bestAngle = maxConeRad;

    for (const c of this.combatants) {
      if (!c.alive || c.isPlayer) continue;
      if (p.team !== 'solo' && c.team === p.team) continue;
      const hb = this.getCombatantHitbox(c, this._hbOther);
      const dx = c.x - p.x;
      const dy = hb.chestY - eyeY;
      const dz = c.z - p.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < 0.8 || dist > 62) continue;
      const dot = Math.max(-1, Math.min(1, (dx * fwdX + dy * fwdY + dz * fwdZ) / dist));
      const ang = Math.acos(dot);
      if (ang < bestAngle) {
        if (!this.arena.hasLineOfSight(p.x, eyeY, p.z, c.x, hb.chestY, c.z)) continue;
        bestAngle = ang;
        bestTarget = c;
      }
    }
    if (!bestTarget) return;

    const hb = this.getCombatantHitbox(bestTarget, this._hbOther);
    const dx = bestTarget.x - p.x;
    const dz = bestTarget.z - p.z;
    const dy = hb.chestY - eyeY;
    const horiz = Math.max(0.05, Math.hypot(dx, dz));
    const targetYaw = Math.atan2(-dx, -dz);
    const targetPitch = Math.max(-1.05, Math.min(1.05, Math.atan2(dy, horiz)));

    let diffYaw = targetYaw - this.cameraYaw;
    while (diffYaw > Math.PI) diffYaw -= Math.PI * 2;
    while (diffYaw < -Math.PI) diffYaw += Math.PI * 2;
    const diffPitch = targetPitch - this.cameraPitch;

    const pull = Math.min(0.45, strength * 3.8 * dt);
    this.cameraYaw += diffYaw * pull;
    while (this.cameraYaw > Math.PI) this.cameraYaw -= Math.PI * 2;
    while (this.cameraYaw < -Math.PI) this.cameraYaw += Math.PI * 2;
    this.cameraPitch = Math.max(-1.05, Math.min(1.05, this.cameraPitch + diffPitch * pull));
  }

  private getNextZoneRadius(): number {
    if (!this.isZoneMode()) {
      return 0;
    }
    if (this.zoneFinalHold) {
      return this.zoneRadius;
    }
    const phase = ZONE_PHASES[Math.min(this.phaseIndex, ZONE_PHASES.length - 1)];
    return phase.targetRadius;
  }

  private updateZone(dt: number): void {
    if (!this.isZoneMode()) {
      return;
    }
    const phase = ZONE_PHASES[Math.min(this.phaseIndex, ZONE_PHASES.length - 1)];
    if (!this.zoneFinalHold && !this.zoneFrozen) {
      const modeSpeed = this.roomConfig.mode === 'blitz' ? 2.2 : this.roomConfig.mode === 'tournament' ? 1.65 : 1.0;
      const zDt = dt * this.zoneSpeedMult * modeSpeed;
      this.phaseTimer -= zDt;
      if (this.phaseState === 'wait') {
        if (this.phaseTimer <= 0) {
          this.phaseState = 'shrink';
          this.phaseTimer = phase.shrinkTime;
          this.phaseStartRadius = this.zoneRadius;
          this.phaseStartCenterX = this.zoneCenterX;
          this.phaseStartCenterZ = this.zoneCenterZ;
          this.emit('killFeed', `⚠ ZONE PHASE ${this.phaseIndex + 1} SHRINKING!`);
          this.emit('streakBanner', {
            title: `⚠ ZONE PHASE ${this.phaseIndex + 1} CLOSING!`,
            sub: `ENERGY WALL SHRINKING TO ${phase.targetRadius}M · MOVE INSIDE!`,
            color: '#ff3b9a',
          });
          this.audio.play('vortex', 0.25);
        }
      } else {
        const progress = Math.max(0, Math.min(1, 1 - Math.max(0, this.phaseTimer) / phase.shrinkTime));
        const endRadius = Math.min(this.phaseStartRadius, phase.targetRadius);
        this.zoneRadius = this.phaseStartRadius + (endRadius - this.phaseStartRadius) * progress;
        this.zoneCenterX = this.phaseStartCenterX + (this.nextCenterX - this.phaseStartCenterX) * progress;
        this.zoneCenterZ = this.phaseStartCenterZ + (this.nextCenterZ - this.phaseStartCenterZ) * progress;

        if (this.phaseTimer <= 0) {
          this.zoneRadius = endRadius;
          this.zoneCenterX = this.nextCenterX;
          this.zoneCenterZ = this.nextCenterZ;
          if (this.phaseIndex < ZONE_PHASES.length - 1) {
            this.phaseIndex++;
            this.phaseState = 'wait';
            this.phaseTimer = ZONE_PHASES[this.phaseIndex].waitTime;
            const nextAng = Math.random() * Math.PI * 2;
            const maxShift = Math.max(2, phase.targetRadius * 0.25);
            this.nextCenterX = Math.max(-16, Math.min(16, this.zoneCenterX + Math.cos(nextAng) * maxShift));
            this.nextCenterZ = Math.max(-16, Math.min(16, this.zoneCenterZ + Math.sin(nextAng) * maxShift));
          } else {
            this.phaseState = 'wait';
            this.phaseTimer = 0;
            this.zoneFinalHold = true;
          }
        }
      }
    }

    const dps = Math.max(8, phase.dps);
    let playerOutside = false;
    for (const c of this.combatants) {
      if (!c.alive) continue;
      if (Math.hypot(c.x - this.zoneCenterX, c.z - this.zoneCenterZ) > this.zoneRadius) {
        this.applyDamage(c, dps * dt, 'storm', false, false, 'Energy Storm');
        if (c.isPlayer) playerOutside = true;
      }
    }
    if (playerOutside && !this.godMode) {
      this.stormDamageTickTimer += dt;
      this.zoneSirenTimer += dt;
      if (this.stormDamageTickTimer >= 0.75) {
        this.stormDamageTickTimer = 0;
        this.damageFlash = Math.max(this.damageFlash, 0.58);
        this.audio.play('hit', -0.25);
        this.emit('damagePopup', {
          x: window.innerWidth * 0.5,
          y: window.innerHeight * 0.36,
          text: `-${Math.round(dps * 0.75)} STORM`,
          kind: 'dmg',
        });
      }
      if (this.zoneSirenTimer >= 2.1) {
        this.zoneSirenTimer = 0;
        this.audio.play('vortex', 0.45);
      }
    } else {
      this.stormDamageTickTimer = 0;
      this.zoneSirenTimer = 0;
    }
  }

  private handlePlayerInput(dt: number, movementOnly: boolean): void {
    const p = this.player;
    if (!p.alive) return;

    let fwdInput = this.mobileMoveY;
    let strafeInput = this.mobileMoveX;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwdInput += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwdInput -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafeInput += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafeInput -= 1;

    let gpFire = false;
    let gpJump = false;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads?.[0];
    if (gp) {
      if (Math.abs(gp.axes[0]) > 0.2) strafeInput += gp.axes[0];
      if (Math.abs(gp.axes[1]) > 0.2) fwdInput -= gp.axes[1];
      if (!(this.aimbotEnabled && this.aimbotTargetId !== null)) {
        if (Math.abs(gp.axes[2]) > 0.22) this.cameraYaw -= gp.axes[2] * 2.6 * dt;
        if (Math.abs(gp.axes[3]) > 0.22) {
          this.cameraPitch = Math.max(-1.05, Math.min(1.05, this.cameraPitch - gp.axes[3] * 1.9 * dt));
        }
      }
      if (gp.buttons[7]?.pressed || gp.buttons[0]?.pressed) gpFire = true;
      if (!movementOnly) {
        if (gp.buttons[1]?.pressed) this.triggerAbility('dash');
        if (gp.buttons[2]?.pressed) this.triggerAbility('gravity');
        if (gp.buttons[3]?.pressed) this.triggerAbility('pulse');
        if (gp.buttons[4]?.pressed) this.triggerAbility('shield');
        if (gp.buttons[5]?.pressed) this.triggerAbility('beam');
      }
      if (gp.buttons[6]?.pressed) gpJump = true;
    }

    const groundY = this.arena.getGroundHeight(p.x, p.z, p.y + 0.15);
    const onGround = p.y <= groundY + 0.08 && p.vy <= 0.1;

    if ((this.keys.has('Space') || gpJump || this.mobileJumpQueued)) {
      if (onGround) {
        this.crouching = false;
        this.cancelEmote();
        p.vy = this.lowGravity ? 13.0 : 9.8;
        this.audio.play('jump');
        if (this.slideTimer > 0) {
          this.slideTimer = 0;
          p.vx += this.slideDirX * 5.0;
          p.vz += this.slideDirZ * 5.0;
        }
      } else if (p.vy > -2 && p.vy < 4.5) {
        // Vault / Mantle boost near barriers or deck edges
        const fx = -Math.sin(this.cameraYaw);
        const fz = -Math.cos(this.cameraYaw);
        if (this.arena.isBlockedAt(p.x + fx * 1.05, p.y + 0.35, p.z + fz * 1.05, 0.55) &&
            !this.arena.isBlockedAt(p.x + fx * 1.05, p.y + 1.45, p.z + fz * 1.05, 0.55)) {
          p.vy = 7.8;
          p.vx += fx * 2.2;
          p.vz += fz * 2.2;
        }
      }
    }
    this.mobileJumpQueued = false;
    this.mobileSlideQueued = false;

    this.slideCd = Math.max(0, this.slideCd - dt);
    const len = Math.hypot(fwdInput, strafeInput);
    const wantsSprint =
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.mobileSprintActive) &&
      len > 0.05 &&
      this.slideTimer <= 0 &&
      !this.adsZoom;

    if (wantsSprint) {
      this.crouching = false;
      this.cancelEmote();
    }

    if (this.godMode) {
      this.stamina = this.maxStamina;
      this.exhausted = false;
      this.isSprinting = wantsSprint;
    } else if (wantsSprint && !this.exhausted && this.stamina > 0.5) {
      this.isSprinting = true;
      this.stamina = Math.max(0, this.stamina - 26 * dt);
      this.staminaRegenDelay = 0.65;
      if (this.stamina <= 0.5) {
        this.stamina = 0;
        this.exhausted = true;
        this.isSprinting = false;
        this.emit('killFeed', '😮‍💨 EXHAUSTED! RECOVER STAMINA TO SPRINT OR DASH!');
      }
    } else {
      this.isSprinting = false;
      if (this.slideTimer <= 0) {
        if (this.staminaRegenDelay > 0) {
          this.staminaRegenDelay = Math.max(0, this.staminaRegenDelay - dt);
        } else {
          const armorEnch = this.getSave().equippedArmorEnchant ?? 'none';
          const regenRate = (this.exhausted ? 18 : 26) * (armorEnch === 'phantom_stride' ? 1.25 : 1.0);
          this.stamina = Math.min(this.maxStamina, this.stamina + regenRate * dt);
          if (this.exhausted && this.stamina >= 32) {
            this.exhausted = false;
          }
        }
      }
    }

    if (this.slideTimer > 0) {
      this.crouching = false;
      this.cancelEmote();
      this.slideTimer = Math.max(0, this.slideTimer - dt);
      const slideFrac = 0.65 + (this.slideTimer / 0.54) * 0.95;
      const slideSpeed = PLAYER_BASE_SPEED * 1.48 * p.speedMult * (this.superSpeed ? 1.8 : 1.0) * slideFrac;
      p.vx = this.slideDirX * slideSpeed;
      p.vz = this.slideDirZ * slideSpeed;
    } else if (len > 0.01) {
      if (len > 0.2) this.cancelEmote();
      const nf = fwdInput / Math.max(1, len);
      const ns = strafeInput / Math.max(1, len);
      const fwdX = -Math.sin(this.cameraYaw);
      const fwdZ = -Math.cos(this.cameraYaw);
      const rightX = Math.cos(this.cameraYaw);
      const rightZ = -Math.sin(this.cameraYaw);
      const adminSpd = this.superSpeed ? 2.0 : 1.0;
      const surgeSpd = this.overchargeTimer > 0 ? 1.25 : 1.0;
      const spellSurgeSpd = this.speedSurgeTimer > 0 ? 1.38 : 1.0;
      const strideEnchSpd = (this.getSave().equippedArmorEnchant ?? 'none') === 'phantom_stride' ? 1.12 : 1.0;
      const streakSpd = this.killStreak >= 2 ? 1.15 : 1.0;
      const slowSpd = p.slowTimer > 0 ? 0.45 : 1.0;
      const exhaustSpd = this.exhausted ? 0.72 : 1.0;
      const crouchSpd = this.crouching ? 0.62 : 1.0;
      const adsSpd = this.adsZoom ? 0.76 : 1.0;
      const sprintSpd = this.isSprinting ? 1.42 : 1.0;
      const moveSpeed =
        PLAYER_BASE_SPEED *
        p.speedMult *
        adminSpd *
        surgeSpd *
        spellSurgeSpd *
        strideEnchSpd *
        streakSpd *
        slowSpd *
        exhaustSpd *
        crouchSpd *
        adsSpd *
        sprintSpd;
      const targetVx = (fwdX * nf + rightX * ns) * moveSpeed;
      const targetVz = (fwdZ * nf + rightZ * ns) * moveSpeed;
      const accel = 1 - Math.exp(-18 * dt);
      p.vx += (targetVx - p.vx) * accel;
      p.vz += (targetVz - p.vz) * accel;
    } else {
      const decel = Math.exp(-16 * dt);
      p.vx *= decel;
      p.vz *= decel;
    }

    // Distance traveled & Footstep SFX cadence
    const horizSpeed = Math.hypot(p.vx, p.vz);
    if (horizSpeed > 0.35) {
      const stepDelta = horizSpeed * dt;
      this.distanceTraveled += stepDelta;
      if (onGround && this.slideTimer <= 0) {
        this.playerStepDist += stepDelta;
        const stepThreshold = this.isSprinting ? 1.85 : this.crouching ? 2.8 : 2.35;
        if (this.playerStepDist >= stepThreshold) {
          this.playerStepDist = 0;
          this.audio.play('footstep', (Math.random() - 0.5) * 0.16);
          this.spawnFootstepRipple(p.x, groundY + 0.03, p.z, p.trailColor);
        }
      }
    }

    p.yaw = this.cameraYaw + Math.PI;
    p.pitch = this.cameraPitch;

    if (!movementOnly && (this.mouseDown || gpFire || this.mobileFireActive)) {
      this.cancelEmote();
      if (this.isMeleeOnlyMap()) {
        this.triggerMeleeAttack();
      } else {
        this.fireWeapon(p);
      }
    }
  }

  private getAim3DPoint(out = this._tmpV1): THREE.Vector3 {
    this._tmpEuler.set(this.cameraPitch, this.cameraYaw, 0, 'YXZ');
    const dir = this._aimDir.set(0, 0, -1).applyEuler(this._tmpEuler).normalize();
    const eye = this._aimEye.set(this.player.x, this.player.y + this.currentEyeHeight, this.player.z);

    let maxT = 75;
    for (let t = 0.5; t < maxT; t += 0.35) {
      const sx = eye.x + dir.x * t;
      const sy = eye.y + dir.y * t;
      const sz = eye.z + dir.z * t;
      if (sy <= 0.05 || this.arena.hitBarrierAtPoint(sx, sy, sz, 0.18) || this.arena.hitSolidDeckAtPoint(sx, sy, sz)) {
        maxT = t;
        break;
      }
    }

    const endPt = this._aimEnd.copy(eye).addScaledVector(dir, maxT);
    let bestT = maxT;
    for (const c of this.combatants) {
      if (!c.alive || c.isPlayer) continue;
      if (this.player.team !== 'solo' && c.team === this.player.team) continue;
      const hit = this.testSegmentHitCombatant(eye.x, eye.y, eye.z, endPt.x, endPt.y, endPt.z, c, 0.06);
      if (hit) {
        const hitDist = hit.t * maxT;
        if (hitDist > 0.15 && hitDist < bestT) {
          bestT = hitDist;
        }
      }
    }

    return out.copy(eye).addScaledVector(dir, bestT);
  }

  private updateBots(dt: number): void {
    const frenzySpeed = this.botFrenzy ? 1.45 : 1.0;
    const meleeOnly = this.isMeleeOnlyMap();
    this.botAiTick = (this.botAiTick + 1) & 0xffff;
    let botIdx = 0;

    for (const bot of this.combatants) {
      if (bot.isPlayer || !bot.alive) continue;
      const myBotIdx = botIdx++;

      if (bot.isDummy) {
        if ((bot.dummyMoveAmp ?? 0) > 0 && bot.dummyBaseX !== undefined) {
          bot.dummyPhase = (bot.dummyPhase ?? 0) + dt * (bot.dummyMoveSpeed ?? 1.5);
          const targetX = bot.dummyBaseX + Math.sin(bot.dummyPhase) * (bot.dummyMoveAmp ?? 3.5);
          bot.vx = (targetX - bot.x) / Math.max(0.016, dt);
          bot.vz = 0;
          bot.yaw = 0;
        } else {
          bot.vx = 0;
          bot.vz = 0;
        }
        continue;
      }

      if (this.botsFrozen) {
        bot.vx = 0;
        bot.vz = 0;
        continue;
      }

      const diffMap: Record<string, number> = {
        chill: 0.16,
        standard: 0.45,
        pro: 0.78,
        nightmare: 1.0,
      };
      const skill =
        !bot.isAdminBot && !bot.isBoss && this.botDifficultyOverride !== 'auto'
          ? (diffMap[this.botDifficultyOverride] ?? bot.aiSkillScale)
          : bot.aiSkillScale;
      const wDef = getWeaponById(bot.activeWeapon);
      const botMeleeDef = getMeleeWeaponById(bot.meleeWeaponId ?? 'cyber_katana');
      if (meleeOnly) {
        bot.reloadTimer = 0;
      } else if (bot.reloadTimer > 0) {
        bot.reloadTimer = Math.max(0, bot.reloadTimer - dt);
        if (bot.reloadTimer <= 0) {
          bot.ammoMag = wDef.magSize;
        }
      }
      bot.slideTimer = Math.max(0, bot.slideTimer - dt);
      bot.slideCd = Math.max(0, bot.slideCd - dt);
      bot.isSprinting = false;

      bot.aiThinkTimer -= dt;
      bot.aiJumpCd = Math.max(0, bot.aiJumpCd - dt);
      bot.grenadeThrowCd = Math.max(0, (bot.grenadeThrowCd ?? 0) - dt);

      const distZoneCenter = Math.hypot(bot.x - this.zoneCenterX, bot.z - this.zoneCenterZ);
      const outsideOrEdge = this.isZoneMode() && distZoneCenter > this.zoneRadius - 5.5;

      let insideVortex: GravityTrap | null = null;
      for (const t of this.traps) {
        if (t.fallingTime <= 0 && t.ownerId !== bot.id && (this.chaosMode || bot.team === 'solo' || t.team !== bot.team)) {
          if (Math.hypot(t.x - bot.x, t.z - bot.z) < t.radius + 1.0) {
            insideVortex = t;
            break;
          }
        }
      }

      let dodgeX = 0;
      let dodgeZ = 0;
      for (const g of this.grenades) {
        const gdx = bot.x - g.x;
        const gdz = bot.z - g.z;
        const gd = Math.hypot(gdx, gdz);
        if (gd < 7.2 && gd > 0.1) {
          dodgeX = gdx / gd;
          dodgeZ = gdz / gd;
          if (bot.dashCd <= 0 && skill > 0.2) {
            bot.vx = dodgeX * BOT_BASE_SPEED;
            bot.vz = dodgeZ * BOT_BASE_SPEED;
            this.castDash(bot);
          }
          break;
        }
      }
      if (dodgeX === 0 && dodgeZ === 0) for (const proj of this.projectiles) {
        if (proj.ownerId === bot.id) continue;
        if (!this.chaosMode && bot.team !== 'solo' && proj.team === bot.team) continue;
        const dx = bot.x - proj.x;
        const dz = bot.z - proj.z;
        const d = Math.hypot(dx, dz);
        if (d < 11 && d > 0.4) {
          const pSpeed = Math.hypot(proj.vx, proj.vz);
          if (pSpeed > 1) {
            const dot = (dx * proj.vx + dz * proj.vz) / (d * pSpeed);
            if (dot > 0.88) {
              const perpX = -proj.vz / pSpeed;
              const perpZ = proj.vx / pSpeed;
              dodgeX = perpX * bot.aiStrafeDir;
              dodgeZ = perpZ * bot.aiStrafeDir;
              if (skill > 0.25 && bot.dashCd <= 0 && Math.random() < 0.08 + skill * 0.14) {
                bot.vx = dodgeX * BOT_BASE_SPEED;
                bot.vz = dodgeZ * BOT_BASE_SPEED;
                this.castDash(bot);
              } else if (skill > 0.18 && bot.slideTimer <= 0 && bot.slideCd <= 0 && Math.random() < 0.14 + skill * 0.2) {
                const sLen = Math.hypot(dodgeX, dodgeZ) || 1;
                bot.slideDirX = dodgeX / sLen;
                bot.slideDirZ = dodgeZ / sLen;
                bot.slideTimer = 0.45;
                bot.slideCd = 2.6 - skill * 1.0;
              }
              break;
            }
          }
        }
      }

      let bestTarget: Combatant | null = null;
      let stickyValid: Combatant | null = null;
      const isApexSpire = this.roomConfig.mode === 'apex_spire';
      if (bot.aiTargetId) {
        const cur = this.combatants.find((o) => o.id === bot.aiTargetId) ?? null;
        if (
          cur &&
          cur.alive &&
          cur.id !== bot.id &&
          (isApexSpire ? cur.isPlayer : (this.chaosMode || bot.team === 'solo' || cur.team !== bot.team))
        ) {
          stickyValid = cur;
        } else {
          bot.aiTargetId = null;
        }
      }

      const botHbSelf = this.getCombatantHitbox(bot, this._hbSelf);
      const shouldScanTargets = (myBotIdx + this.botAiTick) % 4 === 0 || !stickyValid || bot.aiThinkTimer <= 0;

      if (isApexSpire) {
        // Apex Spire rule: monsters on each floor never fight each other — all focus exclusively on the player!
        bestTarget = this.player?.alive ? this.player : null;
      } else if (shouldScanTargets) {
        let bestScore = Infinity;
        for (const other of this.combatants) {
          if (!other.alive || other.id === bot.id) continue;
          if (!this.chaosMode && bot.team !== 'solo' && other.team === bot.team) continue;
          const otherHb = this.getCombatantHitbox(other, this._hbOther);
          const d = Math.hypot(other.x - bot.x, other.z - bot.z);
          const hasLos = this.arena.hasLineOfSight(bot.x, botHbSelf.chestY, bot.z, other.x, otherHb.chestY, other.z);
          const losBonus = hasLos ? -2.5 : 8.5;
          const hpRatio = other.hp / Math.max(1, other.maxHp);
          const finishBonus = hpRatio < 0.35 ? -12 : other.hp < 55 ? -7 : 0;
          const closeThreatBonus = d < 10 ? -6 : 0;
          const bountyBonus = this.bountyTargetId === other.id ? -9 : 0;
          const outOfZonePenalty =
            this.isZoneMode() && Math.hypot(other.x - this.zoneCenterX, other.z - this.zoneCenterZ) > this.zoneRadius + 1.5
              ? 8
              : 0;
          const botDuelBonus = !other.isPlayer ? -2.5 : 0;
          const score = d + losBonus + finishBonus + closeThreatBonus + bountyBonus + outOfZonePenalty + botDuelBonus;
          if (score < bestScore) {
            bestScore = score;
            bestTarget = other;
          }
        }

        if (stickyValid) {
          const stickyDist = Math.hypot(stickyValid.x - bot.x, stickyValid.z - bot.z);
          const stickyLowHp = stickyValid.hp < 40;
          if (!bestTarget || bestTarget.id === stickyValid.id || stickyLowHp || stickyDist < bestScore + 10) {
            bestTarget = stickyValid;
          }
        }
      } else {
        bestTarget = stickyValid;
      }
      bot.aiTargetId = bestTarget ? bestTarget.id : null;

      let targetHasLos = false;
      if (bestTarget) {
        const shouldCheckLos = shouldScanTargets || (myBotIdx + this.botAiTick) % 2 === 0 || !this.botLosCache.has(bot.id);
        if (shouldCheckLos) {
          const tHb = this.getCombatantHitbox(bestTarget, this._hbOther);
          targetHasLos = this.arena.hasLineOfSight(bot.x, botHbSelf.chestY, bot.z, bestTarget.x, tHb.chestY, bestTarget.z);
          this.botLosCache.set(bot.id, targetHasLos);
        } else {
          targetHasLos = this.botLosCache.get(bot.id) ?? false;
        }
        // Tactical reload when out of sight with low magazine (guns only)
        if (!meleeOnly && !targetHasLos && bot.reloadTimer <= 0 && bot.ammoMag <= Math.max(1, Math.floor(wDef.magSize * 0.3))) {
          bot.reloadTimer = wDef.reloadTime * (1.16 - skill * 0.28);
        }
      } else {
        this.botLosCache.delete(bot.id);
      }

      const needsCover = Boolean(
        !meleeOnly && bestTarget && (bot.reloadTimer > 0 || (bot.hp < bot.maxHp * (0.44 + skill * 0.16) && bot.shieldHp <= 22)),
      );
      if (outsideOrEdge || needsCover) {
        bot.isSprinting = true;
      }

      if (bot.aiThinkTimer <= 0) {
        bot.aiThinkTimer = 0.24 - skill * 0.12 + Math.random() * 0.1;
        // Rhythmic counter-strafing so bots are harder to track and feel more dynamic
        if (Math.random() < 0.52 + skill * 0.28) bot.aiStrafeDir *= -1;

        if (bot.hp < bot.maxHp * (0.48 + skill * 0.12) && this.healPacks.length > 0) {
          let nearHeal: HealPack | null = null;
          let hd = 18 + skill * 10;
          for (const hp of this.healPacks) {
            const d = Math.hypot(hp.x - bot.x, hp.z - bot.z);
            if (this.isZoneMode() && Math.hypot(hp.x - this.zoneCenterX, hp.z - this.zoneCenterZ) > this.zoneRadius - 2) continue;
            if (d < hd) {
              hd = d;
              nearHeal = hp;
            }
          }
          if (nearHeal) {
            bot.aiGoalX = nearHeal.x;
            bot.aiGoalZ = nearHeal.z;
            bot.isSprinting = true;
          }
        } else if (outsideOrEdge) {
          const pullAng = Math.atan2(this.zoneCenterZ - bot.z, this.zoneCenterX - bot.x) + (Math.random() - 0.5) * 0.35;
          bot.aiGoalX = this.zoneCenterX + Math.cos(pullAng) * Math.max(3, this.zoneRadius * 0.35);
          bot.aiGoalZ = this.zoneCenterZ + Math.sin(pullAng) * Math.max(3, this.zoneRadius * 0.35);
        } else if (bestTarget && needsCover) {
          let bestCover: CoverBarrier | null = null;
          let bestCoverScore = Infinity;
          for (const b of this.arena.barriers) {
            if (!b.alive) continue;
            const dBot = Math.hypot(b.x - bot.x, b.z - bot.z);
            if (dBot > 22 + skill * 7 || (this.isZoneMode() && Math.hypot(b.x - this.zoneCenterX, b.z - this.zoneCenterZ) > this.zoneRadius - 3)) continue;
            const dThreat = Math.hypot(b.x - bestTarget.x, b.z - bestTarget.z);
            const awayX = b.x - bestTarget.x;
            const awayZ = b.z - bestTarget.z;
            const aLen = Math.max(0.1, Math.hypot(awayX, awayZ));
            const spotX = b.x + (awayX / aLen) * 1.9;
            const spotZ = b.z + (awayZ / aLen) * 1.9;
            const breaksLos = !this.arena.hasLineOfSight(spotX, botHbSelf.chestY, spotZ, bestTarget.x, bestTarget.y + 1.1, bestTarget.z);
            const score = dBot - dThreat * 0.48 - (breaksLos ? 11.5 : 0);
            if (score < bestCoverScore) {
              bestCoverScore = score;
              bestCover = b;
            }
          }
          if (bestCover) {
            const awayX = bestCover.x - bestTarget.x;
            const awayZ = bestCover.z - bestTarget.z;
            const aLen = Math.max(0.1, Math.hypot(awayX, awayZ));
            bot.aiGoalX = bestCover.x + (awayX / aLen) * 1.9;
            bot.aiGoalZ = bestCover.z + (awayZ / aLen) * 1.9;
          } else {
            // Reposition laterally away from threat if no nearby barrier
            const awayX = bot.x - bestTarget.x;
            const awayZ = bot.z - bestTarget.z;
            const aLen = Math.max(0.1, Math.hypot(awayX, awayZ));
            const strafeX = (-awayZ / aLen) * bot.aiStrafeDir;
            const strafeZ = (awayX / aLen) * bot.aiStrafeDir;
            bot.aiGoalX = bot.x + ((awayX / aLen) * 0.8 + strafeX * 0.75) * 6.5;
            bot.aiGoalZ = bot.z + ((awayZ / aLen) * 0.8 + strafeZ * 0.75) * 6.5;
          }
        } else if (bestTarget) {
          const toTargetX = bestTarget.x - bot.x;
          const toTargetZ = bestTarget.z - bot.z;
          const d = Math.max(0.1, Math.hypot(toTargetX, toTargetZ));
          const nx = toTargetX / d;
          const nz = toTargetZ / d;
          if (meleeOnly) {
            const idealDist = Math.max(1.5, botMeleeDef.range * 0.68);
            if (d > idealDist + 1.2) bot.isSprinting = true;
            const radialPush = d > idealDist + 0.7 ? 1.12 : d < idealDist - 0.6 ? -0.45 : 0.25;
            const strafeX = -nz * bot.aiStrafeDir;
            const strafeZ = nx * bot.aiStrafeDir;
            const strafeWeight = d < idealDist + 1.6 ? 0.85 + skill * 0.45 : 0.28;
            bot.aiGoalX = bot.x + (nx * radialPush + strafeX * strafeWeight) * 5.2;
            bot.aiGoalZ = bot.z + (nz * radialPush + strafeZ * strafeWeight) * 5.2;
            if (d > 4.2 && d < 11.5 && bot.dashCd <= 0 && skill > 0.2 && Math.random() < 0.05 + skill * 0.06) {
              bot.vx = nx * BOT_BASE_SPEED;
              bot.vz = nz * BOT_BASE_SPEED;
              this.castDash(bot);
            }
          } else {
            const arch = wDef.archetype ?? wDef.id;
            const idealDist = arch === 'shotgun' ? 6.2 : arch === 'sniper' ? 22.5 : arch === 'smg' ? 9.2 : arch === 'pistol' ? 11.5 : 14.0;
            if (!targetHasLos || d > idealDist + 5) bot.isSprinting = true;
            const radialPush = !targetHasLos ? 1.08 : d > idealDist + 2.5 ? 1.0 : d < idealDist - 2.8 ? -0.95 : 0.12;
            const strafeX = -nz * bot.aiStrafeDir;
            const strafeZ = nx * bot.aiStrafeDir;
            const strafeWeight = targetHasLos ? 1.1 + skill * 0.72 : 0.75;
            bot.aiGoalX = bot.x + (nx * radialPush + strafeX * strafeWeight) * 6.8;
            bot.aiGoalZ = bot.z + (nz * radialPush + strafeZ * strafeWeight) * 6.8;
          }
        }
      }

      let dirX = bot.aiGoalX - bot.x;
      let dirZ = bot.aiGoalZ - bot.z;
      const gLen = Math.hypot(dirX, dirZ);
      if (gLen > 0.4) {
        dirX /= gLen;
        dirZ /= gLen;
        if (dodgeX !== 0 || dodgeZ !== 0) {
          dirX = dirX * 0.3 + dodgeX * 0.9;
          dirZ = dirZ * 0.3 + dodgeZ * 0.9;
          const dl = Math.hypot(dirX, dirZ) || 1;
          dirX /= dl;
          dirZ /= dl;
        }

        if (this.arena.isBlockedAt(bot.x + dirX * 2.1, bot.y, bot.z + dirZ * 2.1, 0.72)) {
          if (meleeOnly && (bot.meleeCd ?? 0) <= 0 && this.arena.hitBarrierAtPoint(bot.x + dirX * 2.0, bot.y + 1.0, bot.z + dirZ * 2.0, 0.65)) {
            bot.yaw = Math.atan2(dirX, dirZ);
            this.performBotMeleeAttack(bot);
          }
          const ang = Math.atan2(dirZ, dirX);
          const leftAng = ang + 1.05;
          const rightAng = ang - 1.05;
          const leftBlocked = this.arena.isBlockedAt(bot.x + Math.cos(leftAng) * 2.2, bot.y, bot.z + Math.sin(leftAng) * 2.2, 0.72);
          const rightBlocked = this.arena.isBlockedAt(bot.x + Math.cos(rightAng) * 2.2, bot.y, bot.z + Math.sin(rightAng) * 2.2, 0.72);
          if (!leftBlocked) {
            dirX = Math.cos(leftAng);
            dirZ = Math.sin(leftAng);
          } else if (!rightBlocked) {
            dirX = Math.cos(rightAng);
            dirZ = Math.sin(rightAng);
          } else {
            const tmpX = -dirZ * bot.aiStrafeDir;
            const tmpZ = dirX * bot.aiStrafeDir;
            dirX = tmpX;
            dirZ = tmpZ;
          }
        }

        // Tactical slide during combat retreat/push or when closing in with melee
        if (
          bot.slideTimer <= 0 &&
          bot.slideCd <= 0 &&
          skill > 0.16 &&
          bestTarget &&
          (needsCover ||
            (meleeOnly && Math.hypot(bestTarget.x - bot.x, bestTarget.z - bot.z) > 4.5 && Math.hypot(bestTarget.x - bot.x, bestTarget.z - bot.z) < 12) ||
            (!meleeOnly && (wDef.archetype === 'shotgun' || wDef.id === 'shotgun') && Math.hypot(bestTarget.x - bot.x, bestTarget.z - bot.z) < 12.5)) &&
          Math.random() < 0.05 + skill * 0.08
        ) {
          bot.slideDirX = dirX;
          bot.slideDirZ = dirZ;
          bot.slideTimer = 0.45;
          bot.slideCd = 2.4 - skill * 0.95;
        }

        if (bot.slideTimer > 0) {
          const slideSpeed = BOT_BASE_SPEED * 1.45 * bot.speedMult * frenzySpeed;
          bot.vx = bot.slideDirX * slideSpeed;
          bot.vz = bot.slideDirZ * slideSpeed;
        } else {
          const sprintMult = bot.isSprinting ? 1.28 : 1.0;
          bot.vx = dirX * BOT_BASE_SPEED * bot.speedMult * frenzySpeed * sprintMult;
          bot.vz = dirZ * BOT_BASE_SPEED * bot.speedMult * frenzySpeed * sprintMult;
        }
      } else if (bot.slideTimer > 0) {
        const slideSpeed = BOT_BASE_SPEED * 1.45 * bot.speedMult * frenzySpeed;
        bot.vx = bot.slideDirX * slideSpeed;
        bot.vz = bot.slideDirZ * slideSpeed;
      } else {
        bot.vx = dodgeX * BOT_BASE_SPEED * bot.speedMult * frenzySpeed;
        bot.vz = dodgeZ * BOT_BASE_SPEED * bot.speedMult * frenzySpeed;
      }

      if (bestTarget && bot.aiJumpCd <= 0 && skill > 0.2 && bot.slideTimer <= 0) {
        const groundY = this.arena.getGroundHeight(bot.x, bot.z, bot.y + 0.15);
        if (bot.y <= groundY + 0.08 && Math.random() < 0.01 + skill * 0.02) {
          bot.vy = 8.8;
          bot.aiJumpCd = 1.75 - skill * 0.7;
        }
      }

      if (bestTarget) {
        const trueDist = Math.hypot(bestTarget.x - bot.x, bestTarget.z - bot.z);
        if (meleeOnly) {
          const dx = bestTarget.x - bot.x;
          const dy = bestTarget.y - bot.y;
          const dz = bestTarget.z - bot.z;
          bot.yaw = Math.atan2(dx, dz);
          bot.pitch = Math.atan2(dy, Math.max(0.1, trueDist));

          if (trueDist <= botMeleeDef.range * 1.08 && Math.abs(dy) < 2.5 && (bot.meleeCd ?? 0) <= 0) {
            this.performBotMeleeAttack(bot);
          }

          const abilityChance = (0.85 + skill * 1.4) * (this.botFrenzy || this.chaosMode ? 1.85 : 1.0);
          if ((insideVortex || outsideOrEdge || (bot.hp < bot.maxHp * 0.45 && trueDist < 10)) && bot.dashCd <= 0 && Math.random() < 0.075 * abilityChance) {
            this.castDash(bot);
          } else if (bot.hp < bot.maxHp * 0.68 && bot.shieldHp < 25 && bot.shieldCd <= 0 && Math.random() < 0.055 * abilityChance) {
            this.castShield(bot);
          } else if (skill > 0.35 && trueDist < 9.5 && (bot.abilityCds.frost_nova ?? 0) <= 0 && Math.random() < 0.045 * abilityChance) {
            this.castFrostNova(bot);
          } else if (trueDist < 8.5 && bot.pulseCd <= 0 && Math.random() < 0.06 * abilityChance) {
            this.castShockwave(bot);
          } else if (trueDist < 18 && bot.gravityCd <= 0 && Math.random() < 0.028 * abilityChance) {
            this.castGravityTrap(bot, bestTarget.x, bestTarget.z);
          }
        } else if (trueDist < 42) {
          const targetHb = this.getCombatantHitbox(bestTarget, this._hbOther);
          const leadFactor = 0.5 + skill * 0.5;
          const travelT = (trueDist / wDef.projSpeed) * leadFactor;
          const predX = bestTarget.x + bestTarget.vx * travelT;
          const predZ = bestTarget.z + bestTarget.vz * travelT;
          const headBias = skill > 0.45 ? Math.min(0.78, (skill - 0.4) * 1.15) : 0;
          const predY = targetHb.chestY + (targetHb.headCenterY - targetHb.chestY) * headBias;
          const dx = predX - bot.x;
          const dy = predY - botHbSelf.chestY;
          const dz = predZ - bot.z;
          bot.yaw = Math.atan2(dx, dz);
          bot.pitch = Math.atan2(dy, Math.max(0.1, Math.hypot(dx, dz)));

          const los = targetHasLos;
          const spread = Math.max(0.007, (0.078 - skill * 0.064) + wDef.spread * 0.42);
          if (bot.reloadTimer <= 0 && trueDist < 36 && los) {
            this.fireWeapon(bot, spread);
          }

          const checkCluster = (bot.grenades > 0 && (bot.grenadeThrowCd ?? 0) <= 0 && trueDist > 5.2 && trueDist < 24) || (trueDist < 21 && bot.gravityCd <= 0);
          let clusterCount = 0;
          if (checkCluster) {
            for (const other of this.combatants) {
              if (!other.alive || other.id === bot.id) continue;
              if (!this.chaosMode && bot.team !== 'solo' && other.team === bot.team) continue;
              if (Math.hypot(other.x - bestTarget.x, other.z - bestTarget.z) <= 6.2) {
                clusterCount += 1;
              }
            }
          }
          const goodGrenadeMoment = !los || clusterCount >= 2 || bestTarget.hp < 50 || (trueDist >= 6.5 && trueDist <= 22);
          const grenadeRate = !los ? 0.055 : clusterCount >= 2 ? 0.048 : bestTarget.hp < 50 ? 0.036 : 0.016;
          if (
            (skill > 0.14 || bot.isAdminBot) &&
            bot.grenades > 0 &&
            (bot.grenadeThrowCd ?? 0) <= 0 &&
            trueDist > 5.2 &&
            trueDist < 24 &&
            goodGrenadeMoment &&
            Math.random() < grenadeRate * (0.7 + skill * 1.45)
          ) {
            bot.grenades -= 1;
            bot.grenadeThrowCd = 4.6 - skill * 2.0;
            const gDir = this._tmpV1.set(predX - bot.x, predY + trueDist * 0.11 - botHbSelf.chestY, predZ - bot.z).normalize();
            this.spawnGrenadeFromCombatant(bot, gDir, bot.x + gDir.x * 0.7, botHbSelf.chestY + 0.15, bot.z + gDir.z * 0.7, Math.min(22, trueDist * 0.85 + 3.2));
          }

          const abilityChance = (0.85 + skill * 1.4) * (this.botFrenzy || this.chaosMode ? 1.85 : 1.0);
          if ((insideVortex || outsideOrEdge || (bot.hp < bot.maxHp * 0.45 && trueDist < 12)) && bot.dashCd <= 0 && Math.random() < 0.075 * abilityChance) {
            this.castDash(bot);
          } else if (bot.hp < bot.maxHp * 0.68 && bot.shieldHp < 25 && bot.shieldCd <= 0 && los && Math.random() < 0.055 * abilityChance) {
            this.castShield(bot);
          } else if (skill > 0.42 && trueDist < 11.5 && (bot.abilityCds.frost_nova ?? 0) <= 0 && Math.random() < 0.045 * abilityChance) {
            this.castFrostNova(bot);
          } else if (trueDist < 9.5 && bot.pulseCd <= 0 && Math.random() < 0.055 * abilityChance) {
            this.castShockwave(bot);
          } else if (skill > 0.58 && trueDist < 24 && (bot.abilityCds.blink ?? 0) <= 0 && bot.hp < bot.maxHp * 0.52 && Math.random() < 0.035 * abilityChance) {
            this.castBlink(bot);
          } else if (trueDist < 21 && bot.gravityCd <= 0 && (clusterCount >= 2 || !los || Math.random() < 0.035 * abilityChance)) {
            this.castGravityTrap(bot, predX, predZ);
            if (skill > 0.3 && los && bot.beamCd <= 0) {
              this.castVortexBeam(bot);
            }
          } else if (trueDist < 28 && los && bot.beamCd <= 0 && Math.random() < 0.028 * abilityChance) {
            this.castVortexBeam(bot);
          }
        } else if (gLen > 0.6) {
          bot.yaw = Math.atan2(bot.vx, bot.vz);
          bot.pitch = 0;
        }
      } else if (gLen > 0.6) {
        bot.yaw = Math.atan2(bot.vx, bot.vz);
        bot.pitch = 0;
      }
    }
  }

  private updateCombatants(dt: number): void {
    for (const c of this.combatants) {
      if (!c.alive) continue;

      c.fireCd = Math.max(0, c.fireCd - dt);
      c.meleeCd = Math.max(0, (c.meleeCd ?? 0) - dt);
      const streakCdRate = c.isPlayer && this.killStreak >= 5 ? 1.43 : 1.0;
      c.dashCd = Math.max(0, c.dashCd - dt * streakCdRate);
      c.gravityCd = Math.max(0, c.gravityCd - dt * streakCdRate);
      c.pulseCd = Math.max(0, c.pulseCd - dt * streakCdRate);
      c.shieldCd = Math.max(0, c.shieldCd - dt * streakCdRate);
      c.beamCd = Math.max(0, c.beamCd - dt * streakCdRate);
      c.grenadeThrowCd = Math.max(0, (c.grenadeThrowCd ?? 0) - dt);
      c.invulnTime = Math.max(0, c.invulnTime - dt);
      c.beamTime = Math.max(0, c.beamTime - dt);
      c.slowTimer = Math.max(0, c.slowTimer - dt);
      if ((c.burnTimer ?? 0) > 0 && (c.burnDps ?? 0) > 0) {
        c.burnTimer = Math.max(0, (c.burnTimer ?? 0) - dt);
        this.applyDamage(c, (c.burnDps ?? 6) * dt, c.burnAttackerId || 'player', false, false, 'Burn');
        if (Math.random() < 0.28) this.spawnSparks(c.x, c.y + 1.0, c.z, 0xff5a14, 1);
      }
      if (c.isPlayer && (this.getSave().equippedArmorEnchant ?? 'none') === 'regeneration') {
        if (c.hp < c.maxHp) c.hp = Math.min(c.maxHp, c.hp + 3.0 * dt);
        if (c.shieldHp < c.shieldMaxHp) {
          c.shieldHp = Math.min(c.shieldMaxHp, c.shieldHp + 1.5 * dt);
          c.armorHp = Math.min(c.shieldMaxHp, c.armorHp + 1.5 * dt);
        }
      }
      if (c.isPlayer && this.autoRegen) {
        if (c.hp < c.maxHp) c.hp = Math.min(c.maxHp, c.hp + 22.0 * dt);
        const cap = Math.max(100, c.shieldMaxHp);
        c.shieldMaxHp = cap;
        if (c.shieldHp < cap) {
          c.shieldHp = Math.min(cap, c.shieldHp + 16.0 * dt);
          c.armorHp = Math.min(cap, c.armorHp + 16.0 * dt);
        }
      }
      for (const abKey of Object.keys(c.abilityCds)) {
        c.abilityCds[abKey] = Math.max(0, c.abilityCds[abKey] - dt * streakCdRate);
      }

      if (c.isPlayer && (this.godMode || this.zeroCooldowns)) {
        if (this.godMode) c.hp = c.maxHp;
        c.dashCd = 0;
        c.gravityCd = 0;
        c.pulseCd = 0;
        c.shieldCd = 0;
        c.beamCd = 0;
        c.grenadeThrowCd = 0;
        c.meleeCd = 0;
        this.meleeCd = 0;
        c.abilityCds = {};
      }

      if (c.shieldTime > 0) {
        c.shieldTime = Math.max(0, c.shieldTime - dt);
        if (c.shieldTime <= 0) {
          // Preserve persistent Armor Plate shield up to c.armorHp
          c.shieldHp = Math.min(c.shieldHp, c.armorHp);
        }
      }

      const slowFactor = !c.isPlayer && c.slowTimer > 0 ? 0.45 : 1.0;
      let moveVx = c.vx * slowFactor;
      let moveVz = c.vz * slowFactor;

      if (c.isPlayer) {
        this.dashDodgeFeedbackCd = Math.max(0, this.dashDodgeFeedbackCd - dt);
      }

      if (c.dashTime > 0) {
        c.dashTime = Math.max(0, c.dashTime - dt);
        const rollProg = Math.max(0, Math.min(1, c.dashTime / DASH_ROLL_DURATION));
        const speedCurve = 1.45 + Math.sin(rollProg * Math.PI) * 1.15;
        const dashSpeed = PLAYER_BASE_SPEED * speedCurve * c.speedMult;
        moveVx = c.dashDirX * dashSpeed;
        moveVz = c.dashDirZ * dashSpeed;
        if (Math.random() < (c.isPlayer ? 0.5 : 0.55)) {
          this.spawnAfterimage(c, true);
        }
      }

      const stepDist = Math.hypot((moveVx + c.knockVx) * dt, (moveVz + c.knockVz) * dt);
      const subSteps = Math.min(8, Math.max(1, Math.ceil(stepDist / 0.24)));
      const subDt = dt / subSteps;
      for (let s = 0; s < subSteps; s++) {
        c.x += (moveVx + c.knockVx) * subDt;
        c.z += (moveVz + c.knockVz) * subDt;
        this.arena.resolveCircleCollisions(c, 0.72);
      }

      c.knockVx *= Math.exp(-9 * dt);
      c.knockVz *= Math.exp(-9 * dt);

      c.jumpPadGrace = Math.max(0, c.jumpPadGrace - dt);
      c.teleportCd = Math.max(0, c.teleportCd - dt);

      const grav = this.lowGravity ? 9.2 : 24;
      c.vy -= grav * dt;
      c.y += c.vy * dt;
      const groundY = this.arena.getGroundHeight(c.x, c.z, c.y + 0.35);
      if (c.y > groundY + 0.25) {
        if (!c.wasAirborne) {
          c.wasAirborne = true;
          c.fallPeakY = c.y;
        } else if (c.y > c.fallPeakY) {
          c.fallPeakY = c.y;
        }
      }
      if (c.y <= groundY) {
        if (c.wasAirborne) {
          const dropHeight = c.fallPeakY - groundY;
          if (c.isPlayer && dropHeight > 0.7) {
            this.audio.play('land', -0.1);
            this.spawnFootstepRipple(c.x, groundY + 0.04, c.z, c.trailColor);
          }
          if (dropHeight > 4.4 && c.jumpPadGrace <= 0 && !this.lowGravity && !(c.isPlayer && this.godMode)) {
            const fallDmg = Math.min(60, Math.round((dropHeight - 4.4) * 9.5));
            if (fallDmg > 0) {
              this.applyDamage(c, fallDmg, 'storm', false, false, 'Fall Impact');
              if (c.isPlayer) {
                this.damageFlash = Math.max(this.damageFlash, 0.72);
                this.cameraShake = Math.max(this.cameraShake, 0.32);
                this.audio.play('hit', -0.2);
                this.emit('killFeed', `💥 HARD LANDING! -${fallDmg} FALL DAMAGE`);
              }
            }
          }
          c.wasAirborne = false;
        }
        c.fallPeakY = groundY;
        c.y = groundY;
        if (c.vy < 0) c.vy = 0;
      }

      for (const pad of this.arena.boostPads) {
        if (
          Math.abs(c.y - pad.y) <= 0.65 &&
          Math.hypot(c.x - pad.x, c.z - pad.z) <= pad.radius &&
          c.vy < 10
        ) {
          c.vy = this.lowGravity ? pad.launchVy * 0.78 : pad.launchVy;
          c.jumpPadGrace = 2.4;
          if (pad.boostVx !== 0 || pad.boostVz !== 0) {
            c.knockVx += pad.boostVx;
            c.knockVz += pad.boostVz;
          }
          this.spawnSparks(pad.x, pad.y + 0.35, pad.z, 0x24e5ff, 8);
          if (c.isPlayer || Math.hypot(c.x - this.player.x, c.z - this.player.z) < 28) {
            this.audio.play('dash', 0.25);
          }
          if (c.isPlayer) {
            this.cameraShake = Math.max(this.cameraShake, 0.16);
          }
        }
      }

      if (c.teleportCd <= 0 && this.arena.teleporters.length > 0) {
        for (const tp of this.arena.teleporters) {
          if (Math.abs(c.y - tp.y) <= 0.8 && Math.hypot(c.x - tp.x, c.z - tp.z) <= tp.radius) {
            this.spawnSparks(c.x, c.y + 1.0, c.z, tp.color, 10);
            c.x = tp.destX;
            c.y = tp.destY + 0.15;
            c.z = tp.destZ;
            c.fallPeakY = c.y;
            c.wasAirborne = false;
            c.teleportCd = 2.6;
            this.arena.resolveCircleCollisions(c, 0.72);
            this.spawnSparks(c.x, c.y + 1.0, c.z, tp.color, 10);
            if (c.isPlayer) {
              this.cameraShake = Math.max(this.cameraShake, 0.2);
              this.audio.play('dash', 0.35);
              this.emit('killFeed', '🌀 WARP TELEPORTED ACROSS FACILITY!');
            }
            break;
          }
        }
      }

      const hazardDps = this.arena.getHazardDpsAt(c.x, c.y, c.z);
      if (hazardDps > 0) {
        this.applyDamage(c, hazardDps * dt, 'storm', false, false, 'Hazard');
        if (c.isPlayer && !this.godMode) {
          this.damageFlash = Math.max(this.damageFlash, 0.45);
        }
      }

      animateCombatant(c, dt);
    }

    const pushedFlags = this._combatantPushedFlags;
    pushedFlags.length = this.combatants.length;
    for (let i = 0; i < this.combatants.length; i++) pushedFlags[i] = false;

    for (let i = 0; i < this.combatants.length; i++) {
      const a = this.combatants[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < this.combatants.length; j++) {
        const b = this.combatants[j];
        if (!b.alive) continue;
        if (Math.abs(a.y - b.y) > 1.6) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dz);
        const minD = 1.35;
        if (dist > 0.001 && dist < minD) {
          const push = (minD - dist) * 0.5;
          a.x -= (dx / dist) * push;
          a.z -= (dz / dist) * push;
          b.x += (dx / dist) * push;
          b.z += (dz / dist) * push;
          pushedFlags[i] = true;
          pushedFlags[j] = true;
        }
      }
      if (pushedFlags[i]) {
        this.arena.resolveCircleCollisions(a, 0.72);
        a.rig.root.position.set(a.x, a.y, a.z);
      }
    }

    if (this.playerPet) {
      animatePet(this.playerPet, this.player, dt, this.screen === 'playing');
    }
  }

  private fireWeapon(c: Combatant, overrideSpread?: number): void {
    if (this.isMeleeOnlyMap()) return;
    if (c.fireCd > 0) return;
    const wDef = getWeaponById(c.activeWeapon);
    const isTraining = this.roomConfig.mode === 'training';

    if (c.isPlayer) {
      if (this.reloading) return;
      const slot = this.weaponAmmo[c.activeWeapon];
      if (!this.godMode && !this.infiniteAmmo && !isTraining) {
        if (slot.mag <= 0) {
          this.startReload();
          return;
        }
        slot.mag -= 1;
        if (slot.mag <= 0 && slot.reserve > 0) {
          this.startReload();
        }
      }
    } else {
      if (c.reloadTimer > 0) return;
      if (c.ammoMag <= 0) {
        c.reloadTimer = wDef.reloadTime * (1.2 - c.aiSkillScale * 0.28);
        c.fireCd = Math.max(c.fireCd, 0.25);
        return;
      }
      c.ammoMag -= 1;
      if (c.ammoMag <= 0) {
        c.reloadTimer = wDef.reloadTime * (1.2 - c.aiSkillScale * 0.28);
      }
    }

    const rankSkill = c.aiSkillScale;
    const overcharged = c.isPlayer && this.overchargeTimer > 0;
    const speedSurged = c.isPlayer && this.speedSurgeTimer > 0;
    const weaponEnch = c.isPlayer ? (this.getSave().equippedWeaponEnchant ?? 'none') : 'none';
    const evoLv = c.isPlayer && wDef.isEvo ? getEvoGunLevel(this.getSave(), wDef.id) : 1;
    const evoStats = c.isPlayer && wDef.isEvo ? getEvoGunStats(wDef, evoLv) : null;
    const rapidMult = c.isPlayer && this.rapidFire ? 0.34 : 1.0;
    const fireRateScale = c.isPlayer
      ? (1 / Math.max(1, this.fireRateMult)) *
        (this.killStreak >= 5 ? 0.85 : 1.0) *
        (speedSurged ? 0.8 : 1.0) *
        (weaponEnch === 'swift_reload' ? 0.9 : 1.0) *
        (evoStats ? 1 / evoStats.fireRateMult : 1.0)
      : (this.botFrenzy || this.chaosMode ? 0.62 : 1.0);

    c.fireCd = c.isPlayer
      ? wDef.fireRate * (overcharged ? 0.72 : 1.0) * rapidMult * fireRateScale
      : Math.max(wDef.fireRate * 0.75, wDef.fireRate * (1.85 - rankSkill * 0.65) * fireRateScale);
    c.recoil = wDef.recoilKick;

    const shotGroupId = this.nextShotGroupId++;
    const comboMult = c.isPlayer ? 1 + Math.min(0.25, Math.floor(this.comboCount / 3) * 0.05) : 1;
    const overchargeMult = overcharged ? 1.35 : 1.0;
    const pierceMult = weaponEnch === 'piercing' ? 1.14 : 1.0;
    const oneShotMult = c.isPlayer && this.oneShotKill ? 12.0 : 1.0;
    const evoDmgMult = evoStats ? evoStats.damageMult : 1.0;
    const baseDmg = c.isPlayer
      ? wDef.damage * c.damageMult * comboMult * overchargeMult * pierceMult * oneShotMult * evoDmgMult
      : (wDef.damage * (0.58 + rankSkill * 0.34)) * c.damageMult;
    const speed = c.isPlayer ? wDef.projSpeed : wDef.projSpeed * 0.78;
    const adsSpreadScale = c.isPlayer && this.adsZoom ? 0.42 : 1.0;
    const crouchSpreadScale = c.isPlayer && this.crouching ? 0.7 : 1.0;
    const spread =
      c.isPlayer && (this.rapidFire || this.noRecoil)
        ? 0.003
        : (overrideSpread ?? wDef.spread) * adsSpreadScale * crouchSpreadScale;

    const baseDir = this._tmpV2;
    let sx: number;
    let sy: number;
    let sz: number;

    if (c.isPlayer) {
      this.shotsFired += 1;
      this.fpsViewmodel.inspectTimer = 0;
      this.fpsViewmodel.recoil = this.noRecoil ? wDef.recoilKick * 0.25 : wDef.recoilKick;
      this.fpsViewmodel.flashTimer = evoLv >= 3 ? 0.048 : 0.04;
      this.muzzleLightTimer = evoLv >= 3 ? 0.048 : 0.04;
      if (wDef.isEvo && evoLv >= 3) {
        this.muzzleLight.color.setHex(wDef.color);
        this.muzzleLight.intensity = evoLv >= 7 ? 3.8 : 3.2;
      } else {
        this.muzzleLight.color.setHex(0x24e5ff);
        this.muzzleLight.intensity = 2.8;
      }

      if (!this.noRecoil) {
        const recoilKick = wDef.recoilPitch * (this.adsZoom ? 0.62 : 1.0) * (this.crouching ? 0.75 : 1.0);
        this.cameraPitch = Math.max(-1.05, Math.min(1.05, this.cameraPitch + recoilKick));
        this.recoilPitchOffset = Math.min(0.22, this.recoilPitchOffset + recoilKick);
        this.cameraYaw += (Math.random() - 0.5) * recoilKick * 0.38;
        this.crosshairSpread = Math.min(1.0, this.crosshairSpread + 0.32);
      }

      const targetPt = this.getAim3DPoint(this._tmpV1);
      const fwdX = -Math.sin(this.cameraYaw);
      const fwdZ = -Math.cos(this.cameraYaw);
      const rightX = Math.cos(this.cameraYaw);
      const rightZ = -Math.sin(this.cameraYaw);

      sx = c.x + rightX * 0.22 + fwdX * 0.72;
      sy = c.y + this.currentEyeHeight - 0.19;
      sz = c.z + rightZ * 0.22 + fwdZ * 0.72;
      baseDir.set(targetPt.x - sx, targetPt.y - sy, targetPt.z - sz).normalize();

      // Eject shell casing
      if (this.shellCasings.length < 24) {
        let casingMesh = this.casingMeshPool.pop();
        if (!casingMesh) {
          casingMesh = new THREE.Mesh(
            this.sharedCasingGeom,
            this.getSharedBasicMat(0xffd62e),
          );
        }
        casingMesh.rotation.set(0, 0, 0);
        casingMesh.position.set(sx + rightX * 0.12, sy + 0.04, sz + rightZ * 0.12);
        this.scene.add(casingMesh);
        this.shellCasings.push({
          x: casingMesh.position.x,
          y: casingMesh.position.y,
          z: casingMesh.position.z,
          vx: rightX * (2.6 + Math.random() * 1.4),
          vy: 2.8 + Math.random() * 1.5,
          vz: rightZ * (2.6 + Math.random() * 1.4),
          rx: 12,
          ry: 16,
          life: 0.7,
          maxLife: 0.7,
          mesh: casingMesh,
        });
      }
    } else {
      const ang = c.yaw;
      const cp = Math.cos(c.pitch);
      const scale = c.isBoss ? 1.85 : 1.0;
      sx = c.x + Math.sin(ang) * 0.72 * scale;
      sy = c.y + 1.18 * scale;
      sz = c.z + Math.cos(ang) * 0.72 * scale;
      baseDir.set(Math.sin(ang) * cp, Math.sin(c.pitch), Math.cos(ang) * cp).normalize();

      // Emit radar gunfire ping for shots within 45m
      if (Math.hypot(c.x - this.player.x, c.z - this.player.z) < 48 && this.gunfirePings.length < 24) {
        this.gunfirePings.push({
          x: c.x,
          z: c.z,
          life: 1.35,
          maxLife: 1.35,
          isAlly: this.player.team !== 'solo' && c.team === this.player.team,
        });
      }
    }

    const wSkin = c.isPlayer ? getEffectiveWeaponSkinForWeapon(this.getSave().equippedWeaponSkin, c.activeWeapon) : null;
    const color = c.isPlayer
      ? wDef.isEvo && evoLv >= 3
        ? wDef.color
        : wSkin && wSkin.id !== 'cyber_cyan'
          ? wSkin.glowColor
          : wDef.color
      : c.team === 'blue'
        ? 0x24e5ff
        : c.primaryColor;

    const sharedMat = this.getSharedBasicMat(color);
    const dir = this._tmpV3;

    for (let p = 0; p < wDef.pellets; p++) {
      if (this.projectiles.length >= this.maxProjCap) {
        const oldest = this.projectiles.shift();
        if (oldest) {
          this.scene.remove(oldest.mesh);
          if (this.projMeshPool.length < 100) this.projMeshPool.push(oldest.mesh);
        }
      }

      dir.copy(baseDir);
      if (spread > 0) {
        dir.x += (Math.random() * 2 - 1) * spread;
        dir.y += (Math.random() * 2 - 1) * spread * 0.85;
        dir.z += (Math.random() * 2 - 1) * spread;
        dir.normalize();
      }

      const vx = dir.x * speed;
      const vy = dir.y * speed;
      const vz = dir.z * speed;

      let mesh = this.projMeshPool.pop();
      if (mesh) {
        mesh.material = sharedMat;
      } else {
        mesh = new THREE.Mesh(this.projGeom, sharedMat);
      }
      mesh.position.set(sx, sy, sz);
      const arch = wDef.archetype ?? wDef.id;
      const isEvoShot = Boolean(wDef.isEvo || wSkin?.animated === 'evo');
      const evoTracerMult = wDef.isEvo && evoLv >= 3 ? (evoLv >= 7 ? 1.55 : evoLv >= 5 ? 1.35 : 1.2) : 1.0;
      const fpsWidthMult = c.isPlayer ? Math.min(1.05, evoTracerMult * 0.72) : evoTracerMult;
      if (arch === 'sniper') mesh.scale.set((isEvoShot ? 0.95 : 0.7) * fpsWidthMult, (isEvoShot ? 0.95 : 0.7) * fpsWidthMult, 4.4 * evoTracerMult);
      else if (arch === 'shotgun') mesh.scale.set(0.65 * fpsWidthMult, 0.65 * fpsWidthMult, 1.45 * evoTracerMult);
      else if (arch === 'pistol') mesh.scale.set(0.55 * fpsWidthMult, 0.55 * fpsWidthMult, 1.6 * evoTracerMult);
      else mesh.scale.set((isEvoShot ? 1.0 : 0.8) * fpsWidthMult, (isEvoShot ? 1.0 : 0.8) * fpsWidthMult, (isEvoShot ? 2.8 : 2.2) * evoTracerMult);
      mesh.lookAt(sx + vx, sy + vy, sz + vz);
      this.scene.add(mesh);

      this.projectiles.push({
        ownerId: c.id,
        team: c.team,
        weaponId: c.activeWeapon,
        shotGroupId,
        x: sx,
        y: sy,
        z: sz,
        vx,
        vy,
        vz,
        damage: baseDmg,
        critMult: wDef.critMult,
        life: wDef.projLife,
        mesh,
      });
    }

    const archKey = wDef.archetype ?? wDef.id;
    const isEvoAudio = Boolean(wDef.isEvo || wSkin?.animated === 'evo');
    if (c.isPlayer || Math.hypot(c.x - this.player.x, c.z - this.player.z) < 30) {
      const sfxKey = isEvoAudio
        ? 'evo_fire'
        : archKey === 'shotgun'
          ? 'shoot_shotgun'
          : archKey === 'sniper'
            ? 'shoot_sniper'
            : archKey === 'smg'
              ? 'shoot_smg'
              : archKey === 'pistol'
                ? 'shoot_pistol'
                : 'shoot';
      this.audio.play(sfxKey, (Math.random() - 0.5) * 0.08);
    }
    if (isEvoAudio && c.isPlayer) {
      const fwdX = -Math.sin(this.cameraYaw);
      const fwdZ = -Math.cos(this.cameraYaw);
      const rightX = Math.cos(this.cameraYaw);
      const rightZ = -Math.sin(this.cameraYaw);
      const fx = c.x + rightX * 0.28 + fwdX * 1.15;
      const fy = c.y + this.currentEyeHeight - 0.24;
      const fz = c.z + rightZ * 0.28 + fwdZ * 1.15;
      const sparkPrimary = wDef.isEvo && evoLv >= 3 ? wDef.color : 0x24e5ff;
      this.spawnFpsMuzzleSparks(fx, fy, fz, baseDir.x, baseDir.y, baseDir.z, rightX, rightZ, sparkPrimary, 2);
      this.spawnFpsMuzzleSparks(fx, fy, fz, baseDir.x, baseDir.y, baseDir.z, rightX, rightZ, 0xffd62e, 1);
    }
    if (c.isPlayer) {
      if (wDef.id === 'sniper') {
        this.triggerImpactEffect(0.44, 0.82, 'heavy');
      } else if (wDef.id === 'shotgun') {
        this.triggerImpactEffect(0.34, 0.65, 'heavy');
      } else if (wDef.id === 'rifle') {
        this.triggerImpactEffect(0.09, 0.16, 'heavy');
      } else if (wDef.id === 'pistol') {
        this.triggerImpactEffect(0.07, 0.12, 'heavy');
      } else {
        this.triggerImpactEffect(0.05, 0.08, 'heavy');
      }
    }
  }

  private castDash(c: Combatant): void {
    if (c.dashCd > 0) return;
    if (c.isPlayer && !this.godMode && this.exhausted) {
      this.emit('killFeed', '😮‍💨 TOO EXHAUSTED TO ROLL!');
      return;
    }
    c.dashCd = DASH_ROLL_COOLDOWN * c.cooldownMult;
    c.dashTime = DASH_ROLL_DURATION;
    c.invulnTime = Math.max(c.invulnTime, DASH_ROLL_IFRAMES);
    c.knockVx = 0;
    c.knockVz = 0;

    if (c.isPlayer) {
      this.slideTimer = 0;
      this.crouching = false;
      this.cancelEmote();

      let fwdInput = this.mobileMoveY;
      let strafeInput = this.mobileMoveX;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwdInput += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwdInput -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafeInput += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafeInput -= 1;

      const fwdX = -Math.sin(this.cameraYaw);
      const fwdZ = -Math.cos(this.cameraYaw);
      const rightX = Math.cos(this.cameraYaw);
      const rightZ = -Math.sin(this.cameraYaw);

      const inputLen = Math.hypot(fwdInput, strafeInput);
      if (inputLen > 0.05) {
        const nf = fwdInput / inputLen;
        const ns = strafeInput / inputLen;
        const dirX = fwdX * nf + rightX * ns;
        const dirZ = fwdZ * nf + rightZ * ns;
        const dLen = Math.hypot(dirX, dirZ) || 1;
        c.dashDirX = dirX / dLen;
        c.dashDirZ = dirZ / dLen;
        this.dashRollSideSign = Math.abs(ns) > 0.15 ? Math.sign(ns) : nf < -0.15 ? -1 : 1;
      } else {
        c.dashDirX = fwdX;
        c.dashDirZ = fwdZ;
        this.dashRollSideSign = 1;
      }

      this.fpsViewmodel.abilityPulse = 0.52;
      this.cameraShake = Math.max(this.cameraShake, 0.16);
      this.spawnSparks(c.x, c.y + 0.8, c.z, 0x24e5ff, 10);
      this.spawnAfterimage(c, true);
      this.hudEmitAccum = 0;
      this.emitHud();
    } else {
      const vLen = Math.hypot(c.vx, c.vz);
      if (vLen > 0.5) {
        c.dashDirX = c.vx / vLen;
        c.dashDirZ = c.vz / vLen;
      } else {
        c.dashDirX = Math.sin(c.yaw);
        c.dashDirZ = Math.cos(c.yaw);
      }
      this.spawnAfterimage(c, true);
    }

    if (c.isPlayer || Math.hypot(c.x - this.player.x, c.z - this.player.z) < 28) {
      this.audio.play('dash', 0.12);
    }
  }

  private castGravityTrap(c: Combatant, targetX?: number, targetZ?: number): void {
    if (c.gravityCd > 0) return;
    c.gravityCd = 7.5 * c.cooldownMult;

    let tx: number;
    let tz: number;
    if (targetX !== undefined && targetZ !== undefined) {
      tx = targetX;
      tz = targetZ;
    } else if (c.isPlayer) {
      const aim = this.getAim3DPoint();
      const dx = aim.x - c.x;
      const dz = aim.z - c.z;
      const dist = Math.hypot(dx, dz);
      const maxRange = 19;
      if (dist > 0.5) {
        const useDist = Math.min(maxRange, dist);
        tx = c.x + (dx / dist) * useDist;
        tz = c.z + (dz / dist) * useDist;
      } else {
        tx = c.x - Math.sin(this.cameraYaw) * 10;
        tz = c.z - Math.cos(this.cameraYaw) * 10;
      }
      this.fpsViewmodel.abilityPulse = 0.45;
    } else {
      tx = c.x + Math.sin(c.yaw) * 9;
      tz = c.z + Math.cos(c.yaw) * 9;
    }

    const bxLim = Math.max(8, this.arena.boundsHalfX - 2);
    const bzLim = Math.max(8, this.arena.boundsHalfZ - 2);
    tx = Math.max(-bxLim, Math.min(bxLim, tx));
    tz = Math.max(-bzLim, Math.min(bzLim, tz));

    this.spawnGravityTrap(c.id, c.team, tx, tz, false);
    if (c.isPlayer || Math.hypot(c.x - this.player.x, c.z - this.player.z) < 30) {
      this.audio.play('vortex');
    }
  }

  private spawnGravityTrap(
    ownerId: string,
    team: 'solo' | 'blue' | 'red' | 'env',
    x: number,
    z: number,
    fromSky: boolean,
  ): void {
    const y = this.arena.getGroundHeight(x, z, 5);
    const group = new THREE.Group();
    group.position.set(x, y, z);
    const radius = fromSky ? 8.0 : 8.8;

    const ringGeom = new THREE.RingGeometry(radius * 0.88, radius, 40);
    ringGeom.rotateX(-Math.PI / 2);
    const ringMesh = new THREE.Mesh(
      ringGeom,
      new THREE.MeshBasicMaterial({
        color: fromSky ? 0xff3b9a : 0x9b4dff,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      }),
    );
    ringMesh.position.y = 0.09;
    group.add(ringMesh);

    const coreMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.13, 10, 32),
      new THREE.MeshBasicMaterial({ color: 0x24e5ff }),
    );
    coreMesh.rotation.x = Math.PI / 2;
    coreMesh.position.y = 0.28;
    group.add(coreMesh);

    const teleGeom = new THREE.RingGeometry(0.4, radius * 0.92, 32);
    teleGeom.rotateX(-Math.PI / 2);
    const telegraphMesh = new THREE.Mesh(
      teleGeom,
      new THREE.MeshBasicMaterial({
        color: 0xff3b9a,
        transparent: true,
        opacity: 0.38,
        side: THREE.DoubleSide,
      }),
    );
    telegraphMesh.position.y = 0.08;
    group.add(telegraphMesh);

    const podMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshBasicMaterial({ color: 0xffd23f }),
    );
    podMesh.position.y = fromSky ? 26 : 0.48;
    group.add(podMesh);

    ringMesh.visible = !fromSky;
    coreMesh.visible = !fromSky;
    telegraphMesh.visible = fromSky;

    this.scene.add(group);
    this.traps.push({
      ownerId,
      team,
      x,
      y,
      z,
      radius,
      life: 3.8,
      maxLife: 3.8,
      fallingTime: fromSky ? 1.05 : 0,
      startY: 26,
      group,
      ringMesh,
      coreMesh,
      telegraphMesh,
      podMesh,
    });
    if (!fromSky) {
      const trapDist = Math.hypot(this.player.x - x, this.player.z - z);
      if (trapDist < 22) {
        this.triggerImpactEffect(
          0.14 + 0.4 * (1 - trapDist / 22),
          0.22 + 0.72 * (1 - trapDist / 22),
          'vortex',
        );
      }
    }
  }

  private castShockwave(c: Combatant): void {
    if (c.pulseCd > 0) return;
    c.pulseCd = 6.5 * c.cooldownMult;

    const maxRadius = 10.0;
    const mesh = this.acquireShockwaveRing(0xffcc1e, 0.92);
    mesh.position.set(c.x, c.y + 0.2, c.z);
    this.scene.add(mesh);

    this.shockwaves.push({
      x: c.x,
      y: c.y,
      z: c.z,
      life: 0.36,
      maxLife: 0.36,
      maxRadius,
      mesh,
    });

    for (const other of this.combatants) {
      if (!other.alive || other.id === c.id) continue;
      if (this.roomConfig.mode === 'apex_spire' && c.id !== 'player' && !other.isPlayer) continue;
      if (c.team !== 'solo' && other.team === c.team) continue;
      const hb = this.getCombatantHitbox(other, this._hbOther);
      const dx = other.x - c.x;
      const dz = other.z - c.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= maxRadius + hb.bodyRadius * 0.5 && hb.headTop >= c.y - 1.2 && hb.bottomY <= c.y + 3.5) {
        const nx = dist > 0.01 ? dx / dist : Math.sin(c.yaw);
        const nz = dist > 0.01 ? dz / dist : Math.cos(c.yaw);
        other.knockVx += nx * 22;
        other.knockVz += nz * 22;
        this.applyDamage(other, 30 * c.damageMult, c.id, true);
      }
    }

    for (const b of this.arena.barriers) {
      if (!b.alive) continue;
      const dist = Math.hypot(b.x - c.x, b.z - c.z);
      if (dist <= maxRadius + 1.5 && Math.abs(b.y - c.y) < 3.2) {
        const shattered = this.arena.damageBarrier(b, 70 * c.damageMult);
        if (shattered) this.onBarrierShattered(b, c.isPlayer);
      }
    }

    if (c.isPlayer) {
      this.triggerImpactEffect(0.42, 0.68, 'blast');
      this.fpsViewmodel.abilityPulse = 0.5;
    } else if (Math.hypot(c.x - this.player.x, c.z - this.player.z) < 20) {
      this.triggerImpactEffect(0.24, 0.42, 'blast');
    }
    if (c.isPlayer || Math.hypot(c.x - this.player.x, c.z - this.player.z) < 32) {
      this.audio.play('shockwave');
    }
  }

  private castShield(c: Combatant): void {
    if (c.shieldCd > 0) return;
    c.shieldCd = 10.0 * c.cooldownMult;
    c.shieldTime = 3.5;
    c.shieldMaxHp = Math.max(c.shieldMaxHp, 100);
    c.shieldHp = Math.min(c.shieldMaxHp + 35, Math.max(c.shieldHp + 55, 65));
    if (c.isPlayer) {
      this.fpsViewmodel.abilityPulse = 0.45;
      this.emitWorldPopup(c.x, c.y + 1.8, c.z, 'SHIELD UP!', 'vortex');
    }
    if (c.isPlayer || Math.hypot(c.x - this.player.x, c.z - this.player.z) < 28) {
      this.audio.play('shield');
    }
  }

  private castVortexBeam(c: Combatant): void {
    if (c.beamCd > 0) return;
    c.beamCd = 9.0 * c.cooldownMult;
    c.beamTime = 0.28;

    const origin = this._tmpV2;
    const dir = this._tmpV3;
    if (c.isPlayer) {
      this.fpsViewmodel.recoil = 1.4;
      this.fpsViewmodel.flashTimer = 0.14;
      this.triggerImpactEffect(0.42, 0.65, 'vortex');
      const fwdX = -Math.sin(this.cameraYaw);
      const fwdZ = -Math.cos(this.cameraYaw);
      const rightX = Math.cos(this.cameraYaw);
      const rightZ = -Math.sin(this.cameraYaw);
      origin.set(
        c.x + rightX * 0.22 + fwdX * 0.34,
        c.y + this.currentEyeHeight - 0.16,
        c.z + rightZ * 0.22 + fwdZ * 0.34,
      );
      const aimPt = this.getAim3DPoint(this._tmpV1);
      dir.copy(aimPt).sub(origin).normalize();
    } else {
      const scale = c.isBoss ? 1.85 : 1.0;
      origin.set(c.x, c.y + 1.25 * scale, c.z);
      const cp = Math.cos(c.pitch);
      dir.set(Math.sin(c.yaw) * cp, Math.sin(c.pitch), Math.cos(c.yaw) * cp).normalize();
    }

    const beamLen = 36;
    let stopDist = beamLen;
    const hitBarriers = new Set<number>();
    for (let t = 0.35; t <= beamLen; t += 0.35) {
      const px = origin.x + dir.x * t;
      const py = origin.y + dir.y * t;
      const pz = origin.z + dir.z * t;
      if (py < 0 || this.arena.hitSolidDeckAtPoint(px, py, pz)) {
        stopDist = t;
        break;
      }

      const b = this.arena.hitBarrierAtPoint(px, py, pz, 0.3);
      if (b && !hitBarriers.has(b.id)) {
        hitBarriers.add(b.id);
        this.spawnSparks(px, py, pz, 0x24e5ff, 6);
        const shattered = this.arena.damageBarrier(b, 85 * c.damageMult);
        if (shattered) this.onBarrierShattered(b, c.isPlayer);
      }
    }

    const endPt = this._tmpV4.copy(origin).addScaledVector(dir, stopDist);
    const geom = new THREE.CylinderGeometry(0.16, 0.24, stopDist, 10);
    geom.translate(0, stopDist * 0.5, 0);
    geom.rotateX(Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: c.isPlayer ? 0x24e5ff : 0xff3b9a,
      transparent: true,
      opacity: 0.92,
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.copy(origin);
    mesh.lookAt(endPt);
    this.scene.add(mesh);
    this.beams.push({ life: 0.28, maxLife: 0.28, mesh, mat });

    for (const other of this.combatants) {
      if (!other.alive || other.id === c.id) continue;
      if (this.roomConfig.mode === 'apex_spire' && c.id !== 'player' && !other.isPlayer) continue;
      if (c.team !== 'solo' && other.team === c.team) continue;
      const hit = this.testSegmentHitCombatant(origin.x, origin.y, origin.z, endPt.x, endPt.y, endPt.z, other, 0.18);
      if (hit) {
        const hx = origin.x + (endPt.x - origin.x) * hit.t;
        const hy = origin.y + (endPt.y - origin.y) * hit.t;
        const hz = origin.z + (endPt.z - origin.z) * hit.t;
        this.applyDamage(other, (hit.isHead ? 52 : 42) * c.damageMult, c.id, true, hit.isHead);
        this.spawnSparks(hx, hy, hz, 0xffd62e, 9);
      }
    }

    if (c.isPlayer || Math.hypot(c.x - this.player.x, c.z - this.player.z) < 35) {
      this.audio.play('beam');
    }
  }

  private getAbilityPowerScale(id: AbilityId): number {
    const lvl = this.getSave().abilityLevels?.[id] ?? 1;
    return 1 + Math.max(0, lvl - 1) * 0.12;
  }

  private castFrostNova(c: Combatant): void {
    if ((c.abilityCds.frost_nova ?? 0) > 0) return;
    const def = getAbilityById('frost_nova');
    const pwr = c.isPlayer ? this.getAbilityPowerScale('frost_nova') : 1;
    c.abilityCds.frost_nova = def.cooldown * c.cooldownMult;

    const maxRadius = 11.5 * Math.min(1.25, pwr);
    const mesh = this.acquireShockwaveRing(0x7df3ff, 0.94);
    mesh.position.set(c.x, c.y + 0.25, c.z);
    this.scene.add(mesh);
    this.shockwaves.push({ x: c.x, y: c.y, z: c.z, life: 0.44, maxLife: 0.44, maxRadius, mesh });
    this.spawnSparks(c.x, c.y + 1.0, c.z, 0x7df3ff, 18);

    for (const other of this.combatants) {
      if (!other.alive || other.id === c.id) continue;
      if (this.roomConfig.mode === 'apex_spire' && c.id !== 'player' && !other.isPlayer) continue;
      if (c.team !== 'solo' && other.team === c.team) continue;
      const hb = this.getCombatantHitbox(other, this._hbOther);
      const dist = Math.hypot(other.x - c.x, other.z - c.z);
      if (dist <= maxRadius + hb.bodyRadius * 0.5 && hb.headTop >= c.y - 1.2 && hb.bottomY <= c.y + 4.0) {
        other.slowTimer = Math.max(other.slowTimer, 3.5);
        this.applyDamage(other, 32 * c.damageMult * pwr, c.id, true, false);
        this.spawnSparks(other.x, hb.chestY, other.z, 0xdff6ff, 8);
      }
    }
    if (c.isPlayer) {
      this.cameraShake = Math.max(this.cameraShake, 0.3);
      this.fpsViewmodel.abilityPulse = 0.5;
      this.emitWorldPopup(c.x, c.y + 2.0, c.z, '❄️ FROST NOVA!', 'vortex');
    }
    if (c.isPlayer || Math.hypot(c.x - this.player.x, c.z - this.player.z) < 32) {
      this.audio.play('frost');
    }
  }

  private castBlink(c: Combatant): void {
    if ((c.abilityCds.blink ?? 0) > 0) return;
    const def = getAbilityById('blink');
    const pwr = c.isPlayer ? this.getAbilityPowerScale('blink') : 1;
    c.abilityCds.blink = def.cooldown * c.cooldownMult;

    this.spawnAfterimage(c);
    this.spawnSparks(c.x, c.y + 1.0, c.z, 0xd946ef, 12);

    const fwdX = c.isPlayer ? -Math.sin(this.cameraYaw) : Math.sin(c.yaw);
    const fwdZ = c.isPlayer ? -Math.cos(this.cameraYaw) : Math.cos(c.yaw);
    const dist = 14.5 * Math.min(1.25, pwr);
    const steps = 24;
    const bxLim = Math.max(8, this.arena.boundsHalfX - 1.2);
    const bzLim = Math.max(8, this.arena.boundsHalfZ - 1.2);
    for (let i = 1; i <= steps; i++) {
      const nx = c.x + (fwdX * dist) / steps;
      const nz = c.z + (fwdZ * dist) / steps;
      if (Math.abs(nx) > bxLim || Math.abs(nz) > bzLim) break;
      if (this.arena.isBlockedAt(nx, c.y, nz, 0.72)) break;
      c.x = nx;
      c.z = nz;
      this.arena.resolveCircleCollisions(c, 0.72);
    }
    c.y = Math.max(c.y, this.arena.getGroundHeight(c.x, c.z, c.y + 2.0));
    c.invulnTime = Math.max(c.invulnTime, 0.55);
    this.spawnSparks(c.x, c.y + 1.0, c.z, 0x24e5ff, 14);

    if (c.isPlayer) {
      this.fpsViewmodel.abilityPulse = 0.48;
      this.cameraShake = Math.max(this.cameraShake, 0.22);
      this.emitWorldPopup(c.x, c.y + 2.0, c.z, '✨ PHASE BLINK!', 'vortex');
    }
    if (c.isPlayer || Math.hypot(c.x - this.player.x, c.z - this.player.z) < 28) {
      this.audio.play('dash', 0.3);
    }
  }

  private castOrbitalStrike(c: Combatant): void {
    if ((c.abilityCds.orbital_strike ?? 0) > 0) return;
    const def = getAbilityById('orbital_strike');
    const pwr = c.isPlayer ? this.getAbilityPowerScale('orbital_strike') : 1;
    c.abilityCds.orbital_strike = def.cooldown * c.cooldownMult;

    const aim = c.isPlayer
      ? this.getAim3DPoint(this._tmpV1)
      : this._tmpV1.set(c.x + Math.sin(c.yaw) * 12, 0, c.z + Math.cos(c.yaw) * 12);
    const bxLim = Math.max(8, this.arena.boundsHalfX - 2);
    const bzLim = Math.max(8, this.arena.boundsHalfZ - 2);
    const tx = Math.max(-bxLim, Math.min(bxLim, aim.x));
    const tz = Math.max(-bzLim, Math.min(bzLim, aim.z));
    const ty = this.arena.getGroundHeight(tx, tz, 10);

    // Massive vertical orbital laser pillar!
    const beamGeom = new THREE.CylinderGeometry(1.5, 2.2, 34, 16);
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xff4c29, transparent: true, opacity: 0.92 });
    const beamMesh = new THREE.Mesh(beamGeom, beamMat);
    beamMesh.position.set(tx, ty + 17, tz);
    this.scene.add(beamMesh);
    this.beams.push({ life: 0.55, maxLife: 0.55, mesh: beamMesh, mat: beamMat });

    const blastR = 9.5 * Math.min(1.25, pwr);
    const ringMesh = this.acquireShockwaveRing(0xffb703, 0.95);
    ringMesh.position.set(tx, ty + 0.25, tz);
    this.scene.add(ringMesh);
    this.shockwaves.push({ x: tx, y: ty, z: tz, life: 0.5, maxLife: 0.5, maxRadius: blastR, mesh: ringMesh });

    this.spawnSparks(tx, ty + 1.2, tz, 0xff6b1a, 24);
    this.spawnSparks(tx, ty + 2.0, tz, 0xffd62e, 16);

    for (const other of this.combatants) {
      if (!other.alive || other.id === c.id) continue;
      if (this.roomConfig.mode === 'apex_spire' && c.id !== 'player' && !other.isPlayer) continue;
      if (c.team !== 'solo' && other.team === c.team) continue;
      const hb = this.getCombatantHitbox(other, this._hbOther);
      const dist = Math.hypot(other.x - tx, other.z - tz);
      if (dist <= blastR + hb.bodyRadius * 0.5 && hb.headTop >= ty - 1.5 && hb.bottomY <= ty + 16) {
        this.applyDamage(other, 68 * c.damageMult * pwr, c.id, true, true);
        other.vy = Math.max(other.vy, 9.5);
      }
    }
    for (const b of this.arena.barriers) {
      if (!b.alive) continue;
      if (Math.hypot(b.x - tx, b.z - tz) <= blastR + 1.5) {
        if (this.arena.damageBarrier(b, 140 * pwr)) {
          this.onBarrierShattered(b, c.isPlayer);
        }
      }
    }
    if (c.isPlayer) {
      this.triggerImpactEffect(0.62, 0.95, 'blast');
      this.fpsViewmodel.abilityPulse = 0.55;
      this.emit('killFeed', '☄️ ORBITAL STRIKE IMPACT!');
    } else if (Math.hypot(this.player.x - tx, this.player.z - tz) < 26) {
      this.triggerImpactEffect(0.36, 0.62, 'blast');
    }
    this.audio.play('beam', -0.15);
  }

  private castOvercharge(c: Combatant): void {
    if ((c.abilityCds.overcharge ?? 0) > 0) return;
    const def = getAbilityById('overcharge');
    const pwr = c.isPlayer ? this.getAbilityPowerScale('overcharge') : 1;
    c.abilityCds.overcharge = def.cooldown * c.cooldownMult;

    if (c.isPlayer) {
      this.overchargeTimer = Math.max(this.overchargeTimer, 6.0 * pwr);
      this.fpsViewmodel.abilityPulse = 0.55;
      this.cameraShake = Math.max(this.cameraShake, 0.25);
      this.emitWorldPopup(c.x, c.y + 2.2, c.z, '🔥 HYPER OVERCHARGE!', 'crit');
    }
    c.hp = Math.min(c.maxHp, c.hp + Math.round(18 * pwr));
    this.spawnSparks(c.x, c.y + 1.2, c.z, 0xffd62e, 16);
    this.audio.play('rank_up', 0.15);
  }

  castSpell(id: SpellId): void {
    if (this.screen !== 'playing' || this.paused || !this.player?.alive || this.matchCountdown > 0) return;
    const save = this.getSave();
    const unlocked = save.unlockedSpells ?? ['arcane_bolt'];
    const def = getSpellById(id);
    if (!unlocked.includes(id)) {
      this.emit('killFeed', `🔒 ${def.name.toUpperCase()} LOCKED — UNLOCK IN SHOP (SPELLS)!`);
      this.audio.play('ui', -0.2);
      return;
    }
    if ((this.spellCds[id] ?? 0) > 0) return;

    this.cancelEmote();
    const p = this.player;
    this.spellCds[id] = this.godMode || this.zeroCooldowns ? 0 : def.cooldown * p.cooldownMult;
    if (this.fpsViewmodel) this.fpsViewmodel.abilityPulse = 0.42;

    if (id === 'speed_surge') {
      this.stamina = this.maxStamina;
      this.exhausted = false;
      this.speedSurgeTimer = 4.5;
      const ringMesh = this.acquireShockwaveRing(def.color, 0.9);
      ringMesh.position.set(p.x, p.y + 0.2, p.z);
      this.scene.add(ringMesh);
      this.shockwaves.push({ x: p.x, y: p.y + 0.2, z: p.z, life: 0.42, maxLife: 0.42, maxRadius: 4.5, mesh: ringMesh });
      this.spawnSparks(p.x, p.y + 1.1, p.z, def.color, 14);
      this.audio.play('spell_surge');
      this.emitWorldPopup(p.x, p.y + 2.1, p.z, '💨 SPEED SURGE!', 'heal');
      this.emit('killFeed', '💨 CAST SPEED SURGE (+38% SPD & +20% RPM)!');
      this.emitHud();
      return;
    }

    this._tmpEuler.set(this.cameraPitch, this.cameraYaw, 0, 'YXZ');
    const dir = this._tmpV1.set(0, 0, -1).applyEuler(this._tmpEuler).normalize();
    const sx = p.x + dir.x * 0.7;
    const sy = p.y + this.currentEyeHeight - 0.14;
    const sz = p.z + dir.z * 0.7;
    const spd = id === 'arcane_bolt' ? 38 : 29;
    const orb = new THREE.Mesh(
      id === 'arcane_bolt' ? this.sharedSpellBoltGeom : this.sharedSpellHexGeom,
      this.getSharedBasicMat(def.color),
    );
    const halo = new THREE.Mesh(
      this.sharedSpellHaloGeom,
      this.getSharedBasicMat(def.glow ?? def.color),
    );
    orb.add(halo);
    orb.position.set(sx, sy, sz);
    this.scene.add(orb);

    this.spellProjectiles.push({
      kind: id === 'arcane_bolt' ? 'bolt' : 'hex',
      ownerId: p.id,
      team: p.team,
      x: sx,
      y: sy,
      z: sz,
      vx: dir.x * spd,
      vy: dir.y * spd,
      vz: dir.z * spd,
      life: id === 'arcane_bolt' ? 1.8 : 0.9,
      damage: 42 * p.damageMult,
      mesh: orb,
    });
    this.audio.play(id === 'arcane_bolt' ? 'spell_bolt' : 'spell_hex');
    this.emitHud();
  }

  private spawnHexZone(ownerId: string, team: 'solo' | 'blue' | 'red', x: number, z: number): void {
    const y = this.arena.getGroundHeight(x, z, 8);
    const radius = 8.0;
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const ringGeom = new THREE.RingGeometry(radius * 0.86, radius, 32).rotateX(-Math.PI / 2);
    const ringMesh = new THREE.Mesh(ringGeom, this.getSharedTransBasicMat(0xa855f7, 0.78));
    ringMesh.position.y = 0.12;
    group.add(ringMesh);

    const discGeom = new THREE.CircleGeometry(radius * 0.86, 28).rotateX(-Math.PI / 2);
    const discMesh = new THREE.Mesh(discGeom, this.getSharedTransBasicMat(0x7e22ce, 0.24));
    discMesh.position.y = 0.09;
    group.add(discMesh);

    const sigil = new THREE.Mesh(
      new THREE.TorusGeometry(1.5, 0.12, 8, 20),
      this.getSharedBasicMat(0xf0abfc),
    );
    sigil.rotation.x = Math.PI / 2;
    sigil.position.y = 0.22;
    group.add(sigil);

    this.scene.add(group);
    this.hexZones.push({ ownerId, team, x, y, z, radius, life: 4.2, maxLife: 4.2, group });
  }

  private updateSpells(dt: number): void {
    for (let i = this.spellProjectiles.length - 1; i >= 0; i--) {
      const sp = this.spellProjectiles[i];
      sp.life -= dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.z += sp.vz * dt;
      sp.mesh.position.set(sp.x, sp.y, sp.z);
      sp.mesh.rotation.y += dt * 9;
      sp.mesh.rotation.x += dt * 6;

      let impacted = sp.life <= 0 || sp.y <= this.arena.getGroundHeight(sp.x, sp.z, sp.y + 0.5) + 0.2;
      if (!impacted && (this.arena.hitBarrierAtPoint(sp.x, sp.y, sp.z, 0.35) || this.arena.hitSolidDeckAtPoint(sp.x, sp.y, sp.z))) {
        impacted = true;
      }
      if (!impacted) {
        for (const c of this.combatants) {
          if (!c.alive || c.id === sp.ownerId) continue;
          if (this.roomConfig.mode === 'apex_spire' && sp.ownerId !== 'player' && !c.isPlayer) continue;
          if (sp.team !== 'solo' && c.team === sp.team) continue;
          if (Math.hypot(c.x - sp.x, c.y + 1.0 - sp.y, c.z - sp.z) <= 1.25) {
            impacted = true;
            break;
          }
        }
      }

      if (impacted) {
        const gy = Math.max(0.15, this.arena.getGroundHeight(sp.x, sp.z, sp.y + 2));
        if (sp.kind === 'bolt') {
          const blastR = 5.2;
          const ringMesh = this.acquireShockwaveRing(0xf43f5e, 0.92);
          ringMesh.position.set(sp.x, Math.max(gy + 0.2, sp.y), sp.z);
          this.scene.add(ringMesh);
          this.shockwaves.push({
            x: sp.x,
            y: ringMesh.position.y,
            z: sp.z,
            life: 0.4,
            maxLife: 0.4,
            maxRadius: blastR,
            mesh: ringMesh,
          });
          this.spawnSparks(sp.x, sp.y, sp.z, 0xf43f5e, 14);
          this.spawnSparks(sp.x, sp.y, sp.z, 0x24e5ff, 8);
          this.audio.play('explosion', 0.2);

          for (const c of this.combatants) {
            if (!c.alive || c.id === sp.ownerId) continue;
            if (this.roomConfig.mode === 'apex_spire' && sp.ownerId !== 'player' && !c.isPlayer) continue;
            if (sp.team !== 'solo' && c.team === sp.team) continue;
            if (Math.hypot(c.x - sp.x, c.y + 1.0 - sp.y, c.z - sp.z) <= blastR) {
              this.applyDamage(c, sp.damage, sp.ownerId, true, true, 'Damage Bolt');
            }
          }
          for (const b of this.arena.barriers) {
            if (!b.alive) continue;
            if (Math.hypot(b.x - sp.x, b.z - sp.z) <= blastR) {
              if (this.arena.damageBarrier(b, sp.damage)) this.onBarrierShattered(b, sp.ownerId === 'player');
            }
          }
        } else {
          this.spawnHexZone(sp.ownerId, sp.team, sp.x, sp.z);
          this.spawnSparks(sp.x, gy + 0.4, sp.z, 0xa855f7, 14);
          this.audio.play('frost', -0.1);
        }

        this.scene.remove(sp.mesh);
        this.spellProjectiles.splice(i, 1);
      }
    }

    for (let i = this.hexZones.length - 1; i >= 0; i--) {
      const hz = this.hexZones[i];
      hz.life -= dt;
      hz.group.rotation.y += dt * 1.4;
      for (const c of this.combatants) {
        if (!c.alive || c.id === hz.ownerId) continue;
        if (this.roomConfig.mode === 'apex_spire' && hz.ownerId !== 'player' && !c.isPlayer) continue;
        if (hz.team !== 'solo' && c.team === hz.team) continue;
        if (Math.hypot(c.x - hz.x, c.z - hz.z) <= hz.radius && Math.abs(c.y - hz.y) < 3.5) {
          c.slowTimer = Math.max(c.slowTimer, 0.65);
          this.applyDamage(c, 8.5 * dt, hz.ownerId, false, false, 'Slowing Hex');
        }
      }
      if (hz.life <= 0) {
        this.scene.remove(hz.group);
        this.hexZones.splice(i, 1);
      }
    }
  }

  private updateProjectiles(dt: number): void {
    const playerShotHits = new Map<
      string,
      { target: Combatant; totalDmg: number; anyCrit: boolean; anyElim: boolean; weaponId?: WeaponId }
    >();

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      const prevX = p.x;
      const prevY = p.y;
      const prevZ = p.z;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);

      const segDx = p.x - prevX;
      const segDy = p.y - prevY;
      const segDz = p.z - prevZ;
      const segLen = Math.hypot(segDx, segDy, segDz);
      const envSteps = Math.max(1, Math.ceil(segLen / 0.32));

      let envT = 1;
      let envKind: 'ground' | 'oob' | 'barrier' | 'deck' | null = null;
      let hitBarrier: CoverBarrier | null = null;

      for (let s = 1; s <= envSteps; s++) {
        const t = s / envSteps;
        const sx = prevX + segDx * t;
        const sy = prevY + segDy * t;
        const sz = prevZ + segDz * t;
        if (sy < 0.04) {
          envT = t;
          envKind = 'ground';
          break;
        }
        if (Math.hypot(sx, sz) > ARENA_RADIUS + 2) {
          envT = t;
          envKind = 'oob';
          break;
        }
        const b = this.arena.hitBarrierAtPoint(sx, sy, sz, 0.2);
        if (b) {
          envT = t;
          envKind = 'barrier';
          hitBarrier = b;
          break;
        }
        if (this.arena.hitSolidDeckAtPoint(sx, sy, sz)) {
          envT = t;
          envKind = 'deck';
          break;
        }
      }

      const endX = prevX + segDx * envT;
      const endY = prevY + segDy * envT;
      const endZ = prevZ + segDz * envT;

      let bestTarget: Combatant | null = null;
      let bestHitT = Infinity;
      let bestIsCrit = false;

      for (const c of this.combatants) {
        if (!c.alive || c.id === p.ownerId) continue;
        if (this.roomConfig.mode === 'apex_spire' && p.ownerId !== 'player' && !c.isPlayer) continue;
        if (!(this.chaosMode && p.ownerId !== 'player') && p.team !== 'solo' && c.team === p.team) continue;
        const hit = this.testSegmentHitCombatant(prevX, prevY, prevZ, endX, endY, endZ, c, 0.09);
        if (hit && hit.t < bestHitT) {
          bestHitT = hit.t;
          bestTarget = c;
          bestIsCrit = hit.isHead;
        }
      }

      let remove = p.life <= 0;

      if (bestTarget) {
        remove = true;
        const hx = prevX + (endX - prevX) * bestHitT;
        const hy = prevY + (endY - prevY) * bestHitT;
        const hz = prevZ + (endZ - prevZ) * bestHitT;
        const dmg = bestIsCrit ? p.damage * p.critMult : p.damage;
        const weaponLabel = p.weaponId ? getWeaponById(p.weaponId).shortName : undefined;

        if (p.ownerId === 'player') {
          if (!this.shotHitGroups.has(p.shotGroupId)) {
            this.shotHitGroups.add(p.shotGroupId);
            this.shotsHit += 1;
          }
          if (bestIsCrit) this.headshots += 1;
          this.recentPlayerDamageEvents.push({ ts: this.matchTime, amount: dmg });

          const key = `${p.shotGroupId}_${bestTarget.id}`;
          const batch = playerShotHits.get(key) ?? {
            target: bestTarget,
            totalDmg: 0,
            anyCrit: false,
            anyElim: false,
            weaponId: p.weaponId,
          };
          batch.totalDmg += dmg;
          if (!batch.weaponId && p.weaponId) batch.weaponId = p.weaponId;
          if (bestIsCrit) batch.anyCrit = true;
          const elimmed = this.applyDamage(bestTarget, dmg, p.ownerId, false, bestIsCrit, weaponLabel);
          if (elimmed) batch.anyElim = true;
          playerShotHits.set(key, batch);
          if (p.weaponId) {
            const hitWDef = getWeaponById(p.weaponId);
            if (hitWDef.isEvo) {
              const hitEvoLv = getEvoGunLevel(this.getSave(), hitWDef.id);
              if (hitEvoLv >= 5) {
                this.spawnSparks(hx, hy, hz, hitWDef.color, hitEvoLv >= 6 ? 12 : 7);
                if (hitEvoLv >= 6) {
                  this.spawnSparks(hx, hy, hz, 0xffd62e, 5);
                }
              }
            }
          }
        } else {
          this.applyDamage(bestTarget, dmg, p.ownerId, true, bestIsCrit, weaponLabel);
        }
        this.spawnSparks(hx, hy, hz, bestIsCrit ? 0xffd62e : 0x24e5ff, 5);
      } else if (envKind !== null) {
        remove = true;
        if (envKind === 'barrier' && hitBarrier) {
          this.spawnSparks(endX, endY, endZ, 0xffcc1e, 4);
          const shattered = this.arena.damageBarrier(hitBarrier, p.damage);
          if (shattered) {
            this.onBarrierShattered(hitBarrier, p.ownerId === 'player');
          } else if (Math.hypot(endX - this.player.x, endZ - this.player.z) < 30) {
            this.audio.play('hit');
          }
        } else if (envKind === 'deck') {
          this.spawnSparks(endX, endY, endZ, 0x24e5ff, 3);
        }
      }

      if (remove) {
        this.scene.remove(p.mesh);
        if (this.projMeshPool.length < 100) {
          this.projMeshPool.push(p.mesh);
        }
        this.projectiles.splice(i, 1);
      }
    }

    const activeSave = this.getSave();
    for (const batch of playerShotHits.values()) {
      const t = batch.target;
      const hb = this.getCombatantHitbox(t);
      t.hitFlash = 0.14;
      if (t.billboard) t.billboard.update(t.hp / t.maxHp);
      const hitWDef = getWeaponById(batch.weaponId ?? this.player.activeWeapon);
      const hitEvoLv = hitWDef.isEvo ? getEvoGunLevel(activeSave, hitWDef.id) : 0;
      this.audio.playWeaponHit({
        crit: batch.anyCrit,
        rarity: hitWDef.rarity,
        evoLevel: hitEvoLv,
        elim: batch.anyElim,
      });
      this.registerPlayerComboHit();
      this.emit('hitmarker', { crit: batch.anyCrit, elim: batch.anyElim });
      this.emitWorldPopup(
        t.x + (Math.random() - 0.5) * 0.45,
        hb.headTop + 0.25,
        t.z,
        batch.anyCrit ? `💥 ${Math.round(batch.totalDmg)}!` : `${Math.round(batch.totalDmg)}`,
        batch.anyCrit || batch.totalDmg >= 35 ? 'crit' : 'dmg',
      );
    }
  }

  private registerPlayerComboHit(bonus = 1): void {
    this.comboCount += bonus;
    this.comboTimer = this.comboMaxTimer;
    if (this.comboCount > this.bestCombo) {
      this.bestCombo = this.comboCount;
    }
  }

  private updateBeams(dt: number): void {
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= dt;
      const frac = Math.max(0, b.life / b.maxLife);
      b.mat.opacity = frac * 0.92;
      b.mesh.scale.set(frac, frac, 1);
      if (b.life <= 0) {
        this.scene.remove(b.mesh);
        b.mesh.geometry.dispose();
        b.mat.dispose();
        this.beams.splice(i, 1);
      }
    }
  }

  private updateTraps(dt: number): void {
    for (let i = this.traps.length - 1; i >= 0; i--) {
      const t = this.traps[i];
      if (t.fallingTime > 0) {
        t.fallingTime -= dt;
        const frac = Math.max(0, t.fallingTime / 1.05);
        t.podMesh.position.y = 0.65 + frac * t.startY;
        t.podMesh.rotation.y += dt * 8;
        t.telegraphMesh.scale.setScalar(0.65 + (1 - frac) * 0.35);
        if (t.fallingTime <= 0) {
          t.ringMesh.visible = true;
          t.coreMesh.visible = true;
          t.telegraphMesh.visible = false;
          t.podMesh.position.y = 0.65;
          this.audio.play('vortex');
          this.spawnSparks(t.x, t.y + 0.8, t.z, 0xff3b9a, 10);
          const trapDist = Math.hypot(this.player.x - t.x, this.player.z - t.z);
          if (trapDist < 24) {
            this.triggerImpactEffect(
              0.14 + 0.44 * (1 - trapDist / 24),
              0.22 + 0.78 * (1 - trapDist / 24),
              'vortex',
            );
          }
        }
        continue;
      }

      t.life -= dt;
      t.coreMesh.rotation.z += dt * 7;
      t.podMesh.rotation.y -= dt * 5;
      const pulse = 1 + Math.sin((t.maxLife - t.life) * 10) * 0.06;
      t.ringMesh.scale.setScalar(pulse);

      for (const c of this.combatants) {
        if (!c.alive || c.id === t.ownerId) continue;
        if (this.roomConfig.mode === 'apex_spire' && t.ownerId !== 'player' && !c.isPlayer) continue;
        if (t.team !== 'env' && t.team !== 'solo' && c.team === t.team) continue;
        const dx = t.x - c.x;
        const dz = t.z - c.z;
        const dist = Math.hypot(dx, dz);
        if (dist < t.radius && dist > 0.35) {
          if (c.invulnTime > 0) {
            if (c.isPlayer) this.emitDodgeFeedback(c);
            continue;
          }
          const pull = (1 - dist / t.radius) * 11.5 + 3.2;
          c.x += (dx / dist) * pull * dt;
          c.z += (dz / dist) * pull * dt;
          this.arena.resolveCircleCollisions(c, 0.72);
          this.applyDamage(c, 8 * dt, t.ownerId, false, false, 'Vortex');
        }
      }

      if (t.life <= 0) {
        this.scene.remove(t.group);
        this.traps.splice(i, 1);
      }
    }
  }

  private updateShockwaves(dt: number): void {
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt;
      const p = 1 - Math.max(0, s.life) / s.maxLife;
      const scale = 1 + p * (s.maxRadius - 1);
      s.mesh.scale.setScalar(scale);
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - p) * 0.9);
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        this.releaseShockwaveRing(s.mesh);
        this.shockwaves.splice(i, 1);
      }
    }
  }

  private spawnHealPack(x: number, y: number, z: number): void {
    const group = this.healTemplate.clone(true);
    applyCelStyle(group, {
      outlineThickness: 0.025,
      palette: {
        Mat_HealBody: { color: 0xf4fff8 },
        Mat_HealGlow: { color: 0x39f076, emissive: 0x39f076, emissiveIntensity: 1.2 },
        Mat_HealDark: { color: 0x162030 },
      },
    });
    group.position.set(x, y + 0.25, z);
    this.scene.add(group);
    this.healPacks.push({ x, y, z, life: 28, phase: Math.random() * 6, group });
  }

  private updateHealPacks(dt: number): void {
    for (let i = this.healPacks.length - 1; i >= 0; i--) {
      const h = this.healPacks[i];
      h.life -= dt;
      h.phase += dt * 3.5;
      h.group.rotation.y += dt * 2.2;
      h.group.position.y = h.y + 0.25 + Math.sin(h.phase) * 0.14;

      let picked = h.life <= 0;
      if (!picked) {
        for (const c of this.combatants) {
          if (!c.alive || c.hp >= c.maxHp) continue;
          if (Math.hypot(c.x - h.x, c.z - h.z) <= 1.45 && Math.abs(c.y - h.y) < 1.8) {
            const amount = 38 + c.healBonus;
            c.hp = Math.min(c.maxHp, c.hp + amount);
            if (c.billboard) c.billboard.update(c.hp / c.maxHp);
            if (c.isPlayer) {
              this.audio.play('heal');
              this.emitWorldPopup(c.x, c.y + 2.0, c.z, `+${amount} HP`, 'heal');
            }
            this.spawnSparks(h.x, h.y + 0.8, h.z, 0x39f076, 10);
            picked = true;
            break;
          }
        }
      }

      if (picked) {
        this.scene.remove(h.group);
        this.healPacks.splice(i, 1);
      }
    }
  }

  private spawnArmorPlate(x: number, y: number, z: number): void {
    const group = createArmorPlateMesh();
    group.position.set(x, y + 0.35, z);
    this.scene.add(group);
    this.armorPlatePickups.push({ x, y, z, life: 30, phase: Math.random() * 6, group });
  }

  private updateArmorPlates(dt: number): void {
    for (let i = this.armorPlatePickups.length - 1; i >= 0; i--) {
      const ap = this.armorPlatePickups[i];
      ap.life -= dt;
      ap.phase += dt * 3.2;
      ap.group.rotation.y += dt * 2.4;
      ap.group.position.y = ap.y + 0.35 + Math.sin(ap.phase) * 0.14;

      let picked = ap.life <= 0;
      if (!picked) {
        for (const c of this.combatants) {
          if (!c.alive || c.isDummy) continue;
          if (Math.hypot(c.x - ap.x, c.z - ap.z) <= 1.55 && Math.abs(c.y - ap.y) < 1.8) {
            if (c.isPlayer) {
              if (this.armorPlates < this.maxArmorPlates) {
                this.armorPlates += 1;
                this.audio.play('plate');
                this.emitWorldPopup(c.x, c.y + 2.1, c.z, '+1 ARMOR PLATE [E]', 'vortex');
                picked = true;
              } else if (c.armorHp < 100) {
                c.armorHp = Math.min(100, c.armorHp + 35);
                c.shieldHp = Math.max(c.shieldHp, c.armorHp);
                c.shieldMaxHp = 100;
                this.audio.play('plate');
                this.emitWorldPopup(c.x, c.y + 2.1, c.z, '+35 ARMOR', 'vortex');
                picked = true;
              }
            } else if (c.armorHp < 80) {
              c.armorHp = Math.min(100, c.armorHp + 35);
              c.shieldHp = Math.max(c.shieldHp, c.armorHp);
              c.shieldMaxHp = 100;
              picked = true;
            }
            if (picked) {
              this.spawnSparks(ap.x, ap.y + 0.7, ap.z, 0x24e5ff, 8);
              break;
            }
          }
        }
      }

      if (picked) {
        this.scene.remove(ap.group);
        this.armorPlatePickups.splice(i, 1);
      }
    }
  }

  private updateMeteors(dt: number): void {
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.y -= m.vy * dt;
      m.mesh.position.y = m.y;
      m.mesh.rotation.x += dt * 4;
      m.mesh.rotation.z += dt * 3;
      const gy = this.arena.getGroundHeight(m.x, m.z, 8);
      if (m.y <= gy + 0.5) {
        this.spawnSparks(m.x, gy + 0.6, m.z, 0xff551a, 18);
        this.spawnSparks(m.x, gy + 0.9, m.z, 0xffd62e, 10);
        this.audio.play('shockwave', -0.2);
        const meteorDist = Math.hypot(this.player.x - m.x, this.player.z - m.z);
        if (meteorDist < 24) {
          this.triggerImpactEffect(
            Math.max(0.22, 0.56 * (1 - meteorDist / 24)),
            Math.max(0.24, 0.75 * (1 - meteorDist / 24)),
            'blast',
          );
        }
        const ring = this.acquireShockwaveRing(0xff551a, 0.9);
        ring.position.set(m.x, gy + 0.2, m.z);
        this.scene.add(ring);
        this.shockwaves.push({ x: m.x, y: gy, z: m.z, life: 0.45, maxLife: 0.45, maxRadius: 6.2, mesh: ring });

        for (const c of this.combatants) {
          if (!c.alive) continue;
          const dist = Math.hypot(c.x - m.x, c.z - m.z);
          if (dist < 6.0) {
            const dmg = Math.round(52 * (1 - dist / 7.5));
            this.applyDamage(c, dmg, 'storm', false, false, 'Meteor');
            c.vy = Math.max(c.vy, 6.5);
          }
        }
        this.scene.remove(m.mesh);
        this.scene.remove(m.ringMesh);
        this.meteors.splice(i, 1);
      }
    }
  }

  private updateShellCasings(dt: number): void {
    for (let i = this.shellCasings.length - 1; i >= 0; i--) {
      const sc = this.shellCasings[i];
      sc.life -= dt;
      sc.vy -= 18 * dt;
      sc.x += sc.vx * dt;
      sc.y = Math.max(0.08, sc.y + sc.vy * dt);
      sc.z += sc.vz * dt;
      sc.mesh.position.set(sc.x, sc.y, sc.z);
      sc.mesh.rotation.x += sc.rx * dt;
      sc.mesh.rotation.z += sc.ry * dt;
      if (sc.life <= 0) {
        this.scene.remove(sc.mesh);
        if (this.casingMeshPool.length < 36) {
          this.casingMeshPool.push(sc.mesh);
        }
        this.shellCasings.splice(i, 1);
      }
    }
  }

  private spawnSupplyDrop(x: number, z: number): void {
    const r = Math.hypot(x, z);
    if (r > ARENA_RADIUS - 3.5) {
      x = (x / r) * (ARENA_RADIUS - 3.5);
      z = (z / r) * (ARENA_RADIUS - 3.5);
    }
    const y = this.arena.getGroundHeight(x, z, 8);
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const crateMesh = new THREE.Group();
    const toonGrad = getToonGradientMap();
    const outlineMat = getOutlineMaterial();

    const bodyGeom = new THREE.BoxGeometry(1.35, 1.15, 1.35);
    const bodyMat = new THREE.MeshToonMaterial({ color: 0xffb703, gradientMap: toonGrad });
    const body = new THREE.Mesh(bodyGeom, bodyMat);
    body.position.y = 0.65;
    body.castShadow = true;
    body.add(new THREE.Mesh(new THREE.BoxGeometry(1.46, 1.26, 1.46), outlineMat));
    crateMesh.add(body);

    const bandMat = new THREE.MeshToonMaterial({
      color: 0x24e5ff,
      gradientMap: toonGrad,
      emissive: 0x24e5ff,
      emissiveIntensity: 0.9,
    });
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.24, 1.42), bandMat);
    band.position.y = 0.65;
    crateMesh.add(band);

    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(1.44, 0.22, 1.44),
      new THREE.MeshToonMaterial({ color: 0x1e2944, gradientMap: toonGrad }),
    );
    lid.position.y = 1.25;
    crateMesh.add(lid);

    crateMesh.position.y = 26;
    group.add(crateMesh);

    const beaconGeom = new THREE.CylinderGeometry(0.18, 0.45, 22, 12, 1, true);
    const beaconMat = new THREE.MeshBasicMaterial({
      color: 0xffd62e,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beaconMesh = new THREE.Mesh(beaconGeom, beaconMat);
    beaconMesh.position.y = 11;
    group.add(beaconMesh);

    const ringGeom = new THREE.RingGeometry(1.4, 2.0, 28);
    ringGeom.rotateX(-Math.PI / 2);
    const ringMesh = new THREE.Mesh(
      ringGeom,
      new THREE.MeshBasicMaterial({ color: 0x24e5ff, transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
    );
    ringMesh.position.y = 0.09;
    group.add(ringMesh);

    this.scene.add(group);
    this.supplyDrops.push({
      id: this.nextSupplyDropId++,
      x,
      y,
      z,
      fallingTime: 2.2,
      startY: 26,
      life: 45,
      phase: 0,
      opened: false,
      group,
      crateMesh,
      beaconMesh,
      ringMesh,
    });
  }

  private updateSupplyDrops(dt: number): void {
    for (let i = this.supplyDrops.length - 1; i >= 0; i--) {
      const sd = this.supplyDrops[i];
      sd.phase += dt * 3.0;

      if (sd.fallingTime > 0) {
        sd.fallingTime = Math.max(0, sd.fallingTime - dt);
        const frac = sd.fallingTime / 2.2;
        sd.crateMesh.position.y = frac * sd.startY;
        sd.crateMesh.rotation.y += dt * 1.8;
        sd.ringMesh.scale.setScalar(0.8 + (1 - frac) * 0.4);
        if (sd.fallingTime <= 0) {
          sd.crateMesh.position.y = 0;
          this.spawnSparks(sd.x, sd.y + 0.6, sd.z, 0xffd62e, 14);
          if (Math.hypot(sd.x - this.player.x, sd.z - this.player.z) < 40) {
            this.audio.play('shockwave');
          }
        }
        continue;
      }

      sd.life -= dt;
      sd.crateMesh.rotation.y += dt * 1.6;
      sd.crateMesh.position.y = 0.14 + Math.sin(sd.phase) * 0.12;
      (sd.beaconMesh.material as THREE.MeshBasicMaterial).opacity = 0.2 + Math.sin(sd.phase * 1.8) * 0.1;

      if (sd.life <= 0) {
        this.scene.remove(sd.group);
        this.supplyDrops.splice(i, 1);
        continue;
      }

      for (const c of this.combatants) {
        if (!c.alive || c.isDummy) continue;
        if (Math.hypot(c.x - sd.x, c.z - sd.z) <= 2.35 && Math.abs(c.y - sd.y) < 2.2) {
          sd.opened = true;
          c.hp = Math.min(c.maxHp, c.hp + 45 + c.healBonus);
          c.armorHp = Math.min(100, c.armorHp + 75);
          c.shieldMaxHp = Math.max(c.shieldMaxHp, 100);
          c.shieldHp = Math.min(100, Math.max(c.shieldHp, 75));
          c.shieldTime = Math.max(c.shieldTime, 8.0);
          if (c.billboard) c.billboard.update(c.hp / c.maxHp);

          this.spawnSparks(sd.x, sd.y + 0.9, sd.z, 0xffd62e, 18);
          this.spawnSparks(sd.x, sd.y + 1.2, sd.z, 0x24e5ff, 12);

          if (c.isPlayer) {
            this.overchargeTimer = 15.0;
            this.supplyDropsOpened += 1;
            this.armorPlates = Math.min(this.maxArmorPlates, this.armorPlates + 1);
            this.audio.play('egg_hatch');
            this.emitWorldPopup(c.x, c.y + 2.3, c.z, '📦 OVERCHARGE +75 SHIELD + PLATE +50 COINS!', 'crit');
            this.emit('supplyDropClaimed', { coins: 50 });
          } else {
            c.damageMult = Math.min(1.6, c.damageMult + 0.18);
          }
          this.emit('killFeed', `📦 ${c.name} opened an Orbital Supply Drop!`);
          this.scene.remove(sd.group);
          this.supplyDrops.splice(i, 1);
          break;
        }
      }
    }
  }

  private onBarrierShattered(b: CoverBarrier, byPlayer = false): void {
    if (byPlayer) {
      this.barriersShattered += 1;
      this.emit('barrierShattered');
    }
    if (Math.hypot(b.x - this.player.x, b.z - this.player.z) < 38) {
      this.audio.play('shatter');
    }
    this.spawnSparks(b.x, b.y + 0.9, b.z, 0x24e5ff, 14);
    this.spawnSparks(b.x, b.y + 1.3, b.z, 0xffd62e, 10);
  }

  private spawnSparks(x: number, y: number, z: number, color: number, count: number): void {
    const cappedCount = this.maxDebrisCap <= 18 ? Math.max(1, Math.ceil(count * 0.5)) : count;
    const mat = this.getSharedBasicMat(color);
    for (let i = 0; i < cappedCount; i++) {
      if (this.debris.length >= this.maxDebrisCap) break;
      const mesh = this.acquireDebrisMesh(mat, 1);
      mesh.position.set(x, y, z);
      const ang = Math.random() * Math.PI * 2;
      const spd = 3 + Math.random() * 7;
      this.scene.add(mesh);
      this.debris.push({
        x,
        y,
        z,
        vx: Math.cos(ang) * spd,
        vy: 3 + Math.random() * 6,
        vz: Math.sin(ang) * spd,
        rx: (Math.random() - 0.5) * 14,
        ry: (Math.random() - 0.5) * 14,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        mesh,
      });
    }
  }

  private spawnFpsMuzzleSparks(
    x: number,
    y: number,
    z: number,
    dirX: number,
    dirY: number,
    dirZ: number,
    rightX: number,
    rightZ: number,
    color: number,
    count: number,
  ): void {
    const mat = this.getSharedTransBasicMat(color, 0.72);
    for (let i = 0; i < count; i++) {
      if (this.debris.length >= this.maxDebrisCap) break;
      const mesh = this.acquireDebrisMesh(mat, 0.38);
      mesh.position.set(x, y, z);
      const fwdSpd = 7.5 + Math.random() * 5.0;
      const sideBias = 0.75 + Math.random() * 1.35;
      const dropBias = -0.8 - Math.random() * 1.4;
      this.scene.add(mesh);
      this.debris.push({
        x,
        y,
        z,
        vx: dirX * fwdSpd + rightX * sideBias,
        vy: dirY * fwdSpd + dropBias,
        vz: dirZ * fwdSpd + rightZ * sideBias,
        rx: (Math.random() - 0.5) * 16,
        ry: (Math.random() - 0.5) * 16,
        life: 0.16 + Math.random() * 0.08,
        maxLife: 0.24,
        mesh,
      });
    }
  }

  private spawnLobbyInspectSpark(x: number, y: number, z: number, color: number, count: number): void {
    const mat = this.getSharedTransBasicMat(color, 0.85);
    for (let i = 0; i < count; i++) {
      if (this.debris.length >= this.maxDebrisCap) break;
      const mesh = this.acquireDebrisMesh(mat, 0.24);
      const ang = Math.random() * Math.PI * 2;
      const ox = Math.cos(ang) * 0.18;
      const oz = Math.sin(ang) * 0.18;
      mesh.position.set(x + ox, y, z + oz);
      const spd = 0.45 + Math.random() * 0.65;
      this.scene.add(mesh);
      this.debris.push({
        x: x + ox,
        y,
        z: z + oz,
        vx: Math.cos(ang) * spd,
        vy: 1.0 + Math.random() * 0.9,
        vz: Math.sin(ang) * spd * 0.45,
        rx: (Math.random() - 0.5) * 10,
        ry: (Math.random() - 0.5) * 10,
        life: 0.32 + Math.random() * 0.14,
        maxLife: 0.46,
        mesh,
      });
    }
  }

  private spawnAfterimage(c: Combatant, cyanShimmer = false): void {
    if (this.maxDebrisCap <= 14) return;
    const maxAfterimages = this.maxDebrisCap <= 28 ? 6 : 16;
    if (this.afterimages.length >= maxAfterimages) {
      const oldest = this.afterimages.shift();
      if (oldest) {
        this.scene.remove(oldest.mesh);
        this.releaseAfterimageMesh(oldest.mesh);
      }
    }
    const color = cyanShimmer ? 0x24e5ff : c.trailColor;
    const opacity = cyanShimmer ? 0.55 : 0.65;
    let mesh = this.afterimagePool.pop();
    let mat: THREE.MeshBasicMaterial;
    if (mesh) {
      mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(color);
      mat.opacity = opacity;
    } else {
      mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
      });
      mesh = new THREE.Mesh(this.sharedAfterimageGeom, mat);
    }
    mesh.position.set(c.x, c.y + 0.95, c.z);
    this.scene.add(mesh);
    this.afterimages.push({ life: cyanShimmer ? 0.32 : 0.25, maxLife: cyanShimmer ? 0.32 : 0.25, mesh, mat });
  }

  private emitDodgeFeedback(c: Combatant): void {
    if (!c.isPlayer || this.dashDodgeFeedbackCd > 0) return;
    this.dashDodgeFeedbackCd = 0.45;
    this.spawnSparks(c.x, c.y + 1.1, c.z, 0x24e5ff, 8);
    this.emit('damagePopup', {
      x: window.innerWidth * 0.5,
      y: window.innerHeight * 0.42,
      text: 'DODGED!',
      kind: 'vortex',
    });
  }

  private updateParticles(dt: number): void {
    this.updateEvoCombatVfx(dt);
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life -= dt;
      d.vy -= 18 * dt;
      d.x += d.vx * dt;
      d.y = Math.max(0.1, d.y + d.vy * dt);
      d.z += d.vz * dt;
      d.mesh.position.set(d.x, d.y, d.z);
      d.mesh.rotation.x += d.rx * dt;
      d.mesh.rotation.y += d.ry * dt;
      d.mesh.scale.setScalar(Math.max(0.05, d.life / d.maxLife));
      if (d.life <= 0) {
        this.scene.remove(d.mesh);
        this.releaseDebrisMesh(d.mesh);
        this.debris.splice(i, 1);
      }
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      const a = this.afterimages[i];
      a.life -= dt;
      a.mat.opacity = Math.max(0, (a.life / a.maxLife) * 0.6);
      if (a.life <= 0) {
        this.scene.remove(a.mesh);
        this.releaseAfterimageMesh(a.mesh);
        this.afterimages.splice(i, 1);
      }
    }

    for (let i = this.footstepRipples.length - 1; i >= 0; i--) {
      const f = this.footstepRipples[i];
      f.life -= dt;
      const t = 1 - Math.max(0, f.life / f.maxLife);
      f.mesh.scale.setScalar(0.8 + t * 1.45);
      (f.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - t) * 0.45);
      if (f.life <= 0) {
        this.scene.remove(f.mesh);
        if (this.footstepPool.length < 24) this.footstepPool.push(f.mesh);
        else (f.mesh.material as THREE.Material).dispose();
        this.footstepRipples.splice(i, 1);
      }
    }
  }

  private spawnFootstepRipple(x: number, y: number, z: number, color: number): void {
    if (!this.ready || !this.scene) return;
    const cap = this.maxDebrisCap <= 18 ? 8 : 16;
    if (this.footstepRipples.length >= cap) {
      const oldest = this.footstepRipples.shift();
      if (oldest) {
        this.scene.remove(oldest.mesh);
        if (this.footstepPool.length < 24) this.footstepPool.push(oldest.mesh);
        else (oldest.mesh.material as THREE.Material).dispose();
      }
    }
    let mesh = this.footstepPool.pop();
    if (mesh) {
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(color);
      mat.opacity = 0.45;
      mesh.scale.setScalar(0.8);
    } else {
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      mesh = new THREE.Mesh(this.sharedFootstepGeom, mat);
    }
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.footstepRipples.push({ x, y, z, life: 0.36, maxLife: 0.36, mesh });
  }

  private spawnEvoKillEffect(x: number, y: number, z: number, wDef: WeaponDef, evoLevel: number): void {
    if (this.evoCombatVfx.length >= 10) {
      const oldest = this.evoCombatVfx.shift();
      if (oldest) {
        this.scene.remove(oldest.group);
        for (const d of oldest.disposables) d.dispose();
      }
    }
    const lv = Math.max(1, Math.min(7, Math.floor(evoLevel)));
    const maxLife = 1.05 + lv * 0.08;
    const primaryColor = wDef.color;
    const secondaryColor = lv >= 5 ? 0xffd62e : 0xffffff;
    const group = new THREE.Group();
    group.position.set(x, y, z);
    const disposables: Array<THREE.BufferGeometry | THREE.Material> = [];

    const pillarHeight = 5.5 + lv * 1.45;
    const outerRadius = 0.48 + lv * 0.09;
    const pillarGeom = new THREE.CylinderGeometry(outerRadius * 0.65, outerRadius, pillarHeight, 14, 1, true);
    const pillarMat = new THREE.MeshBasicMaterial({
      color: primaryColor,
      transparent: true,
      opacity: 0.56 + lv * 0.04,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const pillar = new THREE.Mesh(pillarGeom, pillarMat);
    pillar.position.set(0, pillarHeight * 0.5, 0);
    group.add(pillar);
    disposables.push(pillarGeom, pillarMat);

    const coreGeom = new THREE.CylinderGeometry(outerRadius * 0.24, outerRadius * 0.36, pillarHeight * 1.06, 10);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const coreBeam = new THREE.Mesh(coreGeom, coreMat);
    coreBeam.position.set(0, pillarHeight * 0.52, 0);
    group.add(coreBeam);
    disposables.push(coreGeom, coreMat);

    const ascendRings: THREE.Mesh[] = [];
    const ringCount = 1 + Math.floor(lv / 2);
    for (let r = 0; r < ringCount; r++) {
      const rGeom = new THREE.TorusGeometry(outerRadius * (1.25 + r * 0.28), 0.048 + lv * 0.005, 8, 24);
      const rMat = new THREE.MeshBasicMaterial({
        color: r % 2 === 0 ? primaryColor : secondaryColor,
        transparent: true,
        opacity: 0.9,
      });
      const ring = new THREE.Mesh(rGeom, rMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 0.25 + r * 0.55, 0);
      group.add(ring);
      ascendRings.push(ring);
      disposables.push(rGeom, rMat);
    }

    const motes: NonNullable<EvoCombatVfx['motes']> = [];
    const moteCount = 6 + lv * 2;
    const moteGeom = new THREE.OctahedronGeometry(0.12 + lv * 0.012, 0);
    disposables.push(moteGeom);
    for (let i = 0; i < moteCount; i++) {
      const ang = (i / moteCount) * Math.PI * 2;
      const mMat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xffffff : i % 2 === 0 ? primaryColor : secondaryColor,
        transparent: true,
        opacity: 0.95,
      });
      const mesh = new THREE.Mesh(moteGeom, mMat);
      const rad = outerRadius * (0.9 + (i % 3) * 0.45);
      mesh.position.set(Math.cos(ang) * rad, 0.4 + (i % 4) * 0.35, Math.sin(ang) * rad);
      group.add(mesh);
      disposables.push(mMat);
      motes.push({
        mesh,
        dir: new THREE.Vector3(Math.cos(ang), 1, Math.sin(ang)),
        radius: rad,
        speed: 4.5 + lv * 0.9 + (i % 3) * 1.2,
        angle: ang,
      });
    }

    this.scene.add(group);
    this.evoCombatVfx.push({
      kind: 'kill_pillar',
      x,
      y,
      z,
      life: maxLife,
      maxLife,
      evoLevel: lv,
      primaryColor,
      secondaryColor,
      group,
      disposables,
      pillar,
      coreBeam,
      pillarHeight,
      ascendRings,
      motes,
    });

    // Celebratory ground shockwave burst(s)
    const waveMesh = this.acquireShockwaveRing(primaryColor, 0.92);
    waveMesh.position.set(x, y + 0.16, z);
    this.scene.add(waveMesh);
    this.shockwaves.push({
      x,
      y: y + 0.16,
      z,
      life: 0.48 + lv * 0.03,
      maxLife: 0.48 + lv * 0.03,
      maxRadius: 4.2 + lv * 0.65,
      mesh: waveMesh,
    });

    if (lv >= 4) {
      const goldMesh = this.acquireShockwaveRing(0xffd62e, 0.88);
      goldMesh.position.set(x, y + 0.24, z);
      this.scene.add(goldMesh);
      this.shockwaves.push({
        x,
        y: y + 0.24,
        z,
        life: 0.6 + lv * 0.03,
        maxLife: 0.6 + lv * 0.03,
        maxRadius: 3.2 + lv * 0.55,
        mesh: goldMesh,
      });
    }

    this.spawnSparks(x, y + 1.0, z, primaryColor, 10 + lv * 2);
    if (lv >= 3) {
      this.spawnSparks(x, y + 2.4, z, secondaryColor, 6 + lv * 2);
    }
  }

  private spawnEvoDeathEffect(x: number, y: number, z: number, _wDef: WeaponDef, evoLevel: number): void {
    if (this.evoCombatVfx.length >= 10) {
      const oldest = this.evoCombatVfx.shift();
      if (oldest) {
        this.scene.remove(oldest.group);
        for (const d of oldest.disposables) d.dispose();
      }
    }
    const lv = Math.max(1, Math.min(7, Math.floor(evoLevel)));
    const maxLife = 1.15 + lv * 0.06;
    // Distinct overload singularity palette: deep void violet + unstable crimson-magenta
    const primaryColor = 0x7c3aed;
    const secondaryColor = 0xff1e6e;
    const group = new THREE.Group();
    group.position.set(x, y + 1.05, z);
    const disposables: Array<THREE.BufferGeometry | THREE.Material> = [];

    const coreGeom = new THREE.IcosahedronGeometry(0.42 + lv * 0.045, 1);
    const coreMat = new THREE.MeshBasicMaterial({
      color: secondaryColor,
      wireframe: true,
      transparent: true,
      opacity: 0.92,
    });
    const singularityCore = new THREE.Mesh(coreGeom, coreMat);
    group.add(singularityCore);
    disposables.push(coreGeom, coreMat);

    const voidGeom = new THREE.SphereGeometry(0.26 + lv * 0.03, 12, 10);
    const voidMat = new THREE.MeshBasicMaterial({
      color: 0x16072b,
      transparent: true,
      opacity: 0.96,
    });
    const innerVoid = new THREE.Mesh(voidGeom, voidMat);
    group.add(innerVoid);
    disposables.push(voidGeom, voidMat);

    const collapseRings: THREE.Mesh[] = [];
    const ringCount = lv >= 6 ? 3 : lv >= 3 ? 2 : 1;
    for (let r = 0; r < ringCount; r++) {
      const rGeom = new THREE.TorusGeometry(0.92 + r * 0.16, 0.045 + lv * 0.004, 8, 26);
      const rMat = new THREE.MeshBasicMaterial({
        color: r % 2 === 0 ? secondaryColor : 0xe879f9,
        transparent: true,
        opacity: 0.92,
      });
      const ring = new THREE.Mesh(rGeom, rMat);
      ring.rotation.set(0.45 * (r + 1), 0.7 * r, 0.35 * (r % 2 === 0 ? 1 : -1));
      group.add(ring);
      collapseRings.push(ring);
      disposables.push(rGeom, rMat);
    }

    const motes: NonNullable<EvoCombatVfx['motes']> = [];
    const moteCount = 8 + lv * 3;
    const moteGeom = new THREE.OctahedronGeometry(0.11 + lv * 0.01, 0);
    disposables.push(moteGeom);
    const startRadius = 1.9 + lv * 0.22;
    for (let i = 0; i < moteCount; i++) {
      const theta = (i / moteCount) * Math.PI * 2;
      const phi = Math.acos(2 * ((i * 0.6180339) % 1) - 1);
      const dir = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta),
        Math.cos(phi) * 0.75,
        Math.sin(phi) * Math.sin(theta),
      ).normalize();
      const mMat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xffffff : i % 2 === 0 ? secondaryColor : primaryColor,
        transparent: true,
        opacity: 0.94,
      });
      const mesh = new THREE.Mesh(moteGeom, mMat);
      mesh.position.copy(dir).multiplyScalar(startRadius);
      group.add(mesh);
      disposables.push(mMat);
      motes.push({
        mesh,
        dir,
        radius: startRadius,
        speed: 4.0 + lv * 0.5,
        angle: theta,
      });
    }

    this.scene.add(group);
    this.evoCombatVfx.push({
      kind: 'death_implosion',
      x,
      y,
      z,
      life: maxLife,
      maxLife,
      evoLevel: lv,
      primaryColor,
      secondaryColor,
      group,
      disposables,
      collapseRings,
      singularityCore,
      innerVoid,
      motes,
      dissipationTriggered: false,
    });
  }

  private updateEvoCombatVfx(dt: number): void {
    for (let i = this.evoCombatVfx.length - 1; i >= 0; i--) {
      const v = this.evoCombatVfx[i];
      v.life -= dt;
      const p = Math.min(1, Math.max(0, 1 - v.life / v.maxLife));

      if (v.kind === 'kill_pillar') {
        const rise = Math.min(1, p / 0.22);
        const fade = p > 0.45 ? Math.max(0, 1 - (p - 0.45) / 0.55) : 1;
        const heightScale = 0.08 + 0.92 * (1 - (1 - rise) * (1 - rise));
        const widthScale = (1.15 - p * 0.55) * (0.35 + 0.65 * fade);

        if (v.pillar) {
          v.pillar.scale.set(widthScale, heightScale, widthScale);
          v.pillar.position.y = (v.pillarHeight ?? 8) * 0.5 * heightScale;
          v.pillar.rotation.y += dt * (4.2 + v.evoLevel * 0.5);
          const mat = v.pillar.material as THREE.MeshBasicMaterial;
          mat.opacity = (0.56 + v.evoLevel * 0.04) * fade;
        }
        if (v.coreBeam) {
          v.coreBeam.scale.set(widthScale * 0.9, heightScale * 1.05, widthScale * 0.9);
          v.coreBeam.position.y = (v.pillarHeight ?? 8) * 0.52 * heightScale;
          (v.coreBeam.material as THREE.MeshBasicMaterial).opacity = 0.8 * fade;
        }
        if (v.ascendRings) {
          for (let r = 0; r < v.ascendRings.length; r++) {
            const ring = v.ascendRings[r];
            ring.position.y += dt * (4.8 + v.evoLevel * 0.65 + r * 0.9);
            ring.rotation.z += dt * (r % 2 === 0 ? 5.5 : -5.5);
            const rScale = 1 + p * (1.2 + r * 0.35);
            ring.scale.setScalar(rScale);
            (ring.material as THREE.MeshBasicMaterial).opacity = 0.9 * fade;
          }
        }
        if (v.motes) {
          for (const m of v.motes) {
            m.angle += dt * (3.2 + v.evoLevel * 0.45);
            const rad = m.radius * (1 + p * 0.65);
            m.mesh.position.x = Math.cos(m.angle) * rad;
            m.mesh.position.z = Math.sin(m.angle) * rad;
            m.mesh.position.y += dt * m.speed;
            m.mesh.rotation.y += dt * 7;
            m.mesh.scale.setScalar(Math.max(0.05, fade));
            (m.mesh.material as THREE.MeshBasicMaterial).opacity = 0.95 * fade;
          }
        }
      } else {
        // Inward-collapsing singularity / overload implosion -> overload dissipation
        const collapsePhase = Math.min(1, p / 0.5);
        const dissPhase = p > 0.5 ? (p - 0.5) / 0.5 : 0;

        if (p < 0.5) {
          const easeCollapse = collapsePhase * collapsePhase;
          const inv = Math.max(0.08, 1 - easeCollapse * 0.9);
          if (v.singularityCore) {
            v.singularityCore.rotation.x += dt * 9;
            v.singularityCore.rotation.y += dt * 11;
            v.singularityCore.scale.setScalar(1.3 - easeCollapse * 0.85);
            (v.singularityCore.material as THREE.MeshBasicMaterial).opacity = 0.92;
          }
          if (v.innerVoid) {
            v.innerVoid.scale.setScalar(1.15 - easeCollapse * 0.72);
          }
          if (v.collapseRings) {
            for (let r = 0; r < v.collapseRings.length; r++) {
              const ring = v.collapseRings[r];
              ring.rotation.x += dt * (6 + r * 2.5);
              ring.rotation.y -= dt * (7 + r * 2);
              ring.scale.setScalar(inv * (1.85 + v.evoLevel * 0.18));
              (ring.material as THREE.MeshBasicMaterial).opacity = 0.92;
            }
          }
          if (v.motes) {
            for (const m of v.motes) {
              m.angle += dt * (4.5 + v.evoLevel * 0.6);
              const curRad = m.radius * inv;
              m.mesh.position.set(
                m.dir.x * curRad * Math.cos(m.angle * 0.15) - m.dir.z * curRad * Math.sin(m.angle * 0.15),
                m.dir.y * curRad,
                m.dir.z * curRad * Math.cos(m.angle * 0.15) + m.dir.x * curRad * Math.sin(m.angle * 0.15),
              );
              m.mesh.rotation.x += dt * 10;
              m.mesh.scale.setScalar(0.75 + 0.4 * (1 - inv));
            }
          }
        } else {
          if (!v.dissipationTriggered) {
            v.dissipationTriggered = true;
            const dRing = this.acquireShockwaveRing(0xff1e6e, 0.9);
            dRing.position.set(v.x, v.y + 0.18, v.z);
            this.scene.add(dRing);
            this.shockwaves.push({
              x: v.x,
              y: v.y + 0.18,
              z: v.z,
              life: 0.36,
              maxLife: 0.36,
              maxRadius: 2.6 + v.evoLevel * 0.35,
              mesh: dRing,
            });
            this.spawnSparks(v.x, v.y + 1.0, v.z, 0xff1e6e, 8 + v.evoLevel * 2);
            this.spawnSparks(v.x, v.y + 1.0, v.z, 0x7c3aed, 6 + v.evoLevel);
          }
          const fade = Math.max(0, 1 - dissPhase);
          if (v.singularityCore) {
            v.singularityCore.scale.setScalar(Math.max(0.02, 0.45 * fade));
            (v.singularityCore.material as THREE.MeshBasicMaterial).opacity = fade * 0.85;
          }
          if (v.innerVoid) {
            v.innerVoid.scale.setScalar(Math.max(0.02, 0.42 * fade));
            (v.innerVoid.material as THREE.MeshBasicMaterial).opacity = fade * 0.9;
          }
          if (v.collapseRings) {
            for (const ring of v.collapseRings) {
              ring.scale.setScalar(0.18 + dissPhase * 1.4);
              (ring.material as THREE.MeshBasicMaterial).opacity = fade * 0.8;
            }
          }
          if (v.motes) {
            for (const m of v.motes) {
              const outRad = 0.25 + dissPhase * (1.8 + v.evoLevel * 0.2);
              m.mesh.position.set(m.dir.x * outRad, m.dir.y * outRad - dissPhase * 0.55, m.dir.z * outRad);
              m.mesh.scale.setScalar(Math.max(0.02, fade * 0.8));
              (m.mesh.material as THREE.MeshBasicMaterial).opacity = fade * 0.85;
            }
          }
        }
      }

      if (v.life <= 0) {
        this.scene.remove(v.group);
        for (const d of v.disposables) d.dispose();
        this.evoCombatVfx.splice(i, 1);
      }
    }
  }

  private spawnFireworkRocket(x: number, z: number, burstY: number): void {
    const palette = [0xffd62e, 0x24e5ff, 0xff3b9a, 0x39f076, 0xa855f7, 0xff7b24];
    const color = palette[Math.floor(Math.random() * palette.length)];
    const mesh = new THREE.Mesh(
      this.sharedFireworkGeom,
      this.getSharedBasicMat(color),
    );
    const startY = Math.max(1.0, (this.player?.y ?? 0) + 1.5);
    mesh.position.set(x, startY, z);
    this.scene.add(mesh);
    const fuse = 0.35 + Math.random() * 0.45;
    const vy = Math.max(12, (burstY - startY) / fuse + 3 * fuse);
    this.fireworks.push({
      x,
      y: startY,
      z,
      vx: (Math.random() - 0.5) * 3.5,
      vy,
      vz: (Math.random() - 0.5) * 3.5,
      fuse,
      color,
      mesh,
    });
  }

  private updateFireworks(dt: number): void {
    for (let i = this.fireworks.length - 1; i >= 0; i--) {
      const fw = this.fireworks[i];
      fw.fuse -= dt;
      fw.vy -= 6 * dt;
      fw.x += fw.vx * dt;
      fw.y += fw.vy * dt;
      fw.z += fw.vz * dt;
      fw.mesh.position.set(fw.x, fw.y, fw.z);

      if (fw.fuse <= 0) {
        this.scene.remove(fw.mesh);
        this.fireworks.splice(i, 1);

        const burstColors = [fw.color, 0xffffff, 0xffd62e, 0x24e5ff];
        const sparkCount = this.maxDebrisCap <= 18 ? 10 : 22;
        for (let s = 0; s < sparkCount; s++) {
          if (this.debris.length >= this.maxDebrisCap) break;
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          const spd = 7 + Math.random() * 11;
          const mesh = this.acquireDebrisMesh(this.getSharedBasicMat(burstColors[s % burstColors.length]), 0.85);
          mesh.position.set(fw.x, fw.y, fw.z);
          this.scene.add(mesh);
          this.debris.push({
            x: fw.x,
            y: fw.y,
            z: fw.z,
            vx: Math.sin(phi) * Math.cos(theta) * spd,
            vy: Math.cos(phi) * spd + 2.5,
            vz: Math.sin(phi) * Math.sin(theta) * spd,
            rx: (Math.random() - 0.5) * 14,
            ry: (Math.random() - 0.5) * 14,
            life: 0.9 + Math.random() * 0.45,
            maxLife: 1.35,
            mesh,
          });
        }
        const ring = this.acquireShockwaveRing(fw.color, 0.9);
        ring.position.set(fw.x, fw.y, fw.z);
        ring.lookAt(this.camera.position);
        this.scene.add(ring);
        this.shockwaves.push({
          x: fw.x,
          y: fw.y,
          z: fw.z,
          life: 0.42,
          maxLife: 0.42,
          maxRadius: 5.5,
          mesh: ring,
        });
        this.audio.play('shockwave', 0.35);
      }
    }
  }

  triggerCelebrationFireworks(): void {
    if (!this.ready || !this.scene) return;
    const baseX = this.player?.x ?? 0;
    const baseZ = this.player?.z ?? 0;
    const baseY = this.player?.y ?? 0;
    const fwdX = -Math.sin(this.cameraYaw);
    const fwdZ = -Math.cos(this.cameraYaw);
    const rightX = Math.cos(this.cameraYaw);
    const rightZ = -Math.sin(this.cameraYaw);

    const rocketCount = this.maxDebrisCap <= 18 ? 4 : 8;
    for (let i = 0; i < rocketCount; i++) {
      const distFwd = 12 + (i % 3) * 6;
      const side = ((i % 4) - 1.5) * 6.5;
      const rx = baseX + fwdX * distFwd + rightX * side;
      const rz = baseZ + fwdZ * distFwd + rightZ * side;
      this.spawnFireworkRocket(rx, rz, baseY + 10 + (i % 3) * 4);
    }
  }

  private applyDamage(
    target: Combatant,
    amount: number,
    attackerId: string,
    showHitFeedback: boolean,
    isCrit = false,
    sourceLabel?: string,
    hitAudioMeta?: { rarity?: string; evoLevel?: number },
  ): boolean {
    if (!target.alive) return false;
    if (this.roomConfig.mode === 'apex_spire' && !target.isPlayer && attackerId !== 'player' && attackerId !== 'storm') {
      return false;
    }
    if (target.isPlayer && this.godMode) return false;
    if (target.invulnTime > 0 && attackerId !== 'storm') {
      if (target.isPlayer && amount > 1) this.emitDodgeFeedback(target);
      return false;
    }

    const save = this.getSave();
    const isDirectPlayerHit =
      attackerId === 'player' &&
      sourceLabel !== 'Burn' &&
      sourceLabel !== 'Thorns' &&
      sourceLabel !== 'Chain Lightning' &&
      sourceLabel !== 'Slowing Hex' &&
      sourceLabel !== 'Vortex' &&
      amount > 1;
    const weaponEnch: WeaponEnchantmentId = isDirectPlayerHit ? (save.equippedWeaponEnchant ?? 'none') : 'none';
    const armorEnch: ArmorEnchantmentId = target.isPlayer ? (save.equippedArmorEnchant ?? 'none') : 'none';

    let finalAmount = amount;
    if (armorEnch === 'fortified' && attackerId !== 'storm') {
      finalAmount *= 0.86;
    }
    if (weaponEnch === 'frost') {
      finalAmount += 6;
    }

    let remaining = finalAmount;
    if (attackerId !== 'storm' && target.shieldHp > 0) {
      const hadShield = target.shieldHp > 0;
      const maxAbsorbable = weaponEnch === 'piercing' ? finalAmount * 0.55 : finalAmount;
      const absorbed = Math.min(target.shieldHp, maxAbsorbable);
      target.shieldHp -= absorbed;
      if (target.shieldTime <= 0) {
        target.armorHp = Math.max(0, target.armorHp - absorbed);
      } else {
        target.armorHp = Math.min(target.armorHp, target.shieldHp);
      }
      remaining = finalAmount - absorbed;
      if (hadShield && target.shieldHp <= 0) {
        target.shieldTime = 0;
        target.armorHp = 0;
        this.spawnSparks(target.x, target.y + 1.2, target.z, 0x24e5ff, 10);
        if (target.isPlayer || attackerId === 'player') {
          this.audio.play('shield_break');
        }
      }
    }

    target.hp = Math.max(0, target.hp - remaining);
    if (target.isPlayer && finalAmount > 0.25 && attackerId !== 'storm') {
      this.damageFlash = Math.min(1, Math.max(this.damageFlash, 0.55 + Math.min(0.45, finalAmount / 45)));
      this.cameraShake = Math.max(this.cameraShake, 0.14);
      const attacker = this.combatants.find((c) => c.id === attackerId);
      if (attacker && attacker.id !== 'player') {
        const dx = attacker.x - target.x;
        const dz = attacker.z - target.z;
        const worldAng = Math.atan2(-dx, -dz);
        const relAng = worldAng - this.cameraYaw;
        this.emit('directionalDamage', { angleRad: relAng, amount: finalAmount });
        const dmgSource = sourceLabel ? `${attacker.name} (${sourceLabel})` : attacker.name;
        this.incomingDamageMap.set(dmgSource, (this.incomingDamageMap.get(dmgSource) ?? 0) + finalAmount);
        if (armorEnch === 'thorns' && attacker.alive && sourceLabel !== 'Thorns') {
          this.applyDamage(attacker, Math.max(2, finalAmount * 0.22), 'player', true, false, 'Thorns');
        }
        if (armorEnch === 'cryo_ward' && attacker.alive) {
          attacker.slowTimer = Math.max(attacker.slowTimer, 2.0);
        }
      }
    } else if (target.isPlayer && attackerId === 'storm' && finalAmount > 0.1) {
      const dmgSource = sourceLabel || 'Energy Storm';
      this.incomingDamageMap.set(dmgSource, (this.incomingDamageMap.get(dmgSource) ?? 0) + finalAmount);
    }

    if (attackerId !== 'storm') {
      target.lastDamagerId = attackerId;
      target.lastDamageSource = sourceLabel;
      target.lastHitWasHeadshot = isCrit;
      const attacker = this.combatants.find((c) => c.id === attackerId);
      if (attacker) {
        attacker.damageDealt += finalAmount;
        if (attacker.isPlayer && !target.isPlayer) {
          this.playerHitBotTime.set(target.id, this.matchTime);
          if (target.id === this.bossId && this.roomConfig.mode === 'boss_raid') {
            this.raidDamageDealt += finalAmount;
          }
        }
      }
    }

    if (isDirectPlayerHit) {
      if (weaponEnch === 'flame' && target.alive) {
        target.burnTimer = 3.0;
        target.burnDps = 6.0;
        target.burnAttackerId = 'player';
        this.spawnSparks(target.x, target.y + 1.1, target.z, 0xff5a14, 4);
      } else if (weaponEnch === 'frost' && target.alive) {
        target.slowTimer = Math.max(target.slowTimer, 2.2);
        this.spawnSparks(target.x, target.y + 1.1, target.z, 0x38bdf8, 4);
      } else if (weaponEnch === 'lifesteal' && this.player.alive && this.player.hp < this.player.maxHp) {
        const healAmt = Math.max(1, Math.round(finalAmount * 0.18));
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + healAmt);
      } else if (weaponEnch === 'lightning' && Math.random() < 0.35) {
        let chainTarget: Combatant | null = null;
        let chainDist = 11.0;
        for (const other of this.combatants) {
          if (!other.alive || other.id === target.id || other.id === 'player') continue;
          if (this.player.team !== 'solo' && other.team === this.player.team) continue;
          const d = Math.hypot(other.x - target.x, other.z - target.z);
          if (d < chainDist) {
            chainDist = d;
            chainTarget = other;
          }
        }
        if (chainTarget) {
          const p0 = new THREE.Vector3(target.x, target.y + 1.15, target.z);
          const p1 = new THREE.Vector3(chainTarget.x, chainTarget.y + 1.15, chainTarget.z);
          const dist = p0.distanceTo(p1);
          const bGeom = new THREE.CylinderGeometry(0.06, 0.06, dist, 6);
          bGeom.rotateX(Math.PI / 2);
          const bMat = new THREE.MeshBasicMaterial({ color: 0x24e5ff, transparent: true, opacity: 0.92 });
          const bMesh = new THREE.Mesh(bGeom, bMat);
          bMesh.position.copy(p0).lerp(p1, 0.5);
          bMesh.lookAt(p1);
          this.scene.add(bMesh);
          this.beams.push({ life: 0.22, maxLife: 0.22, mesh: bMesh, mat: bMat });
          this.applyDamage(chainTarget, 16, 'player', true, false, 'Chain Lightning');
        }
      }
    }

    const willElim = target.hp <= 0;

    if (showHitFeedback) {
      target.hitFlash = 0.14;
      if (target.billboard) target.billboard.update(target.hp / target.maxHp);
      if (attackerId === 'player') {
        const wDef = getWeaponById(this.player.activeWeapon);
        const rarity = hitAudioMeta?.rarity ?? wDef.rarity;
        const evoLevel = hitAudioMeta?.evoLevel ?? (wDef.isEvo ? getEvoGunLevel(save, wDef.id) : 0);
        this.audio.playWeaponHit({ crit: isCrit, rarity, evoLevel, elim: willElim });
        this.registerPlayerComboHit();
        this.recentPlayerDamageEvents.push({ ts: this.matchTime, amount: finalAmount });
        this.emit('hitmarker', { crit: isCrit, elim: willElim });
        this.emitWorldPopup(
          target.x + (Math.random() - 0.5) * 0.3,
          target.y + 2.15,
          target.z,
          isCrit ? `💥 ${Math.round(finalAmount)}!` : `${Math.round(finalAmount)}`,
          isCrit || finalAmount >= 28 ? 'crit' : 'dmg',
        );
      }
    } else if (target.billboard) {
      target.billboard.update(target.hp / target.maxHp);
    }

    if (willElim) {
      this.eliminateCombatant(target, attackerId, sourceLabel, isCrit);
    }
    return willElim;
  }

  private eliminateCombatant(
    target: Combatant,
    attackerId: string,
    sourceLabel?: string,
    isHeadshot = false,
  ): void {
    if (!target.alive) return;
    target.alive = false;
    target.rig.root.visible = false;
    if (this.roomConfig.mode === 'koth' || this.roomConfig.mode === 'escalation' || target.isDummy) {
      target.respawnTimer = target.isDummy ? 2.0 : target.isPlayer ? 2.4 : 3.0;
    }
    this.spawnSparks(target.x, target.y + 1.1, target.z, target.primaryColor, 14);
    if (!target.isDummy) {
      this.spawnHealPack(target.x, target.y, target.z);
      this.spawnArmorPlate(target.x + 0.55, target.y, target.z + 0.35);
    }

    const meleeOnly = this.isMeleeOnlyMap();
    const creditId = attackerId === 'storm' && target.lastDamagerId ? target.lastDamagerId : attackerId;
    const killer = this.combatants.find((c) => c.id === creditId);
    const killerWeaponUsedId = meleeOnly ? (killer?.meleeWeaponId ?? 'cyber_katana') : killer?.activeWeapon;
    const targetWeaponHeldId = target.activeWeapon;
    const usedLabel =
      sourceLabel ??
      target.lastDamageSource ??
      (killer
        ? meleeOnly
          ? getMeleeWeaponById(killer.meleeWeaponId ?? 'cyber_katana').name
          : getWeaponById(killer.activeWeapon).shortName
        : 'ARENA');
    const hsTag = isHeadshot || target.lastHitWasHeadshot ? ' · 🎯HS' : '';

    // Check if player was eliminated while holding/using an Evo/Apex progression weapon (Lv. 1–7)
    if (target.isPlayer && !meleeOnly) {
      const targetWDef = getWeaponById(targetWeaponHeldId);
      if (targetWDef.isEvo || targetWDef.rarity === 'Evo') {
        const deathEvoLv = getEvoGunLevel(this.getSave(), targetWDef.id);
        this.spawnEvoDeathEffect(target.x, target.y, target.z, targetWDef, deathEvoLv);
        this.playerEvoDeathCamTimer = 0.95;
        this.triggerImpactEffect(0.32, 0.72, 'vortex');
      }
    }

    // Check assist credit if player damaged target within 6s but someone else finished them
    if (!target.isPlayer && killer && !killer.isPlayer) {
      const lastHitT = this.playerHitBotTime.get(target.id);
      if (lastHitT !== undefined && this.matchTime - lastHitT <= 6.0) {
        this.assists += 1;
        this.playerHitBotTime.delete(target.id);
        this.emit('killFeed', `🤝 ASSIST ON ${target.name}!`);
      }
    }

    if (killer && killer.id !== target.id) {
      killer.elims += 1;
      if (killer.isPlayer) {
        this.audio.play('elim');
        this.cameraShake = Math.max(this.cameraShake, 0.32);
        this.registerPlayerComboHit(3);
        this.refillAmmoFromPickup(1, true);
        if (!target.isDummy && killerWeaponUsedId) {
          this.weaponElims[killerWeaponUsedId] = (this.weaponElims[killerWeaponUsedId] ?? 0) + 1;
        }
        this.killStreak += 1;
        if (this.killStreak > this.peakKillStreak) {
          this.peakKillStreak = this.killStreak;
        }
        this.lastElimTime = this.matchTime;
        if (this.killStreak === 2) {
          this.stamina = Math.min(this.maxStamina, this.stamina + 25);
          this.exhausted = false;
        } else if (this.killStreak === 3) {
          this.player.shieldHp = Math.min(this.player.shieldMaxHp + 35, this.player.shieldHp + 35);
          this.player.armorHp = Math.min(this.player.shieldMaxHp + 35, Math.max(this.player.armorHp, this.player.shieldHp));
        } else if (this.killStreak === 5) {
          this.player.dashCd = Math.max(0, this.player.dashCd - 3.0);
          this.player.gravityCd = Math.max(0, this.player.gravityCd - 3.0);
          this.player.pulseCd = Math.max(0, this.player.pulseCd - 3.0);
          this.player.shieldCd = Math.max(0, this.player.shieldCd - 3.0);
          this.player.beamCd = Math.max(0, this.player.beamCd - 3.0);
          for (const abKey of Object.keys(this.player.abilityCds)) {
            this.player.abilityCds[abKey] = Math.max(0, this.player.abilityCds[abKey] - 3.0);
          }
          for (const spKey of Object.keys(this.spellCds) as SpellId[]) {
            this.spellCds[spKey] = Math.max(0, this.spellCds[spKey] - 3.0);
          }
        }
        const streakLabel =
          this.killStreak >= 5
            ? 'RAMPAGE!'
            : this.killStreak === 4
              ? 'MEGA ELIM!'
              : this.killStreak === 3
                ? 'TRIPLE ELIM!'
                : this.killStreak === 2
                  ? 'DOUBLE ELIM!'
                  : 'ELIMINATED!';
        this.emitWorldPopup(target.x, target.y + 2.5, target.z, streakLabel, 'crit');

        if (this.killStreak >= 2) {
          const streakSub =
            this.killStreak >= 5
              ? '🔥 RAPID COOLDOWNS (-3s CD & +15% RPM)'
              : this.killStreak >= 3
                ? '🛡️ SHIELD OVERCHARGE (+35 SHD & +28% RELOAD)'
                : '⚡ SPEED SURGE (+15% SPD & +25 STAMINA)';
          const streakColor = this.killStreak >= 5 ? '#ff3b9a' : this.killStreak >= 3 ? '#ffd62e' : '#24e5ff';
          this.emit('streakBanner', { title: streakLabel, sub: streakSub, color: streakColor });
        }
        this.audio.announce(
          this.killStreak >= 5
            ? 'rampage'
            : this.killStreak === 4
              ? 'mega_kill'
              : this.killStreak === 3
                ? 'triple_kill'
                : this.killStreak === 2
                  ? 'double_kill'
                  : 'elim',
        );

        if (this.roomConfig.mode === 'escalation' && !meleeOnly) {
          this.escalationTier += 1;
          if (this.escalationTier < this.escalationLadder.length) {
            const nextW = this.escalationLadder[this.escalationTier];
            this.activeWeapon = nextW;
            this.player.activeWeapon = nextW;
            this.reloading = false;
            const wDef = getWeaponById(nextW);
            this.weaponAmmo[nextW] = { mag: wDef.magSize, reserve: wDef.reserveMax };
            const save = this.getSave();
            const nextEvoLv = getEvoGunLevel(save, nextW);
            buildHeldWeaponMesh(
              this.player.rig.handAttachmentGroup,
              nextW,
              getWeaponSkinById(save.equippedWeaponSkin),
              save.equippedWeaponEnchant ?? 'none',
              nextEvoLv,
              true,
              save.equippedCharm ?? 'none',
            );
            if (this.fpsViewmodel) {
              updateFirstPersonViewmodelAppearance(
                this.fpsViewmodel,
                getWeaponSkinById(save.equippedWeaponSkin),
                save.customization,
                nextW,
                save.equippedWeaponEnchant ?? 'none',
                nextEvoLv,
                undefined,
                save.equippedCharm ?? 'none',
              );
            }
            this.emit('killFeed', `🔫 ESCALATION TIER ${this.escalationTier + 1}: ${wDef.name.toUpperCase()}!`);
          }
        }
      } else if (!target.isDummy && !meleeOnly) {
        killer.grenades = Math.min(3, killer.grenades + 1);
      }

      // Drop Special Exclusive Owner Bounty: ONLY the specific opponent who eliminates the Owner receives the reward!
      if (this.dropSpecialEnabled && target.isPlayer && killer.id !== target.id) {
        killer.wonDropSpecial = true;
        this.dropSpecialWinnerName = killer.name;
        this.emit('broadcast', {
          kind: 'god',
          title: '🎁 DROP SPECIAL CLAIMED!',
          message: `${killer.name} ELIMINATED THE OWNER & WON ADMIN SLAYER +300 COINS +35 GEMS +1 TICKET +35 RP!`,
        });
        this.emit('killFeed', `🎁 ${killer.name} CLAIMED OWNER DROP SPECIAL REWARD!`);
      }

      if (killer.isPlayer && target.isAdminBot) {
        this.emit('adminBossEliminated', target.name);
      }

      const killerWDef = !meleeOnly && killer.isPlayer && killerWeaponUsedId ? getWeaponById(killerWeaponUsedId) : null;
      const isEvoWeaponSource = Boolean(
        killerWDef &&
          (killerWDef.isEvo || killerWDef.rarity === 'Evo') &&
          (usedLabel === killerWDef.shortName || usedLabel === 'Burn' || usedLabel === 'Chain Lightning'),
      );
      if (killer.isPlayer && isEvoWeaponSource && killerWDef) {
        const evoLv = getEvoGunLevel(this.getSave(), killerWDef.id);
        this.spawnEvoKillEffect(target.x, target.y, target.z, killerWDef, evoLv);
        if (evoLv >= 7) {
          this.triggerImpactEffect(0.22, 0.55, 'vortex');
          this.emit('killFeed', `⚡🌟 [APEX EVO LV.7] ${killer.name} OBLITERATED ${target.name} [${usedLabel}${hsTag}]`);
          if (this.killStreak < 2) {
            this.emit('streakBanner', {
              title: `⚡ APEX EVO ELIMINATION!`,
              sub: `${killerWDef.name.toUpperCase()} LV.7 · ${target.name.toUpperCase()}`,
              color: '#24e5ff',
            });
          }
        } else {
          this.emit('killFeed', `⚡ [EVO LV.${evoLv}] ${killer.name} ⚡ ${target.name} [${usedLabel}${hsTag}]`);
        }
      } else {
        this.emit('killFeed', `${killer.name} ⚡ ${target.name} [${usedLabel}${hsTag}]`);
      }
    } else {
      this.emit('killFeed', `${target.name} fell to the Arena`);
    }

    if (this.roomConfig.mode === 'bounty' && target.id === this.bountyTargetId) {
      if (killer?.isPlayer) {
        const bountyGems = this.doubleRewards ? BOUNTY_GEM_REWARD * 2 : BOUNTY_GEM_REWARD;
        this.bountyElims += 1;
        this.bountyGemsEarned += bountyGems;
        this.emit('bountyEliminated', { targetName: target.name, gemsEarned: bountyGems });
        this.emitWorldPopup(target.x, target.y + 2.85, target.z, `+${bountyGems} GEMS BOUNTY!`, 'crit');
        this.emit('streakBanner', {
          title: `🎯 +${bountyGems} GEMS BOUNTY!`,
          sub: `TARGET ${target.name.toUpperCase()} ELIMINATED!`,
          color: '#ffd62e',
        });
        this.emit('killFeed', `💎 BOUNTY CLAIMED! +${bountyGems} GEMS FOR ${target.name.toUpperCase()}!`);
      }
      this.bountyTargetId = null;
      this.assignNextBountyTarget(true);
    }
  }

  private emitWorldPopup(
    wx: number,
    wy: number,
    wz: number,
    text: string,
    kind: 'dmg' | 'crit' | 'heal' | 'vortex',
  ): void {
    const v = this._tmpV1.set(wx, wy, wz).project(this.camera);
    if (v.z > 1) return;
    const sx = ((v.x + 1) * 0.5) * (this.canvas.clientWidth || window.innerWidth);
    const sy = ((-v.y + 1) * 0.5) * (this.canvas.clientHeight || window.innerHeight);
    this.emit('damagePopup', { x: sx, y: sy, text, kind });
  }

  private finishMatch(placement: number, teamWon?: boolean): void {
    if (this.screen !== 'playing' || !this.matchActive || this.matchTime < 0.4 || this.matchStartCount < 2) {
      return;
    }
    this.matchActive = false;
    this.towerPortalActive = false;
    this.towerPortalAutoTimer = 0;
    this.towerTeleportTransitionTimer = 0;
    this.arena?.setAscendPortalActive(false);
    this.killCamTimer = 0;
    this.killCamInfo = null;
    this.victorySlowMoTimer = 0;
    if (this.bountyMarkerGroup) this.bountyMarkerGroup.visible = false;
    if (this.pointerLocked) {
      document.exitPointerLock?.();
    }
    this.screen = 'gameover';
    this.fpsViewmodel.root.visible = false;
    this.fpsShieldBubble.visible = false;
    this.mouseDown = false;
    this.adsZoom = false;
    this.mobileFireActive = false;
    this.keys.clear();
    this.updateTouchControls();

    const isTraining = this.roomConfig.mode === 'training';
    const victory = !isTraining && placement === 1;
    if (victory) {
      this.audio.play('victory');
      if (this.roomConfig.mode !== 'tournament') {
        this.audio.announce('victory');
      }
    }

    const save = this.getSave();
    const clanBonus = getClanUpgradeBonuses(save);
    const eventMult = this.doubleRewards ? 2.0 : 1.0;

    const elims = this.player.elims;
    const damageDealt = Math.round(this.player.damageDealt);
    const placementCoins = isTraining ? 0 : placement === 1 ? 160 : placement <= 3 ? 95 : placement <= 6 ? 60 : 35;
    const comboCoins = isTraining ? 0 : Math.min(50, Math.floor(this.bestCombo / 3) * 5);
    const assistCoins = isTraining ? 0 : this.assists * 10;
    let baseCoins = isTraining ? 0 : placementCoins + elims * 25 + comboCoins + assistCoins;
    let baseGems = isTraining ? 0 : (victory ? 18 : placement <= 3 ? 10 : placement <= 6 ? 6 : 3) + elims * 2;
    let evoCoresEarned = isTraining ? 0 : Math.round(((victory ? 12 : placement <= 3 ? 8 : 5) + Math.min(8, elims)) * eventMult);

    let bossDefeated = false;
    let raidLootLabel: string | undefined;
    let towerCleared = false;
    let towerBestFloor: number | undefined;

    if (this.roomConfig.mode === 'boss_raid') {
      bossDefeated = victory;
      const raidRoll = rollBossRaidLoot(this.raidDamageDealt, bossDefeated);
      baseCoins += raidRoll.coins;
      baseGems += raidRoll.gems;
      evoCoresEarned += raidRoll.evoCores;
      raidLootLabel = raidRoll.label;
      if (raidRoll.charmId) {
        if (!save.unlockedCharms) save.unlockedCharms = ['none'];
        if (!save.unlockedCharms.includes(raidRoll.charmId)) {
          save.unlockedCharms.push(raidRoll.charmId);
          save.equippedCharm = raidRoll.charmId;
        } else {
          baseCoins += 150;
          raidLootLabel += ' (+150 DUPE COINS)';
        }
      }
      if (raidRoll.weaponSkinId) {
        if (!save.unlockedWeaponSkins.includes(raidRoll.weaponSkinId)) {
          save.unlockedWeaponSkins.push(raidRoll.weaponSkinId);
          save.equippedWeaponSkin = raidRoll.weaponSkinId;
        } else {
          baseGems += 12;
        }
      }
      if (raidRoll.skinId) {
        if (!save.unlockedSkins.includes(raidRoll.skinId)) {
          save.unlockedSkins.push(raidRoll.skinId);
          save.equippedSkin = raidRoll.skinId;
        } else {
          baseCoins += 180;
        }
      }
    } else if (this.roomConfig.mode === 'apex_spire') {
      towerCleared = this.towerFloorsClearedThisRun > 0 || victory;
      const highestReached = this.towerFloorsClearedThisRun > 0 ? Math.max(1, this.towerFloor - 1) : 1;
      if (towerCleared) {
        save.bestTowerFloor = Math.max(save.bestTowerFloor ?? 1, highestReached);
      }
      towerBestFloor = save.bestTowerFloor ?? 1;
    }

    const coinsEarned = Math.round(baseCoins * clanBonus.coinGemsMult * eventMult);
    const gemsEarned = Math.round(baseGems * clanBonus.coinGemsMult * eventMult);
    if (evoCoresEarned > 0) {
      save.evoCores = (save.evoCores ?? 0) + evoCoresEarned;
    }

    const placementXp = isTraining ? 0 : placement === 1 ? 85 : placement <= 3 ? 60 : placement <= 6 ? 45 : 30;
    const seasonXpEarned = isTraining ? 0 : placementXp + elims * 15 + Math.min(40, Math.floor(this.matchTime / 5) * 4);

    const rpPlacementBonus = isTraining ? 0 : placement === 1 ? 45 : placement <= 3 ? 24 : placement <= 6 ? 10 : -14;
    const rpElimBonus = isTraining ? 0 : elims * 7;
    const rpComboBonus = isTraining ? 0 : Math.min(18, Math.floor(this.bestCombo / 3) * 3);
    const mmrDelta = isTraining ? 0 : Math.max(-18, rpPlacementBonus + rpElimBonus + rpComboBonus);

    const oldMmr = save.mmr;
    const newMmr = oldMmr >= 500 ? Math.max(500, oldMmr + mmrDelta) : Math.max(0, oldMmr + mmrDelta);
    const oldRankLabel = getRankLabel(oldMmr);
    const rankLabel = getRankLabel(newMmr);
    const rankedUp = !isTraining && oldRankLabel !== rankLabel && newMmr > oldMmr;

    if (rankedUp) {
      this.audio.play('rank_up');
    }
    if (victory || rankedUp || (!isTraining && newMmr >= 1500)) {
      this.triggerCelebrationFireworks();
    }

    let highlightTag = isTraining ? '🎯 FIRING RANGE' : 'ARENA CONTENDER';
    if (!isTraining) {
      if (this.roomConfig.mode === 'bounty' && this.bountyElims >= 2) highlightTag = '🎯 MASTER BOUNTY HUNTER';
      else if (victory && elims >= 5) highlightTag = '👑 UNSTOPPABLE VICTOR';
      else if (victory) highlightTag = '🏆 ARENA CHAMPION';
      else if (this.peakKillStreak >= 3) highlightTag = '⚡ TRIPLE STREAK';
      else if (this.supplyDropsOpened >= 1) highlightTag = '📦 DROP HUNTER';
      else if (this.bestCombo >= 6) highlightTag = '🔥 COMBO MASTER';
      else if (damageDealt >= 400) highlightTag = '💥 HEAVY ARTILLERY';
      else if (this.barriersShattered >= 2) highlightTag = '🧱 COVER BREAKER';
    }

    const accuracyPct = this.shotsFired > 0 ? Math.min(100, Math.round((this.shotsHit / this.shotsFired) * 100)) : 0;
    const damageRecap = Array.from(this.incomingDamageMap.entries())
      .map(([source, amount]) => ({ source, amount: Math.round(amount) }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);

    const summary: MatchSummary = {
      placement,
      totalPlayers: Math.max(this.matchStartCount, this.combatants.length),
      elims,
      assists: this.assists,
      platesUsed: this.platesUsedCount,
      damageDealt,
      bestCombo: this.bestCombo,
      survivalTimeSec: Math.round(this.matchTime),
      supplyDropsOpened: this.supplyDropsOpened,
      barriersShattered: this.barriersShattered,
      peakKillStreak: this.peakKillStreak,
      accuracyPct,
      headshots: this.headshots,
      shotsFired: this.shotsFired,
      shotsHit: this.shotsHit,
      distanceTraveled: Math.round(this.distanceTraveled),
      abilitiesUsed: this.abilitiesUsed,
      weaponElims: { ...this.weaponElims },
      damageRecap,
      dropSpecialWinner: this.dropSpecialWinnerName,
      highlightTag,
      coinsEarned,
      gemsEarned,
      bountyElims: this.bountyElims,
      bountyGemsEarned: this.bountyGemsEarned,
      seasonXpEarned,
      mmrDelta,
      rpPlacementBonus,
      rpElimBonus,
      rpComboBonus,
      oldMmr,
      newMmr,
      oldRankLabel,
      rankLabel,
      rankedUp,
      victory,
      mode: this.roomConfig.mode,
      mapId: this.roomConfig.mapId,
      teamWon,
      bossDefeated: this.roomConfig.mode === 'boss_raid' ? bossDefeated : undefined,
      raidDamageDealt: this.roomConfig.mode === 'boss_raid' ? Math.round(this.raidDamageDealt) : undefined,
      raidLootLabel,
      towerFloor: this.roomConfig.mode === 'apex_spire' ? this.towerFloor : undefined,
      towerBestFloor,
      towerCleared: this.roomConfig.mode === 'apex_spire' ? towerCleared : undefined,
      botStats: isTraining
        ? []
        : this.combatants
            .filter((c) => !c.isPlayer && !c.isBoss && !c.isDummy)
            .map((c) => ({
              name: c.name,
              elims: c.elims,
              won: !victory && c.alive,
              died: !c.alive,
              weapon: c.activeWeapon,
              wonDropSpecial: Boolean(c.wonDropSpecial),
            })),
    };

    this.onSaveMatchResult(summary);
    this.emitHud();
    this.emit('stateChange', 'gameover');
    this.emit('matchEnd', summary);
  }

  private updateCamera(dt: number): void {
    if (!this.player) return;

    if (this.victorySlowMoTimer > 0 || (this.screen === 'gameover' && this.player.alive)) {
      this.fpsViewmodel.root.visible = false;
      this.player.rig.root.visible = true;
      animateCombatant(this.player, dt);
      const orbitAng = this.cameraYaw + (this.matchTime * 0.9);
      const dist = 3.8;
      const camX = this.player.x + Math.sin(orbitAng) * dist;
      const camZ = this.player.z + Math.cos(orbitAng) * dist;
      this.camera.position.set(camX, this.player.y + 1.9, camZ);
      this.camera.lookAt(this.player.x, this.player.y + 1.15, this.player.z);
      return;
    }

    if (this.screen === 'playing') {
      if (this.playerEvoDeathCamTimer > 0) {
        this.playerEvoDeathCamTimer = Math.max(0, this.playerEvoDeathCamTimer - dt);
      }

      // Frame player's inward-collapsing singularity Death Effect before panning to killer (or during respawn)
      if (!this.player.alive && (this.playerEvoDeathCamTimer > 0 || (this.killCamTimer <= 0 && this.player.respawnTimer > 0))) {
        this.fpsViewmodel.root.visible = false;
        this.player.rig.root.visible = false;
        const camAng = this.cameraYaw + (0.95 - this.playerEvoDeathCamTimer) * 0.45;
        const dist = 4.3;
        const camX = this.player.x + Math.sin(camAng) * dist;
        const camZ = this.player.z + Math.cos(camAng) * dist;
        this.camera.position.set(camX, this.player.y + 2.15, camZ);
        this.camera.lookAt(this.player.x, this.player.y + 1.05, this.player.z);
        return;
      }

      // Spectator / Kill-Cam Orbit on Eliminator
      if (this.killCamTimer > 0 && this.killCamKillerId) {
        const killer = this.combatants.find((c) => c.id === this.killCamKillerId);
        if (killer) {
          this.fpsViewmodel.root.visible = false;
          this.player.rig.root.visible = false;
          const orbitAng = killer.yaw + Math.PI + (2.8 - this.killCamTimer) * 0.45;
          const camX = killer.x + Math.sin(orbitAng) * 3.8;
          const camZ = killer.z + Math.cos(orbitAng) * 3.8;
          this.camera.position.set(camX, killer.y + 2.15, camZ);
          this.camera.lookAt(killer.x, killer.y + 1.15, killer.z);
          return;
        }
      }

      // 3rd-Person Emote Showcase Camera when player performs an Emote mid-match!
      if ((this.player.emoteTimer ?? 0) > 0) {
        this.fpsViewmodel.root.visible = false;
        this.player.rig.root.visible = true;
        const camAng = this.cameraYaw;
        const dist = 3.5;
        const camX = this.player.x - Math.sin(camAng) * dist;
        const camZ = this.player.z - Math.cos(camAng) * dist;
        this.camera.position.set(camX, this.player.y + 1.75, camZ);
        this.camera.lookAt(this.player.x, this.player.y + 1.12, this.player.z);
        return;
      }

      this.fpsViewmodel.root.visible = true;
      this.player.rig.root.visible = false;

      const speed = Math.hypot(this.player.vx, this.player.vz);
      if (speed > 0.6 && this.player.dashTime <= 0) {
        this.fpsViewmodel.bobPhase += dt * speed * 1.15;
      }

      const rollFrac = this.player.dashTime > 0 ? Math.max(0, Math.min(1, this.player.dashTime / DASH_ROLL_DURATION)) : 0;
      const rollArc = Math.sin(rollFrac * Math.PI);
      const targetEyeH =
        this.player.dashTime > 0
          ? 1.68 - rollArc * 0.56
          : this.slideTimer > 0
            ? 1.02
            : this.crouching
              ? 1.18
              : 1.68;
      this.currentEyeHeight += (targetEyeH - this.currentEyeHeight) * (1 - Math.exp(-18 * dt));

      const shakeEnabled = this.getSave().settings?.screenShake !== false;
      const shakeAmt = shakeEnabled ? this.cameraShake : 0;
      const bobY =
        speed > 0.6 && this.slideTimer <= 0 && this.player.dashTime <= 0
          ? Math.sin(this.fpsViewmodel.bobPhase * 2) * (this.isSprinting ? 0.062 : this.crouching ? 0.02 : 0.042)
          : 0;
      const shakeX = (Math.random() - 0.5) * shakeAmt * 0.3;
      const shakeY = (Math.random() - 0.5) * shakeAmt * 0.3;
      const shakePitch = (Math.random() - 0.5) * shakeAmt * 0.036;
      const shakeRoll = (Math.random() - 0.5) * shakeAmt * 0.055;
      const dashRollTilt = rollArc > 0 ? -this.dashRollSideSign * rollArc * 0.16 : 0;

      this.camera.position.set(
        this.player.x + shakeX,
        this.player.y + this.currentEyeHeight + bobY + shakeY,
        this.player.z,
      );
      this.camera.rotation.set(
        this.cameraPitch + shakePitch - rollArc * 0.08,
        this.cameraYaw,
        (this.slideTimer > 0 ? -0.055 : 0) + dashRollTilt + shakeRoll,
        'YXZ',
      );

      const wDef = getWeaponById(this.activeWeapon);
      let targetFov = this.baseFov;
      if (this.adsZoom) {
        targetFov = wDef.zoomFov ?? this.baseFov - 12;
      } else if (this.player.dashTime > 0) {
        targetFov = this.baseFov + 13 * rollArc;
      } else if (this.slideTimer > 0) {
        targetFov = this.baseFov + 8;
      } else if (this.isSprinting) {
        targetFov = this.baseFov + 5.5;
      }
      if (shakeAmt > 0.16 && !this.adsZoom) {
        targetFov += Math.min(4.5, shakeAmt * 5.2);
      }
      if (Math.abs(this.camera.fov - targetFov) > 0.1) {
        this.camera.fov += (targetFov - this.camera.fov) * (1 - Math.exp(-14 * dt));
        this.camera.updateProjectionMatrix();
      }

      const vm = this.fpsViewmodel;
      vm.recoil = Math.max(0, vm.recoil - dt * 9.5);
      vm.flashTimer = Math.max(0, vm.flashTimer - dt);
      vm.abilityPulse = Math.max(0, vm.abilityPulse - dt * 2.8);
      vm.inspectTimer = Math.max(0, vm.inspectTimer - dt);
      vm.meleeSwingTimer = Math.max(0, vm.meleeSwingTimer - dt);
      this.weaponSwapTimer = Math.max(0, this.weaponSwapTimer - dt);
      this.adsBlend += ((this.adsZoom ? 1 : 0) - this.adsBlend) * (1 - Math.exp(-16 * dt));
      vm.swayX *= Math.exp(-12 * dt);
      vm.swayY *= Math.exp(-12 * dt);

      const idleBreath = Math.sin(this.matchTime * 2.5) * 0.0045;
      const sprintMult = this.isSprinting && !this.adsZoom ? 1.35 : 1.0;
      const gunBobX = Math.cos(vm.bobPhase) * (speed > 0.5 ? 0.015 * sprintMult : 0.0022);
      const gunBobY = Math.abs(Math.sin(vm.bobPhase)) * (speed > 0.5 ? 0.018 * sprintMult : 0.0022) + idleBreath;
      const adsX = (vm.isMeleeOnly ? 0.31 : 0.27) + (0.135 - 0.27) * this.adsBlend;
      const adsY = (vm.isMeleeOnly ? -0.21 : -0.24) + (-0.198 - -0.24) * this.adsBlend;
      const sprintTiltZ = this.isSprinting && !this.adsZoom && speed > 1.2 ? (vm.isMeleeOnly ? 0.22 : 0.14) : 0;
      const sprintOffsetY = this.isSprinting && !this.adsZoom && speed > 1.2 ? -0.025 : 0;
      const swapProgress = this.weaponSwapTimer > 0 ? this.weaponSwapTimer / 0.28 : 0;
      const swapDip = Math.sin(swapProgress * Math.PI) * 0.14;

      let inspectRotY = 0;
      let inspectRotZ = 0;
      let inspectOffsetX = 0;
      if (vm.inspectTimer > 0) {
        const p = Math.sin((vm.inspectTimer / 1.5) * Math.PI);
        inspectRotY = p * 0.95;
        inspectRotZ = p * 0.35;
        inspectOffsetX = -p * 0.09;
      }
      const reloadTilt = this.reloading ? -0.48 * Math.sin((this.reloadTimer / Math.max(0.1, this.reloadDuration)) * Math.PI) : 0;

      // Dynamic 3-step 1st-person sword slash arc when swinging melee
      let slashPosX = 0;
      let slashPosY = 0;
      let slashPosZ = 0;
      let slashRotX = 0;
      let slashRotY = 0;
      let slashRotZ = 0;
      if (vm.meleeSwingTimer > 0) {
        const dur = Math.max(0.08, vm.meleeSwingDuration || 0.24);
        const prog = 1 - vm.meleeSwingTimer / dur; // 0 -> 1
        const swingCurve = Math.sin(prog * Math.PI);
        const sweep = prog * 2 - 1; // -1 -> +1
        if (vm.meleeComboStep === 0) {
          slashPosX = -sweep * 0.14 - swingCurve * 0.04;
          slashPosY = -sweep * 0.06 + swingCurve * 0.04;
          slashPosZ = -swingCurve * 0.14;
          slashRotX = -0.62 * swingCurve;
          slashRotY = 0.58 * sweep;
          slashRotZ = 0.56 * swingCurve;
        } else if (vm.meleeComboStep === 1) {
          slashPosX = sweep * 0.14 - swingCurve * 0.03;
          slashPosY = sweep * 0.05 + swingCurve * 0.04;
          slashPosZ = -swingCurve * 0.15;
          slashRotX = -0.58 * swingCurve;
          slashRotY = -0.62 * sweep;
          slashRotZ = -0.62 * swingCurve;
        } else {
          slashPosX = -0.09 * swingCurve;
          slashPosY = 0.11 * Math.sin(prog * Math.PI * 0.7) - 0.12 * prog;
          slashPosZ = -swingCurve * 0.16;
          slashRotX = -0.88 * swingCurve;
          slashRotY = 0.28 * sweep;
          slashRotZ = 0.24 * swingCurve;
        }
      }

      vm.gunGroup.position.set(
        adsX + gunBobX + vm.swayX + inspectOffsetX + slashPosX,
        adsY - gunBobY + vm.swayY - vm.abilityPulse * 0.03 + reloadTilt * 0.12 + sprintOffsetY - swapDip + slashPosY,
        (vm.isMeleeOnly ? -0.56 : -0.44) + (vm.isMeleeOnly ? 0 : vm.recoil * 0.09) + slashPosZ,
      );
      vm.gunGroup.rotation.set(
        (vm.isMeleeOnly ? 0.08 : 0.03) + (vm.isMeleeOnly ? 0 : vm.recoil * 0.15) + vm.abilityPulse * 0.14 + reloadTilt * 0.42 - swapDip * 1.4 + slashRotX,
        (vm.isMeleeOnly ? -0.12 : -0.05) + vm.swayX * 1.4 + inspectRotY + slashRotY,
        (vm.isMeleeOnly ? 0.08 : 0) + vm.abilityPulse * 0.14 + inspectRotZ + sprintTiltZ + slashRotZ,
      );
      vm.muzzleFlash.visible = !vm.isMeleeOnly && vm.flashTimer > 0;
      vm.muzzleFlash.rotation.z += dt * 30;
      animateWeaponViewmodelFx(vm, dt);

      this.fpsShieldBubble.visible = false;
    }

    this.dirLight.position.set(this.player.x + 18, 34, this.player.z + 22);
    this.dirLight.target.position.set(this.player.x, this.player.y, this.player.z);
    this.dirLight.target.updateMatrixWorld();
  }

  private emitHud(): void {
    const alive = this.combatants.filter((c) => c.alive);
    const p = this.player;
    if (!p) return;

    const blueAlive = alive.filter((c) => c.team === 'blue').length;
    const redAlive = alive.filter((c) => c.team === 'red').length;
    const distFromZoneCenter = Math.hypot(p.x - this.zoneCenterX, p.z - this.zoneCenterZ);
    const distanceOutsideZone = Math.max(0, Math.round(distFromZoneCenter - this.zoneRadius));
    const phase = ZONE_PHASES[Math.min(this.phaseIndex, ZONE_PHASES.length - 1)];

    const espTargets: EspTargetInfo[] = [];
    if (this.espEnabled && this.screen === 'playing') {
      const vw = this.canvas.clientWidth || window.innerWidth;
      const vh = this.canvas.clientHeight || window.innerHeight;
      for (const c of alive) {
        if (c.isPlayer) continue;
        if (p.team !== 'solo' && c.team === p.team) continue;
        const hb = this.getCombatantHitbox(c, this._hbOther);
        const headV = this._tmpV1.set(c.x, hb.headTop + 0.08, c.z).project(this.camera);
        const footV = this._tmpV2.set(c.x, hb.bottomY, c.z).project(this.camera);
        const inView = headV.z < 1 && footV.z < 1;
        const sx = ((footV.x + 1) * 0.5) * vw;
        const topY = ((-headV.y + 1) * 0.5) * vh;
        const botY = ((-footV.y + 1) * 0.5) * vh;
        const sh = Math.max(24, Math.min(260, Math.abs(botY - topY)));
        const sw = sh * 0.56;
        espTargets.push({
          id: c.id,
          name: c.name,
          hp: Math.ceil(c.hp),
          maxHp: c.maxHp,
          dist: Math.round(Math.hypot(c.x - p.x, c.z - p.z)),
          team: c.team,
          sx: sx - sw * 0.5,
          sy: topY,
          sw,
          sh,
          inView,
          isBountyTarget: this.roomConfig.mode === 'bounty' && c.id === this.bountyTargetId,
        });
      }
    }

    const equippedAbilities = this.getSave().equippedAbilities ?? ['dash', 'gravity', 'pulse', 'shield', 'beam'];
    const getAbRem = (id: AbilityId): number => {
      if (id === 'dash') return p.dashCd;
      if (id === 'gravity') return p.gravityCd;
      if (id === 'pulse') return p.pulseCd;
      if (id === 'shield') return p.shieldCd;
      if (id === 'beam') return p.beamCd;
      return p.abilityCds[id] ?? 0;
    };
    const slotCooldowns = equippedAbilities.map((id) => ({
      id,
      rem: getAbRem(id),
      max: getAbilityById(id).cooldown * p.cooldownMult,
    }));

    const zoneEnabled = this.isZoneMode();
    const wDef = getWeaponById(this.activeWeapon);
    const ammoSlot = this.weaponAmmo[this.activeWeapon] ?? { mag: wDef.magSize, reserve: wDef.reserveMax };
    const reloadProgress =
      this.reloading && this.reloadDuration > 0
        ? Math.max(0, Math.min(1, 1 - this.reloadTimer / this.reloadDuration))
        : 0;

    const compassDeg = ((Math.round((-this.cameraYaw * 180) / Math.PI) % 360) + 360) % 360;
    const recentDmg = this.recentPlayerDamageEvents.reduce((acc, e) => acc + e.amount, 0);
    const dpsMeter = Math.round(recentDmg / 3.0);
    const streakPerks: string[] = [];
    if (this.killStreak >= 2) streakPerks.push('⚡ +15% SPD');
    if (this.killStreak >= 3) streakPerks.push('🛡️ +35 SHD & RELOAD');
    if (this.killStreak >= 5) streakPerks.push('🔥 RAPID CD +15% RPM');
    const country = getServerCountryById(this.getSave().selectedCountry);

    const save = this.getSave();
    const meleeOnly = this.isMeleeOnlyMap();
    const effectiveMeleeId = this.getEffectivePlayerMeleeId(save);
    const effectiveMeleeDef = getMeleeWeaponById(effectiveMeleeId);
    const unlockedSpells = save.unlockedSpells ?? ['arcane_bolt'];
    const spellCooldowns = SPELLS.map((sp) => ({
      id: sp.id,
      rem: this.spellCds[sp.id] ?? 0,
      max: sp.cooldown * p.cooldownMult,
    }));

    const bountyTarget =
      this.roomConfig.mode === 'bounty' && this.bountyTargetId
        ? alive.find((c) => c.id === this.bountyTargetId) ?? null
        : null;
    const bossEntity =
      this.roomConfig.mode === 'boss_raid' && this.bossId
        ? this.combatants.find((c) => c.id === this.bossId) ?? null
        : null;
    const raidMinionsAlive =
      this.roomConfig.mode === 'boss_raid'
        ? alive.filter((c) => !c.isPlayer && c.id !== this.bossId).length
        : 0;
    const towerRemaining =
      this.roomConfig.mode === 'apex_spire'
        ? alive.filter((c) => !c.isPlayer).length
        : 0;

    const snapshot: HudSnapshot = {
      hp: Math.ceil(p.hp),
      maxHp: p.maxHp,
      shieldHp: Math.ceil(p.shieldHp),
      shieldMaxHp: p.shieldMaxHp,
      armorPlates: this.armorPlates,
      maxArmorPlates: this.maxArmorPlates,
      stamina: Math.round(this.stamina),
      maxStamina: this.maxStamina,
      sprinting: this.isSprinting,
      sliding: this.slideTimer > 0,
      crouching: this.crouching,
      dashRolling: p.dashTime > 0,
      invulnActive: p.invulnTime > 0,
      invulnProgress: p.invulnTime > 0 ? Math.max(0, Math.min(1, p.invulnTime / DASH_ROLL_IFRAMES)) : 0,
      adsActive: this.adsZoom,
      crosshairSpread: this.crosshairSpread,
      exhausted: this.exhausted,
      ammo: ammoSlot.mag,
      magSize: wDef.magSize,
      reserveAmmo: ammoSlot.reserve,
      reloading: this.reloading,
      reloadProgress,
      inspectActive: (this.fpsViewmodel?.inspectTimer ?? 0) > 0,
      activeEmote: (p.emoteTimer ?? 0) > 0 ? (p.emoteId ?? null) : null,
      grenades: this.playerGrenades,
      maxGrenades: this.maxGrenades,
      infiniteGrenades: this.infiniteGrenades,
      zoneEnabled,
      damageFlash: this.damageFlash,
      impactPulse: this.impactPulse,
      impactKind: this.impactKind,
      elims: p.elims,
      assists: this.assists,
      aliveCount: alive.length,
      blueAlive,
      redAlive,
      mode: this.roomConfig.mode,
      mapId: this.roomConfig.mapId,
      meleeOnly,
      equippedMeleeId: effectiveMeleeDef.id,
      equippedMeleeName: effectiveMeleeDef.name,
      meleeCooldown: Math.max(0, this.meleeCd),
      meleeCooldownMax: effectiveMeleeDef.cooldown * p.cooldownMult,
      countdown: this.matchCountdown,
      phaseIndex: this.phaseIndex + 1,
      phaseState: this.phaseState,
      phaseTimer: Math.ceil(Math.max(0, this.phaseTimer)),
      zoneRadius: zoneEnabled ? Math.round(this.zoneRadius) : 0,
      zoneDps: zoneEnabled ? Math.max(8, phase.dps) : 0,
      distanceOutsideZone: zoneEnabled ? distanceOutsideZone : 0,
      overtime: this.overtime,
      outsideZone: zoneEnabled && p.alive && distFromZoneCenter > this.zoneRadius,
      pointerLocked: this.pointerLocked,
      activeWeapon: this.activeWeapon,
      singleGunMatch: this.isSingleGunMatch(),
      comboCount: this.comboCount,
      comboTimer: this.comboTimer,
      comboMaxTimer: this.comboMaxTimer,
      killStreak: this.killStreak,
      streakPerks,
      overchargeTimer: this.overchargeTimer,
      compassDeg,
      fps: this.measuredFps,
      pingMs: country.pingMs,
      dpsMeter,
      godMode: this.godMode,
      aimbotEnabled: this.aimbotEnabled,
      espEnabled: this.espEnabled,
      zeroCooldowns: this.zeroCooldowns,
      rapidFire: this.rapidFire,
      lowGravity: this.lowGravity,
      superSpeed: this.superSpeed,
      oneShotKill: this.oneShotKill,
      botsFrozen: this.botsFrozen,
      zoneSpeedMult: this.zoneSpeedMult,
      dropSpecialEnabled: this.dropSpecialEnabled,
      bigHeadMode: this.bigHeadMode,
      infiniteAmmo: this.infiniteAmmo,
      noRecoil: this.noRecoil,
      instantReload: this.instantReload,
      fireRateMult: this.fireRateMult,
      botFrenzy: this.botFrenzy,
      nightMode: this.nightMode,
      rainbowTrails: this.rainbowTrails,
      fogOfWar: this.fogOfWar,
      doubleRewards: this.doubleRewards,
      zoneFrozen: this.zoneFrozen,
      chaosMode: this.chaosMode,
      autoRegen: this.autoRegen,
      botDifficultyOverride: this.botDifficultyOverride,
      killCam: this.killCamInfo,
      kothScore: Math.round(this.kothScore),
      kothTarget: this.kothTarget,
      kothInHill: this.kothInHill,
      escalationTier: this.escalationTier + 1,
      escalationMaxTier: this.escalationLadder.length,
      tournamentRound: this.roomConfig.mode === 'tournament' ? this.roomConfig.tournamentOpponent?.round : undefined,
      tournamentOpponent: this.roomConfig.mode === 'tournament' ? this.roomConfig.tournamentOpponent?.name : undefined,
      bountyTargetId: bountyTarget ? bountyTarget.id : null,
      bountyTargetName: bountyTarget ? bountyTarget.name : null,
      bountyTargetDist: bountyTarget ? Math.round(Math.hypot(bountyTarget.x - p.x, bountyTarget.z - p.z)) : undefined,
      bountyTargetHp: bountyTarget ? Math.ceil(bountyTarget.hp) : undefined,
      bountyTargetMaxHp: bountyTarget ? bountyTarget.maxHp : undefined,
      bountyElims: this.bountyElims,
      bountyGemsEarned: this.bountyGemsEarned,
      bossRaid: bossEntity
        ? {
            bossName: bossEntity.name,
            phase: this.bossPhase,
            hp: Math.max(0, Math.ceil(bossEntity.hp)),
            maxHp: bossEntity.maxHp,
            shieldHp: Math.max(0, Math.ceil(bossEntity.shieldHp)),
            shieldMaxHp: bossEntity.shieldMaxHp,
            playerDamage: Math.round(this.raidDamageDealt),
            minionsAlive: raidMinionsAlive,
            timeLeft: Math.ceil(Math.max(0, this.bossTimeLeft)),
          }
        : null,
      tower:
        this.roomConfig.mode === 'apex_spire'
          ? {
              floor: this.towerFloor,
              bestFloor: Math.max(save.bestTowerFloor ?? 1, this.towerFloor),
              enemiesRemaining: towerRemaining,
              totalWaveEnemies: Math.max(1, this.towerWaveTotal),
              waveLabel: this.towerFloor % 3 === 0 ? 'WARDEN FLOOR' : 'MONSTER WAVE',
              themeName: this.towerThemeName,
              portalActive: this.towerPortalActive,
              portalCountdown: Math.max(0, Math.ceil(this.towerPortalAutoTimer)),
              teleporting: this.towerTeleportTransitionTimer > 0,
              nextFloor: this.towerFloor + 1,
            }
          : null,
      espTargets,
      equippedAbilities,
      slotCooldowns,
      weaponEnchant: save.equippedWeaponEnchant ?? 'none',
      armorEnchant: save.equippedArmorEnchant ?? 'none',
      unlockedSpells,
      spellCooldowns,
      speedSurgeTimer: this.speedSurgeTimer,
      cooldowns: {
        dash: p.dashCd,
        dashMax: DASH_ROLL_COOLDOWN * p.cooldownMult,
        gravity: p.gravityCd,
        gravityMax: 7.5 * p.cooldownMult,
        pulse: p.pulseCd,
        pulseMax: 6.5 * p.cooldownMult,
        shield: p.shieldCd,
        shieldMax: 10.0 * p.cooldownMult,
        beam: p.beamCd,
        beamMax: 9.0 * p.cooldownMult,
      },
      radar: {
        zoneRadius: zoneEnabled ? this.zoneRadius : 0,
        zoneCenterX: this.zoneCenterX,
        zoneCenterZ: this.zoneCenterZ,
        nextZoneRadius: zoneEnabled ? this.getNextZoneRadius() : 0,
        nextCenterX: !zoneEnabled || this.zoneFinalHold ? this.zoneCenterX : this.nextCenterX,
        nextCenterZ: !zoneEnabled || this.zoneFinalHold ? this.zoneCenterZ : this.nextCenterZ,
        arenaRadius: this.arena ? Math.max(this.arena.boundsHalfX, this.arena.boundsHalfZ) : ARENA_RADIUS,
        player: { x: p.x, z: p.z, yaw: this.cameraYaw },
        allies: alive.filter((c) => !c.isPlayer && c.team === 'blue').map((c) => ({ x: c.x, z: c.z })),
        enemies: alive
          .filter((c) => !c.isPlayer && (p.team === 'solo' || c.team !== p.team))
          .map((c) => ({ x: c.x, z: c.z })),
        heals: this.healPacks.map((h) => ({ x: h.x, z: h.z })),
        vortexes: this.traps.map((t) => ({ x: t.x, z: t.z })),
        supplyDrops: this.supplyDrops.map((sd) => ({ x: sd.x, z: sd.z, landed: sd.fallingTime <= 0 })),
        boostPads: this.arena ? this.arena.boostPads.map((bp) => ({ x: bp.x, z: bp.z })) : [],
        pings: this.gunfirePings.map((gp) => ({
          x: gp.x,
          z: gp.z,
          alpha: Math.max(0, gp.life / gp.maxLife),
          isAlly: gp.isAlly,
        })),
        dropSpecialOwner: this.dropSpecialEnabled && p.alive ? { x: p.x, z: p.z } : null,
        bountyTarget: bountyTarget ? { x: bountyTarget.x, z: bountyTarget.z } : null,
        kothHill: this.roomConfig.mode === 'koth' ? { x: this.kothHillX, z: this.kothHillZ, radius: this.kothHillRadius } : null,
      },
    };
    this.emit('hud', snapshot);
  }

  getGameStateSnapshot(): GameStateSnapshot {
    const save = this.getSave();
    const aliveCount = this.combatants.filter((c) => c.alive).length;
    const p = this.player;
    const meleeOnly = this.isMeleeOnlyMap();
    const equippedMeleeId = this.getEffectivePlayerMeleeId(save);
    const equippedMeleeName = getMeleeWeaponById(equippedMeleeId).name;
    const bountyTarget =
      this.roomConfig.mode === 'bounty' && this.bountyTargetId
        ? this.combatants.find((c) => c.id === this.bountyTargetId && c.alive) ?? null
        : null;
    return {
      screen: this.screen,
      mode: this.roomConfig.mode,
      mapId: this.roomConfig.mapId,
      meleeOnly,
      equippedMeleeId,
      equippedMeleeName,
      meleeCooldown: Math.round(this.meleeCd * 100) / 100,
      score: (p?.elims ?? 0) * 150 + Math.round(p?.damageDealt ?? 0),
      lives: p?.alive ? 1 : 0,
      aliveCount,
      zoneRadius: Math.round(this.zoneRadius * 10) / 10,
      overtime: this.overtime,
      countdown: Math.round(this.matchCountdown * 100) / 100,
      activeWeapon: this.activeWeapon,
      comboCount: this.comboCount,
      coins: save.coins,
      gems: save.gems,
      mmr: save.mmr,
      rankLabel: getRankLabel(save.mmr),
      paused: this.paused,
      pointerLocked: this.pointerLocked,
      godMode: this.godMode,
      aimbotEnabled: this.aimbotEnabled,
      aimbotTargetId: this.aimbotTargetId,
      zonePhase: this.phaseIndex + 1,
      zoneState: this.phaseState,
      zoneCenterX: Math.round(this.zoneCenterX * 100) / 100,
      zoneCenterZ: Math.round(this.zoneCenterZ * 100) / 100,
      espEnabled: this.espEnabled,
      dropSpecialEnabled: this.dropSpecialEnabled,
      bigHeadMode: this.bigHeadMode,
      infiniteAmmo: this.infiniteAmmo,
      infiniteGrenades: this.infiniteGrenades,
      noRecoil: this.noRecoil,
      instantReload: this.instantReload,
      fireRateMult: this.fireRateMult,
      botFrenzy: this.botFrenzy,
      nightMode: this.nightMode,
      rainbowTrails: this.rainbowTrails,
      fogOfWar: this.fogOfWar,
      doubleRewards: this.doubleRewards,
      zoneFrozen: this.zoneFrozen,
      chaosMode: this.chaosMode,
      autoRegen: this.autoRegen,
      botDifficultyOverride: this.botDifficultyOverride,
      armorPlates: this.armorPlates,
      killCamActive: this.killCamTimer > 0,
      lobbyInspectActive: this.lobbyInspectState.active,
      activeEmote: (p?.emoteTimer ?? 0) > 0 ? (p?.emoteId ?? null) : null,
      supplyDropsActive: this.supplyDrops.length,
      tournamentRound: this.roomConfig.mode === 'tournament' ? this.roomConfig.tournamentOpponent?.round : undefined,
      tournamentOpponent: this.roomConfig.mode === 'tournament' ? this.roomConfig.tournamentOpponent?.name : undefined,
      bountyTargetId: bountyTarget ? bountyTarget.id : null,
      bountyTargetName: bountyTarget ? bountyTarget.name : null,
      bountyElims: this.bountyElims,
      bountyGemsEarned: this.bountyGemsEarned,
      towerFloor: this.roomConfig.mode === 'apex_spire' ? this.towerFloor : undefined,
      player: {
        x: Math.round((p?.x ?? 0) * 100) / 100,
        y: Math.round((p?.y ?? 0) * 100) / 100,
        z: Math.round((p?.z ?? 0) * 100) / 100,
        yaw: Math.round(this.cameraYaw * 1000) / 1000,
        pitch: Math.round(this.cameraPitch * 1000) / 1000,
        hp: Math.round(p?.hp ?? 0),
        maxHp: p?.maxHp ?? 100,
        shieldHp: Math.round(p?.shieldHp ?? 0),
        elims: p?.elims ?? 0,
        alive: p?.alive ?? false,
        dashRolling: (p?.dashTime ?? 0) > 0,
        invulnTime: Math.round((p?.invulnTime ?? 0) * 1000) / 1000,
        dashCd: Math.round((p?.dashCd ?? 0) * 100) / 100,
      },
    };
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResizeBound);
    this.renderer.dispose();
  }
}
