class UiAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientOscs: OscillatorNode[] = [];
  private ambientRunning = false;
  private noiseBuffer: AudioBuffer | null = null;

  private uiSoundsEnabled = true;
  private ambientEnabled = false;
  private volume = 0.45;
  private ducked = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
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

    if (this.ambientEnabled && !this.ducked) {
      this.startAmbient();
    } else {
      this.stopAmbient();
    }
  }

  setDucked(ducked: boolean): void {
    this.ducked = ducked;
    if (!this.ctx || !this.ambientGain) return;
    if (ducked) {
      this.ambientGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.25);
    } else if (this.ambientEnabled) {
      if (!this.ambientRunning) this.startAmbient();
      this.ambientGain.gain.setTargetAtTime(0.065, this.ctx.currentTime, 0.6);
    }
  }

  private startAmbient(): void {
    if (this.ambientRunning) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.ambientRunning = true;
    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    padGain.gain.linearRampToValueAtTime(this.ducked ? 0.0001 : 0.065, ctx.currentTime + 1.8);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.8;

    padGain.connect(filter);
    filter.connect(this.masterGain);
    this.ambientGain = padGain;

    // Warm PlayStation-inspired suspended 9th drone (C3, G3, D4, E4)
    const freqs = [130.81, 196.0, 293.66, 329.63];
    this.ambientOscs = freqs.map((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (i - 1.5) * 4;
      osc.connect(padGain);
      osc.start();
      return osc;
    });
  }

  private stopAmbient(): void {
    if (!this.ambientRunning) return;
    this.ambientRunning = false;
    const ctx = this.ctx;
    const oscs = this.ambientOscs;
    const gain = this.ambientGain;
    this.ambientOscs = [];
    this.ambientGain = null;

    if (ctx && gain) {
      try {
        gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.2);
        setTimeout(() => {
          oscs.forEach((o) => {
            try {
              o.stop();
              o.disconnect();
            } catch {
              // ignore
            }
          });
          gain.disconnect();
        }, 400);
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

    // Soft glass transient body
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

    // Subtle micro-click texture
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

  /** Airy glass sweep for LB/RB top-hub tab transitions and Control Center open. */
  playTabSwitch(): void {
    if (!this.uiSoundsEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    // Harmonic upward glide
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

    // Subtle airy breath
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
    const notes = [392.0, 493.88, 587.33, 880.0]; // Gmaj9 warm glass chord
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
