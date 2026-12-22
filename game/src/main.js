"use strict";
/* Neon Harbor GP — a top-down kart racer on a neon-lit harbor circuit.
   Player + 5 AI karts, 3 laps, drift-boost, item boxes (turbo / banana /
   shield), boost pads, rubber-banding AI, minimap, podium finish.
   No external assets: everything is drawn on canvas, sound is WebAudio. */

// ---------- track geometry ----------
const CTRL = [
  [400,1150],[650,1250],[1050,1220],[1350,1300],[1750,1220],[2050,1000],
  [1980,700],[2150,420],[1850,250],[1450,330],[1150,180],[800,300],
  [520,180],[300,420],[430,700],[280,950]
];
const PER = 16, N = CTRL.length * PER, HALF = 96; // centerline samples, half width
const pts = [];
for (let i = 0; i < CTRL.length; i++) {
  const p0 = CTRL[(i + CTRL.length - 1) % CTRL.length], p1 = CTRL[i];
  const p2 = CTRL[(i + 1) % CTRL.length], p3 = CTRL[(i + 2) % CTRL.length];
  for (let j = 0; j < PER; j++) {
    const t = j / PER, t2 = t * t, t3 = t2 * t;
    pts.push({
      x: 0.5 * ((2*p1[0]) + (-p0[0]+p2[0])*t + (2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2 + (-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),
      y: 0.5 * ((2*p1[1]) + (-p0[1]+p2[1])*t + (2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2 + (-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)
    });
  }
}
for (let i = 0; i < N; i++) {
  const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N];
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
  pts[i].tx = dx / len; pts[i].ty = dy / len;          // tangent
  pts[i].nx = -dy / len; pts[i].ny = dx / len;         // normal
  pts[i].ang = Math.atan2(dy, dx);
}
const at = (idx, off) => { idx = Math.round(idx); const p = pts[((idx % N) + N) % N]; return { x: p.x + p.nx * off, y: p.y + p.ny * off, ang: p.ang }; };
function nearest(x, y, hint) {
  let best = hint, bd = 1e18;
  for (let d = -42; d <= 42; d++) {
    const i = ((hint + d) % N + N) % N, p = pts[i];
    const dd = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (dd < bd) { bd = dd; best = i; }
  }
  return { idx: best, dist: Math.sqrt(bd) };
}
const distToTrack = (x, y) => { let bd = 1e18; for (const p of pts) bd = Math.min(bd, (p.x-x)**2 + (p.y-y)**2); return Math.sqrt(bd); };

// deterministic pseudo-random for scenery
let seed = 1234567;
const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

// scenery placed clear of the racing surface
const containers = [], boats = [], lamps = [];
const BOX_COLORS = ["#e74c3c","#2e86de","#27ae60","#f39c12","#8e44ad","#16a085","#d35400"];
for (let i = 0; i < 900 && containers.length < 30; i++) {
  const x = 180 + rnd() * 2150, y = 120 + rnd() * 1300;
  if (distToTrack(x, y) > 215) containers.push({ x, y, a: rnd() * Math.PI, c: BOX_COLORS[(rnd() * 7) | 0], s: 0.62 + rnd() * 0.45 });
}
for (let i = 0; i < 900 && boats.length < 15; i++) {
  const x = 60 + rnd() * 2350, y = 40 + rnd() * 1480;
  if (distToTrack(x, y) > 300) boats.push({ x, y, a: rnd() * Math.PI * 2, c: BOX_COLORS[(rnd() * 7) | 0], s: 0.8 + rnd() * 0.9 });
}
for (let i = 0; i < N; i += 7) lamps.push({ i, side: (i / 7) % 2 ? 1 : -1, c: ["#37f4ff","#ff4fd8","#ffd23f","#7dff6a"][(i / 7) % 4] });

// boost pads + item boxes sit on the racing line
const pads = [30, 86, 150, 214].map(i => ({ idx: i, ...at(i, 0) }));
const ITEMS = [
  { kind: "turbo",  icon: "🚀", name: "TURBO" },
  { kind: "banana", icon: "🍌", name: "BANANA" },
  { kind: "shield", icon: "🛡️", name: "SHIELD" }
];
let boxes = [], bananas = [], particles = [];

// ---------- racers ----------
const RACERS = [
  { name: "YOU · Nova", short: "Nova", color: "#ffd23f", dark: "#b8860b", player: true },
  { name: "Kai",  short: "Kai",  color: "#37b6ff", dark: "#1668a8" },
  { name: "Mira", short: "Mira", color: "#ff4fd8", dark: "#a81e86" },
  { name: "Rex",  short: "Rex",  color: "#ff5a3f", dark: "#a82e1a" },
  { name: "Luna", short: "Luna", color: "#9b6bff", dark: "#5b34b8" },
  { name: "Bolt", short: "Bolt", color: "#3fe07a", dark: "#1a8a44" }
];
const LAPS = 3;
let karts = [], state = "count", countT = 0, raceT = 0, lastCount = 4;
let playerTouched = false, paused = false, msgT = 0, shake = 0;
const cam = { x: 0, y: 0, scale: 1, tx: 0, ty: 0, tscale: 1 };

function resetRace() {
  karts = RACERS.map((r, i) => {
    const col = i % 2 ? 1 : -1;
    const idx = N - 6 - i * 3, pos = at(idx, col * 42);
    return { ...r, x: pos.x, y: pos.y, ang: pos.ang, vx: 0, vy: 0, idx,
      progress: idx - N, lap: 1, lapStart: 0, bestLap: 0, finished: false, finishT: 0,
      item: null, boost: 0, shield: 0, spin: 0, drift: 0, driftDir: 0, off: false,
      skill: 0.94 + (i * 37 % 10) * 0.011, lane: (i - 2.5) * 16, wheel: 0 };
  });
  boxes = [20, 52, 118, 182].flatMap(idx => [-44, 0, 44].map(off => ({ idx, off, ...at(idx, off), taken: 0 })));
  bananas = []; particles = [];
  state = "count"; countT = 0; raceT = 0; lastCount = 4; paused = false;
  document.getElementById("finish").classList.remove("show");
  snapCam(1);
}
const player = () => karts[0];
const speedOf = k => Math.hypot(k.vx, k.vy);
function standings() {
  return [...karts].sort((a, b) =>
    (b.finished - a.finished) || (a.finished ? a.finishT - b.finishT : b.progress - a.progress));
}

// ---------- input ----------
const keys = {};
addEventListener("keydown", e => {
  if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key)) e.preventDefault();
  keys[e.key.toLowerCase()] = true; playerTouched = true; unlockAudio();
  if (e.key.toLowerCase() === "e" || e.key === "Shift") useItem(player());
  if (e.key.toLowerCase() === "p" || e.key === "Escape") togglePause();
  if (e.key.toLowerCase() === "r") resetRace();
});
addEventListener("keyup", e => keys[e.key.toLowerCase()] = false);
document.querySelectorAll("#touch button").forEach(b => {
  const k = b.dataset.k;
  const on = e => { e.preventDefault(); playerTouched = true; unlockAudio();
    if (k === "item") useItem(player()); else keys["touch_" + k] = true; };
  const off = () => keys["touch_" + k] = false;
  b.addEventListener("pointerdown", on); b.addEventListener("pointerup", off); b.addEventListener("pointerleave", off);
});
function playerInput() {
  if (!playerTouched) return aiInput(player()); // demo assist until first input
  return {
    up: keys.w || keys.arrowup || keys.touch_up,
    down: keys.s || keys.arrowdown || keys.touch_down,
    left: keys.a || keys.arrowleft || keys.touch_left,
    right: keys.d || keys.arrowright || keys.touch_right,
    drift: keys[" "] || keys.touch_drift
  };
}
const wrapAng = a => Math.atan2(Math.sin(a), Math.cos(a));
function aiInput(k) {
  const ahead = 16 + speedOf(k) * 0.045;
  const lane = k.lane + Math.sin(raceT * 0.35 + k.skill * 40) * 26;
  const t = at(k.idx + ahead, lane);
  const want = Math.atan2(t.y - k.y, t.x - k.x), diff = wrapAng(want - k.ang);
  return { up: true, down: Math.abs(diff) > 1.15 && speedOf(k) > 450,
           left: diff < -0.06, right: diff > 0.06, drift: Math.abs(diff) > 0.55 && speedOf(k) > 380, diff };
}

// ---------- items ----------
function giveItem(k) {
  if (k.item) return;
  k.item = ITEMS[(Math.random() * 3) | 0];
  if (k.player) { popItem(); beep(880, 0.09, "square", 0.05); showMsg(k.item.icon + " " + k.item.name + " — press E!"); }
  else setTimeout(() => { if (k.item && state === "race") useItem(k); }, 900 + Math.random() * 2200);
}
function useItem(k) {
  if (!k || !k.item || state !== "race") return;
  const kind = k.item.kind; k.item = null;
  if (kind === "turbo") { k.boost = Math.max(k.boost, 1.5); burst(k, "#37f4ff", 16); if (k.player) beep(220, 0.35, "sawtooth", 0.06, 660); }
  if (kind === "shield") { k.shield = 7; if (k.player) beep(520, 0.2, "sine", 0.06); }
  if (kind === "banana") bananas.push({ x: k.x - Math.cos(k.ang) * 34, y: k.y - Math.sin(k.ang) * 34, owner: k, age: 0 });
  if (k.player) popItem();
}
function burst(k, color, n) {
  for (let i = 0; i < n; i++) particles.push({ x: k.x, y: k.y,
    vx: -Math.cos(k.ang) * (60 + Math.random() * 160) + (Math.random() - .5) * 90,
    vy: -Math.sin(k.ang) * (60 + Math.random() * 160) + (Math.random() - .5) * 90,
    life: 0.45 + Math.random() * 0.4, c: color, r: 2.5 + Math.random() * 3.5 });
}

// ---------- simulation ----------
function stepKart(k, inp, dt) {
  const fx = Math.cos(k.ang), fy = Math.sin(k.ang);
  let vf = k.vx * fx + k.vy * fy, vl = -k.vx * fy + k.vy * fx;
  const near = nearest(k.x, k.y, k.idx);
  const dIdx = ((near.idx - k.idx + N + N / 2) % N) - N / 2;
  k.progress += dIdx; k.idx = near.idx;
  k.off = near.dist > HALF;
  const steer = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
  const drifting = inp.drift && steer !== 0 && vf > 190;
  if (k.spin > 0) { k.spin -= dt; k.ang += 9 * dt; vf *= Math.exp(-2.4 * dt); }
  else {
    const gripTurn = drifting ? 3.7 : 2.7;
    k.ang += steer * gripTurn * Math.min(1, Math.abs(vf) / 240) * Math.sign(vf || 1) * dt;
    if (drifting) {
      k.drift = Math.min(1, k.drift + dt * 0.85); k.driftDir = steer;
      if (Math.random() < 0.75) particles.push({ x: k.x - fx * 16, y: k.y - fy * 16,
        vx: -fx * 40 + (Math.random() - .5) * 70, vy: -fy * 40 + (Math.random() - .5) * 70,
        life: 0.5, c: k.drift > 0.65 ? "#ffd23f" : k.drift > 0.3 ? "#ff4fd8" : "#bfe9ff", r: 3 });
    } else if (k.drift > 0) {
      if (k.drift > 0.32) { k.boost = Math.max(k.boost, 0.45 + k.drift * 0.85); burst(k, "#ffd23f", 12); if (k.player) beep(300, 0.25, "sawtooth", 0.05, 720); }
      k.drift = 0;
    }
  }
  let max = k.boost > 0 ? 850 : 645;
  if (!k.player) { // rubber-banding keeps the pack honest but close
    const gap = player().progress - k.progress;
    max *= k.skill * Math.max(0.9, Math.min(1.1, 1 + gap * 0.0016));
  }
  if (k.off) max = Math.min(max, 300);
  if (inp.up && k.spin <= 0) vf += (k.boost > 0 ? 720 : 540) * dt;
  if (inp.down) vf -= (vf > 30 ? 620 : 260) * dt;
  vf -= vf * (k.off ? 0.8 : 0.24) * dt;
  vf = Math.max(-170, Math.min(max, vf));
  vl *= Math.exp(-(drifting ? 2.1 : 8.5) * dt);
  const nfx = Math.cos(k.ang), nfy = Math.sin(k.ang);
  k.vx = nfx * vf - nfy * vl; k.vy = nfy * vf + nfx * vl;
  k.x += k.vx * dt; k.y += k.vy * dt; k.wheel += vf * dt * 0.09;
  k.boost = Math.max(0, k.boost - dt); k.shield = Math.max(0, k.shield - dt);
  if (k.boost > 0 && Math.random() < 0.9) burst(k, Math.random() < .5 ? "#37f4ff" : "#ff9a3f", 1);
  // harbor rail: bounce back onto the circuit
  const p = pts[k.idx], dx = k.x - p.x, dy = k.y - p.y, d = Math.hypot(dx, dy);
  if (d > HALF + 52) {
    const ux = dx / d, uy = dy / d;
    k.x = p.x + ux * (HALF + 52); k.y = p.y + uy * (HALF + 52);
    const vn = k.vx * ux + k.vy * uy;
    if (vn > 0) { k.vx -= 1.55 * vn * ux; k.vy -= 1.55 * vn * uy; k.vx *= 0.72; k.vy *= 0.72; if (k.player) shake = 0.25; }
  }
  // laps + finish
  const lapNow = Math.min(LAPS, Math.max(1, Math.floor(k.progress / N) + 1));
  if (lapNow > k.lap) {
    const lt = raceT - k.lapStart; k.lapStart = raceT;
    if (!k.bestLap || lt < k.bestLap) k.bestLap = lt;
    k.lap = lapNow;
    if (k.player) showMsg(lapNow === LAPS ? "🏁 FINAL LAP!" : "LAP " + lapNow + " / " + LAPS);
  }
  if (!k.finished && k.progress >= LAPS * N) {
    k.finished = true; k.finishT = raceT;
    if (k.player) finishRace();
    else if (karts.every(x => x.finished || x.player)) showMsg(k.short + " finished — chase them down!");
  }
}
function step(dt) {
  if (state === "count") {
    countT += dt;
    const c = 3 - Math.floor(countT / 0.85);
    if (c !== lastCount && c >= 0) { lastCount = c; beep(c === 0 ? 990 : 440, c === 0 ? 0.4 : 0.15, "square", 0.07); }
    if (countT >= 2.55) { state = "race"; showMsg("GO! 🚦"); }
    return;
  }
  if (state !== "race" || paused) return;
  raceT += dt;
  for (const k of karts) stepKart(k, k.player ? playerInput() : aiInput(k), dt);
  // kart-vs-kart nudges
  for (let i = 0; i < karts.length; i++) for (let j = i + 1; j < karts.length; j++) {
    const a = karts[i], b = karts[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > 0 && d < 34) {
      const push = (34 - d) / 2, ux = dx / d, uy = dy / d;
      a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
      a.vx -= ux * 26; a.vy -= uy * 26; b.vx += ux * 26; b.vy += uy * 26;
    }
  }
  for (const pad of pads) for (const k of karts)
    if (Math.hypot(k.x - pad.x, k.y - pad.y) < 52 && k.boost < 0.7) { k.boost = 0.95; if (k.player) beep(260, 0.3, "sawtooth", 0.05, 780); }
  for (const b of boxes) {
    if (b.taken > 0) { b.taken -= dt; continue; }
    for (const k of karts) if (!k.item && Math.hypot(k.x - b.x, k.y - b.y) < 36) { b.taken = 6; giveItem(k); break; }
  }
  bananas = bananas.filter(b => (b.age += dt) < 40);
  for (const b of [...bananas]) for (const k of karts) {
    if (b.age < 0.7 && k === b.owner) continue;
    if (Math.hypot(k.x - b.x, k.y - b.y) < 26) {
      bananas.splice(bananas.indexOf(b), 1);
      if (k.shield > 0) { if (k.player) showMsg("🛡️ Shield blocked the banana!"); }
      else { k.spin = 1.05; k.boost = 0; burst(k, "#ffe14f", 14); if (k.player) { showMsg("🍌 Banana spin!"); shake = 0.35; beep(700, 0.4, "square", 0.06, 180); } }
      break;
    }
  }
  for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  particles = particles.filter(p => p.life > 0);
  msgT = Math.max(0, msgT - dt); shake = Math.max(0, shake - dt);
}
function finishRace() {
  state = "finish";
  const order = standings(), pos = order.indexOf(player()) + 1;
  const medal = ["🥇","🥈","🥉"][pos - 1] || "🏁";
  document.getElementById("finishTitle").textContent = medal + " YOU FINISHED " + pos + ["st","nd","rd"][pos-1] || medal + " YOU FINISHED " + pos + "th";
  if (pos > 3) document.getElementById("finishTitle").textContent = "🏁 YOU FINISHED " + pos + "th";
  document.getElementById("finishSub").textContent =
    "Total " + fmt(raceT) + " · Best lap " + (player().bestLap ? fmt(player().bestLap) : "—") + " · Neon Harbor GP";
  document.getElementById("podium").innerHTML = order.map((k, i) =>
    `<div style="${k.player ? "color:#ffd23f" : ""}">${i + 1}. <span class="dot" style="background:${k.color}"></span>${k.name}` +
    `${k.finished ? " — " + fmt(k.finishT) : " — lap " + k.lap}</div>`).join("");
  document.getElementById("finish").classList.add("show");
  beep(660, 0.5, "square", 0.06); setTimeout(() => beep(880, 0.6, "square", 0.06), 180);
}
const fmt = t => Math.floor(t / 60) + ":" + (t % 60).toFixed(1).padStart(4, "0");
function showMsg(s) { const m = document.getElementById("msg"); m.textContent = s; m.style.opacity = 1; msgT = 1.9; }
function popItem() { const b = document.getElementById("itemBox"); b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop"); }
function togglePause() { if (state === "race") { paused = !paused; showMsg(paused ? "❚❚ PAUSED" : "▶ GO!"); } }

// ---------- audio (muted until first interaction) ----------
let AC = null, engine = null, soundOn = false;
function unlockAudio() {
  if (AC) { if (AC.state === "suspended") AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    engine = AC.createOscillator(); const g = AC.createGain();
    engine.type = "sawtooth"; engine.frequency.value = 60; g.gain.value = 0;
    engine.connect(g).connect(AC.destination); engine.start(); engine.gainNode = g;
  } catch (e) { /* no audio */ }
}
function beep(f, dur, type, vol, slideTo) {
  if (!AC || !soundOn) return;
  const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur);
}
document.getElementById("soundBtn").onclick = e => {
  unlockAudio(); soundOn = !soundOn;
  e.target.textContent = soundOn ? "🔊 Sound" : "🔇 Sound";
  if (!soundOn && engine) engine.gainNode.gain.value = 0;
};
document.getElementById("pauseBtn").onclick = togglePause;
document.getElementById("restartBtn").onclick = () => resetRace();
document.getElementById("again").onclick = () => resetRace();

// ---------- rendering ----------
const cv = document.getElementById("game"), ctx = cv.getContext("2d");
const mm = document.getElementById("minimap"), mmx = mm.getContext("2d");
let W = 0, H = 0, DPR = 1;
function resize() {
  DPR = Math.min(2, devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  cv.width = W * DPR; cv.height = H * DPR;
}
addEventListener("resize", resize); resize();
function snapCam(s) { const p = player(); cam.x = cam.tx = p.x; cam.y = cam.ty = p.y; cam.scale = cam.tscale = s; }
const shotMode = new URLSearchParams(location.search).get("shot");

function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function pathTrack(off) {
  ctx.beginPath();
  for (let i = 0; i <= N; i++) { const p = pts[i % N], x = p.x + p.nx * off, y = p.y + p.ny * off; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.closePath();
}
function drawKart(k, t) {
  ctx.save(); ctx.translate(k.x, k.y);
  ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.beginPath(); ctx.ellipse(3, 6, 24, 15, k.ang, 0, 7); ctx.fill();
  ctx.rotate(k.ang);
  if (k.boost > 0) { // flame
    const fl = 26 + Math.sin(t * 40 + k.skill * 90) * 9;
    const g = ctx.createLinearGradient(-18, 0, -18 - fl, 0);
    g.addColorStop(0, "#fff3b0"); g.addColorStop(0.4, "#ff9a3f"); g.addColorStop(1, "rgba(55,244,255,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-17, -7); ctx.lineTo(-18 - fl, 0); ctx.lineTo(-17, 7); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#15151f"; // wheels
  for (const [wx, wy] of [[13,-15],[13,15],[-13,-15],[-13,15]]) { rr(wx - 7, wy - 4.5, 14, 9, 3); ctx.fill(); }
  ctx.fillStyle = k.dark; rr(-20, -13, 42, 26, 9); ctx.fill();               // body
  ctx.fillStyle = k.color; rr(-18, -11, 38, 22, 8); ctx.fill();
  ctx.fillStyle = "#fff"; rr(6, -3.5, 15, 7, 3); ctx.fill();                  // nose stripe
  ctx.fillStyle = k.dark; rr(-22, -16, 7, 32, 3); ctx.fill();                 // spoiler
  ctx.fillStyle = "#1d2440"; rr(-9, -8, 15, 16, 5); ctx.fill();               // seat
  ctx.fillStyle = k.color; ctx.beginPath(); ctx.arc(-1, 0, 7.5, 0, 7); ctx.fill(); // helmet
  ctx.fillStyle = "#cfeaff"; ctx.beginPath(); ctx.arc(2.5, 0, 4.6, -1.1, 1.1); ctx.fill(); // visor
  ctx.restore();
  if (k.shield > 0) {
    ctx.strokeStyle = "rgba(125,243,255,.85)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(k.x, k.y, 30 + Math.sin(t * 6) * 2, 0, 7); ctx.stroke();
  }
  // name tag
  ctx.font = "800 13px system-ui,sans-serif"; ctx.textAlign = "center";
  const label = k.player ? "▼ YOU" : k.short;
  ctx.fillStyle = "rgba(5,6,30,.55)";
  const w = ctx.measureText(label).width + 12;
  rr(k.x - w / 2, k.y - 46, w, 18, 9); ctx.fill();
  ctx.fillStyle = k.player ? "#ffd23f" : "#fff"; ctx.fillText(label, k.x, k.y - 33);
}
function draw(t) {
  const p = player();
  cam.tx = p.x + p.vx * 0.32; cam.ty = p.y + p.vy * 0.32;
  cam.tscale = shotMode === "cover" ? Math.min(W / 1500, H / 980)
             : Math.min(W / 1180, H / 800) * (1 - Math.min(0.13, speedOf(p) / 6400));
  cam.x += (cam.tx - cam.x) * 0.08; cam.y += (cam.ty - cam.y) * 0.08;
  cam.scale += (cam.tscale - cam.scale) * 0.05;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#1b1650"); sky.addColorStop(0.55, "#123a6e"); sky.addColorStop(1, "#0a5e73");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  ctx.save();
  const shx = shake ? (Math.random() - .5) * 9 * shake : 0, shy = shake ? (Math.random() - .5) * 9 * shake : 0;
  ctx.translate(W / 2 + shx, H / 2 + shy); ctx.scale(cam.scale, cam.scale); ctx.translate(-cam.x, -cam.y);
  const viewR = Math.hypot(W, H) / cam.scale / 2 + 80;
  // water sparkle
  ctx.strokeStyle = "rgba(140,230,255,.20)"; ctx.lineWidth = 2.4;
  for (let i = 0; i < 130; i++) {
    const x = ((i * 733) % 2600) - 100, y = ((i * 389) % 1750) - 80;
    if (Math.hypot(x - cam.x, y - cam.y) > viewR) continue;
    const wob = Math.sin(t * 1.6 + i) * 7;
    ctx.beginPath(); ctx.arc(x + wob, y, 15 + (i % 4) * 6, 0.25, 2.1); ctx.stroke();
  }
  // boats
  for (const b of boats) {
    if (Math.hypot(b.x - cam.x, b.y - cam.y) > viewR) continue;
    ctx.save(); ctx.translate(b.x, b.y + Math.sin(t * 1.3 + b.x) * 3); ctx.rotate(b.a); ctx.scale(b.s, b.s);
    ctx.fillStyle = "rgba(255,255,255,.14)"; ctx.beginPath(); ctx.ellipse(0, 8, 46, 15, 0, 0, 7); ctx.fill();
    ctx.fillStyle = b.c; ctx.beginPath(); ctx.moveTo(-38, -11); ctx.lineTo(30, -11); ctx.lineTo(46, 0); ctx.lineTo(30, 11); ctx.lineTo(-38, 11); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f4f7ff"; rr(-16, -8, 26, 16, 4); ctx.fill();
    ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.arc(26, 0, 4, 0, 7); ctx.fill();
    ctx.restore();
  }
  // harbor island + circuit
  ctx.lineJoin = ctx.lineCap = "round";
  pathTrack(0); ctx.strokeStyle = "#8a6a4a"; ctx.lineWidth = HALF * 2 + 150; ctx.stroke();   // quay sand
  pathTrack(0); ctx.strokeStyle = "#2c3350"; ctx.lineWidth = HALF * 2 + 96; ctx.stroke();    // concrete apron
  pathTrack(0); ctx.strokeStyle = "#39415f"; ctx.lineWidth = HALF * 2 + 34; ctx.stroke();    // run-off
  // red/white kerbs
  for (const off of [HALF + 7, -HALF - 7]) {
    for (let i = 0; i < N; i += 4) {
      const a = pts[i], b = pts[(i + 4) % N];
      ctx.strokeStyle = (i / 4) % 2 ? "#e8ecf7" : "#e63950"; ctx.lineWidth = 13;
      ctx.beginPath(); ctx.moveTo(a.x + a.nx * off, a.y + a.ny * off); ctx.lineTo(b.x + b.nx * off, b.y + b.ny * off); ctx.stroke();
    }
  }
  pathTrack(0); ctx.strokeStyle = "#23283d"; ctx.lineWidth = HALF * 2; ctx.stroke();         // asphalt
  pathTrack(0); ctx.strokeStyle = "rgba(255,255,255,.06)"; ctx.lineWidth = HALF * 1.35; ctx.stroke();
  // neon edge lines
  for (const [off, col] of [[HALF - 5, "#37f4ff"], [-HALF + 5, "#ff4fd8"]]) {
    pathTrack(off); ctx.strokeStyle = col; ctx.lineWidth = 4;
    ctx.shadowColor = col; ctx.shadowBlur = 13; ctx.stroke(); ctx.shadowBlur = 0;
  }
  // center dashes
  ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 5; ctx.setLineDash([26, 30]);
  pathTrack(0); ctx.stroke(); ctx.setLineDash([]);
  // start/finish checkers + gantry
  const s0 = pts[0];
  ctx.save(); ctx.translate(s0.x, s0.y); ctx.rotate(s0.ang);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) {
    ctx.fillStyle = (r + c) % 2 ? "#10101c" : "#f5f7ff";
    ctx.fillRect(-14 + r * 10, -HALF + c * (HALF * 2 / 12), 10, HALF * 2 / 12);
  }
  ctx.fillStyle = "#141a3d"; rr(-9, -HALF - 46, 18, 26, 5); ctx.fill(); rr(-9, HALF + 20, 18, 26, 5); ctx.fill();
  ctx.fillStyle = "#ffd23f"; ctx.font = "900 21px system-ui,sans-serif"; ctx.textAlign = "center";
  ctx.save(); ctx.rotate(Math.PI / 2); ctx.fillText("★ NEON HARBOR GP ★", 0, 8); ctx.restore();
  ctx.restore();
  // boost pads
  for (const pad of pads) {
    ctx.save(); ctx.translate(pad.x, pad.y); ctx.rotate(pad.ang);
    ctx.fillStyle = "rgba(55,244,255,.30)"; rr(-34, -52, 68, 104, 12); ctx.fill();
    ctx.strokeStyle = "#37f4ff"; ctx.lineWidth = 3.5; ctx.shadowColor = "#37f4ff"; ctx.shadowBlur = 15;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-16 + i * 18, -30); ctx.lineTo(6 + i * 18, 0); ctx.lineTo(-16 + i * 18, 30); ctx.stroke(); }
    ctx.restore(); ctx.shadowBlur = 0;
  }
  // containers + cranes feel
  for (const c of containers) {
    if (Math.hypot(c.x - cam.x, c.y - cam.y) > viewR) continue;
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.a); ctx.scale(c.s, c.s);
    ctx.fillStyle = "rgba(0,0,0,.35)"; rr(-40, -14, 86, 34, 4); ctx.fill();
    ctx.fillStyle = c.c; rr(-43, -17, 86, 34, 4); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 2.5;
    for (let x = -32; x <= 32; x += 16) { ctx.beginPath(); ctx.moveTo(x, -17); ctx.lineTo(x, 17); ctx.stroke(); }
    ctx.restore();
  }
  // string lights
  for (const L of lamps) {
    const p = pts[L.i], x = p.x + p.nx * L.side * (HALF + 34), y = p.y + p.ny * L.side * (HALF + 34);
    if (Math.hypot(x - cam.x, y - cam.y) > viewR) continue;
    ctx.fillStyle = L.c; ctx.shadowColor = L.c; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  }
  // item boxes
  for (const b of boxes) {
    if (b.taken > 0) continue;
    const bob = Math.sin(t * 4 + b.idx) * 4;
    ctx.save(); ctx.translate(b.x, b.y + bob); ctx.rotate(t * 1.8 + b.idx);
    ctx.shadowColor = "#ffd23f"; ctx.shadowBlur = 20;
    ctx.fillStyle = "rgba(255,210,63,.92)"; rr(-16, -16, 32, 32, 7); ctx.fill();
    ctx.shadowBlur = 0; ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; rr(-16, -16, 32, 32, 7); ctx.stroke();
    ctx.rotate(-(t * 1.8 + b.idx));
    ctx.fillStyle = "#7a4b00"; ctx.font = "900 24px system-ui,sans-serif"; ctx.textAlign = "center"; ctx.fillText("?", 0, 9);
    ctx.restore();
  }
  for (const b of bananas) { ctx.font = "26px system-ui"; ctx.textAlign = "center"; ctx.fillText("🍌", b.x, b.y + 9); }
  for (const pt of particles) {
    ctx.globalAlpha = Math.max(0, pt.life * 1.8); ctx.fillStyle = pt.c;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const k of [...karts].sort((a, b) => a.y - b.y)) drawKart(k, t);
  ctx.restore();
  // vignette
  const vg = ctx.createRadialGradient(W/2, H/2, Math.min(W,H)*0.42, W/2, H/2, Math.max(W,H)*0.75);
  vg.addColorStop(0, "rgba(0,0,20,0)"); vg.addColorStop(1, "rgba(4,2,26,.45)");
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}
function drawMinimap() {
  mmx.clearRect(0, 0, 196, 132);
  const sx = x => 10 + (x / 2450) * 176, sy = y => 8 + (y / 1520) * 116;
  mmx.beginPath();
  pts.forEach((p, i) => i ? mmx.lineTo(sx(p.x), sy(p.y)) : mmx.moveTo(sx(p.x), sy(p.y)));
  mmx.closePath();
  mmx.strokeStyle = "rgba(55,244,255,.9)"; mmx.lineWidth = 5; mmx.lineJoin = "round"; mmx.stroke();
  mmx.strokeStyle = "#23283d"; mmx.lineWidth = 2.6; mmx.stroke();
  for (const k of karts) {
    mmx.fillStyle = k.color; mmx.strokeStyle = k.player ? "#fff" : "rgba(0,0,0,.5)"; mmx.lineWidth = k.player ? 2.4 : 1;
    mmx.beginPath(); mmx.arc(sx(k.x), sy(k.y), k.player ? 5.5 : 4.2, 0, 7); mmx.fill(); mmx.stroke();
  }
}
let hudT = 0;
function updateHud(dt) {
  const p = player(), order = standings(), pos = order.indexOf(p) + 1;
  document.getElementById("pos").innerHTML = pos + "<small>/6</small>";
  document.getElementById("lap").textContent = "LAP " + p.lap + "/" + LAPS;
  document.getElementById("timer").textContent = fmt(raceT) + (p.bestLap ? "  · best " + fmt(p.bestLap) : "");
  document.getElementById("speed").textContent = Math.round(speedOf(p) * 0.30);
  document.getElementById("driftFill").style.width = (p.drift * 100) + "%";
  document.getElementById("itemIcon").textContent = p.item ? p.item.icon : "·";
  document.getElementById("itemName").textContent = p.item ? p.item.name + " [E]" : "NO ITEM";
  const cEl = document.getElementById("count");
  if (state === "count") { cEl.style.display = "block"; cEl.textContent = Math.max(1, 3 - Math.floor(countT / 0.85)); }
  else cEl.style.display = "none";
  if (msgT <= 0) document.getElementById("msg").style.opacity = 0;
  hudT -= dt;
  if (hudT <= 0) {
    hudT = 0.25;
    document.getElementById("standings").innerHTML = order.map((k, i) =>
      `<div class="${k.player ? "me" : ""}">${i + 1} <span class="dot" style="background:${k.color}"></span>${k.short}` +
      `${k.finished ? " 🏁" : " · L" + k.lap}</div>`).join("");
  }
  drawMinimap();
  if (engine && soundOn) {
    engine.frequency.value = 55 + speedOf(p) * 0.24 + (p.boost > 0 ? 45 : 0);
    engine.gainNode.gain.value = state === "race" ? 0.016 : 0.006;
  }
}

// ---------- staged screenshot states (real sim, fast-forwarded) ----------
function stage(shot) {
  playerTouched = false;
  if (shot === "cover") {           // pack mid-race, player drifting with item
    state = "race"; raceT = 21.4;
    karts.forEach((k, i) => {
      const idx = 118 - i * 4, pos = at(idx, (i % 3 - 1) * 44);
      k.x = pos.x; k.y = pos.y; k.idx = idx; k.progress = N + idx; k.lap = 2;
      k.ang = pos.ang + (k.player ? 0.38 : 0.05);
      k.vx = Math.cos(pos.ang) * 560; k.vy = Math.sin(pos.ang) * 560;
    });
    player().drift = 0.8; player().item = ITEMS[0]; player().boost = 0.6;
    showMsg("LAP 2/3 — drift boost ready!");
    for (let i = 0; i < 26; i++) burst(player(), i % 2 ? "#ffd23f" : "#ff4fd8", 1);
    snapCam(Math.min(W / 1500, H / 980));
  } else if (shot === "play") {     // boost pad + item boxes ahead
    state = "race"; raceT = 9.8;
    karts.forEach((k, i) => {
      const idx = 66 - i * 5, pos = at(idx, (i % 2 ? 40 : -40));
      k.x = pos.x; k.y = pos.y; k.idx = idx; k.progress = idx; k.ang = pos.ang;
      k.vx = Math.cos(pos.ang) * 600; k.vy = Math.sin(pos.ang) * 600;
    });
    player().boost = 0.9; player().item = ITEMS[2]; player().shield = 5;
    showMsg("🚀 TURBO! Shield up");
    snapCam(1);
  } else if (shot === "finish") {   // podium after a real fast-forwarded race
    fastForward(150);
    if (state !== "finish") { player().progress = LAPS * N; finishRace(); }
  }
  // "start" shot = the untouched countdown grid
}
function fastForward(sec) {
  if (state === "count") { state = "race"; }
  const was = playerTouched; playerTouched = false;
  for (let t = 0; t < sec && state === "race"; t += 1 / 60) step(1 / 60);
  playerTouched = was;
}

resetRace();
if (shotMode) stage(shotMode);
window.__kart = { get state() { return state; }, karts: () => karts, standings, fastForward, resetRace,
                  player: () => player(), raceT: () => raceT };

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!shotMode || state === "race") step(dt);
  draw(now / 1000); updateHud(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
