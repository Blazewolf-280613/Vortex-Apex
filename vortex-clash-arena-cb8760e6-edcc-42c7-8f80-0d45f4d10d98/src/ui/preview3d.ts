import * as THREE from 'three';
import {
  getEffectiveWeaponSkinForWeapon,
  getEvoGunLevel,
  getEvoSkinLevel,
  getPetById,
  getPetSkinById,
  getSkinById,
  getTrailById,
} from '../data/catalog';
import {
  type FighterRig,
  type PetCompanion,
  type WeaponInspectState,
  animateFxGroupChildren,
  animatePet,
  applyCustomizationToRig,
  applyRigWeaponInspectPose,
  createFighterRig,
  createPetCompanion,
  createWeaponInspectState,
  stepWeaponInspect,
  updatePetColors,
} from '../game/entities';
import { getToonGradientMap } from '../game/toon';
import type {
  AccessoryId,
  PetArchetype,
  PetDef,
  PetSkinDef,
  PlayerCustomization,
  SaveData,
  SkinDef,
  TrailDef,
  WeaponEnchantmentId,
  WeaponId,
  WeaponSkinDef,
} from '../types';

export interface PreviewOverrides {
  skin?: SkinDef;
  weaponSkin?: WeaponSkinDef;
  weaponId?: WeaponId;
  weaponEnchant?: WeaponEnchantmentId;
  charmId?: string;
  evoGunLevel?: number;
  evoSkinLevel?: number;
  accessory?: AccessoryId;
  pet?: PetDef;
  petSkin?: PetSkinDef;
  trail?: TrailDef;
  customization?: Partial<PlayerCustomization>;
  showTrailRing?: boolean;
}

export class CharacterPreview3D {
  private container: HTMLDivElement;
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  private fighterTemplate: THREE.Group | null = null;
  private petTemplates: Record<PetArchetype, THREE.Group> | THREE.Group | null = null;
  private fighterRig: FighterRig | null = null;
  private petComp: PetCompanion | null = null;
  private podiumMesh: THREE.Mesh;
  private trailRingMesh: THREE.Mesh;
  private trailRingMat: THREE.MeshBasicMaterial;

  private yaw = 0.28;
  private autoSpin = false;
  private showPet = true;
  private weaponFocus = false;
  private dragging = false;
  private lastX = 0;
  private rafId = 0;
  private lastTime = 0;
  private mountedHost: HTMLElement | null = null;
  private resizeObserver: ResizeObserver | null = null;

  private inspectState: WeaponInspectState = createWeaponInspectState();
  private inspectWasActive = false;
  private lastWeaponId: WeaponId | null = null;
  private onInspectChange?: (active: boolean) => void;
  private viewW = 260;
  private viewH = 260;
  private lastCamInspectW = -1;
  private fakeOwner = {
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vz: 0,
    yaw: 0,
    alive: true,
  };

  constructor() {
    this.container = document.createElement('div');
    this.container.className = 'preview3d-shell';

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'preview3d-canvas';
    this.container.appendChild(this.canvas);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 40);
    this.camera.position.set(0, 1.48, 3.85);
    this.camera.lookAt(0, 0.98, 0);

    const hemi = new THREE.HemisphereLight(0xdff4ff, 0x263259, 1.55);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff5dc, 2.2);
    key.position.set(3, 5, 4);
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0x24e5ff, 1.15);
    rim.position.set(-4, 3, -3);
    this.scene.add(rim);

    // Stylish cel-shaded podium disc
    const podiumMat = new THREE.MeshToonMaterial({
      color: 0x1e2c52,
      gradientMap: getToonGradientMap(),
    });
    this.podiumMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.18, 0.16, 24), podiumMat);
    this.podiumMesh.position.set(0, -0.08, 0);
    this.scene.add(this.podiumMesh);

    const rimRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.08, 0.035, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0x24e5ff }),
    );
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.set(0, 0.01, 0);
    this.scene.add(rimRing);

    this.trailRingMat = new THREE.MeshBasicMaterial({
      color: 0x24e5ff,
      transparent: true,
      opacity: 0.78,
    });
    this.trailRingMesh = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.06, 8, 28), this.trailRingMat);
    this.trailRingMesh.rotation.x = Math.PI / 2;
    this.trailRingMesh.position.set(0, 0.25, 0);
    this.trailRingMesh.visible = false;
    this.scene.add(this.trailRingMesh);

    this.bindPointerDrag();
  }

  private bindPointerDrag(): void {
    this.canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.dragging = true;
      this.lastX = e.clientX;
      this.canvas.setPointerCapture(e.pointerId);
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastX;
      this.lastX = e.clientX;
      this.yaw += dx * 0.016;
    });
    const endDrag = () => {
      this.dragging = false;
    };
    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);
  }

  private resolvePetTemplate(archetype: PetArchetype): THREE.Group {
    const t = this.petTemplates!;
    if (t instanceof THREE.Group) return t;
    return t[archetype] ?? t.beast;
  }

  setTemplates(
    fighterTemplate: THREE.Group | null,
    petTemplates: Record<PetArchetype, THREE.Group> | THREE.Group | null,
  ): void {
    if (!fighterTemplate || !petTemplates) return;
    if (this.fighterTemplate === fighterTemplate && this.petTemplates === petTemplates) return;
    this.fighterTemplate = fighterTemplate;
    this.petTemplates = petTemplates;

    if (this.fighterRig) this.scene.remove(this.fighterRig.root);
    if (this.petComp) this.scene.remove(this.petComp.group);

    this.fighterRig = createFighterRig(fighterTemplate, {
      primary: 0x2288ff,
      secondary: 0xf4f8ff,
      accent: 0xffcc1e,
      visor: 0x24f0ff,
    });
    this.fighterRig.root.position.set(0, 0, 0);
    this.scene.add(this.fighterRig.root);

    const starterPet = getPetById('spark_pup');
    this.petComp = createPetCompanion(this.resolvePetTemplate(starterPet.archetype), starterPet);
    this.petComp.x = -0.92;
    this.petComp.y = 1.15;
    this.petComp.z = -0.35;
    this.scene.add(this.petComp.group);
  }

  updateFromSave(save: SaveData, weaponId: WeaponId, overrides?: PreviewOverrides): void {
    if (!this.fighterRig || !this.petComp || !this.petTemplates) return;

    const skin = overrides?.skin ?? getSkinById(save.equippedSkin);
    const wId = overrides?.weaponId ?? weaponId;
    if (this.lastWeaponId !== null && this.lastWeaponId !== wId) {
      this.cancelWeaponInspect(true);
    }
    this.lastWeaponId = wId;

    const weaponSkin = overrides?.weaponSkin ?? getEffectiveWeaponSkinForWeapon(save.equippedWeaponSkin, wId);
    const pet = overrides?.pet ?? getPetById(save.equippedPet);
    const petVariant = save.petVariants?.[pet.id] ?? 'Normal';
    const petSkin = overrides?.petSkin ?? getPetSkinById(save.equippedPetSkin || 'classic');
    const trail = overrides?.trail ?? getTrailById(save.equippedTrail);
    const evoGunLv = overrides?.evoGunLevel ?? getEvoGunLevel(save, wId);
    const evoSkinLv = overrides?.evoSkinLevel ?? getEvoSkinLevel(save, skin.id);

    if (this.petComp.archetype !== pet.archetype) {
      const oldX = this.petComp.x;
      const oldY = this.petComp.y;
      const oldZ = this.petComp.z;
      this.scene.remove(this.petComp.group);
      this.petComp = createPetCompanion(this.resolvePetTemplate(pet.archetype), pet, petVariant, petSkin);
      this.petComp.x = oldX;
      this.petComp.y = oldY;
      this.petComp.z = oldZ;
      this.scene.add(this.petComp.group);
    }

    const custom: PlayerCustomization = {
      ...save.customization,
      ...(overrides?.customization ?? {}),
      topColor: overrides?.skin ? overrides.skin.primary : (overrides?.customization?.topColor ?? save.customization.topColor),
      accentColor: overrides?.skin ? overrides.skin.accent : (overrides?.customization?.accentColor ?? save.customization.accentColor),
      accessory: overrides?.accessory ?? overrides?.customization?.accessory ?? save.customization.accessory,
    };

    applyCustomizationToRig(
      this.fighterRig,
      custom,
      skin,
      wId,
      weaponSkin,
      overrides?.weaponEnchant ?? save.equippedWeaponEnchant ?? 'none',
      evoGunLv,
      evoSkinLv,
      true,
      undefined,
      overrides?.charmId ?? save.equippedCharm ?? 'none',
    );
    this.weaponFocus = Boolean(overrides?.weaponId || overrides?.weaponSkin || overrides?.charmId);
    if (this.weaponFocus && !this.dragging && !this.autoSpin && !this.inspectState.active) {
      this.yaw = -0.36;
    }
    this.resize();
    updatePetColors(this.petComp, pet, petVariant, petSkin);
    this.petComp.group.visible = this.showPet;

    if (overrides?.showTrailRing || overrides?.trail) {
      this.trailRingMesh.visible = true;
      this.trailRingMat.color.setHex(trail.color);
    } else {
      this.trailRingMesh.visible = false;
    }
  }

  setOnInspectChange(cb?: (active: boolean) => void): void {
    this.onInspectChange = cb;
  }

  triggerWeaponInspect(): boolean {
    if (this.inspectState.active) {
      this.inspectState.active = false;
    } else {
      this.inspectState.active = true;
      this.inspectState.elapsed = 0;
    }
    if (this.inspectWasActive !== this.inspectState.active) {
      this.inspectWasActive = this.inspectState.active;
      this.onInspectChange?.(this.inspectState.active);
    }
    return this.inspectState.active;
  }

  cancelWeaponInspect(immediate = false): void {
    this.inspectState.active = false;
    if (immediate) {
      this.inspectState.elapsed = 0;
      this.inspectState.weight = 0;
      if (this.fighterRig) {
        applyRigWeaponInspectPose(this.fighterRig, this.inspectState, 0, 0.016);
      }
      this.updateCameraFraming();
    }
    if (this.inspectWasActive !== this.inspectState.active) {
      this.inspectWasActive = this.inspectState.active;
      this.onInspectChange?.(false);
    }
  }

  isInspecting(): boolean {
    return this.inspectState.active;
  }

  toggleAutoSpin(): boolean {
    this.autoSpin = !this.autoSpin;
    return this.autoSpin;
  }

  isAutoSpin(): boolean {
    return this.autoSpin;
  }

  togglePet(): boolean {
    this.showPet = !this.showPet;
    if (this.petComp) this.petComp.group.visible = this.showPet;
    return this.showPet;
  }

  isPetVisible(): boolean {
    return this.showPet;
  }

  mount(host: HTMLElement): void {
    if (this.mountedHost !== host) {
      host.innerHTML = '';
      host.appendChild(this.container);
      this.mountedHost = host;
    }
    this.resizeObserver?.disconnect();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(host);
    this.resize();
    this.startLoop();
  }

  unmount(): void {
    this.cancelWeaponInspect(true);
    this.stopLoop();
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    if (this.container.parentElement) {
      this.container.parentElement.removeChild(this.container);
    }
    this.mountedHost = null;
  }

  private updateCameraFraming(force = false): void {
    const w = this.viewW;
    const h = this.viewH;
    if (w <= 0 || h <= 0) return;
    const inspectW = this.inspectState.weight;
    if (!force && Math.abs(inspectW - this.lastCamInspectW) < 0.0005) return;
    this.lastCamInspectW = inspectW;
    this.camera.aspect = w / h;
    const baseDist = w < h ? 4.35 : 3.65;
    const focusedDist = this.weaponFocus ? baseDist * 0.88 : baseDist;
    const dist = focusedDist * (1 - 0.1 * inspectW);
    const baseCamY = this.weaponFocus ? 1.32 : 1.42;
    const baseLookY = this.weaponFocus ? 0.98 : 0.96;
    this.camera.position.set(0, baseCamY - 0.04 * inspectW, dist);
    this.camera.lookAt(0, baseLookY + 0.14 * inspectW, 0);
    if (force) {
      this.camera.updateProjectionMatrix();
    }
  }

  resize(): void {
    const w = this.container.clientWidth || this.mountedHost?.clientWidth || 260;
    const h = this.container.clientHeight || this.mountedHost?.clientHeight || 260;
    if (w <= 0 || h <= 0) return;
    this.viewW = w;
    this.viewH = h;
    this.updateCameraFraming(true);
    this.renderer.setSize(w, h, false);
  }

  private startLoop(): void {
    if (this.rafId) return;
    this.lastTime = performance.now();
    const tick = (now: number) => {
      this.rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;

      const inspectW = stepWeaponInspect(this.inspectState, dt);
      if (this.inspectWasActive !== this.inspectState.active) {
        this.inspectWasActive = this.inspectState.active;
        this.onInspectChange?.(this.inspectState.active);
      }

      if (!this.dragging && this.autoSpin && !this.inspectState.active) {
        this.yaw += dt * 0.65;
      }

      this.updateCameraFraming(false);

      if (this.fighterRig) {
        this.fighterRig.root.rotation.y = this.yaw;
        const t = now * 0.0028;
        if (this.fighterRig.torsoPivot) {
          this.fighterRig.torsoPivot.position.y = 0.72 + Math.sin(t) * 0.028;
          this.fighterRig.torsoPivot.rotation.set(Math.sin(t * 0.5) * 0.025, Math.sin(t * 0.45) * 0.04, 0);
        }
        if (this.fighterRig.headPivot) {
          this.fighterRig.headPivot.rotation.set(Math.cos(t * 0.7) * 0.045, Math.sin(t * 0.55) * 0.12, 0);
        }
        if (this.fighterRig.armLPivot) {
          this.fighterRig.armLPivot.rotation.set(Math.sin(t * 0.9) * 0.06, 0, 0.12 + Math.sin(t * 0.6) * 0.03);
        }
        if (this.fighterRig.armRPivot) {
          this.fighterRig.armRPivot.rotation.set(0.14 + Math.sin(t * 1.05) * 0.04, 0, -0.05);
        }

        applyRigWeaponInspectPose(this.fighterRig, this.inspectState, now * 0.0045, dt);

        const weaponFxGroup = this.fighterRig.handAttachmentGroup.userData.weaponFxGroup as THREE.Group | undefined;
        if (weaponFxGroup) {
          animateFxGroupChildren(weaponFxGroup, now * 0.0045, dt, inspectW);
        }
        animateFxGroupChildren(this.fighterRig.specialFxGroup, now * 0.004, dt, inspectW * 0.4);
      }

      if (this.petComp && this.showPet) {
        this.fakeOwner.yaw = this.yaw;
        animatePet(this.petComp, this.fakeOwner as Parameters<typeof animatePet>[1], dt, false);
      }

      if (this.trailRingMesh.visible) {
        this.trailRingMesh.rotation.z += dt * 3.5;
        this.trailRingMesh.position.y = 0.25 + Math.sin(now * 0.006) * 0.14;
      }

      this.renderer.render(this.scene, this.camera);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }
}
