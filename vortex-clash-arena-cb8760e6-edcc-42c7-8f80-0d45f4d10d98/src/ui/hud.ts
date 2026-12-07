import type { AudioManager } from '../audio';
import {
  ABILITIES,
  ABILITY_ROLL_TIERS,
  ACCESSORIES,
  ACHIEVEMENTS,
  ARMOR_UPGRADES,
  BADGES,
  BATTLE_PASS_TIERS,
  BOUNTY_GEM_REWARD,
  CLAN_CREATE_COST,
  CLAN_UPGRADES,
  CONTINENTS,
  CRATES,
  CROSSHAIR_COLORS,
  CUSTOM_COLOR_SWATCHES,
  CUSTOM_PRESETS,
  DAILY_STREAK_REWARDS,
  DEFAULT_CAREER_STATS,
  DEFAULT_CLAN_QUESTS,
  DEFAULT_WEAPON_MASTERY,
  EGG_TIERS,
  ENCHANTMENTS,
  EVO_CORE_PACKS,
  HAIR_COLOR_SWATCHES,
  LEVEL_MILESTONES,
  LUCKY_SPIN_COST_GEMS,
  LUCKY_SPIN_PRIZES,
  MAPS,
  MAX_EVO_LEVEL,
  MAX_PLAYER_LEVEL,
  MELEE_SKINS,
  MELEE_WEAPONS,
  OUTFIT_SHOP,
  PETS,
  PET_FUSION_COSTS,
  PET_SKINS,
  PLATE_UPGRADES,
  PLAYER_TITLES,
  RANK_TIERS,
  RARITY_COLORS,
  RIVAL_LEADERBOARD,
  SEASON_NAME,
  SEEDED_CLANS,
  SKIN_TONE_SWATCHES,
  SKINS,
  SPELLS,
  TRAILS,
  WEAPONS,
  WEAPON_CHARMS,
  WEAPON_SKINS,
  addPlayerXp,
  canMatchPlayersByLevel,
  getAbilityById,
  getAccessoryById,
  getAchievementProgress,
  getBadgeById,
  getBattlePassProgress,
  getBossRaidSchedule,
  getCharmById,
  getClanUpgradeBonuses,
  getCountriesByContinent,
  getEffectiveArmorStats,
  getEffectiveWeaponSkinForWeapon,
  getEggById,
  getEggPetDropTable,
  getEnchantmentById,
  getEvoGunLevel,
  getEvoGunStats,
  getEvoSkinLevel,
  getEvoSkinTierSummary,
  getEvoUpgradeCost,
  getItemRarityRank,
  getMapById,
  getMeleeSkinById,
  getMeleeWeaponById,
  getPetById,
  getPetSkinById,
  getPetVariantRank,
  getPlayerLevelInfo,
  getRankBotTitle,
  getRankLabel,
  getRankProgress,
  getServerCountryById,
  getSkinById,
  getSpellById,
  getTitleById,
  getTodayDateKey,
  getTrailById,
  getWeaponById,
  getWeaponSkinById,
  isBotName,
  isGiftBlockedRarity,
  makeArcadeTag,
  rollAbility,
  rollEggPet,
  rollPetVariant,
  rollRarityFromOdds,
  sanitizeNickname,
  syncLevelMilestoneBadges,
} from '../data/catalog';
import type { GameEngine } from '../game/engine';
import {
  type AdminGrantItemType,
  type AdminGrantPackCategory,
  type AdminRemovableCategory,
  adjustProfileStatsAdmin,
  applyOwnerPackToSave,
  appointAdmin,
  banPlayer,
  changeAccountPin,
  changeArcadeUsername,
  createArcadeAccount,
  deliverPendingMailToSave,
  exportSignedBackup,
  getAntiCheatStatus,
  getAppointedAdmins,
  getBannedPlayers,
  getBotProfiles,
  getGlobalLeaderboard,
  getLocalLeaderboard,
  getProfileSaveAdmin,
  getRemainingUsernameChanges,
  getSessionKickedPlayers,
  getTowerLeaderboard,
  giftAllProfilesAdmin,
  grantEvoCoresAdmin,
  grantPackToPlayerAdmin,
  grantProfileItemAdmin,
  grantSingleItemAdmin,
  importSignedBackup,
  isAppointedAdmin,
  isPermanentOwner,
  isPlayerBanned,
  isPlayerKickedForSession,
  kickPlayerForSession,
  listSavedProfiles,
  maxEvoLevelsAdmin,
  regenerateRecoveryCode,
  removeAdmin,
  removeProfileItemAdmin,
  resetBotProfiles,
  resetPinWithRecoveryCode,
  sendMailToPlayer,
  signInArcadeAccount,
  unbanPlayer,
  unkickPlayerForSession,
  updateProfileStatsAdmin,
} from '../platform';
import type {
  AbilityDef,
  AbilityId,
  AbilityRollTierDef,
  AccessoryId,
  ArmorEnchantmentId,
  BattlePassTierDef,
  BodyStyle,
  BotDifficulty,
  ClanRecord,
  ColorblindMode,
  ContinentId,
  CrosshairStyle,
  EggTierDef,
  EmoteId,
  EspTargetInfo,
  GameMode,
  GraphicsQuality,
  HairHelmetId,
  HudSnapshot,
  LoadoutPreset,
  MailMessage,
  MatchSummary,
  MobileControlsMode,
  OutfitType,
  PantsType,
  PetDef,
  PetVariant,
  SaveData,
  ScreenState,
  ShoeType,
  SpellId,
  TournamentBracketState,
  TournamentContender,
  TournamentMatch,
  TournamentRewardSummary,
  WeaponEnchantmentId,
  WeaponId,
} from '../types';
import { CharacterPreview3D, type PreviewOverrides } from './preview3d';
import {
  renderAccessorySvg,
  renderArmorSvg,
  renderBadgeSvg,
  renderCrateSvg,
  renderMeleeSvg,
  renderRankBadgeSvg,
  renderBodyStyleSvg,
  renderEggSvg,
  renderEnchantmentSvg,
  renderGemSvg,
  renderHairSvg,
  renderOutfitSvg,
  renderPantsSvg,
  renderPetSvg,
  renderRewardSvg,
  renderSkinSvg,
  renderSpellSvg,
  renderTrailSvg,
  renderWeaponSvg,
} from './thumbnails';

type ShopTab =
  | 'eggs'
  | 'spin'
  | 'armor'
  | 'enchants'
  | 'spells'
  | 'abilities'
  | 'guns'
  | 'crates'
  | 'melee'
  | 'pets'
  | 'petskins'
  | 'skins'
  | 'clothes'
  | 'weapons'
  | 'charms'
  | 'accessories'
  | 'trails';
type LbSort = 'kills' | 'mmr' | 'wins';
type LbScope = 'global' | 'local';
type ClanTab = 'overview' | 'rankings' | 'create';
type AuthTab = 'manage' | 'signin' | 'create';
type BadgesTab = 'ranks' | 'achievements' | 'badges';
type CareerTab = 'stats' | 'mastery' | 'titles' | 'history';

const OWNER_PIN = '280613';

export class HudController {
  private engine: GameEngine;
  private audio: AudioManager;
  private getSave: () => SaveData;
  private setSave: (s: SaveData) => void;
  private saveNow: (syncImmediate?: boolean) => void;

  private currentScreen: ScreenState = 'title';
  private shopTab: ShopTab = 'eggs';
  private lbSort: LbSort = 'mmr';
  private lbScope: LbScope = 'global';
  private clanTab: ClanTab = 'overview';
  private authTab: AuthTab = 'manage';
  private badgesTab: BadgesTab = 'ranks';
  private careerTab: CareerTab = 'stats';
  private shopReturnTarget: 'title' | 'result' | 'playing' = 'title';
  private settingsReturnTarget: 'title' | 'pause' | 'playing' = 'title';
  private badgesReturnTarget: 'title' | 'profile' = 'title';
  private eggRolling = false;
  private wheelSpinning = false;
  private wheelRotationDeg = 0;
  private spinWheelRaf = 0;
  private pendingSpinEgg = false;
  private lastSpinBanner = '';
  private selectedEntryGender: BodyStyle = 'male';
  private selectedCreateGender: BodyStyle = 'male';
  private selectedGiftType: 'coins' | 'gems' | 'ticket' | 'item' = 'coins';
  private lastHatchedPet: PetDef | null = null;
  private ownerUnlocked = false;
  private adminReturnTarget: 'title' | 'pause' | 'playing' = 'title';
  private verifyChallenge = { a: 4, b: 5, ans: 9 };
  private passedEntryGate = false;
  private entryGateScreen = document.getElementById('entry-gate-screen')!;
  private broadcastTimer = 0;
  private streakBannerTimer = 0;

  private preview3d = new CharacterPreview3D();
  private shopPreviewOverrides: PreviewOverrides | undefined = undefined;
  private shopPreviewTitle = 'YOUR EQUIPPED FIGHTER';
  private shopPreviewDesc = 'Tap or hover any item to preview it live on your 3D character!';
  private pendingEggQueue: EggTierDef[] = [];

  private lbTimerId = 0;
  private fireworksActive = false;
  private fireworksUntil = 0;
  private tournamentBracket: TournamentBracketState | null = null;
  private adminActionLog: string[] = [];
  private adminInvCategory: Exclude<AdminRemovableCategory, 'all_nonstarter'> = 'weapon';
  private adminGrantCategory: AdminGrantItemType = 'weapon';
  private adminGrantPack: AdminGrantPackCategory = 'all_peak_items';
  private adminGrantItemId = '';
  private adminStatField: 'coins' | 'gems' | 'mmr' | 'xp' | 'level' | 'wins' | 'totalElims' | 'spinTickets' = 'coins';
  private adminSelectedNick = '';

  private uiLayer = document.getElementById('ui-layer')!;
  private titleScreen = document.getElementById('title-screen')!;
  private pauseScreen = document.getElementById('pause-screen')!;
  private tournamentScreen = document.getElementById('tournament-screen')!;
  private bountiesScreen = document.getElementById('bounties-screen')!;
  private settingsScreen = document.getElementById('settings-screen')!;
  private shopScreen = document.getElementById('shop-screen')!;
  private customizeScreen = document.getElementById('customize-screen')!;
  private battlepassScreen = document.getElementById('battlepass-screen')!;
  private badgesScreen = document.getElementById('badges-screen')!;
  private gunsScreen = document.getElementById('guns-screen');
  private profileScreen = document.getElementById('profile-screen')!;
  private adminScreen = document.getElementById('admin-screen')!;
  private friendsScreen = document.getElementById('friends-screen')!;
  private clansScreen = document.getElementById('clans-screen')!;
  private careerScreen = document.getElementById('career-screen')!;
  private dailyScreen = document.getElementById('daily-screen')!;
  private mailScreen = document.getElementById('mail-screen')!;
  private giftScreen = document.getElementById('gift-screen')!;
  private resultScreen = document.getElementById('result-screen')!;
  private eggRollModal = document.getElementById('egg-roll-modal')!;
  private emoteWheelOverlay = document.getElementById('emote-wheel-overlay')!;
  private killCamBanner = document.getElementById('killcam-banner')!;

  private fpsCrosshair = document.getElementById('fps-crosshair')!;
  private hitmarker = document.getElementById('hitmarker')!;
  private lockHint = document.getElementById('lock-hint')!;
  private floatingLayer = document.getElementById('floating-layer')!;
  private damageDirectionLayer = document.getElementById('damage-direction-layer')!;
  private stormVignette = document.getElementById('storm-vignette')!;
  private damageVignette = document.getElementById('damage-vignette')!;
  private impactFxOverlay = document.getElementById('impact-fx-overlay');
  private iframeShimmerOverlay = document.getElementById('iframe-shimmer-overlay');
  private radarCanvas = document.getElementById('radar-canvas') as HTMLCanvasElement;
  private radarCtx = this.radarCanvas.getContext('2d')!;
  private espCanvas = document.getElementById('esp-canvas') as HTMLCanvasElement;
  private espCtx = this.espCanvas.getContext('2d')!;
  private mobileOverlay = document.getElementById('mobile-touch-overlay')!;
  private towerScreen = document.getElementById('tower-screen');
  private raidHudEl = document.getElementById('boss-raid-hud');
  private raidBossNameEl = document.getElementById('raid-boss-name');
  private raidPhasePillEl = document.getElementById('raid-phase-pill');
  private raidMetaTextEl = document.getElementById('raid-meta-text');
  private raidShieldOuterEl = document.getElementById('raid-shield-outer');
  private raidShieldFillEl = document.getElementById('raid-shield-fill');
  private raidHpFillEl = document.getElementById('raid-hp-fill');
  private towerHudPillEl = document.getElementById('tower-hud-pill');
  private towerHudFloorEl = document.getElementById('tower-hud-floor');
  private towerHudThemeEl = document.getElementById('tower-hud-theme');
  private towerHudWaveEl = document.getElementById('tower-hud-wave');
  private towerHudBestEl = document.getElementById('tower-hud-best');
  private towerPortalPromptEl = document.getElementById('tower-portal-prompt');
  private towerPortalTextEl = document.getElementById('tower-portal-text');
  private towerTeleportOverlayEl = document.getElementById('tower-teleport-overlay');
  private towerTeleportTitleEl = document.getElementById('tower-teleport-title');
  private matchPillEl = document.querySelector('.match-pill') as HTMLElement | null;
  private victorySlamBanner = document.getElementById('victory-slam-banner');
  private victorySlamTitle = document.getElementById('victory-slam-title');
  private victorySlamSub = document.getElementById('victory-slam-sub');
  private tutorialHud = document.getElementById('tutorial-hud');
  private tutorialStep = 0;
  private forceTutorialOnStart = false;
  private bossRaidCountdownTimer = 0;

  private hpText = document.getElementById('hud-hp-text')!;
  private hpFill = document.getElementById('hud-hp-fill')!;
  private shieldText = document.getElementById('hud-shield-text')!;
  private shieldBar = document.getElementById('hud-shield-bar')!;
  private shieldFill = document.getElementById('hud-shield-fill')!;
  private elimsEl = document.getElementById('hud-elims')!;
  private assistsEl = document.getElementById('hud-assists')!;
  private rankPill = document.getElementById('hud-rank-pill')!;
  private teamPill = document.getElementById('hud-team-pill')!;
  private aliveEl = document.getElementById('hud-alive')!;
  private phaseLbl = document.getElementById('hud-phase-lbl')!;
  private timerEl = document.getElementById('hud-timer')!;
  private zoneEl = document.getElementById('hud-zone')!;
  private countdownBanner = document.getElementById('countdown-banner')!;
  private overtimeBanner = document.getElementById('overtime-banner')!;
  private stormWarning = document.getElementById('storm-warning')!;
  private dropSpecialBadge = document.getElementById('drop-special-badge')!;
  private overchargeBadge = document.getElementById('overcharge-badge')!;
  private godBadge = document.getElementById('god-badge')!;
  private aimbotBadge = document.getElementById('aimbot-badge')!;
  private espBadge = document.getElementById('esp-badge')!;
  private coinsEl = document.getElementById('hud-coins')!;
  private killFeedEl = document.getElementById('kill-feed')!;
  private comboWidget = document.getElementById('combo-widget')!;
  private comboTitle = document.getElementById('combo-title')!;
  private comboSub = document.getElementById('combo-sub')!;
  private comboBarFill = document.getElementById('combo-bar-fill')!;

  private slotDash = document.getElementById('slot-dash')!;
  private cdDash = document.getElementById('cd-dash')!;
  private slotGravity = document.getElementById('slot-gravity')!;
  private cdGravity = document.getElementById('cd-gravity')!;
  private slotPulse = document.getElementById('slot-pulse')!;
  private cdPulse = document.getElementById('cd-pulse')!;
  private slotShield = document.getElementById('slot-shield')!;
  private cdShield = document.getElementById('cd-shield')!;
  private slotBeam = document.getElementById('slot-beam')!;
  private cdBeam = document.getElementById('cd-beam')!;
  private hudPetName = document.getElementById('hud-pet-name')!;
  private hudPetBonus = document.getElementById('hud-pet-bonus')!;

  private soundBtn = document.getElementById('btn-hud-sound')!;
  private killMessages: Array<{ text: string; born: number }> = [];
  private hitmarkerTimeout = 0;

  private hudCache: Record<string, string | number | boolean> = {};
  private hudStamFill = document.getElementById('hud-stamina-fill');
  private hudStamTxt = document.getElementById('hud-stamina-text');
  private hudStamLbl = document.getElementById('hud-stamina-lbl');
  private hudAmmoBox = document.getElementById('hud-ammo-box');
  private hudAmmoMag = document.getElementById('hud-ammo-mag');
  private hudAmmoRes = document.getElementById('hud-ammo-res');
  private hudReloadBar = document.getElementById('hud-reload-bar');
  private hudReloadFill = document.getElementById('hud-reload-fill');
  private crosshairReloadSvg = document.getElementById('crosshair-reload-svg');
  private crosshairReloadArc = document.getElementById('crosshair-reload-arc');
  private hudGrenadeBox = document.getElementById('hud-grenade-box');
  private hudGrenadeCount = document.getElementById('hud-grenade-count');
  private hudMeleePill = document.getElementById('hud-melee-pill');
  private hudMeleeName = document.getElementById('hud-melee-name');
  private hudMeleeCd = document.getElementById('hud-melee-cd');
  private hudWeaponBar = document.getElementById('hud-weapon-bar');
  private mobGrenCount = document.getElementById('mob-gren-count');
  private mobFireBtn = document.getElementById('btn-mob-fire');
  private mobReloadBtn = document.getElementById('btn-mob-reload');
  private mobGrenBtn = document.getElementById('btn-mob-gren');
  private mobMeleeBtn = document.getElementById('btn-mob-melee');
  private hudGemsEl = document.getElementById('hud-gems');
  private hudPlateCount = document.getElementById('hud-plate-count');
  private compassLeftEl = document.getElementById('compass-left');
  private compassBearingEl = document.getElementById('compass-bearing');
  private compassRightEl = document.getElementById('compass-right');
  private hudFpsPingPill = document.getElementById('hud-fps-ping-pill');
  private dpsMeterPill = document.getElementById('dps-meter-pill');
  private hudDpsVal = document.getElementById('hud-dps-val');
  private hudPhaseStat = document.getElementById('hud-phase-stat');
  private hudZoneStat = document.getElementById('hud-zone-stat');
  private hudZoneLbl = document.getElementById('hud-zone-lbl');
  private bountyTargetHud = document.getElementById('bounty-target-hud');
  private bountyTargetName = document.getElementById('bounty-target-name');
  private bountyTargetMeta = document.getElementById('bounty-target-meta');
  private modeObjBadge = document.getElementById('mode-obj-badge');
  private streakPerkBadge = document.getElementById('streak-perk-badge');
  private adminModsBadge = document.getElementById('admin-mods-badge');
  private killcamKillerEl = document.getElementById('killcam-killer');
  private killcamDetailsEl = document.getElementById('killcam-details');
  private killcamRecapEl = document.getElementById('killcam-recap');
  private hudEnchantPill = document.getElementById('hud-enchant-pill');
  private mobDashBtn = document.getElementById('btn-mob-dash');
  private mobDashCd = document.getElementById('mob-dash-cd');
  private weaponSlotEls = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-weapon]'));
  private abilitySlotIconEls = [0, 1, 2, 3, 4].map((i) => document.getElementById(`icon-slot-${i}`));
  private abilitySlotNameEls = [0, 1, 2, 3, 4].map((i) => document.getElementById(`name-slot-${i}`));
  private spellSlotEls = SPELLS.map((sp) => ({
    id: sp.id,
    cooldown: sp.cooldown,
    slotEl: document.getElementById(`slot-spell-${sp.id}`),
    cdEl: document.getElementById(`cd-spell-${sp.id}`),
  }));
  private isTouchDevice = 'ontouchstart' in window && navigator.maxTouchPoints > 0;

  constructor(
    engine: GameEngine,
    audio: AudioManager,
    getSave: () => SaveData,
    setSave: (s: SaveData) => void,
    saveNow: (syncImmediate?: boolean) => void,
  ) {
    this.engine = engine;
    this.audio = audio;
    this.getSave = getSave;
    this.setSave = setSave;
    this.saveNow = saveNow;

    this.syncCompactTouchClass();
    window.addEventListener('resize', () => this.syncCompactTouchClass());
    this.bindEvents();
    this.bindMobileControls();
    this.renderMapSelector();
    this.selectMode(this.engine.getRoomConfig().mode);
    this.applyCrosshairSettings();
    this.refreshLobbyMeta();
    this.setScreenVisible('title');
    this.startLiveLeaderboardLoop();
    this.updateBossRaidCountdownPill();
    this.bossRaidCountdownTimer = window.setInterval(() => {
      if (this.currentScreen === 'title') this.updateBossRaidCountdownPill();
    }, 1000);
  }

  private syncCompactTouchClass(): void {
    const compact = this.isTouchDevice || window.innerWidth <= 1024;
    document.body.classList.toggle('compact-touch', compact);
  }

  private closeAllModals(except?: HTMLElement | null): void {
    const modals: Array<HTMLElement | null> = [
      this.tournamentScreen,
      this.towerScreen,
      this.bountiesScreen,
      this.settingsScreen,
      this.shopScreen,
      this.customizeScreen,
      this.battlepassScreen,
      this.badgesScreen,
      this.gunsScreen,
      this.profileScreen,
      this.adminScreen,
      this.friendsScreen,
      this.clansScreen,
      this.careerScreen,
      this.dailyScreen,
      this.mailScreen,
      this.giftScreen,
    ];
    for (const m of modals) {
      if (!m || m === except) continue;
      if (m.classList.contains('active')) {
        m.classList.remove('active');
      }
    }
    this.preview3d.unmount();
  }

  private updateBossRaidCountdownPill(): void {
    const sched = getBossRaidSchedule(Date.now(), this.engine.isBossRaidForced());
    const pill = document.getElementById('boss-raid-countdown-pill');
    if (pill) {
      if (sched.active) {
        const mins = Math.max(1, Math.ceil(sched.remainingMs / 60000));
        pill.textContent = this.engine.isBossRaidForced() ? 'FORCED LIVE' : `LIVE ${mins}m`;
        pill.style.background = '#16a34a';
        pill.style.color = '#ffffff';
      } else {
        const totalMin = Math.max(1, Math.ceil(sched.remainingMs / 60000));
        const h = Math.floor(totalMin / 60);
        const m = totalMin % 60;
        pill.textContent = h > 0 ? `${h}h ${m}m` : `${m}m`;
        pill.style.background = '';
        pill.style.color = '';
      }
    }
    const modeDescEl = document.getElementById('mode-desc-pill');
    if (modeDescEl && this.engine.getRoomConfig().mode === 'boss_raid') {
      const m = Math.max(1, Math.ceil(sched.remainingMs / 60000));
      const hh = Math.floor(m / 60);
      const mm = m % 60;
      const tStr = hh > 0 ? `${hh}h ${mm}m` : `${mm}m`;
      modeDescEl.textContent = sched.active
        ? `👹 BOSS RAID LIVE (${this.engine.isBossRaidForced() ? 'OWNER FORCED' : `${tStr} left`}) — Defeat Apex Vortex Titan for rare loot!`
        : `⏳ BOSS RAID UNLOCKS IN ${tStr} (Every 2 Hours · Test anytime via Owner Console → FORCE BOSS RAID)`;
    }
  }

  private ensureNotSessionKicked(): boolean {
    const nick = this.getSave().nickname;
    if (isPermanentOwner(nick)) return true;
    if (isPlayerBanned(nick)) {
      this.audio.play('hit', -0.3);
      this.showBroadcastBanner(
        'god',
        '🚫 ACCOUNT BANNED',
        `${nick} is banned from Vortex Apex.`,
      );
      return false;
    }
    if (isPlayerKickedForSession(nick)) {
      this.audio.play('hit', -0.3);
      this.showBroadcastBanner(
        'god',
        '⛔ KICKED BY OWNER',
        `${nick} was kicked by the Owner and is blocked from matches for this session.`,
      );
      return false;
    }
    return true;
  }

  private bindEvents(): void {
    document.getElementById('btn-play')!.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      if (!this.ensureNotSessionKicked()) return;
      this.syncPrivateRoomCodeFromInput();
      const mode = this.engine.getRoomConfig().mode;
      if (mode === 'tournament') {
        this.openTournamentModal();
        return;
      }
      if (mode === 'boss_raid' && !this.engine.isBossRaidActive()) {
        const sched = getBossRaidSchedule(Date.now(), this.engine.isBossRaidForced());
        const m = Math.max(1, Math.ceil(sched.remainingMs / 60000));
        const h = Math.floor(m / 60);
        const rem = m % 60;
        this.showBroadcastBanner(
          'server',
          '👹 BOSS RAID LOCKED (2H CYCLE)',
          `Unlocks in ${h > 0 ? `${h}h ${rem}m` : `${rem}m`} — or toggle FORCE BOSS RAID in Owner Console to test now!`,
        );
        return;
      }
      this.engine.startMatch();
    });

    document.getElementById('btn-tourney-close')?.addEventListener('click', () => {
      this.audio.play('ui');
      this.tournamentScreen.classList.remove('active');
      this.titleScreen.classList.add('active');
      this.engine.setModalOpen(false);
      this.refreshLobbyMeta();
    });
    document.getElementById('btn-tourney-new')?.addEventListener('click', () => {
      this.audio.play('ui');
      this.tournamentBracket = this.createTournamentBracket(this.getSave());
      this.renderTournamentBracket();
    });
    document.getElementById('btn-tourney-fight')?.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      if (!this.ensureNotSessionKicked()) return;
      if (!this.tournamentBracket || this.tournamentBracket.status === 'champion' || this.tournamentBracket.status === 'eliminated') {
        this.tournamentBracket = this.createTournamentBracket(this.getSave());
      }
      this.launchTournamentMatch();
    });

    document.getElementById('btn-quick-play')?.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      if (!this.ensureNotSessionKicked()) return;
      const modes: GameMode[] = ['solo', 'teams', 'bounty', 'koth', 'escalation', 'blitz'];
      const pickMode = modes[Math.floor(Math.random() * modes.length)];
      const pickMap = MAPS[Math.floor(Math.random() * MAPS.length)];
      this.selectMode(pickMode);
      const save = this.getSave();
      save.selectedMap = pickMap.id;
      this.saveNow();
      this.engine.setMap(pickMap.id);
      this.engine.startMatch();
    });

    document.getElementById('btn-play-again')!.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      if (!this.ensureNotSessionKicked()) return;
      this.resultScreen.classList.remove('active');
      this.engine.startMatch();
    });

    // Mode Selector
    document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlockAndPlayBgm();
        this.audio.play('ui');
        const mode = btn.dataset.mode as GameMode;
        this.selectMode(mode);
      });
    });

    // Weapon Bar Clicks
    document.querySelectorAll<HTMLButtonElement>('[data-weapon]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = btn.dataset.weapon as WeaponId;
        this.engine.setWeapon(w);
      });
    });

    // Spell Bar Clicks
    document.querySelectorAll<HTMLButtonElement>('[data-spell]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sp = btn.dataset.spell as SpellId;
        this.engine.castSpell(sp);
      });
    });

    document.getElementById('btn-gen-code')!.addEventListener('click', () => {
      this.audio.play('ui');
      const code = this.generateRoomCode();
      (document.getElementById('input-room-code') as HTMLInputElement).value = code;
      this.engine.setRoomConfig({ roomCode: code });
    });

    document.getElementById('input-room-code')!.addEventListener('input', () => {
      this.syncPrivateRoomCodeFromInput();
    });

    document.getElementById('btn-room-submode')!.addEventListener('click', () => {
      this.audio.play('ui');
      const cfg = this.engine.getRoomConfig();
      const next = cfg.privateSubMode === 'solo' ? 'teams' : 'solo';
      this.engine.setRoomConfig({ privateSubMode: next });
      document.getElementById('btn-room-submode')!.textContent = `FORMAT: ${next.toUpperCase()}`;
    });

    document.getElementById('btn-room-bots')!.addEventListener('click', () => {
      this.audio.play('ui');
      const cfg = this.engine.getRoomConfig();
      const counts = [5, 7, 9, 11];
      const next = counts[(counts.indexOf(cfg.botCount) + 1) % counts.length];
      this.engine.setRoomConfig({ botCount: next });
      document.getElementById('btn-room-bots')!.textContent = `BOTS: ${next}`;
    });

    document.getElementById('btn-room-diff')?.addEventListener('click', () => {
      this.audio.play('ui');
      const cfg = this.engine.getRoomConfig();
      const diffs: BotDifficulty[] = ['auto', 'chill', 'standard', 'pro', 'nightmare'];
      const cur = cfg.botDifficulty ?? 'auto';
      const next = diffs[(diffs.indexOf(cur) + 1) % diffs.length];
      this.engine.setRoomConfig({ botDifficulty: next });
      document.getElementById('btn-room-diff')!.textContent = `AI: ${next.toUpperCase()}`;
    });

    // Career Stats / Mastery / Titles / Match History Modal
    document.getElementById('btn-title-career')?.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      this.openCareerModal();
    });
    document.getElementById('btn-career-close')?.addEventListener('click', () => {
      this.audio.play('ui');
      this.careerScreen.classList.remove('active');
      this.titleScreen.classList.add('active');
      this.engine.setModalOpen(false);
      this.refreshLobbyMeta();
    });
    document.querySelectorAll<HTMLButtonElement>('[data-career-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.play('ui');
        this.careerTab = btn.dataset.careerTab as CareerTab;
        document.querySelectorAll('[data-career-tab]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.renderCareerBody();
      });
    });

    // Emote Wheel, Inspect, Armor Plate & Kill-Cam Controls
    const openEmoteWheel = () => {
      this.audio.play('ui');
      if (this.currentScreen === 'playing' && document.pointerLockElement) {
        document.exitPointerLock?.();
      }
      this.emoteWheelOverlay.classList.add('active');
    };
    document.getElementById('btn-hud-emote')?.addEventListener('click', openEmoteWheel);
    document.getElementById('btn-title-emote')?.addEventListener('click', openEmoteWheel);
    document.getElementById('btn-emote-close')?.addEventListener('click', () => {
      this.audio.play('ui');
      this.emoteWheelOverlay.classList.remove('active');
    });
    this.emoteWheelOverlay.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) this.emoteWheelOverlay.classList.remove('active');
    });
    document.querySelectorAll<HTMLButtonElement>('[data-emote]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const emote = btn.dataset.emote as EmoteId;
        this.emoteWheelOverlay.classList.remove('active');
        this.engine.triggerEmote(emote);
      });
    });
    const syncInspectButtons = () => {
      const lobbyActive = this.engine.isLobbyInspecting();
      const customActive = this.preview3d.isInspecting();
      const titleBtn = document.getElementById('btn-title-inspect');
      const dockBtn = document.getElementById('btn-lobby-preview-inspect');
      const customBtn = document.getElementById('btn-custom-inspect');
      if (titleBtn) {
        titleBtn.textContent = lobbyActive ? '✨ INSPECTING' : '🔍 INSPECT';
        titleBtn.classList.toggle('is-inspecting', lobbyActive);
      }
      if (dockBtn) {
        dockBtn.textContent = lobbyActive ? '✨ INSPECTING [F]' : '🔍 INSPECT [F]';
        dockBtn.classList.toggle('is-inspecting', lobbyActive);
      }
      if (customBtn) {
        customBtn.textContent = customActive ? '✨ INSPECTING [F]' : '🔍 INSPECT [F]';
        customBtn.classList.toggle('is-inspecting', customActive);
      }
    };
    this.engine.setOnLobbyInspectChange(syncInspectButtons);
    this.preview3d.setOnInspectChange(syncInspectButtons);

    const triggerLobbyInspect = () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui', 0.2);
      this.emoteWheelOverlay.classList.remove('active');
      this.engine.triggerWeaponInspect();
      syncInspectButtons();
    };
    const triggerCustomizeInspect = () => {
      this.audio.play('ui', 0.2);
      this.preview3d.triggerWeaponInspect();
      syncInspectButtons();
    };

    document.getElementById('btn-hud-inspect')?.addEventListener('click', () => {
      this.engine.triggerWeaponInspect();
    });
    document.getElementById('btn-title-inspect')?.addEventListener('click', triggerLobbyInspect);
    document.getElementById('btn-lobby-preview-inspect')?.addEventListener('click', triggerLobbyInspect);
    document.getElementById('btn-custom-inspect')?.addEventListener('click', triggerCustomizeInspect);
    document.getElementById('hud-plate-box')?.addEventListener('click', () => {
      this.engine.useArmorPlate();
    });
    document.getElementById('btn-killcam-skip')?.addEventListener('click', () => {
      this.audio.play('ui');
      this.engine.skipKillCam();
    });
    window.addEventListener('keydown', (e) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.code === 'KeyB') {
        if (this.emoteWheelOverlay.classList.contains('active')) {
          this.emoteWheelOverlay.classList.remove('active');
        } else {
          openEmoteWheel();
        }
      } else if ((e.code === 'KeyF' || e.code === 'KeyI') && !e.repeat) {
        if (this.customizeScreen.classList.contains('active')) {
          e.preventDefault();
          triggerCustomizeInspect();
        } else if (
          this.titleScreen.classList.contains('active') &&
          !this.emoteWheelOverlay.classList.contains('active')
        ) {
          e.preventDefault();
          triggerLobbyInspect();
        }
      }
    });

    // Daily Bounties
    document.getElementById('btn-title-bounties')!.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      this.openBountiesModal();
    });
    document.getElementById('btn-bounties-close')!.addEventListener('click', () => {
      this.audio.play('ui');
      this.bountiesScreen.classList.remove('active');
      this.titleScreen.classList.add('active');
      this.engine.setModalOpen(false);
      this.refreshLobbyMeta();
    });

    // Settings Modal
    document.getElementById('btn-title-settings')!.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      this.openSettingsModal('title');
    });
    document.getElementById('btn-hud-settings')!.addEventListener('click', () => {
      this.audio.play('ui');
      this.engine.pause();
      this.openSettingsModal('playing');
    });
    document.getElementById('btn-pause-settings')!.addEventListener('click', () => {
      this.audio.play('ui');
      this.pauseScreen.classList.remove('active');
      this.openSettingsModal('pause');
    });
    document.getElementById('btn-settings-close')!.addEventListener('click', () => {
      this.audio.play('ui');
      this.closeSettingsModal();
    });

    // Shop
    document.getElementById('btn-title-abilities')?.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      this.openShop('title', 'abilities');
    });
    document.getElementById('btn-title-shop')!.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      this.openShop('title', 'eggs');
    });
    document.getElementById('btn-lobby-dock-shop')?.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      this.openShop('title', 'eggs');
    });
    document.getElementById('btn-hud-shop')!.addEventListener('click', () => {
      this.audio.play('ui');
      this.engine.pause();
      this.openShop('playing');
    });
    document.getElementById('btn-result-shop')!.addEventListener('click', () => {
      this.audio.play('ui');
      this.openShop('result');
    });
    document.getElementById('btn-shop-close')!.addEventListener('click', () => {
      this.audio.play('ui');
      this.closeShop();
    });

    document.querySelectorAll<HTMLButtonElement>('[data-shop-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.play('ui');
        this.shopTab = btn.dataset.shopTab as ShopTab;
        document.querySelectorAll('[data-shop-tab]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.renderShopItems();
      });
    });

    document.getElementById('btn-shop-spin')!.addEventListener('click', () => {
      this.audio.play('ui');
      const on = this.preview3d.toggleAutoSpin();
      document.getElementById('btn-shop-spin')!.textContent = on ? '↻ SPIN: ON' : '↻ SPIN: OFF';
      document.getElementById('btn-custom-spin')!.textContent = on ? '↻ SPIN: ON' : '↻ SPIN: OFF';
    });
    document.getElementById('btn-shop-pet')!.addEventListener('click', () => {
      this.audio.play('ui');
      const on = this.preview3d.togglePet();
      document.getElementById('btn-shop-pet')!.textContent = on ? '🐾 PET: ON' : '🐾 PET: OFF';
      document.getElementById('btn-custom-pet')!.textContent = on ? '🐾 PET: ON' : '🐾 PET: OFF';
    });
    document.getElementById('btn-shop-reset')!.addEventListener('click', () => {
      this.audio.play('ui');
      this.resetShopPreview();
    });

    document.getElementById('btn-custom-spin')!.addEventListener('click', () => {
      this.audio.play('ui');
      const on = this.preview3d.toggleAutoSpin();
      document.getElementById('btn-custom-spin')!.textContent = on ? '↻ SPIN: ON' : '↻ SPIN: OFF';
      document.getElementById('btn-shop-spin')!.textContent = on ? '↻ SPIN: ON' : '↻ SPIN: OFF';
    });
    document.getElementById('btn-custom-pet')!.addEventListener('click', () => {
      this.audio.play('ui');
      const on = this.preview3d.togglePet();
      document.getElementById('btn-custom-pet')!.textContent = on ? '🐾 PET: ON' : '🐾 PET: OFF';
      document.getElementById('btn-shop-pet')!.textContent = on ? '🐾 PET: ON' : '🐾 PET: OFF';
    });

    // Egg Roll Modal Actions
    document.getElementById('btn-egg-equip')!.addEventListener('click', () => {
      if (!this.lastHatchedPet) return;
      const save = this.getSave();
      save.equippedPet = this.lastHatchedPet.id;
      this.audio.play('heal');
      this.saveNow();
      this.engine.refreshLoadout();
      this.refreshLobbyMeta();
      this.closeEggRollModal();
    });
    document.getElementById('btn-egg-done')!.addEventListener('click', () => {
      this.audio.play('ui');
      this.closeEggRollModal();
    });

    document.getElementById('btn-spin-reward-close')?.addEventListener('click', () => {
      this.audio.play('ui');
      document.getElementById('spin-reward-modal')?.classList.remove('active');
      if (this.pendingSpinEgg) {
        this.pendingSpinEgg = false;
        this.flushPendingEggQueue();
      }
    });

    // Customize Character
    document.getElementById('btn-title-customize')!.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      this.openCustomize();
    });
    document.getElementById('btn-custom-close')!.addEventListener('click', () => {
      this.audio.play('ui');
      this.closeCustomize();
    });

    // Season Battle Pass
    document.getElementById('btn-title-bp')!.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      this.openBattlePassModal();
    });
    document.getElementById('btn-bp-close')!.addEventListener('click', () => {
      this.audio.play('ui');
      this.battlepassScreen.classList.remove('active');
      this.titleScreen.classList.add('active');
      this.engine.setModalOpen(false);
      this.refreshLobbyMeta();
    });

    // Badges & Achievements
    document.getElementById('btn-title-badges')!.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      this.openBadgesModal('title');
    });
    document.getElementById('btn-title-guns')?.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      this.openGunsModal();
    });
    document.getElementById('btn-lobby-dock-guns')?.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      this.openGunsModal();
    });
    document.getElementById('title-equipped-gun')?.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      const curMap = getMapById(this.engine.getRoomConfig().mapId);
      if (curMap.meleeOnly) {
        this.openShop('title', 'melee');
      } else {
        this.openGunsModal();
      }
    });
    document.getElementById('btn-guns-close')?.addEventListener('click', () => {
      this.audio.play('ui');
      this.gunsScreen?.classList.remove('active');
      this.titleScreen.classList.add('active');
      this.engine.setModalOpen(false);
      this.refreshLobbyMeta();
    });
    document.getElementById('title-rank-pill')?.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      this.badgesTab = 'ranks';
      this.openBadgesModal('title');
    });
    document.getElementById('btn-profile-badges')!.addEventListener('click', () => {
      this.audio.play('ui');
      this.profileScreen.classList.remove('active');
      this.openBadgesModal('profile');
    });
    document.getElementById('btn-badges-close')!.addEventListener('click', () => {
      this.audio.play('ui');
      this.badgesScreen.classList.remove('active');
      if (this.badgesReturnTarget === 'profile') {
        this.profileScreen.classList.add('active');
      } else {
        this.titleScreen.classList.add('active');
        this.engine.setModalOpen(false);
      }
      this.refreshLobbyMeta();
    });
    document.querySelectorAll<HTMLButtonElement>('[data-badges-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.play('ui');
        this.badgesTab = btn.dataset.badgesTab as BadgesTab;
        document.querySelectorAll('[data-badges-tab]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.renderBadgesBody();
      });
    });

    // Arcade Account & Security Modal
    document.getElementById('btn-title-profile')!.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      this.openProfileModal();
    });
    document.getElementById('btn-profile-close')!.addEventListener('click', () => {
      this.audio.play('ui');
      this.profileScreen.classList.remove('active');
      this.titleScreen.classList.add('active');
      this.engine.setModalOpen(false);
    });
    document.querySelectorAll<HTMLButtonElement>('[data-auth-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.play('ui');
        this.switchAuthTab(btn.dataset.authTab as AuthTab);
      });
    });
    document.getElementById('btn-signin-submit')!.addEventListener('click', () => {
      void this.handleSignInSubmit();
    });
    document.getElementById('btn-create-submit')!.addEventListener('click', () => {
      void this.handleCreateAccountSubmit();
    });
    document.getElementById('btn-rename-submit')!.addEventListener('click', () => {
      void this.handleRenameSubmit();
    });
    document.getElementById('btn-change-pin-submit')!.addEventListener('click', () => {
      void this.handleChangePinSubmit();
    });
    document.getElementById('btn-rec-reset')!.addEventListener('click', () => {
      void this.handleRecoveryResetSubmit();
    });
    document.getElementById('btn-copy-recovery')!.addEventListener('click', () => {
      const code = this.getSave().recoveryCode;
      try {
        void navigator.clipboard?.writeText(code)?.catch(() => {});
      } catch {
        // Ignore clipboard denial
      }
      this.setAuthMessage('success', `Recovery Code "${code}" copied!`);
    });
    document.getElementById('btn-regen-recovery')!.addEventListener('click', async () => {
      const updated = await regenerateRecoveryCode(this.getSave());
      this.setSave(updated);
      this.audio.play('ui');
      this.renderAccountManageBox();
      this.setAuthMessage('success', `New Recovery Code generated: ${updated.recoveryCode}`);
    });

    // Owner & Admin Console triggers (button + Ctrl+Shift+A)
    document.getElementById('btn-title-admin')!.addEventListener('click', () => {
      this.audio.play('ui');
      this.openAdminModal('title');
    });
    document.getElementById('btn-pause-admin')!.addEventListener('click', () => {
      this.audio.play('ui');
      this.pauseScreen.classList.remove('active');
      this.openAdminModal('pause');
    });
    document.getElementById('btn-admin-close')!.addEventListener('click', () => {
      this.audio.play('ui');
      this.closeAdminModal();
    });
    document.getElementById('btn-owner-unlock')!.addEventListener('click', () => {
      this.handleOwnerUnlock();
    });
    document.getElementById('input-owner-pin')!.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.handleOwnerUnlock();
      }
    });
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === 'KeyA') {
        e.preventDefault();
        if (this.adminScreen.classList.contains('active')) {
          this.closeAdminModal();
        } else {
          if (this.currentScreen === 'playing') {
            this.engine.pause();
            this.openAdminModal('playing');
          } else {
            this.openAdminModal('title');
          }
        }
      }
    });

    // Friends & Gift triggers
    document.getElementById('btn-title-friends')!.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      this.openFriendsModal();
    });
    document.getElementById('btn-friends-close')!.addEventListener('click', () => {
      this.audio.play('ui');
      this.friendsScreen.classList.remove('active');
      this.titleScreen.classList.add('active');
      this.engine.setModalOpen(false);
    });
    document.getElementById('btn-add-friend')!.addEventListener('click', () => {
      this.handleAddFriend();
    });
    document.getElementById('input-search-friend')?.addEventListener('input', () => {
      this.renderFriendsList();
    });
    document.getElementById('btn-friends-open-gift')?.addEventListener('click', () => {
      this.audio.play('ui');
      this.friendsScreen.classList.remove('active');
      this.openGiftModal('');
    });

    // Daily Streak Calendar, Mailbox, Send Gift & Lucky Spin shortcut
    document.getElementById('btn-title-daily')?.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      this.openDailyModal();
    });
    document.getElementById('btn-daily-close')?.addEventListener('click', () => {
      this.audio.play('ui');
      this.dailyScreen.classList.remove('active');
      this.titleScreen.classList.add('active');
      this.engine.setModalOpen(false);
      this.refreshLobbyMeta();
    });
    document.getElementById('btn-daily-claim')?.addEventListener('click', () => {
      this.claimDailyStreak();
    });

    document.getElementById('btn-title-mail')?.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      void this.openMailModal();
    });
    document.getElementById('btn-mail-close')?.addEventListener('click', () => {
      this.audio.play('ui');
      this.mailScreen.classList.remove('active');
      this.titleScreen.classList.add('active');
      this.engine.setModalOpen(false);
      this.refreshLobbyMeta();
    });
    document.getElementById('btn-mail-open-gift')?.addEventListener('click', () => {
      this.audio.play('ui');
      this.mailScreen.classList.remove('active');
      this.openGiftModal('');
    });
    document.getElementById('btn-mail-claim-all')?.addEventListener('click', () => {
      const save = this.getSave();
      let claimedAny = false;
      for (const m of save.mailbox ?? []) {
        if (m.type === 'gift' && !m.claimed && m.gift) {
          if (this.applyMailGift(save, m)) claimedAny = true;
        }
      }
      if (claimedAny) {
        this.audio.play('jackpot');
        this.saveNow();
        this.refreshLobbyMeta();
        this.renderMailList();
      }
    });

    document.getElementById('btn-gift-close')?.addEventListener('click', () => {
      this.audio.play('ui');
      this.giftScreen.classList.remove('active');
      this.titleScreen.classList.add('active');
      this.engine.setModalOpen(false);
      this.refreshLobbyMeta();
    });
    document.querySelectorAll<HTMLButtonElement>('[data-gift-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.play('ui');
        this.selectedGiftType = btn.dataset.giftType as 'coins' | 'gems' | 'ticket' | 'item';
        document.querySelectorAll('[data-gift-type]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const pickerWrap = document.getElementById('gift-item-picker-wrap');
        if (pickerWrap) pickerWrap.style.display = this.selectedGiftType === 'item' ? 'block' : 'none';
      });
    });
    document.getElementById('btn-gift-send')?.addEventListener('click', () => {
      void this.sendGiftAction();
    });

    document.getElementById('btn-title-spin')?.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      this.openShop('title', 'spin');
    });

    // Guilds / Clans
    document.getElementById('btn-title-clans')!.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      this.openClansModal();
    });
    document.getElementById('btn-clans-close')!.addEventListener('click', () => {
      this.audio.play('ui');
      this.clansScreen.classList.remove('active');
      this.titleScreen.classList.add('active');
      this.engine.setModalOpen(false);
    });
    document.querySelectorAll<HTMLButtonElement>('[data-clan-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.play('ui');
        this.clanTab = btn.dataset.clanTab as ClanTab;
        document.querySelectorAll('[data-clan-tab]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.renderClansBody();
      });
    });

    // Leaderboard & Post-Match
    document.getElementById('btn-title-lb')!.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      this.openLeaderboardOnly();
    });
    document.querySelectorAll<HTMLButtonElement>('[data-lb-scope]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.play('ui');
        this.lbScope = btn.dataset.lbScope as LbScope;
        document.querySelectorAll('[data-lb-scope]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.renderLeaderboardTable(this.getSave());
      });
    });
    document.querySelectorAll<HTMLButtonElement>('[data-lb-sort]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.play('ui');
        this.lbSort = btn.dataset.lbSort as LbSort;
        document.querySelectorAll('[data-lb-sort]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.renderLeaderboardTable(this.getSave());
      });
    });

    // Rank-Up Cinema Close (Claim button, backdrop click, or Escape key)
    const closeRankupCinema = () => {
      const overlay = document.getElementById('rankup-cinema-overlay');
      if (overlay?.classList.contains('active')) {
        overlay.classList.remove('active');
        this.audio.play('ui');
      }
    };
    document.getElementById('btn-rankup-claim')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.getSave().mmr >= 1500) {
        this.launchFireworksShow(2600);
        this.engine.triggerCelebrationFireworks();
      }
      closeRankupCinema();
    });
    document.getElementById('rankup-cinema-overlay')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) closeRankupCinema();
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeRankupCinema();
    });

    // Continent & Country Server Selector
    const contSelect = document.getElementById('select-continent') as HTMLSelectElement | null;
    const countrySelect = document.getElementById('select-country') as HTMLSelectElement | null;
    contSelect?.addEventListener('change', () => {
      const save = this.getSave();
      const cid = contSelect.value as ContinentId;
      save.selectedContinent = cid;
      const list = getCountriesByContinent(cid);
      if (list.length > 0 && !list.some((c) => c.id === save.selectedCountry)) {
        save.selectedCountry = list[0].id;
      }
      this.audio.play('ui');
      this.saveNow();
      this.renderServerSelector();
    });
    countrySelect?.addEventListener('change', () => {
      const save = this.getSave();
      const c = getServerCountryById(countrySelect.value);
      save.selectedCountry = c.id;
      save.selectedContinent = c.continent;
      this.audio.play('ui');
      this.saveNow();
      this.renderServerSelector();
    });

    this.engine.on('broadcast', ({ kind, title, message }) => {
      this.showBroadcastBanner(kind, title, message);
    });
    document.getElementById('btn-broadcast-dismiss')?.addEventListener('click', () => {
      document.getElementById('broadcast-banner')?.classList.remove('active');
      window.clearTimeout(this.broadcastTimer);
    });

    this.engine.on('victoryBanner', ({ title, sub }) => {
      if (this.victorySlamBanner && this.victorySlamTitle && this.victorySlamSub) {
        this.victorySlamTitle.textContent = title;
        this.victorySlamSub.textContent = sub;
        this.victorySlamBanner.classList.add('active');
      }
    });

    // Apex Spire Tower Modal, Lobby Spire Card & In-Game Warp Button
    document.getElementById('btn-tower-warp-now')?.addEventListener('click', () => {
      try { this.audio.play('ui'); } catch {}
      this.engine.triggerTowerPortalWarp();
    });
    document.getElementById('btn-lobby-spire-dec')?.addEventListener('click', () => {
      this.audio.play('ui');
      const cur = this.engine.getTowerFloor();
      this.engine.setTowerFloor(Math.max(1, cur - 1));
      this.refreshSpireLobbyCard();
      this.selectMode('apex_spire');
    });
    document.getElementById('btn-lobby-spire-inc')?.addEventListener('click', () => {
      this.audio.play('ui');
      const cur = this.engine.getTowerFloor();
      const maxUnlocked = Math.max(1, this.getSave().bestTowerFloor ?? 1) + 1;
      this.engine.setTowerFloor(Math.min(maxUnlocked, cur + 1));
      this.refreshSpireLobbyCard();
      this.selectMode('apex_spire');
    });
    document.getElementById('btn-lobby-spire-lb')?.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      this.openTowerModal();
    });
    document.getElementById('title-ac-pill')?.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      this.openProfileModal();
    });
    document.getElementById('btn-title-tower')?.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      this.openTowerModal();
    });
    document.getElementById('btn-tower-close')?.addEventListener('click', () => {
      this.audio.play('ui');
      this.towerScreen?.classList.remove('active');
      this.titleScreen.classList.add('active');
      this.engine.setModalOpen(false);
      this.refreshLobbyMeta();
    });
    document.getElementById('btn-tower-floor-dec')?.addEventListener('click', () => {
      this.audio.play('ui');
      const cur = this.engine.getTowerFloor();
      this.engine.setTowerFloor(Math.max(1, cur - 1));
      this.renderTowerModal();
    });
    document.getElementById('btn-tower-floor-inc')?.addEventListener('click', () => {
      this.audio.play('ui');
      const cur = this.engine.getTowerFloor();
      const maxUnlocked = Math.max(1, this.getSave().bestTowerFloor ?? 1) + 1;
      this.engine.setTowerFloor(Math.min(maxUnlocked, cur + 1));
      this.renderTowerModal();
    });
    document.getElementById('btn-tower-enter')?.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      this.audio.play('ui');
      if (!this.ensureNotSessionKicked()) return;
      this.towerScreen?.classList.remove('active');
      this.engine.setModalOpen(false);
      this.selectMode('apex_spire');
      this.engine.startMatch();
    });

    // Beginner Tutorial Skip / Next + Replay
    document.getElementById('btn-tutorial-skip')?.addEventListener('click', () => {
      this.audio.play('ui');
      this.completeTutorial();
    });
    document.getElementById('btn-tutorial-next')?.addEventListener('click', () => {
      this.audio.play('ui');
      if (this.tutorialStep >= 4) {
        this.completeTutorial();
      } else {
        this.showTutorialStep(this.tutorialStep + 1);
      }
    });

    // Cross-Device Account Sync (Profile & Settings)
    const bindSyncPair = (exportId: string, importId: string, inputId: string, statusId: string) => {
      document.getElementById(exportId)?.addEventListener('click', () => {
        const code = exportSignedBackup(this.getSave());
        try {
          void navigator.clipboard?.writeText(code)?.catch(() => {});
        } catch {
          // Clipboard optional fallback below
        }
        const stEl = document.getElementById(statusId);
        if (stEl) {
          stEl.style.color = 'var(--lime)';
          stEl.textContent = '✅ Sync Code copied! Paste it on your other device.';
        }
        const inpEl = document.getElementById(inputId) as HTMLInputElement | null;
        if (inpEl && !inpEl.value.trim()) inpEl.value = code;
      });
      document.getElementById(importId)?.addEventListener('click', async () => {
        const inpEl = document.getElementById(inputId) as HTMLInputElement | null;
        const stEl = document.getElementById(statusId);
        const raw = inpEl?.value ?? '';
        const res = await importSignedBackup(raw);
        if (!res.ok) {
          if (stEl) {
            stEl.style.color = '#ff8093';
            stEl.textContent = res.error;
          }
          return;
        }
        this.audio.play('rank_up');
        this.setSave(res.save);
        this.saveNow(true);
        this.engine.refreshLoadout();
        this.refreshLobbyMeta();
        this.renderSettingsPanel();
        if (this.profileScreen.classList.contains('active')) {
          this.renderProfileCombatSummary();
          this.renderAccountManageBox();
          this.renderProfileList();
        }
        if (stEl) {
          stEl.style.color = 'var(--lime)';
          stEl.textContent = `✅ Account "${res.save.nickname}" synced & restored!`;
        }
      });
    };
    bindSyncPair('btn-settings-export-sync', 'btn-settings-import-sync', 'input-settings-import-sync', 'settings-sync-status');
    bindSyncPair('btn-profile-export-sync', 'btn-profile-import-sync', 'input-profile-import-sync', 'profile-sync-status');

    // Global Modal Backdrop Click + Escape Dismiss (prevents stacked/stuck popups)
    const backdropModals: Array<{ el: HTMLElement | null; close: () => void }> = [
      { el: this.towerScreen, close: () => { this.towerScreen?.classList.remove('active'); this.titleScreen.classList.add('active'); this.engine.setModalOpen(false); } },
      { el: this.bountiesScreen, close: () => { this.bountiesScreen.classList.remove('active'); this.titleScreen.classList.add('active'); this.engine.setModalOpen(false); } },
      { el: this.badgesScreen, close: () => { this.badgesScreen.classList.remove('active'); this.titleScreen.classList.add('active'); this.engine.setModalOpen(false); } },
      { el: this.friendsScreen, close: () => { this.friendsScreen.classList.remove('active'); this.titleScreen.classList.add('active'); this.engine.setModalOpen(false); } },
      { el: this.clansScreen, close: () => { this.clansScreen.classList.remove('active'); this.titleScreen.classList.add('active'); this.engine.setModalOpen(false); } },
      { el: this.careerScreen, close: () => { this.careerScreen.classList.remove('active'); this.titleScreen.classList.add('active'); this.engine.setModalOpen(false); } },
      { el: this.dailyScreen, close: () => { this.dailyScreen.classList.remove('active'); this.titleScreen.classList.add('active'); this.engine.setModalOpen(false); } },
      { el: this.mailScreen, close: () => { this.mailScreen.classList.remove('active'); this.titleScreen.classList.add('active'); this.engine.setModalOpen(false); } },
      { el: this.giftScreen, close: () => { this.giftScreen.classList.remove('active'); this.titleScreen.classList.add('active'); this.engine.setModalOpen(false); } },
      { el: this.profileScreen, close: () => { this.profileScreen.classList.remove('active'); this.titleScreen.classList.add('active'); this.engine.setModalOpen(false); } },
      { el: this.battlepassScreen, close: () => { this.battlepassScreen.classList.remove('active'); this.titleScreen.classList.add('active'); this.engine.setModalOpen(false); } },
      { el: this.gunsScreen, close: () => { this.gunsScreen?.classList.remove('active'); this.titleScreen.classList.add('active'); this.engine.setModalOpen(false); } },
      { el: this.settingsScreen, close: () => this.closeSettingsModal() },
      { el: this.shopScreen, close: () => this.closeShop() },
      { el: this.customizeScreen, close: () => this.closeCustomize() },
      { el: this.adminScreen, close: () => this.closeAdminModal() },
      { el: this.tournamentScreen, close: () => { this.tournamentScreen.classList.remove('active'); this.titleScreen.classList.add('active'); this.engine.setModalOpen(false); } },
    ];
    for (const item of backdropModals) {
      item.el?.addEventListener('click', (e) => {
        if (e.target === e.currentTarget) {
          this.audio.play('ui');
          item.close();
        }
      });
    }
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      for (const item of backdropModals) {
        if (item.el?.classList.contains('active')) {
          item.close();
          break;
        }
      }
    });

    document.getElementById('btn-result-lobby')!.addEventListener('click', () => {
      this.audio.play('ui');
      this.resultScreen.classList.remove('active');
      this.engine.returnToLobby();
    });

    // Pause controls
    document.getElementById('btn-hud-pause')!.addEventListener('click', () => {
      this.audio.play('ui');
      this.engine.pause();
      this.pauseScreen.classList.add('active');
      this.syncMobileOverlayVisibility();
    });
    document.getElementById('btn-resume')!.addEventListener('click', () => {
      this.audio.play('ui');
      this.pauseScreen.classList.remove('active');
      this.engine.resume();
      this.syncMobileOverlayVisibility();
    });
    document.getElementById('btn-pause-restart')!.addEventListener('click', () => {
      this.audio.play('ui');
      this.pauseScreen.classList.remove('active');
      this.engine.startMatch();
    });
    document.getElementById('btn-pause-lobby')!.addEventListener('click', () => {
      this.audio.play('ui');
      this.pauseScreen.classList.remove('active');
      this.engine.returnToLobby();
    });

    this.soundBtn.addEventListener('click', () => {
      this.audio.unlockAndPlayBgm();
      const save = this.getSave();
      save.muted = !save.muted;
      this.audio.setMuted(save.muted);
      this.soundBtn.textContent = save.muted ? 'SFX: OFF' : 'SFX: ON';
      this.saveNow();
    });

    // Clickable HUD Ability Slots (mapped dynamically to save.equippedAbilities[0..4])
    this.slotDash.addEventListener('click', () => this.engine.triggerAbilitySlot(0));
    this.slotGravity.addEventListener('click', () => this.engine.triggerAbilitySlot(1));
    this.slotPulse.addEventListener('click', () => this.engine.triggerAbilitySlot(2));
    this.slotShield.addEventListener('click', () => this.engine.triggerAbilitySlot(3));
    this.slotBeam.addEventListener('click', () => this.engine.triggerAbilitySlot(4));

    this.engine.on('stateChange', (screen) => {
      this.setScreenVisible(screen);
      this.refreshLobbyMeta();
    });
    this.engine.on('hud', (snap) => this.updateHud(snap));
    this.engine.on('killFeed', (txt) => this.pushKillFeed(txt));
    this.engine.on('damagePopup', (p) => this.spawnDamagePopup(p));
    this.engine.on('hitmarker', (h) => this.flashHitmarker(h));
    this.engine.on('directionalDamage', (d) => this.spawnDirectionalDamageArc(d));
    this.engine.on('streakBanner', (b) => this.showStreakBanner(b));
    this.engine.on('matchEnd', (summary) => {
      if (summary.mode === 'tournament' && this.tournamentBracket) {
        this.handleTournamentMatchEnd(summary);
      } else {
        this.showMatchSummary(summary);
      }
    });
    this.engine.on('supplyDropClaimed', () => this.refreshLobbyMeta());
    this.engine.on('barrierShattered', () => this.refreshLobbyMeta());
    this.engine.on('kickedByOwner', ({ targetName, isPlayer }) => {
      if (isPlayer) {
        this.adminScreen.classList.remove('active');
        this.pauseScreen.classList.remove('active');
        this.engine.setModalOpen(false);
        this.showBroadcastBanner(
          'god',
          '⛔ KICKED BY OWNER',
          `${targetName} was disconnected from the match by the Owner.`,
        );
      } else {
        this.showBroadcastBanner(
          'server',
          '👢 KICKED BY OWNER',
          `${targetName} was removed from the match by the Owner.`,
        );
      }
    });
  }

  private bindMobileControls(): void {
    const joyZone = document.getElementById('mobile-joy-zone')!;
    const joyKnob = document.getElementById('mobile-joy-knob')!;
    const lookZone = document.getElementById('mobile-look-zone')!;
    const fireBtn = document.getElementById('btn-mob-fire')!;
    const jumpBtn = document.getElementById('btn-mob-jump')!;

    let joyPointerId: number | null = null;
    const maxR = 40;

    const updateJoy = (clientX: number, clientY: number) => {
      const rect = joyZone.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const d = Math.hypot(dx, dy);
      if (d > maxR && d > 0) {
        dx = (dx / d) * maxR;
        dy = (dy / d) * maxR;
      }
      joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
      const mag = Math.min(1, d / maxR);
      this.engine.setMobileMoveInput(dx / maxR, -dy / maxR);
      this.engine.setMobileSprint(mag > 0.8);
    };

    joyZone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.audio.unlockAndPlayBgm();
      joyPointerId = e.pointerId;
      joyZone.setPointerCapture(e.pointerId);
      updateJoy(e.clientX, e.clientY);
    });
    joyZone.addEventListener('pointermove', (e) => {
      if (e.pointerId === joyPointerId) updateJoy(e.clientX, e.clientY);
    });
    const resetJoy = (e: PointerEvent) => {
      if (e.pointerId !== joyPointerId) return;
      joyPointerId = null;
      joyKnob.style.transform = 'translate(0px, 0px)';
      this.engine.setMobileMoveInput(0, 0);
      this.engine.setMobileSprint(false);
    };
    joyZone.addEventListener('pointerup', resetJoy);
    joyZone.addEventListener('pointercancel', resetJoy);

    let lookPointerId: number | null = null;
    let lastLx = 0;
    let lastLy = 0;
    lookZone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.audio.unlockAndPlayBgm();
      lookPointerId = e.pointerId;
      lastLx = e.clientX;
      lastLy = e.clientY;
      lookZone.setPointerCapture(e.pointerId);
    });
    lookZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== lookPointerId) return;
      const dx = e.clientX - lastLx;
      const dy = e.clientY - lastLy;
      lastLx = e.clientX;
      lastLy = e.clientY;
      this.engine.applyMobileLook(dx, dy);
    });
    const endLook = (e: PointerEvent) => {
      if (e.pointerId === lookPointerId) lookPointerId = null;
    };
    lookZone.addEventListener('pointerup', endLook);
    lookZone.addEventListener('pointercancel', endLook);

    fireBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.audio.unlockAndPlayBgm();
      this.engine.setMobileFire(true);
    });
    const stopFire = () => this.engine.setMobileFire(false);
    fireBtn.addEventListener('pointerup', stopFire);
    fireBtn.addEventListener('pointercancel', stopFire);
    fireBtn.addEventListener('pointerleave', stopFire);

    jumpBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.audio.unlockAndPlayBgm();
      this.engine.triggerMobileJump();
    });

    const moreBtn = document.getElementById('btn-mob-more');
    const moreDrawer = document.getElementById('mobile-more-drawer');
    if (moreBtn && moreDrawer) {
      moreBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.audio.play('ui');
        moreDrawer.classList.toggle('active');
      });
    }
    const mobInspectBtn = document.getElementById('btn-mob-inspect');
    if (mobInspectBtn) {
      mobInspectBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        moreDrawer?.classList.remove('active');
        this.engine.triggerWeaponInspect();
      });
    }

    const slideBtn = document.getElementById('btn-mob-slide');
    if (slideBtn) {
      slideBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.audio.unlockAndPlayBgm();
        this.engine.triggerMobileSlide();
      });
    }

    const dashBtn = document.getElementById('btn-mob-dash');
    if (dashBtn) {
      dashBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.audio.unlockAndPlayBgm();
        this.engine.triggerDashRoll();
      });
    }

    const mobReloadBtn = document.getElementById('btn-mob-reload');
    if (mobReloadBtn) {
      mobReloadBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.audio.unlockAndPlayBgm();
        this.engine.triggerMobileReload();
      });
    }
    const mobMeleeBtn = document.getElementById('btn-mob-melee');
    if (mobMeleeBtn) {
      mobMeleeBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.audio.unlockAndPlayBgm();
        this.engine.triggerMeleeAttack();
      });
    }

    const mobGrenBtn = document.getElementById('btn-mob-gren');
    if (mobGrenBtn) {
      mobGrenBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.audio.unlockAndPlayBgm();
        this.engine.triggerMobileGrenade();
      });
    }

    const mobPlateBtn = document.getElementById('btn-mob-plate');
    if (mobPlateBtn) {
      mobPlateBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.audio.unlockAndPlayBgm();
        this.engine.useArmorPlate();
      });
    }

    const mobEmoteBtn = document.getElementById('btn-mob-emote');
    if (mobEmoteBtn) {
      mobEmoteBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.audio.unlockAndPlayBgm();
        this.emoteWheelOverlay.classList.add('active');
      });
    }

    document.getElementById('hud-ammo-box')?.addEventListener('click', () => {
      this.engine.startReload();
    });
    document.getElementById('hud-grenade-box')?.addEventListener('click', () => {
      this.engine.throwGrenade();
    });

    this.bindEntryGate();
  }

  private bindEntryGate(): void {
    const gate = this.entryGateScreen;
    if (!gate) return;
    const msgEl = document.getElementById('entry-auth-msg');
    const signInForm = document.getElementById('entry-signin-form');
    const createForm = document.getElementById('entry-create-form');
    const contBtn = document.getElementById('btn-entry-continue') as HTMLButtonElement | null;
    const guestBtn = document.getElementById('btn-entry-guest') as HTMLButtonElement | null;
    const signInBtn = document.getElementById('btn-entry-signin') as HTMLButtonElement | null;
    const createBtn = document.getElementById('btn-entry-create') as HTMLButtonElement | null;

    const setEntryMsg = (text: string, isError = true) => {
      if (!msgEl) return;
      msgEl.style.color = isError ? '#ff8093' : '#7df9ff';
      msgEl.textContent = text;
    };

    const safeAudio = (fn: () => void) => {
      try {
        fn();
      } catch {
        // Never block UI navigation if WebAudio is suspended or unavailable
      }
    };

    const enterMainMenu = () => {
      this.passedEntryGate = true;
      gate.classList.remove('active');
      this.titleScreen.classList.add('active');
      this.refreshLobbyMeta();
      void deliverPendingMailToSave(this.getSave())
        .then((hydrated) => {
          if (hydrated && hydrated.nickname === this.getSave().nickname) {
            this.setSave(hydrated);
            this.refreshLobbyMeta();
          }
        })
        .catch(() => {});
    };

    if (contBtn) {
      contBtn.addEventListener('click', () => {
        safeAudio(() => {
          this.audio.unlockAndPlayBgm();
          this.audio.play('ui');
        });
        if (isPlayerKickedForSession(this.getSave().nickname)) {
          setEntryMsg('⛔ Kicked by Owner — Blocked for this session!');
          return;
        }
        enterMainMenu();
      });
    }
    this.refreshEntryContinueButton();

    guestBtn?.addEventListener('click', () => {
      safeAudio(() => {
        this.audio.unlockAndPlayBgm();
        this.audio.play('ui');
      });
      const cur = this.getSave();
      if (!cur.nickname || cur.nickname === 'CHALLENGER') {
        cur.nickname = `GUEST_${Math.floor(1000 + Math.random() * 8999)}`;
        cur.arcadeTag = makeArcadeTag(cur.nickname);
        this.saveNow();
      }
      if (isPlayerKickedForSession(cur.nickname)) {
        setEntryMsg('⛔ Kicked by Owner — Blocked for this session!');
        return;
      }
      enterMainMenu();
    });

    document.querySelectorAll<HTMLButtonElement>('[data-entry-gender]').forEach((btn) => {
      btn.addEventListener('click', () => {
        safeAudio(() => this.audio.play('ui'));
        this.selectedEntryGender = btn.dataset.entryGender === 'female' ? 'female' : 'male';
        document.querySelectorAll('[data-entry-gender]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });

    document.querySelectorAll<HTMLButtonElement>('[data-create-gender]').forEach((btn) => {
      btn.addEventListener('click', () => {
        safeAudio(() => this.audio.play('ui'));
        this.selectedCreateGender = btn.dataset.createGender === 'female' ? 'female' : 'male';
        document.querySelectorAll('[data-create-gender]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });

    document.querySelectorAll<HTMLButtonElement>('[data-entry-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        safeAudio(() => this.audio.play('ui'));
        const tab = btn.dataset.entryTab;
        document.querySelectorAll('[data-entry-tab]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        setEntryMsg('');
        if (signInForm) signInForm.style.display = tab === 'signin' ? 'flex' : 'none';
        if (createForm) createForm.style.display = tab === 'create' ? 'flex' : 'none';
      });
    });

    const triggerEntrySignIn = async () => {
      safeAudio(() => this.audio.unlockAndPlayBgm());
      const nickInput = document.getElementById('entry-signin-nick') as HTMLInputElement | null;
      const pinInput = document.getElementById('entry-signin-pin') as HTMLInputElement | null;
      const nick = nickInput?.value ?? '';
      const pin = pinInput?.value ?? '';
      if (signInBtn) signInBtn.disabled = true;
      try {
        const res = await signInArcadeAccount(nick, pin);
        if (!res.ok) {
          setEntryMsg(res.error, true);
          return;
        }
        if (isPlayerKickedForSession(res.save.nickname)) {
          setEntryMsg('⛔ Kicked by Owner — Blocked for this session!', true);
          return;
        }
        safeAudio(() => this.audio.play('rank_up'));
        this.setSave(res.save);
        this.engine.refreshLoadout();
        enterMainMenu();
      } catch (err) {
        setEntryMsg(`Sign in failed: ${err instanceof Error ? err.message : 'Please try again.'}`, true);
      } finally {
        if (signInBtn) signInBtn.disabled = false;
      }
    };
    signInBtn?.addEventListener('click', () => void triggerEntrySignIn());
    document.getElementById('entry-signin-nick')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') void triggerEntrySignIn();
    });
    document.getElementById('entry-signin-pin')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') void triggerEntrySignIn();
    });

    const triggerEntryCreate = async () => {
      safeAudio(() => this.audio.unlockAndPlayBgm());
      const nickInput = document.getElementById('entry-create-nick') as HTMLInputElement | null;
      const pinInput = document.getElementById('entry-create-pin') as HTMLInputElement | null;
      const nick = nickInput?.value ?? '';
      const pin = pinInput?.value ?? '';
      if (createBtn) createBtn.disabled = true;
      try {
        const res = await createArcadeAccount(nick, pin, this.selectedEntryGender);
        if (!res.ok) {
          setEntryMsg(res.error, true);
          return;
        }
        safeAudio(() => this.audio.play('rank_up'));
        this.setSave(res.save);
        this.engine.refreshLoadout();
        enterMainMenu();
      } catch (err) {
        setEntryMsg(`Account creation failed: ${err instanceof Error ? err.message : 'Please try again.'}`, true);
      } finally {
        if (createBtn) createBtn.disabled = false;
      }
    };
    createBtn?.addEventListener('click', () => void triggerEntryCreate());
    document.getElementById('entry-create-nick')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') void triggerEntryCreate();
    });
    document.getElementById('entry-create-pin')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') void triggerEntryCreate();
    });
  }

  private refreshEntryContinueButton(): void {
    const contBtn = document.getElementById('btn-entry-continue') as HTMLButtonElement | null;
    if (!contBtn) return;
    const save = this.getSave();
    const hasProgress =
      save.matches > 0 ||
      save.coins !== 160 ||
      save.mmr !== 1000 ||
      (save.unlockedWeapons?.length ?? 2) > 2 ||
      (save.unlockedPets?.length ?? 1) > 1 ||
      save.nickname.startsWith('GUEST_');
    const isNamedAccount = Boolean(save.nickname) && save.nickname !== 'CHALLENGER';
    if (save.nickname && (isNamedAccount || hasProgress)) {
      contBtn.style.display = 'inline-block';
      contBtn.textContent = `▶ CONTINUE AS ${save.nickname}`;
    } else {
      contBtn.style.display = 'none';
    }
  }

  private syncMobileOverlayVisibility(): void {
    const pref = this.getSave().settings?.mobileControls ?? 'auto';
    const isPlaying = this.currentScreen === 'playing' && !this.pauseScreen.classList.contains('active');
    const isTouchDevice = 'ontouchstart' in window && navigator.maxTouchPoints > 0;
    const hasNativeTouchGamepad = Boolean(window.pillowfort?.gamepad) && isTouchDevice;

    const showCustom =
      isPlaying &&
      (pref === 'on' || (pref === 'auto' && isTouchDevice && !hasNativeTouchGamepad));

    this.mobileOverlay.classList.toggle('active', showCustom);
  }

  private renderMapSelector(): void {
    const container = document.getElementById('title-map-selector')!;
    const activeMap = this.engine.getRoomConfig().mapId;
    container.innerHTML = '';

    for (const m of MAPS) {
      const card = document.createElement('button');
      card.type = 'button';
      card.dataset.mapId = m.id;
      card.title = m.subtitle;
      card.className = `map-card${m.meleeOnly ? ' melee-only' : ''}${m.id === activeMap ? ' active' : ''}`;
      const hex = `#${m.themeColor.toString(16).padStart(6, '0')}`;
      const badgeHtml = m.meleeOnly
        ? `<span class="tag-chip melee-badge">⚔️ ${m.badge}</span>`
        : `<span class="tag-chip" style="color:${hex};font-size:9px">${m.badge}</span>`;
      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
          <span class="map-card-title" style="color:${hex}">${m.meleeOnly ? '⚔️ ' : ''}${m.name}</span>
          ${badgeHtml}
        </div>
        <div class="map-card-sub">${m.specialty}</div>
      `;
      card.addEventListener('click', () => {
        this.audio.unlockAndPlayBgm();
        this.audio.play('ui');
        const save = this.getSave();
        save.selectedMap = m.id;
        this.saveNow();
        this.engine.setMap(m.id);
        this.renderMapSelector();
        this.updateLobbyWeaponSummary();
      });
      container.appendChild(card);
    }
  }

  private updateLobbyWeaponSummary(): void {
    const save = this.getSave();
    const curMap = getMapById(this.engine.getRoomConfig().mapId);
    const titleGunPill = document.getElementById('title-equipped-gun');
    const titleGunName = document.getElementById('title-gun-name');
    const dockGunSub = document.getElementById('lobby-dock-gun-sub');

    if (curMap.meleeOnly) {
      const mId =
        save.equippedMeleeWeapon && MELEE_WEAPONS.some((m) => m.id === save.equippedMeleeWeapon)
          ? save.equippedMeleeWeapon
          : 'cyber_katana';
      const eqM = getMeleeWeaponById(mId);
      if (titleGunName) titleGunName.textContent = `⚔️ ${eqM.name.toUpperCase()} (MELEE ONLY)`;
      if (dockGunSub) dockGunSub.textContent = `⚔️ ${eqM.name.toUpperCase()}`;
      if (titleGunPill) {
        titleGunPill.classList.add('melee-only');
        titleGunPill.title = 'Blade Sanctum Melee Loadout — Click to Open Melee Shop';
      }
    } else {
      const eqW = getWeaponById(save.equippedWeapon ?? 'rifle');
      if (titleGunName) titleGunName.textContent = eqW.name.toUpperCase();
      if (dockGunSub) dockGunSub.textContent = eqW.name.toUpperCase();
      if (titleGunPill) {
        titleGunPill.classList.remove('melee-only');
        titleGunPill.title = 'Open Gun Inventory (1-Gun Match Loadout)';
      }
    }
  }

  private selectMode(mode: GameMode): void {
    this.engine.setRoomConfig({ mode });
    document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === mode);
    });
    document.getElementById('private-room-box')!.classList.toggle('active', mode === 'private');
    const isSpire = mode === 'apex_spire';
    const mapSection = document.getElementById('lobby-map-section');
    const spireCard = document.getElementById('lobby-spire-card');
    if (mapSection) mapSection.style.display = isSpire ? 'none' : 'block';
    if (spireCard) spireCard.classList.toggle('active', isSpire);
    this.refreshSpireLobbyCard();

    const playBtnLabel = document.getElementById('btn-play-label') ?? document.getElementById('btn-play');
    if (playBtnLabel) {
      playBtnLabel.textContent =
        mode === 'tournament'
          ? '🏆 OPEN BRACKET'
          : mode === 'bounty'
            ? '🎯 HUNT BOUNTIES'
            : mode === 'boss_raid'
              ? '👹 JOIN BOSS RAID'
              : isSpire
                ? `🗼 ENTER FLOOR ${this.engine.getTowerFloor()}`
                : 'PLAY NOW';
    }
    const modeDescEl = document.getElementById('mode-desc-pill');
    if (modeDescEl) {
      const MODE_DESCS: Record<GameMode, string> = {
        solo: '⚔️ Last operative standing wins as the Energy Zone closes in!',
        teams: '🛡️ 6v6 Squad Battle — Coordinate with allies to eliminate the opposing squad!',
        bounty: `🎯 BOUNTY HUNTER: Eliminate your designated marked target for +${BOUNTY_GEM_REWARD} 💎 Gems per bounty!`,
        koth: '🚩 Capture & hold the central hill to reach 100 points first!',
        escalation: '🔫 Cycle through 6 weapon tiers by scoring eliminations!',
        blitz: '⚡ Fast-shrinking storm & rapid combat for quick high-octane matches!',
        boss_raid: '👹 BOSS RAID (2H CYCLE): Battle the multi-phase Apex Vortex Titan for rare Coins, Gems, Cores & Charms!',
        apex_spire: '🗼 APEX SPIRE (SOLO TOWER): Clear every floor wave to spawn the Ascend Portal and teleport up floor by floor!',
        tournament: '🏆 8-Contender knockout bracket — Win 3 rounds for Grand Champion rewards!',
        private: '🔒 Custom lobby with configurable bots, team format, and room code!',
        training: '🎯 Open firing range with infinite ammo, DPS meter, and target dummies!',
      };
      modeDescEl.textContent = MODE_DESCS[mode] ?? MODE_DESCS.solo;
      modeDescEl.style.borderColor = mode === 'bounty' || mode === 'boss_raid' ? 'var(--yellow)' : mode === 'apex_spire' ? '#a855f7' : '';
      modeDescEl.style.color = mode === 'bounty' || mode === 'boss_raid' ? '#ffe98a' : '';
    }
    this.refreshInvitedLine();
    if (mode === 'boss_raid') this.updateBossRaidCountdownPill();
  }

  private refreshSpireLobbyCard(): void {
    const floor = this.engine.getTowerFloor();
    const save = this.getSave();
    const best = Math.max(1, save.bestTowerFloor ?? 1);
    const waveCount = Math.min(10, 3 + Math.floor(floor * 0.75));
    const hasWarden = floor % 3 === 0;
    const flEl = document.getElementById('lobby-spire-floor');
    const prevEl = document.getElementById('lobby-spire-preview');
    if (flEl) flEl.textContent = `FLOOR ${floor}`;
    if (prevEl) {
      prevEl.textContent = `Best: FL.${best} · Wave: ${waveCount} Monsters${hasWarden ? ' + WARDEN' : ''} · Portal teleports to FL.${floor + 1}!`;
    }
  }

  private refreshCloudStatusUi(): void {
    const ac = getAntiCheatStatus();
    const acPill = document.getElementById('title-ac-pill');
    if (acPill) {
      if (ac.tamperDetected) {
        acPill.classList.add('warn');
        acPill.classList.remove('cloud');
        acPill.textContent = '⚠️ TAMPER BLOCKED';
        acPill.title = 'Save signature mismatch blocked — verified backup restored';
      } else {
        acPill.classList.remove('warn');
        acPill.classList.add('cloud');
        acPill.textContent = '💾 DATA SAVER';
        acPill.title = `Local Data Saver Active (${this.getSave().nickname}) — Click to Open Profile & Sync Code`;
      }
    }
  }

  private generateRoomCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
  }

  private syncPrivateRoomCodeFromInput(): void {
    const input = document.getElementById('input-room-code') as HTMLInputElement;
    const clean = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    if (clean.length >= 4) {
      this.engine.setRoomConfig({ roomCode: clean });
    }
  }

  private refreshInvitedLine(): void {
    const cfg = this.engine.getRoomConfig();
    const el = document.getElementById('room-invited-line')!;
    if (cfg.invitedFriends.length === 0) {
      el.textContent = 'Invited Friends: None yet — invite from Friends menu!';
    } else {
      el.textContent = `Invited Friends in Room (${cfg.roomCode}): ${cfg.invitedFriends.join(', ')}`;
    }
  }

  private setScreenVisible(screen: ScreenState): void {
    this.currentScreen = screen;
    this.uiLayer.style.display = screen === 'playing' ? 'flex' : 'none';
    this.fpsCrosshair.style.display = screen === 'playing' ? 'block' : 'none';
    const reloadSvg = document.getElementById('crosshair-reload-svg');
    if (reloadSvg && screen !== 'playing') {
      reloadSvg.classList.remove('active');
    }
    if (screen === 'title') {
      this.entryGateScreen?.classList.toggle('active', !this.passedEntryGate);
      this.titleScreen.classList.toggle('active', this.passedEntryGate);
    } else {
      this.entryGateScreen?.classList.remove('active');
      this.titleScreen.classList.remove('active');
    }
    if (screen !== 'playing') {
      this.pauseScreen.classList.remove('active');
      this.stormVignette.classList.remove('danger');
      this.lockHint.classList.remove('active');
      this.countdownBanner.classList.remove('active');
      this.comboWidget.classList.remove('active');
      this.emoteWheelOverlay.classList.remove('active');
      this.killCamBanner.classList.remove('active');
      document.getElementById('mobile-more-drawer')?.classList.remove('active');
      this.raidHudEl?.classList.remove('active');
      this.towerHudPillEl?.classList.remove('active');
      this.towerPortalPromptEl?.classList.remove('active');
      this.towerTeleportOverlayEl?.classList.remove('active');
      this.victorySlamBanner?.classList.remove('active');
      this.tutorialHud?.classList.remove('active');
      document.getElementById('broadcast-banner')?.classList.remove('active');
      window.clearTimeout(this.broadcastTimer);
      document.getElementById('elim-streak-banner')?.classList.remove('active');
      this.espCanvas.style.display = 'none';
    } else {
      const save = this.getSave();
      if (this.forceTutorialOnStart || (!save.tutorialCompleted && (save.matches ?? 0) === 0)) {
        this.forceTutorialOnStart = false;
        this.showTutorialStep(1);
      }
    }
    if (screen === 'playing') {
      document.getElementById('broadcast-banner')?.classList.remove('active');
      window.clearTimeout(this.broadcastTimer);
      this.preview3d.unmount();
      this.resultScreen.classList.remove('active');
      this.tournamentScreen.classList.remove('active');
      this.shopScreen.classList.remove('active');
      this.customizeScreen.classList.remove('active');
      this.battlepassScreen.classList.remove('active');
      this.badgesScreen.classList.remove('active');
      this.profileScreen.classList.remove('active');
      this.adminScreen.classList.remove('active');
      this.friendsScreen.classList.remove('active');
      this.clansScreen.classList.remove('active');
      this.bountiesScreen.classList.remove('active');
      this.careerScreen.classList.remove('active');
      this.dailyScreen.classList.remove('active');
      this.mailScreen.classList.remove('active');
      this.giftScreen.classList.remove('active');
      this.settingsScreen.classList.remove('active');
      this.towerScreen?.classList.remove('active');
    }
    this.syncMobileOverlayVisibility();
  }

  refreshLobbyMeta(): void {
    this.refreshEntryContinueButton();
    const save = this.getSave();
    const pet = getPetById(save.equippedPet);
    const stars = save.petStars?.[pet.id] ?? 1;
    const rank = getRankLabel(save.mmr);
    const botTier = getRankBotTitle(save.mmr);
    const clan = this.getActiveClan(save);
    const wSkin = getWeaponSkinById(save.equippedWeaponSkin);
    const isAdmin = this.ownerUnlocked || isAppointedAdmin(save.nickname);
    const titleDef = getTitleById(save.equippedTitle ?? 'vortex_rookie');
    const lvlInfo = getPlayerLevelInfo(save.xp ?? 0);
    syncLevelMilestoneBadges(save);

    document.getElementById('title-nickname')!.textContent = clan ? `[${clan.tag}] ${save.nickname}` : save.nickname;
    document.getElementById('title-tag')!.textContent = save.arcadeTag;
    document.getElementById('title-bot-tier')!.textContent = botTier;
    const streakChip = document.getElementById('title-streak-chip');
    if (streakChip) {
      streakChip.textContent = `🔥 DAY ${save.dailyStreak ?? 1}`;
    }
    const titleChip = document.getElementById('title-player-title');
    if (titleChip) {
      titleChip.textContent = titleDef.label;
      titleChip.style.color = titleDef.color;
    }
    document.getElementById('title-rank')!.textContent = `${rank} (${save.mmr} RP)`;
    const titleRankSvg = document.getElementById('title-rank-svg');
    if (titleRankSvg) titleRankSvg.innerHTML = renderRankBadgeSvg(save.mmr, 24);
    this.updateLobbyWeaponSummary();
    const lvlChipEl = document.getElementById('title-level-chip');
    if (lvlChipEl) lvlChipEl.textContent = `LV.${lvlInfo.level}/${MAX_PLAYER_LEVEL}`;
    document.getElementById('title-wins')!.textContent = String(save.wins);
    document.getElementById('title-kills')!.textContent = String(save.totalElims);
    document.getElementById('title-coins')!.textContent = String(save.coins);
    const titleGems = document.getElementById('title-gems');
    if (titleGems) titleGems.textContent = String(save.gems ?? 0);
    const titleTickets = document.getElementById('title-tickets');
    if (titleTickets) titleTickets.textContent = String(save.spinTickets ?? 0);

    const lvlChip = document.getElementById('title-level-chip');
    const xpFill = document.getElementById('title-xp-fill');
    const xpText = document.getElementById('title-xp-text');
    if (lvlChip) lvlChip.textContent = `LV.${lvlInfo.level}`;
    if (xpFill) xpFill.style.width = `${lvlInfo.pct}%`;
    if (xpText) xpText.textContent = `${lvlInfo.currentXp}/${lvlInfo.nextXp} XP`;

    document.getElementById('title-pet')!.textContent = `${pet.name} (${pet.rarity} ★${stars})`;

    // Showcase Equipped Badges on Lobby Card
    const badgesRow = document.getElementById('title-badges-row')!;
    badgesRow.innerHTML = '';
    const equippedIds = (save.equippedBadges ?? []).slice(0, 3);
    for (const bid of equippedIds) {
      const b = getBadgeById(bid);
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'lobby-badge-chip';
      chip.title = `${b.name}: ${b.desc} (Click to manage Badges)`;
      chip.innerHTML = `<span class="lobby-badge-ico">${renderBadgeSvg(b)}</span><span>${b.name}</span>`;
      chip.addEventListener('click', () => {
        this.audio.unlockAndPlayBgm();
        this.audio.play('ui');
        this.openBadgesModal('title');
      });
      badgesRow.appendChild(chip);
    }

    const c = save.customization;
    const bodyLabel = c.bodyStyle === 'female' ? 'Female/Slim' : 'Male/Athletic';
    document.getElementById('title-custom-summary')!.textContent =
      `${bodyLabel} · ${c.outfitType.replace('_', ' ').toUpperCase()} · ${c.pantsType.replace('_', ' ').toUpperCase()} · ${wSkin.name}`;

    const towerLobbyPill = document.getElementById('tower-lobby-pill');
    if (towerLobbyPill) {
      towerLobbyPill.textContent = `FL.${Math.max(1, save.bestTowerFloor ?? 1)}`;
    }
    if (save.selectedMap && save.selectedMap !== this.engine.getRoomConfig().mapId) {
      this.engine.setMap(save.selectedMap);
    }
    this.renderMapSelector();
    const activeMode = this.engine.getRoomConfig().mode;
    const isSpire = activeMode === 'apex_spire';
    const mapSection = document.getElementById('lobby-map-section');
    const spireCard = document.getElementById('lobby-spire-card');
    if (mapSection) mapSection.style.display = isSpire ? 'none' : 'block';
    if (spireCard) spireCard.classList.toggle('active', isSpire);
    this.refreshSpireLobbyCard();
    this.updateBossRaidCountdownPill();

    const presetBar = document.getElementById('lobby-quick-presets');
    if (presetBar) {
      const presets = save.loadoutPresets ?? [null, null, null];
      presetBar.innerHTML = `<span style="font-size:10px;font-weight:800;color:#93c5fd">LOADOUTS:</span>`;
      for (let i = 0; i < 3; i++) {
        const pr = presets[i] ?? null;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `comic-btn small ${pr ? 'cyan' : 'dark'}`;
        btn.style.cssText = 'padding:2px 7px;font-size:10px';
        btn.textContent = pr ? `${i + 1}: ${pr.name.slice(0, 8)}` : `${i + 1}: EMPTY`;
        btn.title = pr ? `1-Tap Loadout Preset ${i + 1}: ${pr.name}` : `Save Preset ${i + 1} in Customize`;
        btn.addEventListener('click', () => {
          this.audio.play('ui');
          if (!pr) {
            this.openCustomize();
            return;
          }
          this.applyLoadoutPreset(save, pr);
          this.saveNow();
          this.engine.refreshLoadout();
          this.refreshLobbyMeta();
        });
        presetBar.appendChild(btn);
      }
    }

    this.refreshCloudStatusUi();
    const adminBtn = document.getElementById('btn-title-admin')!;
    adminBtn.textContent = this.ownerUnlocked ? '🔑 OWNER' : isAdmin ? '🛡️ ADMIN' : '🔑 OWNER';

    const today = getTodayDateKey();
    const dailyNotif = document.getElementById('daily-notif');
    if (dailyNotif) {
      const canClaimDaily = save.dailyClaimedDate !== today;
      dailyNotif.classList.toggle('active', canClaimDaily);
      dailyNotif.textContent = '!';
    }

    const spinNotif = document.getElementById('spin-daily-notif');
    if (spinNotif) {
      const canSpinToday = save.lastSpinDate !== today;
      spinNotif.classList.toggle('active', canSpinToday);
      spinNotif.textContent = '1';
    }

    const mailUnread = (save.mailbox ?? []).filter((m) => !m.claimed || !m.read).length;
    const mailNotif = document.getElementById('mail-notif');
    if (mailNotif) {
      mailNotif.classList.toggle('active', mailUnread > 0);
      mailNotif.textContent = String(mailUnread);
    }

    const claimableCount = save.dailyBounties.filter((b) => !b.claimed && b.progress >= b.target).length;
    const notif = document.getElementById('bounties-notif')!;
    notif.classList.toggle('active', claimableCount > 0);
    notif.textContent = String(claimableCount);

    const bpProg = getBattlePassProgress(save.seasonXp);
    const claimableBp = BATTLE_PASS_TIERS.filter(
      (t) => bpProg.tier >= t.tier && !save.claimedBattlePassTiers.includes(t.tier),
    ).length;
    const bpNotif = document.getElementById('bp-notif')!;
    bpNotif.classList.toggle('active', claimableBp > 0);
    bpNotif.textContent = String(claimableBp);

    const claimableAch = ACHIEVEMENTS.filter(
      (a) => !save.claimedAchievements.includes(a.id) && getAchievementProgress(a, save) >= a.target,
    ).length;
    const badgesNotif = document.getElementById('badges-notif')!;
    badgesNotif.classList.toggle('active', claimableAch > 0);
    badgesNotif.textContent = String(claimableAch);

    this.coinsEl.textContent = String(save.coins);
    const hudGems = document.getElementById('hud-gems');
    if (hudGems) hudGems.textContent = String(save.gems ?? 0);
    this.rankPill.textContent = rank;
    const petVar = save.petVariants?.[pet.id] ?? 'Normal';
    const varTag = petVar === 'Diamond' ? ' 💎' : petVar === 'Golden' ? ' ✨' : '';
    this.hudPetName.textContent = `${pet.name.toUpperCase()}${varTag} ★${stars}`;
    this.hudPetBonus.textContent = pet.bonusText;
    this.soundBtn.textContent = save.muted ? 'SFX: OFF' : 'SFX: ON';
    this.applyCrosshairSettings();
    this.renderMapSelector();
    this.renderServerSelector();
  }

  // =========================================================
  // DAILY LOGIN REWARDS STREAK CALENDAR
  // =========================================================
  private openDailyModal(): void {
    this.titleScreen.classList.remove('active');
    this.dailyScreen.classList.add('active');
    this.engine.setModalOpen(true);
    this.renderDailyModal();
  }

  private renderDailyModal(): void {
    const save = this.getSave();
    const today = getTodayDateKey();
    const alreadyClaimed = save.dailyClaimedDate === today;
    const curDay = Math.max(1, Math.min(7, save.dailyStreak ?? 1));

    const meta = document.getElementById('daily-streak-meta')!;
    meta.innerHTML = `Active Login Streak: <b style="color:var(--yellow)">🔥 Day ${curDay}</b> · Log in daily for escalating Coins, Gems, and Lucky Spin Tickets!`;

    const grid = document.getElementById('daily-streak-grid')!;
    grid.innerHTML = '';

    for (const d of DAILY_STREAK_REWARDS) {
      const isDone = d.day < curDay || (d.day === curDay && alreadyClaimed);
      const isToday = d.day === curDay && !alreadyClaimed;
      const box = document.createElement('div');
      box.className = `streak-day${isDone ? ' claimed' : isToday ? ' ready' : ''}${d.day === 7 ? ' jackpot' : ''}`;
      box.innerHTML = `
        <span class="rarity-tag ${d.day === 7 ? 'Mythic' : d.day >= 5 ? 'Epic' : d.day >= 3 ? 'Rare' : 'Common'}">${isDone ? '✓ CLAIMED' : isToday ? 'TODAY' : `DAY ${d.day}`}</span>
        <div class="item-name" style="font-size:16px">${d.label}</div>
        <div style="font-size:12px;color:var(--yellow);font-weight:700">+${d.coins} 🪙</div>
        <div style="font-size:12px;color:#7df9ff;font-weight:700">+${d.gems} 💎</div>
        ${d.spinTickets > 0 ? `<div style="font-size:11px;color:var(--magenta);font-weight:700">+${d.spinTickets} 🎟️ SPIN</div>` : ''}
      `;
      grid.appendChild(box);
    }

    const claimBtn = document.getElementById('btn-daily-claim') as HTMLButtonElement;
    claimBtn.disabled = alreadyClaimed;
    claimBtn.textContent = alreadyClaimed
      ? '✓ TODAY\'S REWARD ALREADY CLAIMED'
      : `🎁 CLAIM DAY ${curDay} REWARD`;
  }

  private claimDailyStreak(): void {
    const save = this.getSave();
    const today = getTodayDateKey();
    if (save.dailyClaimedDate === today) return;
    const curDay = Math.max(1, Math.min(7, save.dailyStreak ?? 1));
    const reward = DAILY_STREAK_REWARDS[curDay - 1] ?? DAILY_STREAK_REWARDS[0];
    save.dailyClaimedDate = today;
    save.coins += reward.coins;
    save.gems = (save.gems ?? 0) + reward.gems;
    save.spinTickets = (save.spinTickets ?? 0) + reward.spinTickets;
    addPlayerXp(save, 60 + curDay * 15);
    this.audio.play(curDay === 7 ? 'jackpot' : 'gem');
    this.saveNow();
    this.refreshLobbyMeta();
    this.renderDailyModal();
    this.showBroadcastBanner(
      'server',
      `🎁 DAY ${curDay} STREAK CLAIMED!`,
      `+${reward.coins} Coins · +${reward.gems} Gems${reward.spinTickets > 0 ? ` · +${reward.spinTickets} Spin Tickets` : ''}!`,
    );
  }

  // =========================================================
  // OPERATIVE MAILBOX (GIFTS & CLAN INVITES)
  // =========================================================
  private async openMailModal(): Promise<void> {
    const hydrated = await deliverPendingMailToSave(this.getSave());
    this.setSave(hydrated);
    this.titleScreen.classList.remove('active');
    this.mailScreen.classList.add('active');
    this.engine.setModalOpen(true);
    this.renderMailList();
  }

  private applyMailGift(save: SaveData, mail: MailMessage): boolean {
    if (mail.claimed || !mail.gift) return false;
    mail.claimed = true;
    mail.read = true;
    if (mail.gift.coins) save.coins += mail.gift.coins;
    if (mail.gift.gems) save.gems = (save.gems ?? 0) + mail.gift.gems;
    if (mail.gift.spinTickets) save.spinTickets = (save.spinTickets ?? 0) + mail.gift.spinTickets;
    if (mail.gift.weaponSkinId) {
      if (!save.unlockedWeaponSkins.includes(mail.gift.weaponSkinId)) {
        save.unlockedWeaponSkins.push(mail.gift.weaponSkinId);
      } else {
        save.coins += 120;
      }
    }
    if (mail.gift.weaponId) {
      if (!save.unlockedWeapons.includes(mail.gift.weaponId)) save.unlockedWeapons.push(mail.gift.weaponId);
      else save.coins += 150;
    }
    if (mail.gift.meleeWeaponId) {
      if (!save.unlockedMeleeWeapons) save.unlockedMeleeWeapons = ['tactical_knife'];
      if (!save.unlockedMeleeWeapons.includes(mail.gift.meleeWeaponId)) save.unlockedMeleeWeapons.push(mail.gift.meleeWeaponId);
      else save.coins += 150;
    }
    if (mail.gift.meleeSkinId) {
      if (!save.unlockedMeleeSkins) save.unlockedMeleeSkins = ['steel_edge'];
      if (!save.unlockedMeleeSkins.includes(mail.gift.meleeSkinId)) save.unlockedMeleeSkins.push(mail.gift.meleeSkinId);
      else save.coins += 120;
    }
    if (mail.gift.skinId) {
      if (!save.unlockedSkins.includes(mail.gift.skinId)) save.unlockedSkins.push(mail.gift.skinId);
      else save.coins += 120;
    }
    if (mail.gift.outfitId) {
      if (!save.unlockedOutfits) save.unlockedOutfits = ['jacket', 'dress', 'sundress', 'shirt', 'hoodie'];
      if (!save.unlockedOutfits.includes(mail.gift.outfitId)) save.unlockedOutfits.push(mail.gift.outfitId);
    }
    if (mail.gift.petId) {
      if (!save.unlockedPets.includes(mail.gift.petId)) {
        save.unlockedPets.push(mail.gift.petId);
        save.petStars = save.petStars ?? {};
        save.petCopies = save.petCopies ?? {};
        save.petVariants = save.petVariants ?? {};
        const pDef = getPetById(mail.gift.petId);
        save.petStars[mail.gift.petId] = pDef.ownerKillOnly ? 3 : 1;
        save.petCopies[mail.gift.petId] = pDef.ownerKillOnly ? 3 : 1;
        save.petVariants[mail.gift.petId] = pDef.ownerKillOnly ? 'Golden' : 'Normal';
      } else {
        save.petStars[mail.gift.petId] = Math.min(10, (save.petStars[mail.gift.petId] ?? 1) + 1);
        save.petCopies[mail.gift.petId] = (save.petCopies[mail.gift.petId] ?? 1) + 1;
      }
    }
    if (mail.gift.petSkinId) {
      if (!save.unlockedPetSkins) save.unlockedPetSkins = ['classic'];
      if (!save.unlockedPetSkins.includes(mail.gift.petSkinId)) save.unlockedPetSkins.push(mail.gift.petSkinId);
    }
    if (mail.gift.ownerPack) {
      applyOwnerPackToSave(save, mail.gift.ownerPack as AdminGrantPackCategory);
    }
    return true;
  }

  private renderMailList(): void {
    const save = this.getSave();
    const list = document.getElementById('mail-list')!;
    const meta = document.getElementById('mail-meta')!;
    const mails = save.mailbox ?? [];
    const unclaimedCount = mails.filter((m) => !m.claimed).length;
    meta.innerHTML = `Messages: <b style="color:var(--cyan)">${mails.length}</b> · Unclaimed Gifts / Invites: <b style="color:var(--yellow)">${unclaimedCount}</b>`;
    list.innerHTML = '';

    if (mails.length === 0) {
      list.innerHTML = '<div style="text-align:center;padding:24px;color:#8fa3cf;font-size:13px">Your Mailbox is empty! Send gifts from Friends or receive Clan Invites here.</div>';
      return;
    }

    for (const m of mails) {
      const row = document.createElement('div');
      row.className = `list-row mail-row${!m.claimed || !m.read ? ' unread' : ''}`;
      const giftBadges: string[] = [];
      if (m.gift?.coins) giftBadges.push(`+${m.gift.coins} 🪙`);
      if (m.gift?.gems) giftBadges.push(`+${m.gift.gems} 💎`);
      if (m.gift?.spinTickets) giftBadges.push(`+${m.gift.spinTickets} 🎟️`);
      if (m.gift?.weaponId) giftBadges.push(`🔫 ${getWeaponById(m.gift.weaponId).name}`);
      if (m.gift?.meleeWeaponId) giftBadges.push(`⚔️ ${getMeleeWeaponById(m.gift.meleeWeaponId).name}`);
      if (m.gift?.meleeSkinId) giftBadges.push(`🗡️ ${getMeleeSkinById(m.gift.meleeSkinId).name}`);
      if (m.gift?.weaponSkinId) giftBadges.push(`🎨 ${getWeaponSkinById(m.gift.weaponSkinId).name}`);
      if (m.gift?.skinId) giftBadges.push(`🦸 ${getSkinById(m.gift.skinId).name}`);
      if (m.gift?.petId) giftBadges.push(`🐾 ${getPetById(m.gift.petId).name}`);
      if (m.gift?.petSkinId) giftBadges.push(`✨ ${getPetSkinById(m.gift.petSkinId).name}`);
      if (m.gift?.ownerPack) giftBadges.push(`👑 OWNER PACK`);

      row.innerHTML = `
        <div style="flex:1;min-width:220px">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <span class="rarity-tag ${m.type === 'clan_invite' ? 'Epic' : m.type === 'gift' ? 'Mythic' : 'Rare'}">${m.type === 'clan_invite' ? 'CLAN INVITE' : m.type === 'gift' ? 'GIFT' : 'NOTICE'}</span>
            <strong style="font-family:var(--font-display);font-size:18px;color:var(--cream)">${m.title}</strong>
          </div>
          <div style="font-size:12px;color:#cfe6ff;margin-top:3px">${m.body}</div>
          <div style="font-size:11px;color:#93a8d4;margin-top:3px">From: <b>${m.from}</b> ${giftBadges.length > 0 ? `· Contains: <span style="color:var(--yellow)">${giftBadges.join(' · ')}</span>` : ''}</div>
        </div>
      `;

      const btns = document.createElement('div');
      btns.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap';

      if (m.type === 'clan_invite' && !m.claimed && m.clanId) {
        const accBtn = document.createElement('button');
        accBtn.type = 'button';
        accBtn.className = 'comic-btn small lime';
        accBtn.textContent = '✓ JOIN CLAN';
        accBtn.addEventListener('click', () => {
          m.claimed = true;
          m.read = true;
          save.clanId = m.clanId!;
          save.claimedTop5Reward = false;
          this.audio.play('rank_up');
          this.saveNow();
          this.refreshLobbyMeta();
          this.renderMailList();
        });
        btns.appendChild(accBtn);
      } else if (m.gift && !m.claimed) {
        const claimBtn = document.createElement('button');
        claimBtn.type = 'button';
        claimBtn.className = 'comic-btn small lime';
        claimBtn.textContent = '🎁 CLAIM';
        claimBtn.addEventListener('click', () => {
          this.applyMailGift(save, m);
          this.audio.play('gem');
          this.saveNow();
          this.refreshLobbyMeta();
          this.renderMailList();
        });
        btns.appendChild(claimBtn);
      }

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'comic-btn small dark';
      delBtn.textContent = '✕';
      delBtn.title = 'Delete Message';
      delBtn.addEventListener('click', () => {
        save.mailbox = (save.mailbox ?? []).filter((item) => item.id !== m.id);
        this.audio.play('ui');
        this.saveNow();
        this.refreshLobbyMeta();
        this.renderMailList();
      });
      btns.appendChild(delBtn);

      row.appendChild(btns);
      list.appendChild(row);
    }
  }

  // =========================================================
  // PLAYER GIFTING MODAL
  // =========================================================
  private openGiftModal(prefillNickname = ''): void {
    const inp = document.getElementById('input-gift-target') as HTMLInputElement;
    if (prefillNickname) inp.value = prefillNickname;
    document.getElementById('gift-msg-status')!.textContent = '';
    this.populateGiftItemSelect();
    this.giftScreen.classList.add('active');
    this.engine.setModalOpen(true);
  }

  private populateGiftItemSelect(): void {
    const sel = document.getElementById('select-gift-item') as HTMLSelectElement | null;
    if (!sel) return;
    const save = this.getSave();
    sel.innerHTML = '';
    const options: Array<{ val: string; label: string; disabled: boolean }> = [];

    for (const wid of save.unlockedWeapons ?? ['rifle']) {
      const w = getWeaponById(wid);
      const blocked = isGiftBlockedRarity(w.rarity);
      options.push({
        val: `weapon:${w.id}`,
        label: `🔫 ${w.name} [${w.rarity ?? 'Common'}]${blocked ? ' — 🔒 CANNOT GIFT EVO/GODLY' : ''}`,
        disabled: blocked,
      });
    }
    for (const mid of save.unlockedMeleeWeapons ?? ['tactical_knife']) {
      const m = getMeleeWeaponById(mid);
      const blocked = isGiftBlockedRarity(m.rarity);
      options.push({
        val: `melee:${m.id}`,
        label: `⚔️ ${m.name} [${m.rarity}]${blocked ? ' — 🔒 CANNOT GIFT EVO/GODLY' : ''}`,
        disabled: blocked,
      });
    }
    for (const wsid of save.unlockedWeaponSkins ?? []) {
      const ws = getWeaponSkinById(wsid);
      const blocked = isGiftBlockedRarity(ws.rarity);
      options.push({
        val: `wskin:${ws.id}`,
        label: `🎨 ${ws.name} (Gun Skin) [${ws.rarity ?? 'Common'}]${blocked ? ' — 🔒 CANNOT GIFT EVO/GODLY' : ''}`,
        disabled: blocked,
      });
    }
    for (const sid of save.unlockedSkins ?? []) {
      const s = getSkinById(sid);
      const blocked = isGiftBlockedRarity(s.rarity);
      options.push({
        val: `skin:${s.id}`,
        label: `🦸 ${s.name} (Suit) [${s.rarity ?? 'Common'}]${blocked ? ' — 🔒 CANNOT GIFT EVO/GODLY' : ''}`,
        disabled: blocked,
      });
    }
    for (const msid of save.unlockedMeleeSkins ?? []) {
      const ms = getMeleeSkinById(msid);
      const blocked = isGiftBlockedRarity(ms.rarity);
      options.push({
        val: `mskin:${ms.id}`,
        label: `🗡️ ${ms.name} (Melee Skin) [${ms.rarity}]${blocked ? ' — 🔒 CANNOT GIFT EVO/GODLY' : ''}`,
        disabled: blocked,
      });
    }
    for (const o of options) {
      const opt = document.createElement('option');
      opt.value = o.val;
      opt.textContent = o.label;
      opt.disabled = o.disabled;
      sel.appendChild(opt);
    }
  }

  private async sendGiftAction(): Promise<void> {
    const save = this.getSave();
    const targetNick = (document.getElementById('input-gift-target') as HTMLInputElement).value.trim();
    const note = (document.getElementById('input-gift-note') as HTMLInputElement).value.trim();
    const statusEl = document.getElementById('gift-msg-status')!;

    if (!targetNick) {
      statusEl.style.color = '#ff8093';
      statusEl.textContent = 'Enter a recipient player nickname!';
      return;
    }

    let giftPayload: MailMessage['gift'] = {};
    let title = '';
    if (this.selectedGiftType === 'coins') {
      if (save.coins < 100) {
        statusEl.style.color = '#ff8093';
        statusEl.textContent = 'Need 100 Coins to send this Coin Gift!';
        return;
      }
      save.coins -= 100;
      giftPayload = { coins: 100 };
      title = '100 Coins Gift!';
    } else if (this.selectedGiftType === 'gems') {
      if ((save.gems ?? 0) < 15) {
        statusEl.style.color = '#ff8093';
        statusEl.textContent = 'Need 15 Gems to send this Gem Gift!';
        return;
      }
      save.gems -= 15;
      giftPayload = { gems: 15 };
      title = '15 Gems Gift!';
    } else if (this.selectedGiftType === 'ticket') {
      if ((save.gems ?? 0) < 25) {
        statusEl.style.color = '#ff8093';
        statusEl.textContent = 'Need 25 Gems to send a Lucky Spin Ticket Gift!';
        return;
      }
      save.gems -= 25;
      giftPayload = { spinTickets: 1 };
      title = 'Lucky Spin Ticket Gift!';
    } else {
      const sel = document.getElementById('select-gift-item') as HTMLSelectElement | null;
      const val = sel?.value ?? '';
      const [kind, id] = val.split(':');
      if (!kind || !id) {
        statusEl.style.color = '#ff8093';
        statusEl.textContent = 'Select an owned giftable item first!';
        return;
      }
      if (kind === 'weapon') {
        const w = getWeaponById(id);
        if (isGiftBlockedRarity(w.rarity)) {
          statusEl.style.color = '#ff8093';
          statusEl.textContent = '🚫 EVO & Godly Guns cannot be gifted!';
          return;
        }
        giftPayload = { weaponId: w.id };
        title = `${w.name} Gun Gift!`;
      } else if (kind === 'melee') {
        const m = getMeleeWeaponById(id);
        if (isGiftBlockedRarity(m.rarity)) {
          statusEl.style.color = '#ff8093';
          statusEl.textContent = '🚫 EVO & Godly Melee items cannot be gifted!';
          return;
        }
        giftPayload = { meleeWeaponId: m.id };
        title = `${m.name} Melee Gift!`;
      } else if (kind === 'wskin') {
        const ws = getWeaponSkinById(id);
        if (isGiftBlockedRarity(ws.rarity)) {
          statusEl.style.color = '#ff8093';
          statusEl.textContent = '🚫 EVO & Godly Weapon Skins cannot be gifted!';
          return;
        }
        giftPayload = { weaponSkinId: ws.id };
        title = `${ws.name} Weapon Skin Gift!`;
      } else if (kind === 'skin') {
        const s = getSkinById(id);
        if (isGiftBlockedRarity(s.rarity)) {
          statusEl.style.color = '#ff8093';
          statusEl.textContent = '🚫 EVO & Godly Character Skins cannot be gifted!';
          return;
        }
        giftPayload = { skinId: s.id };
        title = `${s.name} Suit Gift!`;
      } else if (kind === 'mskin') {
        const ms = getMeleeSkinById(id);
        if (isGiftBlockedRarity(ms.rarity)) {
          statusEl.style.color = '#ff8093';
          statusEl.textContent = '🚫 EVO & Godly Melee Skins cannot be gifted!';
          return;
        }
        giftPayload = { meleeSkinId: ms.id };
        title = `${ms.name} Melee Skin Gift!`;
      }
    }

    const res = await sendMailToPlayer(targetNick, {
      from: save.nickname,
      fromTag: save.arcadeTag,
      type: 'gift',
      title,
      body: note || `${save.nickname} sent you a ${title}! Open your Mailbox to claim it.`,
      gift: giftPayload,
    });

    if (!res.ok) {
      statusEl.style.color = '#ff8093';
      statusEl.textContent = res.error ?? 'Failed to deliver gift.';
      return;
    }

    this.audio.play('gem');
    this.saveNow();
    this.refreshLobbyMeta();
    statusEl.style.color = 'var(--lime)';
    statusEl.textContent = `✓ Delivered ${title} to ${sanitizeNickname(targetNick)}'s Mailbox!`;
    (document.getElementById('input-gift-note') as HTMLInputElement).value = '';
  }

  private renderServerSelector(): void {
    const save = this.getSave();
    const contSelect = document.getElementById('select-continent') as HTMLSelectElement | null;
    const countrySelect = document.getElementById('select-country') as HTMLSelectElement | null;
    const pingPill = document.getElementById('server-ping-pill');
    const localLbBtn = document.getElementById('btn-lb-scope-local');
    if (!contSelect || !countrySelect) return;

    const currentCountry = getServerCountryById(save.selectedCountry);
    const currentContinent = currentCountry.continent;

    if (contSelect.options.length !== CONTINENTS.length) {
      contSelect.innerHTML = CONTINENTS.map(
        (c) => `<option value="${c.id}">${c.icon} ${c.name}</option>`,
      ).join('');
    }
    contSelect.value = currentContinent;

    const countries = getCountriesByContinent(currentContinent);
    countrySelect.innerHTML = countries
      .map((c) => `<option value="${c.id}">${c.flag} ${c.name}</option>`)
      .join('');
    countrySelect.value = currentCountry.id;

    if (pingPill) {
      pingPill.textContent = `● ${currentCountry.pingMs}ms · ${currentCountry.flag} LOCAL BOTS`;
    }
    if (localLbBtn) {
      localLbBtn.textContent = `${currentCountry.flag} ${currentCountry.name.toUpperCase()}`;
    }
  }

  private showBroadcastBanner(kind: 'global' | 'server' | 'god', title: string, message: string): void {
    if (!this.passedEntryGate && this.currentScreen === 'title') return;
    const el = document.getElementById('broadcast-banner');
    const tEl = document.getElementById('broadcast-title');
    const mEl = document.getElementById('broadcast-msg');
    if (!el || !tEl || !mEl) return;
    tEl.textContent = title;
    mEl.textContent = message;
    el.className = `kind-${kind} active`;
    this.audio.play(kind === 'god' ? 'rank_up' : 'egg_hatch');
    window.clearTimeout(this.broadcastTimer);
    this.broadcastTimer = window.setTimeout(() => {
      el.classList.remove('active');
    }, kind === 'god' ? 5400 : 4500);
  }

  private applyCrosshairSettings(): void {
    const s = this.getSave().settings;
    document.documentElement.style.setProperty('--ch-color', s.crosshairColor);
    const applyToEl = (el: HTMLElement) => {
      el.classList.remove('ch-style-cross', 'ch-style-dot', 'ch-style-circle', 'ch-style-chevron');
      el.classList.add(`ch-style-${s.crosshairStyle}`);
      el.style.transform = `scale(${s.crosshairSize})`;
    };
    applyToEl(this.fpsCrosshair);
    const previewEl = document.getElementById('settings-ch-preview');
    if (previewEl) applyToEl(previewEl);
  }

  private getPaletteColors(mode: ColorblindMode | undefined): {
    ally: string;
    enemy: string;
    zone: string;
    nextZone: string;
    heal: string;
  } {
    if (mode === 'protanopia' || mode === 'deuteranopia') {
      return {
        ally: '#38bdf8',
        enemy: '#facc15',
        zone: '#f97316',
        nextZone: 'rgba(125, 211, 252, 0.78)',
        heal: '#a855f7',
      };
    }
    if (mode === 'tritanopia') {
      return {
        ally: '#22d3ee',
        enemy: '#fb7185',
        zone: '#f43f5e',
        nextZone: 'rgba(34, 211, 238, 0.78)',
        heal: '#facc15',
      };
    }
    return {
      ally: '#24e5ff',
      enemy: '#ff4d6d',
      zone: '#ff3b9a',
      nextZone: 'rgba(36, 229, 255, 0.72)',
      heal: '#39f076',
    };
  }

  private setCachedText(key: string, el: Element | null, value: string): void {
    if (!el || this.hudCache[key] === value) return;
    this.hudCache[key] = value;
    el.textContent = value;
  }

  private setCachedClass(key: string, el: Element | null, cls: string, on: boolean): void {
    if (!el || this.hudCache[key] === on) return;
    this.hudCache[key] = on;
    el.classList.toggle(cls, on);
  }

  private setCachedWidth(key: string, el: HTMLElement | null, pctStr: string): void {
    if (!el || this.hudCache[key] === pctStr) return;
    this.hudCache[key] = pctStr;
    el.style.width = pctStr;
  }

  private setCachedDisplay(key: string, el: HTMLElement | null, disp: string): void {
    if (!el || this.hudCache[key] === disp) return;
    this.hudCache[key] = disp;
    el.style.display = disp;
  }

  private updateHud(snap: HudSnapshot): void {
    const save = this.getSave();

    this.setCachedText('hpTxt', this.hpText, snap.godMode ? 'GOD ∞' : `${snap.hp} / ${snap.maxHp}`);
    const pct = snap.godMode ? 100 : Math.max(0, Math.min(100, (snap.hp / snap.maxHp) * 100));
    this.setCachedWidth('hpW', this.hpFill, `${pct.toFixed(1)}%`);
    this.setCachedClass('hpLow', this.hpFill, 'low', !snap.godMode && pct < 32);

    const sMax = Math.max(100, snap.shieldMaxHp || 100);
    this.setCachedClass('shAct', this.shieldBar, 'active', true);
    this.setCachedWidth('shW', this.shieldFill, `${Math.max(0, Math.min(100, (snap.shieldHp / sMax) * 100)).toFixed(1)}%`);
    this.setCachedText('shTxt', this.shieldText, `${snap.shieldHp} / ${sMax}`);

    if (this.hudStamFill && this.hudStamTxt && this.hudStamLbl) {
      const sPct = Math.max(0, Math.min(100, Math.round((snap.stamina / Math.max(1, snap.maxStamina)) * 100)));
      this.setCachedWidth('stW', this.hudStamFill, `${sPct}%`);
      this.setCachedClass('stLow', this.hudStamFill, 'low', sPct < 25 && !snap.exhausted);
      this.setCachedClass('stExh', this.hudStamFill, 'exhausted', snap.exhausted);
      this.setCachedText('stTxt', this.hudStamTxt, snap.godMode ? '∞' : `${sPct}%`);
      const sLbl = snap.exhausted
        ? 'EXHAUSTED!'
        : snap.sliding
          ? 'SLIDING!'
          : snap.crouching
            ? 'CROUCHED'
            : snap.sprinting
              ? 'SPRINTING'
              : 'STAMINA';
      this.setCachedText('stLbl', this.hudStamLbl, sLbl);
    }

    // Red Screen Edge/Corner Damage Vignette
    if (this.damageVignette) {
      const dmgOp = Math.max(0, Math.min(1, snap.damageFlash)).toFixed(2);
      if (this.hudCache.dmgOp !== dmgOp) {
        this.hudCache.dmgOp = dmgOp;
        this.damageVignette.style.opacity = dmgOp;
      }
    }
    if (this.impactFxOverlay) {
      const fxEnabled = save.settings.impactEffects ?? true;
      const pulse = fxEnabled ? Math.max(0, Math.min(1, snap.impactPulse ?? 0)) : 0;
      const kind = snap.impactKind ?? 'heavy';
      this.setCachedClass('impH', this.impactFxOverlay, 'kind-heavy', kind === 'heavy');
      this.setCachedClass('impV', this.impactFxOverlay, 'kind-vortex', kind === 'vortex');
      this.setCachedClass('impB', this.impactFxOverlay, 'kind-blast', kind === 'blast');
      const impOp = pulse > 0.01 ? pulse.toFixed(2) : '0';
      if (this.hudCache.impOp !== impOp) {
        this.hudCache.impOp = impOp;
        this.impactFxOverlay.style.opacity = impOp;
      }
      const impTr = pulse > 0.01 ? `scale(${(1 + pulse * 0.035).toFixed(3)})` : 'scale(1)';
      if (this.hudCache.impTr !== impTr) {
        this.hudCache.impTr = impTr;
        this.impactFxOverlay.style.transform = impTr;
      }
    }
    if (this.iframeShimmerOverlay) {
      const invProg = Math.max(0, Math.min(1, snap.invulnProgress ?? 0));
      const shimmerAlpha = snap.invulnActive && invProg > 0.01 ? 0.35 + Math.sin(invProg * Math.PI) * 0.55 : 0;
      const ifrOp = shimmerAlpha.toFixed(2);
      if (this.hudCache.ifrOp !== ifrOp) {
        this.hudCache.ifrOp = ifrOp;
        this.iframeShimmerOverlay.style.opacity = ifrOp;
      }
    }

    // Melee-Only Map HUD Toggle + Ammo, Reloading (bar + crosshair SVG ring), Armor Plates & Grenade HUD
    const isMeleeOnly = Boolean(snap.meleeOnly);
    this.setCachedDisplay('ammoBoxDisp', this.hudAmmoBox, isMeleeOnly ? 'none' : '');
    this.setCachedDisplay('grenBoxDisp', this.hudGrenadeBox, isMeleeOnly ? 'none' : '');
    this.setCachedDisplay('weapBarDisp', this.hudWeaponBar, isMeleeOnly ? 'none' : '');
    this.setCachedDisplay('meleePillDisp', this.hudMeleePill, isMeleeOnly ? 'flex' : 'none');
    this.setCachedDisplay('mobRelDisp', this.mobReloadBtn, isMeleeOnly ? 'none' : '');
    this.setCachedDisplay('mobGrenDisp', this.mobGrenBtn, isMeleeOnly ? 'none' : '');
    this.setCachedDisplay('mobMelDisp', this.mobMeleeBtn, isMeleeOnly ? 'none' : '');
    this.setCachedText('mobFireLbl', this.mobFireBtn, isMeleeOnly ? 'SLASH' : 'FIRE');

    if (isMeleeOnly) {
      const mName = (snap.equippedMeleeName ?? 'Cyber Katana').toUpperCase();
      this.setCachedText('meleeNm', this.hudMeleeName, mName);
      const mCd = snap.meleeCooldown ?? 0;
      this.setCachedText('meleeCdTxt', this.hudMeleeCd, mCd > 0.05 ? `${mCd.toFixed(1)}s` : 'READY [LMB/K]');
    }

    const infAmmo = snap.godMode || snap.infiniteAmmo || snap.mode === 'training';
    if (this.hudAmmoMag && this.hudAmmoRes) {
      if (snap.reloading) {
        this.setCachedText('ammoMag', this.hudAmmoMag, 'RELOADING');
        this.setCachedClass('ammoLow', this.hudAmmoMag, 'low', true);
        this.setCachedText('ammoRes', this.hudAmmoRes, '');
      } else {
        this.setCachedText('ammoMag', this.hudAmmoMag, infAmmo ? '∞' : String(snap.ammo));
        this.setCachedClass('ammoLow', this.hudAmmoMag, 'low', !infAmmo && snap.ammo <= Math.max(2, Math.floor(snap.magSize * 0.25)));
        this.setCachedText('ammoRes', this.hudAmmoRes, infAmmo ? '/ ∞' : `/ ${snap.reserveAmmo}`);
      }
    }
    if (this.hudReloadBar && this.hudReloadFill) {
      this.setCachedClass('relAct', this.hudReloadBar, 'active', !isMeleeOnly && snap.reloading);
      if (snap.reloading) {
        this.setCachedWidth('relW', this.hudReloadFill, `${Math.round(snap.reloadProgress * 100)}%`);
      }
    }
    if (this.crosshairReloadSvg && this.crosshairReloadArc) {
      const showRing = !isMeleeOnly && snap.reloading && this.currentScreen === 'playing';
      this.setCachedClass('relRingAct', this.crosshairReloadSvg, 'active', showRing);
      if (showRing) {
        const dashOffset = (163.36 * (1 - Math.max(0, Math.min(1, snap.reloadProgress)))).toFixed(1);
        if (this.hudCache.relDash !== dashOffset) {
          this.hudCache.relDash = dashOffset;
          this.crosshairReloadArc.setAttribute('stroke-dashoffset', dashOffset);
        }
      }
    }
    if (!this.hitmarker.classList.contains('active')) {
      const baseScale = save.settings.crosshairSize || 1;
      const bloomScale = snap.adsActive
        ? 0.78
        : 1 + Math.min(0.65, snap.crosshairSpread * 0.65);
      const chTr = `scale(${(baseScale * bloomScale).toFixed(2)})`;
      if (this.hudCache.chTr !== chTr) {
        this.hudCache.chTr = chTr;
        this.fpsCrosshair.style.transform = chTr;
      }
    }
    this.setCachedText('grenTxt', this.hudGrenadeCount, snap.godMode || snap.infiniteGrenades ? '∞' : `${snap.grenades}/${snap.maxGrenades}`);
    this.setCachedText('mobGrenTxt', this.mobGrenCount, snap.godMode || snap.infiniteGrenades ? '∞' : String(snap.grenades));
    this.setCachedText('hudGems', this.hudGemsEl, String(save.gems ?? 0));
    this.setCachedText('plateTxt', this.hudPlateCount, String(snap.armorPlates));

    this.setCachedText('elims', this.elimsEl, String(snap.elims));
    this.setCachedText('assists', this.assistsEl, String(snap.assists));
    this.setCachedText('alive', this.aliveEl, String(snap.aliveCount));

    // Compass Bearing Bar
    if (this.compassLeftEl && this.compassBearingEl && this.compassRightEl) {
      const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
      const deg = ((Math.round(snap.compassDeg) % 360) + 360) % 360;
      const idx = Math.round(deg / 45) % 8;
      this.setCachedText('cmpB', this.compassBearingEl, `${deg}° ${dirs[idx]}`);
      this.setCachedText('cmpL', this.compassLeftEl, dirs[(idx + 7) % 8]);
      this.setCachedText('cmpR', this.compassRightEl, dirs[(idx + 1) % 8]);
    }

    // FPS & Ping Telemetry Pill
    if (this.hudFpsPingPill) {
      const showFps = Boolean(save.settings.showFpsPing);
      this.setCachedClass('fpsShow', this.hudFpsPingPill, 'active', showFps);
      if (showFps) {
        this.setCachedText('fpsTxt', this.hudFpsPingPill, `${snap.fps} FPS · ${snap.pingMs}ms`);
      }
    }

    // Training Range DPS Meter
    if (this.dpsMeterPill && this.hudDpsVal) {
      const showDps = snap.mode === 'training' || snap.dpsMeter > 0;
      this.setCachedClass('dpsShow', this.dpsMeterPill, 'active', showDps);
      if (showDps) this.setCachedText('dpsVal', this.hudDpsVal, String(snap.dpsMeter));
    }

    if (snap.zoneEnabled) {
      this.setCachedDisplay('phDisp', this.hudPhaseStat, '');
      this.setCachedDisplay('znDisp', this.hudZoneStat, '');
      this.setCachedText('znLbl', this.hudZoneLbl, 'SAFE ZONE');
      const stateTag = snap.zoneFrozen
        ? 'ZONE FROZEN'
        : snap.overtime
          ? 'OVERTIME'
          : snap.phaseState === 'shrink'
            ? `PHASE ${snap.phaseIndex} SHRINK`
            : `PHASE ${snap.phaseIndex} HOLD`;
      this.setCachedText('phLbl', this.phaseLbl, stateTag);
      const mins = Math.floor(snap.phaseTimer / 60);
      const secs = snap.phaseTimer % 60;
      this.setCachedText('tmrTxt', this.timerEl, `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`);
      this.setCachedClass('tmrShr', this.timerEl, 'shrinking', snap.phaseState === 'shrink' && !snap.zoneFrozen);
      this.setCachedText('znRad', this.zoneEl, `${snap.zoneRadius}m`);
    } else {
      this.setCachedDisplay('phDisp', this.hudPhaseStat, 'none');
      this.setCachedText('znLbl', this.hudZoneLbl, 'ARENA');
      this.setCachedText('znRad', this.zoneEl, snap.mode === 'training' ? 'RANGE' : 'WALLED');
    }

    if (this.bountyTargetHud && this.bountyTargetName && this.bountyTargetMeta) {
      const showBounty = snap.mode === 'bounty' && Boolean(snap.bountyTargetName);
      this.setCachedClass('bntShow', this.bountyTargetHud, 'active', showBounty);
      if (showBounty) {
        this.setCachedText('bntNm', this.bountyTargetName, snap.bountyTargetName ?? '---');
        const hp = snap.bountyTargetHp ?? 0;
        const maxHp = snap.bountyTargetMaxHp ?? 100;
        const dist = snap.bountyTargetDist ?? 0;
        const claimed = snap.bountyElims ?? 0;
        this.setCachedText(
          'bntMeta',
          this.bountyTargetMeta,
          `${dist}m · HP ${hp}/${maxHp}${claimed > 0 ? ` · ${claimed} CLAIMED (+${snap.bountyGemsEarned ?? 0}💎)` : ''}`,
        );
      }
    }

    if (this.raidHudEl) {
      const br = snap.bossRaid;
      this.setCachedClass('raidShow', this.raidHudEl, 'active', Boolean(br));
      if (br) {
        this.setCachedText('raidNm', this.raidBossNameEl, `👹 ${br.bossName}`);
        this.setCachedText('raidPh', this.raidPhasePillEl, `PHASE ${br.phase}`);
        const rm = Math.floor(br.timeLeft / 60);
        const rs = br.timeLeft % 60;
        this.setCachedText('raidMeta', this.raidMetaTextEl, `DMG ${br.playerDamage} · ${String(rm).padStart(2, '0')}:${String(rs).padStart(2, '0')}`);
        const hpPct = Math.max(0, Math.min(100, (br.hp / Math.max(1, br.maxHp)) * 100));
        this.setCachedWidth('raidHpW', this.raidHpFillEl, `${hpPct.toFixed(1)}%`);
        if (this.raidShieldOuterEl && this.raidShieldFillEl) {
          this.setCachedDisplay('raidShDisp', this.raidShieldOuterEl, br.shieldHp > 0 ? 'block' : 'none');
          if (br.shieldHp > 0) {
            const shPct = Math.max(0, Math.min(100, (br.shieldHp / Math.max(1, br.shieldMaxHp)) * 100));
            this.setCachedWidth('raidShW', this.raidShieldFillEl, `${shPct.toFixed(1)}%`);
          }
        }
      }
    }
    if (this.matchPillEl) {
      const hideBrPill = snap.mode === 'apex_spire' || snap.mode === 'boss_raid';
      this.setCachedDisplay('mpDisp', this.matchPillEl, hideBrPill ? 'none' : '');
    }
    if (this.towerHudPillEl) {
      const tw = snap.tower;
      this.setCachedClass('twShow', this.towerHudPillEl, 'active', Boolean(tw));
      if (tw) {
        this.setCachedText('twFl', this.towerHudFloorEl, `🗼 FLOOR ${tw.floor}`);
        this.setCachedText('twTh', this.towerHudThemeEl, tw.themeName ?? 'SPIRE CHAMBER');
        this.setCachedText('twWv', this.towerHudWaveEl, `MONSTERS: ${tw.enemiesRemaining}/${tw.totalWaveEnemies}`);
        this.setCachedText('twBest', this.towerHudBestEl, `BEST: FL.${tw.bestFloor}`);
      }
      if (this.towerPortalPromptEl) {
        const showPortal = Boolean(tw?.portalActive);
        this.setCachedClass('twPrShow', this.towerPortalPromptEl, 'active', showPortal);
        if (showPortal && tw) {
          this.setCachedText(
            'twPrTxt',
            this.towerPortalTextEl,
            `🌀 FLOOR ${tw.floor} CLEARED! ASCENDING TO FLOOR ${tw.nextFloor ?? tw.floor + 1} IN ${tw.portalCountdown ?? 0}s`,
          );
        }
      }
      if (this.towerTeleportOverlayEl) {
        const showTp = Boolean(tw?.teleporting);
        this.setCachedClass('twTpShow', this.towerTeleportOverlayEl, 'active', showTp);
        if (showTp && tw) {
          this.setCachedText(
            'twTpTxt',
            this.towerTeleportTitleEl,
            `⚡ TELEPORTING TO FLOOR ${tw.nextFloor ?? tw.floor + 1}...`,
          );
        }
      }
    }

    if (this.modeObjBadge) {
      if (snap.mode === 'koth') {
        this.setCachedClass('objAct', this.modeObjBadge, 'active', true);
        this.setCachedText('objTxt', this.modeObjBadge, `🚩 FLAG: ${snap.kothScore ?? 0} / ${snap.kothTarget ?? 100}${snap.kothInHill ? ' (CAPTURING!)' : ''}`);
      } else if (snap.mode === 'escalation' && !isMeleeOnly) {
        this.setCachedClass('objAct', this.modeObjBadge, 'active', true);
        this.setCachedText('objTxt', this.modeObjBadge, `🔫 ESCALATION TIER ${snap.escalationTier ?? 1} / ${snap.escalationMaxTier ?? 6}`);
      } else if (snap.mode === 'tournament') {
        this.setCachedClass('objAct', this.modeObjBadge, 'active', true);
        const r = snap.tournamentRound ?? 1;
        const rLbl = r === 3 ? 'FINALS' : r === 2 ? 'SEMIS' : 'QUARTERS';
        this.setCachedText('objTxt', this.modeObjBadge, `🏆 ${rLbl} (R${r}/3) · VS ${snap.tournamentOpponent ?? 'RIVAL'}${isMeleeOnly ? ' · ⚔️ MELEE ONLY' : ''}`);
      } else if (snap.mode === 'training') {
        this.setCachedClass('objAct', this.modeObjBadge, 'active', true);
        this.setCachedText('objTxt', this.modeObjBadge, isMeleeOnly ? '⚔️ BLADE SANCTUM TRAINING · MELEE ONLY' : '🎯 FIRING RANGE · INFINITE AMMO');
      } else if (isMeleeOnly) {
        this.setCachedClass('objAct', this.modeObjBadge, 'active', true);
        this.setCachedText('objTxt', this.modeObjBadge, '⚔️ BLADE SANCTUM · MELEE ONLY (NO GUNS)');
      } else {
        this.setCachedClass('objAct', this.modeObjBadge, 'active', false);
      }
    }

    if (snap.countdown > 0.05) {
      this.setCachedClass('cdAct', this.countdownBanner, 'active', true);
      this.setCachedText('cdTxt', this.countdownBanner, `COMBAT IN ${Math.ceil(snap.countdown)}...`);
    } else {
      this.setCachedClass('cdAct', this.countdownBanner, 'active', false);
    }

    const isTeams =
      snap.mode === 'teams' ||
      (snap.mode === 'private' && this.engine.getRoomConfig().privateSubMode === 'teams');
    this.setCachedClass('tmAct', this.teamPill, 'active', isTeams);
    if (isTeams) {
      this.setCachedText('tmTxt', this.teamPill, `BLUE ${snap.blueAlive} · RED ${snap.redAlive}`);
    }

    this.setCachedClass('otAct', this.overtimeBanner, 'active', snap.overtime && snap.zoneEnabled);
    this.setCachedClass('dsAct', this.dropSpecialBadge, 'active', snap.dropSpecialEnabled);
    const hasOvercharge = snap.overchargeTimer > 0.1;
    const hasSurge = (snap.speedSurgeTimer ?? 0) > 0.1;
    this.setCachedClass('ocAct', this.overchargeBadge, 'active', hasOvercharge || hasSurge);
    if (hasOvercharge) {
      this.setCachedText('ocTxt', this.overchargeBadge, `📦 OVERCHARGE +35% DMG (${snap.overchargeTimer.toFixed(0)}s)`);
    } else if (hasSurge) {
      this.setCachedText('ocTxt', this.overchargeBadge, `💨 SPEED SURGE +38% SPD (${snap.speedSurgeTimer.toFixed(1)}s)`);
    }

    if (this.streakPerkBadge) {
      this.setCachedClass('pkAct', this.streakPerkBadge, 'active', snap.streakPerks.length > 0);
      if (snap.streakPerks.length > 0) {
        this.setCachedText('pkTxt', this.streakPerkBadge, snap.streakPerks.map((p) => `⚡ ${p}`).join(' · '));
      }
    }

    this.setCachedClass('godAct', this.godBadge, 'active', snap.godMode);
    this.setCachedClass('aimAct', this.aimbotBadge, 'active', snap.aimbotEnabled);
    this.setCachedClass('espAct', this.espBadge, 'active', snap.espEnabled);

    if (this.adminModsBadge) {
      const modKey = `${snap.infiniteGrenades}${snap.doubleRewards}${snap.zoneFrozen}${snap.zeroCooldowns}${snap.rapidFire}${snap.fireRateMult}${snap.noRecoil}${snap.instantReload}${snap.infiniteAmmo}${snap.oneShotKill}${snap.lowGravity}${snap.superSpeed}${snap.bigHeadMode}${snap.botFrenzy}${snap.botsFrozen}${snap.nightMode}${snap.rainbowTrails}${snap.fogOfWar}${snap.chaosMode}${snap.autoRegen}`;
      if (this.hudCache.modKey !== modKey) {
        this.hudCache.modKey = modKey;
        const modTags: string[] = [];
        if (snap.infiniteGrenades) modTags.push('INF GREN');
        if (snap.doubleRewards) modTags.push('2x COINS/GEMS');
        if (snap.zoneFrozen) modTags.push('ZONE FROZEN');
        if (snap.zeroCooldowns) modTags.push('0s CD');
        if (snap.rapidFire) modTags.push('RAPID');
        if (snap.fireRateMult > 1) modTags.push(`${snap.fireRateMult}x RPM`);
        if (snap.noRecoil) modTags.push('NO RECOIL');
        if (snap.instantReload) modTags.push('INSTA-RELOAD');
        if (snap.infiniteAmmo) modTags.push('INF AMMO');
        if (snap.oneShotKill) modTags.push('1-SHOT');
        if (snap.lowGravity) modTags.push('LOW GRAV');
        if (snap.superSpeed) modTags.push('2x SPD');
        if (snap.bigHeadMode) modTags.push('BIG HEAD');
        if (snap.botFrenzy) modTags.push('FRENZY');
        if (snap.botsFrozen) modTags.push('FROZEN');
        if (snap.nightMode) modTags.push('NIGHT');
        if (snap.rainbowTrails) modTags.push('RAINBOW');
        if (snap.fogOfWar) modTags.push('FOG');
        if (snap.chaosMode) modTags.push('CHAOS');
        if (snap.autoRegen) modTags.push('AUTO-REGEN');
        this.adminModsBadge.classList.toggle('active', modTags.length > 0);
        if (modTags.length > 0) {
          this.adminModsBadge.textContent = `🔧 ${modTags.slice(0, 4).join(' · ')}${modTags.length > 4 ? ` +${modTags.length - 4}` : ''}`;
        }
      }
    }

    const stormDanger = snap.zoneEnabled && snap.outsideZone;
    this.setCachedClass('stWarnAct', this.stormWarning, 'active', stormDanger);
    if (stormDanger) {
      this.setCachedText('stWarnTxt', this.stormWarning, `⚠ OUTSIDE SAFE ZONE (-${snap.distanceOutsideZone}m · ${snap.zoneDps} DMG/s)`);
    }
    this.setCachedClass('svDanger', this.stormVignette, 'danger', stormDanger);
    this.setCachedClass('svShield', this.stormVignette, 'shielded', !stormDanger && snap.shieldHp > 0);

    // Kill-Cam Banner
    if (snap.killCam) {
      this.setCachedClass('kcAct', this.killCamBanner, 'active', true);
      this.setCachedText(
        'kcKill',
        this.killcamKillerEl,
        `${snap.killCam.killerName} (${snap.killCam.killerElims} ELIMS)${snap.killCam.dropSpecialClaimed ? ' · 🎁 DROP SPECIAL CLAIMED!' : ''}`,
      );
      this.setCachedText(
        'kcDet',
        this.killcamDetailsEl,
        `Weapon: ${snap.killCam.weaponName} · HP ${snap.killCam.killerHp}/${snap.killCam.killerMaxHp} · Shield ${snap.killCam.killerShield} · ${snap.killCam.remainingSec.toFixed(1)}s`,
      );
      if (this.killcamRecapEl) {
        const recapKey = (snap.killCam.damageRecap ?? []).map((r) => `${r.source}:${r.amount}`).join('|');
        if (this.hudCache.kcRecap !== recapKey) {
          this.hudCache.kcRecap = recapKey;
          this.killcamRecapEl.innerHTML = (snap.killCam.damageRecap ?? [])
            .map((r) => `<span class="tag-chip">${r.source}: <b style="color:var(--magenta)">-${r.amount}</b></span>`)
            .join('');
        }
      }
    } else {
      this.setCachedClass('kcAct', this.killCamBanner, 'active', false);
    }

    const mobPref = save.settings?.mobileControls ?? 'auto';
    this.setCachedClass(
      'lockHint',
      this.lockHint,
      'active',
      this.currentScreen === 'playing' && !snap.pointerLocked && !this.isTouchDevice && mobPref !== 'on' && snap.countdown <= 0 && !snap.killCam,
    );
    this.setCachedText(
      'lockHintTxt',
      this.lockHint,
      isMeleeOnly
        ? 'AIM · LMB / K SLASH · E PLATE · F INSPECT · B EMOTE · Q Z X C V SKILLS'
        : 'AIM · RMB ADS · R RELOAD · E PLATE · F INSPECT · B EMOTE · TAB SWAP',
    );

    // Weapon slots highlight + Single-Gun Match Loadout enforcement (memoized so innerHTML never rebuilds redundantly)
    const ownedWeaps = save.unlockedWeapons ?? ['rifle'];
    const curMode = this.engine.getRoomConfig().mode;
    const isUnlockedMode = curMode === 'escalation' || curMode === 'training';
    const weapStateKey = `${snap.singleGunMatch}|${snap.activeWeapon}|${curMode}|${ownedWeaps.join(',')}`;
    if (this.hudCache.weapKey !== weapStateKey) {
      this.hudCache.weapKey = weapStateKey;
      for (const btn of this.weaponSlotEls) {
        const wid = btn.dataset.weapon as WeaponId;
        const wDef = WEAPONS.find((w) => w.id === wid);
        if (snap.singleGunMatch) {
          btn.style.display = wid === snap.activeWeapon ? '' : 'none';
          btn.classList.toggle('active', wid === snap.activeWeapon);
          btn.classList.remove('locked');
          btn.title = 'Equipped Primary Match Gun (Change in Gun Inventory)';
          if (wDef) {
            btn.innerHTML = `<span class="w-num">1</span> ${wDef.name.toUpperCase()}`;
          }
          continue;
        }
        btn.style.display = '';
        const locked = !isUnlockedMode && !ownedWeaps.includes(wid);
        btn.classList.toggle('active', wid === snap.activeWeapon);
        btn.classList.toggle('locked', locked);
        btn.title = locked ? `Locked — Buy in Gun Inventory (${wDef?.price ?? 0} Coins)` : '';
        if (wDef) {
          btn.innerHTML = `<span class="w-num">${wDef.slot}</span> ${locked ? '🔒 ' : ''}${wDef.shortName}`;
        }
      }
    }

    // Combo Counter
    if (snap.comboCount >= 2 && snap.comboTimer > 0) {
      this.setCachedClass('cmbAct', this.comboWidget, 'active', true);
      const bonusPct = Math.min(25, Math.floor(snap.comboCount / 3) * 5);
      this.setCachedText('cmbTitle', this.comboTitle, `${snap.comboCount}x COMBO!`);
      this.setCachedText('cmbSub', this.comboSub, bonusPct > 0 ? `+${bonusPct}% BONUS DMG` : 'KEEP HITTING!');
      this.setCachedWidth('cmbW', this.comboBarFill, `${Math.max(0, Math.min(100, (snap.comboTimer / snap.comboMaxTimer) * 100)).toFixed(1)}%`);
    } else {
      this.setCachedClass('cmbAct', this.comboWidget, 'active', false);
    }

    const slotEls = [
      { slot: this.slotDash, cd: this.cdDash, fbRem: snap.cooldowns.dash, fbMax: snap.cooldowns.dashMax },
      { slot: this.slotGravity, cd: this.cdGravity, fbRem: snap.cooldowns.gravity, fbMax: snap.cooldowns.gravityMax },
      { slot: this.slotPulse, cd: this.cdPulse, fbRem: snap.cooldowns.pulse, fbMax: snap.cooldowns.pulseMax },
      { slot: this.slotShield, cd: this.cdShield, fbRem: snap.cooldowns.shield, fbMax: snap.cooldowns.shieldMax },
      { slot: this.slotBeam, cd: this.cdBeam, fbRem: snap.cooldowns.beam, fbMax: snap.cooldowns.beamMax },
    ];
    for (let i = 0; i < slotEls.length; i++) {
      const s = slotEls[i];
      const sc = snap.slotCooldowns?.[i];
      if (sc) {
        if (this.hudCache[`abId${i}`] !== sc.id) {
          this.hudCache[`abId${i}`] = sc.id;
          const ab = getAbilityById(sc.id);
          const icoEl = this.abilitySlotIconEls[i];
          const nmEl = this.abilitySlotNameEls[i];
          if (icoEl) icoEl.textContent = ab.icon;
          if (nmEl) nmEl.textContent = ab.shortName;
        }
        this.updateCooldownSlot(s.slot, s.cd, sc.rem, sc.max);
      } else {
        this.updateCooldownSlot(s.slot, s.cd, s.fbRem, s.fbMax);
      }
    }

    const unlockedSpells = snap.unlockedSpells ?? ['arcane_bolt'];
    for (let i = 0; i < this.spellSlotEls.length; i++) {
      const sp = this.spellSlotEls[i];
      const unlocked = unlockedSpells.includes(sp.id);
      this.setCachedClass(`spLock${i}`, sp.slotEl, 'locked', !unlocked);
      if (sp.slotEl && sp.cdEl) {
        const sc = snap.spellCooldowns?.find((x) => x.id === sp.id);
        this.updateCooldownSlot(sp.slotEl, sp.cdEl, sc?.rem ?? 0, sc?.max ?? sp.cooldown);
      }
    }

    if (this.hudEnchantPill) {
      const enchKey = `${snap.weaponEnchant ?? 'none'}|${snap.armorEnchant ?? 'none'}`;
      if (this.hudCache.enchKey !== enchKey) {
        this.hudCache.enchKey = enchKey;
        const parts: string[] = [];
        if (snap.weaponEnchant && snap.weaponEnchant !== 'none') {
          const we = getEnchantmentById(snap.weaponEnchant);
          parts.push(`${we.icon} ${we.name.toUpperCase()}`);
        }
        if (snap.armorEnchant && snap.armorEnchant !== 'none') {
          const ae = getEnchantmentById(snap.armorEnchant);
          parts.push(`${ae.icon} ${ae.name.toUpperCase()}`);
        }
        if (parts.length > 0) {
          this.hudEnchantPill.style.display = 'inline-flex';
          this.hudEnchantPill.textContent = parts.join(' · ');
        } else {
          this.hudEnchantPill.style.display = 'none';
        }
      }
    }

    const isDashRolling = Boolean(snap.dashRolling || snap.invulnActive);
    this.setCachedClass('dashIfr', this.slotDash, 'iframe-active', isDashRolling);
    this.setCachedClass('mobDashIfr', this.mobDashBtn, 'iframe-active', isDashRolling);

    const dashRem = snap.cooldowns.dash;
    if (this.mobDashCd) {
      if (dashRem > 0.05) {
        this.setCachedDisplay('mobCdDisp', this.mobDashCd, 'inline-block');
        this.setCachedText('mobCdTxt', this.mobDashCd, `${dashRem.toFixed(1)}s`);
      } else {
        this.setCachedDisplay('mobCdDisp', this.mobDashCd, 'none');
      }
    }

    this.drawEspOverlay(snap.espEnabled, snap.espTargets);
    this.drawRadar(snap.radar);
    this.pruneKillFeed();
  }

  private drawEspOverlay(enabled: boolean, targets: EspTargetInfo[]): void {
    if (!enabled || this.currentScreen !== 'playing') {
      this.espCanvas.style.display = 'none';
      return;
    }
    this.espCanvas.style.display = 'block';
    const w = this.espCanvas.clientWidth || window.innerWidth;
    const h = this.espCanvas.clientHeight || window.innerHeight;
    if (this.espCanvas.width !== w || this.espCanvas.height !== h) {
      this.espCanvas.width = w;
      this.espCanvas.height = h;
    }
    const ctx = this.espCtx;
    ctx.clearRect(0, 0, w, h);
    const pal = this.getPaletteColors(this.getSave().settings.colorblindMode);

    for (const t of targets) {
      if (!t.inView) continue;
      const boxCol = t.isBountyTarget ? '#ffd62e' : t.team === 'blue' ? pal.ally : pal.enemy;
      ctx.strokeStyle = boxCol;
      ctx.lineWidth = t.isBountyTarget ? 3.5 : 2.5;
      ctx.strokeRect(t.sx, t.sy, t.sw, t.sh);

      // Tracer line from bottom-center
      ctx.save();
      ctx.globalAlpha = t.isBountyTarget ? 0.72 : 0.45;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h);
      ctx.lineTo(t.sx + t.sw * 0.5, t.sy + t.sh);
      ctx.stroke();
      ctx.restore();

      // Label + Distance + HP bar
      const label = `${t.isBountyTarget ? '🎯 BOUNTY: ' : ''}${t.name} [${t.dist}m]`;
      ctx.font = 'bold 12px VarelaRound, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#0f121d';
      ctx.strokeText(label, t.sx + t.sw * 0.5, t.sy - 10);
      ctx.fillStyle = '#ffd62e';
      ctx.fillText(label, t.sx + t.sw * 0.5, t.sy - 10);

      const hpPct = Math.max(0, Math.min(1, t.hp / Math.max(1, t.maxHp)));
      ctx.fillStyle = '#0f121d';
      ctx.fillRect(t.sx, t.sy - 6, t.sw, 4);
      ctx.fillStyle = hpPct < 0.3 ? '#ff3e4e' : pal.heal;
      ctx.fillRect(t.sx, t.sy - 6, t.sw * hpPct, 4);
    }
  }

  private updateCooldownSlot(slot: HTMLElement, cdEl: HTMLElement, rem: number, maxCd = 5): void {
    if (rem > 0.05) {
      if (slot.dataset.cdOn !== '1') {
        slot.dataset.cdOn = '1';
        slot.classList.add('on-cd');
      }
      const pctStr = `${Math.max(0, Math.min(100, (rem / Math.max(0.5, maxCd)) * 100)).toFixed(0)}%`;
      if (cdEl.dataset.cdPct !== pctStr) {
        cdEl.dataset.cdPct = pctStr;
        cdEl.style.setProperty('--cd-pct', pctStr);
      }
      const txt = `${rem.toFixed(1)}s`;
      if (cdEl.dataset.cdTxt !== txt) {
        cdEl.dataset.cdTxt = txt;
        cdEl.textContent = txt;
      }
    } else if (slot.dataset.cdOn !== '0') {
      slot.dataset.cdOn = '0';
      slot.classList.remove('on-cd');
      cdEl.dataset.cdPct = '0%';
      cdEl.style.setProperty('--cd-pct', '0%');
      cdEl.dataset.cdTxt = '';
      cdEl.textContent = '';
    }
  }

  private flashHitmarker(h: { crit: boolean; elim: boolean }): void {
    this.hitmarker.classList.remove('active', 'crit', 'elim');
    void this.hitmarker.offsetWidth;
    this.hitmarker.classList.add('active');
    if (h.crit) this.hitmarker.classList.add('crit');
    if (h.elim) this.hitmarker.classList.add('elim');
    this.fpsCrosshair.style.transform = `scale(${(this.getSave().settings.crosshairSize || 1) * 1.32})`;

    window.clearTimeout(this.hitmarkerTimeout);
    this.hitmarkerTimeout = window.setTimeout(() => {
      this.hitmarker.classList.remove('active', 'crit', 'elim');
      this.fpsCrosshair.style.transform = `scale(${this.getSave().settings.crosshairSize || 1})`;
    }, 150);
  }

  private spawnDirectionalDamageArc(d: { angleRad: number; amount: number }): void {
    if (this.currentScreen !== 'playing') return;
    while (this.damageDirectionLayer.childElementCount >= 6) {
      this.damageDirectionLayer.firstElementChild?.remove();
    }
    const el = document.createElement('div');
    el.className = 'dmg-dir-arc';
    const deg = (d.angleRad * 180) / Math.PI;
    el.style.transform = `rotate(${deg.toFixed(1)}deg)`;
    this.damageDirectionLayer.appendChild(el);
    const cleanup = () => el.remove();
    el.addEventListener('animationend', cleanup, { once: true });
    window.setTimeout(cleanup, 480);
  }

  private showStreakBanner(b: { title: string; sub: string; color: string }): void {
    const banner = document.getElementById('elim-streak-banner');
    const titleEl = document.getElementById('streak-banner-title');
    const subEl = document.getElementById('streak-banner-sub');
    if (!banner || !titleEl || !subEl) return;
    titleEl.textContent = b.title;
    titleEl.style.color = b.color;
    subEl.textContent = b.sub;
    banner.style.borderColor = b.color;
    banner.classList.remove('active');
    void banner.offsetWidth;
    banner.classList.add('active');
    window.clearTimeout(this.streakBannerTimer);
    this.streakBannerTimer = window.setTimeout(() => {
      banner.classList.remove('active');
    }, 2200);
  }

  private drawRadar(radar: HudSnapshot['radar']): void {
    const ctx = this.radarCtx;
    const w = this.radarCanvas.width;
    const h = this.radarCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const rScale = (w * 0.45) / radar.arenaRadius;
    const pal = this.getPaletteColors(this.getSave().settings.colorblindMode);

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0f172b';
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.48, 0, Math.PI * 2);
    ctx.fill();

    // Current Zone Circle
    const zx = cx + radar.zoneCenterX * rScale;
    const zy = cy + radar.zoneCenterZ * rScale;
    ctx.strokeStyle = pal.zone;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(zx, zy, radar.zoneRadius * rScale, 0, Math.PI * 2);
    ctx.stroke();

    // Next Safe Zone Dashed Circle
    const nzx = cx + radar.nextCenterX * rScale;
    const nzy = cy + radar.nextCenterZ * rScale;
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = pal.nextZone;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(nzx, nzy, radar.nextZoneRadius * rScale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // KOTH Hill Marker
    if (radar.kothHill) {
      ctx.strokeStyle = '#39f076';
      ctx.fillStyle = 'rgba(57, 240, 118, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(
        cx + radar.kothHill.x * rScale,
        cy + radar.kothHill.z * rScale,
        Math.max(5, radar.kothHill.radius * rScale),
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.stroke();
    }

    const px = cx + radar.player.x * rScale;
    const py = cy + radar.player.z * rScale;
    if (Math.hypot(radar.player.x - radar.nextCenterX, radar.player.z - radar.nextCenterZ) > radar.nextZoneRadius * 0.7) {
      ctx.setLineDash([2, 3]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(nzx, nzy);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Jump Pads
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    for (const bp of radar.boostPads ?? []) {
      ctx.beginPath();
      ctx.arc(cx + bp.x * rScale, cy + bp.z * rScale, 3.2, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = pal.heal;
    for (const hp of radar.heals) {
      ctx.fillRect(cx + hp.x * rScale - 2, cy + hp.z * rScale - 2, 4, 4);
    }

    // Supply Drops (Golden Diamonds without save/restore)
    if (radar.supplyDrops && radar.supplyDrops.length > 0) {
      ctx.strokeStyle = '#0f121d';
      ctx.lineWidth = 1.2;
      for (const sd of radar.supplyDrops) {
        const sx = cx + sd.x * rScale;
        const sy = cy + sd.z * rScale;
        ctx.fillStyle = sd.landed ? '#ffd62e' : '#24e5ff';
        ctx.beginPath();
        ctx.moveTo(sx, sy - 4.8);
        ctx.lineTo(sx + 4.8, sy);
        ctx.lineTo(sx, sy + 4.8);
        ctx.lineTo(sx - 4.8, sy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Gunfire Acoustic Pings
    if (radar.pings && radar.pings.length > 0) {
      ctx.lineWidth = 1.8;
      for (const ping of radar.pings) {
        ctx.globalAlpha = Math.max(0.15, Math.min(1, ping.alpha));
        ctx.strokeStyle = ping.isAlly ? pal.ally : '#ff9f1c';
        ctx.beginPath();
        ctx.arc(cx + ping.x * rScale, cy + ping.z * rScale, 5 + (1 - ping.alpha) * 6, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 2;
    for (const v of radar.vortexes) {
      ctx.beginPath();
      ctx.arc(cx + v.x * rScale, cy + v.z * rScale, 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = pal.ally;
    for (const a of radar.allies) {
      ctx.beginPath();
      ctx.arc(cx + a.x * rScale, cy + a.z * rScale, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = pal.enemy;
    for (const e of radar.enemies) {
      ctx.beginPath();
      ctx.arc(cx + e.x * rScale, cy + e.z * rScale, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Drop Special Owner Bounty Marker
    if (radar.dropSpecialOwner) {
      const dsx = cx + radar.dropSpecialOwner.x * rScale;
      const dsy = cy + radar.dropSpecialOwner.z * rScale;
      ctx.strokeStyle = '#ffd62e';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(dsx, dsy, 6.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Bounty Hunter Designated Target Reticle
    if (radar.bountyTarget) {
      const btx = cx + radar.bountyTarget.x * rScale;
      const bty = cy + radar.bountyTarget.z * rScale;
      const pulse = 7 + Math.sin(performance.now() * 0.009) * 2.2;
      ctx.strokeStyle = '#ffd62e';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(btx, bty, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ff3b9a';
      ctx.beginPath();
      ctx.arc(btx, bty, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd62e';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(btx - pulse - 2, bty);
      ctx.lineTo(btx + pulse + 2, bty);
      ctx.moveTo(btx, bty - pulse - 2);
      ctx.lineTo(btx, bty + pulse + 2);
      ctx.stroke();
    }

    const fwdX = -Math.sin(radar.player.yaw);
    const fwdY = -Math.cos(radar.player.yaw);
    const baseAngle = Math.atan2(fwdY, fwdX);

    ctx.fillStyle = 'rgba(36, 229, 255, 0.25)';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.arc(px, py, 16, baseAngle - 0.45, baseAngle + 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffd62e';
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  private pushKillFeed(text: string): void {
    this.killMessages.unshift({ text, born: performance.now() });
    if (this.killMessages.length > 4) this.killMessages.length = 4;
    this.renderKillFeed();
  }

  private pruneKillFeed(): void {
    const now = performance.now();
    const before = this.killMessages.length;
    this.killMessages = this.killMessages.filter((k) => now - k.born < 4500);
    if (this.killMessages.length !== before) this.renderKillFeed();
  }

  private renderKillFeed(): void {
    this.killFeedEl.innerHTML = '';
    for (const item of this.killMessages) {
      const div = document.createElement('div');
      div.className = 'kill-item';
      if (item.text.includes('[APEX EVO LV.7]')) {
        div.style.cssText =
          'background:linear-gradient(90deg,rgba(36,229,255,0.28),rgba(255,59,154,0.28),rgba(255,214,46,0.28));border:2px solid #24e5ff;color:#fff7c2;font-weight:900;box-shadow:0 0 12px rgba(36,229,255,0.55)';
      }
      div.textContent = item.text;
      this.killFeedEl.appendChild(div);
    }
  }

  private spawnDamagePopup(p: { x: number; y: number; text: string; kind: 'dmg' | 'crit' | 'heal' | 'vortex' }): void {
    while (this.floatingLayer.childElementCount >= 18) {
      this.floatingLayer.firstElementChild?.remove();
    }
    const el = document.createElement('div');
    el.className = `dmg-pop ${p.kind}`;
    el.textContent = p.text;
    el.style.left = `${p.x.toFixed(1)}px`;
    el.style.top = `${p.y.toFixed(1)}px`;
    this.floatingLayer.appendChild(el);
    const cleanup = () => el.remove();
    el.addEventListener('animationend', cleanup, { once: true });
    window.setTimeout(cleanup, 600);
  }

  // =========================================================
  // DAILY BOUNTIES
  // =========================================================
  private openBountiesModal(): void {
    this.titleScreen.classList.remove('active');
    this.bountiesScreen.classList.add('active');
    this.engine.setModalOpen(true);
    this.renderBountiesList();
  }

  private renderBountiesList(): void {
    const save = this.getSave();
    document.getElementById('bounties-meta')!.textContent =
      `Bounty Date: ${save.dailyBountiesDate} · Complete objectives in any match to claim Coins & RP!`;
    const list = document.getElementById('bounties-list')!;
    list.innerHTML = '';

    for (const b of save.dailyBounties) {
      const row = document.createElement('div');
      row.className = 'list-row';
      const done = b.progress >= b.target;
      const pct = Math.min(100, Math.round((b.progress / Math.max(1, b.target)) * 100));
      row.innerHTML = `
        <div style="flex:1;min-width:200px">
          <div style="font-family:var(--font-display);font-size:19px;color:var(--yellow)">${b.title}</div>
          <div style="font-size:12px;color:#c9d7ff;margin:2px 0 5px">${b.desc}</div>
          <div class="hp-bar-outer" style="height:10px;max-width:300px">
            <div class="hp-bar-fill" style="width:${pct}%;background:linear-gradient(90deg, var(--cyan), var(--lime))"></div>
          </div>
          <div style="font-size:11px;color:#a9b8dc;margin-top:3px">Progress: <b>${b.progress} / ${b.target}</b> · Reward: <span style="color:var(--yellow)">+${b.rewardCoins} Coins</span> &amp; <span style="color:var(--cyan)">+${b.rewardRp} RP</span></div>
        </div>
      `;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `comic-btn small ${b.claimed ? 'dark' : done ? 'lime' : 'dark'}`;
      btn.textContent = b.claimed ? 'CLAIMED' : done ? 'CLAIM REWARD' : `${b.progress}/${b.target}`;
      btn.disabled = !done || b.claimed;
      btn.addEventListener('click', () => {
        if (!done || b.claimed) return;
        b.claimed = true;
        save.coins += b.rewardCoins;
        save.mmr += b.rewardRp;
        this.audio.play('egg_hatch');
        this.saveNow();
        this.refreshLobbyMeta();
        this.renderBountiesList();
      });
      row.appendChild(btn);
      list.appendChild(row);
    }
  }

  // =========================================================
  // SETTINGS (GRAPHICS, CROSSHAIR, SENSITIVITY, COLORBLIND, TELEMETRY, AUDIO)
  // =========================================================
  private openSettingsModal(returnTo: 'title' | 'pause' | 'playing'): void {
    this.settingsReturnTarget = returnTo;
    this.titleScreen.classList.remove('active');
    this.settingsScreen.classList.add('active');
    this.engine.setModalOpen(true);
    this.renderSettingsPanel();
  }

  private closeSettingsModal(): void {
    this.settingsScreen.classList.remove('active');
    this.saveNow();
    this.applyCrosshairSettings();
    this.engine.refreshTouchControls();
    this.refreshLobbyMeta();
    this.engine.setModalOpen(false);
    if (this.settingsReturnTarget === 'title') {
      this.titleScreen.classList.add('active');
    } else if (this.settingsReturnTarget === 'pause') {
      this.pauseScreen.classList.add('active');
    } else {
      this.engine.resume();
    }
    this.syncMobileOverlayVisibility();
  }

  private renderSettingsPanel(): void {
    const save = this.getSave();
    const s = save.settings;

    const gfxRow = document.getElementById('settings-graphics-quality');
    if (gfxRow) {
      gfxRow.innerHTML = '';
      const qualities: Array<{ id: GraphicsQuality; label: string }> = [
        { id: 'low', label: 'LOW (MAX FPS)' },
        { id: 'medium', label: 'MEDIUM' },
        { id: 'high', label: 'HIGH (SHADOWS+BLOOM)' },
      ];
      for (const q of qualities) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `tab-btn${(s.graphicsQuality ?? 'medium') === q.id ? ' active' : ''}`;
        btn.textContent = q.label;
        btn.addEventListener('click', () => {
          this.audio.play('ui');
          s.graphicsQuality = q.id;
          this.engine.applyGraphicsQuality(q.id);
          this.renderSettingsPanel();
        });
        gfxRow.appendChild(btn);
      }
    }

    const stylesRow = document.getElementById('settings-ch-styles')!;
    stylesRow.innerHTML = '';
    const styles: Array<{ id: CrosshairStyle; label: string }> = [
      { id: 'cross', label: 'CROSS' },
      { id: 'dot', label: 'DOT' },
      { id: 'circle', label: 'CIRCLE' },
      { id: 'chevron', label: 'CHEVRON' },
    ];
    for (const st of styles) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tab-btn${s.crosshairStyle === st.id ? ' active' : ''}`;
      btn.textContent = st.label;
      btn.addEventListener('click', () => {
        this.audio.play('ui');
        s.crosshairStyle = st.id;
        this.applyCrosshairSettings();
        this.renderSettingsPanel();
      });
      stylesRow.appendChild(btn);
    }

    const colorsRow = document.getElementById('settings-ch-colors')!;
    colorsRow.innerHTML = '';
    for (const hex of CROSSHAIR_COLORS) {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = `color-dot${s.crosshairColor.toLowerCase() === hex.toLowerCase() ? ' active' : ''}`;
      dot.style.background = hex;
      dot.addEventListener('click', () => {
        this.audio.play('ui');
        s.crosshairColor = hex;
        this.applyCrosshairSettings();
        this.renderSettingsPanel();
      });
      colorsRow.appendChild(dot);
    }

    const chSizeSlider = document.getElementById('slider-ch-size') as HTMLInputElement;
    const chSizeLbl = document.getElementById('lbl-ch-size')!;
    chSizeSlider.value = String(s.crosshairSize);
    chSizeLbl.textContent = `${s.crosshairSize.toFixed(1)}x`;
    chSizeSlider.oninput = () => {
      s.crosshairSize = Number.parseFloat(chSizeSlider.value);
      chSizeLbl.textContent = `${s.crosshairSize.toFixed(1)}x`;
      this.applyCrosshairSettings();
    };

    const sensSlider = document.getElementById('slider-aim-sens') as HTMLInputElement;
    const sensLbl = document.getElementById('lbl-aim-sens')!;
    sensSlider.value = String(s.aimSensitivity);
    sensLbl.textContent = `${s.aimSensitivity.toFixed(1)}x`;
    sensSlider.oninput = () => {
      s.aimSensitivity = Number.parseFloat(sensSlider.value);
      sensLbl.textContent = `${s.aimSensitivity.toFixed(1)}x`;
    };

    const cbRow = document.getElementById('settings-colorblind-mode');
    if (cbRow) {
      cbRow.innerHTML = '';
      const cbModes: Array<{ id: ColorblindMode; label: string }> = [
        { id: 'none', label: 'DEFAULT' },
        { id: 'protanopia', label: 'PROTANOPIA' },
        { id: 'deuteranopia', label: 'DEUTERANOPIA' },
        { id: 'tritanopia', label: 'TRITANOPIA' },
      ];
      for (const cb of cbModes) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `tab-btn${(s.colorblindMode ?? 'none') === cb.id ? ' active' : ''}`;
        btn.textContent = cb.label;
        btn.addEventListener('click', () => {
          this.audio.play('ui');
          s.colorblindMode = cb.id;
          this.renderSettingsPanel();
        });
        cbRow.appendChild(btn);
      }
    }

    const shakeBtn = document.getElementById('btn-settings-shake');
    if (shakeBtn) {
      const on = s.screenShake ?? true;
      shakeBtn.textContent = on ? 'SHAKE: ON' : 'SHAKE: OFF';
      shakeBtn.className = `comic-btn small ${on ? 'lime' : 'dark'}`;
      shakeBtn.onclick = () => {
        this.audio.play('ui');
        s.screenShake = !(s.screenShake ?? true);
        this.renderSettingsPanel();
      };
    }

    const impactBtn = document.getElementById('btn-settings-impact');
    if (impactBtn) {
      const on = s.impactEffects ?? true;
      impactBtn.textContent = on ? 'IMPACT FX: ON' : 'IMPACT FX: OFF';
      impactBtn.className = `comic-btn small ${on ? 'lime' : 'dark'}`;
      impactBtn.onclick = () => {
        this.audio.play('ui');
        s.impactEffects = !(s.impactEffects ?? true);
        this.renderSettingsPanel();
      };
    }

    const fpsBtn = document.getElementById('btn-settings-fps');
    if (fpsBtn) {
      const on = s.showFpsPing ?? false;
      fpsBtn.textContent = on ? 'FPS/PING: ON' : 'FPS/PING: OFF';
      fpsBtn.className = `comic-btn small ${on ? 'cyan' : 'dark'}`;
      fpsBtn.onclick = () => {
        this.audio.play('ui');
        s.showFpsPing = !(s.showFpsPing ?? false);
        this.renderSettingsPanel();
      };
    }

    const mobRow = document.getElementById('settings-mobile-mode')!;
    mobRow.innerHTML = '';
    const mobModes: Array<{ id: MobileControlsMode; label: string }> = [
      { id: 'auto', label: 'AUTO (TOUCH)' },
      { id: 'on', label: 'ALWAYS ON' },
      { id: 'off', label: 'OFF' },
    ];
    for (const mm of mobModes) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tab-btn${s.mobileControls === mm.id ? ' active' : ''}`;
      btn.textContent = mm.label;
      btn.addEventListener('click', () => {
        this.audio.play('ui');
        s.mobileControls = mm.id;
        this.renderSettingsPanel();
      });
      mobRow.appendChild(btn);
    }

    const muteBtn = document.getElementById('btn-settings-mute')!;
    muteBtn.textContent = save.muted ? 'SFX: OFF' : 'SFX: ON';
    muteBtn.onclick = () => {
      save.muted = !save.muted;
      this.audio.setMuted(save.muted);
      this.renderSettingsPanel();
    };

    const annBtn = document.getElementById('btn-settings-announcer');
    if (annBtn) {
      const annOn = s.announcerEnabled ?? true;
      annBtn.textContent = annOn ? 'ANNOUNCER: ON' : 'ANNOUNCER: OFF';
      annBtn.className = `comic-btn small ${annOn ? 'lime' : 'dark'}`;
      annBtn.onclick = () => {
        this.audio.play('ui');
        const next = !(s.announcerEnabled ?? true);
        s.announcerEnabled = next;
        this.audio.setAnnouncerEnabled(next);
        this.renderSettingsPanel();
      };
    }

    const annSlider = document.getElementById('slider-announcer-vol') as HTMLInputElement | null;
    const annLbl = document.getElementById('lbl-announcer-vol');
    if (annSlider && annLbl) {
      const vol = s.announcerVolume ?? 0.85;
      annSlider.value = String(vol);
      annLbl.textContent = `${Math.round(vol * 100)}%`;
      annSlider.oninput = () => {
        const nextVol = Math.max(0, Math.min(1, Number(annSlider.value)));
        s.announcerVolume = nextVol;
        annLbl.textContent = `${Math.round(nextVol * 100)}%`;
        this.audio.setAnnouncerVolume(nextVol);
      };
    }

    const testVoiceBtn = document.getElementById('btn-settings-test-voice');
    if (testVoiceBtn) {
      testVoiceBtn.onclick = () => {
        this.audio.announce('tourney_finals', true);
      };
    }

    const aimAssistBtn = document.getElementById('btn-settings-mobile-aim-assist');
    const aimAssistDesc = document.getElementById('settings-aim-assist-desc');
    if (aimAssistBtn) {
      const on = s.mobileAimAssist !== false;
      const lvl = getPlayerLevelInfo(save.xp ?? 0).level;
      const strengthPct = Math.round(Math.max(0.06, 0.52 - Math.min(1, (lvl - 1) / 45) * 0.44) * 100);
      aimAssistBtn.textContent = on ? `AIM ASSIST: ON (${strengthPct}%)` : 'AIM ASSIST: OFF';
      aimAssistBtn.className = `comic-btn small ${on ? 'lime' : 'dark'}`;
      if (aimAssistDesc) {
        aimAssistDesc.textContent = `Mobile/touch devices only (never affects desktop mouse). Level ${lvl} assist: ${strengthPct}% (decreases as you level up).`;
      }
      aimAssistBtn.onclick = () => {
        this.audio.play('ui');
        s.mobileAimAssist = !(s.mobileAimAssist !== false);
        this.renderSettingsPanel();
      };
    }

    const replayTutBtn = document.getElementById('btn-settings-replay-tutorial');
    if (replayTutBtn) {
      replayTutBtn.onclick = () => {
        this.audio.play('ui');
        save.tutorialCompleted = false;
        this.forceTutorialOnStart = true;
        this.saveNow();
        this.closeSettingsModal();
        if (this.currentScreen === 'playing') {
          this.showTutorialStep(1);
        } else {
          this.selectMode('training');
          this.engine.startMatch();
        }
      };
    }

    this.applyCrosshairSettings();
  }

  // =========================================================
  // EGG RNG HATCHERY & COSMETIC SHOP (LIVE 3D + SVG PREVIEWS)
  // =========================================================
  private syncPreview3dTemplates(): void {
    const { fighterTemplate, petTemplates } = this.engine.getPreviewAssets();
    this.preview3d.setTemplates(fighterTemplate, petTemplates);
    const spinTxt = this.preview3d.isAutoSpin() ? '↻ SPIN: ON' : '↻ SPIN: OFF';
    const petTxt = this.preview3d.isPetVisible() ? '🐾 PET: ON' : '🐾 PET: OFF';
    document.getElementById('btn-shop-spin')!.textContent = spinTxt;
    document.getElementById('btn-custom-spin')!.textContent = spinTxt;
    document.getElementById('btn-shop-pet')!.textContent = petTxt;
    document.getElementById('btn-custom-pet')!.textContent = petTxt;
  }

  private updateShopPreviewLabel(): void {
    const lbl = document.getElementById('shop-preview-label')!;
    lbl.innerHTML = `<strong>${this.shopPreviewTitle}</strong>${this.shopPreviewDesc}`;
    document.getElementById('btn-shop-reset')!.style.display = this.shopPreviewOverrides ? 'inline-flex' : 'none';
  }

  private previewShopItem(title: string, desc: string, overrides: PreviewOverrides): void {
    this.shopPreviewOverrides = overrides;
    this.shopPreviewTitle = `PREVIEW: ${title.toUpperCase()}`;
    this.shopPreviewDesc = desc;
    this.updateShopPreviewLabel();
    this.preview3d.updateFromSave(this.getSave(), this.engine.getPreviewWeapon(), this.shopPreviewOverrides);
  }

  private resetShopPreview(): void {
    this.shopPreviewOverrides = undefined;
    this.shopPreviewTitle = 'YOUR EQUIPPED FIGHTER';
    this.shopPreviewDesc = 'Tap or hover any item to preview it live on your 3D character!';
    this.updateShopPreviewLabel();
    this.preview3d.updateFromSave(this.getSave(), this.engine.getPreviewWeapon());
  }

  private openShop(returnTo: 'title' | 'result' | 'playing', initialTab?: ShopTab): void {
    this.shopReturnTarget = returnTo;
    if (initialTab) {
      this.shopTab = initialTab;
      document.querySelectorAll('[data-shop-tab]').forEach((b) =>
        b.classList.toggle('active', (b as HTMLElement).dataset.shopTab === initialTab),
      );
    }
    this.titleScreen.classList.remove('active');
    this.resultScreen.classList.remove('active');
    this.shopScreen.classList.add('active');
    this.engine.setModalOpen(true);
    this.syncPreview3dTemplates();
    this.preview3d.mount(document.getElementById('shop-preview-slot')!);
    this.resetShopPreview();
    this.renderShopItems();
  }

  private closeShop(): void {
    this.preview3d.unmount();
    this.shopPreviewOverrides = undefined;
    this.shopScreen.classList.remove('active');
    this.engine.setModalOpen(false);
    this.engine.refreshLoadout();
    this.refreshLobbyMeta();
    if (this.shopReturnTarget === 'title') {
      this.titleScreen.classList.add('active');
    } else if (this.shopReturnTarget === 'result') {
      this.resultScreen.classList.add('active');
    } else {
      this.engine.resume();
    }
  }

  private renderShopItems(): void {
    const save = this.getSave();
    document.getElementById('shop-coins')!.textContent = String(save.coins);
    const shopGems = document.getElementById('shop-gems');
    if (shopGems) shopGems.textContent = String(save.gems ?? 0);
    const shopTickets = document.getElementById('shop-tickets');
    if (shopTickets) shopTickets.textContent = String(save.spinTickets ?? 0);

    const grid = document.getElementById('shop-grid')!;
    grid.innerHTML = '';

    const clanBonus = getClanUpgradeBonuses(save);
    const discountPct = Math.round((1 - clanBonus.eggDiscountMult) * 100);

    if (this.shopTab === 'spin') {
      const totalWeight = LUCKY_SPIN_PRIZES.reduce((a, p) => a + p.weight, 0);
      const sliceCount = LUCKY_SPIN_PRIZES.length;
      const sliceDeg = 360 / sliceCount;
      const today = getTodayDateKey();
      const spunToday = save.lastSpinDate === today;

      const polar = (deg: number, r: number): { x: number; y: number } => {
        const rad = ((deg - 90) * Math.PI) / 180;
        return { x: +(r * Math.cos(rad)).toFixed(2), y: +(r * Math.sin(rad)).toFixed(2) };
      };
      const SHORT_SPIN_LABELS: Record<string, string> = {
        spin_coins_150: '+150 COINS',
        spin_gems_35: '+35 GEMS',
        spin_coins_400: '+400 COINS',
        spin_egg_magma: 'MAGMA EGG',
        spin_wskin_prism: 'PRISM SKIN',
        spin_xp_250: '+250 S.XP',
        spin_egg_galactic: 'OMEGA EGG',
        spin_gems_100: '+100 GEMS',
      };

      const svgSlices = LUCKY_SPIN_PRIZES.map((p, idx) => {
        const a0 = idx * sliceDeg;
        const a1 = (idx + 1) * sliceDeg;
        const mid = a0 + sliceDeg * 0.5;
        const p0 = polar(a0, 112);
        const p1 = polar(a1, 112);
        const pathD = `M 0 0 L ${p0.x} ${p0.y} A 112 112 0 0 1 ${p1.x} ${p1.y} Z`;
        const shortLbl = SHORT_SPIN_LABELS[p.id] ?? p.label.slice(0, 10).toUpperCase();
        return `
          <path d="${pathD}" fill="${p.color}" stroke="#0f121d" stroke-width="2.6"></path>
          <g transform="rotate(${mid.toFixed(1)})">
            <text x="0" y="-85" text-anchor="middle" dominant-baseline="central" font-size="18">${p.icon}</text>
            <text x="0" y="-60" text-anchor="middle" dominant-baseline="central" fill="#0f121d" stroke="#ffffff" stroke-width="2.1" paint-order="stroke" font-family="Bangers,sans-serif" font-size="8.6" letter-spacing="0.25">${shortLbl}</text>
          </g>
        `;
      }).join('');

      const bulbsHtml = Array.from({ length: 16 }, (_, idx) => {
        const deg = (idx * 360) / 16;
        const rad = ((deg - 90) * Math.PI) / 180;
        const lx = (50 + Math.cos(rad) * 47.2).toFixed(2);
        const ly = (50 + Math.sin(rad) * 47.2).toFixed(2);
        return `<span class="lucky-wheel-bulb${idx % 2 === 1 ? ' alt' : ''}" style="left:${lx}%;top:${ly}%;transform:translate(-50%,-50%)"></span>`;
      }).join('');

      const hasTicket = (save.spinTickets ?? 0) > 0;
      const canSpin = !this.wheelSpinning && !spunToday && (hasTicket || (save.gems ?? 0) >= LUCKY_SPIN_COST_GEMS);

      const statusLine = this.wheelSpinning
        ? '🎡 SPINNING THE VORTEX WHEEL...'
        : spunToday
          ? this.lastSpinBanner
            ? `${this.lastSpinBanner} · Daily Spin Used — Come back tomorrow!`
            : '⏳ Daily Spin Used — Come back tomorrow!'
          : this.lastSpinBanner || '✨ 1 FREE/PAID SPIN AVAILABLE TODAY!';

      const stage = document.createElement('div');
      stage.className = 'lucky-wheel-stage';
      stage.innerHTML = `
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center">
          <div class="item-name" style="font-size:24px;color:var(--yellow)">🎡 VORTEX LUCKY SPIN WHEEL</div>
          <span class="tag-chip" style="color:${spunToday ? '#ff9ed2' : 'var(--lime)'};border-color:${spunToday ? 'var(--magenta)' : 'var(--lime)'}">
            ${spunToday ? '0 / 1 DAILY SPIN LEFT' : '1 / 1 DAILY SPIN READY'}
          </span>
        </div>
        <div style="font-size:12px;color:#cfe6ff">Limit <b>1 Spin Per Day</b> · Use <b>1 Spin Ticket 🎟️</b> or <b>${LUCKY_SPIN_COST_GEMS} Gems 💎</b> to win Skins, Eggs &amp; Jackpot Gems!</div>
        <div class="lucky-wheel-wrap">
          <div class="lucky-wheel-rim">${bulbsHtml}</div>
          <div id="lucky-wheel-pointer" class="lucky-wheel-pointer"></div>
          <div id="lucky-wheel-disc" class="lucky-wheel-disc" style="transform:rotate(${this.wheelRotationDeg}deg)">
            <svg class="lucky-wheel-svg" viewBox="-115 -115 230 230" aria-hidden="true">
              ${svgSlices}
            </svg>
          </div>
          <div class="lucky-wheel-hub">SPIN</div>
        </div>
        <div id="lucky-spin-result" style="font-family:var(--font-display);font-size:18px;color:${spunToday ? 'var(--yellow)' : 'var(--lime)'};min-height:24px">${statusLine}</div>
      `;
      const spinBtn = document.createElement('button');
      spinBtn.type = 'button';
      spinBtn.id = 'btn-lucky-spin-now';
      spinBtn.className = `comic-btn ${spunToday ? 'dark' : 'hero-cta'}`;
      spinBtn.disabled = !canSpin;
      spinBtn.textContent = this.wheelSpinning
        ? '🎡 SPINNING...'
        : spunToday
          ? 'Daily Spin Used — Come back tomorrow!'
          : hasTicket
            ? `🎟️ DAILY SPIN (${save.spinTickets} TICKET${save.spinTickets === 1 ? '' : 'S'})`
            : (save.gems ?? 0) >= LUCKY_SPIN_COST_GEMS
              ? `💎 DAILY SPIN (${LUCKY_SPIN_COST_GEMS} GEMS)`
              : `NEED 1 TICKET OR ${LUCKY_SPIN_COST_GEMS} 💎`;
      spinBtn.addEventListener('click', () => this.spinLuckyWheel());
      stage.appendChild(spinBtn);
      grid.appendChild(stage);

      for (const prize of LUCKY_SPIN_PRIZES) {
        const pct = Math.round((prize.weight / totalWeight) * 100);
        const pCard = document.createElement('div');
        pCard.className = 'shop-item';
        pCard.style.borderColor = prize.color;
        pCard.innerHTML = `
          <div class="item-head">
            <span style="font-size:28px">${prize.icon}</span>
            <span class="rarity-tag" style="background:${prize.color};color:#0f121d">${pct}% ODDS</span>
          </div>
          <div class="item-name">${prize.label}</div>
          <div class="item-desc">Lucky Wheel Reward Slot</div>
        `;
        grid.appendChild(pCard);
      }
      return;
    }

    if (this.shopTab === 'armor') {
      const effArmor = getEffectiveArmorStats(save);
      const summaryCard = document.createElement('div');
      summaryCard.className = 'shop-item';
      summaryCard.style.gridColumn = '1 / -1';
      summaryCard.style.borderColor = 'var(--cyan)';
      summaryCard.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div>
            <div class="item-name" style="color:var(--cyan)">🛡️ YOUR ACTIVE MATCH ARMOR LOADOUT</div>
            <div class="item-desc">Spawn Shield: <b style="color:var(--lime)">${effArmor.startShield} / ${effArmor.maxShield} MAX</b> · Armor Plates: <b style="color:var(--yellow)">${effArmor.startPlates} Start / ${effArmor.maxPlates} Max</b> (includes Clan +${clanBonus.bonusShield} Shield!)</div>
          </div>
          <span class="tag-chip" style="color:#7df9ff;font-size:12px">💎 GEMS: ${save.gems ?? 0}</span>
        </div>
      `;
      grid.appendChild(summaryCard);

      const curArmorTier = save.armorTier ?? 0;
      for (const ar of ARMOR_UPGRADES) {
        if (ar.tier === 0) continue;
        const owned = curArmorTier >= ar.tier;
        const nextUnlock = ar.tier === curArmorTier + 1;
        const card = this.buildShopCard({
          title: `Tier ${ar.tier}: ${ar.name}`,
          subtitle: ar.desc,
          badge: owned ? 'OWNED' : `ARMOR T${ar.tier}`,
          thumbHtml: renderArmorSvg(ar.tier, ar.tier >= 4 ? '#ffd62e' : '#24e5ff', false),
          owned,
          equipped: curArmorTier === ar.tier,
          priceLabel: nextUnlock ? `💎 BUY · ${ar.gemCost} GEMS` : `LOCKED (BUY T${ar.tier - 1} FIRST)`,
          canAction: nextUnlock && (save.gems ?? 0) >= ar.gemCost,
          onPreview: () => this.resetShopPreview(),
          onAction: () => {
            if (!nextUnlock || (save.gems ?? 0) < ar.gemCost) return;
            save.gems -= ar.gemCost;
            save.armorTier = ar.tier;
            this.audio.play('plate');
            this.saveNow();
            this.refreshLobbyMeta();
            this.renderShopItems();
          },
        });
        grid.appendChild(card);
      }

      const curPlateTier = save.plateTier ?? 0;
      for (const pl of PLATE_UPGRADES) {
        if (pl.tier === 0) continue;
        const owned = curPlateTier >= pl.tier;
        const nextUnlock = pl.tier === curPlateTier + 1;
        const card = this.buildShopCard({
          title: `Plate Rig ${pl.tier}: ${pl.name}`,
          subtitle: pl.desc,
          badge: owned ? 'OWNED' : `PLATES T${pl.tier}`,
          thumbHtml: renderArmorSvg(pl.tier, '#39f076', true),
          owned,
          equipped: curPlateTier === pl.tier,
          priceLabel: nextUnlock ? `💎 BUY · ${pl.gemCost} GEMS` : `LOCKED (BUY T${pl.tier - 1} FIRST)`,
          canAction: nextUnlock && (save.gems ?? 0) >= pl.gemCost,
          onPreview: () => this.resetShopPreview(),
          onAction: () => {
            if (!nextUnlock || (save.gems ?? 0) < pl.gemCost) return;
            save.gems -= pl.gemCost;
            save.plateTier = pl.tier;
            this.audio.play('gem');
            this.saveNow();
            this.refreshLobbyMeta();
            this.renderShopItems();
          },
        });
        grid.appendChild(card);
      }
      return;
    }

    if (this.shopTab === 'enchants') {
      const unlockedEnch = save.unlockedEnchantments ?? ['none'];
      const eqW = save.equippedWeaponEnchant ?? 'none';
      const eqA = save.equippedArmorEnchant ?? 'none';
      const banner = document.createElement('div');
      banner.className = 'shop-item';
      banner.style.gridColumn = '1 / -1';
      banner.style.borderColor = 'var(--purple)';
      banner.innerHTML = `
        <div class="item-name" style="color:#f0abfc">✨ WEAPON &amp; ARMOR ENCHANTMENTS</div>
        <div class="item-desc">Equip 1 Weapon Enchantment (visual barrel runes + Flame/Frost/Lifesteal/Lightning/Swift/Piercing) &amp; 1 Armor Enchantment (Thorns/Regen/Fortified/Cryo/Stride). Active: <b style="color:var(--cyan)">${getEnchantmentById(eqW).name}</b> · <b style="color:var(--lime)">${eqA === 'none' ? 'No Armor Enchant' : getEnchantmentById(eqA).name}</b></div>
      `;
      grid.appendChild(banner);

      for (const ench of ENCHANTMENTS) {
        if (ench.id === 'none') continue;
        const owned = unlockedEnch.includes(ench.id);
        const isWep = ench.slot === 'weapon';
        const equipped = isWep ? eqW === ench.id : eqA === ench.id;
        const card = this.buildShopCard({
          title: ench.name,
          subtitle: `${ench.effectSummary ?? ench.desc} — ${ench.desc}`,
          badge: equipped ? 'EQUIPPED' : isWep ? '🔫 WEAPON ENCHANT' : '🛡️ ARMOR ENCHANT',
          thumbHtml: renderEnchantmentSvg(ench),
          owned,
          equipped,
          priceLabel: `🪙 ${ench.price} COINS`,
          canAction: owned ? true : save.coins >= ench.price,
          onPreview: () =>
            this.previewShopItem(
              ench.name,
              ench.effectSummary ?? ench.desc,
              isWep ? { weaponEnchant: ench.id as WeaponEnchantmentId } : {},
            ),
          onAction: () => {
            if (!owned) {
              if (save.coins < ench.price) return;
              save.coins -= ench.price;
              if (!save.unlockedEnchantments) save.unlockedEnchantments = ['none'];
              save.unlockedEnchantments.push(ench.id);
            }
            if (isWep) {
              save.equippedWeaponEnchant = (equipped ? 'none' : ench.id) as WeaponEnchantmentId;
            } else {
              save.equippedArmorEnchant = (equipped ? 'none' : ench.id) as ArmorEnchantmentId;
            }
            this.audio.play('enchant');
            this.saveNow();
            this.engine.refreshLoadout();
            this.resetShopPreview();
            this.renderShopItems();
          },
        });
        if (owned && equipped) {
          const btn = card.querySelector('button:last-of-type') as HTMLButtonElement | null;
          if (btn) {
            btn.disabled = false;
            btn.textContent = 'UNEQUIP';
          }
        }
        if (!owned && ench.gemPrice) {
          const gBtn = document.createElement('button');
          gBtn.type = 'button';
          gBtn.className = 'comic-btn small cyan';
          gBtn.textContent = `💎 BUY · ${ench.gemPrice} GEMS`;
          gBtn.disabled = (save.gems ?? 0) < ench.gemPrice;
          gBtn.addEventListener('click', () => {
            if ((save.gems ?? 0) < ench.gemPrice!) return;
            save.gems -= ench.gemPrice!;
            if (!save.unlockedEnchantments) save.unlockedEnchantments = ['none'];
            if (!save.unlockedEnchantments.includes(ench.id)) save.unlockedEnchantments.push(ench.id);
            if (isWep) save.equippedWeaponEnchant = ench.id as WeaponEnchantmentId;
            else save.equippedArmorEnchant = ench.id as ArmorEnchantmentId;
            this.audio.play('enchant');
            this.saveNow();
            this.engine.refreshLoadout();
            this.resetShopPreview();
            this.renderShopItems();
          });
          card.appendChild(gBtn);
        }
        grid.appendChild(card);
      }
      return;
    }

    if (this.shopTab === 'spells') {
      const unlockedSp = save.unlockedSpells ?? ['arcane_bolt'];
      const banner = document.createElement('div');
      banner.className = 'shop-item';
      banner.style.gridColumn = '1 / -1';
      banner.style.borderColor = 'var(--magenta)';
      banner.innerHTML = `
        <div class="item-name" style="color:var(--magenta)">🔮 COMBAT SPELLS ([T] · [Y] · [U])</div>
        <div class="item-desc">All unlocked Spells are immediately usable on your Spell Hotbar in every match via <b>T / Y / U</b> or clicking the HUD bar!</div>
      `;
      grid.appendChild(banner);

      for (const sp of SPELLS) {
        const owned = unlockedSp.includes(sp.id);
        const card = this.buildShopCard({
          title: `[${sp.keyLabel}] ${sp.name}`,
          subtitle: `${sp.desc} (CD: ${sp.cooldown}s)`,
          badge: owned ? `UNLOCKED [${sp.keyLabel}]` : `SPELL [${sp.keyLabel}]`,
          thumbHtml: renderSpellSvg(sp),
          owned,
          equipped: owned,
          priceLabel: `🪙 ${sp.price} COINS`,
          canAction: owned ? false : save.coins >= sp.price,
          onPreview: () => this.resetShopPreview(),
          onAction: () => {
            if (owned || save.coins < sp.price) return;
            save.coins -= sp.price;
            if (!save.unlockedSpells) save.unlockedSpells = ['arcane_bolt'];
            if (!save.unlockedSpells.includes(sp.id)) save.unlockedSpells.push(sp.id);
            this.audio.play('enchant');
            this.saveNow();
            this.refreshLobbyMeta();
            this.renderShopItems();
          },
        });
        if (!owned && sp.gemPrice) {
          const gBtn = document.createElement('button');
          gBtn.type = 'button';
          gBtn.className = 'comic-btn small cyan';
          gBtn.textContent = `💎 BUY · ${sp.gemPrice} GEMS`;
          gBtn.disabled = (save.gems ?? 0) < sp.gemPrice;
          gBtn.addEventListener('click', () => {
            if ((save.gems ?? 0) < sp.gemPrice!) return;
            save.gems -= sp.gemPrice!;
            if (!save.unlockedSpells) save.unlockedSpells = ['arcane_bolt'];
            if (!save.unlockedSpells.includes(sp.id)) save.unlockedSpells.push(sp.id);
            this.audio.play('enchant');
            this.saveNow();
            this.refreshLobbyMeta();
            this.renderShopItems();
          });
          card.appendChild(gBtn);
        }
        grid.appendChild(card);
      }
      return;
    }

    if (this.shopTab === 'clothes') {
      const ownedOutfits = save.unlockedOutfits ?? ['jacket', 'dress', 'sundress', 'shirt', 'hoodie'];
      const activeSkin = getSkinById(save.equippedSkin);
      for (const o of OUTFIT_SHOP) {
        const owned = o.price === 0 || ownedOutfits.includes(o.id);
        const equipped = save.customization.outfitType === o.id;
        const gemPrice = 'gemPrice' in o ? o.gemPrice : undefined;
        const card = this.buildShopCard({
          title: o.name,
          subtitle: o.desc,
          badge: owned ? 'OWNED' : 'femaleFeatured' in o && o.femaleFeatured ? '👗 DRESS/STYLE' : 'OUTFIT',
          thumbHtml: renderOutfitSvg(o.id, save.customization.topColor, activeSkin.secondary, save.customization.accentColor, activeSkin.visor),
          owned,
          equipped,
          priceLabel: `🪙 ${o.price} COINS`,
          canAction: owned ? !equipped : save.coins >= o.price,
          onPreview: () => this.previewShopItem(o.name, o.desc, { customization: { outfitType: o.id } }),
          onAction: () => {
            if (!owned) {
              if (save.coins < o.price) return;
              save.coins -= o.price;
              if (!save.unlockedOutfits) save.unlockedOutfits = ['jacket', 'dress', 'sundress', 'shirt', 'hoodie'];
              save.unlockedOutfits.push(o.id);
            }
            save.customization.outfitType = o.id;
            this.audio.play('ui');
            this.saveNow();
            this.engine.refreshLoadout();
            this.resetShopPreview();
            this.renderShopItems();
          },
        });
        if (!owned && gemPrice) {
          const gBtn = document.createElement('button');
          gBtn.type = 'button';
          gBtn.className = 'comic-btn small cyan';
          gBtn.textContent = `💎 BUY WITH ${gemPrice} GEMS`;
          gBtn.disabled = (save.gems ?? 0) < gemPrice;
          gBtn.addEventListener('click', () => {
            if ((save.gems ?? 0) < gemPrice) return;
            save.gems -= gemPrice;
            if (!save.unlockedOutfits) save.unlockedOutfits = ['jacket', 'dress', 'sundress', 'shirt', 'hoodie'];
            if (!save.unlockedOutfits.includes(o.id)) save.unlockedOutfits.push(o.id);
            save.customization.outfitType = o.id;
            this.audio.play('gem');
            this.saveNow();
            this.engine.refreshLoadout();
            this.resetShopPreview();
            this.renderShopItems();
          });
          card.appendChild(gBtn);
        }
        grid.appendChild(card);
      }
      return;
    }

    if (this.shopTab === 'abilities') {
      // 1. Ability Roll Cores (RNG Unlock & Upgrade, discounted by Clan Upgrade)
      for (const tier of ABILITY_ROLL_TIERS) {
        const effPrice = Math.max(25, Math.round(tier.price * clanBonus.eggDiscountMult));
        const card = document.createElement('div');
        card.className = 'shop-item';
        card.style.borderColor = `#${tier.color.toString(16).padStart(6, '0')}`;
        const hasToken = tier.id === 'standard_ability_roll' && (save.abilityRollTokens ?? 0) > 0;
        const canAfford = hasToken || save.coins >= effPrice;
        const oddsHtml = (['Common', 'Rare', 'Epic', 'Mythic'] as const)
          .filter((r) => tier.odds[r] > 0)
          .map((r) => `<span class="odd-pill">${r} ${tier.odds[r]}%</span>`)
          .join('');
        card.innerHTML = `
          <div class="item-head">
            <span style="font-size:32px">${tier.id === 'mythic_ability_roll' ? '☄️' : '⚡'}</span>
            <span class="rarity-tag ${tier.id === 'mythic_ability_roll' ? 'Mythic' : 'Epic'}">${discountPct > 0 ? `CLAN -${discountPct}%` : 'ABILITY ROLL'}</span>
          </div>
          <div class="item-name">${tier.name}</div>
          <div class="item-desc">${tier.desc}</div>
          <div class="odds-row">${oddsHtml}</div>
          <div style="font-size:11px;color:var(--lime);font-weight:700">Free Roll Tokens: ${save.abilityRollTokens ?? 0}</div>
        `;
        const rollBtn = document.createElement('button');
        rollBtn.type = 'button';
        rollBtn.className = `comic-btn small ${hasToken ? 'lime' : 'yellow'}`;
        rollBtn.textContent = hasToken ? `FREE ROLL (TOKEN)` : `ROLL · ${effPrice} COINS`;
        rollBtn.disabled = !canAfford || this.eggRolling;
        rollBtn.addEventListener('click', () => {
          this.rollAbilityCore(save, { ...tier, price: effPrice });
        });
        card.appendChild(rollBtn);
        grid.appendChild(card);
      }

      // 2. All 9 Active Abilities — Unlock Status, Level, and Q/Z/X/C/V Slot Equip!
      const slotKeys = ['Q', 'Z', 'X', 'C', 'V'];
      for (const ab of ABILITIES) {
        const owned = save.unlockedAbilities.includes(ab.id);
        const lvl = save.abilityLevels?.[ab.id] ?? 1;
        const eqIdx = save.equippedAbilities.indexOf(ab.id);
        const card = document.createElement('div');
        card.className = `shop-item${eqIdx >= 0 ? ' equipped' : ''}`;
        card.innerHTML = `
          <div class="item-head">
            <span style="font-size:28px">${ab.icon}</span>
            <span class="rarity-tag ${ab.rarity}">${ab.rarity.toUpperCase()}</span>
          </div>
          <div class="item-name">${ab.name} ${owned ? `<span style="color:var(--yellow);font-size:13px">Lv.${lvl}</span>` : ''}</div>
          <div class="item-desc">${ab.desc} (CD: ${ab.cooldown}s)</div>
        `;
        if (owned) {
          const row = document.createElement('div');
          row.style.cssText = 'display:flex;gap:4px;flex-wrap:wrap;align-items:center';
          const lbl = document.createElement('span');
          lbl.style.cssText = 'font-size:10px;color:#b8c8ee;font-weight:700';
          lbl.textContent = eqIdx >= 0 ? `SLOT ${slotKeys[eqIdx]}:` : 'EQUIP:';
          row.appendChild(lbl);
          slotKeys.forEach((k, idx) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = `comic-btn small ${eqIdx === idx ? 'lime' : 'dark'}`;
            b.style.cssText = 'padding:3px 7px;font-size:11px;min-height:26px';
            b.textContent = k;
            b.addEventListener('click', () => {
              this.audio.play('ui');
              const existingIdx = save.equippedAbilities.indexOf(ab.id);
              if (existingIdx >= 0 && existingIdx !== idx) {
                const prev = save.equippedAbilities[idx];
                save.equippedAbilities[idx] = ab.id;
                save.equippedAbilities[existingIdx] = prev;
              } else {
                save.equippedAbilities[idx] = ab.id;
              }
              this.saveNow();
              this.renderShopItems();
            });
            row.appendChild(b);
          });
          card.appendChild(row);
        } else {
          const lock = document.createElement('div');
          lock.style.cssText = 'font-size:11px;color:#ffb703;font-weight:700';
          lock.textContent = '🔒 UNLOCK VIA ABILITY ROLL ABOVE';
          card.appendChild(lock);
        }
        grid.appendChild(card);
      }
      return;
    }

    if (this.shopTab === 'eggs') {
      for (const egg of EGG_TIERS) {
        const effEggPrice = Math.max(20, Math.round(egg.price * clanBonus.eggDiscountMult));
        const card = document.createElement('div');
        card.className = 'shop-item';

        const head = document.createElement('div');
        head.className = 'item-head';
        const thumb = document.createElement('div');
        thumb.className = 'item-thumb';
        thumb.innerHTML = renderEggSvg(egg);
        const tag = document.createElement('span');
        const eggTier =
          egg.odds.Mythic >= 40
            ? 'Mythic'
            : egg.odds.Epic >= 30 || egg.odds.Mythic >= 15
              ? 'Epic'
              : egg.odds.Rare >= 40
                ? 'Rare'
                : 'Common';
        tag.className = `rarity-tag ${eggTier}`;
        tag.textContent = discountPct > 0 ? `CLAN -${discountPct}%` : eggTier === 'Mythic' ? 'APEX EGG' : `${eggTier.toUpperCase()} EGG`;
        head.append(thumb, tag);

        const name = document.createElement('div');
        name.className = 'item-name';
        name.textContent = egg.name;

        const desc = document.createElement('div');
        desc.className = 'item-desc';
        desc.textContent = egg.desc;

        const oddsRow = document.createElement('div');
        oddsRow.className = 'odds-row';
        (['Common', 'Rare', 'Epic', 'Mythic'] as const).forEach((r) => {
          if (egg.odds[r] <= 0) return;
          const op = document.createElement('span');
          op.className = 'odd-pill';
          op.textContent = `${r} ${egg.odds[r]}%`;
          oddsRow.appendChild(op);
        });

        const featuredPet = getPetById(egg.featuredPetIds?.[0] ?? 'spark_pup');
        const previewFeatured = () => {
          this.previewShopItem(
            `${egg.name} · ${featuredPet.name}`,
            `Featured: ${featuredPet.name} (${featuredPet.rarity}) — ${featuredPet.bonusText}`,
            { pet: featuredPet },
          );
        };
        card.addEventListener('pointerenter', previewFeatured);
        head.addEventListener('click', previewFeatured);

        const actions = document.createElement('div');
        actions.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap';

        const prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'comic-btn small dark';
        prevBtn.textContent = '👁 PET';
        prevBtn.title = `Preview featured pet (${featuredPet.name})`;
        prevBtn.addEventListener('click', () => {
          this.audio.play('ui');
          previewFeatured();
        });

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'comic-btn small';
        btn.style.flex = '1';
        btn.textContent = discountPct > 0 ? `HATCH · ${effEggPrice} (WAS ${egg.price})` : `HATCH · ${effEggPrice}`;
        btn.disabled = save.coins < effEggPrice || this.eggRolling;
        btn.addEventListener('click', () => this.hatchEggWithAnimation({ ...egg, price: effEggPrice }));

        const petDrops = getEggPetDropTable(egg);
        const dropListEl = document.createElement('div');
        dropListEl.style.cssText = 'font-size:10px;color:#cfe6ff;background:rgba(9,14,28,0.65);border:1px solid rgba(56,189,248,0.22);border-radius:8px;padding:5px 7px;line-height:1.45;max-height:76px;overflow-y:auto';
        dropListEl.innerHTML = `<div style="color:var(--yellow);font-weight:800;margin-bottom:2px">OBTAINABLE PETS &amp; DROP CHANCES:</div>${petDrops
          .slice(0, 8)
          .map((d) => `<span style="white-space:nowrap;margin-right:6px">• <b>${d.pet.name}</b> <span style="color:${RARITY_COLORS[d.pet.rarity] ?? '#93c5fd'}">(${d.pct}%)</span></span>`)
          .join(' ')}`;

        actions.append(prevBtn, btn);
        card.append(head, name, desc, oddsRow, dropListEl, actions);
        grid.appendChild(card);
      }
    } else if (this.shopTab === 'crates') {
      for (const crate of CRATES) {
        const isEvoCrate = crate.id.includes('evo');
        const card = document.createElement('div');
        card.className = 'shop-card';
        if (isEvoCrate) card.style.borderColor = '#24e5ff';

        const head = document.createElement('div');
        head.className = 'card-head';
        head.innerHTML = `<div class="thumb-box">${renderCrateSvg(crate.color, crate.accent, isEvoCrate)}</div><span class="rarity-pill" style="background:${crate.color};color:#fff">${isEvoCrate ? 'EVO 1% CRATE' : 'RNG CRATE'}</span>`;

        const nm = document.createElement('div');
        nm.className = 'card-name';
        nm.textContent = crate.name;

        const ds = document.createElement('div');
        ds.className = 'card-desc';
        ds.textContent = crate.desc;

        const oddsRow = document.createElement('div');
        oddsRow.className = 'odds-row';
        for (const [rar, pct] of Object.entries(crate.odds)) {
          const pill = document.createElement('span');
          pill.className = 'odd-pill';
          pill.style.color = RARITY_COLORS[rar as keyof typeof RARITY_COLORS] ?? '#fff';
          pill.textContent = `${rar} ${pct}%`;
          oddsRow.appendChild(pill);
        }

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = isEvoCrate ? 'comic-btn small cyan' : 'comic-btn small yellow';
        btn.textContent = `📦 OPEN CRATE · ${crate.priceCoins} COINS`;
        btn.disabled = save.coins < crate.priceCoins;
        btn.addEventListener('click', () => {
          if (save.coins < crate.priceCoins) return;
          save.coins -= crate.priceCoins;
          this.openCrateRoll(crate.id);
        });

        card.append(head, nm, ds, oddsRow, btn);
        grid.appendChild(card);
      }
    } else if (this.shopTab === 'melee') {
      const ownedMelee = save.unlockedMeleeWeapons ?? ['tactical_knife'];
      const eqMelee = save.equippedMeleeWeapon ?? 'tactical_knife';
      const eqSkin = getMeleeSkinById(save.equippedMeleeSkin ?? 'steel_edge');
      const sortedMelee = [...MELEE_WEAPONS].sort((a, b) => getItemRarityRank(b.rarity) - getItemRarityRank(a.rarity));
      for (const m of sortedMelee) {
        const owned = ownedMelee.includes(m.id);
        const equipped = owned && eqMelee === m.id;
        const card = this.buildShopCard({
          title: m.name,
          subtitle: `DMG ${m.damage} · Range ${m.range}m · CD ${m.cooldown}s — ${m.desc}`,
          badge: equipped ? 'EQUIPPED' : `${m.rarity.toUpperCase()} MELEE`,
          thumbHtml: renderMeleeSvg(m.color, eqSkin.hiltColor, m.glowColor, m.rarity === 'Evo'),
          owned,
          equipped,
          priceLabel: owned ? 'EQUIP MELEE' : '📦 MELEE CRATE ONLY',
          canAction: owned ? !equipped : true,
          onPreview: () => this.previewShopItem(m.name, `${m.rarity} Melee · DMG ${m.damage} · Range ${m.range}m`, {}),
          onAction: () => {
            if (!owned) {
              this.shopTab = 'crates';
              document.querySelectorAll('[data-shop-tab]').forEach((b) => b.classList.toggle('active', (b as HTMLElement).dataset.shopTab === 'crates'));
              this.renderShopItems();
              return;
            }
            save.equippedMeleeWeapon = m.id;
            this.audio.play('melee_slash');
            this.saveNow();
            this.engine.refreshLoadout();
            this.refreshLobbyMeta();
            this.renderShopItems();
          },
        });
        grid.appendChild(card);
      }
      const ownedMSkins = save.unlockedMeleeSkins ?? ['steel_edge'];
      const eqMSkinId = save.equippedMeleeSkin ?? 'steel_edge';
      const sortedMSkins = [...MELEE_SKINS].sort((a, b) => getItemRarityRank(b.rarity) - getItemRarityRank(a.rarity));
      for (const ms of sortedMSkins) {
        const owned = ownedMSkins.includes(ms.id);
        const equipped = owned && eqMSkinId === ms.id;
        const card = this.buildShopCard({
          title: `${ms.name} (Melee Skin)`,
          subtitle: ms.desc,
          badge: equipped ? 'EQUIPPED' : `${ms.rarity.toUpperCase()} SKIN`,
          thumbHtml: renderMeleeSvg(ms.bladeColor, ms.hiltColor, ms.glowColor, ms.rarity === 'Evo'),
          owned,
          equipped,
          priceLabel: owned ? 'EQUIP SKIN' : '📦 OPEN CRATES',
          canAction: owned ? !equipped : true,
          onPreview: () => this.previewShopItem(ms.name, `${ms.rarity} Melee Skin · ${ms.desc}`, {}),
          onAction: () => {
            if (!owned) {
              this.shopTab = 'crates';
              document.querySelectorAll('[data-shop-tab]').forEach((b) => b.classList.toggle('active', (b as HTMLElement).dataset.shopTab === 'crates'));
              this.renderShopItems();
              return;
            }
            save.equippedMeleeSkin = ms.id;
            this.audio.play('ui');
            this.saveNow();
            this.engine.refreshLoadout();
            this.refreshLobbyMeta();
            this.renderShopItems();
          },
        });
        grid.appendChild(card);
      }
    } else if (this.shopTab === 'guns') {
      const ownedWeaps = save.unlockedWeapons ?? ['rifle'];
      const equippedWeap = save.equippedWeapon ?? 'rifle';
      grid.appendChild(this.buildEvoCoreShopBanner(save, () => this.renderShopItems()));
      const sortedGuns = [...WEAPONS].sort((a, b) => getItemRarityRank(b.rarity) - getItemRarityRank(a.rarity));
      for (const w of sortedGuns) {
        const owned = ownedWeaps.includes(w.id);
        const equipped = owned && equippedWeap === w.id;
        const crateOnly = Boolean(w.crateOnly || w.rarity === 'Evo' || w.rarity === 'Godly');
        const activeWs = getEffectiveWeaponSkinForWeapon(save.equippedWeaponSkin, w.id);
        const isEvo = Boolean(w.isEvo || w.rarity === 'Evo');
        const evoLv = isEvo ? getEvoGunLevel(save, w.id) : 1;
        const evoStats = isEvo ? getEvoGunStats(w, evoLv) : null;
        const effDmg = evoStats ? evoStats.effectiveDamage : w.damage;
        const effRpm = Math.round(60 / Math.max(0.045, evoStats ? evoStats.effectiveFireRate : w.fireRate));
        const effReload = evoStats ? evoStats.effectiveReloadTime : w.reloadTime;
        const card = this.buildShopCard({
          title: isEvo && owned ? `${w.name} · EVO LV.${evoLv}` : w.name,
          subtitle: isEvo
            ? `DMG ${effDmg}${w.pellets > 1 ? `×${w.pellets}` : ''} · ${effRpm} RPM · Reload ${effReload}s · ${evoStats!.tierLabel}: ${evoStats!.fxSummary}`
            : `DMG ${effDmg}${w.pellets > 1 ? `×${w.pellets}` : ''} · Fire Rate ${effRpm} RPM · Reload ${effReload}s · ${w.desc}`,
          badge: equipped
            ? (isEvo ? `EQUIPPED · LV.${evoLv}` : 'EQUIPPED')
            : crateOnly && !owned
              ? `📦 ${(w.rarity ?? 'Evo').toUpperCase()} CRATE ONLY`
              : isEvo && owned
                ? `⚡ EVO LV.${evoLv}/${MAX_EVO_LEVEL}`
                : (w.rarity ?? 'Common').toUpperCase(),
          thumbHtml: renderWeaponSvg(w.id, activeWs, isEvo),
          owned,
          equipped,
          priceLabel: owned ? 'EQUIP FOR MATCH' : crateOnly ? '📦 EVO GUN CRATE ONLY' : `BUY · ${w.price}`,
          canAction: owned ? !equipped : crateOnly ? true : save.coins >= w.price,
          onPreview: () => this.previewShopItem(w.name, isEvo ? `${evoStats!.tierLabel} (Lv.${evoLv}) — ${evoStats!.fxSummary}` : w.desc, { weaponId: w.id, evoGunLevel: evoLv }),
          onAction: () => {
            if (owned) {
              save.equippedWeapon = w.id;
              this.audio.play('ui');
              this.saveNow();
              this.engine.refreshLoadout();
              this.refreshLobbyMeta();
              this.previewShopItem(w.name, isEvo ? `${evoStats!.tierLabel} (Lv.${evoLv}) — ${evoStats!.fxSummary}` : w.desc, { weaponId: w.id, evoGunLevel: evoLv });
              this.renderShopItems();
              return;
            }
            if (crateOnly) {
              this.shopTab = 'crates';
              document.querySelectorAll('[data-shop-tab]').forEach((b) => b.classList.toggle('active', (b as HTMLElement).dataset.shopTab === 'crates'));
              this.renderShopItems();
              return;
            }
            if (save.coins < w.price) return;
            save.coins -= w.price;
            if (!save.unlockedWeapons) save.unlockedWeapons = ['rifle'];
            save.unlockedWeapons.push(w.id);
            save.equippedWeapon = w.id;
            this.audio.play('egg_hatch');
            this.saveNow();
            this.engine.refreshLoadout();
            this.refreshLobbyMeta();
            this.previewShopItem(w.name, w.desc, { weaponId: w.id });
            this.renderShopItems();
          },
        });
        if (isEvo && owned) {
          const nextCost = getEvoUpgradeCost(evoLv);
          const upgBtn = document.createElement('button');
          upgBtn.type = 'button';
          upgBtn.className = `comic-btn small ${nextCost === null ? 'lime' : 'yellow'}`;
          if (nextCost === null) {
            upgBtn.textContent = '🌟 MAX APEX EVO (LV.7)';
            upgBtn.disabled = true;
          } else {
            const have = save.evoCores ?? 0;
            upgBtn.textContent = `⚡ UPGRADE LV.${evoLv + 1} · ${nextCost} ⚛️ CORES`;
            upgBtn.disabled = have < nextCost;
            upgBtn.addEventListener('click', () => {
              if ((save.evoCores ?? 0) < nextCost) return;
              save.evoCores = (save.evoCores ?? 0) - nextCost;
              if (!save.evoGunLevels) save.evoGunLevels = {};
              save.evoGunLevels[w.id] = evoLv + 1;
              this.audio.play(evoLv + 1 >= MAX_EVO_LEVEL ? 'jackpot' : 'rank_up');
              this.saveNow();
              this.engine.refreshLoadout();
              this.refreshLobbyMeta();
              this.previewShopItem(w.name, getEvoGunStats(w, evoLv + 1).fxSummary, { weaponId: w.id, evoGunLevel: evoLv + 1 });
              this.renderShopItems();
            });
          }
          card.appendChild(upgBtn);
        }
        grid.appendChild(card);
      }
    } else if (this.shopTab === 'pets') {
      for (const pet of PETS) {
        const owned = save.unlockedPets.includes(pet.id);
        const equipped = save.equippedPet === pet.id;
        const stars = save.petStars?.[pet.id] ?? 1;
        const copies = save.petCopies?.[pet.id] ?? (owned ? 1 : 0);
        const variant: PetVariant = save.petVariants?.[pet.id] ?? 'Normal';
        const varLabel = variant === 'Diamond' ? ' 💎 DIAMOND' : variant === 'Golden' ? ' ✨ GOLDEN' : '';
        const varBoostTxt =
          variant === 'Diamond' ? ' (+75% Diamond Boost!)' : variant === 'Golden' ? ' (+35% Golden Boost!)' : '';

        const card = this.buildShopCard({
          title: owned ? `${pet.name} ★${stars}${varLabel}` : pet.name,
          subtitle: `${pet.element} · ${pet.bonusText}${varBoostTxt}${owned ? ` · Copies: ${copies}` : ''}`,
          badge: pet.rarity,
          thumbHtml: renderPetSvg(pet),
          owned,
          equipped,
          priceLabel: owned ? 'EQUIP' : 'HATCH IN EGGS',
          canAction: owned && !equipped,
          onPreview: () => this.previewShopItem(`${pet.name}${varLabel}`, `${pet.rarity} ${pet.element} · ${pet.bonusText}`, { pet }),
          onAction: () => {
            if (!owned) return;
            save.equippedPet = pet.id;
            this.audio.play('heal');
            this.saveNow();
            this.engine.refreshLoadout();
            this.refreshLobbyMeta();
            this.resetShopPreview();
            this.renderShopItems();
          },
        });

        // Pet Fusion System: Fuse duplicate copies to upgrade Normal -> Golden -> Diamond!
        if (owned) {
          const fuseRow = document.createElement('div');
          fuseRow.style.cssText = 'display:flex;align-items:center;gap:6px;margin-top:4px;flex-wrap:wrap';
          if (variant === 'Diamond') {
            fuseRow.innerHTML = `<span class="variant-pill Diamond">💎 MAX DIAMOND TIER</span>`;
          } else {
            const nextVar: 'Golden' | 'Diamond' = variant === 'Normal' ? 'Golden' : 'Diamond';
            const req = PET_FUSION_COSTS[nextVar];
            const canFuse = copies >= req.copies && save.coins >= req.coins;
            const fuseBtn = document.createElement('button');
            fuseBtn.type = 'button';
            fuseBtn.className = `comic-btn small ${canFuse ? (nextVar === 'Diamond' ? 'cyan' : 'yellow') : 'dark'}`;
            fuseBtn.style.cssText = 'width:100%;font-size:11px;padding:4px 8px;min-height:28px';
            fuseBtn.disabled = !canFuse;
            fuseBtn.textContent = `⚗️ FUSE → ${nextVar.toUpperCase()} (${copies}/${req.copies} Copies · ${req.coins}c)`;
            fuseBtn.addEventListener('click', () => {
              if (copies < req.copies || save.coins < req.coins) return;
              save.coins -= req.coins;
              if (!save.petCopies) save.petCopies = {};
              if (!save.petVariants) save.petVariants = {};
              save.petCopies[pet.id] = Math.max(1, copies - (req.copies - 1));
              save.petVariants[pet.id] = nextVar;
              this.audio.play('rank_up');
              this.saveNow();
              this.engine.refreshLoadout();
              this.refreshLobbyMeta();
              this.preview3d.updateFromSave(save, this.engine.getPreviewWeapon(), { pet });
              this.renderShopItems();
            });
            fuseRow.appendChild(fuseBtn);
          }
          card.appendChild(fuseRow);
        }

        grid.appendChild(card);
      }
    } else if (this.shopTab === 'petskins') {
      const activePet = getPetById(save.equippedPet);
      for (const ps of PET_SKINS) {
        const owned = (save.unlockedPetSkins ?? ['classic']).includes(ps.id);
        const equipped = (save.equippedPetSkin ?? 'classic') === ps.id;
        const adminLocked = Boolean(ps.adminKillOnly) && !owned;
        const previewPet =
          ps.id === 'classic'
            ? activePet
            : { ...activePet, primaryColor: ps.primaryColor, accentColor: ps.accentColor, glowColor: ps.glowColor };
        const card = this.buildShopCard({
          title: ps.name,
          subtitle: ps.desc,
          badge: owned ? 'OWNED' : adminLocked ? '👑 ADMIN KILL' : 'PET SKIN',
          thumbHtml: renderPetSvg(previewPet),
          owned,
          equipped,
          priceLabel: adminLocked ? 'KILL ADMIN TO UNLOCK' : `BUY · ${ps.price}`,
          canAction: adminLocked ? false : owned ? !equipped : save.coins >= ps.price,
          onPreview: () => this.previewShopItem(ps.name, ps.desc, { pet: activePet, petSkin: ps }),
          onAction: () => {
            if (adminLocked) return;
            if (!owned) {
              if (save.coins < ps.price) return;
              save.coins -= ps.price;
              if (!save.unlockedPetSkins) save.unlockedPetSkins = ['classic'];
              save.unlockedPetSkins.push(ps.id);
            }
            save.equippedPetSkin = ps.id;
            this.audio.play('ui');
            this.saveNow();
            this.engine.refreshLoadout();
            this.resetShopPreview();
            this.renderShopItems();
          },
        });
        grid.appendChild(card);
      }
    } else if (this.shopTab === 'skins') {
      grid.appendChild(this.buildEvoCoreShopBanner(save, () => this.renderShopItems()));
      const sortedSkins = [...SKINS].sort((a, b) => getItemRarityRank(b.rarity) - getItemRarityRank(a.rarity));
      for (const skin of sortedSkins) {
        const owned = save.unlockedSkins.includes(skin.id);
        const equipped = save.equippedSkin === skin.id;
        const bpLocked = Boolean(skin.battlePassOnly) && !owned;
        const adminLocked = Boolean(skin.adminKillOnly) && !owned;
        const tourneyLocked = Boolean(skin.tournamentOnly) && !owned;
        const isCrateOnly = (skin.rarity === 'Evo' || skin.rarity === 'Godly') && !owned;
        const rarLabel = (skin.rarity ?? 'Common').toUpperCase();
        const isEvoSkin = Boolean(skin.rarity === 'Evo' || skin.specialFx === 'evo');
        const evoSkinLv = isEvoSkin ? getEvoSkinLevel(save, skin.id) : 1;
        const evoSkinInfo = isEvoSkin ? getEvoSkinTierSummary(evoSkinLv) : null;
        const card = this.buildShopCard({
          title: isEvoSkin && owned ? `${skin.name} · EVO LV.${evoSkinLv}` : skin.name,
          subtitle: isEvoSkin
            ? `${evoSkinInfo!.tierLabel} · ${evoSkinInfo!.fxSummary}`
            : skin.desc,
          badge: owned
            ? isEvoSkin
              ? `⚡ EVO LV.${evoSkinLv}/${MAX_EVO_LEVEL}`
              : (skin.specialFx ? `✨ OWNED · ${rarLabel}` : `OWNED · ${rarLabel}`)
            : isCrateOnly
              ? `📦 ${rarLabel} CRATE ONLY`
              : tourneyLocked
                ? '🏆 TOURNAMENT'
                : adminLocked
                  ? '👑 ADMIN KILL'
                  : bpLocked
                    ? 'SEASON 1 BP'
                    : skin.specialFx
                      ? `✨ ${rarLabel} FX`
                      : `${rarLabel} SUIT`,
          thumbHtml: renderSkinSvg(skin, save.customization.outfitType),
          owned,
          equipped,
          priceLabel: isCrateOnly
            ? '📦 CRATE ONLY'
            : tourneyLocked
              ? 'WIN TOURNAMENT'
              : adminLocked
                ? 'KILL ADMIN TO UNLOCK'
                : bpLocked
                  ? 'BATTLE PASS'
                  : `🪙 ${skin.price}`,
          canAction: adminLocked ? false : (bpLocked || tourneyLocked || isCrateOnly) ? true : owned ? !equipped : save.coins >= skin.price,
          isBattlePassLock: bpLocked,
          onPreview: () => this.previewShopItem(skin.name, isEvoSkin ? `${evoSkinInfo!.tierLabel} (Lv.${evoSkinLv}) — ${evoSkinInfo!.fxSummary}` : skin.desc, { skin, evoSkinLevel: evoSkinLv }),
          onAction: () => {
            if (adminLocked) return;
            if (isCrateOnly) {
              this.shopTab = 'crates';
              document.querySelectorAll('[data-shop-tab]').forEach((b) => b.classList.toggle('active', (b as HTMLElement).dataset.shopTab === 'crates'));
              this.renderShopItems();
              return;
            }
            if (tourneyLocked) {
              this.closeShop();
              this.selectMode('tournament');
              return;
            }
            if (bpLocked) {
              this.closeShop();
              this.openBattlePassModal();
              return;
            }
            if (!owned) {
              if (save.coins < skin.price) return;
              save.coins -= skin.price;
              save.unlockedSkins.push(skin.id);
              save.customization.topColor = skin.primary;
            }
            save.equippedSkin = skin.id;
            save.customization.topColor = skin.primary;
            save.customization.accentColor = skin.accent;
            this.audio.play('ui');
            this.saveNow();
            this.engine.refreshLoadout();
            this.resetShopPreview();
            this.renderShopItems();
          },
        });
        if (isEvoSkin && owned) {
          const nextCost = getEvoUpgradeCost(evoSkinLv);
          const upgBtn = document.createElement('button');
          upgBtn.type = 'button';
          upgBtn.className = `comic-btn small ${nextCost === null ? 'lime' : 'yellow'}`;
          if (nextCost === null) {
            upgBtn.textContent = '🌟 MAX APEX EVO AURA (LV.7)';
            upgBtn.disabled = true;
          } else {
            const have = save.evoCores ?? 0;
            upgBtn.textContent = `⚡ UPGRADE AURA LV.${evoSkinLv + 1} · ${nextCost} ⚛️ CORES`;
            upgBtn.disabled = have < nextCost;
            upgBtn.addEventListener('click', () => {
              if ((save.evoCores ?? 0) < nextCost) return;
              save.evoCores = (save.evoCores ?? 0) - nextCost;
              if (!save.evoSkinLevels) save.evoSkinLevels = {};
              save.evoSkinLevels[skin.id] = evoSkinLv + 1;
              this.audio.play(evoSkinLv + 1 >= MAX_EVO_LEVEL ? 'jackpot' : 'rank_up');
              this.saveNow();
              this.engine.refreshLoadout();
              this.refreshLobbyMeta();
              this.previewShopItem(skin.name, getEvoSkinTierSummary(evoSkinLv + 1).fxSummary, { skin, evoSkinLevel: evoSkinLv + 1 });
              this.renderShopItems();
            });
          }
          card.appendChild(upgBtn);
        }
        if (!owned && !isCrateOnly && !adminLocked && !bpLocked && !tourneyLocked && skin.gemPrice) {
          const gBtn = document.createElement('button');
          gBtn.type = 'button';
          gBtn.className = 'comic-btn small cyan';
          gBtn.textContent = `💎 BUY · ${skin.gemPrice} GEMS`;
          gBtn.disabled = (save.gems ?? 0) < skin.gemPrice;
          gBtn.addEventListener('click', () => {
            if ((save.gems ?? 0) < skin.gemPrice!) return;
            save.gems -= skin.gemPrice!;
            save.unlockedSkins.push(skin.id);
            save.equippedSkin = skin.id;
            save.customization.topColor = skin.primary;
            save.customization.accentColor = skin.accent;
            this.audio.play('gem');
            this.saveNow();
            this.engine.refreshLoadout();
            this.resetShopPreview();
            this.renderShopItems();
          });
          card.appendChild(gBtn);
        }
        grid.appendChild(card);
      }
    } else if (this.shopTab === 'weapons') {
      const previewWeap = this.engine.getPreviewWeapon();
      const sortedWeaponSkins = [...WEAPON_SKINS].sort((a, b) => getItemRarityRank(b.rarity) - getItemRarityRank(a.rarity));
      for (const ws of sortedWeaponSkins) {
        const owned = save.unlockedWeaponSkins.includes(ws.id);
        const equipped = save.equippedWeaponSkin === ws.id;
        const bpLocked = Boolean(ws.battlePassOnly) && !owned;
        const adminLocked = Boolean(ws.adminKillOnly) && !owned;
        const rarLabel = (ws.rarity ?? 'Common').toUpperCase();
        const boundGun = ws.weaponId ? getWeaponById(ws.weaponId) : null;
        const ownsBoundGun = !ws.weaponId || (save.unlockedWeapons ?? ['rifle']).includes(ws.weaponId);
        const targetWeapId = ws.weaponId ?? previewWeap;
        const card = this.buildShopCard({
          title: boundGun ? `${ws.name} (${boundGun.shortName})` : ws.name,
          subtitle: `${boundGun ? `🔫 FOR ${boundGun.name.toUpperCase()} ONLY · ` : ''}${ws.animated ? '✨ ANIMATED · ' : ''}${ws.desc}`,
          badge: owned
            ? (boundGun ? `FOR ${boundGun.shortName} · ${rarLabel}` : `OWNED · ${rarLabel}`)
            : adminLocked
              ? '👑 ADMIN KILL'
              : bpLocked
                ? 'SEASON 1 BP'
                : `📦 ${rarLabel} CRATE ONLY`,
          thumbHtml: renderWeaponSvg(targetWeapId, ws, ws.animated === 'evo'),
          owned,
          equipped,
          priceLabel: adminLocked
            ? 'KILL ADMIN TO UNLOCK'
            : bpLocked
              ? 'BATTLE PASS'
              : owned && boundGun && !ownsBoundGun
                ? `UNLOCK ${boundGun.shortName} FIRST`
                : '📦 OPEN CRATES',
          canAction: adminLocked ? false : owned ? (!equipped && ownsBoundGun) : true,
          isBattlePassLock: bpLocked,
          onPreview: () =>
            this.previewShopItem(
              boundGun ? `${ws.name} (${boundGun.shortName})` : ws.name,
              boundGun ? `Exclusive to ${boundGun.name} — ${ws.desc}` : ws.desc,
              { weaponId: targetWeapId, weaponSkin: ws },
            ),
          onAction: () => {
            if (adminLocked) return;
            if (bpLocked) {
              this.closeShop();
              this.openBattlePassModal();
              return;
            }
            if (!owned) {
              this.shopTab = 'crates';
              document.querySelectorAll('[data-shop-tab]').forEach((b) => b.classList.toggle('active', (b as HTMLElement).dataset.shopTab === 'crates'));
              this.renderShopItems();
              return;
            }
            if (boundGun && !ownsBoundGun) return;
            save.equippedWeaponSkin = ws.id;
            if (ws.weaponId && ownsBoundGun) {
              save.equippedWeapon = ws.weaponId;
            }
            this.audio.play('ui');
            this.saveNow();
            this.engine.refreshLoadout();
            this.previewShopItem(ws.name, ws.desc, { weaponId: targetWeapId, weaponSkin: ws });
            this.renderShopItems();
          },
        });
        grid.appendChild(card);
      }
    } else if (this.shopTab === 'accessories') {
      for (const acc of ACCESSORIES) {
        const owned = save.unlockedAccessories.includes(acc.id);
        const equipped = save.customization.accessory === acc.id;
        const bpLocked = Boolean(acc.battlePassOnly) && !owned;
        const card = this.buildShopCard({
          title: acc.name,
          subtitle: acc.desc,
          badge: owned ? 'OWNED' : bpLocked ? 'SEASON 1 BP' : 'GEAR',
          thumbHtml: renderAccessorySvg(acc.id, acc.color),
          owned,
          equipped,
          priceLabel: bpLocked ? 'BATTLE PASS' : `BUY · ${acc.price}`,
          canAction: bpLocked ? true : owned ? !equipped : save.coins >= acc.price,
          isBattlePassLock: bpLocked,
          onPreview: () => this.previewShopItem(acc.name, acc.desc, { accessory: acc.id }),
          onAction: () => {
            if (bpLocked) {
              this.closeShop();
              this.openBattlePassModal();
              return;
            }
            if (!owned) {
              if (save.coins < acc.price) return;
              save.coins -= acc.price;
              save.unlockedAccessories.push(acc.id);
            }
            save.customization.accessory = acc.id;
            this.audio.play('ui');
            this.saveNow();
            this.engine.refreshLoadout();
            this.resetShopPreview();
            this.renderShopItems();
          },
        });
        grid.appendChild(card);
      }
    } else if (this.shopTab === 'charms') {
      const ownedCharms = save.unlockedCharms ?? ['none'];
      const eqCharm = save.equippedCharm ?? 'none';
      for (const ch of WEAPON_CHARMS) {
        const owned = ownedCharms.includes(ch.id);
        const equipped = eqCharm === ch.id;
        const hex = `#${ch.color.toString(16).padStart(6, '0')}`;
        const thumbHtml = `<svg width="64" height="64" viewBox="0 0 64 64"><circle cx="32" cy="14" r="5" fill="none" stroke="#cbd5e1" stroke-width="3"/><line x1="32" y1="19" x2="32" y2="27" stroke="#e2e8f0" stroke-width="2.5"/><polygon points="32,26 48,40 32,56 16,40" fill="${hex}" stroke="#0f121d" stroke-width="3" stroke-linejoin="round"/></svg>`;
        const card = this.buildShopCard({
          title: ch.name,
          subtitle: ch.desc,
          badge: owned ? 'OWNED' : ch.rarity.toUpperCase(),
          thumbHtml,
          owned,
          equipped,
          priceLabel: ch.gemPrice ? `💎 ${ch.gemPrice}` : `BUY · ${ch.price}`,
          canAction: owned ? !equipped : ch.gemPrice ? (save.gems ?? 0) >= ch.gemPrice : save.coins >= ch.price,
          onPreview: () => this.previewShopItem(ch.name, ch.desc, { weaponId: this.engine.getPreviewWeapon(), charmId: ch.id }),
          onAction: () => {
            if (!owned) {
              if (ch.gemPrice) {
                if ((save.gems ?? 0) < ch.gemPrice) return;
                save.gems = (save.gems ?? 0) - ch.gemPrice;
              } else {
                if (save.coins < ch.price) return;
                save.coins -= ch.price;
              }
              if (!save.unlockedCharms) save.unlockedCharms = ['none'];
              save.unlockedCharms.push(ch.id);
            }
            save.equippedCharm = ch.id;
            this.audio.play('ui');
            this.saveNow();
            this.engine.refreshLoadout();
            this.previewShopItem(ch.name, ch.desc, { weaponId: this.engine.getPreviewWeapon(), charmId: ch.id });
            this.renderShopItems();
          },
        });
        grid.appendChild(card);
      }
    } else {
      for (const trail of TRAILS) {
        const owned = save.unlockedTrails.includes(trail.id);
        const equipped = save.equippedTrail === trail.id;
        const bpLocked = Boolean(trail.battlePassOnly) && !owned;
        const card = this.buildShopCard({
          title: trail.name,
          subtitle: trail.desc,
          badge: owned ? 'OWNED' : bpLocked ? 'SEASON 1 BP' : 'TRAIL',
          thumbHtml: renderTrailSvg(trail),
          owned,
          equipped,
          priceLabel: bpLocked ? 'BATTLE PASS' : `BUY · ${trail.price}`,
          canAction: bpLocked ? true : owned ? !equipped : save.coins >= trail.price,
          isBattlePassLock: bpLocked,
          onPreview: () => this.previewShopItem(trail.name, trail.desc, { trail, showTrailRing: true }),
          onAction: () => {
            if (bpLocked) {
              this.closeShop();
              this.openBattlePassModal();
              return;
            }
            if (!owned) {
              if (save.coins < trail.price) return;
              save.coins -= trail.price;
              save.unlockedTrails.push(trail.id);
            }
            save.equippedTrail = trail.id;
            this.audio.play('ui');
            this.saveNow();
            this.engine.refreshLoadout();
            this.resetShopPreview();
            this.renderShopItems();
          },
        });
        grid.appendChild(card);
      }
    }
  }

  private spinLuckyWheel(): void {
    const save = this.getSave();
    const today = getTodayDateKey();
    if (this.wheelSpinning || save.lastSpinDate === today) return;
    const hasTicket = (save.spinTickets ?? 0) > 0;
    if (hasTicket) {
      save.spinTickets -= 1;
    } else if ((save.gems ?? 0) >= LUCKY_SPIN_COST_GEMS) {
      save.gems -= LUCKY_SPIN_COST_GEMS;
    } else {
      return;
    }

    // Strict 1-spin-per-day lock persisted immediately
    save.lastSpinDate = today;

    // Weighted random pick
    const totalW = LUCKY_SPIN_PRIZES.reduce((acc, p) => acc + p.weight, 0);
    let r = Math.random() * totalW;
    let pickIdx = 0;
    for (let i = 0; i < LUCKY_SPIN_PRIZES.length; i++) {
      r -= LUCKY_SPIN_PRIZES[i].weight;
      if (r <= 0) {
        pickIdx = i;
        break;
      }
    }
    const prize = LUCKY_SPIN_PRIZES[pickIdx];
    const sliceDeg = 360 / LUCKY_SPIN_PRIZES.length;
    const targetSliceCenter = pickIdx * sliceDeg + sliceDeg * 0.5;
    // Rotate clockwise so pointer at top (0 deg) lands inside pickIdx
    const jitter = (Math.random() - 0.5) * (sliceDeg * 0.52);
    const neededMod = (360 - targetSliceCenter + jitter + 360) % 360;
    const startDeg = this.wheelRotationDeg;
    const baseNext = Math.ceil(startDeg / 360) * 360 + 1800; // 5 full rotations + target
    const targetDeg = baseNext + neededMod;
    this.wheelRotationDeg = targetDeg;
    this.wheelSpinning = true;
    this.lastSpinBanner = '🎡 SPINNING THE WHEEL...';
    this.saveNow();
    this.refreshLobbyMeta();
    this.renderShopItems();

    if (this.spinWheelRaf) {
      cancelAnimationFrame(this.spinWheelRaf);
      this.spinWheelRaf = 0;
    }

    const durationMs = 3400;
    const t0 = performance.now();
    let lastTickSlice = Math.floor(startDeg / sliceDeg);
    let pointerTickTimeout = 0;

    const finishSpin = () => {
      this.spinWheelRaf = 0;
      this.wheelSpinning = false;
      let extraText = '';
      let isEggPrize = false;
      if (prize.type === 'coins') {
        save.coins += prize.amount ?? 150;
      } else if (prize.type === 'gems') {
        save.gems = (save.gems ?? 0) + (prize.amount ?? 35);
      } else if (prize.type === 'xp') {
        save.seasonXp += prize.amount ?? 250;
        addPlayerXp(save, 120);
      } else if (prize.type === 'weaponSkin' && prize.refId) {
        if (!save.unlockedWeaponSkins.includes(prize.refId)) {
          save.unlockedWeaponSkins.push(prize.refId);
          save.equippedWeaponSkin = prize.refId;
        } else {
          save.gems = (save.gems ?? 0) + 25;
          extraText = ' (Already Owned → +25 💎 Gems!)';
        }
      } else if (prize.type === 'egg' && prize.refId) {
        this.pendingEggQueue.push(getEggById(prize.refId));
        isEggPrize = true;
      }

      this.lastSpinBanner = `${prize.icon} WON: ${prize.label}${extraText}!`;
      this.audio.play(prize.weight <= 9 ? 'jackpot' : 'egg_hatch');
      this.saveNow();
      this.engine.refreshLoadout();
      this.refreshLobbyMeta();
      this.renderShopItems();

      // Celebratory Spin Reward Modal
      const modal = document.getElementById('spin-reward-modal');
      const iconEl = document.getElementById('spin-reward-icon');
      const titleEl = document.getElementById('spin-reward-title');
      const subEl = document.getElementById('spin-reward-sub');
      if (modal && iconEl && titleEl && subEl) {
        iconEl.textContent = prize.icon;
        titleEl.textContent = `${prize.label.toUpperCase()}!`;
        subEl.textContent = isEggPrize
          ? 'Mystery Pet Egg added! Click Collect to hatch your companion!'
          : `Added to ${save.nickname}'s operative vault!${extraText}`;
        this.pendingSpinEgg = isEggPrize;
        modal.classList.add('active');
      } else if (isEggPrize) {
        this.flushPendingEggQueue();
      }
    };

    const tickFrame = (now: number) => {
      const elapsed = now - t0;
      const t = Math.min(1, elapsed / durationMs);
      // Smooth cubic-out deceleration
      const eased = 1 - Math.pow(1 - t, 3.2);
      const curDeg = startDeg + (targetDeg - startDeg) * eased;

      const disc = document.getElementById('lucky-wheel-disc');
      if (disc) {
        disc.style.transform = `rotate(${curDeg.toFixed(2)}deg)`;
      }

      const curSlice = Math.floor(curDeg / sliceDeg);
      if (curSlice !== lastTickSlice) {
        lastTickSlice = curSlice;
        this.audio.play('spin_tick', 0.08);
        const pointer = document.getElementById('lucky-wheel-pointer');
        if (pointer) {
          pointer.classList.add('ticking');
          window.clearTimeout(pointerTickTimeout);
          pointerTickTimeout = window.setTimeout(() => {
            pointer.classList.remove('ticking');
          }, 70);
        }
      }

      if (t < 1) {
        this.spinWheelRaf = requestAnimationFrame(tickFrame);
      } else {
        finishSpin();
      }
    };

    this.spinWheelRaf = requestAnimationFrame(tickFrame);
  }

  private hatchEggWithAnimation(egg: EggTierDef): void {
    const save = this.getSave();
    if (this.eggRolling || save.coins < egg.price) return;

    save.coins -= egg.price;
    save.eggsOpened += 1;
    this.hatchPetResult(save, egg);
  }

  private hatchPetResult(save: SaveData, egg: EggTierDef): void {
    const hatched = rollEggPet(egg);
    const rolledVariant = rollPetVariant();
    const wasOwned = save.unlockedPets.includes(hatched.id);
    if (!save.petCopies) save.petCopies = {};
    if (!save.petVariants) save.petVariants = {};

    if (!wasOwned) {
      save.unlockedPets.push(hatched.id);
      save.petStars[hatched.id] = 1;
      save.petCopies[hatched.id] = 1;
      save.petVariants[hatched.id] = rolledVariant;
    } else {
      save.petStars[hatched.id] = Math.min(10, (save.petStars[hatched.id] ?? 1) + 1);
      save.petCopies[hatched.id] = (save.petCopies[hatched.id] ?? 1) + 1;
      const curVar = save.petVariants[hatched.id] ?? 'Normal';
      if (getPetVariantRank(rolledVariant) > getPetVariantRank(curVar)) {
        save.petVariants[hatched.id] = rolledVariant;
      }
    }
    this.lastHatchedPet = hatched;
    this.saveNow();
    if (this.shopScreen.classList.contains('active')) this.renderShopItems();
    this.refreshLobbyMeta();

    this.eggRolling = true;
    const orb = document.getElementById('egg-hero-orb')!;
    const strip = document.getElementById('egg-roulette-strip')!;
    const title = document.getElementById('egg-roll-title')!;
    const details = document.getElementById('egg-roll-details')!;
    const actions = document.getElementById('egg-roll-actions')!;
    const equipBtn = document.getElementById('btn-egg-equip') as HTMLButtonElement;
    equipBtn.style.display = 'inline-flex';

    const hex1 = `#${egg.color.toString(16).padStart(6, '0')}`;
    const hex2 = `#${egg.accent.toString(16).padStart(6, '0')}`;
    orb.style.background = `radial-gradient(circle at 35% 30%, #ffffff, ${hex1} 55%, ${hex2})`;
    orb.innerHTML = `<div style="width:74px;height:82px;margin:14px auto 0">${renderEggSvg(egg)}</div>`;
    orb.classList.add('shaking');
    title.textContent = `HATCHING ${egg.name.toUpperCase()}...`;
    details.textContent = 'Rolling elemental RNG capsule...';
    actions.style.display = 'none';
    this.eggRollModal.classList.add('active');

    let step = 0;
    const totalSteps = 14;
    const tick = () => {
      step++;
      if (step < totalSteps) {
        const preview = PETS[Math.floor(Math.random() * PETS.length)];
        strip.textContent = `${preview.name.toUpperCase()} (${preview.rarity})`;
        this.audio.play('egg_roll', 0.14);
        window.setTimeout(tick, 65 + step * 10);
      } else {
        orb.classList.remove('shaking');
        const petHex = `#${hatched.primaryColor.toString(16).padStart(6, '0')}`;
        const glowHex = `#${hatched.glowColor.toString(16).padStart(6, '0')}`;
        orb.style.background = `radial-gradient(circle at 35% 30%, #ffffff, ${petHex} 60%, ${glowHex})`;
        orb.innerHTML = `<div style="width:82px;height:82px;margin:16px auto 0">${renderPetSvg(hatched)}</div>`;
        this.audio.play(rolledVariant !== 'Normal' || hatched.rarity === 'Mythic' ? 'rank_up' : 'egg_hatch');
        const varBanner =
          rolledVariant === 'Diamond' ? '💎 DIAMOND ' : rolledVariant === 'Golden' ? '✨ GOLDEN ' : '';
        title.textContent = `${varBanner}${hatched.rarity.toUpperCase()} HATCH!`;
        strip.textContent = `${varBanner}${hatched.name.toUpperCase()} ★${save.petStars[hatched.id]}`;
        details.innerHTML = wasOwned
          ? `<b>Duplicate +1 Copy (${save.petCopies[hatched.id]}x for Fusion)!</b> ${hatched.name} ★${save.petStars[hatched.id]}!<br>${hatched.element} · ${hatched.bonusText}`
          : `<b>NEW ${varBanner}COMPANION!</b> ${hatched.element}<br>${hatched.bonusText}`;
        actions.style.display = 'flex';
        this.eggRolling = false;
      }
    };
    tick();
  }

  private closeEggRollModal(): void {
    this.eggRollModal.classList.remove('active');
    if (this.pendingEggQueue.length > 0) {
      const nextEgg = this.pendingEggQueue.shift()!;
      const save = this.getSave();
      save.eggsOpened += 1;
      this.hatchPetResult(save, nextEgg);
      return;
    }
    if (this.shopScreen.classList.contains('active')) this.renderShopItems();
    if (this.battlepassScreen.classList.contains('active')) this.renderBattlePass();
  }

  private buildShopCard(opts: {
    title: string;
    subtitle: string;
    badge: string;
    thumbHtml: string;
    owned: boolean;
    equipped: boolean;
    priceLabel: string;
    canAction: boolean;
    isBattlePassLock?: boolean;
    onPreview: () => void;
    onAction: () => void;
  }): HTMLElement {
    const card = document.createElement('div');
    card.className = `shop-item${opts.equipped ? ' equipped' : ''}`;
    card.addEventListener('pointerenter', opts.onPreview);

    const head = document.createElement('div');
    head.className = 'item-head';
    const thumb = document.createElement('div');
    thumb.className = 'item-thumb';
    thumb.innerHTML = opts.thumbHtml;
    const badge = document.createElement('span');
    badge.className = `rarity-tag ${opts.badge === 'SEASON 1 BP' ? 'Mythic' : opts.badge}`;
    badge.textContent = opts.badge;
    head.append(thumb, badge);
    head.style.cursor = 'pointer';
    head.addEventListener('click', () => {
      this.audio.play('ui');
      opts.onPreview();
    });

    const name = document.createElement('div');
    name.className = 'item-name';
    name.textContent = opts.title;

    const desc = document.createElement('div');
    desc.className = 'item-desc';
    desc.textContent = opts.subtitle;

    const btnRow = document.createElement('div');
    btnRow.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap';

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'comic-btn small dark';
    prevBtn.textContent = '👁 VIEW';
    prevBtn.title = 'Preview on 3D Character';
    prevBtn.addEventListener('click', () => {
      this.audio.play('ui');
      opts.onPreview();
    });

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.style.flex = '1';
    btn.className = `comic-btn small ${
      opts.equipped ? 'lime' : opts.isBattlePassLock ? 'purple' : opts.owned ? 'cyan' : ''
    }`;
    if (opts.equipped) {
      btn.textContent = 'EQUIPPED';
      btn.disabled = true;
    } else if (opts.owned) {
      btn.textContent = 'EQUIP';
      btn.disabled = !opts.canAction;
    } else {
      btn.textContent = opts.priceLabel;
      btn.disabled = !opts.canAction;
    }
    btn.addEventListener('click', opts.onAction);

    btnRow.append(prevBtn, btn);
    card.append(head, name, desc, btnRow);
    return card;
  }

  private buildEvoCoreShopBanner(save: SaveData, onUpdated: () => void): HTMLDivElement {
    const wrap = document.createElement('div');
    wrap.style.cssText =
      'grid-column:1 / -1;background:linear-gradient(135deg,rgba(14,32,68,0.95),rgba(30,20,64,0.95));border:2px solid var(--cyan);border-radius:14px;padding:10px 12px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:4px';
    const left = document.createElement('div');
    left.innerHTML = `
      <div style="font-size:11px;color:var(--cyan);font-weight:800;letter-spacing:0.8px">⚛️ EVO CORE LAB (UPGRADE EVO GUNS &amp; EVO SKINS TO LV. 7)</div>
      <div style="font-family:var(--font-display);font-size:20px;color:#fff;line-height:1.1">YOUR EVO CORES: <span style="color:var(--yellow)">${save.evoCores ?? 0} ⚛️</span></div>
      <div style="font-size:11px;color:#cfe6ff">Earn Evo Cores from matches &amp; crates, or purchase Evo Core packs below.</div>
    `;
    const btnRow = document.createElement('div');
    btnRow.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;align-items:center';
    for (const pack of EVO_CORE_PACKS) {
      const cBtn = document.createElement('button');
      cBtn.type = 'button';
      cBtn.className = 'comic-btn small yellow';
      cBtn.textContent = `+${pack.cores} ⚛️ · ${pack.priceCoins}🪙`;
      cBtn.disabled = save.coins < pack.priceCoins;
      cBtn.addEventListener('click', () => {
        if (save.coins < pack.priceCoins) return;
        save.coins -= pack.priceCoins;
        save.evoCores = (save.evoCores ?? 0) + pack.cores;
        this.audio.play('gem');
        this.saveNow();
        this.refreshLobbyMeta();
        onUpdated();
      });
      const gBtn = document.createElement('button');
      gBtn.type = 'button';
      gBtn.className = 'comic-btn small cyan';
      gBtn.textContent = `+${pack.cores} ⚛️ · ${pack.priceGems}💎`;
      gBtn.disabled = (save.gems ?? 0) < pack.priceGems;
      gBtn.addEventListener('click', () => {
        if ((save.gems ?? 0) < pack.priceGems) return;
        save.gems -= pack.priceGems;
        save.evoCores = (save.evoCores ?? 0) + pack.cores;
        this.audio.play('gem');
        this.saveNow();
        this.refreshLobbyMeta();
        onUpdated();
      });
      btnRow.append(cBtn, gBtn);
    }
    wrap.append(left, btnRow);
    return wrap;
  }

  // =========================================================
  // FULL PLAYER CUSTOMIZATION (LIVE 3D PREVIEW + VISUAL CARDS)
  // =========================================================
  private refreshCustomizePreview3d(focusWeapon = false): void {
    const save = this.getSave();
    const previewWeapId = this.engine.getPreviewWeapon();
    this.preview3d.updateFromSave(
      save,
      previewWeapId,
      focusWeapon ? { weaponId: previewWeapId } : undefined,
    );
    const c = save.customization;
    const acc = getAccessoryById(c.accessory);
    const wDef = getWeaponById(previewWeapId);
    const evoTag = wDef.isEvo ? ` (EVO LV.${getEvoGunLevel(save, wDef.id)})` : '';
    const lbl = document.getElementById('customize-preview-label')!;
    lbl.innerHTML = `<strong>${c.outfitType.replace('_', ' ').toUpperCase()} · ${wDef.shortName}${evoTag}</strong>Hair: ${c.hairHelmet.replace('_', ' ')} · Gear: ${acc.name}`;
  }

  private openCustomize(): void {
    this.titleScreen.classList.remove('active');
    this.customizeScreen.classList.add('active');
    this.engine.setModalOpen(true);
    this.engine.setCustomizePreview(true);
    this.engine.setPreviewWeapon(this.getSave().equippedWeapon ?? 'rifle');
    this.syncPreview3dTemplates();
    this.preview3d.mount(document.getElementById('customize-preview-slot')!);
    this.refreshCustomizePreview3d(false);
    this.renderCustomizePanel();
  }

  private closeCustomize(): void {
    this.preview3d.unmount();
    this.customizeScreen.classList.remove('active');
    this.engine.setCustomizePreview(false);
    this.engine.setModalOpen(false);
    this.saveNow();
    this.engine.refreshLoadout();
    this.refreshLobbyMeta();
    this.titleScreen.classList.add('active');
  }

  private rollAbilityCore(save: SaveData, tier: AbilityRollTierDef): void {
    if (this.eggRolling) return;
    const useToken = tier.id === 'standard_ability_roll' && (save.abilityRollTokens ?? 0) > 0;
    if (!useToken && save.coins < tier.price) return;
    if (useToken) save.abilityRollTokens = Math.max(0, (save.abilityRollTokens ?? 0) - 1);
    else save.coins -= tier.price;
    save.abilityRollsOpened = (save.abilityRollsOpened ?? 0) + 1;

    this.eggRolling = true;
    const rolled: AbilityDef = rollAbility(tier);
    const isNew = !save.unlockedAbilities.includes(rolled.id);
    if (isNew) {
      save.unlockedAbilities.push(rolled.id);
      save.abilityLevels[rolled.id] = 1;
    } else {
      const curLv = save.abilityLevels[rolled.id] ?? 1;
      if (curLv < 5) {
        save.abilityLevels[rolled.id] = curLv + 1;
      } else {
        save.coins += 65;
      }
    }
    this.saveNow();
    this.refreshLobbyMeta();

    const modal = document.getElementById('egg-roll-modal')!;
    const title = document.getElementById('egg-roll-title')!;
    const orb = document.getElementById('egg-hero-orb')!;
    const strip = document.getElementById('egg-roulette-strip')!;
    const details = document.getElementById('egg-roll-details')!;
    const actions = document.getElementById('egg-roll-actions')!;
    const equipBtn = document.getElementById('btn-egg-equip') as HTMLButtonElement;

    title.textContent = `ROLLING ${tier.name.toUpperCase()}...`;
    orb.className = 'egg-hero-orb shaking';
    orb.style.background = `radial-gradient(circle at 35% 30%, #ffffff, #${tier.color.toString(16).padStart(6, '0')} 58%, #${tier.accent.toString(16).padStart(6, '0')} 100%)`;
    details.textContent = 'Spinning tactical ability matrix...';
    actions.style.display = 'none';
    modal.classList.add('active');

    let ticks = 0;
    const interval = window.setInterval(() => {
      ticks++;
      const sample = ABILITIES[Math.floor(Math.random() * ABILITIES.length)];
      strip.textContent = `${sample.icon} ${sample.name.toUpperCase()} (${sample.rarity})`;
      this.audio.play('egg_roll', 0.14);
      if (ticks >= 12) {
        window.clearInterval(interval);
        this.eggRolling = false;
        orb.className = 'egg-hero-orb';
        title.textContent = isNew ? `⚡ NEW ABILITY UNLOCKED!` : `⭐ ABILITY UPGRADED!`;
        strip.textContent = `${rolled.icon} ${rolled.name.toUpperCase()} [${rolled.rarity.toUpperCase()}]`;
        const newLv = save.abilityLevels[rolled.id] ?? 1;
        details.innerHTML = `${rolled.desc}<br><strong style="color:var(--lime)">${isNew ? 'Unlocked at Lv.1! Equip into Q/Z/X/C/V!' : `Upgraded to Lv.${newLv} (+${(newLv - 1) * 12}% Power)!`}</strong>`;
        equipBtn.style.display = 'none';
        actions.style.display = 'flex';
        this.audio.play(rolled.rarity === 'Mythic' ? 'rank_up' : 'egg_hatch');
        this.renderShopItems();
      }
    }, 95);
  }

  private renderCustomizePanel(): void {
    const save = this.getSave();
    const c = save.customization;
    const body = document.getElementById('customize-body')!;
    body.innerHTML = '';

    // Quick Style Presets + Randomize Bar
    const presetSec = document.createElement('div');
    presetSec.className = 'custom-section';
    presetSec.innerHTML = `<div class="custom-label">⚡ QUICK FIGHTER PRESETS</div>`;
    const presetRow = document.createElement('div');
    presetRow.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap';
    for (const p of CUSTOM_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'comic-btn small cyan';
      btn.textContent = p.name;
      btn.title = p.desc;
      btn.addEventListener('click', () => {
        this.audio.play('heal');
        Object.assign(save.customization, p.config);
        this.saveNow();
        this.engine.refreshLoadout();
        this.refreshCustomizePreview3d();
        this.renderCustomizePanel();
      });
      presetRow.appendChild(btn);
    }
    const randBtn = document.createElement('button');
    randBtn.type = 'button';
    randBtn.className = 'comic-btn small yellow';
    randBtn.textContent = '🎲 RANDOMIZE';
    randBtn.addEventListener('click', () => {
      this.audio.play('egg_roll');
      const pick = <T>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)];
      c.bodyStyle = pick(['male', 'female'] as const);
      const ownedOutfits = save.unlockedOutfits ?? ['jacket', 'dress', 'sundress', 'shirt', 'hoodie'];
      c.outfitType = pick(ownedOutfits as readonly OutfitType[]);
      c.pantsType = pick(['tactical', 'cargo', 'shorts', 'skirt', 'cyber_leggings'] as const);
      c.hairHelmet = pick(['helmet', 'spiky_hair', 'ponytail', 'bob_cut', 'mohawk', 'mech_helm', 'tactical_beret', 'cyber_visor_hair'] as const);
      c.topColor = pick(CUSTOM_COLOR_SWATCHES);
      c.bottomColor = pick(CUSTOM_COLOR_SWATCHES);
      c.accentColor = pick(CUSTOM_COLOR_SWATCHES);
      c.hairColor = pick(HAIR_COLOR_SWATCHES);
      this.saveNow();
      this.engine.refreshLoadout();
      this.refreshCustomizePreview3d();
      this.renderCustomizePanel();
    });
    presetRow.appendChild(randBtn);
    presetSec.appendChild(presetRow);
    body.appendChild(presetSec);

    // 3 Custom Loadout Presets (Save / Load Skin, Weapon Skin, Trail, Pet & Abilities)
    if (!Array.isArray(save.loadoutPresets)) {
      save.loadoutPresets = [null, null, null];
    }
    const slotSec = document.createElement('div');
    slotSec.className = 'custom-section';
    slotSec.innerHTML = `<div class="custom-label">💾 LOADOUT PRESETS (SKIN · WEAPON · PET · ABILITIES)</div>`;
    const slotRow = document.createElement('div');
    slotRow.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
    for (let i = 0; i < 3; i++) {
      const preset = save.loadoutPresets[i] ?? null;
      const card = document.createElement('div');
      card.style.cssText = 'display:flex;align-items:center;gap:5px;background:#16203d;border:2px solid var(--ink);border-radius:10px;padding:5px 8px';
      const lbl = document.createElement('span');
      lbl.style.cssText = 'font-size:11px;font-weight:700;color:var(--cream)';
      lbl.textContent = preset ? `SLOT ${i + 1}: ${preset.name}` : `SLOT ${i + 1}: EMPTY`;

      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'comic-btn small lime';
      saveBtn.textContent = 'SAVE';
      saveBtn.addEventListener('click', () => {
        this.audio.play('heal');
        const nextPreset: LoadoutPreset = {
          name: getWeaponById(save.equippedWeapon ?? 'rifle').shortName.slice(0, 10).toUpperCase(),
          skin: save.equippedSkin,
          weapon: save.equippedWeapon ?? 'rifle',
          meleeWeapon: save.equippedMeleeWeapon ?? 'tactical_knife',
          outfit: save.customization.outfitType,
          weaponSkin: save.equippedWeaponSkin,
          trail: save.equippedTrail,
          pet: save.equippedPet,
          abilities: [...(save.equippedAbilities ?? ['dash', 'gravity', 'pulse', 'shield', 'beam'])],
        };
        save.loadoutPresets![i] = nextPreset;
        this.saveNow();
        this.renderCustomizePanel();
      });

      const loadBtn = document.createElement('button');
      loadBtn.type = 'button';
      loadBtn.className = 'comic-btn small cyan';
      loadBtn.textContent = 'LOAD';
      loadBtn.disabled = !preset;
      loadBtn.addEventListener('click', () => {
        if (!preset) return;
        this.audio.play('ui');
        this.applyLoadoutPreset(save, preset);
        this.saveNow();
        this.engine.refreshLoadout();
        this.refreshCustomizePreview3d();
        this.renderCustomizePanel();
      });
      card.append(lbl, saveBtn, loadBtn);
      slotRow.appendChild(card);
    }
    slotSec.appendChild(slotRow);
    body.appendChild(slotSec);

    const addVisualCards = <T extends string>(
      label: string,
      options: Array<{ val: T; label: string; thumbHtml: string; locked?: boolean; lockTag?: string }>,
      current: T,
      onPick: (v: T) => void,
    ) => {
      const sec = document.createElement('div');
      sec.className = 'custom-section';
      const lbl = document.createElement('div');
      lbl.className = 'custom-label';
      lbl.textContent = label;
      const grid = document.createElement('div');
      grid.className = 'visual-option-grid';
      for (const opt of options) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `visual-opt-btn${current === opt.val ? ' active' : ''}`;
        btn.disabled = Boolean(opt.locked);
        btn.innerHTML = `
          <div class="visual-opt-thumb">${opt.thumbHtml}</div>
          <div class="visual-opt-lbl">${opt.label}</div>
          ${opt.locked ? `<div class="visual-opt-tag">${opt.lockTag ?? 'SHOP'}</div>` : current === opt.val ? '<div class="visual-opt-tag" style="color:var(--lime)">EQUIPPED</div>' : ''}
        `;
        btn.addEventListener('click', () => {
          this.audio.play('ui');
          onPick(opt.val);
          this.saveNow();
          this.engine.refreshLoadout();
          this.refreshCustomizePreview3d();
          this.renderCustomizePanel();
        });
        grid.appendChild(btn);
      }
      sec.append(lbl, grid);
      body.appendChild(sec);
    };

    const addSwatches = (
      label: string,
      colors: number[],
      current: number,
      onPick: (col: number) => void,
    ) => {
      const sec = document.createElement('div');
      sec.className = 'custom-section';
      const lbl = document.createElement('div');
      lbl.className = 'custom-label';
      lbl.textContent = label;
      const row = document.createElement('div');
      row.className = 'chip-row';
      for (const col of colors) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = `color-dot${current === col ? ' active' : ''}`;
        dot.style.background = `#${col.toString(16).padStart(6, '0')}`;
        dot.addEventListener('click', () => {
          this.audio.play('ui');
          onPick(col);
          this.saveNow();
          this.engine.refreshLoadout();
          this.refreshCustomizePreview3d();
          this.renderCustomizePanel();
        });
        row.appendChild(dot);
      }
      sec.append(lbl, row);
      body.appendChild(sec);
    };

    const activeSkin = getSkinById(save.equippedSkin);

    addVisualCards<BodyStyle>(
      'GENDER / BODY STYLE',
      [
        { val: 'male', label: '♂ MALE / ATHLETIC', thumbHtml: renderBodyStyleSvg('male', c.skinTone, c.topColor) },
        { val: 'female', label: '♀ FEMALE / SLIM', thumbHtml: renderBodyStyleSvg('female', c.skinTone, c.topColor) },
      ],
      c.bodyStyle,
      (v) => { c.bodyStyle = v; },
    );

    const ownedOutfits = save.unlockedOutfits ?? ['jacket', 'dress', 'sundress', 'shirt', 'hoodie'];
    addVisualCards<OutfitType>(
      'DRESSES, JACKETS & UPPER OUTFITS (MORE IN SHOP → 👗 CLOTHES)',
      OUTFIT_SHOP.map((o) => {
        const unlocked = o.price === 0 || ownedOutfits.includes(o.id);
        return {
          val: o.id,
          label: o.name.toUpperCase(),
          thumbHtml: renderOutfitSvg(o.id, c.topColor, activeSkin.secondary, c.accentColor, activeSkin.visor),
          locked: !unlocked,
          lockTag: `SHOP · ${o.price}🪙`,
        };
      }),
      c.outfitType,
      (v) => { c.outfitType = v; },
    );

    const pantsList: Array<{ val: PantsType; label: string }> = [
      { val: 'tactical', label: 'TACTICAL PANTS' },
      { val: 'cargo', label: 'CARGO PANTS' },
      { val: 'shorts', label: 'SHORTS' },
      { val: 'skirt', label: 'SKIRT' },
      { val: 'cyber_leggings', label: 'CYBER GREAVES' },
    ];
    addVisualCards<PantsType>(
      'LOWER OUTFIT / PANTS',
      pantsList.map((p) => ({
        val: p.val,
        label: p.label,
        thumbHtml: renderPantsSvg(p.val, c.bottomColor, c.accentColor, c.skinTone),
      })),
      c.pantsType,
      (v) => { c.pantsType = v; },
    );

    const shoesList: Array<{ val: ShoeType; label: string; icon: string }> = [
      { val: 'sneakers', label: 'TURBO SNEAKERS', icon: '👟' },
      { val: 'high_tops', label: 'NEON HIGH-TOPS', icon: '🏀' },
      { val: 'combat_boots', label: 'COMBAT BOOTS', icon: '🥾' },
      { val: 'hover_boots', label: 'HOVER BOOTS', icon: '🚀' },
      { val: 'cyber_greaves', label: 'CYBER GREAVES', icon: '🦾' },
    ];
    addVisualCards<ShoeType>(
      'FOOTWEAR / SHOES',
      shoesList.map((sh) => ({
        val: sh.val,
        label: sh.label,
        thumbHtml: `<div style="font-size:28px;line-height:1">${sh.icon}</div>`,
      })),
      c.shoeType ?? 'sneakers',
      (v) => { c.shoeType = v; },
    );
    addSwatches('SHOE COLOR', CUSTOM_COLOR_SWATCHES, c.shoeColor ?? 0x24e5ff, (col) => { c.shoeColor = col; });

    const hairs: Array<{ val: HairHelmetId; label: string }> = [
      { val: 'helmet', label: 'VISOR HELM' },
      { val: 'tactical_beret', label: 'TACTICAL BERET' },
      { val: 'cyber_visor_hair', label: 'CYBER VISOR' },
      { val: 'spiky_hair', label: 'SPIKY HAIR' },
      { val: 'ponytail', label: 'HIGH PONYTAIL' },
      { val: 'bob_cut', label: 'CYBER BOB' },
      { val: 'mohawk', label: 'NEON MOHAWK' },
      { val: 'mech_helm', label: 'MECHA WINGS' },
    ];
    addVisualCards<HairHelmetId>(
      'HAIRSTYLE / HELMET',
      hairs.map((h) => ({
        val: h.val,
        label: h.label,
        thumbHtml: renderHairSvg(h.val, c.hairColor, c.topColor, c.accentColor),
      })),
      c.hairHelmet,
      (v) => { c.hairHelmet = v; },
    );

    addVisualCards<AccessoryId>(
      'HEAD & BACK ACCESSORY',
      ACCESSORIES.map((a) => ({
        val: a.id,
        label: a.name.toUpperCase(),
        thumbHtml: renderAccessorySvg(a.id, a.color),
        locked: !save.unlockedAccessories.includes(a.id),
        lockTag: a.battlePassOnly ? 'BATTLE PASS' : `SHOP · ${a.price}`,
      })),
      c.accessory,
      (v) => { c.accessory = v; },
    );

    const curPreviewWeap = this.engine.getPreviewWeapon();
    const ownedWeapons = save.unlockedWeapons ?? ['rifle'];
    const equippedWeaponId = save.equippedWeapon ?? 'rifle';

    // 1. ALL WEAPON MODELS (Sorted Evo -> Common; every gun clickable to preview live in 3D!)
    {
      const sec = document.createElement('div');
      sec.className = 'custom-section';
      const lbl = document.createElement('div');
      lbl.className = 'custom-label';
      lbl.textContent = '🔫 WEAPON MODELS (EVO → COMMON · CLICK ANY GUN TO PREVIEW IN 3D)';
      const grid = document.createElement('div');
      grid.className = 'visual-option-grid';
      const sortedGuns = [...WEAPONS].sort((a, b) => getItemRarityRank(b.rarity) - getItemRarityRank(a.rarity));
      for (const w of sortedGuns) {
        const isOwned = ownedWeapons.includes(w.id);
        const isSelected = curPreviewWeap === w.id;
        const isEq = isOwned && equippedWeaponId === w.id;
        const isCrateOnly = Boolean(w.crateOnly || w.rarity === 'Evo' || w.rarity === 'Godly');
        const wsForThumb = getEffectiveWeaponSkinForWeapon(save.equippedWeaponSkin, w.id);
        const isEvo = Boolean(w.isEvo || w.rarity === 'Evo');
        const evoLv = isEvo && isOwned ? getEvoGunLevel(save, w.id) : 1;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `visual-opt-btn${isSelected ? ' active' : ''}`;
        const tagHtml = isSelected
          ? `<div class="visual-opt-tag" style="color:var(--cyan)">${isEq ? 'PREVIEW · EQUIPPED' : 'PREVIEWING'}</div>`
          : isEq
            ? '<div class="visual-opt-tag" style="color:var(--lime)">EQUIPPED</div>'
            : !isOwned
              ? `<div class="visual-opt-tag" style="color:${isCrateOnly ? '#ffd62e' : '#94a3b8'}">${isCrateOnly ? '📦 CRATE ONLY' : '🔒 LOCKED'}</div>`
              : isEvo
                ? `<div class="visual-opt-tag" style="color:var(--cyan)">⚡ LV.${evoLv}/${MAX_EVO_LEVEL}</div>`
                : `<div class="visual-opt-tag" style="color:#93c5fd">${(w.rarity ?? 'Common').toUpperCase()}</div>`;
        btn.innerHTML = `
          <div class="visual-opt-thumb">${renderWeaponSvg(w.id, wsForThumb, isEvo)}</div>
          <div class="visual-opt-lbl">${w.shortName}</div>
          ${tagHtml}
        `;
        btn.addEventListener('click', () => {
          this.audio.play('ui');
          this.engine.setPreviewWeapon(w.id);
          this.refreshCustomizePreview3d(true);
          this.renderCustomizePanel();
        });
        grid.appendChild(btn);
      }
      sec.append(lbl, grid);

      // Quick Equip / Evo Upgrade bar for the currently selected preview gun
      const selW = getWeaponById(curPreviewWeap);
      const selOwned = ownedWeapons.includes(selW.id);
      const selEvo = Boolean(selW.isEvo || selW.rarity === 'Evo');
      const bar = document.createElement('div');
      bar.style.cssText =
        'margin-top:8px;padding:8px 10px;border-radius:10px;background:#131d38;border:2px solid var(--cyan);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap';
      const selEvoLv = selEvo ? getEvoGunLevel(save, selW.id) : 1;
      const selEvoStats = selEvo ? getEvoGunStats(selW, selEvoLv) : null;
      const info = document.createElement('div');
      info.style.cssText = 'font-size:11px;color:#dbeafe';
      info.innerHTML = selEvo
        ? `<strong style="color:var(--cyan)">${selW.name.toUpperCase()} · EVO LV.${selEvoLv}/${MAX_EVO_LEVEL} (${selEvoStats!.tierLabel})</strong><br>DMG ${selEvoStats!.effectiveDamage} · Reload ${selEvoStats!.effectiveReloadTime}s · ${selEvoStats!.fxSummary} · Cores: <b style="color:var(--yellow)">${save.evoCores ?? 0} ⚛️</b>`
        : `<strong style="color:#fff">${selW.name.toUpperCase()} (${(selW.rarity ?? 'Common').toUpperCase()})</strong><br>${selW.desc}`;
      const actRow = document.createElement('div');
      actRow.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap';
      if (selOwned && equippedWeaponId !== selW.id) {
        const eqBtn = document.createElement('button');
        eqBtn.type = 'button';
        eqBtn.className = 'comic-btn small lime';
        eqBtn.textContent = '✓ EQUIP GUN';
        eqBtn.addEventListener('click', () => {
          save.equippedWeapon = selW.id;
          this.audio.play('ui');
          this.saveNow();
          this.engine.refreshLoadout();
          this.refreshCustomizePreview3d(true);
          this.renderCustomizePanel();
        });
        actRow.appendChild(eqBtn);
      }
      if (selEvo && selOwned) {
        const nextCost = getEvoUpgradeCost(selEvoLv);
        const upgBtn = document.createElement('button');
        upgBtn.type = 'button';
        upgBtn.className = `comic-btn small ${nextCost === null ? 'lime' : 'yellow'}`;
        if (nextCost === null) {
          upgBtn.textContent = '🌟 MAX APEX EVO (LV.7)';
          upgBtn.disabled = true;
        } else {
          upgBtn.textContent = `⚡ UPGRADE LV.${selEvoLv + 1} (${nextCost} ⚛️)`;
          upgBtn.disabled = (save.evoCores ?? 0) < nextCost;
          upgBtn.addEventListener('click', () => {
            if ((save.evoCores ?? 0) < nextCost) return;
            save.evoCores = (save.evoCores ?? 0) - nextCost;
            if (!save.evoGunLevels) save.evoGunLevels = {};
            save.evoGunLevels[selW.id] = selEvoLv + 1;
            this.audio.play(selEvoLv + 1 >= MAX_EVO_LEVEL ? 'jackpot' : 'rank_up');
            this.saveNow();
            this.engine.refreshLoadout();
            this.refreshCustomizePreview3d(true);
            this.renderCustomizePanel();
          });
        }
        actRow.appendChild(upgBtn);
      }
      bar.append(info, actRow);
      sec.appendChild(bar);
      body.appendChild(sec);
    }

    // 2. INLINE EVO SKIN UPGRADE CARD (when wearing an owned Evo Character Skin)
    if (activeSkin.rarity === 'Evo' || activeSkin.specialFx === 'evo') {
      const skinLv = getEvoSkinLevel(save, activeSkin.id);
      const skinInfo = getEvoSkinTierSummary(skinLv);
      const nextSkinCost = getEvoUpgradeCost(skinLv);
      const evoSkinSec = document.createElement('div');
      evoSkinSec.className = 'custom-section';
      evoSkinSec.innerHTML = `<div class="custom-label">✨ EVO SUIT AURA UPGRADE (${activeSkin.name.toUpperCase()} · LV.${skinLv}/${MAX_EVO_LEVEL})</div>`;
      const row = document.createElement('div');
      row.style.cssText =
        'padding:8px 10px;border-radius:10px;background:#1a153a;border:2px solid #ff3b9a;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap';
      const txt = document.createElement('div');
      txt.style.cssText = 'font-size:11px;color:#f5d0fe';
      txt.innerHTML = `<strong>${skinInfo.tierLabel}</strong> — ${skinInfo.fxSummary} · Evo Cores: <b style="color:var(--yellow)">${save.evoCores ?? 0} ⚛️</b>`;
      const upgBtn = document.createElement('button');
      upgBtn.type = 'button';
      upgBtn.className = `comic-btn small ${nextSkinCost === null ? 'lime' : 'yellow'}`;
      if (nextSkinCost === null) {
        upgBtn.textContent = '🌟 MAX APEX AURA (LV.7)';
        upgBtn.disabled = true;
      } else {
        upgBtn.textContent = `⚡ UPGRADE AURA LV.${skinLv + 1} (${nextSkinCost} ⚛️)`;
        upgBtn.disabled = (save.evoCores ?? 0) < nextSkinCost;
        upgBtn.addEventListener('click', () => {
          if ((save.evoCores ?? 0) < nextSkinCost) return;
          save.evoCores = (save.evoCores ?? 0) - nextSkinCost;
          if (!save.evoSkinLevels) save.evoSkinLevels = {};
          save.evoSkinLevels[activeSkin.id] = skinLv + 1;
          this.audio.play(skinLv + 1 >= MAX_EVO_LEVEL ? 'jackpot' : 'rank_up');
          this.saveNow();
          this.engine.refreshLoadout();
          this.refreshCustomizePreview3d(false);
          this.renderCustomizePanel();
        });
      }
      row.append(txt, upgBtn);
      evoSkinSec.appendChild(row);
      body.appendChild(evoSkinSec);
    }

    // 3. EQUIPPED WEAPON SKIN (Gun-specific Evo/Apex skins clearly labeled & bound to their designated gun!)
    const sortedWeaponSkins = [...WEAPON_SKINS].sort((a, b) => getItemRarityRank(b.rarity) - getItemRarityRank(a.rarity));
    addVisualCards<string>(
      `EQUIPPED WEAPON SKIN (PREVIEWING: ${getWeaponById(curPreviewWeap).shortName})`,
      sortedWeaponSkins.map((ws) => {
        const ownedSkin = save.unlockedWeaponSkins.includes(ws.id);
        const boundGun = ws.weaponId ? getWeaponById(ws.weaponId) : null;
        const wrongGun = Boolean(ws.weaponId && ws.weaponId !== curPreviewWeap);
        const thumbGunId = ws.weaponId ?? curPreviewWeap;
        return {
          val: ws.id,
          label: boundGun ? `${ws.name.toUpperCase()} (${boundGun.shortName})` : ws.name.toUpperCase(),
          thumbHtml: renderWeaponSvg(thumbGunId, ws, ws.animated === 'evo'),
          locked: !ownedSkin || wrongGun,
          lockTag: !ownedSkin
            ? ws.battlePassOnly
              ? 'BATTLE PASS'
              : ws.rarity === 'Evo' || ws.rarity === 'Godly'
                ? `📦 CRATE · ${boundGun ? boundGun.shortName : ws.rarity.toUpperCase()}`
                : `SHOP · ${ws.price}`
            : boundGun
              ? `FOR ${boundGun.shortName} ONLY`
              : undefined,
        };
      }),
      save.equippedWeaponSkin,
      (v) => {
        const pickedWs = getWeaponSkinById(v);
        if (pickedWs.weaponId && pickedWs.weaponId !== this.engine.getPreviewWeapon()) return;
        save.equippedWeaponSkin = v;
      },
    );

    // 4. ALL MELEE WEAPONS (Sorted Evo -> Common, showing crate-exclusive Evo/Godly blades clearly!)
    const ownedMelee = save.unlockedMeleeWeapons ?? ['tactical_knife'];
    const eqMelee = save.equippedMeleeWeapon ?? 'tactical_knife';
    const activeMeleeSkin = getMeleeSkinById(save.equippedMeleeSkin ?? 'steel_edge');
    const sortedMelee = [...MELEE_WEAPONS].sort((a, b) => getItemRarityRank(b.rarity) - getItemRarityRank(a.rarity));
    addVisualCards<string>(
      '⚔️ MELEE ARMORY (EVO → COMMON · CRATE BLADES SHOWN)',
      sortedMelee.map((m) => {
        const isOwned = ownedMelee.includes(m.id);
        return {
          val: m.id,
          label: m.name.toUpperCase(),
          thumbHtml: renderMeleeSvg(m.color, activeMeleeSkin.hiltColor, m.glowColor, m.rarity === 'Evo'),
          locked: !isOwned,
          lockTag: m.crateOnly ? `📦 ${m.rarity.toUpperCase()} CRATE` : '🔒 LOCKED',
        };
      }),
      eqMelee,
      (v) => {
        save.equippedMeleeWeapon = v;
      },
    );

    // 5. WEAPON CHARMS (Visibly hangs from weapon rail in Lobby, Customize & FPS!)
    const ownedCharms = save.unlockedCharms ?? ['none'];
    addVisualCards<string>(
      '🔮 WEAPON CHARMS (SWAYS ON GUN)',
      WEAPON_CHARMS.map((ch) => {
        const hex = `#${ch.color.toString(16).padStart(6, '0')}`;
        const thumbHtml = `<svg width="46" height="46" viewBox="0 0 64 64"><circle cx="32" cy="14" r="5" fill="none" stroke="#cbd5e1" stroke-width="3"/><line x1="32" y1="19" x2="32" y2="27" stroke="#e2e8f0" stroke-width="2.5"/><polygon points="32,26 48,40 32,56 16,40" fill="${hex}" stroke="#0f121d" stroke-width="3" stroke-linejoin="round"/></svg>`;
        return {
          val: ch.id,
          label: ch.name.toUpperCase(),
          thumbHtml,
          locked: !ownedCharms.includes(ch.id),
          lockTag: ch.gemPrice ? `💎 ${ch.gemPrice}` : `SHOP · ${ch.price}`,
        };
      }),
      save.equippedCharm ?? 'none',
      (v) => {
        save.equippedCharm = v;
      },
    );

    addSwatches('TOP / JACKET COLOR', CUSTOM_COLOR_SWATCHES, c.topColor, (col) => { c.topColor = col; });
    addSwatches('PANTS / LOWER COLOR', CUSTOM_COLOR_SWATCHES, c.bottomColor, (col) => { c.bottomColor = col; });
    addSwatches('ACCENT / GLOW TRIM', CUSTOM_COLOR_SWATCHES, c.accentColor, (col) => { c.accentColor = col; });
    addSwatches('HAIR COLOR', HAIR_COLOR_SWATCHES, c.hairColor, (col) => { c.hairColor = col; });
    addSwatches('SKIN TONE', SKIN_TONE_SWATCHES, c.skinTone, (col) => { c.skinTone = col; });
  }

  // =========================================================
  // ACCOUNT SETTINGS, USERNAME LIMIT, PIN RESET & RECOVERY CODE
  // =========================================================
  private refreshVerifyChallenge(): void {
    const a = 2 + Math.floor(Math.random() * 8);
    const b = 2 + Math.floor(Math.random() * 8);
    this.verifyChallenge = { a, b, ans: a + b };
    document.getElementById('verify-challenge-label')!.textContent = `VERIFY: ${a} + ${b} = ?`;
    (document.getElementById('input-verify-answer') as HTMLInputElement).value = '';
  }

  private setAuthMessage(kind: 'clear' | 'error' | 'success', msg = ''): void {
    const errEl = document.getElementById('auth-error')!;
    const okEl = document.getElementById('auth-success')!;
    errEl.classList.remove('active');
    okEl.classList.remove('active');
    if (kind === 'error') {
      errEl.textContent = msg;
      errEl.classList.add('active');
    } else if (kind === 'success') {
      okEl.textContent = msg;
      okEl.classList.add('active');
    }
  }

  private switchAuthTab(tab: AuthTab): void {
    this.authTab = tab;
    document.querySelectorAll('[data-auth-tab]').forEach((b) =>
      b.classList.toggle('active', (b as HTMLElement).dataset.authTab === tab),
    );
    document.getElementById('auth-manage-box')!.style.display = tab === 'manage' ? 'block' : 'none';
    document.getElementById('auth-signin-box')!.style.display = tab === 'signin' ? 'block' : 'none';
    document.getElementById('auth-create-box')!.style.display = tab === 'create' ? 'block' : 'none';
    this.setAuthMessage('clear');
    if (tab === 'create') this.refreshVerifyChallenge();
    if (tab === 'manage') this.renderAccountManageBox();
  }

  private openProfileModal(): void {
    this.titleScreen.classList.remove('active');
    this.profileScreen.classList.add('active');
    this.engine.setModalOpen(true);
    this.setAuthMessage('clear');
    this.refreshVerifyChallenge();
    (document.getElementById('input-signin-nick') as HTMLInputElement).value = this.getSave().nickname;
    (document.getElementById('input-signin-pin') as HTMLInputElement).value = '';
    this.renderProfileCombatSummary();
    this.switchAuthTab(this.authTab);
    this.renderProfileList();
  }

  private renderProfileCombatSummary(): void {
    const box = document.getElementById('profile-combat-summary');
    if (!box) return;
    const save = this.getSave();
    syncLevelMilestoneBadges(save);
    const lvlInfo = getPlayerLevelInfo(save.xp ?? 0);
    const rankLabel = getRankLabel(save.mmr);
    const rankProg = getRankProgress(save.mmr);
    const matches = Math.max(0, save.matches ?? 0);
    const wins = Math.max(0, save.wins ?? 0);
    const winRatio = matches > 0 ? ((wins / matches) * 100).toFixed(1) : '0.0';
    const kills = Math.max(0, save.totalElims ?? 0);
    const career = save.careerStats ?? DEFAULT_CAREER_STATS;
    const accPct =
      career.totalShotsFired > 0
        ? Math.min(100, Math.round((career.totalShotsHit / career.totalShotsFired) * 100))
        : 0;
    const eqWeapon = getWeaponById(save.equippedWeapon ?? 'rifle');
    const eqPet = getPetById(save.equippedPet);
    const earnedLvlBadges = LEVEL_MILESTONES.filter((m) => lvlInfo.level >= m.level)
      .map((m) => {
        const b = getBadgeById(m.badgeId);
        return `<span class="lobby-badge-chip" title="${b.name} — ${b.desc}"><span class="lobby-badge-ico">${renderBadgeSvg(b)}</span><span>LV.${m.level}</span></span>`;
      })
      .join('');

    box.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
        <div style="display:flex;align-items:center;gap:10px">
          <div style="width:54px;height:54px;flex-shrink:0">${renderRankBadgeSvg(save.mmr, 54)}</div>
          <div>
            <div style="font-family:var(--font-display);font-size:24px;color:#fff;line-height:1.05">${save.nickname} <span class="tag-chip">${save.arcadeTag}</span></div>
            <div style="font-size:12px;color:var(--yellow);font-weight:800;margin-top:2px">
              ${rankLabel.toUpperCase()} · ${save.mmr} RP ${rankProg.nextLabel ? `(${rankProg.rpToNext} RP to ${rankProg.nextLabel})` : '(MAX RANK)'}
            </div>
            <div style="font-size:11px;color:#93c5fd;margin-top:2px">
              LV.${lvlInfo.level} / ${MAX_PLAYER_LEVEL} (${lvlInfo.currentXp}/${lvlInfo.nextXp} XP) · 🔫 ${eqWeapon.name} · 🐾 ${eqPet.name}
            </div>
          </div>
        </div>
      </div>
      <div class="profile-stats-grid">
        <div class="profile-stat-box"><div class="profile-stat-val">${kills}</div><div class="profile-stat-lbl">TOTAL KILLS</div></div>
        <div class="profile-stat-box"><div class="profile-stat-val" style="color:var(--lime)">${wins}</div><div class="profile-stat-lbl">TOTAL WINS</div></div>
        <div class="profile-stat-box"><div class="profile-stat-val" style="color:var(--cyan)">${winRatio}%</div><div class="profile-stat-lbl">WIN RATIO</div></div>
        <div class="profile-stat-box"><div class="profile-stat-val" style="color:#f472b6">${matches}</div><div class="profile-stat-lbl">MATCHES</div></div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;font-size:11px;color:#cfe6ff">
        <span>🔥 Best Streak: <b>${career.bestKillStreak}</b></span>
        <span>🎯 Accuracy: <b>${accPct}%</b></span>
        <span>🏅 Level Badges: <b>${LEVEL_MILESTONES.filter((m) => lvlInfo.level >= m.level).length}/${LEVEL_MILESTONES.length}</b></span>
      </div>
      ${earnedLvlBadges ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${earnedLvlBadges}</div>` : '<div style="font-size:11px;color:#8fa3cf;margin-top:6px">Reach Level 10, 25, 50, 100... up to Level 500 to unlock Milestone Badges!</div>'}
    `;
  }

  private renderAccountManageBox(): void {
    const save = this.getSave();
    const { remaining, nextResetMs } = getRemainingUsernameChanges(save);
    const note = document.getElementById('username-limit-note')!;
    if (remaining > 0) {
      note.textContent = `Current: ${save.nickname} · ${remaining} / 2 username changes remaining in this 7-day window.`;
    } else {
      const hours = nextResetMs ? Math.ceil(nextResetMs / (60 * 60 * 1000)) : 24;
      note.textContent = `Current: ${save.nickname} · 0 / 2 remaining. Next rename unlocks in ~${hours}h.`;
    }
    document.getElementById('account-recovery-code')!.textContent = save.recoveryCode;
    const dsEl = document.getElementById('datasaver-status-line');
    if (dsEl) {
      const ac = getAntiCheatStatus();
      const botsCount = getBotProfiles().length;
      const statusText = ac.tamperDetected
        ? `⚠️ TAMPER BLOCKED (${ac.tamperReason ?? 'checksum mismatch'})`
        : `✅ INTEGRITY VERIFIED (${ac.runtimeChecksPassed} checks)`;
      dsEl.textContent = `${statusText} · PIN: Salted Hash (No Plaintext) · ${botsCount} Bot Profiles Persisted`;
    }
  }

  private async handleRenameSubmit(): Promise<void> {
    const input = document.getElementById('input-rename-nick') as HTMLInputElement;
    const res = await changeArcadeUsername(this.getSave(), input.value);
    if (!res.ok) {
      this.setAuthMessage('error', res.error);
      return;
    }
    this.audio.play('rank_up');
    this.setSave(res.save);
    input.value = '';
    this.engine.refreshLoadout();
    this.refreshLobbyMeta();
    this.renderAccountManageBox();
    this.renderProfileList();
    this.setAuthMessage('success', `Username changed to ${res.save.nickname}! (${res.remaining} / 2 weekly changes left)`);
  }

  private async handleChangePinSubmit(): Promise<void> {
    const curIn = document.getElementById('input-cur-pin') as HTMLInputElement;
    const newIn = document.getElementById('input-new-pin') as HTMLInputElement;
    const res = await changeAccountPin(this.getSave(), curIn.value, newIn.value);
    if (!res.ok) {
      this.setAuthMessage('error', res.error);
      return;
    }
    this.audio.play('heal');
    this.setSave(res.save);
    curIn.value = '';
    newIn.value = '';
    this.renderProfileList();
    this.setAuthMessage('success', 'Account 4-digit PIN updated successfully!');
  }

  private async handleRecoveryResetSubmit(): Promise<void> {
    const nickIn = document.getElementById('input-rec-nick') as HTMLInputElement;
    const codeIn = document.getElementById('input-rec-code') as HTMLInputElement;
    const pinIn = document.getElementById('input-rec-newpin') as HTMLInputElement;
    const res = await resetPinWithRecoveryCode(nickIn.value, codeIn.value, pinIn.value);
    if (!res.ok) {
      this.setAuthMessage('error', res.error);
      return;
    }
    this.audio.play('rank_up');
    this.setSave(res.save);
    nickIn.value = '';
    codeIn.value = '';
    pinIn.value = '';
    this.engine.refreshLoadout();
    this.refreshLobbyMeta();
    this.renderProfileList();
    this.setAuthMessage('success', `PIN reset for ${res.save.nickname}! You are now signed in.`);
  }

  private async handleSignInSubmit(): Promise<void> {
    const nick = (document.getElementById('input-signin-nick') as HTMLInputElement).value;
    const pin = (document.getElementById('input-signin-pin') as HTMLInputElement).value;
    const res = await signInArcadeAccount(nick, pin);
    if (!res.ok) {
      this.setAuthMessage('error', res.error);
      return;
    }
    if (isPlayerKickedForSession(res.save.nickname)) {
      this.setAuthMessage('error', '⛔ Kicked by Owner — Blocked for this session!');
      return;
    }
    try {
      this.audio.play('heal');
    } catch {
      // ignore audio error
    }
    this.setSave(res.save);
    this.saveNow();
    this.engine.refreshLoadout();
    this.refreshLobbyMeta();
    this.refreshCloudStatusUi();
    this.setAuthMessage('success', `Signed in as ${res.save.nickname}!`);
    this.renderProfileList();
  }

  private async handleCreateAccountSubmit(): Promise<void> {
    const nick = (document.getElementById('input-create-nick') as HTMLInputElement).value;
    const pin = (document.getElementById('input-create-pin') as HTMLInputElement).value;
    const ansRaw = (document.getElementById('input-verify-answer') as HTMLInputElement).value.trim();
    const ans = Number.parseInt(ansRaw, 10);

    if (!Number.isFinite(ans) || ans !== this.verifyChallenge.ans) {
      this.setAuthMessage('error', `Verification failed! Solve ${this.verifyChallenge.a} + ${this.verifyChallenge.b} correctly.`);
      this.refreshVerifyChallenge();
      return;
    }

    const res = await createArcadeAccount(nick, pin, this.selectedCreateGender);
    if (!res.ok) {
      this.setAuthMessage('error', res.error);
      this.refreshVerifyChallenge();
      return;
    }

    try {
      this.audio.play('rank_up');
    } catch {
      // ignore audio error
    }
    this.setSave(res.save);
    this.saveNow();
    this.engine.refreshLoadout();
    this.refreshLobbyMeta();
    this.refreshCloudStatusUi();
    this.setAuthMessage(
      'success',
      `Account "${res.save.nickname}" created! Save your Recovery Code: ${res.save.recoveryCode}`,
    );
    (document.getElementById('input-create-nick') as HTMLInputElement).value = '';
    (document.getElementById('input-create-pin') as HTMLInputElement).value = '';
    this.refreshVerifyChallenge();
    this.renderProfileList();
  }

  private renderProfileList(): void {
    const list = document.getElementById('profile-list')!;
    const active = this.getSave().nickname;
    const profiles = listSavedProfiles();
    list.innerHTML = '';

    for (const p of profiles) {
      const row = document.createElement('div');
      row.className = 'list-row';
      const isCurrent = p.nickname === active;
      row.innerHTML = `
        <div>
          <strong style="font-family:var(--font-display);font-size:19px;color:${isCurrent ? 'var(--lime)' : 'var(--cream)'}">${p.nickname}</strong>
          <span class="tag-chip">${p.arcadeTag}</span>
          <span class="tag-chip" style="color:var(--cyan)">${p.hasPin ? '🔒 PIN SET' : 'DEFAULT PIN 0000'}</span>
          ${p.isAdmin ? '<span class="tag-chip" style="color:var(--purple)">🛡️ ADMIN</span>' : ''}
          <div style="font-size:12px;color:#b8c8ee;margin-top:2px">${getRankLabel(p.mmr)} (${p.mmr} RP) · ${p.totalElims} Kills · ${p.wins} Wins · ${p.coins} Coins</div>
        </div>
      `;

      const right = document.createElement('div');
      right.style.cssText = 'display:flex;align-items:center;gap:6px';
      if (!isCurrent) {
        const pinIn = document.createElement('input');
        pinIn.type = 'text';
        pinIn.inputMode = 'numeric';
        pinIn.maxLength = 4;
        pinIn.placeholder = 'PIN';
        pinIn.className = 'comic-input';
        pinIn.style.cssText = 'width:70px;padding:4px 6px;text-align:center;font-size:12px';

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'comic-btn small cyan';
        btn.textContent = 'SWITCH';
        btn.addEventListener('click', async () => {
          btn.disabled = true;
          try {
            const res = await signInArcadeAccount(p.nickname, pinIn.value);
            if (!res.ok) {
              this.setAuthMessage('error', res.error);
              return;
            }
            try {
              this.audio.play('ui');
            } catch {
              // ignore
            }
            this.setSave(res.save);
            this.saveNow();
            this.engine.refreshLoadout();
            this.refreshLobbyMeta();
            this.refreshCloudStatusUi();
            this.renderAccountManageBox();
            this.setAuthMessage('success', `Switched to ${res.save.nickname}!`);
            this.renderProfileList();
          } finally {
            btn.disabled = false;
          }
        });
        right.append(pinIn, btn);
      } else {
        const badge = document.createElement('button');
        badge.type = 'button';
        badge.className = 'comic-btn small lime';
        badge.textContent = 'ACTIVE';
        badge.disabled = true;
        right.appendChild(badge);
      }
      row.appendChild(right);
      list.appendChild(row);
    }
  }

  // =========================================================
  // OWNER & APPOINTED ADMIN CONSOLE
  // =========================================================
  private hasAdminAccess(): boolean {
    return this.ownerUnlocked || isAppointedAdmin(this.getSave().nickname);
  }

  private openAdminModal(returnTo: 'title' | 'pause' | 'playing'): void {
    this.adminReturnTarget = returnTo;
    this.titleScreen.classList.remove('active');
    this.adminScreen.classList.add('active');
    this.engine.setModalOpen(true);
    document.getElementById('owner-pin-msg')!.textContent = '';

    const lockBox = document.getElementById('admin-lock-box')!;
    const ctrlBox = document.getElementById('admin-controls-box')!;
    const titleEl = document.getElementById('admin-modal-title')!;
    titleEl.textContent = this.ownerUnlocked
      ? '🔑 OWNER MASTER CONSOLE'
      : isAppointedAdmin(this.getSave().nickname)
        ? '🛡️ APPOINTED ADMIN CONSOLE'
        : '🔑 OWNER & ADMIN CONSOLE';

    if (this.hasAdminAccess()) {
      lockBox.style.display = 'none';
      ctrlBox.style.display = 'block';
      this.renderAdminControls();
    } else {
      lockBox.style.display = 'block';
      ctrlBox.style.display = 'none';
      (document.getElementById('input-owner-pin') as HTMLInputElement).value = '';
    }
  }

  private closeAdminModal(): void {
    this.adminScreen.classList.remove('active');
    this.engine.setModalOpen(false);
    if (this.adminReturnTarget === 'title') {
      this.titleScreen.classList.add('active');
    } else if (this.adminReturnTarget === 'pause') {
      this.pauseScreen.classList.add('active');
    } else {
      this.engine.resume();
    }
  }

  private handleOwnerUnlock(): void {
    const val = (document.getElementById('input-owner-pin') as HTMLInputElement).value.trim();
    const msg = document.getElementById('owner-pin-msg')!;
    if (val === OWNER_PIN) {
      this.ownerUnlocked = true;
      this.audio.play('rank_up');
      document.getElementById('admin-lock-box')!.style.display = 'none';
      document.getElementById('admin-controls-box')!.style.display = 'block';
      document.getElementById('admin-modal-title')!.textContent = '🔑 OWNER MASTER CONSOLE';
      this.refreshLobbyMeta();
      this.renderAdminControls();
    } else {
      msg.textContent = 'Invalid Owner PIN! Access denied.';
    }
  }

  private getAdminGrantItemsForCategory(cat: AdminGrantItemType): Array<{ id: string; label: string }> {
    if (cat === 'weapon') {
      return [...WEAPONS]
        .sort((a, b) => getItemRarityRank(b.rarity) - getItemRarityRank(a.rarity))
        .map((w) => ({ id: w.id, label: `[${(w.rarity ?? 'Common').toUpperCase()}] ${w.name}` }));
    }
    if (cat === 'meleeWeapon') {
      return [...MELEE_WEAPONS]
        .sort((a, b) => getItemRarityRank(b.rarity) - getItemRarityRank(a.rarity))
        .map((m) => ({ id: m.id, label: `[${m.rarity.toUpperCase()}] ${m.name} (${m.damage} DMG)` }));
    }
    if (cat === 'meleeSkin') {
      return [...MELEE_SKINS]
        .sort((a, b) => getItemRarityRank(b.rarity) - getItemRarityRank(a.rarity))
        .map((ms) => ({ id: ms.id, label: `[${ms.rarity.toUpperCase()}] ${ms.name}` }));
    }
    if (cat === 'weaponSkin') {
      return [...WEAPON_SKINS]
        .sort((a, b) => getItemRarityRank(b.rarity) - getItemRarityRank(a.rarity))
        .map((ws) => ({
          id: ws.id,
          label: `[${ws.adminKillOnly ? 'ADMIN-KILL' : (ws.rarity ?? 'Common').toUpperCase()}] ${ws.name}`,
        }));
    }
    if (cat === 'skin') {
      return [...SKINS]
        .sort((a, b) => getItemRarityRank(b.rarity) - getItemRarityRank(a.rarity))
        .map((s) => ({
          id: s.id,
          label: `[${s.adminKillOnly ? 'ADMIN-KILL' : s.tournamentOnly ? 'TOURNEY' : (s.rarity ?? 'Common').toUpperCase()}] ${s.name}`,
        }));
    }
    if (cat === 'pet') {
      const petScore = (p: PetDef) =>
        (p.ownerKillOnly ? 100 : p.id.startsWith('evo_') ? 90 : 0) + getItemRarityRank(p.rarity);
      return [...PETS]
        .sort((a, b) => petScore(b) - petScore(a))
        .map((p) => ({
          id: p.id,
          label: `[${p.ownerKillOnly ? 'OWNER-KILL' : p.id.startsWith('evo_') ? 'EVO PET' : p.rarity.toUpperCase()}] ${p.name} — ${p.element}`,
        }));
    }
    if (cat === 'petSkin') {
      return [...PET_SKINS]
        .sort((a, b) => Number(b.id.startsWith('evo_') || Boolean(b.adminKillOnly)) - Number(a.id.startsWith('evo_') || Boolean(a.adminKillOnly)))
        .map((ps) => ({
          id: ps.id,
          label: `[${ps.adminKillOnly ? 'ADMIN-KILL' : ps.id.startsWith('evo_') ? 'EVO' : ps.style.toUpperCase()}] ${ps.name}`,
        }));
    }
    if (cat === 'crate') {
      return [...CRATES].reverse().map((c) => ({
        id: c.id,
        label: `📦 ${c.name} (${Object.entries(c.odds).map(([r, v]) => `${r} ${v}%`).join(', ')})`,
      }));
    }
    return [...EGG_TIERS].reverse().map((e) => ({
      id: e.id,
      label: `🥚 ${e.name} (Mythic ${e.odds.Mythic}%)`,
    }));
  }

  private renderAdminControls(): void {
    const grid = document.getElementById('admin-grid')!;
    grid.innerHTML = '';
    const save = this.getSave();
    const godOn = this.engine.isGodMode();
    const aimbotOn = this.engine.isAimbotEnabled();
    const espOn = this.engine.isEspEnabled();
    const zSpeed = this.engine.getZoneSpeedMultiplier();

    const makeCard = (title: string, desc: string, buttons: Array<{ label: string; cls: string; onClick: () => void }>) => {
      const card = document.createElement('div');
      card.className = 'admin-card';
      card.innerHTML = `
        <div class="item-name" style="font-size:17px">${title}</div>
        <div class="item-desc">${desc}</div>
      `;
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap';
      for (const b of buttons) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `comic-btn small ${b.cls}`;
        btn.textContent = b.label;
        btn.addEventListener('click', () => {
          this.audio.play('ui');
          b.onClick();
          this.renderAdminControls();
        });
        row.appendChild(btn);
      }
      card.appendChild(row);
      grid.appendChild(card);
    };

    // 1. Aimbot & ESP Combat Commands
    makeCard(
      '🎯 AIMBOT & 👁️ ESP COMMANDS',
      `Aimbot: ${aimbotOn ? 'AUTO-LOCK ON' : 'OFF'} · ESP Wallhack: ${espOn ? 'VISIBLE THROUGH WALLS' : 'OFF'}`,
      [
        {
          label: aimbotOn ? 'AIMBOT: ON' : 'AIMBOT: OFF',
          cls: aimbotOn ? 'magenta' : 'dark',
          onClick: () => this.engine.setAimbotEnabled(!aimbotOn),
        },
        {
          label: espOn ? 'ESP: ON' : 'ESP: OFF',
          cls: espOn ? 'cyan' : 'dark',
          onClick: () => this.engine.setEspEnabled(!espOn),
        },
      ],
    );

    // 2. Owner-Only: Appoint / Remove Admins
    if (this.ownerUnlocked) {
      const adminCard = document.createElement('div');
      adminCard.className = 'admin-card';
      const admins = getAppointedAdmins();
      adminCard.innerHTML = `
        <div class="item-name" style="font-size:17px">🛡️ APPOINT / REMOVE ADMINS</div>
        <div class="item-desc">Owner-only: Grant Admin Console access to an arcade nickname.</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <input id="input-appoint-admin" class="comic-input" style="flex:1;min-width:110px;padding:5px 8px;font-size:12px" maxlength="14" placeholder="NICKNAME" />
          <button id="btn-appoint-admin" class="comic-btn small lime" type="button">APPOINT</button>
        </div>
        <div id="appointed-admins-list" style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px"></div>
      `;
      adminCard.querySelector('#btn-appoint-admin')!.addEventListener('click', async () => {
        const inp = adminCard.querySelector('#input-appoint-admin') as HTMLInputElement;
        const res = await appointAdmin(inp.value);
        if (res.ok) {
          this.audio.play('heal');
          inp.value = '';
          this.refreshLobbyMeta();
          this.renderAdminControls();
        }
      });
      const listEl = adminCard.querySelector('#appointed-admins-list')!;
      if (admins.length === 0) {
        listEl.innerHTML = '<span style="font-size:11px;color:#8fa3cf">No appointed admins yet.</span>';
      } else {
        for (const adm of admins) {
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'comic-btn small dark';
          chip.textContent = `${adm} ✕`;
          chip.title = `Remove ${adm} from Admins`;
          chip.addEventListener('click', async () => {
            if (isPermanentOwner(adm)) {
              this.audio.play('ui', -0.2);
              this.showBroadcastBanner('god', '🛡️ OWNER PROTECTED', 'Cannot demote or remove the permanent Owner.');
              const msgEl = document.getElementById('admin-prof-msg');
              if (msgEl) {
                msgEl.style.color = '#ff8093';
                msgEl.textContent = '🛡️ Cannot demote or remove the permanent Owner.';
              }
              return;
            }
            const res = await removeAdmin(adm);
            if (!res.ok) {
              this.audio.play('ui', -0.2);
              this.showBroadcastBanner('god', '🛡️ OWNER PROTECTED', res.error ?? 'Cannot demote or remove the permanent Owner.');
              return;
            }
            this.audio.play('ui');
            this.refreshLobbyMeta();
            this.renderAdminControls();
          });
          listEl.appendChild(chip);
        }
      }
      grid.appendChild(adminCard);

      // 2b. Owner-Only: Drop Special Exclusive Bounty Command
      const dropSpecialOn = this.engine.isDropSpecialEnabled();
      makeCard(
        '🎁 DROP SPECIAL (OWNER BOUNTY)',
        dropSpecialOn
          ? 'ACTIVE: Only the player/bot who eliminates YOU receives Admin Slayer + 250 Coins + 50 RP!'
          : 'INACTIVE: Activate to mark yourself with a Drop Special bounty (killer-only reward).',
        [
          {
            label: dropSpecialOn ? '🎁 DROP SPECIAL: ON' : '🎁 ACTIVATE DROP SPECIAL',
            cls: dropSpecialOn ? 'magenta' : 'yellow',
            onClick: () => this.engine.setDropSpecial(!dropSpecialOn),
          },
        ],
      );
    }

    // 2c. Peak Update Owner Item, Pack, Crate & Egg Giver (Give to Self & Give to Target Player)
    const profiles = listSavedProfiles();
    if (!this.adminSelectedNick || !profiles.some((p) => p.nickname.toLowerCase() === this.adminSelectedNick.toLowerCase())) {
      this.adminSelectedNick =
        profiles.find((p) => p.nickname.toLowerCase() === save.nickname.toLowerCase())?.nickname ??
        profiles[0]?.nickname ??
        save.nickname;
    }
    const peakTargetProf = getProfileSaveAdmin(this.adminSelectedNick) ?? save;

    const giverCard = document.createElement('div');
    giverCard.className = 'admin-card';
    giverCard.style.gridColumn = '1 / -1';
    giverCard.style.borderColor = '#24e5ff';
    giverCard.innerHTML = `
      <div class="custom-label" style="margin-bottom:0;color:var(--cyan)">🎁 PEAK UPDATE OWNER GIVER — GIVE TO SELF OR TARGET PLAYER</div>
      <div style="font-size:11px;color:#cfe6ff">Grant yourself (<b style="color:var(--yellow)">${save.nickname}</b>) or any target player any Gun (incl. Godly &amp; EVO), Melee Weapon/Skin, Gun/Suit Skin, Pet (incl. EVO &amp; Owner-Slayer), Pet Skin, Crate, or Egg. Saves immediately!</div>

      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
        <span style="font-size:11px;font-weight:700;color:var(--yellow)">TARGET PLAYER:</span>
        <select id="peak-target-select" class="server-select" style="min-width:190px">
          ${profiles
            .map(
              (p) =>
                `<option value="${p.nickname}"${p.nickname.toLowerCase() === this.adminSelectedNick.toLowerCase() ? ' selected' : ''}>${p.nickname}${p.nickname.toLowerCase() === save.nickname.toLowerCase() ? ' (YOU)' : ''} · Lv.${p.level ?? 1}</option>`,
            )
            .join('')}
        </select>
        <input id="peak-target-input" class="comic-input" style="width:165px;font-size:12px;padding:5px 8px" maxlength="14" placeholder="TYPE PLAYER NICK" />
      </div>

      <div class="admin-stat-pills" style="font-size:10px">
        <span style="color:var(--yellow)">🔫 Guns: ${peakTargetProf.unlockedWeapons?.length ?? 1}/${WEAPONS.length}</span>
        <span style="color:var(--magenta)">⚔️ Melee: ${peakTargetProf.unlockedMeleeWeapons?.length ?? 1}/${MELEE_WEAPONS.length}</span>
        <span style="color:#f472b6">🗡️ M-Skins: ${peakTargetProf.unlockedMeleeSkins?.length ?? 1}/${MELEE_SKINS.length}</span>
        <span style="color:var(--cyan)">🎨 G-Skins: ${peakTargetProf.unlockedWeaponSkins?.length ?? 1}/${WEAPON_SKINS.length}</span>
        <span style="color:var(--lime)">🦸 Suits: ${peakTargetProf.unlockedSkins?.length ?? 1}/${SKINS.length}</span>
        <span style="color:#fbbf24">🐾 Pets: ${peakTargetProf.unlockedPets?.length ?? 1}/${PETS.length}</span>
        <span style="color:#c084fc">✨ P-Skins: ${peakTargetProf.unlockedPetSkins?.length ?? 1}/${PET_SKINS.length}</span>
      </div>

      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;background:#11182d;border:2px solid var(--ink);border-radius:9px;padding:7px 9px">
        <span style="font-size:11px;font-weight:700;color:var(--yellow)">QUICK PACK:</span>
        <select id="peak-pack-select" class="server-select" style="flex:1;min-width:220px">
          <option value="all_peak_items"${this.adminGrantPack === 'all_peak_items' ? ' selected' : ''}>🔥 ALL PEAK ITEMS (Unlock Everything)</option>
          <option value="all_weapons"${this.adminGrantPack === 'all_weapons' ? ' selected' : ''}>🔫 ALL 59+ GUNS (Godly &amp; EVO)</option>
          <option value="all_melee"${this.adminGrantPack === 'all_melee' ? ' selected' : ''}>⚔️ ALL 60+ MELEE &amp; MELEE SKINS</option>
          <option value="all_gun_skins"${this.adminGrantPack === 'all_gun_skins' ? ' selected' : ''}>🎨 ALL GUN SKINS (Godly &amp; EVO)</option>
          <option value="all_char_skins"${this.adminGrantPack === 'all_char_skins' ? ' selected' : ''}>🦸 ALL SUITS &amp; AURAS (Godly &amp; EVO)</option>
          <option value="all_pets"${this.adminGrantPack === 'all_pets' ? ' selected' : ''}>🐾 ALL PETS (EVO &amp; Slayer) + SKINS</option>
          <option value="all_evo_godly"${this.adminGrantPack === 'all_evo_godly' ? ' selected' : ''}>⚡ ALL GODLY &amp; EVO ITEMS ONLY</option>
          <option value="admin_slayer"${this.adminGrantPack === 'admin_slayer' ? ' selected' : ''}>👑 OWNER-SLAYER SET + SENTINEL PET</option>
          <option value="all_cosmetics"${this.adminGrantPack === 'all_cosmetics' ? ' selected' : ''}>🎁 ALL COSMETICS, TRAILS &amp; OUTFITS</option>
          <option value="all_abilities"${this.adminGrantPack === 'all_abilities' ? ' selected' : ''}>⚡ ALL ABILITIES (LV.5)</option>
          <option value="armor_max"${this.adminGrantPack === 'armor_max' ? ' selected' : ''}>🛡️ MAX ARMOR &amp; FORTRESS PLATES</option>
        </select>
        <button id="btn-peak-pack-self" class="comic-btn small yellow" type="button">👑 GIVE TO SELF</button>
        <button id="btn-peak-pack-player" class="comic-btn small cyan" type="button">🎁 GIVE TO PLAYER</button>
      </div>

      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;background:#11182d;border:2px solid var(--ink);border-radius:9px;padding:7px 9px">
        <span style="font-size:11px;font-weight:700;color:var(--lime)">SINGLE ITEM / CRATE / EGG:</span>
        <select id="peak-item-cat" class="server-select" style="min-width:175px">
          <option value="weapon"${this.adminGrantCategory === 'weapon' ? ' selected' : ''}>🔫 Guns (Godly &amp; EVO)</option>
          <option value="meleeWeapon"${this.adminGrantCategory === 'meleeWeapon' ? ' selected' : ''}>⚔️ Melee Weapons</option>
          <option value="meleeSkin"${this.adminGrantCategory === 'meleeSkin' ? ' selected' : ''}>🗡️ Melee Skins</option>
          <option value="weaponSkin"${this.adminGrantCategory === 'weaponSkin' ? ' selected' : ''}>🎨 Gun Skins (Godly &amp; EVO)</option>
          <option value="skin"${this.adminGrantCategory === 'skin' ? ' selected' : ''}>🦸 Character Suits &amp; Auras</option>
          <option value="pet"${this.adminGrantCategory === 'pet' ? ' selected' : ''}>🐾 Pets (EVO &amp; Owner-Slayer)</option>
          <option value="petSkin"${this.adminGrantCategory === 'petSkin' ? ' selected' : ''}>✨ Pet Skins</option>
          <option value="crate"${this.adminGrantCategory === 'crate' ? ' selected' : ''}>📦 Crates (EVO Gun / Skin / Melee)</option>
          <option value="egg"${this.adminGrantCategory === 'egg' ? ' selected' : ''}>🥚 Pet Eggs (Mythic &amp; Sanctum)</option>
        </select>
        <select id="peak-item-select" class="server-select" style="flex:1;min-width:210px"></select>
        <button id="btn-peak-item-self" class="comic-btn small lime" type="button">👑 GIVE / OPEN FOR SELF</button>
        <button id="btn-peak-item-player" class="comic-btn small magenta" type="button">🎁 GIVE / ROLL FOR PLAYER</button>
      </div>

      <div id="peak-grant-msg" style="font-size:12px;font-weight:700;color:var(--lime);min-height:16px"></div>
    `;
    grid.appendChild(giverCard);

    const peakTargetSel = giverCard.querySelector('#peak-target-select') as HTMLSelectElement;
    const peakTargetInp = giverCard.querySelector('#peak-target-input') as HTMLInputElement;
    const peakPackSel = giverCard.querySelector('#peak-pack-select') as HTMLSelectElement;
    const peakItemCatSel = giverCard.querySelector('#peak-item-cat') as HTMLSelectElement;
    const peakItemSel = giverCard.querySelector('#peak-item-select') as HTMLSelectElement;
    const peakMsgEl = giverCard.querySelector('#peak-grant-msg') as HTMLElement;

    const populatePeakItems = () => {
      const cat = peakItemCatSel.value as AdminGrantItemType;
      const items = this.getAdminGrantItemsForCategory(cat);
      peakItemSel.innerHTML = '';
      for (const it of items) {
        const opt = document.createElement('option');
        opt.value = it.id;
        opt.textContent = it.label;
        if (it.id === this.adminGrantItemId) opt.selected = true;
        peakItemSel.appendChild(opt);
      }
      if (!items.some((i) => i.id === this.adminGrantItemId)) {
        this.adminGrantItemId = items[0]?.id ?? '';
      }
    };
    populatePeakItems();

    const getPeakTargetNick = (): string => {
      const typed = peakTargetInp.value.trim();
      return typed || peakTargetSel.value || this.adminSelectedNick || save.nickname;
    };

    const applyGrantOutcome = (
      updated: SaveData | null,
      statusText: string,
      isError = false,
      bannerTitle?: string,
      bannerMsg?: string,
    ) => {
      if (updated && updated.nickname.toLowerCase() === save.nickname.toLowerCase()) {
        this.setSave(updated);
        this.engine.refreshLoadout();
        this.refreshLobbyMeta();
        if (this.shopScreen.classList.contains('active')) this.renderShopItems();
        if (this.gunsScreen?.classList.contains('active')) this.renderGunInventory();
      }
      if (updated) {
        this.adminSelectedNick = updated.nickname;
      }
      if (!isError) {
        const t = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        this.adminActionLog.unshift(`[${t}] ${statusText}`);
        if (this.adminActionLog.length > 10) this.adminActionLog.length = 10;
        if (bannerTitle && bannerMsg) {
          this.showBroadcastBanner('god', bannerTitle, bannerMsg);
        }
      }
      this.renderAdminControls();
      const refreshedPeakMsg = document.getElementById('peak-grant-msg');
      if (refreshedPeakMsg) {
        refreshedPeakMsg.style.color = isError ? '#ff8093' : 'var(--lime)';
        refreshedPeakMsg.textContent = statusText;
      }
    };

    peakTargetSel.addEventListener('change', () => {
      this.adminSelectedNick = peakTargetSel.value;
      this.renderAdminControls();
    });
    peakPackSel.addEventListener('change', () => {
      this.adminGrantPack = peakPackSel.value as AdminGrantPackCategory;
    });
    peakItemCatSel.addEventListener('change', () => {
      this.adminGrantCategory = peakItemCatSel.value as AdminGrantItemType;
      this.adminGrantItemId = '';
      populatePeakItems();
    });
    peakItemSel.addEventListener('change', () => {
      this.adminGrantItemId = peakItemSel.value;
    });

    giverCard.querySelector('#btn-peak-pack-self')!.addEventListener('click', async () => {
      const pack = peakPackSel.value as AdminGrantPackCategory;
      const res = await grantPackToPlayerAdmin(save.nickname, pack, save.nickname);
      this.audio.play(res.ok ? 'jackpot' : 'ui');
      applyGrantOutcome(
        res.save,
        res.ok ? `✅ Granted ${res.label} to SELF (${save.nickname})!` : res.error ?? 'Failed.',
        !res.ok,
        '👑 OWNER PACK UNLOCKED',
        `${res.label} granted to ${save.nickname}!`,
      );
    });

    giverCard.querySelector('#btn-peak-pack-player')!.addEventListener('click', async () => {
      const targetNick = getPeakTargetNick();
      const pack = peakPackSel.value as AdminGrantPackCategory;
      const res = await grantPackToPlayerAdmin(targetNick, pack, save.nickname);
      this.audio.play(res.ok ? 'jackpot' : 'ui');
      const msg = !res.ok
        ? res.error ?? 'Failed.'
        : res.queuedMail
          ? `✉️ Profile "${targetNick}" not local yet — queued ${res.label} in their Mailbox!`
          : `✅ Granted ${res.label} to ${targetNick}!`;
      if (!res.ok) {
        peakMsgEl.style.color = '#ff8093';
        peakMsgEl.textContent = msg;
        return;
      }
      applyGrantOutcome(res.save, msg, false, '🎁 OWNER PACK GIFTED', `${res.label} → ${targetNick}!`);
    });

    giverCard.querySelector('#btn-peak-item-self')!.addEventListener('click', async () => {
      const cat = peakItemCatSel.value as AdminGrantItemType;
      const itemId = peakItemSel.value;
      if (!itemId) return;
      if (cat === 'crate') {
        this.openCrateRoll(itemId);
        return;
      }
      if (cat === 'egg') {
        save.eggsOpened = (save.eggsOpened ?? 0) + 1;
        this.hatchPetResult(save, getEggById(itemId));
        return;
      }
      const res = await grantSingleItemAdmin(save.nickname, cat, itemId, true, save.nickname);
      this.audio.play(res.ok ? 'jackpot' : 'ui');
      applyGrantOutcome(
        res.save,
        res.ok ? `✅ Granted & equipped ${res.label} for SELF (${save.nickname})!` : res.error ?? 'Failed.',
        !res.ok,
        '✨ OWNER ITEM GRANTED',
        `${res.label} unlocked for ${save.nickname}!`,
      );
    });

    giverCard.querySelector('#btn-peak-item-player')!.addEventListener('click', async () => {
      const targetNick = getPeakTargetNick();
      const cat = peakItemCatSel.value as AdminGrantItemType;
      const itemId = peakItemSel.value;
      if (!itemId) return;
      const res = await grantSingleItemAdmin(targetNick, cat, itemId, true, save.nickname);
      this.audio.play(res.ok ? 'jackpot' : 'ui');
      const msg = !res.ok
        ? res.error ?? 'Failed.'
        : res.queuedMail
          ? `✉️ Profile "${targetNick}" not local yet — queued ${res.label} in their Mailbox!`
          : `✅ Granted ${res.label} to ${targetNick}!`;
      if (!res.ok) {
        peakMsgEl.style.color = '#ff8093';
        peakMsgEl.textContent = msg;
        return;
      }
      applyGrantOutcome(res.save, msg, false, '🎁 OWNER ITEM GIFTED', `${res.label} → ${targetNick}!`);
    });

    // 3. God Mode & Survival
    makeCard(
      'GOD MODE & SURVIVAL',
      `Current: ${godOn ? 'INVINCIBLE + 0s COOLDOWNS' : 'NORMAL'}`,
      [
        {
          label: godOn ? 'GOD MODE: ON' : 'GOD MODE: OFF',
          cls: godOn ? 'lime' : 'dark',
          onClick: () => this.engine.setGodMode(!godOn),
        },
        {
          label: 'HEAL + MAX SHIELD',
          cls: 'cyan',
          onClick: () => this.engine.healPlayerFull(),
        },
      ],
    );

    // 4. Supply Drops, Bots & Overtime
    makeCard(
      'SUPPLY DROPS, BOTS & OVERTIME',
      'Deploy orbital supply crates, inject bots, or trigger Sky Vortex Overtime.',
      [
        { label: '📦 SUPPLY DROP', cls: 'yellow', onClick: () => this.engine.spawnSupplyDropAdmin() },
        { label: '+3 BOTS', cls: 'orange', onClick: () => this.engine.spawnExtraBots(3) },
        { label: '+6 BOTS', cls: 'red', onClick: () => this.engine.spawnExtraBots(6) },
        { label: '⚡ OVERTIME', cls: 'magenta', onClick: () => this.engine.triggerOvertime() },
      ],
    );

    // 5. Energy Zone Speed
    makeCard(
      'ENERGY ZONE SPEED',
      `Current Zone Speed: ${zSpeed}x`,
      [0.5, 1, 2, 4].map((spd) => ({
        label: `${spd}x`,
        cls: zSpeed === spd ? 'cyan' : 'dark',
        onClick: () => this.engine.setZoneSpeedMultiplier(spd),
      })),
    );

    // 6. Economy & Rank
    makeCard(
      'ECONOMY, GEMS, EGGS & RANK RP',
      `Coins: ${save.coins} · Gems: ${save.gems ?? 0} · Tickets: ${save.spinTickets ?? 0} · Rank: ${getRankLabel(save.mmr)} (${save.mmr} RP)`,
      [
        {
          label: '+500 COINS',
          cls: 'yellow',
          onClick: () => {
            save.coins += 500;
            this.saveNow();
            this.refreshLobbyMeta();
          },
        },
        {
          label: '+100 GEMS',
          cls: 'cyan',
          onClick: () => {
            save.gems = (save.gems ?? 0) + 100;
            this.saveNow();
            this.refreshLobbyMeta();
          },
        },
        {
          label: '+5 SPIN TICKETS',
          cls: 'magenta',
          onClick: () => {
            save.spinTickets = (save.spinTickets ?? 0) + 5;
            this.saveNow();
            this.refreshLobbyMeta();
          },
        },
        {
          label: 'FREE MYTHIC EGG',
          cls: 'purple',
          onClick: () => {
            this.closeAdminModal();
            this.hatchPetResult(save, getEggById('mythic_prism_egg'));
          },
        },
        {
          label: '+250 RP',
          cls: 'cyan',
          onClick: () => {
            save.mmr += 250;
            this.saveNow();
            this.refreshLobbyMeta();
          },
        },
        {
          label: 'SET LEGEND RP',
          cls: 'orange',
          onClick: () => {
            save.mmr = 2250;
            this.saveNow();
            this.refreshLobbyMeta();
          },
        },
      ],
    );

    // 7. Map Switcher
    makeCard(
      'SWITCH ARENA MAP',
      `Active Map: ${getMapById(this.engine.getRoomConfig().mapId).name}`,
      MAPS.map((m) => ({
        label: m.badge,
        cls: this.engine.getRoomConfig().mapId === m.id ? 'lime' : 'dark',
        onClick: () => {
          save.selectedMap = m.id;
          this.saveNow();
          this.engine.setMap(m.id);
          this.refreshLobbyMeta();
        },
      })),
    );

    // 8. Combat Overdrive Commands (Zero Cooldowns, Infinite Rapid Fire, One-Shot Eliminations, Infinite Grenades)
    const zeroCd = this.engine.isZeroCooldowns();
    const rapidOn = this.engine.isRapidFire();
    const oneShotOn = this.engine.isOneShotKill();
    const infGrenOn = this.engine.isInfiniteGrenades();
    makeCard(
      '⚡ COMBAT OVERDRIVE COMMANDS',
      'Toggle zero ability cooldowns, infinite rapid-fire, 1-shot kills, or Infinite Grenades.',
      [
        {
          label: infGrenOn ? '💣 INF GRENADES: ON' : '💣 INF GRENADES: OFF',
          cls: infGrenOn ? 'orange' : 'dark',
          onClick: () => this.engine.setInfiniteGrenades(!infGrenOn),
        },
        {
          label: zeroCd ? '0s COOLDOWNS: ON' : '0s COOLDOWNS: OFF',
          cls: zeroCd ? 'cyan' : 'dark',
          onClick: () => this.engine.setZeroCooldowns(!zeroCd),
        },
        {
          label: rapidOn ? 'RAPID FIRE: ON' : 'RAPID FIRE: OFF',
          cls: rapidOn ? 'yellow' : 'dark',
          onClick: () => this.engine.setRapidFire(!rapidOn),
        },
        {
          label: oneShotOn ? '1-SHOT KILL: ON' : '1-SHOT KILL: OFF',
          cls: oneShotOn ? 'red' : 'dark',
          onClick: () => this.engine.setOneShotKill(!oneShotOn),
        },
      ],
    );

    // 8b. Firearm Tuning (Infinite Ammo, No Recoil, Instant Reload, Fire Rate Multiplier)
    const infAmmoOn = this.engine.isInfiniteAmmo();
    const noRecoilOn = this.engine.isNoRecoil();
    const instantReloadOn = this.engine.isInstantReload();
    const rpmMult = this.engine.getFireRateMultiplier();
    makeCard(
      '🔫 FIREARM TUNING (RELOAD / RECOIL / RPM)',
      `Fire Rate: ${rpmMult}x · Tune ammo, weapon recoil kick, and reload speed.`,
      [
        {
          label: infAmmoOn ? 'INF AMMO: ON' : 'INF AMMO: OFF',
          cls: infAmmoOn ? 'lime' : 'dark',
          onClick: () => this.engine.setInfiniteAmmo(!infAmmoOn),
        },
        {
          label: noRecoilOn ? 'NO RECOIL: ON' : 'NO RECOIL: OFF',
          cls: noRecoilOn ? 'cyan' : 'dark',
          onClick: () => this.engine.setNoRecoil(!noRecoilOn),
        },
        {
          label: instantReloadOn ? 'INSTA-RELOAD: ON' : 'INSTA-RELOAD: OFF',
          cls: instantReloadOn ? 'yellow' : 'dark',
          onClick: () => this.engine.setInstantReload(!instantReloadOn),
        },
        ...[1, 1.5, 2.5, 5].map((mult) => ({
          label: `RPM ${mult}x`,
          cls: rpmMult === mult ? 'orange' : 'dark',
          onClick: () => this.engine.setFireRateMultiplier(mult),
        })),
      ],
    );

    // 9. Physics & Movement Commands (Low Gravity, Super Speed, Freeze Bots, Freeze Zone, Bot Difficulty)
    const lowGrav = this.engine.isLowGravity();
    const superSpd = this.engine.isSuperSpeed();
    const botsFrozen = this.engine.isBotsFrozen();
    const zoneFrozen = this.engine.isZoneFrozen();
    const diffOvr = this.engine.getBotDifficultyOverride();
    makeCard(
      '🚀 PHYSICS, ZONE & AI OVERRIDES',
      `AI Override: ${diffOvr.toUpperCase()} · Freeze bots/zone, boost speed 2x, or swap gravity.`,
      [
        {
          label: lowGrav ? 'LOW GRAVITY: ON' : 'LOW GRAVITY: OFF',
          cls: lowGrav ? 'purple' : 'dark',
          onClick: () => this.engine.setLowGravity(!lowGrav),
        },
        {
          label: superSpd ? '2x SPEED: ON' : '2x SPEED: OFF',
          cls: superSpd ? 'lime' : 'dark',
          onClick: () => this.engine.setSuperSpeed(!superSpd),
        },
        {
          label: botsFrozen ? 'FREEZE BOTS: ON' : 'FREEZE BOTS: OFF',
          cls: botsFrozen ? 'cyan' : 'dark',
          onClick: () => this.engine.setBotsFrozen(!botsFrozen),
        },
        {
          label: zoneFrozen ? '🛑 ZONE FROZEN' : '🛑 FREEZE ZONE',
          cls: zoneFrozen ? 'magenta' : 'dark',
          onClick: () => this.engine.setZoneFrozen(!zoneFrozen),
        },
        ...(['auto', 'chill', 'standard', 'pro', 'nightmare'] as const).map((d) => ({
          label: `AI: ${d.toUpperCase()}`,
          cls: diffOvr === d ? 'orange' : 'dark',
          onClick: () => this.engine.setBotDifficultyOverride(d),
        })),
      ],
    );

    // 9b. Fun & Arena Visual Mods (Big Head, Bot Frenzy, Night Mode, Rainbow Trails, Fog of War)
    const bigHeadOn = this.engine.isBigHeadMode();
    const frenzyOn = this.engine.isBotFrenzy();
    const nightOn = this.engine.isNightMode();
    const rainbowOn = this.engine.isRainbowTrails();
    const fogOn = this.engine.isFogOfWar();
    makeCard(
      '🎨 FUN & ARENA VISUAL MODS',
      'Toggle Big Head fighters, Bot Frenzy aggression, Night Arena, Rainbow Trails, or Fog of War.',
      [
        {
          label: bigHeadOn ? 'BIG HEAD: ON' : 'BIG HEAD: OFF',
          cls: bigHeadOn ? 'yellow' : 'dark',
          onClick: () => this.engine.setBigHeadMode(!bigHeadOn),
        },
        {
          label: frenzyOn ? 'BOT FRENZY: ON' : 'BOT FRENZY: OFF',
          cls: frenzyOn ? 'red' : 'dark',
          onClick: () => this.engine.setBotFrenzy(!frenzyOn),
        },
        {
          label: nightOn ? 'NIGHT MODE: ON' : 'NIGHT MODE: OFF',
          cls: nightOn ? 'purple' : 'dark',
          onClick: () => this.engine.setNightMode(!nightOn),
        },
        {
          label: rainbowOn ? 'RAINBOW TRAILS: ON' : 'RAINBOW: OFF',
          cls: rainbowOn ? 'magenta' : 'dark',
          onClick: () => this.engine.setRainbowTrails(!rainbowOn),
        },
        {
          label: fogOn ? 'FOG OF WAR: ON' : 'FOG OF WAR: OFF',
          cls: fogOn ? 'cyan' : 'dark',
          onClick: () => this.engine.setFogOfWar(!fogOn),
        },
      ],
    );

    // 10. New Arena Chaos & Event Commands (2x Coins/Gems, Rogue Admin Bounty, Vortex Storm, Barriers, Safe Teleport)
    const dblRewards = this.engine.isDoubleRewards();
    const forceRaid = this.engine.isBossRaidForced();
    makeCard(
      '👑 EVENTS, BOSSES & ARENA CONTROL',
      'Run 2x Coin/Gem Events, force Boss Raid anytime, deploy Rogue Admin Bounties, or manage Barriers.',
      [
        {
          label: forceRaid ? '👹 FORCE BOSS RAID: ON' : '👹 FORCE BOSS RAID: OFF',
          cls: forceRaid ? 'lime' : 'magenta',
          onClick: () => {
            this.engine.setBossRaidForced(!forceRaid);
            this.updateBossRaidCountdownPill();
          },
        },
        {
          label: dblRewards ? '💎 2x EVENT: ON' : '💎 2x COINS/GEMS EVENT',
          cls: dblRewards ? 'lime' : 'yellow',
          onClick: () => this.engine.setDoubleRewards(!dblRewards),
        },
        { label: '🛡️ ROGUE ADMIN BOUNTY', cls: 'red', onClick: () => this.engine.spawnRogueAdminBot() },
        { label: '👑 TITAN BOSS BOT', cls: 'yellow', onClick: () => this.engine.spawnBossBot() },
        { label: '🌀 5x VORTEX STORM', cls: 'purple', onClick: () => this.engine.spawnGravityVortexStorm(5) },
        { label: '📦 5x SUPPLY STORM', cls: 'orange', onClick: () => this.engine.spawnSupplyDropStorm(5) },
        { label: '🛸 SAFE TELEPORT', cls: 'cyan', onClick: () => this.engine.teleportSafeCenter() },
        { label: '🧱 REBUILD BARRIERS', cls: 'lime', onClick: () => this.engine.respawnAllBarriers() },
        { label: '💥 SHATTER BARRIERS', cls: 'magenta', onClick: () => this.engine.shatterAllBarriers() },
        { label: '💀 WIPE ENEMY BOTS', cls: 'red', onClick: () => this.engine.eliminateAllBots() },
        { label: '🌀 SHRINK ZONE NOW', cls: 'magenta', onClick: () => this.engine.shrinkZoneNow() },
      ],
    );

    // 10b. Match & Player Instant Commands
    makeCard(
      '⚔️ MATCH & PLAYER COMMANDS',
      'Trigger Meteor Showers, spawn Target Dummies, refill armor/grenades, or reset/win match.',
      [
        { label: '☄️ METEOR SHOWER', cls: 'orange', onClick: () => this.engine.triggerMeteorShower(7) },
        { label: '🎯 SPAWN DUMMY', cls: 'cyan', onClick: () => this.engine.spawnTrainingDummyAdmin() },
        { label: '💚 HEAL ALL', cls: 'lime', onClick: () => this.engine.healAllCombatants() },
        { label: '🛡️ FULL ARMOR', cls: 'cyan', onClick: () => this.engine.giveFullArmorPlayer() },
        { label: '💣 REFILL GRENADES', cls: 'yellow', onClick: () => this.engine.refillGrenadesAdmin() },
        { label: '🔥 COMBO SURGE 15x', cls: 'magenta', onClick: () => this.engine.boostComboAdmin() },
        {
          label: '🔄 RESET MATCH',
          cls: 'dark',
          onClick: () => {
            this.closeAdminModal();
            this.engine.resetMatchAdmin();
          },
        },
        {
          label: '🏆 FORCE VICTORY',
          cls: 'lime',
          onClick: () => {
            this.closeAdminModal();
            this.engine.forceVictoryAdmin();
          },
        },
      ],
    );

    // 10b-2. 10 New Owner Console Power Commands
    const chaosOn = this.engine.isChaosMode();
    const regenOn = this.engine.isAutoRegenMode();
    makeCard(
      '👑 NEW OWNER COMMANDS (10 MODS)',
      'Teleport bots, wipe hazards, trigger Chaos FFA, max loadout, force bot weapons, airstrikes, final circle, or ★5 Diamond pet.',
      [
        { label: '🧲 TP BOTS TO ME', cls: 'cyan', onClick: () => this.engine.teleportBotsToPlayer() },
        { label: '🧹 CLEAR HAZARDS', cls: 'dark', onClick: () => this.engine.clearArenaHazards() },
        {
          label: chaosOn ? '🔥 CHAOS FFA: ON' : '🔥 CHAOS FFA: OFF',
          cls: chaosOn ? 'magenta' : 'dark',
          onClick: () => this.engine.setChaosMode(!chaosOn),
        },
        {
          label: '🚀 MAX LOADOUT',
          cls: 'yellow',
          onClick: () => {
            this.engine.maxOutPlayerLoadout();
            this.saveNow();
            this.refreshLobbyMeta();
          },
        },
        { label: '🤖 BOTS: SNIPER', cls: 'orange', onClick: () => this.engine.setAllBotsWeapon('sniper') },
        { label: '🤖 BOTS: SHOTGUN', cls: 'red', onClick: () => this.engine.setAllBotsWeapon('shotgun') },
        { label: '🤖 BOTS: MIXED', cls: 'purple', onClick: () => this.engine.setAllBotsWeapon('mixed') },
        {
          label: regenOn ? '❤️‍🔥 AUTO-REGEN: ON' : '❤️‍🔥 AUTO-REGEN: OFF',
          cls: regenOn ? 'lime' : 'dark',
          onClick: () => this.engine.setAutoRegenMode(!regenOn),
        },
        { label: '💣 AIRSTRIKE', cls: 'orange', onClick: () => this.engine.triggerCarpetAirstrike() },
        { label: '🔄 REVIVE BOTS', cls: 'lime', onClick: () => this.engine.reviveAllBotsAdmin() },
        { label: '⚡ FINAL CIRCLE', cls: 'magenta', onClick: () => this.engine.forceFinalCircleAdmin() },
        {
          label: '💎 MAX PET ★5',
          cls: 'cyan',
          onClick: () => {
            this.engine.evolveEquippedPetDiamondAdmin();
            this.saveNow();
            this.refreshLobbyMeta();
          },
        },
      ],
    );

    // 10c. Player & Account Management (Add/Remove/Set Stats, Remove/Grant Inventory, Live Kick, Ban/Unban)
    const ctrlCard = document.createElement('div');
    ctrlCard.className = 'admin-card';
    ctrlCard.style.gridColumn = '1 / -1';
    const bannedList = getBannedPlayers();
    const kickedList = getSessionKickedPlayers();
    const liveCombatants = this.engine.getLiveCombatantsAdmin();

    const activeTargetProf = getProfileSaveAdmin(this.adminSelectedNick) ?? save;
    const tLvlInfo = getPlayerLevelInfo(activeTargetProf.xp ?? 0);
    const tOwnedCount =
      (activeTargetProf.unlockedWeapons?.length ?? 0) +
      (activeTargetProf.unlockedMeleeWeapons?.length ?? 0) +
      (activeTargetProf.unlockedMeleeSkins?.length ?? 0) +
      (activeTargetProf.unlockedSkins?.length ?? 0) +
      (activeTargetProf.unlockedWeaponSkins?.length ?? 0) +
      (activeTargetProf.unlockedPets?.length ?? 0) +
      (activeTargetProf.unlockedPetSkins?.length ?? 0) +
      (activeTargetProf.unlockedAccessories?.length ?? 0) +
      (activeTargetProf.unlockedOutfits?.length ?? 0) +
      (activeTargetProf.unlockedTrails?.length ?? 0) +
      (activeTargetProf.unlockedAbilities?.length ?? 0) +
      (activeTargetProf.unlockedEnchantments?.length ?? 0) +
      (activeTargetProf.unlockedSpells?.length ?? 0);

    ctrlCard.innerHTML = `
      <div class="custom-label" style="margin-bottom:0;color:var(--cyan)">👤 PLAYER CONTROL (ADD / REMOVE STATS · INVENTORY · KICK · BAN)</div>
      <div style="font-size:11px;color:#b8c8ee">Select a saved profile (or type a nickname) to Add, Subtract, Reset, or Set stats, Grant/Remove Peak items, Kick, or Ban.</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
        <select id="admin-prof-select" class="server-select" style="min-width:190px">
          ${profiles.map((p) => `<option value="${p.nickname}"${p.nickname.toLowerCase() === this.adminSelectedNick.toLowerCase() ? ' selected' : ''}>${p.nickname} (${p.coins}c · ${p.gems}💎 · ${p.mmr} RP)${isPlayerKickedForSession(p.nickname) ? ' [KICKED]' : ''}${isPlayerBanned(p.nickname) ? ' [BANNED]' : ''}</option>`).join('')}
        </select>
        <input id="admin-ban-input" class="comic-input" style="width:140px;font-size:12px;padding:5px 8px" maxlength="14" placeholder="OR TYPE NICK" />
        <button id="btn-adm-kick-toggle" class="comic-btn small orange" type="button">${isPlayerKickedForSession(this.adminSelectedNick) ? '✓ UNKICK' : '👢 KICK'}</button>
        <button id="btn-adm-ban-toggle" class="comic-btn small red" type="button">🚫 ${isPlayerBanned(this.adminSelectedNick) ? 'UNBAN' : 'BAN'}</button>
      </div>

      <div class="admin-stat-pills" id="admin-target-stats">
        <span style="color:var(--yellow)">🪙 Coins: ${activeTargetProf.coins}</span>
        <span style="color:#7df9ff">💎 Gems: ${activeTargetProf.gems ?? 0}</span>
        <span style="color:var(--lime)">🏆 RP: ${activeTargetProf.mmr} (${getRankLabel(activeTargetProf.mmr)})</span>
        <span style="color:var(--cyan)">⭐ Lv.${tLvlInfo.level} (${activeTargetProf.xp ?? 0} XP)</span>
        <span style="color:var(--cream)">🥇 Wins: ${activeTargetProf.wins} · 🎯 Kills: ${activeTargetProf.totalElims}</span>
        <span style="color:#ff9ed2">🎟️ Tickets: ${activeTargetProf.spinTickets ?? 0} · 📦 Items: ${tOwnedCount}</span>
      </div>

      <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
        <button id="btn-adm-give-coins" class="comic-btn small yellow" type="button">+500 🪙</button>
        <button id="btn-adm-sub-coins" class="comic-btn small red" type="button">-500 🪙</button>
        <button id="btn-adm-give-gems" class="comic-btn small cyan" type="button">+50 💎</button>
        <button id="btn-adm-sub-gems" class="comic-btn small red" type="button">-50 💎</button>
        <button id="btn-adm-give-rp" class="comic-btn small lime" type="button">+150 RP</button>
        <button id="btn-adm-sub-rp" class="comic-btn small red" type="button">-150 RP</button>
        <button id="btn-adm-give-xp" class="comic-btn small purple" type="button">+300 XP</button>
        <button id="btn-adm-sub-xp" class="comic-btn small red" type="button">-300 XP</button>
        <button id="btn-adm-give-lvl" class="comic-btn small lime" type="button">+1 LVL</button>
        <button id="btn-adm-sub-lvl" class="comic-btn small red" type="button">-1 LVL</button>
        <button id="btn-adm-zero-stats" class="comic-btn small dark" type="button" style="border-color:var(--red);color:#ff8093">🧹 ZERO STATS</button>
      </div>

      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;background:#11182d;border:2px solid var(--ink);border-radius:9px;padding:6px 8px">
        <span style="font-size:11px;font-weight:700;color:var(--cyan)">CUSTOM STAT EDIT:</span>
        <select id="admin-stat-field" class="server-select">
          <option value="coins"${this.adminStatField === 'coins' ? ' selected' : ''}>Coins</option>
          <option value="gems"${this.adminStatField === 'gems' ? ' selected' : ''}>Gems</option>
          <option value="mmr"${this.adminStatField === 'mmr' ? ' selected' : ''}>Rank RP</option>
          <option value="xp"${this.adminStatField === 'xp' ? ' selected' : ''}>Player XP</option>
          <option value="level"${this.adminStatField === 'level' ? ' selected' : ''}>Player Level</option>
          <option value="wins"${this.adminStatField === 'wins' ? ' selected' : ''}>Wins</option>
          <option value="totalElims"${this.adminStatField === 'totalElims' ? ' selected' : ''}>Total Kills</option>
          <option value="spinTickets"${this.adminStatField === 'spinTickets' ? ' selected' : ''}>Spin Tickets</option>
        </select>
        <input id="admin-stat-amt" class="comic-input" type="number" min="0" value="100" style="width:92px;font-size:12px;padding:4px 7px;text-align:center" />
        <button id="btn-adm-stat-add" class="comic-btn small lime" type="button">➕ ADD</button>
        <button id="btn-adm-stat-sub" class="comic-btn small red" type="button">➖ REMOVE</button>
        <button id="btn-adm-stat-set" class="comic-btn small cyan" type="button">🎯 SET</button>
      </div>

      <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
        <button id="btn-adm-grant-peak" class="comic-btn small lime" type="button">🔥 ALL PEAK ITEMS</button>
        <button id="btn-adm-grant-guns" class="comic-btn small cyan" type="button">🔫 ALL GUNS (INCL. EVO)</button>
        <button id="btn-adm-grant-melee" class="comic-btn small orange" type="button">⚔️ ALL MELEE &amp; SKINS</button>
        <button id="btn-adm-grant-pets" class="comic-btn small yellow" type="button">🐾 ALL PETS &amp; SKINS</button>
        <button id="btn-adm-grant-kit" class="comic-btn small orange" type="button">🎁 ALL COSMETICS</button>
        <button id="btn-adm-grant-adminset" class="comic-btn small magenta" type="button">👑 GRANT SLAYER</button>
        <button id="btn-adm-grant-abs" class="comic-btn small purple" type="button">⚡ ALL ABILITIES</button>
        <button id="btn-adm-strip-inv" class="comic-btn small red" type="button">🗑️ STRIP ALL NON-STARTER</button>
      </div>

      <div style="background:#11182d;border:2px solid var(--ink);border-radius:9px;padding:7px 9px;display:flex;flex-direction:column;gap:6px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
          <span style="font-size:11px;font-weight:700;color:var(--yellow)">🎒 TARGET OWNED INVENTORY — REMOVE &amp; UNEQUIP</span>
          <select id="admin-inv-cat" class="server-select">
            <option value="weapon"${this.adminInvCategory === 'weapon' ? ' selected' : ''}>Guns</option>
            <option value="meleeWeapon"${this.adminInvCategory === 'meleeWeapon' ? ' selected' : ''}>Melee Weapons</option>
            <option value="meleeSkin"${this.adminInvCategory === 'meleeSkin' ? ' selected' : ''}>Melee Skins</option>
            <option value="skin"${this.adminInvCategory === 'skin' ? ' selected' : ''}>Suits &amp; Aura Skins</option>
            <option value="weaponSkin"${this.adminInvCategory === 'weaponSkin' ? ' selected' : ''}>Gun Skins</option>
            <option value="pet"${this.adminInvCategory === 'pet' ? ' selected' : ''}>Pets</option>
            <option value="petSkin"${this.adminInvCategory === 'petSkin' ? ' selected' : ''}>Pet Skins</option>
            <option value="accessory"${this.adminInvCategory === 'accessory' ? ' selected' : ''}>Accessories</option>
            <option value="outfit"${this.adminInvCategory === 'outfit' ? ' selected' : ''}>Outfits</option>
            <option value="trail"${this.adminInvCategory === 'trail' ? ' selected' : ''}>Dash Trails</option>
            <option value="ability"${this.adminInvCategory === 'ability' ? ' selected' : ''}>Abilities</option>
            <option value="enchantment"${this.adminInvCategory === 'enchantment' ? ' selected' : ''}>Enchantments</option>
            <option value="spell"${this.adminInvCategory === 'spell' ? ' selected' : ''}>Spells</option>
          </select>
        </div>
        <div id="admin-inv-list" class="admin-inv-list"></div>
      </div>

      <div id="admin-prof-msg" style="font-size:12px;font-weight:700;color:var(--lime);min-height:16px"></div>
      <div id="admin-action-log" style="font-size:10px;color:#9cb3e2;line-height:1.35"></div>
      <div style="font-size:11px;color:#ffb703">Session Kicked: ${kickedList.length ? kickedList.join(', ') : 'None'} · Banned Accounts: ${bannedList.length ? bannedList.join(', ') : 'None'}</div>
      <div class="custom-label" style="font-size:13px;margin:4px 0 0">🎮 ${this.currentScreen === 'playing' ? 'LIVE MATCH ROSTER' : 'LOBBY ARENA ROSTER'} (${liveCombatants.length} COMBATANTS)</div>
      <div id="admin-live-roster" style="display:flex;flex-direction:column;gap:5px;max-height:165px;overflow-y:auto"></div>
    `;
    grid.appendChild(ctrlCard);

    const profSelect = ctrlCard.querySelector('#admin-prof-select') as HTMLSelectElement;
    const typedInput = ctrlCard.querySelector('#admin-ban-input') as HTMLInputElement;
    const statFieldSelect = ctrlCard.querySelector('#admin-stat-field') as HTMLSelectElement;
    const invCatSelect = ctrlCard.querySelector('#admin-inv-cat') as HTMLSelectElement;
    const profMsg = ctrlCard.querySelector('#admin-prof-msg') as HTMLElement;
    const logEl = ctrlCard.querySelector('#admin-action-log') as HTMLElement;

    statFieldSelect.addEventListener('change', () => {
      this.adminStatField = statFieldSelect.value as typeof this.adminStatField;
    });

    const getTargetNick = (): string => {
      const typed = typedInput.value.trim();
      return typed || profSelect.value || this.adminSelectedNick || save.nickname;
    };

    const renderLog = () => {
      if (this.adminActionLog.length === 0) {
        logEl.textContent = 'Owner Action Log: No changes recorded yet this session.';
      } else {
        logEl.innerHTML = `<strong style="color:var(--cyan)">Recent Owner Log:</strong> ${this.adminActionLog.slice(0, 4).join(' · ')}`;
      }
    };
    renderLog();

    const pushLog = (entry: string) => {
      const t = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      this.adminActionLog.unshift(`[${t}] ${entry}`);
      if (this.adminActionLog.length > 10) this.adminActionLog.length = 10;
    };

    const syncEditedSaveIfActive = (updated: SaveData | null, msgText: string, isError = false) => {
      if (!updated) {
        profMsg.style.color = '#ff8093';
        profMsg.textContent = msgText || 'Profile not found.';
        return;
      }
      if (updated.nickname.toLowerCase() === save.nickname.toLowerCase()) {
        this.setSave(updated);
        if (!updated.unlockedWeapons.includes(this.engine.getGameStateSnapshot().activeWeapon)) {
          this.engine.setWeapon('rifle');
        }
        this.engine.refreshLoadout();
        this.refreshLobbyMeta();
        if (this.shopScreen.classList.contains('active')) this.renderShopItems();
        if (this.gunsScreen?.classList.contains('active')) this.renderGunInventory();
      }
      this.adminSelectedNick = updated.nickname;
      if (!isError) pushLog(msgText);
      this.renderAdminControls();
      const refreshedMsg = document.getElementById('admin-prof-msg');
      if (refreshedMsg) {
        refreshedMsg.style.color = isError ? '#ff8093' : 'var(--lime)';
        refreshedMsg.textContent = msgText;
      }
    };

    profSelect.addEventListener('change', () => {
      this.adminSelectedNick = profSelect.value;
      this.renderAdminControls();
    });
    invCatSelect.addEventListener('change', () => {
      this.adminInvCategory = invCatSelect.value as Exclude<AdminRemovableCategory, 'all_nonstarter'>;
      this.renderAdminControls();
    });

    const renderTargetInventory = () => {
      const listEl = ctrlCard.querySelector('#admin-inv-list')!;
      listEl.innerHTML = '';
      const target = getProfileSaveAdmin(getTargetNick()) ?? activeTargetProf;
      const cat = this.adminInvCategory;

      interface InvRow { id: string; label: string; starter: boolean; equipped: boolean }
      const rows: InvRow[] = [];

      if (cat === 'weapon') {
        for (const id of target.unlockedWeapons ?? ['rifle', 'pistol']) {
          const d = WEAPONS.find((w) => w.id === id);
          rows.push({ id, label: d?.name ?? id, starter: id === 'rifle' || id === 'pistol', equipped: target.equippedWeapon === id });
        }
      } else if (cat === 'meleeWeapon') {
        for (const id of target.unlockedMeleeWeapons ?? ['tactical_knife']) {
          const d = MELEE_WEAPONS.find((m) => m.id === id);
          rows.push({ id, label: d?.name ?? id, starter: id === 'tactical_knife', equipped: target.equippedMeleeWeapon === id });
        }
      } else if (cat === 'meleeSkin') {
        for (const id of target.unlockedMeleeSkins ?? ['steel_edge']) {
          const d = MELEE_SKINS.find((s) => s.id === id);
          rows.push({ id, label: d?.name ?? id, starter: id === 'steel_edge', equipped: target.equippedMeleeSkin === id });
        }
      } else if (cat === 'skin') {
        for (const id of target.unlockedSkins ?? ['cobalt_striker']) {
          const d = getSkinById(id);
          rows.push({ id, label: d.name, starter: id === 'cobalt_striker', equipped: target.equippedSkin === id });
        }
      } else if (cat === 'weaponSkin') {
        for (const id of target.unlockedWeaponSkins ?? ['cyber_cyan']) {
          const d = getWeaponSkinById(id);
          rows.push({ id, label: d.name, starter: id === 'cyber_cyan', equipped: target.equippedWeaponSkin === id });
        }
      } else if (cat === 'pet') {
        for (const id of target.unlockedPets ?? ['spark_pup']) {
          const d = getPetById(id);
          rows.push({ id, label: `${d.name} (★${target.petStars?.[id] ?? 1})`, starter: id === 'spark_pup', equipped: target.equippedPet === id });
        }
      } else if (cat === 'petSkin') {
        for (const id of target.unlockedPetSkins ?? ['classic']) {
          const d = getPetSkinById(id);
          rows.push({ id, label: d.name, starter: id === 'classic', equipped: target.equippedPetSkin === id });
        }
      } else if (cat === 'accessory') {
        for (const id of target.unlockedAccessories ?? ['none']) {
          if (id === 'none') continue;
          const d = getAccessoryById(id);
          rows.push({ id, label: d.name, starter: false, equipped: target.customization.accessory === id });
        }
      } else if (cat === 'outfit') {
        for (const id of target.unlockedOutfits ?? ['jacket']) {
          const d = OUTFIT_SHOP.find((o) => o.id === id);
          rows.push({ id, label: d?.name ?? id, starter: id === 'jacket', equipped: target.customization.outfitType === id });
        }
      } else if (cat === 'trail') {
        for (const id of target.unlockedTrails ?? ['cyan_streak']) {
          const d = getTrailById(id);
          rows.push({ id, label: d.name, starter: id === 'cyan_streak', equipped: target.equippedTrail === id });
        }
      } else if (cat === 'ability') {
        for (const id of target.unlockedAbilities ?? []) {
          const d = getAbilityById(id);
          rows.push({ id, label: `${d.icon} ${d.name} (Lv.${target.abilityLevels?.[id] ?? 1})`, starter: Boolean(d.starter), equipped: target.equippedAbilities.includes(id) });
        }
      } else if (cat === 'enchantment') {
        for (const id of target.unlockedEnchantments ?? ['none']) {
          if (id === 'none') continue;
          const d = getEnchantmentById(id);
          rows.push({ id, label: `${d.icon} ${d.name}`, starter: false, equipped: target.equippedWeaponEnchant === id || target.equippedArmorEnchant === id });
        }
      } else if (cat === 'spell') {
        for (const id of target.unlockedSpells ?? ['arcane_bolt']) {
          const d = getSpellById(id);
          rows.push({ id, label: `${d.icon} ${d.name}`, starter: id === 'arcane_bolt', equipped: false });
        }
      }

      if (rows.length === 0) {
        listEl.innerHTML = '<div style="font-size:11px;color:#8fa3cf;padding:4px">No removable items owned in this category.</div>';
        return;
      }

      for (const r of rows) {
        const row = document.createElement('div');
        row.className = 'admin-inv-row';
        row.innerHTML = `<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0"><b>${r.label}</b>${r.equipped ? ' <span style="color:var(--lime)">[EQ]</span>' : ''}</span>`;
        if (r.starter) {
          const tag = document.createElement('span');
          tag.className = 'tag-chip';
          tag.style.cssText = 'font-size:9px;flex-shrink:0';
          tag.textContent = 'STARTER';
          row.appendChild(tag);
        } else {
          const remBtn = document.createElement('button');
          remBtn.type = 'button';
          remBtn.className = 'comic-btn small red';
          remBtn.style.cssText = 'padding:2px 7px;font-size:10px;min-height:22px;flex-shrink:0';
          remBtn.textContent = 'REMOVE';
          remBtn.addEventListener('click', async () => {
            const nick = getTargetNick();
            if (isPermanentOwner(nick)) {
              const msg = '🛡️ Cannot strip or remove items from the permanent Owner.';
              this.audio.play('ui', -0.2);
              this.showBroadcastBanner('god', '🛡️ OWNER PROTECTED', 'Cannot strip or remove items from the permanent Owner.');
              profMsg.style.color = '#ff8093';
              profMsg.textContent = msg;
              return;
            }
            const res = await removeProfileItemAdmin(nick, cat, r.id);
            if (!res.ok) {
              this.audio.play('ui', -0.2);
              syncEditedSaveIfActive(res.save, res.error ?? 'Could not remove item.', true);
              return;
            }
            this.audio.play('hit');
            const note = `Removed ${res.removedLabel} from ${nick}${res.unequipped ? ' (unequipped & reverted to starter)' : ''}.`;
            syncEditedSaveIfActive(res.save, note);
          });
          row.appendChild(remBtn);
        }
        listEl.appendChild(row);
      }
    };
    renderTargetInventory();

    const showOwnerProtectedMsg = (msg: string) => {
      this.audio.play('ui', -0.2);
      this.showBroadcastBanner('god', '🛡️ OWNER PROTECTED', msg);
      profMsg.style.color = '#ff8093';
      profMsg.textContent = `🛡️ ${msg}`;
    };

    const runStatAdjust = async (
      op: 'add' | 'sub' | 'set',
      patch: { coins?: number; gems?: number; mmr?: number; wins?: number; totalElims?: number; level?: number; xp?: number; spinTickets?: number },
      desc: string,
    ) => {
      const nick = getTargetNick();
      if (isPermanentOwner(nick)) {
        const targetProf = getProfileSaveAdmin(nick);
        const wouldReduce =
          op === 'sub' ||
          (op === 'set' &&
            Boolean(
              targetProf &&
                ((Number.isFinite(patch.coins) && Math.floor(patch.coins!) < targetProf.coins) ||
                  (Number.isFinite(patch.gems) && Math.floor(patch.gems!) < (targetProf.gems ?? 0)) ||
                  (Number.isFinite(patch.mmr) && Math.floor(patch.mmr!) < targetProf.mmr) ||
                  (Number.isFinite(patch.wins) && Math.floor(patch.wins!) < targetProf.wins) ||
                  (Number.isFinite(patch.totalElims) && Math.floor(patch.totalElims!) < targetProf.totalElims) ||
                  (Number.isFinite(patch.spinTickets) && Math.floor(patch.spinTickets!) < (targetProf.spinTickets ?? 0)) ||
                  (Number.isFinite(patch.xp) && Math.floor(patch.xp!) < (targetProf.xp ?? 0)) ||
                  (Number.isFinite(patch.level) &&
                    Math.floor(patch.level!) < Math.max(1, targetProf.level ?? getPlayerLevelInfo(targetProf.xp ?? 0).level))),
            ));
        if (wouldReduce) {
          showOwnerProtectedMsg('Cannot reduce or wipe stats of the permanent Owner.');
          return;
        }
      }
      const upd = await adjustProfileStatsAdmin(nick, op, patch);
      this.audio.play(op === 'sub' ? 'ui' : 'heal');
      syncEditedSaveIfActive(upd, upd ? `${desc} (${nick})` : `Profile "${nick}" not found.`, !upd);
    };

    ctrlCard.querySelector('#btn-adm-give-coins')!.addEventListener('click', () => void runStatAdjust('add', { coins: 500 }, '+500 Coins'));
    ctrlCard.querySelector('#btn-adm-sub-coins')!.addEventListener('click', () => void runStatAdjust('sub', { coins: 500 }, '-500 Coins'));
    ctrlCard.querySelector('#btn-adm-give-gems')!.addEventListener('click', () => void runStatAdjust('add', { gems: 50 }, '+50 Gems'));
    ctrlCard.querySelector('#btn-adm-sub-gems')!.addEventListener('click', () => void runStatAdjust('sub', { gems: 50 }, '-50 Gems'));
    ctrlCard.querySelector('#btn-adm-give-rp')!.addEventListener('click', () => void runStatAdjust('add', { mmr: 150 }, '+150 RP'));
    ctrlCard.querySelector('#btn-adm-sub-rp')!.addEventListener('click', () => void runStatAdjust('sub', { mmr: 150 }, '-150 RP'));
    ctrlCard.querySelector('#btn-adm-give-xp')!.addEventListener('click', () => void runStatAdjust('add', { xp: 300 }, '+300 XP'));
    ctrlCard.querySelector('#btn-adm-sub-xp')!.addEventListener('click', () => void runStatAdjust('sub', { xp: 300 }, '-300 XP'));
    ctrlCard.querySelector('#btn-adm-give-lvl')!.addEventListener('click', () => void runStatAdjust('add', { level: 1 }, '+1 Level'));
    ctrlCard.querySelector('#btn-adm-sub-lvl')!.addEventListener('click', () => void runStatAdjust('sub', { level: 1 }, '-1 Level'));
    ctrlCard.querySelector('#btn-adm-zero-stats')!.addEventListener('click', () =>
      void runStatAdjust('set', { coins: 0, gems: 0, mmr: 0, xp: 0, level: 1, wins: 0, totalElims: 0, spinTickets: 0 }, 'Reset all stats to 0 (Lv.1)'),
    );

    const handleCustomStatOp = (op: 'add' | 'sub' | 'set') => {
      const field = (ctrlCard.querySelector('#admin-stat-field') as HTMLSelectElement).value as
        | 'coins'
        | 'gems'
        | 'mmr'
        | 'xp'
        | 'level'
        | 'wins'
        | 'totalElims'
        | 'spinTickets';
      const amtRaw = Number((ctrlCard.querySelector('#admin-stat-amt') as HTMLInputElement).value);
      const amt = Number.isFinite(amtRaw) ? Math.max(0, Math.floor(amtRaw)) : 0;
      const opWord = op === 'add' ? 'Added' : op === 'sub' ? 'Removed' : 'Set';
      void runStatAdjust(op, { [field]: amt }, `${opWord} ${amt} ${field}`);
    };
    ctrlCard.querySelector('#btn-adm-stat-add')!.addEventListener('click', () => handleCustomStatOp('add'));
    ctrlCard.querySelector('#btn-adm-stat-sub')!.addEventListener('click', () => handleCustomStatOp('sub'));
    ctrlCard.querySelector('#btn-adm-stat-set')!.addEventListener('click', () => handleCustomStatOp('set'));

    const runPackForTarget = async (pack: AdminGrantPackCategory) => {
      const nick = getTargetNick();
      const res = await grantPackToPlayerAdmin(nick, pack, save.nickname);
      this.audio.play(res.ok ? 'jackpot' : 'ui');
      if (!res.ok) {
        syncEditedSaveIfActive(null, res.error ?? 'Failed.', true);
        return;
      }
      if (res.queuedMail) {
        pushLog(`Queued ${res.label} in Mailbox for ${nick}`);
        this.renderAdminControls();
        const refreshedMsg = document.getElementById('admin-prof-msg');
        if (refreshedMsg) {
          refreshedMsg.style.color = 'var(--lime)';
          refreshedMsg.textContent = `✉️ Queued ${res.label} in Mailbox for ${nick}!`;
        }
        return;
      }
      syncEditedSaveIfActive(res.save, `Granted ${res.label} to ${nick}!`);
    };

    ctrlCard.querySelector('#btn-adm-grant-peak')!.addEventListener('click', () => void runPackForTarget('all_peak_items'));
    ctrlCard.querySelector('#btn-adm-grant-guns')!.addEventListener('click', () => void runPackForTarget('all_weapons'));
    ctrlCard.querySelector('#btn-adm-grant-melee')!.addEventListener('click', () => void runPackForTarget('all_melee'));
    ctrlCard.querySelector('#btn-adm-grant-pets')!.addEventListener('click', () => void runPackForTarget('all_pets'));
    ctrlCard.querySelector('#btn-adm-grant-kit')!.addEventListener('click', () => void runPackForTarget('all_cosmetics'));
    ctrlCard.querySelector('#btn-adm-grant-adminset')!.addEventListener('click', () => void runPackForTarget('admin_slayer'));
    ctrlCard.querySelector('#btn-adm-grant-abs')!.addEventListener('click', () => void runPackForTarget('all_abilities'));
    ctrlCard.querySelector('#btn-adm-strip-inv')!.addEventListener('click', async () => {
      const nick = getTargetNick();
      if (isPermanentOwner(nick)) {
        showOwnerProtectedMsg('Cannot strip or remove items from the permanent Owner.');
        return;
      }
      const res = await removeProfileItemAdmin(nick, 'all_nonstarter');
      this.audio.play('hit');
      syncEditedSaveIfActive(res.save, res.ok ? `Stripped all non-starter items from ${nick}${res.unequipped ? ' (unequipped to starter loadout)' : ''}!` : res.error ?? 'Failed.', !res.ok);
    });
    ctrlCard.querySelector('#btn-adm-kick-toggle')!.addEventListener('click', () => {
      const nick = getTargetNick();
      if (isPermanentOwner(nick)) {
        showOwnerProtectedMsg('Cannot ban or kick the permanent Owner.');
        return;
      }
      if (isPlayerKickedForSession(nick)) {
        unkickPlayerForSession(nick);
        this.audio.play('heal');
        pushLog(`Unkicked ${nick} for session`);
        this.renderAdminControls();
        const refreshedMsg = document.getElementById('admin-prof-msg');
        if (refreshedMsg) {
          refreshedMsg.style.color = 'var(--lime)';
          refreshedMsg.textContent = `✓ Unkicked ${nick} — session block cleared.`;
        }
      } else {
        kickPlayerForSession(nick);
        const kickedInMatch = this.engine.kickCombatantByName(nick);
        this.audio.play('hit');
        const note = kickedInMatch
          ? `👢 Kicked by Owner: ${nick} disconnected from match & blocked for session!`
          : `👢 Kicked by Owner: ${nick} blocked from matches for this session!`;
        pushLog(note);
        if (!kickedInMatch) {
          this.showBroadcastBanner('god', '👢 KICKED BY OWNER', `${nick} was kicked by the Owner for this session.`);
        }
        this.renderAdminControls();
        const refreshedMsg = document.getElementById('admin-prof-msg');
        if (refreshedMsg) {
          refreshedMsg.style.color = '#ffd62e';
          refreshedMsg.textContent = note;
        }
      }
    });
    ctrlCard.querySelector('#btn-adm-ban-toggle')!.addEventListener('click', async () => {
      const nick = getTargetNick();
      if (isPermanentOwner(nick)) {
        showOwnerProtectedMsg('Cannot ban or kick the permanent Owner.');
        return;
      }
      if (isPlayerBanned(nick)) {
        await unbanPlayer(nick);
        this.audio.play('heal');
        pushLog(`Unbanned ${nick}`);
      } else {
        const res = await banPlayer(nick);
        if (!res.ok) {
          showOwnerProtectedMsg(res.error ?? 'Cannot ban or kick the permanent Owner.');
          return;
        }
        this.engine.kickCombatantByName(nick);
        this.audio.play('ui');
        pushLog(`Banned ${nick}`);
      }
      this.renderAdminControls();
    });

    const rosterEl = ctrlCard.querySelector('#admin-live-roster')!;
    if (liveCombatants.length === 0) {
      rosterEl.innerHTML = '<span style="font-size:11px;color:#8fa3cf">Start a match to control live fighters, adjust HP/Shield/Grenades, or kick combatants.</span>';
    } else {
      for (const lc of liveCombatants.slice(0, 14)) {
        const lRow = document.createElement('div');
        lRow.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;background:#121930;border:1.5px solid var(--ink);border-radius:8px;padding:4px 8px;font-size:11px;flex-wrap:wrap';
        lRow.innerHTML = `<span><b style="color:${lc.isPlayer ? 'var(--lime)' : 'var(--cream)'}">${lc.name}</b> · ${lc.alive ? `HP ${lc.hp}/${lc.maxHp} · SH ${lc.shieldHp} · 💣 ${lc.grenades}` : 'ELIMINATED'}</span>`;
        const bWrap = document.createElement('div');
        bWrap.style.cssText = 'display:flex;gap:4px';
        const hpBtn = document.createElement('button');
        hpBtn.type = 'button';
        hpBtn.className = 'comic-btn small lime';
        hpBtn.style.cssText = 'padding:2px 6px;font-size:10px;min-height:22px';
        hpBtn.textContent = '+100 HP/SH';
        hpBtn.onclick = () => {
          this.engine.setCombatantStatsAdmin(lc.id, { maxHp: Math.max(lc.maxHp, lc.hp + 100), hp: lc.hp + 100, shieldHp: 120, grenades: lc.grenades + 3 });
          this.renderAdminControls();
        };
        const spdBtn = document.createElement('button');
        spdBtn.type = 'button';
        spdBtn.className = 'comic-btn small cyan';
        spdBtn.style.cssText = 'padding:2px 6px;font-size:10px;min-height:22px';
        spdBtn.textContent = '1 HP';
        spdBtn.onclick = () => {
          if (isPermanentOwner(lc.name)) {
            showOwnerProtectedMsg('Cannot reduce or wipe stats of the permanent Owner.');
            return;
          }
          this.engine.setCombatantStatsAdmin(lc.id, { hp: 1, shieldHp: 0 });
          this.renderAdminControls();
        };
        const kickBtn = document.createElement('button');
        kickBtn.type = 'button';
        kickBtn.className = 'comic-btn small red';
        kickBtn.style.cssText = 'padding:2px 6px;font-size:10px;min-height:22px';
        kickBtn.textContent = '👢 KICK';
        kickBtn.onclick = () => {
          if (isPermanentOwner(lc.name)) {
            showOwnerProtectedMsg('Cannot ban or kick the permanent Owner.');
            return;
          }
          if (lc.isPlayer) kickPlayerForSession(lc.name);
          this.engine.kickCombatantById(lc.id);
          this.audio.play('hit');
          const msg = `👢 Kicked by Owner: ${lc.name} removed!`;
          pushLog(msg);
          this.renderAdminControls();
          const refreshedMsg = document.getElementById('admin-prof-msg');
          if (refreshedMsg) {
            refreshedMsg.style.color = '#ffd62e';
            refreshedMsg.textContent = msg;
          }
        };
        bWrap.append(hpBtn, spdBtn, kickBtn);
        lRow.appendChild(bWrap);
        rosterEl.appendChild(lRow);
      }
    }

    // 11. Progression & Unlock All Commands
    makeCard(
      '🔓 UNLOCKS, GIFT ALL & RANK-UP FX',
      'Grant Ability/Spin Rolls, unlock all abilities, outfits, pets, or gift all profiles!',
      [
        {
          label: '+5 ABILITY ROLLS',
          cls: 'cyan',
          onClick: () => {
            save.abilityRollTokens = (save.abilityRollTokens ?? 0) + 5;
            this.saveNow();
            this.refreshLobbyMeta();
          },
        },
        {
          label: '🎁 GIFT ALL PROFILES (+250🪙 +25💎)',
          cls: 'yellow',
          onClick: async () => {
            const cnt = await giftAllProfilesAdmin(250, 25);
            save.coins += 250;
            save.gems = (save.gems ?? 0) + 25;
            this.saveNow();
            this.refreshLobbyMeta();
            this.showBroadcastBanner('global', '🎁 OWNER GIFT DROP', `Sent +250 Coins & +25 Gems to ${cnt} saved profiles!`);
          },
        },
        {
          label: 'UNLOCK ALL ABILITIES (LV.5)',
          cls: 'purple',
          onClick: () => {
            save.unlockedAbilities = ABILITIES.map((a) => a.id);
            for (const a of ABILITIES) save.abilityLevels[a.id] = 5;
            this.saveNow();
            this.refreshLobbyMeta();
          },
        },
        {
          label: 'UNLOCK ALL ITEMS, GUNS & PETS',
          cls: 'lime',
          onClick: () => {
            applyOwnerPackToSave(save, 'all_peak_items');
            this.saveNow();
            this.engine.refreshLoadout();
            this.refreshLobbyMeta();
            if (this.shopScreen.classList.contains('active')) this.renderShopItems();
            if (this.gunsScreen?.classList.contains('active')) this.renderGunInventory();
          },
        },
        {
          label: '🏆 TEST RANK-UP FX',
          cls: 'yellow',
          onClick: () => {
            this.closeAdminModal();
            this.playRankUpCinema(getRankLabel(Math.max(500, save.mmr - 180)), getRankLabel(save.mmr + 180), save.mmr + 180);
          },
        },
        {
          label: '🔄 RESET BOT STATS',
          cls: 'dark',
          onClick: () => {
            void resetBotProfiles();
          },
        },
      ],
    );

    // 12. Owner Broadcast Announcements (Global Announcement & Server Announcement)
    const annCard = document.createElement('div');
    annCard.className = 'admin-card';
    annCard.style.gridColumn = '1 / -1';
    const curCountry = getServerCountryById(save.selectedCountry);
    annCard.innerHTML = `
      <div class="custom-label" style="margin-bottom:0;color:var(--yellow)">📢 GLOBAL &amp; SERVER ANNOUNCEMENTS</div>
      <div style="font-size:11px;color:#b8c8ee">Broadcast a high-priority banner across Global servers or your active ${curCountry.flag} ${curCountry.name} server.</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
        <input id="admin-announce-input" class="comic-input" style="flex:1;min-width:200px" maxlength="110" placeholder="Enter announcement message..." />
        <button id="btn-admin-global-ann" class="comic-btn small purple" type="button">🌍 GLOBAL ANNOUNCE</button>
        <button id="btn-admin-server-ann" class="comic-btn small cyan" type="button">📡 SERVER ANNOUNCE</button>
        <button id="btn-admin-god-ann" class="comic-btn small yellow" type="button">⚡ GOD ARRIVAL FX</button>
      </div>
    `;
    grid.appendChild(annCard);
    annCard.querySelector('#btn-admin-global-ann')?.addEventListener('click', () => {
      const inp = annCard.querySelector('#admin-announce-input') as HTMLInputElement;
      const msg = inp.value.trim() || 'VORTEX TOURNAMENT LIVE NOW — DOUBLE RP ACTIVE!';
      this.showBroadcastBanner('global', '🌍 GLOBAL OWNER ANNOUNCEMENT', msg);
    });
    annCard.querySelector('#btn-admin-server-ann')?.addEventListener('click', () => {
      const inp = annCard.querySelector('#admin-announce-input') as HTMLInputElement;
      const msg = inp.value.trim() || `${curCountry.name.toUpperCase()} SERVER EVENT STARTING!`;
      this.showBroadcastBanner('server', `📡 ${curCountry.flag} ${curCountry.name.toUpperCase()} SERVER NOTICE`, msg);
    });
    annCard.querySelector('#btn-admin-god-ann')?.addEventListener('click', () => {
      this.showBroadcastBanner('god', '⚡ TOP 10 GLOBAL LEGEND ⚡', `A GOD HAS ARRIVED: ${save.nickname}!`);
    });

    // 13. Peak Update Owner Commands (Evo Guns, Melee, Skins, Pets, Crates, Eggs, Level 500, Rank, Evo Boss)
    const peakCard = document.createElement('div');
    peakCard.className = 'admin-card';
    peakCard.style.gridColumn = '1 / -1';
    peakCard.innerHTML = `
      <div class="custom-label" style="margin-bottom:4px;color:var(--cyan)">⚡ PEAK UPDATE OWNER COMMANDS (QUICK SELF ACTIONS)</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button id="btn-own-all-guns" class="comic-btn small yellow" type="button">🔫 UNLOCK ALL 60+ GUNS (INCL. EVO)</button>
        <button id="btn-own-all-melee" class="comic-btn small magenta" type="button">⚔️ UNLOCK ALL 55+ MELEE &amp; SKINS</button>
        <button id="btn-own-evo-skins" class="comic-btn small cyan" type="button">✨ UNLOCK ALL EVO &amp; GODLY SKINS</button>
        <button id="btn-own-all-pets" class="comic-btn small lime" type="button">🐾 UNLOCK ALL PETS (EVO &amp; SLAYER) + SKINS</button>
        <button id="btn-own-evo-gun-crate" class="comic-btn small lime" type="button">📦 FREE EVO GUN CRATE</button>
        <button id="btn-own-evo-skin-crate" class="comic-btn small purple" type="button">📦 FREE EVO SKIN CRATE</button>
        <button id="btn-own-melee-crate" class="comic-btn small orange" type="button">📦 FREE MELEE VAULT CRATE</button>
        <button id="btn-own-elem-egg" class="comic-btn small cyan" type="button">🥚 FREE ELEMENTAL MYTHIC EGG</button>
        <button id="btn-own-divine-egg" class="comic-btn small yellow" type="button">🥚 FREE DIVINE MYTHIC EGG</button>
        <button id="btn-own-max-500" class="comic-btn small orange" type="button">⭐ MAX LEVEL 500 + BADGES</button>
        <button id="btn-own-apex-rank" class="comic-btn small yellow" type="button">👑 GRANT APEX LEGEND (3200 RP)</button>
        <button id="btn-own-reset-rank" class="comic-btn small dark" type="button">🔄 RESET RANK (1000 RP)</button>
        <button id="btn-own-evo-boss" class="comic-btn small magenta" type="button">⚡ SPAWN EVO BOSS</button>
        <button id="btn-own-evo-cores" class="comic-btn small cyan" type="button">⚛️ +500 EVO CORES (SELF)</button>
        <button id="btn-own-max-evo" class="comic-btn small yellow" type="button">🌟 MAX ALL EVO LV.7 (SELF)</button>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.14)">
        <input id="input-own-evo-target" class="comic-input" style="max-width:170px" placeholder="Target player nick" value="${this.adminSelectedNick || save.nickname}">
        <button id="btn-target-evo-cores" class="comic-btn small cyan" type="button">⚛️ GRANT +500 EVO CORES</button>
        <button id="btn-target-max-evo" class="comic-btn small lime" type="button">🌟 GRANT MAX EVO LV.7</button>
        <span id="own-evo-target-msg" style="font-size:11px;color:var(--lime)"></span>
      </div>
    `;
    grid.appendChild(peakCard);
    peakCard.querySelector('#btn-own-all-guns')?.addEventListener('click', () => {
      applyOwnerPackToSave(save, 'all_weapons');
      this.audio.play('jackpot');
      this.saveNow();
      this.engine.refreshLoadout();
      this.refreshLobbyMeta();
      this.renderAdminControls();
      this.showBroadcastBanner('god', '🔫 OWNER ARSENAL UNLOCKED', 'ALL 60+ GUNS INCLUDING EVO & GODLY TIER GRANTED!');
    });
    peakCard.querySelector('#btn-own-all-melee')?.addEventListener('click', () => {
      applyOwnerPackToSave(save, 'all_melee');
      this.audio.play('jackpot');
      this.saveNow();
      this.engine.refreshLoadout();
      this.refreshLobbyMeta();
      this.renderAdminControls();
      this.showBroadcastBanner('god', '⚔️ ALL MELEE UNLOCKED', 'ALL 55+ MELEE WEAPONS & SKINS (INCL. EVO VOIDBLADE) GRANTED!');
    });
    peakCard.querySelector('#btn-own-evo-skins')?.addEventListener('click', () => {
      applyOwnerPackToSave(save, 'all_gun_skins');
      applyOwnerPackToSave(save, 'all_char_skins');
      this.audio.play('jackpot');
      this.saveNow();
      this.engine.refreshLoadout();
      this.refreshLobbyMeta();
      this.renderAdminControls();
      this.showBroadcastBanner('god', '✨ ALL EVO & GODLY SKINS', 'ALL GUN & CHARACTER SKINS (INCL. GODLY & EVO) GRANTED!');
    });
    peakCard.querySelector('#btn-own-all-pets')?.addEventListener('click', () => {
      applyOwnerPackToSave(save, 'all_pets');
      this.audio.play('jackpot');
      this.saveNow();
      this.engine.refreshLoadout();
      this.refreshLobbyMeta();
      this.renderAdminControls();
      this.showBroadcastBanner('god', '🐾 ALL PETS & SKINS UNLOCKED', 'EVO PETS, SOVEREIGN SENTINEL & ALL PET SKINS GRANTED!');
    });
    peakCard.querySelector('#btn-own-evo-gun-crate')?.addEventListener('click', () => this.openCrateRoll('evo_gun_crate'));
    peakCard.querySelector('#btn-own-evo-skin-crate')?.addEventListener('click', () => this.openCrateRoll('evo_skin_crate'));
    peakCard.querySelector('#btn-own-melee-crate')?.addEventListener('click', () => this.openCrateRoll('melee_vault_crate'));
    peakCard.querySelector('#btn-own-elem-egg')?.addEventListener('click', () => {
      save.eggsOpened = (save.eggsOpened ?? 0) + 1;
      this.hatchPetResult(save, getEggById('elemental_beast_mythic_egg'));
    });
    peakCard.querySelector('#btn-own-divine-egg')?.addEventListener('click', () => {
      save.eggsOpened = (save.eggsOpened ?? 0) + 1;
      this.hatchPetResult(save, getEggById('divine_sanctum_mythic_egg'));
    });
    peakCard.querySelector('#btn-own-max-500')?.addEventListener('click', () => {
      save.level = MAX_PLAYER_LEVEL;
      save.xp = 99999999;
      syncLevelMilestoneBadges(save);
      this.audio.play('rank_up');
      this.saveNow();
      this.refreshLobbyMeta();
      this.renderAdminControls();
      this.showBroadcastBanner('god', '⭐ MAX LEVEL 500!', 'LEVEL 500 VORTEX APEX & ALL MILESTONE BADGES GRANTED!');
    });
    peakCard.querySelector('#btn-own-apex-rank')?.addEventListener('click', () => {
      save.mmr = 3200;
      this.audio.play('rank_up');
      this.saveNow();
      this.refreshLobbyMeta();
      this.renderAdminControls();
      this.showBroadcastBanner('god', '👑 APEX LEGEND RANK', 'GRANTED 3200 RP (APEX LEGEND)!');
    });
    peakCard.querySelector('#btn-own-reset-rank')?.addEventListener('click', () => {
      save.mmr = 1000;
      this.audio.play('ui');
      this.saveNow();
      this.refreshLobbyMeta();
      this.renderAdminControls();
      this.showBroadcastBanner('server', '🔄 RANK RESET', 'RP RESET TO 1000 (BRONZE)!');
    });
    peakCard.querySelector('#btn-own-evo-boss')?.addEventListener('click', () => {
      this.engine.spawnEvoBossAdmin();
    });
    peakCard.querySelector('#btn-own-evo-cores')?.addEventListener('click', () => {
      save.evoCores = (save.evoCores ?? 0) + 500;
      this.audio.play('jackpot');
      this.saveNow();
      this.refreshLobbyMeta();
      this.renderAdminControls();
      this.showBroadcastBanner('god', '⚛️ +500 EVO CORES!', `YOU NOW HAVE ${save.evoCores} EVO CORES!`);
    });
    peakCard.querySelector('#btn-own-max-evo')?.addEventListener('click', () => {
      if (!save.evoGunLevels) save.evoGunLevels = {};
      if (!save.evoSkinLevels) save.evoSkinLevels = {};
      for (const w of WEAPONS) {
        if (w.isEvo || w.rarity === 'Evo') save.evoGunLevels[w.id] = MAX_EVO_LEVEL;
      }
      for (const s of SKINS) {
        if (s.rarity === 'Evo' || s.specialFx === 'evo') save.evoSkinLevels[s.id] = MAX_EVO_LEVEL;
      }
      this.audio.play('jackpot');
      this.saveNow();
      this.engine.refreshLoadout();
      this.refreshLobbyMeta();
      this.renderAdminControls();
      this.showBroadcastBanner('god', '🌟 MAX APEX EVO (LV.7)!', 'ALL EVO GUNS & EVO SKINS MAXED TO APEX LV.7!');
    });
    const evoTargetInput = peakCard.querySelector<HTMLInputElement>('#input-own-evo-target');
    const evoTargetMsg = peakCard.querySelector<HTMLElement>('#own-evo-target-msg');
    peakCard.querySelector('#btn-target-evo-cores')?.addEventListener('click', async () => {
      const targetNick = (evoTargetInput?.value || save.nickname).trim();
      const res = await grantEvoCoresAdmin(targetNick, 500);
      if (res.ok) {
        if (res.save && targetNick.toLowerCase() === save.nickname.toLowerCase()) {
          save.evoCores = res.save.evoCores;
        }
        this.audio.play('jackpot');
        this.saveNow();
        if (evoTargetMsg) evoTargetMsg.textContent = `✅ Granted +500 Evo Cores to ${targetNick}!`;
        this.showBroadcastBanner('god', '⚛️ EVO CORES GRANTED', `GRANTED +500 EVO CORES TO ${targetNick.toUpperCase()}!`);
      } else if (evoTargetMsg) {
        evoTargetMsg.textContent = `⚠️ ${res.error ?? 'Failed'}`;
      }
    });
    peakCard.querySelector('#btn-target-max-evo')?.addEventListener('click', async () => {
      const targetNick = (evoTargetInput?.value || save.nickname).trim();
      const res = await maxEvoLevelsAdmin(targetNick);
      if (res.ok) {
        if (res.save && targetNick.toLowerCase() === save.nickname.toLowerCase()) {
          save.evoGunLevels = res.save.evoGunLevels;
          save.evoSkinLevels = res.save.evoSkinLevels;
        }
        this.audio.play('jackpot');
        this.saveNow();
        this.engine.refreshLoadout();
        if (evoTargetMsg) evoTargetMsg.textContent = `✅ Maxed all Evo Guns & Skins (Lv.7) for ${targetNick}!`;
        this.showBroadcastBanner('god', '🌟 MAX EVO LV.7 GRANTED', `MAXED ALL EVO GUNS & SKINS TO LV.7 FOR ${targetNick.toUpperCase()}!`);
      } else if (evoTargetMsg) {
        evoTargetMsg.textContent = `⚠️ ${res.error ?? 'Failed'}`;
      }
    });
  }

  // =========================================================
  // FRIEND SYSTEM & PRIVATE ROOM INVITES
  // =========================================================
  private setFriendsFeedback(kind: 'clear' | 'err' | 'ok', text = ''): void {
    const fb = document.getElementById('friends-feedback');
    if (!fb) return;
    fb.className = kind === 'clear' ? 'friends-feedback' : `friends-feedback ${kind}`;
    fb.textContent = text;
  }

  private openFriendsModal(): void {
    this.titleScreen.classList.remove('active');
    this.friendsScreen.classList.add('active');
    this.engine.setModalOpen(true);
    document.getElementById('friends-my-tag')!.textContent = this.getSave().arcadeTag;
    this.setFriendsFeedback('clear');
    this.renderFriendsList();
  }

  private handleAddFriend(): void {
    const input = document.getElementById('input-add-friend') as HTMLInputElement;
    const raw = input.value.trim();
    if (!raw) return;

    const save = this.getSave();
    const parts = raw.split('#');
    const nick = sanitizeNickname(parts[0]);
    const tag = parts[1] ? `${nick}#${parts[1].slice(0, 4).toUpperCase()}` : makeArcadeTag(nick);

    // Strictly prevent adding AI Bots as friends!
    if (isBotName(nick)) {
      this.audio.play('ui', -0.25);
      this.setFriendsFeedback('err', `🚫 "${nick}" is an AI Bot! Bots cannot be added as friends — enter a real player account.`);
      return;
    }
    if (nick.toUpperCase() === save.nickname.toUpperCase()) {
      this.setFriendsFeedback('err', 'You cannot add yourself as a friend.');
      return;
    }
    if (save.friends.some((f) => f.nickname.toUpperCase() === nick.toUpperCase())) {
      this.setFriendsFeedback('err', `${nick} is already on your Friends list.`);
      input.value = '';
      return;
    }

    const realProfiles = listSavedProfiles();
    const matchedProfile = realProfiles.find((p) => p.nickname.toUpperCase() === nick.toUpperCase());
    save.friends.unshift({
      tag: matchedProfile ? matchedProfile.arcadeTag : tag,
      nickname: matchedProfile ? matchedProfile.nickname : nick,
      status: 'Online',
      mmr: matchedProfile ? matchedProfile.mmr : 1000,
      totalElims: matchedProfile ? matchedProfile.totalElims : 0,
    });
    input.value = '';
    this.audio.play('heal');
    this.setFriendsFeedback('ok', `✅ Added real player ${matchedProfile ? matchedProfile.nickname : nick} to your Friends list!`);
    this.saveNow();
    this.renderFriendsList();
  }

  private renderFriendsList(): void {
    const save = this.getSave();
    // Filter out any legacy bot entries automatically
    save.friends = save.friends.filter((f) => !isBotName(f.nickname));

    const realWrap = document.getElementById('friends-real-players');
    const myLevel = save.level ?? getPlayerLevelInfo(save.xp ?? 0).level;
    const allProfiles = listSavedProfiles();
    if (realWrap) {
      realWrap.innerHTML = '';
      const otherPlayers = allProfiles.filter(
        (p) =>
          p.nickname.toUpperCase() !== save.nickname.toUpperCase() &&
          !isBotName(p.nickname) &&
          !save.friends.some((fr) => fr.nickname.toUpperCase() === p.nickname.toUpperCase()),
      );
      if (otherPlayers.length > 0) {
        const lbl = document.createElement('span');
        lbl.style.cssText = 'font-size:11px;color:#b8c8ee;align-self:center;font-weight:700';
        lbl.textContent = 'REAL PLAYERS:';
        realWrap.appendChild(lbl);
        for (const p of otherPlayers.slice(0, 5)) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'comic-btn small cyan';
          btn.textContent = `+ ${p.nickname} (LV.${p.level ?? 1})`;
          btn.addEventListener('click', () => {
            (document.getElementById('input-add-friend') as HTMLInputElement).value = p.arcadeTag;
            this.handleAddFriend();
          });
          realWrap.appendChild(btn);
        }
      }
    }

    const list = document.getElementById('friends-list')!;
    const searchInp = document.getElementById('input-search-friend') as HTMLInputElement | null;
    const filter = (searchInp?.value ?? '').trim().toUpperCase();
    const activeClan = this.getActiveClan(save);
    list.innerHTML = '';

    const filtered = save.friends.filter(
      (f) => !filter || f.nickname.toUpperCase().includes(filter) || f.tag.toUpperCase().includes(filter),
    );
    if (filtered.length === 0) {
      list.innerHTML = '<div style="text-align:center;padding:18px;color:#8fa3cf;font-size:13px">No friends yet. Add a real player account by Nickname or Arcade Tag above!</div>';
      return;
    }

    for (const f of filtered) {
      const prof = allProfiles.find((p) => p.nickname.toUpperCase() === f.nickname.toUpperCase());
      const fLevel = prof?.level ?? myLevel;
      const levelCompatible = canMatchPlayersByLevel(myLevel, fLevel);

      const row = document.createElement('div');
      row.className = 'list-row';
      const statusClass = f.status.replace(/\s+/g, '');
      row.innerHTML = `
        <div style="display:flex;align-items:center;gap:10px">
          <div style="width:32px;height:32px;flex-shrink:0">${renderRankBadgeSvg(f.mmr, 32)}</div>
          <div>
            <div>
              <span class="status-dot ${statusClass}"></span>
              <strong style="font-family:var(--font-display);font-size:19px">${f.nickname}</strong>
              <span class="tag-chip">${f.tag}</span>
              <span class="tag-chip" style="color:${levelCompatible ? 'var(--lime)' : 'var(--magenta)'}">LV.${fLevel} ${levelCompatible ? '✓ MATCH OK' : '⚠ >10 LVL GAP'}</span>
            </div>
            <div style="font-size:12px;color:#b8c8ee;margin-top:2px">${f.status} · ${getRankLabel(f.mmr)} (${f.mmr} RP) · ${f.totalElims} Kills</div>
          </div>
        </div>
      `;
      const btns = document.createElement('div');
      btns.style.cssText = 'display:flex;gap:5px;flex-wrap:wrap';

      const invBtn = document.createElement('button');
      invBtn.type = 'button';
      invBtn.className = 'comic-btn small purple';
      invBtn.textContent = levelCompatible ? '🎮 MATCH' : '🔒 LVL GAP';
      invBtn.title = levelCompatible
        ? 'Invite to Match (within ±10 Level Matchmaking rule)'
        : `Cannot pair in matchmaking: level gap exceeds ±10 levels (You LV.${myLevel} vs LV.${fLevel})`;
      invBtn.disabled = !levelCompatible;
      invBtn.addEventListener('click', () => {
        if (!canMatchPlayersByLevel(myLevel, fLevel)) {
          this.setFriendsFeedback('err', `Cannot pair with ${f.nickname}: level difference exceeds 10 levels!`);
          return;
        }
        this.audio.play('ui');
        const cfg = this.engine.getRoomConfig();
        const invited = cfg.invitedFriends.includes(f.nickname)
          ? cfg.invitedFriends
          : [...cfg.invitedFriends, f.nickname];
        this.engine.setRoomConfig({ invitedFriends: invited });
        this.friendsScreen.classList.remove('active');
        this.titleScreen.classList.add('active');
        this.engine.setModalOpen(false);
        this.selectMode('private');
      });
      btns.appendChild(invBtn);

      if (activeClan) {
        const clanInvBtn = document.createElement('button');
        clanInvBtn.type = 'button';
        clanInvBtn.className = 'comic-btn small cyan';
        clanInvBtn.textContent = '🏰 CLAN';
        clanInvBtn.title = `Send Clan Invite to ${f.nickname}`;
        clanInvBtn.addEventListener('click', async () => {
          const res = await sendMailToPlayer(f.nickname, {
            from: save.nickname,
            fromTag: save.arcadeTag,
            type: 'clan_invite',
            title: `Clan Invite: [${activeClan.tag}] ${activeClan.name}`,
            body: `${save.nickname} invited you to join [${activeClan.tag}] ${activeClan.name}!`,
            clanId: activeClan.id,
            clanName: activeClan.name,
            clanTag: activeClan.tag,
            clanColor: activeClan.color,
          });
          if (res.ok) {
            this.audio.play('heal');
            clanInvBtn.textContent = '✓ SENT';
            clanInvBtn.disabled = true;
          }
        });
        btns.appendChild(clanInvBtn);
      }

      const giftBtn = document.createElement('button');
      giftBtn.type = 'button';
      giftBtn.className = 'comic-btn small yellow';
      giftBtn.textContent = '🎁 GIFT';
      giftBtn.addEventListener('click', () => {
        this.audio.play('ui');
        this.friendsScreen.classList.remove('active');
        this.openGiftModal(f.nickname);
      });
      btns.appendChild(giftBtn);

      const remBtn = document.createElement('button');
      remBtn.type = 'button';
      remBtn.className = 'comic-btn small dark';
      remBtn.textContent = '✕';
      remBtn.addEventListener('click', () => {
        this.audio.play('ui');
        save.friends = save.friends.filter((fr) => fr.tag !== f.tag);
        this.saveNow();
        this.renderFriendsList();
      });

      btns.appendChild(remBtn);
      row.appendChild(btns);
      list.appendChild(row);
    }
  }

  // =========================================================
  // GUILD / CLAN SYSTEM + CLAN UPGRADES & INVITE BY NAME
  // =========================================================
  private getAllClans(save: SaveData): ClanRecord[] {
    const list: ClanRecord[] = SEEDED_CLANS.map((c) => ({
      ...c,
      xp: c.xp + (save.clanXpOverrides[c.id] ?? 0),
    }));
    if (save.customClan) {
      list.push({ ...save.customClan });
    }
    return list.sort((a, b) => b.xp - a.xp);
  }

  private getActiveClan(save: SaveData): ClanRecord | null {
    if (!save.clanId) return null;
    return this.getAllClans(save).find((c) => c.id === save.clanId) ?? null;
  }

  private addClanXp(save: SaveData, amount: number): void {
    if (!save.clanId) return;
    if (save.customClan && save.clanId === save.customClan.id) {
      save.customClan.xp += amount;
    } else {
      save.clanXpOverrides[save.clanId] = (save.clanXpOverrides[save.clanId] ?? 0) + amount;
    }
  }

  private openClansModal(): void {
    this.titleScreen.classList.remove('active');
    this.clansScreen.classList.add('active');
    this.engine.setModalOpen(true);
    this.renderClansBody();
  }

  private renderClansBody(): void {
    const save = this.getSave();
    const body = document.getElementById('clans-body')!;
    body.innerHTML = '';

    const rankedClans = this.getAllClans(save);
    const activeClan = this.getActiveClan(save);
    const activeRank = activeClan ? rankedClans.findIndex((c) => c.id === activeClan.id) + 1 : 0;

    if (this.clanTab === 'overview') {
      if (!activeClan) {
        const empty = document.createElement('div');
        empty.className = 'shop-item';
        empty.innerHTML = `
          <div class="item-name">NO CLAN JOINED YET</div>
          <div class="item-desc">Join an existing Guild or create your own Clan to unlock Clan Upgrades (+Damage%, Cheaper Eggs%, +Coins/Gems%, +Shield), invite players by name, and claim Top 5 Season Rewards!</div>
        `;
        const goBtn = document.createElement('button');
        goBtn.type = 'button';
        goBtn.className = 'comic-btn small cyan';
        goBtn.textContent = 'CREATE OR JOIN A CLAN';
        goBtn.addEventListener('click', () => {
          this.audio.play('ui');
          this.clanTab = 'create';
          document.querySelectorAll('[data-clan-tab]').forEach((b) =>
            b.classList.toggle('active', (b as HTMLElement).dataset.clanTab === 'create'),
          );
          this.renderClansBody();
        });
        empty.appendChild(goBtn);
        body.appendChild(empty);
      } else {
        const level = Math.floor(activeClan.xp / 500) + 1;
        const hex = `#${activeClan.color.toString(16).padStart(6, '0')}`;
        const banner = document.createElement('div');
        banner.className = 'result-banner';
        banner.innerHTML = `
          <div style="display:flex;align-items:center;gap:12px">
            <div class="swatch" style="width:42px;height:42px;background:${hex}"></div>
            <div>
              <div class="item-name" style="font-size:24px">[${activeClan.tag}] ${activeClan.name}</div>
              <div style="font-size:12px;color:#b8c8ee">Rank #${activeRank} · Level ${level} · ${activeClan.xp} Clan XP · ${activeClan.members} Members</div>
            </div>
          </div>
        `;
        const btnWrap = document.createElement('div');
        btnWrap.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';

        if (activeRank > 0 && activeRank <= 5) {
          const rewardAmt = activeRank === 1 ? 400 : activeRank <= 3 ? 250 : 150;
          const topBtn = document.createElement('button');
          topBtn.type = 'button';
          topBtn.className = 'comic-btn small lime';
          topBtn.textContent = save.claimedTop5Reward
            ? `TOP ${activeRank} REWARD CLAIMED`
            : `CLAIM TOP ${activeRank} REWARD (+${rewardAmt})`;
          topBtn.disabled = save.claimedTop5Reward;
          topBtn.addEventListener('click', () => {
            if (save.claimedTop5Reward) return;
            save.claimedTop5Reward = true;
            save.coins += rewardAmt;
            this.audio.play('rank_up');
            this.launchFireworksShow(3000);
            this.engine.triggerCelebrationFireworks();
            this.saveNow();
            this.refreshLobbyMeta();
            this.renderClansBody();
          });
          btnWrap.appendChild(topBtn);
        }

        const leaveBtn = document.createElement('button');
        leaveBtn.type = 'button';
        leaveBtn.className = 'comic-btn small dark';
        leaveBtn.textContent = 'LEAVE CLAN';
        leaveBtn.addEventListener('click', () => {
          this.audio.play('ui');
          save.clanId = null;
          this.saveNow();
          this.refreshLobbyMeta();
          this.renderClansBody();
        });
        btnWrap.appendChild(leaveBtn);
        banner.appendChild(btnWrap);
        body.appendChild(banner);

        // Invite Player Directly by Name (delivered to Mailbox)
        const invBox = document.createElement('div');
        invBox.className = 'settings-box';
        invBox.style.marginTop = '8px';
        invBox.innerHTML = `
          <div class="custom-label" style="margin-bottom:4px">📨 INVITE PLAYER TO CLAN BY NAME</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <input id="input-clan-invite-nick" class="comic-input" style="flex:1;min-width:160px" maxlength="14" placeholder="PLAYER NICKNAME" />
            <button id="btn-clan-send-invite" class="comic-btn small cyan" type="button">SEND CLAN INVITE</button>
          </div>
          <div id="clan-invite-status" style="font-size:11px;color:var(--lime);margin-top:4px;min-height:14px"></div>
        `;
        invBox.querySelector('#btn-clan-send-invite')!.addEventListener('click', async () => {
          const inp = invBox.querySelector('#input-clan-invite-nick') as HTMLInputElement;
          const st = invBox.querySelector('#clan-invite-status') as HTMLElement;
          const res = await sendMailToPlayer(inp.value, {
            from: save.nickname,
            fromTag: save.arcadeTag,
            type: 'clan_invite',
            title: `Clan Invite: [${activeClan.tag}] ${activeClan.name}`,
            body: `${save.nickname} invited you to join [${activeClan.tag}] ${activeClan.name} (Rank #${activeRank})!`,
            clanId: activeClan.id,
            clanName: activeClan.name,
            clanTag: activeClan.tag,
            clanColor: activeClan.color,
          });
          if (!res.ok) {
            st.style.color = '#ff8093';
            st.textContent = res.error ?? 'Could not send invite.';
          } else {
            this.audio.play('heal');
            st.style.color = 'var(--lime)';
            st.textContent = `Clan invite mailed to ${sanitizeNickname(inp.value)}! They can accept it from their Mailbox.`;
            inp.value = '';
          }
        });
        body.appendChild(invBox);

        // Clan Upgrades Grid (Extra Damage, Cheaper Eggs, Bonus Coins/Gems, Extra Shield, -Cooldown, +Grenade)
        const upTitle = document.createElement('div');
        upTitle.className = 'custom-label';
        upTitle.style.marginTop = '10px';
        upTitle.textContent = '🏰 CLAN TECH UPGRADES (PERMANENT CLAN BUFFS)';
        body.appendChild(upTitle);

        const upGrid = document.createElement('div');
        upGrid.className = 'shop-grid';
        upGrid.style.marginBottom = '10px';
        const clanUp =
          save.clanUpgrades ??
          (save.clanUpgrades = { clan_dmg: 0, clan_egg: 0, clan_coins: 0, clan_shield: 0, clan_cd: 0, clan_gren: 0 });
        for (const up of CLAN_UPGRADES) {
          const lv = clanUp[up.id] ?? 0;
          const maxed = lv >= up.maxLevel;
          const coinCost = Math.round(up.baseCoinCost * (1 + lv * 0.45));
          const gemCost = Math.round(up.baseGemCost * (1 + lv * 0.4));
          const card = document.createElement('div');
          card.className = `shop-item${maxed ? ' equipped' : ''}`;
          card.innerHTML = `
            <div class="item-head">
              <span style="font-size:26px">${up.icon}</span>
              <span class="rarity-tag ${maxed ? 'Mythic' : 'Rare'}">LV.${lv}/${up.maxLevel}</span>
            </div>
            <div class="item-name">${up.name}</div>
            <div class="item-desc">${up.desc}<br><b style="color:var(--lime)">${up.bonusPerLevelLabel} per level</b></div>
          `;
          if (maxed) {
            const maxBtn = document.createElement('button');
            maxBtn.type = 'button';
            maxBtn.className = 'comic-btn small lime';
            maxBtn.disabled = true;
            maxBtn.textContent = 'MAXED';
            card.appendChild(maxBtn);
          } else {
            const bRow = document.createElement('div');
            bRow.style.cssText = 'display:flex;gap:5px;flex-wrap:wrap';
            const cBtn = document.createElement('button');
            cBtn.type = 'button';
            cBtn.className = 'comic-btn small';
            cBtn.style.flex = '1';
            cBtn.disabled = save.coins < coinCost;
            cBtn.textContent = `🪙 ${coinCost}`;
            cBtn.addEventListener('click', () => {
              if (save.coins < coinCost) return;
              save.coins -= coinCost;
              clanUp[up.id] = lv + 1;
              this.audio.play('rank_up');
              this.saveNow();
              this.refreshLobbyMeta();
              this.renderClansBody();
            });
            const gBtn = document.createElement('button');
            gBtn.type = 'button';
            gBtn.className = 'comic-btn small cyan';
            gBtn.style.flex = '1';
            gBtn.disabled = (save.gems ?? 0) < gemCost;
            gBtn.textContent = `💎 ${gemCost}`;
            gBtn.addEventListener('click', () => {
              if ((save.gems ?? 0) < gemCost) return;
              save.gems -= gemCost;
              clanUp[up.id] = lv + 1;
              this.audio.play('rank_up');
              this.saveNow();
              this.refreshLobbyMeta();
              this.renderClansBody();
            });
            bRow.append(cBtn, gBtn);
            card.appendChild(bRow);
          }
          upGrid.appendChild(card);
        }
        body.appendChild(upGrid);
      }

      const qTitle = document.createElement('div');
      qTitle.className = 'custom-label';
      qTitle.style.marginTop = '10px';
      qTitle.textContent = 'CLAN TASKS & QUESTS (EARN COINS + CLAN XP)';
      body.appendChild(qTitle);

      const qList = document.createElement('div');
      qList.className = 'list-stack';
      for (const q of save.clanQuests) {
        const row = document.createElement('div');
        row.className = 'list-row';
        const done = q.progress >= q.target;
        row.innerHTML = `
          <div>
            <strong style="font-family:var(--font-display);font-size:18px;color:var(--cream)">${q.title}</strong>
            <div style="font-size:12px;color:#b8c8ee;margin-top:2px">Progress: ${q.progress} / ${q.target} · Reward: <span style="color:var(--yellow)">+${q.rewardCoins} Coins</span> &amp; <span style="color:var(--cyan)">+${q.rewardClanXp} Clan XP</span></div>
          </div>
        `;
        const cBtn = document.createElement('button');
        cBtn.type = 'button';
        cBtn.className = `comic-btn small ${done && !q.claimed ? 'lime' : 'dark'}`;
        cBtn.textContent = q.claimed ? 'COMPLETED' : done ? 'CLAIM REWARD' : `${q.progress}/${q.target}`;
        cBtn.disabled = !done || q.claimed;
        cBtn.addEventListener('click', () => {
          if (!done || q.claimed) return;
          q.claimed = true;
          save.coins += q.rewardCoins;
          this.addClanXp(save, q.rewardClanXp);
          this.audio.play('egg_hatch');

          if (save.clanQuests.every((item) => item.claimed)) {
            save.clanQuests = DEFAULT_CLAN_QUESTS.map((dq) => ({
              ...dq,
              progress: 0,
              claimed: false,
            }));
          }

          this.saveNow();
          this.refreshLobbyMeta();
          this.renderClansBody();
        });
        row.appendChild(cBtn);
        qList.appendChild(row);
      }
      body.appendChild(qList);
    } else if (this.clanTab === 'rankings') {
      const note = document.createElement('div');
      note.style.cssText = 'font-size:12px;color:#b8c8ee;margin-bottom:8px';
      note.innerHTML = '<strong style="color:var(--yellow)">TOP 5 CLAN SEASON REWARDS:</strong> #1 earns 400 Coins, #2–3 earn 250 Coins, #4–5 earn 150 Coins!';
      body.appendChild(note);

      const table = document.createElement('table');
      table.className = 'lb-table';
      table.innerHTML = `
        <thead>
          <tr>
            <th>#</th>
            <th>CLAN</th>
            <th>LVL</th>
            <th>CLAN XP</th>
            <th>WINS</th>
            <th>TOP 5 BONUS</th>
          </tr>
        </thead>
      `;
      const tb = document.createElement('tbody');
      rankedClans.forEach((c, idx) => {
        const rank = idx + 1;
        const tr = document.createElement('tr');
        if (save.clanId === c.id) tr.className = 'is-player';
        const lvl = Math.floor(c.xp / 500) + 1;
        const rewardText =
          rank === 1 ? '👑 +400 Coins' : rank <= 3 ? '🏆 +250 Coins' : rank <= 5 ? '⭐ +150 Coins' : '—';
        tr.innerHTML = `
          <td>#${rank}</td>
          <td><span style="color:#${c.color.toString(16).padStart(6, '0')};font-weight:700">[${c.tag}]</span> ${c.name}</td>
          <td>Lv.${lvl}</td>
          <td style="color:var(--cyan);font-weight:700">${c.xp}</td>
          <td>${c.wins}</td>
          <td style="color:var(--yellow)">${rewardText}</td>
        `;
        tb.appendChild(tr);
      });
      table.appendChild(tb);
      body.appendChild(table);
    } else {
      const canAffordClan = save.coins >= CLAN_CREATE_COST;
      const createBox = document.createElement('div');
      createBox.className = 'shop-item';
      createBox.style.marginBottom = '12px';
      createBox.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">
          <div class="item-name">CREATE YOUR OWN CLAN</div>
          <span class="tag-chip" style="color:${canAffordClan ? 'var(--lime)' : '#ff6b81'}">COST: ${CLAN_CREATE_COST} COINS (YOU HAVE ${save.coins})</span>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <input id="input-clan-tag" class="comic-input" style="width:95px" maxlength="5" placeholder="TAG" value="VRTX" />
          <input id="input-clan-name" class="comic-input" style="flex:1;min-width:160px" maxlength="20" placeholder="CLAN NAME" value="Vortex Aces" />
          <button id="btn-create-clan" class="comic-btn small ${canAffordClan ? 'lime' : 'dark'}" type="button" ${canAffordClan ? '' : 'disabled'}>CREATE (${CLAN_CREATE_COST} COINS)</button>
        </div>
        <div id="clan-create-err" style="font-size:11px;color:#ff6b81;font-weight:700">${canAffordClan ? '' : `You need at least ${CLAN_CREATE_COST} Coins to found a new Clan!`}</div>
      `;
      body.appendChild(createBox);

      createBox.querySelector('#btn-create-clan')!.addEventListener('click', () => {
        if (save.coins < CLAN_CREATE_COST) {
          const errEl = createBox.querySelector('#clan-create-err');
          if (errEl) errEl.textContent = `Not enough coins! Need ${CLAN_CREATE_COST} Coins to create a clan.`;
          return;
        }
        const tagRaw = (createBox.querySelector('#input-clan-tag') as HTMLInputElement).value
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '')
          .slice(0, 5);
        const nameRaw = (createBox.querySelector('#input-clan-name') as HTMLInputElement).value.trim().slice(0, 20);
        const tag = tagRaw.length >= 2 ? tagRaw : 'VRTX';
        const name = nameRaw.length >= 3 ? nameRaw : 'Vortex Aces';
        save.coins -= CLAN_CREATE_COST;
        const newClan: ClanRecord = {
          id: `custom_${Date.now()}`,
          tag,
          name,
          color: save.customization.topColor || 0x24e5ff,
          xp: 400,
          wins: save.wins,
          members: 1 + save.friends.length,
        };
        save.customClan = newClan;
        save.clanId = newClan.id;
        save.claimedTop5Reward = false;
        this.audio.play('rank_up');
        this.saveNow();
        this.refreshLobbyMeta();
        this.clanTab = 'overview';
        document.querySelectorAll('[data-clan-tab]').forEach((b) =>
          b.classList.toggle('active', (b as HTMLElement).dataset.clanTab === 'overview'),
        );
        this.renderClansBody();
      });

      const browseTitle = document.createElement('div');
      browseTitle.className = 'custom-label';
      browseTitle.textContent = 'JOIN AN EXISTING CLAN';
      body.appendChild(browseTitle);

      const list = document.createElement('div');
      list.className = 'list-stack';
      for (const c of rankedClans) {
        const joined = save.clanId === c.id;
        const row = document.createElement('div');
        row.className = 'list-row';
        row.innerHTML = `
          <div>
            <strong style="font-family:var(--font-display);font-size:19px;color:#${c.color.toString(16).padStart(6, '0')}">[${c.tag}] ${c.name}</strong>
            <div style="font-size:12px;color:#b8c8ee">${c.xp} Clan XP · ${c.wins} Wins · ${c.members} Members</div>
          </div>
        `;
        const jBtn = document.createElement('button');
        jBtn.type = 'button';
        jBtn.className = `comic-btn small ${joined ? 'lime' : 'cyan'}`;
        jBtn.textContent = joined ? 'JOINED' : 'JOIN';
        jBtn.disabled = joined;
        jBtn.addEventListener('click', () => {
          this.audio.play('heal');
          save.clanId = c.id;
          save.claimedTop5Reward = false;
          this.saveNow();
          this.refreshLobbyMeta();
          this.renderClansBody();
        });
        row.appendChild(jBtn);
        list.appendChild(row);
      }
      body.appendChild(list);
    }
  }

  // =========================================================
  // SEASON 1: NEON VORTEX BATTLE PASS
  // =========================================================
  private openBattlePassModal(): void {
    this.titleScreen.classList.remove('active');
    this.battlepassScreen.classList.add('active');
    this.engine.setModalOpen(true);
    document.getElementById('bp-modal-title')!.textContent = `🎫 ${SEASON_NAME.toUpperCase()}`;
    this.renderBattlePass();
  }

  private grantBattlePassTierReward(save: SaveData, tierDef: BattlePassTierDef): void {
    const r = tierDef.reward;
    if (r.type === 'coins') {
      save.coins += r.amount ?? 100;
    } else if (r.type === 'skin' && r.refId) {
      if (!save.unlockedSkins.includes(r.refId)) save.unlockedSkins.push(r.refId);
      save.equippedSkin = r.refId;
      save.customization.topColor = getSkinById(r.refId).primary;
    } else if (r.type === 'weaponSkin' && r.refId) {
      if (!save.unlockedWeaponSkins.includes(r.refId)) save.unlockedWeaponSkins.push(r.refId);
      save.equippedWeaponSkin = r.refId;
    } else if (r.type === 'trail' && r.refId) {
      if (!save.unlockedTrails.includes(r.refId)) save.unlockedTrails.push(r.refId);
      save.equippedTrail = r.refId;
    } else if (r.type === 'accessory' && r.refId) {
      const accId = r.refId as AccessoryId;
      if (!save.unlockedAccessories.includes(accId)) save.unlockedAccessories.push(accId);
      save.customization.accessory = accId;
    } else if (r.type === 'badge' && r.refId) {
      if (!save.unlockedBadges.includes(r.refId)) save.unlockedBadges.push(r.refId);
      if (save.equippedBadges.length < 3 && !save.equippedBadges.includes(r.refId)) {
        save.equippedBadges.push(r.refId);
      }
    } else if (r.type === 'egg' && r.refId) {
      const egg = getEggById(r.refId);
      if (tierDef.tier === BATTLE_PASS_TIERS.length) {
        save.coins += 350;
        if (!save.unlockedBadges.includes('badge_s1_champion')) {
          save.unlockedBadges.push('badge_s1_champion');
        }
        if (save.equippedBadges.length < 3 && !save.equippedBadges.includes('badge_s1_champion')) {
          save.equippedBadges.push('badge_s1_champion');
        }
      }
      this.pendingEggQueue.push(egg);
    }
  }

  private flushPendingEggQueue(): void {
    if (this.eggRolling || this.pendingEggQueue.length === 0) return;
    const nextEgg = this.pendingEggQueue.shift()!;
    const save = this.getSave();
    save.eggsOpened += 1;
    this.hatchPetResult(save, nextEgg);
  }

  private renderBattlePass(): void {
    const save = this.getSave();
    const prog = getBattlePassProgress(save.seasonXp);
    const claimableTiers = BATTLE_PASS_TIERS.filter(
      (t) => prog.tier >= t.tier && !save.claimedBattlePassTiers.includes(t.tier),
    );

    const banner = document.getElementById('bp-banner')!;
    banner.innerHTML = `
      <div style="flex:1;min-width:210px">
        <div style="font-family:var(--font-display);font-size:21px;color:var(--yellow);line-height:1.1">
          TIER ${prog.tier} / ${prog.maxTier} · <span style="color:var(--cyan)">${save.seasonXp} SEASON XP</span>
        </div>
        <div style="font-size:12px;color:#d6e4ff;margin:3px 0 6px">
          ${prog.tier >= prog.maxTier ? 'MAX SEASON TIER UNLOCKED!' : `${prog.currentTierXp} / ${prog.xpPerTier} XP to Tier ${prog.tier + 1} · Earn XP via Matches, Elims, Bounties & Achievements`}
        </div>
        <div class="hp-bar-outer" style="height:12px;max-width:420px">
          <div class="hp-bar-fill" style="width:${prog.pct}%;background:linear-gradient(90deg, var(--cyan), var(--magenta), var(--yellow))"></div>
        </div>
      </div>
    `;

    const claimAllBtn = document.createElement('button');
    claimAllBtn.type = 'button';
    claimAllBtn.className = `comic-btn small ${claimableTiers.length > 0 ? 'lime' : 'dark'}`;
    claimAllBtn.textContent = claimableTiers.length > 0 ? `CLAIM ALL (${claimableTiers.length})` : 'ALL CAUGHT UP';
    claimAllBtn.disabled = claimableTiers.length === 0;
    claimAllBtn.addEventListener('click', () => {
      if (claimableTiers.length === 0) return;
      for (const tierDef of claimableTiers) {
        if (!save.claimedBattlePassTiers.includes(tierDef.tier)) {
          save.claimedBattlePassTiers.push(tierDef.tier);
          this.grantBattlePassTierReward(save, tierDef);
        }
      }
      this.audio.play('rank_up');
      this.saveNow();
      this.engine.refreshLoadout();
      this.refreshLobbyMeta();
      this.renderBattlePass();
      this.flushPendingEggQueue();
    });
    banner.appendChild(claimAllBtn);

    const grid = document.getElementById('bp-track-grid')!;
    grid.innerHTML = '';

    const lookups = {
      getEgg: getEggById,
      getSkin: getSkinById,
      getWeaponSkin: getWeaponSkinById,
      getTrail: getTrailById,
      getAccessory: getAccessoryById,
      getBadge: getBadgeById,
    };

    for (const t of BATTLE_PASS_TIERS) {
      const unlocked = prog.tier >= t.tier;
      const claimed = save.claimedBattlePassTiers.includes(t.tier);
      const card = document.createElement('div');
      card.className = `bp-tier-card ${claimed ? 'claimed' : unlocked ? 'unlocked' : 'locked'}`;

      const head = document.createElement('div');
      head.className = 'item-head';
      const tierBadge = document.createElement('span');
      tierBadge.className = `rarity-tag ${t.tier >= 15 ? 'Mythic' : t.tier >= 10 ? 'Epic' : t.tier >= 5 ? 'Rare' : 'Common'}`;
      tierBadge.textContent = `TIER ${t.tier}`;
      const xpTag = document.createElement('span');
      xpTag.className = 'tag-chip';
      xpTag.style.color = claimed ? 'var(--lime)' : unlocked ? 'var(--yellow)' : '#a9b8dc';
      xpTag.textContent = claimed ? 'CLAIMED' : unlocked ? 'READY!' : `${t.xpRequired} XP`;
      head.append(tierBadge, xpTag);

      const thumbWrap = document.createElement('div');
      thumbWrap.style.cssText = 'display:flex;justify-content:center;margin:2px 0';
      const thumb = document.createElement('div');
      thumb.className = 'item-thumb';
      thumb.innerHTML = renderRewardSvg(t.reward, lookups);
      thumbWrap.appendChild(thumb);

      const name = document.createElement('div');
      name.className = 'item-name';
      name.style.fontSize = '16px';
      name.textContent = t.reward.label;

      const desc = document.createElement('div');
      desc.className = 'item-desc';
      desc.textContent = t.reward.desc;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `comic-btn small ${claimed ? 'dark' : unlocked ? 'lime' : 'dark'}`;
      btn.textContent = claimed ? 'CLAIMED' : unlocked ? 'CLAIM' : `${Math.min(save.seasonXp, t.xpRequired)}/${t.xpRequired} XP`;
      btn.disabled = !unlocked || claimed;
      btn.addEventListener('click', () => {
        if (!unlocked || claimed) return;
        save.claimedBattlePassTiers.push(t.tier);
        this.grantBattlePassTierReward(save, t);
        this.audio.play('egg_hatch');
        this.saveNow();
        this.engine.refreshLoadout();
        this.refreshLobbyMeta();
        this.renderBattlePass();
        this.flushPendingEggQueue();
      });

      card.append(head, thumbWrap, name, desc, btn);
      grid.appendChild(card);
    }
  }

  // =========================================================
  // BADGES & ACHIEVEMENTS MODAL
  // =========================================================
  private openCrateRoll(crateId: string): void {
    const crate = CRATES.find((c) => c.id === crateId);
    if (!crate) return;
    const save = this.getSave();
    const rolledRarity = rollRarityFromOdds(crate.odds);
    let rewardLabel = '';
    let isNew = false;

    if (crate.category === 'evo_gun') {
      const pool = WEAPONS.filter((w) => (w.rarity ?? 'Common') === rolledRarity);
      const picked = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : WEAPONS[WEAPONS.length - 1];
      rewardLabel = `🔫 ${picked.name} (${rolledRarity.toUpperCase()})`;
      if (!save.unlockedWeapons.includes(picked.id)) {
        save.unlockedWeapons.push(picked.id);
        isNew = true;
      } else {
        save.coins += rolledRarity === 'Evo' ? 400 : 120;
      }
    } else if (crate.category === 'melee') {
      const rollWeapon = Math.random() < 0.7;
      if (rollWeapon) {
        const pool = MELEE_WEAPONS.filter((m) => m.rarity === rolledRarity);
        const picked = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : MELEE_WEAPONS[0];
        rewardLabel = `⚔️ ${picked.name} (${rolledRarity.toUpperCase()})`;
        if (!save.unlockedMeleeWeapons) save.unlockedMeleeWeapons = ['tactical_knife'];
        if (!save.unlockedMeleeWeapons.includes(picked.id)) {
          save.unlockedMeleeWeapons.push(picked.id);
          isNew = true;
        } else {
          save.coins += 100;
        }
      } else {
        const pool = MELEE_SKINS.filter((s) => s.rarity === rolledRarity);
        const picked = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : MELEE_SKINS[0];
        rewardLabel = `🗡️ ${picked.name} (${rolledRarity.toUpperCase()} Melee Skin)`;
        if (!save.unlockedMeleeSkins) save.unlockedMeleeSkins = ['steel_edge'];
        if (!save.unlockedMeleeSkins.includes(picked.id)) {
          save.unlockedMeleeSkins.push(picked.id);
          isNew = true;
        } else {
          save.coins += 90;
        }
      }
    } else {
      // Gun Skin or Character Skin crate
      const rollGunSkin = crate.category === 'gun_skin' || (crate.category === 'evo_skin' && Math.random() < 0.55) || (crate.category === 'char_skin' && Math.random() < 0.4);
      if (rollGunSkin) {
        const pool = WEAPON_SKINS.filter((ws) => !ws.battlePassOnly && !ws.adminKillOnly && (ws.rarity ?? 'Common') === rolledRarity);
        const fallback = WEAPON_SKINS.filter((ws) => !ws.battlePassOnly && !ws.adminKillOnly && (ws.rarity ?? 'Common') !== 'Evo' && (ws.rarity ?? 'Common') !== 'Godly');
        const list = pool.length > 0 ? pool : fallback;
        const picked = list[Math.floor(Math.random() * list.length)] ?? WEAPON_SKINS[0];
        rewardLabel = `🎨 ${picked.name} (${(picked.rarity ?? rolledRarity).toUpperCase()} Gun Skin)`;
        if (!save.unlockedWeaponSkins.includes(picked.id)) {
          save.unlockedWeaponSkins.push(picked.id);
          isNew = true;
        } else {
          save.coins += rolledRarity === 'Evo' ? 350 : 95;
        }
      } else {
        const pool = SKINS.filter((s) => !s.battlePassOnly && !s.adminKillOnly && !s.tournamentOnly && (s.rarity ?? 'Common') === rolledRarity);
        const fallback = SKINS.filter((s) => !s.battlePassOnly && !s.adminKillOnly && !s.tournamentOnly && (s.rarity ?? 'Common') !== 'Evo' && (s.rarity ?? 'Common') !== 'Godly');
        const list = pool.length > 0 ? pool : fallback;
        const picked = list[Math.floor(Math.random() * list.length)] ?? SKINS[0];
        rewardLabel = `🦸 ${picked.name} (${(picked.rarity ?? rolledRarity).toUpperCase()} Suit)`;
        if (!save.unlockedSkins.includes(picked.id)) {
          save.unlockedSkins.push(picked.id);
          isNew = true;
        } else {
          save.coins += rolledRarity === 'Evo' ? 350 : 95;
        }
      }
    }

    const crateCoreBonus =
      crate.category === 'evo_gun' || crate.category === 'evo_skin'
        ? (rolledRarity === 'Evo' ? 30 : 15)
        : crate.category === 'melee'
          ? 10
          : 5;
    save.evoCores = (save.evoCores ?? 0) + crateCoreBonus;

    this.audio.play(rolledRarity === 'Evo' || rolledRarity === 'Godly' ? 'jackpot' : 'egg_hatch');
    this.saveNow();
    this.engine.refreshLoadout();
    this.refreshLobbyMeta();
    if (this.shopScreen.classList.contains('active')) this.renderShopItems();
    if (this.gunsScreen?.classList.contains('active')) this.renderGunInventory();
    if (this.adminScreen.classList.contains('active')) {
      this.renderAdminControls();
      const peakMsg = document.getElementById('peak-grant-msg');
      if (peakMsg) {
        peakMsg.style.color = 'var(--lime)';
        peakMsg.textContent = `📦 ${crate.name}: ${rewardLabel} +${crateCoreBonus} ⚛️ Evo Cores ${isNew ? '(NEW UNLOCK!)' : '(DUPLICATE +COINS)'}`;
      }
    }
    this.showBroadcastBanner(
      rolledRarity === 'Evo' || rolledRarity === 'Godly' ? 'god' : 'server',
      `📦 ${crate.name.toUpperCase()} UNBOXED!`,
      `${rewardLabel} +${crateCoreBonus} ⚛️ Evo Cores ${isNew ? '— NEW UNLOCK!' : '— DUPLICATE REFUNDED COINS!'}`,
    );
  }

  private openGunsModal(): void {
    if (!this.gunsScreen) return;
    this.titleScreen.classList.remove('active');
    this.gunsScreen.classList.add('active');
    this.engine.setModalOpen(true);
    this.renderGunInventory();
  }

  private renderGunInventory(): void {
    const save = this.getSave();
    const owned = save.unlockedWeapons ?? ['rifle'];
    const equippedId: WeaponId =
      save.equippedWeapon && owned.includes(save.equippedWeapon) ? save.equippedWeapon : (owned[0] ?? 'rifle');
    save.equippedWeapon = equippedId;
    const eqW = getWeaponById(equippedId);
    const activeWs = getEffectiveWeaponSkinForWeapon(save.equippedWeaponSkin, equippedId);
    const eqEvoLv = eqW.isEvo ? getEvoGunLevel(save, eqW.id) : 1;
    const eqStats = eqW.isEvo ? getEvoGunStats(eqW, eqEvoLv) : null;
    const eqDmg = eqStats ? eqStats.effectiveDamage : eqW.damage;
    const eqRpm = Math.round(60 / Math.max(0.045, eqStats ? eqStats.effectiveFireRate : eqW.fireRate));
    const eqReload = eqStats ? eqStats.effectiveReloadTime : eqW.reloadTime;

    const coinsEl = document.getElementById('guns-inv-coins');
    if (coinsEl) coinsEl.textContent = String(save.coins);

    const banner = document.getElementById('guns-inv-banner');
    if (banner) {
      banner.innerHTML = `
        <div style="display:flex;align-items:center;gap:12px">
          <div style="width:92px;height:56px;flex-shrink:0">${renderWeaponSvg(eqW.id, activeWs, Boolean(eqW.isEvo))}</div>
          <div>
            <div style="font-size:11px;color:var(--cyan);font-weight:800;letter-spacing:0.8px">EQUIPPED PRIMARY MATCH GUN (1-GUN LOADOUT · ${(eqW.rarity ?? 'Common').toUpperCase()}${eqW.isEvo ? ` · EVO LV.${eqEvoLv}/${MAX_EVO_LEVEL}` : ''})</div>
            <div style="font-family:var(--font-display);font-size:24px;color:#fff;line-height:1.05">${eqW.name.toUpperCase()}</div>
            <div style="font-size:11px;color:#cfe6ff">DMG ${eqDmg}${eqW.pellets > 1 ? `×${eqW.pellets}` : ''} · Fire Rate ${eqRpm} RPM · Reload ${eqReload}s · Evo Cores: <b style="color:var(--yellow)">${save.evoCores ?? 0} ⚛️</b></div>
          </div>
        </div>
        <span class="tag-chip" style="color:var(--lime)">${owned.length} / ${WEAPONS.length} OWNED</span>
      `;
    }

    const body = document.getElementById('guns-inv-body');
    if (!body) return;
    body.innerHTML = '';
    body.appendChild(this.buildEvoCoreShopBanner(save, () => this.renderGunInventory()));

    const sortByRarityDesc = (arr: typeof WEAPONS) =>
      [...arr].sort((a, b) => getItemRarityRank(b.rarity) - getItemRarityRank(a.rarity));

    const makeSection = (title: string, items: typeof WEAPONS) => {
      if (items.length === 0) return;
      const hdr = document.createElement('div');
      hdr.className = 'section-lbl';
      hdr.style.margin = '6px 0 8px';
      hdr.textContent = title;
      body.appendChild(hdr);

      const grid = document.createElement('div');
      grid.className = 'shop-grid';
      for (const w of sortByRarityDesc(items)) {
        const isOwned = owned.includes(w.id);
        const isEq = isOwned && equippedId === w.id;
        const crateOnly = Boolean(w.crateOnly || w.rarity === 'Evo' || w.rarity === 'Godly');
        const wsThumb = getEffectiveWeaponSkinForWeapon(save.equippedWeaponSkin, w.id);
        const isEvo = Boolean(w.isEvo || w.rarity === 'Evo');
        const evoLv = isEvo ? getEvoGunLevel(save, w.id) : 1;
        const evoStats = isEvo ? getEvoGunStats(w, evoLv) : null;
        const dmg = evoStats ? evoStats.effectiveDamage : w.damage;
        const rpm = Math.round(60 / Math.max(0.045, evoStats ? evoStats.effectiveFireRate : w.fireRate));
        const reload = evoStats ? evoStats.effectiveReloadTime : w.reloadTime;
        const card = this.buildShopCard({
          title: isEvo && isOwned ? `${w.name} · EVO LV.${evoLv}` : w.name,
          subtitle: isEvo
            ? `DMG ${dmg}${w.pellets > 1 ? `×${w.pellets}` : ''} · ${rpm} RPM · Reload ${reload}s · ${evoStats!.tierLabel}: ${evoStats!.fxSummary}`
            : `DMG ${dmg}${w.pellets > 1 ? `×${w.pellets}` : ''} · Fire Rate ${rpm} RPM · Reload ${reload}s · ${w.desc}`,
          badge: isEq
            ? (isEvo ? `EQUIPPED · LV.${evoLv}` : 'EQUIPPED')
            : crateOnly && !isOwned
              ? `📦 ${(w.rarity ?? 'Evo').toUpperCase()} CRATE ONLY`
              : isEvo && isOwned
                ? `⚡ EVO LV.${evoLv}/${MAX_EVO_LEVEL}`
                : `${(w.rarity ?? 'Common').toUpperCase()}`,
          thumbHtml: renderWeaponSvg(w.id, wsThumb, isEvo),
          owned: isOwned,
          equipped: isEq,
          priceLabel: isOwned ? 'EQUIP FOR MATCH' : crateOnly ? '📦 EVO GUN CRATE ONLY' : `BUY · ${w.price}`,
          canAction: isOwned ? !isEq : crateOnly ? true : save.coins >= w.price,
          onPreview: () => this.previewShopItem(w.name, isEvo ? evoStats!.fxSummary : w.desc, { weaponId: w.id, evoGunLevel: evoLv }),
          onAction: () => {
            if (isOwned) {
              save.equippedWeapon = w.id;
              this.audio.play('ui');
              this.saveNow();
              this.engine.refreshLoadout();
              this.refreshLobbyMeta();
              this.renderGunInventory();
              return;
            }
            if (crateOnly) {
              this.gunsScreen?.classList.remove('active');
              this.shopTab = 'crates';
              this.openShop('title');
              return;
            }
            if (save.coins < w.price) return;
            save.coins -= w.price;
            if (!save.unlockedWeapons) save.unlockedWeapons = ['rifle'];
            save.unlockedWeapons.push(w.id);
            save.equippedWeapon = w.id;
            this.audio.play('egg_hatch');
            this.saveNow();
            this.engine.refreshLoadout();
            this.refreshLobbyMeta();
            this.renderGunInventory();
          },
        });
        if (isEvo && isOwned) {
          const nextCost = getEvoUpgradeCost(evoLv);
          const upgBtn = document.createElement('button');
          upgBtn.type = 'button';
          upgBtn.className = `comic-btn small ${nextCost === null ? 'lime' : 'yellow'}`;
          if (nextCost === null) {
            upgBtn.textContent = '🌟 MAX APEX EVO (LV.7)';
            upgBtn.disabled = true;
          } else {
            upgBtn.textContent = `⚡ UPGRADE LV.${evoLv + 1} · ${nextCost} ⚛️ CORES`;
            upgBtn.disabled = (save.evoCores ?? 0) < nextCost;
            upgBtn.addEventListener('click', () => {
              if ((save.evoCores ?? 0) < nextCost) return;
              save.evoCores = (save.evoCores ?? 0) - nextCost;
              if (!save.evoGunLevels) save.evoGunLevels = {};
              save.evoGunLevels[w.id] = evoLv + 1;
              this.audio.play(evoLv + 1 >= MAX_EVO_LEVEL ? 'jackpot' : 'rank_up');
              this.saveNow();
              this.engine.refreshLoadout();
              this.refreshLobbyMeta();
              this.renderGunInventory();
            });
          }
          card.appendChild(upgBtn);
        }
        grid.appendChild(card);
      }
      body.appendChild(grid);
    };

    makeSection('🎒 OWNED GUNS (SORTED EVO → COMMON · CLICK TO EQUIP / UPGRADE)', WEAPONS.filter((w) => owned.includes(w.id)));
    makeSection('🛒 ARMORY & CRATE-EXCLUSIVE GUNS (SORTED EVO → COMMON)', WEAPONS.filter((w) => !owned.includes(w.id)));
  }

  private openBadgesModal(returnTo: 'title' | 'profile'): void {
    this.badgesReturnTarget = returnTo;
    this.titleScreen.classList.remove('active');
    this.badgesScreen.classList.add('active');
    this.engine.setModalOpen(true);
    document.querySelectorAll('[data-badges-tab]').forEach((b) =>
      b.classList.toggle('active', (b as HTMLElement).dataset.badgesTab === this.badgesTab),
    );
    this.renderBadgesBody();
  }

  private renderBadgesBody(): void {
    const save = this.getSave();
    syncLevelMilestoneBadges(save);
    const meta = document.getElementById('badges-meta')!;
    const lvlInfo = getPlayerLevelInfo(save.xp ?? 0);
    meta.innerHTML = `Rank: <strong style="color:var(--yellow)">${getRankLabel(save.mmr)} (${save.mmr} RP)</strong> · Level: <strong style="color:var(--lime)">LV.${lvlInfo.level}/${MAX_PLAYER_LEVEL}</strong> · Unlocked Badges: <strong style="color:var(--cyan)">${save.unlockedBadges.length} / ${BADGES.length}</strong>`;

    const body = document.getElementById('badges-body')!;
    body.innerHTML = '';

    if (this.badgesTab === 'ranks') {
      const rankHdr = document.createElement('div');
      rankHdr.className = 'section-lbl';
      rankHdr.style.marginBottom = '8px';
      rankHdr.textContent = '🏆 COMPETITIVE RANK BADGES (8 TIERS)';
      body.appendChild(rankHdr);

      const curRankLabel = getRankLabel(save.mmr);
      const rankGrid = document.createElement('div');
      rankGrid.className = 'rank-ladder-grid';
      for (const tier of RANK_TIERS) {
        const isCurrent = tier.label === curRankLabel;
        const unlocked = save.mmr >= tier.minMmr;
        const card = document.createElement('div');
        card.className = `rank-tier-card${isCurrent ? ' current' : unlocked ? '' : ' locked'}`;
        card.innerHTML = `
          <div class="rank-tier-svg">${renderRankBadgeSvg(tier.id, 54)}</div>
          <div style="font-family:var(--font-display);font-size:17px;color:${tier.color}">${tier.label.toUpperCase()}</div>
          <div style="font-size:11px;color:#cfe6ff;font-weight:700">${tier.minMmr}+ RP</div>
          <div style="font-size:10px;color:${isCurrent ? 'var(--lime)' : unlocked ? '#93c5fd' : '#7b8cb4'};font-weight:800">${isCurrent ? '★ CURRENT RANK' : unlocked ? '✓ ACHIEVED' : 'LOCKED'}</div>
        `;
        rankGrid.appendChild(card);
      }
      body.appendChild(rankGrid);

      const lvlHdr = document.createElement('div');
      lvlHdr.className = 'section-lbl';
      lvlHdr.style.margin = '10px 0 8px';
      lvlHdr.textContent = `⭐ LEVELING MILESTONES & REWARDS (MAX LEVEL ${MAX_PLAYER_LEVEL})`;
      body.appendChild(lvlHdr);

      const msList = document.createElement('div');
      msList.className = 'list-stack';
      for (const ms of LEVEL_MILESTONES) {
        const reached = lvlInfo.level >= ms.level;
        const b = getBadgeById(ms.badgeId);
        const row = document.createElement('div');
        row.className = 'list-row';
        row.style.opacity = reached ? '1' : '0.72';
        row.innerHTML = `
          <div style="display:flex;align-items:center;gap:10px">
            <div style="width:42px;height:42px;flex-shrink:0">${renderBadgeSvg(b, !reached)}</div>
            <div>
              <div style="font-family:var(--font-display);font-size:18px;color:${reached ? 'var(--yellow)' : '#cfe6ff'}">LEVEL ${ms.level} — ${ms.label.toUpperCase()}</div>
              <div style="font-size:11px;color:#b8c8ee">Rewards: +${ms.bonusCoins} Coins · +${ms.bonusGems} Gems · +${ms.bonusTickets} Tickets · Milestone Badge</div>
            </div>
          </div>
          <span class="tag-chip" style="color:${reached ? 'var(--lime)' : '#94a3b8'}">${reached ? '✓ UNLOCKED' : `LV.${lvlInfo.level}/${ms.level}`}</span>
        `;
        msList.appendChild(row);
      }
      body.appendChild(msList);
      return;
    }

    if (this.badgesTab === 'achievements') {
      const stack = document.createElement('div');
      stack.className = 'list-stack';

      for (const ach of ACHIEVEMENTS) {
        const progress = getAchievementProgress(ach, save);
        const done = progress >= ach.target;
        const claimed = save.claimedAchievements.includes(ach.id);
        const pct = Math.min(100, Math.round((progress / Math.max(1, ach.target)) * 100));
        const rewardBadge = getBadgeById(ach.rewardBadgeId);

        const row = document.createElement('div');
        row.className = 'list-row';

        const left = document.createElement('div');
        left.style.cssText = 'display:flex;align-items:center;gap:11px;flex:1;min-width:220px';

        const thumb = document.createElement('div');
        thumb.className = 'item-thumb';
        thumb.style.cssText = 'width:58px;height:58px';
        thumb.innerHTML = renderBadgeSvg(rewardBadge, !claimed);

        const info = document.createElement('div');
        info.style.flex = '1';
        info.innerHTML = `
          <div style="font-family:var(--font-display);font-size:19px;color:${claimed ? 'var(--lime)' : 'var(--yellow)'}">${ach.title}</div>
          <div style="font-size:12px;color:#c9d7ff;margin:2px 0 5px">${ach.desc}</div>
          <div class="hp-bar-outer" style="height:10px;max-width:300px">
            <div class="hp-bar-fill" style="width:${pct}%;background:linear-gradient(90deg, var(--cyan), var(--lime))"></div>
          </div>
          <div style="font-size:11px;color:#a9b8dc;margin-top:3px">
            Progress: <b>${Math.min(progress, ach.target)} / ${ach.target}</b> ·
            <span style="color:var(--yellow)">+${ach.rewardCoins} Coins</span> ·
            <span style="color:var(--cyan)">+${ach.rewardSeasonXp} Season XP</span> ·
            Badge: <b style="color:var(--cream)">${rewardBadge.name}</b>
          </div>
        `;
        left.append(thumb, info);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `comic-btn small ${claimed ? 'dark' : done ? 'lime' : 'dark'}`;
        btn.textContent = claimed ? 'CLAIMED' : done ? 'CLAIM + BADGE' : `${Math.min(progress, ach.target)}/${ach.target}`;
        btn.disabled = !done || claimed;
        btn.addEventListener('click', () => {
          if (!done || claimed) return;
          save.claimedAchievements.push(ach.id);
          save.coins += ach.rewardCoins;
          save.seasonXp += ach.rewardSeasonXp;
          if (!save.unlockedBadges.includes(ach.rewardBadgeId)) {
            save.unlockedBadges.push(ach.rewardBadgeId);
          }
          if (save.equippedBadges.length < 3 && !save.equippedBadges.includes(ach.rewardBadgeId)) {
            save.equippedBadges.push(ach.rewardBadgeId);
          }
          this.audio.play('rank_up');
          if (rewardBadge.tier === 'Gold' || rewardBadge.tier === 'Mythic' || rewardBadge.tier === 'Season') {
            this.launchFireworksShow(3000);
            this.engine.triggerCelebrationFireworks();
          }
          this.saveNow();
          this.refreshLobbyMeta();
          this.renderBadgesBody();
        });

        row.append(left, btn);
        stack.appendChild(row);
      }
      body.appendChild(stack);
    } else {
      const note = document.createElement('div');
      note.style.cssText = 'font-size:12px;color:#b8c8ee;margin-bottom:8px';
      note.textContent = 'Equip up to 3 unlocked Badges to showcase them on your Main Menu Lobby Card!';
      body.appendChild(note);

      const grid = document.createElement('div');
      grid.className = 'badge-grid';

      for (const b of BADGES) {
        const unlocked = save.unlockedBadges.includes(b.id);
        const equipped = save.equippedBadges.includes(b.id);

        const card = document.createElement('div');
        card.className = `badge-card ${equipped ? 'equipped' : !unlocked ? 'locked' : ''}`;

        const ico = document.createElement('div');
        ico.className = 'item-thumb';
        ico.style.cssText = 'width:68px;height:68px';
        ico.innerHTML = renderBadgeSvg(b, !unlocked);

        const tier = document.createElement('span');
        tier.className = `rarity-tag ${b.tier === 'Mythic' ? 'Mythic' : b.tier === 'Season' ? 'Epic' : b.tier === 'Gold' ? 'Rare' : 'Common'}`;
        tier.textContent = b.tier.toUpperCase();

        const name = document.createElement('div');
        name.className = 'item-name';
        name.style.fontSize = '16px';
        name.textContent = b.name;

        const desc = document.createElement('div');
        desc.className = 'item-desc';
        desc.textContent = b.desc;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `comic-btn small ${equipped ? 'lime' : unlocked ? 'cyan' : 'dark'}`;
        btn.style.width = '100%';
        btn.textContent = !unlocked ? 'LOCKED' : equipped ? 'EQUIPPED (REMOVE)' : 'SHOWCASE';
        btn.disabled = !unlocked;
        btn.addEventListener('click', () => {
          if (!unlocked) return;
          this.audio.play('ui');
          if (equipped) {
            save.equippedBadges = save.equippedBadges.filter((id) => id !== b.id);
          } else {
            if (save.equippedBadges.length >= 3) {
              save.equippedBadges.shift();
            }
            save.equippedBadges.push(b.id);
          }
          this.saveNow();
          this.refreshLobbyMeta();
          this.renderBadgesBody();
        });

        card.append(ico, tier, name, desc, btn);
        grid.appendChild(card);
      }
      body.appendChild(grid);
    }
  }

  // =========================================================
  // CAREER STATS, WEAPON MASTERY, TITLES & MATCH HISTORY
  // =========================================================
  private openCareerModal(): void {
    this.titleScreen.classList.remove('active');
    this.careerScreen.classList.add('active');
    this.engine.setModalOpen(true);
    document.querySelectorAll('[data-career-tab]').forEach((b) =>
      b.classList.toggle('active', (b as HTMLElement).dataset.careerTab === this.careerTab),
    );
    this.renderCareerBody();
  }

  private renderCareerBody(): void {
    const save = this.getSave();
    const body = document.getElementById('career-body');
    if (!body) return;
    body.innerHTML = '';

    const cs = { ...DEFAULT_CAREER_STATS, ...(save.careerStats ?? {}) };
    const mastery = save.weaponMastery ?? DEFAULT_WEAPON_MASTERY;
    const unlockedTitles = save.unlockedTitles ?? ['vortex_rookie'];
    const equippedTitle = save.equippedTitle ?? 'vortex_rookie';
    const history = save.matchHistory ?? [];

    if (this.careerTab === 'stats') {
      const acc =
        cs.totalShotsFired > 0
          ? Math.round((cs.totalShotsHit / Math.max(1, cs.totalShotsFired)) * 100)
          : 0;
      const winRate =
        save.matches > 0 ? Math.round((save.wins / Math.max(1, save.matches)) * 100) : 0;
      const kd = (save.totalElims / Math.max(1, save.matches - save.wins)).toFixed(2);
      const grid = document.createElement('div');
      grid.className = 'highlights-strip';
      const cards: Array<[string, string, string]> = [
        ['MATCHES PLAYED', String(save.matches), 'var(--cream)'],
        ['VICTORIES (WIN %)', `${save.wins} (${winRate}%)`, 'var(--yellow)'],
        ['TOTAL ELIMS (K/D)', `${save.totalElims} (${kd})`, 'var(--cyan)'],
        ['ACCURACY %', `${acc}% (${cs.totalShotsHit}/${cs.totalShotsFired})`, 'var(--lime)'],
        ['HEADSHOTS', String(cs.totalHeadshots), 'var(--orange)'],
        ['TOTAL DAMAGE', cs.totalDamage.toLocaleString(), 'var(--magenta)'],
        ['BEST KILL STREAK', String(cs.bestKillStreak), 'var(--yellow)'],
        ['ASSISTS / PLATES', `${cs.totalAssists} / ${cs.totalPlatesUsed}`, 'var(--cyan)'],
        ['DISTANCE TRAVELED', `${cs.totalDistanceM.toLocaleString()}m`, 'var(--lime)'],
        ['ABILITIES CAST', String(cs.totalAbilitiesUsed), 'var(--purple)'],
        ['DAILY STREAK', `🔥 ${save.dailyStreak ?? 1} ${(save.dailyStreak ?? 1) === 1 ? 'DAY' : 'DAYS'}`, 'var(--yellow)'],
        ['SEASON XP', String(save.seasonXp), 'var(--cyan)'],
      ];
      for (const [lbl, val, col] of cards) {
        const card = document.createElement('div');
        card.className = 'hl-card';
        card.innerHTML = `<div class="hl-val" style="color:${col};font-size:20px">${val}</div><div class="hl-lbl">${lbl}</div>`;
        grid.appendChild(card);
      }
      body.appendChild(grid);
    } else if (this.careerTab === 'mastery') {
      const stack = document.createElement('div');
      stack.className = 'list-stack';
      for (const w of WEAPONS) {
        const rec = mastery[w.id] ?? { xp: 0, level: 1, elims: 0 };
        const nextXp = rec.level * 120;
        const pct = Math.min(100, Math.round(((rec.xp % 120) / 120) * 100));
        const row = document.createElement('div');
        row.className = 'list-row';
        row.innerHTML = `
          <div style="flex:1;min-width:220px">
            <div style="font-family:var(--font-display);font-size:19px;color:var(--yellow)">${w.name} · <span style="color:var(--cyan)">LV.${rec.level}</span></div>
            <div style="font-size:12px;color:#c9d7ff;margin:2px 0 5px">${rec.elims} Eliminations · ${rec.xp} / ${nextXp} Mastery XP</div>
            <div class="hp-bar-outer" style="height:10px;max-width:320px">
              <div class="hp-bar-fill" style="width:${pct}%;background:linear-gradient(90deg, var(--yellow), var(--orange))"></div>
            </div>
          </div>
          <span class="tag-chip" style="color:var(--lime)">MASTERY TIER ${rec.level}</span>
        `;
        stack.appendChild(row);
      }
      body.appendChild(stack);
    } else if (this.careerTab === 'titles') {
      const grid = document.createElement('div');
      grid.className = 'badge-grid';
      for (const t of PLAYER_TITLES) {
        const unlocked = unlockedTitles.includes(t.id);
        const equipped = equippedTitle === t.id;
        const card = document.createElement('div');
        card.className = `badge-card ${equipped ? 'equipped' : !unlocked ? 'locked' : ''}`;
        card.innerHTML = `
          <div style="font-family:var(--font-display);font-size:20px;color:${t.color}">${t.label}</div>
          <div class="item-desc">${t.desc}</div>
        `;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `comic-btn small ${equipped ? 'lime' : unlocked ? 'cyan' : 'dark'}`;
        btn.style.width = '100%';
        btn.disabled = !unlocked || equipped;
        btn.textContent = !unlocked ? 'LOCKED' : equipped ? 'EQUIPPED' : 'EQUIP TITLE';
        btn.addEventListener('click', () => {
          if (!unlocked) return;
          save.equippedTitle = t.id;
          this.audio.play('ui');
          this.saveNow();
          this.refreshLobbyMeta();
          this.renderCareerBody();
        });
        card.appendChild(btn);
        grid.appendChild(card);
      }
      body.appendChild(grid);
    } else {
      if (history.length === 0) {
        const empty = document.createElement('div');
        empty.style.cssText = 'text-align:center;padding:24px;color:#b8c8ee;font-size:13px';
        empty.textContent = 'No completed matches logged yet. Play a match to record your Combat History!';
        body.appendChild(empty);
        return;
      }
      const stack = document.createElement('div');
      stack.className = 'list-stack';
      for (const h of history) {
        const row = document.createElement('div');
        row.className = 'list-row';
        const dt = new Date(h.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        row.innerHTML = `
          <div>
            <strong style="font-family:var(--font-display);font-size:18px;color:${h.victory ? 'var(--lime)' : 'var(--yellow)'}">
              ${h.victory ? '🏆 VICTORY' : `#${h.placement} / ${h.totalPlayers}`} · ${h.mode.toUpperCase()}
            </strong>
            <div style="font-size:11px;color:#b8c8ee">${getMapById(h.mapId).name} · ${dt}</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <span class="tag-chip" style="color:var(--cyan)">${h.elims} ELIMS</span>
            <span class="tag-chip" style="color:var(--orange)">${h.damage} DMG</span>
            <span class="tag-chip" style="color:var(--lime)">${h.accuracyPct}% ACC</span>
          </div>
        `;
        stack.appendChild(row);
      }
      body.appendChild(stack);
    }
  }

  // =========================================================
  // POST-MATCH HIGHLIGHTS, RP & PERSISTENT GLOBAL / LOCAL LEADERBOARD
  // =========================================================
  private startLiveLeaderboardLoop(): void {
    window.clearInterval(this.lbTimerId);
    // Persistent leaderboards never randomly shuffle names or stats; positions only change when a player overtakes them!
    const timerEl = document.getElementById('lb-live-timer');
    if (timerEl) {
      timerEl.textContent = 'PERSISTENT · VERIFIED';
    }
  }

  private openLeaderboardOnly(): void {
    const save = this.getSave();
    this.resultScreen.classList.remove('victory-celebration');
    const c = getServerCountryById(save.selectedCountry);
    document.getElementById('result-title')!.textContent =
      this.lbScope === 'local' ? `${c.flag} ${c.name.toUpperCase()} LEADERBOARD` : '🌍 GLOBAL LEADERBOARD';
    document.getElementById('result-summary-box')!.style.display = 'none';
    document.getElementById('result-highlights-strip')!.style.display = 'none';
    const recapBox = document.getElementById('result-damage-recap');
    if (recapBox) recapBox.style.display = 'none';
    document.getElementById('result-rp-card')!.style.display = 'none';
    document.getElementById('rankup-banner')!.classList.remove('active');
    document.getElementById('btn-play-again')!.textContent = 'PLAY NOW';
    this.renderServerSelector();
    this.renderLeaderboardTable(save);
    this.titleScreen.classList.remove('active');
    this.resultScreen.classList.add('active');
  }

  private showMatchSummary(summary: MatchSummary): void {
    const save = this.getSave();
    this.resultScreen.classList.toggle('victory-celebration', Boolean(summary.victory));
    const rankEmblem = document.getElementById('result-rank-emblem');
    if (rankEmblem) rankEmblem.innerHTML = renderRankBadgeSvg(summary.newMmr, 46);
    const vicSub = document.getElementById('result-victory-sub');
    if (vicSub && summary.victory) {
      vicSub.textContent = `${summary.elims} Eliminations · +${summary.coinsEarned} Coins · +${summary.gemsEarned} Gems · ${summary.rankLabel} (${summary.newMmr} RP)`;
    }
    const isTeams = summary.mode === 'teams' || (summary.mode === 'private' && summary.teamWon !== undefined);
    document.getElementById('result-title')!.textContent = summary.victory
      ? isTeams
        ? 'SQUAD VICTORY!'
        : summary.mode === 'bounty'
          ? '🎯 BOUNTY HUNTER VICTORY!'
          : summary.mode === 'boss_raid'
            ? '👹 BOSS TITAN VANQUISHED!'
            : summary.mode === 'apex_spire'
              ? `🗼 FLOOR ${summary.towerFloor ?? 1} CLEARED!`
              : summary.mode === 'training'
                ? 'RANGE SESSION COMPLETE'
                : 'ARENA VICTORY!'
      : summary.mode === 'boss_raid'
        ? '👹 RAID COMPLETE'
        : summary.mode === 'apex_spire'
          ? summary.towerCleared
            ? `🗼 REACHED FLOOR ${summary.towerFloor ?? 1}!`
            : `🗼 FLOOR ${summary.towerFloor ?? 1} FAILED`
          : 'MATCH COMPLETE';
    const playAgainBtn = document.getElementById('btn-play-again')!;
    if (summary.mode === 'apex_spire') {
      const fl = summary.towerFloor ?? 1;
      if (summary.victory) {
        const nextFl = fl + 1;
        this.engine.setTowerFloor(nextFl);
        playAgainBtn.textContent = `⬆️ NEXT FLOOR (FL.${nextFl})`;
      } else {
        this.engine.setTowerFloor(fl);
        playAgainBtn.textContent = `🔁 RETRY FLOOR ${fl}`;
      }
    } else {
      playAgainBtn.textContent = 'PLAY AGAIN';
    }
    document.getElementById('result-summary-box')!.style.display = 'flex';
    document.getElementById('result-highlights-strip')!.style.display = 'grid';
    document.getElementById('result-rp-card')!.style.display = 'block';

    document.getElementById('result-placement')!.textContent = summary.victory
      ? '#1 VICTORY!'
      : `#${summary.placement} / ${summary.totalPlayers}`;
    document.getElementById('result-highlight-badge')!.textContent = summary.dropSpecialWinner
      ? `🎁 DROP SPECIAL CLAIMED BY ${summary.dropSpecialWinner}`
      : summary.raidLootLabel
        ? `🎁 ${summary.raidLootLabel}`
        : summary.mode === 'apex_spire'
          ? `🗼 TOWER FLOOR ${summary.towerFloor ?? 1} · BEST FL.${summary.towerBestFloor ?? 1}`
          : summary.highlightTag;
    const bountyNote =
      summary.mode === 'bounty'
        ? ` · 🎯 Bounties: ${summary.bountyElims ?? 0} (+${summary.bountyGemsEarned ?? 0} 💎)`
        : '';
    document.getElementById('result-map-line')!.textContent =
      summary.mode === 'apex_spire'
        ? `Tower: Apex Spire · Floor ${summary.towerFloor ?? 1}`
        : `Map: ${getMapById(summary.mapId).name}${bountyNote}`;

    document.getElementById('res-elims')!.textContent = String(summary.elims);
    document.getElementById('res-dmg')!.textContent = String(summary.damageDealt);
    document.getElementById('res-combo')!.textContent = `${summary.bestCombo}x`;
    document.getElementById('res-coins')!.textContent = `+${summary.coinsEarned}`;
    const resGems = document.getElementById('res-gems');
    if (resGems) resGems.textContent = `+${summary.gemsEarned ?? 0}`;
    const resXp = document.getElementById('res-xp');
    if (resXp) resXp.textContent = `+${summary.xpEarned ?? 0}`;
    document.getElementById('res-sxp')!.textContent = `+${summary.seasonXpEarned ?? 0}`;

    const mins = Math.floor(summary.survivalTimeSec / 60);
    const secs = summary.survivalTimeSec % 60;
    document.getElementById('hl-survival')!.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    const accEl = document.getElementById('hl-acc');
    if (accEl) accEl.textContent = `${summary.accuracyPct}%`;
    const hsEl = document.getElementById('hl-hs');
    if (hsEl) hsEl.textContent = String(summary.headshots);
    const distEl = document.getElementById('hl-dist');
    if (distEl) distEl.textContent = `${summary.distanceTraveled}m`;
    const abEl = document.getElementById('hl-abilities');
    if (abEl) abEl.textContent = String(summary.abilitiesUsed);
    const astEl = document.getElementById('hl-assists');
    if (astEl) astEl.textContent = `${summary.assists} / ${summary.platesUsed}`;
    document.getElementById('hl-drops')!.textContent = String(summary.supplyDropsOpened);
    document.getElementById('hl-streak')!.textContent = String(summary.peakKillStreak);
    document.getElementById('hl-barriers')!.textContent = String(summary.barriersShattered);

    const recapBox = document.getElementById('result-damage-recap');
    if (recapBox) {
      const recap = summary.damageRecap ?? [];
      if (recap.length > 0) {
        recapBox.style.display = 'flex';
        recapBox.innerHTML =
          `<span style="font-weight:700;color:#b8c8ee">INCOMING DAMAGE RECAP:</span>` +
          recap
            .map((r) => `<span class="tag-chip">${r.source}: <b style="color:var(--magenta)">-${r.amount}</b></span>`)
            .join('');
      } else {
        recapBox.style.display = 'none';
      }
    }

    const prog = getRankProgress(summary.newMmr);
    const oldProg = getRankProgress(summary.oldMmr);
    const sign = summary.mmrDelta >= 0 ? '+' : '';
    const deltaEl = document.getElementById('rp-delta-badge')!;
    deltaEl.textContent = `${sign}${summary.mmrDelta} RP`;
    deltaEl.classList.toggle('neg', summary.mmrDelta < 0);

    document.getElementById('rp-tier-title')!.textContent = `${summary.rankLabel.toUpperCase()} · ${summary.newMmr} RP`;
    document.getElementById('rp-next-label')!.textContent = prog.nextLabel
      ? `Next: ${prog.nextLabel} (${prog.rpToNext} RP needed)`
      : 'MAX TIER REACHED!';

    const breakdownEl = document.getElementById('rp-breakdown')!;
    breakdownEl.innerHTML = `
      <span class="odd-pill">Placement: ${summary.rpPlacementBonus >= 0 ? '+' : ''}${summary.rpPlacementBonus} RP</span>
      <span class="odd-pill">Elims (${summary.elims}): +${summary.rpElimBonus} RP</span>
      <span class="odd-pill">Combo Bonus: +${summary.rpComboBonus} RP</span>
    `;

    const barFill = document.getElementById('rp-bar-fill')!;
    barFill.style.transition = 'none';
    barFill.style.width = `${summary.rankedUp ? 0 : oldProg.pct}%`;
    void barFill.offsetWidth;
    barFill.style.transition = 'width 0.95s cubic-bezier(0.22, 1, 0.36, 1)';
    window.setTimeout(() => {
      barFill.style.width = `${prog.pct}%`;
    }, 60);

    const rankupBanner = document.getElementById('rankup-banner')!;
    if (summary.rankedUp) {
      document.getElementById('rankup-sub')!.textContent =
        `${summary.oldRankLabel} → ${summary.rankLabel} (${summary.newMmr} RP)`;
      rankupBanner.classList.remove('active');
      void rankupBanner.offsetWidth;
      rankupBanner.classList.add('active');
      this.playRankUpCinema(summary.oldRankLabel, summary.rankLabel, summary.newMmr);
    } else {
      rankupBanner.classList.remove('active');
    }

    if (summary.victory || summary.rankedUp || summary.newMmr >= 1500) {
      this.launchFireworksShow(summary.victory ? 3800 : 3000);
    }

    this.renderLeaderboardTable(save);
    this.resultScreen.classList.add('active');
  }

  private launchFireworksShow(durationMs = 3400): void {
    const canvas = document.getElementById('celebration-fireworks-canvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    canvas.style.display = 'block';
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    this.fireworksUntil = Math.max(this.fireworksUntil, performance.now() + durationMs);
    if (this.fireworksActive) return;
    this.fireworksActive = true;

    const palette = ['#ffd62e', '#24e5ff', '#ff3b9a', '#39f076', '#a855f7', '#ff7b24', '#ffffff'];
    interface Rocket {
      x: number;
      y: number;
      vx: number;
      vy: number;
      targetY: number;
      color: string;
    }
    interface Spark {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      maxLife: number;
      size: number;
      color: string;
    }
    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];
    let spawnAccum = 0.25;
    let lastTs = performance.now();

    const spawnRocket = () => {
      const w = canvas.width;
      const h = canvas.height;
      const color = palette[Math.floor(Math.random() * palette.length)];
      rockets.push({
        x: w * (0.14 + Math.random() * 0.72),
        y: h + 12,
        vx: (Math.random() - 0.5) * 110,
        vy: -(h * (0.68 + Math.random() * 0.35)),
        targetY: h * (0.14 + Math.random() * 0.36),
        color,
      });
    };

    const isCompactFx = this.isTouchDevice || window.innerWidth <= 1024;
    const explode = (rx: number, ry: number, baseColor: string) => {
      const count = isCompactFx ? 16 : 44;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.24;
        const spd = 110 + Math.random() * 260;
        sparks.push({
          x: rx,
          y: ry,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.9 + Math.random() * 0.55,
          maxLife: 1.45,
          size: 4.2 + Math.random() * 4.2,
          color: i % 4 === 0 ? '#ffffff' : baseColor,
        });
      }
    };

    // Launch initial celebratory volley immediately
    spawnRocket();
    spawnRocket();
    spawnRocket();
    spawnRocket();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;
      if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }

      if (now < this.fireworksUntil) {
        spawnAccum += dt;
        if (spawnAccum >= 0.28) {
          spawnAccum = 0;
          spawnRocket();
        }
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.vy += 260 * dt;
        ctx.save();
        ctx.fillStyle = r.color;
        if (!isCompactFx) {
          ctx.shadowColor = r.color;
          ctx.shadowBlur = 12;
        }
        ctx.beginPath();
        ctx.arc(r.x, r.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (r.y <= r.targetY || r.vy >= -40) {
          explode(r.x, r.y, r.color);
          rockets.splice(i, 1);
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life -= dt;
        if (s.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        s.vx *= Math.exp(-2.1 * dt);
        s.vy = s.vy * Math.exp(-2.1 * dt) + 190 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const alpha = Math.max(0, s.life / s.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        if (!isCompactFx) {
          ctx.shadowColor = s.color;
          ctx.shadowBlur = 10;
        }
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * (0.45 + alpha * 0.55), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (now < this.fireworksUntil || rockets.length > 0 || sparks.length > 0) {
        requestAnimationFrame(step);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        canvas.style.display = 'none';
        this.fireworksActive = false;
      }
    };
    requestAnimationFrame(step);
  }

  private playRankUpCinema(oldRank: string, newRank: string, newMmr: number): void {
    const overlay = document.getElementById('rankup-cinema-overlay');
    if (!overlay) return;
    const tierEl = document.getElementById('rankup-cinema-tier');
    const rpEl = document.getElementById('rankup-cinema-rp');
    const emblemIconEl = document.getElementById('rankup-cinema-emblem-icon') ?? document.getElementById('rankup-cinema-emblem');
    if (tierEl) tierEl.textContent = `${oldRank.toUpperCase()} → ${newRank.toUpperCase()}`;
    if (rpEl) rpEl.textContent = `${newMmr.toLocaleString()} RP · NEW DIVISION UNLOCKED!`;
    if (emblemIconEl) {
      emblemIconEl.textContent = newRank.includes('Legend') ? '👑' : newRank.includes('Diamond') ? '💎' : newRank.includes('Gold') ? '🏆' : '⚡';
    }

    // Re-trigger staged entrance CSS animations cleanly every time
    overlay.classList.remove('active');
    void overlay.offsetWidth;
    overlay.classList.add('active');

    this.audio.play('rank_up');
    this.launchFireworksShow(4200);
    this.engine.triggerCelebrationFireworks();

    const canvas = document.getElementById('rankup-confetti-canvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const colors = ['#ffd62e', '#24e5ff', '#ff3b9a', '#39f076', '#a855f7', '#ffffff'];
    interface RankParticle {
      kind: 'confetti' | 'spark' | 'star';
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      rot: number;
      vrot: number;
      spinPhase: number;
      life: number;
      maxLife: number;
      color: string;
    }

    const particles: RankParticle[] = [];
    const spawnBurst = (cx: number, cy: number, count: number, speedMult = 1) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (3.5 + Math.random() * 11) * speedMult;
        const roll = Math.random();
        const kind: RankParticle['kind'] = roll < 0.56 ? 'confetti' : roll < 0.85 ? 'spark' : 'star';
        particles.push({
          kind,
          x: cx + (Math.random() - 0.5) * 40,
          y: cy + (Math.random() - 0.5) * 30,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 4.2,
          size: kind === 'confetti' ? 6 + Math.random() * 8 : kind === 'star' ? 5 + Math.random() * 6 : 2.5 + Math.random() * 3.5,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.28,
          spinPhase: Math.random() * Math.PI * 2,
          life: kind === 'confetti' ? 140 + Math.random() * 45 : 65 + Math.random() * 35,
          maxLife: 160,
          color: colors[Math.floor(Math.random() * colors.length)],
        });
      }
    };

    // Initial centerpiece blast + delayed side firework pops
    spawnBurst(canvas.width * 0.5, canvas.height * 0.45, 95, 1.15);

    let frames = 0;
    const tick = () => {
      if (!overlay.classList.contains('active') || frames > 210) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }
      frames++;
      if (frames === 18) spawnBurst(canvas.width * 0.24, canvas.height * 0.36, 48, 0.92);
      if (frames === 34) spawnBurst(canvas.width * 0.76, canvas.height * 0.36, 48, 0.92);
      if (frames === 54) spawnBurst(canvas.width * 0.5, canvas.height * 0.3, 55, 1.0);

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.988;
        p.vy += p.kind === 'confetti' ? 0.24 : 0.16;
        p.rot += p.vrot;
        p.spinPhase += 0.22;
        p.life -= 1;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        const alpha = Math.min(1, p.life / 30);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.kind === 'confetti') {
          const flutter = 0.35 + Math.abs(Math.cos(p.spinPhase)) * 0.65;
          ctx.fillRect(-p.size * 0.5, -p.size * 0.3 * flutter, p.size, p.size * 0.6 * flutter);
        } else if (p.kind === 'star') {
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          for (let s = 0; s < 4; s++) {
            const a = (s * Math.PI) / 2;
            ctx.lineTo(Math.cos(a) * p.size, Math.sin(a) * p.size);
            ctx.lineTo(Math.cos(a + Math.PI / 4) * p.size * 0.35, Math.sin(a + Math.PI / 4) * p.size * 0.35);
          }
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 9;
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  private renderLeaderboardTable(save: SaveData): void {
    const clan = this.getActiveClan(save);
    const country = getServerCountryById(save.selectedCountry);
    const isLocal = this.lbScope === 'local';

    const titleEl = document.getElementById('result-title');
    if (titleEl && document.getElementById('result-summary-box')!.style.display === 'none') {
      titleEl.textContent = isLocal ? `${country.flag} ${country.name.toUpperCase()} LEADERBOARD` : '🌍 GLOBAL LEADERBOARD';
    }

    const baseList = isLocal ? getLocalLeaderboard(save.selectedCountry) : getGlobalLeaderboard();
    const rivalRows = baseList.map((r) => ({
      name: r.name,
      mmr: r.mmr,
      wins: r.wins,
      totalElims: r.totalElims,
      isPlayer: false,
    }));

    const localProfiles = isLocal
      ? []
      : listSavedProfiles()
          .filter((p) => p.nickname !== save.nickname)
          .map((p) => ({
            name: p.nickname,
            mmr: p.mmr,
            wins: p.wins,
            totalElims: p.totalElims,
            isPlayer: false,
          }));

    const playerLabel = clan ? `[${clan.tag}] ${save.nickname} (YOU)` : `${save.nickname} (YOU)`;
    const rows = [
      ...rivalRows,
      ...localProfiles,
      {
        name: playerLabel,
        mmr: save.mmr,
        wins: save.wins,
        totalElims: save.totalElims,
        isPlayer: true,
      },
    ].sort((a, b) => {
      const diff =
        this.lbSort === 'kills'
          ? b.totalElims - a.totalElims
          : this.lbSort === 'wins'
            ? b.wins - a.wins
            : b.mmr - a.mmr;
      if (diff !== 0) return diff;
      if (a.isPlayer !== b.isPlayer) return a.isPlayer ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    const tbody = document.getElementById('leaderboard-body')!;
    tbody.innerHTML = '';
    rows.forEach((row, idx) => {
      const tr = document.createElement('tr');
      if (row.isPlayer) tr.className = 'is-player';
      const top10Crown = !isLocal && idx < 10 ? '👑 ' : '';
      tr.innerHTML = `
        <td>#${idx + 1}</td>
        <td>${top10Crown}${row.name}</td>
        <td>${getRankLabel(row.mmr)}</td>
        <td>${row.totalElims}</td>
        <td style="color:var(--yellow);font-weight:700">${row.wins}</td>
        <td style="color:var(--cyan);font-weight:700">${row.mmr}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  // =========================================================
  // COMPETITIVE 8-PLAYER TOURNAMENT BRACKET MODE
  // =========================================================
  private openTournamentModal(): void {
    const save = this.getSave();
    if (!this.tournamentBracket) {
      this.tournamentBracket = this.createTournamentBracket(save);
    }
    this.titleScreen.classList.remove('active');
    this.resultScreen.classList.remove('active');
    this.tournamentScreen.classList.add('active');
    this.engine.setModalOpen(true);
    this.renderTournamentBracket();
  }

  private createTournamentBracket(save: SaveData): TournamentBracketState {
    const botProfiles = getBotProfiles();
    const countryBots = getServerCountryById(save.selectedCountry).localBotNames;
    const candidatePool: Array<{ name: string; mmr: number; weapon: WeaponId }> = [];
    const seen = new Set<string>([save.nickname.toLowerCase()]);

    const pushBot = (name: string, mmr: number, weapon: WeaponId) => {
      const clean = name.trim();
      if (!clean || seen.has(clean.toLowerCase())) return;
      seen.add(clean.toLowerCase());
      candidatePool.push({ name: clean, mmr, weapon });
    };

    for (const bp of botProfiles) {
      pushBot(bp.name, bp.mmr, bp.favoriteWeapon);
    }
    for (const r of RIVAL_LEADERBOARD) {
      pushBot(r.name, r.mmr, WEAPONS[candidatePool.length % WEAPONS.length].id);
    }
    for (const n of countryBots) {
      pushBot(n, 980 + (candidatePool.length * 73) % 720, WEAPONS[candidatePool.length % WEAPONS.length].id);
    }

    // Pick 7 diverse ranked opponents around/above player MMR
    const bots = candidatePool.slice(0, 7);
    const rawContenders: TournamentContender[] = [
      {
        id: 'player',
        name: save.nickname,
        mmr: save.mmr,
        rankLabel: getRankLabel(save.mmr),
        seed: 1,
        isPlayer: true,
        weapon: this.engine.getGameStateSnapshot().activeWeapon,
        paletteIndex: 0,
        eliminated: false,
      },
      ...bots.map((b, i) => ({
        id: `t_bot_${i}_${Date.now()}`,
        name: b.name,
        mmr: b.mmr,
        rankLabel: getRankLabel(b.mmr),
        seed: i + 2,
        isPlayer: false,
        weapon: b.weapon,
        paletteIndex: i + 1,
        eliminated: false,
      })),
    ];

    rawContenders.sort((a, b) => b.mmr - a.mmr);
    rawContenders.forEach((c, idx) => {
      c.seed = idx + 1;
    });

    const roundMaps: [typeof MAPS[number]['id'], typeof MAPS[number]['id'], typeof MAPS[number]['id']] = [
      save.selectedMap || 'colosseum',
      save.selectedMap === 'cyber' ? 'skyline' : 'cyber',
      save.selectedMap === 'void' ? 'magma' : 'void',
    ];

    // Standard 8-seed bracket pairing: (1v8), (4v5), (2v7), (3v6)
    const pairs: Array<[number, number]> = [
      [0, 7],
      [3, 4],
      [1, 6],
      [2, 5],
    ];
    const matches: TournamentMatch[] = [
      ...pairs.map(([ia, ib], slot) => ({
        id: `r1_m${slot}`,
        round: 1 as const,
        slot,
        a: rawContenders[ia],
        b: rawContenders[ib],
        winnerId: null,
        mapId: roundMaps[0],
        completed: false,
      })),
      { id: 'r2_m0', round: 2, slot: 0, a: null, b: null, winnerId: null, mapId: roundMaps[1], completed: false },
      { id: 'r2_m1', round: 2, slot: 1, a: null, b: null, winnerId: null, mapId: roundMaps[1], completed: false },
      { id: 'r3_m0', round: 3, slot: 0, a: null, b: null, winnerId: null, mapId: roundMaps[2], completed: false },
    ];

    return {
      id: `tourney_${Date.now()}`,
      status: 'ready',
      currentRound: 1,
      contenders: rawContenders,
      matches,
      playerEliminatedRound: null,
      lastRoundMessage: '8 contenders seeded! Win 3 elimination rounds to claim the Grand Champion Aura Skin!',
    };
  }

  private getPlayerTournamentMatch(bracket: TournamentBracketState, round: 1 | 2 | 3): TournamentMatch | null {
    return (
      bracket.matches.find(
        (m) => m.round === round && ((m.a && m.a.isPlayer) || (m.b && m.b.isPlayer)),
      ) ?? null
    );
  }

  private simulateBotMatch(match: TournamentMatch): void {
    if (match.completed || !match.a || !match.b) return;
    const diff = (match.a.mmr - match.b.mmr) / 420;
    const probA = Math.max(0.2, Math.min(0.8, 0.5 + diff * 0.25));
    const winner = Math.random() < probA ? match.a : match.b;
    const loser = winner.id === match.a.id ? match.b : match.a;
    winner.eliminated = false;
    loser.eliminated = true;
    match.winnerId = winner.id;
    match.completed = true;
  }

  private advanceBracketRound(bracket: TournamentBracketState, round: 1 | 2 | 3): void {
    if (round === 3) return;
    const roundMatches = bracket.matches.filter((m) => m.round === round).sort((x, y) => x.slot - y.slot);
    const nextMatches = bracket.matches.filter((m) => m.round === round + 1).sort((x, y) => x.slot - y.slot);
    for (const m of roundMatches) {
      const winner = m.winnerId === m.a?.id ? m.a : m.winnerId === m.b?.id ? m.b : null;
      if (!winner) continue;
      const targetMatch = nextMatches[Math.floor(m.slot / 2)];
      if (!targetMatch) continue;
      if (m.slot % 2 === 0) targetMatch.a = winner;
      else targetMatch.b = winner;
    }
  }

  private launchTournamentMatch(): void {
    const bracket = this.tournamentBracket;
    if (!bracket) return;
    const match = this.getPlayerTournamentMatch(bracket, bracket.currentRound);
    if (!match || !match.a || !match.b) return;
    const opp = match.a.isPlayer ? match.b : match.a;

    this.engine.setRoomConfig({
      mode: 'tournament',
      mapId: match.mapId,
      tournamentOpponent: {
        id: opp.id,
        name: opp.name,
        mmr: opp.mmr,
        weapon: opp.weapon,
        seed: opp.seed,
        round: bracket.currentRound,
        paletteIndex: opp.paletteIndex,
      },
    });
    this.tournamentScreen.classList.remove('active');
    this.engine.setModalOpen(false);
    this.engine.startMatch();
  }

  private handleTournamentMatchEnd(summary: MatchSummary): void {
    const bracket = this.tournamentBracket;
    if (!bracket) {
      this.showMatchSummary(summary);
      return;
    }

    const round = bracket.currentRound;
    const playerMatch = this.getPlayerTournamentMatch(bracket, round);
    const playerWon = summary.victory;

    if (playerMatch && playerMatch.a && playerMatch.b) {
      const playerC = playerMatch.a.isPlayer ? playerMatch.a : playerMatch.b;
      const oppC = playerMatch.a.isPlayer ? playerMatch.b : playerMatch.a;
      if (playerWon) {
        playerMatch.winnerId = playerC.id;
        oppC.eliminated = true;
      } else {
        playerMatch.winnerId = oppC.id;
        playerC.eliminated = true;
      }
      playerMatch.completed = true;
    }

    // Resolve all AI-vs-AI matches in this round
    for (const m of bracket.matches) {
      if (m.round === round && !m.completed) {
        this.simulateBotMatch(m);
      }
    }
    this.advanceBracketRound(bracket, round);

    const save = this.getSave();

    if (playerWon && round < 3) {
      const nextRound = (round + 1) as 2 | 3;
      bracket.currentRound = nextRound;
      bracket.status = 'round_won';
      const nextMatch = this.getPlayerTournamentMatch(bracket, nextRound);
      const nextOpp = nextMatch ? (nextMatch.a?.isPlayer ? nextMatch.b : nextMatch.a) : null;
      const roundName = round === 1 ? 'QUARTERFINAL' : 'SEMIFINAL';
      bracket.lastRoundMessage = `VICTORY IN ${roundName}! Next opponent: ${nextOpp ? `[#${nextOpp.seed}] ${nextOpp.name}` : 'TBD'} in ${nextRound === 3 ? 'THE FINALS' : 'SEMIFINALS'}!`;
      this.audio.play('rank_up');
      this.audio.announce('victory');
    } else if (playerWon && round === 3) {
      bracket.status = 'champion';
      const alreadyOwnedAura = save.unlockedSkins.includes('tourney_champion_aura');
      const bonusGems = alreadyOwnedAura ? 80 : 60;
      const bonusCoins = 150;
      const bonusClanXp = save.clanId ? 350 : 0;
      const bonusRp = 40;

      save.gems = (save.gems ?? 0) + bonusGems;
      save.coins += bonusCoins;
      save.mmr += bonusRp;
      save.tournamentWins = (save.tournamentWins ?? 0) + 1;
      if (bonusClanXp > 0) {
        this.addClanXp(save, bonusClanXp);
      }
      if (!alreadyOwnedAura) {
        save.unlockedSkins.push('tourney_champion_aura');
        save.equippedSkin = 'tourney_champion_aura';
        const auraDef = getSkinById('tourney_champion_aura');
        save.customization.topColor = auraDef.primary;
        save.customization.accentColor = auraDef.accent;
      }
      let badgeUnlocked = false;
      if (!save.unlockedBadges.includes('badge_tournament_champ')) {
        save.unlockedBadges.push('badge_tournament_champ');
        if (save.equippedBadges.length < 3) save.equippedBadges.push('badge_tournament_champ');
        badgeUnlocked = true;
      }
      if (!Array.isArray(save.unlockedTitles)) save.unlockedTitles = ['vortex_rookie'];
      if (!save.unlockedTitles.includes('tourney_champion')) {
        save.unlockedTitles.push('tourney_champion');
      }

      const rewards: TournamentRewardSummary = {
        placementLabel: '🏆 #1 GRAND CHAMPION',
        gems: bonusGems,
        coins: bonusCoins,
        clanXp: bonusClanXp,
        rp: bonusRp,
        auraUnlocked: !alreadyOwnedAura,
        alreadyOwnedAura,
        badgeUnlocked,
        championTrophyCount: save.tournamentWins,
      };
      bracket.lastRewardSummary = rewards;
      bracket.lastRoundMessage = alreadyOwnedAura
        ? `BACK-TO-BACK CHAMPION! Trophy #${save.tournamentWins} earned +${bonusGems} Bonus Gems!`
        : 'CHAMPION CROWNED! Unlocked Grand Champion Aura Skin, Trophy Badge & Title!';

      this.saveNow();
      this.engine.refreshLoadout();
      this.refreshLobbyMeta();
      this.audio.play('jackpot');
      this.audio.announce('tourney_win');
      this.launchFireworksShow(3600);
      this.engine.triggerCelebrationFireworks();
      this.showBroadcastBanner(
        'god',
        '🏆 TOURNAMENT GRAND CHAMPION!',
        `${save.nickname} won the 8-Player Championship! +${bonusGems}💎${bonusClanXp > 0 ? ` · +${bonusClanXp} Clan XP` : ''}`,
      );
    } else {
      // Eliminated — simulate remaining bracket rounds to crown an AI champion
      for (let r = (round + 1) as 2 | 3; r <= 3; r = (r + 1) as 2 | 3) {
        for (const m of bracket.matches) {
          if (m.round === r && !m.completed) {
            this.simulateBotMatch(m);
          }
        }
        if (r < 3) this.advanceBracketRound(bracket, r);
      }

      bracket.status = 'eliminated';
      bracket.playerEliminatedRound = round;
      const placementLabel = round === 3 ? '🥈 #2 FINALIST' : round === 2 ? '🥉 TOP 4 SEMIFINALIST' : '⚔️ TOP 8 QUARTERFINALIST';
      const partialGems = round === 3 ? 25 : round === 2 ? 10 : 4;
      const partialCoins = round === 3 ? 150 : round === 2 ? 80 : 40;
      const partialClanXp = save.clanId ? (round === 3 ? 150 : round === 2 ? 75 : 30) : 0;
      const partialRp = round === 3 ? 15 : 0;

      save.gems = (save.gems ?? 0) + partialGems;
      save.coins += partialCoins;
      save.mmr += partialRp;
      if (partialClanXp > 0) this.addClanXp(save, partialClanXp);

      bracket.lastRewardSummary = {
        placementLabel,
        gems: partialGems,
        coins: partialCoins,
        clanXp: partialClanXp,
        rp: partialRp,
        auraUnlocked: false,
        alreadyOwnedAura: false,
        badgeUnlocked: false,
        championTrophyCount: save.tournamentWins ?? 0,
      };
      bracket.lastRoundMessage = `Eliminated in Round ${round} (${placementLabel}). Claimed partial placement rewards!`;
      this.saveNow();
      this.refreshLobbyMeta();
    }

    this.tournamentScreen.classList.add('active');
    this.engine.setModalOpen(true);
    this.renderTournamentBracket();
  }

  private renderTournamentBracket(): void {
    const bracket = this.tournamentBracket;
    if (!bracket) return;
    const save = this.getSave();

    const bannerEl = document.getElementById('tourney-banner')!;
    const rewardEl = document.getElementById('tourney-reward-summary')!;
    const bodyEl = document.getElementById('tourney-bracket-body')!;
    const fightBtn = document.getElementById('btn-tourney-fight') as HTMLButtonElement;

    const roundTitles: Record<1 | 2 | 3, string> = {
      1: 'QUARTERFINALS (ROUND 1/3)',
      2: 'SEMIFINALS (ROUND 2/3)',
      3: 'GRAND FINALS (ROUND 3/3)',
    };
    const activeMatch = this.getPlayerTournamentMatch(bracket, bracket.currentRound);
    const activeOpp = activeMatch ? (activeMatch.a?.isPlayer ? activeMatch.b : activeMatch.a) : null;

    bannerEl.innerHTML = `
      <div style="flex:1;min-width:220px">
        <div style="font-family:var(--font-display);font-size:20px;color:var(--yellow);line-height:1.1">
          ${bracket.status === 'champion' ? '👑 GRAND CHAMPION CROWNED!' : bracket.status === 'eliminated' ? '💀 ELIMINATED FROM BRACKET' : roundTitles[bracket.currentRound]}
        </div>
        <div style="font-size:12px;color:#d6e4ff;margin-top:3px">${bracket.lastRoundMessage ?? ''}</div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
        <span class="tag-chip" style="color:var(--yellow)">🏆 Trophies: ${save.tournamentWins ?? 0}</span>
        ${activeMatch && bracket.status !== 'champion' && bracket.status !== 'eliminated' ? `<span class="tag-chip" style="color:var(--cyan)">MAP: ${getMapById(activeMatch.mapId).name.toUpperCase()}</span>` : ''}
      </div>
    `;

    if (bracket.lastRewardSummary && (bracket.status === 'champion' || bracket.status === 'eliminated')) {
      const rw = bracket.lastRewardSummary;
      rewardEl.style.display = 'block';
      rewardEl.className = `tourney-reward-card${bracket.status === 'eliminated' ? ' eliminated' : ''}`;
      rewardEl.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div>
            <div style="font-family:var(--font-display);font-size:22px;color:${bracket.status === 'champion' ? 'var(--yellow)' : 'var(--magenta)'}">${rw.placementLabel}</div>
            <div style="font-size:12px;color:#cfe6ff">
              ${rw.auraUnlocked ? '✨ EXCLUSIVE UNLOCKED: <b>Grand Champion Aura Skin</b> + Champion Badge &amp; Title!' : rw.alreadyOwnedAura ? `🏆 Champion Trophy #${rw.championTrophyCount} Earned (+20 Extra Gems for duplicate Aura)!` : 'Keep sharpening your tactical skills and enter a new bracket!'}
            </div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <span class="tag-chip" style="color:#7df9ff">+${rw.gems} 💎 GEMS</span>
            <span class="tag-chip" style="color:var(--yellow)">+${rw.coins} 🪙 COINS</span>
            ${rw.clanXp > 0 ? `<span class="tag-chip" style="color:var(--lime)">+${rw.clanXp} CLAN XP</span>` : ''}
            ${rw.rp > 0 ? `<span class="tag-chip" style="color:var(--cyan)">+${rw.rp} RP</span>` : ''}
          </div>
        </div>
      `;
    } else {
      rewardEl.style.display = 'none';
    }

    const renderSlot = (c: TournamentContender | null, winnerId: string | null, completed: boolean) => {
      if (!c) {
        return `<div class="tourney-slot"><span style="color:#6c7ea8">TBD</span><span>—</span></div>`;
      }
      const isWin = completed && winnerId === c.id;
      const isElim = completed && winnerId !== null && winnerId !== c.id;
      return `
        <div class="tourney-slot${c.isPlayer ? ' is-player' : ''}${isWin ? ' winner' : ''}${isElim ? ' eliminated' : ''}">
          <span>#${c.seed} ${c.name}${c.isPlayer ? ' (YOU)' : ''}</span>
          <span style="font-size:10px;opacity:0.85">${isWin ? '✓ WIN' : `${c.mmr} RP`}</span>
        </div>
      `;
    };

    const rounds: Array<{ r: 1 | 2 | 3; label: string }> = [
      { r: 1, label: 'QUARTERFINALS' },
      { r: 2, label: 'SEMIFINALS' },
      { r: 3, label: 'GRAND FINALS' },
    ];

    bodyEl.innerHTML = `<div class="tourney-bracket-grid">${rounds
      .map(({ r, label }) => {
        const colMatches = bracket.matches.filter((m) => m.round === r).sort((a, b) => a.slot - b.slot);
        return `
          <div class="tourney-round-col">
            <div class="tourney-round-hdr">${label}</div>
            ${colMatches
              .map((m) => {
                const isPlayerMatch = (m.a?.isPlayer || m.b?.isPlayer) && !m.completed && bracket.currentRound === r && bracket.status !== 'eliminated';
                return `
                  <div class="tourney-match-card${isPlayerMatch ? ' active-match' : ''}${r === 3 ? ' finals-card' : ''}">
                    <div style="display:flex;justify-content:space-between;font-size:10px;color:#8fa3cf;font-weight:700">
                      <span>${r === 3 ? '🏆 CHAMPIONSHIP' : `MATCH ${m.slot + 1}`}</span>
                      <span>${getMapById(m.mapId).badge}</span>
                    </div>
                    ${renderSlot(m.a, m.winnerId, m.completed)}
                    ${renderSlot(m.b, m.winnerId, m.completed)}
                  </div>
                `;
              })
              .join('')}
          </div>
        `;
      })
      .join('')}</div>`;

    if (bracket.status === 'champion' || bracket.status === 'eliminated') {
      fightBtn.textContent = '🔄 ENTER NEW TOURNAMENT';
    } else if (activeOpp) {
      fightBtn.textContent = `⚔️ FIGHT ROUND ${bracket.currentRound}: VS ${activeOpp.name.toUpperCase()}`;
    } else {
      fightBtn.textContent = `⚔️ FIGHT ROUND ${bracket.currentRound}`;
    }
  }

  private applyLoadoutPreset(save: SaveData, preset: LoadoutPreset): void {
    if (save.unlockedSkins.includes(preset.skin)) save.equippedSkin = preset.skin;
    if (preset.weapon && (save.unlockedWeapons ?? ['rifle']).includes(preset.weapon)) {
      save.equippedWeapon = preset.weapon;
    }
    if (preset.meleeWeapon && (save.unlockedMeleeWeapons ?? ['tactical_knife']).includes(preset.meleeWeapon as any)) {
      save.equippedMeleeWeapon = preset.meleeWeapon as any;
    }
    if (preset.outfit && (save.unlockedOutfits ?? ['jacket']).includes(preset.outfit)) {
      save.customization.outfitType = preset.outfit;
    }
    if (save.unlockedWeaponSkins.includes(preset.weaponSkin)) save.equippedWeaponSkin = preset.weaponSkin;
    if (save.unlockedTrails.includes(preset.trail)) save.equippedTrail = preset.trail;
    if (save.unlockedPets.includes(preset.pet)) save.equippedPet = preset.pet;
    if (Array.isArray(preset.abilities) && preset.abilities.length === 5) {
      save.equippedAbilities = [...preset.abilities];
    }
  }

  private openTowerModal(): void {
    this.closeAllModals(this.towerScreen);
    this.titleScreen.classList.remove('active');
    this.towerScreen?.classList.add('active');
    this.engine.setModalOpen(true);
    this.renderTowerModal();
  }

  private renderTowerModal(): void {
    const save = this.getSave();
    const floor = this.engine.getTowerFloor();
    const best = Math.max(1, save.bestTowerFloor ?? 1);
    const waveCount = Math.min(10, 3 + Math.floor(floor * 0.75));
    const hasWarden = floor % 3 === 0;
    const flEl = document.getElementById('tower-floor-display');
    const previewEl = document.getElementById('tower-wave-preview');
    const listEl = document.getElementById('tower-lb-list');
    if (flEl) flEl.textContent = `FLOOR ${floor}`;
    if (previewEl) {
      previewEl.textContent = `Best Floor: ${best} · Wave: ${waveCount} Monsters${hasWarden ? ' + 👑 APEX SPIRE WARDEN' : ''} · Reward: +${40 + floor * 28} Coins & +${4 + Math.floor(floor * 1.5)} Gems`;
    }
    if (listEl) {
      const leaders = getTowerLeaderboard().slice(0, 5);
      listEl.innerHTML = leaders
        .map((r, i) => `
          <div class="list-row" style="justify-content:space-between;align-items:center">
            <div style="display:flex;align-items:center;gap:8px">
              <strong style="font-family:var(--font-display);font-size:18px;color:${i === 0 ? 'var(--yellow)' : 'var(--cyan)'}">#${i + 1}</strong>
              <strong>${r.name}</strong>
              <span class="tag-chip" style="font-size:10px">${getRankLabel(r.mmr)}</span>
            </div>
            <span class="tag-chip" style="color:var(--lime);font-size:13px">🗼 FLOOR ${r.floor}</span>
          </div>
        `)
        .join('');
    }
  }

  private showTutorialStep(step: number): void {
    if (!this.tutorialHud) return;
    this.tutorialStep = Math.max(1, Math.min(4, step));
    const badge = document.getElementById('tutorial-step-badge');
    const txt = document.getElementById('tutorial-step-text');
    const nextBtn = document.getElementById('btn-tutorial-next');
    const steps = [
      { title: 'STEP 1 / 4 · MOVEMENT', body: this.isTouchDevice ? 'Drag the Left Joystick to move! Push past 80% to Auto-Sprint, and tap JUMP / ROLL.' : 'Move with W A S D, Space to Jump, Shift to Sprint, Ctrl to Slide!' },
      { title: 'STEP 2 / 4 · AIM & FIRE', body: this.isTouchDevice ? 'Drag the right screen to aim (Mobile Aim Assist active!) and hold FIRE to shoot!' : 'Click canvas to lock Mouse Aim, Hold LMB to Fire, RMB for ADS Zoom!' },
      { title: 'STEP 3 / 4 · ABILITIES', body: this.isTouchDevice ? 'Tap ability slots below to trigger Dash Roll, Vortex Trap, Shockwave & Shield!' : 'Press Q (Roll), Z (Gravity Vortex), X (Pulse), C (Shield), V (Beam)!' },
      { title: 'STEP 4 / 4 · RELOAD & MELEE', body: this.isTouchDevice ? 'Tap RELOAD when low, open ••• for Armor Plates & Melee, or SKIP anytime!' : 'Press R to Reload, E for Armor Plates, and K for Melee Slash!' },
    ];
    const info = steps[this.tutorialStep - 1];
    if (badge) badge.textContent = info.title;
    if (txt) txt.textContent = info.body;
    if (nextBtn) nextBtn.textContent = this.tutorialStep >= 4 ? 'FINISH ✓' : 'NEXT →';
    this.tutorialHud.classList.add('active');
  }

  private completeTutorial(): void {
    this.tutorialHud?.classList.remove('active');
    const save = this.getSave();
    save.tutorialCompleted = true;
    this.saveNow();
  }
}
