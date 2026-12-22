// audio.js — procedural WebAudio: engine hum, drift screech, boost whoosh,
// item jingles, countdown beeps and a sunny marimba loop. No audio files.
'use strict';
window.KART = window.KART || {};

function makeAudio() {
  let ctx = null, master = null, engineOsc = null, engineGain = null;
  let driftSrc = null, driftGain = null, musicTimer = null, step = 0;
  let enabled = false;

  function ensure() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth';
    const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 900;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(filt); filt.connect(engineGain); engineGain.connect(master);
    engineOsc.start();
    // looping noise buffer for drift / wind
    const len = ctx.sampleRate;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    driftSrc = ctx.createBufferSource(); driftSrc.buffer = buf; driftSrc.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 2.2;
    driftGain = ctx.createGain(); driftGain.gain.value = 0;
    driftSrc.connect(bp); bp.connect(driftGain); driftGain.connect(master);
    driftSrc.start();
    return true;
  }

  function tone(freq, dur, type, vol, when, slideTo) {
    if (!enabled || !ctx) return;
    const t = ctx.currentTime + (when || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  // Sunny loop: I–V–vi–IV plucks over a soft bass, 132 BPM eighth notes.
  const CHORDS = [[261.6, 329.6, 392], [196, 246.9, 293.7], [220, 261.6, 329.6], [174.6, 220, 261.6]];
  const MELODY = [0, 2, 1, 2, 0, 2, 1, -1, 0, 2, 1, 2, 2, 1, 0, -1];
  function musicStep() {
    if (!enabled || !ctx) return;
    const bar = Math.floor(step / 8) % 4;
    const chord = CHORDS[bar];
    if (step % 8 === 0) tone(chord[0] / 2, 0.5, 'triangle', 0.16);
    if (step % 4 === 2) tone(chord[0] / 2 * 1.5, 0.3, 'triangle', 0.1);
    const m = MELODY[step % 16];
    if (m >= 0) tone(chord[m] * 2, 0.22, 'sine', 0.11);
    if (step % 2 === 0) tone(6000, 0.03, 'square', 0.012);
    step++;
  }

  return {
    get enabled() { return enabled; },
    toggle: function () {
      if (!ensure()) return false;
      enabled = !enabled;
      if (enabled) {
        ctx.resume();
        if (!musicTimer) musicTimer = setInterval(musicStep, 227);
      } else {
        engineGain.gain.value = 0; driftGain.gain.value = 0;
      }
      return enabled;
    },
    engine: function (speedPct, drifting, boosting) {
      if (!enabled || !ctx) return;
      const t = ctx.currentTime;
      engineOsc.frequency.setTargetAtTime(55 + speedPct * 210 + (boosting ? 40 : 0), t, 0.05);
      engineGain.gain.setTargetAtTime(0.015 + speedPct * 0.05, t, 0.08);
      driftGain.gain.setTargetAtTime(drifting ? 0.06 : 0, t, 0.05);
    },
    beep: function (go) { tone(go ? 880 : 440, go ? 0.5 : 0.22, 'square', 0.16); },
    pickup: function () { tone(660, 0.12, 'sine', 0.2); tone(880, 0.14, 'sine', 0.2, 0.08); tone(1320, 0.2, 'sine', 0.18, 0.16); },
    boost: function () { tone(300, 0.45, 'sawtooth', 0.1, 0, 1200); },
    spin: function () { tone(700, 0.6, 'square', 0.12, 0, 140); },
    bump: function () { tone(120, 0.16, 'sine', 0.3, 0, 60); },
    rocket: function () { tone(500, 0.7, 'sawtooth', 0.08, 0, 1800); },
    lap: function () { tone(784, 0.16, 'triangle', 0.22); tone(1046, 0.3, 'triangle', 0.22, 0.14); },
    fanfare: function () {
      const notes = [523, 659, 784, 1046, 784, 1046];
      notes.forEach(function (f, i) { tone(f, 0.34, 'triangle', 0.24, i * 0.16); });
    }
  };
}

window.KART.audio = { makeAudio: makeAudio };
