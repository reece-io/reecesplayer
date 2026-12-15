import type { NavTab } from '@shared/types';

export type AmbientMood = 'home' | 'vault' | 'media' | 'stream' | 'settings';

/**
 * Pure A4 = 432Hz equal-temperament frequency converter.
 * Every single pitch in the ambient synthesizer is derived strictly from this function
 * (and exact integer octaves/harmonics thereof) — zero 440Hz or off-432Hz detuning.
 */
const A4_REFERENCE_HZ = 432;

export function midiTo432Hz(midi: number): number {
  return A4_REFERENCE_HZ * Math.pow(2, (midi - 69) / 12);
}

interface MoodConfig {
  filterHz: number;
  /** 4-note chord voicings as MIDI note numbers, rendered strictly via midiTo432Hz() */
  chordsMidi: number[][];
  /** High crystalline overtone candidates as MIDI note numbers, rendered strictly via midiTo432Hz() */
  shimmerMidiPool: number[];
}

const MOOD_PRESETS: Record<AmbientMood, MoodConfig> = {
  // Luminous PS5-inspired Lydian / Maj9 progression (Pure 432Hz)
  home: {
    filterHz: 540,
    chordsMidi: [
      [48, 55, 62, 64], // Cmaj9 (432Hz)
      [53, 57, 64, 67], // Fmaj9 (432Hz)
      [45, 55, 59, 64], // Amin9 (432Hz)
      [50, 55, 62, 67], // Gsus4/9 (432Hz)
    ],
    shimmerMidiPool: [74, 76, 79, 83, 86],
  },
  // Warm nostalgic retro vault fifths & minor-9ths (Pure 432Hz)
  vault: {
    filterHz: 460,
    chordsMidi: [
      [50, 57, 60, 64], // Dmin9 (432Hz)
      [46, 53, 60, 64], // Bbmaj9 (432Hz)
      [43, 53, 57, 62], // Gmin9 (432Hz)
      [45, 52, 59, 62], // Asus4 (432Hz)
    ],
    shimmerMidiPool: [72, 74, 76, 81, 84],
  },
  // Deep cinema obsidian pads (Pure 432Hz)
  media: {
    filterHz: 380,
    chordsMidi: [
      [47, 52, 59, 62], // Emin9 (432Hz)
      [48, 55, 59, 64], // Cmaj9 (432Hz)
      [45, 52, 57, 62], // Amin11 (432Hz)
      [47, 54, 59, 64], // Bsus4 (432Hz)
    ],
    shimmerMidiPool: [71, 74, 76, 79],
  },
  // Soft low-profile haze (Pure 432Hz; auto-ducked during active Stream Portal viewing)
  stream: {
    filterHz: 330,
    chordsMidi: [
      [45, 52, 59, 64], // Amin9 (432Hz)
      [48, 55, 59, 64], // Cmaj9 (432Hz)
    ],
    shimmerMidiPool: [72, 76, 79],
  },
  // Calm, crystalline precision for Settings / Setup (Pure 432Hz)
  settings: {
    filterHz: 495,
    chordsMidi: [
      [50, 55, 59, 66], // Gmaj9 (432Hz)
      [50, 57, 62, 66], // Dmaj7 (432Hz)
      [47, 55, 59, 64], // Emin9 (432Hz)
      [48, 55, 62, 67], // Cadd9 (432Hz)
    ],
    shimmerMidiPool: [74, 78, 79, 83, 86],
  },
};

interface PadVoice {
  oscFundamental: OscillatorNode;
  oscOctave: OscillatorNode;
  octaveGain: GainNode;
  gain: GainNode;
  panner: StereoPannerNode | null;
}

class UiAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  // Pure 432Hz generative ambient synth graph
  private ambientGain: GainNode | null = null;
  private padFilter: BiquadFilterNode | null = null;
  private subOsc: OscillatorNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private padVoices: PadVoice[] = [];
  private delayLeft: DelayNode | null = null;
  private ambientNodes: AudioNode[] = [];

  private ambientRunning = false;
  private chordTimer: number | null = null;
  private shimmerTimer: number | null = null;
  private chordIndex = 0;
  private mood: AmbientMood = 'home';

  private uiSoundsEnabled = true;
  private ambientEnabled = false;
  private classicUiMode = false;
  private volume = 0.45;
  private duckReasons = new Set<string>();
  private unlockListenersBound = false;

  private readonly AMBIENT_TARGET_GAIN = 0.115;

  private isDucked(): boolean {
    return this.duckReasons.size > 0;
  }

  private bindAutoUnlock(): void {
    if (this.unlockListenersBound || typeof window === 'undefined') return;
    this.unlockListenersBound = true;
    const handleUnlock = () => {
      this.unlock();
    };
    window.addEventListener('pointerdown', handleUnlock, { passive: true });
    window.addEventListener('keydown', handleUnlock, { passive: true });
  }

  /** Safely resumes Web Audio on any pointer, keyboard, or gamepad interaction. */
  unlock(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    if (this.ambientEnabled && !this.ambientRunning) {
      this.startAmbient();
    } else if (this.ambientRunning) {
      this.syncAmbientGain();
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    this.bindAutoUnlock();
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.volume), this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.22);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Soft pink-ish filtered noise for refined woody/glassy Foley transients
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.18) * 0.7;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  configure(opts: {
    uiSoundsEnabled: boolean;
    ambientAudioEnabled: boolean;
    audioVolume: number;
    classicUiMode: boolean;
  }): void {
    this.classicUiMode = Boolean(opts.classicUiMode);
    this.uiSoundsEnabled = this.classicUiMode ? false : Boolean(opts.uiSoundsEnabled);
    this.ambientEnabled = this.classicUiMode ? false : Boolean(opts.ambientAudioEnabled);
    this.volume = Math.max(0, Math.min(1, Number.isFinite(opts.audioVolume) ? opts.audioVolume : 0.45));

    if (this.masterGain && this.ctx) {
      const targetVol = this.volume <= 0.001 ? 0.0001 : this.volume;
      this.masterGain.gain.setTargetAtTime(targetVol, this.ctx.currentTime, 0.025);
    }

    if (this.ambientEnabled) {
      const ctx = this.ensureContext();
      if (ctx && this.masterGain) {
        const targetVol = this.volume <= 0.001 ? 0.0001 : this.volume;
        this.masterGain.gain.setTargetAtTime(targetVol, ctx.currentTime, 0.025);
      }
      if (!this.ambientRunning) {
        this.startAmbient();
      } else {
        this.syncAmbientGain();
      }
    } else {
      this.stopAmbient();
    }
  }

  getActiveMood(): AmbientMood {
    return this.mood;
  }

  getStatus(): {
    ambientRunning: boolean;
    ambientEnabled: boolean;
    uiSoundsEnabled: boolean;
    ducked: boolean;
    classicUiMuted: boolean;
    mood: AmbientMood;
    volume: number;
  } {
    return {
      ambientRunning: this.ambientRunning,
      ambientEnabled: this.ambientEnabled,
      uiSoundsEnabled: this.uiSoundsEnabled,
      ducked: this.isDucked(),
      classicUiMuted: this.classicUiMode,
      mood: this.mood,
      volume: this.volume,
    };
  }

  /** Context-aware mood shift tied to active console screen. */
  setMood(tab: NavTab): void {
    const nextMood: AmbientMood =
      tab === 'setup' ? 'settings' : tab === 'games' ? 'vault' : (tab as AmbientMood);
    if (this.mood === nextMood) return;
    this.mood = nextMood;
    this.chordIndex = 0;

    if (this.ambientRunning && this.ctx) {
      this.applyCurrentChord(1.25);
      this.pulseAmbientSwell(110);
    }
  }

  /**
   * Immediately auditions a 432Hz synth mood in Settings (always audible even if the same mood
   * was already selected, advancing its harmonic voicing cleanly).
   */
  previewMood(tab: NavTab): AmbientMood {
    const nextMood: AmbientMood =
      tab === 'setup' ? 'settings' : tab === 'games' ? 'vault' : (tab as AmbientMood);
    const sameMood = this.mood === nextMood;
    this.mood = nextMood;

    if (sameMood) {
      const count = MOOD_PRESETS[this.mood].chordsMidi.length;
      this.chordIndex = (this.chordIndex + 1) % count;
    } else {
      this.chordIndex = 0;
    }

    if (!this.classicUiMode) {
      this.ambientEnabled = true;
      const ctx = this.ensureContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => undefined);
      }
      if (!this.ambientRunning) {
        this.startAmbient();
      } else {
        this.syncAmbientGain();
        this.applyCurrentChord(0.95);
        this.pulseAmbientSwell(145);
        this.triggerCrystallineShimmer();
      }
    }

    return this.mood;
  }

  /**
   * Multi-source automatic ducking (e.g. 'media', 'media-web', 'game', 'stream').
   * Synth smoothly fades to 0% whenever any playback reason is active, and fades back in once all clear.
   */
  setDuckReason(reason: string, active: boolean): void {
    if (active) {
      this.duckReasons.add(reason);
    } else {
      this.duckReasons.delete(reason);
    }
    this.syncAmbientGain();
  }

  /** Backwards-compatible single ducking toggle (maps to 'default' reason). */
  setDucked(ducked: boolean): void {
    this.setDuckReason('default', ducked);
  }

  private syncAmbientGain(): void {
    if (!this.ambientEnabled) return;
    if (!this.ambientRunning) {
      if (!this.isDucked()) {
        this.startAmbient();
      }
      return;
    }
    if (!this.ctx || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    if (this.isDucked()) {
      this.ambientGain.gain.setTargetAtTime(0.0001, now, 0.24);
    } else {
      this.ambientGain.gain.setTargetAtTime(this.AMBIENT_TARGET_GAIN, now, 0.58);
    }
  }

  private pulseAmbientSwell(boostHz = 140): void {
    if (!this.ambientRunning || this.isDucked() || !this.ctx || !this.padFilter) return;
    const preset = MOOD_PRESETS[this.mood];
    const now = this.ctx.currentTime;
    try {
      this.padFilter.frequency.cancelScheduledValues(now);
      this.padFilter.frequency.setTargetAtTime(preset.filterHz + boostHz, now, 0.24);
      this.padFilter.frequency.setTargetAtTime(preset.filterHz, now + 0.52, 1.05);
    } catch {
      // ignore
    }
  }

  private applyCurrentChord(glideSec = 1.6): void {
    if (!this.ctx || !this.ambientRunning) return;
    const preset = MOOD_PRESETS[this.mood];
    const chordMidi = preset.chordsMidi[this.chordIndex % preset.chordsMidi.length];
    const now = this.ctx.currentTime;

    if (this.padFilter) {
      this.padFilter.frequency.setTargetAtTime(preset.filterHz, now, 0.8);
    }

    if (this.subOsc && chordMidi[0] !== undefined) {
      // Exact octave below root in pure 432Hz tuning
      this.subOsc.frequency.setTargetAtTime(midiTo432Hz(chordMidi[0] - 12), now, glideSec);
    }

    this.padVoices.forEach((voice, i) => {
      const midi = chordMidi[i % chordMidi.length];
      if (midi === undefined) return;
      const fundamentalHz = midiTo432Hz(midi);
      const octaveHz = midiTo432Hz(midi + 12); // Pure 2x harmonic in 432Hz series
      voice.oscFundamental.frequency.setTargetAtTime(fundamentalHz, now, glideSec);
      voice.oscOctave.frequency.setTargetAtTime(octaveHz, now, glideSec);
    });
  }

  private triggerCrystallineShimmer(): void {
    if (!this.ambientRunning || this.isDucked() || !this.ambientEnabled) return;
    const ctx = this.ctx;
    if (!ctx || !this.ambientGain || ctx.state !== 'running') return;

    const preset = MOOD_PRESETS[this.mood];
    const pool = preset.shimmerMidiPool;
    const midi = pool[Math.floor(Math.random() * pool.length)];
    if (midi === undefined) return;

    const freq = midiTo432Hz(midi);
    const octaveFreq = midiTo432Hz(midi + 12); // Exact 2x harmonic — zero detune

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const pan = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(octaveFreq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1850, now);
    filter.frequency.exponentialRampToValueAtTime(720, now + 2.4);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.16);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.75);

    const harmGain = ctx.createGain();
    harmGain.gain.value = 0.18;

    osc.connect(filter);
    harmonic.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(gain);

    if (pan) {
      pan.pan.value = (Math.random() - 0.5) * 0.68;
      gain.connect(pan);
      pan.connect(this.ambientGain);
      if (this.delayLeft) pan.connect(this.delayLeft);
    } else {
      gain.connect(this.ambientGain);
      if (this.delayLeft) gain.connect(this.delayLeft);
    }

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 2.9);
    harmonic.stop(now + 2.9);
  }

  private scheduleNextShimmer(): void {
    if (this.shimmerTimer) {
      window.clearTimeout(this.shimmerTimer);
      this.shimmerTimer = null;
    }
    if (!this.ambientRunning) return;
    const delayMs = 4400 + Math.round(Math.random() * 4400);
    this.shimmerTimer = window.setTimeout(() => {
      if (!this.ambientRunning) return;
      this.triggerCrystallineShimmer();
      this.scheduleNextShimmer();
    }, delayMs);
  }

  private startAmbient(): void {
    if (this.ambientRunning) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.ambientRunning = true;
    const now = ctx.currentTime;
    const preset = MOOD_PRESETS[this.mood];
    const initialChordMidi = preset.chordsMidi[this.chordIndex % preset.chordsMidi.length];

    // Main ambient bus (fades smoothly in/out & ducks cleanly to 0%)
    const ambientGain = ctx.createGain();
    ambientGain.gain.setValueAtTime(0.0001, now);
    ambientGain.gain.setTargetAtTime(
      this.isDucked() ? 0.0001 : this.AMBIENT_TARGET_GAIN,
      now,
      0.65
    );
    ambientGain.connect(this.masterGain);
    this.ambientGain = ambientGain;

    // Shared warm low-pass filter with slow LFO breathing
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(preset.filterHz, now);
    padFilter.Q.value = 0.7;
    padFilter.connect(ambientGain);
    this.padFilter = padFilter;

    // Gentle stereo delay space network (lush room width without pitch detuning)
    const delayLeft = ctx.createDelay(1.2);
    const delayRight = ctx.createDelay(1.2);
    delayLeft.delayTime.value = 0.37;
    delayRight.delayTime.value = 0.53;

    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 900;

    const fbL = ctx.createGain();
    const fbR = ctx.createGain();
    fbL.gain.value = 0.28;
    fbR.gain.value = 0.25;

    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.27;

    const panL = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    const panR = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    if (panL) panL.pan.value = -0.45;
    if (panR) panR.pan.value = 0.45;

    padFilter.connect(delayLeft);
    delayLeft.connect(delayFilter);
    delayFilter.connect(delayRight);
    delayLeft.connect(fbL);
    fbL.connect(delayRight);
    delayRight.connect(fbR);
    fbR.connect(delayLeft);

    if (panL && panR) {
      delayLeft.connect(panL);
      delayRight.connect(panR);
      panL.connect(wetGain);
      panR.connect(wetGain);
    } else {
      delayLeft.connect(wetGain);
      delayRight.connect(wetGain);
    }
    wetGain.connect(ambientGain);

    this.delayLeft = delayLeft;

    // Slow LFO modulating padFilter cutoff frequency (+/- 90 Hz over ~16s cycle) — filter only, never pitch
    const lfoOsc = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfoOsc.type = 'sine';
    lfoOsc.frequency.value = 0.062;
    lfoGain.gain.value = 90;
    lfoOsc.connect(lfoGain);
    lfoGain.connect(padFilter.frequency);
    lfoOsc.start(now);
    this.lfoOsc = lfoOsc;

    // Pure 432Hz sub-bass warm foundation (exact octave below root)
    const subOsc = ctx.createOscillator();
    const subFilter = ctx.createBiquadFilter();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(midiTo432Hz(initialChordMidi[0] - 12), now);
    subFilter.type = 'lowpass';
    subFilter.frequency.value = 148;
    subGain.gain.value = 0.34;
    subOsc.connect(subFilter);
    subFilter.connect(subGain);
    subGain.connect(ambientGain);
    subOsc.start(now);
    this.subOsc = subOsc;

    // 4 stereo-spread pure 432Hz harmonic voices (fundamental sine + gentle 2nd harmonic octave sine, ZERO detune)
    const panPositions = [-0.44, 0.38, -0.24, 0.46];
    this.padVoices = initialChordMidi.map((midi, idx) => {
      const oscFundamental = ctx.createOscillator();
      const oscOctave = ctx.createOscillator();
      const octaveGain = ctx.createGain();
      const voiceGain = ctx.createGain();
      const panner =
        typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;

      oscFundamental.type = 'sine';
      oscOctave.type = 'sine';
      oscFundamental.frequency.setValueAtTime(midiTo432Hz(midi), now);
      oscOctave.frequency.setValueAtTime(midiTo432Hz(midi + 12), now);

      octaveGain.gain.value = idx === 0 ? 0.18 : 0.14;
      voiceGain.gain.value = idx === 0 ? 0.28 : idx === 1 ? 0.23 : 0.18;

      oscFundamental.connect(voiceGain);
      oscOctave.connect(octaveGain);
      octaveGain.connect(voiceGain);

      if (panner) {
        panner.pan.value = panPositions[idx % panPositions.length];
        voiceGain.connect(panner);
        panner.connect(padFilter);
      } else {
        voiceGain.connect(padFilter);
      }

      oscFundamental.start(now);
      oscOctave.start(now);
      return { oscFundamental, oscOctave, octaveGain, gain: voiceGain, panner };
    });

    this.ambientNodes = [
      ambientGain,
      padFilter,
      delayLeft,
      delayRight,
      delayFilter,
      fbL,
      fbR,
      wetGain,
      lfoGain,
      subFilter,
      subGain,
      ...(panL ? [panL] : []),
      ...(panR ? [panR] : []),
    ];

    // Evolve chord progression every 7.8 seconds
    this.chordTimer = window.setInterval(() => {
      if (!this.ambientRunning) return;
      const count = MOOD_PRESETS[this.mood].chordsMidi.length;
      this.chordIndex = (this.chordIndex + 1) % count;
      this.applyCurrentChord(1.8);
    }, 7800);

    // Begin soft 432Hz crystalline shimmer overtones
    this.scheduleNextShimmer();
  }

  private stopAmbient(): void {
    if (!this.ambientRunning) return;
    this.ambientRunning = false;

    if (this.chordTimer) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    if (this.shimmerTimer) {
      window.clearTimeout(this.shimmerTimer);
      this.shimmerTimer = null;
    }

    const ctx = this.ctx;
    const gain = this.ambientGain;
    const voices = this.padVoices;
    const subOsc = this.subOsc;
    const lfoOsc = this.lfoOsc;
    const nodes = this.ambientNodes;

    this.ambientGain = null;
    this.padFilter = null;
    this.padVoices = [];
    this.subOsc = null;
    this.lfoOsc = null;
    this.delayLeft = null;
    this.ambientNodes = [];

    if (ctx && gain) {
      try {
        gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.18);
        window.setTimeout(() => {
          voices.forEach((v) => {
            try {
              v.oscFundamental.stop();
              v.oscOctave.stop();
              v.oscFundamental.disconnect();
              v.oscOctave.disconnect();
              v.octaveGain.disconnect();
              v.gain.disconnect();
              v.panner?.disconnect();
            } catch {
              // ignore
            }
          });
          try {
            subOsc?.stop();
            subOsc?.disconnect();
          } catch {
            // ignore
          }
          try {
            lfoOsc?.stop();
            lfoOsc?.disconnect();
          } catch {
            // ignore
          }
          nodes.forEach((n) => {
            try {
              n.disconnect();
            } catch {
              // ignore
            }
          });
        }, 480);
      } catch {
        // ignore
      }
    }
  }

  // =========================================================================
  // MODERN, CLASSY PS5 / XBOX SERIES X INSPIRED UI FOLEY (432Hz-HARMONIZED)
  // =========================================================================

  /** Crisp, soft woody/glassy micro-tick for horizontal left/right focus moves. */
  playNavHorizontal(): void {
    if (!this.uiSoundsEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    // Resonant woody-glass core impulse (fast pitch drop, pure sine — zero harshness)
    const body = ctx.createOscillator();
    const bodyFilter = ctx.createBiquadFilter();
    const bodyGain = ctx.createGain();

    body.type = 'sine';
    body.frequency.setValueAtTime(midiTo432Hz(84), now); // C6 (432Hz)
    body.frequency.exponentialRampToValueAtTime(midiTo432Hz(76), now + 0.022);

    bodyFilter.type = 'lowpass';
    bodyFilter.frequency.setValueAtTime(2200, now);

    bodyGain.gain.setValueAtTime(0.0008, now);
    bodyGain.gain.linearRampToValueAtTime(0.085, now + 0.003);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);

    body.connect(bodyFilter);
    bodyFilter.connect(bodyGain);
    bodyGain.connect(this.masterGain);
    body.start(now);
    body.stop(now + 0.048);

    // Whisper-soft tactile glass click transient
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = 'bandpass';
    nFilter.frequency.setValueAtTime(2400, now);
    nFilter.Q.value = 2.2;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.026, now);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);

    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.016);
  }

  /** Soft, slightly deeper cushioned woody-glass tick for vertical up/down moves. */
  playNavVertical(): void {
    if (!this.uiSoundsEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    // Warm woody resonant pop
    const wood = ctx.createOscillator();
    const woodFilter = ctx.createBiquadFilter();
    const woodGain = ctx.createGain();

    wood.type = 'sine';
    wood.frequency.setValueAtTime(midiTo432Hz(74), now); // D5 (432Hz)
    wood.frequency.exponentialRampToValueAtTime(midiTo432Hz(64), now + 0.032);

    woodFilter.type = 'lowpass';
    woodFilter.frequency.setValueAtTime(1450, now);

    woodGain.gain.setValueAtTime(0.0008, now);
    woodGain.gain.linearRampToValueAtTime(0.092, now + 0.004);
    woodGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.056);

    wood.connect(woodFilter);
    woodFilter.connect(woodGain);
    woodGain.connect(this.masterGain);
    wood.start(now);
    wood.stop(now + 0.062);

    // Cushioned low-mid warmth
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(midiTo432Hz(57), now); // A3 (216Hz)
    sub.frequency.exponentialRampToValueAtTime(midiTo432Hz(50), now + 0.045);

    subGain.gain.setValueAtTime(0.0008, now);
    subGain.gain.linearRampToValueAtTime(0.055, now + 0.006);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);

    sub.connect(subGain);
    subGain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.074);
  }

  /** Warm, velvety two-tone harmonic confirm/select chime (PS5/Xbox Series X feel). */
  playConfirm(): void {
    if (!this.uiSoundsEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2150, now);
    filter.frequency.exponentialRampToValueAtTime(1150, now + 0.28);
    filter.connect(this.masterGain);

    // Two-step velvety rising fifth + delicate octave sheen in pure 432Hz
    const tones: Array<{ midi: number; offset: number; peak: number; dur: number }> = [
      { midi: 69, offset: 0, peak: 0.072, dur: 0.21 }, // A4 = 432Hz
      { midi: 76, offset: 0.032, peak: 0.064, dur: 0.28 }, // E5 (432Hz)
      { midi: 81, offset: 0.042, peak: 0.028, dur: 0.31 }, // A5 = 864Hz subtle velvet sheen
    ];

    tones.forEach(({ midi, offset, peak, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + offset;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiTo432Hz(midi), t);

      gain.gain.setValueAtTime(0.0006, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(gain);
      gain.connect(filter);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    });
  }

  /** Smooth, understated descending glassy whoosh for Back / Cancel / Closing overlay. */
  playBack(): void {
    if (!this.uiSoundsEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    // Gentle downward sine glide
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiTo432Hz(71), now); // B4 (432Hz)
    osc.frequency.exponentialRampToValueAtTime(midiTo432Hz(64), now + 0.105); // E4 (432Hz)

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1150, now);
    filter.frequency.exponentialRampToValueAtTime(480, now + 0.14);

    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(0.068, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.175);

    // Subtle descending airy glass whoosh
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = 'bandpass';
    nFilter.frequency.setValueAtTime(1650, now);
    nFilter.frequency.exponentialRampToValueAtTime(560, now + 0.13);
    nFilter.Q.value = 1.4;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0005, now);
    nGain.gain.linearRampToValueAtTime(0.02, now + 0.022);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.145);

    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.155);
  }

  /** Refined airy glass glide for LB/RB top-bar tab transitions & mode switches. */
  playTabSwitch(): void {
    this.pulseAmbientSwell(125);
    if (!this.uiSoundsEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    [62, 69].forEach((midi, i) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const t = now + i * 0.018;
      const startHz = midiTo432Hz(midi);
      const endHz = midiTo432Hz(midi + 5); // Smooth rising fourth in 432Hz

      osc.type = 'sine';
      osc.frequency.setValueAtTime(startHz, t);
      osc.frequency.exponentialRampToValueAtTime(endHz, t + 0.13);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1450, t);

      gain.gain.setValueAtTime(0.0006, t);
      gain.gain.linearRampToValueAtTime(i === 0 ? 0.048 : 0.032, t + 0.022);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.21);
    });

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = 'bandpass';
    nFilter.frequency.setValueAtTime(880, now);
    nFilter.frequency.exponentialRampToValueAtTime(1950, now + 0.13);
    nFilter.Q.value = 1.5;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0005, now);
    nGain.gain.linearRampToValueAtTime(0.015, now + 0.036);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.17);
  }

  /** Polished, lush velvet swell for opening Xbox Guide & Control Center overlays. */
  playMenuOpen(): void {
    this.pulseAmbientSwell(160);
    if (!this.uiSoundsEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.14);
    filter.frequency.exponentialRampToValueAtTime(1100, now + 0.34);
    filter.connect(this.masterGain);

    // Lush ascending 3-voice 432Hz bloom (D4 - A4 - D5)
    [62, 69, 74].forEach((midi, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + idx * 0.024;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiTo432Hz(midi), t);

      gain.gain.setValueAtTime(0.0006, t);
      gain.gain.linearRampToValueAtTime(idx === 2 ? 0.034 : 0.048, t + 0.048);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);

      osc.connect(gain);
      gain.connect(filter);
      osc.start(t);
      osc.stop(t + 0.35);
    });

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = 'bandpass';
    nFilter.frequency.setValueAtTime(750, now);
    nFilter.frequency.exponentialRampToValueAtTime(1800, now + 0.18);
    nFilter.Q.value = 1.3;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0005, now);
    nGain.gain.linearRampToValueAtTime(0.014, now + 0.05);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.21);
  }

  /** Clean, understated crystalline dual-note chime for info toasts. */
  playToast(): void {
    if (!this.uiSoundsEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    [76, 83].forEach((midi, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + idx * 0.062;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiTo432Hz(midi), t);

      gain.gain.setValueAtTime(0.0006, t);
      gain.gain.linearRampToValueAtTime(0.042, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.27);
    });
  }

  /** Soft, muted woody double-tap warning tone for errors. */
  playError(): void {
    if (!this.uiSoundsEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    [0, 0.11].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const t = now + offset;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiTo432Hz(idx === 0 ? 55 : 52), t);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(480, t);

      gain.gain.setValueAtTime(0.0008, t);
      gain.gain.linearRampToValueAtTime(0.075, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.105);
    });
  }

  // Backwards-compatible aliases
  playMove(): void {
    this.playNavHorizontal();
  }

  playSelect(): void {
    this.playConfirm();
  }

  playLaunch(): void {
    this.playConfirm();
  }

  playWhoosh(): void {
    this.playTabSwitch();
  }

  playTabSwoosh(): void {
    this.playTabSwitch();
  }
}

export const uiAudio = new UiAudioEngine();
