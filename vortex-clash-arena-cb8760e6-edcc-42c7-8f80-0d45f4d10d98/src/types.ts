export type ScreenState = 'title' | 'playing' | 'gameover';

export type PetRarity = 'Common' | 'Rare' | 'Epic' | 'Mythic';
export type PetVariant = 'Normal' | 'Golden' | 'Diamond';
export type PetArchetype = 'beast' | 'avian' | 'dragon' | 'seraph';

export interface WeaponSkinDef {
  id: string;
  name: string;
  price: number;
  gemPrice?: number;
  bodyColor: number;
  trimColor: number;
  glowColor: number;
  desc: string;
  battlePassOnly?: boolean;
  adminKillOnly?: boolean;
  rarity?: ItemRarity;
  weaponId?: WeaponId;
  animated?: 'prism' | 'pulse' | 'flame' | 'sakura' | 'admin' | 'evo';
}

export interface PetDef {
  id: string;
  name: string;
  element: string;
  archetype: PetArchetype;
  rarity: PetRarity;
  primaryColor: number;
  accentColor: number;
  glowColor: number;
  speedMult: number;
  damageMult: number;
  cooldownMult: number;
  hpMult: number;
  healBonus: number;
  bonusText: string;
  ownerKillOnly?: boolean;
}

export interface PetSkinDef {
  id: string;
  name: string;
  price: number;
  primaryColor: number;
  accentColor: number;
  glowColor: number;
  style: 'classic' | 'halo' | 'crown' | 'cyber' | 'crystal' | 'flame';
  desc: string;
  adminKillOnly?: boolean;
}

export interface EggTierDef {
  id: string;
  name: string;
  price: number;
  color: number;
  accent: number;
  patternColor?: number;
  desc: string;
  odds: Record<PetRarity, number>;
  featuredPetIds?: string[];
}

export type SpecialSkinFx = 'starlight' | 'inferno' | 'aurora' | 'void_halo' | 'admin' | 'tournament' | 'evo';

export interface SkinDef {
  id: string;
  name: string;
  price: number;
  gemPrice?: number;
  primary: number;
  secondary: number;
  accent: number;
  visor: number;
  desc: string;
  rarity?: ItemRarity;
  battlePassOnly?: boolean;
  adminKillOnly?: boolean;
  tournamentOnly?: boolean;
  specialFx?: SpecialSkinFx;
}

export type EnchantmentSlot = 'weapon' | 'armor';
export type WeaponEnchantmentId = 'none' | 'flame' | 'frost' | 'lifesteal' | 'lightning' | 'swift_reload' | 'piercing';
export type ArmorEnchantmentId = 'none' | 'thorns' | 'regeneration' | 'fortified' | 'cryo_ward' | 'phantom_stride';

export interface EnchantmentDef {
  id: WeaponEnchantmentId | ArmorEnchantmentId;
  slot: EnchantmentSlot;
  name: string;
  icon: string;
  color: number;
  glow?: number;
  price: number;
  gemPrice?: number;
  rarity: PetRarity;
  effectSummary?: string;
  desc: string;
}

export type SpellId = 'arcane_bolt' | 'slow_hex' | 'speed_surge';

export interface SpellDef {
  id: SpellId;
  keyLabel: 'T' | 'Y' | 'U';
  name: string;
  shortName: string;
  icon: string;
  color: number;
  glow?: number;
  cooldown: number;
  price: number;
  gemPrice?: number;
  starter?: boolean;
  desc: string;
}

export interface AccessoryDef {
  id: AccessoryId;
  name: string;
  price: number;
  color: number;
  desc: string;
  battlePassOnly?: boolean;
}

export interface TrailDef {
  id: string;
  name: string;
  price: number;
  color: number;
  glow: number;
  desc: string;
  battlePassOnly?: boolean;
  adminKillOnly?: boolean;
}

export type ClanUpgradeId =
  | 'clan_dmg'
  | 'clan_egg'
  | 'clan_coins'
  | 'clan_shield'
  | 'clan_cd'
  | 'clan_gren';

export interface ClanUpgradeDef {
  id: ClanUpgradeId;
  name: string;
  icon: string;
  maxLevel: number;
  baseCoinCost: number;
  baseGemCost: number;
  bonusPerLevelLabel: string;
  desc: string;
}

export interface ArmorUpgradeDef {
  tier: number;
  name: string;
  gemCost: number;
  startShield: number;
  maxShield: number;
  desc: string;
}

export interface DailyStreakRewardDef {
  day: number;
  coins: number;
  gems: number;
  spinTickets: number;
  label: string;
}

export interface LuckySpinPrizeDef {
  id: string;
  label: string;
  type: 'coins' | 'gems' | 'egg' | 'weaponSkin' | 'skin' | 'spinTicket' | 'xp';
  refId?: string;
  amount?: number;
  weight: number;
  color: string;
  icon: string;
}

export interface BadgeDef {
  id: string;
  name: string;
  desc: string;
  icon: string;
  primaryColor: string;
  accentColor: string;
  tier: 'Bronze' | 'Silver' | 'Gold' | 'Mythic' | 'Season';
}

export type ContinentId = 'na' | 'eu' | 'asia' | 'sa' | 'oceania';

export interface ServerCountryDef {
  id: string;
  continent: ContinentId;
  name: string;
  flag: string;
  pingMs: number;
  localBotNames: string[];
}

export type AbilityId =
  | 'dash'
  | 'gravity'
  | 'pulse'
  | 'shield'
  | 'beam'
  | 'frost_nova'
  | 'blink'
  | 'orbital_strike'
  | 'overcharge';

export type GameMode = 'solo' | 'teams' | 'bounty' | 'koth' | 'escalation' | 'blitz' | 'tournament' | 'private' | 'training' | 'boss_raid' | 'apex_spire';

export type EmoteId = 'wave' | 'dance' | 'flex' | 'taunt' | 'salute';

export type ItemRarity = 'Common' | 'Rare' | 'Epic' | 'Legendary' | 'Mythic' | 'Godly' | 'Evo';

export type CharmShape = 'crystal' | 'star' | 'cube' | 'skull' | 'crown' | 'orb';

export interface WeaponCharmDef {
  id: string;
  name: string;
  rarity: ItemRarity;
  price: number;
  gemPrice?: number;
  color: number;
  glowColor: number;
  shape: CharmShape;
  desc: string;
}

export type MapId = 'cyber' | 'magma' | 'frost' | 'skyline' | 'void' | 'colosseum' | 'sanctum' | 'verdant' | 'dune' | 'glacier';

export type WeaponArchetype = 'rifle' | 'shotgun' | 'sniper' | 'smg' | 'pistol';
export type WeaponId = string;

export type MeleeWeaponId = string;

export interface MeleeWeaponDef {
  id: MeleeWeaponId;
  name: string;
  rarity: ItemRarity;
  damage: number;
  range: number;
  cooldown: number;
  color: number;
  glowColor: number;
  crateOnly?: boolean;
  desc: string;
}

export interface MeleeSkinDef {
  id: string;
  name: string;
  rarity: ItemRarity;
  bladeColor: number;
  hiltColor: number;
  glowColor: number;
  desc: string;
}

export interface CrateDef {
  id: string;
  name: string;
  category: 'gun_skin' | 'char_skin' | 'melee' | 'evo_gun' | 'evo_skin';
  priceCoins: number;
  priceGems?: number;
  color: string;
  accent: string;
  desc: string;
  odds: Partial<Record<ItemRarity, number>>;
}

export type BodyStyle = 'male' | 'female';
export type OutfitType =
  | 'jacket'
  | 'dress'
  | 'ballgown'
  | 'sundress'
  | 'cyber_kimono'
  | 'tactical_dress'
  | 'crop_jacket'
  | 'neon_hoodie'
  | 'cyber_suit'
  | 'shirt'
  | 'hoodie'
  | 'armor'
  | 'trench_coat'
  | 'samurai_vest'
  | 'tactical_ops'
  | 'cyber_ninja';
export type PantsType = 'tactical' | 'cargo' | 'shorts' | 'skirt' | 'cyber_leggings';
export type ShoeType = 'sneakers' | 'combat_boots' | 'hover_boots' | 'cyber_greaves' | 'high_tops';
export type HairHelmetId =
  | 'helmet'
  | 'spiky_hair'
  | 'ponytail'
  | 'bob_cut'
  | 'mohawk'
  | 'mech_helm'
  | 'tactical_beret'
  | 'cyber_visor_hair';
export type AccessoryId =
  | 'none'
  | 'visor'
  | 'cap'
  | 'horns'
  | 'crown'
  | 'tiara'
  | 'cat_ears'
  | 'fox_ears'
  | 'headset'
  | 'tech_goggles'
  | 'wings'
  | 'angel_wings'
  | 'aura_halo'
  | 'flame_halo'
  | 'ribbon_bow'
  | 'vortex_crest'
  | 'scarf'
  | 'backpack'
  | 'katana_back';

export interface OutfitShopDef {
  id: OutfitType;
  name: string;
  price: number;
  gemPrice?: number;
  femaleFeatured?: boolean;
  desc: string;
}

export type MailMessageType = 'gift' | 'clan_invite' | 'friend_request' | 'system';

export interface MailGiftPayload {
  coins?: number;
  gems?: number;
  spinTickets?: number;
  skinId?: string;
  weaponSkinId?: string;
  weaponId?: WeaponId;
  meleeWeaponId?: MeleeWeaponId;
  meleeSkinId?: string;
  accessoryId?: AccessoryId;
  outfitId?: OutfitType;
  petId?: string;
  petSkinId?: string;
  ownerPack?: string;
}

export interface MailMessage {
  id: string;
  ts: number;
  from: string;
  fromTag?: string;
  type: MailMessageType;
  title: string;
  body: string;
  gift?: MailGiftPayload;
  clanId?: string;
  clanName?: string;
  clanTag?: string;
  clanColor?: number;
  read: boolean;
  claimed: boolean;
}

export type CrosshairStyle = 'cross' | 'dot' | 'circle' | 'chevron';
export type MobileControlsMode = 'auto' | 'on' | 'off';
export type GraphicsQuality = 'low' | 'medium' | 'high';
export type ColorblindMode = 'none' | 'protanopia' | 'deuteranopia' | 'tritanopia';
export type BotDifficulty = 'auto' | 'chill' | 'standard' | 'pro' | 'nightmare';

export interface PlayerSettings {
  aimSensitivity: number;
  crosshairStyle: CrosshairStyle;
  crosshairColor: string;
  crosshairSize: number;
  mobileControls: MobileControlsMode;
  mobileAimAssist?: boolean;
  graphicsQuality: GraphicsQuality;
  screenShake?: boolean;
  showFpsPing?: boolean;
  colorblindMode?: ColorblindMode;
  announcerEnabled?: boolean;
  announcerVolume?: number;
  impactEffects?: boolean;
}

export type DailyBountyType =
  | 'elims'
  | 'wins'
  | 'damage'
  | 'supply_drops'
  | 'combo'
  | 'barriers'
  | 'matches';

export interface DailyBounty {
  id: string;
  type: DailyBountyType;
  title: string;
  desc: string;
  target: number;
  progress: number;
  rewardCoins: number;
  rewardRp: number;
  claimed: boolean;
}

export interface PlayerCustomization {
  bodyStyle: BodyStyle;
  outfitType: OutfitType;
  pantsType: PantsType;
  shoeType: ShoeType;
  shoeColor: number;
  hairHelmet: HairHelmetId;
  hairColor: number;
  topColor: number;
  bottomColor: number;
  accentColor: number;
  skinTone: number;
  accessory: AccessoryId;
}

export interface MapDef {
  id: MapId;
  name: string;
  subtitle: string;
  specialty: string;
  themeColor: number;
  skyColor: number;
  fogColor: number;
  badge: string;
  meleeOnly?: boolean;
}

export interface WeaponDef {
  id: WeaponId;
  slot: number;
  name: string;
  shortName: string;
  damage: number;
  fireRate: number;
  pellets: number;
  spread: number;
  projSpeed: number;
  projLife: number;
  critMult: number;
  magSize: number;
  reserveMax: number;
  reloadTime: number;
  recoilPitch: number;
  recoilKick: number;
  color: number;
  price: number;
  zoomFov?: number;
  archetype?: WeaponArchetype;
  rarity?: ItemRarity;
  crateOnly?: boolean;
  isEvo?: boolean;
  desc: string;
}

export type AchievementMetric =
  | 'wins'
  | 'totalElims'
  | 'matches'
  | 'eggsOpened'
  | 'petsUnlocked'
  | 'maxCombo'
  | 'bountiesClaimed'
  | 'maxSurvivalSec'
  | 'mapsPlayed'
  | 'clanQuestsClaimed'
  | 'barriersShattered'
  | 'supplyDropsOpened';

export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
  metric: AchievementMetric;
  target: number;
  rewardCoins: number;
  rewardSeasonXp: number;
  rewardBadgeId: string;
}

export interface AchievementStats {
  maxCombo: number;
  barriersShattered: number;
  supplyDropsOpened: number;
  bountiesClaimed: number;
  maxSurvivalSec: number;
  mapsPlayed: MapId[];
  clanQuestsClaimed: number;
}

export type BattlePassRewardType =
  | 'coins'
  | 'egg'
  | 'skin'
  | 'weaponSkin'
  | 'trail'
  | 'accessory'
  | 'badge';

export interface BattlePassReward {
  type: BattlePassRewardType;
  refId?: string;
  amount?: number;
  label: string;
  desc: string;
}

export interface BattlePassTierDef {
  tier: number;
  xpRequired: number;
  reward: BattlePassReward;
}

export interface RivalRecord {
  name: string;
  mmr: number;
  wins: number;
  totalElims: number;
}

export interface TowerRecord {
  name: string;
  floor: number;
  mmr: number;
}

export interface FriendRecord {
  tag: string;
  nickname: string;
  status: 'Online' | 'In Lobby' | 'In Match';
  mmr: number;
  totalElims: number;
}

export interface ClanQuest {
  id: string;
  title: string;
  target: number;
  progress: number;
  rewardCoins: number;
  rewardClanXp: number;
  claimed: boolean;
}

export interface ClanRecord {
  id: string;
  tag: string;
  name: string;
  color: number;
  xp: number;
  wins: number;
  members: number;
}

export interface TournamentOpponentConfig {
  id: string;
  name: string;
  mmr: number;
  weapon: WeaponId;
  seed: number;
  round: 1 | 2 | 3;
  paletteIndex: number;
}

export interface TournamentContender {
  id: string;
  name: string;
  mmr: number;
  rankLabel: string;
  seed: number;
  isPlayer: boolean;
  weapon: WeaponId;
  paletteIndex: number;
  eliminated: boolean;
}

export interface TournamentMatch {
  id: string;
  round: 1 | 2 | 3;
  slot: number;
  a: TournamentContender | null;
  b: TournamentContender | null;
  winnerId: string | null;
  mapId: MapId;
  completed: boolean;
}

export interface TournamentRewardSummary {
  placementLabel: string;
  gems: number;
  coins: number;
  clanXp: number;
  rp: number;
  auraUnlocked: boolean;
  alreadyOwnedAura: boolean;
  badgeUnlocked: boolean;
  championTrophyCount: number;
}

export interface TournamentBracketState {
  id: string;
  status: 'ready' | 'round_won' | 'champion' | 'eliminated';
  currentRound: 1 | 2 | 3;
  contenders: TournamentContender[];
  matches: TournamentMatch[];
  playerEliminatedRound: number | null;
  lastRoundMessage?: string;
  lastRewardSummary?: TournamentRewardSummary;
}

export interface RoomConfig {
  mode: GameMode;
  mapId: MapId;
  roomCode: string;
  privateSubMode: 'solo' | 'teams';
  botCount: number;
  botDifficulty?: BotDifficulty;
  invitedFriends: string[];
  tournamentOpponent?: TournamentOpponentConfig;
}

export interface CareerStats {
  totalDamage: number;
  totalHeadshots: number;
  totalShotsFired: number;
  totalShotsHit: number;
  totalDistanceM: number;
  totalAbilitiesUsed: number;
  bestKillStreak: number;
  totalPlatesUsed: number;
  totalAssists: number;
}

export interface WeaponMasteryRecord {
  xp: number;
  level: number;
  elims: number;
}

export interface MatchHistoryEntry {
  ts: number;
  mode: GameMode;
  mapId: MapId;
  placement: number;
  totalPlayers: number;
  elims: number;
  damage: number;
  accuracyPct: number;
  victory: boolean;
}

export interface LoadoutPreset {
  name: string;
  skin: string;
  weapon?: WeaponId;
  meleeWeapon?: string;
  outfit?: OutfitType;
  weaponSkin: string;
  trail: string;
  pet: string;
  abilities: AbilityId[];
}

export interface PlayerTitleDef {
  id: string;
  label: string;
  color: string;
  desc: string;
}

export interface AbilityDef {
  id: AbilityId;
  name: string;
  shortName: string;
  icon: string;
  rarity: PetRarity;
  cooldown: number;
  color: number;
  desc: string;
  starter?: boolean;
}

export interface AbilityRollTierDef {
  id: string;
  name: string;
  price: number;
  color: number;
  accent: number;
  desc: string;
  odds: Record<PetRarity, number>;
}

export interface BotProfileRecord {
  name: string;
  mmr: number;
  wins: number;
  matches: number;
  totalElims: number;
  deaths: number;
  favoriteWeapon: WeaponId;
  lastSeenTs: number;
}

export interface AntiCheatStatus {
  verified: boolean;
  tamperDetected: boolean;
  tamperReason: string | null;
  pinHashed: boolean;
  signedSave: boolean;
  runtimeChecksPassed: number;
  flaggedEvents: number;
  lastSavedTs: number;
}

export interface SaveData {
  schemaVersion: number;
  nickname: string;
  arcadeTag: string;
  pin: string; // Deprecated plaintext (kept empty on new saves; migrated to pinHash)
  pinHash?: string;
  recoveryCode: string;
  usernameChangeTimestamps: number[];
  coins: number;
  gems: number;
  spinTickets: number;
  armorTier: number;
  plateTier: number;
  xp: number;
  level: number;
  mmr: number;
  wins: number;
  matches: number;
  totalElims: number;
  eggsOpened: number;
  abilityRollsOpened: number;
  abilityRollTokens: number;
  muted: boolean;
  selectedMap: MapId;
  selectedContinent: ContinentId;
  selectedCountry: string;
  settings: PlayerSettings;
  dailyBountiesDate: string;
  dailyBounties: DailyBounty[];
  unlockedSkins: string[];
  equippedSkin: string;
  unlockedOutfits?: OutfitType[];
  unlockedWeapons: WeaponId[];
  equippedWeapon?: WeaponId;
  unlockedMeleeWeapons?: MeleeWeaponId[];
  equippedMeleeWeapon?: MeleeWeaponId;
  unlockedMeleeSkins?: string[];
  equippedMeleeSkin?: string;
  unlockedWeaponSkins: string[];
  equippedWeaponSkin: string;
  unlockedTrails: string[];
  equippedTrail: string;
  unlockedPets: string[];
  equippedPet: string;
  unlockedPetSkins: string[];
  equippedPetSkin: string;
  petStars: Record<string, number>;
  petCopies: Record<string, number>;
  petVariants: Record<string, PetVariant>;
  unlockedAbilities: AbilityId[];
  equippedAbilities: AbilityId[]; // 5 slots: Q, Z, X, C, V
  abilityLevels: Record<string, number>;
  unlockedAccessories: AccessoryId[];
  customization: PlayerCustomization;
  friends: FriendRecord[];
  mailbox: MailMessage[];
  clanId: string | null;
  customClan: ClanRecord | null;
  clanXpOverrides: Record<string, number>;
  clanQuests: ClanQuest[];
  clanUpgrades?: Record<ClanUpgradeId, number>;
  claimedTop5Reward: boolean;
  unlockedBadges: string[];
  equippedBadges: string[];
  claimedAchievements: string[];
  achievementStats: AchievementStats;
  seasonXp: number;
  claimedBattlePassTiers: number[];
  adminKills: number;
  dailyStreak?: number;
  lastLoginDate?: string;
  dailyClaimedDate?: string;
  careerStats?: CareerStats;
  weaponMastery?: Record<WeaponId, WeaponMasteryRecord>;
  equippedTitle?: string;
  unlockedTitles?: string[];
  matchHistory?: MatchHistoryEntry[];
  loadoutPresets?: Array<LoadoutPreset | null>;
  unlockedEnchantments?: string[];
  equippedWeaponEnchant?: WeaponEnchantmentId;
  equippedArmorEnchant?: ArmorEnchantmentId;
  unlockedSpells?: SpellId[];
  tournamentWins?: number;
  lastSpinDate?: string;
  evoCores?: number;
  evoGunLevels?: Record<string, number>;
  evoSkinLevels?: Record<string, number>;
  unlockedCharms?: string[];
  equippedCharm?: string;
  bestTowerFloor?: number;
  tutorialCompleted?: boolean;
  adminRevision?: number;
}

export interface ProfileSummary {
  nickname: string;
  arcadeTag: string;
  level?: number;
  mmr: number;
  wins: number;
  totalElims: number;
  coins: number;
  gems: number;
  hasPin: boolean;
  isAdmin: boolean;
  banned?: boolean;
}

export interface MatchBotStatDelta {
  name: string;
  elims: number;
  won: boolean;
  died: boolean;
  weapon: WeaponId;
  wonDropSpecial?: boolean;
}

export interface MatchSummary {
  placement: number;
  totalPlayers: number;
  elims: number;
  assists: number;
  platesUsed: number;
  damageDealt: number;
  bestCombo: number;
  survivalTimeSec: number;
  supplyDropsOpened: number;
  barriersShattered: number;
  peakKillStreak: number;
  accuracyPct: number;
  headshots: number;
  shotsFired: number;
  shotsHit: number;
  distanceTraveled: number;
  abilitiesUsed: number;
  weaponElims?: Partial<Record<WeaponId, number>>;
  damageRecap?: Array<{ source: string; amount: number }>;
  dropSpecialWinner?: string | null;
  highlightTag: string;
  coinsEarned: number;
  gemsEarned: number;
  bountyElims?: number;
  bountyGemsEarned?: number;
  xpEarned?: number;
  seasonXpEarned: number;
  mmrDelta: number;
  rpPlacementBonus: number;
  rpElimBonus: number;
  rpComboBonus: number;
  oldMmr: number;
  newMmr: number;
  oldRankLabel: string;
  rankLabel: string;
  rankedUp: boolean;
  victory: boolean;
  mode: GameMode;
  mapId: MapId;
  teamWon?: boolean;
  bossDefeated?: boolean;
  raidDamageDealt?: number;
  raidLootLabel?: string;
  towerFloor?: number;
  towerBestFloor?: number;
  towerCleared?: boolean;
  botStats?: MatchBotStatDelta[];
}

export interface EspTargetInfo {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  dist: number;
  team: 'solo' | 'blue' | 'red';
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  inView: boolean;
  isBountyTarget?: boolean;
}

export interface KillCamInfo {
  killerName: string;
  weaponName: string;
  killerHp: number;
  killerMaxHp: number;
  killerShield: number;
  killerElims: number;
  remainingSec: number;
  dropSpecialClaimed: boolean;
  damageRecap?: Array<{ source: string; amount: number }>;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  shieldHp: number;
  shieldMaxHp: number;
  armorPlates: number;
  maxArmorPlates: number;
  stamina: number;
  maxStamina: number;
  sprinting: boolean;
  sliding: boolean;
  crouching: boolean;
  dashRolling?: boolean;
  invulnActive?: boolean;
  invulnProgress?: number;
  adsActive: boolean;
  crosshairSpread: number;
  exhausted: boolean;
  ammo: number;
  magSize: number;
  reserveAmmo: number;
  reloading: boolean;
  reloadProgress: number;
  inspectActive: boolean;
  activeEmote: EmoteId | null;
  grenades: number;
  maxGrenades: number;
  infiniteGrenades: boolean;
  zoneEnabled: boolean;
  damageFlash: number;
  impactPulse?: number;
  impactKind?: 'heavy' | 'vortex' | 'blast';
  elims: number;
  assists: number;
  aliveCount: number;
  blueAlive: number;
  redAlive: number;
  mode: GameMode;
  mapId: MapId;
  countdown: number;
  phaseIndex: number;
  phaseState: 'wait' | 'shrink';
  phaseTimer: number;
  zoneRadius: number;
  zoneDps: number;
  distanceOutsideZone: number;
  overtime: boolean;
  outsideZone: boolean;
  pointerLocked: boolean;
  activeWeapon: WeaponId;
  singleGunMatch?: boolean;
  meleeOnly?: boolean;
  equippedMeleeId?: string;
  equippedMeleeName?: string;
  meleeCooldown?: number;
  meleeCooldownMax?: number;
  comboCount: number;
  comboTimer: number;
  comboMaxTimer: number;
  killStreak: number;
  streakPerks: string[];
  overchargeTimer: number;
  compassDeg: number;
  fps: number;
  pingMs: number;
  dpsMeter: number;
  godMode: boolean;
  aimbotEnabled: boolean;
  espEnabled: boolean;
  zeroCooldowns: boolean;
  rapidFire: boolean;
  lowGravity: boolean;
  superSpeed: boolean;
  oneShotKill: boolean;
  botsFrozen: boolean;
  zoneFrozen: boolean;
  doubleRewards: boolean;
  botDifficultyOverride: BotDifficulty;
  zoneSpeedMult: number;
  dropSpecialEnabled: boolean;
  bigHeadMode: boolean;
  infiniteAmmo: boolean;
  noRecoil: boolean;
  instantReload: boolean;
  fireRateMult: number;
  botFrenzy: boolean;
  nightMode: boolean;
  rainbowTrails: boolean;
  fogOfWar: boolean;
  chaosMode?: boolean;
  autoRegen?: boolean;
  killCam?: KillCamInfo | null;
  kothScore?: number;
  kothTarget?: number;
  kothInHill?: boolean;
  escalationTier?: number;
  escalationMaxTier?: number;
  tournamentRound?: number;
  tournamentOpponent?: string;
  bountyTargetId?: string | null;
  bountyTargetName?: string | null;
  bountyTargetDist?: number;
  bountyTargetHp?: number;
  bountyTargetMaxHp?: number;
  bountyElims?: number;
  bountyGemsEarned?: number;
  bossRaid?: {
    bossName: string;
    phase: 1 | 2 | 3;
    hp: number;
    maxHp: number;
    shieldHp: number;
    shieldMaxHp: number;
    playerDamage: number;
    minionsAlive: number;
    timeLeft: number;
  } | null;
  tower?: {
    floor: number;
    bestFloor: number;
    enemiesRemaining: number;
    totalWaveEnemies: number;
    waveLabel: string;
    themeName: string;
    portalActive: boolean;
    portalCountdown: number;
    teleporting: boolean;
    nextFloor: number;
  } | null;
  espTargets: EspTargetInfo[];
  equippedAbilities: AbilityId[];
  slotCooldowns: Array<{ id: AbilityId; rem: number; max: number }>;
  weaponEnchant: WeaponEnchantmentId;
  armorEnchant: ArmorEnchantmentId;
  unlockedSpells: SpellId[];
  spellCooldowns: Array<{ id: SpellId; rem: number; max: number }>;
  speedSurgeTimer: number;
  cooldowns: {
    dash: number;
    dashMax: number;
    gravity: number;
    gravityMax: number;
    pulse: number;
    pulseMax: number;
    shield: number;
    shieldMax: number;
    beam: number;
    beamMax: number;
  };
  radar: {
    zoneRadius: number;
    zoneCenterX: number;
    zoneCenterZ: number;
    nextZoneRadius: number;
    nextCenterX: number;
    nextCenterZ: number;
    arenaRadius: number;
    player: { x: number; z: number; yaw: number };
    allies: Array<{ x: number; z: number }>;
    enemies: Array<{ x: number; z: number }>;
    heals: Array<{ x: number; z: number }>;
    vortexes: Array<{ x: number; z: number }>;
    supplyDrops: Array<{ x: number; z: number; landed: boolean }>;
    boostPads: Array<{ x: number; z: number }>;
    pings: Array<{ x: number; z: number; alpha: number; isAlly: boolean }>;
    dropSpecialOwner?: { x: number; z: number } | null;
    bountyTarget?: { x: number; z: number } | null;
    kothHill?: { x: number; z: number; radius: number } | null;
  };
}

export interface GameStateSnapshot {
  screen: ScreenState;
  mode: GameMode;
  mapId: MapId;
  meleeOnly?: boolean;
  equippedMeleeId?: string;
  equippedMeleeName?: string;
  meleeCooldown?: number;
  score: number;
  lives: number;
  aliveCount: number;
  zoneRadius: number;
  overtime: boolean;
  countdown: number;
  activeWeapon: WeaponId;
  comboCount: number;
  coins: number;
  gems: number;
  mmr: number;
  rankLabel: string;
  paused: boolean;
  pointerLocked: boolean;
  godMode: boolean;
  aimbotEnabled: boolean;
  aimbotTargetId?: string | null;
  zonePhase?: number;
  zoneState?: 'wait' | 'shrink';
  zoneCenterX?: number;
  zoneCenterZ?: number;
  espEnabled: boolean;
  dropSpecialEnabled: boolean;
  bigHeadMode: boolean;
  infiniteAmmo: boolean;
  infiniteGrenades: boolean;
  noRecoil: boolean;
  instantReload: boolean;
  fireRateMult: number;
  botFrenzy: boolean;
  nightMode: boolean;
  rainbowTrails: boolean;
  fogOfWar: boolean;
  doubleRewards: boolean;
  zoneFrozen: boolean;
  chaosMode?: boolean;
  autoRegen?: boolean;
  botDifficultyOverride: BotDifficulty;
  armorPlates: number;
  killCamActive: boolean;
  activeEmote: EmoteId | null;
  lobbyInspectActive?: boolean;
  supplyDropsActive: number;
  tournamentRound?: number;
  tournamentOpponent?: string;
  bountyTargetId?: string | null;
  bountyTargetName?: string | null;
  bountyElims?: number;
  bountyGemsEarned?: number;
  towerFloor?: number;
  player: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    pitch: number;
    hp: number;
    maxHp: number;
    shieldHp: number;
    elims: number;
    alive: boolean;
    dashRolling?: boolean;
    invulnTime?: number;
    dashCd?: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  triggerOvertime?(): void;
  triggerDashRoll?(): void;
  triggerInspect?(): void;
  setMap?(mapId: MapId): void;
  setWeapon?(weaponId: WeaponId): void;
  spawnSupplyDrop?(): void;
  setDropSpecial?(enabled: boolean): void;
}

declare global {
  interface Window {
    game?: GameHandle;
    pillowfort?: {
      storage?: {
        get<T = unknown>(key: string, defaultValue?: T): Promise<T | null>;
        set<T>(key: string, value: T): Promise<T>;
        delete(key: string): Promise<void>;
        keys?: () => Promise<string[]>;
        onAutoSave?: (cb: (reason: string) => unknown, opts?: { intervalMs?: number; key?: string }) => () => void;
      };
      gamepad?: {
        setControls(controls: Record<string, unknown> | null): void;
      };
    };
  }
}
