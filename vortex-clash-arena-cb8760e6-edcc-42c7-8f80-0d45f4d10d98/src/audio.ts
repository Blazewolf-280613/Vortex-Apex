import { Howl, Howler } from 'howler';

export type SfxName =
  | 'shoot'
  | 'shoot_shotgun'
  | 'shoot_sniper'
  | 'shoot_smg'
  | 'shoot_pistol'
  | 'hit'
  | 'crit'
  | 'vortex'
  | 'dash'
  | 'shockwave'
  | 'explosion'
  | 'grenade_throw'
  | 'frost'
  | 'shield'
  | 'shield_break'
  | 'beam'
  | 'shatter'
  | 'heal'
  | 'plate'
  | 'reload'
  | 'footstep'
  | 'jump'
  | 'land'
  | 'elim'
  | 'victory'
  | 'egg_roll'
  | 'egg_hatch'
  | 'spin_tick'
  | 'jackpot'
  | 'gem'
  | 'rank_up'
  | 'spell_bolt'
  | 'spell_hex'
  | 'spell_surge'
  | 'enchant'
  | 'evo_fire'
  | 'melee_slash'
  | 'ui';

export type AnnouncerCue =
  | 'elim'
  | 'double_kill'
  | 'triple_kill'
  | 'mega_kill'
  | 'rampage'
  | 'overtime'
  | 'tourney_start'
  | 'tourney_finals'
  | 'tourney_win'
  | 'victory';

const ANNOUNCER_FILES: Record<AnnouncerCue, { src: string; text: string; priority: number }> = {
  elim: { src: 'assets/audio/announcer_elim.wav', text: 'Elimination!', priority: 1 },
  double_kill: { src: 'assets/audio/announcer_double_kill.wav', text: 'Double Kill!', priority: 2 },
  triple_kill: { src: 'assets/audio/announcer_triple_kill.wav', text: 'Triple Kill!', priority: 3 },
  mega_kill: { src: 'assets/audio/announcer_mega_kill.wav', text: 'Mega Kill! Unstoppable!', priority: 4 },
  rampage: { src: 'assets/audio/announcer_rampage.wav', text: 'Rampage! Total Vortex Apex dominance!', priority: 5 },
  overtime: { src: 'assets/audio/announcer_overtime.wav', text: 'Final Overtime! Sky vortexes inbound!', priority: 4 },
  tourney_start: { src: 'assets/audio/announcer_tourney_start.wav', text: 'Tournament round start! Enter Vortex Apex!', priority: 4 },
  tourney_finals: { src: 'assets/audio/announcer_tourney_finals.wav', text: 'Grand Finals! Vortex Apex Championship begins!', priority: 5 },
  tourney_win: { src: 'assets/audio/announcer_tourney_win.wav', text: 'Tournament victory! Vortex Apex Champion crowned!', priority: 6 },
  victory: { src: 'assets/audio/announcer_victory.wav', text: 'Vortex Apex victory! Last operative standing!', priority: 6 },
};

const SYNTH_SFX = new Set<SfxName>(['spell_bolt', 'spell_hex', 'spell_surge', 'enchant', 'evo_fire', 'melee_slash']);

const SFX_FILES: Record<Exclude<SfxName, 'spell_bolt' | 'spell_hex' | 'spell_surge' | 'enchant' | 'evo_fire' | 'melee_slash'>, { src: string; vol: number }> = {
  shoot: { src: 'assets/audio/sfx_shoot.wav', vol: 0.36 },
  shoot_shotgun: { src: 'assets/audio/sfx_shoot_shotgun.wav', vol: 0.44 },
  shoot_sniper: { src: 'assets/audio/sfx_shoot_sniper.wav', vol: 0.48 },
  shoot_smg: { src: 'assets/audio/sfx_shoot_smg.wav', vol: 0.3 },
  shoot_pistol: { src: 'assets/audio/sfx_shoot_pistol.wav', vol: 0.36 },
  hit: { src: 'assets/audio/sfx_hit.wav', vol: 0.44 },
  crit: { src: 'assets/audio/sfx_crit.wav', vol: 0.48 },
  vortex: { src: 'assets/audio/sfx_vortex.wav', vol: 0.55 },
  dash: { src: 'assets/audio/sfx_dash.wav', vol: 0.48 },
  shockwave: { src: 'assets/audio/sfx_shockwave.wav', vol: 0.56 },
  explosion: { src: 'assets/audio/sfx_explosion.wav', vol: 0.62 },
  grenade_throw: { src: 'assets/audio/sfx_grenade_throw.wav', vol: 0.46 },
  frost: { src: 'assets/audio/sfx_frost.wav', vol: 0.54 },
  shield: { src: 'assets/audio/sfx_shield.wav', vol: 0.52 },
  shield_break: { src: 'assets/audio/sfx_shield_break.wav', vol: 0.58 },
  beam: { src: 'assets/audio/sfx_beam.wav', vol: 0.58 },
  shatter: { src: 'assets/audio/sfx_shatter.wav', vol: 0.52 },
  heal: { src: 'assets/audio/sfx_heal.wav', vol: 0.55 },
  plate: { src: 'assets/audio/sfx_plate.wav', vol: 0.52 },
  reload: { src: 'assets/audio/sfx_reload.wav', vol: 0.45 },
  footstep: { src: 'assets/audio/sfx_footstep.wav', vol: 0.22 },
  jump: { src: 'assets/audio/sfx_jump.wav', vol: 0.35 },
  land: { src: 'assets/audio/sfx_land.wav', vol: 0.42 },
  elim: { src: 'assets/audio/sfx_elim.wav', vol: 0.58 },
  victory: { src: 'assets/audio/sfx_victory.wav', vol: 0.65 },
  egg_roll: { src: 'assets/audio/sfx_egg_roll.wav', vol: 0.45 },
  egg_hatch: { src: 'assets/audio/sfx_egg_hatch.wav', vol: 0.68 },
  spin_tick: { src: 'assets/audio/sfx_spin_tick.wav', vol: 0.42 },
  jackpot: { src: 'assets/audio/sfx_jackpot.wav', vol: 0.7 },
  gem: { src: 'assets/audio/sfx_gem.wav', vol: 0.52 },
  rank_up: { src: 'assets/audio/sfx_rank_up.wav', vol: 0.72 },
  ui: { src: 'assets/audio/sfx_ui.wav', vol: 0.4 },
};

export class AudioManager {
  private bgm: Howl | null = null;
  private sfx = new Map<SfxName, Howl>();
  private announcerClips = new Map<AnnouncerCue, Howl>();
  private unlocked = false;
  private muted = false;
  private announcerEnabled = true;
  private announcerVolume = 0.85;
  private activeAnnounceTimer = 0;
  private activeAnnouncePriority = 0;
  private lastPlayed = new Map<SfxName, number>();

  constructor(initialMuted = false, announcerEnabled = true, announcerVolume = 0.85) {
    this.muted = initialMuted;
    this.announcerEnabled = announcerEnabled;
    this.announcerVolume = Math.max(0, Math.min(1, announcerVolume));
    Howler.mute(this.muted);

    this.bgm = new Howl({
      src: ['assets/audio/bgm_arena.mp3'],
      loop: true,
      volume: 0.28,
      preload: true,
    });

    (Object.keys(SFX_FILES) as Array<keyof typeof SFX_FILES>).forEach((name) => {
      const cfg = SFX_FILES[name];
      this.sfx.set(
        name,
        new Howl({
          src: [cfg.src],
          volume: cfg.vol,
          preload: true,
        }),
      );
    });

    (Object.keys(ANNOUNCER_FILES) as AnnouncerCue[]).forEach((cue) => {
      const cfg = ANNOUNCER_FILES[cue];
      this.announcerClips.set(
        cue,
        new Howl({
          src: [cfg.src],
          volume: this.announcerVolume,
          preload: true,
        }),
      );
    });
  }

  unlockAndPlayBgm(): void {
    if (!this.unlocked) {
      this.unlocked = true;
      if (this.bgm && !this.bgm.playing()) {
        this.bgm.play();
      }
    }
  }

  play(name: SfxName, rateJitter = 0.08): void {
    if (this.muted || !this.unlocked) return;
    const now = performance.now();
    const prev = this.lastPlayed.get(name) ?? 0;
    if ((name === 'hit' || name === 'crit') && now - prev < 45) return;
    if (name.startsWith('shoot') && now - prev < 48) return;
    if (name === 'footstep' && now - prev < 160) return;
    if (name === 'spin_tick' && now - prev < 35) return;
    this.lastPlayed.set(name, now);

    if (SYNTH_SFX.has(name)) {
      this.playSynthSfx(name);
      return;
    }

    const sound = this.sfx.get(name);
    if (!sound) return;
    const id = sound.play();
    if (rateJitter > 0) {
      sound.rate(1 + (Math.random() * 2 - 1) * rateJitter, id);
    }
  }

  /**
   * Plays a tiered hit or critical-hit audio cue that scales across weapon rarities
   * (Common/Standard, Rare, Epic, Legendary, Mythic, Godly/Apex/Evo) and Evo levels (Lv. 1-7).
   */
  playWeaponHit(opts: {
    crit: boolean;
    rarity?: string;
    evoLevel?: number;
    elim?: boolean;
  }): void {
    if (this.muted || !this.unlocked) return;
    const now = performance.now();
    const key: SfxName = opts.crit ? 'crit' : 'hit';
    const prev = this.lastPlayed.get(key) ?? 0;
    if (now - prev < 42) return;
    this.lastPlayed.set(key, now);

    // Map rarity to tier index 0..5
    const tierMap: Record<string, number> = {
      Common: 0,
      Rare: 1,
      Epic: 2,
      Legendary: 3,
      Mythic: 4,
      Godly: 5,
      Evo: 5,
    };
    const tier = tierMap[opts.rarity ?? 'Common'] ?? 0;
    const evoLv = Math.max(0, Math.min(7, Math.floor(opts.evoLevel ?? 0)));
    const evoNorm = evoLv > 0 ? (evoLv - 1) / 6 : 0; // 0..1 across Lv.1..7

    // 1. Base sample impact with subtle tier pitch shaping
    const baseSound = this.sfx.get(opts.crit ? 'crit' : 'hit');
    if (baseSound) {
      const id = baseSound.play();
      const baseRate = opts.crit
        ? 0.98 + tier * 0.032 + evoNorm * 0.08 + (Math.random() - 0.5) * 0.04
        : 0.94 + tier * 0.025 + evoNorm * 0.06 + (Math.random() - 0.5) * 0.05;
      baseSound.rate(baseRate, id);
    }

    // 2. WebAudio layered tier & evolution harmonic signature + unmistakable crit chime
    try {
      const ctx = Howler.ctx as AudioContext | null;
      if (!ctx) return;
      if (ctx.state === 'suspended') void ctx.resume();
      const t = ctx.currentTime;
      const dest = Howler.masterGain ?? ctx.destination;

      const tone = (
        type: OscillatorType,
        f0: number,
        f1: number,
        dur: number,
        peak: number,
        delay = 0,
      ) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f0, t + delay);
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + delay + dur);
        gain.gain.setValueAtTime(0.0001, t + delay);
        gain.gain.linearRampToValueAtTime(peak, t + delay + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + dur);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t + delay);
        osc.stop(t + delay + dur + 0.015);
      };

      // Body impact punch (scales deeper and tighter on higher tiers)
      const bodyFreq = 185 - tier * 10 - evoNorm * 14;
      const bodyGain = 0.08 + tier * 0.014 + evoNorm * 0.03;
      tone('triangle', bodyFreq, 52, 0.075 + tier * 0.008, bodyGain, 0);

      // Tier-specific non-crit hit signature
      if (!opts.crit) {
        if (tier === 0) {
          // Standard: crisp tactical tick
          tone('triangle', 760, 420, 0.055, 0.065, 0);
        } else if (tier === 1) {
          // Rare: clean electric snap
          tone('triangle', 980, 560, 0.07, 0.085, 0);
          tone('sine', 1320, 880, 0.06, 0.045, 0.006);
        } else if (tier === 2) {
          // Epic: plasma bite
          tone('sawtooth', 520, 260, 0.08, 0.065, 0);
          tone('sine', 1180, 1480, 0.085, 0.075, 0.005);
        } else if (tier === 3) {
          // Legendary: golden resonant chime-hit
          tone('triangle', 1046, 1318, 0.095, 0.09, 0);
          tone('sine', 1568, 1760, 0.11, 0.065, 0.01);
        } else if (tier === 4) {
          // Mythic: cosmic dual-harmonic snap
          tone('sine', 1318, 1661, 0.11, 0.095, 0);
          tone('triangle', 1975, 2489, 0.12, 0.07, 0.012);
          tone('sine', 120, 48, 0.11, 0.11, 0);
        } else {
          // Apex / Godly / Evo: rich crystalline harmonic strike
          const evoLift = 1 + evoNorm * 0.22;
          tone('sine', 1397 * evoLift, 1760 * evoLift, 0.12 + evoNorm * 0.05, 0.105, 0);
          tone('triangle', 2093 * evoLift, 2637 * evoLift, 0.13 + evoNorm * 0.05, 0.08, 0.014);
          tone('sine', 135, 45, 0.13, 0.13, 0);
          if (evoLv >= 4) {
            tone('sine', 2794 * evoLift, 3136 * evoLift, 0.14, 0.055 + evoNorm * 0.03, 0.025);
          }
          if (evoLv >= 6) {
            tone('triangle', 3520, 4186, 0.16, 0.05, 0.038);
          }
        }
      } else {
        // CRITICAL HIT: unmistakable crisp metallic ping + harmonic chime scaling with tier & Evo Lv.1-7
        const tierPitch = 1 + tier * 0.055 + evoNorm * 0.14;
        const critIntensity = 1 + tier * 0.08 + evoNorm * 0.22;
        const decay = 0.13 + tier * 0.022 + evoNorm * 0.065;

        // Sharp metallic transient click (instant headshot readability)
        tone('square', 2200 * tierPitch, 1400 * tierPitch, 0.032, 0.075 * critIntensity, 0);

        // Primary crystalline headshot ping (high-pitched metallic bell)
        tone('sine', 1760 * tierPitch, 1865 * tierPitch, decay, 0.15 * critIntensity, 0.004);
        // Ascending fifth harmonic chime (unmistakable crit signature)
        tone('triangle', 2637 * tierPitch, 2794 * tierPitch, decay * 1.15, 0.115 * critIntensity, 0.022);

        // Tier 2+ (Epic & above): shimmering octave overtone
        if (tier >= 2 || evoLv >= 2) {
          tone('sine', 3520 * tierPitch, 3729 * tierPitch, decay * 1.25, 0.075 * critIntensity, 0.038);
        }
        // Tier 4+ (Mythic / Apex / Evo): sub-impact resonance + glittering upper harmonic
        if (tier >= 4 || evoLv >= 4) {
          tone('sine', 145, 46, 0.16, 0.14, 0);
          tone('triangle', 3136 * tierPitch, 4186 * tierPitch, decay * 1.3, 0.065 * critIntensity, 0.052);
        }
        // Evo Lv. 6-7 Apex Max: triumphant triple-chime sparkle tail
        if (evoLv >= 6) {
          tone('sine', 4186, 4698, 0.22, 0.06, 0.068);
        }
      }
    } catch {
      // Ignore WebAudio errors
    }
  }

  announce(cue: AnnouncerCue, forcePreview = false): void {
    if (this.muted || (!this.unlocked && !forcePreview) || !this.announcerEnabled || this.announcerVolume <= 0.01) {
      return;
    }
    if (forcePreview) {
      this.unlockAndPlayBgm();
    }
    const cfg = ANNOUNCER_FILES[cue];
    const now = performance.now();
    if (!forcePreview && now < this.activeAnnounceTimer && cfg.priority < this.activeAnnouncePriority) {
      return;
    }

    // Stop any previous announcer clip cleanly so callouts never muddy each other
    for (const h of this.announcerClips.values()) {
      if (h.playing()) h.stop();
    }
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // Ignore speechSynthesis errors
    }

    this.activeAnnouncePriority = cfg.priority;
    this.activeAnnounceTimer = now + (cfg.priority >= 4 ? 2600 : 1200);

    // 1. Punchy Web Audio arena stinger
    this.playAnnouncerStinger(cue);

    // 2. Studio-voiced announcer clip (with Web Speech API fallback if clip hasn't loaded)
    const clip = this.announcerClips.get(cue);
    if (clip && clip.state() === 'loaded') {
      clip.volume(this.announcerVolume);
      clip.play();
    } else {
      this.speakWebSpeech(cfg.text, cfg.priority >= 4 ? 0.88 : 0.94);
    }
  }

  speakDynamic(text: string): void {
    if (this.muted || !this.unlocked || !this.announcerEnabled || this.announcerVolume <= 0.01) return;
    this.playAnnouncerStinger('tourney_start');
    this.speakWebSpeech(text, 0.9);
  }

  private speakWebSpeech(text: string, pitch = 0.9): void {
    try {
      const synth = window.speechSynthesis;
      if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return;
      const utt = new SpeechSynthesisUtterance(text);
      utt.rate = 1.04;
      utt.pitch = pitch;
      utt.volume = Math.max(0, Math.min(1, this.announcerVolume));
      const voices = synth.getVoices?.() ?? [];
      const preferred =
        voices.find((v) => /en/i.test(v.lang) && /(google us|daniel|alex|david|guy|ryan|male)/i.test(v.name)) ??
        voices.find((v) => /en/i.test(v.lang));
      if (preferred) utt.voice = preferred;
      synth.speak(utt);
    } catch {
      // Ignore Web Speech API restrictions
    }
  }

  private playAnnouncerStinger(cue: AnnouncerCue): void {
    try {
      const ctx = Howler.ctx as AudioContext | null;
      if (!ctx) return;
      if (ctx.state === 'suspended') void ctx.resume();
      const t = ctx.currentTime;
      const volScale = 0.16 * this.announcerVolume;

      const hitNote = (type: OscillatorType, f0: number, f1: number, dur: number, peak: number, delay = 0) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f0, t + delay);
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + delay + dur);
        gain.gain.setValueAtTime(0.0001, t + delay);
        gain.gain.linearRampToValueAtTime(peak * volScale, t + delay + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + dur);
        osc.connect(gain);
        gain.connect(Howler.masterGain ?? ctx.destination);
        osc.start(t + delay);
        osc.stop(t + delay + dur + 0.02);
      };

      // Sub-bass punch under all announcer cues
      hitNote('sine', 150, 48, 0.24, 1.35, 0);

      if (cue === 'elim') {
        hitNote('triangle', 440, 660, 0.16, 0.7, 0.01);
      } else if (cue === 'double_kill') {
        hitNote('sawtooth', 440, 587, 0.14, 0.65, 0);
        hitNote('triangle', 587, 880, 0.22, 0.85, 0.08);
      } else if (cue === 'triple_kill') {
        hitNote('sawtooth', 523, 659, 0.14, 0.65, 0);
        hitNote('sawtooth', 659, 784, 0.14, 0.7, 0.07);
        hitNote('triangle', 784, 1046, 0.26, 0.9, 0.14);
      } else if (cue === 'mega_kill' || cue === 'rampage') {
        hitNote('sawtooth', 392, 784, 0.2, 0.75, 0);
        hitNote('sawtooth', 587, 1174, 0.24, 0.8, 0.07);
        hitNote('triangle', 784, 1568, 0.34, 0.95, 0.14);
      } else if (cue === 'overtime') {
        hitNote('sawtooth', 260, 520, 0.22, 0.85, 0);
        hitNote('sawtooth', 520, 310, 0.24, 0.8, 0.18);
        hitNote('triangle', 660, 990, 0.3, 0.9, 0.32);
      } else if (cue === 'tourney_start' || cue === 'tourney_finals') {
        hitNote('sawtooth', 330, 495, 0.2, 0.75, 0);
        hitNote('triangle', 495, 660, 0.24, 0.85, 0.09);
        hitNote('triangle', 660, 990, 0.36, 0.95, 0.18);
      } else if (cue === 'tourney_win' || cue === 'victory') {
        hitNote('triangle', 523.25, 523.25, 0.16, 0.8, 0);
        hitNote('triangle', 659.25, 659.25, 0.16, 0.85, 0.09);
        hitNote('triangle', 783.99, 783.99, 0.18, 0.9, 0.18);
        hitNote('sawtooth', 1046.5, 1046.5, 0.45, 0.95, 0.28);
      }
    } catch {
      // Ignore WebAudio context errors
    }
  }

  private playSynthSfx(name: SfxName): void {
    try {
      const ctx = Howler.ctx as AudioContext | null;
      if (!ctx) return;
      if (ctx.state === 'suspended') void ctx.resume();
      const t = ctx.currentTime;
      const playTone = (
        type: OscillatorType,
        f0: number,
        f1: number,
        dur: number,
        gainPeak: number,
        delay = 0,
      ) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f0, t + delay);
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + delay + dur);
        gain.gain.setValueAtTime(0.0001, t + delay);
        gain.gain.linearRampToValueAtTime(gainPeak, t + delay + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + dur);
        osc.connect(gain);
        gain.connect(Howler.masterGain ?? ctx.destination);
        osc.start(t + delay);
        osc.stop(t + delay + dur + 0.02);
      };

      if (name === 'spell_bolt') {
        playTone('sawtooth', 780, 260, 0.22, 0.18, 0);
        playTone('triangle', 1240, 520, 0.16, 0.14, 0.02);
      } else if (name === 'spell_hex') {
        playTone('sine', 420, 140, 0.34, 0.2, 0);
        playTone('triangle', 640, 220, 0.28, 0.12, 0.05);
      } else if (name === 'spell_surge') {
        playTone('triangle', 320, 880, 0.22, 0.18, 0);
        playTone('sine', 660, 1320, 0.24, 0.15, 0.06);
      } else if (name === 'enchant') {
        playTone('sine', 520, 780, 0.16, 0.16, 0);
        playTone('triangle', 880, 1360, 0.22, 0.14, 0.07);
      } else if (name === 'evo_fire') {
        playTone('sawtooth', 980, 180, 0.19, 0.22, 0);
        playTone('sine', 1560, 420, 0.22, 0.16, 0.015);
        playTone('triangle', 220, 72, 0.18, 0.24, 0);
      } else if (name === 'melee_slash') {
        playTone('sawtooth', 620, 140, 0.14, 0.2, 0);
        playTone('triangle', 1280, 320, 0.11, 0.15, 0.01);
      }
    } catch {
      // Ignore WebAudio context errors
    }
  }

  setMuted(m: boolean): void {
    this.muted = m;
    Howler.mute(m);
    if (m) {
      try {
        window.speechSynthesis?.cancel();
      } catch {
        // Ignore
      }
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setAnnouncerEnabled(enabled: boolean): void {
    this.announcerEnabled = enabled;
    if (!enabled) {
      for (const h of this.announcerClips.values()) {
        if (h.playing()) h.stop();
      }
      try {
        window.speechSynthesis?.cancel();
      } catch {
        // Ignore
      }
    }
  }

  isAnnouncerEnabled(): boolean {
    return this.announcerEnabled;
  }

  setAnnouncerVolume(vol: number): void {
    this.announcerVolume = Math.max(0, Math.min(1, vol));
    for (const h of this.announcerClips.values()) {
      h.volume(this.announcerVolume);
    }
  }

  getAnnouncerVolume(): number {
    return this.announcerVolume;
  }
}
