import * as THREE from 'three';
import type { MapId } from '../types';
import { applyCelStyle, getOutlineMaterial, getToonGradientMap } from './toon';

export const ARENA_RADIUS = 56;

export interface CoverBarrier {
  id: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  halfW: number;
  halfD: number;
  height: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  hitFlash: number;
  mesh: THREE.Group;
  wallMat: THREE.MeshToonMaterial | null;
  glowMat: THREE.MeshToonMaterial | null;
  crackGroup: THREE.Group;
  cosNeg: number;
  sinNeg: number;
  cosPos: number;
  sinPos: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface ElevatedDeck {
  x: number;
  z: number;
  yaw: number;
  halfW: number;
  halfD: number;
  height: number;
  minY?: number; // If set (> 0), players can walk underneath this skybridge!
  isCircle?: boolean;
  radius?: number;
  cosNeg: number;
  sinNeg: number;
  cosPos: number;
  sinPos: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface WalkableRamp {
  x: number;
  z: number;
  yaw: number; // local +Z goes from low (y=0) to high (y=topY)
  halfW: number;
  length: number;
  topY: number;
  baseY?: number;
  cosNeg: number;
  sinNeg: number;
  cosPos: number;
  sinPos: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface SolidBox {
  x: number;
  y: number;
  z: number;
  yaw: number;
  halfW: number;
  halfD: number;
  height: number;
  cosNeg: number;
  sinNeg: number;
  cosPos: number;
  sinPos: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface SolidCylinder {
  x: number;
  y: number;
  z: number;
  radius: number;
  height: number;
}

export interface BoostPad {
  x: number;
  y: number;
  z: number;
  radius: number;
  launchVy: number;
  boostVx: number;
  boostVz: number;
  ringMesh: THREE.Mesh;
  pulseMesh: THREE.Mesh;
}

export interface HazardZone {
  x: number;
  z: number;
  innerRadius: number;
  outerRadius: number;
  dps: number;
  label: string;
  // Optional rectangular hazard bounds (used for lava canals)
  halfW?: number;
  halfD?: number;
}

export interface TeleporterPad {
  id: string;
  x: number;
  y: number;
  z: number;
  destX: number;
  destY: number;
  destZ: number;
  radius: number;
  color: number;
  ringMesh: THREE.Mesh;
}

export interface ArenaTextures {
  cyberFloor: THREE.Texture;
  magmaFloor: THREE.Texture;
  frostFloor: THREE.Texture;
  skylineFloor: THREE.Texture;
  voidFloor: THREE.Texture;
  sanctumFloor: THREE.Texture;
  coverWall: THREE.Texture;
}

function obbBounds(x: number, z: number, yaw: number, halfW: number, halfD: number) {
  const cosNeg = Math.cos(-yaw);
  const sinNeg = Math.sin(-yaw);
  const cosPos = Math.cos(yaw);
  const sinPos = Math.sin(yaw);
  const ex = Math.abs(cosPos) * halfW + Math.abs(sinPos) * halfD;
  const ez = Math.abs(sinPos) * halfW + Math.abs(cosPos) * halfD;
  return {
    cosNeg,
    sinNeg,
    cosPos,
    sinPos,
    minX: x - ex,
    maxX: x + ex,
    minZ: z - ez,
    maxZ: z + ez,
  };
}

const sharedCrackMat = new THREE.MeshBasicMaterial({ color: 0x0f121c });
const sharedCrackLine1Geom = new THREE.BoxGeometry(1.15, 0.09, 0.04);
const sharedCrackLine2Geom = new THREE.BoxGeometry(0.9, 0.09, 0.04);

export interface TowerFloorTheme {
  name: string;
  floorTint: number;
  wallBody: number;
  trim: number;
  glow: number;
  skyColor: number;
  fogColor: number;
  abyssColor: number;
}

const APEX_SPIRE_THEMES: TowerFloorTheme[] = [
  {
    name: 'COBALT SPIRE',
    floorTint: 0xa5d8ff,
    wallBody: 0x162447,
    trim: 0xffd62e,
    glow: 0x24e5ff,
    skyColor: 0x121d42,
    fogColor: 0x1c2b5e,
    abyssColor: 0x0a1128,
  },
  {
    name: 'EMERALD SANCTUM',
    floorTint: 0xa7f3d0,
    wallBody: 0x10352c,
    trim: 0x39f076,
    glow: 0x2dd4bf,
    skyColor: 0x0c2b26,
    fogColor: 0x144038,
    abyssColor: 0x071a17,
  },
  {
    name: 'SOLAR WARDEN HALL',
    floorTint: 0xfde68a,
    wallBody: 0x3b1f14,
    trim: 0xffb703,
    glow: 0xff7b24,
    skyColor: 0x2e160d,
    fogColor: 0x452012,
    abyssColor: 0x1a0b06,
  },
  {
    name: 'CRIMSON CITADEL',
    floorTint: 0xfecdd3,
    wallBody: 0x381224,
    trim: 0xff3b9a,
    glow: 0xf43f5e,
    skyColor: 0x2b0b1e,
    fogColor: 0x42112d,
    abyssColor: 0x170610,
  },
  {
    name: 'VOID ZENITH',
    floorTint: 0xddd6fe,
    wallBody: 0x241242,
    trim: 0xd946ef,
    glow: 0xa855f7,
    skyColor: 0x170b33,
    fogColor: 0x261252,
    abyssColor: 0x0d061c,
  },
];

export function getTowerFloorTheme(floor: number): TowerFloorTheme {
  const idx = Math.max(0, Math.floor(floor) - 1) % APEX_SPIRE_THEMES.length;
  return APEX_SPIRE_THEMES[idx];
}

export class ArenaWorld {
  readonly group = new THREE.Group();
  readonly mapContentGroup = new THREE.Group();
  readonly boundaryWallGroup = new THREE.Group();
  readonly barriers: CoverBarrier[] = [];
  readonly decks: ElevatedDeck[] = [];
  readonly ramps: WalkableRamp[] = [];
  readonly solidBoxes: SolidBox[] = [];
  readonly solidCylinders: SolidCylinder[] = [];
  readonly boostPads: BoostPad[] = [];
  readonly hazards: HazardZone[] = [];
  readonly teleporters: TeleporterPad[] = [];

  boundsHalfX = 48;
  boundsHalfZ = 38;

  private currentMapId: MapId = 'cyber';
  private energyWallMat!: THREE.ShaderMaterial;
  private energyWallMesh!: THREE.Mesh;
  private floorRingMesh!: THREE.Mesh;
  private nextRingMesh!: THREE.Mesh;
  private kothGroup!: THREE.Group;
  private kothRingMesh!: THREE.Mesh;
  private kothBeamMesh!: THREE.Mesh;
  private reactorCore: THREE.Group | null = null;
  private lobbyPedestalGroup = new THREE.Group();
  private ascendPortalGroup = new THREE.Group();
  private ascendPortalOuterRing: THREE.Mesh | null = null;
  private ascendPortalInnerRing: THREE.Mesh | null = null;
  private ascendPortalBeam: THREE.Mesh | null = null;
  private ascendPortalCore: THREE.Mesh | null = null;
  private ascendPortalActive = false;
  private towerModeActive = false;
  private currentTowerFloor = 1;
  private animatedLandmarks: Array<{
    obj: THREE.Object3D;
    spinX?: number;
    spinY?: number;
    spinZ?: number;
    bobAmp?: number;
    baseY?: number;
  }> = [];
  private coverTemplate: THREE.Group;
  private textures: ArenaTextures;
  private enclosedWallMode = false;
  private terrainTexCache: Partial<Record<'verdant' | 'dune' | 'glacier', THREE.Texture>> = {};

  constructor(textures: ArenaTextures, coverModel: THREE.Group, initialMap: MapId = 'cyber') {
    this.textures = textures;
    this.coverTemplate = coverModel;
    this.group.add(this.mapContentGroup);
    this.group.add(this.boundaryWallGroup);
    this.group.add(this.lobbyPedestalGroup);
    this.group.add(this.ascendPortalGroup);

    this.textures.coverWall.wrapS = THREE.RepeatWrapping;
    this.textures.coverWall.wrapT = THREE.RepeatWrapping;
    this.textures.coverWall.colorSpace = THREE.SRGBColorSpace;

    for (const tex of [
      textures.cyberFloor,
      textures.magmaFloor,
      textures.frostFloor,
      textures.skylineFloor,
      textures.voidFloor,
      textures.sanctumFloor,
    ]) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(16, 16);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
    }

    this.buildEnergyWall();
    this.buildKothHillMesh();
    this.buildAscendPortalMesh();
    this.buildMap(initialMap);
  }

  private getTerrainTexture(kind: 'verdant' | 'dune' | 'glacier'): THREE.Texture {
    const cached = this.terrainTexCache[kind];
    if (cached) return cached;
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      if (kind === 'verdant') {
        ctx.fillStyle = '#2d7a47';
        ctx.fillRect(0, 0, size, size);
        ctx.fillStyle = '#389658';
        for (let i = 0; i < 42; i++) {
          const x = ((i * 73) % size);
          const y = ((i * 139) % size);
          ctx.beginPath();
          ctx.arc(x, y, 12 + (i % 14), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#4ad178';
        for (let i = 0; i < 36; i++) {
          const x = ((i * 59 + 19) % size);
          const y = ((i * 107 + 31) % size);
          ctx.fillRect(x, y, 6, 4);
        }
        ctx.strokeStyle = 'rgba(18, 54, 30, 0.35)';
        ctx.lineWidth = 2;
        ctx.strokeRect(1, 1, size - 2, size - 2);
      } else if (kind === 'dune') {
        ctx.fillStyle = '#d99b43';
        ctx.fillRect(0, 0, size, size);
        ctx.fillStyle = '#e7b15a';
        for (let y = 0; y < size; y += 32) {
          ctx.beginPath();
          ctx.moveTo(0, y + 8);
          ctx.quadraticCurveTo(size * 0.5, y + 20, size, y + 8);
          ctx.lineTo(size, y + 22);
          ctx.quadraticCurveTo(size * 0.5, y + 32, 0, y + 22);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(138, 76, 18, 0.28)';
        for (let i = 0; i < 28; i++) {
          ctx.fillRect((i * 89) % size, (i * 53) % size, 7, 3);
        }
      } else {
        ctx.fillStyle = '#7ec8e3';
        ctx.fillRect(0, 0, size, size);
        ctx.fillStyle = '#a5e1f5';
        for (let i = 0; i < 24; i++) {
          const x = (i * 97) % size;
          const y = (i * 67) % size;
          ctx.fillRect(x, y, 28, 18);
        }
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 10; i++) {
          ctx.beginPath();
          ctx.moveTo((i * 41) % size, 0);
          ctx.lineTo(((i * 41 + 36) % size), size);
          ctx.stroke();
        }
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(18, 18);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 2;
    this.terrainTexCache[kind] = tex;
    return tex;
  }

  getMapId(): MapId {
    return this.currentMapId;
  }

  getMaxRadius(): number {
    return Math.hypot(this.boundsHalfX, this.boundsHalfZ);
  }

  setPerimeterEnclosed(enclosed: boolean): void {
    if (this.enclosedWallMode === enclosed) return;
    this.enclosedWallMode = enclosed;
    this.rebuildBoundaryWalls();
  }

  buildMap(mapId: MapId): void {
    this.towerModeActive = false;
    this.setAscendPortalActive(false);
    this.currentMapId = mapId;
    this.mapContentGroup.clear();
    this.barriers.length = 0;
    this.decks.length = 0;
    this.ramps.length = 0;
    this.solidBoxes.length = 0;
    this.solidCylinders.length = 0;
    this.boostPads.length = 0;
    this.hazards.length = 0;
    this.teleporters.length = 0;
    this.animatedLandmarks.length = 0;
    this.reactorCore = null;

    if (mapId === 'magma') {
      this.buildMagmaForge();
    } else if (mapId === 'frost') {
      this.buildFrostCitadel();
    } else if (mapId === 'skyline') {
      this.buildSkylineSpire();
    } else if (mapId === 'void') {
      this.buildVoidReactor();
    } else if (mapId === 'colosseum') {
      this.buildSolarColosseum();
    } else if (mapId === 'sanctum') {
      this.buildBladeSanctum();
    } else if (mapId === 'verdant') {
      this.buildVerdantBasin();
    } else if (mapId === 'dune') {
      this.buildSunkenDune();
    } else if (mapId === 'glacier') {
      this.buildShatteredGlacier();
    } else {
      this.buildNeonCyber();
    }

    this.buildMapLandmarks(mapId);
    this.rebuildBoundaryWalls();

    const themeIdx =
      mapId === 'magma'
        ? 1
        : mapId === 'frost'
          ? 2
          : mapId === 'skyline'
            ? 3
            : mapId === 'void'
              ? 4
              : mapId === 'colosseum'
                ? 5
                : mapId === 'sanctum'
                  ? 6
                  : mapId === 'verdant'
                    ? 7
                    : mapId === 'dune'
                      ? 8
                      : mapId === 'glacier'
                        ? 9
                        : 0;
    const ringHex =
      mapId === 'magma'
        ? 0xff5a14
        : mapId === 'frost'
          ? 0x7df3ff
          : mapId === 'skyline'
            ? 0xffd62e
            : mapId === 'void'
              ? 0xd946ef
              : mapId === 'colosseum'
                ? 0xffb703
                : mapId === 'sanctum'
                  ? 0xff3b5c
                  : mapId === 'verdant'
                    ? 0x39f076
                    : mapId === 'dune'
                      ? 0xffb703
                      : mapId === 'glacier'
                        ? 0x5eead4
                        : 0xff3b9a;
    const nextRingHex =
      mapId === 'magma'
        ? 0xffb703
        : mapId === 'frost'
          ? 0xe0f7ff
          : mapId === 'skyline'
            ? 0x24e5ff
            : mapId === 'void'
              ? 0x38f2ff
              : mapId === 'colosseum'
                ? 0xfff099
                : mapId === 'verdant'
                  ? 0xa7f3d0
                  : mapId === 'dune'
                    ? 0xfef08a
                    : mapId === 'glacier'
                      ? 0xe0f2fe
                      : 0x24e5ff;
    if (this.energyWallMat) {
      this.energyWallMat.uniforms.uMapTheme.value = themeIdx;
    }
    if (this.floorRingMesh) {
      (this.floorRingMesh.material as THREE.MeshBasicMaterial).color.setHex(ringHex);
    }
    if (this.nextRingMesh) {
      (this.nextRingMesh.material as THREE.MeshBasicMaterial).color.setHex(nextRingHex);
    }

    this.spawnCoverLayout(mapId);
  }

  buildTowerFloor(floor: number): TowerFloorTheme {
    const cleanFloor = Math.max(1, Math.floor(floor));
    this.towerModeActive = true;
    this.currentTowerFloor = cleanFloor;
    this.setAscendPortalActive(false, cleanFloor);

    this.mapContentGroup.clear();
    this.barriers.length = 0;
    this.decks.length = 0;
    this.ramps.length = 0;
    this.solidBoxes.length = 0;
    this.solidCylinders.length = 0;
    this.boostPads.length = 0;
    this.hazards.length = 0;
    this.teleporters.length = 0;
    this.animatedLandmarks.length = 0;
    this.reactorCore = null;

    const theme = getTowerFloorTheme(cleanFloor);
    const grad = getToonGradientMap();
    const outlineMat = getOutlineMaterial();
    const floorPool: THREE.Texture[] = [
      this.textures.sanctumFloor,
      this.textures.cyberFloor,
      this.textures.skylineFloor,
      this.textures.magmaFloor,
      this.textures.voidFloor,
    ];
    const floorTex = floorPool[(cleanFloor - 1) % floorPool.length];
    this.addRectFloor(34, 34, floorTex, theme.floorTint, theme.abyssColor);

    const wallMat = new THREE.MeshToonMaterial({ color: theme.wallBody, gradientMap: grad });
    const deckMat = new THREE.MeshToonMaterial({
      map: floorTex,
      color: theme.floorTint,
      gradientMap: grad,
    });
    const trimMat = new THREE.MeshToonMaterial({ color: theme.trim, gradientMap: grad });
    const glowMat = new THREE.MeshBasicMaterial({ color: theme.glow });

    // Central Ascend Portal Dais (elevated 0.45m; matches ascendPortalGroup.y = 0.45)
    this.addCircularDeck(0, 0, 5.4, 0.45, wallMat, deckMat, glowMat);
    const outerSigil = new THREE.Mesh(
      new THREE.RingGeometry(6.1, 6.45, 48),
      new THREE.MeshBasicMaterial({ color: theme.trim, side: THREE.DoubleSide, transparent: true, opacity: 0.72 }),
    );
    outerSigil.rotation.x = -Math.PI / 2;
    outerSigil.position.y = 0.05;
    this.mapContentGroup.add(outerSigil);

    // Side Tower Ramparts + Ramps (layout alternates on odd/even floors for fresh tower ascent)
    const oddFloor = cleanFloor % 2 === 1;
    const deckOffsetX = oddFloor ? 21 : 19;
    const deckOffsetZ = oddFloor ? 0 : -4;
    for (const sx of [-deckOffsetX, deckOffsetX]) {
      this.addBoxDeck(sx, deckOffsetZ, 0, 5.2, 8.0, 2.6, wallMat, deckMat, trimMat, glowMat);
      const rampX = sx > 0 ? sx - 8.4 : sx + 8.4;
      const rampYaw = sx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      this.addRamp(rampX, deckOffsetZ, rampYaw, 2.5, 6.4, 2.6, deckMat, trimMat);
    }

    // North Sanctuary Overlook Platform (where elite guardians appear on higher floors)
    if (cleanFloor >= 2) {
      this.addBoxDeck(0, -24.5, 0, 10.5, 4.2, 2.2, wallMat, deckMat, trimMat, glowMat);
      this.addRamp(0, -17.2, Math.PI, 3.0, 6.2, 2.2, deckMat, trimMat);
    }

    // Interior Spire Columns + Floating Runic Obelisks
    const pillarCoords: Array<[number, number]> = [
      [-12, -13],
      [12, -13],
      [-12, 13],
      [12, 13],
    ];
    for (const [px, pz] of pillarCoords) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.45, 10.5, 8), wallMat);
      col.position.set(px, 5.25, pz);
      col.castShadow = true;
      col.receiveShadow = true;
      col.add(new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.55, 10.6, 8), outlineMat));
      this.mapContentGroup.add(col);
      this.solidCylinders.push({ x: px, y: 0, z: pz, radius: 1.45, height: 10.5 });

      const band = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.38, 0.42, 8), glowMat);
      band.position.set(px, 4.8, pz);
      this.mapContentGroup.add(band);

      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.95, 0),
        new THREE.MeshBasicMaterial({ color: theme.trim }),
      );
      crystal.position.set(px, 11.8, pz);
      this.mapContentGroup.add(crystal);
      this.animatedLandmarks.push({ obj: crystal, spinY: 1.8, bobAmp: 0.32, baseY: 11.8 });
    }

    // Outer Spire Buttress Towers outside chamber walls
    this.addOuterTowers(theme.wallBody, theme.trim, theme.glow, theme.trim);

    // Dual Kinetic Boost Pads on North/South flanks
    this.addBoostPad(-24, 15, 0, wallMat, glowMat, 17.0, 4.5, -6.5);
    this.addBoostPad(24, 15, 0, wallMat, glowMat, 17.0, -4.5, -6.5);

    // Tactical Destructible Cover Barriers inside the tower chamber
    const coverPlacements: Array<{ x: number; y: number; z: number; yaw: number }> = [
      { x: -8.5, y: 0, z: 7.5, yaw: 0.35 },
      { x: 8.5, y: 0, z: 7.5, yaw: -0.35 },
      { x: -8.5, y: 0, z: -7.5, yaw: -0.35 },
      { x: 8.5, y: 0, z: -7.5, yaw: 0.35 },
      { x: -20, y: 0, z: 10.5, yaw: 0 },
      { x: 20, y: 0, z: 10.5, yaw: 0 },
      { x: -20, y: 0, z: -13.5, yaw: 0 },
      { x: 20, y: 0, z: -13.5, yaw: 0 },
    ];
    coverPlacements.forEach((p, idx) => {
      const model = this.coverTemplate.clone(true);
      const mats = applyCelStyle(model, {
        outlineThickness: 0.032,
        palette: {
          Mat_CoverWall: { map: this.textures.coverWall, color: theme.floorTint, emissive: theme.wallBody, emissiveIntensity: 0.25 },
          Mat_CoverTrim: { color: theme.trim },
          Mat_CoverDark: { color: theme.wallBody },
          Mat_CoverGlow: { color: theme.glow, emissive: theme.glow, emissiveIntensity: 1.2 },
        },
      });
      const holder = new THREE.Group();
      holder.position.set(p.x, p.y, p.z);
      holder.rotation.y = p.yaw;
      holder.add(model);

      const crackGroup = new THREE.Group();
      crackGroup.visible = false;
      for (const sz of [-0.42, 0.42]) {
        const line1 = new THREE.Mesh(sharedCrackLine1Geom, sharedCrackMat);
        line1.position.set(-0.35, 0.85, sz);
        line1.rotation.z = 0.48;
        crackGroup.add(line1);
        const line2 = new THREE.Mesh(sharedCrackLine2Geom, sharedCrackMat);
        line2.position.set(0.38, 0.72, sz);
        line2.rotation.z = -0.58;
        crackGroup.add(line2);
      }
      holder.add(crackGroup);
      this.mapContentGroup.add(holder);

      const b = obbBounds(p.x, p.z, p.yaw, 1.88, 0.56);
      this.barriers.push({
        id: idx,
        x: p.x,
        y: p.y,
        z: p.z,
        yaw: p.yaw,
        halfW: 1.88,
        halfD: 0.56,
        height: 1.68,
        hp: 105,
        maxHp: 105,
        alive: true,
        hitFlash: 0,
        mesh: holder,
        wallMat: mats.get('Mat_CoverWall') ?? null,
        glowMat: mats.get('Mat_CoverGlow') ?? null,
        crackGroup,
        ...b,
      });
    });

    if (this.energyWallMat) {
      this.energyWallMat.uniforms.uMapTheme.value = (cleanFloor - 1) % 5;
    }
    if (this.floorRingMesh) {
      (this.floorRingMesh.material as THREE.MeshBasicMaterial).color.setHex(theme.glow);
    }
    if (this.nextRingMesh) {
      (this.nextRingMesh.material as THREE.MeshBasicMaterial).color.setHex(theme.trim);
    }

    this.rebuildBoundaryWalls();
    return theme;
  }

  // =========================================================
  // PER-MAP VISUAL LANDMARKS & PERIMETER DETAIL
  // =========================================================
  private buildMapLandmarks(mapId: MapId): void {
    const grad = getToonGradientMap();
    const outlineMat = getOutlineMaterial();
    const hx = this.boundsHalfX - 3.2;
    const hz = this.boundsHalfZ - 3.2;
    const corners: Array<[number, number]> = [
      [-hx, -hz],
      [hx, -hz],
      [-hx, hz],
      [hx, hz],
    ];

    const addOutline = (mesh: THREE.Mesh, scale = 1.05) => {
      const o = new THREE.Mesh(mesh.geometry, outlineMat);
      o.scale.setScalar(scale);
      mesh.add(o);
    };

    if (mapId === 'cyber') {
      const bodyMat = new THREE.MeshToonMaterial({ color: 0x162447, gradientMap: grad });
      const glowMat = new THREE.MeshBasicMaterial({ color: 0x24e5ff });
      const pinkMat = new THREE.MeshBasicMaterial({ color: 0xff3b9a });
      for (const [cx, cz] of corners) {
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);
        g.rotation.y = Math.atan2(-cx, -cz);
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(2.0, 12.5, 2.0), bodyMat);
        pylon.position.y = 6.25;
        addOutline(pylon);
        g.add(pylon);
        for (let i = 0; i < 3; i++) {
          const strip = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.32, 2.25), i % 2 === 0 ? glowMat : pinkMat);
          strip.position.y = 3.2 + i * 3.1;
          g.add(strip);
        }
        const holoRing = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.14, 8, 24), glowMat);
        holoRing.rotation.x = Math.PI / 2;
        holoRing.position.y = 13.4;
        g.add(holoRing);
        this.mapContentGroup.add(g);
      }
    } else if (mapId === 'magma') {
      const rockMat = new THREE.MeshToonMaterial({ color: 0x2a161b, gradientMap: grad });
      const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff5a14 });
      const emberMat = new THREE.MeshBasicMaterial({ color: 0xffd62e });
      for (const [cx, cz] of corners) {
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.5, 11.0, 8), rockMat);
        stack.position.y = 5.5;
        addOutline(stack);
        g.add(stack);
        const cauldron = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.3, 0.9, 8), lavaMat);
        cauldron.position.y = 11.2;
        g.add(cauldron);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.16, 8, 18), emberMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 12.2;
        g.add(ring);
        this.mapContentGroup.add(g);
      }
    } else if (mapId === 'frost') {
      const iceMat = new THREE.MeshToonMaterial({ color: 0x7dd3fc, gradientMap: grad, emissive: 0x1d4ed8, emissiveIntensity: 0.22 });
      const tipMat = new THREE.MeshBasicMaterial({ color: 0xe0f7ff });
      for (const [cx, cz] of corners) {
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);
        const mainSpire = new THREE.Mesh(new THREE.ConeGeometry(2.2, 13.5, 6), iceMat);
        mainSpire.position.y = 6.75;
        addOutline(mainSpire);
        g.add(mainSpire);
        const sideSpire = new THREE.Mesh(new THREE.ConeGeometry(1.2, 7.2, 5), iceMat);
        sideSpire.position.set(1.6, 3.3, 0.8);
        sideSpire.rotation.z = -0.25;
        addOutline(sideSpire);
        g.add(sideSpire);
        const halo = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.12, 8, 6), tipMat);
        halo.rotation.x = Math.PI / 2;
        halo.position.y = 9.5;
        g.add(halo);
        this.mapContentGroup.add(g);
      }
    } else if (mapId === 'skyline') {
      const steelMat = new THREE.MeshToonMaterial({ color: 0x1e3a5f, gradientMap: grad });
      const goldMat = new THREE.MeshBasicMaterial({ color: 0xffd62e });
      const cyanMat = new THREE.MeshBasicMaterial({ color: 0x24e5ff });
      for (const [cx, cz] of corners) {
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.35, 14.5, 8), steelMat);
        mast.position.y = 7.25;
        addOutline(mast);
        g.add(mast);
        const dish = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.14, 8, 24), cyanMat);
        dish.rotation.x = Math.PI * 0.35;
        dish.position.y = 11.8;
        g.add(dish);
        const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), goldMat);
        beacon.position.y = 15.4;
        g.add(beacon);
        this.mapContentGroup.add(g);
      }
    } else if (mapId === 'void') {
      const obsMat = new THREE.MeshToonMaterial({ color: 0x1a0b2e, gradientMap: grad, emissive: 0x4c1d95, emissiveIntensity: 0.25 });
      const magMat = new THREE.MeshBasicMaterial({ color: 0xd946ef });
      const cyanMat = new THREE.MeshBasicMaterial({ color: 0x24e5ff });
      for (const [cx, cz] of corners) {
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);
        const mono = new THREE.Mesh(new THREE.OctahedronGeometry(2.1, 0), obsMat);
        mono.scale.set(0.85, 2.4, 0.85);
        mono.position.y = 8.2;
        addOutline(mono);
        g.add(mono);
        const r1 = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.14, 8, 28), magMat);
        r1.rotation.set(Math.PI * 0.38, 0.4, 0);
        r1.position.y = 8.2;
        g.add(r1);
        const r2 = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.1, 8, 24), cyanMat);
        r2.rotation.set(-Math.PI * 0.38, -0.4, 0);
        r2.position.y = 8.2;
        g.add(r2);
        this.mapContentGroup.add(g);
      }
    } else if (mapId === 'sanctum') {
      const lacquerMat = new THREE.MeshToonMaterial({ color: 0x9f1239, gradientMap: grad });
      const slateMat = new THREE.MeshToonMaterial({ color: 0x1e2547, gradientMap: grad });
      const goldMat = new THREE.MeshBasicMaterial({ color: 0xffd62e });
      const jadeMat = new THREE.MeshBasicMaterial({ color: 0x24e5ff });
      for (const [cx, cz] of corners) {
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);
        g.rotation.y = Math.atan2(-cx, -cz);
        // Twin Torii Shrine Pillars + Crossbeam
        for (const sx of [-2.1, 2.1]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 11.2, 10), lacquerMat);
          post.position.set(sx, 5.6, 0);
          addOutline(post);
          g.add(post);
          const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.3, 1.7), slateMat);
          plinth.position.set(sx, 0.65, 0);
          addOutline(plinth);
          g.add(plinth);
        }
        const kasagi = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.85, 1.35), lacquerMat);
        kasagi.position.set(0, 11.2, 0);
        addOutline(kasagi);
        g.add(kasagi);
        const nuki = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.45, 0.85), goldMat);
        nuki.position.set(0, 9.2, 0);
        g.add(nuki);
        const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), jadeMat);
        lantern.position.set(0, 12.6, 0);
        g.add(lantern);
        this.mapContentGroup.add(g);
      }
    } else if (mapId === 'verdant') {
      const trunkMat = new THREE.MeshToonMaterial({ color: 0x5c3a21, gradientMap: grad });
      const leafMat = new THREE.MeshToonMaterial({ color: 0x22c55e, gradientMap: grad });
      const glowMat = new THREE.MeshBasicMaterial({ color: 0x39f076 });
      for (const [cx, cz] of corners) {
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.35, 7.5, 8), trunkMat);
        trunk.position.y = 3.75;
        addOutline(trunk);
        g.add(trunk);
        for (let i = 0; i < 3; i++) {
          const tier = new THREE.Mesh(new THREE.ConeGeometry(4.2 - i * 0.9, 4.4, 7), leafMat);
          tier.position.y = 6.8 + i * 2.6;
          addOutline(tier);
          g.add(tier);
        }
        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), glowMat);
        crystal.position.y = 14.8;
        g.add(crystal);
        this.mapContentGroup.add(g);
      }
    } else if (mapId === 'dune') {
      const stoneMat = new THREE.MeshToonMaterial({ color: 0xb45309, gradientMap: grad });
      const sandMat = new THREE.MeshToonMaterial({ color: 0xf59e0b, gradientMap: grad });
      const sunMat = new THREE.MeshBasicMaterial({ color: 0xffd62e });
      for (const [cx, cz] of corners) {
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);
        const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 2.2, 13.5, 4), stoneMat);
        obelisk.position.y = 6.75;
        obelisk.rotation.y = Math.PI * 0.25;
        addOutline(obelisk);
        g.add(obelisk);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.14, 8, 24), sunMat);
        ring.rotation.x = Math.PI * 0.5;
        ring.position.y = 10.6;
        g.add(ring);
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.9, 0), sandMat);
        rock.position.set(2.4, 1.4, -1.8);
        addOutline(rock);
        g.add(rock);
        this.mapContentGroup.add(g);
      }
    } else if (mapId === 'glacier') {
      const iceMat = new THREE.MeshToonMaterial({ color: 0x38bdf8, gradientMap: grad, emissive: 0x0c4a6e, emissiveIntensity: 0.22 });
      const snowMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
      for (const [cx, cz] of corners) {
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);
        const berg = new THREE.Mesh(new THREE.ConeGeometry(3.2, 14.2, 5), iceMat);
        berg.position.y = 7.1;
        addOutline(berg);
        g.add(berg);
        const shard = new THREE.Mesh(new THREE.ConeGeometry(1.6, 8.6, 5), iceMat);
        shard.position.set(-2.2, 4.1, 1.4);
        shard.rotation.z = 0.22;
        addOutline(shard);
        g.add(shard);
        const aura = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.12, 8, 20), snowMat);
        aura.rotation.x = Math.PI * 0.5;
        aura.position.y = 11.0;
        g.add(aura);
        this.mapContentGroup.add(g);
      }
    } else {
      const marbleMat = new THREE.MeshToonMaterial({ color: 0xfef3c7, gradientMap: grad });
      const goldMat = new THREE.MeshBasicMaterial({ color: 0xffb703 });
      const flareMat = new THREE.MeshBasicMaterial({ color: 0xff6b00 });
      for (const [cx, cz] of corners) {
        const g = new THREE.Group();
        g.position.set(cx, 0, cz);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.55, 11.5, 10), marbleMat);
        col.position.y = 5.75;
        addOutline(col);
        g.add(col);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.85, 3.1), goldMat);
        cap.position.y = 11.8;
        addOutline(cap);
        g.add(cap);
        const sunOrb = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 1), flareMat);
        sunOrb.position.y = 13.7;
        g.add(sunOrb);
        this.mapContentGroup.add(g);
      }
    }
  }

  // =========================================================
  // SOLID PERIMETER BOUNDARY WALLS (Always encloses map; taller in Non-Zone modes)
  // =========================================================
  private rebuildBoundaryWalls(): void {
    this.boundaryWallGroup.clear();
    const hx = this.boundsHalfX;
    const hz = this.boundsHalfZ;
    const wallH = this.enclosedWallMode ? 9.5 : 3.4;
    const thickness = 1.6;

    const palette: Record<MapId, { body: number; trim: number; glow: number }> = {
      cyber: { body: 0x16223d, trim: 0xffd62e, glow: 0x24e5ff },
      magma: { body: 0x26161b, trim: 0xff7b24, glow: 0xff4500 },
      frost: { body: 0x1a3357, trim: 0x9cf4ff, glow: 0x38bdf8 },
      skyline: { body: 0x182b4d, trim: 0xffd62e, glow: 0x24e5ff },
      void: { body: 0x1c0f33, trim: 0xd946ef, glow: 0x24e5ff },
      colosseum: { body: 0x2d2244, trim: 0xffb703, glow: 0xffd62e },
      sanctum: { body: 0x241638, trim: 0xff3b5c, glow: 0x24e5ff },
      verdant: { body: 0x183829, trim: 0x4ade80, glow: 0x24e5ff },
      dune: { body: 0x4a2c14, trim: 0xffb703, glow: 0xfde047 },
      glacier: { body: 0x163252, trim: 0x5eead4, glow: 0xe0f2fe },
    };
    const pal = this.towerModeActive
      ? (() => {
          const th = getTowerFloorTheme(this.currentTowerFloor);
          return { body: th.wallBody, trim: th.trim, glow: th.glow };
        })()
      : palette[this.currentMapId];
    const bodyMat = new THREE.MeshToonMaterial({ map: this.textures.coverWall, color: pal.body });
    const trimMat = new THREE.MeshToonMaterial({ color: pal.trim });
    const glowMat = new THREE.MeshBasicMaterial({ color: pal.glow });
    const outlineMat = getOutlineMaterial();

    const sides: Array<{ x: number; z: number; w: number; d: number }> = [
      { x: 0, z: -hz - thickness * 0.5, w: hx * 2 + thickness * 2, d: thickness },
      { x: 0, z: hz + thickness * 0.5, w: hx * 2 + thickness * 2, d: thickness },
      { x: -hx - thickness * 0.5, z: 0, w: thickness, d: hz * 2 },
      { x: hx + thickness * 0.5, z: 0, w: thickness, d: hz * 2 },
    ];

    for (const s of sides) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(s.w, wallH, s.d), bodyMat);
      wall.position.set(s.x, wallH * 0.5, s.z);
      wall.receiveShadow = true;
      wall.add(new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.16, wallH + 0.14, s.d + 0.16), outlineMat));
      this.boundaryWallGroup.add(wall);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.25, 0.42, s.d + 0.25), trimMat);
      cap.position.set(s.x, wallH + 0.12, s.z);
      this.boundaryWallGroup.add(cap);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.12, 0.28, s.d + 0.12), glowMat);
      stripe.position.set(s.x, Math.min(wallH * 0.65, 2.2), s.z);
      this.boundaryWallGroup.add(stripe);
    }

    // Corner Fortress Bastion Pillars
    for (const sx of [-hx - 0.6, hx + 0.6]) {
      for (const sz of [-hz - 0.6, hz + 0.6]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(3.2, wallH + 3.0, 3.2), bodyMat);
        pillar.position.set(sx, (wallH + 3.0) * 0.5, sz);
        pillar.add(new THREE.Mesh(new THREE.BoxGeometry(3.4, wallH + 3.2, 3.4), outlineMat));
        this.boundaryWallGroup.add(pillar);
        const beacon = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.55, 3.5), glowMat);
        beacon.position.set(sx, wallH + 2.4, sz);
        this.boundaryWallGroup.add(beacon);
      }
    }
  }

  private addRectFloor(halfX: number, halfZ: number, tex: THREE.Texture, tint: number, abyssColor: number): void {
    this.boundsHalfX = halfX;
    this.boundsHalfZ = halfZ;
    const floorGeom = new THREE.BoxGeometry(halfX * 2 + 2, 2.0, halfZ * 2 + 2);
    const floorMat = new THREE.MeshToonMaterial({ map: tex, color: tint });
    const floor = new THREE.Mesh(floorGeom, floorMat);
    floor.position.y = -1.0;
    floor.receiveShadow = true;
    this.mapContentGroup.add(floor);

    const abyssGeom = new THREE.PlaneGeometry(340, 340);
    abyssGeom.rotateX(-Math.PI / 2);
    const abyss = new THREE.Mesh(abyssGeom, new THREE.MeshBasicMaterial({ color: abyssColor }));
    abyss.position.y = -12;
    this.mapContentGroup.add(abyss);
  }

  private addTeleporterPad(
    id: string,
    x: number,
    y: number,
    z: number,
    destX: number,
    destY: number,
    destZ: number,
    color: number,
  ): void {
    const g = new THREE.Group();
    g.position.set(x, y + 0.08, z);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(2.0, 2.25, 0.25, 24),
      new THREE.MeshToonMaterial({ color: 0x161c33 }),
    );
    g.add(base);

    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.5, 0.14, 24),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.72 }),
    );
    core.position.y = 0.14;
    g.add(core);

    const ringMesh = new THREE.Mesh(
      new THREE.TorusGeometry(1.72, 0.16, 8, 28),
      new THREE.MeshBasicMaterial({ color }),
    );
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.y = 0.55;
    g.add(ringMesh);

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.35, 4.2, 16, 1, true),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }),
    );
    beam.position.y = 2.1;
    g.add(beam);

    this.mapContentGroup.add(g);
    this.teleporters.push({ id, x, y, z, destX, destY, destZ, radius: 1.9, color, ringMesh });
  }

  // =========================================================
  // MAP 1: TACTICAL COMPOUND (Reworked 3-Lane Urban Compound)
  // =========================================================
  private buildNeonCyber(): void {
    this.addRectFloor(50, 38, this.textures.cyberFloor, 0xffffff, 0x0c1630);
    this.addOuterTowers(0x1e2c52, 0xffcc1e, 0x24e5ff, 0xff3b9a);

    const deckMat = new THREE.MeshToonMaterial({ map: this.textures.coverWall, color: 0x9cd2ff });
    const sideMat = new THREE.MeshToonMaterial({ color: 0x1d2b4c });
    const trimMat = new THREE.MeshToonMaterial({ color: 0xffd62e });
    const cyanMat = new THREE.MeshBasicMaterial({ color: 0x24e5ff });
    const magMat = new THREE.MeshBasicMaterial({ color: 0xff3b9a });

    // Central Mid Overpass Catwalk (h = 3.6, wide walk-under plaza)
    this.addSkyBridge(0, 0, 0, 3.6, 13.5, 3.6, deckMat, trimMat, cyanMat);
    this.addRamp(0, -18.0, 0, 2.8, 9.0, 3.6, deckMat, trimMat);
    this.addRamp(0, 18.0, Math.PI, 2.8, 9.0, 3.6, deckMat, trimMat);
    this.addCenterReactor(10.8, 0x24e5ff, 0xff3b9a, 0xffd62e);

    // A-Site Building (West Wing x = -27): Elevated sniper roof + dual peek corridors
    this.addBoxDeck(-27, -5, 0, 8.2, 5.8, 4.0, sideMat, deckMat, trimMat, cyanMat);
    this.addRamp(-27, 5.0, Math.PI, 2.5, 8.4, 4.0, deckMat, trimMat);
    this.addSolidWallBlock(-15, -18, 0, 6.0, 0.95, 3.4, sideMat, trimMat, cyanMat);
    this.addSolidWallBlock(-35, 16, 0, 6.2, 0.95, 3.2, sideMat, trimMat, magMat);

    // B-Site Building (East Wing x = +27): Mirrored elevated bunker
    this.addBoxDeck(27, 5, 0, 8.2, 5.8, 4.0, sideMat, deckMat, trimMat, magMat);
    this.addRamp(27, -5.0, 0, 2.5, 8.4, 4.0, deckMat, trimMat);
    this.addSolidWallBlock(15, 18, 0, 6.0, 0.95, 3.4, sideMat, trimMat, magMat);
    this.addSolidWallBlock(35, -16, 0, 6.2, 0.95, 3.2, sideMat, trimMat, cyanMat);

    // Clean Mid-Lane Low Head-Glitch Bunker Walls (well-spaced flanking lanes)
    this.addSolidWallBlock(-11.5, 0, Math.PI / 2, 3.4, 1.0, 1.9, sideMat, trimMat, cyanMat);
    this.addSolidWallBlock(11.5, 0, Math.PI / 2, 3.4, 1.0, 1.9, sideMat, trimMat, magMat);

    // Reworked Tactical L-Flank Bunkers & Illuminated Lane Guide Strips
    this.addSolidWallBlock(-22, 16, 0, 4.4, 0.9, 2.2, sideMat, trimMat, cyanMat);
    this.addSolidWallBlock(22, -16, 0, 4.4, 0.9, 2.2, sideMat, trimMat, magMat);
    for (const lx of [-20, 0, 20]) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 58).rotateX(-Math.PI / 2), lx === 0 ? cyanMat : magMat);
      strip.position.set(lx, 0.04, 0);
      this.mapContentGroup.add(strip);
    }

    // 4 Tactical Jump Vents for rapid vertical rotates
    this.addBoostPad(-39, -5, 0, sideMat, cyanMat, 17.5, 8.0, 0);
    this.addBoostPad(39, 5, 0, sideMat, magMat, 17.5, -8.0, 0);
    this.addBoostPad(-11, -26, 0, sideMat, cyanMat, 16.5, 0, 6.0);
    this.addBoostPad(11, 26, 0, sideMat, magMat, 16.5, 0, -6.0);
  }

  // =========================================================
  // MAP 2: FOUNDRY DISTRICT (Reworked Bridges + Walkable Cargo Roofs)
  // =========================================================
  private buildMagmaForge(): void {
    this.addRectFloor(48, 40, this.textures.magmaFloor, 0xffffff, 0x2b0b07);
    this.addOuterTowers(0x281c22, 0xff6b1a, 0xff9e1b, 0xff3b3b);

    const deckMat = new THREE.MeshToonMaterial({ map: this.textures.coverWall, color: 0xffa66b });
    const sideMat = new THREE.MeshToonMaterial({ color: 0x2b1d24 });
    const trimMat = new THREE.MeshToonMaterial({ color: 0xff7b24 });
    const emberMat = new THREE.MeshBasicMaterial({ color: 0xffb703 });
    const lavaGlowMat = new THREE.MeshBasicMaterial({ color: 0xff3b1f });
    const outlineMat = getOutlineMaterial();

    // Twin Molten Lava Canals with 4 WIDE Iron Bridges + Parapet Cover
    for (const cz of [-12.5, 12.5]) {
      const canal = new THREE.Mesh(
        new THREE.PlaneGeometry(82, 4.6).rotateX(-Math.PI / 2),
        lavaGlowMat,
      );
      canal.position.set(0, 0.05, cz);
      this.mapContentGroup.add(canal);
      this.hazards.push({ x: 0, z: cz, innerRadius: 0, outerRadius: 0, halfW: 41, halfD: 2.15, dps: 16, label: 'LAVA CANAL' });

      for (const bx of [-28, -9.5, 9.5, 28]) {
        this.addBoxDeck(bx, cz, 0, 3.6, 3.2, 0.8, sideMat, deckMat, trimMat, emberMat);
      }
      // Canal edge safety rails / low tactical cover
      this.addSolidWallBlock(-18.5, cz + (cz > 0 ? 4.2 : -4.2), 0, 4.8, 0.8, 1.5, sideMat, trimMat, emberMat);
      this.addSolidWallBlock(18.5, cz + (cz > 0 ? 4.2 : -4.2), 0, 4.8, 0.8, 1.5, sideMat, trimMat, emberMat);
    }

    // Central Smelter Control Deck (h = 3.0) with East/West Ramps
    this.addBoxDeck(0, 0, 0, 7.6, 5.2, 3.0, sideMat, deckMat, trimMat, emberMat);
    this.addRamp(-11.4, 0, Math.PI * 0.5, 2.4, 7.6, 3.0, deckMat, trimMat);
    this.addRamp(11.4, 0, -Math.PI * 0.5, 2.4, 7.6, 3.0, deckMat, trimMat);
    this.addCenterReactor(10.2, 0xffb703, 0xff3b1f, 0xff6b1a);

    // 4 Warehouse Cargo Stacks with WALKABLE Ramps + Corner Smokestacks
    const cargoSpots = [
      { x: -24, z: -26, ryaw: -Math.PI * 0.5, rx: -14.2 },
      { x: 24, z: -26, ryaw: Math.PI * 0.5, rx: 14.2 },
      { x: -24, z: 26, ryaw: -Math.PI * 0.5, rx: -14.2 },
      { x: 24, z: 26, ryaw: Math.PI * 0.5, rx: 14.2 },
    ];
    for (const c of cargoSpots) {
      this.addBoxDeck(c.x, c.z, 0, 6.2, 3.4, 3.4, sideMat, deckMat, trimMat, emberMat);
      this.addRamp(c.rx, c.z, c.ryaw, 2.0, 7.2, 3.4, deckMat, trimMat);
      const sx = c.x + (c.x > 0 ? 11.5 : -11.5);
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.0, 12, 8), sideMat);
      stack.position.set(sx, 6, c.z);
      stack.add(new THREE.Mesh(new THREE.CylinderGeometry(1.52, 2.12, 12.2, 8), outlineMat));
      this.mapContentGroup.add(stack);
      this.solidCylinders.push({ x: sx, y: 0, z: c.z, radius: 1.9, height: 12 });
    }

    // 6 High-Velocity Steam Vents launching smoothly across canals & into center
    this.addBoostPad(-14, -20.5, 0, sideMat, emberMat, 18.5, 0, 11.5);
    this.addBoostPad(14, -20.5, 0, sideMat, emberMat, 18.5, 0, 11.5);
    this.addBoostPad(-14, 20.5, 0, sideMat, emberMat, 18.5, 0, -11.5);
    this.addBoostPad(14, 20.5, 0, sideMat, emberMat, 18.5, 0, -11.5);
    this.addBoostPad(-38, 0, 0, sideMat, emberMat, 18.5, 10.0, 0);
    this.addBoostPad(38, 0, 0, sideMat, emberMat, 18.5, -10.0, 0);
  }

  // =========================================================
  // MAP 3: GLACIER FORTRESS (Walkable Watchtowers + Ice Battlements)
  // =========================================================
  private buildFrostCitadel(): void {
    this.addRectFloor(46, 46, this.textures.frostFloor, 0xffffff, 0x102845);
    this.addOuterTowers(0x1f3a60, 0x89f0ff, 0x24e5ff, 0xffffff);

    const deckMat = new THREE.MeshToonMaterial({ map: this.textures.coverWall, color: 0xd6f6ff });
    const sideMat = new THREE.MeshToonMaterial({ color: 0x234169 });
    const trimMat = new THREE.MeshToonMaterial({ color: 0x6ce5ff });
    const iceMat = new THREE.MeshToonMaterial({ color: 0x9cf4ff, emissive: 0x124c78, emissiveIntensity: 0.35 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const outlineMat = getOutlineMaterial();

    // Central Fortress Spine (East-West elevated battlement, h = 2.8)
    for (const sx of [-20, 0, 20]) {
      this.addBoxDeck(sx, 0, 0, 6.5, 3.8, 2.8, sideMat, deckMat, trimMat, glowMat);
      this.addRamp(sx, -7.0, 0, 2.2, 6.4, 2.8, deckMat, trimMat);
      this.addRamp(sx, 7.0, Math.PI, 2.2, 6.4, 2.8, deckMat, trimMat);
    }
    this.addCenterReactor(11.2, 0xffffff, 0x24e5ff, 0x9b4dff);

    // 4 Sniper Watchtowers (h = 5.6m) with BOTH Cryo Jump Pads AND Walkable Back Ramps!
    const towers = [
      { x: -28, z: -28, jx: -17, jz: -28 },
      { x: 28, z: -28, jx: 17, jz: -28 },
      { x: -28, z: 28, jx: -17, jz: 28 },
      { x: 28, z: 28, jx: 17, jz: 28 },
    ];
    for (const t of towers) {
      this.addBoxDeck(t.x, t.z, 0, 5.4, 5.4, 5.6, sideMat, deckMat, trimMat, glowMat);
      this.addSolidWallBlock(t.x, t.z + (t.z > 0 ? -4.6 : 4.6), 0, 3.2, 0.45, 1.35, sideMat, trimMat, glowMat, 5.6);
      this.addBoostPad(t.jx, t.jz, 0, sideMat, trimMat, 21.0, t.x > 0 ? 7.8 : -7.8, 0);
      this.addRamp(t.x, t.z + (t.z > 0 ? -10.8 : 10.8), t.z > 0 ? 0 : Math.PI, 2.0, 10.8, 5.6, deckMat, trimMat);

      const prism = new THREE.Mesh(new THREE.OctahedronGeometry(1.25, 0), iceMat);
      prism.scale.set(0.8, 1.8, 0.8);
      prism.position.set(t.x, 10.2, t.z);
      prism.add(new THREE.Mesh(new THREE.OctahedronGeometry(1.35, 0), outlineMat));
      this.mapContentGroup.add(prism);
      this.animatedLandmarks.push({ obj: prism, spinY: 1.3, bobAmp: 0.45, baseY: 10.2 });
    }

    // Ice Trench Cover Walls & Flanking Cryo Bunkers
    this.addSolidWallBlock(0, -24, 0, 8.5, 1.0, 2.8, sideMat, trimMat, glowMat);
    this.addSolidWallBlock(0, 24, 0, 8.5, 1.0, 2.8, sideMat, trimMat, glowMat);
    this.addSolidWallBlock(-22, -14, Math.PI * 0.25, 4.2, 0.9, 2.0, sideMat, trimMat, glowMat);
    this.addSolidWallBlock(22, 14, Math.PI * 0.25, 4.2, 0.9, 2.0, sideMat, trimMat, glowMat);
    this.addBoostPad(-10, 0, 0, sideMat, glowMat, 18.0, 0, 0);
    this.addBoostPad(10, 0, 0, sideMat, glowMat, 18.0, 0, 0);
  }

  // =========================================================
  // MAP 4: SKYBRIDGE SPIRE (Cross-Shaped Multi-Tier Sky Deck)
  // =========================================================
  private buildSkylineSpire(): void {
    this.addRectFloor(50, 50, this.textures.skylineFloor, 0xffffff, 0x0e2348);
    this.addOuterTowers(0x1f355c, 0xffd62e, 0x24e5ff, 0xffd62e);

    const deckMat = new THREE.MeshToonMaterial({ map: this.textures.coverWall, color: 0xe2f2ff });
    const sideMat = new THREE.MeshToonMaterial({ color: 0x1c2c4d });
    const trimMat = new THREE.MeshToonMaterial({ color: 0xffd62e });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x24e5ff });
    const goldGlow = new THREE.MeshBasicMaterial({ color: 0xffd62e });

    // Central High Command Spire (h = 6.4m) with Tactical Parapet Cover
    this.addBoxDeck(0, 0, 0, 8.2, 8.2, 6.4, sideMat, deckMat, trimMat, goldGlow);
    this.addSolidWallBlock(-5.5, 0, Math.PI / 2, 3.0, 0.55, 1.4, sideMat, trimMat, cyanGlow, 6.4);
    this.addSolidWallBlock(5.5, 0, Math.PI / 2, 3.0, 0.55, 1.4, sideMat, trimMat, cyanGlow, 6.4);
    this.addCenterReactor(14.2, 0xffd62e, 0x24e5ff, 0xffffff);

    // 4 Cardinal Mid-Tier Landing Decks (h = 3.6m) with wide skybridges & ramps
    const arms = [
      { x: 0, z: -28, yaw: 0, dx: 0, dz: 1 },
      { x: 0, z: 28, yaw: Math.PI, dx: 0, dz: -1 },
      { x: 28, z: 0, yaw: -Math.PI * 0.5, dx: -1, dz: 0 },
      { x: -28, z: 0, yaw: Math.PI * 0.5, dx: 1, dz: 0 },
    ];
    for (const a of arms) {
      this.addBoxDeck(a.x, a.z, 0, 7.4, 7.4, 3.6, sideMat, deckMat, trimMat, cyanGlow);
      this.addSkyBridge(a.x * 0.52, a.z * 0.52, a.yaw, 2.6, 7.2, 3.6, deckMat, trimMat, cyanGlow);
      this.addRamp(a.x - a.dx * 11.4, a.z - a.dz * 11.4, a.yaw, 2.6, 8.2, 3.6, deckMat, trimMat);
      this.addBoostPad(a.x + a.dx * 4.5, a.z + a.dz * 4.5, 3.6, sideMat, goldGlow, 17.5, a.dx * 13.5, a.dz * 13.5);

      const hoop = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.22, 8, 24), goldGlow);
      hoop.position.set(a.x * 0.52, 8.4, a.z * 0.52);
      hoop.rotation.y = a.yaw;
      this.mapContentGroup.add(hoop);
      this.animatedLandmarks.push({ obj: hoop, spinZ: 1.5 });
    }

    // 4 Ground-level diagonal corner bunkers
    for (const sx of [-26, 26]) {
      for (const sz of [-26, 26]) {
        this.addSolidWallBlock(sx, sz, Math.PI * 0.25, 4.5, 1.0, 3.0, sideMat, trimMat, cyanGlow);
      }
    }
  }

  // =========================================================
  // MAP 5: REACTOR FACILITY (Chambered Sci-Fi Rooms + Linked Teleporters)
  // =========================================================
  private buildVoidReactor(): void {
    this.addRectFloor(46, 46, this.textures.voidFloor, 0xffffff, 0x100524);
    this.addOuterTowers(0x1f113a, 0xd946ef, 0xd946ef, 0x24e5ff);

    const deckMat = new THREE.MeshToonMaterial({ map: this.textures.coverWall, color: 0xc8a4ff });
    const sideMat = new THREE.MeshToonMaterial({ color: 0x1e1336 });
    const trimMat = new THREE.MeshToonMaterial({ color: 0xd946ef });
    const plasmaMat = new THREE.MeshBasicMaterial({ color: 0x24e5ff });
    const magGlow = new THREE.MeshBasicMaterial({ color: 0xf0abfc });

    // Central Elevated Singularity Core Platform (h = 3.0) + twin access ramps
    this.addCircularDeck(0, 0, 8.4, 3.0, sideMat, deckMat, trimMat);
    this.addRamp(-11.2, 0, Math.PI * 0.5, 2.2, 6.2, 3.0, deckMat, trimMat);
    this.addRamp(11.2, 0, -Math.PI * 0.5, 2.2, 6.2, 3.0, deckMat, trimMat);
    this.addCenterReactor(10.6, 0xd946ef, 0x24e5ff, 0xff3b9a);

    // 4 Chamber Bulkhead Walls dividing the facility with clean wide doorways
    this.addSolidWallBlock(-20, 0, Math.PI / 2, 6.0, 1.1, 4.2, sideMat, trimMat, plasmaMat);
    this.addSolidWallBlock(20, 0, Math.PI / 2, 6.0, 1.1, 4.2, sideMat, trimMat, plasmaMat);
    this.addSolidWallBlock(-12, -19, 0, 5.0, 1.1, 4.2, sideMat, trimMat, magGlow);
    this.addSolidWallBlock(12, -19, 0, 5.0, 1.1, 4.2, sideMat, trimMat, magGlow);
    this.addSolidWallBlock(-12, 19, 0, 5.0, 1.1, 4.2, sideMat, trimMat, magGlow);
    this.addSolidWallBlock(12, 19, 0, 5.0, 1.1, 4.2, sideMat, trimMat, magGlow);

    // 4 Corner Containment Labs (elevated h = 2.6 with ramps)
    const labs = [
      { x: -29, z: -29, rx: -20.5, rz: -29, ryaw: -Math.PI * 0.5 },
      { x: 29, z: -29, rx: 20.5, rz: -29, ryaw: Math.PI * 0.5 },
      { x: -29, z: 29, rx: -20.5, rz: 29, ryaw: -Math.PI * 0.5 },
      { x: 29, z: 29, rx: 20.5, rz: 29, ryaw: Math.PI * 0.5 },
    ];
    for (const l of labs) {
      this.addBoxDeck(l.x, l.z, 0, 5.6, 5.6, 2.6, sideMat, deckMat, trimMat, plasmaMat);
      this.addRamp(l.rx, l.rz, l.ryaw, 2.2, 6.2, 2.6, deckMat, trimMat);
    }

    // 4 Linked Teleporter Pads across diagonal Containment Labs
    this.addTeleporterPad('tp_nw', -29, 2.6, -29, 29, 2.6, 29, 0x24e5ff);
    this.addTeleporterPad('tp_se', 29, 2.6, 29, -29, 2.6, -29, 0x24e5ff);
    this.addTeleporterPad('tp_ne', 29, 2.6, -29, -29, 2.6, 29, 0xf0abfc);
    this.addTeleporterPad('tp_sw', -29, 2.6, 29, 29, 2.6, -29, 0xf0abfc);

    // 4 Jump Pads launching toward Singularity Core
    this.addBoostPad(-11.5, -11.5, 0, sideMat, magGlow, 17.5, 5.8, 5.8);
    this.addBoostPad(11.5, -11.5, 0, sideMat, magGlow, 17.5, -5.8, 5.8);
    this.addBoostPad(-11.5, 11.5, 0, sideMat, magGlow, 17.5, 5.8, -5.8);
    this.addBoostPad(11.5, 11.5, 0, sideMat, magGlow, 17.5, -5.8, -5.8);
  }

  // =========================================================
  // MAP 6: SOLAR CITADEL (Stepped Amphitheater + Colonnades + Duel Ring)
  // =========================================================
  private buildSolarColosseum(): void {
    this.addRectFloor(48, 40, this.textures.skylineFloor, 0xffe9b3, 0x1b1530);
    this.addOuterTowers(0x2e2348, 0xffb703, 0xffb703, 0x24e5ff);

    const deckMat = new THREE.MeshToonMaterial({ map: this.textures.coverWall, color: 0xfff0c2 });
    const sideMat = new THREE.MeshToonMaterial({ color: 0x33274d });
    const trimMat = new THREE.MeshToonMaterial({ color: 0xffb703 });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x24e5ff });
    const goldGlow = new THREE.MeshBasicMaterial({ color: 0xffd62e });
    const outlineMat = getOutlineMaterial();

    // Central Gladiator Duel Ring + Inner Tactical Cover Pillars
    const pitRing = new THREE.Mesh(
      new THREE.RingGeometry(11.5, 12.8, 48).rotateX(-Math.PI / 2),
      goldGlow,
    );
    pitRing.position.y = 0.05;
    this.mapContentGroup.add(pitRing);
    this.addCenterReactor(11.8, 0xffd62e, 0xff3b9a, 0x24e5ff);
    this.addSolidWallBlock(-12, 0, Math.PI / 2, 3.6, 0.9, 1.8, sideMat, trimMat, goldGlow);
    this.addSolidWallBlock(12, 0, Math.PI / 2, 3.6, 0.9, 1.8, sideMat, trimMat, goldGlow);

    const laurel = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.35, 8, 36), goldGlow);
    laurel.rotation.x = Math.PI / 2;
    laurel.position.set(0, 14.2, 0);
    this.mapContentGroup.add(laurel);
    this.animatedLandmarks.push({ obj: laurel, spinZ: 0.7, bobAmp: 0.4, baseY: 14.2 });

    // North & South 2-Tier Amphitheater Terraces (Step 1 h=2.0, Step 2 h=4.4)
    for (const sz of [-1, 1]) {
      this.addBoxDeck(0, sz * 22, 0, 26, 4.6, 2.0, sideMat, deckMat, trimMat, cyanGlow);
      this.addBoxDeck(0, sz * 32, 0, 22, 4.4, 4.4, sideMat, deckMat, trimMat, goldGlow);
      this.addRamp(-14, sz * 14.6, sz > 0 ? 0 : Math.PI, 2.6, 6.2, 2.0, deckMat, trimMat);
      this.addRamp(14, sz * 14.6, sz > 0 ? 0 : Math.PI, 2.6, 6.2, 2.0, deckMat, trimMat);
      this.addBoostPad(0, sz * 22.0, 2.0, sideMat, goldGlow, 15.5, 0, sz * 7.0);
    }

    // East & West Colonnade Pillars
    for (const sx of [-29, 29]) {
      for (const pz of [-10, 0, 10]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 7.5, 8), sideMat);
        col.position.set(sx, 3.75, pz);
        col.castShadow = true;
        col.add(new THREE.Mesh(new THREE.CylinderGeometry(1.26, 1.48, 7.65, 8), outlineMat));
        this.mapContentGroup.add(col);
        this.solidCylinders.push({ x: sx, y: 0, z: pz, radius: 1.35, height: 7.5 });
      }
      this.addBoostPad(sx * 0.65, 0, 0, sideMat, goldGlow, 18.0, 0, 0);
    }
  }

  // =========================================================
  // MAP 7: BLADE SANCTUM (Melee-Only Dojo Dueling Pit + Elevated Side Platforms + Pillars + Jump Pads)
  // =========================================================
  private buildBladeSanctum(): void {
    this.addRectFloor(44, 44, this.textures.sanctumFloor, 0xffffff, 0x0d091d);
    this.addOuterTowers(0x281333, 0xff3b5c, 0xff3b5c, 0x24e5ff);

    const deckMat = new THREE.MeshToonMaterial({ map: this.textures.coverWall, color: 0xfde2e4 });
    const sideMat = new THREE.MeshToonMaterial({ color: 0x241736 });
    const lacquerTrimMat = new THREE.MeshToonMaterial({ color: 0xc81e4a });
    const goldMat = new THREE.MeshToonMaterial({ color: 0xffd62e });
    const crimsonGlow = new THREE.MeshBasicMaterial({ color: 0xff3b5c });
    const jadeGlow = new THREE.MeshBasicMaterial({ color: 0x24e5ff });
    const goldGlow = new THREE.MeshBasicMaterial({ color: 0xffd62e });
    const outlineMat = getOutlineMaterial();

    // Central Dueling Ring (crimson outer ring, gold mid duel circle, jade center crest)
    const outerDuelRing = new THREE.Mesh(
      new THREE.RingGeometry(10.8, 12.2, 48).rotateX(-Math.PI / 2),
      crimsonGlow,
    );
    outerDuelRing.position.y = 0.05;
    this.mapContentGroup.add(outerDuelRing);

    const innerDuelRing = new THREE.Mesh(
      new THREE.RingGeometry(4.8, 5.4, 36).rotateX(-Math.PI / 2),
      goldGlow,
    );
    innerDuelRing.position.y = 0.06;
    this.mapContentGroup.add(innerDuelRing);

    const centerCrest = new THREE.Mesh(
      new THREE.RingGeometry(1.4, 2.0, 6).rotateX(-Math.PI / 2),
      jadeGlow,
    );
    centerCrest.position.y = 0.06;
    this.mapContentGroup.add(centerCrest);

    // Floating Celestial Crossed-Blade Sanctum Crest high overhead (clear of combat)
    this.addCenterReactor(13.2, 0xff3b5c, 0xffd62e, 0x24e5ff);
    const overheadRing = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.28, 8, 36), crimsonGlow);
    overheadRing.rotation.x = Math.PI / 2;
    overheadRing.position.set(0, 14.5, 0);
    this.mapContentGroup.add(overheadRing);
    this.animatedLandmarks.push({ obj: overheadRing, spinZ: -0.85, bobAmp: 0.35, baseY: 14.5 });

    // 4 Ornate Sparring Pillars flanking the Central Dueling Ring
    for (const sx of [-13.5, 13.5]) {
      for (const sz of [-13.5, 13.5]) {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 7.6, 8), sideMat);
        pillar.position.set(sx, 3.8, sz);
        pillar.castShadow = true;
        pillar.add(new THREE.Mesh(new THREE.CylinderGeometry(1.26, 1.48, 7.75, 8), outlineMat));
        this.mapContentGroup.add(pillar);

        const collar = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.48, 2.9), lacquerTrimMat);
        collar.position.set(sx, 7.5, sz);
        collar.add(new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.6, 3.05), outlineMat));
        this.mapContentGroup.add(collar);

        const band = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, 0.26, 8), jadeGlow);
        band.position.set(sx, 2.4, sz);
        this.mapContentGroup.add(band);

        this.solidCylinders.push({ x: sx, y: 0, z: sz, radius: 1.35, height: 7.6 });
      }
    }

    // Elevated East & West Dojo Shrine Side Platforms (height = 2.8) with North & South Ramps
    for (const sx of [-26, 26]) {
      this.addBoxDeck(sx, 0, 0, 6.4, 13.5, 2.8, sideMat, deckMat, lacquerTrimMat, crimsonGlow);
      // North & South walkable ramps onto the elevated side platforms
      this.addRamp(sx, -17.3, 0, 2.8, 7.6, 2.8, deckMat, goldMat);
      this.addRamp(sx, 17.3, Math.PI, 2.8, 7.6, 2.8, deckMat, goldMat);
      // Mid-edge flank jump pads launching onto the side platforms / across pit
      this.addBoostPad(sx > 0 ? 16.5 : -16.5, 0, 0, sideMat, jadeGlow, 17.0, sx > 0 ? 5.5 : -5.5, 0);
      // Decorative shrine lantern posts on platform outer edge
      this.addSolidWallBlock(sx + (sx > 0 ? 4.8 : -4.8), 0, Math.PI / 2, 3.4, 0.65, 1.5, sideMat, goldMat, jadeGlow, 2.8);
    }

    // Flanking North & South Shrine Balconies (x=±17, z=±34) keeping center south lobby vista unobstructed
    for (const sz of [-34.0, 34.0]) {
      for (const sx of [-17.0, 17.0]) {
        this.addBoxDeck(sx, sz, 0, 7.2, 4.0, 2.4, sideMat, deckMat, lacquerTrimMat, goldGlow);
        this.addRamp(sx, sz > 0 ? 26.8 : -26.8, sz > 0 ? 0 : Math.PI, 2.2, 6.4, 2.4, deckMat, lacquerTrimMat);
      }
      this.addBoostPad(0, sz, 0, sideMat, crimsonGlow, 17.2, 0, sz > 0 ? -9.5 : 9.5);
    }

    // 4 Corner Sanctum Jump Pads launching players into fast aerial sword flanks
    this.addBoostPad(-31, -29, 0, sideMat, crimsonGlow, 17.8, 6.5, 6.5);
    this.addBoostPad(31, -29, 0, sideMat, crimsonGlow, 17.8, -6.5, 6.5);
    this.addBoostPad(-31, 29, 0, sideMat, crimsonGlow, 17.8, 6.5, -6.5);
    this.addBoostPad(31, 29, 0, sideMat, crimsonGlow, 17.8, -6.5, -6.5);
  }

  // =========================================================
  // MAP 8: VERDANT BASIN (Large Open-Terrain Highland Valley)
  // =========================================================
  private buildVerdantBasin(): void {
    const tex = this.getTerrainTexture('verdant');
    this.addRectFloor(64, 54, tex, 0xffffff, 0x0b261b);
    this.addOuterTowers(0x1f452d, 0x4ade80, 0x39f076, 0x24e5ff);

    const grassDeckMat = new THREE.MeshToonMaterial({ map: tex, color: 0x7ef0a6 });
    const earthSideMat = new THREE.MeshToonMaterial({ color: 0x3d2e24 });
    const woodDeckMat = new THREE.MeshToonMaterial({ map: this.textures.coverWall, color: 0xd9a066 });
    const timberMat = new THREE.MeshToonMaterial({ color: 0x5c3a21 });
    const trimMat = new THREE.MeshToonMaterial({ color: 0x4ade80 });
    const windGlow = new THREE.MeshBasicMaterial({ color: 0x39f076 });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x24e5ff });
    const leafMat = new THREE.MeshToonMaterial({ color: 0x22c55e });
    const rockMat = new THREE.MeshToonMaterial({ color: 0x64748b });
    const outlineMat = getOutlineMaterial();

    // Central Elevated Meadow Plateau (h = 2.4) with wide north/south highland ramps
    this.addCircularDeck(0, 0, 10.5, 2.4, earthSideMat, grassDeckMat, trimMat);
    this.addRamp(0, -14.2, 0, 3.6, 8.2, 2.4, grassDeckMat, trimMat);
    this.addRamp(0, 14.2, Math.PI, 3.6, 8.2, 2.4, grassDeckMat, trimMat);
    this.addCenterReactor(12.2, 0x39f076, 0x24e5ff, 0xfef08a);

    // West & East Highland Terraces + Timber Ranger Compounds (x = +-36)
    for (const sx of [-36, 36]) {
      this.addBoxDeck(sx, 0, 0, 9.5, 11.0, 2.8, earthSideMat, woodDeckMat, trimMat, windGlow);
      this.addRamp(sx > 0 ? 22.8 : -22.8, 0, sx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 3.2, 8.0, 2.8, woodDeckMat, trimMat);
      this.addSolidWallBlock(sx + (sx > 0 ? -7.2 : 7.2), -5.0, Math.PI / 2, 2.8, 0.7, 1.8, timberMat, trimMat, windGlow, 2.8);
      this.addSolidWallBlock(sx + (sx > 0 ? -7.2 : 7.2), 5.0, Math.PI / 2, 2.8, 0.7, 1.8, timberMat, trimMat, windGlow, 2.8);
    }

    // North & South Ridge Overlooks
    for (const sz of [-34, 34]) {
      this.addBoxDeck(0, sz, 0, 14.0, 6.2, 2.2, earthSideMat, grassDeckMat, trimMat, cyanGlow);
      this.addRamp(-18.2, sz, -Math.PI * 0.5, 2.8, 8.4, 2.2, grassDeckMat, trimMat);
      this.addRamp(18.2, sz, Math.PI * 0.5, 2.8, 8.4, 2.2, grassDeckMat, trimMat);
    }

    // Scenic Low-Poly Forest Trees & Boulders with generous open sightlines
    const treeSpots: Array<[number, number]> = [
      [-21, -22], [21, -22], [-21, 22], [21, 22],
      [-48, -28], [48, -28], [-48, 28], [48, 28],
      [-16, -40], [16, -40], [-16, 40], [16, 40],
    ];
    for (const [tx, tz] of treeSpots) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.85, 5.2, 7), timberMat);
      trunk.position.set(tx, 2.6, tz);
      trunk.castShadow = true;
      trunk.add(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.94, 5.3, 7), outlineMat));
      this.mapContentGroup.add(trunk);

      const canopy = new THREE.Mesh(new THREE.ConeGeometry(3.1, 4.8, 7), leafMat);
      canopy.position.set(tx, 6.8, tz);
      canopy.add(new THREE.Mesh(new THREE.ConeGeometry(3.25, 4.95, 7), outlineMat));
      this.mapContentGroup.add(canopy);
      this.solidCylinders.push({ x: tx, y: 0, z: tz, radius: 0.9, height: 5.2 });
    }

    for (const [rx, rz] of [[-19, 0], [19, 0], [-42, -14], [42, 14]]) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 0), rockMat);
      rock.position.set(rx, 1.1, rz);
      rock.scale.set(1.3, 0.85, 1.1);
      rock.add(new THREE.Mesh(new THREE.DodecahedronGeometry(2.22, 0), outlineMat));
      this.mapContentGroup.add(rock);
      this.solidCylinders.push({ x: rx, y: 0, z: rz, radius: 2.1, height: 2.2 });
    }

    // 4 Highland Wind-Boost Vents
    this.addBoostPad(-24, -13, 0, earthSideMat, windGlow, 17.8, 6.0, 4.5);
    this.addBoostPad(24, -13, 0, earthSideMat, windGlow, 17.8, -6.0, 4.5);
    this.addBoostPad(-24, 13, 0, earthSideMat, windGlow, 17.8, 6.0, -4.5);
    this.addBoostPad(24, 13, 0, earthSideMat, windGlow, 17.8, -6.0, -4.5);
  }

  // =========================================================
  // MAP 9: SUNKEN DUNE (Large Open-Terrain Desert Canyon)
  // =========================================================
  private buildSunkenDune(): void {
    const tex = this.getTerrainTexture('dune');
    this.addRectFloor(64, 54, tex, 0xffffff, 0x3b1f0b);
    this.addOuterTowers(0x6b3a17, 0xffb703, 0xffb703, 0x24e5ff);

    const duneMat = new THREE.MeshToonMaterial({ map: tex, color: 0xf6c973 });
    const stoneMat = new THREE.MeshToonMaterial({ color: 0x92400e });
    const ruinMat = new THREE.MeshToonMaterial({ map: this.textures.coverWall, color: 0xfde68a });
    const trimMat = new THREE.MeshToonMaterial({ color: 0xffb703 });
    const oasisGlow = new THREE.MeshBasicMaterial({ color: 0x24e5ff });
    const sunGlow = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const outlineMat = getOutlineMaterial();

    // Central Sunken Oasis Ring + Ancient Shrine Pillars
    const oasisPool = new THREE.Mesh(
      new THREE.RingGeometry(4.5, 11.2, 36).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.65 }),
    );
    oasisPool.position.y = 0.05;
    this.mapContentGroup.add(oasisPool);
    this.addCircularDeck(0, 0, 5.2, 1.4, stoneMat, ruinMat, trimMat);
    this.addCenterReactor(11.8, 0xffb703, 0x24e5ff, 0xfef08a);

    // Sweeping Sandstone Dune Mesas (East/West & North/South)
    for (const sx of [-32, 32]) {
      this.addBoxDeck(sx, 0, 0, 10.5, 9.5, 2.6, stoneMat, duneMat, trimMat, sunGlow);
      this.addRamp(sx, -13.8, 0, 3.8, 8.8, 2.6, duneMat, trimMat);
      this.addRamp(sx, 13.8, Math.PI, 3.8, 8.8, 2.6, duneMat, trimMat);
      this.addSolidWallBlock(sx + (sx > 0 ? -7.8 : 7.8), 0, Math.PI / 2, 4.2, 0.8, 2.1, stoneMat, trimMat, oasisGlow, 2.6);
    }

    for (const sz of [-32, 32]) {
      this.addBoxDeck(0, sz, 0, 13.0, 6.0, 2.2, stoneMat, ruinMat, trimMat, oasisGlow);
      this.addRamp(0, sz > 0 ? 22.0 : -22.0, sz > 0 ? 0 : Math.PI, 3.6, 8.2, 2.2, ruinMat, trimMat);
    }

    // Ancient Desert Ruin Columns & Sandstone Boulders
    const pillarSpots: Array<[number, number]> = [
      [-15, -14], [15, -14], [-15, 14], [15, 14],
      [-48, -24], [48, -24], [-48, 24], [48, 24],
    ];
    for (const [px, pz] of pillarSpots) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.5, 8.2, 8), stoneMat);
      col.position.set(px, 4.1, pz);
      col.castShadow = true;
      col.add(new THREE.Mesh(new THREE.CylinderGeometry(1.26, 1.62, 8.35, 8), outlineMat));
      this.mapContentGroup.add(col);
      this.solidCylinders.push({ x: px, y: 0, z: pz, radius: 1.4, height: 8.2 });
    }

    // Ruin Compound Cover Walls in outer quadrants
    for (const sx of [-24, 24]) {
      for (const sz of [-34, 34]) {
        this.addSolidWallBlock(sx, sz, sx * sz > 0 ? 0.35 : -0.35, 4.5, 0.95, 2.4, stoneMat, trimMat, sunGlow);
      }
    }

    // 4 Thermal Sand-Geyser Boost Pads
    this.addBoostPad(-19, -22, 0, stoneMat, sunGlow, 18.2, 6.2, 6.2);
    this.addBoostPad(19, -22, 0, stoneMat, sunGlow, 18.2, -6.2, 6.2);
    this.addBoostPad(-19, 22, 0, stoneMat, sunGlow, 18.2, 6.2, -6.2);
    this.addBoostPad(19, 22, 0, stoneMat, sunGlow, 18.2, -6.2, -6.2);
  }

  // =========================================================
  // MAP 10: SHATTERED GLACIER (Large Open-Terrain Tundra)
  // =========================================================
  private buildShatteredGlacier(): void {
    const tex = this.getTerrainTexture('glacier');
    this.addRectFloor(64, 54, tex, 0xffffff, 0x0c2142);
    this.addOuterTowers(0x16385e, 0x5eead4, 0x5eead4, 0xe0f2fe);

    const iceDeckMat = new THREE.MeshToonMaterial({ map: tex, color: 0xbef0ff });
    const bunkerMat = new THREE.MeshToonMaterial({ map: this.textures.coverWall, color: 0xdbeafe });
    const darkSteelMat = new THREE.MeshToonMaterial({ color: 0x1e3a5f });
    const trimMat = new THREE.MeshToonMaterial({ color: 0x5eead4 });
    const frostGlow = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    const tealGlow = new THREE.MeshBasicMaterial({ color: 0x24e5ff });
    const glacierIceMat = new THREE.MeshToonMaterial({ color: 0x38bdf8, emissive: 0x0e7490, emissiveIntensity: 0.25 });
    const outlineMat = getOutlineMaterial();

    // Central Frozen Core Lake + Ice Overpass Ridge
    const iceRing = new THREE.Mesh(
      new THREE.RingGeometry(8.5, 11.8, 36).rotateX(-Math.PI / 2),
      tealGlow,
    );
    iceRing.position.y = 0.05;
    this.mapContentGroup.add(iceRing);
    this.addCenterReactor(12.6, 0x5eead4, 0x38bdf8, 0xe0f2fe);

    // 4 Fractured Glacier Plateaus / Cryo Research Bunkers
    const plateaus = [
      { x: -30, z: -20, rx: -18.5, ryaw: -Math.PI * 0.5 },
      { x: 30, z: -20, rx: 18.5, ryaw: Math.PI * 0.5 },
      { x: -30, z: 20, rx: -18.5, ryaw: -Math.PI * 0.5 },
      { x: 30, z: 20, rx: 18.5, ryaw: Math.PI * 0.5 },
    ];
    for (const p of plateaus) {
      this.addBoxDeck(p.x, p.z, 0, 8.2, 6.4, 3.0, darkSteelMat, bunkerMat, trimMat, tealGlow);
      this.addRamp(p.rx, p.z, p.ryaw, 2.8, 7.6, 3.0, iceDeckMat, trimMat);
      this.addSolidWallBlock(p.x + (p.x > 0 ? -5.8 : 5.8), p.z, Math.PI / 2, 3.4, 0.7, 1.7, darkSteelMat, trimMat, frostGlow, 3.0);
    }

    // North & South Glacial Ridges
    for (const sz of [-36, 36]) {
      this.addBoxDeck(0, sz, 0, 15.0, 5.4, 2.4, darkSteelMat, iceDeckMat, trimMat, frostGlow);
      this.addRamp(0, sz > 0 ? 27.0 : -27.0, sz > 0 ? 0 : Math.PI, 3.4, 7.8, 2.4, iceDeckMat, trimMat);
    }

    // Scenic Shattered Iceberg Spires across tundra
    const bergs: Array<[number, number, number]> = [
      [-14, 0, 1.15], [14, 0, 1.15],
      [-48, 0, 1.35], [48, 0, 1.35],
      [-16, -34, 1.0], [16, -34, 1.0],
      [-16, 34, 1.0], [16, 34, 1.0],
    ];
    for (const [bx, bz, sc] of bergs) {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(2.2 * sc, 9.2 * sc, 5), glacierIceMat);
      spire.position.set(bx, 4.4 * sc, bz);
      spire.add(new THREE.Mesh(new THREE.ConeGeometry(2.35 * sc, 9.4 * sc, 5), outlineMat));
      this.mapContentGroup.add(spire);
      this.solidCylinders.push({ x: bx, y: 0, z: bz, radius: 1.9 * sc, height: 8.0 * sc });
    }

    // 4 Cryo-Thruster Jump Pads
    this.addBoostPad(-22, 0, 0, darkSteelMat, tealGlow, 18.0, 8.0, 0);
    this.addBoostPad(22, 0, 0, darkSteelMat, tealGlow, 18.0, -8.0, 0);
    this.addBoostPad(0, -18, 0, darkSteelMat, frostGlow, 17.5, 0, 7.5);
    this.addBoostPad(0, 18, 0, darkSteelMat, frostGlow, 17.5, 0, -7.5);
  }

  // =========================================================
  // SHARED ARCHITECTURE BUILDERS
  // =========================================================
  private addOuterTowers(bodyColor: number, trimColor: number, c1: number, c2: number): void {
    const pylonMat = new THREE.MeshToonMaterial({ color: bodyColor });
    const trimMat = new THREE.MeshToonMaterial({ color: trimColor });
    const outlineMat = getOutlineMaterial();
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const dist = Math.max(this.boundsHalfX, this.boundsHalfZ) + 18;
      const tower = new THREE.Group();
      tower.position.set(Math.cos(ang) * dist, -4, Math.sin(ang) * dist);
      tower.lookAt(0, -4, 0);

      const body = new THREE.Mesh(new THREE.BoxGeometry(4.2, 18, 4.2), pylonMat);
      body.position.y = 9;
      body.add(new THREE.Mesh(new THREE.BoxGeometry(4.5, 18.3, 4.5), outlineMat));
      tower.add(body);

      const band = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.4, 4.6), trimMat);
      band.position.y = 14;
      tower.add(band);

      const cap = new THREE.Mesh(
        new THREE.OctahedronGeometry(2.2, 0),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? c1 : c2 }),
      );
      cap.position.y = 20.5;
      tower.add(cap);
      this.mapContentGroup.add(tower);
    }
  }

  private addCircularDeck(
    x: number,
    z: number,
    radius: number,
    height: number,
    sideMat: THREE.Material,
    deckMat: THREE.Material,
    trimMat: THREE.Material,
  ): void {
    this.decks.push({
      x,
      z,
      yaw: 0,
      halfW: radius,
      halfD: radius,
      height,
      isCircle: true,
      radius,
      cosNeg: 1,
      sinNeg: 0,
      cosPos: 1,
      sinPos: 0,
      minX: x - radius,
      maxX: x + radius,
      minZ: z - radius,
      maxZ: z + radius,
    });

    const centerDeck = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius + 0.5, height, 32), sideMat);
    centerDeck.position.set(x, height * 0.5, z);
    centerDeck.castShadow = true;
    centerDeck.receiveShadow = true;
    this.mapContentGroup.add(centerDeck);

    const centerTop = new THREE.Mesh(new THREE.CylinderGeometry(radius - 0.15, radius - 0.15, 0.16, 32), deckMat);
    centerTop.position.set(x, height - 0.04, z);
    centerTop.receiveShadow = true;
    this.mapContentGroup.add(centerTop);

    const centerRim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.18, 8, 48), trimMat);
    centerRim.rotation.x = Math.PI / 2;
    centerRim.position.set(x, height, z);
    this.mapContentGroup.add(centerRim);
  }

  private addBoxDeck(
    x: number,
    z: number,
    yaw: number,
    halfW: number,
    halfD: number,
    height: number,
    sideMat: THREE.Material,
    deckMat: THREE.Material,
    trimMat: THREE.Material,
    glowMat: THREE.Material,
  ): void {
    const outlineMat = getOutlineMaterial();
    const b = obbBounds(x, z, yaw, halfW, halfD);
    this.decks.push({ x, z, yaw, halfW, halfD, height, ...b });

    const deckGroup = new THREE.Group();
    deckGroup.position.set(x, 0, z);
    deckGroup.rotation.y = yaw;

    const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, height, halfD * 2), sideMat);
    baseMesh.position.y = height * 0.5;
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    baseMesh.add(new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.18, height + 0.14, halfD * 2 + 0.18), outlineMat));
    deckGroup.add(baseMesh);

    const topPlate = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 - 0.1, 0.16, halfD * 2 - 0.1), deckMat);
    topPlate.position.y = height - 0.04;
    topPlate.receiveShadow = true;
    deckGroup.add(topPlate);

    const strip = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.1, 0.22, halfD * 2 + 0.1), trimMat);
    strip.position.y = height - 0.12;
    deckGroup.add(strip);

    const glow = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.08, 0.16, halfD * 2 + 0.08), glowMat);
    glow.position.y = height * 0.45;
    deckGroup.add(glow);

    this.mapContentGroup.add(deckGroup);
  }

  private addSolidWallBlock(
    x: number,
    z: number,
    yaw: number,
    halfW: number,
    halfD: number,
    height: number,
    sideMat: THREE.Material,
    trimMat: THREE.Material,
    glowMat: THREE.Material,
    baseY = 0,
  ): void {
    const outlineMat = getOutlineMaterial();
    const b = obbBounds(x, z, yaw, halfW, halfD);
    this.solidBoxes.push({ x, y: baseY, z, yaw, halfW, halfD, height, ...b });

    const g = new THREE.Group();
    g.position.set(x, baseY, z);
    g.rotation.y = yaw;

    const wall = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, height, halfD * 2), sideMat);
    wall.position.y = height * 0.5;
    wall.castShadow = true;
    wall.receiveShadow = true;
    wall.add(new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.18, height + 0.16, halfD * 2 + 0.18), outlineMat));
    g.add(wall);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.24, 0.34, halfD * 2 + 0.24), trimMat);
    cap.position.y = height - 0.14;
    g.add(cap);

    const band = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.1, 0.22, halfD * 2 + 0.1), glowMat);
    band.position.y = height * 0.52;
    g.add(band);

    this.mapContentGroup.add(g);
  }

  private addSkyBridge(
    x: number,
    z: number,
    yaw: number,
    halfW: number,
    halfD: number,
    height: number,
    deckMat: THREE.Material,
    trimMat: THREE.Material,
    glowMat: THREE.Material,
  ): void {
    const outlineMat = getOutlineMaterial();
    const thickness = 0.45;
    const b = obbBounds(x, z, yaw, halfW, halfD);
    this.decks.push({ x, z, yaw, halfW, halfD, height, minY: height - thickness, ...b });

    const g = new THREE.Group();
    g.position.set(x, height - thickness * 0.5, z);
    g.rotation.y = yaw;

    const slab = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, thickness, halfD * 2), deckMat);
    slab.castShadow = true;
    slab.receiveShadow = true;
    slab.add(new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.14, thickness + 0.12, halfD * 2 + 0.14), outlineMat));
    g.add(slab);

    for (const sx of [-halfW + 0.12, halfW - 0.12]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.48, halfD * 2), trimMat);
      rail.position.set(sx, thickness * 0.5 + 0.2, 0);
      g.add(rail);
    }

    const underGlow = new THREE.Mesh(new THREE.BoxGeometry(halfW * 1.4, 0.1, halfD * 1.9), glowMat);
    underGlow.position.y = -thickness * 0.5 - 0.04;
    g.add(underGlow);

    this.mapContentGroup.add(g);
  }

  private addFloatingIsland(
    x: number,
    z: number,
    radius: number,
    height: number,
    sideMat: THREE.Material,
    deckMat: THREE.Material,
    trimMat: THREE.Material,
    glowMat: THREE.Material,
  ): void {
    const thickness = 1.05;
    this.decks.push({
      x,
      z,
      yaw: 0,
      halfW: radius,
      halfD: radius,
      height,
      minY: height - thickness,
      isCircle: true,
      radius,
      cosNeg: 1,
      sinNeg: 0,
      cosPos: 1,
      sinPos: 0,
      minX: x - radius,
      maxX: x + radius,
      minZ: z - radius,
      maxZ: z + radius,
    });

    const g = new THREE.Group();
    g.position.set(x, height, z);

    const topPlate = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.92, thickness, 24), sideMat);
    topPlate.position.y = -thickness * 0.5;
    topPlate.castShadow = true;
    topPlate.receiveShadow = true;
    g.add(topPlate);

    const floorDisk = new THREE.Mesh(new THREE.CylinderGeometry(radius - 0.12, radius - 0.12, 0.16, 24), deckMat);
    floorDisk.position.y = -0.04;
    floorDisk.receiveShadow = true;
    g.add(floorDisk);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.2, 8, 36), trimMat);
    rim.rotation.x = Math.PI / 2;
    g.add(rim);

    const thruster = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.45, radius * 0.2, 0.55, 16), glowMat);
    thruster.position.y = -thickness - 0.22;
    g.add(thruster);

    this.mapContentGroup.add(g);
  }

  private addCenterReactor(y: number, coreCol: number, ring1Col: number, ring2Col: number): void {
    const outlineMat = getOutlineMaterial();
    this.reactorCore = new THREE.Group();
    this.reactorCore.position.set(0, y, 0);
    const coreDiamond = new THREE.Mesh(new THREE.OctahedronGeometry(1.7, 0), new THREE.MeshBasicMaterial({ color: coreCol }));
    coreDiamond.add(new THREE.Mesh(new THREE.OctahedronGeometry(1.85, 0), outlineMat));
    this.reactorCore.add(coreDiamond);
    const coreRing1 = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.16, 8, 36), new THREE.MeshBasicMaterial({ color: ring1Col }));
    coreRing1.rotation.x = Math.PI / 3;
    this.reactorCore.add(coreRing1);
    const coreRing2 = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.14, 8, 36), new THREE.MeshBasicMaterial({ color: ring2Col }));
    coreRing2.rotation.y = Math.PI / 4;
    this.reactorCore.add(coreRing2);
    this.mapContentGroup.add(this.reactorCore);
  }

  private addBoostPad(
    x: number,
    z: number,
    y: number,
    sideMat: THREE.Material,
    ringMat: THREE.Material,
    launchVy = 17.5,
    boostVx = 0,
    boostVz = 0,
  ): void {
    const padGroup = new THREE.Group();
    padGroup.position.set(x, y + 0.08, z);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 2.1, 0.26, 20), sideMat);
    padGroup.add(base);

    const corePad = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, 0.16, 18), ringMat);
    corePad.position.y = 0.12;
    padGroup.add(corePad);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.18, 8, 24), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.2;
    padGroup.add(ring);

    const pulseMesh = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.1, 6, 20),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }),
    );
    pulseMesh.rotation.x = Math.PI / 2;
    pulseMesh.position.y = 0.35;
    padGroup.add(pulseMesh);

    this.mapContentGroup.add(padGroup);
    this.boostPads.push({
      x,
      y,
      z,
      radius: 2.05,
      launchVy,
      boostVx,
      boostVz,
      ringMesh: ring,
      pulseMesh,
    });
  }

  private addRamp(
    x: number,
    z: number,
    yaw: number,
    halfW: number,
    length: number,
    topY: number,
    deckMat: THREE.Material,
    trimMat: THREE.Material,
  ): void {
    const b = obbBounds(x, z, yaw, halfW, length * 0.5);
    this.ramps.push({ x, z, yaw, halfW, length, topY, ...b });
    const slopeLen = Math.hypot(length, topY);
    const pitch = Math.atan2(topY, length);

    const g = new THREE.Group();
    g.position.set(x, topY * 0.5, z);
    g.rotation.y = yaw;

    const plank = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 0.28, slopeLen), deckMat);
    plank.rotation.x = -pitch;
    plank.castShadow = true;
    plank.receiveShadow = true;
    g.add(plank);

    for (const sx of [-halfW + 0.12, halfW - 0.12]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.45, slopeLen), trimMat);
      rail.position.set(sx, 0.15, 0);
      rail.rotation.x = -pitch;
      g.add(rail);
    }

    this.mapContentGroup.add(g);
  }

  private buildKothHillMesh(): void {
    this.kothGroup = new THREE.Group();
    this.kothGroup.visible = false;

    const ringGeom = new THREE.RingGeometry(0.88, 1.0, 48);
    ringGeom.rotateX(-Math.PI / 2);
    this.kothRingMesh = new THREE.Mesh(
      ringGeom,
      new THREE.MeshBasicMaterial({ color: 0x39f076, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
    );
    this.kothRingMesh.position.y = 0.12;
    this.kothGroup.add(this.kothRingMesh);

    const beamGeom = new THREE.CylinderGeometry(1, 1, 14, 32, 1, true);
    this.kothBeamMesh = new THREE.Mesh(
      beamGeom,
      new THREE.MeshBasicMaterial({
        color: 0x39f076,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.kothBeamMesh.position.y = 7;
    this.kothGroup.add(this.kothBeamMesh);

    this.group.add(this.kothGroup);
  }

  setKothHill(active: boolean, x: number, y: number, z: number, radius: number, playerControlling: boolean): void {
    this.kothGroup.visible = active;
    if (!active) return;
    this.kothGroup.position.set(x, y, z);
    this.kothRingMesh.scale.set(radius, 1, radius);
    this.kothBeamMesh.scale.set(radius, 1, radius);
    const col = playerControlling ? 0x39f076 : 0xffd62e;
    (this.kothRingMesh.material as THREE.MeshBasicMaterial).color.setHex(col);
    (this.kothBeamMesh.material as THREE.MeshBasicMaterial).color.setHex(col);
  }

  private buildAscendPortalMesh(): void {
    this.ascendPortalGroup = new THREE.Group();
    this.ascendPortalGroup.position.set(0, 0.45, 0);
    this.ascendPortalGroup.visible = false;

    const outerGeom = new THREE.TorusGeometry(2.6, 0.18, 12, 42);
    outerGeom.rotateX(Math.PI / 2);
    this.ascendPortalOuterRing = new THREE.Mesh(
      outerGeom,
      new THREE.MeshBasicMaterial({ color: 0x24e5ff }),
    );
    this.ascendPortalOuterRing.position.y = 0.25;
    this.ascendPortalGroup.add(this.ascendPortalOuterRing);

    const innerGeom = new THREE.TorusGeometry(1.75, 0.14, 10, 36);
    this.ascendPortalInnerRing = new THREE.Mesh(
      innerGeom,
      new THREE.MeshBasicMaterial({ color: 0xffd62e }),
    );
    this.ascendPortalInnerRing.position.y = 2.0;
    this.ascendPortalGroup.add(this.ascendPortalInnerRing);

    this.ascendPortalCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.72, 1),
      new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.9 }),
    );
    this.ascendPortalCore.position.y = 2.0;
    this.ascendPortalGroup.add(this.ascendPortalCore);

    this.ascendPortalBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 2.35, 18, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x24e5ff,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.ascendPortalBeam.position.y = 9.0;
    this.ascendPortalGroup.add(this.ascendPortalBeam);

    this.group.add(this.ascendPortalGroup);
  }

  setAscendPortalActive(active: boolean, floor = this.currentTowerFloor): void {
    this.ascendPortalActive = active;
    this.ascendPortalGroup.visible = active;
    if (!active) return;
    const theme = getTowerFloorTheme(floor + 1);
    if (this.ascendPortalOuterRing) {
      (this.ascendPortalOuterRing.material as THREE.MeshBasicMaterial).color.setHex(theme.glow);
    }
    if (this.ascendPortalInnerRing) {
      (this.ascendPortalInnerRing.material as THREE.MeshBasicMaterial).color.setHex(theme.trim);
    }
    if (this.ascendPortalBeam) {
      (this.ascendPortalBeam.material as THREE.MeshBasicMaterial).color.setHex(theme.glow);
    }
    if (this.ascendPortalCore) {
      (this.ascendPortalCore.material as THREE.MeshBasicMaterial).color.setHex(theme.trim);
    }
  }

  private buildEnergyWall(): void {
    this.energyWallMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uOvertime: { value: 0 },
        uMapTheme: { value: 0 },
        uRadius: { value: 46.0 },
        uShrinking: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOvertime;
        uniform float uMapTheme;
        uniform float uRadius;
        uniform float uShrinking;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;

        const float TAU = 6.28318530718;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float noise2(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float amp = 0.5;
          for (int i = 0; i < 2; i++) {
            v += amp * noise2(p);
            p *= 2.05;
            amp *= 0.5;
          }
          return v;
        }

        float hexDist(vec2 p) {
          p = abs(p);
          return max(dot(p, normalize(vec2(1.0, 1.7320508))), p.x);
        }

        vec4 hexCoords(vec2 uv) {
          vec2 r = vec2(1.0, 1.7320508);
          vec2 h = r * 0.5;
          vec2 a = mod(uv, r) - h;
          vec2 b = mod(uv - h, r) - h;
          vec2 gv = dot(a, a) < dot(b, b) ? a : b;
          vec2 id = uv - gv;
          return vec4(gv.x, gv.y, 0.5 - hexDist(gv), hash21(id));
        }

        void main() {
          // Seamless circumference-scaled coordinates so pattern never stretches or tears when shrinking
          float hexCols = max(16.0, floor(uRadius * 1.45 + 0.5));
          float angle = vUv.x * TAU;
          float heightM = vUv.y * 32.0;

          float groundSeam = exp(-vUv.y * 28.0);
          float lowerGlow = exp(-vUv.y * 6.5);
          float topFade = 1.0 - smoothstep(0.62, 1.0, vUv.y);
          float bottomFade = smoothstep(0.0, 0.018, vUv.y);

          // Grazing-angle Fresnel boost for dramatic visibility from both inside & outside
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float ndv = abs(dot(normalize(vWorldNormal), viewDir));
          float fresnel = pow(1.0 - clamp(ndv, 0.0, 1.0), 2.1);

          float shrinkBoost = 1.0 + uShrinking * 0.6;
          vec2 stormCoord = vec2(cos(angle) * 2.4 + sin(angle) * 2.4, heightM * 0.22 - uTime * 0.85 * shrinkBoost);
          float stormFbm = fbm(stormCoord + vec2(uTime * 0.32, -uTime * 0.6));

          vec3 colPrimary = vec3(1.0, 0.14, 0.56);
          vec3 colSecondary = vec3(0.14, 0.92, 1.0);
          vec3 colAccent = vec3(1.0, 0.88, 0.32);

          float patternLine = 0.0;
          float patternPulse = 0.78;
          float energyRibbon = 0.0;
          float edgeStreak = 0.0;

          if (uMapTheme < 0.5) {
            // MAP 0 (CYBER): Neon Hexagonal Cyber-Matrix + Digital Scanlines + Electric Arcs
            vec4 hc = hexCoords(vec2(vUv.x * hexCols, heightM * 0.72 - uTime * 0.6 * shrinkBoost));
            patternLine = smoothstep(0.068, 0.012, hc.z);
            patternPulse = 0.62 + 0.38 * sin(hc.w * 24.0 + uTime * 4.4);
            energyRibbon = smoothstep(0.84, 0.995, sin(heightM * 2.4 - uTime * 4.8 * shrinkBoost));
            float arcWave = abs(sin(angle * 12.0 + sin(heightM * 0.9 - uTime * 5.2) * 2.4 + stormFbm * 4.0));
            edgeStreak = smoothstep(0.065, 0.0, arcWave);
          } else if (uMapTheme < 1.5) {
            // MAP 1 (MAGMA): Volcanic Molten Fissure Curtain + Rising Embers + Roaring Heat Waves
            colPrimary = vec3(0.95, 0.14, 0.02);
            colSecondary = vec3(1.0, 0.58, 0.06);
            colAccent = vec3(1.0, 0.96, 0.55);
            float lavaWarp = fbm(vec2(cos(angle) * 3.2, heightM * 0.26 - uTime * 1.35 * shrinkBoost));
            float crack = abs(fbm(vec2(sin(angle) * 5.0 + lavaWarp * 1.8, heightM * 0.42 - uTime * 1.65 * shrinkBoost)) - 0.5);
            patternLine = smoothstep(0.085, 0.012, crack);
            vec2 emberGrid = vec2(vUv.x * hexCols * 1.4, heightM * 1.3 - uTime * 3.8 * shrinkBoost);
            vec2 eId = floor(emberGrid);
            vec2 eUv = fract(emberGrid) - 0.5;
            float eRnd = hash21(eId);
            float spark = smoothstep(0.18, 0.02, length(eUv)) * step(0.76, eRnd);
            energyRibbon = smoothstep(0.45, 0.85, lavaWarp) * 0.85;
            edgeStreak = spark * 1.45;
            patternPulse = 0.75 + 0.35 * sin(heightM * 0.6 - uTime * 3.5 + lavaWarp * 5.0);
          } else if (uMapTheme < 2.5) {
            // MAP 2 (FROST): Faceted Diamond Ice-Shard Wall + Diagonal Blizzard Snow-Streaks
            colPrimary = vec3(0.08, 0.54, 1.0);
            colSecondary = vec3(0.58, 0.95, 1.0);
            colAccent = vec3(0.96, 1.0, 1.0);
            vec2 dUv = vec2(vUv.x * hexCols * 0.85, heightM * 0.55);
            vec2 dCell = abs(fract(dUv) - 0.5);
            float diamond = abs((dCell.x + dCell.y) - 0.5);
            patternLine = smoothstep(0.075, 0.012, diamond);
            float snowAng = angle * 18.0 + heightM * 1.8 - uTime * 7.2 * shrinkBoost;
            float blizzard = smoothstep(0.86, 0.995, sin(snowAng + stormFbm * 3.5));
            float aurora = 0.5 + 0.5 * sin(angle * 4.0 + heightM * 0.35 + uTime * 2.2);
            energyRibbon = blizzard * 0.95;
            edgeStreak = smoothstep(0.78, 0.98, aurora) * 0.55;
            patternPulse = 0.7 + 0.3 * sin(hash21(floor(dUv)) * 18.0 + uTime * 3.0);
          } else if (uMapTheme < 3.5) {
            // MAP 3 (SKYLINE): Tactical Holo-Laser Grid + Scrolling Warning Chevrons
            colPrimary = vec3(0.08, 0.78, 1.0);
            colSecondary = vec3(1.0, 0.82, 0.14);
            colAccent = vec3(1.0, 0.99, 0.85);
            float chevronCols = max(12.0, floor(uRadius * 0.9 + 0.5));
            float chevX = abs(fract(vUv.x * chevronCols) - 0.5) * 2.0;
            float chevY = fract(heightM * 0.28 + chevX * 0.45 - uTime * 0.95 * shrinkBoost);
            patternLine = smoothstep(0.14, 0.03, abs(chevY - 0.5)) * 0.92;
            float laserRail = smoothstep(0.93, 0.995, sin(heightM * 3.8));
            float vertRail = smoothstep(0.96, 0.998, cos(vUv.x * chevronCols * TAU));
            energyRibbon = laserRail * 0.95;
            edgeStreak = vertRail * 0.85;
            patternPulse = 0.78 + 0.22 * sin(uTime * 5.0 + chevX * 4.0);
          } else if (uMapTheme < 4.5) {
            // MAP 4 (VOID): Swirling Quantum Singularity Vortex + Helical Warp Rings + Rift Arcs
            colPrimary = vec3(0.48, 0.08, 0.96);
            colSecondary = vec3(0.12, 0.92, 1.0);
            colAccent = vec3(1.0, 0.42, 0.96);
            float spiral = sin(angle * 6.0 - heightM * 0.95 + uTime * 3.4 * shrinkBoost + stormFbm * 3.2);
            patternLine = smoothstep(0.82, 0.995, abs(spiral));
            float warpRing = smoothstep(0.88, 0.995, sin(heightM * 1.45 - uTime * 3.0 * shrinkBoost + cos(angle * 3.0) * 1.6));
            float rift = smoothstep(0.05, 0.0, abs(sin(angle * 9.0 + stormFbm * 6.5 - uTime * 2.5)));
            energyRibbon = warpRing * 0.95;
            edgeStreak = rift * 1.1;
            patternPulse = 0.65 + 0.35 * sin(angle * 3.0 + uTime * 4.2);
          } else if (uMapTheme < 5.5) {
            // MAP 5 (COLOSSEUM): Sacred Solar Citadel Fluted Light Columns + Rising Sun-Flare Coronas
            colPrimary = vec3(1.0, 0.42, 0.04);
            colSecondary = vec3(1.0, 0.86, 0.18);
            colAccent = vec3(1.0, 0.98, 0.86);
            float pillars = max(14.0, floor(uRadius * 1.1 + 0.5));
            float flute = pow(abs(cos(vUv.x * pillars * TAU * 0.5)), 6.0);
            patternLine = flute * 0.88;
            float sunBand = smoothstep(0.84, 0.995, sin(heightM * 1.6 - uTime * 2.8 * shrinkBoost + flute * 1.2));
            float corona = smoothstep(0.52, 0.86, fbm(vec2(cos(angle) * 4.2, heightM * 0.32 - uTime * 2.1 * shrinkBoost)));
            energyRibbon = sunBand * 0.9;
            edgeStreak = corona * 0.85;
            patternPulse = 0.76 + 0.24 * sin(vUv.x * pillars * TAU + uTime * 3.2);
          } else if (uMapTheme < 6.5) {
            // MAP 6 (SANCTUM): Crimson-Jade Dojo Runic Barrier + Vertical Lacquer Beams + Slash Arcs
            colPrimary = vec3(0.92, 0.14, 0.34);
            colSecondary = vec3(0.14, 0.9, 1.0);
            colAccent = vec3(1.0, 0.86, 0.24);
            float beams = max(12.0, floor(uRadius * 0.85 + 0.5));
            float beam = pow(abs(cos(vUv.x * beams * TAU * 0.5)), 8.0);
            float slashWave = smoothstep(0.08, 0.0, abs(sin(angle * 8.0 + heightM * 0.85 - uTime * 3.6 * shrinkBoost)));
            float runeBand = smoothstep(0.88, 0.995, sin(heightM * 1.8 - uTime * 3.2 * shrinkBoost));
            patternLine = max(beam * 0.82, slashWave * 0.9);
            energyRibbon = runeBand * 0.92;
            edgeStreak = slashWave * 0.95;
            patternPulse = 0.72 + 0.28 * sin(angle * 4.0 + uTime * 4.0);
          } else if (uMapTheme < 7.5) {
            // MAP 7 (VERDANT BASIN): Emerald Gale Canopy Shield + Rising Leaf-Wind Ribbons
            colPrimary = vec3(0.06, 0.62, 0.32);
            colSecondary = vec3(0.22, 0.94, 0.56);
            colAccent = vec3(0.82, 1.0, 0.65);
            float wave = sin(angle * 8.0 - heightM * 0.65 - uTime * 2.8 * shrinkBoost);
            patternLine = smoothstep(0.75, 0.98, abs(wave)) * 0.85;
            energyRibbon = smoothstep(0.86, 0.995, sin(heightM * 1.5 - uTime * 3.4 * shrinkBoost)) * 0.9;
            edgeStreak = smoothstep(0.5, 0.9, stormFbm) * 0.65;
            patternPulse = 0.78 + 0.22 * sin(angle * 5.0 + uTime * 3.0);
          } else if (uMapTheme < 8.5) {
            // MAP 8 (SUNKEN DUNE): Amber Sandstorm Wall + Swirling Desert Dust Waves
            colPrimary = vec3(0.85, 0.42, 0.04);
            colSecondary = vec3(1.0, 0.76, 0.14);
            colAccent = vec3(1.0, 0.96, 0.72);
            float sandWave = fbm(vec2(angle * 3.6 - uTime * 1.4 * shrinkBoost, heightM * 0.3));
            patternLine = smoothstep(0.45, 0.82, sandWave) * 0.88;
            energyRibbon = smoothstep(0.84, 0.99, sin(heightM * 1.9 + angle * 4.0 - uTime * 4.2 * shrinkBoost)) * 0.85;
            edgeStreak = smoothstep(0.06, 0.0, abs(fract(vUv.x * 16.0 - uTime * 0.6) - 0.5)) * 0.45;
            patternPulse = 0.76 + 0.24 * sin(uTime * 4.0 + sandWave * 4.0);
          } else {
            // MAP 9 (SHATTERED GLACIER): Aurora Teal & Blizzard Crystal Wall
            colPrimary = vec3(0.08, 0.56, 0.78);
            colSecondary = vec3(0.36, 0.95, 0.84);
            colAccent = vec3(0.92, 0.99, 1.0);
            vec2 gUv = vec2(vUv.x * hexCols * 0.9, heightM * 0.55);
            vec2 gCell = abs(fract(gUv) - 0.5);
            patternLine = smoothstep(0.08, 0.014, abs((gCell.x + gCell.y) - 0.5)) * 0.88;
            energyRibbon = smoothstep(0.82, 0.99, sin(angle * 6.0 + heightM * 1.2 - uTime * 5.0 * shrinkBoost)) * 0.9;
            edgeStreak = smoothstep(0.65, 0.96, stormFbm) * 0.65;
            patternPulse = 0.74 + 0.26 * sin(angle * 4.0 + uTime * 3.2);
          }

          if (uOvertime > 0.5) {
            colPrimary = mix(colPrimary, vec3(1.0, 0.16, 0.08), 0.6);
            colSecondary = mix(colSecondary, vec3(1.0, 0.78, 0.16), 0.5);
          } else if (uShrinking > 0.5) {
            float warnPulse = 0.5 + 0.5 * sin(uTime * 7.5);
            colPrimary = mix(colPrimary, vec3(1.0, 0.12, 0.36), 0.32 * warnPulse);
          }

          vec3 col = mix(colPrimary, colSecondary, clamp(stormFbm * 0.65 + energyRibbon * 0.55, 0.0, 1.0));
          col *= patternPulse;
          col += colAccent * (patternLine * 0.76 + energyRibbon * 0.62 + edgeStreak * 0.95);
          col += colSecondary * (fresnel * 0.58 + groundSeam * 1.5);

          // Crisp readability from both inside and outside without obscuring the arena
          float baseAlpha = 0.2 + stormFbm * 0.16 + lowerGlow * 0.24;
          float detailAlpha = patternLine * 0.48 + energyRibbon * 0.28 + edgeStreak * 0.42 + fresnel * 0.28 + groundSeam * 0.74;
          float alpha = (baseAlpha + detailAlpha) * topFade * (0.4 + 0.6 * bottomFade);
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
        }
      `,
    });

    const wallGeom = new THREE.CylinderGeometry(1, 1, 32, 64, 1, true);
    this.energyWallMesh = new THREE.Mesh(wallGeom, this.energyWallMat);
    this.energyWallMesh.position.y = 15.8;
    this.energyWallMesh.renderOrder = 12;
    this.group.add(this.energyWallMesh);

    const floorRingGeom = new THREE.RingGeometry(0.98, 1.02, 64);
    floorRingGeom.rotateX(-Math.PI / 2);
    this.floorRingMesh = new THREE.Mesh(
      floorRingGeom,
      new THREE.MeshBasicMaterial({ color: 0xff3b9a, side: THREE.DoubleSide, transparent: true, opacity: 0.92 }),
    );
    this.floorRingMesh.position.y = 0.08;
    this.floorRingMesh.renderOrder = 11;
    this.group.add(this.floorRingMesh);

    const nextGeom = new THREE.RingGeometry(0.988, 1.012, 48);
    nextGeom.rotateX(-Math.PI / 2);
    this.nextRingMesh = new THREE.Mesh(
      nextGeom,
      new THREE.MeshBasicMaterial({
        color: 0x24e5ff,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      }),
    );
    this.nextRingMesh.position.y = 0.07;
    this.nextRingMesh.renderOrder = 10;
    this.group.add(this.nextRingMesh);
  }

  spawnCoverLayout(mapId: MapId = this.currentMapId): void {
    for (const b of this.barriers) {
      this.mapContentGroup.remove(b.mesh);
    }
    this.barriers.length = 0;

    const placements: Array<{ x: number; y: number; z: number; yaw: number }> = [];

    if (mapId === 'cyber') {
      // Tactical Compound: East/West sniper roof covers + mid flanking lane barriers
      placements.push({ x: -27, y: 4.0, z: -2.0, yaw: 0 });
      placements.push({ x: 27, y: 4.0, z: 2.0, yaw: 0 });
      placements.push({ x: -18, y: 0, z: 12, yaw: 0.35 });
      placements.push({ x: 18, y: 0, z: -12, yaw: 0.35 });
      placements.push({ x: -25, y: 0, z: -22, yaw: 0 });
      placements.push({ x: 25, y: 0, z: 22, yaw: 0 });
      placements.push({ x: -37, y: 0, z: -18, yaw: Math.PI / 2 });
      placements.push({ x: 37, y: 0, z: 18, yaw: Math.PI / 2 });
      placements.push({ x: -14, y: 0, z: 25, yaw: -0.25 });
      placements.push({ x: 14, y: 0, z: -25, yaw: -0.25 });
      placements.push({ x: -34, y: 0, z: 28, yaw: 0 });
      placements.push({ x: 34, y: 0, z: -28, yaw: 0 });
    } else if (mapId === 'magma') {
      // Foundry District: Smelter deck edge cover + north/south lane barriers (clear of lava canals at z=±12.5)
      placements.push({ x: 0, y: 3.0, z: -3.6, yaw: 0 });
      placements.push({ x: 0, y: 3.0, z: 3.6, yaw: 0 });
      for (const sx of [-19, 19]) {
        placements.push({ x: sx, y: 0, z: 0, yaw: Math.PI / 2 });
        placements.push({ x: sx, y: 0, z: -21, yaw: 0 });
        if (Math.abs(sx) > 8) placements.push({ x: sx, y: 0, z: 21, yaw: 0 });
      }
      placements.push({ x: 0, y: 0, z: -24, yaw: 0 });
      placements.push({ x: -31, y: 0, z: -20, yaw: 0.3 });
      placements.push({ x: 31, y: 0, z: -20, yaw: -0.3 });
      placements.push({ x: -31, y: 0, z: 20, yaw: -0.3 });
      placements.push({ x: 31, y: 0, z: 20, yaw: 0.3 });
    } else if (mapId === 'frost') {
      // Glacier Fortress: Battlement deck cover + trench lane barriers (keeping south spawn clear)
      placements.push({ x: -20, y: 2.8, z: -2.2, yaw: 0 });
      placements.push({ x: 20, y: 2.8, z: 2.2, yaw: 0 });
      for (const sx of [-14, 14]) {
        placements.push({ x: sx, y: 0, z: -15, yaw: 0 });
        placements.push({ x: sx, y: 0, z: 15, yaw: 0 });
      }
      for (const sx of [-35, 35]) {
        placements.push({ x: sx, y: 0, z: -12, yaw: Math.PI / 2 });
        placements.push({ x: sx, y: 0, z: 12, yaw: Math.PI / 2 });
      }
      placements.push({ x: -16, y: 0, z: -33, yaw: 0 });
      placements.push({ x: 16, y: 0, z: -33, yaw: 0 });
      placements.push({ x: -16, y: 0, z: 33, yaw: 0 });
      placements.push({ x: 16, y: 0, z: 33, yaw: 0 });
    } else if (mapId === 'skyline') {
      // Skybridge Spire: Deck parapets + ground diagonal lane cover
      placements.push({ x: 0, y: 6.4, z: -5.4, yaw: 0 });
      placements.push({ x: 0, y: 6.4, z: 5.4, yaw: 0 });
      placements.push({ x: -28, y: 3.6, z: 0, yaw: Math.PI / 2 });
      placements.push({ x: 28, y: 3.6, z: 0, yaw: Math.PI / 2 });
      placements.push({ x: 0, y: 3.6, z: -28, yaw: 0 });
      for (const sx of [-16, 16]) {
        for (const sz of [-16, 16]) {
          placements.push({ x: sx, y: 0, z: sz, yaw: sx * sz > 0 ? Math.PI * 0.25 : -Math.PI * 0.25 });
        }
      }
      placements.push({ x: -38, y: 0, z: -18, yaw: Math.PI / 2 });
      placements.push({ x: 38, y: 0, z: 18, yaw: Math.PI / 2 });
    } else if (mapId === 'void') {
      // Reactor Facility: Central singularity deck cover + lab & chamber barriers
      placements.push({ x: 0, y: 3.0, z: -5.2, yaw: 0 });
      placements.push({ x: 0, y: 3.0, z: 5.2, yaw: 0 });
      for (const sx of [-11, 11]) {
        placements.push({ x: sx, y: 0, z: -11, yaw: sx > 0 ? -Math.PI * 0.25 : Math.PI * 0.25 });
        placements.push({ x: sx, y: 0, z: 11, yaw: sx > 0 ? Math.PI * 0.25 : -Math.PI * 0.25 });
      }
      for (const sx of [-32, 32]) {
        placements.push({ x: sx, y: 0, z: -9, yaw: Math.PI / 2 });
        placements.push({ x: sx, y: 0, z: 9, yaw: Math.PI / 2 });
      }
      placements.push({ x: -29, y: 2.6, z: -25, yaw: 0 });
      placements.push({ x: 29, y: 2.6, z: -25, yaw: 0 });
    } else if (mapId === 'sanctum') {
      // Blade Sanctum: Shrine platform parapets & outer dueling courtyard breakable screens
      for (const sx of [-22, 22]) {
        placements.push({ x: sx, y: 2.8, z: -5.2, yaw: Math.PI / 2 });
        placements.push({ x: sx, y: 2.8, z: 5.2, yaw: Math.PI / 2 });
      }
      for (const sx of [-20, 20]) {
        placements.push({ x: sx, y: 0, z: -23, yaw: sx > 0 ? -0.35 : 0.35 });
        placements.push({ x: sx, y: 0, z: 23, yaw: sx > 0 ? 0.35 : -0.35 });
      }
      placements.push({ x: -37, y: 0, z: -10, yaw: Math.PI / 2 });
      placements.push({ x: 37, y: 0, z: 10, yaw: Math.PI / 2 });
    } else if (mapId === 'verdant') {
      // Verdant Basin: Open highland field cover across meadow approaches & outposts
      placements.push({ x: 0, y: 2.4, z: -6.5, yaw: 0 });
      placements.push({ x: 0, y: 2.4, z: 6.5, yaw: 0 });
      for (const sx of [-24, 24]) {
        placements.push({ x: sx, y: 0, z: -10, yaw: Math.PI / 2 });
        placements.push({ x: sx, y: 0, z: 10, yaw: Math.PI / 2 });
      }
      for (const sx of [-14, 14]) {
        placements.push({ x: sx, y: 0, z: -24, yaw: 0.35 });
        placements.push({ x: sx, y: 0, z: 24, yaw: -0.35 });
      }
      placements.push({ x: -46, y: 0, z: -18, yaw: Math.PI / 2 });
      placements.push({ x: 46, y: 0, z: 18, yaw: Math.PI / 2 });
    } else if (mapId === 'dune') {
      // Sunken Dune: Sandstone ruin barricades & dune crest cover
      placements.push({ x: -12, y: 0, z: -4, yaw: Math.PI / 2 });
      placements.push({ x: 12, y: 0, z: 4, yaw: Math.PI / 2 });
      for (const sx of [-32, 32]) {
        placements.push({ x: sx, y: 2.6, z: -6.5, yaw: 0 });
        placements.push({ x: sx, y: 2.6, z: 6.5, yaw: 0 });
      }
      for (const sz of [-18, 18]) {
        placements.push({ x: -20, y: 0, z: sz, yaw: 0.35 });
        placements.push({ x: 20, y: 0, z: sz, yaw: -0.35 });
      }
      placements.push({ x: -46, y: 0, z: 0, yaw: Math.PI / 2 });
      placements.push({ x: 46, y: 0, z: 0, yaw: Math.PI / 2 });
    } else if (mapId === 'glacier') {
      // Shattered Glacier: Cryo bunker edge cover & open tundra ice shields
      for (const sx of [-30, 30]) {
        for (const sz of [-20, 20]) {
          placements.push({ x: sx, y: 3.0, z: sz + (sz > 0 ? -4.8 : 4.8), yaw: 0 });
        }
      }
      for (const sx of [-16, 16]) {
        placements.push({ x: sx, y: 0, z: -14, yaw: 0.4 });
        placements.push({ x: sx, y: 0, z: 14, yaw: -0.4 });
      }
      placements.push({ x: 0, y: 0, z: -20, yaw: 0 });
      placements.push({ x: 0, y: 0, z: 20, yaw: 0 });
    } else {
      // Solar Citadel: Amphitheater terrace cover + duel pit flanks
      placements.push({ x: -9, y: 2.0, z: -20.5, yaw: 0 });
      placements.push({ x: 9, y: 2.0, z: -20.5, yaw: 0 });
      placements.push({ x: -9, y: 2.0, z: 20.5, yaw: 0 });
      placements.push({ x: 9, y: 2.0, z: 20.5, yaw: 0 });
      for (const sx of [-15, 15]) {
        placements.push({ x: sx, y: 0, z: -7, yaw: sx > 0 ? -0.45 : 0.45 });
        placements.push({ x: sx, y: 0, z: 7, yaw: sx > 0 ? 0.45 : -0.45 });
      }
      placements.push({ x: -37, y: 0, z: -14, yaw: Math.PI / 2 });
      placements.push({ x: 37, y: 0, z: 14, yaw: Math.PI / 2 });
    }

    const themeWallTint =
      mapId === 'magma'
        ? 0xffb380
        : mapId === 'frost'
          ? 0xd9f7ff
          : mapId === 'skyline'
            ? 0xfff3b0
            : mapId === 'void'
              ? 0xd8b4fe
              : mapId === 'sanctum'
                ? 0xffcad4
                : mapId === 'verdant'
                  ? 0xbbf7d0
                  : mapId === 'dune'
                    ? 0xfde68a
                    : mapId === 'glacier'
                      ? 0xcffafe
                      : 0xffffff;
    const themeGlow =
      mapId === 'magma'
        ? 0xff6b1a
        : mapId === 'frost'
          ? 0x7df3ff
          : mapId === 'skyline'
            ? 0xffd62e
            : mapId === 'void'
              ? 0xd946ef
              : mapId === 'sanctum'
                ? 0xff3b5c
                : mapId === 'verdant'
                  ? 0x39f076
                  : mapId === 'dune'
                    ? 0xffb703
                    : mapId === 'glacier'
                      ? 0x5eead4
                      : 0x24e5ff;
    const themeTrim =
      mapId === 'magma'
        ? 0xffb703
        : mapId === 'frost'
          ? 0xffffff
          : mapId === 'skyline'
            ? 0x24e5ff
            : mapId === 'void'
              ? 0x24e5ff
              : mapId === 'sanctum'
                ? 0xffd62e
                : mapId === 'verdant'
                  ? 0x4ade80
                  : mapId === 'dune'
                    ? 0xffb703
                    : mapId === 'glacier'
                      ? 0x5eead4
                      : 0xffd62e;

    placements.forEach((p, idx) => {
      const model = this.coverTemplate.clone(true);
      const mats = applyCelStyle(model, {
        outlineThickness: 0.032,
        palette: {
          Mat_CoverWall: { map: this.textures.coverWall, color: themeWallTint, emissive: 0x10284d, emissiveIntensity: 0.22 },
          Mat_CoverTrim: { color: themeTrim },
          Mat_CoverDark: { color: 0x1d2742 },
          Mat_CoverGlow: { color: themeGlow, emissive: themeGlow, emissiveIntensity: 1.2 },
        },
      });

      const holder = new THREE.Group();
      holder.position.set(p.x, p.y, p.z);
      holder.rotation.y = p.yaw;
      holder.add(model);

      const crackGroup = new THREE.Group();
      crackGroup.visible = false;
      for (const sz of [-0.42, 0.42]) {
        const line1 = new THREE.Mesh(sharedCrackLine1Geom, sharedCrackMat);
        line1.position.set(-0.35, 0.85, sz);
        line1.rotation.z = 0.48;
        crackGroup.add(line1);

        const line2 = new THREE.Mesh(sharedCrackLine2Geom, sharedCrackMat);
        line2.position.set(0.38, 0.72, sz);
        line2.rotation.z = -0.58;
        crackGroup.add(line2);
      }
      holder.add(crackGroup);

      this.mapContentGroup.add(holder);
      const b = obbBounds(p.x, p.z, p.yaw, 1.88, 0.56);
      this.barriers.push({
        id: idx,
        x: p.x,
        y: p.y,
        z: p.z,
        yaw: p.yaw,
        halfW: 1.88,
        halfD: 0.56,
        height: 1.68,
        hp: 105,
        maxHp: 105,
        alive: true,
        hitFlash: 0,
        mesh: holder,
        wallMat: mats.get('Mat_CoverWall') ?? null,
        glowMat: mats.get('Mat_CoverGlow') ?? null,
        crackGroup,
        ...b,
      });
    });
  }

  resetBarriers(): void {
    const themeWallTint =
      this.currentMapId === 'magma'
        ? 0xffb380
        : this.currentMapId === 'frost'
          ? 0xd9f7ff
          : this.currentMapId === 'skyline'
            ? 0xfff3b0
            : this.currentMapId === 'void'
              ? 0xd8b4fe
              : this.currentMapId === 'sanctum'
                ? 0xffcad4
                : this.currentMapId === 'verdant'
                  ? 0xbbf7d0
                  : this.currentMapId === 'dune'
                    ? 0xfde68a
                    : this.currentMapId === 'glacier'
                      ? 0xcffafe
                      : 0xffffff;
    const themeGlow =
      this.currentMapId === 'magma'
        ? 0xff6b1a
        : this.currentMapId === 'frost'
          ? 0x7df3ff
          : this.currentMapId === 'skyline'
            ? 0xffd62e
            : this.currentMapId === 'void'
              ? 0xd946ef
              : this.currentMapId === 'sanctum'
                ? 0xff3b5c
                : this.currentMapId === 'verdant'
                  ? 0x39f076
                  : this.currentMapId === 'dune'
                    ? 0xffb703
                    : this.currentMapId === 'glacier'
                      ? 0x5eead4
                      : 0x24e5ff;

    for (const b of this.barriers) {
      b.hp = b.maxHp;
      b.alive = true;
      b.hitFlash = 0;
      b.mesh.visible = true;
      b.mesh.scale.set(1, 1, 1);
      b.crackGroup.visible = false;
      if (b.wallMat) {
        b.wallMat.color.setHex(themeWallTint);
        b.wallMat.emissive.setHex(0x10284d);
        b.wallMat.emissiveIntensity = 0.22;
      }
      if (b.glowMat) {
        b.glowMat.color.setHex(themeGlow);
        b.glowMat.emissive.setHex(themeGlow);
      }
    }
  }

  setLobbyPedestal(visible: boolean, mapId: MapId = this.currentMapId, x = 0, z = 36): void {
    this.lobbyPedestalGroup.visible = visible;
    if (!visible) return;
    this.lobbyPedestalGroup.clear();
    this.lobbyPedestalGroup.position.set(x, 0.02, z);

    const accent =
      mapId === 'magma'
        ? 0xff6b1a
        : mapId === 'frost'
          ? 0x7df3ff
          : mapId === 'skyline'
            ? 0xffd62e
            : mapId === 'void'
              ? 0xd946ef
              : mapId === 'colosseum'
                ? 0xffb703
                : mapId === 'sanctum'
                  ? 0xff3b5c
                  : mapId === 'verdant'
                    ? 0x39f076
                    : mapId === 'dune'
                      ? 0xffb703
                      : mapId === 'glacier'
                        ? 0x5eead4
                        : 0x24e5ff;

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 2.05, 0.22, 32),
      new THREE.MeshToonMaterial({ color: 0x161f3b }),
    );
    base.position.y = -0.09;
    this.lobbyPedestalGroup.add(base);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(1.85, 0.06, 8, 36),
      new THREE.MeshBasicMaterial({ color: accent }),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.03;
    this.lobbyPedestalGroup.add(rim);

    const holoHalo = new THREE.Mesh(
      new THREE.TorusGeometry(2.35, 0.04, 8, 40),
      new THREE.MeshBasicMaterial({ color: 0xffd62e, transparent: true, opacity: 0.72 }),
    );
    holoHalo.rotation.x = Math.PI / 2;
    holoHalo.position.y = 0.06;
    holoHalo.userData.spinZ = 1.1;
    this.lobbyPedestalGroup.add(holoHalo);

    for (const sx of [-2.4, 2.4]) {
      const pylon = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 3.2, 0.28),
        new THREE.MeshToonMaterial({ color: 0x1e2c52 }),
      );
      pylon.position.set(sx, 1.5, -1.6);
      this.lobbyPedestalGroup.add(pylon);

      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 2.6, 0.32),
        new THREE.MeshBasicMaterial({ color: accent }),
      );
      strip.position.set(sx, 1.5, -1.6);
      this.lobbyPedestalGroup.add(strip);
    }

    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(2.55, 0.1, 8, 24, Math.PI),
      new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.78 }),
    );
    arch.position.set(0, 2.9, -1.6);
    this.lobbyPedestalGroup.add(arch);
  }

  update(
    dt: number,
    zoneRadius: number,
    zoneCenterX: number,
    zoneCenterZ: number,
    nextZoneRadius: number,
    nextCenterX: number,
    nextCenterZ: number,
    overtime = false,
    shrinking = false,
  ): void {
    this.energyWallMat.uniforms.uTime.value += dt;
    this.energyWallMat.uniforms.uOvertime.value = overtime ? 1.0 : 0.0;
    this.energyWallMat.uniforms.uRadius.value = Math.max(4.0, zoneRadius);
    this.energyWallMat.uniforms.uShrinking.value = shrinking ? 1.0 : 0.0;

    this.energyWallMesh.visible = zoneRadius > 0.1;
    this.energyWallMesh.position.set(zoneCenterX, 15.8, zoneCenterZ);
    this.energyWallMesh.scale.set(zoneRadius, 1, zoneRadius);

    this.floorRingMesh.visible = zoneRadius > 0.1;
    this.floorRingMesh.position.set(zoneCenterX, 0.08, zoneCenterZ);
    this.floorRingMesh.scale.set(zoneRadius, 1, zoneRadius);

    this.nextRingMesh.position.set(nextCenterX, 0.06, nextCenterZ);
    this.nextRingMesh.scale.set(nextZoneRadius, 1, nextZoneRadius);
    this.nextRingMesh.visible =
      zoneRadius > 0.1 &&
      (Math.abs(zoneRadius - nextZoneRadius) > 0.5 ||
        Math.hypot(zoneCenterX - nextCenterX, zoneCenterZ - nextCenterZ) > 0.5);

    if (this.reactorCore) {
      this.reactorCore.rotation.y += dt * 0.9;
      this.reactorCore.children[1].rotation.z += dt * 1.4;
      this.reactorCore.children[2].rotation.x += dt * 1.1;
    }

    const t = this.energyWallMat.uniforms.uTime.value;
    for (const lm of this.animatedLandmarks) {
      if (lm.spinX) lm.obj.rotation.x += lm.spinX * dt;
      if (lm.spinY) lm.obj.rotation.y += lm.spinY * dt;
      if (lm.spinZ) lm.obj.rotation.z += lm.spinZ * dt;
      if (lm.bobAmp && lm.baseY !== undefined) {
        lm.obj.position.y = lm.baseY + Math.sin(t * 2.2) * lm.bobAmp;
      }
    }

    if (this.lobbyPedestalGroup.visible) {
      for (const ch of this.lobbyPedestalGroup.children) {
        if (ch.userData.spinZ) ch.rotation.z += ch.userData.spinZ * dt;
      }
    }

    for (const pad of this.boostPads) {
      pad.ringMesh.scale.setScalar(1 + Math.sin(t * 5) * 0.08);
      const lift = (t * 1.4) % 1;
      pad.pulseMesh.position.y = 0.28 + lift * 1.25;
      pad.pulseMesh.scale.setScalar(1 - lift * 0.35);
      (pad.pulseMesh.material as THREE.MeshBasicMaterial).opacity = (1 - lift) * 0.78;
    }

    for (const tp of this.teleporters) {
      tp.ringMesh.rotation.z += dt * 3.2;
      tp.ringMesh.position.y = 0.45 + Math.sin(t * 4.5) * 0.25;
    }

    if (this.ascendPortalActive && this.ascendPortalGroup.visible) {
      if (this.ascendPortalOuterRing) {
        this.ascendPortalOuterRing.rotation.z += dt * 1.9;
        this.ascendPortalOuterRing.scale.setScalar(1 + Math.sin(t * 4.2) * 0.08);
      }
      if (this.ascendPortalInnerRing) {
        this.ascendPortalInnerRing.rotation.y += dt * 2.6;
        this.ascendPortalInnerRing.rotation.x = Math.sin(t * 1.8) * 0.24;
        this.ascendPortalInnerRing.position.y = 2.0 + Math.sin(t * 3.4) * 0.25;
      }
      if (this.ascendPortalCore) {
        this.ascendPortalCore.rotation.y -= dt * 3.4;
        this.ascendPortalCore.rotation.x += dt * 2.1;
        this.ascendPortalCore.position.y = 2.0 + Math.sin(t * 3.4) * 0.25;
        this.ascendPortalCore.scale.setScalar(1 + Math.sin(t * 6.0) * 0.14);
      }
      if (this.ascendPortalBeam) {
        (this.ascendPortalBeam.material as THREE.MeshBasicMaterial).opacity = 0.24 + Math.sin(t * 5.0) * 0.08;
      }
    }

    for (const b of this.barriers) {
      if (!b.alive) continue;
      if (b.hitFlash > 0) {
        b.hitFlash = Math.max(0, b.hitFlash - dt);
        const s = 1 + Math.sin(b.hitFlash * 45) * 0.03;
        b.mesh.scale.set(s, 1 / s, s);
        if (b.wallMat) {
          b.wallMat.emissive.setHex(b.hitFlash > 0 ? 0xffe46b : 0x10284d);
          b.wallMat.emissiveIntensity = b.hitFlash > 0 ? 0.72 : 0.22;
        }
      } else if (b.mesh.scale.x !== 1) {
        b.mesh.scale.set(1, 1, 1);
      }
    }
  }

  damageBarrier(b: CoverBarrier, amount: number): boolean {
    if (!b.alive) return false;
    b.hp -= amount;
    b.hitFlash = 0.16;
    const ratio = b.hp / b.maxHp;
    if (ratio < 0.65) {
      b.crackGroup.visible = true;
      if (b.wallMat) {
        b.wallMat.color.setHex(ratio < 0.35 ? 0xff9369 : 0xffe19c);
      }
      if (b.glowMat) {
        b.glowMat.color.setHex(ratio < 0.35 ? 0xff3b9a : 0xffd62e);
        b.glowMat.emissive.setHex(ratio < 0.35 ? 0xff3b9a : 0xffd62e);
      }
    }
    if (b.hp <= 0) {
      b.hp = 0;
      b.alive = false;
      b.mesh.visible = false;
      return true;
    }
    return false;
  }

  private getRampSurfaceAt(r: WalkableRamp, x: number, z: number): { inside: boolean; y: number } {
    if (x < r.minX - 0.4 || x > r.maxX + 0.4 || z < r.minZ - 0.4 || z > r.maxZ + 0.4) {
      return { inside: false, y: 0 };
    }
    const dx = x - r.x;
    const dz = z - r.z;
    const lx = dx * r.cosNeg - dz * r.sinNeg;
    const lz = dx * r.sinNeg + dz * r.cosNeg;
    if (Math.abs(lx) <= r.halfW + 0.15 && Math.abs(lz) <= r.length * 0.5 + 0.35) {
      const t = Math.max(0, Math.min(1, (lz + r.length * 0.5) / r.length));
      return { inside: true, y: t * r.topY };
    }
    return { inside: false, y: 0 };
  }

  private isOnWalkableRampTransition(x: number, y: number, z: number): boolean {
    for (const r of this.ramps) {
      if (x < r.minX - 1.05 || x > r.maxX + 1.05 || z < r.minZ - 1.05 || z > r.maxZ + 1.05) continue;
      const dx = x - r.x;
      const dz = z - r.z;
      const lx = dx * r.cosNeg - dz * r.sinNeg;
      const lz = dx * r.sinNeg + dz * r.cosNeg;
      if (Math.abs(lx) <= r.halfW - 0.05 && lz >= -r.length * 0.5 - 0.5 && lz <= r.length * 0.5 + 1.0) {
        const t = Math.max(0, Math.min(1, (lz + r.length * 0.5) / r.length));
        const ry = t * r.topY;
        if (y >= ry - 0.72) return true;
      }
    }
    return false;
  }

  /**
   * Returns floor/platform/ramp surface height at (x, z) reachable from currentY.
   */
  getGroundHeight(x: number, z: number, currentY = 10): number {
    let bestY = 0;

    for (const d of this.decks) {
      if (currentY < d.height - 0.85 || d.height <= bestY) continue;
      if (x < d.minX - 0.15 || x > d.maxX + 0.15 || z < d.minZ - 0.15 || z > d.maxZ + 0.15) continue;
      if (d.isCircle && d.radius !== undefined) {
        const dx = x - d.x;
        const dz = z - d.z;
        if (dx * dx + dz * dz <= d.radius * d.radius) {
          bestY = d.height;
        }
      } else {
        const dx = x - d.x;
        const dz = z - d.z;
        const lx = dx * d.cosNeg - dz * d.sinNeg;
        const lz = dx * d.sinNeg + dz * d.cosNeg;
        if (Math.abs(lx) <= d.halfW + 0.1 && Math.abs(lz) <= d.halfD + 0.1) {
          bestY = d.height;
        }
      }
    }

    for (const r of this.ramps) {
      if (r.topY <= bestY) continue;
      const res = this.getRampSurfaceAt(r, x, z);
      if (res.inside && currentY >= res.y - 0.85) {
        bestY = Math.max(bestY, res.y);
      }
    }

    return bestY;
  }

  private resolveCircleVsOBBCached(
    pos: { x: number; z: number },
    radius: number,
    bx: number,
    bz: number,
    halfW: number,
    halfD: number,
    cosNeg: number,
    sinNeg: number,
    cosPos: number,
    sinPos: number,
  ): void {
    const dx = pos.x - bx;
    const dz = pos.z - bz;
    const lx = dx * cosNeg - dz * sinNeg;
    const lz = dx * sinNeg + dz * cosNeg;

    const cx = Math.max(-halfW, Math.min(halfW, lx));
    const cz = Math.max(-halfD, Math.min(halfD, lz));
    const rx = lx - cx;
    const rz = lz - cz;
    const distSq = rx * rx + rz * rz;

    if (distSq < radius * radius) {
      let pushLx = 0;
      let pushLz = 0;
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const overlap = radius - dist;
        pushLx = (rx / dist) * overlap;
        pushLz = (rz / dist) * overlap;
      } else {
        const ox = halfW + radius - Math.abs(lx);
        const oz = halfD + radius - Math.abs(lz);
        if (ox < oz) pushLx = lx >= 0 ? ox : -ox;
        else pushLz = lz >= 0 ? oz : -oz;
      }
      pos.x += pushLx * cosPos - pushLz * sinPos;
      pos.z += pushLx * sinPos + pushLz * cosPos;
    }
  }

  resolveCircleCollisions(pos: { x: number; y?: number; z: number }, radius: number): void {
    const py = pos.y ?? 0;
    const safeRadius = radius + 0.03;

    for (let pass = 0; pass < 2; pass++) {
      // 1. Solid map walls & gate pillars
      for (const sb of this.solidBoxes) {
        if (py >= sb.y + sb.height - 0.1 || py + 1.85 <= sb.y) continue;
        if (pos.x + safeRadius < sb.minX || pos.x - safeRadius > sb.maxX || pos.z + safeRadius < sb.minZ || pos.z - safeRadius > sb.maxZ) continue;
        this.resolveCircleVsOBBCached(pos, safeRadius, sb.x, sb.z, sb.halfW, sb.halfD, sb.cosNeg, sb.sinNeg, sb.cosPos, sb.sinPos);
      }

      // 2. Solid map cylinder pillars & obelisks
      for (const sc of this.solidCylinders) {
        if (py >= sc.y + sc.height - 0.1 || py + 1.85 <= sc.y) continue;
        const dx = pos.x - sc.x;
        const dz = pos.z - sc.z;
        const minD = sc.radius + safeRadius;
        const distSq = dx * dx + dz * dz;
        if (distSq < minD * minD) {
          if (distSq > 1e-10) {
            const dist = Math.sqrt(distSq);
            pos.x = sc.x + (dx / dist) * minD;
            pos.z = sc.z + (dz / dist) * minD;
          } else {
            pos.x = sc.x + minD;
          }
        }
      }

      // 3. Elevated deck vertical walls (only bypass when walking along ramp or walking underneath a skybridge/floating island)
      const onRampTransition = this.isOnWalkableRampTransition(pos.x, py, pos.z);
      if (!onRampTransition) {
        for (const d of this.decks) {
          if (py >= d.height - 0.45) continue;
          if (d.minY !== undefined && py + 1.85 <= d.minY) continue;
          if (pos.x + safeRadius < d.minX || pos.x - safeRadius > d.maxX || pos.z + safeRadius < d.minZ || pos.z - safeRadius > d.maxZ) continue;
          if (d.isCircle && d.radius !== undefined) {
            const dx = pos.x - d.x;
            const dz = pos.z - d.z;
            const minD = d.radius + safeRadius;
            const distSq = dx * dx + dz * dz;
            if (distSq < minD * minD) {
              if (distSq > 1e-10) {
                const dist = Math.sqrt(distSq);
                pos.x = d.x + (dx / dist) * minD;
                pos.z = d.z + (dz / dist) * minD;
              } else {
                pos.z = d.z + minD;
              }
            }
          } else {
            this.resolveCircleVsOBBCached(pos, safeRadius, d.x, d.z, d.halfW, d.halfD, d.cosNeg, d.sinNeg, d.cosPos, d.sinPos);
          }
        }
      }

      // 4. Ramp side/back walls: prevent walking through the side or underside of any ramp!
      for (const r of this.ramps) {
        if (pos.x + safeRadius < r.minX || pos.x - safeRadius > r.maxX || pos.z + safeRadius < r.minZ || pos.z - safeRadius > r.maxZ) continue;
        const dx = pos.x - r.x;
        const dz = pos.z - r.z;
        const lx = dx * r.cosNeg - dz * r.sinNeg;
        const lz = dx * r.sinNeg + dz * r.cosNeg;
        if (Math.abs(lx) <= r.halfW + safeRadius && Math.abs(lz) <= r.length * 0.5 + safeRadius) {
          const t = Math.max(0, Math.min(1, (lz + r.length * 0.5) / r.length));
          const ry = t * r.topY;
          if (py < ry - 0.65) {
            this.resolveCircleVsOBBCached(pos, safeRadius, r.x, r.z, r.halfW, r.length * 0.5, r.cosNeg, r.sinNeg, r.cosPos, r.sinPos);
          }
        }
      }

      // 5. Active destructible cover barriers
      for (const b of this.barriers) {
        if (!b.alive) continue;
        if (py > b.y + b.height - 0.1 || py + 1.85 < b.y) continue;
        if (pos.x + safeRadius < b.minX || pos.x - safeRadius > b.maxX || pos.z + safeRadius < b.minZ || pos.z - safeRadius > b.maxZ) continue;
        this.resolveCircleVsOBBCached(pos, safeRadius, b.x, b.z, b.halfW, b.halfD, b.cosNeg, b.sinNeg, b.cosPos, b.sinPos);
      }

      // 6. Arena rectangular outer boundary walls (players cannot escape the map!)
      const maxX = this.boundsHalfX - safeRadius;
      const maxZ = this.boundsHalfZ - safeRadius;
      if (pos.x > maxX) pos.x = maxX;
      else if (pos.x < -maxX) pos.x = -maxX;
      if (pos.z > maxZ) pos.z = maxZ;
      else if (pos.z < -maxZ) pos.z = -maxZ;
    }
  }

  isBlockedAt(x: number, y: number, z: number, radius = 0.7): boolean {
    if (Math.abs(x) > this.boundsHalfX - radius || Math.abs(z) > this.boundsHalfZ - radius) return true;
    for (const sb of this.solidBoxes) {
      if (y >= sb.y + sb.height - 0.1 || y + 1.8 <= sb.y) continue;
      if (x + radius < sb.minX || x - radius > sb.maxX || z + radius < sb.minZ || z - radius > sb.maxZ) continue;
      const dx = x - sb.x;
      const dz = z - sb.z;
      const lx = dx * sb.cosNeg - dz * sb.sinNeg;
      const lz = dx * sb.sinNeg + dz * sb.cosNeg;
      if (Math.abs(lx) <= sb.halfW + radius && Math.abs(lz) <= sb.halfD + radius) return true;
    }
    for (const sc of this.solidCylinders) {
      if (y >= sc.y + sc.height - 0.1 || y + 1.8 <= sc.y) continue;
      const dx = x - sc.x;
      const dz = z - sc.z;
      const r = sc.radius + radius;
      if (dx * dx + dz * dz <= r * r) return true;
    }
    for (const b of this.barriers) {
      if (!b.alive) continue;
      if (y > b.y + b.height - 0.1 || y + 1.8 < b.y) continue;
      if (x + radius < b.minX || x - radius > b.maxX || z + radius < b.minZ || z - radius > b.maxZ) continue;
      const dx = x - b.x;
      const dz = z - b.z;
      const lx = dx * b.cosNeg - dz * b.sinNeg;
      const lz = dx * b.sinNeg + dz * b.cosNeg;
      if (Math.abs(lx) <= b.halfW + radius && Math.abs(lz) <= b.halfD + radius) return true;
    }
    if (!this.isOnWalkableRampTransition(x, y, z)) {
      for (const d of this.decks) {
        if (y >= d.height - 0.48) continue;
        if (d.minY !== undefined && y + 1.85 <= d.minY) continue;
        if (x + radius < d.minX || x - radius > d.maxX || z + radius < d.minZ || z - radius > d.maxZ) continue;
        if (d.isCircle && d.radius !== undefined) {
          const dx = x - d.x;
          const dz = z - d.z;
          const r = d.radius + radius;
          if (dx * dx + dz * dz <= r * r) return true;
        } else {
          const dx = x - d.x;
          const dz = z - d.z;
          const lx = dx * d.cosNeg - dz * d.sinNeg;
          const lz = dx * d.sinNeg + dz * d.cosNeg;
          if (Math.abs(lx) <= d.halfW + radius && Math.abs(lz) <= d.halfD + radius) return true;
        }
      }
    }
    return false;
  }

  hitBarrierAtPoint(x: number, y: number, z: number, radius: number): CoverBarrier | null {
    for (const b of this.barriers) {
      if (!b.alive) continue;
      if (y < b.y - radius || y > b.y + b.height + radius) continue;
      if (x + radius < b.minX || x - radius > b.maxX || z + radius < b.minZ || z - radius > b.maxZ) continue;
      const dx = x - b.x;
      const dz = z - b.z;
      const lx = dx * b.cosNeg - dz * b.sinNeg;
      const lz = dx * b.sinNeg + dz * b.cosNeg;
      if (Math.abs(lx) <= b.halfW + radius && Math.abs(lz) <= b.halfD + radius) {
        return b;
      }
    }
    return null;
  }

  hitSolidDeckAtPoint(x: number, y: number, z: number): boolean {
    if (y < 0) return true;
    if (Math.abs(x) >= this.boundsHalfX || Math.abs(z) >= this.boundsHalfZ) {
      const wallH = this.enclosedWallMode ? 9.5 : 3.4;
      if (y <= wallH) return true;
    }
    for (const sb of this.solidBoxes) {
      if (y < sb.y || y > sb.y + sb.height) continue;
      if (x < sb.minX || x > sb.maxX || z < sb.minZ || z > sb.maxZ) continue;
      const dx = x - sb.x;
      const dz = z - sb.z;
      const lx = dx * sb.cosNeg - dz * sb.sinNeg;
      const lz = dx * sb.sinNeg + dz * sb.cosNeg;
      if (Math.abs(lx) <= sb.halfW && Math.abs(lz) <= sb.halfD) return true;
    }
    for (const sc of this.solidCylinders) {
      if (y < sc.y || y > sc.y + sc.height) continue;
      const dx = x - sc.x;
      const dz = z - sc.z;
      if (dx * dx + dz * dz <= sc.radius * sc.radius) return true;
    }
    for (const d of this.decks) {
      if (y > d.height) continue;
      if (d.minY !== undefined && y < d.minY) continue;
      if (x < d.minX || x > d.maxX || z < d.minZ || z > d.maxZ) continue;
      if (d.isCircle && d.radius !== undefined) {
        const dx = x - d.x;
        const dz = z - d.z;
        if (dx * dx + dz * dz <= d.radius * d.radius) return true;
      } else {
        const dx = x - d.x;
        const dz = z - d.z;
        const lx = dx * d.cosNeg - dz * d.sinNeg;
        const lz = dx * d.sinNeg + dz * d.cosNeg;
        if (Math.abs(lx) <= d.halfW && Math.abs(lz) <= d.halfD) return true;
      }
    }
    return false;
  }

  getHazardDpsAt(x: number, y: number, z: number): number {
    if (y > 0.35) return 0; // Safe when standing on bridge or jumping over lava!
    let dps = 0;
    for (const hz of this.hazards) {
      if (hz.halfW !== undefined && hz.halfD !== undefined) {
        if (Math.abs(x - hz.x) <= hz.halfW && Math.abs(z - hz.z) <= hz.halfD) {
          dps = Math.max(dps, hz.dps);
        }
      } else {
        const dist = Math.hypot(x - hz.x, z - hz.z);
        if (dist >= hz.innerRadius && dist <= hz.outerRadius) {
          dps = Math.max(dps, hz.dps);
        }
      }
    }
    return dps;
  }

  hasLineOfSight(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number): boolean {
    if (y1 < 0 || y2 < 0) return false;
    const sMinX = x1 < x2 ? x1 : x2;
    const sMaxX = x1 > x2 ? x1 : x2;
    const sMinY = y1 < y2 ? y1 : y2;
    const sMaxY = y1 > y2 ? y1 : y2;
    const sMinZ = z1 < z2 ? z1 : z2;
    const sMaxZ = z1 > z2 ? z1 : z2;

    if (sMaxX >= this.boundsHalfX || sMinX <= -this.boundsHalfX || sMaxZ >= this.boundsHalfZ || sMinZ <= -this.boundsHalfZ) {
      const wallH = this.enclosedWallMode ? 9.5 : 3.4;
      if (sMinY <= wallH) return false;
    }

    const pad = 0.25;
    for (const b of this.barriers) {
      if (!b.alive) continue;
      if (sMaxY < b.y - pad || sMinY > b.y + b.height + pad) continue;
      if (sMaxX < b.minX - pad || sMinX > b.maxX + pad || sMaxZ < b.minZ - pad || sMinZ > b.maxZ + pad) continue;
      if (
        segmentIntersectsOBB(
          x1,
          y1,
          z1,
          x2,
          y2,
          z2,
          b.x,
          b.y - pad,
          b.y + b.height + pad,
          b.z,
          b.halfW + pad,
          b.halfD + pad,
          b.cosNeg,
          b.sinNeg,
        )
      ) {
        return false;
      }
    }

    for (const sb of this.solidBoxes) {
      if (sMaxY < sb.y || sMinY > sb.y + sb.height) continue;
      if (sMaxX < sb.minX || sMinX > sb.maxX || sMaxZ < sb.minZ || sMinZ > sb.maxZ) continue;
      if (
        segmentIntersectsOBB(
          x1,
          y1,
          z1,
          x2,
          y2,
          z2,
          sb.x,
          sb.y,
          sb.y + sb.height,
          sb.z,
          sb.halfW,
          sb.halfD,
          sb.cosNeg,
          sb.sinNeg,
        )
      ) {
        return false;
      }
    }

    for (const sc of this.solidCylinders) {
      if (sMaxY < sc.y || sMinY > sc.y + sc.height) continue;
      if (sMaxX < sc.x - sc.radius || sMinX > sc.x + sc.radius || sMaxZ < sc.z - sc.radius || sMinZ > sc.z + sc.radius) continue;
      if (segmentIntersectsCylinder(x1, y1, z1, x2, y2, z2, sc.x, sc.y, sc.y + sc.height, sc.z, sc.radius)) {
        return false;
      }
    }

    for (const d of this.decks) {
      const dMinY = d.minY ?? 0;
      if (sMaxY < dMinY || sMinY > d.height) continue;
      if (sMaxX < d.minX || sMinX > d.maxX || sMaxZ < d.minZ || sMinZ > d.maxZ) continue;
      if (d.isCircle && d.radius !== undefined) {
        if (segmentIntersectsCylinder(x1, y1, z1, x2, y2, z2, d.x, dMinY, d.height, d.z, d.radius)) {
          return false;
        }
      } else {
        if (
          segmentIntersectsOBB(
            x1,
            y1,
            z1,
            x2,
            y2,
            z2,
            d.x,
            dMinY,
            d.height,
            d.z,
            d.halfW,
            d.halfD,
            d.cosNeg,
            d.sinNeg,
          )
        ) {
          return false;
        }
      }
    }

    return true;
  }
}

function segmentIntersectsOBB(
  x1: number,
  y1: number,
  z1: number,
  x2: number,
  y2: number,
  z2: number,
  ox: number,
  oyMin: number,
  oyMax: number,
  oz: number,
  halfW: number,
  halfD: number,
  cosNeg: number,
  sinNeg: number,
): boolean {
  const dx1 = x1 - ox;
  const dz1 = z1 - oz;
  const lx1 = dx1 * cosNeg - dz1 * sinNeg;
  const lz1 = dx1 * sinNeg + dz1 * cosNeg;

  const dx2 = x2 - ox;
  const dz2 = z2 - oz;
  const lx2 = dx2 * cosNeg - dz2 * sinNeg;
  const lz2 = dx2 * sinNeg + dz2 * cosNeg;

  let tMin = 0;
  let tMax = 1;

  const dxl = lx2 - lx1;
  if (Math.abs(dxl) < 1e-8) {
    if (lx1 < -halfW || lx1 > halfW) return false;
  } else {
    const inv = 1 / dxl;
    let t0 = (-halfW - lx1) * inv;
    let t1 = (halfW - lx1) * inv;
    if (t0 > t1) {
      const tmp = t0;
      t0 = t1;
      t1 = tmp;
    }
    if (t0 > tMin) tMin = t0;
    if (t1 < tMax) tMax = t1;
    if (tMin > tMax) return false;
  }

  const dy = y2 - y1;
  if (Math.abs(dy) < 1e-8) {
    if (y1 < oyMin || y1 > oyMax) return false;
  } else {
    const inv = 1 / dy;
    let t0 = (oyMin - y1) * inv;
    let t1 = (oyMax - y1) * inv;
    if (t0 > t1) {
      const tmp = t0;
      t0 = t1;
      t1 = tmp;
    }
    if (t0 > tMin) tMin = t0;
    if (t1 < tMax) tMax = t1;
    if (tMin > tMax) return false;
  }

  const dzl = lz2 - lz1;
  if (Math.abs(dzl) < 1e-8) {
    if (lz1 < -halfD || lz1 > halfD) return false;
  } else {
    const inv = 1 / dzl;
    let t0 = (-halfD - lz1) * inv;
    let t1 = (halfD - lz1) * inv;
    if (t0 > t1) {
      const tmp = t0;
      t0 = t1;
      t1 = tmp;
    }
    if (t0 > tMin) tMin = t0;
    if (t1 < tMax) tMax = t1;
    if (tMin > tMax) return false;
  }

  return true;
}

function segmentIntersectsCylinder(
  x1: number,
  y1: number,
  z1: number,
  x2: number,
  y2: number,
  z2: number,
  cx: number,
  cyMin: number,
  cyMax: number,
  cz: number,
  radius: number,
): boolean {
  let tMin = 0;
  let tMax = 1;
  const dy = y2 - y1;
  if (Math.abs(dy) < 1e-8) {
    if (y1 < cyMin || y1 > cyMax) return false;
  } else {
    const inv = 1 / dy;
    let t0 = (cyMin - y1) * inv;
    let t1 = (cyMax - y1) * inv;
    if (t0 > t1) {
      const tmp = t0;
      t0 = t1;
      t1 = tmp;
    }
    if (t0 > tMin) tMin = t0;
    if (t1 < tMax) tMax = t1;
    if (tMin > tMax) return false;
  }

  const ox = x1 - cx;
  const oz = z1 - cz;
  const dx = x2 - x1;
  const dz = z2 - z1;
  const a = dx * dx + dz * dz;
  const rSq = radius * radius;
  if (a < 1e-8) {
    return ox * ox + oz * oz <= rSq;
  }
  const b = 2 * (ox * dx + oz * dz);
  const c = ox * ox + oz * oz - rSq;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return false;
  const sqrtD = Math.sqrt(disc);
  const inv2a = 0.5 / a;
  const tc0 = (-b - sqrtD) * inv2a;
  const tc1 = (-b + sqrtD) * inv2a;
  return Math.max(tMin, tc0) <= Math.min(tMax, tc1);
}
