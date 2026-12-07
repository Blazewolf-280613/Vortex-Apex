import { AudioManager } from './audio';
import {
  DEFAULT_CAREER_STATS,
  DEFAULT_WEAPON_MASTERY,
  addPlayerXp,
  generateDailyBounties,
  getClanUpgradeBonuses,
  getTodayDateKey,
} from './data/catalog';
import { GameEngine } from './game/engine';
import {
  hasLoadedExistingSave,
  hydrateRemoteSaveInBackground,
  loadSaveData,
  loadSaveDataSync,
  markSessionMutated,
  persistSaveData,
  recordBotMatchStats,
  recordTowerFloor,
  registerAutoSave,
} from './platform';
import type { GameHandle, MatchSummary, SaveData, WeaponId } from './types';
import { HudController } from './ui/hud';

function ensureTodayBounties(save: SaveData): void {
  const today = getTodayDateKey();
  if (save.dailyBountiesDate !== today || !Array.isArray(save.dailyBounties) || save.dailyBounties.length === 0) {
    save.dailyBountiesDate = today;
    save.dailyBounties = generateDailyBounties(today);
  }
}

function checkDailyLoginStreak(save: SaveData): { awarded: boolean; streak: number; canClaimCalendar: boolean } {
  const today = getTodayDateKey();
  if (save.lastLoginDate !== today) {
    const prevDate = save.lastLoginDate ? new Date(`${save.lastLoginDate}T00:00:00`) : null;
    const nowDate = new Date(`${today}T00:00:00`);
    const dayDiff = prevDate && Number.isFinite(prevDate.getTime())
      ? Math.round((nowDate.getTime() - prevDate.getTime()) / (24 * 60 * 60 * 1000))
      : 99;
    save.dailyStreak = dayDiff === 1 ? ((save.dailyStreak ?? 0) % 7) + 1 : 1;
    save.lastLoginDate = today;
    return { awarded: true, streak: save.dailyStreak, canClaimCalendar: save.dailyClaimedDate !== today };
  }
  return { awarded: false, streak: save.dailyStreak ?? 1, canClaimCalendar: save.dailyClaimedDate !== today };
}

async function bootstrap(): Promise<void> {
  let save: SaveData = await Promise.race([
    loadSaveData(650),
    new Promise<SaveData>((resolve) => {
      window.setTimeout(() => resolve(loadSaveDataSync()), 900);
    }),
  ]);
  ensureTodayBounties(save);
  const dailyLogin = checkDailyLoginStreak(save);
  const audio = new AudioManager(
    save.muted,
    save.settings?.announcerEnabled ?? true,
    save.settings?.announcerVolume ?? 0.85,
  );
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  let userSessionLocked = false;

  const getSave = () => save;
  const setSave = (nextSave: SaveData) => {
    userSessionLocked = true;
    markSessionMutated();
    save = nextSave;
    ensureTodayBounties(save);
    audio.setMuted(save.muted);
    audio.setAnnouncerEnabled(save.settings?.announcerEnabled ?? true);
    audio.setAnnouncerVolume(save.settings?.announcerVolume ?? 0.85);
  };

  const persistNow = (_syncImmediate = false) => {
    markSessionMutated();
    void persistSaveData(save);
  };

  const onMatchResult = (summary: MatchSummary) => {
    ensureTodayBounties(save);
    if (summary.mode === 'training') {
      persistNow();
      return;
    }
    const clanBonus = getClanUpgradeBonuses(save);
    const finalCoins = Math.round(summary.coinsEarned * clanBonus.coinGemsMult);
    const finalGems = Math.round((summary.gemsEarned ?? 0) * clanBonus.coinGemsMult);
    summary.coinsEarned = finalCoins;
    summary.gemsEarned = finalGems;

    save.coins += finalCoins;
    save.gems = (save.gems ?? 0) + finalGems;
    save.seasonXp += summary.seasonXpEarned;
    const xpGained = summary.xpEarned ?? Math.round(summary.seasonXpEarned * 1.15 + summary.elims * 18);
    summary.xpEarned = xpGained;
    const lvlRes = addPlayerXp(save, xpGained);

    save.mmr = summary.newMmr;
    save.matches += 1;
    save.totalElims += summary.elims;
    if (summary.victory) save.wins += 1;

    // Career stats tracking
    const cs = save.careerStats ?? (save.careerStats = structuredClone(DEFAULT_CAREER_STATS));
    cs.totalDamage += summary.damageDealt;
    cs.totalHeadshots += summary.headshots;
    cs.totalShotsFired += summary.shotsFired;
    cs.totalShotsHit += summary.shotsHit;
    cs.totalDistanceM += summary.distanceTraveled;
    cs.totalAbilitiesUsed += summary.abilitiesUsed;
    cs.bestKillStreak = Math.max(cs.bestKillStreak, summary.peakKillStreak);
    cs.totalPlatesUsed += summary.platesUsed;
    cs.totalAssists += summary.assists;

    // Weapon mastery progression
    const wm = save.weaponMastery ?? (save.weaponMastery = structuredClone(DEFAULT_WEAPON_MASTERY));
    if (summary.weaponElims) {
      for (const [wid, count] of Object.entries(summary.weaponElims)) {
        const w = wid as WeaponId;
        const rec = wm[w] ?? (wm[w] = { xp: 0, level: 1, elims: 0 });
        const kills = Number(count) || 0;
        rec.elims += kills;
        rec.xp += kills * 35 + 15;
        rec.level = Math.min(10, 1 + Math.floor(rec.xp / 100));
      }
    }

    // Match history log (keep latest 15)
    if (!Array.isArray(save.matchHistory)) save.matchHistory = [];
    save.matchHistory.unshift({
      ts: Date.now(),
      mode: summary.mode,
      mapId: summary.mapId,
      placement: summary.placement,
      totalPlayers: summary.totalPlayers,
      elims: summary.elims,
      damage: summary.damageDealt,
      accuracyPct: summary.accuracyPct,
      victory: summary.victory,
    });
    if (save.matchHistory.length > 15) save.matchHistory.length = 15;

    // Auto-unlock Titles
    if (!Array.isArray(save.unlockedTitles)) save.unlockedTitles = ['vortex_rookie'];
    const grantTitle = (tid: string) => {
      if (!save.unlockedTitles!.includes(tid)) save.unlockedTitles!.push(tid);
    };
    if (cs.totalHeadshots >= 15) grantTitle('sharpshooter');
    if (save.matches >= 5) grantTitle('zone_survivor');
    if (save.wins >= 3) grantTitle('arena_victor');
    if (save.totalElims >= 30) grantTitle('apex_slayer');
    if (save.mmr >= 1850 || (save.dailyStreak ?? 1) >= 7) grantTitle('vortex_legend');

    // Achievement stats tracking
    save.achievementStats.maxCombo = Math.max(save.achievementStats.maxCombo, summary.bestCombo);
    save.achievementStats.maxSurvivalSec = Math.max(save.achievementStats.maxSurvivalSec, summary.survivalTimeSec);
    if (!save.achievementStats.mapsPlayed.includes(summary.mapId)) {
      save.achievementStats.mapsPlayed.push(summary.mapId);
    }

    // Update Daily Bounties progress
    for (const b of save.dailyBounties) {
      if (b.claimed) continue;
      if (b.type === 'elims') b.progress = Math.min(b.target, b.progress + summary.elims);
      else if (b.type === 'wins' && summary.victory) b.progress = Math.min(b.target, b.progress + 1);
      else if (b.type === 'damage') b.progress = Math.min(b.target, b.progress + summary.damageDealt);
      else if (b.type === 'combo') b.progress = Math.min(b.target, Math.max(b.progress, summary.bestCombo));
      else if (b.type === 'matches') b.progress = Math.min(b.target, b.progress + 1);
    }

    // Award Clan XP & update Clan Quest progress
    if (save.clanId) {
      const gainedXp = 45 + summary.elims * 20 + (summary.victory ? 75 : 0);
      if (save.customClan && save.clanId === save.customClan.id) {
        save.customClan.xp += gainedXp;
        if (summary.victory) save.customClan.wins += 1;
      } else {
        save.clanXpOverrides[save.clanId] = (save.clanXpOverrides[save.clanId] ?? 0) + gainedXp;
      }
    }
    for (const q of save.clanQuests) {
      if (q.claimed) continue;
      if (q.id.startsWith('q_elims')) q.progress = Math.min(q.target, q.progress + summary.elims);
      else if (q.id.startsWith('q_matches')) q.progress = Math.min(q.target, q.progress + 1);
      else if (q.id.startsWith('q_win') && summary.victory) q.progress = Math.min(q.target, q.progress + 1);
    }

    if (summary.botStats && summary.botStats.length > 0) {
      void recordBotMatchStats(summary.botStats);
    }
    if (summary.towerCleared && summary.towerFloor) {
      void recordTowerFloor(save.nickname, summary.towerFloor, save.mmr);
    }

    if (lvlRes.leveledUp) {
      audio.play('rank_up');
      setTimeout(() => {
        engine.emit('broadcast', {
          kind: 'server',
          title: `⭐ LEVEL UP! LV.${lvlRes.newLevel}`,
          message: `+${lvlRes.coinsReward} COINS & +${lvlRes.gemsReward} GEMS${lvlRes.ticketsReward ? ` & +${lvlRes.ticketsReward} SPIN TICKET` : ''}!`,
        });
      }, 650);
    }

    persistNow(true);
  };

  const engine = new GameEngine(canvas, audio, getSave, onMatchResult);

  engine.on('towerFloorCleared', ({ floor, coinsEarned, gemsEarned, evoCoresEarned, xpEarned }) => {
    ensureTodayBounties(save);
    const clanBonus = getClanUpgradeBonuses(save);
    const finalCoins = Math.round(coinsEarned * clanBonus.coinGemsMult);
    const finalGems = Math.round(gemsEarned * clanBonus.coinGemsMult);
    save.coins += finalCoins;
    save.gems = (save.gems ?? 0) + finalGems;
    save.evoCores = (save.evoCores ?? 0) + evoCoresEarned;
    save.seasonXp += Math.round(xpEarned * 0.8);
    addPlayerXp(save, xpEarned);
    save.bestTowerFloor = Math.max(save.bestTowerFloor ?? 1, floor);
    for (const b of save.dailyBounties) {
      if (b.claimed) continue;
      if (b.type === 'wins') b.progress = Math.min(b.target, b.progress + 1);
      else if (b.type === 'matches') b.progress = Math.min(b.target, b.progress + 1);
    }
    void recordTowerFloor(save.nickname, floor, save.mmr);
    persistNow(true);
  });

  engine.on('supplyDropClaimed', ({ coins }) => {
    ensureTodayBounties(save);
    save.coins += coins;
    save.gems = (save.gems ?? 0) + 5;
    addPlayerXp(save, 35);
    save.achievementStats.supplyDropsOpened += 1;
    for (const b of save.dailyBounties) {
      if (!b.claimed && b.type === 'supply_drops') {
        b.progress = Math.min(b.target, b.progress + 1);
      }
    }
    persistNow();
  });

  engine.on('barrierShattered', () => {
    ensureTodayBounties(save);
    save.achievementStats.barriersShattered += 1;
    for (const b of save.dailyBounties) {
      if (!b.claimed && b.type === 'barriers') {
        b.progress = Math.min(b.target, b.progress + 1);
      }
    }
    persistNow();
  });

  engine.on('bountyEliminated', ({ gemsEarned }) => {
    ensureTodayBounties(save);
    save.gems = (save.gems ?? 0) + gemsEarned;
    save.achievementStats.bountiesClaimed += 1;
    addPlayerXp(save, 45);
    persistNow();
    audio.play('jackpot');
  });

  engine.on('adminBossEliminated', (bossName) => {
    save.adminKills = (save.adminKills ?? 0) + 1;
    let newlyUnlocked = false;
    if (!save.unlockedSkins.includes('admin_slayer')) {
      save.unlockedSkins.push('admin_slayer');
      newlyUnlocked = true;
    }
    if (!save.unlockedWeaponSkins.includes('admin_slayer_gun')) {
      save.unlockedWeaponSkins.push('admin_slayer_gun');
      newlyUnlocked = true;
    }
    if (!save.unlockedPetSkins.includes('pet_admin_slayer')) {
      save.unlockedPetSkins.push('pet_admin_slayer');
      newlyUnlocked = true;
    }
    if (!save.unlockedTrails.includes('admin_slayer_trail')) {
      save.unlockedTrails.push('admin_slayer_trail');
      newlyUnlocked = true;
    }
    if (!save.unlockedBadges.includes('badge_admin_slayer')) {
      save.unlockedBadges.push('badge_admin_slayer');
      newlyUnlocked = true;
    }
    if (!Array.isArray(save.unlockedTitles)) save.unlockedTitles = ['vortex_rookie'];
    if (!save.unlockedTitles.includes('admin_slayer')) {
      save.unlockedTitles.push('admin_slayer');
      newlyUnlocked = true;
    }
    if (!save.unlockedPets.includes('sovereign_hydra')) {
      save.unlockedPets.push('sovereign_hydra');
      save.petStars = save.petStars ?? {};
      save.petCopies = save.petCopies ?? {};
      save.petVariants = save.petVariants ?? {};
      save.petStars.sovereign_hydra = 3;
      save.petCopies.sovereign_hydra = 3;
      save.petVariants.sovereign_hydra = 'Golden';
      newlyUnlocked = true;
    }
    save.coins += 300;
    save.gems = (save.gems ?? 0) + 35;
    save.spinTickets = (save.spinTickets ?? 0) + 1;
    save.seasonXp += 150;
    addPlayerXp(save, 180);
    save.mmr += 35;
    persistNow();
    audio.play('jackpot');
    engine.emit('broadcast', {
      kind: 'god',
      title: `👑 ${bossName} ELIMINATED!`,
      message: newlyUnlocked
        ? 'EXCLUSIVE OWNER-SLAYER PET (SOVEREIGN SENTINEL ★3) + ADMIN SET +300 COINS +35 GEMS!'
        : 'OWNER-SLAYER BOUNTY: +300 COINS · +35 GEMS · +35 RP · +1 SPIN TICKET!',
    });
  });

  const hud = new HudController(engine, audio, getSave, setSave, persistNow);
  hud.refreshLobbyMeta();
  registerAutoSave(getSave);
  if (hasLoadedExistingSave() && dailyLogin.awarded) {
    persistNow();
  }

  hydrateRemoteSaveInBackground(
    getSave,
    (merged) => {
      setSave(merged);
      engine.refreshLoadout();
      hud.refreshLobbyMeta();
    },
    () => !userSessionLocked && engine.getGameStateSnapshot().screen === 'title',
  );

  const gameHandle: GameHandle = Object.freeze({
    get state() {
      return engine.getGameStateSnapshot();
    },
    sim(seconds: number) {
      engine.sim(seconds);
    },
    pause() {
      engine.pause();
    },
    resume() {
      engine.resume();
    },
    triggerOvertime() {
      engine.triggerOvertime();
    },
    triggerDashRoll() {
      engine.triggerDashRoll();
    },
    triggerInspect() {
      engine.triggerWeaponInspect();
    },
    setMap(mapId) {
      engine.setMap(mapId);
    },
    setWeapon(weaponId) {
      engine.setWeapon(weaponId);
    },
    spawnSupplyDrop() {
      engine.spawnSupplyDropAdmin();
    },
    setDropSpecial(enabled: boolean) {
      engine.setDropSpecial(enabled);
    },
  });

  try {
    Object.defineProperty(window, 'game', {
      value: gameHandle,
      writable: false,
      configurable: false,
      enumerable: true,
    });
  } catch {
    window.game = gameHandle;
  }

  await engine.init();
  hud.refreshLobbyMeta();
}

void bootstrap();
