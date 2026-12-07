import type {
  AccessoryId,
  BadgeDef,
  BattlePassReward,
  BodyStyle,
  EggTierDef,
  EnchantmentDef,
  HairHelmetId,
  OutfitType,
  PantsType,
  PetDef,
  SkinDef,
  SpellDef,
  TrailDef,
  WeaponId,
  WeaponSkinDef,
} from '../types';

let svgUid = 1;
function uid(prefix: string): string {
  svgUid += 1;
  return `${prefix}_${svgUid}`;
}

export function hexStr(c: number): string {
  return `#${(c & 0xffffff).toString(16).padStart(6, '0')}`;
}

export function renderEggSvg(egg: EggTierDef): string {
  const g1 = uid('egg_g');
  const g2 = uid('egg_rim');
  const g3 = uid('egg_spec');
  const c1 = hexStr(egg.color);
  const c2 = hexStr(egg.accent);
  const pat = hexStr(egg.patternColor ?? egg.accent);
  return `
  <svg viewBox="0 0 88 96" width="100%" height="100%" aria-hidden="true" style="filter:drop-shadow(0 6px 10px rgba(0,0,0,0.55))">
    <defs>
      <radialGradient id="${g1}" cx="32%" cy="24%" r="74%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="22%" stop-color="${c1}"/>
        <stop offset="72%" stop-color="${pat}"/>
        <stop offset="100%" stop-color="#0b1024"/>
      </radialGradient>
      <linearGradient id="${g2}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c2}" stop-opacity="0.9"/>
        <stop offset="50%" stop-color="#ffffff" stop-opacity="0.15"/>
        <stop offset="100%" stop-color="${c2}" stop-opacity="0.85"/>
      </linearGradient>
      <radialGradient id="${g3}" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <!-- 3D Pedestal Glow & Ground Shadow -->
    <ellipse cx="44" cy="84" rx="28" ry="7" fill="${c2}" opacity="0.28"/>
    <ellipse cx="44" cy="83" rx="22" ry="5" fill="#070a14" opacity="0.72"/>
    <!-- 3D Volumetric Egg Shell -->
    <path d="M44 7 C64 7, 73 35, 72 58 C71 75, 60 83, 44 83 C28 83, 17 75, 16 58 C15 35, 24 7, 44 7 Z"
      fill="url(#${g1})" stroke="#0b0e18" stroke-width="4"/>
    <!-- Inner 3D Rim Fresnel -->
    <path d="M44 10 C61 10, 69 36, 68 57 C67 72, 57 79, 44 79 C31 79, 21 72, 20 57 C19 36, 27 10, 44 10 Z"
      fill="none" stroke="url(#${g2})" stroke-width="3.2"/>
    <!-- Equatorial Energy Seam -->
    <path d="M18 50 Q31 40 44 51 Q57 40 70 50" fill="none" stroke="${c2}" stroke-width="4.2" stroke-linecap="round" opacity="0.92"/>
    <path d="M21 60 Q44 69 67 60" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" opacity="0.45"/>
    <!-- 3D Glossy Specular Highlight -->
    <ellipse cx="32" cy="27" rx="9" ry="14" transform="rotate(-18 32 27)" fill="url(#${g3})"/>
    <circle cx="28" cy="23" r="3.6" fill="#ffffff" opacity="0.92"/>
    <circle cx="56" cy="63" r="4.2" fill="${c2}" stroke="#0b0e18" stroke-width="2"/>
    <circle cx="31" cy="64" r="3.2" fill="${c2}" stroke="#0b0e18" stroke-width="2"/>
  </svg>`;
}

export function renderPetSvg(pet: PetDef): string {
  const g1 = uid('pet_g');
  const p = hexStr(pet.primaryColor);
  const a = hexStr(pet.accentColor);
  const gl = hexStr(pet.glowColor);
  const isMythic = pet.rarity === 'Mythic';
  const isEpic = pet.rarity === 'Epic';
  const arch = pet.archetype ?? 'beast';
  const wingsSvg =
    arch === 'avian'
      ? `<path d="M23 48 C6 36, 5 18, 17 16 C23 21, 28 31, 27 42 Z" fill="${a}" stroke="#0f121d" stroke-width="3"/>
         <path d="M61 48 C78 36, 79 18, 67 16 C61 21, 56 31, 57 42 Z" fill="${a}" stroke="#0f121d" stroke-width="3"/>`
      : arch === 'dragon'
        ? `<path d="M24 44 L7 24 L14 42 L10 52 L26 48 Z" fill="${a}" stroke="#0f121d" stroke-width="3" stroke-linejoin="round"/>
           <path d="M60 44 L77 24 L70 42 L74 52 L58 48 Z" fill="${a}" stroke="#0f121d" stroke-width="3" stroke-linejoin="round"/>`
        : arch === 'seraph'
          ? `<path d="M24 46 C7 38, 6 16, 18 14 C24 20, 29 32, 27 42 Z" fill="#ffffff" stroke="#0f121d" stroke-width="3"/>
             <path d="M60 46 C77 38, 78 16, 66 14 C60 20, 55 32, 57 42 Z" fill="#ffffff" stroke="#0f121d" stroke-width="3"/>
             <ellipse cx="42" cy="17" rx="15" ry="4.5" fill="none" stroke="${gl}" stroke-width="3"/>`
          : `<path d="M22 44 C10 34, 8 22, 18 20 C24 24, 28 32, 28 40 Z" fill="${a}" stroke="#0f121d" stroke-width="3"/>
             <path d="M62 44 C74 34, 76 22, 66 20 C60 24, 56 32, 56 40 Z" fill="${a}" stroke="#0f121d" stroke-width="3"/>`;
  const headCrownSvg =
    arch === 'avian'
      ? `<polygon points="42,14 35,28 49,28" fill="${gl}" stroke="#0f121d" stroke-width="2.8" stroke-linejoin="round"/>`
      : arch === 'dragon'
        ? `<polygon points="28,28 19,10 36,21" fill="${a}" stroke="#0f121d" stroke-width="3" stroke-linejoin="round"/>
           <polygon points="56,28 65,10 48,21" fill="${a}" stroke="#0f121d" stroke-width="3" stroke-linejoin="round"/>`
        : arch === 'seraph'
          ? ''
          : `<polygon points="27,26 22,10 35,20" fill="${isEpic || isMythic ? gl : p}" stroke="#0f121d" stroke-width="3" stroke-linejoin="round"/>
             <polygon points="57,26 62,10 49,20" fill="${isEpic || isMythic ? gl : p}" stroke="#0f121d" stroke-width="3" stroke-linejoin="round"/>`;
  const mouthSvg =
    arch === 'avian'
      ? `<polygon points="37,51 47,51 42,59" fill="#ffd62e" stroke="#0f121d" stroke-width="2.3" stroke-linejoin="round"/>`
      : `<path d="M38 54 Q42 58 46 54" fill="none" stroke="#0f121d" stroke-width="2.5" stroke-linecap="round"/>`;
  return `
  <svg viewBox="0 0 84 84" width="100%" height="100%" aria-hidden="true">
    <defs>
      <radialGradient id="${g1}" cx="40%" cy="35%" r="65%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.85"/>
        <stop offset="48%" stop-color="${p}"/>
        <stop offset="100%" stop-color="${a}"/>
      </radialGradient>
    </defs>
    <circle cx="42" cy="44" r="34" fill="${gl}" opacity="0.18"/>
    ${isMythic ? `<circle cx="42" cy="42" r="31" fill="none" stroke="${gl}" stroke-width="2.5" stroke-dasharray="6 4"/>` : ''}
    ${wingsSvg}
    ${headCrownSvg}
    <!-- Body/Head -->
    <ellipse cx="42" cy="47" rx="21" ry="20" fill="url(#${g1})" stroke="#0f121d" stroke-width="3.5"/>
    <!-- Visor/Eyes -->
    <ellipse cx="34" cy="45" rx="4.2" ry="5" fill="#0f121d"/>
    <ellipse cx="50" cy="45" rx="4.2" ry="5" fill="#0f121d"/>
    <circle cx="35.2" cy="43.5" r="1.8" fill="${gl}"/>
    <circle cx="51.2" cy="43.5" r="1.8" fill="${gl}"/>
    ${mouthSvg}
    ${isMythic ? `<polygon points="42,7 45,14 52,14 46,18 48,25 42,21 36,25 38,18 32,14 39,14" fill="#ffd62e" stroke="#0f121d" stroke-width="2"/>` : ''}
  </svg>`;
}

export function renderGemSvg(): string {
  const g1 = uid('gem_g');
  return `
  <svg viewBox="0 0 80 80" width="100%" height="100%" aria-hidden="true">
    <defs>
      <linearGradient id="${g1}" x1="18%" y1="12%" x2="82%" y2="88%">
        <stop offset="0%" stop-color="#e0f9ff"/>
        <stop offset="45%" stop-color="#24e5ff"/>
        <stop offset="100%" stop-color="#0284c7"/>
      </linearGradient>
    </defs>
    <polygon points="24,14 56,14 70,32 40,68 10,32" fill="url(#${g1})" stroke="#0f121d" stroke-width="4" stroke-linejoin="round"/>
    <polygon points="24,14 56,14 50,32 30,32" fill="#ffffff" opacity="0.52"/>
    <polyline points="10,32 70,32" stroke="#0f121d" stroke-width="2.5"/>
    <polyline points="30,32 40,68 50,32" fill="none" stroke="#0f121d" stroke-width="2.5" stroke-linejoin="round"/>
    <polygon points="24,14 30,32 10,32" fill="#7df9ff" opacity="0.55"/>
  </svg>`;
}

export function renderArmorSvg(tier: number, primaryHex = '#24e5ff', isPlate = false): string {
  const g1 = uid('arm_g');
  if (isPlate) {
    return `
    <svg viewBox="0 0 80 80" width="100%" height="100%" aria-hidden="true">
      <defs>
        <linearGradient id="${g1}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="50%" stop-color="${primaryHex}"/>
          <stop offset="100%" stop-color="#1e293b"/>
        </linearGradient>
      </defs>
      <polygon points="20,16 60,16 64,62 40,70 16,62" fill="url(#${g1})" stroke="#0f121d" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="27,24 53,24 55,54 40,60 25,54" fill="none" stroke="#ffffff" stroke-opacity="0.65" stroke-width="2.5"/>
      <text x="40" y="47" text-anchor="middle" font-size="16" font-weight="900" fill="#0f121d">T${tier}</text>
    </svg>`;
  }
  return `
  <svg viewBox="0 0 80 80" width="100%" height="100%" aria-hidden="true">
    <defs>
      <linearGradient id="${g1}" x1="15%" y1="10%" x2="85%" y2="90%">
        <stop offset="0%" stop-color="#f8fbff"/>
        <stop offset="42%" stop-color="${primaryHex}"/>
        <stop offset="100%" stop-color="#1e2538"/>
      </linearGradient>
    </defs>
    <path d="M40 9 L66 19 L63 46 C61 60 51 69 40 73 C29 69 19 60 17 46 L14 19 Z"
      fill="url(#${g1})" stroke="#0f121d" stroke-width="4" stroke-linejoin="round"/>
    <path d="M40 16 L58 23 L56 44 C54 54 47 61 40 64 C33 61 26 54 24 44 L22 23 Z"
      fill="none" stroke="#ffffff" stroke-opacity="0.55" stroke-width="2.4"/>
    <circle cx="40" cy="40" r="10" fill="#ffd62e" stroke="#0f121d" stroke-width="2.5"/>
  </svg>`;
}

export function renderSkinSvg(skin: SkinDef, outfitType: OutfitType = 'jacket'): string {
  const base = renderOutfitSvg(outfitType, skin.primary, skin.secondary, skin.accent, skin.visor);
  if (!skin.specialFx) return base;
  const auraHex = hexStr(skin.visor);
  const accHex = hexStr(skin.accent);
  const fxOverlay = `
    <circle cx="42" cy="42" r="37" fill="none" stroke="${auraHex}" stroke-width="2.5" stroke-dasharray="5 4"/>
    <polygon points="42,4 45,11 52,11 46,15 48,22 42,18 36,22 38,15 32,11 39,11" fill="${accHex}" stroke="#0f121d" stroke-width="1.8"/>
    <circle cx="14" cy="24" r="3" fill="${auraHex}"/>
    <circle cx="70" cy="24" r="3" fill="${auraHex}"/>
  `;
  return base.replace('</svg>', `${fxOverlay}</svg>`);
}

export function renderOutfitSvg(
  outfitType: OutfitType,
  topCol: number,
  secCol: number,
  accCol: number,
  visorCol = accCol,
): string {
  const cTop = hexStr(topCol);
  const cSec = hexStr(secCol);
  const cAcc = hexStr(accCol);
  const cVis = hexStr(visorCol);

  let torsoShape = `
    <path d="M22 28 L32 22 L52 22 L62 28 L68 48 L57 52 L55 38 L55 68 L29 68 L29 38 L27 52 L16 48 Z"
      fill="${cTop}" stroke="#0f121d" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M35 22 L42 36 L49 22 Z" fill="${cSec}" stroke="#0f121d" stroke-width="2.5"/>
    <rect x="31" y="57" width="22" height="6" rx="2" fill="${cAcc}" stroke="#0f121d" stroke-width="2"/>
  `;

  if (outfitType === 'dress') {
    torsoShape = `
      <path d="M26 24 L34 20 L50 20 L58 24 L62 42 L53 44 L51 34 L63 72 L21 72 L33 34 L31 44 L22 42 Z"
        fill="${cTop}" stroke="#0f121d" stroke-width="3.5" stroke-linejoin="round"/>
      <rect x="31" y="42" width="22" height="6" rx="2" fill="${cAcc}" stroke="#0f121d" stroke-width="2.2"/>
      <path d="M34 20 L42 29 L50 20" fill="${cSec}" stroke="#0f121d" stroke-width="2"/>
    `;
  } else if (outfitType === 'ballgown') {
    torsoShape = `
      <path d="M31 20 L53 20 L52 38 L71 73 L13 73 L32 38 Z"
        fill="${cTop}" stroke="#0f121d" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M23 56 Q42 64 61 56" fill="none" stroke="${cAcc}" stroke-width="3.5" stroke-linecap="round"/>
      <rect x="31" y="36" width="22" height="5" rx="2" fill="${cAcc}" stroke="#0f121d" stroke-width="2"/>
      <polygon points="42,24 46,30 42,36 38,30" fill="${cVis}" stroke="#0f121d" stroke-width="2"/>
    `;
  } else if (outfitType === 'sundress') {
    torsoShape = `
      <line x1="33" y1="17" x2="33" y2="25" stroke="${cAcc}" stroke-width="3"/>
      <line x1="51" y1="17" x2="51" y2="25" stroke="${cAcc}" stroke-width="3"/>
      <path d="M31 24 L53 24 L52 40 L63 69 L21 69 L32 40 Z"
        fill="${cTop}" stroke="#0f121d" stroke-width="3.5" stroke-linejoin="round"/>
      <rect x="31" y="39" width="22" height="5" rx="2" fill="${cSec}" stroke="#0f121d" stroke-width="2"/>
      <path d="M24 61 L60 61" stroke="${cAcc}" stroke-width="3.2"/>
    `;
  } else if (outfitType === 'tactical_dress') {
    torsoShape = `
      <path d="M23 26 L33 21 L51 21 L61 26 L64 42 L53 43 L62 70 L22 70 L31 43 L20 42 Z"
        fill="${cTop}" stroke="#0f121d" stroke-width="3.5" stroke-linejoin="round"/>
      <rect x="19" y="22" width="12" height="10" rx="3" fill="${cSec}" stroke="#0f121d" stroke-width="2.5"/>
      <rect x="53" y="22" width="12" height="10" rx="3" fill="${cSec}" stroke="#0f121d" stroke-width="2.5"/>
      <rect x="30" y="41" width="24" height="6" rx="2" fill="${cAcc}" stroke="#0f121d" stroke-width="2.2"/>
    `;
  } else if (outfitType === 'cyber_kimono') {
    torsoShape = `
      <path d="M16 30 L32 21 L52 21 L68 30 L72 52 L57 52 L60 72 L24 72 L27 52 L12 52 Z"
        fill="${cTop}" stroke="#0f121d" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M33 21 L50 42 M51 21 L34 42" stroke="${cAcc}" stroke-width="4" stroke-linecap="round"/>
      <rect x="29" y="42" width="26" height="8" rx="2" fill="${cSec}" stroke="#0f121d" stroke-width="2.2"/>
    `;
  } else if (outfitType === 'crop_jacket') {
    torsoShape = `
      <path d="M22 27 L32 22 L52 22 L62 27 L67 48 L56 50 L54 38 L54 51 L30 51 L30 38 L28 50 L17 48 Z"
        fill="${cTop}" stroke="#0f121d" stroke-width="3.5" stroke-linejoin="round"/>
      <rect x="33" y="51" width="18" height="14" rx="2" fill="${cSec}" stroke="#0f121d" stroke-width="2.5"/>
      <path d="M34 23 L42 35 L50 23" fill="${cAcc}" stroke="#0f121d" stroke-width="2"/>
    `;
  } else if (outfitType === 'neon_hoodie') {
    torsoShape = `
      <path d="M18 28 L31 22 L53 22 L66 28 L70 53 L57 55 L56 41 L57 70 L27 70 L28 41 L27 55 L14 53 Z"
        fill="${cTop}" stroke="#0f121d" stroke-width="3.5" stroke-linejoin="round"/>
      <ellipse cx="42" cy="21" rx="15" ry="7" fill="${cAcc}" stroke="#0f121d" stroke-width="3"/>
      <polygon points="42,34 50,44 42,54 34,44" fill="${cVis}" stroke="#0f121d" stroke-width="2"/>
    `;
  } else if (outfitType === 'armor' || outfitType === 'tactical_ops') {
    torsoShape = `
      <path d="M16 27 L30 20 L54 20 L68 27 L64 46 L55 44 L54 68 L30 68 L29 44 L20 46 Z"
        fill="${cTop}" stroke="#0f121d" stroke-width="3.5" stroke-linejoin="round"/>
      <rect x="13" y="21" width="16" height="14" rx="4" fill="${cAcc}" stroke="#0f121d" stroke-width="3"/>
      <rect x="55" y="21" width="16" height="14" rx="4" fill="${cAcc}" stroke="#0f121d" stroke-width="3"/>
      <polygon points="31,26 53,26 49,47 35,47" fill="${cSec}" stroke="#0f121d" stroke-width="2.5"/>
      <circle cx="42" cy="36" r="5" fill="${cVis}" stroke="#0f121d" stroke-width="2"/>
    `;
  } else if (outfitType === 'cyber_suit' || outfitType === 'cyber_ninja') {
    torsoShape = `
      <path d="M23 26 L33 21 L51 21 L61 26 L66 49 L56 51 L54 39 L53 69 L31 69 L30 39 L28 51 L18 49 Z"
        fill="${cTop}" stroke="#0f121d" stroke-width="3.5" stroke-linejoin="round"/>
      <circle cx="42" cy="39" r="8" fill="${cVis}" stroke="#0f121d" stroke-width="2.5"/>
      <path d="M28 24 L28 66 M56 24 L56 66" stroke="${cAcc}" stroke-width="3" stroke-linecap="round"/>
    `;
  } else if (outfitType === 'trench_coat' || outfitType === 'samurai_vest') {
    torsoShape = `
      <path d="M20 26 L31 20 L53 20 L64 26 L68 50 L57 52 L59 73 L25 73 L27 52 L16 50 Z"
        fill="${cTop}" stroke="#0f121d" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M33 20 L42 38 L51 20" fill="${cSec}" stroke="#0f121d" stroke-width="2.2"/>
      <rect x="28" y="45" width="28" height="6" rx="2" fill="${cAcc}" stroke="#0f121d" stroke-width="2"/>
    `;
  } else if (outfitType === 'hoodie') {
    torsoShape = `
      <path d="M22 27 L32 22 L52 22 L62 27 L67 51 L56 53 L55 40 L55 68 L29 68 L29 40 L28 53 L17 51 Z"
        fill="${cTop}" stroke="#0f121d" stroke-width="3.5" stroke-linejoin="round"/>
      <ellipse cx="42" cy="21" rx="14" ry="7" fill="${cTop}" stroke="#0f121d" stroke-width="3"/>
      <rect x="33" y="51" width="18" height="11" rx="4" fill="${cSec}" stroke="#0f121d" stroke-width="2.2"/>
      <line x1="39" y1="26" x2="39" y2="38" stroke="${cAcc}" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="45" y1="26" x2="45" y2="38" stroke="${cAcc}" stroke-width="2.5" stroke-linecap="round"/>
    `;
  } else if (outfitType === 'shirt') {
    torsoShape = `
      <path d="M23 26 L33 22 L51 22 L61 26 L66 39 L55 42 L54 68 L30 68 L29 42 L18 39 Z"
        fill="${cTop}" stroke="#0f121d" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M34 22 Q42 30 50 22" fill="none" stroke="${cSec}" stroke-width="3"/>
      <polygon points="42,34 49,42 42,50 35,42" fill="${cAcc}" stroke="#0f121d" stroke-width="2"/>
    `;
  }

  return `
  <svg viewBox="0 0 84 84" width="100%" height="100%" aria-hidden="true">
    <circle cx="42" cy="44" r="33" fill="${cAcc}" opacity="0.14"/>
    ${torsoShape}
  </svg>`;
}

export function renderPantsSvg(pantsType: PantsType, bottomCol: number, accCol: number, skinCol: number): string {
  const cBot = hexStr(bottomCol);
  const cAcc = hexStr(accCol);
  const cSkin = hexStr(skinCol);

  if (pantsType === 'skirt') {
    return `
    <svg viewBox="0 0 84 84" width="100%" height="100%" aria-hidden="true">
      <rect x="28" y="48" width="10" height="26" rx="4" fill="${cSkin}" stroke="#0f121d" stroke-width="3"/>
      <rect x="46" y="48" width="10" height="26" rx="4" fill="${cSkin}" stroke="#0f121d" stroke-width="3"/>
      <path d="M26 20 L58 20 L67 52 L17 52 Z" fill="${cBot}" stroke="#0f121d" stroke-width="3.5" stroke-linejoin="round"/>
      <rect x="25" y="18" width="34" height="7" rx="2" fill="${cAcc}" stroke="#0f121d" stroke-width="2.5"/>
    </svg>`;
  }
  if (pantsType === 'shorts') {
    return `
    <svg viewBox="0 0 84 84" width="100%" height="100%" aria-hidden="true">
      <rect x="27" y="44" width="11" height="30" rx="4" fill="${cSkin}" stroke="#0f121d" stroke-width="3"/>
      <rect x="46" y="44" width="11" height="30" rx="4" fill="${cSkin}" stroke="#0f121d" stroke-width="3"/>
      <path d="M24 18 L60 18 L62 48 L45 48 L42 35 L39 48 L22 48 Z" fill="${cBot}" stroke="#0f121d" stroke-width="3.5" stroke-linejoin="round"/>
      <rect x="24" y="18" width="36" height="6" rx="2" fill="${cAcc}" stroke="#0f121d" stroke-width="2.2"/>
    </svg>`;
  }
  const extra =
    pantsType === 'cargo'
      ? `<rect x="19" y="38" width="8" height="14" rx="2" fill="${cAcc}" stroke="#0f121d" stroke-width="2"/>
         <rect x="57" y="38" width="8" height="14" rx="2" fill="${cAcc}" stroke="#0f121d" stroke-width="2"/>`
      : pantsType === 'cyber_leggings'
        ? `<line x1="27" y1="24" x2="25" y2="68" stroke="${cAcc}" stroke-width="3.5" stroke-linecap="round"/>
           <line x1="57" y1="24" x2="59" y2="68" stroke="${cAcc}" stroke-width="3.5" stroke-linecap="round"/>`
        : `<rect x="24" y="18" width="36" height="6" rx="2" fill="${cAcc}" stroke="#0f121d" stroke-width="2"/>`;
  return `
  <svg viewBox="0 0 84 84" width="100%" height="100%" aria-hidden="true">
    <path d="M24 18 L60 18 L62 72 L46 72 L42 40 L38 72 L22 72 Z" fill="${cBot}" stroke="#0f121d" stroke-width="3.5" stroke-linejoin="round"/>
    ${extra}
  </svg>`;
}

export function renderHairSvg(hairId: HairHelmetId, hairCol: number, topCol: number, accCol: number): string {
  const cHair = hexStr(hairCol);
  const cTop = hexStr(topCol);
  const cAcc = hexStr(accCol);
  let hairLayer = '';
  if (hairId === 'helmet') {
    hairLayer = `
      <path d="M21 44 C21 20, 63 20, 63 44 L61 60 L23 60 Z" fill="${cTop}" stroke="#0f121d" stroke-width="3.5"/>
      <rect x="25" y="35" width="34" height="14" rx="5" fill="${cAcc}" stroke="#0f121d" stroke-width="2.5"/>`;
  } else if (hairId === 'spiky_hair') {
    hairLayer = `
      <circle cx="42" cy="46" r="18" fill="#e5b28a" stroke="#0f121d" stroke-width="3"/>
      <path d="M20 38 L16 20 L31 28 L40 10 L49 27 L66 17 L61 37 Z" fill="${cHair}" stroke="#0f121d" stroke-width="3" stroke-linejoin="round"/>`;
  } else if (hairId === 'ponytail') {
    hairLayer = `
      <circle cx="42" cy="47" r="17" fill="#e5b28a" stroke="#0f121d" stroke-width="3"/>
      <path d="M24 42 C24 22, 58 22, 58 42 Z" fill="${cHair}" stroke="#0f121d" stroke-width="3"/>
      <path d="M54 28 C72 24, 74 52, 62 64 C56 54, 54 42, 54 28 Z" fill="${cHair}" stroke="#0f121d" stroke-width="3"/>`;
  } else if (hairId === 'bob_cut') {
    hairLayer = `
      <circle cx="42" cy="47" r="16" fill="#e5b28a" stroke="#0f121d" stroke-width="3"/>
      <path d="M20 56 C19 20, 65 20, 64 56 L55 56 C55 37, 29 37, 29 56 Z" fill="${cHair}" stroke="#0f121d" stroke-width="3.2" stroke-linejoin="round"/>`;
  } else if (hairId === 'mohawk') {
    hairLayer = `
      <circle cx="42" cy="48" r="17" fill="#e5b28a" stroke="#0f121d" stroke-width="3"/>
      <path d="M36 33 L33 11 L42 16 L51 11 L48 33 Z" fill="${cHair}" stroke="#0f121d" stroke-width="3" stroke-linejoin="round"/>`;
  } else if (hairId === 'tactical_beret') {
    hairLayer = `
      <circle cx="42" cy="49" r="16" fill="#e5b28a" stroke="#0f121d" stroke-width="3"/>
      <path d="M22 36 C20 20, 62 18, 65 32 L54 40 L22 38 Z" fill="${cTop}" stroke="#0f121d" stroke-width="3.2" stroke-linejoin="round"/>
      <circle cx="48" cy="28" r="4" fill="${cAcc}" stroke="#0f121d" stroke-width="2"/>`;
  } else if (hairId === 'cyber_visor_hair') {
    hairLayer = `
      <circle cx="42" cy="47" r="17" fill="#e5b28a" stroke="#0f121d" stroke-width="3"/>
      <path d="M23 39 C23 20, 61 20, 61 39 Z" fill="${cHair}" stroke="#0f121d" stroke-width="3"/>
      <rect x="24" y="38" width="36" height="11" rx="4" fill="${cAcc}" stroke="#0f121d" stroke-width="2.5"/>`;
  } else {
    hairLayer = `
      <rect x="22" y="25" width="40" height="34" rx="8" fill="${cTop}" stroke="#0f121d" stroke-width="3.5"/>
      <polygon points="22,34 11,17 26,24" fill="${cAcc}" stroke="#0f121d" stroke-width="2.5"/>
      <polygon points="62,34 73,17 58,24" fill="${cAcc}" stroke="#0f121d" stroke-width="2.5"/>
      <rect x="27" y="37" width="30" height="10" rx="4" fill="${cAcc}" stroke="#0f121d" stroke-width="2"/>`;
  }
  return `<svg viewBox="0 0 84 84" width="100%" height="100%" aria-hidden="true">${hairLayer}</svg>`;
}

export function renderBodyStyleSvg(bodyStyle: BodyStyle, skinCol: number, topCol: number): string {
  const cSkin = hexStr(skinCol);
  const cTop = hexStr(topCol);
  const w = bodyStyle === 'female' ? 20 : 28;
  const x = 42 - w / 2;
  return `
  <svg viewBox="0 0 84 84" width="100%" height="100%" aria-hidden="true">
    <circle cx="42" cy="21" r="11" fill="${cSkin}" stroke="#0f121d" stroke-width="3"/>
    <rect x="${x}" y="34" width="${w}" height="24" rx="6" fill="${cTop}" stroke="#0f121d" stroke-width="3"/>
    <rect x="30" y="58" width="9" height="18" rx="3" fill="#232d4b" stroke="#0f121d" stroke-width="2.5"/>
    <rect x="45" y="58" width="9" height="18" rx="3" fill="#232d4b" stroke="#0f121d" stroke-width="2.5"/>
  </svg>`;
}

export function renderWeaponSvg(weaponId: WeaponId, ws: WeaponSkinDef, isEvo = false): string {
  const body = hexStr(ws.bodyColor);
  const trim = hexStr(ws.trimColor);
  const glow = hexStr(ws.glowColor);
  const wLower = weaponId.toLowerCase();
  const isGatling = wLower.includes('minigun') || wLower.includes('gatling') || wLower.includes('vortex_storm');
  const isRail = wLower === 'sniper' || wLower.includes('rail') || wLower.includes('divine') || wLower.includes('celestial') || wLower.includes('astral') || wLower.includes('eclipse') || wLower.includes('glacier');
  const isSniper = isRail || wLower.includes('lance') || wLower.includes('bolt') || wLower.includes('marksman') || wLower.includes('longbow') || wLower.includes('barrett') || wLower.includes('phoenix') || wLower.includes('spectre');
  const isHeavySg = wLower.includes('olympus') || wLower.includes('hypernova') || wLower.includes('dragon') || wLower.includes('flak') || wLower.includes('abyss') || wLower.includes('thunder');
  const isShotgun = isHeavySg || wLower === 'shotgun' || wLower.includes('scatter') || wLower.includes('breacher') || wLower.includes('sweeper') || wLower.includes('brawler') || wLower.includes('hammer') || wLower.includes('reaper') || wLower.includes('nova') || wLower.includes('_sg');
  const isSmg = !isGatling && (wLower === 'smg' || wLower.includes('micro') || wLower.includes('vector') || wLower.includes('shred') || wLower.includes('pdw') || wLower.includes('whirl') || wLower.includes('sting') || wLower.includes('wasp') || wLower.includes('storm'));
  const isRevolver = wLower.includes('revolver') || wLower.includes('magnum') || wLower.includes('deagle') || wLower.includes('sheriff') || wLower.includes('sovereign');
  const isPistol = isRevolver || wLower === 'pistol' || wLower.includes('sidearm') || wLower.includes('duelist') || wLower.includes('valkyrie') || wLower.includes('seraph_p');
  const evoAura = isEvo || ws.animated === 'evo' || wLower.startsWith('evo_');

  // Build distinct SVG fill pattern/gradient per weapon skin
  const fillId = uid('wskin');
  let defsSvg = '';
  let bodyFill = `url(#${fillId})`;
  const sid = ws.id;
  if (sid === 'celestial_prism' || sid === 'godly_aether_prism' || sid === 'nebula_supernova') {
    defsSvg = `<linearGradient id="${fillId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ff3b9a"/><stop offset="28%" stop-color="#ffd62e"/>
      <stop offset="56%" stop-color="#39f076"/><stop offset="80%" stop-color="#24e5ff"/><stop offset="100%" stop-color="#a855f7"/>
    </linearGradient>`;
  } else if (sid === 'crimson_fury' || sid === 'admin_slayer_gun' || sid === 'toxic_venom') {
    defsSvg = `<pattern id="${fillId}" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
      <rect width="10" height="10" fill="${body}"/>
      <rect width="4" height="10" fill="${trim}"/>
      <rect x="4" width="1.5" height="10" fill="${glow}"/>
    </pattern>`;
  } else if (sid === 'arctic_frost' || sid === 'skyline_chrome') {
    defsSvg = `<linearGradient id="${fillId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff"/><stop offset="45%" stop-color="${body}"/>
      <stop offset="70%" stop-color="${trim}"/><stop offset="100%" stop-color="#ffffff"/>
    </linearGradient>`;
  } else if (sid === 'solar_gold' || sid === 'leg_goldstorm') {
    defsSvg = `<linearGradient id="${fillId}" x1="0%" y1="0%" x2="100%" y2="80%">
      <stop offset="0%" stop-color="#fff8c5"/><stop offset="42%" stop-color="${body}"/>
      <stop offset="76%" stop-color="${trim}"/><stop offset="100%" stop-color="#78350f"/>
    </linearGradient>`;
  } else if (sid === 'magma_core' || sid === 'myth_inferno_core' || sid === 'crimson_dragon') {
    defsSvg = `<pattern id="${fillId}" width="12" height="12" patternUnits="userSpaceOnUse">
      <rect width="12" height="12" fill="${body}"/>
      <path d="M0 6 L5 2 L9 9 L12 5" fill="none" stroke="${trim}" stroke-width="2"/>
      <path d="M2 12 L6 7 L11 11" fill="none" stroke="${glow}" stroke-width="1.4"/>
    </pattern>`;
  } else if (sid === 'emerald_viper') {
    defsSvg = `<pattern id="${fillId}" width="8" height="8" patternUnits="userSpaceOnUse">
      <rect width="8" height="8" fill="${body}"/>
      <circle cx="4" cy="4" r="3" fill="none" stroke="${trim}" stroke-width="1.5"/>
    </pattern>`;
  } else if (sid === 'phantom_carbon') {
    defsSvg = `<pattern id="${fillId}" width="6" height="6" patternUnits="userSpaceOnUse">
      <rect width="6" height="6" fill="#0f1524"/>
      <rect width="3" height="3" fill="#233047"/><rect x="3" y="3" width="3" height="3" fill="#233047"/>
    </pattern>`;
  } else if (sid === 'cyber_sakura') {
    defsSvg = `<pattern id="${fillId}" width="14" height="14" patternUnits="userSpaceOnUse">
      <rect width="14" height="14" fill="${body}"/>
      <ellipse cx="5" cy="5" rx="3" ry="1.6" transform="rotate(-25 5 5)" fill="#ffffff"/>
      <ellipse cx="11" cy="10" rx="2.6" ry="1.4" transform="rotate(20 11 10)" fill="${glow}"/>
    </pattern>`;
  } else if (sid === 'neon_hyperwave' || sid === 'ultraviolet' || sid === 'void_singularity' || sid === 'evo_vortex_core' || sid === 'evo_starlight_fury' || sid === 'bp_neon_vortex_gun' || sid === 'abyssal_omega') {
    defsSvg = `<linearGradient id="${fillId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${body}"/><stop offset="55%" stop-color="${trim}"/>
      <stop offset="100%" stop-color="${glow}"/>
    </linearGradient>`;
  } else {
    defsSvg = `<linearGradient id="${fillId}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${body}"/><stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>`;
  }

  let gunGeom = '';
  if (isGatling) {
    gunGeom = `
      <rect x="14" y="14" width="24" height="5" rx="2" fill="${trim}" stroke="#0f121d" stroke-width="2"/>
      <rect x="12" y="21" width="30" height="18" rx="4" fill="${bodyFill}" stroke="#0f121d" stroke-width="3"/>
      <circle cx="28" cy="45" r="10" fill="${trim}" stroke="#0f121d" stroke-width="2.6"/>
      <circle cx="28" cy="45" r="4.5" fill="${glow}" stroke="#0f121d" stroke-width="1.6"/>
      <rect x="42" y="22" width="42" height="4" rx="1.5" fill="#94a3b8" stroke="#0f121d" stroke-width="1.8"/>
      <rect x="42" y="28" width="44" height="4.5" rx="1.5" fill="#cbd5e1" stroke="#0f121d" stroke-width="1.8"/>
      <rect x="42" y="34" width="42" height="4" rx="1.5" fill="#94a3b8" stroke="#0f121d" stroke-width="1.8"/>
      <rect x="56" y="21" width="5" height="18" rx="1" fill="${trim}" stroke="#0f121d" stroke-width="1.8"/>
      <rect x="74" y="21" width="5" height="18" rx="1" fill="${glow}" stroke="#0f121d" stroke-width="1.8"/>`;
  } else if (isSniper) {
    gunGeom = isRail
      ? `<rect x="4" y="29" width="16" height="12" rx="2" fill="#161b29" stroke="#0f121d" stroke-width="2.4"/>
         <rect x="18" y="24" width="32" height="14" rx="3" fill="${bodyFill}" stroke="#0f121d" stroke-width="2.8"/>
         <rect x="50" y="23" width="38" height="4.5" rx="1.5" fill="${bodyFill}" stroke="#0f121d" stroke-width="2"/>
         <rect x="50" y="33" width="38" height="4.5" rx="1.5" fill="${bodyFill}" stroke="#0f121d" stroke-width="2"/>
         <rect x="50" y="28.5" width="34" height="3.5" fill="${glow}"/>
         <rect x="60" y="22" width="5" height="17" rx="1" fill="${trim}" stroke="#0f121d" stroke-width="1.6"/>
         <rect x="74" y="22" width="5" height="17" rx="1" fill="${trim}" stroke="#0f121d" stroke-width="1.6"/>
         <rect x="24" y="12" width="26" height="8" rx="3" fill="#0f172a" stroke="#0f121d" stroke-width="2.2"/>
         <circle cx="50" cy="16" r="3" fill="${glow}"/>
         <line x1="62" y1="38" x2="68" y2="52" stroke="#0f121d" stroke-width="2.5" stroke-linecap="round"/>
         <path d="M24 38 L20 52 L28 52 L31 38 Z" fill="#1e2538" stroke="#0f121d" stroke-width="2.4"/>`
      : `<rect x="4" y="29" width="16" height="12" rx="2" fill="#161b29" stroke="#0f121d" stroke-width="2.4"/>
         <rect x="18" y="25" width="36" height="13" rx="3" fill="${bodyFill}" stroke="#0f121d" stroke-width="2.8"/>
         <rect x="54" y="28" width="30" height="5" rx="1.5" fill="#94a3b8" stroke="#0f121d" stroke-width="2.2"/>
         <rect x="82" y="26" width="9" height="9" rx="1.5" fill="${trim}" stroke="#0f121d" stroke-width="2"/>
         <rect x="26" y="13" width="28" height="8" rx="3" fill="#0f172a" stroke="#0f121d" stroke-width="2.2"/>
         <circle cx="54" cy="17" r="3" fill="${glow}"/>
         <line x1="64" y1="33" x2="70" y2="51" stroke="#0f121d" stroke-width="2.5" stroke-linecap="round"/>
         <rect x="38" y="38" width="10" height="11" rx="2" fill="${glow}" stroke="#0f121d" stroke-width="2"/>
         <path d="M24 38 L20 52 L29 52 L32 38 Z" fill="#1e2538" stroke="#0f121d" stroke-width="2.4"/>`;
  } else if (isShotgun) {
    gunGeom = isHeavySg
      ? `<path d="M6 34 L22 26 L22 40 L9 46 Z" fill="#1e2538" stroke="#0f121d" stroke-width="2.8"/>
         <rect x="20" y="20" width="56" height="9" rx="2.5" fill="${bodyFill}" stroke="#0f121d" stroke-width="2.6"/>
         <rect x="20" y="30" width="56" height="9" rx="2.5" fill="${bodyFill}" stroke="#0f121d" stroke-width="2.6"/>
         <rect x="34" y="27" width="30" height="5" fill="${glow}"/>
         <rect x="74" y="20" width="9" height="19" rx="2" fill="${trim}" stroke="#0f121d" stroke-width="2.2"/>
         <rect x="32" y="39" width="24" height="9" rx="3" fill="${trim}" stroke="#0f121d" stroke-width="2.2"/>`
      : `<path d="M8 34 L24 27 L24 40 L10 46 Z" fill="#1e2538" stroke="#0f121d" stroke-width="2.8"/>
         <rect x="22" y="22" width="54" height="11" rx="3" fill="${bodyFill}" stroke="#0f121d" stroke-width="2.8"/>
         <rect x="30" y="33" width="38" height="9" rx="3" fill="${trim}" stroke="#0f121d" stroke-width="2.4"/>
         <rect x="44" y="34" width="16" height="6" rx="2" fill="${glow}" stroke="#0f121d" stroke-width="1.6"/>
         <rect x="74" y="23" width="9" height="9" rx="1.5" fill="${glow}" stroke="#0f121d" stroke-width="2"/>`;
  } else if (isSmg) {
    gunGeom = `
      <rect x="10" y="28" width="10" height="10" rx="2" fill="#1e2538" stroke="#0f121d" stroke-width="2.2"/>
      <rect x="18" y="22" width="42" height="16" rx="4" fill="${bodyFill}" stroke="#0f121d" stroke-width="2.8"/>
      <rect x="60" y="26" width="16" height="7" rx="2" fill="#94a3b8" stroke="#0f121d" stroke-width="2.2"/>
      <rect x="52" y="38" width="7" height="13" rx="2" fill="${trim}" stroke="#0f121d" stroke-width="2"/>
      <rect x="38" y="38" width="10" height="18" rx="3" fill="${trim}" stroke="#0f121d" stroke-width="2.2"/>
      <rect x="26" y="26" width="22" height="6" rx="2" fill="${glow}" stroke="#0f121d" stroke-width="1.6"/>
      <path d="M23 38 L19 53 L28 53 L31 38 Z" fill="#1e2538" stroke="#0f121d" stroke-width="2.4"/>`;
  } else if (isPistol) {
    gunGeom = isRevolver
      ? `<rect x="24" y="21" width="46" height="11" rx="2.5" fill="${bodyFill}" stroke="#0f121d" stroke-width="2.8"/>
         <circle cx="42" cy="30" r="8.5" fill="${trim}" stroke="#0f121d" stroke-width="2.4"/>
         <circle cx="42" cy="30" r="3.5" fill="${glow}"/>
         <rect x="68" y="20" width="9" height="13" rx="2" fill="${trim}" stroke="#0f121d" stroke-width="2"/>
         <path d="M30 34 L22 54 L34 54 L40 35 Z" fill="#1e2538" stroke="#0f121d" stroke-width="2.6"/>`
      : `<rect x="22" y="21" width="42" height="13" rx="3" fill="${bodyFill}" stroke="#0f121d" stroke-width="2.8"/>
         <rect x="28" y="24" width="26" height="5" rx="2" fill="${glow}" stroke="#0f121d" stroke-width="1.6"/>
         <path d="M28 34 L22 54 L34 54 L39 34 Z" fill="#1e2538" stroke="#0f121d" stroke-width="2.6"/>
         <rect x="64" y="23" width="14" height="7" rx="1.5" fill="#1e2538" stroke="#0f121d" stroke-width="2"/>`;
  } else {
    gunGeom = `
      <rect x="8" y="28" width="15" height="12" rx="2" fill="#1e2538" stroke="#0f121d" stroke-width="2.4"/>
      <rect x="21" y="23" width="48" height="15" rx="4" fill="${bodyFill}" stroke="#0f121d" stroke-width="2.8"/>
      <rect x="69" y="27" width="18" height="7" rx="2" fill="${trim}" stroke="#0f121d" stroke-width="2.2"/>
      <rect x="30" y="16" width="18" height="7" rx="2" fill="#0f172a" stroke="#0f121d" stroke-width="2"/>
      <rect x="35" y="27" width="24" height="6" rx="2" fill="${glow}" stroke="#0f121d" stroke-width="1.8"/>
      <path d="M48 38 L53 54 L62 51 L56 38 Z" fill="${trim}" stroke="#0f121d" stroke-width="2.2"/>
      <path d="M25 38 L20 53 L29 53 L33 38 Z" fill="#1e2538" stroke="#0f121d" stroke-width="2.4"/>`;
  }

  return `
  <svg viewBox="0 0 96 64" width="100%" height="100%" aria-hidden="true">
    <defs>${defsSvg}</defs>
    <circle cx="48" cy="32" r="${evoAura ? 30 : 25}" fill="${evoAura ? '#24e5ff' : glow}" opacity="${evoAura ? 0.3 : 0.14}"/>
    ${evoAura ? `<circle cx="48" cy="32" r="28" fill="none" stroke="#ffd62e" stroke-width="2.4" stroke-dasharray="6 4"/><path d="M12 14 L24 22 M84 14 L72 22" stroke="#24e5ff" stroke-width="2.4" stroke-linecap="round"/>` : ''}
    ${gunGeom}
  </svg>`;
}

export function renderMeleeSvg(bladeColor: number, hiltColor: number, glowColor: number, isEvo = false): string {
  const bc = hexStr(bladeColor);
  const hc = hexStr(hiltColor);
  const gc = hexStr(glowColor);
  return `
  <svg viewBox="0 0 96 64" width="100%" height="100%" aria-hidden="true">
    <circle cx="48" cy="32" r="${isEvo ? 28 : 22}" fill="${gc}" opacity="${isEvo ? 0.3 : 0.16}"/>
    ${isEvo ? `<circle cx="48" cy="32" r="27" fill="none" stroke="#ffd62e" stroke-width="2.2" stroke-dasharray="5 4"/>` : ''}
    <path d="M18 48 L30 36 L34 40 L22 52 Z" fill="${hc}" stroke="#0f121d" stroke-width="2.8" stroke-linejoin="round"/>
    <rect x="28" y="31" width="10" height="12" rx="2" transform="rotate(-45 33 37)" fill="${gc}" stroke="#0f121d" stroke-width="2.4"/>
    <path d="M35 33 L76 10 L82 14 L42 40 Z" fill="${bc}" stroke="#0f121d" stroke-width="3" stroke-linejoin="round"/>
    <path d="M38 33 L76 13" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity="0.8"/>
  </svg>`;
}

export function renderCrateSvg(color: string, accent: string, isEvo = false): string {
  return `
  <svg viewBox="0 0 88 88" width="100%" height="100%" aria-hidden="true" style="filter:drop-shadow(0 5px 8px rgba(0,0,0,0.5))">
    ${isEvo ? `<circle cx="44" cy="44" r="38" fill="${color}" opacity="0.24"/>` : ''}
    <rect x="14" y="20" width="60" height="52" rx="8" fill="${color}" stroke="#0b0e18" stroke-width="4"/>
    <rect x="10" y="16" width="68" height="16" rx="5" fill="${accent}" stroke="#0b0e18" stroke-width="3.6"/>
    <rect x="37" y="26" width="14" height="16" rx="3" fill="#ffd62e" stroke="#0b0e18" stroke-width="3"/>
    <line x1="18" y1="54" x2="70" y2="54" stroke="#0b0e18" stroke-width="3" opacity="0.45"/>
    <circle cx="44" cy="34" r="3" fill="#0b0e18"/>
  </svg>`;
}

export function renderAccessorySvg(accId: AccessoryId, colorNum: number): string {
  const c = hexStr(colorNum);
  let shape = `<circle cx="42" cy="42" r="16" fill="none" stroke="#6b7aa1" stroke-width="3.5" stroke-dasharray="6 4"/>
    <line x1="31" y1="53" x2="53" y2="31" stroke="#6b7aa1" stroke-width="3.5" stroke-linecap="round"/>`;
  if (accId === 'visor') {
    shape = `
      <rect x="14" y="32" width="56" height="18" rx="6" fill="${c}" stroke="#0f121d" stroke-width="3.5"/>
      <line x1="22" y1="38" x2="36" y2="38" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>`;
  } else if (accId === 'cap') {
    shape = `
      <path d="M18 46 C18 24, 62 24, 62 46 Z" fill="${c}" stroke="#0f121d" stroke-width="3.5"/>
      <rect x="34" y="42" width="38" height="8" rx="4" fill="#ffd62e" stroke="#0f121d" stroke-width="3"/>`;
  } else if (accId === 'headset') {
    shape = `
      <path d="M20 46 C20 20, 64 20, 64 46" fill="none" stroke="#1f2a44" stroke-width="6" stroke-linecap="round"/>
      <rect x="14" y="38" width="12" height="20" rx="5" fill="${c}" stroke="#0f121d" stroke-width="3"/>
      <rect x="58" y="38" width="12" height="20" rx="5" fill="${c}" stroke="#0f121d" stroke-width="3"/>`;
  } else if (accId === 'tech_goggles') {
    shape = `
      <path d="M14 42 L70 42" stroke="#1e2538" stroke-width="7"/>
      <circle cx="30" cy="42" r="11" fill="${c}" stroke="#0f121d" stroke-width="3.5"/>
      <circle cx="54" cy="42" r="11" fill="${c}" stroke="#0f121d" stroke-width="3.5"/>
      <circle cx="27" cy="39" r="3" fill="#ffffff"/>
      <circle cx="51" cy="39" r="3" fill="#ffffff"/>`;
  } else if (accId === 'ribbon_bow') {
    shape = `
      <polygon points="42,42 15,24 15,60" fill="${c}" stroke="#0f121d" stroke-width="3.5" stroke-linejoin="round"/>
      <polygon points="42,42 69,24 69,60" fill="${c}" stroke="#0f121d" stroke-width="3.5" stroke-linejoin="round"/>
      <circle cx="42" cy="42" r="8" fill="#ffd62e" stroke="#0f121d" stroke-width="3"/>`;
  } else if (accId === 'cat_ears') {
    shape = `
      <path d="M20 48 C20 28, 64 28, 64 48" fill="none" stroke="#1e2538" stroke-width="5"/>
      <polygon points="18,40 16,16 34,31" fill="${c}" stroke="#0f121d" stroke-width="3" stroke-linejoin="round"/>
      <polygon points="66,40 68,16 50,31" fill="${c}" stroke="#0f121d" stroke-width="3" stroke-linejoin="round"/>`;
  } else if (accId === 'fox_ears') {
    shape = `
      <polygon points="18,50 14,13 38,34" fill="${c}" stroke="#0f121d" stroke-width="3.2" stroke-linejoin="round"/>
      <polygon points="21,44 19,21 32,34" fill="#fff3c4"/>
      <polygon points="66,50 70,13 46,34" fill="${c}" stroke="#0f121d" stroke-width="3.2" stroke-linejoin="round"/>
      <polygon points="63,44 65,21 52,34" fill="#fff3c4"/>`;
  } else if (accId === 'horns') {
    shape = `
      <path d="M28 54 C14 44, 14 24, 24 14 C24 26, 28 36, 35 44 Z" fill="${c}" stroke="#0f121d" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M56 54 C70 44, 70 24, 60 14 C60 26, 56 36, 49 44 Z" fill="${c}" stroke="#0f121d" stroke-width="3.2" stroke-linejoin="round"/>`;
  } else if (accId === 'tiara') {
    shape = `
      <path d="M16 54 L22 31 L34 42 L42 18 L50 42 L62 31 L68 54 Z" fill="#ffd62e" stroke="#0f121d" stroke-width="3.2" stroke-linejoin="round"/>
      <polygon points="42,27 47,36 42,45 37,36" fill="${c}" stroke="#0f121d" stroke-width="2"/>`;
  } else if (accId === 'wings') {
    shape = `
      <path d="M38 44 L12 22 L16 46 L34 54 Z" fill="${c}" stroke="#0f121d" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M46 44 L72 22 L68 46 L50 54 Z" fill="${c}" stroke="#0f121d" stroke-width="3.2" stroke-linejoin="round"/>
      <circle cx="42" cy="46" r="7" fill="#ffd62e" stroke="#0f121d" stroke-width="2.5"/>`;
  } else if (accId === 'angel_wings') {
    shape = `
      <path d="M39 46 C22 44, 9 29, 13 15 C22 18, 30 28, 38 38 Z" fill="#ffffff" stroke="#0f121d" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M45 46 C62 44, 75 29, 71 15 C62 18, 54 28, 46 38 Z" fill="#ffffff" stroke="#0f121d" stroke-width="3.2" stroke-linejoin="round"/>
      <ellipse cx="42" cy="22" rx="14" ry="4.5" fill="none" stroke="#ffd62e" stroke-width="3.2"/>`;
  } else if (accId === 'crown') {
    shape = `
      <polygon points="18,56 18,28 32,42 42,20 52,42 66,28 66,56" fill="${c}" stroke="#0f121d" stroke-width="3.5" stroke-linejoin="round"/>`;
  } else if (accId === 'aura_halo') {
    shape = `
      <ellipse cx="42" cy="42" rx="28" ry="12" transform="rotate(-18 42 42)" fill="none" stroke="${c}" stroke-width="5"/>
      <ellipse cx="42" cy="42" rx="22" ry="9" transform="rotate(18 42 42)" fill="none" stroke="#24e5ff" stroke-width="4"/>`;
  } else if (accId === 'flame_halo') {
    shape = `
      <circle cx="42" cy="42" r="24" fill="none" stroke="${c}" stroke-width="6"/>
      <polygon points="42,10 47,20 37,20" fill="#ffd62e" stroke="#0f121d" stroke-width="2"/>
      <polygon points="15,24 24,28 19,36" fill="#ff3b9a" stroke="#0f121d" stroke-width="2"/>
      <polygon points="69,24 60,28 65,36" fill="#ff3b9a" stroke="#0f121d" stroke-width="2"/>`;
  } else if (accId === 'scarf') {
    shape = `
      <rect x="20" y="30" width="44" height="16" rx="8" fill="${c}" stroke="#0f121d" stroke-width="3.5"/>
      <polygon points="44,44 60,44 66,70 48,66" fill="${c}" stroke="#0f121d" stroke-width="3.2" stroke-linejoin="round"/>`;
  } else if (accId === 'backpack') {
    shape = `
      <rect x="22" y="20" width="40" height="44" rx="10" fill="${c}" stroke="#0f121d" stroke-width="3.5"/>
      <rect x="28" y="28" width="10" height="26" rx="4" fill="#0f121d"/>
      <rect x="46" y="28" width="10" height="26" rx="4" fill="#0f121d"/>
      <circle cx="33" cy="57" r="4" fill="#ffd62e"/>
      <circle cx="51" cy="57" r="4" fill="#ffd62e"/>`;
  } else if (accId === 'katana_back') {
    shape = `
      <line x1="18" y1="64" x2="66" y2="16" stroke="#1e2538" stroke-width="8" stroke-linecap="round"/>
      <line x1="18" y1="64" x2="66" y2="16" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="66" y1="64" x2="18" y2="16" stroke="#1e2538" stroke-width="8" stroke-linecap="round"/>
      <line x1="66" y1="64" x2="18" y2="16" stroke="#24e5ff" stroke-width="3.5" stroke-linecap="round"/>`;
  } else if (accId === 'vortex_crest') {
    shape = `
      <ellipse cx="42" cy="52" rx="26" ry="8" fill="none" stroke="#24e5ff" stroke-width="4"/>
      <polygon points="42,14 51,32 42,48 33,32" fill="#ffd62e" stroke="#0f121d" stroke-width="3"/>
      <polygon points="21,26 27,38 21,48 15,38" fill="#ff3b9a" stroke="#0f121d" stroke-width="2.5"/>
      <polygon points="63,26 69,38 63,48 57,38" fill="#ff3b9a" stroke="#0f121d" stroke-width="2.5"/>`;
  }
  return `
  <svg viewBox="0 0 84 84" width="100%" height="100%" aria-hidden="true">
    <circle cx="42" cy="42" r="32" fill="${c}" opacity="0.14"/>
    ${shape}
  </svg>`;
}

export function renderTrailSvg(trail: TrailDef): string {
  const c1 = hexStr(trail.color);
  const c2 = hexStr(trail.glow);
  const g1 = uid('tr_g');
  return `
  <svg viewBox="0 0 84 84" width="100%" height="100%" aria-hidden="true">
    <defs>
      <linearGradient id="${g1}" x1="0%" y1="50%" x2="100%" y2="50%">
        <stop offset="0%" stop-color="${c1}" stop-opacity="0.2"/>
        <stop offset="60%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
    </defs>
    <path d="M10 56 Q28 48 42 32 L68 18 L52 38 L74 36 L44 58 L56 64 L14 68 Z"
      fill="url(#${g1})" stroke="#0f121d" stroke-width="3.2" stroke-linejoin="round"/>
    <circle cx="66" cy="24" r="5" fill="#ffffff"/>
  </svg>`;
}

export function renderBadgeSvg(badge: BadgeDef, locked = false): string {
  const g1 = uid('bdg_g');
  const filter = locked ? 'opacity="0.45"' : '';
  return `
  <svg viewBox="0 0 80 80" width="100%" height="100%" aria-hidden="true">
    <defs>
      <linearGradient id="${g1}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${badge.primaryColor}"/>
        <stop offset="100%" stop-color="${badge.accentColor}"/>
      </linearGradient>
    </defs>
    <g ${filter}>
      <polygon points="40,6 68,20 68,48 40,74 12,48 12,20" fill="url(#${g1})" stroke="#0f121d" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="40,13 61,24 61,45 40,66 19,45 19,24" fill="none" stroke="#ffffff" stroke-opacity="0.45" stroke-width="2"/>
      <text x="40" y="48" text-anchor="middle" font-size="28">${badge.icon}</text>
    </g>
  </svg>`;
}

export function renderRankBadgeSvg(rankTierIdOrMmr: string | number, sizePx?: number): string {
  const tierId =
    typeof rankTierIdOrMmr === 'string'
      ? rankTierIdOrMmr.toLowerCase()
      : rankTierIdOrMmr >= 3000
        ? 'apex'
        : rankTierIdOrMmr >= 2550
          ? 'grandmaster'
          : rankTierIdOrMmr >= 2150
            ? 'master'
            : rankTierIdOrMmr >= 1800
              ? 'diamond'
              : rankTierIdOrMmr >= 1500
                ? 'platinum'
                : rankTierIdOrMmr >= 1250
                  ? 'gold'
                  : rankTierIdOrMmr >= 1050
                    ? 'silver'
                    : 'bronze';
  const g1 = uid('rnk_g');
  const g2 = uid('rnk_h');
  const wh = sizePx ? `width="${sizePx}" height="${sizePx}"` : 'width="100%" height="100%"';

  const palettes: Record<string, { c1: string; c2: string; rim: string; glow: string }> = {
    bronze: { c1: '#e2955c', c2: '#7c3f1d', rim: '#f8c291', glow: '#cd7f32' },
    silver: { c1: '#f1f5f9', c2: '#64748b', rim: '#ffffff', glow: '#cbd5e1' },
    gold: { c1: '#ffe66d', c2: '#d97706', rim: '#fffbeb', glow: '#ffd62e' },
    platinum: { c1: '#67e8f9', c2: '#0284c7', rim: '#e0f2fe', glow: '#24e5ff' },
    diamond: { c1: '#93c5fd', c2: '#4f46e5', rim: '#eff6ff', glow: '#60a5fa' },
    master: { c1: '#e879f9', c2: '#7e22ce', rim: '#fae8ff', glow: '#d946ef' },
    grandmaster: { c1: '#ff5277', c2: '#991b1b', rim: '#ffe066', glow: '#ff3b6b' },
    apex: { c1: '#24e5ff', c2: '#ff3b9a', rim: '#ffd62e', glow: '#ffd62e' },
  };
  const p = palettes[tierId] ?? palettes.bronze;

  let emblem = '';
  if (tierId === 'bronze') {
    emblem = `
      <polygon points="40,10 66,22 62,52 40,72 18,52 14,22" fill="url(#${g1})" stroke="#0f121d" stroke-width="4" stroke-linejoin="round"/>
      <polyline points="26,34 40,46 54,34" fill="none" stroke="${p.rim}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline points="29,46 40,56 51,46" fill="none" stroke="${p.rim}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else if (tierId === 'silver') {
    emblem = `
      <polygon points="8,24 24,30 22,48 12,42" fill="${p.c2}" stroke="#0f121d" stroke-width="3"/>
      <polygon points="72,24 56,30 58,48 68,42" fill="${p.c2}" stroke="#0f121d" stroke-width="3"/>
      <polygon points="40,8 64,22 60,54 40,72 20,54 16,22" fill="url(#${g1})" stroke="#0f121d" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="40,22 50,40 40,56 30,40" fill="${p.rim}" stroke="#0f121d" stroke-width="2.5"/>`;
  } else if (tierId === 'gold') {
    emblem = `
      <polygon points="40,6 68,20 64,54 40,74 16,54 12,20" fill="url(#${g1})" stroke="#0f121d" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="22,48 26,28 34,37 40,22 46,37 54,28 58,48" fill="${p.rim}" stroke="#0f121d" stroke-width="3" stroke-linejoin="round"/>
      <rect x="24" y="50" width="32" height="6" rx="2" fill="#0f121d"/>`;
  } else if (tierId === 'platinum') {
    emblem = `
      <polygon points="6,36 22,18 22,54" fill="${p.c2}" stroke="#0f121d" stroke-width="3"/>
      <polygon points="74,36 58,18 58,54" fill="${p.c2}" stroke="#0f121d" stroke-width="3"/>
      <polygon points="40,6 64,24 58,58 40,74 22,58 16,24" fill="url(#${g1})" stroke="#0f121d" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="40,18 54,36 40,60 26,36" fill="url(#${g2})" stroke="${p.rim}" stroke-width="2.5"/>`;
  } else if (tierId === 'diamond') {
    emblem = `
      <polygon points="40,4 72,36 40,76 8,36" fill="url(#${g1})" stroke="#0f121d" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="40,14 60,36 40,64 20,36" fill="url(#${g2})" stroke="${p.rim}" stroke-width="2.5"/>
      <polygon points="40,24 48,36 40,50 32,36" fill="#ffffff"/>`;
  } else if (tierId === 'master') {
    emblem = `
      <polygon points="6,20 24,26 18,52 8,42" fill="${p.c1}" stroke="#0f121d" stroke-width="3"/>
      <polygon points="74,20 56,26 62,52 72,42" fill="${p.c1}" stroke="#0f121d" stroke-width="3"/>
      <polygon points="40,6 66,22 60,58 40,74 20,58 14,22" fill="url(#${g1})" stroke="#0f121d" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="40,18 46,32 60,34 49,44 52,58 40,50 28,58 31,44 20,34 34,32" fill="${p.rim}" stroke="#0f121d" stroke-width="2.5" stroke-linejoin="round"/>`;
  } else if (tierId === 'grandmaster') {
    emblem = `
      <polygon points="4,16 24,24 18,56 6,44" fill="#ffd62e" stroke="#0f121d" stroke-width="3"/>
      <polygon points="76,16 56,24 62,56 74,44" fill="#ffd62e" stroke="#0f121d" stroke-width="3"/>
      <polygon points="40,4 68,20 62,58 40,76 18,58 12,20" fill="url(#${g1})" stroke="#0f121d" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="40,14 54,38 40,64 26,38" fill="#ffd62e" stroke="#0f121d" stroke-width="3"/>
      <circle cx="40" cy="38" r="8" fill="#ffffff" stroke="#0f121d" stroke-width="2.5"/>`;
  } else {
    emblem = `
      <polygon points="4,14 26,22 18,56 4,46" fill="#24e5ff" stroke="#0f121d" stroke-width="3"/>
      <polygon points="76,14 54,22 62,56 76,46" fill="#ff3b9a" stroke="#0f121d" stroke-width="3"/>
      <polygon points="40,3 69,20 63,58 40,77 17,58 11,20" fill="url(#${g1})" stroke="#0f121d" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="40,13 58,36 40,65 22,36" fill="url(#${g2})" stroke="#ffd62e" stroke-width="3"/>
      <polygon points="40,22 45,33 56,36 45,41 40,54 35,41 24,36 35,33" fill="#ffd62e" stroke="#0f121d" stroke-width="2"/>`;
  }

  return `<svg viewBox="0 0 80 80" ${wh} aria-hidden="true" style="filter:drop-shadow(0 2px 4px rgba(0,0,0,0.65))">
    <defs>
      <linearGradient id="${g1}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${p.c1}"/>
        <stop offset="100%" stop-color="${p.c2}"/>
      </linearGradient>
      <linearGradient id="${g2}" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${p.rim}"/>
        <stop offset="100%" stop-color="${p.c1}"/>
      </linearGradient>
    </defs>
    ${emblem}
  </svg>`;
}

export function renderCoinSvg(): string {
  const g1 = uid('coin_g');
  return `
  <svg viewBox="0 0 80 80" width="100%" height="100%" aria-hidden="true">
    <defs>
      <radialGradient id="${g1}" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stop-color="#fff9b0"/>
        <stop offset="55%" stop-color="#ffd62e"/>
        <stop offset="100%" stop-color="#e07b00"/>
      </radialGradient>
    </defs>
    <circle cx="40" cy="40" r="28" fill="url(#${g1})" stroke="#0f121d" stroke-width="4"/>
    <circle cx="40" cy="40" r="20" fill="none" stroke="#fff3a8" stroke-width="2.5"/>
    <polygon points="40,24 44,36 56,36 46,44 50,56 40,48 30,56 34,44 24,36 36,36" fill="#0f121d" opacity="0.24"/>
  </svg>`;
}

export function renderRewardSvg(
  reward: BattlePassReward,
  lookups: {
    getEgg: (id: string) => EggTierDef;
    getSkin: (id: string) => SkinDef;
    getWeaponSkin: (id: string) => WeaponSkinDef;
    getTrail: (id: string) => TrailDef;
    getAccessory: (id: AccessoryId) => { id: AccessoryId; color: number };
    getBadge: (id: string) => BadgeDef;
  },
): string {
  switch (reward.type) {
    case 'coins':
      return renderCoinSvg();
    case 'egg':
      return renderEggSvg(lookups.getEgg(reward.refId ?? 'volt_egg'));
    case 'skin':
      return renderSkinSvg(lookups.getSkin(reward.refId ?? 'cobalt_striker'), 'armor');
    case 'weaponSkin':
      return renderWeaponSvg('rifle', lookups.getWeaponSkin(reward.refId ?? 'cyber_cyan'));
    case 'trail':
      return renderTrailSvg(lookups.getTrail(reward.refId ?? 'cyan_streak'));
    case 'accessory': {
      const acc = lookups.getAccessory((reward.refId ?? 'vortex_crest') as AccessoryId);
      return renderAccessorySvg(acc.id, acc.color);
    }
    case 'badge':
      return renderBadgeSvg(lookups.getBadge(reward.refId ?? 'badge_s1_recruit'));
  }
}

export function renderEnchantmentSvg(ench: EnchantmentDef): string {
  const c1 = hexStr(ench.color);
  const c2 = hexStr(ench.glow ?? ench.color);
  const g1 = uid('ench_g');
  return `
  <svg viewBox="0 0 84 84" width="100%" height="100%" aria-hidden="true">
    <defs>
      <radialGradient id="${g1}" cx="40%" cy="35%" r="65%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="45%" stop-color="${c2}"/>
        <stop offset="100%" stop-color="${c1}"/>
      </radialGradient>
    </defs>
    <circle cx="42" cy="42" r="33" fill="${c1}" opacity="0.18"/>
    <circle cx="42" cy="42" r="28" fill="none" stroke="${c2}" stroke-width="3" stroke-dasharray="6 4"/>
    <polygon points="42,12 66,42 42,72 18,42" fill="url(#${g1})" stroke="#0f121d" stroke-width="3.6" stroke-linejoin="round"/>
    <text x="42" y="50" text-anchor="middle" font-size="24">${ench.icon}</text>
  </svg>`;
}

export function renderSpellSvg(spell: SpellDef): string {
  const c1 = hexStr(spell.color);
  const c2 = hexStr(spell.glow ?? spell.color);
  const g1 = uid('sp_g');
  return `
  <svg viewBox="0 0 84 84" width="100%" height="100%" aria-hidden="true">
    <defs>
      <linearGradient id="${g1}" x1="15%" y1="15%" x2="85%" y2="85%">
        <stop offset="0%" stop-color="${c2}"/>
        <stop offset="55%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="#1e1b4b"/>
      </linearGradient>
    </defs>
    <circle cx="42" cy="42" r="34" fill="${c2}" opacity="0.18"/>
    <polygon points="42,9 71,26 71,58 42,75 13,58 13,26" fill="url(#${g1})" stroke="#0f121d" stroke-width="3.8" stroke-linejoin="round"/>
    <polygon points="42,16 64,29 64,55 42,68 20,55 20,29" fill="none" stroke="#ffffff" stroke-opacity="0.45" stroke-width="2"/>
    <text x="42" y="51" text-anchor="middle" font-size="27">${spell.icon}</text>
  </svg>`;
}
