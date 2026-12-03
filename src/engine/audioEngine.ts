import {
  DEFAULT_AUDIO_SETTINGS,
  selectMaleBroadcastVoice,
  type ChantStyle,
  type EventAudioPlan,
  type SoundCueType,
} from './stadiumAudioLogic';
import type { AppLanguage, AudioSettings } from './types';

class StadiumAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private crowdSource: AudioBufferSourceNode | null = null;
  private crowdFilter: BiquadFilterNode | null = null;
  private crowdGain: GainNode | null = null;
  private musicOsc1: OscillatorNode | null = null;
  private musicOsc2: OscillatorNode | null = null;
  private musicGain: GainNode | null = null;
  private chantInterval: number | null = null;

  private settings: AudioSettings = { ...DEFAULT_AUDIO_SETTINGS };
  private language: AppLanguage = 'en';
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private activeSpeechPriority = 0;
  private currentEnergy = 0.55;
  private currentChantStyle: ChantStyle = 'english-terrace';
  private active = false;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        this.cachedVoices = window.speechSynthesis.getVoices();
        window.speechSynthesis.addEventListener?.('voiceschanged', () => {
          this.cachedVoices = window.speechSynthesis.getVoices();
        });
      } catch {
        // Ignore restricted speech synthesis access
      }
    }
  }

  public setLanguage(lang: AppLanguage): void {
    this.language = lang;
  }

  public updateSettings(next: AudioSettings): void {
    this.settings = { ...next };
    if (this.active && !next.muted && this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.syncContinuousGains();
    if (next.muted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech synthesis errors
      }
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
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
      this.noiseBuffer = this.createPinkNoiseBuffer(this.ctx, 4);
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
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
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
    if (this.crowdGain && this.crowdFilter) {
      const vol = this.channelVol('crowd');
      const targetGain = this.active ? vol * (0.08 + this.currentEnergy * 0.18) : 0;
      const targetFreq = 420 + this.currentEnergy * 760;
      this.crowdGain.gain.setTargetAtTime(targetGain, now, 0.25);
      this.crowdFilter.frequency.setTargetAtTime(targetFreq, now, 0.3);
    }
    if (this.musicGain) {
      const vol = this.channelVol('music');
      const targetMusic = this.active ? vol * 0.032 : 0;
      this.musicGain.gain.setTargetAtTime(targetMusic, now, 0.35);
    }
  }

  public startMatchBed(style: ChantStyle, initialEnergy: number, settings: AudioSettings): void {
    this.settings = { ...settings };
    this.currentChantStyle = style;
    this.currentEnergy = initialEnergy;
    this.active = true;

    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    try {
      if (!this.crowdSource) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        src.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 580;
        filter.Q.value = 0.7;

        const gain = ctx.createGain();
        gain.gain.value = 0;

        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start();

        this.crowdSource = src;
        this.crowdFilter = filter;
        this.crowdGain = gain;
      }

      if (!this.musicOsc1) {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        osc1.type = 'sine';
        osc2.type = 'triangle';
        osc1.frequency.value = 110; // A2 ambient stadium pulse
        osc2.frequency.value = 164.81; // E3 fifth

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 280;

        const mGain = ctx.createGain();
        mGain.gain.value = 0;

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(mGain);
        mGain.connect(ctx.destination);
        osc1.start();
        osc2.start();

        this.musicOsc1 = osc1;
        this.musicOsc2 = osc2;
        this.musicGain = mGain;
      }

      this.syncContinuousGains();

      if (this.chantInterval === null && typeof window !== 'undefined') {
        this.chantInterval = window.setInterval(() => {
          if (this.active && this.channelVol('crowd') > 0.05) {
            this.playChantCadence(this.currentChantStyle, 0.35);
          }
        }, 6200);
      }
    } catch {
      // Gracefully ignore audio errors on locked contexts
    }
  }

  public stopMatchBed(): void {
    this.active = false;
    this.syncContinuousGains();
    if (this.chantInterval !== null && typeof window !== 'undefined') {
      window.clearInterval(this.chantInterval);
      this.chantInterval = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  public playEventPlan(plan: EventAudioPlan): void {
    this.currentEnergy = plan.crowdEnergy;
    this.syncContinuousGains();

    const ctx = this.ensureContext();
    if (ctx) {
      for (const cue of plan.cues) {
        this.triggerCue(ctx, cue);
      }
    }

    // Prioritize energetic live male commentary on key events, and stadium PA on substitutions/halftime
    if (plan.commentaryText && this.channelVol('commentary') > 0.05) {
      this.speakLine(
        plan.commentaryText,
        'commentary',
        plan.speechRate,
        plan.speechPitch,
        plan.speechPriority,
        plan.speechEnergyGain
      );
    } else if (plan.announcerText && this.channelVol('announcer') > 0.05) {
      this.speakLine(
        plan.announcerText,
        'announcer',
        0.95,
        0.84,
        plan.speechPriority,
        plan.speechEnergyGain
      );
    }
  }

  public playPreviewGoalCelebration(settings: AudioSettings): void {
    this.settings = { ...settings };
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.triggerCue(ctx, 'whistle-kickoff');
    window.setTimeout(() => {
      const c = this.ensureContext();
      if (!c) return;
      this.triggerCue(c, 'goal-home');
      this.triggerCue(c, 'pa-goal');
      const previewLine =
        this.language === 'fa'
          ? 'توی دروازه! چه شوت فوق‌العاده‌ای و ورزشگاه منفجر شد!'
          : 'It is in the net! Brilliant strike and the home stadium erupts!';
      this.speakLine(previewLine, 'commentary', this.language === 'fa' ? 1.18 : 1.24, 0.96, 3, 1.0);
    }, 180);
  }

  private triggerCue(ctx: AudioContext, cue: SoundCueType): void {
    try {
      switch (cue) {
        case 'whistle-kickoff':
          this.playWhistle(ctx, 0.42, 2850, false);
          break;
        case 'whistle-foul':
          this.playWhistle(ctx, 0.22, 3100, false);
          break;
        case 'whistle-setpiece':
          this.playWhistle(ctx, 0.18, 2950, false);
          break;
        case 'whistle-penalty':
          this.playWhistle(ctx, 0.48, 3220, true);
          break;
        case 'whistle-halftime':
          this.playWhistle(ctx, 0.22, 2900, false);
          window.setTimeout(() => {
            const c = this.ensureContext();
            if (c) this.playWhistle(c, 0.36, 2900, false);
          }, 260);
          break;
        case 'whistle-fulltime':
          this.playWhistle(ctx, 0.18, 2920, false);
          window.setTimeout(() => {
            const c = this.ensureContext();
            if (c) this.playWhistle(c, 0.18, 2920, false);
          }, 220);
          window.setTimeout(() => {
            const c = this.ensureContext();
            if (c) this.playWhistle(c, 0.48, 2920, false);
          }, 440);
          break;
        case 'goal-home':
          this.playCrowdSwell(ctx, 2.1, 1200, 1.0);
          this.playGoalHorn(ctx, 1.0);
          break;
        case 'goal-away':
          this.playCrowdSwell(ctx, 1.4, 980, 0.65);
          break;
        case 'shot-save':
          this.playBallImpact(ctx, 240, 0.12);
          this.playCrowdSwell(ctx, 0.9, 680, 0.45);
          break;
        case 'shot-woodwork':
          this.playWoodworkClang(ctx);
          this.playCrowdSwell(ctx, 0.9, 620, 0.5);
          break;
        case 'shot-miss':
          this.playBallImpact(ctx, 130, 0.1);
          this.playCrowdSwell(ctx, 0.75, 480, 0.35);
          break;
        case 'ball-pass':
          this.playBallImpact(ctx, 145, 0.07);
          break;
        case 'ball-tackle':
          this.playBallImpact(ctx, 95, 0.14);
          break;
        case 'player-shout':
          this.playPlayerShout(ctx);
          break;
        case 'pa-sub':
        case 'pa-goal':
          this.playStadiumChime(ctx, cue === 'pa-goal');
          break;
        case 'crowd-chant':
          this.playChantCadence(this.currentChantStyle, 0.65);
          break;
        case 'crowd-boo':
          this.playCrowdBoo(ctx);
          break;
        case 'victory-fanfare':
          this.playVictoryChord(ctx);
          break;
      }
    } catch {
      // Ignore Web Audio failures
    }
  }

  private playWhistle(ctx: AudioContext, duration: number, freq: number, urgent: boolean): void {
    const vol = this.channelVol('referee');
    if (vol <= 0.01) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (urgent) {
      osc.frequency.linearRampToValueAtTime(freq + 180, now + duration * 0.5);
    }

    // Pea-whistle trill at ~38Hz
    lfo.type = 'sine';
    lfo.frequency.value = 38;
    lfoGain.gain.value = 110;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol * 0.24, now + 0.02);
    gain.gain.setValueAtTime(vol * 0.22, now + Math.max(0.03, duration - 0.04));
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + duration);
    lfo.stop(now + duration);
  }

  private playBallImpact(ctx: AudioContext, startFreq: number, dur: number): void {
    const vol = this.channelVol('sfx');
    if (vol <= 0.01) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + dur);

    gain.gain.setValueAtTime(vol * 0.34, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  private playWoodworkClang(ctx: AudioContext): void {
    const vol = this.channelVol('sfx');
    if (vol <= 0.01) return;
    const now = ctx.currentTime;

    for (const freq of [430, 875]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol * 0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.55);
    }
  }

  private playPlayerShout(ctx: AudioContext): void {
    const vol = this.channelVol('sfx');
    if (vol <= 0.01) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    const base = 170 + Math.random() * 60;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.linearRampToValueAtTime(base * 1.18, now + 0.09);

    filter.type = 'bandpass';
    filter.frequency.value = 780;
    filter.Q.value = 4.2;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol * 0.09, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  private playCrowdSwell(ctx: AudioContext, duration: number, freq: number, scale: number): void {
    const vol = this.channelVol('crowd');
    if (vol <= 0.01 || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.linearRampToValueAtTime(freq, now + duration * 0.35);
    filter.Q.value = 0.65;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol * 0.42 * scale, now + duration * 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration);
  }

  private playCrowdBoo(ctx: AudioContext): void {
    const vol = this.channelVol('crowd');
    if (vol <= 0.01) return;
    const now = ctx.currentTime;

    for (const f of [132, 140]) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol * 0.09, now + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.95);
    }
  }

  private playChantCadence(style: ChantStyle, strength: number): void {
    const ctx = this.ctx;
    const vol = this.channelVol('crowd');
    if (!ctx || vol <= 0.01) return;

    const beats =
      style === 'german-wall' || style === 'turkish-cauldron'
        ? [0, 0.22, 0.44, 0.78]
        : style === 'french-ultras' || style === 'portuguese-cauldron'
          ? [0, 0.26, 0.52]
          : [0, 0.32, 0.64];

    const now = ctx.currentTime;
    for (const offset of beats) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(88, now + offset);
      osc.frequency.exponentialRampToValueAtTime(42, now + offset + 0.14);
      gain.gain.setValueAtTime(vol * 0.16 * strength, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.16);
    }
  }

  private playGoalHorn(ctx: AudioContext, scale: number): void {
    const vol = this.channelVol('sfx') * 0.5 + this.channelVol('music') * 0.5;
    if (vol <= 0.01) return;
    const now = ctx.currentTime;
    for (const f of [220, 277.18, 329.63]) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      filter.type = 'lowpass';
      filter.frequency.value = 680;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol * 0.08 * scale, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.85);
    }
  }

  private playStadiumChime(ctx: AudioContext, isGoal: boolean): void {
    const vol = this.channelVol('announcer');
    if (vol <= 0.01) return;
    const notes = isGoal ? [587.33, 739.99, 880] : [523.25, 659.25];
    const now = ctx.currentTime;
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.12);
      gain.gain.setValueAtTime(vol * 0.14, now + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.25);
    });
  }

  private playVictoryChord(ctx: AudioContext): void {
    const vol = Math.max(this.channelVol('music'), this.channelVol('crowd'));
    if (vol <= 0.01) return;
    const now = ctx.currentTime;
    for (const freq of [261.63, 329.63, 392.0, 523.25]) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.value = 950;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol * 0.09, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.8);
    }
  }

  private speakLine(
    text: string,
    channel: 'announcer' | 'commentary',
    rate: number,
    pitch: number,
    priority = 1,
    energyGain = 0.9
  ): void {
    const vol = this.channelVol(channel);
    if (vol <= 0.05 || !text.trim()) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      if (synth.speaking) {
        if (priority < this.activeSpeechPriority) {
          // Do not cut off an energetic goal/fulltime call with minor chatter
          return;
        }
        synth.cancel();
      }
      if (this.cachedVoices.length === 0) {
        this.cachedVoices = synth.getVoices();
      }
      const utter = new SpeechSynthesisUtterance(text);
      const maleVoice = selectMaleBroadcastVoice(this.cachedVoices, this.language);
      if (maleVoice) {
        utter.voice = maleVoice;
      }
      utter.lang = this.language === 'fa' ? 'fa-IR' : maleVoice?.lang || 'en-GB';
      utter.volume = Math.min(1, vol * energyGain);
      utter.rate = Math.max(0.85, Math.min(1.38, rate));
      utter.pitch = Math.max(0.75, Math.min(1.04, pitch));
      this.activeSpeechPriority = priority;
      utter.onend = () => {
        this.activeSpeechPriority = 0;
      };
      utter.onerror = () => {
        this.activeSpeechPriority = 0;
      };
      synth.speak(utter);
    } catch {
      // Ignore speech synthesis errors on restricted browsers
    }
  }
}

export const stadiumAudio = new StadiumAudioEngine();

