class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private enabled = true;

  private ensure(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();

      // Master compressor so heavy slams punch hard without harsh clipping
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 8;
      comp.attack.value = 0.002;
      comp.release.value = 0.18;

      const gain = this.ctx.createGain();
      gain.gain.value = 0.92;
      gain.connect(comp);
      comp.connect(this.ctx.destination);
      this.master = gain;

      // Pre-generate 1.2s white noise buffer once for zero-lag transients
      const len = Math.floor(this.ctx.sampleRate * 1.2);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuf = buf;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private out(): AudioNode {
    return this.master || this.ctx!.destination;
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType = 'sine',
    vol = 0.14,
    endFreq?: number,
    delay = 0
  ) {
    const c = this.ensure();
    if (!c) return;
    const start = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(18, endFreq), start + dur);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(this.out());
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  private noiseBurst(
    dur: number,
    vol: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    q = 1.2,
    delay = 0
  ) {
    const c = this.ensure();
    if (!c || !this.noiseBuf) return;
    const start = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuf;

    const filter = c.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(freqStart, start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), start + dur);

    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.out());
    src.start(start);
    src.stop(start + dur + 0.02);
  }

  private makeDistortion(amount = 40): WaveShaperNode {
    const c = this.ctx!;
    const ws = c.createWaveShaper();
    const n = 256;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
    }
    ws.curve = curve;
    ws.oversample = '2x';
    return ws;
  }

  setEnabled(v: boolean) {
    this.enabled = v;
  }
  isEnabled(): boolean {
    return this.enabled;
  }

  click() {
    this.tone(720, 0.04, 'triangle', 0.09, 460);
  }

  // Crisp card whip + woody table snap
  playCard() {
    this.noiseBurst(0.065, 0.22, 'bandpass', 2400, 900, 1.4);
    this.tone(220, 0.085, 'triangle', 0.22, 68);
    this.tone(540, 0.045, 'sine', 0.08, 280);
  }

  // Heavy 5-Card Combo Slam (punchier than regular play!)
  comboSlam() {
    const c = this.ensure();
    if (!c) return;
    // Heavy table thud + crisp slap
    this.noiseBurst(0.11, 0.36, 'bandpass', 1800, 420, 1.1);
    this.tone(170, 0.24, 'triangle', 0.36, 42);
    this.tone(110, 0.28, 'sine', 0.34, 34);
    // Power accent chord
    this.tone(330, 0.16, 'sawtooth', 0.09, 290, 0.01);
    this.tone(495, 0.18, 'triangle', 0.1, 440, 0.02);
  }

  pass() {
    this.tone(190, 0.075, 'sine', 0.1, 125);
  }

  join() {
    this.tone(523.25, 0.08, 'triangle', 0.12);
    this.tone(783.99, 0.14, 'triangle', 0.14, undefined, 0.075);
  }

  emote() {
    this.tone(660, 0.08, 'sine', 0.1, 920);
  }

  yourTurn() {
    this.tone(587.33, 0.09, 'sine', 0.09);
    this.tone(880, 0.14, 'sine', 0.1, undefined, 0.08);
  }

  coin() {
    this.tone(987.77, 0.08, 'sine', 0.12);
    this.tone(1318.51, 0.16, 'triangle', 0.14, undefined, 0.07);
    this.tone(1975.53, 0.14, 'sine', 0.07, undefined, 0.12);
  }

  /**
   * FEROCIOUS MULTI-LAYERED BANTING / BOM IMPACT!
   * Includes sub-bass earthquake drop, mahogany slap crack, distorted brass growl,
   * plus a signature accent layer tailored to the equipped Visual Effect!
   */
  slam(fxMode = 'classic') {
    const c = this.ensure();
    if (!c) return;
    const now = c.currentTime;

    // 1. Sub-Bass Earthquake Drop (175Hz -> 26Hz)
    const subOsc = c.createOscillator();
    const subGain = c.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(175, now);
    subOsc.frequency.exponentialRampToValueAtTime(26, now + 0.48);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.62, now + 0.006);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.54);
    subOsc.connect(subGain);
    subGain.connect(this.out());
    subOsc.start(now);
    subOsc.stop(now + 0.56);

    // 2. Ferocious Distorted Sawtooth Power Growl (A1 + E2 + A2)
    const growlFilter = c.createBiquadFilter();
    growlFilter.type = 'lowpass';
    growlFilter.Q.value = 3.2;
    growlFilter.frequency.setValueAtTime(3200, now);
    growlFilter.frequency.exponentialRampToValueAtTime(160, now + 0.44);

    const dist = this.makeDistortion(55);
    const growlGain = c.createGain();
    growlGain.gain.setValueAtTime(0.001, now);
    growlGain.gain.linearRampToValueAtTime(0.32, now + 0.008);
    growlGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);

    growlFilter.connect(dist);
    dist.connect(growlGain);
    growlGain.connect(this.out());

    [55, 82.41, 110.5].forEach(f => {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f * 1.12, now);
      o.frequency.exponentialRampToValueAtTime(f * 0.86, now + 0.42);
      o.connect(growlFilter);
      o.start(now);
      o.stop(now + 0.46);
    });

    // 3. Sharp Mahogany Table Crack / Card Whip Transient
    this.noiseBurst(0.14, 0.55, 'highpass', 1600, 520, 0.9);
    this.noiseBurst(0.26, 0.42, 'lowpass', 900, 140, 1.5);

    // 4. Signature FX Layer!
    if (fxMode === 'lightning') {
      // High-voltage electric zap + crackle
      this.tone(2200, 0.12, 'sawtooth', 0.16, 380, 0.01);
      this.noiseBurst(0.22, 0.34, 'bandpass', 4800, 1400, 4.5, 0.02);
      this.tone(1600, 0.1, 'square', 0.1, 420, 0.09);
    } else if (fxMode === 'dragon-fire') {
      // Deep fiery dragon roar swell
      this.noiseBurst(0.55, 0.45, 'bandpass', 620, 180, 2.4, 0.03);
      this.tone(92, 0.45, 'sawtooth', 0.2, 40, 0.02);
    } else if (fxMode === 'gold-aura') {
      // Cascading golden coin shimmer
      [1318, 1568, 1975, 2637].forEach((n, idx) => {
        this.tone(n, 0.22, 'triangle', 0.11, n * 1.02, 0.04 + idx * 0.045);
      });
    } else if (fxMode === 'ice-blizzard') {
      // Crisp crystalline ice shatter
      this.noiseBurst(0.18, 0.3, 'highpass', 5200, 2800, 2.0, 0.01);
      [2093, 2793, 3520].forEach((n, idx) => {
        this.tone(n, 0.2, 'sine', 0.1, n * 0.92, 0.02 + idx * 0.03);
      });
    } else if (fxMode === 'galaxy-nova' || fxMode === 'rainbow-holo') {
      // Cosmic synth shimmer chord
      [440, 554.37, 659.25, 880, 1108.73].forEach((n, idx) => {
        this.tone(n, 0.36, 'triangle', 0.09, n * 1.08, 0.02 + idx * 0.035);
      });
    } else if (fxMode === 'sakura-storm') {
      // Wind whoosh + pentatonic chime
      this.noiseBurst(0.35, 0.24, 'bandpass', 1800, 600, 2.2, 0.02);
      [587.33, 783.99, 1046.5, 1174.66].forEach((n, idx) => {
        this.tone(n, 0.24, 'sine', 0.09, undefined, 0.03 + idx * 0.05);
      });
    }
  }

  win() {
    this.tone(140, 0.3, 'triangle', 0.28, 48);
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, i) => this.tone(n, 0.28, 'triangle', 0.16, undefined, i * 0.085));
  }

  lose() {
    const notes = [330, 293.66, 261.63, 196];
    notes.forEach((n, i) => this.tone(n, 0.24, 'sawtooth', 0.1, n * 0.96, i * 0.11));
  }
}

export const AudioFX = new SoundEngine();
