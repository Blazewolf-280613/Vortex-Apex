import {
  CRATES,
  EVO_CORE_PACKS,
  EVO_UPGRADE_COSTS,
  EXTRA_CHAR_SKINS,
  EXTRA_WEAPONS,
  EXTRA_WEAPON_SKINS,
  MAX_EVO_LEVEL,
  MELEE_SKINS,
  MELEE_WEAPONS,
  RARITY_COLORS,
  clampEvoLevel,
  getEvoGunLevel,
  getEvoGunStats,
  getEvoSkinLevel,
  getEvoSkinTierSummary,
  getEvoUpgradeCost,
  getMeleeSkinById,
  getMeleeWeaponById,
  rollRarityFromOdds,
} from './arsenal';
export {
  CRATES,
  EVO_CORE_PACKS,
  EVO_UPGRADE_COSTS,
  MAX_EVO_LEVEL,
  MELEE_SKINS,
  MELEE_WEAPONS,
  RARITY_COLORS,
  clampEvoLevel,
  getEvoGunLevel,
  getEvoGunStats,
  getEvoSkinLevel,
  getEvoSkinTierSummary,
  getEvoUpgradeCost,
  getMeleeSkinById,
  getMeleeWeaponById,
  rollRarityFromOdds,
};

export const RARITY_RANK: Record<string, number> = {
  Evo: 7,
  Godly: 6,
  Mythic: 5,
  Legendary: 4,
  Epic: 3,
  Rare: 2,
  Uncommon: 1.5,
  Common: 1,
};

export function getItemRarityRank(rarity?: string): number {
  return RARITY_RANK[rarity ?? 'Common'] ?? 1;
}

export function isGiftBlockedRarity(rarity?: string): boolean {
  return rarity === 'Evo' || rarity === 'Godly';
}

import type {
  AbilityDef,
  AbilityId,
  AbilityRollTierDef,
  AccessoryDef,
  AccessoryId,
  AchievementDef,
  ArmorEnchantmentId,
  ArmorUpgradeDef,
  BadgeDef,
  BattlePassTierDef,
  ClanQuest,
  ClanRecord,
  ClanUpgradeDef,
  ClanUpgradeId,
  ContinentId,
  DailyBounty,
  DailyBountyType,
  DailyStreakRewardDef,
  EggTierDef,
  EnchantmentDef,
  FriendRecord,
  LuckySpinPrizeDef,
  MapDef,
  MapId,
  PetArchetype,
  PetDef,
  PetRarity,
  PetSkinDef,
  PetVariant,
  PlayerCustomization,
  PlayerSettings,
  RivalRecord,
  SaveData,
  ServerCountryDef,
  SkinDef,
  SpellDef,
  SpellId,
  TowerRecord,
  TrailDef,
  WeaponCharmDef,
  WeaponDef,
  WeaponEnchantmentId,
  WeaponId,
  WeaponSkinDef,
} from '../types';

export const CLAN_CREATE_COST = 1000;

export const DEFAULT_CLAN_UPGRADES: Record<ClanUpgradeId, number> = {
  clan_dmg: 0,
  clan_egg: 0,
  clan_coins: 0,
  clan_shield: 0,
  clan_cd: 0,
  clan_gren: 0,
};

export const CLAN_UPGRADES: ClanUpgradeDef[] = [
  {
    id: 'clan_dmg',
    name: 'Strike Doctrine',
    icon: '⚔️',
    maxLevel: 5,
    baseCoinCost: 220,
    baseGemCost: 15,
    bonusPerLevelLabel: '+4% Weapon & Skill DMG',
    desc: 'Clan combat calibration amplifying all weapon & ability damage in battle.',
  },
  {
    id: 'clan_egg',
    name: 'Hatchery Subsidy',
    icon: '🥚',
    maxLevel: 5,
    baseCoinCost: 180,
    baseGemCost: 12,
    bonusPerLevelLabel: '-8% Egg & Core Cost',
    desc: 'Slashes Coin prices across every Pet Egg and Ability Core (up to -40%!).',
  },
  {
    id: 'clan_coins',
    name: 'War Spoils',
    icon: '💰',
    maxLevel: 5,
    baseCoinCost: 200,
    baseGemCost: 14,
    bonusPerLevelLabel: '+10% Match Coins & Gems',
    desc: 'Boosts Coin & Gem payouts earned from every arena match.',
  },
  {
    id: 'clan_shield',
    name: 'Aegis Plating',
    icon: '🛡️',
    maxLevel: 4,
    baseCoinCost: 240,
    baseGemCost: 18,
    bonusPerLevelLabel: '+15 Starting Shield',
    desc: 'Reinforces clan operatives with extra kinetic shield energy on spawn.',
  },
  {
    id: 'clan_cd',
    name: 'Tactical Overclock',
    icon: '⚡',
    maxLevel: 4,
    baseCoinCost: 260,
    baseGemCost: 20,
    bonusPerLevelLabel: '-5% Ability Cooldowns',
    desc: 'Reduces Q/Z/X/C/V ability cooldown timers across the entire match.',
  },
  {
    id: 'clan_gren',
    name: 'Ordnance Belt',
    icon: '💣',
    maxLevel: 2,
    baseCoinCost: 300,
    baseGemCost: 24,
    bonusPerLevelLabel: '+1 Grenade & +12% Blast',
    desc: 'Carry extra grenades into each match with wider blast radius.',
  },
];

export const ARMOR_UPGRADES: ArmorUpgradeDef[] = [
  { tier: 0, name: 'Standard Rig', gemCost: 0, startShield: 50, maxShield: 100, desc: 'Default tactical armor vest (50 start / 100 max shield).' },
  { tier: 1, name: 'Cobalt Plating Mk.I', gemCost: 20, startShield: 70, maxShield: 115, desc: 'Reinforced ceramic weave: 70 start / 115 max shield.' },
  { tier: 2, name: 'Vortex Guard Mk.II', gemCost: 35, startShield: 90, maxShield: 130, desc: 'Kinetic barrier cells: 90 start / 130 max shield.' },
  { tier: 3, name: 'Titan Aegis Mk.III', gemCost: 55, startShield: 110, maxShield: 150, desc: 'Heavy arena shield rig: 110 start / 150 max shield.' },
  { tier: 4, name: 'Solar Bulwark Mk.IV', gemCost: 85, startShield: 130, maxShield: 175, desc: 'Hyper-charged shield matrix: 130 start / 175 max shield.' },
  { tier: 5, name: 'Omega Singularity Rig', gemCost: 120, startShield: 160, maxShield: 200, desc: 'Apex mythic armor rig: 160 start / 200 max shield!' },
];

export const PLATE_UPGRADES: Array<{ tier: number; name: string; gemCost: number; startPlates: number; maxPlates: number; desc: string }> = [
  { tier: 0, name: 'Basic Carrier', gemCost: 0, startPlates: 1, maxPlates: 3, desc: 'Start with 1 Armor Plate (Max 3).' },
  { tier: 1, name: 'Tactical Carrier', gemCost: 25, startPlates: 2, maxPlates: 4, desc: 'Start with 2 Armor Plates (Max 4).' },
  { tier: 2, name: 'Heavy Carrier', gemCost: 45, startPlates: 3, maxPlates: 5, desc: 'Start with 3 Armor Plates (Max 5).' },
  { tier: 3, name: 'Juggernaut Rig', gemCost: 75, startPlates: 4, maxPlates: 6, desc: 'Start with 4 Armor Plates (Max 6).' },
  { tier: 4, name: 'Apex Fortress Rig', gemCost: 110, startPlates: 5, maxPlates: 7, desc: 'Start with 5 Armor Plates (Max 7).' },
];

export const DAILY_STREAK_REWARDS: DailyStreakRewardDef[] = [
  { day: 1, coins: 80, gems: 10, spinTickets: 0, label: 'Day 1 Welcome' },
  { day: 2, coins: 120, gems: 15, spinTickets: 0, label: 'Day 2 Surge' },
  { day: 3, coins: 160, gems: 20, spinTickets: 1, label: 'Day 3 Spin Bonus' },
  { day: 4, coins: 210, gems: 25, spinTickets: 0, label: 'Day 4 Cache' },
  { day: 5, coins: 260, gems: 35, spinTickets: 1, label: 'Day 5 Elite Drop' },
  { day: 6, coins: 340, gems: 45, spinTickets: 0, label: 'Day 6 Stash' },
  { day: 7, coins: 550, gems: 80, spinTickets: 2, label: 'Day 7 JACKPOT!' },
];

export const BOUNTY_GEM_REWARD = 20;
export const LUCKY_SPIN_COST_GEMS = 25;

export const LUCKY_SPIN_PRIZES: LuckySpinPrizeDef[] = [
  { id: 'spin_coins_150', label: '+150 Coins', type: 'coins', amount: 150, weight: 24, color: '#24e5ff', icon: '🪙' },
  { id: 'spin_gems_35', label: '+35 Gems', type: 'gems', amount: 35, weight: 18, color: '#39f076', icon: '💎' },
  { id: 'spin_coins_400', label: '+400 Coins', type: 'coins', amount: 400, weight: 14, color: '#ffd62e', icon: '💰' },
  { id: 'spin_egg_magma', label: 'Magma Core Egg', type: 'egg', refId: 'magma_core_egg', weight: 12, color: '#ff6b1a', icon: '🥚' },
  { id: 'spin_wskin_prism', label: 'Celestial Prism Skin', type: 'weaponSkin', refId: 'celestial_prism', weight: 9, color: '#a855f7', icon: '🔫' },
  { id: 'spin_xp_250', label: '+250 Season XP', type: 'xp', amount: 250, weight: 13, color: '#38bdf8', icon: '🎫' },
  { id: 'spin_egg_galactic', label: 'Galactic Omega Egg', type: 'egg', refId: 'galactic_omega_egg', weight: 5, color: '#ff3b9a', icon: '🐉' },
  { id: 'spin_gems_100', label: 'JACKPOT +100 Gems', type: 'gems', amount: 100, weight: 5, color: '#ffb703', icon: '👑' },
];

export function getClanUpgradeBonuses(save: SaveData): {
  damageMult: number;
  eggDiscountMult: number;
  coinGemsMult: number;
  bonusShield: number;
  cooldownMult: number;
  extraGrenades: number;
  grenadeRadiusMult: number;
} {
  if (!save.clanId) {
    return { damageMult: 1, eggDiscountMult: 1, coinGemsMult: 1, bonusShield: 0, cooldownMult: 1, extraGrenades: 0, grenadeRadiusMult: 1 };
  }
  const u = save.clanUpgrades ?? DEFAULT_CLAN_UPGRADES;
  return {
    damageMult: 1 + (u.clan_dmg ?? 0) * 0.04,
    eggDiscountMult: Math.max(0.55, 1 - (u.clan_egg ?? 0) * 0.08),
    coinGemsMult: 1 + (u.clan_coins ?? 0) * 0.1,
    bonusShield: (u.clan_shield ?? 0) * 15,
    cooldownMult: Math.max(0.75, 1 - (u.clan_cd ?? 0) * 0.05),
    extraGrenades: u.clan_gren ?? 0,
    grenadeRadiusMult: 1 + (u.clan_gren ?? 0) * 0.12,
  };
}

export function getEffectiveArmorStats(save: SaveData): {
  startShield: number;
  maxShield: number;
  startPlates: number;
  maxPlates: number;
} {
  const aDef = ARMOR_UPGRADES[Math.max(0, Math.min(ARMOR_UPGRADES.length - 1, save.armorTier ?? 0))];
  const pDef = PLATE_UPGRADES[Math.max(0, Math.min(PLATE_UPGRADES.length - 1, save.plateTier ?? 0))];
  const clan = getClanUpgradeBonuses(save);
  return {
    startShield: aDef.startShield + clan.bonusShield,
    maxShield: aDef.maxShield + clan.bonusShield,
    startPlates: pDef.startPlates,
    maxPlates: pDef.maxPlates,
  };
}

export const CONTINENTS: Array<{ id: ContinentId; name: string; icon: string }> = [
  { id: 'na', name: 'North America', icon: '🌎' },
  { id: 'eu', name: 'Europe', icon: '🌍' },
  { id: 'asia', name: 'Asia', icon: '🌏' },
  { id: 'sa', name: 'South America', icon: '🌎' },
  { id: 'oceania', name: 'Oceania', icon: '🌏' },
];

export const SERVER_COUNTRIES: ServerCountryDef[] = [
  {
    id: 'us',
    continent: 'na',
    name: 'United States',
    flag: '🇺🇸',
    pingMs: 24,
    localBotNames: ['TylerV', 'MasonX', 'Chloe_US', 'Hunter99', 'KaylaB', 'DylanPro', 'JordanK', 'Savannah', 'CalebGG', 'LoganR', 'BrookeS', 'AustinW'],
  },
  {
    id: 'ca',
    continent: 'na',
    name: 'Canada',
    flag: '🇨🇦',
    pingMs: 32,
    localBotNames: ['LiamNorth', 'MapleZoe', 'Noah_CA', 'EmmaFrost', 'LucasTO', 'EthanMTL', 'OliviaK', 'OwenPlayz', 'ChloeQC', 'NathanV', 'Maya_CA', 'ConnorG'],
  },
  {
    id: 'mx',
    continent: 'na',
    name: 'Mexico',
    flag: '🇲🇽',
    pingMs: 41,
    localBotNames: ['MateoMX', 'SofiaGG', 'SantiagoX', 'Valentina', 'DiegoPro', 'Camila_MX', 'Emiliano', 'LuciaV', 'Sebas99', 'RenataK', 'GaelPlay', 'ReginaZ'],
  },
  {
    id: 'uk',
    continent: 'eu',
    name: 'United Kingdom',
    flag: '🇬🇧',
    pingMs: 36,
    localBotNames: ['OliverUK', 'AmeliaGG', 'HarryV', 'IslaPro', 'GeorgeLDN', 'FreyaX', 'Arthur99', 'PoppyK', 'JackMCR', 'EviePlay', 'AlfieZ', 'GraceUK'],
  },
  {
    id: 'de',
    continent: 'eu',
    name: 'Germany',
    flag: '🇩🇪',
    pingMs: 39,
    localBotNames: ['LukasDE', 'HannahX', 'LeonPro', 'MiaBerlin', 'FinnGG', 'EmiliaV', 'Jonas99', 'LenaK', 'Felix_DE', 'ClaraZ', 'MaximW', 'NelePlay'],
  },
  {
    id: 'fr',
    continent: 'eu',
    name: 'France',
    flag: '🇫🇷',
    pingMs: 42,
    localBotNames: ['LucasFR', 'JadeParis', 'HugoPro', 'LouiseGG', 'GabrielX', 'AliceV', 'Raphael99', 'ChloeFR', 'LeoLyon', 'InesK', 'ArthurFR', 'ManonZ'],
  },
  {
    id: 'es',
    continent: 'eu',
    name: 'Spain',
    flag: '🇪🇸',
    pingMs: 44,
    localBotNames: ['HugoES', 'LuciaMAD', 'MartinGG', 'MartinaX', 'DanielBCN', 'PaulaV', 'PabloPro', 'Julia99', 'AlvaroK', 'AlbaES', 'AdrianZ', 'NereaPlay'],
  },
  {
    id: 'in',
    continent: 'asia',
    name: 'India',
    flag: '🇮🇳',
    pingMs: 48,
    localBotNames: ['AaravOP', 'DiyaGG', 'VihaanX', 'AnanyaPro', 'RohanIN', 'KavyaV', 'Arjun99', 'PriyaK', 'KabirPlay', 'MeeraZ', 'AdityaIN', 'IshaanW'],
  },
  {
    id: 'jp',
    continent: 'asia',
    name: 'Japan',
    flag: '🇯🇵',
    pingMs: 52,
    localBotNames: ['HarutoJP', 'YuiTokyo', 'RenPro', 'AoiGG', 'SoraX', 'HinaV', 'Kaito99', 'SakuraK', 'YutoPlay', 'MeiOsaka', 'RikuJP', 'KoharuZ'],
  },
  {
    id: 'kr',
    continent: 'asia',
    name: 'South Korea',
    flag: '🇰🇷',
    pingMs: 49,
    localBotNames: ['MinjunKR', 'SeoYeon', 'JiwonPro', 'HaEunGG', 'DoyunX', 'JisooV', 'Hyunwoo99', 'YunaSeoul', 'SeojunK', 'MinseoZ', 'Taeyang', 'Chaewon'],
  },
  {
    id: 'sg',
    continent: 'asia',
    name: 'Singapore',
    flag: '🇸🇬',
    pingMs: 46,
    localBotNames: ['WeiJieSG', 'RachelGG', 'RyanPro', 'ChloeSG', 'MarcusX', 'XinYiV', 'Daniel99', 'NicoleK', 'CalebSG', 'AmandaZ', 'ZhiHao', 'MeganPlay'],
  },
  {
    id: 'br',
    continent: 'sa',
    name: 'Brazil',
    flag: '🇧🇷',
    pingMs: 55,
    localBotNames: ['GabrielBR', 'HelenaGG', 'ArthurSP', 'AliceRio', 'MiguelPro', 'LauraX', 'BernardoV', 'Manuela99', 'DaviK', 'SophiaBR', 'PedroZ', 'Isabella'],
  },
  {
    id: 'ar',
    continent: 'sa',
    name: 'Argentina',
    flag: '🇦🇷',
    pingMs: 62,
    localBotNames: ['ThiagoAR', 'SofiaBA', 'BenjaPro', 'EmmaGG', 'BautistaX', 'MartinaAR', 'FelipeV', 'Catalina', 'Santino99', 'OliviaAR', 'MateoBA', 'AlmaZ'],
  },
  {
    id: 'au',
    continent: 'oceania',
    name: 'Australia',
    flag: '🇦🇺',
    pingMs: 58,
    localBotNames: ['OliverAU', 'Charlotte', 'LachlanX', 'IslaSyd', 'JackMelb', 'RubyGG', 'CooperPro', 'MatildaV', 'Hudson99', 'WillowAU', 'TobyK', 'ZaraPlay'],
  },
];

export function getServerCountryById(id: string): ServerCountryDef {
  return SERVER_COUNTRIES.find((c) => c.id === id) ?? SERVER_COUNTRIES[0];
}

export function getCountriesByContinent(continent: ContinentId): ServerCountryDef[] {
  return SERVER_COUNTRIES.filter((c) => c.continent === continent);
}

export const MAPS: MapDef[] = [
  {
    id: 'cyber',
    name: 'Tactical Compound',
    subtitle: '3-lane rectangular urban compound with A/B site buildings, breach walls & overhead catwalk.',
    specialty: '3-LANE BREACH COMPOUND',
    themeColor: 0x24e5ff,
    skyColor: 0x1c59c9,
    fogColor: 0x2359b8,
    badge: '3-LANE CQB',
  },
  {
    id: 'magma',
    name: 'Foundry District',
    subtitle: 'Industrial warehouse rectangle split by molten lava canals, iron catwalks & steam vents.',
    specialty: 'LAVA CANALS + STEAM VENTS',
    themeColor: 0xff6b1a,
    skyColor: 0xa63219,
    fogColor: 0x7e2412,
    badge: 'STEAM VENTS',
  },
  {
    id: 'frost',
    name: 'Glacier Fortress',
    subtitle: 'Asymmetric stepped fortress with twin high sniper towers, ice trenches & cryo launch pads.',
    specialty: 'SNIPER TOWERS (FALL RISK)',
    themeColor: 0x7df3ff,
    skyColor: 0x4592db,
    fogColor: 0x67aee6,
    badge: 'SNIPER FORT',
  },
  {
    id: 'skyline',
    name: 'Skybridge Spire',
    subtitle: 'Cross-shaped multi-tier sky deck linked by high bridges, central command spire & boost pads.',
    specialty: 'HIGH-ALTITUDE SKYBRIDGES',
    themeColor: 0xffd62e,
    skyColor: 0x1d6ad1,
    fogColor: 0x3582de,
    badge: 'MULTI-TIER',
  },
  {
    id: 'void',
    name: 'Reactor Facility',
    subtitle: 'Chambered sci-fi containment facility with bulkhead corridors & working warp teleporters.',
    specialty: 'WARP TELEPORTER PADS',
    themeColor: 0xd946ef,
    skyColor: 0x240e44,
    fogColor: 0x30145b,
    badge: 'TELEPORTERS',
  },
  {
    id: 'colosseum',
    name: 'Solar Citadel',
    subtitle: 'Rectangular stepped amphitheater with sunken gladiator pit, colonnade cover & jump arches.',
    specialty: 'TIERED DUEL TERRACES',
    themeColor: 0xffb703,
    skyColor: 0x28479e,
    fogColor: 0x3b5bb5,
    badge: 'TERRACES',
  },
  {
    id: 'sanctum',
    name: 'Blade Sanctum',
    subtitle: 'Cel-shaded dojo dueling pit with elevated side shrines, pillars & jump pads. Blades only — no guns or grenades!',
    specialty: 'MELEE-ONLY SWORD DUELING',
    themeColor: 0xff3b5c,
    skyColor: 0x3b1d5e,
    fogColor: 0x4e2578,
    badge: 'MELEE ONLY',
    meleeOnly: true,
  },
  {
    id: 'verdant',
    name: 'Verdant Basin',
    subtitle: 'Spacious open-terrain highland valley with mossy plateaus, timber outposts, ridge ramps & wind-boost vents.',
    specialty: 'OPEN TERRAIN + HIGHLANDS',
    themeColor: 0x39f076,
    skyColor: 0x267ce8,
    fogColor: 0x5ab0ff,
    badge: 'OPEN FIELD',
  },
  {
    id: 'dune',
    name: 'Sunken Dune',
    subtitle: 'Expansive sun-baked canyon dunes with sandstone ruins, oasis compounds & thermal sand-geyser pads.',
    specialty: 'DUNE RIDGES + RUIN COVER',
    themeColor: 0xffb703,
    skyColor: 0xd97706,
    fogColor: 0xe69f3a,
    badge: 'OPEN DESERT',
  },
  {
    id: 'glacier',
    name: 'Shattered Glacier',
    subtitle: 'Wide alpine tundra plateau with fractured icebergs, cryo research bunkers & long-range glacial ridges.',
    specialty: 'GLACIAL PLAINS + BUNKERS',
    themeColor: 0x5eead4,
    skyColor: 0x1d4ed8,
    fogColor: 0x60a5fa,
    badge: 'OPEN TUNDRA',
  },
];

export const ABILITIES: AbilityDef[] = [
  {
    id: 'dash',
    name: 'Tactical Dash Roll',
    shortName: 'ROLL',
    icon: '💨',
    rarity: 'Common',
    cooldown: 3.0,
    color: 0x24e5ff,
    desc: 'Agile directional tactical roll with brief invulnerability frames (i-frames) that dodge enemy fire, blasts, and Gravity Traps.',
    starter: true,
  },
  {
    id: 'gravity',
    name: 'Gravity Trap',
    shortName: 'VORTEX',
    icon: '🌀',
    rarity: 'Common',
    cooldown: 7.5,
    color: 0x9b4dff,
    desc: 'Deploy a singularity trap that pulls nearby foes inward and deals DOT.',
    starter: true,
  },
  {
    id: 'pulse',
    name: 'Pulse Shockwave',
    shortName: 'PULSE',
    icon: '💥',
    rarity: 'Rare',
    cooldown: 6.5,
    color: 0xffd62e,
    desc: '360° kinetic blast that knocks enemies back and shatters cover.',
    starter: true,
  },
  {
    id: 'shield',
    name: 'Shield Dome',
    shortName: 'SHIELD',
    icon: '🛡️',
    rarity: 'Rare',
    cooldown: 10.0,
    color: 0x38bdf8,
    desc: 'Activate a hard-light dome absorbing 65+ incoming damage.',
    starter: true,
  },
  {
    id: 'beam',
    name: 'Vortex Beam',
    shortName: 'BEAM',
    icon: '⚡',
    rarity: 'Epic',
    cooldown: 9.0,
    color: 0x24e5ff,
    desc: 'Piercing high-energy rail beam that slices through barriers and foes.',
    starter: true,
  },
  {
    id: 'frost_nova',
    name: 'Frost Nova',
    shortName: 'FROST',
    icon: '❄️',
    rarity: 'Epic',
    cooldown: 8.0,
    color: 0x7df3ff,
    desc: 'Cryo blast freezing nearby enemies — deals AoE damage & 55% slow for 3.5s!',
  },
  {
    id: 'blink',
    name: 'Phase Blink',
    shortName: 'BLINK',
    icon: '✨',
    rarity: 'Epic',
    cooldown: 6.0,
    color: 0xd946ef,
    desc: 'Instant 15m forward warp through danger with a plasma afterimage burst!',
  },
  {
    id: 'orbital_strike',
    name: 'Orbital Strike',
    shortName: 'ORBITAL',
    icon: '☄️',
    rarity: 'Mythic',
    cooldown: 13.0,
    color: 0xff4c29,
    desc: 'Call down a devastating sky-laser bombardment at your aim point!',
  },
  {
    id: 'overcharge',
    name: 'Hyper Overcharge',
    shortName: 'SURGE',
    icon: '🔥',
    rarity: 'Mythic',
    cooldown: 12.5,
    color: 0xffb703,
    desc: 'Surge with +35% damage, +30% fire rate & +25% move speed for 6s!',
  },
];

export const ABILITY_ROLL_TIERS: AbilityRollTierDef[] = [
  {
    id: 'standard_ability_roll',
    name: 'Tactical Ability Core',
    price: 120,
    color: 0x24e5ff,
    accent: 0xffd62e,
    desc: 'Roll to unlock new active abilities or upgrade existing ones (up to Lv.5)!',
    odds: { Common: 30, Rare: 34, Epic: 28, Mythic: 8 },
  },
  {
    id: 'mythic_ability_roll',
    name: 'Mythic Singularity Core',
    price: 260,
    color: 0xd946ef,
    accent: 0xffb703,
    desc: 'Zero Commons! Massive 64% Epic & 36% Mythic rate for Orbital Strike & Overcharge!',
    odds: { Common: 0, Rare: 0, Epic: 64, Mythic: 36 },
  },
];

export const CUSTOM_PRESETS: Array<{ id: string; name: string; desc: string; config: Partial<PlayerCustomization> }> = [
  {
    id: 'cyber_street',
    name: 'Cyber Street',
    desc: 'Neon cyan jacket & spiky hair',
    config: { bodyStyle: 'male', outfitType: 'jacket', pantsType: 'tactical', hairHelmet: 'spiky_hair', topColor: 0x24e5ff, bottomColor: 0x1e2538, accentColor: 0xffd62e, hairColor: 0xff3b9a },
  },
  {
    id: 'solar_valkyrie',
    name: 'Solar Ace',
    desc: 'Gold & crimson battle dress',
    config: { bodyStyle: 'female', outfitType: 'dress', pantsType: 'cyber_leggings', hairHelmet: 'ponytail', topColor: 0xffd62e, bottomColor: 0x1e2538, accentColor: 0xff3b9a, hairColor: 0xf8fbff },
  },
  {
    id: 'void_phantom',
    name: 'Void Phantom',
    desc: 'Dark stealth armor & mech helm',
    config: { bodyStyle: 'male', outfitType: 'armor', pantsType: 'cargo', hairHelmet: 'mech_helm', topColor: 0x9b4dff, bottomColor: 0x1e2538, accentColor: 0x24e5ff, hairColor: 0x9b4dff },
  },
  {
    id: 'frost_sniper',
    name: 'Frost Sniper',
    desc: 'Glacial cyber suit & bob cut',
    config: { bodyStyle: 'female', outfitType: 'cyber_suit', pantsType: 'cyber_leggings', hairHelmet: 'bob_cut', topColor: 0xf8fbff, bottomColor: 0x06b6d4, accentColor: 0x24e5ff, hairColor: 0x24e5ff },
  },
];

export const WEAPONS: WeaponDef[] = [
  {
    id: 'rifle',
    slot: 1,
    name: 'Pulse Rifle',
    shortName: 'PULSE',
    damage: 22,
    fireRate: 0.18,
    pellets: 1,
    spread: 0.011,
    projSpeed: 64,
    projLife: 1.2,
    critMult: 1.45,
    magSize: 28,
    reserveMax: 140,
    reloadTime: 1.45,
    recoilPitch: 0.018,
    recoilKick: 0.9,
    color: 0x24e5ff,
    price: 0,
    desc: 'Balanced medium-range energy rifle with crisp accuracy. Starter weapon.',
  },
  {
    id: 'shotgun',
    slot: 2,
    name: 'Scatter Shotgun',
    shortName: 'SHOTGUN',
    damage: 11,
    fireRate: 0.66,
    pellets: 7,
    spread: 0.085,
    projSpeed: 54,
    projLife: 0.44,
    critMult: 1.4,
    magSize: 8,
    reserveMax: 48,
    reloadTime: 1.75,
    recoilPitch: 0.055,
    recoilKick: 1.6,
    color: 0xff7b24,
    price: 280,
    desc: '7-pellet close-range blast that shreds shields and cover.',
  },
  {
    id: 'sniper',
    slot: 3,
    name: 'Plasma Sniper',
    shortName: 'SNIPER',
    damage: 58,
    fireRate: 0.92,
    pellets: 1,
    spread: 0.0018,
    projSpeed: 126,
    projLife: 1.35,
    critMult: 1.65,
    magSize: 5,
    reserveMax: 30,
    reloadTime: 2.05,
    recoilPitch: 0.068,
    recoilKick: 1.85,
    color: 0xa855f7,
    price: 420,
    zoomFov: 44,
    desc: 'High-velocity precision rail. Hold RMB to scope zoom!',
  },
  {
    id: 'smg',
    slot: 4,
    name: 'Rapid SMG',
    shortName: 'SMG',
    damage: 12,
    fireRate: 0.082,
    pellets: 1,
    spread: 0.036,
    projSpeed: 58,
    projLife: 0.92,
    critMult: 1.35,
    magSize: 36,
    reserveMax: 180,
    reloadTime: 1.25,
    recoilPitch: 0.011,
    recoilKick: 0.55,
    color: 0x39f076,
    price: 200,
    desc: 'Blistering rapid-fire blaster built for aggressive combos.',
  },
  {
    id: 'pistol',
    slot: 5,
    name: 'Tactical Pistol',
    shortName: 'PISTOL',
    damage: 24,
    fireRate: 0.24,
    pellets: 1,
    spread: 0.008,
    projSpeed: 68,
    projLife: 1.05,
    critMult: 1.55,
    magSize: 12,
    reserveMax: 84,
    reloadTime: 1.05,
    recoilPitch: 0.014,
    recoilKick: 0.72,
    color: 0xffd62e,
    price: 0,
    desc: 'Fast-draw precision sidearm with rapid reload & high headshot multiplier. Starter secondary.',
  },
  ...EXTRA_WEAPONS,
];

export const WEAPON_SKINS: WeaponSkinDef[] = [
  {
    id: 'cyber_cyan',
    name: 'Cyber Cyan',
    price: 0,
    bodyColor: 0x2288ff,
    trimColor: 0xffd62e,
    glowColor: 0x24e5ff,
    desc: 'Standard issue neon arena finish.',
  },
  {
    id: 'crimson_fury',
    name: 'Crimson Fury',
    price: 75,
    bodyColor: 0xe63946,
    trimColor: 0xffb703,
    glowColor: 0xff4d6d,
    desc: 'Blazing red racing finish with gold rails.',
  },
  {
    id: 'toxic_venom',
    name: 'Toxic Venom',
    price: 110,
    bodyColor: 0x1e2c3a,
    trimColor: 0x39f076,
    glowColor: 0xc2ff24,
    desc: 'Stealth alloy body with acid-lime core.',
  },
  {
    id: 'ultraviolet',
    name: 'Ultraviolet',
    price: 145,
    bodyColor: 0x7b2cbf,
    trimColor: 0xff3b9a,
    glowColor: 0x24e5ff,
    desc: 'Overcharged plasma violet & magenta finish.',
  },
  {
    id: 'arctic_frost',
    name: 'Arctic Frost',
    price: 170,
    bodyColor: 0xdff6ff,
    trimColor: 0x38bdf8,
    glowColor: 0xffffff,
    desc: 'Glacial chrome plating with frozen core glow.',
  },
  {
    id: 'magma_core',
    name: 'Magma Core',
    price: 195,
    bodyColor: 0x2a1a1f,
    trimColor: 0xff6b1a,
    glowColor: 0xffd62e,
    desc: 'Molten volcanic carbon frame with ember vents.',
  },
  {
    id: 'solar_gold',
    name: 'Solar Champion',
    price: 260,
    bodyColor: 0xffb703,
    trimColor: 0xffffff,
    glowColor: 0xff3b9a,
    desc: 'Championship solid-gold prestige wrap.',
  },
  {
    id: 'skyline_chrome',
    name: 'Skyline Chrome',
    price: 210,
    bodyColor: 0xe2e8f0,
    trimColor: 0x24e5ff,
    glowColor: 0xffd62e,
    desc: 'Mirrored aero-titanium plating from Skyline Spire.',
  },
  {
    id: 'emerald_viper',
    name: 'Emerald Viper',
    price: 230,
    bodyColor: 0x0d4f3c,
    trimColor: 0x39f076,
    glowColor: 0x79ff9c,
    desc: 'Scaled jade chassis with venom-plasma barrel.',
  },
  {
    id: 'void_singularity',
    name: 'Void Singularity',
    price: 310,
    bodyColor: 0x160b29,
    trimColor: 0xd946ef,
    glowColor: 0x24e5ff,
    desc: 'Dark-matter frame pulsing with cosmic reactor light.',
  },
  {
    id: 'neon_hyperwave',
    name: 'Neon Hyperwave',
    price: 350,
    bodyColor: 0xff3b9a,
    trimColor: 0x24e5ff,
    glowColor: 0xffd62e,
    desc: 'Synth-arcade tri-tone blaster wrap.',
    animated: 'pulse',
  },
  {
    id: 'bp_neon_vortex_gun',
    name: 'Neon Vortex Reactor',
    price: 0,
    bodyColor: 0x111a36,
    trimColor: 0x24e5ff,
    glowColor: 0xff3b9a,
    desc: 'Season 1 Battle Pass Tier 7 exclusive singularity blaster finish.',
    battlePassOnly: true,
    animated: 'pulse',
  },
  {
    id: 'phantom_carbon',
    name: 'Phantom Carbon',
    price: 290,
    bodyColor: 0x141926,
    trimColor: 0x38bdf8,
    glowColor: 0x24e5ff,
    desc: 'Stealth tactical matte-carbon chassis with precision cyan rails.',
  },
  {
    id: 'celestial_prism',
    name: 'Celestial Prism',
    price: 380,
    gemPrice: 30,
    bodyColor: 0x5b21b6,
    trimColor: 0x24e5ff,
    glowColor: 0xf472b6,
    desc: 'Iridescent prism-shift finish that cycles radiant rainbow hues in battle!',
    animated: 'prism',
  },
  {
    id: 'crimson_dragon',
    name: 'Crimson Dragon',
    price: 340,
    gemPrice: 28,
    bodyColor: 0x7f1d1d,
    trimColor: 0xffd62e,
    glowColor: 0xff6b1a,
    desc: 'Blazing dragon-scale blaster wrap with pulsing solar ember core.',
    animated: 'flame',
  },
  {
    id: 'cyber_sakura',
    name: 'Cyber Sakura',
    price: 310,
    gemPrice: 25,
    bodyColor: 0xf9a8d4,
    trimColor: 0xffffff,
    glowColor: 0xff3b9a,
    desc: 'Neon blossom pearl frame with shimmering petal-pink plasma trim.',
    animated: 'sakura',
  },
  {
    id: 'abyssal_omega',
    name: 'Abyssal Omega',
    price: 420,
    gemPrice: 38,
    bodyColor: 0x090d1f,
    trimColor: 0x39f076,
    glowColor: 0x24e5ff,
    desc: 'Void-forged omega frame pulsing with emerald-cyan reactor waves.',
    animated: 'pulse',
  },
  {
    id: 'nebula_supernova',
    name: 'Nebula Supernova',
    price: 480,
    gemPrice: 42,
    bodyColor: 0x3b0764,
    trimColor: 0xf472b6,
    glowColor: 0x24e5ff,
    desc: 'SPECIAL FX: Starlight prism reactor wrap with orbiting supernova plasma rings!',
    animated: 'prism',
  },
  {
    id: 'admin_slayer_gun',
    name: 'Admin Slayer Overdrive',
    price: 0,
    bodyColor: 0x160a14,
    trimColor: 0xffd62e,
    glowColor: 0xff2255,
    desc: 'EXCLUSIVE REWARD: Unlocked by eliminating an Admin or Owner in battle!',
    adminKillOnly: true,
    animated: 'admin',
  },
  ...EXTRA_WEAPON_SKINS,
];

export const PETS: PetDef[] = [
  {
    id: 'spark_pup',
    name: 'Spark Pup',
    element: 'Volt Beast',
    archetype: 'beast',
    rarity: 'Common',
    primaryColor: 0x2fd6ff,
    accentColor: 0xffe135,
    glowColor: 0x4df5ff,
    speedMult: 1.07,
    damageMult: 1.0,
    cooldownMult: 1.0,
    hpMult: 1.0,
    healBonus: 0,
    bonusText: '+7% Move Speed',
  },
  {
    id: 'pebble_cub',
    name: 'Pebble Cub',
    element: 'Terra Beast',
    archetype: 'beast',
    rarity: 'Common',
    primaryColor: 0xe08d3c,
    accentColor: 0x6ce87a,
    glowColor: 0x9bff6b,
    speedMult: 1.0,
    damageMult: 1.0,
    cooldownMult: 1.0,
    hpMult: 1.14,
    healBonus: 6,
    bonusText: '+14% Max HP, +6 Heal',
  },
  {
    id: 'aero_finch',
    name: 'Aero Finch',
    element: 'Gale Sprite',
    archetype: 'avian',
    rarity: 'Common',
    primaryColor: 0x4de8a4,
    accentColor: 0xffffff,
    glowColor: 0x8effcd,
    speedMult: 1.09,
    damageMult: 1.03,
    cooldownMult: 0.96,
    hpMult: 1.0,
    healBonus: 0,
    bonusText: '+9% Speed, +3% DMG',
  },
  {
    id: 'frost_kitsune',
    name: 'Frost Kitsune',
    element: 'Cryo Spirit',
    archetype: 'beast',
    rarity: 'Rare',
    primaryColor: 0x62d9ff,
    accentColor: 0xffffff,
    glowColor: 0x99f2ff,
    speedMult: 1.05,
    damageMult: 1.04,
    cooldownMult: 0.84,
    hpMult: 1.0,
    healBonus: 0,
    bonusText: '-16% Cooldowns, +5% Speed',
  },
  {
    id: 'ember_drake',
    name: 'Ember Drake',
    element: 'Pyro Wyrm',
    archetype: 'dragon',
    rarity: 'Rare',
    primaryColor: 0xff4c29,
    accentColor: 0xffc928,
    glowColor: 0xff8026,
    speedMult: 1.02,
    damageMult: 1.16,
    cooldownMult: 1.0,
    hpMult: 1.05,
    healBonus: 0,
    bonusText: '+16% Weapon & Skill DMG',
  },
  {
    id: 'cyber_lynx',
    name: 'Cyber Lynx',
    element: 'Neon Volt',
    archetype: 'beast',
    rarity: 'Rare',
    primaryColor: 0x24e5ff,
    accentColor: 0xff3b9a,
    glowColor: 0x7df9ff,
    speedMult: 1.11,
    damageMult: 1.09,
    cooldownMult: 0.9,
    hpMult: 1.04,
    healBonus: 0,
    bonusText: '+11% Speed, +9% DMG, -10% CD',
  },
  {
    id: 'cryo_owl',
    name: 'Cryo Owl',
    element: 'Frost Sentinel',
    archetype: 'avian',
    rarity: 'Rare',
    primaryColor: 0xa5f3fc,
    accentColor: 0x38bdf8,
    glowColor: 0xe0f2fe,
    speedMult: 1.04,
    damageMult: 1.08,
    cooldownMult: 0.82,
    hpMult: 1.1,
    healBonus: 8,
    bonusText: '-18% CD, +10% HP, +8 Heal',
  },
  {
    id: 'void_griffin',
    name: 'Void Griffin',
    element: 'Aether Sovereign',
    archetype: 'avian',
    rarity: 'Epic',
    primaryColor: 0x9b4dff,
    accentColor: 0x24e5ff,
    glowColor: 0xd06bff,
    speedMult: 1.11,
    damageMult: 1.14,
    cooldownMult: 0.84,
    hpMult: 1.08,
    healBonus: 5,
    bonusText: '+14% DMG, -16% CD, +11% Speed',
  },
  {
    id: 'solar_phoenix',
    name: 'Solar Phoenix',
    element: 'Radiant Avatar',
    archetype: 'avian',
    rarity: 'Epic',
    primaryColor: 0xffaa1d,
    accentColor: 0xff3b9a,
    glowColor: 0xffe85c,
    speedMult: 1.08,
    damageMult: 1.18,
    cooldownMult: 0.88,
    hpMult: 1.18,
    healBonus: 14,
    bonusText: '+18% DMG, +18% HP, +14 Heal',
  },
  {
    id: 'glacier_wyvern',
    name: 'Glacier Wyvern',
    element: 'Crystal Dragon',
    archetype: 'dragon',
    rarity: 'Epic',
    primaryColor: 0x38bdf8,
    accentColor: 0xe0f2fe,
    glowColor: 0x7dd3fc,
    speedMult: 1.09,
    damageMult: 1.16,
    cooldownMult: 0.8,
    hpMult: 1.16,
    healBonus: 10,
    bonusText: '-20% CD, +16% DMG, +16% HP',
  },
  {
    id: 'obsidian_golem',
    name: 'Obsidian Hound',
    element: 'Magma Core',
    archetype: 'beast',
    rarity: 'Epic',
    primaryColor: 0x3f2428,
    accentColor: 0xff6b1a,
    glowColor: 0xffd62e,
    speedMult: 1.06,
    damageMult: 1.21,
    cooldownMult: 0.88,
    hpMult: 1.2,
    healBonus: 10,
    bonusText: '+21% DMG, +20% HP, -12% CD',
  },
  {
    id: 'astral_leviathan',
    name: 'Astral Leviathan',
    element: 'Cosmic Mythic',
    archetype: 'dragon',
    rarity: 'Mythic',
    primaryColor: 0x1bf2ff,
    accentColor: 0xff3b9a,
    glowColor: 0xb7ffff,
    speedMult: 1.15,
    damageMult: 1.24,
    cooldownMult: 0.78,
    hpMult: 1.2,
    healBonus: 15,
    bonusText: '+24% DMG, -22% CD, +20% HP, +15% Spd',
  },
  {
    id: 'omega_hyperion',
    name: 'Omega Hyperion',
    element: 'Starcore Mythic',
    archetype: 'seraph',
    rarity: 'Mythic',
    primaryColor: 0xffd62e,
    accentColor: 0xff2f6e,
    glowColor: 0xfff5a8,
    speedMult: 1.14,
    damageMult: 1.28,
    cooldownMult: 0.8,
    hpMult: 1.24,
    healBonus: 20,
    bonusText: '+28% DMG, +24% HP, -20% CD, +20 Heal',
  },
  {
    id: 'nebula_seraph',
    name: 'Nebula Seraph',
    element: 'Void Mythic',
    archetype: 'seraph',
    rarity: 'Mythic',
    primaryColor: 0xa855f7,
    accentColor: 0x24e5ff,
    glowColor: 0xf0abfc,
    speedMult: 1.16,
    damageMult: 1.25,
    cooldownMult: 0.76,
    hpMult: 1.22,
    healBonus: 18,
    bonusText: '-24% CD, +25% DMG, +22% HP, +16% Spd',
  },
  {
    id: 'prism_valkyrie',
    name: 'Prism Valkyrie',
    element: 'Spectrum Mythic',
    archetype: 'seraph',
    rarity: 'Mythic',
    primaryColor: 0xff3b9a,
    accentColor: 0xffd62e,
    glowColor: 0x7df9ff,
    speedMult: 1.18,
    damageMult: 1.3,
    cooldownMult: 0.76,
    hpMult: 1.25,
    healBonus: 22,
    bonusText: '+30% DMG, +25% HP, -24% CD, +18% Spd',
  },
  {
    id: 'emerald_mantis',
    name: 'Emerald Mantis',
    element: 'Jungle Blade',
    archetype: 'beast',
    rarity: 'Rare',
    primaryColor: 0x10b981,
    accentColor: 0xc2ff24,
    glowColor: 0x6ee7b7,
    speedMult: 1.12,
    damageMult: 1.12,
    cooldownMult: 0.9,
    hpMult: 1.06,
    healBonus: 4,
    bonusText: '+12% Speed, +12% DMG, -10% CD',
  },
  {
    id: 'storm_raptor',
    name: 'Storm Raptor',
    element: 'Tempest Volt',
    archetype: 'avian',
    rarity: 'Epic',
    primaryColor: 0x0ea5e9,
    accentColor: 0xffd62e,
    glowColor: 0x38bdf8,
    speedMult: 1.15,
    damageMult: 1.17,
    cooldownMult: 0.82,
    hpMult: 1.12,
    healBonus: 8,
    bonusText: '+15% Speed, +17% DMG, -18% CD',
  },
  {
    id: 'eclipse_lion',
    name: 'Eclipse Lion',
    element: 'Solar Flare',
    archetype: 'beast',
    rarity: 'Epic',
    primaryColor: 0xf59e0b,
    accentColor: 0x7c3aed,
    glowColor: 0xfde047,
    speedMult: 1.1,
    damageMult: 1.22,
    cooldownMult: 0.85,
    hpMult: 1.2,
    healBonus: 12,
    bonusText: '+22% DMG, +20% HP, +12 Heal',
  },
  {
    id: 'cosmic_dragon',
    name: 'Cosmic Dragon',
    element: 'Galactic Mythic',
    archetype: 'dragon',
    rarity: 'Mythic',
    primaryColor: 0x6366f1,
    accentColor: 0x24e5ff,
    glowColor: 0xf0abfc,
    speedMult: 1.2,
    damageMult: 1.32,
    cooldownMult: 0.74,
    hpMult: 1.28,
    healBonus: 25,
    bonusText: '+32% DMG, +28% HP, -26% CD, +20% Spd',
  },
  {
    id: 'tempest_behemoth',
    name: 'Tempest Behemoth',
    element: 'Storm Elemental Beast',
    archetype: 'beast',
    rarity: 'Mythic',
    primaryColor: 0x0ea5e9,
    accentColor: 0xffd62e,
    glowColor: 0x7df9ff,
    speedMult: 1.22,
    damageMult: 1.3,
    cooldownMult: 0.76,
    hpMult: 1.32,
    healBonus: 22,
    bonusText: '+30% DMG, +32% HP, -24% CD, +22% Spd',
  },
  {
    id: 'celestial_seraphim',
    name: 'Celestial Seraphim',
    element: 'Divine Light Creature',
    archetype: 'seraph',
    rarity: 'Mythic',
    primaryColor: 0xfff7d6,
    accentColor: 0xffd62e,
    glowColor: 0x24e5ff,
    speedMult: 1.18,
    damageMult: 1.28,
    cooldownMult: 0.7,
    hpMult: 1.3,
    healBonus: 32,
    bonusText: '+28% DMG, +30% HP, -30% CD, +32 Heal',
  },
  {
    id: 'pyro_sovereign',
    name: 'Pyro Sovereign',
    element: 'Magma Elemental Dragon',
    archetype: 'dragon',
    rarity: 'Mythic',
    primaryColor: 0xdc2626,
    accentColor: 0xffa617,
    glowColor: 0xffe066,
    speedMult: 1.18,
    damageMult: 1.36,
    cooldownMult: 0.78,
    hpMult: 1.26,
    healBonus: 20,
    bonusText: '+36% DMG, +26% HP, -22% CD, +18% Spd',
  },
  {
    id: 'aether_archon',
    name: 'Aether Archon',
    element: 'Divine Sky Creature',
    archetype: 'avian',
    rarity: 'Mythic',
    primaryColor: 0x38bdf8,
    accentColor: 0xf472b6,
    glowColor: 0xffffff,
    speedMult: 1.26,
    damageMult: 1.26,
    cooldownMult: 0.72,
    hpMult: 1.28,
    healBonus: 26,
    bonusText: '+26% DMG, +28% HP, -28% CD, +26% Spd',
  },
  {
    id: 'sovereign_hydra',
    name: 'Sovereign Sentinel',
    element: 'Owner-Slayer Mythic',
    archetype: 'dragon',
    rarity: 'Mythic',
    primaryColor: 0x090d1f,
    accentColor: 0xffd62e,
    glowColor: 0xff3b9a,
    speedMult: 1.24,
    damageMult: 1.38,
    cooldownMult: 0.7,
    hpMult: 1.35,
    healBonus: 35,
    bonusText: '+38% DMG, +35% HP, -30% CD, +24% Spd · OWNER-SLAYER EXCLUSIVE',
    ownerKillOnly: true,
  },
  {
    id: 'evo_chronos_dragon',
    name: 'EVO Chronos Dragon',
    element: 'EVO Time Dragon',
    archetype: 'dragon',
    rarity: 'Mythic',
    primaryColor: 0x090d1f,
    accentColor: 0x24e5ff,
    glowColor: 0xffd62e,
    speedMult: 1.28,
    damageMult: 1.42,
    cooldownMult: 0.68,
    hpMult: 1.38,
    healBonus: 36,
    bonusText: '⚡ EVO PET: +42% DMG, +38% HP, -32% CD, +28% Spd',
  },
  {
    id: 'evo_starlight_seraph',
    name: 'EVO Starlight Seraph',
    element: 'EVO Divine Seraph',
    archetype: 'seraph',
    rarity: 'Mythic',
    primaryColor: 0xfff7d6,
    accentColor: 0xff3b9a,
    glowColor: 0x24e5ff,
    speedMult: 1.26,
    damageMult: 1.4,
    cooldownMult: 0.66,
    hpMult: 1.36,
    healBonus: 42,
    bonusText: '⚡ EVO PET: +40% DMG, +36% HP, -34% CD, +42 Heal',
  },
  {
    id: 'evo_storm_titan',
    name: 'EVO Storm Titan',
    element: 'EVO Elemental Beast',
    archetype: 'beast',
    rarity: 'Mythic',
    primaryColor: 0x0ea5e9,
    accentColor: 0x39f076,
    glowColor: 0xffd62e,
    speedMult: 1.3,
    damageMult: 1.44,
    cooldownMult: 0.7,
    hpMult: 1.4,
    healBonus: 34,
    bonusText: '⚡ EVO PET: +44% DMG, +40% HP, -30% CD, +30% Spd',
  },
];

export const EGG_TIERS: EggTierDef[] = [
  {
    id: 'volt_egg',
    name: 'Volt Starter Egg',
    price: 80,
    color: 0x24e5ff,
    accent: 0xffd62e,
    patternColor: 0x0f5ca8,
    desc: 'Starter capsule for Common & Rare companions — ultra-rare 0.3% Mythic chance!',
    odds: { Common: 76, Rare: 20, Epic: 3.7, Mythic: 0.3 },
    featuredPetIds: ['spark_pup', 'aero_finch', 'cyber_lynx'],
  },
  {
    id: 'emerald_jungle_egg',
    name: 'Emerald Jungle Egg',
    price: 105,
    color: 0x10b981,
    accent: 0xc2ff24,
    patternColor: 0x064e3b,
    desc: 'Wild bio-capsule tuned for Emerald Mantis, Aero Finch, and agile nature beasts!',
    odds: { Common: 64, Rare: 29, Epic: 6.4, Mythic: 0.6 },
    featuredPetIds: ['emerald_mantis', 'pebble_cub', 'aero_finch'],
  },
  {
    id: 'neon_cyber_egg',
    name: 'Neon Cyber Egg',
    price: 130,
    color: 0x00f5d4,
    accent: 0xff3b9a,
    patternColor: 0x162447,
    desc: 'High-tech synth capsule tuned for Cyber Lynx, Void Griffin, and electric speedsters.',
    odds: { Common: 55, Rare: 35, Epic: 9, Mythic: 1 },
    featuredPetIds: ['cyber_lynx', 'void_griffin', 'astral_leviathan'],
  },
  {
    id: 'storm_surge_egg',
    name: 'Storm Surge Egg',
    price: 155,
    color: 0x0ea5e9,
    accent: 0xffd62e,
    patternColor: 0x1e3a8a,
    desc: 'Crackling tempest capsule featuring Storm Raptor and high-speed Volt spirits!',
    odds: { Common: 46, Rare: 40, Epic: 12.5, Mythic: 1.5 },
    featuredPetIds: ['storm_raptor', 'cyber_lynx', 'spark_pup'],
  },
  {
    id: 'frost_crystal_egg',
    name: 'Frost Crystal Egg',
    price: 175,
    color: 0x7dd3fc,
    accent: 0xffffff,
    patternColor: 0x0284c7,
    desc: 'Glacial shard egg packed with cooldown-slashing Cryo spirits and Crystal Dragons!',
    odds: { Common: 38, Rare: 44, Epic: 16, Mythic: 2 },
    featuredPetIds: ['frost_kitsune', 'cryo_owl', 'glacier_wyvern'],
  },
  {
    id: 'magma_core_egg',
    name: 'Magma Core Egg',
    price: 220,
    color: 0xff6b1a,
    accent: 0xffd62e,
    patternColor: 0x451218,
    desc: 'Volcanic forge pod bursting with high-damage Pyro wyrms and molten Epics.',
    odds: { Common: 28, Rare: 48, Epic: 21, Mythic: 3 },
    featuredPetIds: ['ember_drake', 'obsidian_golem', 'solar_phoenix', 'omega_hyperion'],
  },
  {
    id: 'solar_eclipse_egg',
    name: 'Solar Eclipse Egg',
    price: 255,
    color: 0xf59e0b,
    accent: 0x7c3aed,
    patternColor: 0x3b0764,
    desc: 'Radiant twilight capsule featuring Eclipse Lion, Solar Phoenix & Starcore Mythics!',
    odds: { Common: 20, Rare: 50, Epic: 25.5, Mythic: 4.5 },
    featuredPetIds: ['eclipse_lion', 'solar_phoenix', 'omega_hyperion'],
  },
  {
    id: 'void_star_egg',
    name: 'Void Star Egg',
    price: 290,
    color: 0xa855f7,
    accent: 0x24e5ff,
    patternColor: 0x1e093b,
    desc: 'Zero Commons! Cosmic singularity egg with high Epic & rare 6% Mythic odds.',
    odds: { Common: 0, Rare: 62, Epic: 32, Mythic: 6 },
    featuredPetIds: ['void_griffin', 'nebula_seraph', 'astral_leviathan'],
  },
  {
    id: 'mythic_prism_egg',
    name: 'Mythic Prism Egg',
    price: 420,
    color: 0xffd62e,
    accent: 0xff3b9a,
    patternColor: 0x24e5ff,
    desc: 'Apex Championship Capsule! Rare/Epic/Mythic only — prized 9% Mythic drop rate!',
    odds: { Common: 0, Rare: 41, Epic: 50, Mythic: 9 },
    featuredPetIds: ['prism_valkyrie', 'omega_hyperion', 'nebula_seraph', 'astral_leviathan'],
  },
  {
    id: 'galactic_omega_egg',
    name: 'Galactic Omega Egg',
    price: 550,
    color: 0x6366f1,
    accent: 0xf0abfc,
    patternColor: 0x0f172a,
    desc: 'Ultimate Galactic Vault! Rare 14% Mythic rate — home of the legendary Cosmic Dragon!',
    odds: { Common: 0, Rare: 24, Epic: 62, Mythic: 14 },
    featuredPetIds: ['cosmic_dragon', 'prism_valkyrie', 'omega_hyperion', 'nebula_seraph'],
  },
  {
    id: 'elemental_beast_mythic_egg',
    name: 'Elemental Beast Mythic Egg',
    price: 680,
    color: 0x0ea5e9,
    accent: 0xff6b1a,
    patternColor: 0xffd62e,
    desc: 'Rare Mythic Capsule! Zero Commons or Rares — 22% Mythic rate for exclusive Elemental Beasts!',
    odds: { Common: 0, Rare: 0, Epic: 78, Mythic: 22 },
    featuredPetIds: ['tempest_behemoth', 'pyro_sovereign', 'cosmic_dragon', 'astral_leviathan'],
  },
  {
    id: 'divine_sanctum_mythic_egg',
    name: 'Divine Sanctum Mythic Egg',
    price: 820,
    color: 0xfff7d6,
    accent: 0x24e5ff,
    patternColor: 0xffd62e,
    desc: 'Ultra-Rare Divine Vault! 30% Mythic rate featuring Celestial Seraphim & Aether Archon!',
    odds: { Common: 0, Rare: 0, Epic: 70, Mythic: 30 },
    featuredPetIds: ['celestial_seraphim', 'aether_archon', 'tempest_behemoth', 'pyro_sovereign'],
  },
];

export const SKINS: SkinDef[] = [
  {
    id: 'cobalt_striker',
    name: 'Cobalt Striker',
    price: 0,
    primary: 0x2288ff,
    secondary: 0xf4f8ff,
    accent: 0xffcc1e,
    visor: 0x24f0ff,
    desc: 'Standard issue arena challenger armor.',
  },
  {
    id: 'crimson_blaze',
    name: 'Crimson Blaze',
    price: 80,
    primary: 0xff334b,
    secondary: 0xfff3d1,
    accent: 0xffa617,
    visor: 0xffe838,
    desc: 'Hot-rod comic plating built for brawlers.',
  },
  {
    id: 'neon_venom',
    name: 'Neon Venom',
    price: 120,
    primary: 0x22d96e,
    secondary: 0x1b2434,
    accent: 0xc2ff24,
    visor: 0x55ff9e,
    desc: 'Toxic lime trim with stealth matte plates.',
  },
  {
    id: 'cyber_violet',
    name: 'Cyber Violet',
    price: 160,
    primary: 0x8f3dff,
    secondary: 0xf4ecff,
    accent: 0xff3ba7,
    visor: 0x24e5ff,
    desc: 'Electrified vortex-tuned battle chassis.',
  },
  {
    id: 'skyline_ace',
    name: 'Skyline Ace',
    price: 195,
    primary: 0x0ea5e9,
    secondary: 0xf8fafc,
    accent: 0xffd62e,
    visor: 0x38bdf8,
    desc: 'Aerodynamic sky-patrol jacket & chrome trim.',
  },
  {
    id: 'emerald_dragon',
    name: 'Emerald Dragon',
    price: 225,
    primary: 0x10b981,
    secondary: 0x0f172a,
    accent: 0xfbbf24,
    visor: 0x6ee7b7,
    desc: 'Mythic jade scales with gilded combat crests.',
  },
  {
    id: 'solar_gold',
    name: 'Solar Champion',
    price: 240,
    primary: 0xffb703,
    secondary: 0xffffff,
    accent: 0xff3b9a,
    visor: 0x3bf8ff,
    desc: 'Championship gold plating for top climbers.',
  },
  {
    id: 'shadow_ink',
    name: 'Ink Phantom',
    price: 280,
    primary: 0x262c3f,
    secondary: 0x161a26,
    accent: 0x24e5ff,
    visor: 0xff3b7d,
    desc: 'Bold noir-comic suit with neon edges.',
  },
  {
    id: 'void_starlight',
    name: 'Void Starlight',
    price: 340,
    primary: 0x2e1065,
    secondary: 0xf5d0fe,
    accent: 0xe879f9,
    visor: 0x24e5ff,
    desc: 'Cosmic reactor battleweave infused with starcore light.',
  },
  {
    id: 'mecha_cobalt',
    name: 'Mecha Overlord',
    price: 400,
    primary: 0xff3b9a,
    secondary: 0x1e293b,
    accent: 0x24e5ff,
    visor: 0xffd62e,
    desc: 'Apex heavy cybernetic suit for arena legends.',
  },
  {
    id: 'bp_vortex_striker',
    name: 'Vortex Striker S1',
    price: 0,
    primary: 0x00d2ff,
    secondary: 0x101830,
    accent: 0xff3b9a,
    visor: 0xffd62e,
    desc: 'Season 1 Battle Pass Tier 5 exclusive neon vortex armor.',
    battlePassOnly: true,
  },
  {
    id: 'bp_neon_overlord',
    name: 'Neon Overlord S1',
    price: 0,
    primary: 0x7c3aed,
    secondary: 0xf8fbff,
    accent: 0x24e5ff,
    visor: 0xff3b9a,
    desc: 'Season 1 Battle Pass Tier 15 prestige contender suit.',
    battlePassOnly: true,
  },
  {
    id: 'tactical_ghost',
    name: 'Tactical Ghost',
    price: 310,
    primary: 0x1e293b,
    secondary: 0xe2e8f0,
    accent: 0x38bdf8,
    visor: 0x24e5ff,
    desc: 'Spec-ops modular tactical vest with stealth matte plating.',
  },
  {
    id: 'admin_slayer',
    name: 'Admin Slayer',
    price: 0,
    primary: 0x120816,
    secondary: 0xffd62e,
    accent: 0xff2255,
    visor: 0xffd62e,
    desc: 'EXCLUSIVE MYTHIC SUIT: Eliminate an Admin or Owner in any match to unlock!',
    adminKillOnly: true,
    specialFx: 'admin',
  },
  {
    id: 'starfall_valkyrie',
    name: 'Starfall Valkyrie',
    price: 420,
    gemPrice: 35,
    primary: 0x3b82f6,
    secondary: 0xf8fafc,
    accent: 0xffd62e,
    visor: 0x7df9ff,
    desc: 'SPECIAL FX SUIT: Orbiting celestial starlight crystals & radiant golden halo ring!',
    specialFx: 'starlight',
  },
  {
    id: 'inferno_sovereign',
    name: 'Inferno Sovereign',
    price: 460,
    gemPrice: 40,
    primary: 0xb91c1c,
    secondary: 0x1e1b2e,
    accent: 0xff6b1a,
    visor: 0xffe838,
    desc: 'SPECIAL FX SUIT: Blazing ember crown flames & rotating solar magma aura!',
    specialFx: 'inferno',
  },
  {
    id: 'aurora_monarch',
    name: 'Aurora Monarch',
    price: 500,
    gemPrice: 45,
    primary: 0x059669,
    secondary: 0xf0fdf4,
    accent: 0x24e5ff,
    visor: 0xa7f3d0,
    desc: 'SPECIAL FX SUIT: Shimmering twin prism aurora rings & floating crystal shards!',
    specialFx: 'aurora',
  },
  {
    id: 'void_seraph',
    name: 'Void Seraph',
    price: 560,
    gemPrice: 50,
    primary: 0x4c1d95,
    secondary: 0xf5d0fe,
    accent: 0xe879f9,
    visor: 0x24e5ff,
    desc: 'SPECIAL FX SUIT: Twin dark-matter halos & orbiting void energy spheres!',
    specialFx: 'void_halo',
  },
  {
    id: 'tourney_champion_aura',
    name: 'Grand Champion Aura',
    price: 0,
    primary: 0xffd62e,
    secondary: 0xffffff,
    accent: 0x24e5ff,
    visor: 0xff3b9a,
    desc: 'TOURNAMENT EXCLUSIVE AURA: Radiant golden champion halo crown, twin victory rings & prism stars!',
    tournamentOnly: true,
    specialFx: 'tournament',
  },
  ...EXTRA_CHAR_SKINS,
];

export const PET_SKINS: PetSkinDef[] = [
  {
    id: 'classic',
    name: 'Classic Natural',
    price: 0,
    primaryColor: 0x000000,
    accentColor: 0x000000,
    glowColor: 0x000000,
    style: 'classic',
    desc: 'Your pet\'s original elemental coat and aura.',
  },
  {
    id: 'pet_cyber_neon',
    name: 'Cyber Holo-Mech',
    price: 140,
    primaryColor: 0x14213d,
    accentColor: 0x24e5ff,
    glowColor: 0xff3b9a,
    style: 'cyber',
    desc: 'Sleek cybernetic visor plating with pulsing neon rings.',
  },
  {
    id: 'pet_magma_core',
    name: 'Magma Forged',
    price: 180,
    primaryColor: 0x2a1215,
    accentColor: 0xff6b1a,
    glowColor: 0xffd62e,
    style: 'flame',
    desc: 'Obsidian volcanic scales with blazing ember crown.',
  },
  {
    id: 'pet_glacial_crystal',
    name: 'Glacial Crystal',
    price: 210,
    primaryColor: 0xb8f3ff,
    accentColor: 0x38bdf8,
    glowColor: 0xffffff,
    style: 'crystal',
    desc: 'Faceted diamond-frost coat with orbiting ice shards.',
  },
  {
    id: 'pet_royal_gold',
    name: 'Royal Champion',
    price: 280,
    primaryColor: 0xffb703,
    accentColor: 0xffffff,
    glowColor: 0xffe85c,
    style: 'crown',
    desc: 'Solid-gold champion finish topped with a floating royal crown.',
  },
  {
    id: 'pet_celestial_halo',
    name: 'Celestial Seraph',
    price: 320,
    primaryColor: 0x7c3aed,
    accentColor: 0xf0abfc,
    glowColor: 0x24e5ff,
    style: 'halo',
    desc: 'Starlight amethyst finish with a radiant floating halo.',
  },
  {
    id: 'pet_admin_slayer',
    name: 'Admin Slayer Sovereign',
    price: 0,
    primaryColor: 0x160a1c,
    accentColor: 0xff2255,
    glowColor: 0xffd62e,
    style: 'crown',
    desc: 'EXCLUSIVE: Unlocked by eliminating an Admin or Owner in combat!',
    adminKillOnly: true,
  },
  {
    id: 'evo_prism_aura',
    name: 'EVO Prism Aura',
    price: 420,
    primaryColor: 0x090d1f,
    accentColor: 0x24e5ff,
    glowColor: 0xff3b9a,
    style: 'halo',
    desc: 'Radiant EVO prismatic aura ring & neon energy core for any companion!',
  },
  {
    id: 'celestial_gold_pet',
    name: 'Celestial Crown',
    price: 340,
    primaryColor: 0xfff7d6,
    accentColor: 0xffd62e,
    glowColor: 0xffb703,
    style: 'crown',
    desc: 'Divine golden sovereign crown with radiant sunbeams.',
  },
  {
    id: 'void_singularity_pet',
    name: 'Void Singularity',
    price: 360,
    primaryColor: 0x1e093b,
    accentColor: 0xd946ef,
    glowColor: 0x24e5ff,
    style: 'crystal',
    desc: 'Orbiting dark-matter crystal shards & violet plasma aura.',
  },
  {
    id: 'inferno_crown_pet',
    name: 'Inferno Sovereign',
    price: 310,
    primaryColor: 0x7f1d1d,
    accentColor: 0xff6b1a,
    glowColor: 0xffd62e,
    style: 'flame',
    desc: 'Blazing magma mane & floating ember sparks.',
  },
  {
    id: 'frost_diamond_pet',
    name: 'Glacier Diamond',
    price: 290,
    primaryColor: 0xe0f2fe,
    accentColor: 0x38bdf8,
    glowColor: 0xffffff,
    style: 'crystal',
    desc: 'Crystalline frost-diamond shell with icy shimmer.',
  },
  {
    id: 'cyber_mecha_pet',
    name: 'Cyber Mecha-Core',
    price: 275,
    primaryColor: 0x111827,
    accentColor: 0x39f076,
    glowColor: 0x24e5ff,
    style: 'cyber',
    desc: 'Armored neon-emerald tactical cyber frame.',
  },
];

export const ACCESSORIES: AccessoryDef[] = [
  { id: 'none', name: 'No Gear', price: 0, color: 0x6b7aa1, desc: 'Clean head/hair silhouette.' },
  { id: 'visor', name: 'Cyber Shades', price: 65, color: 0x24e5ff, desc: 'Glowing neon comic visor shades.' },
  { id: 'cap', name: 'Arcade Cap', price: 90, color: 0xff3b9a, desc: 'Street-style battle cap with emblem.' },
  { id: 'headset', name: 'Comms Headset', price: 115, color: 0x39f076, desc: 'Tactical cyber-arcade comms headset.' },
  { id: 'tech_goggles', name: 'Tech Goggles', price: 120, color: 0xffd62e, desc: 'Retro-futuristic aviator goggles worn on forehead.' },
  { id: 'ribbon_bow', name: 'Neon Ribbon Bow', price: 95, color: 0xff3b9a, desc: 'Crisp cel-shaded cyber ribbon bow accent.' },
  { id: 'cat_ears', name: 'Neon Cat Ears', price: 135, color: 0xff66c4, desc: 'Glowing cel-shaded cyber cat ear band.' },
  { id: 'fox_ears', name: 'Kitsune Fox Ears', price: 155, color: 0xff7b24, desc: 'Tall glowing elemental fox ears with inner tips.' },
  { id: 'horns', name: 'Vortex Horns', price: 145, color: 0xff7b24, desc: 'Twin cel-shaded energy horns.' },
  { id: 'tiara', name: 'Starlight Tiara', price: 185, color: 0xf472b6, desc: 'Royal crystal-gem tiara gleaming above your brow.' },
  { id: 'wings', name: 'Holo Wings', price: 195, color: 0x24e5ff, desc: 'Translucent hard-light jetpack wings on your back.' },
  { id: 'angel_wings', name: 'Seraph Angel Wings', price: 275, color: 0xffffff, desc: 'Radiant feathered celestial wings with golden trim.' },
  { id: 'crown', name: 'Apex Halo Crown', price: 220, color: 0xffd62e, desc: 'Floating golden champion halo crown.' },
  { id: 'aura_halo', name: 'Singularity Halo', price: 290, color: 0xd946ef, desc: 'Twin orbiting cosmic reactor rings.' },
  { id: 'flame_halo', name: 'Solar Flame Halo', price: 265, color: 0xff6b1a, desc: 'Blazing floating solar-crest ring behind your head.' },
  { id: 'scarf', name: 'Neon Flow Scarf', price: 110, color: 0xff3b9a, desc: 'Stylish glowing street-combat scarf wrapped around your collar.' },
  { id: 'backpack', name: 'Holo Thruster Pack', price: 165, color: 0x24e5ff, desc: 'Dual-vent futuristic tactical jet-pack on your back.' },
  { id: 'katana_back', name: 'Cyber Blade Sheath', price: 245, color: 0xffd62e, desc: 'Crossed neon plasma-katana sheath mounted across your back.' },
  {
    id: 'vortex_crest',
    name: 'Prism Vortex Crest',
    price: 0,
    color: 0x24e5ff,
    desc: 'Season 1 Battle Pass Tier 13 exclusive floating prism crest.',
    battlePassOnly: true,
  },
];

export const OUTFIT_SHOP = [
  { id: 'jacket' as const, name: 'Tactical Jacket', price: 0, desc: 'Classic arena operative jacket.' },
  { id: 'dress' as const, name: 'Battle Dress', price: 0, femaleFeatured: true, desc: 'Flared cel-shaded combat dress with energy belt.' },
  { id: 'sundress' as const, name: 'Neon Sundress', price: 0, femaleFeatured: true, desc: 'Breezy layered summer dress with glowing trim.' },
  { id: 'shirt' as const, name: 'Street Tee', price: 0, desc: 'Clean short-sleeve arena jersey.' },
  { id: 'hoodie' as const, name: 'Cyber Hoodie', price: 0, desc: 'Cozy street hoodie with neon hood collar.' },
  { id: 'ballgown' as const, name: 'Starlight Ballgown', price: 180, gemPrice: 15, femaleFeatured: true, desc: 'Dramatic wide-tiered gala gown with crystal bodice.' },
  { id: 'tactical_dress' as const, name: 'Valkyrie Combat Dress', price: 160, gemPrice: 12, femaleFeatured: true, desc: 'Armored pleated tactical dress with shoulder guards.' },
  { id: 'cyber_kimono' as const, name: 'Cyber Kimono Dress', price: 210, gemPrice: 18, femaleFeatured: true, desc: 'Modernized neon-trimmed kimono robes & obi sash.' },
  { id: 'crop_jacket' as const, name: 'Cropped Street Jacket', price: 145, femaleFeatured: true, desc: 'Sleek cropped bomber jacket with glowing straps.' },
  { id: 'neon_hoodie' as const, name: 'Neon Prism Hoodie', price: 155, desc: 'Oversized glowing graphic hoodie with cyber strings.' },
  { id: 'armor' as const, name: 'Heavy Titan Armor', price: 190, desc: 'Reinforced shoulder pauldrons & chest reactor.' },
  { id: 'cyber_suit' as const, name: 'Spec-Ops Cyber Suit', price: 200, desc: 'Form-fitting tactical tech bodysuit.' },
  { id: 'trench_coat' as const, name: 'Phantom Trench Coat', price: 220, desc: 'Flowing long coat with high armored collar.' },
  { id: 'samurai_vest' as const, name: 'Ronin Battle Vest', price: 235, desc: 'Layered lamellar tactical chest armor.' },
  { id: 'tactical_ops' as const, name: 'Modular Tac-Vest', price: 175, desc: 'Utility pouch rig with radio shoulder mount.' },
  { id: 'cyber_ninja' as const, name: 'Shadow Shinobi Suit', price: 250, gemPrice: 20, desc: 'Sleek stealth ninja wrap with glowing scarf.' },
];

export const TRAILS: TrailDef[] = [
  {
    id: 'cyan_streak',
    name: 'Cyan Streak',
    price: 0,
    color: 0x24e5ff,
    glow: 0x9ef6ff,
    desc: 'Crisp electric cyan dash afterimages.',
  },
  {
    id: 'plasma_magenta',
    name: 'Plasma Magenta',
    price: 75,
    color: 0xff3b9a,
    glow: 0xff9ed2,
    desc: 'Vibrant pink-magenta burst wake.',
  },
  {
    id: 'inferno_sparks',
    name: 'Inferno Sparks',
    price: 125,
    color: 0xff6b1a,
    glow: 0xffd23f,
    desc: 'Blazing orange-gold thruster trail.',
  },
  {
    id: 'emerald_surge',
    name: 'Emerald Surge',
    price: 155,
    color: 0x39f076,
    glow: 0xb7ffd1,
    desc: 'Hyper-charged neon emerald slipstream.',
  },
  {
    id: 'cryo_blizzard',
    name: 'Cryo Blizzard',
    price: 180,
    color: 0x99f6ff,
    glow: 0xffffff,
    desc: 'Frosty crystal afterimage wake.',
  },
  {
    id: 'starlight_gold',
    name: 'Starlight Gold',
    price: 200,
    color: 0xffe033,
    glow: 0xffffff,
    desc: 'Dazzling golden champion afterglow.',
  },
  {
    id: 'void_warp',
    name: 'Void Warp',
    price: 260,
    color: 0xa855f7,
    glow: 0xf0abfc,
    desc: 'Singularity phase-shift violet trail.',
  },
  {
    id: 'rainbow_prism',
    name: 'Prism Overdrive',
    price: 340,
    color: 0xff3b9a,
    glow: 0x24e5ff,
    desc: 'Ultra-bright championship spectrum burst.',
  },
  {
    id: 'bp_hyper_vortex_trail',
    name: 'Hyper Vortex Wake',
    price: 0,
    color: 0x24e5ff,
    glow: 0xffd62e,
    desc: 'Season 1 Battle Pass Tier 9 exclusive spiral vortex trail.',
    battlePassOnly: true,
  },
  {
    id: 'admin_slayer_trail',
    name: 'Admin Slayer Crimson Wake',
    price: 0,
    color: 0xff2255,
    glow: 0xffd62e,
    desc: 'EXCLUSIVE: Unlocked by eliminating an Admin or Owner in battle!',
    adminKillOnly: true,
  },
];

export const CUSTOM_COLOR_SWATCHES = [
  0x2288ff,
  0xff3b9a,
  0xffd62e,
  0x24e5ff,
  0x39f076,
  0xff6b1a,
  0x9b4dff,
  0xf8fbff,
  0x1e2538,
  0xe63946,
  0x06b6d4,
  0xf59e0b,
];

export const HAIR_COLOR_SWATCHES = [
  0x1b2030,
  0x5c3a21,
  0xd9822b,
  0xffd62e,
  0xf8fbff,
  0xff3b9a,
  0x24e5ff,
  0x9b4dff,
  0x39f076,
  0xe63946,
];

export const SKIN_TONE_SWATCHES = [
  0xf6d2b8,
  0xe5b28a,
  0xc68657,
  0x8d5524,
  0x5a3418,
  0x9ad8ff,
];

export const CROSSHAIR_COLORS = [
  '#24e5ff',
  '#ffd62e',
  '#39f076',
  '#ff3b9a',
  '#ffffff',
  '#ff3e4e',
];

export const BOT_NAMES = [
  'BLITZ-7',
  'NOVA-K',
  'ZAPPER',
  'ROOK',
  'PYROX',
  'KINETIX',
  'GLITCH',
  'COBALT',
  'VEXA',
  'TORQUE',
  'STRIKER',
  'PHANTOM',
  'IGNIS',
  'SPECTRE',
];

export const BOT_PALETTES = [
  { primary: 0xff4769, secondary: 0xfff0f3, accent: 0xffd23f, visor: 0x45f3ff },
  { primary: 0xff7b24, secondary: 0x20273b, accent: 0xffe23b, visor: 0x56ff9b },
  { primary: 0x9d4edd, secondary: 0xf4edff, accent: 0x24e5ff, visor: 0xff499e },
  { primary: 0x2ec4b6, secondary: 0xffffff, accent: 0xff9f1c, visor: 0xffe66d },
  { primary: 0x44cc3b, secondary: 0x1d2536, accent: 0xd9ff30, visor: 0x24e5ff },
  { primary: 0xe63946, secondary: 0xf1faee, accent: 0xa8dadc, visor: 0xffd166 },
];

export const RIVAL_LEADERBOARD: RivalRecord[] = [
  { name: 'HYPER-VEX', mmr: 2240, wins: 34, totalElims: 412 },
  { name: 'KINETIX-PRIME', mmr: 1920, wins: 25, totalElims: 318 },
  { name: 'SOLARIS-9', mmr: 1640, wins: 18, totalElims: 234 },
  { name: 'BLITZ-ACE', mmr: 1410, wins: 12, totalElims: 165 },
  { name: 'NOVA-SPARK', mmr: 1210, wins: 7, totalElims: 98 },
  { name: 'ROOK-UNIT', mmr: 1050, wins: 3, totalElims: 46 },
  { name: 'ZAP-CADET', mmr: 890, wins: 1, totalElims: 19 },
];

export const DEFAULT_FRIENDS: FriendRecord[] = [
  { tag: 'BLITZ#7701', nickname: 'BLITZ-ACE', status: 'Online', mmr: 1410, totalElims: 165 },
  { tag: 'NOVA#2049', nickname: 'NOVA-SPARK', status: 'In Lobby', mmr: 1210, totalElims: 98 },
  { tag: 'VEXA#9012', nickname: 'VEXA-PRO', status: 'In Match', mmr: 1640, totalElims: 210 },
];

export const DEFAULT_CUSTOMIZATION: PlayerCustomization = {
  bodyStyle: 'male',
  outfitType: 'jacket',
  pantsType: 'tactical',
  shoeType: 'sneakers',
  shoeColor: 0x24e5ff,
  hairHelmet: 'helmet',
  hairColor: 0x24e5ff,
  topColor: 0x2288ff,
  bottomColor: 0x1e2538,
  accentColor: 0xffd62e,
  skinTone: 0xe5b28a,
  accessory: 'none',
};

export const DEFAULT_SETTINGS: PlayerSettings = {
  aimSensitivity: 1.0,
  crosshairStyle: 'cross',
  crosshairColor: '#24e5ff',
  crosshairSize: 1.0,
  mobileControls: 'auto',
  mobileAimAssist: true,
  graphicsQuality:
    typeof window !== 'undefined' &&
    (('ontouchstart' in window && navigator.maxTouchPoints > 0) || window.innerWidth <= 1024)
      ? 'low'
      : 'medium',
  screenShake: true,
  showFpsPing: true,
  colorblindMode: 'none',
  announcerEnabled: true,
  announcerVolume: 0.85,
  impactEffects: true,
};

export const PLAYER_TITLES = [
  { id: 'vortex_rookie', label: 'VORTEX ROOKIE', color: '#24e5ff', desc: 'Default starter arena banner.' },
  { id: 'sharpshooter', label: 'SHARPSHOOTER', color: '#ffd62e', desc: 'Land 15+ career headshots.' },
  { id: 'zone_survivor', label: 'ZONE SURVIVOR', color: '#39f076', desc: 'Complete 5+ arena matches.' },
  { id: 'arena_victor', label: 'ARENA VICTOR', color: '#ff7b24', desc: 'Win 3+ arena matches.' },
  { id: 'apex_slayer', label: 'APEX SLAYER', color: '#ff3b9a', desc: 'Score 30+ career eliminations.' },
  { id: 'vortex_legend', label: 'VORTEX LEGEND', color: '#a855f7', desc: 'Reach 1,850+ Rank RP or 7-day login streak.' },
  { id: 'lvl_10_veteran', label: 'LV.10 VETERAN', color: '#38bdf8', desc: 'Reach Player Level 10.' },
  { id: 'admin_slayer', label: 'ADMIN SLAYER', color: '#ff2255', desc: 'Eliminate an Admin, Owner, or Rogue Admin Boss!' },
  { id: 'tourney_champion', label: 'GRAND CHAMPION', color: '#ffd62e', desc: 'Win the 8-Contender Elimination Tournament Finals!' },
];

export const DEFAULT_CAREER_STATS = {
  totalDamage: 0,
  totalHeadshots: 0,
  totalShotsFired: 0,
  totalShotsHit: 0,
  totalDistanceM: 0,
  totalAbilitiesUsed: 0,
  bestKillStreak: 0,
  totalPlatesUsed: 0,
  totalAssists: 0,
};

export const DEFAULT_WEAPON_MASTERY = {
  rifle: { xp: 0, level: 1, elims: 0 },
  shotgun: { xp: 0, level: 1, elims: 0 },
  sniper: { xp: 0, level: 1, elims: 0 },
  smg: { xp: 0, level: 1, elims: 0 },
  pistol: { xp: 0, level: 1, elims: 0 },
};

export const SEEDED_CLANS: ClanRecord[] = [
  { id: 'clan_apex', tag: 'APEX', name: 'Apex Syndicate', color: 0xffd62e, xp: 4850, wins: 64, members: 28 },
  { id: 'clan_nova', tag: 'NOVA', name: 'Nova Strikers', color: 0x24e5ff, xp: 3920, wins: 49, members: 24 },
  { id: 'clan_pyro', tag: 'PYRO', name: 'Pyro Legion', color: 0xff4c29, xp: 3180, wins: 38, members: 21 },
  { id: 'clan_void', tag: 'VOID', name: 'Void Walkers', color: 0x9b4dff, xp: 2450, wins: 29, members: 19 },
  { id: 'clan_bolt', tag: 'BOLT', name: 'Volt Vanguard', color: 0x39f076, xp: 1840, wins: 20, members: 16 },
  { id: 'clan_iron', tag: 'IRON', name: 'Iron Bastion', color: 0x6b82b8, xp: 1120, wins: 11, members: 14 },
];

export const DEFAULT_CLAN_QUESTS: ClanQuest[] = [
  { id: 'q_elims', title: 'Arena Takedowns (5 Elims)', target: 5, progress: 0, rewardCoins: 120, rewardClanXp: 250, claimed: false },
  { id: 'q_matches', title: 'Showdown Contender (2 Matches)', target: 2, progress: 0, rewardCoins: 90, rewardClanXp: 180, claimed: false },
  { id: 'q_win', title: 'Vortex Victor (1 Victory)', target: 1, progress: 0, rewardCoins: 180, rewardClanXp: 350, claimed: false },
];

export const BOUNTY_TEMPLATES: Array<{
  id: string;
  type: DailyBountyType;
  title: string;
  desc: string;
  target: number;
  rewardCoins: number;
  rewardRp: number;
}> = [
  {
    id: 'b_elims_5',
    type: 'elims',
    title: 'Headhunter',
    desc: 'Eliminate 5 contenders across matches.',
    target: 5,
    rewardCoins: 150,
    rewardRp: 25,
  },
  {
    id: 'b_win_1',
    type: 'wins',
    title: 'Arena Champion',
    desc: 'Claim #1 Victory in any mode.',
    target: 1,
    rewardCoins: 220,
    rewardRp: 35,
  },
  {
    id: 'b_dmg_500',
    type: 'damage',
    title: 'Heavy Barrage',
    desc: 'Deal 500 total damage to opponents.',
    target: 500,
    rewardCoins: 140,
    rewardRp: 20,
  },
  {
    id: 'b_drop_1',
    type: 'supply_drops',
    title: 'Drop Raider',
    desc: 'Open 1 Orbital Supply Drop.',
    target: 1,
    rewardCoins: 135,
    rewardRp: 20,
  },
  {
    id: 'b_combo_6',
    type: 'combo',
    title: 'Combo Striker',
    desc: 'Reach a 6x hit combo in a match.',
    target: 6,
    rewardCoins: 125,
    rewardRp: 20,
  },
  {
    id: 'b_barrier_3',
    type: 'barriers',
    title: 'Cover Breaker',
    desc: 'Shatter 3 destructible cover barriers.',
    target: 3,
    rewardCoins: 110,
    rewardRp: 15,
  },
  {
    id: 'b_match_2',
    type: 'matches',
    title: 'Showdown Regular',
    desc: 'Complete 2 arena matches.',
    target: 2,
    rewardCoins: 120,
    rewardRp: 15,
  },
];

export function getTodayDateKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function generateDailyBounties(dateStr = getTodayDateKey()): DailyBounty[] {
  // Deterministic daily rotation using dateStr hash, always starting with varied tasks
  let seed = 0;
  for (let i = 0; i < dateStr.length; i++) {
    seed = (seed * 31 + dateStr.charCodeAt(i)) >>> 0;
  }
  const pool = [...BOUNTY_TEMPLATES];
  const chosen: DailyBounty[] = [];
  for (let i = 0; i < 3 && pool.length > 0; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const idx = seed % pool.length;
    const tpl = pool.splice(idx, 1)[0];
    chosen.push({
      ...tpl,
      progress: 0,
      claimed: false,
    });
  }
  return chosen;
}

export function generateRecoveryCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const seg = (len: number) => {
    let out = '';
    for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  };
  return `VRTX-${seg(4)}-${seg(4)}`;
}

export const BADGES: BadgeDef[] = [
  {
    id: 'badge_contender',
    name: 'Arena Rookie',
    desc: 'Entered the Vortex Apex showdown.',
    icon: '⚡',
    primaryColor: '#24e5ff',
    accentColor: '#1e293b',
    tier: 'Bronze',
  },
  {
    id: 'badge_first_win',
    name: 'Arena Victor',
    desc: 'Claimed your first #1 Victory.',
    icon: '🏆',
    primaryColor: '#ffd62e',
    accentColor: '#ff7b24',
    tier: 'Gold',
  },
  {
    id: 'badge_marksman',
    name: 'Marksman',
    desc: 'Achieved 10 total eliminations.',
    icon: '🎯',
    primaryColor: '#39f076',
    accentColor: '#14532d',
    tier: 'Silver',
  },
  {
    id: 'badge_slayer',
    name: 'Apex Slayer',
    desc: 'Dominated with 50 total eliminations.',
    icon: '⚔️',
    primaryColor: '#ff3b9a',
    accentColor: '#7b2cbf',
    tier: 'Mythic',
  },
  {
    id: 'badge_combo',
    name: 'Combo King',
    desc: 'Hit an 8x relentless combat combo.',
    icon: '🔥',
    primaryColor: '#ff6b1a',
    accentColor: '#ffd62e',
    tier: 'Gold',
  },
  {
    id: 'badge_hatcher',
    name: 'Egg Hatcher',
    desc: 'Hatched 3 elemental companion eggs.',
    icon: '🥚',
    primaryColor: '#24e5ff',
    accentColor: '#a855f7',
    tier: 'Silver',
  },
  {
    id: 'badge_tamer',
    name: 'Beast Tamer',
    desc: 'Collected 5 unique companion pets.',
    icon: '🐾',
    primaryColor: '#a855f7',
    accentColor: '#ffd62e',
    tier: 'Gold',
  },
  {
    id: 'badge_bounty',
    name: 'Bounty Hunter',
    desc: 'Completed and claimed 3 Daily Bounties.',
    icon: '📜',
    primaryColor: '#ff9f1c',
    accentColor: '#1e293b',
    tier: 'Silver',
  },
  {
    id: 'badge_survivalist',
    name: 'Storm Survivor',
    desc: 'Survived 60+ seconds in a match.',
    icon: '🛡️',
    primaryColor: '#38bdf8',
    accentColor: '#0c4a6e',
    tier: 'Silver',
  },
  {
    id: 'badge_explorer',
    name: 'World Hopper',
    desc: 'Fought across 3 different arena maps.',
    icon: '🗺️',
    primaryColor: '#10b981',
    accentColor: '#fbbf24',
    tier: 'Gold',
  },
  {
    id: 'badge_guild',
    name: 'Guild Vanguard',
    desc: 'Claimed a Clan Quest for your Guild.',
    icon: '🚩',
    primaryColor: '#e63946',
    accentColor: '#ffd62e',
    tier: 'Silver',
  },
  {
    id: 'badge_breaker',
    name: 'Cover Wrecker',
    desc: 'Shattered 10 destructible cover barriers.',
    icon: '💥',
    primaryColor: '#ff7b24',
    accentColor: '#1e2538',
    tier: 'Bronze',
  },
  {
    id: 'badge_raider',
    name: 'Sky Raider',
    desc: 'Captured 3 Orbital Supply Drops.',
    icon: '📦',
    primaryColor: '#ffd62e',
    accentColor: '#24e5ff',
    tier: 'Gold',
  },
  {
    id: 'badge_s1_recruit',
    name: 'Vortex Recruit S1',
    desc: 'Season 1 Battle Pass Tier 2 Milestone Badge.',
    icon: '🌀',
    primaryColor: '#24e5ff',
    accentColor: '#ff3b9a',
    tier: 'Season',
  },
  {
    id: 'badge_s1_surge',
    name: 'Neon Surge S1',
    desc: 'Season 1 Battle Pass Tier 10 Elite Badge.',
    icon: '⚡',
    primaryColor: '#a855f7',
    accentColor: '#24e5ff',
    tier: 'Season',
  },
  {
    id: 'badge_s1_champion',
    name: 'Neon Vortex Legend S1',
    desc: 'Completed Season 1: Neon Vortex Battle Pass (Tier 16)!',
    icon: '👑',
    primaryColor: '#ffd62e',
    accentColor: '#ff3b9a',
    tier: 'Season',
  },
  {
    id: 'badge_lvl_10',
    name: 'Level 10 Veteran',
    desc: 'Reached Operative Level 10 through matches and bounties.',
    icon: '⭐',
    primaryColor: '#38bdf8',
    accentColor: '#ffd62e',
    tier: 'Gold',
  },
  {
    id: 'badge_admin_slayer',
    name: 'Admin Slayer',
    desc: 'Eliminated an Admin, Owner, or Rogue Admin Boss in battle!',
    icon: '🗡️',
    primaryColor: '#ff2255',
    accentColor: '#ffd62e',
    tier: 'Mythic',
  },
  {
    id: 'badge_tournament_champ',
    name: 'Tournament Champion',
    desc: 'Conquered an 8-Contender Elimination Tournament Finals!',
    icon: '🏆',
    primaryColor: '#ffd62e',
    accentColor: '#24e5ff',
    tier: 'Mythic',
  },
  {
    id: 'badge_lvl_25',
    name: 'Level 25 Striker',
    desc: 'Reached Operative Level 25.',
    icon: '🎖️',
    primaryColor: '#39f076',
    accentColor: '#24e5ff',
    tier: 'Silver',
  },
  {
    id: 'badge_lvl_50',
    name: 'Level 50 Commander',
    desc: 'Reached Operative Level 50.',
    icon: '🏅',
    primaryColor: '#ffd62e',
    accentColor: '#ff7b24',
    tier: 'Gold',
  },
  {
    id: 'badge_lvl_100',
    name: 'Level 100 Centurion',
    desc: 'Reached Operative Level 100 — Century Club!',
    icon: '💠',
    primaryColor: '#24e5ff',
    accentColor: '#6366f1',
    tier: 'Gold',
  },
  {
    id: 'badge_lvl_150',
    name: 'Level 150 Vanguard',
    desc: 'Reached Operative Level 150.',
    icon: '⚔️',
    primaryColor: '#a855f7',
    accentColor: '#24e5ff',
    tier: 'Gold',
  },
  {
    id: 'badge_lvl_200',
    name: 'Level 200 Warlord',
    desc: 'Reached Operative Level 200.',
    icon: '🔥',
    primaryColor: '#ff5a1f',
    accentColor: '#ffd62e',
    tier: 'Mythic',
  },
  {
    id: 'badge_lvl_300',
    name: 'Level 300 Overlord',
    desc: 'Reached Operative Level 300.',
    icon: '👑',
    primaryColor: '#ff3b9a',
    accentColor: '#a855f7',
    tier: 'Mythic',
  },
  {
    id: 'badge_lvl_400',
    name: 'Level 400 Immortal',
    desc: 'Reached Operative Level 400.',
    icon: '🌟',
    primaryColor: '#7df9ff',
    accentColor: '#ff3b9a',
    tier: 'Mythic',
  },
  {
    id: 'badge_lvl_500',
    name: 'Level 500 Vortex Apex',
    desc: 'Reached Maximum Operative Level 500 — True Arena Legend!',
    icon: '⚡',
    primaryColor: '#ffd62e',
    accentColor: '#24e5ff',
    tier: 'Mythic',
  },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'ach_first_win',
    title: 'First Victory',
    desc: 'Win 1 match in Solo, Teams, or Private mode.',
    metric: 'wins',
    target: 1,
    rewardCoins: 140,
    rewardSeasonXp: 150,
    rewardBadgeId: 'badge_first_win',
  },
  {
    id: 'ach_10_elims',
    title: 'Sharp Shooter',
    desc: 'Score 10 total eliminations across matches.',
    metric: 'totalElims',
    target: 10,
    rewardCoins: 110,
    rewardSeasonXp: 120,
    rewardBadgeId: 'badge_marksman',
  },
  {
    id: 'ach_50_elims',
    title: 'Apex Slayer',
    desc: 'Score 50 total eliminations across matches.',
    metric: 'totalElims',
    target: 50,
    rewardCoins: 300,
    rewardSeasonXp: 300,
    rewardBadgeId: 'badge_slayer',
  },
  {
    id: 'ach_combo_8',
    title: 'Combo Master',
    desc: 'Reach an 8x hit combo in a single match.',
    metric: 'maxCombo',
    target: 8,
    rewardCoins: 150,
    rewardSeasonXp: 160,
    rewardBadgeId: 'badge_combo',
  },
  {
    id: 'ach_eggs_3',
    title: 'Egg Hatcher',
    desc: 'Hatch 3 companion eggs in the Hatchery.',
    metric: 'eggsOpened',
    target: 3,
    rewardCoins: 120,
    rewardSeasonXp: 130,
    rewardBadgeId: 'badge_hatcher',
  },
  {
    id: 'ach_pets_5',
    title: 'Pet Collector',
    desc: 'Unlock 5 unique companion pets.',
    metric: 'petsUnlocked',
    target: 5,
    rewardCoins: 240,
    rewardSeasonXp: 250,
    rewardBadgeId: 'badge_tamer',
  },
  {
    id: 'ach_bounty_3',
    title: 'Bounty Hunter',
    desc: 'Claim 3 Daily Bounties.',
    metric: 'bountiesClaimed',
    target: 3,
    rewardCoins: 160,
    rewardSeasonXp: 180,
    rewardBadgeId: 'badge_bounty',
  },
  {
    id: 'ach_survivalist',
    title: 'Storm Survivalist',
    desc: 'Survive at least 60 seconds in a single match.',
    metric: 'maxSurvivalSec',
    target: 60,
    rewardCoins: 120,
    rewardSeasonXp: 140,
    rewardBadgeId: 'badge_survivalist',
  },
  {
    id: 'ach_explorer',
    title: 'Map Explorer',
    desc: 'Play matches on 3 different arena maps.',
    metric: 'mapsPlayed',
    target: 3,
    rewardCoins: 160,
    rewardSeasonXp: 180,
    rewardBadgeId: 'badge_explorer',
  },
  {
    id: 'ach_clan',
    title: 'Clan Contributor',
    desc: 'Complete & claim 1 Clan Quest.',
    metric: 'clanQuestsClaimed',
    target: 1,
    rewardCoins: 140,
    rewardSeasonXp: 160,
    rewardBadgeId: 'badge_guild',
  },
  {
    id: 'ach_breaker',
    title: 'Cover Wrecker',
    desc: 'Shatter 10 destructible cover barriers.',
    metric: 'barriersShattered',
    target: 10,
    rewardCoins: 130,
    rewardSeasonXp: 140,
    rewardBadgeId: 'badge_breaker',
  },
  {
    id: 'ach_drops_3',
    title: 'Sky Raider',
    desc: 'Open 3 Orbital Supply Drops in matches.',
    metric: 'supplyDropsOpened',
    target: 3,
    rewardCoins: 165,
    rewardSeasonXp: 170,
    rewardBadgeId: 'badge_raider',
  },
];

export const SEASON_NAME = 'Season 1: Neon Vortex';
export const SEASON_XP_PER_TIER = 100;

export const BATTLE_PASS_TIERS: BattlePassTierDef[] = [
  { tier: 1, xpRequired: 100, reward: { type: 'coins', amount: 80, label: '+80 Coins', desc: 'Starter Season 1 coin stash.' } },
  { tier: 2, xpRequired: 200, reward: { type: 'badge', refId: 'badge_s1_recruit', label: 'Vortex Recruit S1', desc: 'Exclusive Season 1 lobby badge.' } },
  { tier: 3, xpRequired: 300, reward: { type: 'egg', refId: 'neon_cyber_egg', label: 'Neon Cyber Egg', desc: 'Instant free Neon Cyber Egg hatch!' } },
  { tier: 4, xpRequired: 400, reward: { type: 'coins', amount: 120, label: '+120 Coins', desc: 'Arena gear coin drop.' } },
  { tier: 5, xpRequired: 500, reward: { type: 'skin', refId: 'bp_vortex_striker', label: 'Vortex Striker S1', desc: 'Exclusive Season 1 Battle Suit.' } },
  { tier: 6, xpRequired: 600, reward: { type: 'egg', refId: 'frost_crystal_egg', label: 'Frost Crystal Egg', desc: 'Instant free Frost Crystal Egg hatch!' } },
  { tier: 7, xpRequired: 700, reward: { type: 'weaponSkin', refId: 'bp_neon_vortex_gun', label: 'Neon Vortex Blaster', desc: 'Exclusive Season 1 Weapon Skin.' } },
  { tier: 8, xpRequired: 800, reward: { type: 'coins', amount: 180, label: '+180 Coins', desc: 'Mid-season coin bonus.' } },
  { tier: 9, xpRequired: 900, reward: { type: 'trail', refId: 'bp_hyper_vortex_trail', label: 'Hyper Vortex Wake', desc: 'Exclusive Season 1 Dash Trail.' } },
  { tier: 10, xpRequired: 1000, reward: { type: 'badge', refId: 'badge_s1_surge', label: 'Neon Surge S1', desc: 'Tier 10 Elite Season Badge.' } },
  { tier: 11, xpRequired: 1100, reward: { type: 'egg', refId: 'magma_core_egg', label: 'Magma Core Egg', desc: 'Instant free Magma Core Egg hatch!' } },
  { tier: 12, xpRequired: 1200, reward: { type: 'coins', amount: 250, label: '+250 Coins', desc: 'High-tier treasury payout.' } },
  { tier: 13, xpRequired: 1300, reward: { type: 'accessory', refId: 'vortex_crest', label: 'Prism Vortex Crest', desc: 'Exclusive floating Season 1 Prism Crest!' } },
  { tier: 14, xpRequired: 1400, reward: { type: 'egg', refId: 'void_star_egg', label: 'Void Star Egg', desc: 'Zero Commons! Instant Void Star Egg hatch!' } },
  { tier: 15, xpRequired: 1500, reward: { type: 'skin', refId: 'bp_neon_overlord', label: 'Neon Overlord S1', desc: 'Prestige Season 1 Champion Suit!' } },
  { tier: 16, xpRequired: 1600, reward: { type: 'egg', refId: 'mythic_prism_egg', label: 'Mythic Prism Egg + S1 Crown', desc: 'Final Tier: Free Mythic Prism Egg + Champion Badge + 350 Coins!' } },
];

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 9,
  nickname: 'CHALLENGER',
  arcadeTag: 'CHALLENGER#1001',
  pin: '',
  recoveryCode: 'VRTX-4829-K7M2',
  usernameChangeTimestamps: [],
  coins: 160,
  gems: 25,
  spinTickets: 1,
  armorTier: 0,
  plateTier: 0,
  xp: 0,
  level: 1,
  mmr: 1000,
  wins: 0,
  matches: 0,
  totalElims: 0,
  eggsOpened: 0,
  abilityRollsOpened: 0,
  abilityRollTokens: 1,
  muted: false,
  selectedMap: 'cyber',
  selectedContinent: 'na',
  selectedCountry: 'us',
  settings: structuredClone(DEFAULT_SETTINGS),
  dailyBountiesDate: getTodayDateKey(),
  dailyBounties: generateDailyBounties(getTodayDateKey()),
  unlockedSkins: ['cobalt_striker'],
  equippedSkin: 'cobalt_striker',
  unlockedOutfits: ['jacket', 'dress', 'sundress', 'shirt', 'hoodie'],
  unlockedWeapons: ['rifle'],
  equippedWeapon: 'rifle',
  unlockedMeleeWeapons: ['tactical_knife'],
  equippedMeleeWeapon: 'tactical_knife',
  unlockedMeleeSkins: ['steel_edge'],
  equippedMeleeSkin: 'steel_edge',
  unlockedWeaponSkins: ['cyber_cyan'],
  equippedWeaponSkin: 'cyber_cyan',
  unlockedTrails: ['cyan_streak'],
  equippedTrail: 'cyan_streak',
  unlockedPets: ['spark_pup'],
  equippedPet: 'spark_pup',
  unlockedPetSkins: ['classic'],
  equippedPetSkin: 'classic',
  petStars: { spark_pup: 1 },
  petCopies: { spark_pup: 1 },
  petVariants: { spark_pup: 'Normal' },
  unlockedAbilities: ['dash', 'gravity', 'pulse', 'shield', 'beam'],
  equippedAbilities: ['dash', 'gravity', 'pulse', 'shield', 'beam'],
  abilityLevels: { dash: 1, gravity: 1, pulse: 1, shield: 1, beam: 1 },
  unlockedAccessories: ['none'],
  customization: structuredClone(DEFAULT_CUSTOMIZATION),
  friends: structuredClone(DEFAULT_FRIENDS),
  mailbox: [
    {
      id: 'mail_welcome_01',
      ts: Date.now(),
      from: 'VORTEX HQ',
      fromTag: 'SYSTEM',
      type: 'gift',
      title: 'Welcome Operative Supply Drop!',
      body: 'Claim your starter operative package: Coins, Gems, and a Lucky Spin Ticket!',
      gift: { coins: 75, gems: 15, spinTickets: 1 },
      read: false,
      claimed: false,
    },
  ],
  clanId: null,
  customClan: null,
  clanXpOverrides: {},
  clanQuests: structuredClone(DEFAULT_CLAN_QUESTS),
  clanUpgrades: structuredClone(DEFAULT_CLAN_UPGRADES),
  claimedTop5Reward: false,
  unlockedBadges: ['badge_contender'],
  equippedBadges: ['badge_contender'],
  claimedAchievements: [],
  achievementStats: {
    maxCombo: 0,
    barriersShattered: 0,
    supplyDropsOpened: 0,
    bountiesClaimed: 0,
    maxSurvivalSec: 0,
    mapsPlayed: [],
    clanQuestsClaimed: 0,
  },
  seasonXp: 0,
  claimedBattlePassTiers: [],
  adminKills: 0,
  dailyStreak: 1,
  lastLoginDate: getTodayDateKey(),
  dailyClaimedDate: '',
  careerStats: structuredClone(DEFAULT_CAREER_STATS),
  weaponMastery: structuredClone(DEFAULT_WEAPON_MASTERY),
  equippedTitle: 'vortex_rookie',
  unlockedTitles: ['vortex_rookie'],
  matchHistory: [],
  loadoutPresets: [null, null, null],
  unlockedEnchantments: ['none'],
  equippedWeaponEnchant: 'none',
  equippedArmorEnchant: 'none',
  unlockedSpells: ['arcane_bolt'],
  tournamentWins: 0,
  lastSpinDate: '',
  unlockedCharms: ['none'],
  equippedCharm: 'none',
  bestTowerFloor: 0,
  tutorialCompleted: false,
};

export const MAX_PLAYER_LEVEL = 500;

export interface LevelMilestoneDef {
  level: number;
  badgeId: string;
  label: string;
  bonusCoins: number;
  bonusGems: number;
  bonusTickets: number;
}

export const LEVEL_MILESTONES: LevelMilestoneDef[] = [
  { level: 10, badgeId: 'badge_lvl_10', label: 'Level 10 Veteran', bonusCoins: 250, bonusGems: 25, bonusTickets: 1 },
  { level: 25, badgeId: 'badge_lvl_25', label: 'Level 25 Striker', bonusCoins: 450, bonusGems: 40, bonusTickets: 2 },
  { level: 50, badgeId: 'badge_lvl_50', label: 'Level 50 Commander', bonusCoins: 800, bonusGems: 75, bonusTickets: 3 },
  { level: 100, badgeId: 'badge_lvl_100', label: 'Level 100 Centurion', bonusCoins: 1500, bonusGems: 150, bonusTickets: 5 },
  { level: 150, badgeId: 'badge_lvl_150', label: 'Level 150 Vanguard', bonusCoins: 2000, bonusGems: 200, bonusTickets: 5 },
  { level: 200, badgeId: 'badge_lvl_200', label: 'Level 200 Warlord', bonusCoins: 2800, bonusGems: 280, bonusTickets: 6 },
  { level: 300, badgeId: 'badge_lvl_300', label: 'Level 300 Overlord', bonusCoins: 4000, bonusGems: 400, bonusTickets: 8 },
  { level: 400, badgeId: 'badge_lvl_400', label: 'Level 400 Immortal', bonusCoins: 5500, bonusGems: 550, bonusTickets: 10 },
  { level: 500, badgeId: 'badge_lvl_500', label: 'Level 500 Vortex Apex', bonusCoins: 10000, bonusGems: 1000, bonusTickets: 15 },
];

export function getXpForLevel(level: number): number {
  const l = Math.max(1, Math.min(MAX_PLAYER_LEVEL, Math.floor(level)));
  return Math.max(120, Math.round(120 + (l - 1) * 38 + Math.floor((l - 1) / 25) * 40));
}

export function getTotalXpForLevel(level: number): number {
  const target = Math.max(1, Math.min(MAX_PLAYER_LEVEL, Math.floor(level)));
  let sum = 0;
  for (let l = 1; l < target; l++) {
    sum += getXpForLevel(l);
  }
  return sum;
}

export function getPlayerLevelInfo(totalXp: number): {
  level: number;
  currentXp: number;
  nextXp: number;
  pct: number;
} {
  let rem = Math.max(0, Math.floor(totalXp));
  let lvl = 1;
  while (lvl < MAX_PLAYER_LEVEL) {
    const req = getXpForLevel(lvl);
    if (rem < req) {
      return {
        level: lvl,
        currentXp: rem,
        nextXp: req,
        pct: Math.min(100, Math.round((rem / req) * 100)),
      };
    }
    rem -= req;
    lvl += 1;
  }
  return { level: MAX_PLAYER_LEVEL, currentXp: rem, nextXp: getXpForLevel(MAX_PLAYER_LEVEL), pct: 100 };
}

export function syncLevelMilestoneBadges(save: SaveData): string[] {
  const lvl = Math.max(1, save.level ?? getPlayerLevelInfo(save.xp ?? 0).level);
  const newlyUnlocked: string[] = [];
  if (!Array.isArray(save.unlockedBadges)) save.unlockedBadges = ['badge_contender'];
  for (const m of LEVEL_MILESTONES) {
    if (lvl >= m.level && !save.unlockedBadges.includes(m.badgeId)) {
      save.unlockedBadges.push(m.badgeId);
      newlyUnlocked.push(m.badgeId);
    }
  }
  if (lvl >= 10) {
    if (!Array.isArray(save.unlockedTitles)) save.unlockedTitles = ['vortex_rookie'];
    if (!save.unlockedTitles.includes('lvl_10_veteran')) save.unlockedTitles.push('lvl_10_veteran');
  }
  return newlyUnlocked;
}

export function addPlayerXp(
  save: SaveData,
  gainedXp: number,
): { leveledUp: boolean; oldLevel: number; newLevel: number; coinsReward: number; gemsReward: number; ticketsReward: number; milestonesUnlocked: LevelMilestoneDef[] } {
  const oldLevel = Math.max(1, save.level ?? getPlayerLevelInfo(save.xp ?? 0).level);
  save.xp = Math.max(0, (save.xp ?? 0) + Math.max(0, Math.round(gainedXp)));
  const info = getPlayerLevelInfo(save.xp);
  save.level = info.level;
  let coinsReward = 0;
  let gemsReward = 0;
  let ticketsReward = 0;
  const milestonesUnlocked: LevelMilestoneDef[] = [];
  if (info.level > oldLevel) {
    for (let l = oldLevel + 1; l <= info.level; l++) {
      coinsReward += 60 + Math.min(400, l * 8);
      gemsReward += 10 + (l % 5 === 0 ? 15 : 0);
      if (l % 3 === 0) ticketsReward += 1;
      const ms = LEVEL_MILESTONES.find((m) => m.level === l);
      if (ms) {
        coinsReward += ms.bonusCoins;
        gemsReward += ms.bonusGems;
        ticketsReward += ms.bonusTickets;
        milestonesUnlocked.push(ms);
      }
    }
    save.coins += coinsReward;
    save.gems = (save.gems ?? 0) + gemsReward;
    save.spinTickets = (save.spinTickets ?? 0) + ticketsReward;
    syncLevelMilestoneBadges(save);
  }
  return {
    leveledUp: info.level > oldLevel,
    oldLevel,
    newLevel: info.level,
    coinsReward,
    gemsReward,
    ticketsReward,
    milestonesUnlocked,
  };
}

export function getTitleById(id: string) {
  return PLAYER_TITLES.find((t) => t.id === id) ?? PLAYER_TITLES[0];
}

export interface RankTierDef {
  id: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond' | 'master' | 'grandmaster' | 'apex';
  minMmr: number;
  label: string;
  botTier: string;
  color: string;
}

export const RANK_TIERS: RankTierDef[] = [
  { id: 'bronze', minMmr: 0, label: 'Bronze', botTier: 'BRONZE AI', color: '#e2955c' },
  { id: 'silver', minMmr: 1050, label: 'Silver', botTier: 'SILVER AI', color: '#cbd5e1' },
  { id: 'gold', minMmr: 1250, label: 'Gold', botTier: 'GOLD AI', color: '#ffd62e' },
  { id: 'platinum', minMmr: 1500, label: 'Platinum', botTier: 'PLATINUM AI', color: '#24e5ff' },
  { id: 'diamond', minMmr: 1800, label: 'Diamond', botTier: 'DIAMOND AI', color: '#60a5fa' },
  { id: 'master', minMmr: 2150, label: 'Master', botTier: 'MASTER AI', color: '#e879f9' },
  { id: 'grandmaster', minMmr: 2550, label: 'Grandmaster', botTier: 'GRANDMASTER AI', color: '#ff3b6b' },
  { id: 'apex', minMmr: 3000, label: 'Apex Legend', botTier: 'APEX AI', color: '#ffd62e' },
];

export function isBotName(name: string): boolean {
  const clean = name.trim().toUpperCase().split('#')[0].trim();
  if (!clean) return false;
  if (BOT_NAMES.some((b) => b.toUpperCase() === clean)) return true;
  if (RIVAL_LEADERBOARD.some((r) => r.name.toUpperCase() === clean)) return true;
  for (const c of SERVER_COUNTRIES) {
    if (c.localBotNames.some((b) => b.toUpperCase() === clean)) return true;
  }
  if (BOT_NAME_PREFIXES.some((p) => clean.startsWith(`${p}-`) || clean.startsWith(`${p}_`))) return true;
  if (/^BOT[\s_-]?\d*$/.test(clean) || /\bAI\b/.test(clean) || /^DUMMY/.test(clean)) return true;
  return false;
}

export const MAX_MATCHMAKING_LEVEL_GAP = 10;

export function canMatchPlayersByLevel(levelA: number, levelB: number): boolean {
  return Math.abs(Math.floor(levelA) - Math.floor(levelB)) <= MAX_MATCHMAKING_LEVEL_GAP;
}

const BOT_NAME_PREFIXES = [
  'APEX', 'BLAZE', 'COBALT', 'CRYO', 'CYBER', 'DRIFT', 'ECHO', 'FLUX',
  'FROST', 'GHOST', 'HYPER', 'ION', 'JADE', 'KESTREL', 'LASER', 'LYNX',
  'MAGMA', 'NEBULA', 'NEON', 'NITRO', 'NOVA', 'ONYX', 'ORBIT', 'PHANTOM',
  'PRISM', 'PULSE', 'PYRO', 'QUASAR', 'RAPTOR', 'RAZOR', 'ROGUE', 'SHADE',
  'SOLAR', 'SPARK', 'SPECTRE', 'STORM', 'STRYKER', 'SURGE', 'TALON', 'TEMPEST',
  'TITAN', 'TURBO', 'UMBRA', 'VALKYR', 'VECTOR', 'VENOM', 'VIPER', 'VOLT',
  'VORTEX', 'WARDEN', 'WRAITH', 'XENO', 'ZENITH', 'ZERO',
];

const BOT_NAME_SUFFIXES = [
  'ACE', 'ARC', 'CLAW', 'CORE', 'DASH', 'EDGE', 'FANG', 'FURY',
  'HAWK', 'JET', 'KINETIC', 'KNIGHT', 'LANCE', 'NOVA', 'OPS', 'PRIME',
  'PRO', 'RECON', 'RIFT', 'RUNNER', 'SCOUT', 'SHOT', 'SNIPE', 'SPARK',
  'SPIKE', 'STAR', 'STRIKE', 'VEX', 'WING', 'WOLF', 'X', '01', '07', '09', '42', '77', '99',
];

export function generateMatchBotNames(
  count: number,
  countryLocalNames: string[],
  previousNames: Set<string>,
): string[] {
  const pool = new Set<string>([...BOT_NAMES, ...countryLocalNames]);
  for (let i = 0; i < BOT_NAME_PREFIXES.length; i++) {
    const pre = BOT_NAME_PREFIXES[i];
    for (let j = 0; j < 6; j++) {
      const suf = BOT_NAME_SUFFIXES[(i * 7 + j * 5) % BOT_NAME_SUFFIXES.length];
      if (pre !== suf) pool.add(`${pre}-${suf}`);
    }
  }
  const all = [...pool];
  // Separate fresh names not seen in previous match (~300+ total pool -> <5% / ~1 in 20 repeat chance)
  const fresh = all.filter((n) => !previousNames.has(n));
  const candidates = fresh.length >= count ? fresh : all;
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  return candidates.slice(0, count);
}

export function getRankTierDef(mmr: number): RankTierDef {
  return RANK_TIERS[getRankTierIndex(mmr)];
}

export function getRankTierIndex(mmr: number): number {
  let idx = 0;
  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (mmr >= RANK_TIERS[i].minMmr) idx = i;
  }
  return idx;
}

export function getRankLabel(mmr: number): string {
  return RANK_TIERS[getRankTierIndex(mmr)].label;
}

export function getRankBotTitle(mmr: number): string {
  return RANK_TIERS[getRankTierIndex(mmr)].botTier;
}

export function getRankProgress(mmr: number): {
  currentLabel: string;
  nextLabel: string | null;
  tierFloor: number;
  tierCeiling: number;
  pct: number;
  rpToNext: number;
} {
  const idx = getRankTierIndex(mmr);
  const cur = RANK_TIERS[idx];
  const next = idx + 1 < RANK_TIERS.length ? RANK_TIERS[idx + 1] : null;
  if (!next) {
    return {
      currentLabel: cur.label,
      nextLabel: null,
      tierFloor: cur.minMmr,
      tierCeiling: cur.minMmr + 500,
      pct: 100,
      rpToNext: 0,
    };
  }
  const span = Math.max(1, next.minMmr - cur.minMmr);
  const pct = Math.max(0, Math.min(100, ((mmr - cur.minMmr) / span) * 100));
  return {
    currentLabel: cur.label,
    nextLabel: next.label,
    tierFloor: cur.minMmr,
    tierCeiling: next.minMmr,
    pct,
    rpToNext: Math.max(0, next.minMmr - mmr),
  };
}

export function getRankDifficultyScale(mmr: number): number {
  return Math.max(0, Math.min(1, (mmr - 900) / 2100));
}

export function getMapById(id: MapId): MapDef {
  return MAPS.find((m) => m.id === id) ?? MAPS[0];
}

export function getWeaponById(id: WeaponId): WeaponDef {
  return WEAPONS.find((w) => w.id === id) ?? WEAPONS[0];
}

export function getWeaponSkinById(id: string): WeaponSkinDef {
  return WEAPON_SKINS.find((w) => w.id === id) ?? WEAPON_SKINS[0];
}

export function getEffectiveWeaponSkinForWeapon(skinId: string, weaponId: WeaponId): WeaponSkinDef {
  const skin = getWeaponSkinById(skinId);
  if (skin.weaponId && skin.weaponId !== weaponId) {
    return WEAPON_SKINS[0];
  }
  return skin;
}

export function getPetById(id: string): PetDef {
  return PETS.find((p) => p.id === id) ?? PETS[0];
}

export function getPetSkinById(id: string): PetSkinDef {
  return PET_SKINS.find((s) => s.id === id) ?? PET_SKINS[0];
}

export function getEggById(id: string): EggTierDef {
  return EGG_TIERS.find((e) => e.id === id) ?? EGG_TIERS[0];
}

export function getBadgeById(id: string): BadgeDef {
  return BADGES.find((b) => b.id === id) ?? BADGES[0];
}

export function getAchievementProgress(ach: AchievementDef, save: SaveData): number {
  const stats = save.achievementStats;
  switch (ach.metric) {
    case 'wins':
      return save.wins;
    case 'totalElims':
      return save.totalElims;
    case 'matches':
      return save.matches;
    case 'eggsOpened':
      return save.eggsOpened;
    case 'petsUnlocked':
      return save.unlockedPets.length;
    case 'maxCombo':
      return stats?.maxCombo ?? 0;
    case 'bountiesClaimed':
      return stats?.bountiesClaimed ?? 0;
    case 'maxSurvivalSec':
      return stats?.maxSurvivalSec ?? 0;
    case 'mapsPlayed':
      return stats?.mapsPlayed?.length ?? 0;
    case 'clanQuestsClaimed':
      return stats?.clanQuestsClaimed ?? 0;
    case 'barriersShattered':
      return stats?.barriersShattered ?? 0;
    case 'supplyDropsOpened':
      return stats?.supplyDropsOpened ?? 0;
  }
}

export function getBattlePassProgress(seasonXp: number): {
  tier: number;
  maxTier: number;
  currentTierXp: number;
  xpPerTier: number;
  pct: number;
} {
  const maxTier = BATTLE_PASS_TIERS.length;
  const rawTier = Math.floor(Math.max(0, seasonXp) / SEASON_XP_PER_TIER);
  const tier = Math.min(maxTier, rawTier);
  const currentTierXp = tier >= maxTier ? SEASON_XP_PER_TIER : seasonXp % SEASON_XP_PER_TIER;
  const pct = tier >= maxTier ? 100 : Math.min(100, Math.round((currentTierXp / SEASON_XP_PER_TIER) * 100));
  return { tier, maxTier, currentTierXp, xpPerTier: SEASON_XP_PER_TIER, pct };
}

export const PET_FUSION_COSTS: Record<'Golden' | 'Diamond', { copies: number; coins: number }> = {
  Golden: { copies: 3, coins: 150 },
  Diamond: { copies: 5, coins: 400 },
};

export function rollPetVariant(): PetVariant {
  const r = Math.random() * 100;
  if (r < 1.2) return 'Diamond';
  if (r < 6.5) return 'Golden';
  return 'Normal';
}

export function getPetVariantRank(v: PetVariant | undefined): number {
  if (v === 'Diamond') return 2;
  if (v === 'Golden') return 1;
  return 0;
}

export function getEffectivePetMultipliers(
  pet: PetDef,
  stars = 1,
  variant: PetVariant = 'Normal',
): {
  speedMult: number;
  damageMult: number;
  cooldownMult: number;
  hpMult: number;
  healBonus: number;
} {
  const starBoost = Math.max(0, stars - 1) * 0.03;
  const variantScale = variant === 'Diamond' ? 1.75 : variant === 'Golden' ? 1.35 : 1.0;
  const variantFlat = variant === 'Diamond' ? 0.07 : variant === 'Golden' ? 0.035 : 0;
  const baseSpeedDelta = Math.max(0, pet.speedMult - 1) * variantScale;
  const baseDmgDelta = Math.max(0, pet.damageMult - 1) * variantScale;
  const baseHpDelta = Math.max(0, pet.hpMult - 1) * variantScale;
  const baseCdDelta = Math.max(0, 1 - pet.cooldownMult) * variantScale;
  const healExtra = variant === 'Diamond' ? 8 : variant === 'Golden' ? 4 : 0;
  return {
    speedMult: 1 + baseSpeedDelta + (pet.speedMult > 1 ? starBoost * 0.5 : 0) + variantFlat * 0.5,
    damageMult: 1 + baseDmgDelta + starBoost + variantFlat,
    cooldownMult: Math.max(0.58, 1 - baseCdDelta - starBoost * 0.4 - variantFlat * 0.35),
    hpMult: 1 + baseHpDelta + starBoost * 0.6 + variantFlat * 0.65,
    healBonus: Math.round(pet.healBonus * variantScale) + Math.max(0, stars - 1) * 2 + healExtra,
  };
}

export function getSkinById(id: string): SkinDef {
  return SKINS.find((s) => s.id === id) ?? SKINS[0];
}

export function getTrailById(id: string): TrailDef {
  return TRAILS.find((t) => t.id === id) ?? TRAILS[0];
}

export function getAccessoryById(id: AccessoryId): AccessoryDef {
  return ACCESSORIES.find((a) => a.id === id) ?? ACCESSORIES[0];
}

export function rollEggPet(egg: EggTierDef): PetDef {
  const roll = Math.random() * 100;
  let rarity: PetRarity = 'Common';
  let acc = 0;
  const order: PetRarity[] = ['Common', 'Rare', 'Epic', 'Mythic'];
  for (const r of order) {
    acc += egg.odds[r];
    if (roll <= acc) {
      rarity = r;
      break;
    }
  }
  const pool = PETS.filter((p) => p.rarity === rarity && !p.ownerKillOnly);
  const candidates = pool.length > 0 ? pool : PETS.filter((p) => !p.ownerKillOnly);
  if (egg.featuredPetIds && egg.featuredPetIds.length > 0) {
    const featured = candidates.filter((p) => egg.featuredPetIds!.includes(p.id));
    if (featured.length > 0 && Math.random() < 0.65) {
      return featured[Math.floor(Math.random() * featured.length)];
    }
  }
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export function getEggPetDropTable(egg: EggTierDef): Array<{ pet: PetDef; pct: number }> {
  const results: Array<{ pet: PetDef; pct: number }> = [];
  const rarities: PetRarity[] = ['Mythic', 'Epic', 'Rare', 'Common'];
  for (const r of rarities) {
    const rPct = egg.odds[r] ?? 0;
    if (rPct <= 0) continue;
    const pool = PETS.filter((p) => p.rarity === r && !p.ownerKillOnly);
    if (pool.length === 0) continue;
    const featured = (egg.featuredPetIds ?? [])
      .map((id) => pool.find((p) => p.id === id))
      .filter((p): p is PetDef => Boolean(p));
    const nonFeatured = pool.filter((p) => !featured.some((f) => f.id === p.id));
    if (featured.length > 0) {
      const fShare = (rPct * 0.65) / featured.length + (rPct * 0.35) / pool.length;
      const oShare = (rPct * 0.35) / pool.length;
      for (const p of featured) results.push({ pet: p, pct: Math.round(fShare * 100) / 100 });
      for (const p of nonFeatured) results.push({ pet: p, pct: Math.round(oShare * 100) / 100 });
    } else {
      const each = rPct / pool.length;
      for (const p of pool) results.push({ pet: p, pct: Math.round(each * 100) / 100 });
    }
  }
  return results.sort((a, b) => b.pct - a.pct);
}

export function sanitizeNickname(raw: string): string {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 14);
  return cleaned.length >= 2 ? cleaned : 'CHALLENGER';
}

export function isNicknameValid(raw: string): boolean {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  return cleaned.length >= 2 && cleaned.length <= 14;
}

export function getAbilityById(id: AbilityId): AbilityDef {
  return ABILITIES.find((a) => a.id === id) ?? ABILITIES[0];
}

export function rollAbility(tier: AbilityRollTierDef): AbilityDef {
  const roll = Math.random() * 100;
  let rarity: PetRarity = 'Common';
  let acc = 0;
  const order: PetRarity[] = ['Common', 'Rare', 'Epic', 'Mythic'];
  for (const r of order) {
    acc += tier.odds[r];
    if (roll <= acc) {
      rarity = r;
      break;
    }
  }
  const pool = ABILITIES.filter((a) => a.rarity === rarity);
  const candidates = pool.length > 0 ? pool : ABILITIES;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export function makeArcadeTag(nickname: string): string {
  let hash = 0;
  for (let i = 0; i < nickname.length; i++) {
    hash = (hash * 31 + nickname.charCodeAt(i)) % 9000;
  }
  return `${nickname}#${1000 + hash}`;
}

export const ENCHANTMENTS: EnchantmentDef[] = [
  {
    id: 'none',
    name: 'Standard Frame',
    slot: 'weapon',
    rarity: 'Common',
    price: 0,
    color: 0x64748b,
    glow: 0x94a3b8,
    icon: '➖',
    effectSummary: 'Clean weapon & armor setup with no elemental enchantment.',
    desc: 'Base operative equipment with standard ballistics.',
  },
  {
    id: 'flame',
    name: 'Flame Core',
    slot: 'weapon',
    rarity: 'Rare',
    price: 220,
    gemPrice: 18,
    color: 0xff5a14,
    glow: 0xffd62e,
    icon: '🔥',
    effectSummary: 'Ignites targets for 18 burn DMG over 3s',
    desc: 'Infuses rounds with thermal plasma that scorches enemies on hit!',
  },
  {
    id: 'frost',
    name: 'Frostbite Edge',
    slot: 'weapon',
    rarity: 'Rare',
    price: 240,
    gemPrice: 20,
    color: 0x38bdf8,
    glow: 0xe0f2fe,
    icon: '❄️',
    effectSummary: 'Chills targets (-32% speed) & deals +6 bonus DMG',
    desc: 'Cryogenic barrel crystals slow opponents and crack shields!',
  },
  {
    id: 'lifesteal',
    name: 'Crimson Siphon',
    slot: 'weapon',
    rarity: 'Epic',
    price: 290,
    gemPrice: 25,
    color: 0xf43f5e,
    glow: 0xff80ab,
    icon: '🩸',
    effectSummary: 'Restores +18% of weapon damage as HP on hit',
    desc: 'Vampiric nanite siphon heals you every time your shots connect!',
  },
  {
    id: 'lightning',
    name: 'Storm Arc',
    slot: 'weapon',
    rarity: 'Mythic',
    price: 320,
    gemPrice: 28,
    color: 0x24e5ff,
    glow: 0xfef08a,
    icon: '⚡',
    effectSummary: '35% chance to chain 16 DMG arc to nearby foe',
    desc: 'High-voltage coils jump electric arcs across nearby enemies!',
  },
  {
    id: 'swift_reload',
    name: 'Swift Mag',
    slot: 'weapon',
    rarity: 'Rare',
    price: 210,
    gemPrice: 16,
    color: 0x39f076,
    glow: 0xbef264,
    icon: '⏩',
    effectSummary: '28% faster reload speed & +10% fire rate',
    desc: 'Kinetic mag-rail accelerates reload cycles and trigger cadence!',
  },
  {
    id: 'piercing',
    name: 'Armor Piercer',
    slot: 'weapon',
    rarity: 'Mythic',
    price: 340,
    gemPrice: 30,
    color: 0xd946ef,
    glow: 0xf0abfc,
    icon: '💠',
    effectSummary: '+14% weapon DMG & 45% shield bypass',
    desc: 'Hyper-dense prism rounds punch straight through enemy shielding!',
  },
  {
    id: 'thorns',
    name: 'Spike Reactive',
    slot: 'armor',
    rarity: 'Rare',
    price: 230,
    gemPrice: 18,
    color: 0xf97316,
    glow: 0xfde047,
    icon: '🌵',
    effectSummary: 'Reflects 22% incoming hit damage back to attacker',
    desc: 'Reactive barrier plating punishes aggressive attackers on contact!',
  },
  {
    id: 'regeneration',
    name: 'Nano Mend',
    slot: 'armor',
    rarity: 'Epic',
    price: 280,
    gemPrice: 24,
    color: 0x10b981,
    glow: 0x6ee7b7,
    icon: '💚',
    effectSummary: 'Regenerates +3 HP & +1.5 Shield every second',
    desc: 'Self-repairing micro-mesh steadily restores your health in battle!',
  },
  {
    id: 'fortified',
    name: 'Titan Plating',
    slot: 'armor',
    rarity: 'Epic',
    price: 300,
    gemPrice: 26,
    color: 0x6366f1,
    glow: 0xa5b4fc,
    icon: '🛡️',
    effectSummary: '-14% all incoming combat damage taken',
    desc: 'Reinforced kinetic weave absorbs heavy weapon & explosive hits!',
  },
  {
    id: 'cryo_ward',
    name: 'Cryo Ward',
    slot: 'armor',
    rarity: 'Rare',
    price: 260,
    gemPrice: 22,
    color: 0x06b6d4,
    glow: 0xa5f3fc,
    icon: '🧊',
    effectSummary: 'Chills attackers for 2.0s whenever they hit you',
    desc: 'Sub-zero reactive armor freezes pursuing foes in their tracks!',
  },
  {
    id: 'phantom_stride',
    name: 'Phantom Stride',
    slot: 'armor',
    rarity: 'Mythic',
    price: 310,
    gemPrice: 26,
    color: 0xa855f7,
    glow: 0x24e5ff,
    icon: '👻',
    effectSummary: '+12% move speed & +25% stamina recovery',
    desc: 'Lightweight phase-fiber boosts agility and stamina recharge!',
  },
];

export const SPELLS: SpellDef[] = [
  {
    id: 'arcane_bolt',
    name: 'Damage Bolt',
    shortName: 'BOLT',
    keyLabel: 'T',
    starter: true,
    icon: '☄️',
    price: 0,
    cooldown: 7.5,
    color: 0xf43f5e,
    glow: 0x24e5ff,
    desc: 'Starter Combat Spell: Fires an explosive plasma bolt dealing 42 AoE damage!',
  },
  {
    id: 'slow_hex',
    name: 'Slowing Hex',
    shortName: 'HEX',
    keyLabel: 'Y',
    icon: '🕸️',
    price: 180,
    gemPrice: 16,
    cooldown: 10.5,
    color: 0xa855f7,
    glow: 0xf0abfc,
    desc: 'Deploys a 4.2s violet Hex Field that slows enemies by 50% & ticks 8 DPS!',
  },
  {
    id: 'speed_surge',
    name: 'Speed Surge',
    shortName: 'SURGE',
    keyLabel: 'U',
    icon: '💨',
    price: 220,
    gemPrice: 20,
    cooldown: 11.5,
    color: 0x39f076,
    glow: 0x9ef6ff,
    desc: 'Refills stamina & boosts move speed +38% + fire rate +20% for 4.5s!',
  },
];

export function getEnchantmentById(id: string): EnchantmentDef {
  return ENCHANTMENTS.find((e) => e.id === id) ?? ENCHANTMENTS[0];
}

export function getSpellById(id: SpellId): SpellDef {
  return SPELLS.find((s) => s.id === id) ?? SPELLS[0];
}

export const WEAPON_CHARMS: WeaponCharmDef[] = [
  {
    id: 'none',
    name: 'No Charm',
    rarity: 'Common',
    price: 0,
    color: 0x64748b,
    glowColor: 0x94a3b8,
    shape: 'crystal',
    desc: 'Standard clean weapon rail with no dangling charm.',
  },
  {
    id: 'charm_cyber_prism',
    name: 'Cyber Prism',
    rarity: 'Common',
    price: 90,
    color: 0x24e5ff,
    glowColor: 0x7df9ff,
    shape: 'crystal',
    desc: 'A glowing cyan crystal keychain that sways with every shot.',
  },
  {
    id: 'charm_gold_star',
    name: 'Champion Star',
    rarity: 'Rare',
    price: 160,
    color: 0xffd62e,
    glowColor: 0xfff3a1,
    shape: 'star',
    desc: 'Gleaming golden arena star awarded to rising contenders.',
  },
  {
    id: 'charm_vortex_cube',
    name: 'Vortex Cube',
    rarity: 'Epic',
    price: 260,
    gemPrice: 18,
    color: 0xa855f7,
    glowColor: 0xe879f9,
    shape: 'cube',
    desc: 'Mini gravity-core hypercube humming with plasma energy.',
  },
  {
    id: 'charm_magma_orb',
    name: 'Inferno Core',
    rarity: 'Epic',
    price: 280,
    gemPrice: 20,
    color: 0xff5a1f,
    glowColor: 0xffb703,
    shape: 'orb',
    desc: 'Molten volcanic orb suspended from your weapon rail.',
  },
  {
    id: 'charm_phantom_skull',
    name: 'Phantom Emblem',
    rarity: 'Legendary',
    price: 420,
    gemPrice: 28,
    color: 0xff3b9a,
    glowColor: 0xff94cc,
    shape: 'skull',
    desc: 'Neon magenta reaper crest prized by elite sharpshooters.',
  },
  {
    id: 'charm_sovereign_crown',
    name: 'Titan Crown',
    rarity: 'Mythic',
    price: 650,
    gemPrice: 45,
    color: 0xffd62e,
    glowColor: 0x24e5ff,
    shape: 'crown',
    desc: 'Royal Boss-Raid crown charm pulsing with mythic energy!',
  },
];

export function getCharmById(id: string | undefined): WeaponCharmDef {
  return WEAPON_CHARMS.find((c) => c.id === id) ?? WEAPON_CHARMS[0];
}

export const BOSS_RAID_CYCLE_MS = 2 * 60 * 60 * 1000; // Every 2 hours
export const BOSS_RAID_ACTIVE_WINDOW_MS = 30 * 60 * 1000; // 30-min raid window each cycle

export function getBossRaidSchedule(
  nowMs = Date.now(),
  forceActive = false,
): {
  active: boolean;
  forced: boolean;
  remainingMs: number;
  msUntilNext: number;
  cycleIndex: number;
} {
  const cycleIndex = Math.floor(nowMs / BOSS_RAID_CYCLE_MS);
  const posInCycle = nowMs % BOSS_RAID_CYCLE_MS;
  const scheduledActive = posInCycle < BOSS_RAID_ACTIVE_WINDOW_MS;
  const active = forceActive || scheduledActive;
  const remainingMs = scheduledActive
    ? BOSS_RAID_ACTIVE_WINDOW_MS - posInCycle
    : forceActive
      ? BOSS_RAID_ACTIVE_WINDOW_MS
      : 0;
  const msUntilNext = scheduledActive ? 0 : BOSS_RAID_CYCLE_MS - posInCycle;
  return {
    active,
    forced: forceActive && !scheduledActive,
    remainingMs,
    msUntilNext,
    cycleIndex,
  };
}

export const DEFAULT_TOWER_LEADERS: TowerRecord[] = [
  { name: 'SOLARIS_REX', floor: 18, mmr: 2580 },
  { name: 'KAI_VORTEX', floor: 15, mmr: 2440 },
  { name: 'YUKI_NOVA', floor: 13, mmr: 2320 },
  { name: 'AARAV_APEX', floor: 10, mmr: 2210 },
  { name: 'MATEO_DRIFT', floor: 8, mmr: 2110 },
];

export interface BossRaidLootRoll {
  label: string;
  coins: number;
  gems: number;
  evoCores: number;
  charmId?: string;
  weaponSkinId?: string;
  skinId?: string;
}

export function rollBossRaidLoot(damageDealt: number, bossDefeated: boolean): BossRaidLootRoll {
  const dmgTier = Math.min(4, Math.floor(Math.max(0, damageDealt) / 450));
  const baseCoins = bossDefeated ? 240 + dmgTier * 55 : Math.min(180, Math.floor(damageDealt * 0.14));
  const baseGems = bossDefeated ? 30 + dmgTier * 10 : Math.min(20, Math.floor(damageDealt / 120));
  const baseCores = bossDefeated ? 2 + Math.floor(dmgTier / 2) : damageDealt >= 600 ? 1 : 0;

  if (!bossDefeated) {
    return {
      label: `Raid Damage Cache (+${baseCoins} Coins, +${baseGems} Gems${baseCores > 0 ? `, +${baseCores} Evo Core` : ''})`,
      coins: baseCoins,
      gems: baseGems,
      evoCores: baseCores,
    };
  }

  const r = Math.random();
  if (r < 0.28) {
    return {
      label: `Boss Trophy: Titan Crown Charm + ${baseCoins} Coins + ${baseGems} Gems`,
      coins: baseCoins,
      gems: baseGems,
      evoCores: baseCores,
      charmId: 'charm_sovereign_crown',
    };
  }
  if (r < 0.56) {
    const gunPool = WEAPON_SKINS.filter((w) => !w.adminKillOnly && !w.battlePassOnly && w.price > 0);
    const pick = gunPool[Math.floor(Math.random() * gunPool.length)] ?? WEAPON_SKINS[1];
    return {
      label: `Boss Crate Drop: ${pick.name} + ${baseCoins} Coins + ${baseCores} Evo Cores`,
      coins: baseCoins,
      gems: baseGems,
      evoCores: baseCores,
      weaponSkinId: pick.id,
    };
  }
  if (r < 0.80) {
    const suitPool = SKINS.filter((s) => !s.adminKillOnly && !s.battlePassOnly && !s.tournamentOnly && s.price > 0);
    const pick = suitPool[Math.floor(Math.random() * suitPool.length)] ?? SKINS[1];
    return {
      label: `Boss Vault Drop: ${pick.name} + ${baseCoins} Coins + ${baseGems} Gems`,
      coins: baseCoins,
      gems: baseGems,
      evoCores: baseCores,
      skinId: pick.id,
    };
  }
  return {
    label: `Mythic Core Cache: +${baseCores + 3} Evo Cores + ${baseCoins + 120} Coins + ${baseGems + 18} Gems`,
    coins: baseCoins + 120,
    gems: baseGems + 18,
    evoCores: baseCores + 3,
  };
}

// Anti-tamper runtime freeze of core game balance tables
Object.freeze(MAPS);
Object.freeze(WEAPONS);
Object.freeze(ABILITIES);
Object.freeze(ABILITY_ROLL_TIERS);
Object.freeze(EGG_TIERS);
Object.freeze(ENCHANTMENTS);
Object.freeze(SPELLS);
Object.freeze(WEAPON_CHARMS);
for (const w of WEAPONS) Object.freeze(w);
for (const a of ABILITIES) Object.freeze(a);
for (const m of MAPS) Object.freeze(m);
for (const ch of WEAPON_CHARMS) Object.freeze(ch);
