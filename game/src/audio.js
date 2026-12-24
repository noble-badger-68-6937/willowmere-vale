// All sound is synthesized with WebAudio: pads, birdsong, engine, chimes.
export class ValeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.padTimer = 0;
    this.chord = 0;
    this.birdTimer = 3;
    this.engine = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    return true;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur = 0.25, type = 'sine', vol = 0.18, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur = 0.2, vol = 0.12, freq = 800, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  // Slow rotating pad chords plus occasional birdsong while exploring.
  update(dt, darkness, driving, speedRatio) {
    if (!this.ctx || this.muted) return;
    this.padTimer -= dt;
    if (this.padTimer <= 0) {
      this.padTimer = 7;
      const chords = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]];
      const notes = chords[this.chord++ % chords.length];
      for (const n of notes) this.tone(n, 7.5, 'triangle', 0.035);
      this.tone(notes[0] / 2, 7.5, 'sine', 0.045);
    }
    this.birdTimer -= dt;
    if (this.birdTimer <= 0) {
      this.birdTimer = 2.5 + Math.random() * 5;
      if (darkness < 0.4) {
        const base = 2200 + Math.random() * 900;
        this.tone(base, 0.12, 'sine', 0.035, base * 1.35);
        this.tone(base * 1.1, 0.1, 'sine', 0.03, base * 0.9, 0.16);
      }
    }
    this.updateEngine(driving, speedRatio);
  }

  updateEngine(driving, speedRatio) {
    if (!this.ctx) return;
    if (driving && !this.engine) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      const gain = this.ctx.createGain();
      gain.gain.value = 0.0;
      osc.connect(filter).connect(gain).connect(this.master);
      osc.start();
      this.engine = { osc, filter, gain };
    }
    if (this.engine) {
      const target = driving && !this.muted ? 0.035 + speedRatio * 0.05 : 0;
      const t = this.ctx.currentTime;
      this.engine.gain.gain.setTargetAtTime(target, t, 0.12);
      this.engine.osc.frequency.setTargetAtTime(58 + speedRatio * 130, t, 0.12);
      this.engine.filter.frequency.setTargetAtTime(380 + speedRatio * 900, t, 0.12);
    }
  }

  step(sprinting) { this.noise(0.07, sprinting ? 0.05 : 0.032, 520); }
  pickup() { this.tone(880, 0.16, 'sine', 0.14); this.tone(1318, 0.24, 'sine', 0.12, null, 0.07); }
  coin() { this.tone(1568, 0.12, 'triangle', 0.12); this.tone(2093, 0.2, 'triangle', 0.1, null, 0.06); }
  talk() { this.tone(523, 0.14, 'triangle', 0.1); this.tone(659, 0.16, 'triangle', 0.1, null, 0.1); }
  discover() { [523, 659, 784].forEach((n, i) => this.tone(n, 0.35, 'triangle', 0.11, null, i * 0.11)); }
  questDone() { [659, 784, 988, 1318].forEach((n, i) => this.tone(n, 0.4, 'triangle', 0.12, null, i * 0.12)); }
  beacon() {
    [392, 523, 659, 784, 1046].forEach((n, i) => this.tone(n, 1.1, 'triangle', 0.13, null, i * 0.16));
    this.noise(1.2, 0.06, 2400, 0.2);
  }
  splash() { this.noise(0.3, 0.09, 900); }
  bump() { this.tone(110, 0.18, 'sine', 0.16, 60); this.noise(0.12, 0.08, 400); }
  door() { this.tone(330, 0.12, 'triangle', 0.09, 262); }
}
