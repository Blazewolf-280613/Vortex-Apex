import type {
  CrateDef,
  ItemRarity,
  MeleeSkinDef,
  MeleeWeaponDef,
  MeleeWeaponId,
  SkinDef,
  WeaponArchetype,
  WeaponDef,
  WeaponSkinDef,
} from '../types';

export const RARITY_COLORS: Record<ItemRarity, string> = {
  Common: '#94a3b8',
  Rare: '#38bdf8',
  Epic: '#c084fc',
  Legendary: '#ffd62e',
  Mythic: '#ff3b9a',
  Godly: '#39f076',
  Evo: '#24e5ff',
};

interface GunSeed {
  id: string;
  name: string;
  shortName: string;
  arch: WeaponArchetype;
  rarity: ItemRarity;
  color: number;
  price: number;
  dmgMult: number;
  rpmMult: number;
  magBonus: number;
  desc: string;
}

const ARCH_BASE: Record<
  WeaponArchetype,
  { slot: number; damage: number; fireRate: number; pellets: number; spread: number; projSpeed: number; projLife: number; critMult: number; magSize: number; reserveMax: number; reloadTime: number; recoilPitch: number; recoilKick: number; zoomFov?: number }
> = {
  rifle: { slot: 1, damage: 22, fireRate: 0.14, pellets: 1, spread: 0.014, projSpeed: 84, projLife: 1.4, critMult: 1.55, magSize: 28, reserveMax: 140, reloadTime: 1.45, recoilPitch: 0.014, recoilKick: 0.72 },
  shotgun: { slot: 2, damage: 14, fireRate: 0.72, pellets: 7, spread: 0.072, projSpeed: 68, projLife: 0.62, critMult: 1.4, magSize: 8, reserveMax: 48, reloadTime: 1.85, recoilPitch: 0.048, recoilKick: 1.15 },
  sniper: { slot: 3, damage: 76, fireRate: 1.05, pellets: 1, spread: 0.0025, projSpeed: 135, projLife: 1.75, critMult: 2.1, magSize: 5, reserveMax: 30, reloadTime: 2.05, recoilPitch: 0.058, recoilKick: 1.25, zoomFov: 34 },
  smg: { slot: 4, damage: 13, fireRate: 0.085, pellets: 1, spread: 0.025, projSpeed: 76, projLife: 1.1, critMult: 1.45, magSize: 36, reserveMax: 180, reloadTime: 1.25, recoilPitch: 0.01, recoilKick: 0.55 },
  pistol: { slot: 5, damage: 25, fireRate: 0.24, pellets: 1, spread: 0.009, projSpeed: 74, projLife: 1.1, critMult: 1.65, magSize: 12, reserveMax: 84, reloadTime: 1.05, recoilPitch: 0.015, recoilKick: 0.72 },
};

const GUN_SEEDS: GunSeed[] = [
  // Common (10)
  { id: 'vanguard_carbine', name: 'Vanguard Carbine', shortName: 'VANGUARD', arch: 'rifle', rarity: 'Common', color: 0x60a5fa, price: 110, dmgMult: 1.02, rpmMult: 1.0, magBonus: 2, desc: 'Reliable tactical carbine with clean recoil.' },
  { id: 'street_scatter', name: 'Street Scattergun', shortName: 'SCATTER', arch: 'shotgun', rarity: 'Common', color: 0xf97316, price: 120, dmgMult: 1.03, rpmMult: 1.02, magBonus: 0, desc: 'Compact pump blaster built for tight corners.' },
  { id: 'ranger_bolt', name: 'Ranger Bolt Rifle', shortName: 'RANGER', arch: 'sniper', rarity: 'Common', color: 0x34d399, price: 140, dmgMult: 1.02, rpmMult: 1.0, magBonus: 1, desc: 'Lightweight long-range precision rifle.' },
  { id: 'zip_micro', name: 'Zip Micro-SMG', shortName: 'ZIP-SMG', arch: 'smg', rarity: 'Common', color: 0x38bdf8, price: 115, dmgMult: 1.0, rpmMult: 1.05, magBonus: 4, desc: 'High-tempo close-quarters machine pistol.' },
  { id: 'iron_sidearm', name: 'Ironclad Sidearm', shortName: 'IRONCLAD', arch: 'pistol', rarity: 'Common', color: 0x94a3b8, price: 95, dmgMult: 1.04, rpmMult: 1.0, magBonus: 2, desc: 'Crisp semi-auto tactical pistol.' },
  { id: 'cobalt_burst', name: 'Cobalt Burst AR', shortName: 'COBALT-AR', arch: 'rifle', rarity: 'Common', color: 0x2563eb, price: 130, dmgMult: 1.04, rpmMult: 0.98, magBonus: 2, desc: 'Tight-grouping cobalt pulse rifle.' },
  { id: 'breacher_12', name: 'Breacher-12', shortName: 'BREACHER', arch: 'shotgun', rarity: 'Common', color: 0xea580c, price: 135, dmgMult: 1.04, rpmMult: 1.04, magBonus: 1, desc: 'Barrier-shredding tactical shotgun.' },
  { id: 'scout_marksman', name: 'Scout Marksman', shortName: 'SCOUT', arch: 'sniper', rarity: 'Common', color: 0x22c55e, price: 145, dmgMult: 0.96, rpmMult: 1.15, magBonus: 2, desc: 'Fast-cycling scout sniper.' },
  { id: 'vector_compact', name: 'Vector Compact', shortName: 'VECTOR-C', arch: 'smg', rarity: 'Common', color: 0x06b6d4, price: 125, dmgMult: 1.02, rpmMult: 1.06, magBonus: 2, desc: 'Balanced recoil-damped SMG.' },
  { id: 'tactical_magnum', name: 'Tactical Magnum', shortName: 'MAGNUM', arch: 'pistol', rarity: 'Common', color: 0xf59e0b, price: 130, dmgMult: 1.12, rpmMult: 0.88, magBonus: -2, desc: 'Heavy-hitting sidearm with punchy crits.' },

  // Rare (10)
  { id: 'cryo_carbine', name: 'Cryo Pulse Carbine', shortName: 'CRYO-AR', arch: 'rifle', rarity: 'Rare', color: 0x67e8f9, price: 210, dmgMult: 1.08, rpmMult: 1.03, magBonus: 4, desc: 'Sub-zero plasma carbine with crisp handling.' },
  { id: 'magma_sweeper', name: 'Magma Sweeper', shortName: 'MAGMA-SG', arch: 'shotgun', rarity: 'Rare', color: 0xff5a1f, price: 225, dmgMult: 1.1, rpmMult: 1.06, magBonus: 2, desc: 'Heated buckshot blaster for aggressive pushes.' },
  { id: 'glacier_lance', name: 'Glacier Lance', shortName: 'GLACIER', arch: 'sniper', rarity: 'Rare', color: 0x7dd3fc, price: 250, dmgMult: 1.08, rpmMult: 1.05, magBonus: 1, desc: 'Frost-stabilized longshot sniper.' },
  { id: 'neon_shredder', name: 'Neon Shredder', shortName: 'SHREDDER', arch: 'smg', rarity: 'Rare', color: 0x24e5ff, price: 215, dmgMult: 1.07, rpmMult: 1.08, magBonus: 6, desc: 'Blistering neon SMG with extended drum.' },
  { id: 'volt_deagle', name: 'Volt Handcannon', shortName: 'VOLT-HC', arch: 'pistol', rarity: 'Rare', color: 0xffd62e, price: 200, dmgMult: 1.18, rpmMult: 0.92, magBonus: 0, desc: 'High-voltage handcannon with lethal headshots.' },
  { id: 'horizon_rifle', name: 'Horizon Assault', shortName: 'HORIZON', arch: 'rifle', rarity: 'Rare', color: 0x3b82f6, price: 220, dmgMult: 1.09, rpmMult: 1.04, magBonus: 4, desc: 'All-range arena assault blaster.' },
  { id: 'riot_flak', name: 'Riot Flak Cannon', shortName: 'FLAK', arch: 'shotgun', rarity: 'Rare', color: 0xf43f5e, price: 235, dmgMult: 1.11, rpmMult: 1.05, magBonus: 2, desc: 'Wide-cone shrapnel crowd clearer.' },
  { id: 'horizon_rail', name: 'Horizon Railshot', shortName: 'RAILSHOT', arch: 'sniper', rarity: 'Rare', color: 0x818cf8, price: 260, dmgMult: 1.1, rpmMult: 1.06, magBonus: 2, desc: 'Magnetic-rail marksman cannon.' },
  { id: 'surge_pdw', name: 'Surge PDW-9', shortName: 'SURGE-PDW', arch: 'smg', rarity: 'Rare', color: 0x2dd4bf, price: 220, dmgMult: 1.08, rpmMult: 1.1, magBonus: 6, desc: 'Ultra-agile personal defense blaster.' },
  { id: 'viper_duelist', name: 'Viper Duelist', shortName: 'VIPER', arch: 'pistol', rarity: 'Rare', color: 0x4ade80, price: 205, dmgMult: 1.14, rpmMult: 1.12, magBonus: 4, desc: 'Rapid-fire precision dueling pistol.' },

  // Epic (10)
  { id: 'phantom_striker', name: 'Phantom Striker', shortName: 'PHANTOM', arch: 'rifle', rarity: 'Epic', color: 0xa855f7, price: 360, dmgMult: 1.15, rpmMult: 1.07, magBonus: 6, desc: 'Stealth-tuned dark-matter assault rifle.' },
  { id: 'nova_brawler', name: 'Nova Brawler', shortName: 'NOVA-SG', arch: 'shotgun', rarity: 'Epic', color: 0xec4899, price: 380, dmgMult: 1.16, rpmMult: 1.1, magBonus: 3, desc: 'Plasma-charged close-range devastator.' },
  { id: 'eclipse_longbow', name: 'Eclipse Rail-Sniper', shortName: 'ECLIPSE', arch: 'sniper', rarity: 'Epic', color: 0xc084fc, price: 410, dmgMult: 1.16, rpmMult: 1.1, magBonus: 2, desc: 'Shadow-optic sniper built for clean one-taps.' },
  { id: 'tempest_whirl', name: 'Tempest Cyclone', shortName: 'CYCLONE', arch: 'smg', rarity: 'Epic', color: 0x38bdf8, price: 355, dmgMult: 1.14, rpmMult: 1.14, magBonus: 10, desc: 'Storm-fed hyper-cyclic SMG.' },
  { id: 'crimson_revolver', name: 'Crimson Six-Shooter', shortName: 'CRIMSON-6', arch: 'pistol', rarity: 'Epic', color: 0xef4444, price: 340, dmgMult: 1.28, rpmMult: 0.95, magBonus: 0, desc: 'Blazing high-caliber plasma revolver.' },
  { id: 'aurora_lancer', name: 'Aurora Lancer', shortName: 'AURORA', arch: 'rifle', rarity: 'Epic', color: 0x22d3ee, price: 375, dmgMult: 1.16, rpmMult: 1.08, magBonus: 6, desc: 'Prismatic energy rifle with razor accuracy.' },
  { id: 'thunder_hammer', name: 'Thunder Hammer SG', shortName: 'THUNDER', arch: 'shotgun', rarity: 'Epic', color: 0xfacc15, price: 390, dmgMult: 1.18, rpmMult: 1.08, magBonus: 3, desc: 'Concussive lightning scattergun.' },
  { id: 'spectre_v2', name: 'Spectre Mark-II', shortName: 'SPECTRE', arch: 'sniper', rarity: 'Epic', color: 0x6366f1, price: 420, dmgMult: 1.18, rpmMult: 1.12, magBonus: 2, desc: 'Zero-drift spectral precision cannon.' },
  { id: 'cyber_sting', name: 'Cyber Sting SMG', shortName: 'STING', arch: 'smg', rarity: 'Epic', color: 0xf472b6, price: 365, dmgMult: 1.15, rpmMult: 1.15, magBonus: 10, desc: 'High-velocity neon needle SMG.' },
  { id: 'valkyrie_wing', name: 'Valkyrie Sidearm', shortName: 'VALKYRIE', arch: 'pistol', rarity: 'Epic', color: 0xfbbf24, price: 350, dmgMult: 1.24, rpmMult: 1.12, magBonus: 4, desc: 'Winged golden plasma pistol.' },

  // Legendary (8 — Crate & High-Tier)
  { id: 'plasma_carbine', name: 'Solar Plasma Carbine', shortName: 'SOLAR-AR', arch: 'rifle', rarity: 'Legendary', color: 0xffd62e, price: 620, dmgMult: 1.22, rpmMult: 1.12, magBonus: 8, desc: 'Golden sun-forged plasma rifle.' },
  { id: 'dragon_breath_sg', name: 'Dragonbreath Scatter', shortName: 'DRAGON-SG', arch: 'shotgun', rarity: 'Legendary', color: 0xff6b1a, price: 650, dmgMult: 1.24, rpmMult: 1.14, magBonus: 4, desc: 'Incendiary drake-core shotgun.' },
  { id: 'solaris_barrett', name: 'Solaris Heavy Sniper', shortName: 'SOLARIS', arch: 'sniper', rarity: 'Legendary', color: 0xffb703, price: 690, dmgMult: 1.24, rpmMult: 1.14, magBonus: 3, desc: 'Sun-beam heavy anti-armor sniper.' },
  { id: 'hyper_wasp', name: 'Hyper Wasp SMG', shortName: 'WASP-SMG', arch: 'smg', rarity: 'Legendary', color: 0xfde047, price: 610, dmgMult: 1.22, rpmMult: 1.2, magBonus: 14, desc: 'Blazing swarm-fire golden SMG.' },
  { id: 'golden_sheriff', name: 'Golden Judge', shortName: 'JUDGE', arch: 'pistol', rarity: 'Legendary', color: 0xffd62e, price: 590, dmgMult: 1.36, rpmMult: 1.1, magBonus: 4, desc: 'Championship gold precision handcannon.' },
  { id: 'titan_pulse', name: 'Titan Pulse Rifle', shortName: 'TITAN-AR', arch: 'rifle', rarity: 'Legendary', color: 0xf59e0b, price: 640, dmgMult: 1.24, rpmMult: 1.1, magBonus: 10, desc: 'Heavy-frame arena dominator.' },
  { id: 'star_shatter', name: 'Starshatter SG', shortName: 'STAR-SG', arch: 'shotgun', rarity: 'Legendary', color: 0x38bdf8, price: 660, dmgMult: 1.25, rpmMult: 1.15, magBonus: 4, desc: 'Starlight-infused pellet cannon.' },
  { id: 'phoenix_eye', name: 'Phoenix Eye Sniper', shortName: 'PHOENIX', arch: 'sniper', rarity: 'Legendary', color: 0xf97316, price: 700, dmgMult: 1.25, rpmMult: 1.15, magBonus: 3, desc: 'Blazing long-range precision rifle.' },

  // Mythic (7 — Crate Exclusive / High-Tier)
  { id: 'rail_cannon', name: 'Hyperion Rail Cannon', shortName: 'HYPERION', arch: 'sniper', rarity: 'Mythic', color: 0xff3b9a, price: 980, dmgMult: 1.32, rpmMult: 1.18, magBonus: 4, desc: 'Mythic hyper-velocity rail sniper.' },
  { id: 'nebula_carbine', name: 'Nebula Singularity AR', shortName: 'NEBULA-AR', arch: 'rifle', rarity: 'Mythic', color: 0xd946ef, price: 950, dmgMult: 1.3, rpmMult: 1.16, magBonus: 12, desc: 'Cosmic plasma rifle warped by starlight.' },
  { id: 'abyss_reaper', name: 'Abyssal Reaper SG', shortName: 'ABYSS-SG', arch: 'shotgun', rarity: 'Mythic', color: 0xec4899, price: 960, dmgMult: 1.32, rpmMult: 1.18, magBonus: 5, desc: 'Void-core shotgun that shreds barriers.' },
  { id: 'quantum_shred', name: 'Quantum Vector SMG', shortName: 'QUANTUM', arch: 'smg', rarity: 'Mythic', color: 0x24e5ff, price: 920, dmgMult: 1.28, rpmMult: 1.24, magBonus: 18, desc: 'Quantum-accelerated rapid plasma SMG.' },
  { id: 'seraph_pistol', name: 'Seraphim Wing Pistol', shortName: 'SERAPH-P', arch: 'pistol', rarity: 'Mythic', color: 0xf0abfc, price: 890, dmgMult: 1.42, rpmMult: 1.18, magBonus: 6, desc: 'Radiant Mythic duelist sidearm.' },
  { id: 'inferno_dominion', name: 'Inferno Dominion AR', shortName: 'INFERNO', arch: 'rifle', rarity: 'Mythic', color: 0xff3b3b, price: 970, dmgMult: 1.32, rpmMult: 1.15, magBonus: 12, desc: 'Molten mythic assault cannon.' },
  { id: 'astral_sniper', name: 'Astral Piercer', shortName: 'ASTRAL', arch: 'sniper', rarity: 'Mythic', color: 0x818cf8, price: 990, dmgMult: 1.34, rpmMult: 1.18, magBonus: 4, desc: 'Starlight-guided mythic sniper.' },

  // Godly (5 — Evo Gun Crate)
  { id: 'vortex_minigun', name: 'Vortex Gatling', shortName: 'GATLING', arch: 'smg', rarity: 'Godly', color: 0x39f076, price: 1450, dmgMult: 1.38, rpmMult: 1.3, magBonus: 28, desc: 'Godly rotary plasma storm cannon!' },
  { id: 'chronos_rifle', name: 'Chronos Apex Rifle', shortName: 'CHRONOS', arch: 'rifle', rarity: 'Godly', color: 0x24e5ff, price: 1500, dmgMult: 1.4, rpmMult: 1.22, magBonus: 16, desc: 'Time-warped Godly pulse rifle.' },
  { id: 'olympus_shotgun', name: 'Olympus Stormbreaker', shortName: 'OLYMPUS', arch: 'shotgun', rarity: 'Godly', color: 0xffd62e, price: 1480, dmgMult: 1.4, rpmMult: 1.22, magBonus: 6, desc: 'Godly thunderclap scatter cannon.' },
  { id: 'divine_lancer', name: 'Divine Railgun', shortName: 'DIVINE-SR', arch: 'sniper', rarity: 'Godly', color: 0xffffff, price: 1550, dmgMult: 1.42, rpmMult: 1.24, magBonus: 5, desc: 'Celestial Godly sniper lance.' },
  { id: 'sovereign_deagle', name: 'Sovereign Handcannon', shortName: 'SOVEREIGN', arch: 'pistol', rarity: 'Godly', color: 0x39f076, price: 1420, dmgMult: 1.52, rpmMult: 1.22, magBonus: 8, desc: 'Emerald-gold Godly handcannon.' },

  // EVO TIER (4 — 1% Drop Rate Exclusive to EVO Gun Crate! Strongest tier in the game!)
  { id: 'evo_singularity', name: 'EVO Singularity Rifle', shortName: 'EVO-RIFLE', arch: 'rifle', rarity: 'Evo', color: 0x24e5ff, price: 0, dmgMult: 1.56, rpmMult: 1.32, magBonus: 22, desc: '1% EVO GUN! Strongest assault tier with radiant aura & custom Evo SFX!' },
  { id: 'evo_hypernova', name: 'EVO Hypernova Cannon', shortName: 'EVO-NOVA', arch: 'shotgun', rarity: 'Evo', color: 0xff3b9a, price: 0, dmgMult: 1.58, rpmMult: 1.3, magBonus: 8, desc: '1% EVO GUN! Supernova scatter salvo with glowing aura & Evo SFX!' },
  { id: 'evo_celestial_rail', name: 'EVO Celestial Railgun', shortName: 'EVO-RAIL', arch: 'sniper', rarity: 'Evo', color: 0xffd62e, price: 0, dmgMult: 1.62, rpmMult: 1.32, magBonus: 6, desc: '1% EVO GUN! Apex one-tap railgun with radiant aura & Evo SFX!' },
  { id: 'evo_vortex_storm', name: 'EVO Vortex Storm SMG', shortName: 'EVO-STORM', arch: 'smg', rarity: 'Evo', color: 0x7df9ff, price: 0, dmgMult: 1.54, rpmMult: 1.38, magBonus: 34, desc: '1% EVO GUN! Hyper-rate storm shredder with glowing aura & Evo SFX!' },
];

export const EXTRA_WEAPONS: WeaponDef[] = GUN_SEEDS.map((s) => {
  const b = ARCH_BASE[s.arch];
  const isCrateOnly = s.rarity === 'Godly' || s.rarity === 'Evo';
  return {
    id: s.id,
    slot: b.slot,
    name: s.name,
    shortName: s.shortName,
    damage: Math.round(b.damage * s.dmgMult),
    fireRate: Math.max(0.055, Math.round((b.fireRate / s.rpmMult) * 1000) / 1000),
    pellets: b.pellets,
    spread: Math.max(0.002, b.spread * (s.rarity === 'Evo' ? 0.72 : s.rarity === 'Godly' ? 0.82 : 0.94)),
    projSpeed: Math.round(b.projSpeed * (s.rarity === 'Evo' ? 1.2 : 1.05)),
    projLife: b.projLife,
    critMult: Math.round((b.critMult + (s.rarity === 'Evo' ? 0.35 : s.rarity === 'Godly' ? 0.2 : 0)) * 100) / 100,
    magSize: Math.max(4, b.magSize + s.magBonus),
    reserveMax: Math.max(24, (b.magSize + s.magBonus) * 5),
    reloadTime: Math.max(0.75, Math.round(b.reloadTime * (s.rarity === 'Evo' ? 0.76 : 0.92) * 100) / 100),
    recoilPitch: b.recoilPitch * (s.rarity === 'Evo' ? 0.7 : 0.9),
    recoilKick: b.recoilKick * (s.rarity === 'Evo' ? 0.75 : 0.92),
    color: s.color,
    price: s.price,
    zoomFov: b.zoomFov,
    archetype: s.arch,
    rarity: s.rarity,
    crateOnly: isCrateOnly,
    isEvo: s.rarity === 'Evo',
    desc: s.desc,
  };
});

// =========================================================
// 55+ MELEE WEAPONS (Tactical Knife, Energy Sword, Cyber Katana, Plasma Axe, Evo Voidblade & more!)
// =========================================================
const MELEE_PREFIXES: Array<{ pre: string; rarity: ItemRarity; dmg: number; range: number; cd: number; col: number; glow: number }> = [
  { pre: 'Tactical', rarity: 'Common', dmg: 48, range: 3.2, cd: 0.52, col: 0x94a3b8, glow: 0x38bdf8 },
  { pre: 'Carbon', rarity: 'Common', dmg: 50, range: 3.2, cd: 0.52, col: 0x475569, glow: 0x94a3b8 },
  { pre: 'Cobalt', rarity: 'Rare', dmg: 56, range: 3.4, cd: 0.5, col: 0x2563eb, glow: 0x38bdf8 },
  { pre: 'Cryo', rarity: 'Rare', dmg: 58, range: 3.4, cd: 0.5, col: 0x67e8f9, glow: 0xffffff },
  { pre: 'Cyber', rarity: 'Epic', dmg: 64, range: 3.6, cd: 0.48, col: 0xa855f7, glow: 0x24e5ff },
  { pre: 'Plasma', rarity: 'Epic', dmg: 66, range: 3.6, cd: 0.48, col: 0xec4899, glow: 0xffd62e },
  { pre: 'Solar', rarity: 'Legendary', dmg: 74, range: 3.8, cd: 0.45, col: 0xffd62e, glow: 0xff6b1a },
  { pre: 'Nebula', rarity: 'Mythic', dmg: 82, range: 4.0, cd: 0.42, col: 0xff3b9a, glow: 0x24e5ff },
  { pre: 'Divine', rarity: 'Godly', dmg: 92, range: 4.2, cd: 0.4, col: 0x39f076, glow: 0xffd62e },
  { pre: 'EVO', rarity: 'Evo', dmg: 112, range: 4.6, cd: 0.36, col: 0x24e5ff, glow: 0xff3b9a },
];

const MELEE_TYPES: Array<{ suf: string; idKey: string; dmgMod: number; rangeMod: number; desc: string }> = [
  { suf: 'Knife', idKey: 'knife', dmgMod: 0, rangeMod: 0, desc: 'Lightning-fast close-quarters combat blade.' },
  { suf: 'Energy Sword', idKey: 'energy_sword', dmgMod: 6, rangeMod: 0.35, desc: 'Glowing plasma blade with wide sweeping cleave.' },
  { suf: 'Katana', idKey: 'katana', dmgMod: 8, rangeMod: 0.45, desc: 'Razor-edged cyber katana for lethal dash slashes.' },
  { suf: 'Battle Axe', idKey: 'axe', dmgMod: 12, rangeMod: 0.25, desc: 'Heavy barrier-crushing war axe.' },
  { suf: 'Twin Daggers', idKey: 'daggers', dmgMod: 4, rangeMod: 0.1, desc: 'Dual rapid-strike assassin blades.' },
  { suf: 'Void Scythe', idKey: 'scythe', dmgMod: 10, rangeMod: 0.5, desc: 'Sweeping long-reach crescent war scythe.' },
];

export const MELEE_WEAPONS: MeleeWeaponDef[] = (() => {
  const list: MeleeWeaponDef[] = [
    {
      id: 'tactical_knife',
      name: 'Tactical Knife',
      rarity: 'Common',
      damage: 48,
      range: 3.3,
      cooldown: 0.5,
      color: 0xcbd5e1,
      glowColor: 0x24e5ff,
      desc: 'Starter close-range combat knife. Press K or tap MELEE!',
    },
    {
      id: 'energy_sword',
      name: 'Energy Sword',
      rarity: 'Rare',
      damage: 62,
      range: 3.8,
      cooldown: 0.48,
      color: 0x24e5ff,
      glowColor: 0x7df9ff,
      crateOnly: true,
      desc: 'Twin-arc cyan plasma sword for devastating close-range duels.',
    },
    {
      id: 'cyber_katana',
      name: 'Cyber Katana',
      rarity: 'Epic',
      damage: 72,
      range: 4.0,
      cooldown: 0.45,
      color: 0xff3b9a,
      glowColor: 0x24e5ff,
      crateOnly: true,
      desc: 'Neon-forged cyber katana with extended cleave arc.',
    },
    {
      id: 'evo_voidblade',
      name: 'EVO Voidblade',
      rarity: 'Evo',
      damage: 118,
      range: 4.8,
      cooldown: 0.35,
      color: 0x24e5ff,
      glowColor: 0xffd62e,
      crateOnly: true,
      desc: '1% EVO MELEE! Radiant singularity blade with glowing aura & Evo slash SFX!',
    },
  ];
  const seen = new Set(list.map((m) => m.id));
  for (const p of MELEE_PREFIXES) {
    for (const t of MELEE_TYPES) {
      const id = `${p.pre.toLowerCase()}_${t.idKey}`;
      if (seen.has(id)) continue;
      seen.add(id);
      list.push({
        id,
        name: `${p.pre} ${t.suf}`,
        rarity: p.rarity,
        damage: p.dmg + t.dmgMod,
        range: Math.round((p.range + t.rangeMod) * 100) / 100,
        cooldown: p.cd,
        color: p.col,
        glowColor: p.glow,
        crateOnly: p.rarity !== 'Common',
        desc: `${p.rarity} ${t.desc}`,
      });
    }
  }
  return list;
})();

export const MELEE_SKINS: MeleeSkinDef[] = [
  { id: 'steel_edge', name: 'Brushed Steel', rarity: 'Common', bladeColor: 0xdbeafe, hiltColor: 0x1e293b, glowColor: 0x94a3b8, desc: 'Standard tactical alloy finish.' },
  { id: 'cobalt_edge', name: 'Cobalt Pulse', rarity: 'Rare', bladeColor: 0x38bdf8, hiltColor: 0x0f172a, glowColor: 0x24e5ff, desc: 'Charged blue plasma edge.' },
  { id: 'cyber_neon_blade', name: 'Cyber Neon Edge', rarity: 'Epic', bladeColor: 0xff3b9a, hiltColor: 0x1e1b4b, glowColor: 0x24e5ff, desc: 'Synthwave neon-rimmed blade.' },
  { id: 'solar_gold_blade', name: 'Solar Champion Edge', rarity: 'Legendary', bladeColor: 0xffd62e, hiltColor: 0x451a03, glowColor: 0xff6b1a, desc: 'Molten gold tournament blade wrap.' },
  { id: 'mythic_crimson_blade', name: 'Mythic Crimson Edge', rarity: 'Mythic', bladeColor: 0xff1e56, hiltColor: 0x1f0914, glowColor: 0xffd62e, desc: 'Mythic blazing crimson plasma finish.' },
  { id: 'godly_emerald_blade', name: 'Godly Aether Edge', rarity: 'Godly', bladeColor: 0x39f076, hiltColor: 0x052e16, glowColor: 0x24e5ff, desc: 'Godly emerald-cyan starlight edge.' },
  { id: 'evo_astral_blade', name: 'EVO Astral Singularity', rarity: 'Evo', bladeColor: 0x24e5ff, hiltColor: 0x090d1f, glowColor: 0xff3b9a, desc: '1% EVO MELEE SKIN! Radiant prism aura & cosmic slash wake!' },
];

export const EXTRA_WEAPON_SKINS: WeaponSkinDef[] = [
  { id: 'leg_goldstorm', name: 'Goldstorm Sovereign', price: 0, rarity: 'Legendary', bodyColor: 0xb45309, trimColor: 0xffd62e, glowColor: 0xfffbeb, desc: 'Legendary gilded storm finish from Crates.', animated: 'pulse' },
  { id: 'myth_inferno_core', name: 'Mythic Inferno Core', price: 0, rarity: 'Mythic', bodyColor: 0x7f1d1d, trimColor: 0xff3b9a, glowColor: 0xffd62e, desc: 'Mythic volcanic plasma wrap from Crates.', animated: 'flame' },
  { id: 'godly_aether_prism', name: 'Godly Aether Prism', price: 0, rarity: 'Godly', weaponId: 'chronos_rifle', bodyColor: 0x064e3b, trimColor: 0x39f076, glowColor: 0x24e5ff, desc: 'Godly radiant emerald-prism finish exclusively for Chronos Apex Rifle.', animated: 'prism' },
  { id: 'evo_vortex_core', name: 'EVO Vortex Overdrive', price: 0, rarity: 'Evo', weaponId: 'evo_singularity', bodyColor: 0x090d1f, trimColor: 0x24e5ff, glowColor: 0xff3b9a, desc: '1% EVO SKIN exclusively for EVO Singularity Rifle! Radiant pulsing aura & overdrive sheen!', animated: 'evo' },
  { id: 'evo_starlight_fury', name: 'EVO Starlight Apex', price: 0, rarity: 'Evo', weaponId: 'evo_celestial_rail', bodyColor: 0x1e1b4b, trimColor: 0xffd62e, glowColor: 0x7df9ff, desc: '1% EVO SKIN exclusively for EVO Celestial Railgun! Celestial golden-cyan overdrive aura!', animated: 'evo' },
  { id: 'evo_hypernova_flare', name: 'EVO Hypernova Flare', price: 0, rarity: 'Evo', weaponId: 'evo_hypernova', bodyColor: 0x2a0826, trimColor: 0xff3b9a, glowColor: 0xffd62e, desc: '1% EVO SKIN exclusively for EVO Hypernova Cannon! Supernova magenta-gold plasma flare!', animated: 'evo' },
  { id: 'evo_storm_surge', name: 'EVO Storm Surge', price: 0, rarity: 'Evo', weaponId: 'evo_vortex_storm', bodyColor: 0x072638, trimColor: 0x7df9ff, glowColor: 0x39f076, desc: '1% EVO SKIN exclusively for EVO Vortex Storm SMG! Electric cyclone overdrive aura!', animated: 'evo' },
];

export const EXTRA_CHAR_SKINS: SkinDef[] = [
  { id: 'leg_eclipse_ops', name: 'Eclipse Striker', price: 0, rarity: 'Legendary', primary: 0x1e1b4b, secondary: 0xffd62e, accent: 0xff6b1a, visor: 0x24e5ff, desc: 'Legendary crate-exclusive armor.', specialFx: 'starlight' },
  { id: 'myth_valkyrie_prime', name: 'Mythic Valkyrie Prime', price: 0, rarity: 'Mythic', primary: 0xff3b9a, secondary: 0xffffff, accent: 0xffd62e, visor: 0x24e5ff, desc: 'Mythic winged battle armor from Crates.', specialFx: 'aurora' },
  { id: 'godly_chronos_guard', name: 'Godly Chronos Sentinel', price: 0, rarity: 'Godly', primary: 0x065f46, secondary: 0x39f076, accent: 0xffd62e, visor: 0x7df9ff, desc: 'Godly time-forged arena guardian.', specialFx: 'void_halo' },
  { id: 'evo_apex_sovereign', name: 'EVO Apex Sovereign', price: 0, rarity: 'Evo', primary: 0x0b1024, secondary: 0x24e5ff, accent: 0xffd62e, visor: 0xff3b9a, desc: '1% EVO CHARACTER SKIN! Glowing Evo aura & sovereign energy halo!', specialFx: 'evo' },
  { id: 'evo_celestial_overlord', name: 'EVO Celestial Overlord', price: 0, rarity: 'Evo', primary: 0x312e81, secondary: 0xffd62e, accent: 0x24e5ff, visor: 0xffffff, desc: '1% EVO CHARACTER SKIN! Radiant celestial overdrive aura!', specialFx: 'evo' },
];

// =========================================================
// TIERED WEAPON, MELEE & EVO CRATES (RNG)
// =========================================================
export const CRATES: CrateDef[] = [
  {
    id: 'common_skin_crate',
    name: 'Common Skin Crate',
    category: 'gun_skin',
    priceCoins: 95,
    color: '#64748b',
    accent: '#38bdf8',
    desc: 'Starter Gun & Character Skin Crate. Cannot drop Legendary, Mythic, Godly, or Evo!',
    odds: { Common: 72, Rare: 25, Epic: 3 },
  },
  {
    id: 'epic_armory_crate',
    name: 'Epic Armory Skin Crate',
    category: 'char_skin',
    priceCoins: 240,
    color: '#a855f7',
    accent: '#ffd62e',
    desc: 'High-tier Skin Crate featuring Rare, Epic, Legendary & Mythic skins (0% Evo).',
    odds: { Rare: 50, Epic: 38, Legendary: 10, Mythic: 2 },
  },
  {
    id: 'melee_vault_crate',
    name: 'Melee Vault Crate',
    category: 'melee',
    priceCoins: 260,
    color: '#ff3b9a',
    accent: '#24e5ff',
    desc: 'Unlock 55+ Close-Range Melee Weapons (Energy Sword, Cyber Katana, Axes) & Melee Skins! 1% EVO Voidblade!',
    odds: { Common: 35, Rare: 32, Epic: 20, Legendary: 8, Mythic: 3, Godly: 1, Evo: 1 },
  },
  {
    id: 'evo_gun_crate',
    name: 'EVO Gun Crate',
    category: 'evo_gun',
    priceCoins: 480,
    priceGems: 35,
    color: '#24e5ff',
    accent: '#ffd62e',
    desc: 'ELITE GUN CRATE! Drops Legendary (60%), Mythic (28%), Godly (11%) & 1% (1 in 100) EVO GUNS!',
    odds: { Legendary: 60, Mythic: 28, Godly: 11, Evo: 1 },
  },
  {
    id: 'evo_skin_crate',
    name: 'EVO Skin Crate',
    category: 'evo_skin',
    priceCoins: 450,
    priceGems: 32,
    color: '#ff3b9a',
    accent: '#ffd62e',
    desc: 'ELITE SKIN CRATE! Drops Legendary (60%), Mythic (28%), Godly (11%) & 1% (1 in 100) EVO SKINS!',
    odds: { Legendary: 60, Mythic: 28, Godly: 11, Evo: 1 },
  },
];

export function getMeleeWeaponById(id: MeleeWeaponId): MeleeWeaponDef {
  return MELEE_WEAPONS.find((m) => m.id === id) ?? MELEE_WEAPONS[0];
}

export function getMeleeSkinById(id: string): MeleeSkinDef {
  return MELEE_SKINS.find((s) => s.id === id) ?? MELEE_SKINS[0];
}

export function rollRarityFromOdds(odds: Partial<Record<ItemRarity, number>>): ItemRarity {
  const entries = Object.entries(odds).filter(([, w]) => (w ?? 0) > 0) as Array<[ItemRarity, number]>;
  const total = entries.reduce((acc, [, w]) => acc + w, 0);
  let r = Math.random() * total;
  for (const [rar, w] of entries) {
    r -= w;
    if (r <= 0) return rar;
  }
  return entries[0]?.[0] ?? 'Common';
}

// =========================================================
// EVO LEVELING SYSTEM (LV. 1 TO LV. 7) FOR EVO GUNS & SKINS
// =========================================================
export const MAX_EVO_LEVEL = 7;

export const EVO_UPGRADE_COSTS: Record<number, number> = {
  1: 20, // Lv.1 -> Lv.2
  2: 35, // Lv.2 -> Lv.3
  3: 55, // Lv.3 -> Lv.4
  4: 80, // Lv.4 -> Lv.5
  5: 115, // Lv.5 -> Lv.6
  6: 160, // Lv.6 -> Lv.7 (APEX EVO)
};

export interface EvoCorePackDef {
  id: string;
  label: string;
  cores: number;
  priceCoins: number;
  priceGems: number;
}

export const EVO_CORE_PACKS: EvoCorePackDef[] = [
  { id: 'evo_cores_small', label: '25 EVO CORES', cores: 25, priceCoins: 180, priceGems: 12 },
  { id: 'evo_cores_med', label: '75 EVO CORES', cores: 75, priceCoins: 490, priceGems: 32 },
  { id: 'evo_cores_large', label: '200 EVO CORES', cores: 200, priceCoins: 1200, priceGems: 80 },
];

export interface EvoGunStatsResult {
  level: number;
  damageMult: number;
  fireRateMult: number; // multiplier on RPM (>1 = faster)
  reloadMult: number; // multiplier on reload time (<1 = faster)
  effectiveDamage: number;
  effectiveFireRate: number;
  effectiveReloadTime: number;
  tierLabel: string;
  fxSummary: string;
}

const EVO_GUN_BONUSES: Array<{ dmg: number; rpm: number; reload: number; tier: string; fx: string }> = [
  { dmg: 1.0, rpm: 1.0, reload: 1.0, tier: 'BASE EVO', fx: 'Base Evo glow & energy trim' },
  { dmg: 1.04, rpm: 1.03, reload: 0.96, tier: 'ENHANCED EVO', fx: 'Enhanced Evo glow & twin plasma trim' },
  { dmg: 1.09, rpm: 1.06, reload: 0.92, tier: 'OVERDRIVE EVO', fx: 'Animated energy fins/rails + Custom muzzle flash & tracer' },
  { dmg: 1.14, rpm: 1.1, reload: 0.88, tier: 'HYPER EVO', fx: 'Crystalline energy rails + Hyper-bright tracer trail' },
  { dmg: 1.2, rpm: 1.14, reload: 0.84, tier: 'RADIANT EVO', fx: 'Pulsing weapon aura particles + Custom hit-spark FX' },
  { dmg: 1.26, rpm: 1.18, reload: 0.8, tier: 'SOVEREIGN EVO', fx: 'Intense aura particles + Twin overcharge hit-sparks' },
  { dmg: 1.34, rpm: 1.24, reload: 0.75, tier: 'APEX EVO (MAX)', fx: 'Orbiting energy rings + Elimination vortex pillar & Evo Kill Banner' },
];

export function clampEvoLevel(lv?: number): number {
  if (!Number.isFinite(lv)) return 1;
  return Math.max(1, Math.min(MAX_EVO_LEVEL, Math.floor(lv!)));
}

export function getEvoGunLevel(save: { evoGunLevels?: Record<string, number> }, weaponId: string): number {
  return clampEvoLevel(save.evoGunLevels?.[weaponId] ?? 1);
}

export function getEvoSkinLevel(save: { evoSkinLevels?: Record<string, number> }, skinId: string): number {
  return clampEvoLevel(save.evoSkinLevels?.[skinId] ?? 1);
}

export function getEvoUpgradeCost(currentLevel: number): number | null {
  const lv = clampEvoLevel(currentLevel);
  if (lv >= MAX_EVO_LEVEL) return null;
  return EVO_UPGRADE_COSTS[lv] ?? null;
}

export function getEvoGunStats(wDef: WeaponDef, level: number): EvoGunStatsResult {
  const lv = clampEvoLevel(level);
  const b = EVO_GUN_BONUSES[lv - 1] ?? EVO_GUN_BONUSES[0];
  return {
    level: lv,
    damageMult: b.dmg,
    fireRateMult: b.rpm,
    reloadMult: b.reload,
    effectiveDamage: Math.round(wDef.damage * b.dmg),
    effectiveFireRate: Math.max(0.045, Math.round((wDef.fireRate / b.rpm) * 1000) / 1000),
    effectiveReloadTime: Math.max(0.45, Math.round(wDef.reloadTime * b.reload * 100) / 100),
    tierLabel: b.tier,
    fxSummary: b.fx,
  };
}

export function getEvoSkinTierSummary(level: number): { tierLabel: string; fxSummary: string } {
  const lv = clampEvoLevel(level);
  if (lv >= 7) return { tierLabel: 'APEX EVO (MAX)', fxSummary: 'Full Apex Aura: Twin Vortex Rings, Elemental Shards & Sovereign Halo' };
  if (lv >= 5) return { tierLabel: lv === 6 ? 'SOVEREIGN EVO' : 'RADIANT EVO', fxSummary: 'Intense pulsing 3D aura particles, lightning arcs & orbiting energy ring' };
  if (lv >= 3) return { tierLabel: lv === 4 ? 'HYPER EVO' : 'OVERDRIVE EVO', fxSummary: 'Animated elemental shards/embers & glowing energy halo' };
  return { tierLabel: lv === 2 ? 'ENHANCED EVO' : 'BASE EVO', fxSummary: 'Base Evo energy halo & floating plasma motes' };
}

