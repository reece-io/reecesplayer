import type { NavTab } from '@shared/types';

type AmbientMood = 'home' | 'vault' | 'media' | 'stream' | 'settings';

interface MoodConfig {
  filterHz: number;
  chords: number[][]; // 4-note voicings in Hz (bass root + 3 lush upper pad voices)
  shimmerPool: number[]; // high crystalline overtone candidates in Hz
}

const MOOD_PRESETS: Record<AmbientMood, MoodConfig> = {
  // Luminous PS5-inspired Lydian / Maj9 progression
  home: {
    filterHz: 540,
    chords: [
      [130.81, 196.0, 293.66, 329.63], // Cmaj9
      [174.61, 220.0, 329.63, 392.0], // Fmaj9
      [110.0, 196.0, 246.94, 329.63], // Amin9
      [146.83, 196.0, 293.66, 392.0], // Gsus4/9
    ],
    shimmerPool: [587.33, 659.25, 783.99, 987.77, 1174.66],
  },
  // Warm nostalgic retro vault fifths & minor-9ths
  vault: {
    filterHz: 460,
    chords: [
      [146.83, 220.0, 261.63, 329.63], // Dmin9
      [116.54, 174.61, 261.63, 329.63], // Bbmaj9
      [98.0, 174.61, 220.0, 293.66], // Gmin9
      [110.0, 164.81, 246.94, 293.66], // Asus4
    ],
    shimmerPool: [523.25, 587.33, 659.25, 880.0, 1046.5],
  },
  // Deep cinema obsidian pads
  media: {
    filterHz: 370,
    chords: [
      [123.47, 164.81, 246.94, 293.66], // Emin9
      [130.81, 196.0, 246.94, 329.63], // Cmaj9
      [110.0, 164.81, 220.0, 293.66], // Amin11
      [123.47, 185.0, 246.94, 329.63], // Bsus4
    ],
    shimmerPool: [493.88, 587.33, 659.25, 783.99],
  },
  // Soft low-profile haze (also auto-ducked during active Stream Portal viewing)
  stream: {
    filterHz: 320,
    chords: [
      [110.0, 164.81, 246.94, 329.63],
      [130.81, 196.0, 246.94, 329.63],
    ],
    shimmerPool: [523.25, 659.25, 783.99],
  },
  // Calm, crystalline precision for Settings / Setup
  settings: {
    filterHz: 490,
    chords: [
      [146.83, 196.0, 246.94, 369.99], // Gmaj9
      [146.83, 220.0, 293.66, 369.99], // Dmaj7
      [123.47, 196.0, 246.94, 329.63], // Emin9
      [130.81, 196.0, 293.66, 392.0], // Cadd9
    ],
    shimmerPool: [587.33, 739.99, 783.99, 987.77, 1174.66],
  },
};

interface PadVoice {
  oscA: OscillatorNode;
  oscB: OscillatorNode;
  gain: GainNode;
  panner: StereoPannerNode | null;
}

class UiAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  // Generative PS5-style ambient synth graph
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
  private volume = 0.45;
  private duckReasons = new Set<string>();
  private unlockListenersBound = false;

  private readonly AMBIENT_TARGET_GAIN = 0.088;

  private isDucked(): boolean {
    return this.duckReasons.size > 0;
  }

  private bindAutoUnlock(): void {
    if (this.unlockListenersBound || typeof window === 'undefined') return;
    this.unlockListenersBound = true;
    const unlock = () => {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => undefined);
      }
      if (this.ambientEnabled && !this.ambientRunning) {
        this.startAmbient();
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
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
      this.masterGain.gain.value = this.volume;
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
    const length = Math.floor(ctx.sampleRate * 0.2);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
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
    this.uiSoundsEnabled = opts.classicUiMode ? false : opts.uiSoundsEnabled;
    this.ambientEnabled = opts.classicUiMode ? false : opts.ambientAudioEnabled;
    this.volume = Math.max(0, Math.min(1, opts.audioVolume));

    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    }

    if (this.ambientEnabled) {
      if (!this.ambientRunning) {
        this.startAmbient();
      } else {
        this.syncAmbientGain();
      }
    } else {
      this.stopAmbient();
    }
  }

  /** Context-aware mood shift tied to active console screen. */
  setMood(tab: NavTab): void {
    const nextMood: AmbientMood =
      tab === 'setup' ? 'settings' : (tab as AmbientMood);
    if (this.mood === nextMood) return;
    this.mood = nextMood;
    this.chordIndex = 0;

    if (this.ambientRunning && this.ctx) {
      this.applyCurrentChord(1.25);
      this.pulseAmbientSwell(110);
    }
  }

  /**
   * Multi-source automatic ducking (e.g. 'media', 'game', 'stream').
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
      this.ambientGain.gain.setTargetAtTime(0.0001, now, 0.26);
    } else {
      this.ambientGain.gain.setTargetAtTime(this.AMBIENT_TARGET_GAIN, now, 0.72);
    }
  }

  private pulseAmbientSwell(boostHz = 150): void {
    if (!this.ambientRunning || this.isDucked() || !this.ctx || !this.padFilter) return;
    const preset = MOOD_PRESETS[this.mood];
    const now = this.ctx.currentTime;
    try {
      this.padFilter.frequency.cancelScheduledValues(now);
      this.padFilter.frequency.setTargetAtTime(preset.filterHz + boostHz, now, 0.28);
      this.padFilter.frequency.setTargetAtTime(preset.filterHz, now + 0.55, 1.1);
    } catch {
      // ignore
    }
  }

  private applyCurrentChord(glideSec = 1.6): void {
    if (!this.ctx || !this.ambientRunning) return;
    const preset = MOOD_PRESETS[this.mood];
    const chord = preset.chords[this.chordIndex % preset.chords.length];
    const now = this.ctx.currentTime;

    if (this.padFilter) {
      this.padFilter.frequency.setTargetAtTime(preset.filterHz, now, 0.85);
    }

    if (this.subOsc && chord[0]) {
      this.subOsc.frequency.setTargetAtTime(chord[0] * 0.5, now, glideSec);
    }

    this.padVoices.forEach((voice, i) => {
      const freq = chord[i % chord.length];
      if (!freq) return;
      voice.oscA.frequency.setTargetAtTime(freq, now, glideSec);
      voice.oscB.frequency.setTargetAtTime(freq, now, glideSec);
    });
  }

  private triggerCrystallineShimmer(): void {
    if (!this.ambientRunning || this.isDucked() || !this.ambientEnabled) return;
    const ctx = this.ctx;
    if (!ctx || !this.ambientGain || ctx.state !== 'running') return;

    const preset = MOOD_PRESETS[this.mood];
    const pool = preset.shimmerPool;
    const freq = pool[Math.floor(Math.random() * pool.length)];
    if (!freq) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const pan = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(freq * 2, now);
    harmonic.detune.setValueAtTime(4, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1900, now);
    filter.frequency.exponentialRampToValueAtTime(750, now + 2.4);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.7);

    const harmGain = ctx.createGain();
    harmGain.gain.value = 0.22;

    osc.connect(filter);
    harmonic.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(gain);

    if (pan) {
      pan.pan.value = (Math.random() - 0.5) * 0.72;
      gain.connect(pan);
      pan.connect(this.ambientGain);
      if (this.delayLeft) pan.connect(this.delayLeft);
    } else {
      gain.connect(this.ambientGain);
      if (this.delayLeft) gain.connect(this.delayLeft);
    }

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 2.85);
    harmonic.stop(now + 2.85);
  }

  private scheduleNextShimmer(): void {
    if (this.shimmerTimer) {
      window.clearTimeout(this.shimmerTimer);
      this.shimmerTimer = null;
    }
    if (!this.ambientRunning) return;
    const delayMs = 4200 + Math.round(Math.random() * 4400);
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
    const initialChord = preset.chords[0];

    // Main ambient bus (fades smoothly in/out & ducks cleanly to 0%)
    const ambientGain = ctx.createGain();
    ambientGain.gain.setValueAtTime(0.0001, now);
    ambientGain.gain.setTargetAtTime(
      this.isDucked() ? 0.0001 : this.AMBIENT_TARGET_GAIN,
      now,
      0.85
    );
    ambientGain.connect(this.masterGain);
    this.ambientGain = ambientGain;

    // Shared warm low-pass filter with gentle LFO breathing
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(preset.filterHz, now);
    padFilter.Q.value = 0.75;
    padFilter.connect(ambientGain);
    this.padFilter = padFilter;

    // Gentle stereo delay space network (subtle lush room feel)
    const delayLeft = ctx.createDelay(1.2);
    const delayRight = ctx.createDelay(1.2);
    delayLeft.delayTime.value = 0.37;
    delayRight.delayTime.value = 0.53;

    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 920;

    const fbL = ctx.createGain();
    const fbR = ctx.createGain();
    fbL.gain.value = 0.28;
    fbR.gain.value = 0.25;

    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.26;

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

    // Slow LFO modulating padFilter frequency (+/- 95 Hz over ~15s cycle)
    const lfoOsc = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfoOsc.type = 'sine';
    lfoOsc.frequency.value = 0.065;
    lfoGain.gain.value = 95;
    lfoOsc.connect(lfoGain);
    lfoGain.connect(padFilter.frequency);
    lfoOsc.start(now);
    this.lfoOsc = lfoOsc;

    // Sub-bass warm foundation (octave below root)
    const subOsc = ctx.createOscillator();
    const subFilter = ctx.createBiquadFilter();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(initialChord[0] * 0.5, now);
    subFilter.type = 'lowpass';
    subFilter.frequency.value = 150;
    subGain.gain.value = 0.32;
    subOsc.connect(subFilter);
    subFilter.connect(subGain);
    subGain.connect(ambientGain);
    subOsc.start(now);
    this.subOsc = subOsc;

    // 4 lush stereo-spread detuned pad voices (2 oscillators per voice)
    const panPositions = [-0.42, 0.36, -0.22, 0.44];
    this.padVoices = initialChord.map((freq, idx) => {
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const voiceGain = ctx.createGain();
      const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;

      oscA.type = 'sine';
      oscB.type = 'triangle';
      oscA.frequency.setValueAtTime(freq, now);
      oscB.frequency.setValueAtTime(freq, now);
      oscA.detune.value = -5.5 + idx * 1.1;
      oscB.detune.value = 5.5 - idx * 0.8;

      // Upper voices sit slightly softer than foundation voices
      voiceGain.gain.value = idx === 0 ? 0.24 : idx === 1 ? 0.2 : 0.16;

      oscA.connect(voiceGain);
      oscB.connect(voiceGain);
      if (panner) {
        panner.pan.value = panPositions[idx % panPositions.length];
        voiceGain.connect(panner);
        panner.connect(padFilter);
      } else {
        voiceGain.connect(padFilter);
      }

      oscA.start(now);
      oscB.start(now);
      return { oscA, oscB, gain: voiceGain, panner };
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
      const count = MOOD_PRESETS[this.mood].chords.length;
      this.chordIndex = (this.chordIndex + 1) % count;
      this.applyCurrentChord(1.8);
    }, 7800);

    // Begin soft crystalline shimmer overtones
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
        gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.22);
        window.setTimeout(() => {
          voices.forEach((v) => {
            try {
              v.oscA.stop();
              v.oscB.stop();
              v.oscA.disconnect();
              v.oscB.disconnect();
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
        }, 520);
      } catch {
        // ignore
      }
    }
  }

  /** Crisp, subtle tactile tick for left/right horizontal rail navigation. */
  playNavHorizontal(): void {
    if (!this.uiSoundsEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1080, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.036);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1250, now);
    filter.Q.value = 1.4;

    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = 'highpass';
    nFilter.frequency.setValueAtTime(2600, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.018, now);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);

    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.02);
  }

  /** Deeper soft cushioned thud for vertical up/down row transitions. */
  playNavVertical(): void {
    if (!this.uiSoundsEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(118, now + 0.068);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.095, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  /** Airy glass sweep for LB/RB top-hub tab transitions and overlays. */
  playTabSwitch(): void {
    this.pulseAmbientSwell(135);
    if (!this.uiSoundsEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    [293.66, 440.0].forEach((baseFreq, i) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, now + i * 0.018);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.335, now + 0.14 + i * 0.018);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1100, now);

      gain.gain.setValueAtTime(0.0008, now + i * 0.018);
      gain.gain.linearRampToValueAtTime(i === 0 ? 0.048 : 0.032, now + 0.025 + i * 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21 + i * 0.018);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + i * 0.018);
      osc.stop(now + 0.23 + i * 0.018);
    });

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = 'bandpass';
    nFilter.frequency.setValueAtTime(900, now);
    nFilter.frequency.exponentialRampToValueAtTime(2200, now + 0.14);
    nFilter.Q.value = 1.6;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0005, now);
    nGain.gain.linearRampToValueAtTime(0.016, now + 0.04);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);

    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.18);
  }

  /** Warm harmonic console chime for confirming / launching. */
  playConfirm(): void {
    if (!this.uiSoundsEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const notes = [392.0, 493.88, 587.33, 880.0];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + idx * 0.024;

      osc.type = idx < 2 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.detune.setValueAtTime((idx - 1.5) * 3, t);

      gain.gain.setValueAtTime(0.0008, t);
      gain.gain.linearRampToValueAtTime(idx === 3 ? 0.045 : 0.062, t + 0.016);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.39);
    });
  }

  /** Soft downward sweep for Back / Cancel / Closing overlay. */
  playBack(): void {
    if (!this.uiSoundsEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(255, now + 0.115);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.165);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  /** Subtle dual-bell notification chime for info toasts. */
  playToast(): void {
    if (!this.uiSoundsEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    [659.25, 987.77].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + idx * 0.065;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0008, t);
      gain.gain.linearRampToValueAtTime(0.042, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  /** Muted low double-pulse warning tone for errors. */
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

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(idx === 0 ? 196 : 164.81, t);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.075, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.105);
    });
  }

  // Backwards-compatible aliases
  playFocusChime(): void {
    this.playNavHorizontal();
  }

  playSelectChord(): void {
    this.playConfirm();
  }

  playBackTone(): void {
    this.playBack();
  }

  playTabSwoosh(): void {
    this.playTabSwitch();
  }
}

export const uiAudio = new UiAudioEngine();
