class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  private ensure(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.12, endFreq?: number) {
    const c = this.ensure();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  setEnabled(v: boolean) {
    this.enabled = v;
  }
  isEnabled(): boolean {
    return this.enabled;
  }
  click() {
    this.tone(620, 0.045, 'triangle', 0.08, 420);
  }
  playCard() {
    this.tone(260, 0.09, 'triangle', 0.14, 140);
    this.tone(520, 0.06, 'sine', 0.06, 320);
  }
  pass() {
    this.tone(180, 0.08, 'sine', 0.09, 130);
  }
  join() {
    this.tone(520, 0.08, 'sine', 0.1);
    setTimeout(() => this.tone(780, 0.12, 'sine', 0.1), 80);
  }
  emote() {
    this.tone(680, 0.07, 'sine', 0.08, 880);
  }
  yourTurn() {
    this.tone(587.33, 0.09, 'sine', 0.07);
    setTimeout(() => this.tone(880, 0.13, 'sine', 0.08), 85);
  }
  coin() {
    this.tone(987.77, 0.08, 'sine', 0.1);
    setTimeout(() => this.tone(1318.51, 0.16, 'triangle', 0.12), 75);
  }
  slam() {
    this.tone(130, 0.28, 'sawtooth', 0.22, 42);
    this.tone(90, 0.34, 'triangle', 0.28, 35);
  }
  win() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => setTimeout(() => this.tone(n, 0.24, 'triangle', 0.14), i * 95));
  }
  lose() {
    const notes = [330, 293.66, 261.63, 220];
    notes.forEach((n, i) => setTimeout(() => this.tone(n, 0.22, 'sawtooth', 0.09), i * 110));
  }
}

export const AudioFX = new SoundEngine();
