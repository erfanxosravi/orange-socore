import {
  CrowdVariationTracker,
  DEFAULT_AUDIO_SETTINGS,
  type ChantStyle,
  type EventAudioPlan,
  type MatchAtmosphereProfile,
  type SoundCueType,
} from './stadiumAudioLogic';
import type { AudioSettings } from './types';

class StadiumAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private crowdSource: AudioBufferSourceNode | null = null;
  private crowdBodyFilter: BiquadFilterNode | null = null;
  private crowdAirFilter: BiquadFilterNode | null = null;
  private crowdBodyGain: GainNode | null = null;
  private crowdAirGain: GainNode | null = null;
  private crowdBreathLfo: OscillatorNode | null = null;
  private crowdBreathGain: GainNode | null = null;
  private ambientChantTimer: number | null = null;
  private pendingTimers = new Set<number>();
  private visibilityListenerAttached = false;

  private settings: AudioSettings = { ...DEFAULT_AUDIO_SETTINGS };
  private variations = new CrowdVariationTracker();
  private currentEnergy = 0.55;
  private currentChantStyle: ChantStyle = 'english-terrace';
  private isHighImportanceMatch = false;
  private userVenue: 'home' | 'away' | 'neutral' = 'home';
  private active = false;

  private isPageHidden(): boolean {
    return typeof document !== 'undefined' && Boolean(document.hidden);
  }

  private scheduleTimer(fn: () => void, delayMs: number): number | null {
    if (typeof window === 'undefined') return null;
    const id = window.setTimeout(() => {
      this.pendingTimers.delete(id);
      fn();
    }, delayMs);
    this.pendingTimers.add(id);
    return id;
  }

  private clearAllPendingTimers(): void {
    if (typeof window === 'undefined') return;
    if (this.ambientChantTimer !== null) {
      window.clearTimeout(this.ambientChantTimer);
      this.ambientChantTimer = null;
    }
    for (const id of this.pendingTimers) {
      window.clearTimeout(id);
    }
    this.pendingTimers.clear();
  }

  private handleVisibilityChange = (): void => {
    if (!this.ctx) return;
    if (this.isPageHidden()) {
      this.clearAllPendingTimers();
      if (this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else if (this.active && !this.settings.muted) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.syncContinuousGains();
      this.scheduleNextAmbientChant();
    }
  };

  private ensureVisibilityLifecycle(): void {
    if (this.visibilityListenerAttached || typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', this.handleVisibilityChange, { passive: true });
    this.visibilityListenerAttached = true;
  }

  private bindDisconnectOnEnd(source: AudioScheduledSourceNode, nodes: AudioNode[]): void {
    source.onended = () => {
      source.onended = null;
      for (const node of nodes) {
        try {
          node.disconnect();
        } catch {
          // Ignore already disconnected nodes
        }
      }
    };
  }

  public updateSettings(next: AudioSettings): void {
    this.settings = { ...next };
    if (next.muted && this.ctx && this.ctx.state === 'running' && !this.active) {
      this.ctx.suspend().catch(() => {});
    } else if (this.active && !next.muted && !this.isPageHidden() && this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.syncContinuousGains();
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined' || this.isPageHidden()) return null;
    this.ensureVisibilityLifecycle();
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.noiseBuffer && this.ctx) {
      this.noiseBuffer = this.createPinkNoiseBuffer(this.ctx, 5);
    }
    return this.ctx;
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const output = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.085;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private channelVol(channel: keyof Omit<AudioSettings, 'muted'>): number {
    if (this.settings.muted) return 0;
    return Math.max(0, Math.min(1, this.settings[channel] / 100));
  }

  private syncContinuousGains(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const vol = this.channelVol('crowd');
    const importanceBoost = this.isHighImportanceMatch ? 1.16 : 1.0;

    if (this.crowdBodyGain && this.crowdBodyFilter) {
      const targetBody = this.active
        ? vol * (0.075 + this.currentEnergy * 0.175) * importanceBoost
        : 0;
      const targetFreq = 390 + this.currentEnergy * 620;
      this.crowdBodyGain.gain.setTargetAtTime(Math.min(0.42, targetBody), now, 0.28);
      this.crowdBodyFilter.frequency.setTargetAtTime(targetFreq, now, 0.35);
    }

    if (this.crowdAirGain && this.crowdAirFilter) {
      const targetAir = this.active
        ? vol * (0.025 + this.currentEnergy * 0.085) * importanceBoost
        : 0;
      const airFreq = 1250 + this.currentEnergy * 880;
      this.crowdAirGain.gain.setTargetAtTime(Math.min(0.2, targetAir), now, 0.32);
      this.crowdAirFilter.frequency.setTargetAtTime(airFreq, now, 0.4);
    }
  }

  public startMatchBed(
    profile: Pick<
      MatchAtmosphereProfile,
      'chantStyle' | 'intensityBase' | 'isDerby' | 'isDecider' | 'userVenue'
    >,
    settings: AudioSettings
  ): void {
    this.settings = { ...settings };
    this.currentChantStyle = profile.chantStyle;
    this.currentEnergy = profile.intensityBase;
    this.isHighImportanceMatch = profile.isDerby || profile.isDecider;
    this.userVenue = profile.userVenue;
    this.active = true;
    this.variations.reset();

    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    try {
      if (!this.crowdSource) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        src.loop = true;

        // Warm stadium bowl murmur layer
        const bodyFilter = ctx.createBiquadFilter();
        bodyFilter.type = 'bandpass';
        bodyFilter.frequency.value = 540;
        bodyFilter.Q.value = 0.65;

        const bodyGain = ctx.createGain();
        bodyGain.gain.value = 0;

        // Upper terrace crowd chatter / air layer
        const airFilter = ctx.createBiquadFilter();
        airFilter.type = 'bandpass';
        airFilter.frequency.value = 1550;
        airFilter.Q.value = 0.9;

        const airGain = ctx.createGain();
        airGain.gain.value = 0;

        // Gentle organic stadium breath modulation so ambience never drones statically
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.type = 'sine';
        lfo.frequency.value = 0.17;
        lfoGain.gain.value = 65;
        lfo.connect(lfoGain);
        lfoGain.connect(bodyFilter.frequency);

        src.connect(bodyFilter);
        bodyFilter.connect(bodyGain);
        bodyGain.connect(ctx.destination);

        src.connect(airFilter);
        airFilter.connect(airGain);
        airGain.connect(ctx.destination);

        src.start();
        lfo.start();

        this.crowdSource = src;
        this.crowdBodyFilter = bodyFilter;
        this.crowdAirFilter = airFilter;
        this.crowdBodyGain = bodyGain;
        this.crowdAirGain = airGain;
        this.crowdBreathLfo = lfo;
        this.crowdBreathGain = lfoGain;
      }

      this.syncContinuousGains();
      this.scheduleNextAmbientChant();
    } catch {
      // Gracefully ignore audio errors on locked contexts
    }
  }

  private scheduleNextAmbientChant(): void {
    if (typeof window === 'undefined') return;
    if (this.ambientChantTimer !== null) {
      window.clearTimeout(this.ambientChantTimer);
      this.ambientChantTimer = null;
    }
    if (!this.active || this.isPageHidden()) return;

    // Non-repetitive organic interval between terrace chants (faster in derbies / high energy)
    const baseDelay = this.isHighImportanceMatch ? 4400 : 5800;
    const jitter = Math.round(Math.random() * 3400);
    const energyTrim = Math.round(this.currentEnergy * 900);
    const delayMs = Math.max(3600, baseDelay + jitter - energyTrim);

    this.ambientChantTimer = window.setTimeout(() => {
      this.ambientChantTimer = null;
      if (!this.active || this.isPageHidden()) return;
      if (this.channelVol('crowd') > 0.05) {
        const awayChance = this.userVenue === 'away' ? 0.42 : 0.22;
        const isAwaySection = Math.random() < awayChance;
        this.playTerraceChant(
          this.currentChantStyle,
          isAwaySection ? 'away' : 'home',
          0.32 + this.currentEnergy * 0.24
        );
      }
      this.scheduleNextAmbientChant();
    }, delayMs);
  }

  public stopMatchBed(): void {
    this.active = false;
    this.syncContinuousGains();
    this.clearAllPendingTimers();
    if (this.ctx && this.ctx.state === 'running') {
      const ctxRef = this.ctx;
      this.scheduleTimer(() => {
        if (!this.active && ctxRef.state === 'running') {
          ctxRef.suspend().catch(() => {});
        }
      }, 380);
    }
  }

  public playEventPlan(plan: EventAudioPlan): void {
    this.currentEnergy = plan.crowdEnergy;
    if (this.isPageHidden() || this.settings.muted) return;
    this.syncContinuousGains();

    const ctx = this.ensureContext();
    if (!ctx) return;

    for (const cue of plan.cues) {
      this.triggerCue(ctx, cue);
    }
  }

  /**
   * Pure stadium atmosphere preview (whistle + ball strike + players celebrating + crowd roar).
   * Contains zero commentary, zero announcer voices, and zero music.
   */
  public playPreviewStadiumAtmosphere(settings: AudioSettings): void {
    this.settings = { ...settings };
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.triggerCue(ctx, 'whistle-kickoff');
    this.scheduleTimer(() => {
      const c = this.ensureContext();
      if (!c) return;
      this.triggerCue(c, 'ball-kick');
    }, 220);
    this.scheduleTimer(() => {
      const c = this.ensureContext();
      if (!c) return;
      this.triggerCue(c, 'player-celebrate');
      this.triggerCue(c, 'goal-home');
    }, 360);
  }

  private triggerCue(ctx: AudioContext, cue: SoundCueType): void {
    try {
      switch (cue) {
        case 'whistle-kickoff':
          this.playWhistle(ctx, 0.42, 2840, false);
          break;
        case 'whistle-foul':
          this.playWhistle(ctx, 0.24, 3040 + (Math.random() - 0.5) * 90, false);
          break;
        case 'whistle-setpiece':
          this.playWhistle(ctx, 0.17, 2940 + (Math.random() - 0.5) * 80, false);
          break;
        case 'whistle-penalty':
          this.playWhistle(ctx, 0.5, 3200, true);
          break;
        case 'whistle-halftime':
          this.playWhistle(ctx, 0.22, 2900, false);
          this.scheduleTimer(() => {
            const c = this.ensureContext();
            if (c) this.playWhistle(c, 0.38, 2890, false);
          }, 260);
          break;
        case 'whistle-fulltime':
          this.playWhistle(ctx, 0.18, 2920, false);
          this.scheduleTimer(() => {
            const c = this.ensureContext();
            if (c) this.playWhistle(c, 0.18, 2920, false);
          }, 220);
          this.scheduleTimer(() => {
            const c = this.ensureContext();
            if (c) this.playWhistle(c, 0.52, 2900, false);
          }, 440);
          break;
        case 'goal-home':
          this.playGoalRoar(ctx, 'home');
          break;
        case 'goal-away':
          this.playGoalRoar(ctx, 'away');
          break;
        case 'shot-save':
          this.playGoalkeeperSave(ctx);
          break;
        case 'shot-woodwork':
          this.playWoodworkClang(ctx);
          break;
        case 'shot-miss':
          this.playBallKick(ctx, 0.85);
          break;
        case 'ball-kick':
          this.playBallKick(ctx, 1.0);
          break;
        case 'ball-pass':
          this.playBallPass(ctx);
          break;
        case 'ball-tackle':
          this.playTackleImpact(ctx);
          break;
        case 'player-call':
          this.playPlayerVoice(ctx, 'call');
          break;
        case 'player-shout':
          this.playPlayerVoice(ctx, 'shout');
          break;
        case 'player-celebrate':
          this.playPlayerVoice(ctx, 'celebrate');
          break;
        case 'player-protest':
          this.playPlayerVoice(ctx, 'protest');
          break;
        case 'crowd-chant-home':
          this.playTerraceChant(this.currentChantStyle, 'home', 0.68);
          break;
        case 'crowd-chant-away':
          this.playTerraceChant(this.currentChantStyle, 'away', 0.62);
          break;
        case 'crowd-anticipation':
          this.playCrowdAnticipation(ctx);
          break;
        case 'crowd-gasp':
          this.playCrowdGasp(ctx);
          break;
        case 'crowd-shock':
          this.playCrowdShock(ctx);
          break;
        case 'crowd-boo':
          this.playCrowdBoo(ctx);
          break;
        case 'crowd-victory':
          this.playVictoryRoar(ctx);
          break;
      }
    } catch {
      // Ignore Web Audio failures
    }
  }

  // ---------- REFEREE CHANNEL ----------

  private playWhistle(ctx: AudioContext, duration: number, freq: number, urgent: boolean): void {
    const vol = this.channelVol('referee');
    if (vol <= 0.01) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();
    const harmGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    harm.type = 'triangle';
    harm.frequency.setValueAtTime(freq * 2.01, now);

    if (urgent) {
      osc.frequency.linearRampToValueAtTime(freq + 170, now + duration * 0.45);
      harm.frequency.linearRampToValueAtTime((freq + 170) * 2.01, now + duration * 0.45);
    }

    // Authentic pea-whistle trill at 35..41 Hz
    lfo.type = 'sine';
    lfo.frequency.value = 35 + Math.random() * 6;
    lfoGain.gain.value = 105;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol * 0.23, now + 0.018);
    gain.gain.setValueAtTime(vol * 0.21, now + Math.max(0.03, duration - 0.04));
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    harmGain.gain.setValueAtTime(vol * 0.035, now);
    harmGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    harm.connect(harmGain);
    harmGain.connect(gain);
    gain.connect(ctx.destination);

    // Subtle referee breath air puff at whistle onset
    if (this.noiseBuffer) {
      const air = ctx.createBufferSource();
      air.buffer = this.noiseBuffer;
      const airFilter = ctx.createBiquadFilter();
      airFilter.type = 'bandpass';
      airFilter.frequency.value = freq * 0.92;
      airFilter.Q.value = 3.2;
      const airGain = ctx.createGain();
      airGain.gain.setValueAtTime(vol * 0.09, now);
      airGain.gain.exponentialRampToValueAtTime(0.001, now + Math.min(0.12, duration));
      air.connect(airFilter);
      airFilter.connect(airGain);
      airGain.connect(ctx.destination);
      this.bindDisconnectOnEnd(air, [air, airFilter, airGain]);
      air.start(now);
      air.stop(now + Math.min(0.14, duration));
    }

    this.bindDisconnectOnEnd(osc, [osc, harm, lfo, lfoGain, harmGain, gain]);
    osc.start(now);
    harm.start(now);
    lfo.start(now);
    osc.stop(now + duration);
    harm.stop(now + duration);
    lfo.stop(now + duration);
  }

  // ---------- BALL & MATCH EFFECTS CHANNEL (sfx) ----------

  private playBallKick(ctx: AudioContext, power = 1.0): void {
    const vol = this.channelVol('sfx');
    if (vol <= 0.01) return;
    const now = ctx.currentTime;

    // Deep hollow leather ball thump
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const startHz = 168 + (Math.random() - 0.5) * 24;
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + 0.11);
    gain.gain.setValueAtTime(vol * 0.36 * power, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    this.bindDisconnectOnEnd(osc, [osc, gain]);
    osc.start(now);
    osc.stop(now + 0.12);

    // Crisp boot-on-leather slap transient
    if (this.noiseBuffer) {
      const slap = ctx.createBufferSource();
      slap.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1450;
      filter.Q.value = 1.4;
      const sGain = ctx.createGain();
      sGain.gain.setValueAtTime(vol * 0.2 * power, now);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      slap.connect(filter);
      filter.connect(sGain);
      sGain.connect(ctx.destination);
      this.bindDisconnectOnEnd(slap, [slap, filter, sGain]);
      slap.start(now);
      slap.stop(now + 0.05);
    }
  }

  private playBallPass(ctx: AudioContext): void {
    const vol = this.channelVol('sfx');
    if (vol <= 0.01) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(142 + (Math.random() - 0.5) * 18, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.075);
    gain.gain.setValueAtTime(vol * 0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    this.bindDisconnectOnEnd(osc, [osc, gain]);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  private playTackleImpact(ctx: AudioContext): void {
    const vol = this.channelVol('sfx');
    if (vol <= 0.01) return;
    const now = ctx.currentTime;

    // Grass slide swoosh
    if (this.noiseBuffer) {
      const slide = ctx.createBufferSource();
      slide.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1100, now);
      filter.frequency.exponentialRampToValueAtTime(380, now + 0.2);
      filter.Q.value = 1.1;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(vol * 0.24, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
      slide.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      this.bindDisconnectOnEnd(slide, [slide, filter, g]);
      slide.start(now);
      slide.stop(now + 0.22);
    }

    // Solid boot/ball contact thud
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(108, now + 0.03);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.16);
    gain.gain.setValueAtTime(vol * 0.34, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain);
    gain.connect(ctx.destination);
    this.bindDisconnectOnEnd(osc, [osc, gain]);
    osc.start(now + 0.03);
    osc.stop(now + 0.17);
  }

  private playGoalkeeperSave(ctx: AudioContext): void {
    const vol = this.channelVol('sfx');
    if (vol <= 0.01) return;
    const now = ctx.currentTime;

    // Latex glove smack on ball
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(255, now);
    osc.frequency.exponentialRampToValueAtTime(64, now + 0.1);
    gain.gain.setValueAtTime(vol * 0.34, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    this.bindDisconnectOnEnd(osc, [osc, gain]);
    osc.start(now);
    osc.stop(now + 0.11);

    // Diving landing thud on grass
    if (this.noiseBuffer) {
      const dive = ctx.createBufferSource();
      dive.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 620;
      const dGain = ctx.createGain();
      dGain.gain.setValueAtTime(0.001, now + 0.08);
      dGain.gain.linearRampToValueAtTime(vol * 0.2, now + 0.13);
      dGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      dive.connect(filter);
      filter.connect(dGain);
      dGain.connect(ctx.destination);
      this.bindDisconnectOnEnd(dive, [dive, filter, dGain]);
      dive.start(now + 0.08);
      dive.stop(now + 0.32);
    }
  }

  private playWoodworkClang(ctx: AudioContext): void {
    const vol = this.channelVol('sfx');
    if (vol <= 0.01) return;
    const now = ctx.currentTime;

    // Metallic crossbar / post resonance
    for (const [freq, amp, decay] of [
      [425, 0.22, 0.58],
      [872, 0.14, 0.44],
      [1340, 0.08, 0.28],
    ] as const) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol * amp, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + decay);
      osc.connect(gain);
      gain.connect(ctx.destination);
      this.bindDisconnectOnEnd(osc, [osc, gain]);
      osc.start(now);
      osc.stop(now + decay);
    }
  }

  // ---------- PLAYER SOUNDS CHANNEL (players) ----------

  private playPlayerVoice(
    ctx: AudioContext,
    kind: 'call' | 'shout' | 'celebrate' | 'protest'
  ): void {
    const vol = this.channelVol('players');
    if (vol <= 0.01) return;
    const now = ctx.currentTime;

    if (kind === 'celebrate') {
      // Staggered pitch-side celebratory shouts from teammates
      const offsets = [0, 0.11, 0.24, 0.42];
      offsets.forEach((offset, idx) => {
        const pitch = 178 + idx * 19 + Math.random() * 22;
        this.synthVocalBurst(ctx, now + offset, pitch, pitch * 1.28, 880 + idx * 90, 0.26, vol * 0.14);
      });
      return;
    }

    if (kind === 'protest') {
      // Two overlapping agitated shouts on foul / booking / penalty
      const v = this.variations.pick('player-protest', 3);
      const base = 165 + v * 16;
      this.synthVocalBurst(ctx, now, base, base * 1.15, 760, 0.19, vol * 0.13);
      this.synthVocalBurst(ctx, now + 0.12, base + 28, base + 12, 920, 0.21, vol * 0.11);
      return;
    }

    if (kind === 'shout') {
      const v = this.variations.pick('player-shout', 3);
      const profiles = [
        { start: 182, end: 215, formant: 820, dur: 0.17 },
        { start: 158, end: 142, formant: 680, dur: 0.2 },
        { start: 202, end: 234, formant: 940, dur: 0.15 },
      ];
      const p = profiles[v];
      this.synthVocalBurst(ctx, now, p.start, p.end, p.formant, p.dur, vol * 0.14);
      return;
    }

    // 'call': quick on-pitch tactical call ("man on!" / "here!")
    const v = this.variations.pick('player-call', 3);
    const profiles = [
      { start: 175, end: 198, formant: 790, dur: 0.11 },
      { start: 196, end: 184, formant: 880, dur: 0.12 },
      { start: 162, end: 188, formant: 720, dur: 0.13 },
    ];
    const p = profiles[v];
    this.synthVocalBurst(ctx, now, p.start, p.end, p.formant, p.dur, vol * 0.11);
  }

  private synthVocalBurst(
    ctx: AudioContext,
    startTime: number,
    startPitch: number,
    endPitch: number,
    formantHz: number,
    duration: number,
    peakGain: number
  ): void {
    const osc = ctx.createOscillator();
    const f1 = ctx.createBiquadFilter();
    const f2 = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(startPitch, startTime);
    osc.frequency.linearRampToValueAtTime(endPitch, startTime + duration * 0.7);

    // Dual vocal-tract formants for organic pitch-side human shout timbre
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(formantHz, startTime);
    f1.Q.value = 3.8;

    f2.type = 'bandpass';
    f2.frequency.setValueAtTime(formantHz * 2.15, startTime);
    f2.Q.value = 4.6;

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(f1);
    osc.connect(f2);
    f1.connect(gain);
    f2.connect(gain);
    gain.connect(ctx.destination);
    this.bindDisconnectOnEnd(osc, [osc, f1, f2, gain]);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }

  // ---------- STADIUM CROWD CHANNEL (crowd) ----------

  private playGoalRoar(ctx: AudioContext, side: 'home' | 'away'): void {
    const vol = this.channelVol('crowd');
    if (vol <= 0.01 || !this.noiseBuffer) return;

    const importanceScale = this.isHighImportanceMatch ? 1.15 : 1.0;
    const variant = this.variations.pick(`goal-${side}`, 3);

    if (side === 'home') {
      // Multi-wave home stadium eruption
      const peakFreq = [1220, 1340, 1140][variant];
      const dur = [2.35, 2.6, 2.2][variant];
      this.playCrowdNoiseWave(ctx, 0, dur, 430, peakFreq, 0.52 * importanceScale);
      // Secondary joyous terrace surge
      this.playCrowdNoiseWave(ctx, 0.55, dur * 0.75, 680, peakFreq * 1.12, 0.34 * importanceScale);
      // Celebratory terrace claps/stomps
      this.playTerraceClaps(ctx, 0.35, [0, 0.24, 0.48, 0.72, 1.02], 0.55);
    } else {
      // Compact, brighter away-end roar (distinct from full home bowl)
      const peakFreq = [1480, 1600, 1380][variant];
      const scale = this.userVenue === 'away' ? 0.78 : 0.46;
      this.playCrowdNoiseWave(ctx, 0, 1.65, 620, peakFreq, 0.42 * scale * importanceScale, 1.1);
      if (this.userVenue === 'away') {
        this.playTerraceClaps(ctx, 0.28, [0, 0.28, 0.56, 0.84], 0.42);
      }
    }
  }

  private playVictoryRoar(ctx: AudioContext): void {
    const vol = this.channelVol('crowd');
    if (vol <= 0.01 || !this.noiseBuffer) return;
    const scale = this.isHighImportanceMatch ? 1.18 : 1.0;
    this.playCrowdNoiseWave(ctx, 0.12, 2.8, 460, 1280, 0.52 * scale);
    this.playCrowdNoiseWave(ctx, 0.85, 2.2, 620, 1420, 0.36 * scale);
    this.playTerraceClaps(ctx, 0.5, [0, 0.26, 0.52, 0.78, 1.08, 1.38], 0.5);
  }

  private playCrowdAnticipation(ctx: AudioContext): void {
    const vol = this.channelVol('crowd');
    if (vol <= 0.01 || !this.noiseBuffer) return;
    const v = this.variations.pick('anticipation', 3);
    const freqEnd = [980, 1080, 900][v];
    this.playCrowdNoiseWave(ctx, 0, 1.15, 380, freqEnd, 0.34);
    const clapPatterns = [
      [0, 0.34, 0.64, 0.88],
      [0, 0.3, 0.58, 0.82, 1.02],
      [0, 0.38, 0.72, 0.96],
    ];
    this.playTerraceClaps(ctx, 0.06, clapPatterns[v], 0.36);
  }

  private playCrowdGasp(ctx: AudioContext): void {
    const vol = this.channelVol('crowd');
    if (vol <= 0.01 || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const v = this.variations.pick('gasp', 3);
    const startHz = [860, 940, 790][v];
    const endHz = [340, 310, 370][v];
    const dur = [0.95, 1.1, 0.85][v];

    // Falling-pitch collective "oooooh!"
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(startHz, now);
    filter.frequency.exponentialRampToValueAtTime(endHz, now + dur * 0.82);
    filter.Q.value = 1.65;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol * 0.38, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    this.bindDisconnectOnEnd(src, [src, filter, gain]);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  private playCrowdShock(ctx: AudioContext): void {
    if (!this.crowdBodyGain || !this.crowdAirGain) return;
    const now = ctx.currentTime;
    // Brief stunned dip in home crowd volume before murmurs return
    this.crowdBodyGain.gain.cancelScheduledValues(now);
    this.crowdBodyGain.gain.setTargetAtTime(0.02, now, 0.12);
    this.crowdAirGain.gain.cancelScheduledValues(now);
    this.crowdAirGain.gain.setTargetAtTime(0.008, now, 0.12);
    this.scheduleTimer(() => {
      if (this.active) this.syncContinuousGains();
    }, 1100);
  }

  private playCrowdBoo(ctx: AudioContext): void {
    const vol = this.channelVol('crowd');
    if (vol <= 0.01) return;
    const now = ctx.currentTime;
    const v = this.variations.pick('boo', 3);

    const booChords = [
      [126, 134, 143],
      [118, 129, 139],
      [132, 141, 151],
    ];
    const dur = [0.95, 1.12, 0.88][v];

    // Low-mid vocal boo mass
    for (const f of booChords[v]) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.linearRampToValueAtTime(f * 0.94, now + dur);
      filter.type = 'bandpass';
      filter.frequency.value = 340;
      filter.Q.value = 1.4;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol * 0.065, now + 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      this.bindDisconnectOnEnd(osc, [osc, filter, gain]);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    // Distant crowd protest whistles (varied high-register fan whistles, softer than ref)
    const whistlePitch = [1920, 2140, 1780][v];
    const wOsc = ctx.createOscillator();
    const wGain = ctx.createGain();
    wOsc.type = 'sine';
    wOsc.frequency.setValueAtTime(whistlePitch, now + 0.08);
    wOsc.frequency.linearRampToValueAtTime(whistlePitch - 140, now + dur * 0.8);
    wGain.gain.setValueAtTime(0.001, now + 0.08);
    wGain.gain.linearRampToValueAtTime(vol * 0.045, now + 0.18);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.85);
    wOsc.connect(wGain);
    wGain.connect(ctx.destination);
    this.bindDisconnectOnEnd(wOsc, [wOsc, wGain]);
    wOsc.start(now + 0.08);
    wOsc.stop(now + dur * 0.88);
  }

  private playTerraceChant(
    style: ChantStyle,
    section: 'home' | 'away',
    strength: number
  ): void {
    const ctx = this.ctx;
    const vol = this.channelVol('crowd');
    if (!ctx || vol <= 0.01) return;

    const stylePatterns: Record<ChantStyle, number[][]> = {
      'english-terrace': [
        [0, 0.34, 0.68, 1.02],
        [0, 0.24, 0.48, 0.86, 1.1],
        [0, 0.36, 0.62, 0.98],
      ],
      'spanish-fiesta': [
        [0, 0.26, 0.52, 0.86],
        [0, 0.22, 0.5, 0.72, 0.98],
        [0, 0.3, 0.6, 0.9],
      ],
      'german-wall': [
        [0, 0.22, 0.44, 0.78, 1.0],
        [0, 0.28, 0.56, 0.74, 0.92],
        [0, 0.2, 0.4, 0.72, 0.92, 1.12],
      ],
      'french-ultras': [
        [0, 0.26, 0.52, 0.88],
        [0, 0.22, 0.44, 0.66, 0.98],
        [0, 0.3, 0.54, 0.84],
      ],
      'portuguese-cauldron': [
        [0, 0.24, 0.48, 0.82],
        [0, 0.28, 0.56, 0.84, 1.12],
        [0, 0.2, 0.46, 0.76],
      ],
      'turkish-cauldron': [
        [0, 0.2, 0.4, 0.74, 0.94],
        [0, 0.24, 0.48, 0.64, 0.88, 1.12],
        [0, 0.18, 0.36, 0.68, 0.86],
      ],
    };

    const patterns = stylePatterns[style];
    const variant = this.variations.pick(`chant-${section}`, patterns.length);
    const beats = patterns[variant];
    const now = ctx.currentTime;
    const sectionGain = section === 'away' ? strength * 0.72 : strength;
    const drumBaseHz = section === 'away' ? 104 : 84;

    // Rhythmic terrace drum + crowd vocal chant swell
    for (const offset of beats) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(drumBaseHz, now + offset);
      osc.frequency.exponentialRampToValueAtTime(42, now + offset + 0.14);
      gain.gain.setValueAtTime(vol * 0.13 * sectionGain, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      this.bindDisconnectOnEnd(osc, [osc, gain]);
      osc.start(now + offset);
      osc.stop(now + offset + 0.17);
    }

    // Layered crowd vocal chant swell (filtered noise formant wave synced to rhythm)
    if (this.noiseBuffer) {
      const vocalFreq = section === 'away' ? 980 + variant * 110 : 640 + variant * 90;
      const totalDur = (beats[beats.length - 1] ?? 0.9) + 0.42;
      this.playCrowdNoiseWave(
        ctx,
        0.05,
        totalDur,
        vocalFreq * 0.78,
        vocalFreq * 1.18,
        0.22 * sectionGain,
        1.7
      );
    }
  }

  private playTerraceClaps(
    ctx: AudioContext,
    startOffset: number,
    offsets: number[],
    strength: number
  ): void {
    const vol = this.channelVol('crowd');
    if (vol <= 0.01 || !this.noiseBuffer) return;
    const now = ctx.currentTime + startOffset;

    for (const off of offsets) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1650 + (Math.random() - 0.5) * 260;
      filter.Q.value = 1.3;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now + off);
      gain.gain.linearRampToValueAtTime(vol * 0.18 * strength, now + off + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + off + 0.09);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      this.bindDisconnectOnEnd(src, [src, filter, gain]);
      src.start(now + off);
      src.stop(now + off + 0.1);
    }
  }

  private playCrowdNoiseWave(
    ctx: AudioContext,
    delay: number,
    duration: number,
    startFreq: number,
    peakFreq: number,
    scale: number,
    q = 0.72
  ): void {
    const vol = this.channelVol('crowd');
    if (vol <= 0.01 || !this.noiseBuffer) return;
    const start = ctx.currentTime + delay;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(startFreq, start);
    filter.frequency.linearRampToValueAtTime(peakFreq, start + duration * 0.34);
    filter.frequency.linearRampToValueAtTime(startFreq * 1.05, start + duration);
    filter.Q.value = q;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(vol * scale, start + duration * 0.24);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    this.bindDisconnectOnEnd(src, [src, filter, gain]);
    src.start(start);
    src.stop(start + duration + 0.03);
  }
}

export const stadiumAudio = new StadiumAudioEngine();
