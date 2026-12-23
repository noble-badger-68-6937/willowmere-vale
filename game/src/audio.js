// WebAudio synth only: a soft vale pad, birdsong, footsteps, chimes,
// the runabout's putter and quest fanfares. No audio files.

export class ValeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.padTimer = 0;
    this.chord = 0;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', gain = 0.16, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, gain = 0.08, freq = 900) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(this.master);
    src.start(t0);
  }

  // Gentle rotating pad chords (C major pentatonic vale).
  update(dt, driving, speedFrac) {
    if (!this.ctx || this.muted) return;
    this.padTimer -= dt;
    if (this.padTimer <= 0) {
      this.padTimer = 4.2;
      const chords = [[262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294]];
      const chord = chords[this.chord++ % chords.length];
      chord.forEach((f) => this.tone(f, 4.6, 'triangle', 0.035));
      if (Math.random() < 0.55) this.bird();
    }
    if (driving) {
      if (!this.engineOsc) {
        this.engineOsc = this.ctx.createOscillator();
        this.engineOsc.type = 'sawtooth';
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 420;
        this.engineGain = this.ctx.createGain();
        this.engineGain.gain.value = 0.0;
        this.engineOsc.connect(filter).connect(this.engineGain).connect(this.master);
        this.engineOsc.start();
      }
      this.engineOsc.frequency.value = 52 + speedFrac * 95;
      this.engineGain.gain.value = 0.05 + speedFrac * 0.05;
    } else if (this.engineGain) {
      this.engineGain.gain.value *= 0.9;
    }
  }

  bird() {
    const base = 2100 + Math.random() * 900;
    this.tone(base, 0.14, 'sine', 0.045, base * 1.35);
    this.tone(base * 1.2, 0.12, 'sine', 0.04, base * 0.9, 0.16);
  }

  step(sprinting) {
    this.noise(0.07, sprinting ? 0.05 : 0.032, sprinting ? 700 : 520);
  }

  pickup() {
    this.tone(880, 0.16, 'sine', 0.14);
    this.tone(1318, 0.24, 'sine', 0.12, null, 0.08);
    this.tone(1760, 0.3, 'sine', 0.09, null, 0.16);
  }

  coin() {
    this.tone(1320, 0.1, 'square', 0.05);
    this.tone(1760, 0.18, 'square', 0.05, null, 0.07);
  }

  talk() {
    this.tone(520, 0.1, 'triangle', 0.1, 640);
  }

  discover() {
    [523, 659, 784].forEach((f, i) => this.tone(f, 0.5, 'triangle', 0.1, null, i * 0.11));
  }

  questDone() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.55, 'triangle', 0.13, null, i * 0.13));
    this.noise(0.4, 0.03, 3200);
  }

  beacon() {
    [392, 523, 659, 784, 1046, 1318].forEach((f, i) =>
      this.tone(f, 1.1, 'triangle', 0.12, null, i * 0.16));
    this.tone(196, 2.2, 'sine', 0.14);
  }

  splash() {
    this.noise(0.22, 0.07, 1400);
  }

  bump() {
    this.tone(120, 0.14, 'sine', 0.14, 70);
    this.noise(0.1, 0.05, 400);
  }

  door() {
    this.tone(340, 0.12, 'triangle', 0.1, 240);
    this.noise(0.08, 0.05, 900);
  }
}
