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

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 8;
      comp.attack.value = 0.002;
      comp.release.value = 0.18;

      const gain = this.ctx.createGain();
      gain.gain.value = 0.94;
      gain.connect(comp);
      comp.connect(this.ctx.destination);
      this.master = gain;

      const len = Math.floor(this.ctx.sampleRate * 1.4);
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
    gain.gain.linearRampToValueAtTime(vol, start + 0.005);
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

  private distortedGrowl(freqs: number[], dur: number, vol: number, cutoffStart = 2800, cutoffEnd = 140, delay = 0) {
    const c = this.ensure();
    if (!c) return;
    const start = c.currentTime + delay;

    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 3.2;
    filter.frequency.setValueAtTime(cutoffStart, start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(50, cutoffEnd), start + dur);

    const ws = c.createWaveShaper();
    const n = 256;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = ((3 + 55) * x * 20 * (Math.PI / 180)) / (Math.PI + 55 * Math.abs(x));
    }
    ws.curve = curve;

    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    filter.connect(ws);
    ws.connect(gain);
    gain.connect(this.out());

    freqs.forEach(f => {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f * 1.12, start);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, f * 0.84), start + dur);
      o.connect(filter);
      o.start(start);
      o.stop(start + dur + 0.02);
    });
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
   * Regular Card Play — 8 COMPLETELY DISTINCT Sound Signatures per Visual Effect!
   */
  playCard(fxMode = 'classic') {
    switch (fxMode) {
      case 'gold-aura':
        // Metallic gold coin clink + crisp snap
        this.tone(1568, 0.12, 'triangle', 0.16, 1520);
        this.tone(2349, 0.15, 'sine', 0.12, 2300, 0.02);
        this.tone(240, 0.07, 'triangle', 0.18, 90);
        break;

      case 'lightning':
        // High-voltage electric zap whip
        this.tone(2800, 0.09, 'sawtooth', 0.16, 360);
        this.noiseBurst(0.08, 0.24, 'bandpass', 4600, 1600, 4.0);
        break;

      case 'sakura-storm':
        // Silky wind whoosh + Japanese pentatonic koto pluck
        this.noiseBurst(0.11, 0.14, 'bandpass', 1900, 750, 2.2);
        this.tone(587.33, 0.18, 'triangle', 0.16, 580);
        this.tone(880, 0.15, 'sine', 0.1, undefined, 0.03);
        break;

      case 'dragon-fire':
        // Fiery ignition whoosh + hot punch
        this.noiseBurst(0.15, 0.3, 'bandpass', 1100, 240, 1.8);
        this.tone(160, 0.13, 'sawtooth', 0.2, 52);
        break;

      case 'ice-blizzard':
        // Crisp frozen crystal ping + frost hiss
        this.noiseBurst(0.08, 0.16, 'highpass', 4800, 2600, 2.0);
        this.tone(2637, 0.15, 'sine', 0.14, 2480);
        this.tone(3520, 0.12, 'triangle', 0.09, 3300, 0.015);
        break;

      case 'rainbow-holo':
        // Bright arcade prism laser chirp
        this.tone(660, 0.07, 'triangle', 0.14, 1320);
        this.tone(1320, 0.11, 'sine', 0.13, 1980, 0.045);
        break;

      case 'galaxy-nova':
        // Sci-fi cosmic gravity pulse
        this.tone(280, 0.12, 'sine', 0.22, 620);
        this.tone(620, 0.16, 'triangle', 0.14, 140, 0.04);
        break;

      case 'katana-slash':
        // Razor steel sword swipe + metallic ring
        this.noiseBurst(0.08, 0.3, 'highpass', 4200, 1200, 3.2);
        this.tone(2200, 0.14, 'sawtooth', 0.12, 820);
        this.tone(3100, 0.12, 'sine', 0.09, 2900, 0.015);
        break;

      case 'diamond-burst':
        // Brilliant diamond sparkle ping
        this.tone(2793.8, 0.16, 'sine', 0.14, 2810);
        this.tone(4186.0, 0.14, 'triangle', 0.11, 4200, 0.02);
        this.tone(3520.0, 0.12, 'sine', 0.08, undefined, 0.04);
        break;

      default:
        // Classic crisp card whip + woody mahogany knock
        this.noiseBurst(0.065, 0.22, 'bandpass', 2400, 900, 1.4);
        this.tone(220, 0.085, 'triangle', 0.22, 68);
        this.tone(540, 0.045, 'sine', 0.08, 280);
        break;
    }
  }

  /**
   * 5-Card Combo Slam — Punchier, effect-specific mid-heavy impact!
   */
  comboSlam(fxMode = 'classic') {
    switch (fxMode) {
      case 'gold-aura':
        this.tone(140, 0.34, 'triangle', 0.34, 58);
        [1046.5, 1318.5, 1568, 2093].forEach((n, i) => this.tone(n, 0.24, 'triangle', 0.14, n * 1.01, i * 0.035));
        break;

      case 'lightning':
        this.tone(3200, 0.13, 'sawtooth', 0.22, 260);
        this.noiseBurst(0.24, 0.38, 'bandpass', 4200, 680, 2.8);
        this.tone(135, 0.28, 'sine', 0.36, 36, 0.02);
        break;

      case 'sakura-storm':
        // Taiko drum + koto arpeggio
        this.tone(135, 0.26, 'triangle', 0.38, 46);
        this.noiseBurst(0.22, 0.2, 'bandpass', 1800, 580, 2.0);
        [587.33, 659.25, 880, 1174.66].forEach((n, i) => this.tone(n, 0.22, 'sine', 0.12, undefined, 0.02 + i * 0.04));
        break;

      case 'dragon-fire':
        this.distortedGrowl([65, 98], 0.32, 0.24, 2000, 160);
        this.noiseBurst(0.32, 0.38, 'bandpass', 820, 190, 2.0);
        break;

      case 'ice-blizzard':
        this.noiseBurst(0.2, 0.32, 'highpass', 5000, 2200, 1.8);
        this.tone(160, 0.25, 'sine', 0.3, 44);
        [1975, 2637, 3136, 4186].forEach((n, i) => this.tone(n, 0.22, 'sine', 0.11, n * 0.94, i * 0.025));
        break;

      case 'rainbow-holo':
        this.tone(160, 0.24, 'triangle', 0.32, 48);
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) =>
          this.tone(n, 0.2, 'sawtooth', 0.08, n * 1.15, i * 0.028)
        );
        break;

      case 'galaxy-nova':
        this.tone(180, 0.09, 'sine', 0.18, 640);
        this.tone(210, 0.36, 'sine', 0.42, 28, 0.07);
        [330, 495, 740].forEach((n, i) => this.tone(n, 0.32, 'triangle', 0.1, n * 1.06, 0.07 + i * 0.02));
        break;

      case 'katana-slash':
        this.noiseBurst(0.14, 0.44, 'bandpass', 5200, 900, 3.0);
        this.tone(2800, 0.16, 'sawtooth', 0.16, 480);
        this.tone(150, 0.28, 'sine', 0.38, 38, 0.02);
        break;

      case 'diamond-burst':
        this.tone(165, 0.26, 'sine', 0.32, 46);
        [2093, 2637, 3136, 4186, 5274].forEach((n, i) =>
          this.tone(n, 0.26, 'sine', 0.11, n * 1.01, i * 0.026)
        );
        break;

      default:
        this.noiseBurst(0.11, 0.36, 'bandpass', 1800, 420, 1.1);
        this.tone(170, 0.24, 'triangle', 0.36, 42);
        this.tone(110, 0.28, 'sine', 0.34, 34);
        this.tone(330, 0.16, 'sawtooth', 0.09, 290, 0.01);
        break;
    }
  }

  /**
   * FEROCIOUS BANTING / BOM / 2♠ / PREVIEW SLAM — 10 COMPLETELY UNIQUE ULTIMATE SOUNDS!
   */
  slam(fxMode = 'classic') {
    const c = this.ensure();
    if (!c) return;

    switch (fxMode) {
      case 'gold-aura':
        // IMPERIAL GOLDEN GONG + MASSIVE TREASURE CASCADE!
        this.tone(150, 0.52, 'sine', 0.56, 36);
        this.tone(110, 0.72, 'triangle', 0.36, 98);
        [278, 412, 622, 880].forEach(f => this.tone(f, 0.62, 'sine', 0.12, f * 0.96));
        this.noiseBurst(0.16, 0.36, 'bandpass', 2200, 700, 1.4);
        [1318, 1568, 1975, 2349, 2637, 3136].forEach((n, i) =>
          this.tone(n, 0.24, 'triangle', 0.13, n * 1.02, 0.05 + i * 0.042)
        );
        break;

      case 'lightning':
        this.tone(3600, 0.11, 'sawtooth', 0.28, 220);
        this.tone(2400, 0.1, 'square', 0.18, 180, 0.05);
        this.noiseBurst(0.14, 0.58, 'highpass', 4800, 900, 1.2);
        this.tone(160, 0.55, 'sine', 0.58, 24, 0.03);
        this.noiseBurst(0.65, 0.52, 'lowpass', 620, 75, 1.8, 0.04);
        this.distortedGrowl([55, 82.4], 0.36, 0.24, 2400, 180, 0.03);
        break;

      case 'sakura-storm':
        this.tone(165, 0.44, 'triangle', 0.6, 34);
        this.tone(95, 0.5, 'sine', 0.5, 28);
        this.noiseBurst(0.12, 0.42, 'bandpass', 1500, 380, 1.1);
        this.noiseBurst(0.55, 0.3, 'bandpass', 2400, 480, 2.6, 0.04);
        [587.33, 659.25, 783.99, 880, 1174.66, 1318.5, 1760].forEach((n, i) =>
          this.tone(n, 0.28, 'sine', 0.11, undefined, 0.03 + i * 0.045)
        );
        break;

      case 'dragon-fire':
        this.tone(185, 0.54, 'sine', 0.64, 24);
        this.distortedGrowl([52, 78, 104, 156], 0.56, 0.36, 3600, 120);
        this.noiseBurst(0.16, 0.52, 'highpass', 1800, 450, 0.9);
        this.noiseBurst(0.68, 0.54, 'bandpass', 720, 130, 2.2, 0.02);
        break;

      case 'ice-blizzard':
        this.tone(175, 0.46, 'sine', 0.52, 30);
        this.noiseBurst(0.24, 0.48, 'highpass', 5800, 2000, 1.5);
        this.noiseBurst(0.45, 0.28, 'bandpass', 3200, 800, 3.0, 0.04);
        [2093, 2489, 2793, 3322, 3951, 4698].forEach((n, i) =>
          this.tone(n, 0.26, 'sine', 0.12, n * 0.9, 0.01 + i * 0.028)
        );
        break;

      case 'katana-slash':
        // DOUBLE SAMURAI KATANA SLASH + STEEL RESONANCE + SUB DROP!
        this.noiseBurst(0.12, 0.55, 'highpass', 5400, 900, 2.6);
        this.tone(3400, 0.12, 'sawtooth', 0.24, 420);
        this.noiseBurst(0.12, 0.48, 'highpass', 4800, 750, 2.8, 0.08);
        this.tone(2900, 0.14, 'sawtooth', 0.2, 340, 0.08);
        // Steel blade ring + heavy drop
        this.tone(185, 0.48, 'sine', 0.58, 28, 0.04);
        [1760, 2637, 3520].forEach((n, i) => this.tone(n, 0.44, 'sine', 0.09, n * 0.98, 0.09 + i * 0.02));
        break;

      case 'rainbow-holo':
        this.tone(190, 0.46, 'sine', 0.56, 30);
        this.tone(1800, 0.14, 'sawtooth', 0.2, 240);
        this.noiseBurst(0.14, 0.38, 'bandpass', 3200, 700, 1.8);
        [440, 554.37, 659.25, 880, 1108.73, 1318.5, 1760].forEach((n, i) =>
          this.tone(n, 0.32, 'triangle', 0.11, n * 1.12, 0.02 + i * 0.032)
        );
        break;

      case 'galaxy-nova':
        this.tone(140, 0.09, 'sine', 0.24, 880);
        this.noiseBurst(0.09, 0.24, 'bandpass', 400, 2800, 2.5);
        this.tone(240, 0.62, 'sine', 0.68, 22, 0.085);
        this.distortedGrowl([48, 72, 144], 0.5, 0.28, 2400, 95, 0.085);
        [330, 495, 660, 990, 1320].forEach((n, i) =>
          this.tone(n, 0.48, 'sine', 0.09, n * 0.94, 0.1 + i * 0.03)
        );
        break;

      case 'diamond-burst':
        // RADIANT DIAMOND SHOCKWAVE + HARMONIC GEM CHORUS!
        this.tone(180, 0.5, 'sine', 0.58, 30);
        this.noiseBurst(0.16, 0.38, 'highpass', 5600, 2600, 2.2);
        [1567.98, 2093, 2637, 3136, 3951, 4698, 5274].forEach((n, i) =>
          this.tone(n, 0.42, 'sine', 0.11, n * 1.01, 0.015 + i * 0.032)
        );
        break;

      default:
        // CLASSIC FEROCIOUS BANTING (Earthquake Sub + Mahogany Crack + Distorted Brass!)
        this.tone(175, 0.5, 'sine', 0.62, 26);
        this.distortedGrowl([55, 82.41, 110.5], 0.44, 0.32, 3200, 150);
        this.noiseBurst(0.14, 0.54, 'highpass', 1600, 520, 0.9);
        this.noiseBurst(0.28, 0.42, 'lowpass', 900, 140, 1.5);
        break;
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
