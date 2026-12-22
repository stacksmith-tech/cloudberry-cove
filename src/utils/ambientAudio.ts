import type { IslandId, SceneLocation } from '../types/game';
import { getSharedAudioContext } from './sound';

export interface AudioEngineConfig {
  musicEnabled: boolean;
  ambientEnabled: boolean;
  musicVolume: number; // 0..1
  ambientVolume: number; // 0..1
  islandId: IslandId;
  sceneLocation: SceneLocation;
}

interface IslandThemeMusic {
  label: string;
  stepMs: number;
  /** 4 warm extended chords in Hz */
  chords: number[][];
  /** Soft upper pentatonic melody pool in Hz */
  melody: number[];
  /** Accent style for ambient nature details */
  accent: 'birds' | 'chimes';
}

// Note frequency helpers (A4 = 440Hz)
const N = {
  C3: 130.81, D3: 146.83, F3: 174.61, G3: 196.0, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, Cs4: 277.18, D4: 293.66, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, Cs5: 554.37, D5: 587.33, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.0, B5: 987.77,
  C6: 1046.5, D6: 1174.66, Fs6: 1479.98, A6: 1760.0,
} as const;

export const ISLAND_MUSIC_THEMES: Record<IslandId, IslandThemeMusic> = {
  'cloudberry-cove': {
    label: 'Cloudberry Bossa',
    stepMs: 920, // ~65 BPM relaxed half-step pulse
    chords: [
      [N.F3, N.A3, N.C4, N.E4, N.G4], // Fmaj9
      [N.Bb3, N.D4, N.F4, N.A4], // Bbmaj7
      [N.G3, N.Bb3, N.D4, N.F4, N.A4], // Gm9
      [N.C3, N.Bb3, N.D4, N.E4, N.A4], // C13
    ],
    melody: [N.C5, N.D5, N.F5, N.G5, N.A5, N.C6],
    accent: 'birds',
  },
  'starlight-lagoon': {
    label: 'Starlight Lullaby',
    stepMs: 1080, // ~55 BPM dreamy music-box sway
    chords: [
      [N.D3, N.Fs4, N.A4, N.Cs5, N.E5], // Dmaj9
      [N.B3, N.D4, N.Fs4, N.A4, N.Cs5], // Bm9
      [N.G3, N.B3, N.D4, N.Fs4, N.A4], // Gmaj9
      [N.A3, N.Cs4, N.E4, N.Fs4, N.B4], // A6add9
    ],
    melody: [N.D5, N.E5, N.Fs5, N.A5, N.B5, N.D6],
    accent: 'chimes',
  },
  'matcha-meadow': {
    label: 'Matcha Tea House',
    stepMs: 980, // ~61 BPM gentle kalimba stroll
    chords: [
      [N.C3, N.E4, N.G4, N.B4, N.D5], // Cmaj9
      [N.A3, N.C4, N.E4, N.G4, N.B4], // Am9
      [N.F3, N.A3, N.C4, N.E4, N.G4], // Fmaj9
      [N.G3, N.B3, N.D4, N.E4, N.A4], // G6add9
    ],
    melody: [N.C5, N.D5, N.E5, N.G5, N.A5, N.C6],
    accent: 'birds',
  },
};

// Gentle sparse phrasing pattern across 8 steps per chord (null = let it breathe)
const MELODY_PATTERN: (number | null)[] = [0, null, 2, 4, null, 3, 1, null];

class CozyAmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private initialized = false;
  private unlocked = false;
  private pageHidden = false;

  // Master & bus nodes
  private musicBus: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private echoInput: GainNode | null = null;

  private ambientMaster: GainNode | null = null;
  private outdoorGain: GainNode | null = null;
  private indoorGain: GainNode | null = null;

  // Timers
  private musicTimerId: number | null = null;
  private accentTimerId: number | null = null;
  private stepIndex = 0;

  private config: AudioEngineConfig = {
    musicEnabled: true,
    ambientEnabled: true,
    musicVolume: 0.55,
    ambientVolume: 0.45,
    islandId: 'cloudberry-cove',
    sceneLocation: 'island',
  };

  /** Must be called from a user gesture (pointerdown/click/keydown) to satisfy iOS Safari */
  unlock(): void {
    const ctx = getSharedAudioContext(true);
    if (!ctx) return;
    this.ctx = ctx;

    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    if (!this.initialized) {
      this.setupGraph(ctx);
      this.initialized = true;
    }

    this.unlocked = true;
    this.applyLevels();
    this.syncSchedulers();
  }

  updateConfig(next: AudioEngineConfig): void {
    const prevIsland = this.config.islandId;
    const prevLocation = this.config.sceneLocation;
    this.config = { ...next };

    if (!this.unlocked || !this.ctx || !this.initialized) {
      return;
    }

    this.applyLevels();

    if (prevIsland !== next.islandId || prevLocation !== next.sceneLocation) {
      this.stepIndex = 0;
      this.restartMusicScheduler();
    } else {
      this.syncSchedulers();
    }
  }

  setVisibility(hidden: boolean): void {
    this.pageHidden = hidden;
    if (!this.ctx || !this.initialized) return;

    if (hidden) {
      this.stopMusicScheduler();
      this.stopAccentScheduler();
      const now = this.ctx.currentTime;
      this.musicBus?.gain.setTargetAtTime(0.0001, now, 0.15);
      this.ambientMaster?.gain.setTargetAtTime(0.0001, now, 0.15);
    } else if (this.unlocked) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      this.applyLevels();
      this.syncSchedulers();
    }
  }

  private setupGraph(ctx: AudioContext): void {
    const now = ctx.currentTime;

    // 1. Warm Music Bus + Dreamy Low-Passed Echo
    this.musicFilter = ctx.createBiquadFilter();
    this.musicFilter.type = 'lowpass';
    this.musicFilter.frequency.setValueAtTime(2500, now);
    this.musicFilter.Q.setValueAtTime(0.7, now);

    this.musicBus = ctx.createGain();
    this.musicBus.gain.setValueAtTime(0.0001, now);

    // Subtle stereo-like feedback echo for cozy Rhodes/music-box tail
    this.echoInput = ctx.createGain();
    this.echoInput.gain.setValueAtTime(0.32, now);
    const delay = ctx.createDelay(1.0);
    delay.delayTime.setValueAtTime(0.36, now);
    const echoFilter = ctx.createBiquadFilter();
    echoFilter.type = 'lowpass';
    echoFilter.frequency.setValueAtTime(1600, now);
    const echoFeedback = ctx.createGain();
    echoFeedback.gain.setValueAtTime(0.28, now);

    this.echoInput.connect(delay);
    delay.connect(echoFilter);
    echoFilter.connect(echoFeedback);
    echoFeedback.connect(delay);
    echoFilter.connect(this.musicFilter);

    this.musicFilter.connect(this.musicBus);
    this.musicBus.connect(ctx.destination);

    // 2. Seamless Pink/Brown Noise Buffer for Ambient Waves, Breeze & Cozy Cottage Room Tone
    const bufferLen = ctx.sampleRate * 4;
    const noiseBuffer = ctx.createBuffer(1, bufferLen, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferLen; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
    }
    // Smooth crossfade loop seam over last 2048 samples so looping never clicks
    const fadeSamples = 2048;
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      data[bufferLen - fadeSamples + i] =
        data[bufferLen - fadeSamples + i] * (1 - t) + data[i] * t;
    }

    this.ambientMaster = ctx.createGain();
    this.ambientMaster.gain.setValueAtTime(0.0001, now);
    this.ambientMaster.connect(ctx.destination);

    this.outdoorGain = ctx.createGain();
    this.outdoorGain.gain.setValueAtTime(1.0, now);
    this.outdoorGain.connect(this.ambientMaster);

    this.indoorGain = ctx.createGain();
    this.indoorGain.gain.setValueAtTime(0.0001, now);
    this.indoorGain.connect(this.ambientMaster);

    // Outdoor Layer A: Rhythmic pastel ocean waves
    const waveSource = ctx.createBufferSource();
    waveSource.buffer = noiseBuffer;
    waveSource.loop = true;

    const waveFilter = ctx.createBiquadFilter();
    waveFilter.type = 'bandpass';
    waveFilter.frequency.setValueAtTime(310, now);
    waveFilter.Q.setValueAtTime(0.65, now);

    const waveAmp = ctx.createGain();
    waveAmp.gain.setValueAtTime(0.32, now);

    const waveLfo = ctx.createOscillator();
    waveLfo.type = 'sine';
    waveLfo.frequency.setValueAtTime(0.11, now); // ~9s gentle ocean swell

    const waveFreqMod = ctx.createGain();
    waveFreqMod.gain.setValueAtTime(140, now);
    waveLfo.connect(waveFreqMod);
    waveFreqMod.connect(waveFilter.frequency);

    const waveAmpMod = ctx.createGain();
    waveAmpMod.gain.setValueAtTime(0.16, now);
    waveLfo.connect(waveAmpMod);
    waveAmpMod.connect(waveAmp.gain);

    waveSource.connect(waveFilter);
    waveFilter.connect(waveAmp);
    waveAmp.connect(this.outdoorGain);
    waveSource.start(now);
    waveLfo.start(now);

    // Outdoor Layer B: Soft breeze through puffy pastel trees
    const breezeSource = ctx.createBufferSource();
    breezeSource.buffer = noiseBuffer;
    breezeSource.loop = true;
    breezeSource.playbackRate.setValueAtTime(0.86, now);

    const breezeFilter = ctx.createBiquadFilter();
    breezeFilter.type = 'bandpass';
    breezeFilter.frequency.setValueAtTime(860, now);
    breezeFilter.Q.setValueAtTime(1.1, now);

    const breezeAmp = ctx.createGain();
    breezeAmp.gain.setValueAtTime(0.08, now);

    const breezeLfo = ctx.createOscillator();
    breezeLfo.type = 'sine';
    breezeLfo.frequency.setValueAtTime(0.065, now);
    const breezeMod = ctx.createGain();
    breezeMod.gain.setValueAtTime(0.045, now);
    breezeLfo.connect(breezeMod);
    breezeMod.connect(breezeAmp.gain);

    breezeSource.connect(breezeFilter);
    breezeFilter.connect(breezeAmp);
    breezeAmp.connect(this.outdoorGain);
    breezeSource.start(now);
    breezeLfo.start(now);

    // Indoor Layer: Snug cottage hearth/rain-on-roof warmth
    const cottageSource = ctx.createBufferSource();
    cottageSource.buffer = noiseBuffer;
    cottageSource.loop = true;
    cottageSource.playbackRate.setValueAtTime(0.62, now);

    const cottageFilter = ctx.createBiquadFilter();
    cottageFilter.type = 'lowpass';
    cottageFilter.frequency.setValueAtTime(240, now);
    cottageFilter.Q.setValueAtTime(0.8, now);

    const cottageAmp = ctx.createGain();
    cottageAmp.gain.setValueAtTime(0.36, now);

    cottageSource.connect(cottageFilter);
    cottageFilter.connect(cottageAmp);
    cottageAmp.connect(this.indoorGain);
    cottageSource.start(now);
  }

  private applyLevels(): void {
    if (!this.ctx || !this.initialized) return;
    const now = this.ctx.currentTime;
    const active = !this.pageHidden;

    const musicTarget =
      active && this.config.musicEnabled ? Math.max(0.0001, this.config.musicVolume * 0.28) : 0.0001;
    const ambientTarget =
      active && this.config.ambientEnabled
        ? Math.max(0.0001, this.config.ambientVolume * 0.36)
        : 0.0001;

    this.musicBus?.gain.setTargetAtTime(musicTarget, now, 0.35);
    this.ambientMaster?.gain.setTargetAtTime(ambientTarget, now, 0.45);

    const isCottage = this.config.sceneLocation === 'cottage';
    // Warmer muffled timbre indoors like an Animal Crossing house interior
    this.musicFilter?.frequency.setTargetAtTime(isCottage ? 1380 : 2650, now, 0.45);
    this.outdoorGain?.gain.setTargetAtTime(isCottage ? 0.12 : 1.0, now, 0.55);
    this.indoorGain?.gain.setTargetAtTime(isCottage ? 1.0 : 0.0001, now, 0.55);
  }

  private syncSchedulers(): void {
    if (this.pageHidden || !this.unlocked) {
      this.stopMusicScheduler();
      this.stopAccentScheduler();
      return;
    }

    if (this.config.musicEnabled) {
      if (this.musicTimerId === null) {
        this.startMusicScheduler();
      }
    } else {
      this.stopMusicScheduler();
    }

    if (this.config.ambientEnabled) {
      if (this.accentTimerId === null) {
        this.scheduleNextAccent();
      }
    } else {
      this.stopAccentScheduler();
    }
  }

  private startMusicScheduler(): void {
    this.stopMusicScheduler();
    const theme = ISLAND_MUSIC_THEMES[this.config.islandId];
    // Play opening note gently right away so toggling music on gives instant feedback
    this.playMusicStep();
    this.musicTimerId = window.setInterval(() => {
      this.playMusicStep();
    }, theme.stepMs);
  }

  private restartMusicScheduler(): void {
    if (this.config.musicEnabled && !this.pageHidden && this.unlocked) {
      this.startMusicScheduler();
    } else {
      this.stopMusicScheduler();
    }
  }

  private stopMusicScheduler(): void {
    if (this.musicTimerId !== null) {
      window.clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
  }

  private playMusicStep(): void {
    if (!this.ctx || !this.musicFilter || !this.echoInput || !this.config.musicEnabled || this.pageHidden) {
      return;
    }
    if (this.ctx.state !== 'running') return;

    const theme = ISLAND_MUSIC_THEMES[this.config.islandId];
    const isCottage = this.config.sceneLocation === 'cottage';
    const now = this.ctx.currentTime;

    const beatInBar = this.stepIndex % 8;
    const chordIdx = Math.floor(this.stepIndex / 8) % theme.chords.length;
    const chord = theme.chords[chordIdx];

    // On beat 0: roll a warm electric-piano / Rhodes chord softly
    if (beatInBar === 0) {
      chord.forEach((freq, idx) => {
        const start = now + idx * 0.055;
        const duration = (theme.stepMs * 6.5) / 1000;
        const vel = idx === 0 ? 0.16 : 0.11;
        this.triggerWarmTone(freq, start, duration, vel, 'rhodes');
      });
    }

    // On beat 4: subtle root-fifth bass/pad refresh so harmony floats warmly
    if (beatInBar === 4) {
      const bassFreq = chord[0];
      const upperFreq = chord[Math.min(2, chord.length - 1)];
      const duration = (theme.stepMs * 3.6) / 1000;
      this.triggerWarmTone(bassFreq, now, duration, 0.12, 'rhodes');
      this.triggerWarmTone(upperFreq, now + 0.06, duration * 0.85, 0.08, 'rhodes');
    }

    // Gentle sparse upper melody note (kalimba / music box)
    const melodyDegree = MELODY_PATTERN[beatInBar];
    if (melodyDegree !== null && Math.random() < 0.78) {
      const shift = (chordIdx + (Math.random() < 0.35 ? 1 : 0)) % theme.melody.length;
      const noteFreq = theme.melody[(melodyDegree + shift) % theme.melody.length];
      const timbre =
        isCottage || this.config.islandId === 'starlight-lagoon' ? 'musicbox' : 'kalimba';
      this.triggerWarmTone(
        noteFreq,
        now + 0.03,
        isCottage ? 1.85 : 1.5,
        isCottage ? 0.11 : 0.125,
        timbre
      );
    }

    this.stepIndex = (this.stepIndex + 1) % (theme.chords.length * 8);
  }

  private triggerWarmTone(
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
    timbre: 'rhodes' | 'kalimba' | 'musicbox'
  ): void {
    if (!this.ctx || !this.musicFilter || !this.echoInput) return;
    const ctx = this.ctx;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);

    const attack = timbre === 'rhodes' ? 0.045 : 0.014;
    env.gain.linearRampToValueAtTime(peakGain, startTime + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, startTime);

    const osc2 = ctx.createOscillator();
    const osc2Gain = ctx.createGain();
    if (timbre === 'rhodes') {
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 1.002, startTime); // warm slight detune
      osc2Gain.gain.setValueAtTime(0.22, startTime);
    } else if (timbre === 'musicbox') {
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, startTime); // airy octave shimmer
      osc2Gain.gain.setValueAtTime(0.18, startTime);
    } else {
      // kalimba woody overtone
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2.001, startTime);
      osc2Gain.gain.setValueAtTime(0.12, startTime);
    }

    osc1.connect(env);
    osc2.connect(osc2Gain);
    osc2Gain.connect(env);

    env.connect(this.musicFilter);
    env.connect(this.echoInput);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + duration + 0.06);
    osc2.stop(startTime + duration + 0.06);
  }

  private scheduleNextAccent(): void {
    this.stopAccentScheduler();
    const delayMs = 5500 + Math.random() * 5500;
    this.accentTimerId = window.setTimeout(() => {
      this.playAmbientAccent();
      if (this.config.ambientEnabled && !this.pageHidden && this.unlocked) {
        this.scheduleNextAccent();
      }
    }, delayMs);
  }

  private stopAccentScheduler(): void {
    if (this.accentTimerId !== null) {
      window.clearTimeout(this.accentTimerId);
      this.accentTimerId = null;
    }
  }

  private playAmbientAccent(): void {
    if (
      !this.ctx ||
      !this.outdoorGain ||
      !this.echoInput ||
      !this.config.ambientEnabled ||
      this.config.sceneLocation === 'cottage' ||
      this.pageHidden ||
      this.ctx.state !== 'running'
    ) {
      return;
    }

    const theme = ISLAND_MUSIC_THEMES[this.config.islandId];
    const now = this.ctx.currentTime;

    if (theme.accent === 'chimes') {
      // Soft twilight starlight wind-chimes
      const chimeNotes = [N.D6, N.Fs6, N.A6];
      const count = 2 + (Math.random() < 0.5 ? 1 : 0);
      for (let i = 0; i < count; i++) {
        const freq = chimeNotes[Math.floor(Math.random() * chimeNotes.length)];
        const start = now + i * 0.24;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.022, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.45);
        osc.connect(gain);
        gain.connect(this.outdoorGain);
        osc.start(start);
        osc.stop(start + 1.5);
      }
      return;
    }

    // Gentle distant island songbird double-chirp
    const baseFreq = 1850 + Math.random() * 480;
    [0, 0.16].forEach((offset, idx) => {
      if (!this.ctx || !this.outdoorGain) return;
      const start = now + offset;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, start);
      osc.frequency.exponentialRampToValueAtTime(
        baseFreq * (idx === 0 ? 1.28 : 1.15),
        start + 0.085
      );
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.02, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.12);

      osc.connect(gain);
      gain.connect(this.outdoorGain);
      osc.start(start);
      osc.stop(start + 0.14);
    });
  }
}

export const cozyAudioEngine = new CozyAmbientAudioEngine();
