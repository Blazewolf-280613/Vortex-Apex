import * as THREE from 'three';
import type {
  ItemRarity,
  MeleeSkinDef,
  MeleeWeaponId,
  WeaponArchetype,
  WeaponDef,
  WeaponEnchantmentId,
  WeaponId,
  WeaponSkinDef,
} from '../types';
import { getCharmById, getEnchantmentById, getMeleeSkinById, getMeleeWeaponById, getWeaponById } from '../data/catalog';
import { getOutlineMaterial, getToonGradientMap } from './toon';

export type WeaponSubClass =
  | 'pistol'
  | 'revolver'
  | 'smg'
  | 'gatling'
  | 'shotgun_pump'
  | 'shotgun_heavy'
  | 'rifle'
  | 'sniper_bolt'
  | 'sniper_rail';

export type SkinPatternId =
  | 'tactical_circuit'
  | 'racing_stripes'
  | 'toxic_hazard'
  | 'plasma_bolt'
  | 'frost_crystal'
  | 'magma_cracks'
  | 'solar_filigree'
  | 'chrome_aero'
  | 'viper_scales'
  | 'void_nebula'
  | 'synth_grid'
  | 'vortex_spiral'
  | 'carbon_weave'
  | 'holo_prism'
  | 'dragon_scales'
  | 'sakura_petals'
  | 'abyss_runes'
  | 'supernova'
  | 'admin_slayer'
  | 'goldstorm'
  | 'evo_vortex'
  | 'evo_starlight';

export interface WeaponSkinStyle {
  pattern: SkinPatternId;
  bodyMat: THREE.MeshToonMaterial;
  trimMat: THREE.MeshToonMaterial;
  glowMat: THREE.MeshToonMaterial;
  darkMat: THREE.MeshToonMaterial;
  metalMat: THREE.MeshToonMaterial;
  basicGlowColor: number;
}

const skinTextureCache = new Map<string, THREE.CanvasTexture>();
const skinStyleCache = new Map<string, WeaponSkinStyle>();

function hexCss(c: number): string {
  return `#${(c & 0xffffff).toString(16).padStart(6, '0')}`;
}

function adjustHex(hex: number, factor: number): string {
  const r = Math.min(255, Math.max(0, Math.round(((hex >> 16) & 0xff) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((hex >> 8) & 0xff) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((hex & 0xff) * factor)));
  return `rgb(${r},${g},${b})`;
}

export function resolveWeaponArchetype(wDef: WeaponDef): WeaponArchetype {
  if (wDef.archetype) return wDef.archetype;
  const id = wDef.id.toLowerCase();
  if (id === 'sniper' || id.includes('rail') || id.includes('sniper') || id.includes('lance') || id.includes('barrett')) {
    return 'sniper';
  }
  if (id === 'shotgun' || id.includes('scatter') || id.includes('shotgun') || id.includes('_sg') || id.includes('flak')) {
    return 'shotgun';
  }
  if (id === 'smg' || id.includes('smg') || id.includes('pdw') || id.includes('gatling') || id.includes('minigun')) {
    return 'smg';
  }
  if (id === 'pistol' || id.includes('pistol') || id.includes('sidearm') || id.includes('magnum') || id.includes('deagle') || id.includes('revolver') || id.includes('sheriff')) {
    return 'pistol';
  }
  return 'rifle';
}

export function resolveWeaponSubClass(wDef: WeaponDef): WeaponSubClass {
  const arch = resolveWeaponArchetype(wDef);
  const id = wDef.id.toLowerCase();
  if (arch === 'pistol') {
    if (
      id.includes('revolver') ||
      id.includes('magnum') ||
      id.includes('deagle') ||
      id.includes('sheriff') ||
      id.includes('sovereign')
    ) {
      return 'revolver';
    }
    return 'pistol';
  }
  if (arch === 'smg') {
    if (id.includes('minigun') || id.includes('gatling') || id.includes('vortex_storm')) {
      return 'gatling';
    }
    return 'smg';
  }
  if (arch === 'shotgun') {
    if (
      id.includes('olympus') ||
      id.includes('hypernova') ||
      id.includes('dragon') ||
      id.includes('flak') ||
      id.includes('abyss') ||
      id.includes('thunder')
    ) {
      return 'shotgun_heavy';
    }
    return 'shotgun_pump';
  }
  if (arch === 'sniper') {
    if (
      id.includes('rail') ||
      id.includes('divine') ||
      id.includes('celestial') ||
      id.includes('astral') ||
      id.includes('eclipse') ||
      id.includes('glacier') ||
      id === 'sniper'
    ) {
      return 'sniper_rail';
    }
    return 'sniper_bolt';
  }
  return 'rifle';
}

export function getSkinPatternId(skin: WeaponSkinDef): SkinPatternId {
  switch (skin.id) {
    case 'crimson_fury':
      return 'racing_stripes';
    case 'toxic_venom':
      return 'toxic_hazard';
    case 'ultraviolet':
      return 'plasma_bolt';
    case 'arctic_frost':
      return 'frost_crystal';
    case 'magma_core':
    case 'myth_inferno_core':
      return 'magma_cracks';
    case 'solar_gold':
      return 'solar_filigree';
    case 'skyline_chrome':
      return 'chrome_aero';
    case 'emerald_viper':
      return 'viper_scales';
    case 'void_singularity':
      return 'void_nebula';
    case 'neon_hyperwave':
      return 'synth_grid';
    case 'bp_neon_vortex_gun':
      return 'vortex_spiral';
    case 'phantom_carbon':
      return 'carbon_weave';
    case 'celestial_prism':
    case 'godly_aether_prism':
      return 'holo_prism';
    case 'crimson_dragon':
      return 'dragon_scales';
    case 'cyber_sakura':
      return 'sakura_petals';
    case 'abyssal_omega':
      return 'abyss_runes';
    case 'nebula_supernova':
      return 'supernova';
    case 'admin_slayer_gun':
      return 'admin_slayer';
    case 'leg_goldstorm':
      return 'goldstorm';
    case 'evo_vortex_core':
    case 'evo_storm_surge':
      return 'evo_vortex';
    case 'evo_starlight_fury':
    case 'evo_hypernova_flare':
      return 'evo_starlight';
    default:
      return 'tactical_circuit';
  }
}

function createSkinPatternTexture(skin: WeaponSkinDef): THREE.CanvasTexture {
  const cached = skinTextureCache.get(skin.id);
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const pattern = getSkinPatternId(skin);
  const body = hexCss(skin.bodyColor);
  const bodyDark = adjustHex(skin.bodyColor, 0.55);
  const bodyLight = adjustHex(skin.bodyColor, 1.32);
  const trim = hexCss(skin.trimColor);
  const glow = hexCss(skin.glowColor);

  // Base coat
  ctx.fillStyle = body;
  ctx.fillRect(0, 0, size, size);

  if (pattern === 'racing_stripes') {
    ctx.fillStyle = bodyDark;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = body;
    for (let i = -size; i < size * 2; i += 48) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 26, 0);
      ctx.lineTo(i - 34, size);
      ctx.lineTo(i - 60, size);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = trim;
    for (let i = -size; i < size * 2; i += 96) {
      ctx.beginPath();
      ctx.moveTo(i + 28, 0);
      ctx.lineTo(i + 38, 0);
      ctx.lineTo(i - 22, size);
      ctx.lineTo(i - 32, size);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = '#0f121c';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, size - 8, size - 8);
  } else if (pattern === 'toxic_hazard') {
    ctx.fillStyle = '#121a24';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = trim;
    for (let i = -size; i < size * 2; i += 44) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 18, 0);
      ctx.lineTo(i + 18 + size, size);
      ctx.lineTo(i + size, size);
      ctx.closePath();
      ctx.fill();
    }
    // Acid drips
    ctx.fillStyle = glow;
    for (let x = 16; x < size; x += 36) {
      ctx.beginPath();
      ctx.arc(x, (x * 1.7) % size, 10 + (x % 7), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'plasma_bolt') {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, bodyDark);
    grad.addColorStop(0.5, body);
    grad.addColorStop(1, '#240046');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = trim;
    ctx.lineWidth = 6;
    for (let row = 0; row < 4; row++) {
      ctx.beginPath();
      let y = 32 + row * 64;
      ctx.moveTo(0, y);
      for (let x = 24; x <= size; x += 32) {
        ctx.lineTo(x, y + (x % 64 === 0 ? -18 : 18));
      }
      ctx.stroke();
    }
    ctx.strokeStyle = glow;
    ctx.lineWidth = 2.5;
    for (let row = 0; row < 4; row++) {
      ctx.beginPath();
      let y = 32 + row * 64;
      ctx.moveTo(0, y);
      for (let x = 24; x <= size; x += 32) {
        ctx.lineTo(x, y + (x % 64 === 0 ? -18 : 18));
      }
      ctx.stroke();
    }
  } else if (pattern === 'frost_crystal') {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.45, body);
    grad.addColorStop(1, trim);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 42) {
      for (let x = 0; x < size; x += 42) {
        ctx.fillStyle = (x + y) % 84 === 0 ? 'rgba(255,255,255,0.58)' : 'rgba(56,189,248,0.34)';
        ctx.beginPath();
        ctx.moveTo(x + 21, y);
        ctx.lineTo(x + 42, y + 21);
        ctx.lineTo(x + 21, y + 42);
        ctx.lineTo(x, y + 21);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  } else if (pattern === 'magma_cracks') {
    ctx.fillStyle = '#1b0f13';
    ctx.fillRect(0, 0, size, size);
    // Volcanic plates
    ctx.strokeStyle = trim;
    ctx.lineWidth = 7;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo((i * 53) % size, 0);
      ctx.lineTo(((i * 53 + 42) % size), 85);
      ctx.lineTo(((i * 53 - 26 + size) % size), 170);
      ctx.lineTo(((i * 53 + 30) % size), size);
      ctx.stroke();
    }
    ctx.strokeStyle = glow;
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo((i * 53) % size, 0);
      ctx.lineTo(((i * 53 + 42) % size), 85);
      ctx.lineTo(((i * 53 - 26 + size) % size), 170);
      ctx.lineTo(((i * 53 + 30) % size), size);
      ctx.stroke();
    }
  } else if (pattern === 'solar_filigree' || pattern === 'goldstorm') {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#fff7c2');
    grad.addColorStop(0.35, body);
    grad.addColorStop(0.65, trim);
    grad.addColorStop(1, bodyDark);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    for (let y = 24; y < size; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= size; x += 32) {
        ctx.lineTo(x + 16, y - 14);
        ctx.lineTo(x + 32, y);
      }
      ctx.stroke();
    }
    if (pattern === 'goldstorm') {
      ctx.strokeStyle = glow;
      ctx.lineWidth = 3;
      for (let x = 20; x < size; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 22, 90);
        ctx.lineTo(x - 10, 175);
        ctx.lineTo(x + 18, size);
        ctx.stroke();
      }
    }
  } else if (pattern === 'chrome_aero') {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.28, '#cbd5e1');
    grad.addColorStop(0.5, '#f8fafc');
    grad.addColorStop(0.76, '#64748b');
    grad.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = trim;
    ctx.fillRect(0, 96, size, 22);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 124, size, 8);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    for (let x = 0; x < size; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size);
      ctx.stroke();
    }
  } else if (pattern === 'viper_scales' || pattern === 'dragon_scales') {
    ctx.fillStyle = bodyDark;
    ctx.fillRect(0, 0, size, size);
    const r = 22;
    for (let row = 0; row < 12; row++) {
      for (let col = 0; col < 10; col++) {
        const cx = col * r * 1.45 + (row % 2) * (r * 0.72);
        const cy = row * r * 1.1;
        ctx.fillStyle = (row + col) % 3 === 0 ? bodyLight : body;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = (row + col) % 4 === 0 ? glow : trim;
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }
    }
  } else if (pattern === 'void_nebula' || pattern === 'supernova') {
    const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 160);
    grad.addColorStop(0, glow);
    grad.addColorStop(0.4, trim);
    grad.addColorStop(1, bodyDark);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? glow : trim;
      const sx = (i * 67) % size;
      const sy = (i * 97) % size;
      ctx.beginPath();
      ctx.arc(sx, sy, i % 5 === 0 ? 4.5 : 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'synth_grid') {
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, '#ff3b9a');
    grad.addColorStop(0.5, '#7c3aed');
    grad.addColorStop(1, '#090d1f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = trim;
    ctx.lineWidth = 3;
    for (let i = 0; i < size; i += 32) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
    }
    ctx.fillStyle = glow;
    ctx.fillRect(0, 118, size, 16);
  } else if (pattern === 'vortex_spiral' || pattern === 'evo_vortex') {
    ctx.fillStyle = bodyDark;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = trim;
    ctx.lineWidth = 7;
    for (let r = 20; r < 170; r += 26) {
      ctx.beginPath();
      ctx.arc(128, 128, r, 0, Math.PI * 1.45);
      ctx.stroke();
    }
    ctx.strokeStyle = glow;
    ctx.lineWidth = 4;
    for (let r = 32; r < 170; r += 26) {
      ctx.beginPath();
      ctx.arc(128, 128, r, Math.PI * 0.6, Math.PI * 1.9);
      ctx.stroke();
    }
  } else if (pattern === 'carbon_weave') {
    ctx.fillStyle = '#111622';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 16) {
      for (let x = 0; x < size; x += 16) {
        ctx.fillStyle = ((x + y) / 16) % 2 === 0 ? '#1e273a' : '#0b0f19';
        ctx.fillRect(x, y, 14, 14);
      }
    }
    ctx.fillStyle = trim;
    ctx.fillRect(0, 108, size, 12);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 124, size, 6);
  } else if (pattern === 'holo_prism') {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0.0, '#ff3b9a');
    grad.addColorStop(0.22, '#ffd62e');
    grad.addColorStop(0.45, '#39f076');
    grad.addColorStop(0.68, '#24e5ff');
    grad.addColorStop(0.88, '#a855f7');
    grad.addColorStop(1.0, '#ff3b9a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    // Faceted crystal lines
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 3;
    for (let i = -size; i < size * 2; i += 44) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 96, size);
      ctx.moveTo(i + 96, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
    }
  } else if (pattern === 'sakura_petals') {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#fbcfe8');
    grad.addColorStop(0.55, body);
    grad.addColorStop(1, '#f472b6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 14; i++) {
      const cx = (i * 59 + 24) % size;
      const cy = (i * 83 + 20) % size;
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : glow;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 13, 7, i * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9d174d';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  } else if (pattern === 'abyss_runes') {
    ctx.fillStyle = '#080c1c';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = trim;
    ctx.lineWidth = 4;
    for (let y = 32; y < size; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(64, y);
      ctx.lineTo(84, y - 20);
      ctx.lineTo(172, y - 20);
      ctx.lineTo(192, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }
    ctx.fillStyle = glow;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.arc(32 + (i * 32) % 220, 32 + Math.floor(i / 2) * 64, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'admin_slayer') {
    ctx.fillStyle = '#140812';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = glow;
    for (let i = -size; i < size * 2; i += 52) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 20, 0);
      ctx.lineTo(i - 40, size);
      ctx.lineTo(i - 60, size);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = trim;
    ctx.fillRect(0, 110, size, 28);
  } else if (pattern === 'evo_starlight') {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#1e1b4b');
    grad.addColorStop(0.5, '#312e81');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = trim;
    ctx.lineWidth = 5;
    for (let i = 0; i < size; i += 48) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i + 32);
      ctx.stroke();
    }
    ctx.fillStyle = glow;
    for (let i = 0; i < 18; i++) {
      const sx = (i * 71 + 18) % size;
      const sy = (i * 53 + 22) % size;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 9);
      ctx.lineTo(sx + 6, sy);
      ctx.lineTo(sx, sy + 9);
      ctx.lineTo(sx - 6, sy);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // tactical_circuit (Cyber Cyan default)
    ctx.fillStyle = body;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = bodyDark;
    ctx.fillRect(0, 0, size, 48);
    ctx.fillRect(0, 208, size, 48);
    ctx.strokeStyle = glow;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 88);
    ctx.lineTo(92, 88);
    ctx.lineTo(116, 112);
    ctx.lineTo(size, 112);
    ctx.moveTo(0, 168);
    ctx.lineTo(140, 168);
    ctx.lineTo(164, 144);
    ctx.lineTo(size, 144);
    ctx.stroke();
    ctx.fillStyle = trim;
    ctx.fillRect(24, 62, 54, 12);
    ctx.fillRect(174, 180, 54, 12);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  skinTextureCache.set(skin.id, tex);
  return tex;
}

export function getWeaponSkinStyle(skin: WeaponSkinDef): WeaponSkinStyle {
  const cached = skinStyleCache.get(skin.id);
  if (cached) return cached;

  const grad = getToonGradientMap();
  const pattern = getSkinPatternId(skin);
  const tex = createSkinPatternTexture(skin);
  const isEvo = skin.animated === 'evo' || skin.rarity === 'Evo';
  const isGodly = skin.rarity === 'Godly';
  const isMythic = skin.rarity === 'Mythic';
  const isLegendary = skin.rarity === 'Legendary';
  const isEpic = skin.rarity === 'Epic';
  const isHighTier = isEvo || isGodly || isMythic || isLegendary || Boolean(skin.animated);

  const bodyEmissiveIntensity = isEvo
    ? 0.34
    : isGodly
      ? 0.24
      : isMythic
        ? 0.18
        : isLegendary
          ? 0.12
          : isEpic
            ? 0.06
            : 0;

  const trimEmissiveIntensity = isEvo
    ? 1.15
    : isGodly
      ? 0.85
      : isMythic
        ? 0.68
        : isLegendary
          ? 0.54
          : isEpic
            ? 0.38
            : 0.26;

  const glowEmissiveIntensity = isEvo
    ? 1.85
    : isGodly
      ? 1.55
      : isMythic
        ? 1.38
        : isLegendary
          ? 1.24
          : 1.1;

  const bodyMat = new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: tex,
    gradientMap: grad,
    emissive: new THREE.Color(isEvo ? skin.trimColor : isHighTier || isEpic ? skin.bodyColor : 0x000000),
    emissiveIntensity: bodyEmissiveIntensity,
  });

  const trimMat = new THREE.MeshToonMaterial({
    color: skin.trimColor,
    gradientMap: grad,
    emissive: new THREE.Color(skin.trimColor),
    emissiveIntensity: trimEmissiveIntensity,
  });

  const glowMat = new THREE.MeshToonMaterial({
    color: skin.glowColor,
    gradientMap: grad,
    emissive: new THREE.Color(skin.glowColor),
    emissiveIntensity: glowEmissiveIntensity,
  });

  const darkMat = new THREE.MeshToonMaterial({
    color: pattern === 'frost_crystal' ? 0x1e334a : pattern === 'solar_filigree' ? 0x2a1a0a : 0x121726,
    gradientMap: grad,
  });

  const metalColor =
    pattern === 'solar_filigree' || pattern === 'goldstorm'
      ? 0xffe047
      : pattern === 'chrome_aero' || pattern === 'frost_crystal'
        ? 0xe8f6ff
        : pattern === 'dragon_scales' || pattern === 'magma_cracks'
          ? 0x472128
          : isHighTier
            ? 0xb8c7dc
            : 0x94a3b8;

  const metalMat = new THREE.MeshToonMaterial({
    color: metalColor,
    gradientMap: grad,
    emissive: new THREE.Color(
      pattern === 'chrome_aero' || pattern === 'solar_filigree' || pattern === 'goldstorm'
        ? metalColor
        : isEvo || isGodly
          ? skin.trimColor
          : 0x000000,
    ),
    emissiveIntensity:
      pattern === 'chrome_aero' || pattern === 'solar_filigree' || pattern === 'goldstorm'
        ? 0.24
        : isEvo || isGodly
          ? 0.16
          : 0,
  });

  const style: WeaponSkinStyle = {
    pattern,
    bodyMat,
    trimMat,
    glowMat,
    darkMat,
    metalMat,
    basicGlowColor: skin.glowColor,
  };
  skinStyleCache.set(skin.id, style);
  return style;
}

const coreToonMatCache = new Map<number, THREE.MeshToonMaterial>();

function getCoreToonMat(color: number): THREE.MeshToonMaterial {
  let mat = coreToonMatCache.get(color);
  if (!mat) {
    mat = new THREE.MeshToonMaterial({
      color,
      gradientMap: getToonGradientMap(),
      emissive: new THREE.Color(color),
      emissiveIntensity: 1.25,
    });
    coreToonMatCache.set(color, mat);
  }
  return mat;
}

function addPart(
  parent: THREE.Object3D,
  geom: THREE.BufferGeometry,
  mat: THREE.Material,
  outlineScale = 1.07,
  castShadow = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = false;
  if (outlineScale > 1.0) {
    const outline = new THREE.Mesh(geom, getOutlineMaterial());
    outline.scale.setScalar(outlineScale);
    outline.userData.isOutline = true;
    outline.castShadow = false;
    outline.receiveShadow = false;
    mesh.add(outline);
  }
  parent.add(mesh);
  return mesh;
}

export interface BuiltWeapon3D {
  root: THREE.Group;
  fxGroup: THREE.Group;
  muzzleZ: number;
  muzzleY: number;
  subClass: WeaponSubClass;
}

/**
 * Builds a complete, distinct cel-shaded 3D weapon model oriented with:
 * - `-Z` pointing forward toward the muzzle
 * - `+Y` pointing upward toward sights/optics
 * - Grip centered near `(0, -0.09, 0.12)`
 */
export function buildWeapon3DModel(
  weaponId: WeaponId,
  weaponSkin: WeaponSkinDef,
  weaponEnchant: WeaponEnchantmentId = 'none',
  options: { castShadow?: boolean; outlineScale?: number; evoLevel?: number; charmId?: string } = {},
): BuiltWeapon3D {
  const wDef = getWeaponById(weaponId);
  const subClass = resolveWeaponSubClass(wDef);
  const style = getWeaponSkinStyle(weaponSkin);
  const castShadow = options.castShadow ?? false;
  const outS = options.outlineScale ?? 1.07;
  const evoLevel = Math.max(1, Math.min(7, Math.floor(options.evoLevel ?? 1)));
  const charmId = options.charmId ?? 'none';

  const root = new THREE.Group();
  root.name = `Weapon3D_${weaponId}`;

  const fxGroup = new THREE.Group();
  fxGroup.name = 'WeaponFxGroup';
  root.add(fxGroup);

  // Use weapon's own signature accent color for core energy when using default Cyber Cyan skin
  const coreMat = weaponSkin.id === 'cyber_cyan' ? getCoreToonMat(wDef.color) : style.glowMat;

  let muzzleZ = -0.58;
  let muzzleY = 0.03;

  if (subClass === 'pistol') {
    // Compact slide, angled ergonomic grip, trigger guard, under-barrel laser, compact suppressor/comp
    const slide = addPart(root, new THREE.BoxGeometry(0.085, 0.095, 0.38), style.bodyMat, outS, castShadow);
    slide.position.set(0, 0.045, -0.04);

    const topRib = addPart(root, new THREE.BoxGeometry(0.062, 0.025, 0.34), style.trimMat, outS, castShadow);
    topRib.position.set(0, 0.098, -0.04);

    const frame = addPart(root, new THREE.BoxGeometry(0.072, 0.052, 0.34), style.darkMat, outS, castShadow);
    frame.position.set(0, -0.015, -0.02);

    const grip = addPart(root, new THREE.BoxGeometry(0.068, 0.19, 0.095), style.darkMat, outS, castShadow);
    grip.position.set(0, -0.11, 0.11);
    grip.rotation.x = 0.24;

    const gripTrim = addPart(root, new THREE.BoxGeometry(0.076, 0.11, 0.05), style.trimMat, 1.0, castShadow);
    gripTrim.position.set(0, -0.11, 0.11);
    gripTrim.rotation.x = 0.24;

    // Trigger guard
    const guard = addPart(root, new THREE.BoxGeometry(0.042, 0.06, 0.09), style.darkMat, 1.0, castShadow);
    guard.position.set(0, -0.065, 0.02);

    // Compact tactical barrel / suppressor
    const isSuppressed = weaponId === 'pistol' || weaponId.includes('viper') || weaponId.includes('iron');
    const barrelLen = isSuppressed ? 0.18 : 0.11;
    const barrel = addPart(
      root,
      new THREE.CylinderGeometry(0.028, 0.03, barrelLen, 10),
      isSuppressed ? style.darkMat : style.metalMat,
      outS,
      castShadow,
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.042, -0.23 - barrelLen * 0.5);

    // Under-barrel laser module
    const laser = addPart(root, new THREE.BoxGeometry(0.056, 0.045, 0.11), style.metalMat, outS, castShadow);
    laser.position.set(0, -0.025, -0.16);
    const laserDot = addPart(root, new THREE.BoxGeometry(0.032, 0.022, 0.03), coreMat, 1.0, false);
    laserDot.position.set(0, -0.025, -0.22);

    // Glowing iron sights
    const rearSight = addPart(root, new THREE.BoxGeometry(0.066, 0.032, 0.028), coreMat, 1.0, false);
    rearSight.position.set(0, 0.115, 0.11);
    const frontSight = addPart(root, new THREE.BoxGeometry(0.024, 0.036, 0.028), coreMat, 1.0, false);
    frontSight.position.set(0, 0.116, -0.2);

    muzzleZ = -0.24 - barrelLen;
    muzzleY = 0.042;
  } else if (subClass === 'revolver') {
    // Heavy handcannon / revolver: oversized cylinder, vented barrel rib, hammer, curved grip
    const frame = addPart(root, new THREE.BoxGeometry(0.088, 0.105, 0.24), style.bodyMat, outS, castShadow);
    frame.position.set(0, 0.03, 0.02);

    // Revolving cylinder drum
    const cylinder = addPart(
      root,
      new THREE.CylinderGeometry(0.068, 0.068, 0.13, 8),
      style.metalMat,
      outS,
      castShadow,
    );
    cylinder.rotation.x = Math.PI / 2;
    cylinder.position.set(0, 0.045, -0.02);

    // Glowing core bands on cylinder
    const cylGlow = addPart(
      root,
      new THREE.CylinderGeometry(0.071, 0.071, 0.032, 8),
      coreMat,
      1.0,
      false,
    );
    cylGlow.rotation.x = Math.PI / 2;
    cylGlow.position.set(0, 0.045, -0.02);

    // Long heavy vented barrel
    const barrel = addPart(root, new THREE.BoxGeometry(0.072, 0.115, 0.34), style.bodyMat, outS, castShadow);
    barrel.position.set(0, 0.052, -0.24);

    const topRib = addPart(root, new THREE.BoxGeometry(0.046, 0.032, 0.36), style.trimMat, outS, castShadow);
    topRib.position.set(0, 0.115, -0.23);

    // Muzzle brake block
    const comp = addPart(root, new THREE.BoxGeometry(0.095, 0.125, 0.08), style.metalMat, outS, castShadow);
    comp.position.set(0, 0.052, -0.43);

    // Hammer spur
    const hammer = addPart(root, new THREE.BoxGeometry(0.032, 0.06, 0.05), style.trimMat, outS, castShadow);
    hammer.position.set(0, 0.1, 0.14);
    hammer.rotation.x = -0.45;

    // Swept revolver grip
    const grip = addPart(root, new THREE.BoxGeometry(0.07, 0.21, 0.095), style.darkMat, outS, castShadow);
    grip.position.set(0, -0.1, 0.14);
    grip.rotation.x = 0.38;

    muzzleZ = -0.49;
    muzzleY = 0.052;
  } else if (subClass === 'smg') {
    // Compact tall receiver, vertical foregrip, extended angled stick mag (or drum), wire stock, reflex sight
    const receiver = addPart(root, new THREE.BoxGeometry(0.11, 0.15, 0.44), style.bodyMat, outS, castShadow);
    receiver.position.set(0, 0.04, -0.04);

    const topRail = addPart(root, new THREE.BoxGeometry(0.085, 0.035, 0.38), style.trimMat, outS, castShadow);
    topRail.position.set(0, 0.125, -0.04);

    // Compact reflex holo-sight
    const holoFrame = addPart(root, new THREE.BoxGeometry(0.075, 0.065, 0.085), style.darkMat, outS, castShadow);
    holoFrame.position.set(0, 0.165, -0.02);
    const holoLens = addPart(root, new THREE.BoxGeometry(0.05, 0.04, 0.02), coreMat, 1.0, false);
    holoLens.position.set(0, 0.165, -0.02);

    // Short stubby barrel + perforated shroud
    const barrel = addPart(root, new THREE.CylinderGeometry(0.03, 0.032, 0.18, 10), style.metalMat, outS, castShadow);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.05, -0.34);

    // Side glowing charge strips
    for (const sx of [-0.06, 0.06]) {
      const strip = addPart(root, new THREE.BoxGeometry(0.016, 0.036, 0.28), coreMat, 1.0, false);
      strip.position.set(sx, 0.045, -0.08);
    }

    // Rear grip
    const grip = addPart(root, new THREE.BoxGeometry(0.07, 0.18, 0.085), style.darkMat, outS, castShadow);
    grip.position.set(0, -0.1, 0.12);
    grip.rotation.x = 0.2;

    // Vertical foregrip!
    const foregrip = addPart(root, new THREE.CylinderGeometry(0.024, 0.028, 0.15, 8), style.trimMat, outS, castShadow);
    foregrip.position.set(0, -0.095, -0.2);

    // Extended stick mag OR drum mag
    const hasDrum =
      weaponId.includes('shredder') ||
      weaponId.includes('whirl') ||
      weaponId.includes('wasp') ||
      weaponId === 'smg';
    if (hasDrum) {
      const drum = addPart(root, new THREE.CylinderGeometry(0.085, 0.085, 0.11, 12), style.trimMat, outS, castShadow);
      drum.rotation.z = Math.PI / 2;
      drum.position.set(0, -0.085, -0.05);
      const drumCap = addPart(root, new THREE.CylinderGeometry(0.045, 0.045, 0.125, 10), coreMat, 1.0, false);
      drumCap.rotation.z = Math.PI / 2;
      drumCap.position.set(0, -0.085, -0.05);
    } else {
      const extMag = addPart(root, new THREE.BoxGeometry(0.058, 0.26, 0.068), style.trimMat, outS, castShadow);
      extMag.position.set(0, -0.14, -0.05);
      extMag.rotation.x = -0.16;
    }

    // Compact folding wire stock
    const stockBar = addPart(root, new THREE.BoxGeometry(0.045, 0.035, 0.18), style.darkMat, outS, castShadow);
    stockBar.position.set(0, 0.06, 0.25);
    const stockPad = addPart(root, new THREE.BoxGeometry(0.065, 0.14, 0.04), style.darkMat, outS, castShadow);
    stockPad.position.set(0, 0.01, 0.34);

    muzzleZ = -0.45;
    muzzleY = 0.05;
  } else if (subClass === 'gatling') {
    // Bulky Heavy Rotary Gatling Cannon: 6-barrel spinning cluster, massive ammo drum, top chainsaw handle!
    const chassis = addPart(root, new THREE.BoxGeometry(0.2, 0.2, 0.44), style.bodyMat, outS, castShadow);
    chassis.position.set(0, 0.02, 0.02);

    // Top heavy chainsaw carry-handle
    const handleTop = addPart(root, new THREE.BoxGeometry(0.14, 0.036, 0.26), style.trimMat, outS, castShadow);
    handleTop.position.set(0, 0.18, 0.02);
    for (const sz of [-0.1, 0.13]) {
      const post = addPart(root, new THREE.BoxGeometry(0.036, 0.09, 0.04), style.darkMat, outS, castShadow);
      post.position.set(0, 0.14, sz);
    }

    // Massive underslung rotary ammo drum
    const drum = addPart(root, new THREE.CylinderGeometry(0.125, 0.125, 0.18, 12), style.trimMat, outS, castShadow);
    drum.rotation.z = Math.PI / 2;
    drum.position.set(0, -0.13, -0.02);
    const drumCore = addPart(root, new THREE.CylinderGeometry(0.068, 0.068, 0.2, 10), coreMat, 1.0, false);
    drumCore.rotation.z = Math.PI / 2;
    drumCore.position.set(0, -0.13, -0.02);

    // Spinning 6-barrel cluster!
    const barrelCluster = new THREE.Group();
    barrelCluster.position.set(0, 0.02, -0.44);
    barrelCluster.userData.spinZ = 5.5;
    fxGroup.add(barrelCluster);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const b = addPart(
        barrelCluster,
        new THREE.CylinderGeometry(0.022, 0.022, 0.54, 7),
        style.metalMat,
        1.05,
        castShadow,
      );
      b.rotation.x = Math.PI / 2;
      b.position.set(Math.cos(a) * 0.068, Math.sin(a) * 0.068, 0);
    }
    // Barrel clamp rings
    for (const cz of [-0.16, 0.04, 0.2]) {
      const clamp = addPart(
        barrelCluster,
        new THREE.CylinderGeometry(0.098, 0.098, 0.04, 12),
        cz === -0.16 ? coreMat : style.trimMat,
        1.04,
        castShadow,
      );
      clamp.rotation.x = Math.PI / 2;
      clamp.position.set(0, 0, cz);
    }

    // Rear grip
    const grip = addPart(root, new THREE.BoxGeometry(0.08, 0.18, 0.09), style.darkMat, outS, castShadow);
    grip.position.set(0, -0.11, 0.18);
    grip.rotation.x = 0.22;

    muzzleZ = -0.74;
    muzzleY = 0.02;
  } else if (subClass === 'shotgun_pump') {
    // Classic Tactical Pump Shotgun: thick barrel + under-barrel tube, ribbed chunky pump forend, heavy sloped stock
    const receiver = addPart(root, new THREE.BoxGeometry(0.125, 0.145, 0.36), style.bodyMat, outS, castShadow);
    receiver.position.set(0, 0.03, 0.02);

    // Heavy upper barrel
    const barrel = addPart(root, new THREE.CylinderGeometry(0.042, 0.044, 0.52, 10), style.metalMat, outS, castShadow);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.068, -0.34);

    // Flared tactical choke muzzle
    const choke = addPart(root, new THREE.CylinderGeometry(0.054, 0.044, 0.09, 10), style.trimMat, outS, castShadow);
    choke.rotation.x = Math.PI / 2;
    choke.position.set(0, 0.068, -0.61);

    // Under-barrel tube magazine
    const tube = addPart(root, new THREE.CylinderGeometry(0.034, 0.034, 0.44, 10), style.darkMat, outS, castShadow);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, -0.008, -0.3);

    // Chunky ribbed pump forend!
    const pump = addPart(root, new THREE.BoxGeometry(0.145, 0.095, 0.26), style.trimMat, outS, castShadow);
    pump.position.set(0, -0.012, -0.3);
    for (let r = -2; r <= 2; r++) {
      const rib = addPart(root, new THREE.BoxGeometry(0.156, 0.098, 0.022), style.darkMat, 1.0, false);
      rib.position.set(0, -0.012, -0.3 + r * 0.046);
    }

    // Glowing side shell carrier / core vent
    for (const sx of [-0.07, 0.07]) {
      const vent = addPart(root, new THREE.BoxGeometry(0.018, 0.048, 0.18), coreMat, 1.0, false);
      vent.position.set(sx, 0.035, 0.0);
    }

    // Heavy sloped shotgun stock
    const stock = addPart(root, new THREE.BoxGeometry(0.105, 0.15, 0.34), style.darkMat, outS, castShadow);
    stock.position.set(0, -0.045, 0.33);
    stock.rotation.x = -0.18;
    const stockTrim = addPart(root, new THREE.BoxGeometry(0.112, 0.16, 0.055), style.trimMat, outS, castShadow);
    stockTrim.position.set(0, -0.075, 0.49);

    muzzleZ = -0.67;
    muzzleY = 0.068;
  } else if (subClass === 'shotgun_heavy') {
    // Twin-barrel heavy scatter cannon / launcher: side-by-side oversized barrels, bulky chassis, drum core
    const chassis = addPart(root, new THREE.BoxGeometry(0.18, 0.17, 0.4), style.bodyMat, outS, castShadow);
    chassis.position.set(0, 0.03, 0.0);

    // Twin wide side-by-side heavy barrels
    for (const sx of [-0.056, 0.056]) {
      const b = addPart(root, new THREE.CylinderGeometry(0.046, 0.05, 0.48, 10), style.metalMat, outS, castShadow);
      b.rotation.x = Math.PI / 2;
      b.position.set(sx, 0.055, -0.34);

      const muzzle = addPart(root, new THREE.CylinderGeometry(0.056, 0.048, 0.08, 10), style.trimMat, outS, castShadow);
      muzzle.rotation.x = Math.PI / 2;
      muzzle.position.set(sx, 0.055, -0.58);
    }

    // Glowing heat-shroud bridge between barrels
    const bridge = addPart(root, new THREE.BoxGeometry(0.17, 0.055, 0.34), coreMat, 1.0, false);
    bridge.position.set(0, 0.055, -0.32);

    // Heavy underslung canister / forend
    const canister = addPart(root, new THREE.CylinderGeometry(0.062, 0.062, 0.24, 10), style.trimMat, outS, castShadow);
    canister.rotation.x = Math.PI / 2;
    canister.position.set(0, -0.055, -0.26);

    // Heavy armored stock + grip
    const grip = addPart(root, new THREE.BoxGeometry(0.082, 0.18, 0.095), style.darkMat, outS, castShadow);
    grip.position.set(0, -0.11, 0.14);
    grip.rotation.x = 0.22;

    const stock = addPart(root, new THREE.BoxGeometry(0.13, 0.16, 0.26), style.darkMat, outS, castShadow);
    stock.position.set(0, -0.01, 0.32);

    muzzleZ = -0.64;
    muzzleY = 0.055;
  } else if (subClass === 'sniper_bolt' || subClass === 'sniper_rail') {
    const isRail = subClass === 'sniper_rail';
    // Extra-long precision sniper / split-rail electromagnetic cannon, tall scope, bipod, muzzle brake, skeleton stock
    const receiver = addPart(root, new THREE.BoxGeometry(0.115, 0.145, 0.44), style.bodyMat, outS, castShadow);
    receiver.position.set(0, 0.03, 0.02);

    if (isRail) {
      // Split twin railgun prongs with glowing plasma channel in the center!
      for (const sy of [0.085, 0.005]) {
        const rail = addPart(root, new THREE.BoxGeometry(0.062, 0.042, 0.72), style.bodyMat, outS, castShadow);
        rail.position.set(0, sy, -0.52);
      }
      const plasmaChannel = addPart(root, new THREE.BoxGeometry(0.042, 0.036, 0.68), coreMat, 1.0, false);
      plasmaChannel.position.set(0, 0.045, -0.5);
      // Magnetic accelerator coils along the rail
      for (const cz of [-0.32, -0.54, -0.76]) {
        const coil = addPart(root, new THREE.BoxGeometry(0.11, 0.135, 0.045), style.trimMat, outS, castShadow);
        coil.position.set(0, 0.045, cz);
      }
    } else {
      // Extra-long fluted sniper barrel + rectangular muzzle brake
      const handguard = addPart(root, new THREE.BoxGeometry(0.095, 0.105, 0.32), style.trimMat, outS, castShadow);
      handguard.position.set(0, 0.035, -0.34);

      const barrel = addPart(root, new THREE.CylinderGeometry(0.026, 0.032, 0.66, 10), style.metalMat, outS, castShadow);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.055, -0.56);

      const brake = addPart(root, new THREE.BoxGeometry(0.095, 0.072, 0.11), style.darkMat, outS, castShadow);
      brake.position.set(0, 0.055, -0.9);
      const brakeGlow = addPart(root, new THREE.BoxGeometry(0.104, 0.026, 0.06), coreMat, 1.0, false);
      brakeGlow.position.set(0, 0.055, -0.9);
    }

    // Tall precision sniper scope with twin mount rings & glowing lens!
    for (const sz of [-0.08, 0.08]) {
      const mount = addPart(root, new THREE.BoxGeometry(0.045, 0.08, 0.04), style.darkMat, outS, castShadow);
      mount.position.set(0, 0.135, sz);
    }
    const scopeTube = addPart(root, new THREE.CylinderGeometry(0.042, 0.038, 0.36, 12), style.darkMat, outS, castShadow);
    scopeTube.rotation.x = Math.PI / 2;
    scopeTube.position.set(0, 0.195, -0.02);
    const scopeBell = addPart(root, new THREE.CylinderGeometry(0.058, 0.042, 0.1, 12), style.trimMat, outS, castShadow);
    scopeBell.rotation.x = Math.PI / 2;
    scopeBell.position.set(0, 0.195, -0.22);
    const scopeLens = addPart(root, new THREE.CylinderGeometry(0.048, 0.048, 0.018, 12), coreMat, 1.0, false);
    scopeLens.rotation.x = Math.PI / 2;
    scopeLens.position.set(0, 0.195, -0.27);

    // Deployed twin bipod legs!
    for (const sx of [-0.075, 0.075]) {
      const leg = addPart(root, new THREE.CylinderGeometry(0.014, 0.016, 0.22, 6), style.darkMat, 1.04, castShadow);
      leg.position.set(sx, -0.09, -0.46);
      leg.rotation.z = sx > 0 ? -0.38 : 0.38;
      leg.rotation.x = 0.28;
    }

    // Box sniper mag + grip + skeleton stock with cheek rest
    const mag = addPart(root, new THREE.BoxGeometry(0.07, 0.15, 0.11), style.trimMat, outS, castShadow);
    mag.position.set(0, -0.1, -0.06);

    const grip = addPart(root, new THREE.BoxGeometry(0.068, 0.18, 0.082), style.darkMat, outS, castShadow);
    grip.position.set(0, -0.1, 0.14);
    grip.rotation.x = 0.22;

    const stockTop = addPart(root, new THREE.BoxGeometry(0.078, 0.065, 0.32), style.bodyMat, outS, castShadow);
    stockTop.position.set(0, 0.055, 0.36);
    const stockBot = addPart(root, new THREE.BoxGeometry(0.058, 0.04, 0.28), style.darkMat, outS, castShadow);
    stockBot.position.set(0, -0.055, 0.35);
    const buttPad = addPart(root, new THREE.BoxGeometry(0.09, 0.18, 0.05), style.trimMat, outS, castShadow);
    buttPad.position.set(0, 0.0, 0.51);

    muzzleZ = isRail ? -0.92 : -0.97;
    muzzleY = isRail ? 0.045 : 0.055;
  } else {
    // Assault / Pulse Rifle: long vented handguard, barrel + flash hider, angled banana mag, buttstock, top optic
    const receiver = addPart(root, new THREE.BoxGeometry(0.115, 0.145, 0.42), style.bodyMat, outS, castShadow);
    receiver.position.set(0, 0.035, 0.0);

    // Vented tactical handguard
    const handguard = addPart(root, new THREE.BoxGeometry(0.105, 0.115, 0.32), style.trimMat, outS, castShadow);
    handguard.position.set(0, 0.04, -0.34);

    // Glowing plasma rails on handguard sides
    for (const sx of [-0.058, 0.058]) {
      const railGlow = addPart(root, new THREE.BoxGeometry(0.016, 0.036, 0.26), coreMat, 1.0, false);
      railGlow.position.set(sx, 0.045, -0.33);
    }

    // Long rifle barrel + pronged flash hider
    const barrel = addPart(root, new THREE.CylinderGeometry(0.028, 0.032, 0.26, 10), style.metalMat, outS, castShadow);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.048, -0.58);
    const flashHider = addPart(root, new THREE.CylinderGeometry(0.04, 0.032, 0.09, 8), style.darkMat, outS, castShadow);
    flashHider.rotation.x = Math.PI / 2;
    flashHider.position.set(0, 0.048, -0.72);

    // Top Picatinny rail + ACOG/Holo optic
    const topRail = addPart(root, new THREE.BoxGeometry(0.068, 0.028, 0.52), style.darkMat, outS, castShadow);
    topRail.position.set(0, 0.118, -0.12);

    const optic = addPart(root, new THREE.BoxGeometry(0.072, 0.072, 0.15), style.darkMat, outS, castShadow);
    optic.position.set(0, 0.162, 0.02);
    const opticGlow = addPart(root, new THREE.BoxGeometry(0.052, 0.042, 0.024), coreMat, 1.0, false);
    opticGlow.position.set(0, 0.162, -0.055);

    // Angled curved-style magazine
    const mag = addPart(root, new THREE.BoxGeometry(0.064, 0.22, 0.088), style.trimMat, outS, castShadow);
    mag.position.set(0, -0.115, -0.12);
    mag.rotation.x = -0.26;

    // Pistol grip
    const grip = addPart(root, new THREE.BoxGeometry(0.068, 0.18, 0.082), style.darkMat, outS, castShadow);
    grip.position.set(0, -0.105, 0.12);
    grip.rotation.x = 0.24;

    // Adjustable tactical buttstock
    const stock = addPart(root, new THREE.BoxGeometry(0.092, 0.145, 0.28), style.bodyMat, outS, castShadow);
    stock.position.set(0, 0.005, 0.34);
    const butt = addPart(root, new THREE.BoxGeometry(0.1, 0.165, 0.05), style.darkMat, outS, castShadow);
    butt.position.set(0, -0.005, 0.48);

    muzzleZ = -0.78;
    muzzleY = 0.048;
  }

  // =========================================================================
  // RARITY / TIER SILHOUETTE ENHANCEMENTS (Mythic, Godly, EVO Lv. 1–7!)
  // =========================================================================
  const rarity: ItemRarity = wDef.rarity ?? 'Common';
  const isEvoWeapon = Boolean(wDef.isEvo || rarity === 'Evo');
  const isGodly = rarity === 'Godly';
  const isMythic = rarity === 'Mythic';

  // Mythic / Godly base silhouettes (always on); Evo unlocks fins at Lv. 3+ and prongs at Lv. 4+
  if (isMythic || isGodly || (isEvoWeapon && evoLevel >= 3)) {
    // Swept aero winglet fins on receiver flanks
    const finLen = isEvoWeapon ? (evoLevel >= 5 ? 0.36 : 0.3) : isGodly ? 0.28 : 0.22;
    for (const sx of [-1, 1]) {
      const wing = addPart(
        root,
        new THREE.BoxGeometry(0.022, isEvoWeapon ? 0.095 : 0.068, finLen),
        isEvoWeapon ? coreMat : style.trimMat,
        1.05,
        castShadow,
      );
      wing.position.set(sx * 0.11, 0.085, -0.14);
      wing.rotation.z = sx * -0.52;
      wing.rotation.y = sx * 0.18;
    }
  }

  if (isGodly || (isEvoWeapon && evoLevel >= 4)) {
    // Crystalline barrel shrouds / prongs
    for (const sx of [-1, 1]) {
      const shard = addPart(
        root,
        new THREE.OctahedronGeometry(isEvoWeapon ? 0.055 : 0.042, 0),
        coreMat,
        1.05,
        false,
      );
      shard.scale.set(0.65, 0.65, 2.4);
      shard.position.set(sx * 0.095, muzzleY, muzzleZ + 0.18);
    }
  }

  if (isEvoWeapon) {
    // Lv. 1–2: Base Evo glow & energy trim
    for (const sx of [-0.086, 0.086]) {
      const trimRail = new THREE.Mesh(
        new THREE.BoxGeometry(0.016, 0.022, evoLevel >= 2 ? 0.42 : 0.3),
        new THREE.MeshBasicMaterial({ color: wDef.color, transparent: true, opacity: evoLevel >= 2 ? 0.95 : 0.8 }),
      );
      trimRail.position.set(sx, 0.052, -0.22);
      trimRail.userData.pulse = 1;
      fxGroup.add(trimRail);
    }
    if (evoLevel >= 2) {
      const baseCore = new THREE.Mesh(
        new THREE.OctahedronGeometry(evoLevel >= 7 ? 0.074 : evoLevel >= 5 ? 0.062 : 0.046, 0),
        new THREE.MeshBasicMaterial({ color: wDef.color }),
      );
      baseCore.position.set(0, 0.22 + (evoLevel >= 7 ? 0.03 : 0), -0.16);
      baseCore.userData.spinY = 3.8 + evoLevel * 0.35;
      baseCore.userData.spinX = 1.6 + evoLevel * 0.18;
      baseCore.userData.bobAmp = 0.018 + evoLevel * 0.002;
      baseCore.userData.baseY = 0.22 + (evoLevel >= 7 ? 0.03 : 0);
      fxGroup.add(baseCore);
    }

    // Lv. 3–4: Animated glowing energy fins / rails along barrel
    if (evoLevel >= 3) {
      for (const sx of [-0.115, 0.115]) {
        const energyRail = new THREE.Mesh(
          new THREE.BoxGeometry(0.018, 0.036, evoLevel >= 4 ? 0.48 : 0.36),
          new THREE.MeshBasicMaterial({
            color: evoLevel >= 4 ? weaponSkin.glowColor : wDef.color,
            transparent: true,
            opacity: 0.92,
          }),
        );
        energyRail.position.set(sx, 0.095, -0.26);
        energyRail.rotation.z = sx > 0 ? -0.45 : 0.45;
        energyRail.userData.pulse = 1;
        fxGroup.add(energyRail);
      }
    }

    // Lv. 5–6: Intense pulsing orbiting aura particles around weapon
    if (evoLevel >= 5) {
      const moteCount = evoLevel >= 6 ? 6 : 4;
      for (let i = 0; i < moteCount; i++) {
        const a = (i / moteCount) * Math.PI * 2;
        const mote = new THREE.Mesh(
          new THREE.OctahedronGeometry(evoLevel >= 6 ? 0.032 : 0.025, 0),
          new THREE.MeshBasicMaterial({
            color: i % 2 === 0 ? wDef.color : weaponSkin.glowColor,
            transparent: true,
            opacity: 0.96,
          }),
        );
        const rad = evoLevel >= 6 ? 0.155 : 0.13;
        mote.position.set(Math.cos(a) * rad, muzzleY + Math.sin(a) * rad, -0.26 - (i % 2) * 0.14);
        mote.userData.orbitAngle = a;
        mote.userData.orbitRadius = rad;
        mote.userData.orbitSpeed = (i % 2 === 0 ? 1 : -1) * (3.2 + evoLevel * 0.35);
        mote.userData.baseY = muzzleY;
        mote.userData.pulse = 1;
        fxGroup.add(mote);
      }
    }

    // Lv. 7 (MAX · APEX EVO): Dual counter-rotating orbiting energy rings + outer Apex halo
    if (evoLevel >= 7) {
      for (const dir of [1, -1]) {
        const evoRing = new THREE.Mesh(
          new THREE.TorusGeometry(dir > 0 ? 0.155 : 0.115, 0.016, 8, 26),
          new THREE.MeshBasicMaterial({
            color: dir > 0 ? wDef.color : weaponSkin.glowColor,
            transparent: true,
            opacity: 0.94,
          }),
        );
        evoRing.position.set(0, muzzleY, muzzleZ + 0.22);
        evoRing.userData.spinZ = dir * 5.6;
        evoRing.userData.spinX = dir * 2.1;
        fxGroup.add(evoRing);
      }
      const apexOuter = new THREE.Mesh(
        new THREE.TorusGeometry(0.19, 0.011, 8, 28),
        new THREE.MeshBasicMaterial({
          color: 0xffd62e,
          transparent: true,
          opacity: 0.86,
        }),
      );
      apexOuter.position.set(0, 0.08, -0.22);
      apexOuter.userData.spinY = 4.2;
      apexOuter.userData.spinX = 1.4;
      apexOuter.userData.pulse = 1;
      fxGroup.add(apexOuter);
    }
  }

  // =========================================================================
  // WEAPON SKIN ANIMATED 3D FX (works identically in FPS, 3rd-person, Lobby & Preview!)
  // =========================================================================
  addWeaponSkinFx(fxGroup, weaponSkin, muzzleZ, muzzleY, weaponEnchant);
  addWeaponCharmFx(fxGroup, charmId);

  return { root, fxGroup, muzzleZ, muzzleY, subClass };
}

function addWeaponCharmFx(fxGroup: THREE.Group, charmId: string): void {
  if (!charmId || charmId === 'none') return;
  const charm = getCharmById(charmId);
  if (charm.id === 'none') return;

  const pivot = new THREE.Group();
  pivot.name = `WeaponCharm_${charm.id}`;
  // Mount prominently on the left/side tactical rail so it's clearly visible in FPS viewmodel and Lobby inspect!
  pivot.position.set(-0.072, 0.025, -0.14);
  pivot.userData.swayAmp = 0.22;

  const linkMat = new THREE.MeshBasicMaterial({ color: 0xdbeafe });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0038, 6, 14), linkMat);
  ring.rotation.y = Math.PI / 2;
  pivot.add(ring);

  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.032, 6), linkMat);
  chain.position.y = -0.022;
  pivot.add(chain);

  const bodyMat = new THREE.MeshToonMaterial({
    color: charm.color,
    gradientMap: getToonGradientMap(),
    emissive: charm.glowColor,
    emissiveIntensity: 0.45,
  });
  const glowMat = new THREE.MeshBasicMaterial({ color: charm.glowColor, transparent: true, opacity: 0.9 });
  const outlineMat = getOutlineMaterial();

  let geom: THREE.BufferGeometry;
  if (charm.shape === 'cube') {
    geom = new THREE.BoxGeometry(0.05, 0.05, 0.05);
  } else if (charm.shape === 'orb') {
    geom = new THREE.SphereGeometry(0.03, 10, 8);
  } else if (charm.shape === 'star') {
    geom = new THREE.OctahedronGeometry(0.036, 0);
  } else if (charm.shape === 'crown') {
    geom = new THREE.CylinderGeometry(0.034, 0.024, 0.044, 6);
  } else if (charm.shape === 'skull') {
    geom = new THREE.DodecahedronGeometry(0.032, 0);
  } else {
    geom = new THREE.ConeGeometry(0.026, 0.068, 5);
  }

  const charmMesh = new THREE.Mesh(geom, bodyMat);
  charmMesh.position.y = -0.058;
  const outline = new THREE.Mesh(geom, outlineMat);
  outline.scale.setScalar(1.14);
  outline.userData.isOutline = true;
  charmMesh.add(outline);
  pivot.add(charmMesh);

  const halo = new THREE.Mesh(new THREE.RingGeometry(0.034, 0.044, 14), glowMat);
  halo.position.y = -0.058;
  halo.rotation.y = Math.PI / 2;
  pivot.add(halo);

  fxGroup.add(pivot);
}

function addWeaponSkinFx(
  fxGroup: THREE.Group,
  weaponSkin: WeaponSkinDef,
  muzzleZ: number,
  muzzleY: number,
  weaponEnchant: WeaponEnchantmentId,
): void {
  const glowMat = (col: number, op = 0.9) =>
    new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op });

  const skinId = weaponSkin.id;

  // Muzzle aura ring
  const muzzleRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.068, 0.011, 8, 20),
    glowMat(weaponSkin.glowColor, 0.88),
  );
  muzzleRing.position.set(0, muzzleY, muzzleZ + 0.04);
  muzzleRing.userData.spinZ = 3.6;
  muzzleRing.userData.pulse = 1;
  fxGroup.add(muzzleRing);

  if (skinId === 'solar_gold' || skinId === 'crimson_fury' || skinId === 'leg_goldstorm') {
    for (const sx of [-0.095, 0.095]) {
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(0.018, 0.055, 0.28),
        glowMat(weaponSkin.glowColor, 0.92),
      );
      fin.position.set(sx, 0.055, -0.22);
      fin.rotation.z = sx > 0 ? -0.42 : 0.42;
      fin.userData.pulse = 1;
      fxGroup.add(fin);
    }
    const crownGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.04, 0),
      glowMat(weaponSkin.trimColor, 0.96),
    );
    crownGem.position.set(0, 0.16, -0.18);
    crownGem.userData.spinY = 4.5;
    crownGem.userData.bobAmp = 0.016;
    crownGem.userData.baseY = 0.16;
    fxGroup.add(crownGem);
  } else if (
    skinId === 'void_singularity' ||
    skinId === 'ultraviolet' ||
    skinId === 'bp_neon_vortex_gun' ||
    skinId === 'abyssal_omega' ||
    skinId === 'evo_vortex_core'
  ) {
    for (const dir of [1, -1]) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(dir > 0 ? 0.115 : 0.09, 0.012, 8, 22),
        glowMat(dir > 0 ? weaponSkin.trimColor : weaponSkin.glowColor, 0.9),
      );
      ring.position.set(0, muzzleY, -0.28);
      ring.userData.spinZ = dir * 5.0;
      ring.userData.spinX = dir * 1.9;
      fxGroup.add(ring);
    }
    const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), glowMat(0xffffff, 0.96));
    prism.position.set(0, 0.165, -0.24);
    prism.userData.spinY = 5.2;
    prism.userData.bobAmp = 0.018;
    prism.userData.baseY = 0.165;
    fxGroup.add(prism);
  } else if (skinId === 'arctic_frost') {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const shard = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.032, 0),
        glowMat(i % 2 === 0 ? 0xffffff : 0x7df3ff, 0.94),
      );
      shard.scale.set(0.7, 1.55, 0.7);
      shard.position.set(Math.cos(a) * 0.11, muzzleY + Math.sin(a) * 0.11, -0.3);
      shard.userData.orbitAngle = a;
      shard.userData.orbitRadius = 0.11;
      shard.userData.orbitSpeed = 2.9;
      shard.userData.baseY = muzzleY;
      fxGroup.add(shard);
    }
  } else if (
    skinId === 'magma_core' ||
    skinId === 'toxic_venom' ||
    skinId === 'emerald_viper' ||
    skinId === 'myth_inferno_core'
  ) {
    for (const sx of [-0.088, 0.088]) {
      const vial = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.02, 0.26, 8),
        glowMat(weaponSkin.glowColor, 0.92),
      );
      vial.rotation.x = Math.PI / 2;
      vial.position.set(sx, 0.04, -0.22);
      vial.userData.pulse = 1;
      fxGroup.add(vial);
    }
    for (let i = 0; i < 3; i++) {
      const spark = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.024, 0),
        glowMat(weaponSkin.trimColor, 0.92),
      );
      spark.position.set(0, 0.13, -0.14 - i * 0.11);
      spark.userData.bobAmp = 0.02;
      spark.userData.baseY = 0.135;
      spark.userData.phaseOff = i * 1.4;
      spark.userData.spinY = 4.2;
      fxGroup.add(spark);
    }
  } else if (skinId === 'neon_hyperwave' || skinId === 'skyline_chrome') {
    for (let i = 0; i < 4; i++) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.026, 0.032, 0.034),
        glowMat(i % 2 === 0 ? weaponSkin.glowColor : weaponSkin.trimColor, 0.94),
      );
      bar.position.set(0, 0.145, -0.12 - i * 0.085);
      bar.userData.eqIndex = i;
      bar.userData.baseY = 0.145;
      fxGroup.add(bar);
    }
  } else if (
    skinId === 'celestial_prism' ||
    skinId === 'nebula_supernova' ||
    skinId === 'godly_aether_prism' ||
    skinId === 'evo_starlight_fury'
  ) {
    const prismRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.118, 0.013, 8, 26),
      glowMat(0xffffff, 0.94),
    );
    prismRing.position.set(0, muzzleY, -0.28);
    prismRing.userData.spinZ = 5.4;
    prismRing.userData.spinX = 2.2;
    prismRing.userData.rainbowHue = 0;
    fxGroup.add(prismRing);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.03, 0),
        glowMat(0xffffff, 0.96),
      );
      crystal.scale.set(0.7, 1.5, 0.7);
      crystal.position.set(Math.cos(a) * 0.118, muzzleY + Math.sin(a) * 0.118, -0.28);
      crystal.userData.orbitAngle = a;
      crystal.userData.orbitRadius = 0.118;
      crystal.userData.orbitSpeed = 3.5;
      crystal.userData.baseY = muzzleY;
      crystal.userData.rainbowHue = i * 0.25;
      fxGroup.add(crystal);
    }
  } else if (skinId === 'crimson_dragon' || skinId === 'admin_slayer_gun') {
    for (const sx of [-0.105, 0.105]) {
      const wing = new THREE.Mesh(
        new THREE.BoxGeometry(0.022, 0.072, 0.34),
        glowMat(weaponSkin.glowColor, 0.95),
      );
      wing.position.set(sx, 0.072, -0.22);
      wing.rotation.z = sx > 0 ? -0.48 : 0.48;
      wing.userData.pulse = 1;
      fxGroup.add(wing);
    }
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.044, 0),
      glowMat(weaponSkin.trimColor, 0.98),
    );
    core.position.set(0, 0.175, -0.2);
    core.userData.spinY = 5.6;
    core.userData.bobAmp = 0.02;
    core.userData.baseY = 0.175;
    fxGroup.add(core);
  } else if (skinId === 'cyber_sakura') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const petal = new THREE.Mesh(
        new THREE.BoxGeometry(0.034, 0.016, 0.042),
        glowMat(i % 2 === 0 ? 0xff77cc : 0xffd1ec, 0.94),
      );
      petal.position.set(Math.cos(a) * 0.105, muzzleY + Math.sin(a) * 0.105, -0.28);
      petal.userData.orbitAngle = a;
      petal.userData.orbitRadius = 0.105;
      petal.userData.orbitSpeed = 2.6;
      petal.userData.baseY = muzzleY;
      fxGroup.add(petal);
    }
  } else {
    for (const sx of [-0.078, 0.078]) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.014, 0.02, 0.28),
        glowMat(weaponSkin.glowColor, 0.8),
      );
      strip.position.set(sx, 0.045, -0.24);
      strip.userData.pulse = 1;
      fxGroup.add(strip);
    }
  }

  // Weapon Enchantment Orbiting Runes & Conduit Ring
  if (weaponEnchant !== 'none') {
    const ench = getEnchantmentById(weaponEnchant);
    const enchRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.125, 0.014, 8, 24),
      glowMat(ench.color, 0.92),
    );
    enchRing.position.set(0, muzzleY, muzzleZ + 0.18);
    enchRing.userData.spinZ = -4.2;
    enchRing.userData.pulse = 1;
    fxGroup.add(enchRing);

    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const rune = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.028, 0),
        glowMat(ench.glow ?? ench.color, 0.96),
      );
      rune.scale.set(0.75, 1.4, 0.75);
      rune.position.set(Math.cos(a) * 0.125, muzzleY + Math.sin(a) * 0.125, -0.32);
      rune.userData.orbitAngle = a;
      rune.userData.orbitRadius = 0.125;
      rune.userData.orbitSpeed = -3.8;
      rune.userData.baseY = muzzleY;
      fxGroup.add(rune);
    }
  }
}

export type MeleeSubClass = 'knife' | 'katana' | 'energy_sword' | 'axe' | 'daggers' | 'scythe';

export interface BuiltMeleeModel {
  root: THREE.Group;
  fxGroup: THREE.Group;
  subClass: MeleeSubClass;
  tipY: number;
}

export function resolveMeleeSubClass(meleeId: MeleeWeaponId): MeleeSubClass {
  const id = meleeId.toLowerCase();
  if (id.includes('katana') || id.includes('voidblade')) return 'katana';
  if (id.includes('energy_sword')) return 'energy_sword';
  if (id.includes('axe')) return 'axe';
  if (id.includes('scythe')) return 'scythe';
  if (id.includes('daggers')) return 'daggers';
  if (id.includes('sword')) return 'energy_sword';
  return 'knife';
}

export function buildMelee3DModel(
  meleeId: MeleeWeaponId,
  meleeSkin?: MeleeSkinDef,
  options?: { castShadow?: boolean; outlineScale?: number },
): BuiltMeleeModel {
  const mDef = getMeleeWeaponById(meleeId);
  const skin = meleeSkin ?? getMeleeSkinById('steel_edge');
  const subClass = resolveMeleeSubClass(mDef.id);
  const castShadow = options?.castShadow ?? false;
  const outlineScale = options?.outlineScale ?? 1.07;

  const grad = getToonGradientMap();
  const outlineMat = getOutlineMaterial();

  const useDefBlade = skin.id === 'steel_edge';
  const bladeHex = useDefBlade ? mDef.color : skin.bladeColor;
  const glowHex = useDefBlade ? mDef.glowColor : skin.glowColor;
  const hiltHex = skin.hiltColor;

  const bladeMat = new THREE.MeshToonMaterial({
    color: bladeHex,
    gradientMap: grad,
    emissive: glowHex,
    emissiveIntensity: mDef.rarity === 'Evo' || skin.rarity === 'Evo' ? 0.55 : 0.22,
  });
  const hiltMat = new THREE.MeshToonMaterial({ color: hiltHex, gradientMap: grad });
  const trimMat = new THREE.MeshToonMaterial({ color: 0xffd62e, gradientMap: grad });
  const edgeMat = new THREE.MeshBasicMaterial({ color: glowHex });

  const root = new THREE.Group();
  root.name = `Melee3D_${mDef.id}`;
  const fxGroup = new THREE.Group();
  fxGroup.name = 'MeleeFxGroup';
  root.add(fxGroup);

  const addPart = (
    geom: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
    withOutline = true,
  ): THREE.Mesh => {
    const m = new THREE.Mesh(geom, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = castShadow;
    if (withOutline) {
      const o = new THREE.Mesh(geom, outlineMat);
      o.scale.setScalar(outlineScale);
      o.userData.isOutline = true;
      m.add(o);
    }
    root.add(m);
    return m;
  };

  let tipY = 0.72;

  if (subClass === 'katana') {
    // Sleek wrapped tsuka handle, tsuba guard, curved katana blade + luminous edge
    addPart(new THREE.CylinderGeometry(0.024, 0.026, 0.24, 10), hiltMat, 0, -0.04, 0);
    addPart(new THREE.CylinderGeometry(0.032, 0.028, 0.03, 10), trimMat, 0, -0.16, 0);
    addPart(new THREE.CylinderGeometry(0.068, 0.068, 0.022, 12), trimMat, 0, 0.09, 0);
    addPart(new THREE.BoxGeometry(0.018, 0.64, 0.056), bladeMat, 0, 0.42, -0.01, -0.05, 0, 0);
    addPart(new THREE.BoxGeometry(0.01, 0.62, 0.016), edgeMat, 0, 0.42, -0.042, -0.05, 0, 0, false);
    addPart(new THREE.ConeGeometry(0.034, 0.14, 4), bladeMat, 0, 0.78, -0.034, -0.08, Math.PI / 4, 0);
    tipY = 0.85;
  } else if (subClass === 'energy_sword') {
    // Twin-prong sci-fi plasma blade with central emitter core
    addPart(new THREE.BoxGeometry(0.046, 0.2, 0.072), hiltMat, 0, 0, 0);
    addPart(new THREE.BoxGeometry(0.065, 0.04, 0.14), trimMat, 0, 0.11, 0);
    addPart(new THREE.OctahedronGeometry(0.036, 0), edgeMat, 0, 0.15, 0, 0, 0, 0, false);
    for (const sz of [-0.048, 0.048]) {
      addPart(new THREE.BoxGeometry(0.02, 0.54, 0.034), bladeMat, 0, 0.41, sz, 0, 0, 0);
      addPart(new THREE.ConeGeometry(0.024, 0.14, 4), edgeMat, 0, 0.72, sz, 0, Math.PI / 4, 0, false);
    }
    tipY = 0.79;
  } else if (subClass === 'axe') {
    // Heavy cyber war-axe with long haft and twin crescent blades
    addPart(new THREE.CylinderGeometry(0.024, 0.028, 0.76, 10), hiltMat, 0, 0.24, 0);
    addPart(new THREE.CylinderGeometry(0.038, 0.038, 0.05, 10), trimMat, 0, -0.14, 0);
    addPart(new THREE.BoxGeometry(0.05, 0.16, 0.14), hiltMat, 0, 0.56, 0);
    for (const sz of [-0.14, 0.14]) {
      addPart(new THREE.BoxGeometry(0.022, 0.26, 0.15), bladeMat, 0, 0.57, sz, sz > 0 ? 0.18 : -0.18, 0, 0);
      addPart(new THREE.BoxGeometry(0.012, 0.27, 0.022), edgeMat, 0, 0.57, sz * 1.48, sz > 0 ? 0.18 : -0.18, 0, 0, false);
    }
    tipY = 0.72;
  } else if (subClass === 'scythe') {
    // Tall reaper war-scythe with crescent energy blade
    addPart(new THREE.CylinderGeometry(0.022, 0.025, 0.88, 10), hiltMat, 0, 0.3, 0);
    addPart(new THREE.OctahedronGeometry(0.052, 0), edgeMat, 0, 0.75, 0, 0, 0, 0, false);
    addPart(new THREE.BoxGeometry(0.022, 0.09, 0.42), bladeMat, 0, 0.72, -0.18, 0.25, 0, 0);
    addPart(new THREE.BoxGeometry(0.012, 0.035, 0.44), edgeMat, 0, 0.67, -0.19, 0.25, 0, 0, false);
    addPart(new THREE.ConeGeometry(0.042, 0.18, 4), bladeMat, 0, 0.62, -0.38, -Math.PI * 0.72, 0, 0);
    tipY = 0.78;
  } else if (subClass === 'daggers') {
    // Compact dual-edge tactical assassin dagger with knuckle guard
    addPart(new THREE.CylinderGeometry(0.022, 0.024, 0.18, 8), hiltMat, 0, -0.02, 0);
    addPart(new THREE.BoxGeometry(0.042, 0.024, 0.12), trimMat, 0, 0.08, 0);
    addPart(new THREE.BoxGeometry(0.018, 0.34, 0.052), bladeMat, 0, 0.27, 0);
    addPart(new THREE.BoxGeometry(0.01, 0.34, 0.016), edgeMat, 0, 0.27, -0.028, 0, 0, 0, false);
    addPart(new THREE.ConeGeometry(0.032, 0.12, 4), edgeMat, 0, 0.49, 0, 0, Math.PI / 4, 0, false);
    tipY = 0.55;
  } else {
    // Tactical Knife
    addPart(new THREE.CylinderGeometry(0.024, 0.026, 0.2, 8), hiltMat, 0, -0.02, 0);
    addPart(new THREE.BoxGeometry(0.052, 0.026, 0.11), trimMat, 0, 0.09, 0);
    addPart(new THREE.BoxGeometry(0.018, 0.36, 0.062), bladeMat, 0, 0.28, -0.005);
    addPart(new THREE.BoxGeometry(0.01, 0.35, 0.016), edgeMat, 0, 0.28, -0.038, 0, 0, 0, false);
    addPart(new THREE.ConeGeometry(0.036, 0.12, 4), bladeMat, 0, 0.51, -0.01, -0.1, Math.PI / 4, 0);
    tipY = 0.57;
  }

  // Evo / Mythic orbiting runes & aura along the blade
  const isEvo = mDef.rarity === 'Evo' || skin.rarity === 'Evo';
  const isHighTier = isEvo || mDef.rarity === 'Godly' || mDef.rarity === 'Mythic' || skin.rarity === 'Godly';
  if (isHighTier) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(isEvo ? 0.11 : 0.085, 0.012, 8, 22),
      new THREE.MeshBasicMaterial({ color: glowHex, transparent: true, opacity: 0.9 }),
    );
    ring.position.set(0, 0.32, 0);
    ring.userData.spinY = 4.2;
    ring.userData.spinX = 1.6;
    ring.userData.pulse = 1;
    fxGroup.add(ring);

    const shardCount = isEvo ? 4 : 2;
    for (let i = 0; i < shardCount; i++) {
      const a = (i / shardCount) * Math.PI * 2;
      const mote = new THREE.Mesh(
        new THREE.OctahedronGeometry(isEvo ? 0.028 : 0.02, 0),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? glowHex : 0xffd62e, transparent: true, opacity: 0.95 }),
      );
      mote.position.set(Math.cos(a) * 0.11, 0.36, Math.sin(a) * 0.11);
      mote.userData.orbitAngle = a;
      mote.userData.orbitRadius = 0.11;
      mote.userData.orbitSpeed = 3.8;
      mote.userData.orbitXZ = true;
      mote.userData.baseY = 0.36;
      mote.userData.bobAmp = 0.08;
      mote.userData.phaseOff = i * 1.1;
      fxGroup.add(mote);
    }
  }

  return { root, fxGroup, subClass, tipY };
}

