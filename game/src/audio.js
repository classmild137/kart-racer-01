// Skyfall Isles GP — procedural WebAudio: engine, drift screech, item
// jingles, countdown beeps, a finish fanfare and a breezy pentatonic
// music loop. Everything is synthesized; the game ships no audio files.
// Sound stays off until the player switches it on (browser policy and
// politeness agree on this).
"use strict";
window.SKY = window.SKY || {};

SKY.Audio = {
  ctx: null, on: false, engine: null, engineGain: null,
  driftSrc: null, driftGain: null, musicTimer: null, step: 0,

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    // Engine: sawtooth through a lowpass, pitch follows speed.
    this.engine = this.ctx.createOscillator();
    this.engine.type = "sawtooth";
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = 900;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engine.connect(lp); lp.connect(this.engineGain);
    this.engineGain.connect(this.master);
    this.engine.start();
    // Drift: filtered noise.
    const len = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.driftSrc = this.ctx.createBufferSource();
    this.driftSrc.buffer = buf; this.driftSrc.loop = true;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass"; bp.frequency.value = 1400; bp.Q.value = 2.5;
    this.driftGain = this.ctx.createGain();
    this.driftGain.gain.value = 0;
    this.driftSrc.connect(bp); bp.connect(this.driftGain);
    this.driftGain.connect(this.master);
    this.driftSrc.start();
  },

  toggle() {
    this.init();
    if (!this.ctx) return false;
    this.on = !this.on;
    if (this.on) {
      this.ctx.resume();
      this.startMusic();
    } else {
      this.stopMusic();
      if (this.engineGain) this.engineGain.gain.value = 0;
      if (this.driftGain) this.driftGain.gain.value = 0;
    }
    return this.on;
  },

  update(speedRatio, drifting, racing) {
    if (!this.ctx || !this.on) return;
    const t = this.ctx.currentTime;
    this.engine.frequency.setTargetAtTime(55 + speedRatio * 165, t, 0.06);
    this.engineGain.gain.setTargetAtTime(racing ? 0.05 + speedRatio * 0.05 : 0, t, 0.1);
    this.driftGain.gain.setTargetAtTime(drifting ? 0.06 : 0, t, 0.05);
  },

  tone(freq, dur, type, vol, when, slideTo) {
    if (!this.ctx || !this.on) return;
    const t0 = this.ctx.currentTime + (when || 0);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || "triangle";
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol || 0.16, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  },

  beep(final) { this.tone(final ? 880 : 440, final ? 0.5 : 0.22, "square", 0.12); },
  pickup() { this.tone(740, 0.12, "triangle", 0.18); this.tone(1108, 0.18, "triangle", 0.18, 0.08); },
  boost() { this.tone(300, 0.45, "sawtooth", 0.1, 0, 980); },
  rocket() { this.tone(900, 0.6, "sawtooth", 0.08, 0, 240); },
  spin() { this.tone(700, 0.5, "square", 0.1, 0, 160); },
  bump() { this.tone(120, 0.16, "square", 0.16, 0, 70); },
  lap(finalLap) {
    const base = finalLap ? [659, 784, 988, 1319] : [523, 659, 784];
    base.forEach((f, i) => this.tone(f, 0.22, "triangle", 0.18, i * 0.11));
  },
  fanfare(win) {
    const notes = win ? [523, 659, 784, 1047, 784, 1047, 1319]
                      : [392, 494, 587, 784];
    notes.forEach((f, i) => this.tone(f, 0.34, "triangle", 0.2, i * 0.16));
    if (win) [523, 659, 784].forEach(f => this.tone(f, 1.1, "triangle", 0.12, 1.15));
  },

  // Breezy island loop: pentatonic marimba-ish plucks over a soft bass.
  startMusic() {
    if (this.musicTimer) return;
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5];
    const melody = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 7, 5, 4, 2, -1,
                    0, 2, 4, 2, 5, 7, 5, 4, 2, 4, 1, 2, 0, -1, -1, -1];
    const bass = [130.8, 0, 196, 0, 146.8, 0, 196, 0, 130.8, 0, 196, 0, 174.6, 0, 196, 0];
    this.musicTimer = setInterval(() => {
      if (!this.on) return;
      const s = this.step++;
      const m = melody[s % melody.length];
      if (m >= 0) this.tone(scale[m], 0.32, "triangle", 0.11);
      if (s % 2 === 0) {
        const b = bass[(s / 2) % bass.length];
        if (b) this.tone(b, 0.5, "sine", 0.16);
      }
      if (s % 4 === 2) this.tone(2093, 0.08, "sine", 0.03);
    }, 215);
  },
  stopMusic() {
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
  },
};
