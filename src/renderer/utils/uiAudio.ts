class UiAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientOscs: OscillatorNode[] = [];
  private ambientRunning = false;

  private uiSoundsEnabled = true;
  private ambientEnabled = false;
  private volume = 0.45;
  private ducked = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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

  playFocusChime(): void {
    if (!this.uiSoundsEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now); // D5
    osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.06); // E5

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playSelectChord(): void {
    if (!this.uiSoundsEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const notes = [392.0, 493.88, 587.33, 739.99]; // Gmaj7 glassy arpeggio
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + idx * 0.028;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.075, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  playBackTone(): void {
    if (!this.uiSoundsEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(293.66, now + 0.12);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.07, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playTabSwoosh(): void {
    if (!this.uiSoundsEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(261.63, now);
    osc.frequency.exponentialRampToValueAtTime(392.0, now + 0.15);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }
}

export const uiAudio = new UiAudioEngine();
