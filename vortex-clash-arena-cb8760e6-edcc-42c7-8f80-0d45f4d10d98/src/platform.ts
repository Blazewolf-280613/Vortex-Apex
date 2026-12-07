import {
  ABILITIES,
  ACCESSORIES,
  BOT_NAMES,
  CONTINENTS,
  CRATES,
  DEFAULT_CAREER_STATS,
  DEFAULT_CLAN_QUESTS,
  DEFAULT_CLAN_UPGRADES,
  DEFAULT_CUSTOMIZATION,
  DEFAULT_FRIENDS,
  DEFAULT_SAVE,
  DEFAULT_SETTINGS,
  DEFAULT_TOWER_LEADERS,
  EGG_TIERS,
  ENCHANTMENTS,
  MAX_PLAYER_LEVEL,
  MELEE_SKINS,
  MELEE_WEAPONS,
  OUTFIT_SHOP,
  PETS,
  PET_SKINS,
  PLAYER_TITLES,
  SERVER_COUNTRIES,
  SKINS,
  SPELLS,
  TRAILS,
  WEAPONS,
  WEAPON_SKINS,
  generateDailyBounties,
  generateRecoveryCode,
  getEggById,
  getMeleeSkinById,
  getMeleeWeaponById,
  getPetById,
  getPetSkinById,
  getPetVariantRank,
  getPlayerLevelInfo,
  getServerCountryById,
  getSkinById,
  getTodayDateKey,
  getTotalXpForLevel,
  getWeaponById,
  getWeaponSkinById,
  isNicknameValid,
  makeArcadeTag,
  rollEggPet,
  rollPetVariant,
  rollRarityFromOdds,
  sanitizeNickname,
  syncLevelMilestoneBadges,
} from './data/catalog';
import type {
  AbilityId,
  AccessoryId,
  AntiCheatStatus,
  ArmorEnchantmentId,
  BodyStyle,
  BotProfileRecord,
  ClanQuest,
  ClanRecord,
  ClanUpgradeId,
  ContinentId,
  CrosshairStyle,
  DailyBounty,
  FriendRecord,
  GraphicsQuality,
  HairHelmetId,
  MailMessage,
  MapId,
  MatchBotStatDelta,
  MobileControlsMode,
  OutfitType,
  PantsType,
  PetVariant,
  PlayerCustomization,
  PlayerSettings,
  ProfileSummary,
  RivalRecord,
  SaveData,
  ShoeType,
  SpellId,
  TowerRecord,
  WeaponEnchantmentId,
  WeaponId,
} from './types';

// Stable cross-update storage keys (never rename across versions so player saves survive updates!)
const SAVE_KEY = 'vortex_clash_save_v1';
const PROFILES_KEY = 'vortex_clash_profiles_v2';
const PROFILES_BACKUP_KEY = 'vortex_clash_accounts_backup_v2';
const META_KEY = 'vortex_clash_meta_v2';
const ACCOUNTS_INDEX_KEY = 'vortex_clash_accounts_index_v1';
const PROFILE_KEY_PREFIX = 'vortex_clash_p_';
const IDB_DB_NAME = 'VortexClashArenaDB';
const IDB_STORE_NAME = 'kv';
const PLATFORM_KEY_MAX_BYTES = 54000; // Stay safely under Pillowfort's 64 KB per-key limit
const PLATFORM_READ_TIMEOUT_MS = 650;
const CURRENT_SCHEMA_VERSION = 9;

let storeHydrated = false;
let hydrationInFlight: Promise<SaveData> | null = null;
let loadedExistingSave = false;
let sessionMutated = false;
let writeQueue: Promise<void> = Promise.resolve();

export function hasLoadedExistingSave(): boolean {
  return loadedExistingSave;
}

export function markSessionMutated(): void {
  sessionMutated = true;
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const INTEGRITY_SALT = 'VCA_SHIELD_9F3A7C1D_2026_ANTI_TAMPER';
const PIN_SALT = 'VCA_PIN_VAULT_4E8B2A91_SALT';
const memoryFallback = new Map<string, string>();

interface SignedEnvelope<T> {
  __vcaSigned: true;
  v: number;
  ts: number;
  sig: string;
  payload: T;
}

interface AccountIndexStore {
  activeNickname: string;
  profileNames: string[];
}

interface ProfileStore {
  activeNickname: string;
  profiles: Record<string, SaveData>;
  appointedAdmins?: string[];
  bannedPlayers?: string[];
  pendingMail?: Record<string, MailMessage[]>;
  botProfiles?: Record<string, BotProfileRecord>;
  globalLeaderboard?: RivalRecord[];
  localLeaderboards?: Record<string, RivalRecord[]>;
  towerLeaderboard?: TowerRecord[];
}

interface MetaStore {
  activeNickname: string;
  profileNames: string[];
  appointedAdmins: string[];
  bannedPlayers: string[];
  pendingMail: Record<string, MailMessage[]>;
  botProfiles: Record<string, BotProfileRecord>;
  globalLeaderboard: RivalRecord[];
  localLeaderboards: Record<string, RivalRecord[]>;
  towerLeaderboard?: TowerRecord[];
}

const antiCheatState: AntiCheatStatus = {
  verified: true,
  tamperDetected: false,
  tamperReason: null,
  pinHashed: true,
  signedSave: true,
  runtimeChecksPassed: 0,
  flaggedEvents: 0,
  lastSavedTs: 0,
};

// =========================================================
// CRYPTOGRAPHIC-STYLE HASHING & SAVE INTEGRITY SIGNATURES
// =========================================================
function fnv1a32(str: string, seed = 0x811c9dc5): number {
  let h = seed >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function multiRoundDigest(input: string, salt: string): string {
  const combined = `${salt}|${input}|${input.length}`;
  let h1 = fnv1a32(combined, 0x811c9dc5);
  let h2 = fnv1a32(`${h1.toString(16)}:${combined}`, 0x9e3779b9);
  let h3 = fnv1a32(`${h2.toString(16)}:${salt}:${input}`, 0x85ebca6b);
  let h4 = fnv1a32(`${h3.toString(16)}:${h1.toString(16)}:${combined}`, 0xc2b2ae35);
  for (let r = 0; r < 6; r++) {
    h1 = Math.imul(h1 ^ (h2 >>> 7) ^ (r + 17), 0x27d4eb2d) >>> 0;
    h2 = Math.imul(h2 ^ (h3 >>> 11) ^ h1, 0x165667b1) >>> 0;
    h3 = Math.imul(h3 ^ (h4 >>> 13) ^ h2, 0x9e3779b1) >>> 0;
    h4 = Math.imul(h4 ^ (h1 >>> 9) ^ h3, 0x85ebca77) >>> 0;
  }
  return (
    h1.toString(16).padStart(8, '0') +
    h2.toString(16).padStart(8, '0') +
    h3.toString(16).padStart(8, '0') +
    h4.toString(16).padStart(8, '0')
  );
}

/**
 * Computes a salted one-way digest for a 4-digit Arcade PIN so plaintext PINs are never persisted.
 * Uses a stable salt so renaming an arcade username never invalidates the user's PIN.
 */
export function hashPin(_nickname: string, pin: string): string {
  return `vca2:${multiRoundDigest(`PIN::${pin.trim()}::VCA`, PIN_SALT)}`;
}

function verifyPinAgainstProfile(profile: SaveData, inputPin: string): boolean {
  const clean = inputPin.trim();
  if (!/^\d{4}$/.test(clean)) return false;
  if (profile.pinHash && profile.pinHash.startsWith('vca2:')) {
    return hashPin(profile.nickname, clean) === profile.pinHash;
  }
  if (profile.pin && /^\d{4}$/.test(profile.pin)) {
    return profile.pin === clean;
  }
  return clean === '0000';
}

function computePayloadSignature(payload: unknown): string {
  const serialized = JSON.stringify(payload);
  return multiRoundDigest(serialized, INTEGRITY_SALT);
}

function wrapSignedEnvelope<T>(payload: T): SignedEnvelope<T> {
  const ts = Date.now();
  return {
    __vcaSigned: true,
    v: 2,
    ts,
    sig: computePayloadSignature(payload),
    payload,
  };
}

function unwrapSignedEnvelope<T>(raw: unknown): {
  ok: boolean;
  data: T | null;
  ts: number;
  tampered: boolean;
  reason?: string;
} {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, data: null, ts: 0, tampered: false };
  }
  const obj = raw as Partial<SignedEnvelope<T>>;
  if (obj.__vcaSigned === true && typeof obj.sig === 'string' && obj.payload !== undefined) {
    const expected = computePayloadSignature(obj.payload);
    if (expected !== obj.sig) {
      return {
        ok: false,
        data: null,
        ts: 0,
        tampered: true,
        reason: 'Save checksum mismatch — external localStorage modification detected & rejected.',
      };
    }
    return { ok: true, data: obj.payload, ts: Number.isFinite(obj.ts) ? Number(obj.ts) : 0, tampered: false };
  }
  // Unwrapped legacy save (v1/v2 before signing or older schema) -> allow non-destructive migration
  return { ok: true, data: raw as T, ts: 0, tampered: false };
}

export function getAntiCheatStatus(): AntiCheatStatus {
  return { ...antiCheatState };
}

export function reportAntiCheatCheck(): void {
  antiCheatState.runtimeChecksPassed += 1;
}

export function reportAntiCheatFlag(reason: string): void {
  antiCheatState.tamperDetected = true;
  antiCheatState.verified = false;
  antiCheatState.tamperReason = reason;
  antiCheatState.flaggedEvents += 1;
}

// =========================================================
// MULTI-TIER PERSISTENCE (PILLOWFORT + LOCALSTORAGE + INDEXEDDB)
// =========================================================
let idbPromise: Promise<IDBDatabase | null> | null = null;
let idbDisabled = false;

function getIdb(): Promise<IDBDatabase | null> {
  if (idbDisabled) return Promise.resolve(null);
  if (idbPromise) return idbPromise;

  idbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const factory = window.indexedDB;
      if (!factory) {
        idbDisabled = true;
        resolve(null);
        return;
      }
      const timer = window.setTimeout(() => resolve(null), 500);
      const req = factory.open(IDB_DB_NAME, 1);
      req.onupgradeneeded = () => {
        try {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE_NAME)) {
            db.createObjectStore(IDB_STORE_NAME);
          }
        } catch {
          // Ignore upgrade errors
        }
      };
      req.onsuccess = () => {
        window.clearTimeout(timer);
        resolve(req.result);
      };
      req.onerror = () => {
        window.clearTimeout(timer);
        idbDisabled = true;
        resolve(null);
      };
      req.onblocked = () => {
        window.clearTimeout(timer);
        resolve(null);
      };
    } catch {
      idbDisabled = true;
      resolve(null);
    }
  });
  return idbPromise;
}

async function readIdbKey(key: string): Promise<unknown> {
  const db = await getIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => resolve(null), 450);
    try {
      const tx = db.transaction(IDB_STORE_NAME, 'readonly');
      const store = tx.objectStore(IDB_STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        window.clearTimeout(timer);
        resolve(req.result ?? null);
      };
      req.onerror = () => {
        window.clearTimeout(timer);
        resolve(null);
      };
    } catch {
      window.clearTimeout(timer);
      resolve(null);
    }
  });
}

async function writeIdbKey(key: string, val: unknown): Promise<void> {
  const db = await getIdb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const timer = window.setTimeout(() => resolve(), 450);
    try {
      const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
      const store = tx.objectStore(IDB_STORE_NAME);
      store.put(val, key);
      tx.oncomplete = () => {
        window.clearTimeout(timer);
        resolve();
      };
      tx.onerror = () => {
        window.clearTimeout(timer);
        resolve();
      };
      tx.onabort = () => {
        window.clearTimeout(timer);
        resolve();
      };
    } catch {
      window.clearTimeout(timer);
      resolve();
    }
  });
}

function readLocalStorageJson(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch {
    // Sandboxed iframe may block localStorage
  }
  const mem = memoryFallback.get(key);
  if (mem) {
    try {
      return JSON.parse(mem);
    } catch {
      return null;
    }
  }
  return null;
}

function writeRawFallback(key: string, data: unknown): void {
  const serialized = JSON.stringify(data);
  memoryFallback.set(key, serialized);
  try {
    window.localStorage.setItem(key, serialized);
  } catch {
    // Ignore SecurityError / QuotaExceededError in sandboxed iframes
  }
}

async function listIdbProfileKeys(): Promise<string[]> {
  const db = await getIdb();
  if (!db) return [];
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => resolve([]), 450);
    try {
      const tx = db.transaction(IDB_STORE_NAME, 'readonly');
      const store = tx.objectStore(IDB_STORE_NAME);
      if (typeof store.getAllKeys === 'function') {
        const req = store.getAllKeys();
        req.onsuccess = () => {
          window.clearTimeout(timer);
          const keys = Array.isArray(req.result) ? req.result : [];
          resolve(
            keys
              .filter((k): k is string => typeof k === 'string' && k.startsWith(PROFILE_KEY_PREFIX)),
          );
        };
        req.onerror = () => {
          window.clearTimeout(timer);
          resolve([]);
        };
      } else {
        const found: string[] = [];
        const req = store.openCursor();
        req.onsuccess = () => {
          const cursor = req.result;
          if (cursor) {
            if (typeof cursor.key === 'string' && cursor.key.startsWith(PROFILE_KEY_PREFIX)) {
              found.push(cursor.key);
            }
            cursor.continue();
          } else {
            window.clearTimeout(timer);
            resolve(found);
          }
        };
        req.onerror = () => {
          window.clearTimeout(timer);
          resolve(found);
        };
      }
    } catch {
      window.clearTimeout(timer);
      resolve([]);
    }
  });
}

function listLocalProfileKeys(): string[] {
  const found: string[] = [];
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(PROFILE_KEY_PREFIX)) found.push(k);
    }
  } catch {
    // Sandboxed iframe
  }
  for (const k of memoryFallback.keys()) {
    if (k.startsWith(PROFILE_KEY_PREFIX) && !found.includes(k)) found.push(k);
  }
  return found;
}

function getHostReadTimeoutMs(): number {
  try {
    return window.parent !== window ? PLATFORM_READ_TIMEOUT_MS : 40;
  } catch {
    return PLATFORM_READ_TIMEOUT_MS;
  }
}

async function readStorageCandidates(key: string, timeoutMs = getHostReadTimeoutMs()): Promise<unknown[]> {
  const out: unknown[] = [];
  const storage = window.pillowfort?.storage;
  const hostPromise = storage
    ? Promise.race([
        storage.get(key, undefined).catch(() => null),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs)),
      ])
    : Promise.resolve(null);

  const ls = readLocalStorageJson(key);
  if (ls !== null && ls !== undefined) out.push(ls);

  const [hostRaw, idbRaw] = await Promise.all([hostPromise, readIdbKey(key)]);
  if (hostRaw !== null && hostRaw !== undefined) out.push(hostRaw);
  if (idbRaw !== null && idbRaw !== undefined) out.push(idbRaw);
  return out;
}

async function writeStorageKey(key: string, val: unknown, writeToCloud = true): Promise<void> {
  const signed = wrapSignedEnvelope(val);
  antiCheatState.lastSavedTs = signed.ts;
  writeRawFallback(key, signed);

  const idbTask = Promise.race([
    writeIdbKey(key, signed),
    new Promise<void>((resolve) => setTimeout(resolve, 350)),
  ]);

  const storage = window.pillowfort?.storage;
  const cloudTask =
    writeToCloud && storage
      ? Promise.race([
          (async () => {
            try {
              const byteLen = JSON.stringify(signed).length;
              if (byteLen <= PLATFORM_KEY_MAX_BYTES) {
                await storage.set(key, signed);
              }
            } catch {
              // Ignore offline/host/quota error
            }
          })(),
          new Promise<void>((resolve) => setTimeout(resolve, 750)),
        ])
      : Promise.resolve();

  await Promise.all([idbTask, cloudTask]);
}

function getProfileStorageKey(nickname: string): string {
  return `${PROFILE_KEY_PREFIX}${sanitizeNickname(nickname).toLowerCase()}`;
}

// =========================================================
// NORMALIZATION, SCHEMA MIGRATION & NON-DESTRUCTIVE MERGING
// =========================================================
function createDefaultBotProfiles(): Record<string, BotProfileRecord> {
  const out: Record<string, BotProfileRecord> = {};
  const now = Date.now();
  BOT_NAMES.forEach((name, idx) => {
    out[name] = {
      name,
      mmr: 920 + ((idx * 137) % 1050),
      wins: 1 + ((idx * 3) % 14),
      matches: 6 + ((idx * 7) % 36),
      totalElims: 12 + ((idx * 19) % 145),
      deaths: 5 + ((idx * 5) % 28),
      favoriteWeapon: WEAPONS[idx % WEAPONS.length].id,
      lastSeenTs: now,
    };
  });
  return out;
}

function normalizeBotProfiles(raw: unknown): Record<string, BotProfileRecord> {
  const defaults = createDefaultBotProfiles();
  if (!raw || typeof raw !== 'object') return defaults;
  const src = raw as Record<string, Partial<BotProfileRecord>>;
  const validWeapons: WeaponId[] = ['rifle', 'shotgun', 'sniper', 'smg', 'pistol'];
  for (const [key, val] of Object.entries(src)) {
    if (!val || typeof val !== 'object') continue;
    const cleanName = sanitizeNickname(val.name || key);
    const base = defaults[cleanName] ?? {
      name: cleanName,
      mmr: 1000,
      wins: 0,
      matches: 0,
      totalElims: 0,
      deaths: 0,
      favoriteWeapon: 'rifle' as WeaponId,
      lastSeenTs: Date.now(),
    };
    defaults[cleanName] = {
      name: cleanName,
      mmr: Number.isFinite(val.mmr) ? Math.max(500, Math.min(4000, Math.floor(val.mmr as number))) : base.mmr,
      wins: Number.isFinite(val.wins) ? Math.max(0, Math.floor(val.wins as number)) : base.wins,
      matches: Number.isFinite(val.matches) ? Math.max(0, Math.floor(val.matches as number)) : base.matches,
      totalElims: Number.isFinite(val.totalElims) ? Math.max(0, Math.floor(val.totalElims as number)) : base.totalElims,
      deaths: Number.isFinite(val.deaths) ? Math.max(0, Math.floor(val.deaths as number)) : base.deaths,
      favoriteWeapon: validWeapons.includes(val.favoriteWeapon as WeaponId)
        ? (val.favoriteWeapon as WeaponId)
        : base.favoriteWeapon,
      lastSeenTs: Number.isFinite(val.lastSeenTs) ? Number(val.lastSeenTs) : base.lastSeenTs,
    };
  }
  return defaults;
}

function normalizeCustomization(raw: unknown): PlayerCustomization {
  if (!raw || typeof raw !== 'object') return structuredClone(DEFAULT_CUSTOMIZATION);
  const c = raw as Partial<PlayerCustomization>;
  const bodyStyle = c.bodyStyle === 'female' ? 'female' : 'male';
  const validOutfits: OutfitType[] = [
    'jacket',
    'dress',
    'ballgown',
    'sundress',
    'cyber_kimono',
    'tactical_dress',
    'crop_jacket',
    'neon_hoodie',
    'cyber_suit',
    'shirt',
    'hoodie',
    'armor',
    'trench_coat',
    'samurai_vest',
    'tactical_ops',
    'cyber_ninja',
  ];
  const outfitType: OutfitType = validOutfits.includes(c.outfitType as OutfitType)
    ? (c.outfitType as OutfitType)
    : 'jacket';

  const validPants: PantsType[] = ['tactical', 'cargo', 'shorts', 'skirt', 'cyber_leggings'];
  const pantsType: PantsType = validPants.includes(c.pantsType as PantsType)
    ? (c.pantsType as PantsType)
    : 'tactical';

  const validShoes: ShoeType[] = ['sneakers', 'combat_boots', 'hover_boots', 'cyber_greaves', 'high_tops'];
  const shoeType: ShoeType = validShoes.includes(c.shoeType as ShoeType)
    ? (c.shoeType as ShoeType)
    : DEFAULT_CUSTOMIZATION.shoeType;

  const validHair: HairHelmetId[] = [
    'helmet',
    'spiky_hair',
    'ponytail',
    'bob_cut',
    'mohawk',
    'mech_helm',
    'tactical_beret',
    'cyber_visor_hair',
  ];
  const hairHelmet: HairHelmetId = validHair.includes(c.hairHelmet as HairHelmetId)
    ? (c.hairHelmet as HairHelmetId)
    : 'helmet';

  const validAcc: AccessoryId[] = [
    'none',
    'visor',
    'cap',
    'horns',
    'crown',
    'tiara',
    'cat_ears',
    'fox_ears',
    'headset',
    'tech_goggles',
    'wings',
    'angel_wings',
    'aura_halo',
    'flame_halo',
    'ribbon_bow',
    'vortex_crest',
    'scarf',
    'backpack',
    'katana_back',
  ];
  const accessory: AccessoryId = validAcc.includes(c.accessory as AccessoryId)
    ? (c.accessory as AccessoryId)
    : 'none';

  return {
    bodyStyle,
    outfitType,
    pantsType,
    shoeType,
    shoeColor: Number.isFinite(c.shoeColor) ? (c.shoeColor as number) : DEFAULT_CUSTOMIZATION.shoeColor,
    hairHelmet,
    hairColor: Number.isFinite(c.hairColor) ? (c.hairColor as number) : DEFAULT_CUSTOMIZATION.hairColor,
    topColor: Number.isFinite(c.topColor) ? (c.topColor as number) : DEFAULT_CUSTOMIZATION.topColor,
    bottomColor: Number.isFinite(c.bottomColor) ? (c.bottomColor as number) : DEFAULT_CUSTOMIZATION.bottomColor,
    accentColor: Number.isFinite(c.accentColor) ? (c.accentColor as number) : DEFAULT_CUSTOMIZATION.accentColor,
    skinTone: Number.isFinite(c.skinTone) ? (c.skinTone as number) : DEFAULT_CUSTOMIZATION.skinTone,
    accessory,
  };
}

function normalizeSettings(raw: unknown): PlayerSettings {
  if (!raw || typeof raw !== 'object') return structuredClone(DEFAULT_SETTINGS);
  const s = raw as Partial<PlayerSettings>;
  const validStyles: CrosshairStyle[] = ['cross', 'dot', 'circle', 'chevron'];
  const validMobile: MobileControlsMode[] = ['auto', 'on', 'off'];
  const validGraphics: GraphicsQuality[] = ['low', 'medium', 'high'];
  const validCb = ['none', 'protanopia', 'deuteranopia', 'tritanopia'];
  return {
    aimSensitivity: Number.isFinite(s.aimSensitivity)
      ? Math.max(0.2, Math.min(2.5, Number(s.aimSensitivity)))
      : DEFAULT_SETTINGS.aimSensitivity,
    crosshairStyle: validStyles.includes(s.crosshairStyle as CrosshairStyle)
      ? (s.crosshairStyle as CrosshairStyle)
      : DEFAULT_SETTINGS.crosshairStyle,
    crosshairColor:
      typeof s.crosshairColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(s.crosshairColor)
        ? s.crosshairColor
        : DEFAULT_SETTINGS.crosshairColor,
    crosshairSize: Number.isFinite(s.crosshairSize)
      ? Math.max(0.6, Math.min(1.8, Number(s.crosshairSize)))
      : DEFAULT_SETTINGS.crosshairSize,
    mobileControls: validMobile.includes(s.mobileControls as MobileControlsMode)
      ? (s.mobileControls as MobileControlsMode)
      : DEFAULT_SETTINGS.mobileControls,
    graphicsQuality: validGraphics.includes(s.graphicsQuality as GraphicsQuality)
      ? (s.graphicsQuality as GraphicsQuality)
      : DEFAULT_SETTINGS.graphicsQuality,
    screenShake: s.screenShake !== false,
    showFpsPing: s.showFpsPing !== false,
    mobileAimAssist: s.mobileAimAssist !== false,
    colorblindMode: validCb.includes(s.colorblindMode as string)
      ? (s.colorblindMode as PlayerSettings['colorblindMode'])
      : 'none',
  };
}

function normalizeFriends(raw: unknown): FriendRecord[] {
  if (!Array.isArray(raw)) return structuredClone(DEFAULT_FRIENDS);
  const out: FriendRecord[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const f = item as Partial<FriendRecord>;
    if (typeof f.nickname !== 'string' || typeof f.tag !== 'string') continue;
    out.push({
      tag: f.tag,
      nickname: sanitizeNickname(f.nickname),
      status: f.status === 'In Lobby' || f.status === 'In Match' ? f.status : 'Online',
      mmr: Number.isFinite(f.mmr) ? Math.max(500, Math.floor(f.mmr as number)) : 1100,
      totalElims: Number.isFinite(f.totalElims) ? Math.max(0, Math.floor(f.totalElims as number)) : 25,
    });
  }
  return out;
}

function normalizeMailbox(raw: unknown): MailMessage[] {
  if (!Array.isArray(raw)) return structuredClone(DEFAULT_SAVE.mailbox);
  const out: MailMessage[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const m = item as Partial<MailMessage>;
    if (typeof m.id !== 'string' || typeof m.title !== 'string') continue;
    out.push({
      id: m.id,
      ts: Number.isFinite(m.ts) ? Number(m.ts) : Date.now(),
      from: typeof m.from === 'string' ? m.from : 'VORTEX HQ',
      fromTag: typeof m.fromTag === 'string' ? m.fromTag : undefined,
      type: m.type === 'clan_invite' || m.type === 'friend_request' || m.type === 'system' ? m.type : 'gift',
      title: m.title,
      body: typeof m.body === 'string' ? m.body : '',
      gift: m.gift && typeof m.gift === 'object' ? { ...m.gift } : undefined,
      clanId: typeof m.clanId === 'string' ? m.clanId : undefined,
      clanName: typeof m.clanName === 'string' ? m.clanName : undefined,
      clanTag: typeof m.clanTag === 'string' ? m.clanTag : undefined,
      clanColor: Number.isFinite(m.clanColor) ? Number(m.clanColor) : undefined,
      read: Boolean(m.read),
      claimed: Boolean(m.claimed),
    });
  }
  return out.slice(0, 40);
}

export function normalizeSave(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') {
    const fresh = structuredClone(DEFAULT_SAVE);
    fresh.schemaVersion = CURRENT_SCHEMA_VERSION;
    fresh.recoveryCode = generateRecoveryCode();
    fresh.pinHash = hashPin(fresh.nickname, '0000');
    fresh.pin = '';
    return fresh;
  }
  const obj = raw as Partial<SaveData>;

  // Filter valid strings non-destructively and ALWAYS union starter defaults so updates never erase unlocks
  const mergeStrArr = (val: unknown, defaults: string[], includeDefaults = true): string[] => {
    const valid = Array.isArray(val) ? val.filter((v): v is string => typeof v === 'string' && v.length > 0) : [];
    return includeDefaults ? [...new Set([...defaults, ...valid])] : [...new Set(valid)];
  };

  const unlockedSkins = mergeStrArr(obj.unlockedSkins, DEFAULT_SAVE.unlockedSkins);
  const unlockedWeaponSkins = mergeStrArr(obj.unlockedWeaponSkins, DEFAULT_SAVE.unlockedWeaponSkins);
  const unlockedTrails = mergeStrArr(obj.unlockedTrails, DEFAULT_SAVE.unlockedTrails);
  const unlockedPets = mergeStrArr(obj.unlockedPets, DEFAULT_SAVE.unlockedPets);
  const unlockedPetSkins = mergeStrArr(obj.unlockedPetSkins, DEFAULT_SAVE.unlockedPetSkins);
  const unlockedAccessories = mergeStrArr(
    obj.unlockedAccessories,
    DEFAULT_SAVE.unlockedAccessories,
  ) as AccessoryId[];
  const validOutfitSet = new Set<OutfitType>(OUTFIT_SHOP.map((o) => o.id));
  const unlockedOutfits = mergeStrArr(
    obj.unlockedOutfits,
    Array.isArray(obj.unlockedOutfits)
      ? ['jacket']
      : (DEFAULT_SAVE.unlockedOutfits ?? ['jacket', 'dress', 'sundress', 'shirt', 'hoodie']),
  ).filter((o): o is OutfitType => validOutfitSet.has(o as OutfitType));

  const validAbilityIds = new Set<AbilityId>(ABILITIES.map((a) => a.id));
  const rawUnlockedAb = Array.isArray(obj.unlockedAbilities)
    ? obj.unlockedAbilities.filter((a): a is AbilityId => validAbilityIds.has(a as AbilityId))
    : [];
  const unlockedAbilities: AbilityId[] = [
    ...new Set<AbilityId>(['dash', 'gravity', 'pulse', 'shield', 'beam', ...rawUnlockedAb]),
  ];

  const rawEquippedAb = Array.isArray(obj.equippedAbilities)
    ? obj.equippedAbilities.filter((a): a is AbilityId => unlockedAbilities.includes(a as AbilityId))
    : [];
  const equippedAbilities: AbilityId[] = [];
  for (const ab of rawEquippedAb) {
    if (!equippedAbilities.includes(ab) && equippedAbilities.length < 5) equippedAbilities.push(ab);
  }
  for (const fallbackAb of DEFAULT_SAVE.equippedAbilities) {
    if (equippedAbilities.length >= 5) break;
    if (!equippedAbilities.includes(fallbackAb)) equippedAbilities.push(fallbackAb);
  }

  const abilityLevels: Record<string, number> = {};
  if (obj.abilityLevels && typeof obj.abilityLevels === 'object') {
    for (const [k, v] of Object.entries(obj.abilityLevels)) {
      if (validAbilityIds.has(k as AbilityId) && Number.isFinite(v)) {
        abilityLevels[k] = Math.max(1, Math.min(5, Math.floor(v as number)));
      }
    }
  }
  for (const ab of unlockedAbilities) {
    if (!abilityLevels[ab]) abilityLevels[ab] = 1;
  }

  const nickname = typeof obj.nickname === 'string' ? sanitizeNickname(obj.nickname) : DEFAULT_SAVE.nickname;
  const arcadeTag =
    typeof obj.arcadeTag === 'string' && obj.arcadeTag.includes('#')
      ? obj.arcadeTag
      : makeArcadeTag(nickname);

  let pinHash = typeof obj.pinHash === 'string' && obj.pinHash.startsWith('vca2:') ? obj.pinHash : '';
  if (!pinHash) {
    const legacyPin = typeof obj.pin === 'string' && /^\d{4}$/.test(obj.pin) ? obj.pin : '0000';
    pinHash = hashPin(nickname, legacyPin);
  }

  const recoveryCode =
    typeof obj.recoveryCode === 'string' && obj.recoveryCode.trim().length >= 8
      ? obj.recoveryCode.trim().toUpperCase()
      : generateRecoveryCode();

  const now = Date.now();
  const usernameChangeTimestamps = Array.isArray(obj.usernameChangeTimestamps)
    ? obj.usernameChangeTimestamps.filter((ts) => Number.isFinite(ts) && now - ts < SEVEN_DAYS_MS)
    : [];

  const validMaps: MapId[] = ['cyber', 'magma', 'frost', 'skyline', 'void', 'colosseum', 'sanctum', 'verdant', 'dune', 'glacier'];
  const selectedMap: MapId = validMaps.includes(obj.selectedMap as MapId) ? (obj.selectedMap as MapId) : 'cyber';

  const today = getTodayDateKey();
  let dailyBountiesDate = typeof obj.dailyBountiesDate === 'string' ? obj.dailyBountiesDate : today;
  let dailyBounties: DailyBounty[];
  if (dailyBountiesDate !== today || !Array.isArray(obj.dailyBounties) || obj.dailyBounties.length === 0) {
    dailyBountiesDate = today;
    dailyBounties = generateDailyBounties(today);
  } else {
    dailyBounties = obj.dailyBounties.map((b) => ({
      id: String(b.id || 'b_elims_5'),
      type: b.type || 'elims',
      title: String(b.title || 'Bounty'),
      desc: String(b.desc || 'Complete objective'),
      target: Number.isFinite(b.target) ? Math.max(1, Math.floor(b.target)) : 1,
      progress: Number.isFinite(b.progress) ? Math.max(0, Math.floor(b.progress)) : 0,
      rewardCoins: Number.isFinite(b.rewardCoins) ? Math.max(10, Math.floor(b.rewardCoins)) : 100,
      rewardRp: Number.isFinite(b.rewardRp) ? Math.max(5, Math.floor(b.rewardRp)) : 15,
      claimed: Boolean(b.claimed),
    }));
  }

  const petStars: Record<string, number> = {};
  if (obj.petStars && typeof obj.petStars === 'object') {
    for (const [k, v] of Object.entries(obj.petStars)) {
      if (Number.isFinite(v)) petStars[k] = Math.max(1, Math.min(10, Math.floor(v as number)));
    }
  }
  const petCopies: Record<string, number> = {};
  if (obj.petCopies && typeof obj.petCopies === 'object') {
    for (const [k, v] of Object.entries(obj.petCopies)) {
      if (Number.isFinite(v)) petCopies[k] = Math.max(1, Math.min(999, Math.floor(v as number)));
    }
  }
  const petVariants: Record<string, PetVariant> = {};
  if (obj.petVariants && typeof obj.petVariants === 'object') {
    for (const [k, v] of Object.entries(obj.petVariants)) {
      if (v === 'Golden' || v === 'Diamond' || v === 'Normal') {
        petVariants[k] = v;
      }
    }
  }
  for (const pid of unlockedPets) {
    if (!petStars[pid]) petStars[pid] = 1;
    if (!petCopies[pid]) petCopies[pid] = Math.max(1, petStars[pid]);
    if (!petVariants[pid]) petVariants[pid] = 'Normal';
  }

  const validContinents = new Set<ContinentId>(CONTINENTS.map((c) => c.id));
  const countryDef = getServerCountryById(typeof obj.selectedCountry === 'string' ? obj.selectedCountry : 'us');
  const selectedCountry = countryDef.id;
  const selectedContinent: ContinentId = validContinents.has(obj.selectedContinent as ContinentId)
    ? (obj.selectedContinent as ContinentId)
    : countryDef.continent;

  const normalizeQuests = (rawQ: unknown): ClanQuest[] => {
    if (!Array.isArray(rawQ) || rawQ.length === 0) return structuredClone(DEFAULT_CLAN_QUESTS);
    return rawQ.map((item, idx) => {
      const q = (item && typeof item === 'object' ? item : {}) as Partial<ClanQuest>;
      const def = DEFAULT_CLAN_QUESTS[idx % DEFAULT_CLAN_QUESTS.length];
      return {
        id: typeof q.id === 'string' ? q.id : def.id,
        title: typeof q.title === 'string' ? q.title : def.title,
        target: Number.isFinite(q.target) ? Math.max(1, Math.floor(q.target as number)) : def.target,
        progress: Number.isFinite(q.progress) ? Math.max(0, Math.floor(q.progress as number)) : 0,
        rewardCoins: Number.isFinite(q.rewardCoins) ? Math.max(10, Math.floor(q.rewardCoins as number)) : def.rewardCoins,
        rewardClanXp: Number.isFinite(q.rewardClanXp) ? Math.max(10, Math.floor(q.rewardClanXp as number)) : def.rewardClanXp,
        claimed: Boolean(q.claimed),
      };
    });
  };

  let customClan: ClanRecord | null = null;
  if (obj.customClan && typeof obj.customClan === 'object') {
    const cc = obj.customClan as Partial<ClanRecord>;
    if (typeof cc.id === 'string' && typeof cc.tag === 'string' && typeof cc.name === 'string') {
      customClan = {
        id: cc.id,
        tag: cc.tag.slice(0, 5).toUpperCase(),
        name: cc.name.slice(0, 22),
        color: Number.isFinite(cc.color) ? (cc.color as number) : 0x24e5ff,
        xp: Number.isFinite(cc.xp) ? Math.max(0, Math.floor(cc.xp as number)) : 0,
        wins: Number.isFinite(cc.wins) ? Math.max(0, Math.floor(cc.wins as number)) : 0,
        members: Number.isFinite(cc.members) ? Math.max(1, Math.floor(cc.members as number)) : 1,
      };
    }
  }

  const clanXpOverrides: Record<string, number> = {};
  if (obj.clanXpOverrides && typeof obj.clanXpOverrides === 'object') {
    for (const [k, v] of Object.entries(obj.clanXpOverrides)) {
      if (Number.isFinite(v)) clanXpOverrides[k] = Math.max(0, Math.floor(v as number));
    }
  }

  const clanUpgrades: Record<ClanUpgradeId, number> = { ...DEFAULT_CLAN_UPGRADES };
  if (obj.clanUpgrades && typeof obj.clanUpgrades === 'object') {
    for (const k of Object.keys(DEFAULT_CLAN_UPGRADES) as ClanUpgradeId[]) {
      const val = (obj.clanUpgrades as Partial<Record<ClanUpgradeId, number>>)[k];
      if (Number.isFinite(val)) clanUpgrades[k] = Math.max(0, Math.min(5, Math.floor(val as number)));
    }
  }

  const unlockedBadges = mergeStrArr(obj.unlockedBadges, DEFAULT_SAVE.unlockedBadges);
  if (!unlockedBadges.includes('badge_contender')) unlockedBadges.unshift('badge_contender');

  const rawEquippedBadges = mergeStrArr(obj.equippedBadges, DEFAULT_SAVE.equippedBadges, false).filter((id) =>
    unlockedBadges.includes(id),
  );
  const equippedBadges = (rawEquippedBadges.length > 0 ? rawEquippedBadges : ['badge_contender']).slice(0, 3);
  const claimedAchievements = mergeStrArr(obj.claimedAchievements, [], false);

  const rawAch = (obj.achievementStats && typeof obj.achievementStats === 'object' ? obj.achievementStats : {}) as Partial<SaveData['achievementStats']>;
  const mapsPlayed = Array.isArray(rawAch.mapsPlayed)
    ? [...new Set(rawAch.mapsPlayed.filter((m): m is MapId => validMaps.includes(m as MapId)))]
    : [];
  const achievementStats: SaveData['achievementStats'] = {
    maxCombo: Number.isFinite(rawAch.maxCombo) ? Math.max(0, Math.floor(rawAch.maxCombo as number)) : 0,
    barriersShattered: Number.isFinite(rawAch.barriersShattered) ? Math.max(0, Math.floor(rawAch.barriersShattered as number)) : 0,
    supplyDropsOpened: Number.isFinite(rawAch.supplyDropsOpened) ? Math.max(0, Math.floor(rawAch.supplyDropsOpened as number)) : 0,
    bountiesClaimed: Number.isFinite(rawAch.bountiesClaimed) ? Math.max(0, Math.floor(rawAch.bountiesClaimed as number)) : 0,
    maxSurvivalSec: Number.isFinite(rawAch.maxSurvivalSec) ? Math.max(0, Math.floor(rawAch.maxSurvivalSec as number)) : 0,
    mapsPlayed,
    clanQuestsClaimed: Number.isFinite(rawAch.clanQuestsClaimed) ? Math.max(0, Math.floor(rawAch.clanQuestsClaimed as number)) : 0,
  };

  const claimedBattlePassTiers = Array.isArray(obj.claimedBattlePassTiers)
    ? [...new Set(obj.claimedBattlePassTiers.filter((t) => Number.isFinite(t) && t >= 1 && t <= 16).map((t) => Math.floor(t)))]
    : [];

  const xpVal = Number.isFinite(obj.xp) ? Math.max(0, Math.floor(obj.xp as number)) : 0;
  const lvlInfo = getPlayerLevelInfo(xpVal);

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    nickname,
    arcadeTag,
    pin: '',
    pinHash,
    recoveryCode,
    usernameChangeTimestamps,
    coins: Number.isFinite(obj.coins) ? Math.max(0, Math.floor(obj.coins as number)) : DEFAULT_SAVE.coins,
    gems: Number.isFinite(obj.gems) ? Math.max(0, Math.floor(obj.gems as number)) : DEFAULT_SAVE.gems,
    spinTickets: Number.isFinite(obj.spinTickets) ? Math.max(0, Math.floor(obj.spinTickets as number)) : DEFAULT_SAVE.spinTickets,
    armorTier: Number.isFinite(obj.armorTier) ? Math.max(0, Math.min(5, Math.floor(obj.armorTier as number))) : 0,
    plateTier: Number.isFinite(obj.plateTier) ? Math.max(0, Math.min(4, Math.floor(obj.plateTier as number))) : 0,
    xp: xpVal,
    level: Math.max(lvlInfo.level, Number.isFinite(obj.level) ? Math.floor(obj.level as number) : 1),
    mmr: Number.isFinite(obj.mmr) ? Math.max(0, Math.floor(obj.mmr as number)) : DEFAULT_SAVE.mmr,
    wins: Number.isFinite(obj.wins) ? Math.max(0, Math.floor(obj.wins as number)) : DEFAULT_SAVE.wins,
    matches: Number.isFinite(obj.matches) ? Math.max(0, Math.floor(obj.matches as number)) : DEFAULT_SAVE.matches,
    totalElims: Number.isFinite(obj.totalElims) ? Math.max(0, Math.floor(obj.totalElims as number)) : DEFAULT_SAVE.totalElims,
    eggsOpened: Number.isFinite(obj.eggsOpened) ? Math.max(0, Math.floor(obj.eggsOpened as number)) : 0,
    abilityRollsOpened: Number.isFinite(obj.abilityRollsOpened) ? Math.max(0, Math.floor(obj.abilityRollsOpened as number)) : 0,
    abilityRollTokens: Number.isFinite(obj.abilityRollTokens)
      ? Math.max(0, Math.floor(obj.abilityRollTokens as number))
      : DEFAULT_SAVE.abilityRollTokens,
    muted: Boolean(obj.muted),
    selectedMap,
    selectedContinent,
    selectedCountry,
    settings: normalizeSettings(obj.settings),
    dailyBountiesDate,
    dailyBounties,
    unlockedSkins,
    equippedSkin: typeof obj.equippedSkin === 'string' && unlockedSkins.includes(obj.equippedSkin)
      ? obj.equippedSkin
      : DEFAULT_SAVE.equippedSkin,
    unlockedOutfits,
    unlockedWeapons: (() => {
      const validIds = new Set(WEAPONS.map((w) => w.id));
      return [
        ...new Set<WeaponId>([
          'rifle',
          ...(Array.isArray(obj.unlockedWeapons)
            ? obj.unlockedWeapons.filter((w): w is WeaponId => typeof w === 'string' && validIds.has(w))
            : []),
        ]),
      ];
    })(),
    equippedWeapon: (() => {
      const validIds = new Set(WEAPONS.map((w) => w.id));
      const ownedSet = new Set<WeaponId>([
        'rifle',
        ...(Array.isArray(obj.unlockedWeapons)
          ? obj.unlockedWeapons.filter((w): w is WeaponId => typeof w === 'string' && validIds.has(w))
          : []),
      ]);
      return typeof obj.equippedWeapon === 'string' && ownedSet.has(obj.equippedWeapon)
        ? obj.equippedWeapon
        : 'rifle';
    })(),
    unlockedMeleeWeapons: [
      ...new Set<string>([
        'tactical_knife',
        ...(Array.isArray(obj.unlockedMeleeWeapons)
          ? obj.unlockedMeleeWeapons.filter((m): m is string => typeof m === 'string' && m.length > 0)
          : []),
      ]),
    ],
    equippedMeleeWeapon:
      typeof obj.equippedMeleeWeapon === 'string' && obj.equippedMeleeWeapon.length > 0
        ? obj.equippedMeleeWeapon
        : 'tactical_knife',
    unlockedMeleeSkins: [
      ...new Set<string>([
        'steel_edge',
        ...(Array.isArray(obj.unlockedMeleeSkins)
          ? obj.unlockedMeleeSkins.filter((m): m is string => typeof m === 'string' && m.length > 0)
          : []),
      ]),
    ],
    equippedMeleeSkin:
      typeof obj.equippedMeleeSkin === 'string' && obj.equippedMeleeSkin.length > 0
        ? obj.equippedMeleeSkin
        : 'steel_edge',
    unlockedWeaponSkins,
    equippedWeaponSkin: typeof obj.equippedWeaponSkin === 'string' && unlockedWeaponSkins.includes(obj.equippedWeaponSkin)
      ? obj.equippedWeaponSkin
      : DEFAULT_SAVE.equippedWeaponSkin,
    unlockedTrails,
    equippedTrail: typeof obj.equippedTrail === 'string' && unlockedTrails.includes(obj.equippedTrail)
      ? obj.equippedTrail
      : DEFAULT_SAVE.equippedTrail,
    unlockedPets,
    equippedPet: typeof obj.equippedPet === 'string' && unlockedPets.includes(obj.equippedPet)
      ? obj.equippedPet
      : DEFAULT_SAVE.equippedPet,
    unlockedPetSkins,
    equippedPetSkin: typeof obj.equippedPetSkin === 'string' && unlockedPetSkins.includes(obj.equippedPetSkin)
      ? obj.equippedPetSkin
      : DEFAULT_SAVE.equippedPetSkin,
    petStars,
    petCopies,
    petVariants,
    unlockedAbilities,
    equippedAbilities,
    abilityLevels,
    unlockedAccessories,
    customization: (() => {
      const nc = normalizeCustomization(obj.customization);
      if (!unlockedOutfits.includes(nc.outfitType)) {
        nc.outfitType = unlockedOutfits[0] ?? 'jacket';
      }
      if (!unlockedAccessories.includes(nc.accessory)) {
        nc.accessory = 'none';
      }
      return nc;
    })(),
    friends: normalizeFriends(obj.friends),
    mailbox: normalizeMailbox(obj.mailbox),
    clanId: typeof obj.clanId === 'string' ? obj.clanId : null,
    customClan,
    clanXpOverrides,
    clanQuests: normalizeQuests(obj.clanQuests),
    clanUpgrades,
    claimedTop5Reward: Boolean(obj.claimedTop5Reward),
    unlockedBadges,
    equippedBadges,
    claimedAchievements,
    achievementStats,
    seasonXp: Number.isFinite(obj.seasonXp) ? Math.max(0, Math.floor(obj.seasonXp as number)) : 0,
    claimedBattlePassTiers,
    adminKills: Number.isFinite(obj.adminKills) ? Math.max(0, Math.floor(obj.adminKills as number)) : 0,
    dailyStreak: Number.isFinite(obj.dailyStreak) ? Math.max(1, Math.floor(obj.dailyStreak as number)) : 1,
    lastLoginDate: typeof obj.lastLoginDate === 'string' && obj.lastLoginDate.length >= 8 ? obj.lastLoginDate : today,
    dailyClaimedDate: typeof obj.dailyClaimedDate === 'string' ? obj.dailyClaimedDate : '',
    careerStats: {
      totalDamage: Number.isFinite(obj.careerStats?.totalDamage) ? Math.max(0, Math.floor(obj.careerStats!.totalDamage)) : 0,
      totalHeadshots: Number.isFinite(obj.careerStats?.totalHeadshots) ? Math.max(0, Math.floor(obj.careerStats!.totalHeadshots)) : 0,
      totalShotsFired: Number.isFinite(obj.careerStats?.totalShotsFired) ? Math.max(0, Math.floor(obj.careerStats!.totalShotsFired)) : 0,
      totalShotsHit: Number.isFinite(obj.careerStats?.totalShotsHit) ? Math.max(0, Math.floor(obj.careerStats!.totalShotsHit)) : 0,
      totalDistanceM: Number.isFinite(obj.careerStats?.totalDistanceM) ? Math.max(0, Math.floor(obj.careerStats!.totalDistanceM)) : 0,
      totalAbilitiesUsed: Number.isFinite(obj.careerStats?.totalAbilitiesUsed) ? Math.max(0, Math.floor(obj.careerStats!.totalAbilitiesUsed)) : 0,
      bestKillStreak: Number.isFinite(obj.careerStats?.bestKillStreak) ? Math.max(0, Math.floor(obj.careerStats!.bestKillStreak)) : 0,
      totalPlatesUsed: Number.isFinite(obj.careerStats?.totalPlatesUsed) ? Math.max(0, Math.floor(obj.careerStats!.totalPlatesUsed)) : 0,
      totalAssists: Number.isFinite(obj.careerStats?.totalAssists) ? Math.max(0, Math.floor(obj.careerStats!.totalAssists)) : 0,
    },
    weaponMastery: {
      rifle: {
        xp: Number.isFinite(obj.weaponMastery?.rifle?.xp) ? Math.max(0, Math.floor(obj.weaponMastery!.rifle.xp)) : 0,
        level: Number.isFinite(obj.weaponMastery?.rifle?.level) ? Math.max(1, Math.min(10, Math.floor(obj.weaponMastery!.rifle.level))) : 1,
        elims: Number.isFinite(obj.weaponMastery?.rifle?.elims) ? Math.max(0, Math.floor(obj.weaponMastery!.rifle.elims)) : 0,
      },
      shotgun: {
        xp: Number.isFinite(obj.weaponMastery?.shotgun?.xp) ? Math.max(0, Math.floor(obj.weaponMastery!.shotgun.xp)) : 0,
        level: Number.isFinite(obj.weaponMastery?.shotgun?.level) ? Math.max(1, Math.min(10, Math.floor(obj.weaponMastery!.shotgun.level))) : 1,
        elims: Number.isFinite(obj.weaponMastery?.shotgun?.elims) ? Math.max(0, Math.floor(obj.weaponMastery!.shotgun.elims)) : 0,
      },
      sniper: {
        xp: Number.isFinite(obj.weaponMastery?.sniper?.xp) ? Math.max(0, Math.floor(obj.weaponMastery!.sniper.xp)) : 0,
        level: Number.isFinite(obj.weaponMastery?.sniper?.level) ? Math.max(1, Math.min(10, Math.floor(obj.weaponMastery!.sniper.level))) : 1,
        elims: Number.isFinite(obj.weaponMastery?.sniper?.elims) ? Math.max(0, Math.floor(obj.weaponMastery!.sniper.elims)) : 0,
      },
      smg: {
        xp: Number.isFinite(obj.weaponMastery?.smg?.xp) ? Math.max(0, Math.floor(obj.weaponMastery!.smg.xp)) : 0,
        level: Number.isFinite(obj.weaponMastery?.smg?.level) ? Math.max(1, Math.min(10, Math.floor(obj.weaponMastery!.smg.level))) : 1,
        elims: Number.isFinite(obj.weaponMastery?.smg?.elims) ? Math.max(0, Math.floor(obj.weaponMastery!.smg.elims)) : 0,
      },
      pistol: {
        xp: Number.isFinite(obj.weaponMastery?.pistol?.xp) ? Math.max(0, Math.floor(obj.weaponMastery!.pistol.xp)) : 0,
        level: Number.isFinite(obj.weaponMastery?.pistol?.level) ? Math.max(1, Math.min(10, Math.floor(obj.weaponMastery!.pistol.level))) : 1,
        elims: Number.isFinite(obj.weaponMastery?.pistol?.elims) ? Math.max(0, Math.floor(obj.weaponMastery!.pistol.elims)) : 0,
      },
    },
    equippedTitle: typeof obj.equippedTitle === 'string' && PLAYER_TITLES.some((t) => t.id === obj.equippedTitle)
      ? obj.equippedTitle
      : 'vortex_rookie',
    unlockedTitles: mergeStrArr(obj.unlockedTitles, ['vortex_rookie']),
    matchHistory: Array.isArray(obj.matchHistory) ? obj.matchHistory.slice(0, 15) : [],
    loadoutPresets: Array.isArray(obj.loadoutPresets)
      ? [obj.loadoutPresets[0] ?? null, obj.loadoutPresets[1] ?? null, obj.loadoutPresets[2] ?? null]
      : [null, null, null],
    unlockedEnchantments: (() => {
      const validEnch = new Set<string>(ENCHANTMENTS.map((e) => e.id));
      const rawE = Array.isArray(obj.unlockedEnchantments)
        ? obj.unlockedEnchantments.filter((id): id is string => typeof id === 'string' && validEnch.has(id))
        : [];
      return [...new Set(['none', ...rawE])];
    })(),
    equippedWeaponEnchant: (() => {
      const validEnch = new Set<string>(ENCHANTMENTS.filter((e) => e.slot === 'weapon').map((e) => e.id));
      const unlocked = Array.isArray(obj.unlockedEnchantments) ? obj.unlockedEnchantments : [];
      if (
        typeof obj.equippedWeaponEnchant === 'string' &&
        validEnch.has(obj.equippedWeaponEnchant) &&
        (obj.equippedWeaponEnchant === 'none' || unlocked.includes(obj.equippedWeaponEnchant))
      ) {
        return obj.equippedWeaponEnchant as WeaponEnchantmentId;
      }
      return 'none' as WeaponEnchantmentId;
    })(),
    equippedArmorEnchant: (() => {
      const validArmorEnch = new Set<string>(ENCHANTMENTS.filter((e) => e.slot === 'armor').map((e) => e.id));
      const unlocked = Array.isArray(obj.unlockedEnchantments) ? obj.unlockedEnchantments : [];
      if (
        typeof obj.equippedArmorEnchant === 'string' &&
        validArmorEnch.has(obj.equippedArmorEnchant) &&
        (obj.equippedArmorEnchant === 'none' || unlocked.includes(obj.equippedArmorEnchant))
      ) {
        return obj.equippedArmorEnchant as ArmorEnchantmentId;
      }
      return 'none' as ArmorEnchantmentId;
    })(),
    unlockedSpells: (() => {
      const validSp = new Set<SpellId>(SPELLS.map((sp) => sp.id));
      const rawSp = Array.isArray(obj.unlockedSpells)
        ? obj.unlockedSpells.filter((sp): sp is SpellId => validSp.has(sp as SpellId))
        : [];
      return [...new Set<SpellId>(['arcane_bolt', ...rawSp])];
    })(),
    tournamentWins: Number.isFinite(obj.tournamentWins) ? Math.max(0, Math.floor(obj.tournamentWins as number)) : 0,
    lastSpinDate: typeof obj.lastSpinDate === 'string' ? obj.lastSpinDate : '',
    evoCores: Number.isFinite(obj.evoCores) ? Math.max(0, Math.floor(obj.evoCores as number)) : 0,
    evoGunLevels: (() => {
      const out: Record<string, number> = {};
      if (obj.evoGunLevels && typeof obj.evoGunLevels === 'object') {
        for (const [k, v] of Object.entries(obj.evoGunLevels as Record<string, unknown>)) {
          if (typeof v === 'number' && Number.isFinite(v)) {
            out[k] = Math.max(1, Math.min(7, Math.floor(v)));
          }
        }
      }
      return out;
    })(),
    evoSkinLevels: (() => {
      const out: Record<string, number> = {};
      if (obj.evoSkinLevels && typeof obj.evoSkinLevels === 'object') {
        for (const [k, v] of Object.entries(obj.evoSkinLevels as Record<string, unknown>)) {
          if (typeof v === 'number' && Number.isFinite(v)) {
            out[k] = Math.max(1, Math.min(7, Math.floor(v)));
          }
        }
      }
      return out;
    })(),
    unlockedCharms: mergeStrArr(obj.unlockedCharms, ['none']),
    equippedCharm:
      typeof obj.equippedCharm === 'string' &&
      mergeStrArr(obj.unlockedCharms, ['none']).includes(obj.equippedCharm)
        ? obj.equippedCharm
        : 'none',
    bestTowerFloor: Number.isFinite(obj.bestTowerFloor) ? Math.max(0, Math.floor(obj.bestTowerFloor as number)) : 0,
    tutorialCompleted: Boolean(obj.tutorialCompleted),
    adminRevision: Number.isFinite(obj.adminRevision) ? Math.max(0, Math.floor(obj.adminRevision as number)) : 0,
  };
}

function scoreSaveProgression(s: SaveData): number {
  const unlockCount =
    s.unlockedWeapons.length +
    s.unlockedSkins.length +
    s.unlockedWeaponSkins.length +
    s.unlockedTrails.length +
    s.unlockedPets.length +
    (s.unlockedPetSkins?.length ?? 1) +
    s.unlockedAccessories.length +
    (s.unlockedOutfits?.length ?? 5) +
    s.unlockedAbilities.length +
    s.unlockedBadges.length +
    (s.unlockedEnchantments?.length ?? 1) +
    (s.unlockedSpells?.length ?? 1) +
    (s.unlockedCharms?.length ?? 1);
  const namedBonus = s.nickname !== DEFAULT_SAVE.nickname && !s.nickname.startsWith('GUEST_') ? 500 : 0;
  return (
    namedBonus +
    s.matches * 120 +
    s.wins * 60 +
    s.totalElims * 12 +
    (s.bestTowerFloor ?? 0) * 45 +
    (s.xp ?? 0) +
    s.seasonXp +
    unlockCount * 35 +
    (s.coins !== DEFAULT_SAVE.coins ? 20 : 0) +
    ((s.gems ?? DEFAULT_SAVE.gems) !== DEFAULT_SAVE.gems ? 30 : 0)
  );
}

/**
 * Safely upgrades & merges two copies of the same profile (e.g., from legacy key + sharded key or cloud + IDB)
 * without ever wiping unlocks, coins, gems, ranks, pets, or settings.
 */
export function mergeSaveRecords(a: SaveData, b: SaveData, tsA = 0, tsB = 0): SaveData {
  const revA = a.adminRevision ?? 0;
  const revB = b.adminRevision ?? 0;
  if (revA !== revB) {
    return normalizeSave(structuredClone(revA > revB ? a : b));
  }
  const scoreA = scoreSaveProgression(a);
  const scoreB = scoreSaveProgression(b);
  const preferA = scoreA !== scoreB ? scoreA > scoreB : tsA >= tsB;
  const primary = preferA ? a : b;
  const secondary = preferA ? b : a;

  const merged = structuredClone(primary);
  merged.unlockedSkins = [...new Set([...secondary.unlockedSkins, ...primary.unlockedSkins])];
  merged.unlockedOutfits = [...new Set<OutfitType>([...(secondary.unlockedOutfits ?? []), ...(primary.unlockedOutfits ?? [])])];
  merged.unlockedWeapons = [...new Set<WeaponId>(['rifle', ...secondary.unlockedWeapons, ...primary.unlockedWeapons])];
  merged.unlockedMeleeWeapons = [...new Set(['tactical_knife', ...(secondary.unlockedMeleeWeapons ?? []), ...(primary.unlockedMeleeWeapons ?? [])])];
  merged.unlockedMeleeSkins = [...new Set(['steel_edge', ...(secondary.unlockedMeleeSkins ?? []), ...(primary.unlockedMeleeSkins ?? [])])];
  merged.unlockedWeaponSkins = [...new Set([...secondary.unlockedWeaponSkins, ...primary.unlockedWeaponSkins])];
  merged.unlockedTrails = [...new Set([...secondary.unlockedTrails, ...primary.unlockedTrails])];
  merged.unlockedPets = [...new Set([...secondary.unlockedPets, ...primary.unlockedPets])];
  merged.unlockedPetSkins = [...new Set(['classic', ...(secondary.unlockedPetSkins ?? []), ...(primary.unlockedPetSkins ?? [])])];
  merged.unlockedAccessories = [...new Set<AccessoryId>([...secondary.unlockedAccessories, ...primary.unlockedAccessories])];
  merged.unlockedAbilities = [...new Set<AbilityId>([...secondary.unlockedAbilities, ...primary.unlockedAbilities])];
  merged.unlockedBadges = [...new Set([...secondary.unlockedBadges, ...primary.unlockedBadges])];
  merged.unlockedTitles = [...new Set([...(secondary.unlockedTitles ?? ['vortex_rookie']), ...(primary.unlockedTitles ?? ['vortex_rookie'])])];
  merged.unlockedEnchantments = [...new Set(['none', ...(secondary.unlockedEnchantments ?? []), ...(primary.unlockedEnchantments ?? [])])];
  merged.unlockedSpells = [...new Set<SpellId>(['arcane_bolt', ...(secondary.unlockedSpells ?? []), ...(primary.unlockedSpells ?? [])])];
  merged.unlockedCharms = [...new Set(['none', ...(secondary.unlockedCharms ?? []), ...(primary.unlockedCharms ?? [])])];
  merged.claimedAchievements = [...new Set([...secondary.claimedAchievements, ...primary.claimedAchievements])];
  merged.claimedBattlePassTiers = [
    ...new Set([...secondary.claimedBattlePassTiers, ...primary.claimedBattlePassTiers]),
  ];

  merged.matches = Math.max(primary.matches, secondary.matches);
  merged.wins = Math.max(primary.wins, secondary.wins);
  merged.tournamentWins = Math.max(primary.tournamentWins ?? 0, secondary.tournamentWins ?? 0);
  merged.bestTowerFloor = Math.max(primary.bestTowerFloor ?? 0, secondary.bestTowerFloor ?? 0);
  merged.tutorialCompleted = Boolean(primary.tutorialCompleted || secondary.tutorialCompleted);
  merged.totalElims = Math.max(primary.totalElims, secondary.totalElims);
  merged.eggsOpened = Math.max(primary.eggsOpened, secondary.eggsOpened);
  merged.abilityRollsOpened = Math.max(primary.abilityRollsOpened, secondary.abilityRollsOpened);
  merged.seasonXp = Math.max(primary.seasonXp, secondary.seasonXp);
  merged.xp = Math.max(primary.xp ?? 0, secondary.xp ?? 0);
  merged.level = Math.max(primary.level ?? 1, secondary.level ?? 1);
  merged.armorTier = Math.max(primary.armorTier ?? 0, secondary.armorTier ?? 0);
  merged.plateTier = Math.max(primary.plateTier ?? 0, secondary.plateTier ?? 0);
  merged.dailyStreak = Math.max(primary.dailyStreak ?? 1, secondary.dailyStreak ?? 1);
  merged.mmr = primary.matches >= secondary.matches ? primary.mmr : Math.max(primary.mmr, secondary.mmr);
  if (primary.coins === DEFAULT_SAVE.coins && secondary.coins !== DEFAULT_SAVE.coins && secondary.matches > 0) {
    merged.coins = secondary.coins;
  }
  if ((primary.gems ?? DEFAULT_SAVE.gems) === DEFAULT_SAVE.gems && (secondary.gems ?? DEFAULT_SAVE.gems) !== DEFAULT_SAVE.gems) {
    merged.gems = secondary.gems;
  }

  for (const k of Object.keys(DEFAULT_CLAN_UPGRADES) as ClanUpgradeId[]) {
    merged.clanUpgrades = merged.clanUpgrades ?? { ...DEFAULT_CLAN_UPGRADES };
    merged.clanUpgrades[k] = Math.max(primary.clanUpgrades?.[k] ?? 0, secondary.clanUpgrades?.[k] ?? 0);
  }

  for (const pid of merged.unlockedPets) {
    merged.petStars[pid] = Math.max(primary.petStars?.[pid] ?? 1, secondary.petStars?.[pid] ?? 1);
    merged.petCopies[pid] = Math.max(primary.petCopies?.[pid] ?? 1, secondary.petCopies?.[pid] ?? 1);
    const va = primary.petVariants?.[pid] ?? 'Normal';
    const vb = secondary.petVariants?.[pid] ?? 'Normal';
    merged.petVariants[pid] = getPetVariantRank(va) >= getPetVariantRank(vb) ? va : vb;
  }
  for (const ab of merged.unlockedAbilities) {
    merged.abilityLevels[ab] = Math.max(primary.abilityLevels?.[ab] ?? 1, secondary.abilityLevels?.[ab] ?? 1);
  }

  merged.achievementStats = {
    maxCombo: Math.max(primary.achievementStats.maxCombo, secondary.achievementStats.maxCombo),
    barriersShattered: Math.max(primary.achievementStats.barriersShattered, secondary.achievementStats.barriersShattered),
    supplyDropsOpened: Math.max(primary.achievementStats.supplyDropsOpened, secondary.achievementStats.supplyDropsOpened),
    bountiesClaimed: Math.max(primary.achievementStats.bountiesClaimed, secondary.achievementStats.bountiesClaimed),
    maxSurvivalSec: Math.max(primary.achievementStats.maxSurvivalSec, secondary.achievementStats.maxSurvivalSec),
    mapsPlayed: [...new Set([...secondary.achievementStats.mapsPlayed, ...primary.achievementStats.mapsPlayed])],
    clanQuestsClaimed: Math.max(primary.achievementStats.clanQuestsClaimed, secondary.achievementStats.clanQuestsClaimed),
  };

  const ca = primary.careerStats ?? DEFAULT_CAREER_STATS;
  const cb = secondary.careerStats ?? DEFAULT_CAREER_STATS;
  merged.careerStats = {
    totalDamage: Math.max(ca.totalDamage, cb.totalDamage),
    totalHeadshots: Math.max(ca.totalHeadshots, cb.totalHeadshots),
    totalShotsFired: Math.max(ca.totalShotsFired, cb.totalShotsFired),
    totalShotsHit: Math.max(ca.totalShotsHit, cb.totalShotsHit),
    totalDistanceM: Math.max(ca.totalDistanceM, cb.totalDistanceM),
    totalAbilitiesUsed: Math.max(ca.totalAbilitiesUsed, cb.totalAbilitiesUsed),
    bestKillStreak: Math.max(ca.bestKillStreak, cb.bestKillStreak),
    totalPlatesUsed: Math.max(ca.totalPlatesUsed, cb.totalPlatesUsed),
    totalAssists: Math.max(ca.totalAssists, cb.totalAssists),
  };

  if (!merged.customClan && secondary.customClan) merged.customClan = structuredClone(secondary.customClan);
  if (!merged.clanId && secondary.clanId) merged.clanId = secondary.clanId;
  merged.claimedTop5Reward = primary.claimedTop5Reward || secondary.claimedTop5Reward;

  const friendMap = new Map<string, FriendRecord>();
  for (const f of [...(secondary.friends ?? []), ...(primary.friends ?? [])]) {
    friendMap.set(f.nickname.toLowerCase(), f);
  }
  merged.friends = [...friendMap.values()];

  const mailMap = new Map<string, MailMessage>();
  for (const m of [...(secondary.mailbox ?? []), ...(primary.mailbox ?? [])]) {
    const prev = mailMap.get(m.id);
    if (!prev || m.claimed) mailMap.set(m.id, m);
  }
  merged.mailbox = [...mailMap.values()].sort((x, y) => y.ts - x.ts).slice(0, 40);

  return normalizeSave(merged);
}

const FIXED_GLOBAL_LEGENDS: RivalRecord[] = [
  { name: 'SOLARIS_REX', mmr: 2580, wins: 74, totalElims: 482 },
  { name: 'KAI_VORTEX', mmr: 2440, wins: 66, totalElims: 431 },
  { name: 'YUKI_NOVA', mmr: 2320, wins: 59, totalElims: 394 },
  { name: 'AARAV_APEX', mmr: 2210, wins: 53, totalElims: 360 },
  { name: 'MATEO_DRIFT', mmr: 2110, wins: 47, totalElims: 328 },
  { name: 'LUKAS_BLITZ', mmr: 2015, wins: 42, totalElims: 298 },
  { name: 'MINJUN_PULSE', mmr: 1920, wins: 37, totalElims: 266 },
  { name: 'CHLOE_SPARK', mmr: 1835, wins: 33, totalElims: 241 },
  { name: 'RAFAEL_FURY', mmr: 1750, wins: 29, totalElims: 214 },
  { name: 'ZARA_PHANTOM', mmr: 1670, wins: 26, totalElims: 192 },
  { name: 'DEVON_STRIKE', mmr: 1580, wins: 22, totalElims: 168 },
  { name: 'FREYA_FROST', mmr: 1490, wins: 19, totalElims: 145 },
  { name: 'KENJI_FLASH', mmr: 1410, wins: 16, totalElims: 124 },
  { name: 'SOFIA_COMET', mmr: 1330, wins: 13, totalElims: 106 },
  { name: 'LIAM_SURGE', mmr: 1250, wins: 10, totalElims: 88 },
];

function createDefaultGlobalLeaderboard(): RivalRecord[] {
  return FIXED_GLOBAL_LEGENDS.map((r) => ({ ...r }));
}

function createDefaultLocalLeaderboard(countryId: string): RivalRecord[] {
  const c = getServerCountryById(countryId);
  return c.localBotNames.slice(0, 12).map((name, idx) => ({
    name,
    mmr: Math.max(920, 2140 - idx * 105),
    wins: Math.max(3, 44 - idx * 3),
    totalElims: Math.max(24, 310 - idx * 24),
  }));
}

function normalizeRivalList(raw: unknown, fallback: RivalRecord[]): RivalRecord[] {
  if (!Array.isArray(raw) || raw.length < 5) return fallback.map((r) => ({ ...r }));
  const out: RivalRecord[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Partial<RivalRecord>;
    if (typeof r.name !== 'string') continue;
    out.push({
      name: sanitizeNickname(r.name),
      mmr: Number.isFinite(r.mmr) ? Math.max(600, Math.floor(r.mmr as number)) : 1200,
      wins: Number.isFinite(r.wins) ? Math.max(0, Math.floor(r.wins as number)) : 5,
      totalElims: Number.isFinite(r.totalElims) ? Math.max(0, Math.floor(r.totalElims as number)) : 40,
    });
  }
  return out.length >= 5 ? out : fallback.map((r) => ({ ...r }));
}

function createAllDefaultLocalLeaderboards(): Record<string, RivalRecord[]> {
  const map: Record<string, RivalRecord[]> = {};
  for (const c of SERVER_COUNTRIES) {
    map[c.id] = createDefaultLocalLeaderboard(c.id);
  }
  return map;
}

function createDefaultTowerLeaderboard(): TowerRecord[] {
  return DEFAULT_TOWER_LEADERS.map((r) => ({ ...r }));
}

function normalizeTowerLeaderboard(raw: unknown): TowerRecord[] {
  const base = createDefaultTowerLeaderboard();
  if (!Array.isArray(raw) || raw.length === 0) return base;
  const map = new Map<string, TowerRecord>();
  for (const r of base) map.set(r.name.toLowerCase(), { ...r });
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const tr = item as Partial<TowerRecord>;
    if (typeof tr.name !== 'string' || !tr.name.trim()) continue;
    const clean = sanitizeNickname(tr.name);
    const lk = clean.toLowerCase();
    const fl = Number.isFinite(tr.floor) ? Math.max(1, Math.floor(tr.floor as number)) : 1;
    const mmr = Number.isFinite(tr.mmr) ? Math.max(600, Math.floor(tr.mmr as number)) : 1000;
    const prev = map.get(lk);
    if (!prev || fl > prev.floor) {
      map.set(lk, { name: clean, floor: fl, mmr });
    }
  }
  return [...map.values()]
    .sort((a, b) => b.floor - a.floor || b.mmr - a.mmr)
    .slice(0, 5);
}

let cachedProfileStore: ProfileStore = {
  activeNickname: DEFAULT_SAVE.nickname,
  profiles: { [DEFAULT_SAVE.nickname]: normalizeSave(DEFAULT_SAVE) },
  appointedAdmins: [],
  bannedPlayers: [],
  pendingMail: {},
  botProfiles: createDefaultBotProfiles(),
  globalLeaderboard: createDefaultGlobalLeaderboard(),
  localLeaderboards: createAllDefaultLocalLeaderboards(),
  towerLeaderboard: createDefaultTowerLeaderboard(),
};

function buildAccountIndexPayload(store: ProfileStore): AccountIndexStore {
  return {
    activeNickname: store.activeNickname,
    profileNames: Object.keys(store.profiles),
  };
}

function buildMetaPayload(store: ProfileStore, compact = false): MetaStore {
  return {
    activeNickname: store.activeNickname,
    profileNames: Object.keys(store.profiles),
    appointedAdmins: store.appointedAdmins ?? [],
    bannedPlayers: store.bannedPlayers ?? [],
    pendingMail: store.pendingMail ?? {},
    botProfiles: compact ? {} : (store.botProfiles ?? createDefaultBotProfiles()),
    globalLeaderboard: store.globalLeaderboard ?? createDefaultGlobalLeaderboard(),
    localLeaderboards: compact ? {} : (store.localLeaderboards ?? createAllDefaultLocalLeaderboards()),
    towerLeaderboard: store.towerLeaderboard ?? createDefaultTowerLeaderboard(),
  };
}

function buildMergedStoreFromRecords(
  records: Array<{ kind: 'meta' | 'profile'; key: string; raw: unknown }>,
): {
  store: ProfileStore;
  activeSave: SaveData;
  hasData: boolean;
  needsUpgradeWrite: boolean;
} {
  const mergedProfiles: Record<string, { save: SaveData; ts: number }> = {};
  let detectedAdmins: string[] = [];
  let detectedBans: string[] = [];
  const pendingMail: Record<string, MailMessage[]> = {};
  let botProfiles = createDefaultBotProfiles();
  let botProfilesTs = -1;
  let globalLeaderboard = createDefaultGlobalLeaderboard();
  let globalLbTs = -1;
  const localLeaderboards = createAllDefaultLocalLeaderboards();
  const localLbTs: Record<string, number> = {};
  let towerLeaderboard = createDefaultTowerLeaderboard();
  let towerLbTs = -1;
  let preferredActive = '';
  let preferredActiveTs = -1;
  let needsUpgradeWrite = false;

  const absorbProfile = (rawSave: unknown, ts: number) => {
    if (!rawSave || typeof rawSave !== 'object') return;
    const rawObj = rawSave as Partial<SaveData>;
    if ((rawObj.schemaVersion ?? 0) < CURRENT_SCHEMA_VERSION) {
      needsUpgradeWrite = true;
    }
    const norm = normalizeSave(rawSave);
    const keyLower = norm.nickname.toLowerCase();
    const existing = mergedProfiles[keyLower];
    if (!existing) {
      mergedProfiles[keyLower] = { save: norm, ts };
    } else {
      mergedProfiles[keyLower] = {
        save: mergeSaveRecords(existing.save, norm, existing.ts, ts),
        ts: Math.max(existing.ts, ts),
      };
    }
  };

  for (const rec of records) {
    if (rec.kind === 'meta') {
      const res = unwrapSignedEnvelope<Partial<ProfileStore & MetaStore & AccountIndexStore>>(rec.raw);
      if (res.tampered) {
        reportAntiCheatFlag(res.reason || `Tampered store rejected (${rec.key}).`);
        continue;
      }
      if (!res.ok || !res.data || typeof res.data !== 'object') continue;
      const st = res.data;

      if (typeof st.activeNickname === 'string' && st.activeNickname.trim() && res.ts >= preferredActiveTs) {
        preferredActive = sanitizeNickname(st.activeNickname);
        preferredActiveTs = res.ts;
      }
      if (Array.isArray(st.appointedAdmins)) {
        detectedAdmins = [...new Set([...detectedAdmins, ...st.appointedAdmins.map((n) => sanitizeNickname(String(n)))])];
      }
      if (Array.isArray(st.bannedPlayers)) {
        detectedBans = [
          ...new Set([
            ...detectedBans,
            ...st.bannedPlayers
              .map((n) => sanitizeNickname(String(n)))
              .filter((n) => !isPermanentOwner(n)),
          ]),
        ];
      }
      if (st.pendingMail && typeof st.pendingMail === 'object') {
        for (const [nickKey, msgs] of Object.entries(st.pendingMail)) {
          if (Array.isArray(msgs)) {
            const lk = sanitizeNickname(nickKey).toLowerCase();
            pendingMail[lk] = normalizeMailbox([...(pendingMail[lk] ?? []), ...msgs]);
          }
        }
      }
      if (st.botProfiles && typeof st.botProfiles === 'object' && Object.keys(st.botProfiles).length > 0 && res.ts >= botProfilesTs) {
        botProfiles = normalizeBotProfiles(st.botProfiles);
        botProfilesTs = res.ts;
      }
      if (st.globalLeaderboard && Array.isArray(st.globalLeaderboard) && st.globalLeaderboard.length >= 5 && res.ts >= globalLbTs) {
        globalLeaderboard = normalizeRivalList(st.globalLeaderboard, globalLeaderboard);
        globalLbTs = res.ts;
      }
      if (st.localLeaderboards && typeof st.localLeaderboards === 'object') {
        for (const c of SERVER_COUNTRIES) {
          const prevTs = localLbTs[c.id] ?? -1;
          if (st.localLeaderboards[c.id] && res.ts >= prevTs) {
            localLeaderboards[c.id] = normalizeRivalList(st.localLeaderboards[c.id], localLeaderboards[c.id]);
            localLbTs[c.id] = res.ts;
          }
        }
      }
      if (st.towerLeaderboard && Array.isArray(st.towerLeaderboard) && st.towerLeaderboard.length > 0 && res.ts >= towerLbTs) {
        towerLeaderboard = normalizeTowerLeaderboard(st.towerLeaderboard);
        towerLbTs = res.ts;
      }
      if (st.profiles && typeof st.profiles === 'object') {
        for (const [k, v] of Object.entries(st.profiles)) {
          const clean = sanitizeNickname(k);
          absorbProfile({ ...(v as object), nickname: clean }, res.ts);
        }
      }
    } else {
      const res = unwrapSignedEnvelope<Partial<SaveData>>(rec.raw);
      if (res.tampered) {
        reportAntiCheatFlag(res.reason || `Tampered profile rejected (${rec.key}).`);
        continue;
      }
      if (res.ok && res.data && typeof res.data === 'object') {
        absorbProfile(res.data, res.ts);
        if (rec.key === SAVE_KEY && typeof res.data.nickname === 'string' && res.data.nickname.trim() && res.ts >= preferredActiveTs) {
          preferredActive = sanitizeNickname(res.data.nickname);
          preferredActiveTs = res.ts;
        }
      }
    }
  }

  const profiles: Record<string, SaveData> = {};
  for (const entry of Object.values(mergedProfiles)) {
    profiles[entry.save.nickname] = entry.save;
  }

  if (Object.keys(profiles).length > 0) {
    const nonDefaultKeys = Object.keys(profiles).filter((k) => {
      const p = profiles[k];
      return p.nickname !== DEFAULT_SAVE.nickname || scoreSaveProgression(p) > scoreSaveProgression(normalizeSave(DEFAULT_SAVE));
    });
    if (nonDefaultKeys.length > 0 && profiles[DEFAULT_SAVE.nickname] && !nonDefaultKeys.includes(DEFAULT_SAVE.nickname)) {
      delete profiles[DEFAULT_SAVE.nickname];
    }

    let active = preferredActive && profiles[preferredActive] ? preferredActive : '';
    if (!active) {
      const byCase = Object.keys(profiles).find((k) => k.toLowerCase() === preferredActive.toLowerCase());
      if (byCase) active = byCase;
    }
    if (!active) {
      active = Object.values(profiles).sort((x, y) => scoreSaveProgression(y) - scoreSaveProgression(x))[0].nickname;
    }

    // Drain any pending mail for active account immediately
    const activeLk = active.toLowerCase();
    if (pendingMail[activeLk]?.length) {
      const existingIds = new Set(profiles[active].mailbox.map((m) => m.id));
      for (const m of pendingMail[activeLk]) {
        if (!existingIds.has(m.id)) profiles[active].mailbox.unshift(m);
      }
      profiles[active].mailbox = profiles[active].mailbox.slice(0, 40);
      delete pendingMail[activeLk];
      needsUpgradeWrite = true;
    }

    return {
      store: {
        activeNickname: active,
        profiles,
        appointedAdmins: detectedAdmins,
        bannedPlayers: detectedBans,
        pendingMail,
        botProfiles,
        globalLeaderboard,
        localLeaderboards,
        towerLeaderboard,
      },
      activeSave: structuredClone(profiles[active]),
      hasData: true,
      needsUpgradeWrite,
    };
  }

  const fresh = normalizeSave(null);
  return {
    store: {
      activeNickname: fresh.nickname,
      profiles: { [fresh.nickname]: structuredClone(fresh) },
      appointedAdmins: detectedAdmins,
      bannedPlayers: detectedBans,
      pendingMail,
      botProfiles,
      globalLeaderboard,
      localLeaderboards,
      towerLeaderboard,
    },
    activeSave: fresh,
    hasData: false,
    needsUpgradeWrite: false,
  };
}

export function loadSaveDataSync(): SaveData {
  const records: Array<{ kind: 'meta' | 'profile'; key: string; raw: unknown }> = [];
  const metaKeys = [ACCOUNTS_INDEX_KEY, META_KEY, PROFILES_KEY, PROFILES_BACKUP_KEY];
  const profileKeys = new Set<string>(listLocalProfileKeys());

  for (const mk of metaKeys) {
    const raw = readLocalStorageJson(mk);
    if (raw !== null && raw !== undefined) {
      records.push({ kind: 'meta', key: mk, raw });
      const res = unwrapSignedEnvelope<Partial<MetaStore & AccountIndexStore>>(raw);
      if (res.ok && res.data?.profileNames && Array.isArray(res.data.profileNames)) {
        for (const pname of res.data.profileNames) {
          if (typeof pname === 'string' && pname.trim()) {
            profileKeys.add(getProfileStorageKey(pname));
          }
        }
      }
    }
  }

  for (const pk of [...profileKeys, SAVE_KEY]) {
    const raw = readLocalStorageJson(pk);
    if (raw !== null && raw !== undefined) {
      records.push({ kind: 'profile', key: pk, raw });
    }
  }

  const built = buildMergedStoreFromRecords(records);
  cachedProfileStore = built.store;
  if (built.hasData) loadedExistingSave = true;
  antiCheatState.verified = !antiCheatState.tamperDetected;
  return built.activeSave;
}

export async function loadSaveData(hostTimeoutMs?: number): Promise<SaveData> {
  const runLoad = async (): Promise<SaveData> => {
    const timeoutMs = hostTimeoutMs ?? getHostReadTimeoutMs();
    const records: Array<{ kind: 'meta' | 'profile'; key: string; raw: unknown }> = [];
    const metaKeys = [ACCOUNTS_INDEX_KEY, META_KEY, PROFILES_KEY, PROFILES_BACKUP_KEY];
    const profileKeysToLoad = new Set<string>(listLocalProfileKeys());

    const keysPromise = window.pillowfort?.storage?.keys
      ? Promise.race([
          window.pillowfort.storage.keys().catch(() => [] as string[]),
          new Promise<string[]>((resolve) => setTimeout(() => resolve([]), timeoutMs)),
        ])
      : Promise.resolve([] as string[]);

    const [pKeys, idbKeys, metaResults] = await Promise.all([
      keysPromise,
      listIdbProfileKeys(),
      Promise.all(metaKeys.map((mk) => readStorageCandidates(mk, timeoutMs).then((cands) => ({ mk, cands })))),
    ]);

    if (Array.isArray(pKeys)) {
      for (const k of pKeys) {
        if (typeof k === 'string' && k.startsWith(PROFILE_KEY_PREFIX)) {
          profileKeysToLoad.add(k);
        }
      }
    }
    for (const k of idbKeys) {
      profileKeysToLoad.add(k);
    }

    for (const { mk, cands } of metaResults) {
      for (const rawCand of cands) {
        records.push({ kind: 'meta', key: mk, raw: rawCand });
        const res = unwrapSignedEnvelope<Partial<MetaStore & AccountIndexStore>>(rawCand);
        if (res.ok && res.data?.profileNames && Array.isArray(res.data.profileNames)) {
          for (const pname of res.data.profileNames) {
            if (typeof pname === 'string' && pname.trim()) {
              profileKeysToLoad.add(getProfileStorageKey(pname));
            }
          }
        }
      }
    }

    const shardedKeys = [...profileKeysToLoad, SAVE_KEY];
    const shardedResults = await Promise.all(
      shardedKeys.map((pk) => readStorageCandidates(pk, timeoutMs).then((cands) => ({ pk, cands }))),
    );
    for (const { pk, cands } of shardedResults) {
      for (const rawCand of cands) {
        records.push({ kind: 'profile', key: pk, raw: rawCand });
      }
    }

    const built = buildMergedStoreFromRecords(records);
    cachedProfileStore = built.store;
    storeHydrated = true;
    if (built.hasData) loadedExistingSave = true;
    antiCheatState.verified = !antiCheatState.tamperDetected;
    if (built.hasData && built.needsUpgradeWrite) {
      void persistSaveData(built.activeSave);
    }
    return built.activeSave;
  };

  hydrationInFlight = runLoad();
  try {
    return await hydrationInFlight;
  } finally {
    hydrationInFlight = null;
  }
}

async function ensureStoreHydrated(): Promise<void> {
  if (storeHydrated) return;
  if (!window.pillowfort?.storage) {
    loadSaveDataSync();
    return;
  }
  if (hydrationInFlight) {
    await Promise.race([
      hydrationInFlight,
      new Promise<void>((resolve) => setTimeout(resolve, 180)),
    ]);
    if (!storeHydrated) loadSaveDataSync();
    return;
  }
  await Promise.race([
    loadSaveData(180),
    new Promise<void>((resolve) => setTimeout(resolve, 180)),
  ]);
  if (!storeHydrated) loadSaveDataSync();
}

export function hydrateRemoteSaveInBackground(
  getCurrentSave: () => SaveData,
  onHydrated: (merged: SaveData) => void,
  shouldApply?: () => boolean,
): void {
  let inIframe = false;
  try {
    inIframe = window.parent !== window;
  } catch {
    inIframe = true;
  }
  if (!inIframe || !window.pillowfort?.storage) return;
  void (async () => {
    try {
      const current = getCurrentSave();
      const remote = await loadSaveData(2800);
      if (shouldApply && !shouldApply()) return;
      const settingsDiffer = JSON.stringify(remote.settings) !== JSON.stringify(current.settings);
      const customDiffers = JSON.stringify(remote.customization) !== JSON.stringify(current.customization);
      if (
        remote.nickname !== current.nickname ||
        scoreSaveProgression(remote) > scoreSaveProgression(current) ||
        remote.coins !== current.coins ||
        remote.gems !== current.gems ||
        remote.equippedWeapon !== current.equippedWeapon ||
        remote.dailyClaimedDate !== current.dailyClaimedDate ||
        settingsDiffer ||
        customDiffers
      ) {
        const merged =
          remote.nickname.toLowerCase() === current.nickname.toLowerCase()
            ? mergeSaveRecords(current, remote)
            : !sessionMutated || scoreSaveProgression(remote) >= scoreSaveProgression(current)
              ? remote
              : current;
        onHydrated(merged);
      }
    } catch {
      // Ignore background hydration failure
    }
  })();
}

function enqueueWrite(task: () => Promise<void>): Promise<void> {
  const next = writeQueue.then(task, task);
  writeQueue = next.catch(() => {});
  return next;
}

export async function persistSaveData(save: SaveData): Promise<void> {
  const clean = sanitizeNickname(save.nickname);
  save.schemaVersion = CURRENT_SCHEMA_VERSION;
  save.nickname = clean;
  save.arcadeTag = makeArcadeTag(clean);
  save.pin = ''; // Guarantee zero plaintext PIN persistence
  if (!save.pinHash) save.pinHash = hashPin(clean, '0000');

  sessionMutated = true;
  loadedExistingSave = true;
  cachedProfileStore.activeNickname = clean;
  cachedProfileStore.profiles[clean] = structuredClone(save);
  if (!cachedProfileStore.botProfiles) {
    cachedProfileStore.botProfiles = createDefaultBotProfiles();
  }
  if (!cachedProfileStore.globalLeaderboard) {
    cachedProfileStore.globalLeaderboard = createDefaultGlobalLeaderboard();
  }
  if (!cachedProfileStore.localLeaderboards) {
    cachedProfileStore.localLeaderboards = createAllDefaultLocalLeaderboards();
  }

  const saveSnapshot = structuredClone(save);
  const storeSnapshot = structuredClone(cachedProfileStore);
  const indexPayload = buildAccountIndexPayload(storeSnapshot);
  const fullMeta = buildMetaPayload(storeSnapshot, false);
  const cloudMeta =
    JSON.stringify(fullMeta).length <= 42000 ? fullMeta : buildMetaPayload(storeSnapshot, true);

  await enqueueWrite(async () => {
    await Promise.all([
      writeStorageKey(SAVE_KEY, saveSnapshot, true),
      writeStorageKey(getProfileStorageKey(clean), saveSnapshot, true),
      writeStorageKey(ACCOUNTS_INDEX_KEY, indexPayload, true),
      writeStorageKey(META_KEY, cloudMeta, true),
      // Keep full store copies locally (localStorage + IDB) without blowing Pillowfort's 256KB cloud quota
      writeStorageKey(PROFILES_KEY, storeSnapshot, false),
      writeStorageKey(PROFILES_BACKUP_KEY, storeSnapshot, false),
    ]);
  });
}

async function persistMetaOnly(): Promise<void> {
  sessionMutated = true;
  const storeSnapshot = structuredClone(cachedProfileStore);
  const indexPayload = buildAccountIndexPayload(storeSnapshot);
  const fullMeta = buildMetaPayload(storeSnapshot, false);
  const cloudMeta =
    JSON.stringify(fullMeta).length <= 42000 ? fullMeta : buildMetaPayload(storeSnapshot, true);

  await enqueueWrite(async () => {
    await Promise.all([
      writeStorageKey(ACCOUNTS_INDEX_KEY, indexPayload, true),
      writeStorageKey(META_KEY, cloudMeta, true),
      writeStorageKey(PROFILES_KEY, storeSnapshot, false),
      writeStorageKey(PROFILES_BACKUP_KEY, storeSnapshot, false),
    ]);
  });
}

// Persistent Global & Local Leaderboards (names never randomly shuffle)
export function getGlobalLeaderboard(): RivalRecord[] {
  if (!cachedProfileStore.globalLeaderboard) {
    cachedProfileStore.globalLeaderboard = createDefaultGlobalLeaderboard();
  }
  return cachedProfileStore.globalLeaderboard.map((r) => ({ ...r }));
}

export function getLocalLeaderboard(countryId: string): RivalRecord[] {
  const c = getServerCountryById(countryId);
  if (!cachedProfileStore.localLeaderboards) {
    cachedProfileStore.localLeaderboards = createAllDefaultLocalLeaderboards();
  }
  if (!cachedProfileStore.localLeaderboards[c.id]) {
    cachedProfileStore.localLeaderboards[c.id] = createDefaultLocalLeaderboard(c.id);
  }
  return cachedProfileStore.localLeaderboards[c.id].map((r) => ({ ...r }));
}

export function getGlobalRankForPlayer(save: SaveData): number {
  const rows = [
    ...getGlobalLeaderboard().map((r) => ({ name: r.name, mmr: r.mmr, isYou: false })),
    { name: save.nickname, mmr: save.mmr, isYou: true },
  ];
  rows.sort((a, b) => b.mmr - a.mmr || (a.isYou ? -1 : 1));
  return rows.findIndex((r) => r.isYou) + 1;
}

export function isPlayerTop10Global(save: SaveData): boolean {
  return getGlobalRankForPlayer(save) <= 10;
}

export function getTowerLeaderboard(): TowerRecord[] {
  if (!cachedProfileStore.towerLeaderboard) {
    cachedProfileStore.towerLeaderboard = createDefaultTowerLeaderboard();
  }
  return cachedProfileStore.towerLeaderboard
    .map((r) => ({ ...r }))
    .sort((a, b) => b.floor - a.floor || b.mmr - a.mmr)
    .slice(0, 5);
}

export async function recordTowerFloor(nickname: string, floor: number, mmr: number): Promise<TowerRecord[]> {
  if (!Number.isFinite(floor) || floor < 1) return getTowerLeaderboard();
  const clean = sanitizeNickname(nickname);
  const current = getTowerLeaderboard();
  const idx = current.findIndex((r) => r.name.toLowerCase() === clean.toLowerCase());
  const cleanFloor = Math.floor(floor);
  if (idx >= 0) {
    if (cleanFloor > current[idx].floor) {
      current[idx].floor = cleanFloor;
      current[idx].mmr = Math.max(current[idx].mmr, mmr);
    }
  } else {
    current.push({ name: clean, floor: cleanFloor, mmr });
  }
  const top5 = current.sort((a, b) => b.floor - a.floor || b.mmr - a.mmr).slice(0, 5);
  cachedProfileStore.towerLeaderboard = top5;
  await persistMetaOnly();
  return top5.map((r) => ({ ...r }));
}

// =========================================================
// PERSISTENT BOT PROFILES & STATS
// =========================================================
export function getBotProfiles(): BotProfileRecord[] {
  if (!cachedProfileStore.botProfiles) {
    cachedProfileStore.botProfiles = createDefaultBotProfiles();
  }
  return Object.values(cachedProfileStore.botProfiles).map((b) => ({ ...b }));
}

export function getBotProfileByName(name: string): BotProfileRecord | null {
  if (!cachedProfileStore.botProfiles) {
    cachedProfileStore.botProfiles = createDefaultBotProfiles();
  }
  return cachedProfileStore.botProfiles[name] ? { ...cachedProfileStore.botProfiles[name] } : null;
}

export async function recordBotMatchStats(deltas: MatchBotStatDelta[]): Promise<void> {
  if (!cachedProfileStore.botProfiles) {
    cachedProfileStore.botProfiles = createDefaultBotProfiles();
  }
  const now = Date.now();
  for (const d of deltas) {
    const cleanName = sanitizeNickname(d.name);
    const existing = cachedProfileStore.botProfiles[cleanName] ?? {
      name: cleanName,
      mmr: 1000,
      wins: 0,
      matches: 0,
      totalElims: 0,
      deaths: 0,
      favoriteWeapon: d.weapon,
      lastSeenTs: now,
    };
    existing.matches += 1;
    existing.totalElims += Math.max(0, d.elims);
    if (d.won) existing.wins += 1;
    if (d.died) existing.deaths += 1;
    const dropSpecialBonus = d.wonDropSpecial ? 50 : 0;
    const mmrChange = (d.won ? 28 : -6) + d.elims * 6 + dropSpecialBonus;
    existing.mmr = Math.max(600, Math.min(3200, existing.mmr + mmrChange));
    existing.favoriteWeapon = d.weapon;
    existing.lastSeenTs = now;
    cachedProfileStore.botProfiles[cleanName] = existing;
  }
  await persistMetaOnly();
}

export async function resetBotProfiles(): Promise<void> {
  cachedProfileStore.botProfiles = createDefaultBotProfiles();
  await persistMetaOnly();
}

// =========================================================
// SIGNED BACKUP EXPORT / IMPORT (DATA SAVER)
// =========================================================
export function exportSignedBackup(save: SaveData): string {
  const env = wrapSignedEnvelope(save);
  const json = JSON.stringify(env);
  try {
    return btoa(unescape(encodeURIComponent(json)));
  } catch {
    return json;
  }
}

export async function importSignedBackup(
  code: string,
): Promise<{ ok: true; save: SaveData } | { ok: false; error: string }> {
  const trimmed = code.trim();
  if (!trimmed) return { ok: false, error: 'Paste a signed backup code first.' };
  let parsed: unknown;
  try {
    const decoded = trimmed.startsWith('{') ? trimmed : decodeURIComponent(escape(atob(trimmed)));
    parsed = JSON.parse(decoded);
  } catch {
    return { ok: false, error: 'Invalid backup format.' };
  }
  const res = unwrapSignedEnvelope<Partial<SaveData>>(parsed);
  if (res.tampered || !res.ok || !res.data) {
    reportAntiCheatFlag('Rejected tampered backup import code.');
    return { ok: false, error: 'Anti-Cheat rejected backup: checksum tampered or invalid!' };
  }
  const normalized = normalizeSave(res.data);
  await persistSaveData(normalized);
  return { ok: true, save: normalized };
}

// =========================================================
// ADMIN & ACCOUNT MANAGEMENT
// =========================================================
const PERMANENT_OWNER_NICKNAME = 'rider_9080';

export function isPermanentOwner(nickname: string | null | undefined): boolean {
  if (typeof nickname !== 'string') return false;
  const trimmed = nickname.trim().toLowerCase();
  if (!trimmed) return false;
  return (
    trimmed === PERMANENT_OWNER_NICKNAME ||
    sanitizeNickname(nickname).toLowerCase() === PERMANENT_OWNER_NICKNAME
  );
}

export function getAppointedAdmins(): string[] {
  return [...(cachedProfileStore.appointedAdmins ?? [])];
}

export function isAppointedAdmin(nickname: string): boolean {
  if (isPermanentOwner(nickname)) return true;
  const lower = sanitizeNickname(nickname).toLowerCase();
  return (cachedProfileStore.appointedAdmins ?? []).some((a) => a.toLowerCase() === lower);
}

export async function appointAdmin(rawNickname: string): Promise<{ ok: boolean; error?: string; admins: string[] }> {
  if (!isNicknameValid(rawNickname)) {
    return { ok: false, error: 'Enter a valid 2–14 char Arcade Nickname.', admins: getAppointedAdmins() };
  }
  const clean = sanitizeNickname(rawNickname);
  const list = cachedProfileStore.appointedAdmins ?? [];
  if (!list.some((a) => a.toLowerCase() === clean.toLowerCase())) {
    list.push(clean);
    cachedProfileStore.appointedAdmins = list;
    await persistMetaOnly();
  }
  return { ok: true, admins: getAppointedAdmins() };
}

export async function removeAdmin(nickname: string): Promise<{ ok: boolean; error?: string; admins: string[] }> {
  if (isPermanentOwner(nickname)) {
    return {
      ok: false,
      error: 'Cannot demote or remove the permanent Owner.',
      admins: getAppointedAdmins(),
    };
  }
  const lower = sanitizeNickname(nickname).toLowerCase();
  cachedProfileStore.appointedAdmins = (cachedProfileStore.appointedAdmins ?? []).filter(
    (a) => a.toLowerCase() !== lower,
  );
  await persistMetaOnly();
  return { ok: true, admins: getAppointedAdmins() };
}

export function getBannedPlayers(): string[] {
  return (cachedProfileStore.bannedPlayers ?? []).filter((b) => !isPermanentOwner(b));
}

export function isPlayerBanned(nickname: string): boolean {
  if (isPermanentOwner(nickname)) return false;
  const lower = sanitizeNickname(nickname).toLowerCase();
  return (cachedProfileStore.bannedPlayers ?? []).some((b) => b.toLowerCase() === lower);
}

export async function banPlayer(rawNickname: string): Promise<{ ok: boolean; error?: string; banned: string[] }> {
  if (isPermanentOwner(rawNickname)) {
    return { ok: false, error: 'Cannot ban or kick the permanent Owner.', banned: getBannedPlayers() };
  }
  if (!isNicknameValid(rawNickname)) {
    return { ok: false, error: 'Enter a valid 2–14 char Arcade Nickname.', banned: getBannedPlayers() };
  }
  const clean = sanitizeNickname(rawNickname);
  if (isPermanentOwner(clean)) {
    return { ok: false, error: 'Cannot ban or kick the permanent Owner.', banned: getBannedPlayers() };
  }
  const list = cachedProfileStore.bannedPlayers ?? [];
  if (!list.some((b) => b.toLowerCase() === clean.toLowerCase())) {
    list.push(clean);
    cachedProfileStore.bannedPlayers = list;
    await persistMetaOnly();
  }
  return { ok: true, banned: getBannedPlayers() };
}

export async function unbanPlayer(rawNickname: string): Promise<string[]> {
  const lower = sanitizeNickname(rawNickname).toLowerCase();
  cachedProfileStore.bannedPlayers = (cachedProfileStore.bannedPlayers ?? []).filter(
    (b) => b.toLowerCase() !== lower,
  );
  await persistMetaOnly();
  return getBannedPlayers();
}

export function listSavedProfiles(): ProfileSummary[] {
  return Object.values(cachedProfileStore.profiles).map((p) => ({
    nickname: p.nickname,
    arcadeTag: p.arcadeTag,
    level: p.level ?? 1,
    mmr: p.mmr,
    wins: p.wins,
    totalElims: p.totalElims,
    coins: p.coins,
    gems: p.gems ?? 0,
    hasPin: p.pinHash ? p.pinHash !== hashPin(p.nickname, '0000') : p.pin !== '0000',
    isAdmin: isAppointedAdmin(p.nickname),
    banned: isPlayerBanned(p.nickname),
  }));
}

export function getProfileSaveAdmin(nickname: string): SaveData | null {
  const key = findProfileKeyCaseInsensitive(sanitizeNickname(nickname));
  if (!key) return null;
  return normalizeSave(structuredClone(cachedProfileStore.profiles[key]));
}

async function commitAdminProfileEdit(key: string, prof: SaveData): Promise<SaveData> {
  prof.adminRevision = (prof.adminRevision ?? 0) + 1;
  const normalized = normalizeSave(prof);
  cachedProfileStore.profiles[key] = normalized;
  const writes: Promise<void>[] = [
    writeStorageKey(getProfileStorageKey(key), normalized),
    persistMetaOnly(),
  ];
  if (cachedProfileStore.activeNickname.toLowerCase() === key.toLowerCase()) {
    writes.push(writeStorageKey(SAVE_KEY, normalized));
  }
  await Promise.all(writes);
  return structuredClone(normalized);
}

function wouldStatPatchReduceProfile(
  prof: SaveData,
  op: 'add' | 'sub' | 'set',
  patch: { coins?: number; gems?: number; mmr?: number; wins?: number; totalElims?: number; level?: number; xp?: number; spinTickets?: number },
): boolean {
  if (op === 'sub') return true;
  if (op !== 'set') return false;
  if (Number.isFinite(patch.coins) && Math.floor(patch.coins!) < prof.coins) return true;
  if (Number.isFinite(patch.gems) && Math.floor(patch.gems!) < (prof.gems ?? 0)) return true;
  if (Number.isFinite(patch.mmr) && Math.floor(patch.mmr!) < prof.mmr) return true;
  if (Number.isFinite(patch.wins) && Math.floor(patch.wins!) < prof.wins) return true;
  if (Number.isFinite(patch.totalElims) && Math.floor(patch.totalElims!) < prof.totalElims) return true;
  if (Number.isFinite(patch.spinTickets) && Math.floor(patch.spinTickets!) < (prof.spinTickets ?? 0)) return true;
  if (Number.isFinite(patch.xp) && Math.floor(patch.xp!) < (prof.xp ?? 0)) return true;
  const curLvl = Math.max(1, prof.level ?? getPlayerLevelInfo(prof.xp ?? 0).level);
  if (Number.isFinite(patch.level) && Math.floor(patch.level!) < curLvl) return true;
  return false;
}

export async function updateProfileStatsAdmin(
  nickname: string,
  patch: { coins?: number; gems?: number; mmr?: number; wins?: number; totalElims?: number; level?: number; xp?: number; spinTickets?: number },
): Promise<SaveData | null> {
  const key = findProfileKeyCaseInsensitive(sanitizeNickname(nickname));
  if (!key) return null;
  const prof = normalizeSave(cachedProfileStore.profiles[key]);
  if ((isPermanentOwner(nickname) || isPermanentOwner(key)) && wouldStatPatchReduceProfile(prof, 'set', patch)) {
    return null;
  }
  if (Number.isFinite(patch.coins)) prof.coins = Math.max(0, Math.floor(patch.coins!));
  if (Number.isFinite(patch.gems)) prof.gems = Math.max(0, Math.floor(patch.gems!));
  if (Number.isFinite(patch.mmr)) prof.mmr = Math.max(0, Math.min(5000, Math.floor(patch.mmr!)));
  if (Number.isFinite(patch.wins)) prof.wins = Math.max(0, Math.floor(patch.wins!));
  if (Number.isFinite(patch.totalElims)) prof.totalElims = Math.max(0, Math.floor(patch.totalElims!));
  if (Number.isFinite(patch.xp)) {
    prof.xp = Math.max(0, Math.floor(patch.xp!));
    prof.level = getPlayerLevelInfo(prof.xp).level;
    syncLevelMilestoneBadges(prof);
  }
  if (Number.isFinite(patch.level)) {
    const lvl = Math.max(1, Math.min(MAX_PLAYER_LEVEL, Math.floor(patch.level!)));
    prof.level = lvl;
    if (patch.xp === undefined) {
      prof.xp = getTotalXpForLevel(lvl);
    }
    syncLevelMilestoneBadges(prof);
  }
  if (Number.isFinite(patch.spinTickets)) prof.spinTickets = Math.max(0, Math.floor(patch.spinTickets!));
  return commitAdminProfileEdit(key, prof);
}

export async function adjustProfileStatsAdmin(
  nickname: string,
  op: 'add' | 'sub' | 'set',
  patch: { coins?: number; gems?: number; mmr?: number; wins?: number; totalElims?: number; level?: number; xp?: number; spinTickets?: number },
): Promise<SaveData | null> {
  const key = findProfileKeyCaseInsensitive(sanitizeNickname(nickname));
  if (!key) return null;
  const prof = normalizeSave(cachedProfileStore.profiles[key]);
  if ((isPermanentOwner(nickname) || isPermanentOwner(key)) && wouldStatPatchReduceProfile(prof, op, patch)) {
    return null;
  }
  const sign = op === 'sub' ? -1 : 1;

  const applyVal = (cur: number, val: number | undefined, minVal: number, maxVal = Number.MAX_SAFE_INTEGER): number => {
    if (!Number.isFinite(val)) return cur;
    const clean = Math.max(0, Math.floor(val!));
    const next = op === 'set' ? clean : cur + sign * clean;
    return Math.max(minVal, Math.min(maxVal, next));
  };

  prof.coins = applyVal(prof.coins, patch.coins, 0);
  prof.gems = applyVal(prof.gems ?? 0, patch.gems, 0);
  prof.mmr = applyVal(prof.mmr, patch.mmr, 0, 5000);
  prof.wins = applyVal(prof.wins, patch.wins, 0);
  prof.totalElims = applyVal(prof.totalElims, patch.totalElims, 0);
  prof.spinTickets = applyVal(prof.spinTickets ?? 0, patch.spinTickets, 0);

  if (Number.isFinite(patch.xp)) {
    prof.xp = applyVal(prof.xp ?? 0, patch.xp, 0);
    prof.level = getPlayerLevelInfo(prof.xp).level;
    syncLevelMilestoneBadges(prof);
  }
  if (Number.isFinite(patch.level)) {
    const curLvl = Math.max(1, prof.level ?? getPlayerLevelInfo(prof.xp ?? 0).level);
    const nextLvl = applyVal(curLvl, patch.level, 1, MAX_PLAYER_LEVEL);
    prof.level = nextLvl;
    prof.xp = getTotalXpForLevel(nextLvl);
    syncLevelMilestoneBadges(prof);
  }

  return commitAdminProfileEdit(key, prof);
}

export type AdminRemovableCategory =
  | 'weapon'
  | 'meleeWeapon'
  | 'meleeSkin'
  | 'skin'
  | 'weaponSkin'
  | 'pet'
  | 'petSkin'
  | 'accessory'
  | 'outfit'
  | 'trail'
  | 'ability'
  | 'enchantment'
  | 'spell'
  | 'all_nonstarter';

export async function removeProfileItemAdmin(
  nickname: string,
  category: AdminRemovableCategory,
  itemId?: string,
): Promise<{ ok: boolean; save: SaveData | null; removedLabel: string; unequipped: boolean; error?: string }> {
  if (isPermanentOwner(nickname)) {
    return {
      ok: false,
      save: null,
      removedLabel: '',
      unequipped: false,
      error: 'Cannot strip or remove items from the permanent Owner.',
    };
  }
  const key = findProfileKeyCaseInsensitive(sanitizeNickname(nickname));
  if (!key) {
    return { ok: false, save: null, removedLabel: '', unequipped: false, error: 'Player profile not found.' };
  }
  if (isPermanentOwner(key)) {
    return {
      ok: false,
      save: null,
      removedLabel: '',
      unequipped: false,
      error: 'Cannot strip or remove items from the permanent Owner.',
    };
  }
  const prof = normalizeSave(cachedProfileStore.profiles[key]);
  let unequipped = false;
  let removedLabel = '';

  if (category === 'all_nonstarter') {
    const prevWeapon = prof.equippedWeapon ?? 'rifle';
    const prevMelee = prof.equippedMeleeWeapon ?? 'tactical_knife';
    const prevMeleeSkin = prof.equippedMeleeSkin ?? 'steel_edge';
    const prevSkin = prof.equippedSkin;
    const prevWepSkin = prof.equippedWeaponSkin;
    const prevPet = prof.equippedPet;
    const prevPetSkin = prof.equippedPetSkin;
    const prevAcc = prof.customization.accessory;
    const prevOutfit = prof.customization.outfitType;
    const prevTrail = prof.equippedTrail;

    prof.unlockedWeapons = ['rifle', 'pistol'];
    prof.equippedWeapon = 'rifle';
    prof.unlockedMeleeWeapons = ['tactical_knife'];
    prof.equippedMeleeWeapon = 'tactical_knife';
    prof.unlockedMeleeSkins = ['steel_edge'];
    prof.equippedMeleeSkin = 'steel_edge';
    prof.unlockedSkins = ['cobalt_striker'];
    prof.equippedSkin = 'cobalt_striker';
    const baseSkin = getSkinById('cobalt_striker');
    prof.customization.topColor = baseSkin.primary;
    prof.customization.accentColor = baseSkin.accent;

    prof.unlockedWeaponSkins = ['cyber_cyan'];
    prof.equippedWeaponSkin = 'cyber_cyan';
    prof.unlockedTrails = ['cyan_streak'];
    prof.equippedTrail = 'cyan_streak';
    prof.unlockedPets = ['spark_pup'];
    prof.equippedPet = 'spark_pup';
    prof.petStars = { spark_pup: 1 };
    prof.petCopies = { spark_pup: 1 };
    prof.petVariants = { spark_pup: 'Normal' };
    prof.unlockedPetSkins = ['classic'];
    prof.equippedPetSkin = 'classic';
    prof.unlockedAccessories = ['none'];
    prof.customization.accessory = 'none';
    prof.unlockedOutfits = ['jacket'];
    prof.customization.outfitType = 'jacket';
    prof.unlockedAbilities = ['dash', 'gravity', 'pulse', 'shield', 'beam'];
    prof.equippedAbilities = ['dash', 'gravity', 'pulse', 'shield', 'beam'];
    prof.abilityLevels = { dash: 1, gravity: 1, pulse: 1, shield: 1, beam: 1 };
    prof.unlockedEnchantments = ['none'];
    prof.equippedWeaponEnchant = 'none';
    prof.equippedArmorEnchant = 'none';
    prof.unlockedSpells = ['arcane_bolt'];
    prof.armorTier = 0;
    prof.plateTier = 0;

    unequipped =
      prevWeapon !== 'rifle' ||
      prevMelee !== 'tactical_knife' ||
      prevMeleeSkin !== 'steel_edge' ||
      prevSkin !== 'cobalt_striker' ||
      prevWepSkin !== 'cyber_cyan' ||
      prevPet !== 'spark_pup' ||
      prevPetSkin !== 'classic' ||
      prevAcc !== 'none' ||
      prevOutfit !== 'jacket' ||
      prevTrail !== 'cyan_streak';
    removedLabel = 'All non-starter inventory items & gear';
    const saved = await commitAdminProfileEdit(key, prof);
    return { ok: true, save: saved, removedLabel, unequipped };
  }

  if (!itemId) {
    return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Select an item to remove.' };
  }

  if (category === 'weapon') {
    if (itemId === 'rifle' || itemId === 'pistol') {
      return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Starter weapons (Pulse Rifle / Tactical Pistol) cannot be removed.' };
    }
    const wDef = WEAPONS.find((w) => w.id === itemId);
    if (!prof.unlockedWeapons.includes(itemId as WeaponId)) {
      return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Player does not own this weapon.' };
    }
    prof.unlockedWeapons = prof.unlockedWeapons.filter((id) => id !== itemId);
    if (prof.equippedWeapon === itemId) {
      prof.equippedWeapon = 'rifle';
      unequipped = true;
    }
    removedLabel = wDef?.name ?? itemId;
  } else if (category === 'meleeWeapon') {
    if (itemId === 'tactical_knife') {
      return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Starter melee (Tactical Knife) cannot be removed.' };
    }
    const mDef = MELEE_WEAPONS.find((m) => m.id === itemId);
    const list = prof.unlockedMeleeWeapons ?? ['tactical_knife'];
    if (!list.includes(itemId)) {
      return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Player does not own this melee weapon.' };
    }
    prof.unlockedMeleeWeapons = list.filter((id) => id !== itemId);
    if (prof.equippedMeleeWeapon === itemId) {
      prof.equippedMeleeWeapon = 'tactical_knife';
      unequipped = true;
    }
    removedLabel = mDef?.name ?? itemId;
  } else if (category === 'meleeSkin') {
    if (itemId === 'steel_edge') {
      return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Starter melee skin (Brushed Steel) cannot be removed.' };
    }
    const msDef = MELEE_SKINS.find((s) => s.id === itemId);
    const list = prof.unlockedMeleeSkins ?? ['steel_edge'];
    if (!list.includes(itemId)) {
      return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Player does not own this melee skin.' };
    }
    prof.unlockedMeleeSkins = list.filter((id) => id !== itemId);
    if (prof.equippedMeleeSkin === itemId) {
      prof.equippedMeleeSkin = 'steel_edge';
      unequipped = true;
    }
    removedLabel = msDef?.name ?? itemId;
  } else if (category === 'skin') {
    if (itemId === 'cobalt_striker') {
      return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Starter suit (Cobalt Striker) cannot be removed.' };
    }
    const sDef = SKINS.find((s) => s.id === itemId);
    if (!prof.unlockedSkins.includes(itemId)) {
      return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Player does not own this skin.' };
    }
    prof.unlockedSkins = prof.unlockedSkins.filter((id) => id !== itemId);
    if (prof.equippedSkin === itemId) {
      prof.equippedSkin = 'cobalt_striker';
      const baseSkin = getSkinById('cobalt_striker');
      prof.customization.topColor = baseSkin.primary;
      prof.customization.accentColor = baseSkin.accent;
      unequipped = true;
    }
    removedLabel = sDef?.name ?? itemId;
  } else if (category === 'weaponSkin') {
    if (itemId === 'cyber_cyan') {
      return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Starter weapon skin (Cyber Cyan) cannot be removed.' };
    }
    const wsDef = WEAPON_SKINS.find((w) => w.id === itemId);
    if (!prof.unlockedWeaponSkins.includes(itemId)) {
      return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Player does not own this weapon skin.' };
    }
    prof.unlockedWeaponSkins = prof.unlockedWeaponSkins.filter((id) => id !== itemId);
    if (prof.equippedWeaponSkin === itemId) {
      prof.equippedWeaponSkin = 'cyber_cyan';
      unequipped = true;
    }
    removedLabel = wsDef?.name ?? itemId;
  } else if (category === 'pet') {
    if (itemId === 'spark_pup') {
      return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Starter pet (Spark Pup) cannot be removed.' };
    }
    const pDef = PETS.find((p) => p.id === itemId);
    if (!prof.unlockedPets.includes(itemId)) {
      return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Player does not own this pet.' };
    }
    prof.unlockedPets = prof.unlockedPets.filter((id) => id !== itemId);
    delete prof.petStars[itemId];
    delete prof.petCopies[itemId];
    delete prof.petVariants[itemId];
    if (prof.equippedPet === itemId) {
      prof.equippedPet = 'spark_pup';
      unequipped = true;
    }
    removedLabel = pDef?.name ?? itemId;
  } else if (category === 'petSkin') {
    if (itemId === 'classic') {
      return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Classic pet skin cannot be removed.' };
    }
    const psDef = PET_SKINS.find((p) => p.id === itemId);
    if (!prof.unlockedPetSkins.includes(itemId)) {
      return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Player does not own this pet skin.' };
    }
    prof.unlockedPetSkins = prof.unlockedPetSkins.filter((id) => id !== itemId);
    if (prof.equippedPetSkin === itemId) {
      prof.equippedPetSkin = 'classic';
      unequipped = true;
    }
    removedLabel = psDef?.name ?? itemId;
  } else if (category === 'accessory') {
    if (itemId === 'none') {
      return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Base slot cannot be removed.' };
    }
    const aDef = ACCESSORIES.find((a) => a.id === itemId);
    if (!prof.unlockedAccessories.includes(itemId as AccessoryId)) {
      return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Player does not own this accessory.' };
    }
    prof.unlockedAccessories = prof.unlockedAccessories.filter((id) => id !== itemId);
    if (prof.customization.accessory === itemId) {
      prof.customization.accessory = 'none';
      unequipped = true;
    }
    removedLabel = aDef?.name ?? itemId;
  } else if (category === 'outfit') {
    if (itemId === 'jacket') {
      return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Starter outfit (Tactical Jacket) cannot be removed.' };
    }
    const oDef = OUTFIT_SHOP.find((o) => o.id === itemId);
    const list = prof.unlockedOutfits ?? ['jacket'];
    if (!list.includes(itemId as OutfitType)) {
      return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Player does not own this outfit.' };
    }
    prof.unlockedOutfits = list.filter((id) => id !== itemId);
    if (prof.customization.outfitType === itemId) {
      prof.customization.outfitType = prof.unlockedOutfits[0] ?? 'jacket';
      unequipped = true;
    }
    removedLabel = oDef?.name ?? itemId;
  } else if (category === 'trail') {
    if (itemId === 'cyan_streak') {
      return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Starter trail (Cyan Streak) cannot be removed.' };
    }
    const tDef = TRAILS.find((t) => t.id === itemId);
    if (!prof.unlockedTrails.includes(itemId)) {
      return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Player does not own this trail.' };
    }
    prof.unlockedTrails = prof.unlockedTrails.filter((id) => id !== itemId);
    if (prof.equippedTrail === itemId) {
      prof.equippedTrail = 'cyan_streak';
      unequipped = true;
    }
    removedLabel = tDef?.name ?? itemId;
  } else if (category === 'ability') {
    const abDef = ABILITIES.find((a) => a.id === itemId);
    if (abDef?.starter) {
      return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Starter abilities cannot be removed.' };
    }
    if (!prof.unlockedAbilities.includes(itemId as AbilityId)) {
      return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Player does not own this ability.' };
    }
    prof.unlockedAbilities = prof.unlockedAbilities.filter((id) => id !== itemId);
    delete prof.abilityLevels[itemId];
    if (prof.equippedAbilities.includes(itemId as AbilityId)) {
      const replacement = DEFAULT_SAVE.equippedAbilities.find((s) => !prof.equippedAbilities.includes(s)) ?? 'dash';
      prof.equippedAbilities = prof.equippedAbilities.map((id) => (id === itemId ? replacement : id));
      unequipped = true;
    }
    removedLabel = abDef?.name ?? itemId;
  } else if (category === 'enchantment') {
    if (itemId === 'none') {
      return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Base slot cannot be removed.' };
    }
    const eDef = ENCHANTMENTS.find((e) => e.id === itemId);
    const list = prof.unlockedEnchantments ?? ['none'];
    if (!list.includes(itemId)) {
      return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Player does not own this enchantment.' };
    }
    prof.unlockedEnchantments = list.filter((id) => id !== itemId);
    if (prof.equippedWeaponEnchant === itemId) {
      prof.equippedWeaponEnchant = 'none';
      unequipped = true;
    }
    if (prof.equippedArmorEnchant === itemId) {
      prof.equippedArmorEnchant = 'none';
      unequipped = true;
    }
    removedLabel = eDef?.name ?? itemId;
  } else if (category === 'spell') {
    if (itemId === 'arcane_bolt') {
      return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Starter spell (Damage Bolt) cannot be removed.' };
    }
    const spDef = SPELLS.find((s) => s.id === itemId);
    const list = prof.unlockedSpells ?? ['arcane_bolt'];
    if (!list.includes(itemId as SpellId)) {
      return { ok: false, save: prof, removedLabel: '', unequipped: false, error: 'Player does not own this spell.' };
    }
    prof.unlockedSpells = list.filter((id) => id !== itemId);
    removedLabel = spDef?.name ?? itemId;
  }

  const saved = await commitAdminProfileEdit(key, prof);
  return { ok: true, save: saved, removedLabel, unequipped };
}

export type AdminGrantPackCategory =
  | 'all_weapons'
  | 'all_melee'
  | 'all_gun_skins'
  | 'all_char_skins'
  | 'all_pets'
  | 'all_evo_godly'
  | 'all_abilities'
  | 'all_cosmetics'
  | 'all_peak_items'
  | 'admin_slayer'
  | 'armor_max';

export type AdminGrantItemType =
  | 'weapon'
  | 'meleeWeapon'
  | 'meleeSkin'
  | 'weaponSkin'
  | 'skin'
  | 'pet'
  | 'petSkin'
  | 'crate'
  | 'egg';

export function applyOwnerPackToSave(prof: SaveData, category: AdminGrantPackCategory): string {
  const unlockAllGuns = () => {
    prof.unlockedWeapons = [...new Set([...(prof.unlockedWeapons ?? ['rifle']), ...WEAPONS.map((w) => w.id)])];
  };
  const unlockAllMelee = () => {
    prof.unlockedMeleeWeapons = [...new Set([...(prof.unlockedMeleeWeapons ?? ['tactical_knife']), ...MELEE_WEAPONS.map((m) => m.id)])];
    prof.unlockedMeleeSkins = [...new Set([...(prof.unlockedMeleeSkins ?? ['steel_edge']), ...MELEE_SKINS.map((s) => s.id)])];
  };
  const unlockAllGunSkins = () => {
    prof.unlockedWeaponSkins = [...new Set([...(prof.unlockedWeaponSkins ?? ['cyber_cyan']), ...WEAPON_SKINS.map((w) => w.id)])];
  };
  const unlockAllCharSkins = () => {
    prof.unlockedSkins = [...new Set([...(prof.unlockedSkins ?? ['cobalt_striker']), ...SKINS.map((s) => s.id)])];
  };
  const unlockAllPetsAndSkins = () => {
    prof.unlockedPets = [...new Set([...(prof.unlockedPets ?? ['spark_pup']), ...PETS.map((p) => p.id)])];
    prof.petStars = prof.petStars ?? {};
    prof.petCopies = prof.petCopies ?? {};
    prof.petVariants = prof.petVariants ?? {};
    for (const p of PETS) {
      prof.petStars[p.id] = Math.max(prof.petStars[p.id] ?? 1, p.ownerKillOnly ? 3 : 3);
      prof.petCopies[p.id] = Math.max(prof.petCopies[p.id] ?? 1, 5);
      if (!prof.petVariants[p.id]) {
        prof.petVariants[p.id] = p.ownerKillOnly ? 'Golden' : 'Normal';
      }
    }
    prof.unlockedPetSkins = [...new Set([...(prof.unlockedPetSkins ?? ['classic']), ...PET_SKINS.map((s) => s.id)])];
  };

  if (category === 'all_weapons') {
    unlockAllGuns();
    prof.equippedWeapon = 'evo_singularity';
    return 'All 59+ Guns (incl. Godly & EVO Guns)';
  }
  if (category === 'all_melee') {
    unlockAllMelee();
    prof.equippedMeleeWeapon = 'evo_voidblade';
    prof.equippedMeleeSkin = 'evo_astral_blade';
    return 'All 55+ Melee Weapons & Melee Skins (incl. EVO Voidblade)';
  }
  if (category === 'all_gun_skins') {
    unlockAllGunSkins();
    prof.equippedWeaponSkin = 'evo_vortex_core';
    return 'All Gun Skins (incl. Godly & EVO Skins)';
  }
  if (category === 'all_char_skins') {
    unlockAllCharSkins();
    prof.equippedSkin = 'evo_apex_sovereign';
    return 'All Character Suits & Aura Skins (incl. Godly & EVO)';
  }
  if (category === 'all_pets') {
    unlockAllPetsAndSkins();
    prof.equippedPet = 'evo_chronos_dragon';
    prof.equippedPetSkin = 'evo_prism_aura';
    return 'All Pets (incl. EVO Pets & Sovereign Sentinel) + All Pet Skins';
  }
  if (category === 'all_evo_godly') {
    const evoGodlyGuns = WEAPONS.filter((w) => w.rarity === 'Evo' || w.rarity === 'Godly').map((w) => w.id);
    const evoGodlyMelee = MELEE_WEAPONS.filter((m) => m.rarity === 'Evo' || m.rarity === 'Godly').map((m) => m.id);
    const evoGodlyMSkins = MELEE_SKINS.filter((s) => s.rarity === 'Evo' || s.rarity === 'Godly').map((s) => s.id);
    const evoGodlyWSkins = WEAPON_SKINS.filter((w) => w.rarity === 'Evo' || w.rarity === 'Godly').map((w) => w.id);
    const evoGodlySkins = SKINS.filter((s) => s.rarity === 'Evo' || s.rarity === 'Godly').map((s) => s.id);
    const elitePets = PETS.filter((p) => p.id.startsWith('evo_') || p.ownerKillOnly).map((p) => p.id);
    prof.unlockedWeapons = [...new Set([...(prof.unlockedWeapons ?? ['rifle']), ...evoGodlyGuns])];
    prof.unlockedMeleeWeapons = [...new Set([...(prof.unlockedMeleeWeapons ?? ['tactical_knife']), ...evoGodlyMelee])];
    prof.unlockedMeleeSkins = [...new Set([...(prof.unlockedMeleeSkins ?? ['steel_edge']), ...evoGodlyMSkins])];
    prof.unlockedWeaponSkins = [...new Set([...(prof.unlockedWeaponSkins ?? ['cyber_cyan']), ...evoGodlyWSkins])];
    prof.unlockedSkins = [...new Set([...(prof.unlockedSkins ?? ['cobalt_striker']), ...evoGodlySkins])];
    prof.unlockedPets = [...new Set([...(prof.unlockedPets ?? ['spark_pup']), ...elitePets])];
    prof.petStars = prof.petStars ?? {};
    prof.petCopies = prof.petCopies ?? {};
    prof.petVariants = prof.petVariants ?? {};
    for (const pid of elitePets) {
      prof.petStars[pid] = Math.max(prof.petStars[pid] ?? 1, 3);
      prof.petCopies[pid] = Math.max(prof.petCopies[pid] ?? 1, 5);
      if (!prof.petVariants[pid]) prof.petVariants[pid] = pid === 'sovereign_hydra' ? 'Golden' : 'Normal';
    }
    prof.unlockedPetSkins = [...new Set([...(prof.unlockedPetSkins ?? ['classic']), 'evo_prism_aura', 'pet_admin_slayer'])];
    prof.equippedWeapon = 'evo_singularity';
    prof.equippedMeleeWeapon = 'evo_voidblade';
    prof.equippedMeleeSkin = 'evo_astral_blade';
    prof.equippedWeaponSkin = 'evo_vortex_core';
    prof.equippedSkin = 'evo_apex_sovereign';
    prof.equippedPet = 'evo_chronos_dragon';
    prof.equippedPetSkin = 'evo_prism_aura';
    return 'All Godly & EVO Guns, Melee, Skins, Pets & Owner-Slayer Pet';
  }
  if (category === 'all_abilities') {
    prof.unlockedAbilities = ABILITIES.map((a) => a.id);
    for (const ab of prof.unlockedAbilities) prof.abilityLevels[ab] = Math.max(prof.abilityLevels[ab] ?? 1, 5);
    return 'All Abilities (Lv.5)';
  }
  if (category === 'all_cosmetics') {
    unlockAllCharSkins();
    unlockAllGunSkins();
    prof.unlockedMeleeSkins = [...new Set([...(prof.unlockedMeleeSkins ?? ['steel_edge']), ...MELEE_SKINS.map((s) => s.id)])];
    prof.unlockedPetSkins = [...new Set([...(prof.unlockedPetSkins ?? ['classic']), ...PET_SKINS.map((s) => s.id)])];
    prof.unlockedOutfits = OUTFIT_SHOP.map((o) => o.id);
    prof.unlockedAccessories = ACCESSORIES.map((a) => a.id);
    prof.unlockedTrails = TRAILS.map((t) => t.id);
    prof.unlockedEnchantments = [...new Set([...(prof.unlockedEnchantments ?? ['none']), ...ENCHANTMENTS.map((e) => e.id)])];
    prof.unlockedSpells = [...new Set<SpellId>([...(prof.unlockedSpells ?? ['arcane_bolt']), ...SPELLS.map((sp) => sp.id)])];
    return 'All Cosmetics, Suits, Gun/Melee/Pet Skins, Outfits, Trails & Accessories';
  }
  if (category === 'admin_slayer') {
    prof.unlockedSkins = [...new Set([...prof.unlockedSkins, 'admin_slayer'])];
    prof.unlockedWeaponSkins = [...new Set([...prof.unlockedWeaponSkins, 'admin_slayer_gun'])];
    prof.unlockedPetSkins = [...new Set([...prof.unlockedPetSkins, 'pet_admin_slayer'])];
    prof.unlockedTrails = [...new Set([...prof.unlockedTrails, 'admin_slayer_trail'])];
    prof.unlockedBadges = [...new Set([...prof.unlockedBadges, 'badge_admin_slayer'])];
    prof.unlockedTitles = [...new Set([...(prof.unlockedTitles ?? ['vortex_rookie']), 'admin_slayer'])];
    prof.unlockedPets = [...new Set([...prof.unlockedPets, 'sovereign_hydra'])];
    prof.petStars = prof.petStars ?? {};
    prof.petCopies = prof.petCopies ?? {};
    prof.petVariants = prof.petVariants ?? {};
    prof.petStars.sovereign_hydra = Math.max(prof.petStars.sovereign_hydra ?? 1, 3);
    prof.petCopies.sovereign_hydra = Math.max(prof.petCopies.sovereign_hydra ?? 1, 3);
    if (!prof.petVariants.sovereign_hydra || prof.petVariants.sovereign_hydra === 'Normal') {
      prof.petVariants.sovereign_hydra = 'Golden';
    }
    return 'Owner-Slayer Exclusive Set + Sovereign Sentinel Pet';
  }
  if (category === 'armor_max') {
    prof.armorTier = 5;
    prof.plateTier = 4;
    return 'Max Armor Rig (Tier 5) & Fortress Plates (Tier 4)';
  }
  // all_peak_items
  unlockAllGuns();
  unlockAllMelee();
  unlockAllGunSkins();
  unlockAllCharSkins();
  unlockAllPetsAndSkins();
  prof.unlockedOutfits = OUTFIT_SHOP.map((o) => o.id);
  prof.unlockedAccessories = ACCESSORIES.map((a) => a.id);
  prof.unlockedTrails = TRAILS.map((t) => t.id);
  prof.unlockedAbilities = ABILITIES.map((a) => a.id);
  for (const ab of prof.unlockedAbilities) prof.abilityLevels[ab] = 5;
  prof.unlockedEnchantments = [...new Set([...(prof.unlockedEnchantments ?? ['none']), ...ENCHANTMENTS.map((e) => e.id)])];
  prof.unlockedSpells = [...new Set<SpellId>([...(prof.unlockedSpells ?? ['arcane_bolt']), ...SPELLS.map((sp) => sp.id)])];
  prof.unlockedBadges = [...new Set([...(prof.unlockedBadges ?? ['badge_contender']), 'badge_admin_slayer'])];
  prof.unlockedTitles = [...new Set([...(prof.unlockedTitles ?? ['vortex_rookie']), 'admin_slayer'])];
  prof.armorTier = 5;
  prof.plateTier = 4;
  return 'ALL PEAK UPDATE ITEMS (Guns, Melee, Skins, Pets, Pet Skins, Abilities & Max Gear)';
}

export async function grantProfileItemAdmin(
  nickname: string,
  category: AdminGrantPackCategory,
): Promise<SaveData | null> {
  const key = findProfileKeyCaseInsensitive(sanitizeNickname(nickname));
  if (!key) return null;
  const prof = normalizeSave(cachedProfileStore.profiles[key]);
  applyOwnerPackToSave(prof, category);
  return commitAdminProfileEdit(key, prof);
}

export async function grantPackToPlayerAdmin(
  rawNickname: string,
  category: AdminGrantPackCategory,
  senderName = 'ARENA OWNER',
): Promise<{ ok: boolean; save: SaveData | null; queuedMail?: boolean; label: string; error?: string }> {
  if (!isNicknameValid(rawNickname)) {
    return { ok: false, save: null, label: '', error: 'Enter a valid player nickname (2-14 chars).' };
  }
  const clean = sanitizeNickname(rawNickname);
  const key = findProfileKeyCaseInsensitive(clean);
  if (key && cachedProfileStore.profiles[key]) {
    const prof = normalizeSave(cachedProfileStore.profiles[key]);
    const label = applyOwnerPackToSave(prof, category);
    const isSelf = cachedProfileStore.activeNickname.toLowerCase() === key.toLowerCase();
    if (!isSelf) {
      prof.mailbox = [
        {
          id: `mail_owner_pack_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          ts: Date.now(),
          from: senderName,
          fromTag: 'OWNER',
          type: 'system' as const,
          title: 'Owner Pack Granted!',
          body: `The Owner granted your account: ${label}! Already unlocked in your inventory.`,
          read: false,
          claimed: true,
        },
        ...(prof.mailbox ?? []),
      ].slice(0, 40);
    }
    const saved = await commitAdminProfileEdit(key, prof);
    return { ok: true, save: saved, queuedMail: false, label };
  }

  // Fallback: queue into pendingMail so if that player signs in / registers later, they can claim it
  const temp = normalizeSave(DEFAULT_SAVE);
  const label = applyOwnerPackToSave(temp, category);
  await sendMailToPlayer(clean, {
    from: senderName,
    fromTag: 'OWNER',
    type: 'gift',
    title: 'Owner Pack Gift!',
    body: `The Owner sent you: ${label}! Claim to unlock all items.`,
    gift: { ownerPack: category },
  });
  return { ok: true, save: null, queuedMail: true, label };
}

export async function grantEvoCoresAdmin(
  rawNickname: string,
  amount: number,
): Promise<{ ok: boolean; save: SaveData | null; error?: string }> {
  if (!isNicknameValid(rawNickname)) {
    return { ok: false, save: null, error: 'Enter a valid player nickname (2-14 chars).' };
  }
  const clean = sanitizeNickname(rawNickname);
  const key = findProfileKeyCaseInsensitive(clean);
  if (!key || !cachedProfileStore.profiles[key]) {
    return { ok: false, save: null, error: `Player "${clean}" not found in saved profiles.` };
  }
  const prof = normalizeSave(cachedProfileStore.profiles[key]);
  prof.evoCores = Math.max(0, (prof.evoCores ?? 0) + Math.floor(amount));
  const saved = await commitAdminProfileEdit(key, prof);
  return { ok: true, save: saved };
}

export async function maxEvoLevelsAdmin(
  rawNickname: string,
): Promise<{ ok: boolean; save: SaveData | null; error?: string }> {
  if (!isNicknameValid(rawNickname)) {
    return { ok: false, save: null, error: 'Enter a valid player nickname (2-14 chars).' };
  }
  const clean = sanitizeNickname(rawNickname);
  const key = findProfileKeyCaseInsensitive(clean);
  if (!key || !cachedProfileStore.profiles[key]) {
    return { ok: false, save: null, error: `Player "${clean}" not found in saved profiles.` };
  }
  const prof = normalizeSave(cachedProfileStore.profiles[key]);
  if (!prof.evoGunLevels) prof.evoGunLevels = {};
  if (!prof.evoSkinLevels) prof.evoSkinLevels = {};
  for (const w of WEAPONS) {
    if (w.isEvo || w.rarity === 'Evo') {
      prof.evoGunLevels[w.id] = 7;
    }
  }
  for (const s of SKINS) {
    if (s.rarity === 'Evo' || s.specialFx === 'evo') {
      prof.evoSkinLevels[s.id] = 7;
    }
  }
  const saved = await commitAdminProfileEdit(key, prof);
  return { ok: true, save: saved };
}

export async function grantSingleItemAdmin(
  rawNickname: string,
  itemType: AdminGrantItemType,
  itemId: string,
  equip = true,
  senderName = 'ARENA OWNER',
): Promise<{ ok: boolean; save: SaveData | null; queuedMail?: boolean; label: string; rolledRarity?: string; error?: string }> {
  if (!isNicknameValid(rawNickname)) {
    return { ok: false, save: null, label: '', error: 'Enter a valid player nickname (2-14 chars).' };
  }
  const clean = sanitizeNickname(rawNickname);
  const key = findProfileKeyCaseInsensitive(clean);

  // If profile does not exist locally, queue direct gift (crates/eggs roll immediately on behalf of target)
  if (!key || !cachedProfileStore.profiles[key]) {
    const gift: MailMessage['gift'] = {};
    let label = itemId;
    let rolledRarity: string | undefined;

    if (itemType === 'weapon') {
      const w = getWeaponById(itemId);
      gift.weaponId = w.id;
      label = `${w.name} (${w.rarity ?? 'Common'})`;
    } else if (itemType === 'meleeWeapon') {
      const m = getMeleeWeaponById(itemId);
      gift.meleeWeaponId = m.id;
      label = `${m.name} (${m.rarity})`;
    } else if (itemType === 'meleeSkin') {
      const ms = getMeleeSkinById(itemId);
      gift.meleeSkinId = ms.id;
      label = `${ms.name} (Melee Skin)`;
    } else if (itemType === 'weaponSkin') {
      const ws = getWeaponSkinById(itemId);
      gift.weaponSkinId = ws.id;
      label = `${ws.name} (Gun Skin)`;
    } else if (itemType === 'skin') {
      const s = getSkinById(itemId);
      gift.skinId = s.id;
      label = `${s.name} (Suit)`;
    } else if (itemType === 'pet') {
      const p = getPetById(itemId);
      gift.petId = p.id;
      label = `${p.name} (Pet)`;
    } else if (itemType === 'petSkin') {
      const ps = getPetSkinById(itemId);
      gift.petSkinId = ps.id;
      label = `${ps.name} (Pet Skin)`;
    } else if (itemType === 'crate') {
      const crate = CRATES.find((c) => c.id === itemId);
      if (!crate) return { ok: false, save: null, label: '', error: 'Crate not found.' };
      const rar = rollRarityFromOdds(crate.odds);
      rolledRarity = rar;
      if (crate.category === 'evo_gun') {
        const pool = WEAPONS.filter((w) => (w.rarity ?? 'Common') === rar);
        const picked = pool[Math.floor(Math.random() * pool.length)] ?? WEAPONS[WEAPONS.length - 1];
        gift.weaponId = picked.id;
        label = `${crate.name} -> ${picked.name} (${rar})`;
      } else if (crate.category === 'melee') {
        if (Math.random() < 0.7) {
          const pool = MELEE_WEAPONS.filter((m) => m.rarity === rar);
          const picked = pool[Math.floor(Math.random() * pool.length)] ?? MELEE_WEAPONS[0];
          gift.meleeWeaponId = picked.id;
          label = `${crate.name} -> ${picked.name} (${rar})`;
        } else {
          const pool = MELEE_SKINS.filter((s) => s.rarity === rar);
          const picked = pool[Math.floor(Math.random() * pool.length)] ?? MELEE_SKINS[0];
          gift.meleeSkinId = picked.id;
          label = `${crate.name} -> ${picked.name} (${rar})`;
        }
      } else if (crate.category === 'gun_skin' || (crate.category === 'evo_skin' && Math.random() < 0.55) || (crate.category === 'char_skin' && Math.random() < 0.4)) {
        const pool = WEAPON_SKINS.filter((ws) => !ws.battlePassOnly && !ws.adminKillOnly && (ws.rarity ?? 'Common') === rar);
        const fallback = WEAPON_SKINS.filter((ws) => !ws.battlePassOnly && !ws.adminKillOnly && ws.rarity !== 'Evo' && ws.rarity !== 'Godly');
        const list = pool.length > 0 ? pool : fallback;
        const picked = list[Math.floor(Math.random() * list.length)] ?? WEAPON_SKINS[0];
        gift.weaponSkinId = picked.id;
        label = `${crate.name} -> ${picked.name} (${picked.rarity ?? rar})`;
      } else {
        const pool = SKINS.filter((s) => !s.battlePassOnly && !s.adminKillOnly && !s.tournamentOnly && (s.rarity ?? 'Common') === rar);
        const fallback = SKINS.filter((s) => !s.battlePassOnly && !s.adminKillOnly && !s.tournamentOnly && s.rarity !== 'Evo' && s.rarity !== 'Godly');
        const list = pool.length > 0 ? pool : fallback;
        const picked = list[Math.floor(Math.random() * list.length)] ?? SKINS[0];
        gift.skinId = picked.id;
        label = `${crate.name} -> ${picked.name} (${picked.rarity ?? rar})`;
      }
    } else if (itemType === 'egg') {
      const egg = getEggById(itemId);
      const hatched = rollEggPet(egg);
      gift.petId = hatched.id;
      rolledRarity = hatched.rarity;
      label = `${egg.name} -> ${hatched.name} (${hatched.rarity})`;
    }

    await sendMailToPlayer(clean, {
      from: senderName,
      fromTag: 'OWNER',
      type: 'gift',
      title: 'Owner Item Grant!',
      body: `The Owner gifted you ${label}!`,
      gift,
    });
    return { ok: true, save: null, queuedMail: true, label, rolledRarity };
  }

  const prof = normalizeSave(cachedProfileStore.profiles[key]);
  let label = '';
  let rolledRarity: string | undefined;

  if (itemType === 'weapon') {
    const w = WEAPONS.find((x) => x.id === itemId);
    if (!w) return { ok: false, save: prof, label: '', error: 'Weapon not found.' };
    if (!prof.unlockedWeapons.includes(w.id)) prof.unlockedWeapons.push(w.id);
    if (equip) prof.equippedWeapon = w.id;
    label = `${w.name} (${w.rarity ?? 'Common'})`;
    rolledRarity = w.rarity;
  } else if (itemType === 'meleeWeapon') {
    const m = MELEE_WEAPONS.find((x) => x.id === itemId);
    if (!m) return { ok: false, save: prof, label: '', error: 'Melee weapon not found.' };
    if (!prof.unlockedMeleeWeapons) prof.unlockedMeleeWeapons = ['tactical_knife'];
    if (!prof.unlockedMeleeWeapons.includes(m.id)) prof.unlockedMeleeWeapons.push(m.id);
    if (equip) prof.equippedMeleeWeapon = m.id;
    label = `${m.name} (${m.rarity})`;
    rolledRarity = m.rarity;
  } else if (itemType === 'meleeSkin') {
    const ms = MELEE_SKINS.find((x) => x.id === itemId);
    if (!ms) return { ok: false, save: prof, label: '', error: 'Melee skin not found.' };
    if (!prof.unlockedMeleeSkins) prof.unlockedMeleeSkins = ['steel_edge'];
    if (!prof.unlockedMeleeSkins.includes(ms.id)) prof.unlockedMeleeSkins.push(ms.id);
    if (equip) prof.equippedMeleeSkin = ms.id;
    label = `${ms.name} (${ms.rarity} Melee Skin)`;
    rolledRarity = ms.rarity;
  } else if (itemType === 'weaponSkin') {
    const ws = WEAPON_SKINS.find((x) => x.id === itemId);
    if (!ws) return { ok: false, save: prof, label: '', error: 'Gun skin not found.' };
    if (!prof.unlockedWeaponSkins.includes(ws.id)) prof.unlockedWeaponSkins.push(ws.id);
    if (equip) prof.equippedWeaponSkin = ws.id;
    label = `${ws.name} (${ws.rarity ?? 'Common'} Gun Skin)`;
    rolledRarity = ws.rarity;
  } else if (itemType === 'skin') {
    const s = SKINS.find((x) => x.id === itemId);
    if (!s) return { ok: false, save: prof, label: '', error: 'Suit skin not found.' };
    if (!prof.unlockedSkins.includes(s.id)) prof.unlockedSkins.push(s.id);
    if (equip) {
      prof.equippedSkin = s.id;
      prof.customization.topColor = s.primary;
      prof.customization.accentColor = s.accent;
    }
    label = `${s.name} (${s.rarity ?? 'Common'} Suit)`;
    rolledRarity = s.rarity;
  } else if (itemType === 'pet') {
    const p = PETS.find((x) => x.id === itemId);
    if (!p) return { ok: false, save: prof, label: '', error: 'Pet not found.' };
    prof.petStars = prof.petStars ?? {};
    prof.petCopies = prof.petCopies ?? {};
    prof.petVariants = prof.petVariants ?? {};
    if (!prof.unlockedPets.includes(p.id)) {
      prof.unlockedPets.push(p.id);
      prof.petStars[p.id] = p.ownerKillOnly ? 3 : 1;
      prof.petCopies[p.id] = p.ownerKillOnly ? 3 : 1;
      prof.petVariants[p.id] = p.ownerKillOnly ? 'Golden' : 'Normal';
    } else {
      prof.petStars[p.id] = Math.min(10, (prof.petStars[p.id] ?? 1) + 1);
      prof.petCopies[p.id] = (prof.petCopies[p.id] ?? 1) + 1;
    }
    if (equip) prof.equippedPet = p.id;
    label = `${p.name} (${p.ownerKillOnly ? 'Owner-Kill' : p.rarity} Pet ★${prof.petStars[p.id]})`;
    rolledRarity = p.rarity;
  } else if (itemType === 'petSkin') {
    const ps = PET_SKINS.find((x) => x.id === itemId);
    if (!ps) return { ok: false, save: prof, label: '', error: 'Pet skin not found.' };
    if (!prof.unlockedPetSkins.includes(ps.id)) prof.unlockedPetSkins.push(ps.id);
    if (equip) prof.equippedPetSkin = ps.id;
    label = `${ps.name} (Pet Skin)`;
  } else if (itemType === 'crate') {
    const crate = CRATES.find((c) => c.id === itemId);
    if (!crate) return { ok: false, save: prof, label: '', error: 'Crate not found.' };
    const rar = rollRarityFromOdds(crate.odds);
    rolledRarity = rar;
    if (crate.category === 'evo_gun') {
      const pool = WEAPONS.filter((w) => (w.rarity ?? 'Common') === rar);
      const picked = pool[Math.floor(Math.random() * pool.length)] ?? WEAPONS[WEAPONS.length - 1];
      const isNew = !prof.unlockedWeapons.includes(picked.id);
      if (isNew) prof.unlockedWeapons.push(picked.id);
      else prof.coins += rar === 'Evo' ? 400 : 120;
      label = `${crate.name} → ${picked.name} (${rar}${isNew ? ' · NEW!' : ' · DUP +COINS'})`;
    } else if (crate.category === 'melee') {
      if (Math.random() < 0.7) {
        const pool = MELEE_WEAPONS.filter((m) => m.rarity === rar);
        const picked = pool[Math.floor(Math.random() * pool.length)] ?? MELEE_WEAPONS[0];
        if (!prof.unlockedMeleeWeapons) prof.unlockedMeleeWeapons = ['tactical_knife'];
        const isNew = !prof.unlockedMeleeWeapons.includes(picked.id);
        if (isNew) prof.unlockedMeleeWeapons.push(picked.id);
        else prof.coins += 100;
        label = `${crate.name} → ${picked.name} (${rar}${isNew ? ' · NEW!' : ' · DUP +COINS'})`;
      } else {
        const pool = MELEE_SKINS.filter((s) => s.rarity === rar);
        const picked = pool[Math.floor(Math.random() * pool.length)] ?? MELEE_SKINS[0];
        if (!prof.unlockedMeleeSkins) prof.unlockedMeleeSkins = ['steel_edge'];
        const isNew = !prof.unlockedMeleeSkins.includes(picked.id);
        if (isNew) prof.unlockedMeleeSkins.push(picked.id);
        else prof.coins += 90;
        label = `${crate.name} → ${picked.name} (${rar} Melee Skin${isNew ? ' · NEW!' : ' · DUP +COINS'})`;
      }
    } else if (crate.category === 'gun_skin' || (crate.category === 'evo_skin' && Math.random() < 0.55) || (crate.category === 'char_skin' && Math.random() < 0.4)) {
      const pool = WEAPON_SKINS.filter((ws) => !ws.battlePassOnly && !ws.adminKillOnly && (ws.rarity ?? 'Common') === rar);
      const fallback = WEAPON_SKINS.filter((ws) => !ws.battlePassOnly && !ws.adminKillOnly && ws.rarity !== 'Evo' && ws.rarity !== 'Godly');
      const list = pool.length > 0 ? pool : fallback;
      const picked = list[Math.floor(Math.random() * list.length)] ?? WEAPON_SKINS[0];
      const isNew = !prof.unlockedWeaponSkins.includes(picked.id);
      if (isNew) prof.unlockedWeaponSkins.push(picked.id);
      else prof.coins += rar === 'Evo' ? 350 : 95;
      label = `${crate.name} → ${picked.name} (${picked.rarity ?? rar} Gun Skin${isNew ? ' · NEW!' : ' · DUP +COINS'})`;
    } else {
      const pool = SKINS.filter((s) => !s.battlePassOnly && !s.adminKillOnly && !s.tournamentOnly && (s.rarity ?? 'Common') === rar);
      const fallback = SKINS.filter((s) => !s.battlePassOnly && !s.adminKillOnly && !s.tournamentOnly && s.rarity !== 'Evo' && s.rarity !== 'Godly');
      const list = pool.length > 0 ? pool : fallback;
      const picked = list[Math.floor(Math.random() * list.length)] ?? SKINS[0];
      const isNew = !prof.unlockedSkins.includes(picked.id);
      if (isNew) prof.unlockedSkins.push(picked.id);
      else prof.coins += rar === 'Evo' ? 350 : 95;
      label = `${crate.name} → ${picked.name} (${picked.rarity ?? rar} Suit${isNew ? ' · NEW!' : ' · DUP +COINS'})`;
    }
  } else if (itemType === 'egg') {
    const egg = EGG_TIERS.find((e) => e.id === itemId);
    if (!egg) return { ok: false, save: prof, label: '', error: 'Egg not found.' };
    const hatched = rollEggPet(egg);
    const rolledVar = rollPetVariant();
    prof.eggsOpened = (prof.eggsOpened ?? 0) + 1;
    prof.petStars = prof.petStars ?? {};
    prof.petCopies = prof.petCopies ?? {};
    prof.petVariants = prof.petVariants ?? {};
    const wasOwned = prof.unlockedPets.includes(hatched.id);
    if (!wasOwned) {
      prof.unlockedPets.push(hatched.id);
      prof.petStars[hatched.id] = 1;
      prof.petCopies[hatched.id] = 1;
      prof.petVariants[hatched.id] = rolledVar;
    } else {
      prof.petStars[hatched.id] = Math.min(10, (prof.petStars[hatched.id] ?? 1) + 1);
      prof.petCopies[hatched.id] = (prof.petCopies[hatched.id] ?? 1) + 1;
      if (getPetVariantRank(rolledVar) > getPetVariantRank(prof.petVariants[hatched.id])) {
        prof.petVariants[hatched.id] = rolledVar;
      }
    }
    rolledRarity = hatched.rarity;
    const varTag = rolledVar !== 'Normal' ? `${rolledVar} ` : '';
    label = `${egg.name} → ${varTag}${hatched.name} (${hatched.rarity} ★${prof.petStars[hatched.id]})`;
  }

  const isSelf = cachedProfileStore.activeNickname.toLowerCase() === key.toLowerCase();
  if (!isSelf) {
    prof.mailbox = [
      {
        id: `mail_owner_item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        ts: Date.now(),
        from: senderName,
        fromTag: 'OWNER',
        type: 'system' as const,
        title: 'Owner Item Granted!',
        body: `The Owner granted your account: ${label}! Already unlocked in your inventory.`,
        read: false,
        claimed: true,
      },
      ...(prof.mailbox ?? []),
    ].slice(0, 40);
  }

  const saved = await commitAdminProfileEdit(key, prof);
  return { ok: true, save: saved, queuedMail: false, label, rolledRarity };
}

export async function giftAllProfilesAdmin(coins: number, gems: number): Promise<number> {
  let count = 0;
  for (const key of Object.keys(cachedProfileStore.profiles)) {
    const prof = normalizeSave(cachedProfileStore.profiles[key]);
    prof.coins += Math.max(0, Math.floor(coins));
    prof.gems = (prof.gems ?? 0) + Math.max(0, Math.floor(gems));
    prof.mailbox.unshift({
      id: `mail_admin_${Date.now()}_${count}`,
      ts: Date.now(),
      from: 'ARENA OWNER',
      fromTag: 'OWNER',
      type: 'system',
      title: 'Owner Community Drop!',
      body: `The Owner gifted all operatives +${coins} Coins and +${gems} Gems directly!`,
      read: false,
      claimed: true,
    });
    prof.mailbox = prof.mailbox.slice(0, 40);
    cachedProfileStore.profiles[key] = prof;
    await writeStorageKey(getProfileStorageKey(key), prof);
    count++;
  }
  await persistMetaOnly();
  return count;
}

export async function sendMailToPlayer(
  rawTargetNickname: string,
  draft: Omit<MailMessage, 'id' | 'ts' | 'read' | 'claimed'>,
): Promise<{ ok: boolean; error?: string; deliveredToSavedProfile: boolean }> {
  if (!isNicknameValid(rawTargetNickname)) {
    return { ok: false, error: 'Enter a valid recipient Arcade Nickname (2–14 chars).', deliveredToSavedProfile: false };
  }
  const clean = sanitizeNickname(rawTargetNickname);
  const msg: MailMessage = {
    ...draft,
    id: `mail_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    ts: Date.now(),
    read: false,
    claimed: false,
  };
  const key = findProfileKeyCaseInsensitive(clean);
  if (key && cachedProfileStore.profiles[key]) {
    const prof = cachedProfileStore.profiles[key];
    prof.mailbox = [msg, ...(prof.mailbox ?? [])].slice(0, 40);
    await writeStorageKey(getProfileStorageKey(key), prof);
    await persistMetaOnly();
    return { ok: true, deliveredToSavedProfile: true };
  }
  if (!cachedProfileStore.pendingMail) cachedProfileStore.pendingMail = {};
  const lk = clean.toLowerCase();
  cachedProfileStore.pendingMail[lk] = [msg, ...(cachedProfileStore.pendingMail[lk] ?? [])].slice(0, 40);
  await persistMetaOnly();
  return { ok: true, deliveredToSavedProfile: false };
}

export async function deliverPendingMailToSave(save: SaveData): Promise<SaveData> {
  const lk = save.nickname.toLowerCase();
  const pending = cachedProfileStore.pendingMail?.[lk];
  if (!pending || pending.length === 0) return save;
  const existing = new Set((save.mailbox ?? []).map((m) => m.id));
  for (const m of pending) {
    if (!existing.has(m.id)) save.mailbox.unshift(m);
  }
  save.mailbox = save.mailbox.slice(0, 40);
  delete cachedProfileStore.pendingMail![lk];
  await persistSaveData(save);
  return save;
}

function findProfileKeyCaseInsensitive(clean: string): string | null {
  const lower = clean.toLowerCase();
  for (const key of Object.keys(cachedProfileStore.profiles)) {
    if (key.toLowerCase() === lower) return key;
  }
  return null;
}

export function isNicknameTaken(rawNickname: string): boolean {
  const clean = sanitizeNickname(rawNickname);
  return findProfileKeyCaseInsensitive(clean) !== null;
}

export async function createArcadeAccount(
  rawNickname: string,
  rawPin: string,
  bodyStyle: BodyStyle = 'male',
): Promise<{ ok: true; save: SaveData } | { ok: false; error: string }> {
  await ensureStoreHydrated();
  if (!isNicknameValid(rawNickname)) {
    return { ok: false, error: 'Nickname must be 2–14 letters/numbers (_ or -).' };
  }
  const clean = sanitizeNickname(rawNickname);
  if (isPlayerBanned(clean)) {
    return { ok: false, error: `Nickname "${clean}" is banned from Vortex Apex.` };
  }
  if (findProfileKeyCaseInsensitive(clean) !== null) {
    return {
      ok: false,
      error: `Nickname "${clean}" is already taken! Two players cannot share a name.`,
    };
  }
  const pin = rawPin.trim();
  if (!/^\d{4}$/.test(pin)) {
    return { ok: false, error: 'Please set a valid 4-digit numeric Arcade PIN.' };
  }

  const created = normalizeSave(DEFAULT_SAVE);
  created.nickname = clean;
  created.arcadeTag = makeArcadeTag(clean);
  created.pin = '';
  created.pinHash = hashPin(clean, pin);
  created.recoveryCode = generateRecoveryCode();
  created.dailyBountiesDate = getTodayDateKey();
  created.dailyBounties = generateDailyBounties(created.dailyBountiesDate);
  if (bodyStyle === 'female') {
    created.customization.bodyStyle = 'female';
    created.customization.outfitType = 'dress';
    created.customization.pantsType = 'skirt';
    created.customization.hairHelmet = 'ponytail';
    created.customization.topColor = 0xff3b9a;
    created.customization.accentColor = 0xffd62e;
  }
  cachedProfileStore.profiles[clean] = created;
  cachedProfileStore.activeNickname = clean;
  const copy = structuredClone(created);
  writeRawFallback(SAVE_KEY, wrapSignedEnvelope(copy));
  writeRawFallback(getProfileStorageKey(clean), wrapSignedEnvelope(copy));
  writeRawFallback(PROFILES_KEY, wrapSignedEnvelope(cachedProfileStore));
  void persistSaveData(copy);
  return { ok: true, save: copy };
}

async function tryLoadSingleProfileByNickname(clean: string): Promise<string | null> {
  const key = findProfileKeyCaseInsensitive(clean);
  if (key) return key;
  const lsRaw = readLocalStorageJson(getProfileStorageKey(clean));
  if (lsRaw !== null && lsRaw !== undefined) {
    const res = unwrapSignedEnvelope<Partial<SaveData>>(lsRaw);
    if (res.ok && res.data && typeof res.data === 'object') {
      const norm = normalizeSave(res.data);
      if (norm.nickname.toLowerCase() === clean.toLowerCase()) {
        cachedProfileStore.profiles[norm.nickname] = norm;
        return norm.nickname;
      }
    }
  }
  if (!window.pillowfort?.storage) return null;
  const cands = await readStorageCandidates(getProfileStorageKey(clean), Math.min(PLATFORM_READ_TIMEOUT_MS, 250));
  for (const cand of cands) {
    const res = unwrapSignedEnvelope<Partial<SaveData>>(cand);
    if (res.ok && res.data && typeof res.data === 'object') {
      const norm = normalizeSave(res.data);
      if (norm.nickname.toLowerCase() === clean.toLowerCase()) {
        cachedProfileStore.profiles[norm.nickname] = norm;
        return norm.nickname;
      }
    }
  }
  return null;
}

export async function signInArcadeAccount(
  rawNickname: string,
  rawPin: string,
): Promise<{ ok: true; save: SaveData } | { ok: false; error: string }> {
  await ensureStoreHydrated();
  if (!isNicknameValid(rawNickname)) {
    return { ok: false, error: 'Enter a valid Arcade Nickname (2–14 chars).' };
  }
  const clean = sanitizeNickname(rawNickname);
  if (isPlayerBanned(clean)) {
    return {
      ok: false,
      error: `Account "${clean}" is banned by the Arena Owner.`,
    };
  }
  const key = await tryLoadSingleProfileByNickname(clean);
  if (!key) {
    return {
      ok: false,
      error: `No account named "${clean}" found. Switch to Create Account to register!`,
    };
  }
  const profile = cachedProfileStore.profiles[key];
  const pin = rawPin.trim();
  if (!/^\d{4}$/.test(pin)) {
    return { ok: false, error: 'Enter your 4-digit Arcade PIN.' };
  }
  if (!verifyPinAgainstProfile(profile, pin)) {
    const isDefaultZero = verifyPinAgainstProfile(profile, '0000');
    return {
      ok: false,
      error: isDefaultZero
        ? 'Incorrect PIN! (Default legacy account PIN is 0000)'
        : 'Incorrect 4-digit Arcade PIN.',
    };
  }
  cachedProfileStore.activeNickname = key;
  const copy = normalizeSave(profile);
  writeRawFallback(SAVE_KEY, wrapSignedEnvelope(copy));
  writeRawFallback(getProfileStorageKey(copy.nickname), wrapSignedEnvelope(copy));
  writeRawFallback(PROFILES_KEY, wrapSignedEnvelope(cachedProfileStore));
  void deliverPendingMailToSave(copy);
  void persistSaveData(copy);
  return { ok: true, save: copy };
}

export function getRemainingUsernameChanges(save: SaveData): { remaining: number; nextResetMs: number | null } {
  const now = Date.now();
  const recent = (save.usernameChangeTimestamps ?? []).filter((ts) => now - ts < SEVEN_DAYS_MS);
  const remaining = Math.max(0, 2 - recent.length);
  if (remaining > 0 || recent.length === 0) return { remaining, nextResetMs: null };
  const oldest = Math.min(...recent);
  return { remaining: 0, nextResetMs: Math.max(0, oldest + SEVEN_DAYS_MS - now) };
}

export async function changeArcadeUsername(
  currentSave: SaveData,
  newRawNick: string,
): Promise<{ ok: true; save: SaveData; remaining: number } | { ok: false; error: string }> {
  await ensureStoreHydrated();
  if (!isNicknameValid(newRawNick)) {
    return { ok: false, error: 'New username must be 2–14 letters/numbers (_ or -).' };
  }
  const clean = sanitizeNickname(newRawNick);
  if (clean.toLowerCase() === currentSave.nickname.toLowerCase()) {
    return { ok: false, error: 'That is already your active username!' };
  }
  if (findProfileKeyCaseInsensitive(clean) !== null) {
    return { ok: false, error: `Username "${clean}" is already taken!` };
  }

  const now = Date.now();
  const recent = (currentSave.usernameChangeTimestamps ?? []).filter((ts) => now - ts < SEVEN_DAYS_MS);
  if (recent.length >= 2) {
    const oldest = Math.min(...recent);
    const hoursLeft = Math.ceil((oldest + SEVEN_DAYS_MS - now) / (60 * 60 * 1000));
    return {
      ok: false,
      error: `Weekly limit reached (2 changes per 7 days). Try again in ~${hoursLeft}h.`,
    };
  }

  const oldKey = findProfileKeyCaseInsensitive(currentSave.nickname) ?? currentSave.nickname;
  delete cachedProfileStore.profiles[oldKey];

  if (cachedProfileStore.appointedAdmins) {
    cachedProfileStore.appointedAdmins = cachedProfileStore.appointedAdmins.map((a) =>
      a.toLowerCase() === oldKey.toLowerCase() ? clean : a,
    );
  }

  const updated: SaveData = structuredClone(currentSave);
  updated.nickname = clean;
  updated.arcadeTag = makeArcadeTag(clean);
  updated.usernameChangeTimestamps = [...recent, now];
  if (verifyPinAgainstProfile(currentSave, '0000')) {
    updated.pinHash = hashPin(clean, '0000');
  }
  cachedProfileStore.profiles[clean] = updated;
  cachedProfileStore.activeNickname = clean;
  await persistSaveData(updated);
  return { ok: true, save: updated, remaining: 2 - updated.usernameChangeTimestamps.length };
}

export async function changeAccountPin(
  currentSave: SaveData,
  currentPin: string,
  newPin: string,
): Promise<{ ok: true; save: SaveData } | { ok: false; error: string }> {
  if (!verifyPinAgainstProfile(currentSave, currentPin)) {
    return { ok: false, error: 'Current 4-digit PIN does not match!' };
  }
  const cleanNew = newPin.trim();
  if (!/^\d{4}$/.test(cleanNew)) {
    return { ok: false, error: 'New PIN must be exactly 4 digits (0–9).' };
  }
  const updated = structuredClone(currentSave);
  updated.pin = '';
  updated.pinHash = hashPin(updated.nickname, cleanNew);
  await persistSaveData(updated);
  return { ok: true, save: updated };
}

export async function resetPinWithRecoveryCode(
  rawNickname: string,
  recoveryCode: string,
  newPin: string,
): Promise<{ ok: true; save: SaveData } | { ok: false; error: string }> {
  await ensureStoreHydrated();
  if (!isNicknameValid(rawNickname)) {
    return { ok: false, error: 'Enter a valid Arcade Nickname.' };
  }
  const clean = sanitizeNickname(rawNickname);
  const key = await tryLoadSingleProfileByNickname(clean);
  if (!key) {
    return { ok: false, error: `No account named "${clean}" found.` };
  }
  const profile = cachedProfileStore.profiles[key];
  const code = recoveryCode.trim().toUpperCase();
  if (!code || code !== profile.recoveryCode.toUpperCase()) {
    return { ok: false, error: 'Invalid Recovery Code! Check the code saved in your Account tab.' };
  }
  const cleanNew = newPin.trim();
  if (!/^\d{4}$/.test(cleanNew)) {
    return { ok: false, error: 'New PIN must be exactly 4 digits.' };
  }
  const updated = normalizeSave(profile);
  updated.pin = '';
  updated.pinHash = hashPin(updated.nickname, cleanNew);
  cachedProfileStore.profiles[key] = updated;
  cachedProfileStore.activeNickname = key;
  await persistSaveData(updated);
  return { ok: true, save: updated };
}

export async function regenerateRecoveryCode(currentSave: SaveData): Promise<SaveData> {
  const updated = structuredClone(currentSave);
  updated.recoveryCode = generateRecoveryCode();
  await persistSaveData(updated);
  return updated;
}

export function registerAutoSave(getSave: () => SaveData): () => void {
  const shouldPersistSnapshot = (): boolean => sessionMutated || loadedExistingSave;

  const buildSnapshotEntries = (includeLocalBlobs: boolean): Record<string, SignedEnvelope<unknown>> | undefined => {
    if (!shouldPersistSnapshot()) return undefined;
    const current = getSave();
    current.schemaVersion = CURRENT_SCHEMA_VERSION;
    current.pin = '';
    const clean = sanitizeNickname(current.nickname);
    current.nickname = clean;
    cachedProfileStore.activeNickname = clean;
    cachedProfileStore.profiles[clean] = structuredClone(current);

    const saveEnv = wrapSignedEnvelope(current);
    const indexEnv = wrapSignedEnvelope(buildAccountIndexPayload(cachedProfileStore));
    const fullMeta = buildMetaPayload(cachedProfileStore, false);
    const cloudMeta =
      JSON.stringify(fullMeta).length <= 42000 ? fullMeta : buildMetaPayload(cachedProfileStore, true);
    const metaEnv = wrapSignedEnvelope(cloudMeta);

    const entries: Record<string, SignedEnvelope<unknown>> = {
      [SAVE_KEY]: saveEnv,
      [getProfileStorageKey(clean)]: saveEnv,
      [ACCOUNTS_INDEX_KEY]: indexEnv,
      [META_KEY]: metaEnv,
    };
    if (includeLocalBlobs) {
      const storeEnv = wrapSignedEnvelope(cachedProfileStore);
      entries[PROFILES_KEY] = storeEnv;
      entries[PROFILES_BACKUP_KEY] = storeEnv;
    }
    return entries;
  };

  const flushSync = () => {
    try {
      const entries = buildSnapshotEntries(true);
      if (!entries) return;
      for (const [k, v] of Object.entries(entries)) {
        writeRawFallback(k, v);
        void writeIdbKey(k, v);
      }
    } catch {
      // Ignore flush error
    }
  };
  window.addEventListener('pagehide', flushSync);
  window.addEventListener('beforeunload', flushSync);

  const storage = window.pillowfort?.storage;
  const unsubPlatform = storage?.onAutoSave
    ? storage.onAutoSave(
        () => buildSnapshotEntries(false),
        { intervalMs: 10000 },
      )
    : () => {};

  return () => {
    window.removeEventListener('pagehide', flushSync);
    window.removeEventListener('beforeunload', flushSync);
    unsubPlatform();
  };
}

export function setTouchControls(controls: Record<string, unknown> | null): void {
  try {
    window.pillowfort?.gamepad?.setControls(controls);
  } catch {
    // Ignore when gamepad bridge is absent
  }
}

const sessionKickedPlayers = new Set<string>();

export function kickPlayerForSession(rawNickname: string): string[] {
  if (isPermanentOwner(rawNickname)) {
    return getSessionKickedPlayers();
  }
  const clean = sanitizeNickname(rawNickname);
  if (clean && !isPermanentOwner(clean)) {
    sessionKickedPlayers.add(clean.toLowerCase());
  }
  return getSessionKickedPlayers();
}

export function unkickPlayerForSession(rawNickname: string): string[] {
  const clean = sanitizeNickname(rawNickname);
  if (clean) {
    sessionKickedPlayers.delete(clean.toLowerCase());
  }
  return getSessionKickedPlayers();
}

export function isPlayerKickedForSession(rawNickname: string): boolean {
  if (isPermanentOwner(rawNickname)) return false;
  const clean = sanitizeNickname(rawNickname);
  if (!clean) return false;
  return sessionKickedPlayers.has(clean.toLowerCase());
}

export function getSessionKickedPlayers(): string[] {
  return [...sessionKickedPlayers].filter((n) => !isPermanentOwner(n));
}
