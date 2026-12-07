import * as THREE from 'three';
import type {
  EmoteId,
  MeleeSkinDef,
  MeleeWeaponId,
  PetArchetype,
  PetDef,
  PetSkinDef,
  PetVariant,
  PlayerCustomization,
  SkinDef,
  TrailDef,
  WeaponEnchantmentId,
  WeaponId,
  WeaponSkinDef,
} from '../types';
import { getMeleeSkinById, getMeleeWeaponById, getWeaponById } from '../data/catalog';
import { applyCelStyle, getOutlineMaterial, getToonGradientMap, makeComicBillboardBar } from './toon';
import { buildMelee3DModel, buildWeapon3DModel } from './weapons3d';

export interface FighterRig {
  root: THREE.Group;
  torsoPivot: THREE.Object3D | null;
  headPivot: THREE.Object3D | null;
  armLPivot: THREE.Object3D | null;
  armRPivot: THREE.Object3D | null;
  legLPivot: THREE.Object3D | null;
  legRPivot: THREE.Object3D | null;
  customAttachmentGroup: THREE.Group;
  headAttachmentGroup: THREE.Group;
  handAttachmentGroup: THREE.Group;
  footLGroup: THREE.Group;
  footRGroup: THREE.Group;
  specialFxGroup: THREE.Group;
  materials: Map<string, THREE.MeshToonMaterial>;
}

export interface Combatant {
  id: string;
  name: string;
  isPlayer: boolean;
  team: 'solo' | 'blue' | 'red';
  activeWeapon: WeaponId;
  meleeWeaponId?: MeleeWeaponId;
  meleeSkinId?: string;
  meleeCd?: number;
  meleeSwingTimer?: number;
  meleeSwingDur?: number;
  meleeComboStep?: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  knockVx: number;
  knockVz: number;
  yaw: number;
  pitch: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  elims: number;
  damageDealt: number;
  fireCd: number;
  dashCd: number;
  gravityCd: number;
  pulseCd: number;
  shieldCd: number;
  beamCd: number;
  beamTime: number;
  dashTime: number;
  dashDirX: number;
  dashDirZ: number;
  invulnTime: number;
  shieldTime: number;
  shieldHp: number;
  shieldMaxHp: number;
  armorHp: number;
  grenades: number;
  grenadeThrowCd?: number;
  shieldMesh: THREE.Mesh;
  hitFlash: number;
  recoil: number;
  walkPhase: number;
  speedMult: number;
  damageMult: number;
  cooldownMult: number;
  healBonus: number;
  trailColor: number;
  trailGlow: number;
  primaryColor: number;
  rig: FighterRig;
  billboard: { sprite: THREE.Sprite; update: (ratio: number) => void } | null;
  // AI state
  aiThinkTimer: number;
  aiTargetId: string | null;
  aiStrafeDir: number;
  aiGoalX: number;
  aiGoalZ: number;
  aiSkillScale: number;
  aiJumpCd: number;
  lastDamagerId: string | null;
  lastDamageSource?: string;
  lastHitWasHeadshot?: boolean;
  slowTimer: number;
  burnTimer?: number;
  burnDps?: number;
  burnAttackerId?: string | null;
  abilityCds: Record<string, number>;
  isBoss?: boolean;
  isAdminBot?: boolean;
  isDummy?: boolean;
  dummyBaseX?: number;
  dummyBaseZ?: number;
  dummyMoveAmp?: number;
  dummyMoveSpeed?: number;
  dummyPhase?: number;
  dropSpecialActive?: boolean;
  wonDropSpecial?: boolean;
  emoteId?: EmoteId | null;
  emoteTimer?: number;
  emotePhase?: number;
  respawnTimer: number;
  fallPeakY: number;
  wasAirborne: boolean;
  jumpPadGrace: number;
  teleportCd: number;
  ammoMag: number;
  reloadTimer: number;
  slideTimer: number;
  slideCd: number;
  slideDirX: number;
  slideDirZ: number;
  isSprinting: boolean;
  matDirty?: boolean;
}

export interface GrenadeEntity {
  ownerId: string;
  team: 'solo' | 'blue' | 'red';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  fuse: number;
  bounced: boolean;
  mesh: THREE.Group;
  blinkMesh: THREE.Mesh;
}

export interface PetCompanion {
  archetype: PetArchetype;
  group: THREE.Group;
  body: THREE.Object3D | null;
  headPivot: THREE.Object3D | null;
  wingL: THREE.Object3D | null;
  wingR: THREE.Object3D | null;
  tail: THREE.Object3D | null;
  legFL: THREE.Object3D | null;
  legFR: THREE.Object3D | null;
  legBL: THREE.Object3D | null;
  legBR: THREE.Object3D | null;
  detailGroup: THREE.Group;
  frontDetailGroup: THREE.Group;
  auraGroup: THREE.Group;
  materials: Map<string, THREE.MeshToonMaterial>;
  x: number;
  y: number;
  z: number;
  phase: number;
}

export interface FirstPersonViewmodel {
  root: THREE.Group;
  gunGroup: THREE.Group;
  weaponAttachmentGroup: THREE.Group;
  fxGroup: THREE.Group;
  muzzleFlash: THREE.Mesh;
  materials: Map<string, THREE.MeshToonMaterial>;
  recoil: number;
  bobPhase: number;
  flashTimer: number;
  swayX: number;
  swayY: number;
  abilityPulse: number;
  inspectTimer: number;
  meleeSwingTimer: number;
  meleeSwingDuration: number;
  meleeComboStep: number;
  isMeleeOnly: boolean;
  skinId: string;
  skinGlowColor: number;
  fxPhase: number;
}

export interface ArmorPlatePickup {
  x: number;
  y: number;
  z: number;
  life: number;
  phase: number;
  group: THREE.Group;
}

export interface GunfirePing {
  x: number;
  z: number;
  life: number;
  maxLife: number;
  isAlly: boolean;
}

export interface Projectile {
  ownerId: string;
  team: 'solo' | 'blue' | 'red';
  weaponId?: WeaponId;
  shotGroupId: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  damage: number;
  critMult: number;
  life: number;
  mesh: THREE.Mesh;
}

export interface BeamVisual {
  life: number;
  maxLife: number;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
}

export interface GravityTrap {
  ownerId: string;
  team: 'solo' | 'blue' | 'red' | 'env';
  x: number;
  y: number;
  z: number;
  radius: number;
  life: number;
  maxLife: number;
  fallingTime: number;
  startY: number;
  group: THREE.Group;
  ringMesh: THREE.Mesh;
  coreMesh: THREE.Mesh;
  telegraphMesh: THREE.Mesh;
  podMesh: THREE.Mesh;
}

export interface ShockwaveRing {
  x: number;
  y: number;
  z: number;
  life: number;
  maxLife: number;
  maxRadius: number;
  mesh: THREE.Mesh;
}

export interface HealPack {
  x: number;
  y: number;
  z: number;
  life: number;
  phase: number;
  group: THREE.Group;
}

export interface SupplyDrop {
  id: number;
  x: number;
  y: number;
  z: number;
  fallingTime: number;
  startY: number;
  life: number;
  phase: number;
  opened: boolean;
  group: THREE.Group;
  crateMesh: THREE.Group;
  beaconMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
}

export interface DebrisParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  life: number;
  maxLife: number;
  mesh: THREE.Mesh;
}

export interface Afterimage {
  life: number;
  maxLife: number;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
}

export function createFighterRig(
  template: THREE.Group,
  palette: { primary: number; secondary: number; accent: number; visor: number },
): FighterRig {
  const root = template.clone(true);
  const materials = applyCelStyle(root, {
    outlineThickness: 0.021,
    palette: {
      Mat_Primary: { color: palette.primary },
      Mat_Secondary: { color: palette.secondary },
      Mat_Accent: { color: palette.accent, emissive: palette.accent, emissiveIntensity: 0.68 },
      Mat_Dark: { color: 0x131826 },
      Mat_Visor: { color: palette.visor, emissive: palette.visor, emissiveIntensity: 1.45 },
    },
  });

  const torsoPivot = root.getObjectByName('TorsoPivot') ?? null;
  const headPivot = root.getObjectByName('HeadPivot') ?? null;
  const armRPivot = root.getObjectByName('ArmRPivot') ?? null;

  const customAttachmentGroup = new THREE.Group();
  customAttachmentGroup.name = 'CustomOutfitGroup';
  if (torsoPivot) torsoPivot.add(customAttachmentGroup);
  else root.add(customAttachmentGroup);

  const headAttachmentGroup = new THREE.Group();
  headAttachmentGroup.name = 'HeadAccessoryGroup';
  if (headPivot) headPivot.add(headAttachmentGroup);
  else root.add(headAttachmentGroup);

  for (const legacyName of ['BlasterBody', 'BlasterBarrel', 'BlasterMuzzle']) {
    const legacy = root.getObjectByName(legacyName);
    if (legacy) legacy.visible = false;
  }

  const handAttachmentGroup = new THREE.Group();
  handAttachmentGroup.name = 'HandWeaponGroup';
  if (armRPivot) {
    handAttachmentGroup.position.set(0.05, -0.25, 0.26);
    handAttachmentGroup.rotation.set(0, 0, 0);
    armRPivot.add(handAttachmentGroup);
  } else {
    root.add(handAttachmentGroup);
  }

  const legLPivot = root.getObjectByName('LegLPivot') ?? null;
  const legRPivot = root.getObjectByName('LegRPivot') ?? null;

  const footLGroup = new THREE.Group();
  footLGroup.name = 'FootLGroup';
  footLGroup.position.set(0, -0.64, 0.04);
  if (legLPivot) legLPivot.add(footLGroup);
  else root.add(footLGroup);

  const footRGroup = new THREE.Group();
  footRGroup.name = 'FootRGroup';
  footRGroup.position.set(0, -0.64, 0.04);
  if (legRPivot) legRPivot.add(footRGroup);
  else root.add(footRGroup);

  const specialFxGroup = new THREE.Group();
  specialFxGroup.name = 'SpecialSkinFxGroup';
  root.add(specialFxGroup);

  return {
    root,
    torsoPivot,
    headPivot,
    armLPivot: root.getObjectByName('ArmLPivot') ?? null,
    armRPivot,
    legLPivot,
    legRPivot,
    customAttachmentGroup,
    headAttachmentGroup,
    handAttachmentGroup,
    footLGroup,
    footRGroup,
    specialFxGroup,
    materials,
  };
}

const sharedDetailToonMats = new Map<string, THREE.MeshToonMaterial>();
let sharedShieldGeom: THREE.IcosahedronGeometry | null = null;

function getSharedDetailToonMat(
  color: number,
  emissive = 0x000000,
  emissiveIntensity = 0,
): THREE.MeshToonMaterial {
  const key = `${color}_${emissive}_${emissiveIntensity.toFixed(2)}`;
  let mat = sharedDetailToonMats.get(key);
  if (!mat) {
    mat = new THREE.MeshToonMaterial({
      color,
      gradientMap: getToonGradientMap(),
      emissive,
      emissiveIntensity,
    });
    sharedDetailToonMats.set(key, mat);
  }
  return mat;
}

function addOutlinedMesh(
  parent: THREE.Object3D,
  geom: THREE.BufferGeometry,
  color: number,
  emissive = 0x000000,
  emissiveIntensity = 0,
): THREE.Mesh {
  const mat = getSharedDetailToonMat(color, emissive, emissiveIntensity);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = false;

  const outline = new THREE.Mesh(geom, getOutlineMaterial());
  outline.scale.setScalar(1.045);
  outline.userData.isOutline = true;
  outline.castShadow = false;
  outline.receiveShadow = false;
  mesh.add(outline);
  parent.add(mesh);
  return mesh;
}

export interface WeaponInspectState {
  active: boolean;
  elapsed: number;
  duration: number;
  weight: number;
  sparkAccum: number;
}

export function createWeaponInspectState(duration = 3.2): WeaponInspectState {
  return {
    active: false,
    elapsed: 0,
    duration,
    weight: 0,
    sparkAccum: 0,
  };
}

export function stepWeaponInspect(state: WeaponInspectState, dt: number): number {
  let target = 0;
  if (state.active) {
    state.elapsed += dt;
    if (state.elapsed >= state.duration) {
      state.active = false;
    } else {
      const inFrac = Math.min(1, state.elapsed / 0.36);
      const outFrac = Math.min(1, Math.max(0, (state.duration - state.elapsed) / 0.48));
      const easeIn = inFrac * inFrac * (3 - 2 * inFrac);
      const easeOut = outFrac * outFrac * (3 - 2 * outFrac);
      target = Math.min(easeIn, easeOut);
    }
  }
  const rate = state.active ? 14 : 9.5;
  state.weight += (target - state.weight) * (1 - Math.exp(-rate * dt));
  if (!state.active && state.weight < 0.003) {
    state.weight = 0;
  }
  return state.weight;
}

export function buildHeldWeaponMesh(
  parent: THREE.Group,
  weaponId: WeaponId,
  weaponSkin: WeaponSkinDef,
  weaponEnchant: WeaponEnchantmentId = 'none',
  evoGunLevel = 1,
  includeInspectAura = true,
  charmId = 'none',
): void {
  parent.clear();
  const wDef = getWeaponById(weaponId);
  const built = buildWeapon3DModel(weaponId, weaponSkin, weaponEnchant, {
    castShadow: false,
    outlineScale: 1.08,
    evoLevel: evoGunLevel,
    charmId,
  });
  // Orient -Z muzzle forward along +Z of handAttachmentGroup and seat grip in fighter's hand
  built.root.rotation.y = Math.PI;
  built.root.position.set(0, 0.05, 0.22);
  built.root.scale.setScalar(0.95);
  parent.add(built.root);
  parent.userData.weaponRoot = built.root;
  parent.userData.weaponFxGroup = built.fxGroup;

  const isEvo = Boolean(wDef.isEvo || wDef.rarity === 'Evo' || weaponSkin.rarity === 'Evo');
  const clampedEvoLv = isEvo ? Math.max(1, Math.min(7, Math.floor(evoGunLevel))) : 0;
  const primaryGlow = wDef.isEvo ? wDef.color : weaponSkin.glowColor;
  const secondaryGlow = clampedEvoLv >= 7 ? 0xffd62e : weaponSkin.trimColor;

  if (includeInspectAura) {
    // Dedicated showcase aura group that blooms & orbits smoothly during weapon inspection
    const inspectAuraGroup = new THREE.Group();
    inspectAuraGroup.name = 'WeaponInspectAuraGroup';
    inspectAuraGroup.position.set(0, built.muzzleY * 0.5 + 0.04, built.muzzleZ * 0.42);
    inspectAuraGroup.visible = false;
    inspectAuraGroup.scale.setScalar(0.01);

    const ringRadius = 0.22 + clampedEvoLv * 0.018;
    const showcaseRing = new THREE.Mesh(
      new THREE.TorusGeometry(ringRadius, isEvo ? 0.014 : 0.01, 8, 28),
      new THREE.MeshBasicMaterial({
        color: primaryGlow,
        transparent: true,
        opacity: 0.88,
      }),
    );
    showcaseRing.userData.spinZ = 3.4 + clampedEvoLv * 0.35;
    showcaseRing.userData.spinX = 1.4;
    showcaseRing.userData.pulse = 1;
    inspectAuraGroup.add(showcaseRing);

    if (isEvo && clampedEvoLv >= 4) {
      const outerHalo = new THREE.Mesh(
        new THREE.TorusGeometry(ringRadius + 0.075, 0.011, 8, 30),
        new THREE.MeshBasicMaterial({
          color: secondaryGlow,
          transparent: true,
          opacity: 0.86,
        }),
      );
      outerHalo.userData.spinY = -4.2;
      outerHalo.userData.spinX = -1.7;
      outerHalo.userData.pulse = 1;
      if (clampedEvoLv >= 7) outerHalo.userData.rainbowHue = 0.12;
      inspectAuraGroup.add(outerHalo);
    }

    const moteCount = isEvo ? (clampedEvoLv >= 6 ? 8 : clampedEvoLv >= 3 ? 6 : 4) : 4;
    for (let i = 0; i < moteCount; i++) {
      const a = (i / moteCount) * Math.PI * 2;
      const moteRad = ringRadius + 0.04 + (i % 2) * 0.04;
      const mote = new THREE.Mesh(
        new THREE.OctahedronGeometry(isEvo && clampedEvoLv >= 6 ? 0.032 : 0.024, 0),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? primaryGlow : secondaryGlow,
          transparent: true,
          opacity: 0.95,
        }),
      );
      mote.position.set(Math.cos(a) * moteRad, Math.sin(a) * moteRad, ((i % 3) - 1) * 0.08);
      mote.userData.orbitAngle = a;
      mote.userData.orbitRadius = moteRad;
      mote.userData.orbitSpeed = (i % 2 === 0 ? 1 : -1) * (3.2 + clampedEvoLv * 0.3);
      mote.userData.baseY = 0;
      mote.userData.pulse = 1;
      inspectAuraGroup.add(mote);
    }

    built.root.add(inspectAuraGroup);
    parent.userData.inspectAuraGroup = inspectAuraGroup;
  } else {
    parent.userData.inspectAuraGroup = undefined;
  }
  parent.userData.weaponGlowColor = primaryGlow;
  parent.userData.weaponAccentColor = secondaryGlow;
  parent.userData.weaponEvoLevel = clampedEvoLv;
}

export function buildHeldMeleeMesh(
  parent: THREE.Group,
  meleeId: MeleeWeaponId,
  meleeSkin?: MeleeSkinDef,
  includeInspectAura = true,
): void {
  parent.clear();
  const mDef = getMeleeWeaponById(meleeId);
  const skin = meleeSkin ?? getMeleeSkinById('steel_edge');
  const built = buildMelee3DModel(mDef.id, skin, {
    castShadow: false,
    outlineScale: 1.08,
  });
  // Seat hilt in right hand pointing forward-upward at a ready combat angle
  built.root.rotation.set(Math.PI * 0.36, 0, 0);
  built.root.position.set(0, 0.04, 0.08);
  built.root.scale.setScalar(1.05);
  parent.add(built.root);
  parent.userData.weaponRoot = built.root;
  parent.userData.weaponFxGroup = built.fxGroup;

  const isEvo = mDef.rarity === 'Evo' || skin.rarity === 'Evo';
  const primaryGlow = skin.id === 'steel_edge' ? mDef.glowColor : skin.glowColor;
  const secondaryGlow = isEvo ? 0xffd62e : mDef.color;

  if (includeInspectAura) {
    const inspectAuraGroup = new THREE.Group();
    inspectAuraGroup.name = 'WeaponInspectAuraGroup';
    inspectAuraGroup.position.set(0, built.tipY * 0.55, 0);
    inspectAuraGroup.visible = false;
    inspectAuraGroup.scale.setScalar(0.01);

    const showcaseRing = new THREE.Mesh(
      new THREE.TorusGeometry(isEvo ? 0.28 : 0.22, isEvo ? 0.015 : 0.011, 8, 26),
      new THREE.MeshBasicMaterial({ color: primaryGlow, transparent: true, opacity: 0.88 }),
    );
    showcaseRing.userData.spinZ = 3.6;
    showcaseRing.userData.spinX = 1.5;
    showcaseRing.userData.pulse = 1;
    inspectAuraGroup.add(showcaseRing);
    built.root.add(inspectAuraGroup);
    parent.userData.inspectAuraGroup = inspectAuraGroup;
  } else {
    parent.userData.inspectAuraGroup = undefined;
  }
  parent.userData.weaponGlowColor = primaryGlow;
  parent.userData.weaponAccentColor = secondaryGlow;
  parent.userData.weaponEvoLevel = isEvo ? 7 : 0;
}

export function applyCustomizationToRig(
  rig: FighterRig,
  custom: PlayerCustomization,
  skin: SkinDef,
  weaponId: WeaponId = 'rifle',
  weaponSkin?: WeaponSkinDef,
  weaponEnchant: WeaponEnchantmentId = 'none',
  evoGunLevel = 1,
  evoSkinLevel = 1,
  includeInspectAura = true,
  meleeOverride?: { meleeId: MeleeWeaponId; meleeSkin?: MeleeSkinDef },
  charmId = 'none',
): void {
  const mPrim = rig.materials.get('Mat_Primary');
  const mSec = rig.materials.get('Mat_Secondary');
  const mAcc = rig.materials.get('Mat_Accent');
  const mVis = rig.materials.get('Mat_Visor');
  const mDark = rig.materials.get('Mat_Dark');

  if (mPrim) mPrim.color.setHex(custom.topColor);
  if (mSec) mSec.color.setHex(skin.secondary);
  if (mAcc) {
    mAcc.color.setHex(custom.accentColor);
    mAcc.emissive.setHex(custom.accentColor);
    mAcc.emissiveIntensity = 0.72;
    mAcc.userData.origEmissiveHex = custom.accentColor;
    mAcc.userData.origEmissiveIntensity = mAcc.emissiveIntensity;
  }
  const visorHex = skin.visor ?? custom.accentColor;
  if (mVis) {
    mVis.color.setHex(visorHex);
    mVis.emissive.setHex(visorHex);
    mVis.emissiveIntensity = 1.45;
    mVis.userData.origEmissiveHex = visorHex;
    mVis.userData.origEmissiveIntensity = mVis.emissiveIntensity;
  }
  if (mDark) mDark.color.setHex(custom.bottomColor);

  // Male vs Female proportions
  const isFemale = custom.bodyStyle === 'female';
  if (rig.torsoPivot) {
    rig.torsoPivot.scale.set(isFemale ? 0.86 : 1.04, isFemale ? 0.98 : 1.0, isFemale ? 0.88 : 1.02);
  }
  if (rig.armLPivot) rig.armLPivot.scale.setScalar(isFemale ? 0.86 : 1.02);
  if (rig.armRPivot) rig.armRPivot.scale.setScalar(isFemale ? 0.86 : 1.02);
  if (rig.legLPivot) rig.legLPivot.scale.set(isFemale ? 0.88 : 1.02, 1.0, isFemale ? 0.88 : 1.02);
  if (rig.legRPivot) rig.legRPivot.scale.set(isFemale ? 0.88 : 1.02, 1.0, isFemale ? 0.88 : 1.02);

  rig.customAttachmentGroup.clear();
  rig.headAttachmentGroup.clear();
  rig.footLGroup.clear();
  rig.footRGroup.clear();
  rig.specialFxGroup.clear();

  if (skin.specialFx) {
    const fxMat = (col: number, op = 0.88) =>
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op });
    if (skin.specialFx === 'starlight') {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.032, 8, 28), fxMat(0xffd62e, 0.92));
      halo.rotation.x = Math.PI / 2 - 0.16;
      halo.position.set(0, 1.88, 0);
      halo.userData.spinZ = 2.4;
      halo.userData.bobAmp = 0.04;
      halo.userData.baseY = 1.88;
      rig.specialFxGroup.add(halo);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const star = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.085, 0),
          fxMat(i % 2 === 0 ? 0x7df9ff : 0xffd62e, 0.95),
        );
        star.position.set(Math.cos(a) * 0.72, 1.1 + (i % 2) * 0.25, Math.sin(a) * 0.72);
        star.userData.orbitAngle = a;
        star.userData.orbitRadius = 0.72;
        star.userData.orbitSpeed = 2.2;
        star.userData.orbitXZ = true;
        star.userData.baseY = 1.05 + (i % 2) * 0.24;
        star.userData.bobAmp = 0.08;
        star.userData.phaseOff = i * 0.9;
        star.userData.spinY = 3.5;
        rig.specialFxGroup.add(star);
      }
    } else if (skin.specialFx === 'inferno') {
      const fireRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.04, 8, 28), fxMat(0xff6b1a, 0.9));
      fireRing.rotation.x = Math.PI / 2;
      fireRing.position.set(0, 0.22, 0);
      fireRing.userData.spinZ = -3.2;
      fireRing.userData.pulse = 1;
      rig.specialFxGroup.add(fireRing);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const ember = new THREE.Mesh(
          new THREE.ConeGeometry(0.075, 0.22, 5),
          fxMat(i % 2 === 0 ? 0xffd62e : 0xff4500, 0.92),
        );
        ember.position.set(Math.cos(a) * 0.68, 0.85, Math.sin(a) * 0.68);
        ember.userData.orbitAngle = a;
        ember.userData.orbitRadius = 0.68;
        ember.userData.orbitSpeed = 2.9;
        ember.userData.orbitXZ = true;
        ember.userData.baseY = 0.88 + (i % 3) * 0.2;
        ember.userData.bobAmp = 0.14;
        ember.userData.phaseOff = i * 1.1;
        rig.specialFxGroup.add(ember);
      }
    } else if (skin.specialFx === 'aurora') {
      for (let r = 0; r < 2; r++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.66 + r * 0.12, 0.028, 8, 28),
          fxMat(r === 0 ? 0x24e5ff : 0x39f076, 0.84),
        );
        ring.position.set(0, 1.05, 0);
        ring.rotation.x = r === 0 ? 0.55 : -0.55;
        ring.userData.spinY = r === 0 ? 2.4 : -2.6;
        ring.userData.rainbowHue = r * 0.33;
        rig.specialFxGroup.add(ring);
      }
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.078, 0), fxMat(0xa7f3d0, 0.94));
        shard.scale.set(0.65, 1.5, 0.65);
        shard.position.set(Math.cos(a) * 0.72, 1.2, Math.sin(a) * 0.72);
        shard.userData.orbitAngle = a;
        shard.userData.orbitRadius = 0.72;
        shard.userData.orbitSpeed = 2.1;
        shard.userData.orbitXZ = true;
        shard.userData.baseY = 1.2;
        shard.userData.bobAmp = 0.12;
        shard.userData.phaseOff = i * 1.2;
        shard.userData.rainbowHue = i * 0.2;
        rig.specialFxGroup.add(shard);
      }
    } else if (skin.specialFx === 'void_halo') {
      const darkRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.036, 8, 28), fxMat(0xe879f9, 0.9));
      darkRing.rotation.x = Math.PI / 2 - 0.25;
      darkRing.position.set(0, 1.85, -0.05);
      darkRing.userData.spinZ = 3.5;
      rig.specialFxGroup.add(darkRing);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), fxMat(i % 2 === 0 ? 0x24e5ff : 0xd946ef, 0.94));
        orb.position.set(Math.cos(a) * 0.75, 1.15, Math.sin(a) * 0.75);
        orb.userData.orbitAngle = a;
        orb.userData.orbitRadius = 0.75;
        orb.userData.orbitSpeed = -3.1;
        orb.userData.orbitXZ = true;
        orb.userData.baseY = 1.15;
        orb.userData.bobAmp = 0.14;
        orb.userData.phaseOff = i * 1.5;
        rig.specialFxGroup.add(orb);
      }
    } else if (skin.specialFx === 'admin') {
      const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.035, 8, 28), fxMat(0xff2255, 0.94));
      crownRing.rotation.x = Math.PI / 2 - 0.18;
      crownRing.position.set(0, 1.9, 0);
      crownRing.userData.spinZ = 3.4;
      rig.specialFxGroup.add(crownRing);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), fxMat(i % 2 === 0 ? 0xffd62e : 0xff2255, 0.95));
        diamond.position.set(Math.cos(a) * 0.7, 1.15, Math.sin(a) * 0.7);
        diamond.userData.orbitAngle = a;
        diamond.userData.orbitRadius = 0.7;
        diamond.userData.orbitSpeed = 2.8;
        diamond.userData.orbitXZ = true;
        diamond.userData.baseY = 1.15;
        diamond.userData.bobAmp = 0.1;
        diamond.userData.phaseOff = i * 1.4;
        rig.specialFxGroup.add(diamond);
      }
    } else if (skin.specialFx === 'tournament') {
      const champHalo = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.04, 10, 32), fxMat(0xffd62e, 0.96));
      champHalo.rotation.x = Math.PI / 2 - 0.14;
      champHalo.position.set(0, 1.94, 0);
      champHalo.userData.spinZ = 2.8;
      champHalo.userData.baseY = 1.94;
      champHalo.userData.bobAmp = 0.04;
      rig.specialFxGroup.add(champHalo);
      for (let r = 0; r < 2; r++) {
        const auraRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.72 + r * 0.1, 0.026, 8, 28),
          fxMat(r === 0 ? 0x24e5ff : 0xffd62e, 0.85),
        );
        auraRing.position.set(0, 1.0, 0);
        auraRing.rotation.x = r === 0 ? 0.52 : -0.52;
        auraRing.userData.spinY = r === 0 ? 2.6 : -2.6;
        rig.specialFxGroup.add(auraRing);
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const star = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.085, 0),
          fxMat(i % 3 === 0 ? 0xffd62e : i % 3 === 1 ? 0x24e5ff : 0xff3b9a, 0.96),
        );
        star.position.set(Math.cos(a) * 0.78, 1.18, Math.sin(a) * 0.78);
        star.userData.orbitAngle = a;
        star.userData.orbitRadius = 0.78;
        star.userData.orbitSpeed = 2.6;
        star.userData.orbitXZ = true;
        star.userData.baseY = 1.12 + (i % 2) * 0.22;
        star.userData.bobAmp = 0.1;
        star.userData.phaseOff = i * 1.05;
        star.userData.spinY = 3.6;
        rig.specialFxGroup.add(star);
      }
    } else if (skin.specialFx === 'evo') {
      const lv = Math.max(1, Math.min(7, Math.floor(evoSkinLevel)));
      const isCelestial = skin.id === 'evo_celestial_overlord';
      const colA = isCelestial ? 0xffd62e : 0x24e5ff;
      const colB = isCelestial ? 0x7df9ff : 0xff3b9a;
      const colC = isCelestial ? 0xc084fc : 0xffd62e;

      // Lv. 1–2: Base Evo halo & floating plasma embers/shards
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.46 + lv * 0.014, 0.026 + lv * 0.003, 8, 30),
        fxMat(colA, 0.88 + lv * 0.015),
      );
      halo.rotation.x = Math.PI / 2 - 0.14;
      halo.position.set(0, 1.9, 0);
      halo.userData.spinZ = 2.4 + lv * 0.35;
      halo.userData.bobAmp = 0.035;
      halo.userData.baseY = 1.9;
      halo.userData.pulse = 1;
      rig.specialFxGroup.add(halo);

      const baseMotes = lv >= 5 ? 8 : lv >= 3 ? 6 : 4;
      for (let i = 0; i < baseMotes; i++) {
        const a = (i / baseMotes) * Math.PI * 2;
        const geom = isCelestial
          ? new THREE.OctahedronGeometry(0.065 + lv * 0.005, 0)
          : new THREE.ConeGeometry(0.055 + lv * 0.004, 0.18 + lv * 0.01, 5);
        const mote = new THREE.Mesh(
          geom,
          fxMat(i % 3 === 0 ? colA : i % 3 === 1 ? colB : colC, 0.94),
        );
        if (isCelestial) mote.scale.set(0.65, 1.55, 0.65);
        const rad = 0.66 + (i % 2) * 0.14;
        mote.position.set(Math.cos(a) * rad, 0.95 + (i % 3) * 0.24, Math.sin(a) * rad);
        mote.userData.orbitAngle = a;
        mote.userData.orbitRadius = rad;
        mote.userData.orbitSpeed = (i % 2 === 0 ? 1 : -1) * (2.1 + lv * 0.28);
        mote.userData.orbitXZ = true;
        mote.userData.baseY = 0.92 + (i % 3) * 0.22;
        mote.userData.bobAmp = 0.1 + lv * 0.012;
        mote.userData.phaseOff = i * 0.95;
        mote.userData.spinY = 3.2 + lv * 0.3;
        rig.specialFxGroup.add(mote);
      }

      // Lv. 3–4: Ground energy ring + jagged lightning arcs / frost crystals
      if (lv >= 3) {
        const baseRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.72, 0.03, 8, 30),
          fxMat(colB, 0.86),
        );
        baseRing.rotation.x = Math.PI / 2;
        baseRing.position.set(0, 0.18, 0);
        baseRing.userData.spinZ = -3.0 - lv * 0.25;
        baseRing.userData.pulse = 1;
        rig.specialFxGroup.add(baseRing);

        const arcCount = lv >= 5 ? 4 : 2;
        for (let i = 0; i < arcCount; i++) {
          const a = (i / arcCount) * Math.PI * 2;
          const arc = new THREE.Mesh(
            new THREE.BoxGeometry(0.035, 0.42 + lv * 0.04, 0.035),
            fxMat(i % 2 === 0 ? colA : colC, 0.92),
          );
          arc.position.set(Math.cos(a) * 0.78, 1.05, Math.sin(a) * 0.78);
          arc.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.32;
          arc.userData.orbitAngle = a;
          arc.userData.orbitRadius = 0.78;
          arc.userData.orbitSpeed = 3.6 + lv * 0.3;
          arc.userData.orbitXZ = true;
          arc.userData.baseY = 1.05;
          arc.userData.bobAmp = 0.14;
          arc.userData.phaseOff = i * 1.5;
          arc.userData.pulse = 1;
          rig.specialFxGroup.add(arc);
        }
      }

      // Lv. 5–6: Tilted pulsing aura ring around torso
      if (lv >= 5) {
        const midRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.76, 0.028, 8, 32),
          fxMat(colC, 0.88),
        );
        midRing.position.set(0, 1.05, 0);
        midRing.rotation.x = 0.56;
        midRing.userData.spinY = 2.8 + lv * 0.25;
        midRing.userData.pulse = 1;
        rig.specialFxGroup.add(midRing);
      }

      // Lv. 7 (MAX · APEX EVO): Counter-rotating twin void/sovereign rings + radiant crown star
      if (lv >= 7) {
        const apexRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.86, 0.032, 8, 34),
          fxMat(colA, 0.92),
        );
        apexRing.position.set(0, 1.05, 0);
        apexRing.rotation.x = -0.58;
        apexRing.userData.spinY = -3.8;
        apexRing.userData.rainbowHue = isCelestial ? 0.15 : 0.55;
        rig.specialFxGroup.add(apexRing);

        const crownStar = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.11, 0),
          fxMat(0xffffff, 0.98),
        );
        crownStar.position.set(0, 2.08, 0);
        crownStar.userData.spinY = 5.2;
        crownStar.userData.bobAmp = 0.05;
        crownStar.userData.baseY = 2.08;
        crownStar.userData.pulse = 1;
        rig.specialFxGroup.add(crownStar);
      }
    }
  }

  // Upgraded Layered Upper Outfit Silhouettes
  if (custom.outfitType === 'dress' || custom.pantsType === 'skirt') {
    const skirt = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.CylinderGeometry(0.32, 0.6, 0.56, 16),
      custom.outfitType === 'dress' ? custom.topColor : custom.bottomColor,
    );
    skirt.position.set(0, -0.18, 0);

    const hemTrim = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.TorusGeometry(0.58, 0.032, 8, 22),
      custom.accentColor,
      custom.accentColor,
      0.55,
    );
    hemTrim.rotation.x = Math.PI / 2;
    hemTrim.position.set(0, -0.44, 0);

    const trimBelt = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.CylinderGeometry(0.34, 0.34, 0.1, 16),
      custom.accentColor,
      custom.accentColor,
      0.6,
    );
    trimBelt.position.set(0, 0.06, 0);

    if (custom.outfitType === 'dress') {
      const ribbon = addOutlinedMesh(
        rig.customAttachmentGroup,
        new THREE.BoxGeometry(0.2, 0.14, 0.08),
        skin.secondary,
        custom.accentColor,
        0.35,
      );
      ribbon.position.set(0, 0.34, 0.21);
    }
  } else if (custom.outfitType === 'trench_coat') {
    const collar = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.CylinderGeometry(0.3, 0.36, 0.28, 12, 1, true),
      custom.topColor,
    );
    collar.position.set(0, 0.52, -0.02);
    for (const sx of [-0.14, 0.14]) {
      const lapel = addOutlinedMesh(
        rig.customAttachmentGroup,
        new THREE.BoxGeometry(0.11, 0.36, 0.06),
        skin.secondary,
      );
      lapel.position.set(sx, 0.32, 0.2);
      lapel.rotation.z = sx > 0 ? -0.18 : 0.18;
    }
    const belt = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.BoxGeometry(0.62, 0.11, 0.43),
      custom.accentColor,
      custom.accentColor,
      0.55,
    );
    belt.position.set(0, 0.04, 0);
    const buckle = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.BoxGeometry(0.16, 0.13, 0.06),
      0xffd62e,
      0xffd62e,
      0.6,
    );
    buckle.position.set(0, 0.04, 0.22);
    const coatBack = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.BoxGeometry(0.6, 0.62, 0.1),
      custom.topColor,
    );
    coatBack.position.set(0, -0.26, -0.18);
    coatBack.rotation.x = 0.16;
    for (const sx of [-0.26, 0.26]) {
      const flap = addOutlinedMesh(
        rig.customAttachmentGroup,
        new THREE.BoxGeometry(0.15, 0.54, 0.36),
        custom.topColor,
      );
      flap.position.set(sx, -0.24, 0);
      flap.rotation.z = sx > 0 ? -0.15 : 0.15;
    }
  } else if (custom.outfitType === 'samurai_vest') {
    const chest = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.BoxGeometry(0.6, 0.44, 0.42),
      custom.topColor,
    );
    chest.position.set(0, 0.25, 0.02);
    const chestCrest = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.OctahedronGeometry(0.11, 0),
      custom.accentColor,
      custom.accentColor,
      0.9,
    );
    chestCrest.position.set(0, 0.32, 0.24);
    const sash = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.BoxGeometry(0.64, 0.14, 0.44),
      custom.accentColor,
      custom.accentColor,
      0.65,
    );
    sash.position.set(0, 0.04, 0);
    for (const sx of [-0.46, 0.46]) {
      for (let tier = 0; tier < 3; tier++) {
        const sode = addOutlinedMesh(
          rig.customAttachmentGroup,
          new THREE.BoxGeometry(0.26 - tier * 0.02, 0.11, 0.38),
          tier === 0 ? custom.accentColor : tier === 1 ? custom.topColor : skin.secondary,
        );
        sode.position.set(sx, 0.48 - tier * 0.12, 0);
        sode.rotation.z = sx > 0 ? -0.32 : 0.32;
      }
    }
  } else if (custom.outfitType === 'armor') {
    for (const sx of [-0.46, 0.46]) {
      const pauldron = addOutlinedMesh(
        rig.customAttachmentGroup,
        new THREE.BoxGeometry(0.3, 0.26, 0.38),
        custom.accentColor,
      );
      pauldron.position.set(sx, 0.42, 0);
      pauldron.rotation.z = sx > 0 ? -0.25 : 0.25;
      const vent = addOutlinedMesh(
        rig.customAttachmentGroup,
        new THREE.BoxGeometry(0.16, 0.07, 0.4),
        skin.visor,
        skin.visor,
        0.75,
      );
      vent.position.set(sx, 0.42, 0);
      vent.rotation.z = sx > 0 ? -0.25 : 0.25;
    }
    const chestPlate = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.BoxGeometry(0.58, 0.36, 0.4),
      skin.secondary,
    );
    chestPlate.position.set(0, 0.24, 0.03);
    const reactor = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12),
      custom.accentColor,
      custom.accentColor,
      0.95,
    );
    reactor.rotation.x = Math.PI / 2;
    reactor.position.set(0, 0.26, 0.24);
  } else if (custom.outfitType === 'cyber_suit') {
    const coreRing = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.TorusGeometry(0.15, 0.038, 8, 18),
      custom.accentColor,
      custom.accentColor,
      1.05,
    );
    coreRing.position.set(0, 0.24, 0.22);
    const coreGem = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.OctahedronGeometry(0.08, 0),
      0xffffff,
      custom.accentColor,
      1.2,
    );
    coreGem.position.set(0, 0.24, 0.23);
    for (let s = 0; s < 3; s++) {
      const node = addOutlinedMesh(
        rig.customAttachmentGroup,
        new THREE.BoxGeometry(0.09, 0.07, 0.08),
        custom.accentColor,
        custom.accentColor,
        0.9,
      );
      node.position.set(0, 0.42 - s * 0.15, -0.21);
    }
    for (const sx of [-0.36, 0.36]) {
      const fin = addOutlinedMesh(
        rig.customAttachmentGroup,
        new THREE.BoxGeometry(0.08, 0.44, 0.28),
        custom.accentColor,
        custom.accentColor,
        0.65,
      );
      fin.position.set(sx, 0.36, -0.06);
    }
  } else if (custom.outfitType === 'shirt') {
    const collar = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.TorusGeometry(0.2, 0.045, 8, 16),
      skin.secondary,
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.49, 0);
    const chestLogo = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.BoxGeometry(0.28, 0.16, 0.04),
      custom.accentColor,
      custom.accentColor,
      0.5,
    );
    chestLogo.position.set(0, 0.26, 0.2);
    const stripe = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.BoxGeometry(0.58, 0.06, 0.41),
      skin.secondary,
    );
    stripe.position.set(0, 0.06, 0);
  } else if (custom.outfitType === 'hoodie') {
    const hood = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.TorusGeometry(0.29, 0.11, 8, 16),
      custom.topColor,
    );
    hood.rotation.x = Math.PI / 2 - 0.22;
    hood.position.set(0, 0.52, -0.05);
    const pocket = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.BoxGeometry(0.42, 0.18, 0.06),
      skin.secondary,
    );
    pocket.position.set(0, 0.05, 0.2);
    for (const sx of [-0.09, 0.09]) {
      const cord = addOutlinedMesh(
        rig.customAttachmentGroup,
        new THREE.BoxGeometry(0.03, 0.22, 0.04),
        custom.accentColor,
        custom.accentColor,
        0.55,
      );
      cord.position.set(sx, 0.34, 0.21);
    }
  } else if (custom.outfitType === 'tactical_ops') {
    // Spec-Ops Modular Plate Carrier Vest with magazine pouches & radio antenna
    const vest = addOutlinedMesh(rig.customAttachmentGroup, new THREE.BoxGeometry(0.6, 0.48, 0.44), 0x1a2234);
    vest.position.set(0, 0.24, 0.02);
    for (const sx of [-0.15, 0, 0.15]) {
      const magPouch = addOutlinedMesh(rig.customAttachmentGroup, new THREE.BoxGeometry(0.11, 0.17, 0.09), custom.topColor);
      magPouch.position.set(sx, 0.16, 0.25);
    }
    const chestBadge = addOutlinedMesh(rig.customAttachmentGroup, new THREE.BoxGeometry(0.18, 0.07, 0.06), custom.accentColor, custom.accentColor, 0.85);
    chestBadge.position.set(0.12, 0.36, 0.24);
    const antenna = addOutlinedMesh(rig.customAttachmentGroup, new THREE.CylinderGeometry(0.015, 0.02, 0.45, 6), 0x111520);
    antenna.position.set(-0.24, 0.62, -0.18);
  } else if (custom.outfitType === 'cyber_ninja') {
    // Sleek cyber-ninja harness with glowing X-straps & twin shoulder kunai guards
    const chest = addOutlinedMesh(rig.customAttachmentGroup, new THREE.BoxGeometry(0.56, 0.46, 0.4), 0x141829);
    chest.position.set(0, 0.24, 0.01);
    for (const tilt of [-0.55, 0.55]) {
      const strap = addOutlinedMesh(rig.customAttachmentGroup, new THREE.BoxGeometry(0.07, 0.52, 0.05), custom.accentColor, custom.accentColor, 0.9);
      strap.position.set(0, 0.25, 0.22);
      strap.rotation.z = tilt;
    }
    for (const sx of [-0.42, 0.42]) {
      const guard = addOutlinedMesh(rig.customAttachmentGroup, new THREE.ConeGeometry(0.14, 0.34, 4), custom.topColor);
      guard.position.set(sx, 0.44, 0);
      guard.rotation.z = sx > 0 ? -1.1 : 1.1;
    }
  } else if (custom.outfitType === 'ballgown') {
    // Layered Royal Ballgown: fitted bodice + flared tiered skirt + waist sash
    const bodice = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.CylinderGeometry(0.28, 0.25, 0.44, 14),
      custom.topColor,
    );
    bodice.position.set(0, 0.28, 0);
    const upperTier = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.CylinderGeometry(0.3, 0.68, 0.42, 18),
      custom.topColor,
    );
    upperTier.position.set(0, -0.08, 0);
    const lowerTier = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.CylinderGeometry(0.56, 0.86, 0.48, 20),
      custom.bottomColor,
    );
    lowerTier.position.set(0, -0.44, 0);
    const hemRing = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.TorusGeometry(0.84, 0.036, 8, 26),
      custom.accentColor,
      custom.accentColor,
      0.7,
    );
    hemRing.rotation.x = Math.PI / 2;
    hemRing.position.set(0, -0.66, 0);
    const waistBow = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.BoxGeometry(0.32, 0.14, 0.12),
      custom.accentColor,
      custom.accentColor,
      0.65,
    );
    waistBow.position.set(0, 0.08, -0.26);
  } else if (custom.outfitType === 'sundress') {
    // Breezy Pleated Sundress + waist ribbon + shoulder straps
    const skirt = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.CylinderGeometry(0.28, 0.66, 0.58, 16),
      custom.topColor,
    );
    skirt.position.set(0, -0.18, 0);
    const trim = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.TorusGeometry(0.64, 0.028, 8, 24),
      custom.accentColor,
      custom.accentColor,
      0.55,
    );
    trim.rotation.x = Math.PI / 2;
    trim.position.set(0, -0.45, 0);
    const belt = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.CylinderGeometry(0.31, 0.31, 0.09, 14),
      custom.accentColor,
      custom.accentColor,
      0.6,
    );
    belt.position.set(0, 0.09, 0);
    for (const sx of [-0.16, 0.16]) {
      const strap = addOutlinedMesh(
        rig.customAttachmentGroup,
        new THREE.BoxGeometry(0.07, 0.44, 0.36),
        custom.accentColor,
      );
      strap.position.set(sx, 0.34, 0);
    }
  } else if (custom.outfitType === 'cyber_kimono') {
    // Neo-Kyoto Cyber Kimono Dress: flared sleeves + obi sash + split skirt panels
    const obi = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.CylinderGeometry(0.33, 0.34, 0.18, 14),
      custom.accentColor,
      custom.accentColor,
      0.7,
    );
    obi.position.set(0, 0.08, 0);
    const kimonoSkirt = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.CylinderGeometry(0.32, 0.54, 0.62, 16),
      custom.topColor,
    );
    kimonoSkirt.position.set(0, -0.22, 0);
    const collarV = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.BoxGeometry(0.24, 0.34, 0.06),
      skin.secondary,
      custom.accentColor,
      0.4,
    );
    collarV.position.set(0, 0.32, 0.21);
    const obiKnot = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.BoxGeometry(0.28, 0.22, 0.14),
      custom.accentColor,
      custom.accentColor,
      0.75,
    );
    obiKnot.position.set(0, 0.08, -0.24);
  } else if (custom.outfitType === 'tactical_dress') {
    // Combat Valkyrie Tactical Dress: armored corset + pleated battle skirt + utility belt
    const corset = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.CylinderGeometry(0.3, 0.26, 0.44, 14),
      0x182034,
    );
    corset.position.set(0, 0.28, 0);
    const battleSkirt = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.CylinderGeometry(0.29, 0.56, 0.48, 12),
      custom.topColor,
    );
    battleSkirt.position.set(0, -0.14, 0);
    const neonTrim = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.TorusGeometry(0.55, 0.028, 8, 22),
      custom.accentColor,
      custom.accentColor,
      0.95,
    );
    neonTrim.rotation.x = Math.PI / 2;
    neonTrim.position.set(0, -0.37, 0);
    const crest = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.OctahedronGeometry(0.085, 0),
      custom.accentColor,
      custom.accentColor,
      1.0,
    );
    crest.position.set(0, 0.32, 0.23);
  } else if (custom.outfitType === 'crop_jacket') {
    // Cropped Street Bomber Jacket + high-waist accent belt
    const bomber = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.BoxGeometry(0.6, 0.34, 0.44),
      custom.topColor,
    );
    bomber.position.set(0, 0.34, 0);
    const collar = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.TorusGeometry(0.22, 0.06, 8, 16),
      custom.accentColor,
      custom.accentColor,
      0.55,
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.5, 0);
    const waistBelt = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.BoxGeometry(0.54, 0.09, 0.38),
      custom.accentColor,
      custom.accentColor,
      0.7,
    );
    waistBelt.position.set(0, 0.02, 0);
  } else if (custom.outfitType === 'neon_hoodie') {
    // Oversized Neon Streetwear Hoodie with glowing tech stripes
    const hood = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.TorusGeometry(0.31, 0.11, 8, 16),
      custom.topColor,
    );
    hood.rotation.x = Math.PI / 2 - 0.25;
    hood.position.set(0, 0.53, -0.05);
    const body = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.BoxGeometry(0.62, 0.52, 0.45),
      custom.topColor,
    );
    body.position.set(0, 0.24, 0);
    const neonFrame = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.BoxGeometry(0.64, 0.07, 0.47),
      custom.accentColor,
      custom.accentColor,
      1.05,
    );
    neonFrame.position.set(0, 0.02, 0);
  } else {
    // Tactical Jacket with sculpted lapels, belt trim & glowing chest zipper
    const collar = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.BoxGeometry(0.62, 0.16, 0.45),
      skin.secondary,
    );
    collar.position.set(0, 0.48, 0);
    for (const sx of [-0.13, 0.13]) {
      const lapel = addOutlinedMesh(
        rig.customAttachmentGroup,
        new THREE.BoxGeometry(0.11, 0.34, 0.05),
        custom.topColor,
      );
      lapel.position.set(sx, 0.32, 0.21);
      lapel.rotation.z = sx > 0 ? -0.18 : 0.18;
    }
    const zip = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.BoxGeometry(0.055, 0.45, 0.045),
      custom.accentColor,
      custom.accentColor,
      0.7,
    );
    zip.position.set(0, 0.24, 0.215);
    const hemBelt = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.BoxGeometry(0.6, 0.085, 0.43),
      0x182034,
    );
    hemBelt.position.set(0, 0.03, 0);
    const beltBuckle = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.BoxGeometry(0.13, 0.095, 0.05),
      custom.accentColor,
      custom.accentColor,
      0.75,
    );
    beltBuckle.position.set(0, 0.03, 0.225);
    for (const sx of [-0.22, 0.22]) {
      const shoulderPad = addOutlinedMesh(
        rig.customAttachmentGroup,
        new THREE.BoxGeometry(0.21, 0.09, 0.38),
        custom.accentColor,
      );
      shoulderPad.position.set(sx, 0.48, 0);
    }
  }

  // Pants / Lower details
  if (custom.pantsType === 'cargo') {
    for (const sx of [-0.26, 0.26]) {
      const pouch = addOutlinedMesh(
        rig.customAttachmentGroup,
        new THREE.BoxGeometry(0.17, 0.24, 0.25),
        custom.accentColor,
      );
      pouch.position.set(sx, -0.26, 0.06);
      const flap = addOutlinedMesh(
        rig.customAttachmentGroup,
        new THREE.BoxGeometry(0.18, 0.06, 0.26),
        skin.secondary,
      );
      flap.position.set(sx, -0.16, 0.06);
    }
  } else if (custom.pantsType === 'shorts') {
    const skinBand = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.CylinderGeometry(0.28, 0.26, 0.16, 12),
      custom.skinTone,
    );
    skinBand.position.set(0, -0.24, 0);
  } else if (custom.pantsType === 'cyber_leggings') {
    for (const sx of [-0.22, 0.22]) {
      const stripe = addOutlinedMesh(
        rig.customAttachmentGroup,
        new THREE.BoxGeometry(0.06, 0.4, 0.27),
        custom.accentColor,
        custom.accentColor,
        0.9,
      );
      stripe.position.set(sx, -0.28, 0.02);
    }
  } else {
    // Tactical Knee Guards / Belt Loops
    for (const sx of [-0.17, 0.17]) {
      const holster = addOutlinedMesh(
        rig.customAttachmentGroup,
        new THREE.BoxGeometry(0.08, 0.2, 0.18),
        0x182034,
      );
      holster.position.set(sx, -0.26, 0.05);
    }
  }

  // Sculpted, Detailed 3D Footwear on left & right leg pivots
  const shoeCol = custom.shoeColor ?? 0x24e5ff;
  const shoeType = custom.shoeType ?? 'sneakers';
  for (const foot of [rig.footLGroup, rig.footRGroup]) {
    if (shoeType === 'combat_boots') {
      const shaft = addOutlinedMesh(foot, new THREE.CylinderGeometry(0.125, 0.135, 0.28, 10), shoeCol);
      shaft.position.set(0, 0.11, -0.01);
      const vamp = addOutlinedMesh(foot, new THREE.BoxGeometry(0.24, 0.15, 0.36), shoeCol);
      vamp.position.set(0, 0.01, 0.07);
      const toeCap = addOutlinedMesh(foot, new THREE.SphereGeometry(0.125, 10, 8), 0x181d2c);
      toeCap.scale.set(0.95, 0.58, 1.08);
      toeCap.position.set(0, -0.01, 0.22);
      const lugSole = addOutlinedMesh(foot, new THREE.BoxGeometry(0.26, 0.08, 0.43), 0x121622);
      lugSole.position.set(0, -0.06, 0.06);
      const strap = addOutlinedMesh(foot, new THREE.BoxGeometry(0.26, 0.05, 0.1), custom.accentColor, custom.accentColor, 0.45);
      strap.position.set(0, 0.16, 0.08);
    } else if (shoeType === 'hover_boots') {
      const shell = addOutlinedMesh(foot, new THREE.BoxGeometry(0.23, 0.2, 0.37), shoeCol);
      shell.position.set(0, 0.06, 0.05);
      const aeroNose = addOutlinedMesh(foot, new THREE.ConeGeometry(0.12, 0.22, 8), shoeCol);
      aeroNose.rotation.x = Math.PI * 0.5;
      aeroNose.position.set(0, 0.02, 0.26);
      const collar = addOutlinedMesh(foot, new THREE.TorusGeometry(0.13, 0.032, 6, 14), custom.accentColor, custom.accentColor, 0.8);
      collar.rotation.x = Math.PI * 0.5;
      collar.position.set(0, 0.17, 0.01);
      const thruster = addOutlinedMesh(foot, new THREE.CylinderGeometry(0.11, 0.15, 0.075, 12), custom.accentColor, custom.accentColor, 1.2);
      thruster.position.set(0, -0.07, 0.04);
    } else if (shoeType === 'cyber_greaves') {
      const shin = addOutlinedMesh(foot, new THREE.CylinderGeometry(0.135, 0.125, 0.34, 8), shoeCol);
      shin.position.set(0, 0.15, 0.01);
      const kneePlate = addOutlinedMesh(foot, new THREE.BoxGeometry(0.2, 0.12, 0.08), custom.accentColor, custom.accentColor, 0.75);
      kneePlate.position.set(0, 0.3, 0.12);
      const toe = addOutlinedMesh(foot, new THREE.BoxGeometry(0.23, 0.13, 0.39), 0x1a2234);
      toe.position.set(0, 0.0, 0.08);
      const sole = addOutlinedMesh(foot, new THREE.BoxGeometry(0.25, 0.055, 0.42), custom.accentColor, custom.accentColor, 0.85);
      sole.position.set(0, -0.06, 0.08);
    } else if (shoeType === 'high_tops') {
      const upper = addOutlinedMesh(foot, new THREE.BoxGeometry(0.22, 0.23, 0.35), shoeCol);
      upper.position.set(0, 0.07, 0.05);
      const toeBox = addOutlinedMesh(foot, new THREE.SphereGeometry(0.115, 10, 8), 0xf8fbff);
      toeBox.scale.set(0.95, 0.55, 1.05);
      toeBox.position.set(0, -0.01, 0.21);
      const sole = addOutlinedMesh(foot, new THREE.BoxGeometry(0.25, 0.07, 0.41), 0xf8fbff);
      sole.position.set(0, -0.055, 0.06);
      const cuff = addOutlinedMesh(foot, new THREE.TorusGeometry(0.13, 0.035, 6, 14), custom.accentColor, custom.accentColor, 0.65);
      cuff.rotation.x = Math.PI * 0.5;
      cuff.position.set(0, 0.19, 0.01);
      const tongue = addOutlinedMesh(foot, new THREE.BoxGeometry(0.12, 0.09, 0.05), 0xf8fbff);
      tongue.position.set(0, 0.16, 0.14);
      tongue.rotation.x = -0.25;
    } else {
      // Sculpted Low-Top Aero Sneakers with toe cap, midsole & neon side-stripe
      const body = addOutlinedMesh(foot, new THREE.BoxGeometry(0.22, 0.15, 0.34), shoeCol);
      body.position.set(0, 0.03, 0.05);
      const toeBox = addOutlinedMesh(foot, new THREE.SphereGeometry(0.115, 10, 8), shoeCol);
      toeBox.scale.set(0.96, 0.56, 1.12);
      toeBox.position.set(0, 0.0, 0.2);
      const heel = addOutlinedMesh(foot, new THREE.BoxGeometry(0.21, 0.16, 0.12), custom.accentColor);
      heel.position.set(0, 0.05, -0.08);
      const sole = addOutlinedMesh(foot, new THREE.BoxGeometry(0.25, 0.065, 0.42), 0xf8fbff);
      sole.position.set(0, -0.06, 0.07);
      const stripe = addOutlinedMesh(foot, new THREE.BoxGeometry(0.24, 0.045, 0.22), custom.accentColor, custom.accentColor, 0.7);
      stripe.position.set(0, 0.035, 0.06);
      const tongue = addOutlinedMesh(foot, new THREE.BoxGeometry(0.12, 0.07, 0.06), 0xf8fbff);
      tongue.position.set(0, 0.11, 0.11);
      tongue.rotation.x = -0.35;
    }
  }

  // Skin-tone neck
  const neck = addOutlinedMesh(
    rig.headAttachmentGroup,
    new THREE.CylinderGeometry(0.16, 0.18, 0.14, 12),
    custom.skinTone,
  );
  neck.position.set(0, -0.04, 0);

  // Upgraded Hairstyles & Helmets
  if (custom.hairHelmet === 'spiky_hair') {
    const cap = addOutlinedMesh(rig.headAttachmentGroup, new THREE.SphereGeometry(0.33, 12, 10), custom.hairColor);
    cap.position.set(0, 0.36, -0.02);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const spike = addOutlinedMesh(rig.headAttachmentGroup, new THREE.ConeGeometry(0.11, 0.4, 6), custom.hairColor);
      spike.position.set(Math.sin(ang) * 0.22, 0.56, Math.cos(ang) * 0.22);
      spike.rotation.z = -Math.sin(ang) * 0.58;
      spike.rotation.x = Math.cos(ang) * 0.58;
    }
    const frontBang = addOutlinedMesh(rig.headAttachmentGroup, new THREE.ConeGeometry(0.09, 0.28, 5), custom.hairColor);
    frontBang.position.set(0.06, 0.38, 0.28);
    frontBang.rotation.x = Math.PI * 0.65;
  } else if (custom.hairHelmet === 'ponytail') {
    const cap = addOutlinedMesh(rig.headAttachmentGroup, new THREE.SphereGeometry(0.34, 12, 10), custom.hairColor);
    cap.position.set(0, 0.36, -0.02);
    const band = addOutlinedMesh(
      rig.headAttachmentGroup,
      new THREE.TorusGeometry(0.12, 0.035, 8, 14),
      custom.accentColor,
      custom.accentColor,
      0.65,
    );
    band.position.set(0, 0.44, -0.26);
    band.rotation.x = Math.PI * 0.3;
    const tail = addOutlinedMesh(rig.headAttachmentGroup, new THREE.ConeGeometry(0.16, 0.64, 8), custom.hairColor);
    tail.position.set(0, 0.26, -0.42);
    tail.rotation.x = -Math.PI * 0.72;
  } else if (custom.hairHelmet === 'bob_cut') {
    const bob = addOutlinedMesh(rig.headAttachmentGroup, new THREE.CylinderGeometry(0.34, 0.4, 0.44, 14), custom.hairColor);
    bob.position.set(0, 0.32, -0.05);
    for (const sx of [-0.24, 0.24]) {
      const lock = addOutlinedMesh(rig.headAttachmentGroup, new THREE.BoxGeometry(0.11, 0.34, 0.14), custom.hairColor);
      lock.position.set(sx, 0.2, 0.18);
    }
  } else if (custom.hairHelmet === 'mohawk') {
    for (let i = 0; i < 5; i++) {
      const fin = addOutlinedMesh(
        rig.headAttachmentGroup,
        new THREE.BoxGeometry(0.11, 0.28, 0.15),
        custom.hairColor,
        custom.hairColor,
        0.45,
      );
      fin.position.set(0, 0.55 - i * 0.04, 0.18 - i * 0.13);
      fin.rotation.x = -0.28 * i;
    }
  } else if (custom.hairHelmet === 'mech_helm') {
    const dome = addOutlinedMesh(rig.headAttachmentGroup, new THREE.BoxGeometry(0.62, 0.46, 0.62), custom.topColor);
    dome.position.set(0, 0.3, 0);
    for (const sx of [-0.36, 0.36]) {
      const wing = addOutlinedMesh(
        rig.headAttachmentGroup,
        new THREE.BoxGeometry(0.08, 0.48, 0.24),
        custom.accentColor,
        custom.accentColor,
        0.85,
      );
      wing.position.set(sx, 0.44, -0.06);
      wing.rotation.x = -0.35;
      const vFin = addOutlinedMesh(
        rig.headAttachmentGroup,
        new THREE.BoxGeometry(0.24, 0.06, 0.06),
        0xffd62e,
        0xffd62e,
        0.75,
      );
      vFin.position.set(sx * 0.45, 0.56, 0.28);
      vFin.rotation.z = sx > 0 ? 0.38 : -0.38;
    }
  } else if (custom.hairHelmet === 'tactical_beret') {
    const beret = addOutlinedMesh(rig.headAttachmentGroup, new THREE.CylinderGeometry(0.38, 0.32, 0.16, 14), custom.hairColor);
    beret.position.set(0.05, 0.52, 0);
    beret.rotation.z = -0.22;
    const emblem = addOutlinedMesh(rig.headAttachmentGroup, new THREE.OctahedronGeometry(0.07, 0), custom.accentColor, custom.accentColor, 0.9);
    emblem.position.set(-0.14, 0.52, 0.32);
  } else if (custom.hairHelmet === 'cyber_visor_hair') {
    const cap = addOutlinedMesh(rig.headAttachmentGroup, new THREE.SphereGeometry(0.34, 12, 10), custom.hairColor);
    cap.position.set(0, 0.38, -0.02);
    const wrapVisor = addOutlinedMesh(rig.headAttachmentGroup, new THREE.BoxGeometry(0.64, 0.18, 0.28), custom.accentColor, custom.accentColor, 1.1);
    wrapVisor.position.set(0, 0.28, 0.22);
  }

  // Head & Back Accessories (stack cleanly on top of hair/helmet!)
  if (custom.accessory === 'visor') {
    const shades = addOutlinedMesh(
      rig.headAttachmentGroup,
      new THREE.BoxGeometry(0.58, 0.16, 0.18),
      0x24e5ff,
      0x24e5ff,
      0.9,
    );
    shades.position.set(0, 0.24, 0.26);
  } else if (custom.accessory === 'cap') {
    const dome = addOutlinedMesh(
      rig.headAttachmentGroup,
      new THREE.CylinderGeometry(0.33, 0.35, 0.18, 16),
      0xff3b9a,
    );
    dome.position.set(0, 0.52, 0);
    const brim = addOutlinedMesh(
      rig.headAttachmentGroup,
      new THREE.BoxGeometry(0.46, 0.06, 0.34),
      0xffd62e,
    );
    brim.position.set(0, 0.44, 0.25);
  } else if (custom.accessory === 'horns') {
    for (const sx of [-0.22, 0.22]) {
      const horn = addOutlinedMesh(
        rig.headAttachmentGroup,
        new THREE.ConeGeometry(0.1, 0.38, 8),
        0xff7b24,
        0xff7b24,
        0.55,
      );
      horn.position.set(sx, 0.6, 0.05);
      horn.rotation.z = sx > 0 ? -0.35 : 0.35;
    }
  } else if (custom.accessory === 'crown') {
    const halo = addOutlinedMesh(
      rig.headAttachmentGroup,
      new THREE.TorusGeometry(0.28, 0.055, 8, 24),
      0xffd62e,
      0xffd62e,
      0.95,
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.68, 0);
  } else if (custom.accessory === 'cat_ears') {
    const band = addOutlinedMesh(rig.headAttachmentGroup, new THREE.TorusGeometry(0.32, 0.035, 8, 18, Math.PI), 0x1e2538);
    band.position.set(0, 0.38, 0);
    for (const sx of [-0.24, 0.24]) {
      const ear = addOutlinedMesh(
        rig.headAttachmentGroup,
        new THREE.ConeGeometry(0.11, 0.26, 4),
        0xff66c4,
        0xff66c4,
        0.75,
      );
      ear.position.set(sx, 0.61, 0.02);
      ear.rotation.z = sx > 0 ? -0.28 : 0.28;
    }
  } else if (custom.accessory === 'headset') {
    const arch = addOutlinedMesh(rig.headAttachmentGroup, new THREE.TorusGeometry(0.35, 0.035, 8, 18, Math.PI), 0x1f2a44);
    arch.position.set(0, 0.34, 0);
    for (const sx of [-0.36, 0.36]) {
      const cup = addOutlinedMesh(
        rig.headAttachmentGroup,
        new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12),
        0x39f076,
        0x39f076,
        0.7,
      );
      cup.rotation.z = Math.PI / 2;
      cup.position.set(sx, 0.24, 0);
    }
    const mic = addOutlinedMesh(rig.headAttachmentGroup, new THREE.BoxGeometry(0.04, 0.04, 0.24), 0x24e5ff, 0x24e5ff, 0.8);
    mic.position.set(0.3, 0.14, 0.14);
  } else if (custom.accessory === 'wings') {
    for (const sx of [-1, 1]) {
      const wing = addOutlinedMesh(
        rig.customAttachmentGroup,
        new THREE.BoxGeometry(0.68, 0.38, 0.06),
        0x24e5ff,
        0x24e5ff,
        0.85,
      );
      wing.position.set(sx * 0.56, 0.34, -0.26);
      wing.rotation.z = sx * 0.36;
      wing.rotation.y = sx * -0.25;
      const tip = addOutlinedMesh(
        rig.customAttachmentGroup,
        new THREE.BoxGeometry(0.46, 0.18, 0.05),
        0xffd62e,
        0xffd62e,
        0.8,
      );
      tip.position.set(sx * 0.78, 0.12, -0.28);
      tip.rotation.z = sx * 0.18;
    }
  } else if (custom.accessory === 'aura_halo') {
    const outerRing = addOutlinedMesh(
      rig.headAttachmentGroup,
      new THREE.TorusGeometry(0.38, 0.035, 8, 28),
      0xd946ef,
      0xd946ef,
      1.1,
    );
    outerRing.rotation.x = Math.PI / 2 - 0.18;
    outerRing.position.set(0, 0.74, -0.04);
    const innerRing = addOutlinedMesh(
      rig.headAttachmentGroup,
      new THREE.TorusGeometry(0.24, 0.03, 8, 24),
      0x24e5ff,
      0x24e5ff,
      1.1,
    );
    innerRing.rotation.x = Math.PI / 2 + 0.18;
    innerRing.position.set(0, 0.74, -0.04);
  } else if (custom.accessory === 'vortex_crest') {
    const crownRing = addOutlinedMesh(
      rig.headAttachmentGroup,
      new THREE.TorusGeometry(0.32, 0.04, 8, 24),
      0x24e5ff,
      0x24e5ff,
      1.15,
    );
    crownRing.rotation.x = Math.PI / 2 - 0.12;
    crownRing.position.set(0, 0.68, 0);
    for (const sx of [-0.36, 0, 0.36]) {
      const crystal = addOutlinedMesh(
        rig.headAttachmentGroup,
        new THREE.OctahedronGeometry(sx === 0 ? 0.13 : 0.095, 0),
        sx === 0 ? 0xffd62e : 0xff3b9a,
        sx === 0 ? 0xffd62e : 0xff3b9a,
        0.95,
      );
      crystal.position.set(sx, sx === 0 ? 0.84 : 0.72, sx === 0 ? 0.1 : -0.05);
      crystal.scale.set(0.85, 1.45, 0.85);
    }
  } else if (custom.accessory === 'scarf') {
    const wrap = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.TorusGeometry(0.26, 0.085, 8, 18),
      0xff3b9a,
      0xff3b9a,
      0.45,
    );
    wrap.rotation.x = Math.PI / 2;
    wrap.position.set(0, 0.5, 0);
    const tail = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.BoxGeometry(0.18, 0.54, 0.05),
      0xff3b9a,
      0xff3b9a,
      0.45,
    );
    tail.position.set(0.14, 0.24, -0.26);
    tail.rotation.x = 0.28;
    tail.rotation.z = -0.15;
  } else if (custom.accessory === 'backpack') {
    const pack = addOutlinedMesh(rig.customAttachmentGroup, new THREE.BoxGeometry(0.46, 0.48, 0.22), 0x1e2538);
    pack.position.set(0, 0.24, -0.28);
    for (const sx of [-0.14, 0.14]) {
      const pod = addOutlinedMesh(
        rig.customAttachmentGroup,
        new THREE.CylinderGeometry(0.08, 0.1, 0.36, 10),
        0x24e5ff,
        0x24e5ff,
        0.75,
      );
      pod.position.set(sx, 0.2, -0.38);
    }
  } else if (custom.accessory === 'katana_back') {
    const sheath = addOutlinedMesh(rig.customAttachmentGroup, new THREE.BoxGeometry(0.08, 1.15, 0.08), 0x161b29);
    sheath.position.set(0.02, 0.26, -0.26);
    sheath.rotation.z = -0.58;
    const edge = addOutlinedMesh(
      rig.customAttachmentGroup,
      new THREE.BoxGeometry(0.04, 0.85, 0.095),
      0x24e5ff,
      0x24e5ff,
      1.0,
    );
    edge.position.set(0.02, 0.26, -0.26);
    edge.rotation.z = -0.58;
    const hilt = addOutlinedMesh(rig.customAttachmentGroup, new THREE.BoxGeometry(0.24, 0.06, 0.12), 0xffd62e, 0xffd62e, 0.6);
    hilt.position.set(-0.28, 0.62, -0.26);
    hilt.rotation.z = -0.58;
  } else if (custom.accessory === 'tiara') {
    const band = addOutlinedMesh(
      rig.headAttachmentGroup,
      new THREE.TorusGeometry(0.32, 0.03, 8, 22, Math.PI * 1.1),
      0xffd62e,
      0xffd62e,
      0.85,
    );
    band.rotation.x = Math.PI / 2 - 0.3;
    band.position.set(0, 0.56, 0.06);
    for (const sx of [-0.14, 0, 0.14]) {
      const jewel = addOutlinedMesh(
        rig.headAttachmentGroup,
        new THREE.OctahedronGeometry(sx === 0 ? 0.08 : 0.055, 0),
        sx === 0 ? 0xff3b9a : 0x24e5ff,
        sx === 0 ? 0xff3b9a : 0x24e5ff,
        1.1,
      );
      jewel.scale.set(0.75, 1.4, 0.75);
      jewel.position.set(sx, sx === 0 ? 0.68 : 0.62, 0.25);
    }
  } else if (custom.accessory === 'angel_wings') {
    for (const sx of [-1, 1]) {
      for (let f = 0; f < 3; f++) {
        const feather = addOutlinedMesh(
          rig.customAttachmentGroup,
          new THREE.BoxGeometry(0.56 - f * 0.11, 0.17, 0.05),
          0xffffff,
          0xbae6fd,
          0.65,
        );
        feather.position.set(sx * (0.48 + f * 0.06), 0.44 - f * 0.16, -0.26);
        feather.rotation.z = sx * (0.42 - f * 0.16);
        feather.rotation.y = sx * -0.28;
      }
    }
  } else if (custom.accessory === 'ribbon_bow') {
    for (const sx of [-0.15, 0.15]) {
      const loop = addOutlinedMesh(
        rig.headAttachmentGroup,
        new THREE.BoxGeometry(0.2, 0.14, 0.08),
        0xff3b9a,
        0xff3b9a,
        0.55,
      );
      loop.position.set(sx, 0.57, -0.05);
      loop.rotation.z = sx > 0 ? -0.35 : 0.35;
    }
    const knot = addOutlinedMesh(rig.headAttachmentGroup, new THREE.SphereGeometry(0.065, 8, 8), 0xffd62e, 0xffd62e, 0.75);
    knot.position.set(0, 0.56, -0.05);
  } else if (custom.accessory === 'tech_goggles') {
    const strap = addOutlinedMesh(rig.headAttachmentGroup, new THREE.CylinderGeometry(0.35, 0.35, 0.1, 18, 1, true), 0x161b29);
    strap.position.set(0, 0.42, 0);
    for (const sx of [-0.15, 0.15]) {
      const lens = addOutlinedMesh(
        rig.headAttachmentGroup,
        new THREE.CylinderGeometry(0.11, 0.11, 0.08, 14),
        0x39f076,
        0x39f076,
        0.95,
      );
      lens.rotation.x = Math.PI / 2;
      lens.position.set(sx, 0.44, 0.3);
    }
  } else if (custom.accessory === 'fox_ears') {
    for (const sx of [-0.23, 0.23]) {
      const outer = addOutlinedMesh(
        rig.headAttachmentGroup,
        new THREE.ConeGeometry(0.12, 0.32, 4),
        0xff7b24,
        0xff7b24,
        0.4,
      );
      outer.position.set(sx, 0.62, 0.02);
      outer.rotation.z = sx > 0 ? -0.26 : 0.26;
      const inner = addOutlinedMesh(
        rig.headAttachmentGroup,
        new THREE.ConeGeometry(0.06, 0.18, 4),
        0xfff1f2,
      );
      inner.position.set(sx, 0.6, 0.07);
      inner.rotation.z = sx > 0 ? -0.26 : 0.26;
    }
  } else if (custom.accessory === 'flame_halo') {
    const ring = addOutlinedMesh(
      rig.headAttachmentGroup,
      new THREE.TorusGeometry(0.33, 0.04, 8, 24),
      0xff5a14,
      0xffb703,
      1.15,
    );
    ring.rotation.x = Math.PI / 2 - 0.14;
    ring.position.set(0, 0.72, -0.02);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = addOutlinedMesh(
        rig.headAttachmentGroup,
        new THREE.ConeGeometry(0.055, 0.16, 4),
        0xffd62e,
        0xff5a14,
        1.1,
      );
      spike.position.set(Math.cos(a) * 0.33, 0.8, Math.sin(a) * 0.33);
    }
  }

  // Held 3D Weapon in right hand (Melee sword/blade or Gun)
  if (meleeOverride) {
    buildHeldMeleeMesh(rig.handAttachmentGroup, meleeOverride.meleeId, meleeOverride.meleeSkin, includeInspectAura);
  } else if (weaponSkin) {
    buildHeldWeaponMesh(rig.handAttachmentGroup, weaponId, weaponSkin, weaponEnchant, evoGunLevel, includeInspectAura, charmId);
  }
}

export function applySkinToRig(rig: FighterRig, skin: SkinDef): void {
  const mPrim = rig.materials.get('Mat_Primary');
  const mSec = rig.materials.get('Mat_Secondary');
  const mAcc = rig.materials.get('Mat_Accent');
  const mVis = rig.materials.get('Mat_Visor');
  if (mPrim) mPrim.color.setHex(skin.primary);
  if (mSec) mSec.color.setHex(skin.secondary);
  if (mAcc) {
    mAcc.color.setHex(skin.accent);
    mAcc.emissive.setHex(skin.accent);
  }
  if (mVis) {
    mVis.color.setHex(skin.visor);
    mVis.emissive.setHex(skin.visor);
  }
}

export function createFirstPersonViewmodel(
  template: THREE.Group,
  weaponSkin: WeaponSkinDef,
  custom: PlayerCustomization,
): FirstPersonViewmodel {
  const root = new THREE.Group();
  const gunGroup = template.clone(true);
  const materials = applyCelStyle(gunGroup, {
    outlineThickness: 0.01,
    castShadow: false,
    receiveShadow: false,
    palette: {
      Mat_Primary: { color: weaponSkin.bodyColor },
      Mat_Secondary: { color: 0xb9cce8 },
      Mat_Accent: { color: weaponSkin.trimColor, emissive: weaponSkin.trimColor, emissiveIntensity: 0.42 },
      Mat_Dark: { color: 0x161b29 },
      Mat_Visor: { color: weaponSkin.glowColor, emissive: weaponSkin.glowColor, emissiveIntensity: 1.05 },
      Mat_Sleeve: { color: custom.topColor },
      Mat_Hand: { color: custom.skinTone },
    },
  });

  // Hide the legacy generic blaster meshes from fps_blaster.glb while keeping the forearm sleeve
  gunGroup.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && !obj.userData.isOutline) {
      const m = obj as THREE.Mesh;
      const matName = (m.material as THREE.Material)?.name ?? '';
      if (matName !== 'Mat_Sleeve' && matName !== 'Mat_Hand') {
        m.visible = false;
      }
    }
  });

  // Add a clean cel-shaded right hand gripping the procedural weapon handle
  const handMat = new THREE.MeshToonMaterial({
    name: 'Mat_Hand',
    color: custom.skinTone,
    gradientMap: getToonGradientMap(),
  });
  materials.set('Mat_Hand', handMat);
  const handMesh = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.072, 0.088), handMat);
  handMesh.position.set(0, -0.075, 0.065);
  const handOutline = new THREE.Mesh(handMesh.geometry, getOutlineMaterial());
  handOutline.scale.setScalar(1.08);
  handOutline.userData.isOutline = true;
  handMesh.add(handOutline);
  gunGroup.add(handMesh);

  gunGroup.position.set(0.27, -0.24, -0.44);
  gunGroup.rotation.set(0.03, -0.05, 0.0);
  root.add(gunGroup);

  const weaponAttachmentGroup = new THREE.Group();
  gunGroup.add(weaponAttachmentGroup);

  const fxGroup = new THREE.Group();
  fxGroup.name = 'WeaponSkinFxGroup';
  gunGroup.add(fxGroup);

  const flashMat = new THREE.MeshBasicMaterial({
    color: weaponSkin.glowColor,
    transparent: true,
    opacity: 0.52,
  });
  const muzzleFlash = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), flashMat);
  muzzleFlash.position.set(0, -0.01, -0.52);
  muzzleFlash.scale.set(0.75, 0.75, 1.75);
  muzzleFlash.visible = false;
  gunGroup.add(muzzleFlash);

  return {
    root,
    gunGroup,
    weaponAttachmentGroup,
    fxGroup,
    muzzleFlash,
    materials,
    recoil: 0,
    bobPhase: 0,
    flashTimer: 0,
    swayX: 0,
    swayY: 0,
    abilityPulse: 0,
    inspectTimer: 0,
    meleeSwingTimer: 0,
    meleeSwingDuration: 0.3,
    meleeComboStep: 0,
    isMeleeOnly: false,
    skinId: weaponSkin.id,
    skinGlowColor: weaponSkin.glowColor,
    fxPhase: 0,
  };
}

export function updateFirstPersonViewmodelAppearance(
  vm: FirstPersonViewmodel,
  weaponSkin: WeaponSkinDef,
  custom: PlayerCustomization,
  weaponId: WeaponId = 'rifle',
  weaponEnchant: WeaponEnchantmentId = 'none',
  evoGunLevel = 1,
  meleeOverride?: { meleeId: MeleeWeaponId; meleeSkin?: MeleeSkinDef },
  charmId = 'none',
): void {
  const mSlv = vm.materials.get('Mat_Sleeve');
  const mHand = vm.materials.get('Mat_Hand');
  if (mSlv) mSlv.color.setHex(custom.topColor);
  if (mHand) mHand.color.setHex(custom.skinTone);

  vm.weaponAttachmentGroup.clear();
  vm.fxGroup.clear();

  if (meleeOverride) {
    vm.isMeleeOnly = true;
    vm.muzzleFlash.visible = false;
    const mDef = getMeleeWeaponById(meleeOverride.meleeId);
    const mSkin = meleeOverride.meleeSkin ?? getMeleeSkinById('steel_edge');
    vm.skinId = mSkin.id;
    vm.skinGlowColor = mSkin.id === 'steel_edge' ? mDef.glowColor : mSkin.glowColor;
    const built = buildMelee3DModel(mDef.id, mSkin, {
      castShadow: false,
      outlineScale: 1.07,
    });
    const fpsMeleeScale =
      built.subClass === 'axe' || built.subClass === 'scythe'
        ? 0.56
        : built.subClass === 'katana' || built.subClass === 'energy_sword'
          ? 0.62
          : 0.72;
    built.root.scale.setScalar(fpsMeleeScale);
    // Hold blade upright & slightly angled across forward right view
    built.root.position.set(-0.02, -0.02, -0.04);
    built.root.rotation.set(-0.34, 0.24, 0.28);
    vm.weaponAttachmentGroup.add(built.root);
    vm.gunGroup.scale.set(1, 1, 1);
    vm.fxGroup.userData.activeFxGroup = built.fxGroup;
    return;
  }

  vm.isMeleeOnly = false;
  const wDef = getWeaponById(weaponId);
  vm.skinId = weaponSkin.id;
  vm.skinGlowColor = weaponSkin.glowColor;

  (vm.muzzleFlash.material as THREE.MeshBasicMaterial).color.setHex(
    wDef.isEvo && evoGunLevel >= 3
      ? wDef.color
      : weaponSkin.id === 'cyber_cyan'
        ? wDef.color
        : weaponSkin.glowColor,
  );

  // Build full distinct procedural 3D weapon + patterned skin + animated FX!
  const built = buildWeapon3DModel(weaponId, weaponSkin, weaponEnchant, {
    castShadow: false,
    outlineScale: 1.06,
    evoLevel: evoGunLevel,
    charmId,
  });
  const fpsScale =
    built.subClass === 'pistol' || built.subClass === 'revolver'
      ? 0.68
      : built.subClass === 'sniper_bolt' || built.subClass === 'sniper_rail'
        ? 0.64
        : built.subClass === 'gatling'
          ? 0.6
          : 0.64;

  built.root.scale.setScalar(fpsScale);
  built.root.position.set(0, 0.01, -0.02);
  vm.weaponAttachmentGroup.add(built.root);
  vm.gunGroup.scale.set(1, 1, 1);

  // Store fxGroup reference on vm so animateWeaponViewmodelFx animates barrels/cores/rings
  vm.fxGroup.userData.activeFxGroup = built.fxGroup;

  const muzzleZ = built.muzzleZ * fpsScale - 0.08;
  const muzzleY = built.muzzleY * fpsScale - 0.005;
  vm.muzzleFlash.position.set(0, muzzleY, muzzleZ);

  if (built.subClass === 'shotgun_pump' || built.subClass === 'shotgun_heavy') {
    vm.muzzleFlash.scale.set(1.05, 1.05, 1.8);
  } else if (built.subClass === 'pistol' || built.subClass === 'revolver') {
    vm.muzzleFlash.scale.set(0.55, 0.55, 1.15);
  } else if (built.subClass === 'smg' || built.subClass === 'gatling') {
    vm.muzzleFlash.scale.set(0.68, 0.68, 1.45);
  } else if (built.subClass === 'sniper_bolt' || built.subClass === 'sniper_rail') {
    vm.muzzleFlash.scale.set(0.85, 0.85, 2.05);
  } else {
    vm.muzzleFlash.scale.set(0.75, 0.75, 1.75);
  }
}

export function animateFxGroupChildren(
  group: THREE.Group,
  t: number,
  dt: number,
  inspectBoost = 0,
): void {
  const speedMult = 1 + inspectBoost * 1.15;
  for (const child of group.children) {
    const ud = child.userData;
    if (ud.spinX) child.rotation.x += ud.spinX * speedMult * dt;
    if (ud.spinY) child.rotation.y += ud.spinY * speedMult * dt;
    if (ud.spinZ) child.rotation.z += ud.spinZ * speedMult * dt;
    if (ud.swayAmp) {
      child.rotation.z = Math.sin(t * 1.25) * ud.swayAmp * (1 + inspectBoost * 0.4);
      child.rotation.x = Math.cos(t * 0.9) * ud.swayAmp * 0.55;
    }
    if (ud.bobAmp && ud.baseY !== undefined) {
      child.position.y = ud.baseY + Math.sin(t + (ud.phaseOff ?? 0)) * ud.bobAmp * (1 + inspectBoost * 0.45);
    }
    if (ud.orbitSpeed && ud.orbitRadius !== undefined) {
      ud.orbitAngle = (ud.orbitAngle ?? 0) + ud.orbitSpeed * speedMult * dt;
      const rad = ud.orbitRadius * (1 + inspectBoost * 0.14);
      if (ud.orbitXZ) {
        child.position.x = Math.cos(ud.orbitAngle) * rad;
        child.position.z = Math.sin(ud.orbitAngle) * rad;
        if (ud.bobAmp && ud.baseY !== undefined) {
          child.position.y = ud.baseY + Math.sin(t + (ud.phaseOff ?? 0)) * ud.bobAmp;
        }
      } else {
        child.position.x = Math.cos(ud.orbitAngle) * rad;
        child.position.y = (ud.baseY ?? 0.02) + Math.sin(ud.orbitAngle) * rad;
        child.rotation.z += dt * 3.0 * speedMult;
      }
    }
    if (ud.eqIndex !== undefined) {
      const hScale = 0.75 + (0.65 + inspectBoost * 0.35) * Math.abs(Math.sin(t * 1.6 + ud.eqIndex * 0.9));
      child.scale.y = hScale;
      child.position.y = (ud.baseY ?? 0.075) + (hScale - 1) * 0.01;
    }
    if (ud.pulse) {
      const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
      if (mat && 'opacity' in mat) {
        const baseOp = 0.66 + inspectBoost * 0.18;
        const ampOp = 0.28 + inspectBoost * 0.08;
        mat.opacity = Math.min(1, baseOp + ampOp * Math.sin(t * (1.4 + inspectBoost * 1.1)));
      }
      if (ud.eqIndex === undefined) {
        if (!ud.baseScaleVec) ud.baseScaleVec = child.scale.clone();
        const bs = ud.baseScaleVec as THREE.Vector3;
        const pScale = 1 + inspectBoost * (0.16 + 0.1 * Math.sin(t * 2.2 + (ud.phaseOff ?? 0)));
        child.scale.set(bs.x * pScale, bs.y * pScale, bs.z * pScale);
      }
    }
    if (ud.rainbowHue !== undefined) {
      const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
      if (mat && 'color' in mat) {
        mat.color.setHSL((t * (0.16 + inspectBoost * 0.12) + ud.rainbowHue) % 1, 0.94, 0.62 + inspectBoost * 0.06);
      }
    }
  }
}

export function applyRigWeaponInspectPose(
  rig: FighterRig,
  state: WeaponInspectState,
  t: number,
  dt: number,
): void {
  const w = state.weight;
  const weaponRoot = rig.handAttachmentGroup.userData.weaponRoot as THREE.Group | undefined;
  const inspectAuraGroup = rig.handAttachmentGroup.userData.inspectAuraGroup as THREE.Group | undefined;

  if (w <= 0.001) {
    if (weaponRoot) {
      weaponRoot.position.set(0, 0.05, 0.22);
      weaponRoot.rotation.set(0, Math.PI, 0);
      weaponRoot.scale.setScalar(0.95);
    }
    if (inspectAuraGroup) {
      inspectAuraGroup.visible = false;
      inspectAuraGroup.scale.setScalar(0.01);
    }
    return;
  }

  const prog = Math.min(1, Math.max(0, state.elapsed / Math.max(0.1, state.duration)));
  const evoLv = (rig.handAttachmentGroup.userData.weaponEvoLevel as number | undefined) ?? 0;

  if (rig.torsoPivot) {
    rig.torsoPivot.rotation.y = THREE.MathUtils.lerp(rig.torsoPivot.rotation.y, 0.14, w);
    rig.torsoPivot.rotation.x = THREE.MathUtils.lerp(rig.torsoPivot.rotation.x, -0.04, w);
  }
  if (rig.headPivot) {
    rig.headPivot.rotation.y = THREE.MathUtils.lerp(rig.headPivot.rotation.y, 0.22, w);
    rig.headPivot.rotation.x = THREE.MathUtils.lerp(rig.headPivot.rotation.x, 0.16, w);
  }
  if (rig.armLPivot) {
    rig.armLPivot.rotation.x = THREE.MathUtils.lerp(rig.armLPivot.rotation.x, -0.45 + Math.sin(t * 1.3) * 0.05, w);
    rig.armLPivot.rotation.z = THREE.MathUtils.lerp(rig.armLPivot.rotation.z, -0.22, w);
  }
  if (rig.armRPivot) {
    rig.armRPivot.rotation.x = THREE.MathUtils.lerp(
      rig.armRPivot.rotation.x,
      -0.24 + Math.sin(prog * Math.PI * 2) * 0.05,
      w,
    );
    rig.armRPivot.rotation.y = THREE.MathUtils.lerp(
      rig.armRPivot.rotation.y,
      -0.14 * Math.sin(prog * Math.PI),
      w,
    );
    rig.armRPivot.rotation.z = THREE.MathUtils.lerp(rig.armRPivot.rotation.z, -0.44, w);
  }

  if (weaponRoot) {
    // Expressive showcase arc: lift weapon forward across chest toward camera, slowly rotate/angle to show 3D silhouette & skin
    const rotSweepY = Math.PI * 0.48 + Math.sin(prog * Math.PI * 2) * 0.58;
    const tiltRollZ = Math.sin(prog * Math.PI) * 0.22 + Math.cos(prog * Math.PI * 3) * 0.09;
    const tiltPitchX = Math.sin(prog * Math.PI * 2) * 0.14 - 0.06;
    const hoverY = Math.sin(t * 1.4) * 0.012;

    weaponRoot.position.set(
      w * -0.05,
      0.05 + w * (0.04 + hoverY),
      0.22 + w * 0.13,
    );
    weaponRoot.rotation.set(
      w * tiltPitchX,
      Math.PI + w * rotSweepY,
      w * tiltRollZ,
    );
    weaponRoot.scale.setScalar(0.95 + w * (0.08 + evoLv * 0.006));
  }

  if (inspectAuraGroup) {
    inspectAuraGroup.visible = true;
    const pulseScale = 0.25 + w * (0.82 + Math.sin(t * 2.4) * 0.08 + evoLv * 0.025);
    inspectAuraGroup.scale.setScalar(pulseScale);
    animateFxGroupChildren(inspectAuraGroup, t, dt, w);
  }
}

export function animateWeaponViewmodelFx(vm: FirstPersonViewmodel, dt: number): void {
  vm.fxPhase += dt * 4.5;
  const activeFx = (vm.fxGroup.userData.activeFxGroup as THREE.Group | undefined) ?? vm.fxGroup;
  animateFxGroupChildren(activeFx, vm.fxPhase, dt);
}

export function createPetCompanion(
  template: THREE.Group,
  pet: PetDef,
  variant: PetVariant = 'Normal',
  petSkin?: PetSkinDef,
): PetCompanion {
  const group = template.clone(true);
  const materials = applyCelStyle(group, {
    outlineThickness: 0.018,
    palette: {
      Mat_PetPrimary: { color: pet.primaryColor },
      Mat_PetAccent: { color: pet.accentColor, emissive: pet.accentColor, emissiveIntensity: 0.45 },
      Mat_PetGlow: { color: pet.glowColor, emissive: pet.glowColor, emissiveIntensity: 1.2 },
      Mat_PetDark: { color: 0x161a28 },
      Mat_PetWhite: { color: 0xf8fafc },
    },
  });

  const body = group.getObjectByName('PetBody') ?? null;
  const headPivot = group.getObjectByName('HeadPivot') ?? null;
  const topSocket = group.getObjectByName('HeadTopSocket') ?? headPivot ?? body ?? group;
  const frontSocket = group.getObjectByName('HeadFrontSocket') ?? headPivot ?? body ?? group;

  const detailGroup = new THREE.Group();
  detailGroup.name = 'PetDetailGroup';
  topSocket.add(detailGroup);

  const frontDetailGroup = new THREE.Group();
  frontDetailGroup.name = 'PetFrontDetailGroup';
  frontSocket.add(frontDetailGroup);

  const auraGroup = new THREE.Group();
  auraGroup.name = 'PetAuraGroup';
  (body ?? group).add(auraGroup);

  const comp: PetCompanion = {
    archetype: pet.archetype ?? 'beast',
    group,
    body,
    headPivot,
    wingL: group.getObjectByName('WingL') ?? null,
    wingR: group.getObjectByName('WingR') ?? null,
    tail: group.getObjectByName('Tail') ?? null,
    legFL: group.getObjectByName('LegFL') ?? group.getObjectByName('LegL') ?? null,
    legFR: group.getObjectByName('LegFR') ?? group.getObjectByName('LegR') ?? null,
    legBL: group.getObjectByName('LegBL') ?? null,
    legBR: group.getObjectByName('LegBR') ?? null,
    detailGroup,
    frontDetailGroup,
    auraGroup,
    materials,
    x: 0,
    y: 1.5,
    z: 39,
    phase: 0,
  };
  updatePetColors(comp, pet, variant, petSkin);
  return comp;
}

export function updatePetColors(
  companion: PetCompanion,
  pet: PetDef,
  variant: PetVariant = 'Normal',
  petSkin?: PetSkinDef,
): void {
  companion.archetype = pet.archetype ?? companion.archetype;
  const p = companion.materials.get('Mat_PetPrimary');
  const a = companion.materials.get('Mat_PetAccent');
  const g = companion.materials.get('Mat_PetGlow');
  const w = companion.materials.get('Mat_PetWhite');

  const hasCustomSkin = Boolean(petSkin && petSkin.id !== 'classic');
  const isGold = variant === 'Golden';
  const isDiamond = variant === 'Diamond';
  const primaryHex = hasCustomSkin
    ? petSkin!.primaryColor
    : isDiamond
      ? 0x9cf8ff
      : isGold
        ? 0xffd23f
        : pet.primaryColor;
  const accentHex = hasCustomSkin
    ? petSkin!.accentColor
    : isDiamond
      ? 0xffffff
      : isGold
        ? 0xfff08a
        : pet.accentColor;
  const glowHex = hasCustomSkin
    ? petSkin!.glowColor
    : isDiamond
      ? 0x24e5ff
      : isGold
        ? 0xffb703
        : pet.glowColor;

  if (p) {
    p.color.setHex(primaryHex);
    p.emissive.setHex(isDiamond ? 0x24e5ff : isGold ? 0x9a6b00 : 0x000000);
    p.emissiveIntensity = isDiamond ? 0.42 : isGold ? 0.32 : 0;
  }
  if (a) {
    a.color.setHex(accentHex);
    a.emissive.setHex(accentHex);
    a.emissiveIntensity = isDiamond || isGold ? 0.8 : 0.45;
  }
  if (g) {
    g.color.setHex(glowHex);
    g.emissive.setHex(glowHex);
    g.emissiveIntensity = isDiamond ? 1.55 : isGold ? 1.4 : 1.15;
  }
  if (w) {
    w.color.setHex(isDiamond ? 0xe0f7ff : isGold ? 0xfff8d6 : 0xf8fafc);
  }

  // Clear socket attachments cleanly (models already include sculpted eyes, snout/beak, limbs, wings & tails!)
  companion.detailGroup.clear();
  companion.frontDetailGroup.clear();
  companion.auraGroup.clear();

  const elLower = pet.element.toLowerCase();

  // Element Crown Crest mounted directly onto HeadTopSocket (origin = top of head)
  if (elLower.includes('volt') || elLower.includes('tempest')) {
    const bolt = addOutlinedMesh(companion.detailGroup, new THREE.ConeGeometry(0.055, 0.22, 4), glowHex, glowHex, 0.95);
    bolt.position.set(0, 0.1, 0);
    bolt.rotation.x = -0.25;
  } else if (elLower.includes('pyro') || elLower.includes('magma') || elLower.includes('radiant') || elLower.includes('solar')) {
    for (let f = -1; f <= 1; f++) {
      const flame = addOutlinedMesh(
        companion.detailGroup,
        new THREE.ConeGeometry(0.052, 0.2 - Math.abs(f) * 0.04, 5),
        f === 0 ? glowHex : accentHex,
        glowHex,
        0.95,
      );
      flame.position.set(f * 0.08, 0.09 - Math.abs(f) * 0.02, -0.02);
      flame.rotation.x = -0.3;
    }
  } else if (elLower.includes('cryo') || elLower.includes('frost') || elLower.includes('crystal')) {
    for (let c = -1; c <= 1; c++) {
      const crystal = addOutlinedMesh(
        companion.detailGroup,
        new THREE.OctahedronGeometry(c === 0 ? 0.075 : 0.052, 0),
        c === 0 ? 0xffffff : glowHex,
        glowHex,
        1.1,
      );
      crystal.scale.set(0.65, 1.6, 0.65);
      crystal.position.set(c * 0.09, 0.09 - Math.abs(c) * 0.02, 0);
      crystal.rotation.z = c * -0.32;
    }
  } else if (elLower.includes('void') || elLower.includes('aether') || elLower.includes('cosmic')) {
    const crownGem = addOutlinedMesh(companion.detailGroup, new THREE.OctahedronGeometry(0.075, 0), glowHex, glowHex, 1.25);
    crownGem.position.set(0, 0.12, 0);
    crownGem.scale.set(0.8, 1.4, 0.8);
  }

  // Rarity & Variant Orbital Auras centered around PetBody
  if (pet.rarity === 'Mythic') {
    const mythicRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.025, 8, 28),
      new THREE.MeshBasicMaterial({ color: glowHex, transparent: true, opacity: 0.85 }),
    );
    mythicRing.rotation.x = Math.PI / 2 - 0.24;
    companion.auraGroup.add(mythicRing);
  }

  if (isGold) {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.036, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xffd62e, transparent: true, opacity: 0.92 }),
    );
    halo.rotation.x = Math.PI / 2 - 0.2;
    companion.auraGroup.add(halo);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const spark = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.065, 0),
        new THREE.MeshBasicMaterial({ color: 0xfff59d }),
      );
      spark.position.set(Math.cos(a) * 0.64, 0.08, Math.sin(a) * 0.64);
      companion.auraGroup.add(spark);
    }
  } else if (isDiamond) {
    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(0.66, 0.038, 8, 30),
      new THREE.MeshBasicMaterial({ color: 0x24e5ff, transparent: true, opacity: 0.94 }),
    );
    ring1.rotation.x = Math.PI / 2 - 0.35;
    companion.auraGroup.add(ring1);
    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.03, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88 }),
    );
    ring2.rotation.x = Math.PI / 2 + 0.35;
    ring2.rotation.y = Math.PI / 3;
    companion.auraGroup.add(ring2);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const shard = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.075, 0),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xa5f3fc : 0xffffff }),
      );
      shard.scale.set(0.75, 1.4, 0.75);
      shard.position.set(Math.cos(a) * 0.68, i % 2 === 0 ? 0.14 : -0.08, Math.sin(a) * 0.68);
      companion.auraGroup.add(shard);
    }
  }

  // Pet Skin 3D Cosmetic Flair mounted cleanly onto HeadTopSocket / HeadFrontSocket / PetBody
  if (hasCustomSkin && petSkin) {
    if (petSkin.style === 'crown') {
      const crown = addOutlinedMesh(
        companion.detailGroup,
        new THREE.CylinderGeometry(0.14, 0.11, 0.11, 6),
        petSkin.glowColor,
        petSkin.glowColor,
        1.0,
      );
      crown.position.set(0, 0.12, 0);
      const gem = addOutlinedMesh(
        companion.detailGroup,
        new THREE.OctahedronGeometry(0.05, 0),
        petSkin.accentColor,
        petSkin.accentColor,
        1.3,
      );
      gem.position.set(0, 0.2, 0.04);
    } else if (petSkin.style === 'halo') {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.03, 8, 24),
        new THREE.MeshBasicMaterial({ color: petSkin.glowColor }),
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, 0.18, 0);
      companion.detailGroup.add(halo);
    } else if (petSkin.style === 'cyber') {
      const visor = addOutlinedMesh(
        companion.frontDetailGroup,
        new THREE.BoxGeometry(0.32, 0.08, 0.08),
        petSkin.accentColor,
        petSkin.accentColor,
        1.15,
      );
      visor.position.set(0, 0.02, 0.03);
      const holoRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.58, 0.024, 8, 24),
        new THREE.MeshBasicMaterial({ color: petSkin.glowColor, transparent: true, opacity: 0.8 }),
      );
      holoRing.rotation.x = Math.PI / 2;
      companion.auraGroup.add(holoRing);
    } else if (petSkin.style === 'crystal') {
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2;
        const ic = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.072, 0),
          new THREE.MeshBasicMaterial({ color: petSkin.glowColor }),
        );
        ic.scale.set(0.6, 1.45, 0.6);
        ic.position.set(Math.cos(ang) * 0.58, 0.08, Math.sin(ang) * 0.58);
        companion.auraGroup.add(ic);
      }
    } else if (petSkin.style === 'flame') {
      const emberRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.54, 0.028, 8, 24),
        new THREE.MeshBasicMaterial({ color: petSkin.accentColor, transparent: true, opacity: 0.85 }),
      );
      emberRing.rotation.x = Math.PI / 2 - 0.25;
      companion.auraGroup.add(emberRing);
    }
  }
}

export function createCombatant(
  id: string,
  name: string,
  isPlayer: boolean,
  team: 'solo' | 'blue' | 'red',
  x: number,
  y: number,
  z: number,
  template: THREE.Group,
  palette: { primary: number; secondary: number; accent: number; visor: number },
  trail: TrailDef,
  maxHp = 100,
  activeWeapon: WeaponId = 'rifle',
): Combatant {
  const rig = createFighterRig(template, palette);
  rig.root.position.set(x, y, z);

  if (!sharedShieldGeom) {
    sharedShieldGeom = new THREE.IcosahedronGeometry(1.38, 1);
  }
  const shieldGeom = sharedShieldGeom;
  const shieldMat = new THREE.MeshBasicMaterial({
    color: 0x24e5ff,
    wireframe: false,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const shieldMesh = new THREE.Mesh(shieldGeom, shieldMat);
  shieldMesh.position.set(0, 1.05, 0);
  shieldMesh.visible = false;
  const shieldWire = new THREE.Mesh(
    shieldGeom,
    new THREE.MeshBasicMaterial({ color: 0x8ef7ff, wireframe: true, transparent: true, opacity: 0.55 }),
  );
  shieldMesh.add(shieldWire);
  rig.root.add(shieldMesh);

  let billboard: { sprite: THREE.Sprite; update: (ratio: number) => void } | null = null;
  if (!isPlayer) {
    const barColor =
      team === 'blue'
        ? '#24e5ff'
        : team === 'red'
          ? '#ff3b9a'
          : `#${palette.primary.toString(16).padStart(6, '0')}`;
    const labelText = team === 'blue' ? `[ALLY] ${name}` : name;
    billboard = makeComicBillboardBar(labelText, barColor);
    billboard.sprite.position.set(0, 2.45, 0);
    rig.root.add(billboard.sprite);
  }

  return {
    id,
    name,
    isPlayer,
    team,
    activeWeapon,
    x,
    y,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    knockVx: 0,
    knockVz: 0,
    yaw: Math.PI,
    pitch: 0,
    hp: maxHp,
    maxHp,
    alive: true,
    elims: 0,
    damageDealt: 0,
    fireCd: 0,
    dashCd: 0,
    gravityCd: 0,
    pulseCd: 0,
    shieldCd: 0,
    beamCd: 0,
    beamTime: 0,
    dashTime: 0,
    dashDirX: 0,
    dashDirZ: 1,
    invulnTime: 0,
    shieldTime: 0,
    shieldHp: 0,
    shieldMaxHp: 100,
    armorHp: 0,
    grenades: 3,
    grenadeThrowCd: 0,
    shieldMesh,
    hitFlash: 0,
    recoil: 0,
    walkPhase: Math.random() * Math.PI * 2,
    speedMult: 1,
    damageMult: 1,
    cooldownMult: 1,
    healBonus: 0,
    trailColor: trail.color,
    trailGlow: trail.glow,
    primaryColor: palette.primary,
    rig,
    billboard,
    aiThinkTimer: Math.random() * 0.25,
    aiTargetId: null,
    aiStrafeDir: Math.random() < 0.5 ? 1 : -1,
    aiGoalX: x,
    aiGoalZ: z,
    aiSkillScale: 0.3,
    aiJumpCd: 0,
    lastDamagerId: null,
    slowTimer: 0,
    abilityCds: {},
    emoteId: null,
    emoteTimer: 0,
    emotePhase: 0,
    respawnTimer: 0,
    fallPeakY: y,
    wasAirborne: false,
    jumpPadGrace: 0,
    teleportCd: 0,
    ammoMag: getWeaponById(activeWeapon).magSize,
    reloadTimer: 0,
    slideTimer: 0,
    slideCd: 0,
    slideDirX: 0,
    slideDirZ: 1,
    isSprinting: false,
    matDirty: false,
  };
}

export function createArmorPlateMesh(): THREE.Group {
  const group = new THREE.Group();
  const plateGeom = new THREE.BoxGeometry(0.62, 0.72, 0.16);
  const plate = addOutlinedMesh(group, plateGeom, 0x24e5ff, 0x0ea5e9, 0.75);
  plate.position.y = 0.48;
  const trim = addOutlinedMesh(group, new THREE.BoxGeometry(0.36, 0.44, 0.2), 0xffd62e, 0xffd62e, 0.65);
  trim.position.y = 0.48;
  return group;
}

export function animateCombatant(c: Combatant, dt: number, inspectState?: WeaponInspectState): void {
  const speed = Math.hypot(c.vx, c.vz);
  if (speed > 0.3) {
    c.walkPhase += dt * speed * 1.48;
  } else {
    c.walkPhase += dt * 2.6;
  }

  c.recoil = Math.max(0, c.recoil - dt * 8.5);
  const swingDur = Math.max(0.15, c.meleeSwingDur ?? 0.34);
  if ((c.meleeSwingTimer ?? 0) > 0) {
    c.meleeSwingTimer = Math.max(0, (c.meleeSwingTimer ?? 0) - dt);
  }
  const swingFrac = (c.meleeSwingTimer ?? 0) > 0 ? 1 - (c.meleeSwingTimer ?? 0) / swingDur : 0;
  const swingArc = swingFrac > 0 ? Math.sin(swingFrac * Math.PI) : 0;
  const swingSweep = swingFrac > 0 ? (swingFrac - 0.5) * 2.0 : 0;
  const swingStep = (c.meleeComboStep ?? 0) % 3;
  const airborne = Math.abs(c.vy) > 1.35;

  if (c.emoteTimer && c.emoteTimer > 0 && c.emoteId) {
    c.emoteTimer = Math.max(0, c.emoteTimer - dt);
    c.emotePhase = (c.emotePhase ?? 0) + dt * 7.5;
    const t = c.emotePhase;
    if (c.emoteId === 'wave') {
      if (c.rig.armRPivot) {
        c.rig.armRPivot.rotation.x = 2.7;
        c.rig.armRPivot.rotation.z = -0.55 + Math.sin(t * 1.8) * 0.45;
      }
      if (c.rig.armLPivot) c.rig.armLPivot.rotation.set(0, 0, 0.12);
      if (c.rig.headPivot) c.rig.headPivot.rotation.z = Math.sin(t * 0.9) * 0.16;
      if (c.rig.torsoPivot) {
        c.rig.torsoPivot.rotation.set(0, 0, Math.sin(t * 0.9) * 0.08);
        c.rig.torsoPivot.position.y = 0.72;
      }
      if (c.rig.legLPivot) c.rig.legLPivot.rotation.x = 0;
      if (c.rig.legRPivot) c.rig.legRPivot.rotation.x = 0;
    } else if (c.emoteId === 'dance') {
      if (c.rig.armLPivot) {
        c.rig.armLPivot.rotation.x = 1.6 + Math.sin(t * 1.5) * 0.9;
        c.rig.armLPivot.rotation.z = 0.35 + Math.cos(t * 1.5) * 0.3;
      }
      if (c.rig.armRPivot) {
        c.rig.armRPivot.rotation.x = 1.6 - Math.sin(t * 1.5) * 0.9;
        c.rig.armRPivot.rotation.z = -0.35 - Math.cos(t * 1.5) * 0.3;
      }
      if (c.rig.legLPivot) c.rig.legLPivot.rotation.x = Math.sin(t * 1.5) * 0.55;
      if (c.rig.legRPivot) c.rig.legRPivot.rotation.x = -Math.sin(t * 1.5) * 0.55;
      if (c.rig.torsoPivot) {
        c.rig.torsoPivot.rotation.set(0.08, Math.sin(t * 0.75) * 0.35, Math.sin(t * 1.5) * 0.14);
        c.rig.torsoPivot.position.y = 0.72 + Math.abs(Math.sin(t * 1.5)) * 0.11;
      }
      if (c.rig.headPivot) c.rig.headPivot.rotation.z = Math.sin(t * 1.5) * 0.18;
    } else if (c.emoteId === 'flex') {
      const pump = 0.12 * Math.sin(t * 1.6);
      if (c.rig.armLPivot) {
        c.rig.armLPivot.rotation.x = 1.85 + pump;
        c.rig.armLPivot.rotation.z = 1.15;
      }
      if (c.rig.armRPivot) {
        c.rig.armRPivot.rotation.x = 1.85 + pump;
        c.rig.armRPivot.rotation.z = -1.15;
      }
      if (c.rig.torsoPivot) {
        c.rig.torsoPivot.rotation.set(-0.14, 0, 0);
        c.rig.torsoPivot.position.y = 0.74 + Math.abs(pump) * 0.25;
      }
      if (c.rig.legLPivot) c.rig.legLPivot.rotation.x = -0.14;
      if (c.rig.legRPivot) c.rig.legRPivot.rotation.x = 0.14;
      if (c.rig.headPivot) c.rig.headPivot.rotation.z = 0;
    } else if (c.emoteId === 'taunt') {
      if (c.rig.armRPivot) {
        c.rig.armRPivot.rotation.x = 1.7 + Math.sin(t * 2.0) * 0.45;
        c.rig.armRPivot.rotation.z = -0.2;
      }
      if (c.rig.armLPivot) {
        c.rig.armLPivot.rotation.x = -0.2;
        c.rig.armLPivot.rotation.z = 0.35;
      }
      if (c.rig.torsoPivot) {
        c.rig.torsoPivot.rotation.set(0.12, Math.sin(t * 1.1) * 0.22, 0);
        c.rig.torsoPivot.position.y = 0.72;
      }
      if (c.rig.headPivot) c.rig.headPivot.rotation.x = Math.sin(t * 1.8) * 0.22;
    } else if (c.emoteId === 'salute') {
      if (c.rig.armRPivot) {
        c.rig.armRPivot.rotation.x = 2.45;
        c.rig.armRPivot.rotation.z = 0.42;
      }
      if (c.rig.armLPivot) c.rig.armLPivot.rotation.set(0, 0, 0.05);
      if (c.rig.torsoPivot) {
        c.rig.torsoPivot.rotation.set(-0.05, 0, 0);
        c.rig.torsoPivot.position.y = 0.72;
      }
      if (c.rig.legLPivot) c.rig.legLPivot.rotation.x = 0;
      if (c.rig.legRPivot) c.rig.legRPivot.rotation.x = 0;
      if (c.rig.headPivot) c.rig.headPivot.rotation.set(0, 0, 0);
    }
    if (c.emoteTimer <= 0) {
      c.emoteId = null;
      if (c.rig.armLPivot) c.rig.armLPivot.rotation.set(0, 0, 0);
      if (c.rig.armRPivot) c.rig.armRPivot.rotation.set(0.1, 0, 0);
      if (c.rig.headPivot) c.rig.headPivot.rotation.set(0, 0, 0);
      if (c.rig.torsoPivot) c.rig.torsoPivot.rotation.set(0, 0, 0);
    }
  } else if (c.slideTimer > 0) {
    if (c.rig.legLPivot) c.rig.legLPivot.rotation.x = -1.05;
    if (c.rig.legRPivot) c.rig.legRPivot.rotation.x = -0.65;
    if (c.rig.armLPivot) c.rig.armLPivot.rotation.set(-0.4, 0, 0.25);
    if (c.rig.armRPivot) c.rig.armRPivot.rotation.set(0.08 - c.recoil * 0.35 + swingArc * 1.1, swingSweep * 0.9, -swingArc * 0.4);
    if (c.rig.headPivot) c.rig.headPivot.rotation.set(0.2, 0, 0);
    if (c.rig.torsoPivot) {
      c.rig.torsoPivot.rotation.set(-0.42, 0, 0);
      c.rig.torsoPivot.position.y = 0.44;
    }
  } else if (airborne) {
    // Dynamic airborne jump/fall pose
    const jumpSign = c.vy >= 0 ? 1 : -1;
    if (c.rig.legLPivot) c.rig.legLPivot.rotation.x = 0.48 * jumpSign;
    if (c.rig.legRPivot) c.rig.legRPivot.rotation.x = -0.58 * jumpSign;
    if (c.rig.armLPivot) c.rig.armLPivot.rotation.set(-0.45, 0, 0.36);
    if (c.rig.armRPivot) {
      const reloadTilt = c.reloadTimer > 0 ? -0.45 * Math.sin(c.reloadTimer * 4.5) : 0;
      const meleeX = swingArc * (swingStep === 2 ? 1.55 : 1.1);
      const meleeY = swingArc * (swingStep === 1 ? -swingSweep : swingSweep) * 1.05;
      c.rig.armRPivot.rotation.set(
        0.08 + reloadTilt - c.recoil * 0.35 + meleeX,
        meleeY,
        c.reloadTimer > 0 ? -0.25 : -0.06 - swingArc * 0.45,
      );
    }
    if (c.rig.headPivot) c.rig.headPivot.rotation.set(c.vy > 0 ? -0.12 : 0.14, 0, 0);
    if (c.rig.torsoPivot) {
      c.rig.torsoPivot.rotation.set(c.vy > 0 ? -0.08 : 0.14, swingSweep * swingArc * 0.35, 0);
      c.rig.torsoPivot.position.y = 0.74;
    }
  } else {
    const moving = speed > 0.3;
    const sprintBoost = c.isSprinting ? 1.18 : 1.0;
    const stride = moving ? Math.sin(c.walkPhase) * 0.76 * sprintBoost : Math.sin(c.walkPhase) * 0.04;
    const counterBob = moving ? Math.abs(Math.sin(c.walkPhase)) * (c.isSprinting ? 0.085 : 0.06) : Math.sin(c.walkPhase) * 0.022;
    const hipTwist = moving ? Math.sin(c.walkPhase) * 0.11 : Math.sin(c.walkPhase * 0.5) * 0.03;

    if (c.rig.legLPivot) c.rig.legLPivot.rotation.x = stride;
    if (c.rig.legRPivot) c.rig.legRPivot.rotation.x = -stride;
    if (c.rig.armLPivot) {
      const idleArm = moving ? -stride * 0.62 : Math.sin(c.walkPhase * 0.9) * 0.06;
      c.rig.armLPivot.rotation.set(idleArm - swingArc * 0.45, 0, moving ? 0.08 : 0.12);
    }
    if (c.rig.armRPivot) {
      const reloadPulse = c.reloadTimer > 0 ? Math.abs(Math.sin(c.reloadTimer * 5.2)) : 0;
      const reloadTilt = c.reloadTimer > 0 ? -0.42 * reloadPulse : 0;
      const idleAim = moving ? Math.sin(c.walkPhase * 2) * 0.04 : Math.sin(c.walkPhase) * 0.035;
      const meleeX = swingArc * (swingStep === 2 ? 1.55 : 1.05);
      const meleeY = swingArc * (swingStep === 1 ? -swingSweep : swingSweep) * 1.15;
      const meleeZ = swingArc * (swingStep === 1 ? 0.5 : -0.5);
      c.rig.armRPivot.rotation.set(
        0.1 + idleAim + reloadTilt - c.recoil * 0.35 + meleeX,
        meleeY,
        (c.reloadTimer > 0 ? -0.28 * reloadPulse : -0.05) + meleeZ,
      );
    }
    if (c.rig.headPivot) {
      c.rig.headPivot.rotation.set(
        moving ? -0.04 : Math.sin(c.walkPhase * 0.7) * 0.04,
        moving ? -hipTwist * 0.45 : Math.sin(c.walkPhase * 0.45) * 0.1,
        0,
      );
    }
    if (c.rig.torsoPivot) {
      let leanX = c.isSprinting ? 0.22 : moving ? 0.09 : Math.sin(c.walkPhase) * 0.02;
      let torsoY = 0.72 + counterBob;
      if (c.dashTime > 0) {
        const rollProg = 1 - Math.max(0, Math.min(1, c.dashTime / 0.4));
        const tuckArc = Math.sin(rollProg * Math.PI);
        leanX = 0.55 + rollProg * Math.PI * 2;
        torsoY = 0.72 - tuckArc * 0.28;
      }
      const swingYaw = swingArc * (swingStep === 1 ? -swingSweep : swingSweep) * 0.45;
      c.rig.torsoPivot.rotation.set(leanX - c.recoil * 0.08 + swingArc * 0.22, hipTwist + swingYaw, moving ? Math.cos(c.walkPhase) * 0.035 : 0);
      c.rig.torsoPivot.position.y = torsoY;
    }
  }

  if (c.shieldTime > 0 && c.shieldHp > 0) {
    c.shieldMesh.visible = true;
    c.shieldMesh.rotation.y += dt * 2.2;
  } else {
    c.shieldMesh.visible = false;
  }

  if (c.hitFlash > 0) {
    c.hitFlash = Math.max(0, c.hitFlash - dt);
    c.matDirty = true;
    const prim = c.rig.materials.get('Mat_Primary');
    if (prim) {
      prim.emissive.setHex(c.hitFlash > 0 ? 0xffffff : (prim.userData.origEmissiveHex ?? 0x000000));
      prim.emissiveIntensity = c.hitFlash > 0 ? 0.85 : (prim.userData.origEmissiveIntensity ?? 0);
      prim.transparent = false;
      prim.opacity = 1;
    }
  } else if (c.invulnTime > 0) {
    c.matDirty = true;
    const shimmer = 0.75 + Math.sin(performance.now() * 0.035) * 0.25;
    for (const mat of c.rig.materials.values()) {
      mat.emissive.setHex(0x24e5ff);
      mat.emissiveIntensity = 0.65 * shimmer;
      mat.transparent = true;
      mat.opacity = 0.62 + shimmer * 0.18;
    }
  } else if (c.dropSpecialActive) {
    if (!c.matDirty) {
      c.matDirty = true;
      for (const mat of c.rig.materials.values()) {
        mat.transparent = false;
        mat.opacity = 1;
        mat.emissive.setHex(mat.userData.origEmissiveHex ?? 0x000000);
        mat.emissiveIntensity = mat.userData.origEmissiveIntensity ?? 0;
      }
    }
    const prim = c.rig.materials.get('Mat_Primary');
    if (prim) {
      prim.emissive.setHex(0xffb703);
      prim.emissiveIntensity = 0.32;
    }
  } else if (c.matDirty) {
    c.matDirty = false;
    for (const mat of c.rig.materials.values()) {
      mat.transparent = false;
      mat.opacity = 1;
      mat.emissive.setHex(mat.userData.origEmissiveHex ?? 0x000000);
      mat.emissiveIntensity = mat.userData.origEmissiveIntensity ?? 0;
    }
  }

  c.rig.root.position.set(c.x, c.y, c.z);
  c.rig.root.rotation.y = c.yaw;
  const inspectW = inspectState?.weight ?? 0;
  if (inspectState) {
    applyRigWeaponInspectPose(c.rig, inspectState, c.walkPhase * 1.4, dt);
  }
  if (c.rig.specialFxGroup.children.length > 0) {
    c.rig.specialFxGroup.userData.phase = (c.rig.specialFxGroup.userData.phase ?? 0) + dt * 4.5;
    animateFxGroupChildren(c.rig.specialFxGroup, c.rig.specialFxGroup.userData.phase, dt, inspectW * 0.4);
  }
  const weaponFxGroup = c.rig.handAttachmentGroup.userData.weaponFxGroup as THREE.Group | undefined;
  if (weaponFxGroup && weaponFxGroup.children.length > 0) {
    weaponFxGroup.userData.phase = (weaponFxGroup.userData.phase ?? 0) + dt * 4.5;
    animateFxGroupChildren(weaponFxGroup, weaponFxGroup.userData.phase, dt, inspectW);
  }
}

export function animatePet(pet: PetCompanion, owner: Combatant, dt: number, fpsOffset = false): void {
  const ownerSpeed = Math.hypot(owner.vx, owner.vz);
  const speedRatio = Math.min(1.5, ownerSpeed / 10);
  pet.phase += dt * (4.8 + speedRatio * 3.2);
  // Camera looks along (-sin(yaw), -cos(yaw)); +cos/+sin places the pet cleanly behind the shoulder in FPS
  const sideAngle = fpsOffset ? owner.yaw + Math.PI * 0.24 : owner.yaw + Math.PI * 0.65;
  const dist = fpsOffset ? 2.15 : 1.45;
  const targetX = owner.x + Math.sin(sideAngle) * dist;
  const targetZ = owner.z + Math.cos(sideAngle) * dist;
  const bobAmp = 0.14 + speedRatio * 0.05;
  const targetY = owner.y + (fpsOffset ? 1.25 : 1.45) + Math.sin(pet.phase * 0.85) * bobAmp;

  const prevX = pet.x;
  const prevZ = pet.z;
  const lerp = 1 - Math.exp(-9.5 * dt);
  pet.x += (targetX - pet.x) * lerp;
  pet.y += (targetY - pet.y) * lerp;
  pet.z += (targetZ - pet.z) * lerp;

  pet.group.position.set(pet.x, pet.y, pet.z);
  pet.group.rotation.y = owner.yaw;
  const moveDx = (pet.x - prevX) / Math.max(0.001, dt);
  const moveDz = (pet.z - prevZ) / Math.max(0.001, dt);
  const forwardTilt = Math.min(0.24, Math.hypot(moveDx, moveDz) * 0.015);
  pet.group.rotation.x = forwardTilt;
  pet.group.rotation.z = Math.sin(pet.phase * 0.65) * 0.06;
  pet.group.visible = owner.alive;

  const trotAmp = ownerSpeed > 0.6 ? 0.56 : 0.14;
  const flapFreq = pet.archetype === 'avian' ? 2.9 : pet.archetype === 'dragon' ? 2.0 : 2.2;
  const flapAmp = pet.archetype === 'avian' ? 0.58 : pet.archetype === 'dragon' ? 0.45 : pet.archetype === 'seraph' ? 0.28 : 0.24;

  if (pet.wingL) pet.wingL.rotation.z = Math.sin(pet.phase * flapFreq) * flapAmp;
  if (pet.wingR) pet.wingR.rotation.z = -Math.sin(pet.phase * flapFreq) * flapAmp;
  if (pet.tail) {
    pet.tail.rotation.y = Math.sin(pet.phase * 1.85) * 0.42;
    pet.tail.rotation.x = Math.cos(pet.phase * 1.2) * 0.15;
  }
  if (pet.headPivot) {
    pet.headPivot.rotation.x = Math.sin(pet.phase * 0.95) * 0.11 - forwardTilt * 0.4;
    pet.headPivot.rotation.y = Math.sin(pet.phase * 0.5) * 0.14;
    pet.headPivot.rotation.z = Math.cos(pet.phase * 0.6) * 0.09;
  }
  const stride = Math.sin(pet.phase * 2.15) * trotAmp;
  if (pet.legFL) pet.legFL.rotation.x = stride;
  if (pet.legFR) pet.legFR.rotation.x = -stride;
  if (pet.legBL) pet.legBL.rotation.x = -stride;
  if (pet.legBR) pet.legBR.rotation.x = stride;

  if (pet.auraGroup) {
    pet.auraGroup.rotation.y += dt * 1.95;
  }
}
