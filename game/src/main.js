// Skyfall Isles GP — boot, input, HUD, game states, screenshot staging.
//
// The race starts the moment the page loads: a demo driver holds the
// wheel (so the game always looks alive, screenshots included) and the
// first keypress, mouse move or touch hands control to the player.
// ?shot=cover|start|play|finish stages a deterministic moment for the
// entry screenshots; window.__kart exposes the sim for headless tests.
"use strict";
window.SKY = window.SKY || {};

const $ = (id) => document.getElementById(id);
const canvas = $("game"), ctx = canvas.getContext("2d");
const minimap = $("minimap"), mmCtx = minimap.getContext("2d");
let W = 1280, H = 854;

function resize() {
  const dpr = Math.min(1.6, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", resize);
resize();

const track = SKY.buildTrack();
let G = SKY.newRace(track);
const keys = {};
let mouseSteer = null, touchSteer = 0, touchGas = false, touchBrake = false,
    touchDrift = false;
let paused = false, menuOpen = false;

function takeWheel() {
  if (!G.human && G.state !== "finish") {
    G.human = true;
    $("demoBanner").style.display = "none";
    SKY.setMsg(G, "🏎️ YOU'RE DRIVING!", "#7fe8a8", 1.4);
  }
}
window.addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key))
    e.preventDefault();
  takeWheel();
  keys[e.key.toLowerCase()] = true;
  if (e.key.toLowerCase() === "e") SKY.useItem(G, G.player);
  if (e.key.toLowerCase() === "p") togglePause();
  if (e.key.toLowerCase() === "m") toggleMenu();
  if (e.key.toLowerCase() === "r") restart();
});
window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener("mousemove", (e) => {
  mouseSteer = SKY.clamp((e.clientX / W - 0.5) * 2.4, -1, 1);
});
canvas.addEventListener("mousedown", () => { takeWheel(); SKY.useItem(G, G.player); });
canvas.addEventListener("touchstart", () => takeWheel(), { passive: true });
document.querySelectorAll("#touch button").forEach((btn) => {
  const k = btn.dataset.k;
  const on = (e) => {
    e.preventDefault(); takeWheel();
    if (k === "left") touchSteer = -1;
    if (k === "right") touchSteer = 1;
    if (k === "up") touchGas = true;
    if (k === "down") touchBrake = true;
    if (k === "drift") touchDrift = true;
    if (k === "item") SKY.useItem(G, G.player);
  };
  const off = () => {
    if (k === "left" && touchSteer < 0) touchSteer = 0;
    if (k === "right" && touchSteer > 0) touchSteer = 0;
    if (k === "up") touchGas = false;
    if (k === "down") touchBrake = false;
    if (k === "drift") touchDrift = false;
  };
  btn.addEventListener("touchstart", on, { passive: false });
  btn.addEventListener("touchend", off);
  btn.addEventListener("mousedown", on);
  btn.addEventListener("mouseup", off);
});

function humanInput() {
  let steer = 0;
  if (keys["a"] || keys["arrowleft"]) steer -= 1;
  if (keys["d"] || keys["arrowright"]) steer += 1;
  if (steer === 0 && touchSteer) steer = touchSteer;
  if (steer === 0 && mouseSteer !== null && (keys["w"] || keys["arrowup"]))
    steer = mouseSteer;
  return {
    steer,
    throttle: (keys["w"] || keys["arrowup"] || touchGas) ? 1 : 0,
    brake: (keys["s"] || keys["arrowdown"] || touchBrake) ? 1 : 0,
    drift: !!(keys[" "] || keys["shift"] || touchDrift),
  };
}

function togglePause() {
  if (G.state === "finish") return;
  paused = !paused;
  $("pauseBtn").textContent = paused ? "▶ Resume" : "❚❚ Pause";
}
function toggleMenu() {
  menuOpen = !menuOpen;
  $("menu").classList.toggle("show", menuOpen);
}
function restart() {
  const human = G.human;
  G = SKY.newRace(track);
  G.human = human;
  paused = false; menuOpen = false;
  $("menu").classList.remove("show");
  $("finish").classList.remove("show");
  $("pauseBtn").textContent = "❚❚ Pause";
  if (human) $("demoBanner").style.display = "none";
}
$("menuBtn").onclick = toggleMenu;
$("pauseBtn").onclick = togglePause;
$("restartBtn").onclick = restart;
$("resumeBtn").onclick = toggleMenu;
$("menuRestartBtn").onclick = restart;
$("againBtn").onclick = restart;
$("soundBtn").onclick = () => {
  const on = SKY.Audio.toggle();
  $("soundBtn").textContent = on ? "🔊 Sound" : "🔇 Sound";
};

// ------------------------------------------------------------ finish card
SKY.onFinish = function (G, pos) {
  const order = G.finishOrder;
  const titles = ["🏆 YOU WIN!", "🥈 SO CLOSE!", "🥉 PODIUM!", "🏁 FINISH!"];
  $("finishTitle").textContent = titles[Math.min(pos - 1, 3)];
  $("finishSub").innerHTML =
    `Skyfall Isles GP · <b>${pos}${["st", "nd", "rd"][pos - 1] || "th"} of 10</b> · ` +
    `time ${fmtTime(G.player.finishT)} · best lap ${fmtTime(G.player.bestLap)}`;
  // Podium steps for the top three.
  const pod = [order[1], order[0], order[2]];
  const heights = [54, 82, 38], medals = ["🥈", "🥇", "🥉"];
  $("podium").innerHTML = pod.map((k, i) => `
    <div class="podCol">
      <div class="podKart" style="background:${k.color};color:#fff;text-shadow:0 1px 4px rgba(0,0,0,.75)">${k.number}</div>
      <div class="podName">${medals[i]} ${k.name}</div>
      <div class="podStep" style="height:${heights[i]}px">${[2, 1, 3][i]}</div>
    </div>`).join("");
  $("rows").innerHTML = order.map((k, i) => `
    <div class="${k.isPlayer ? "me" : ""}">
      <span class="dot" style="background:${k.color}"></span>${i + 1}. ${k.name}
      <span class="time">${k.finished ? fmtTime(k.finishT)
        : "+" + Math.max(0.1, (G.player.progress - k.progress) / 6200).toFixed(1) + "s"}</span>
    </div>`).join("");
  setTimeout(() => $("finish").classList.add("show"), 650);
};

function fmtTime(t) {
  if (!t || t <= 0) return "—";
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, "0")}`;
}

// ------------------------------------------------------------ HUD
let hudTick = 0, lastItem = undefined;
function updateHud() {
  const p = G.player;
  const order = SKY.standings(G);
  const pos = order.indexOf(p) + 1;
  $("pos").innerHTML = `${pos}<small>/10</small>`;
  $("lap").textContent = `LAP ${p.lap}/${SKY.LAPS}`;
  $("timer").textContent = fmtTime(G.raceT);
  $("bestLap").textContent = p.bestLap ? "BEST " + fmtTime(p.bestLap) : "";
  $("speed").textContent = Math.round(Math.abs(p.speed) / 7000 * 134);
  $("driftFill").style.width =
    Math.min(100, p.driftCharge / 2.2 * 100) + "%";
  $("driftLabel").textContent = p.draft > 0.25 ? "💨 SLIPSTREAM!"
    : p.driftCharge > 1.5 ? "✨ GOLD — RELEASE!"
    : p.driftDir ? "DRIFTING…" : "DRIFT BOOST";
  if (p.item !== lastItem) {
    lastItem = p.item;
    $("itemIcon").textContent = p.item ? SKY.ITEMS[p.item].icon : "·";
    $("itemName").textContent = p.item ? SKY.ITEMS[p.item].label : "NO ITEM";
    const box = $("itemBox");
    box.classList.remove("pop"); void box.offsetWidth; box.classList.add("pop");
  }
  const msg = $("msg");
  if (G.msgT > 0) {
    msg.textContent = G.msg;
    msg.style.color = G.msgColor;
    msg.style.opacity = Math.min(1, G.msgT * 2.4);
  } else msg.style.opacity = 0;
  const count = $("count");
  if (G.state === "countdown") {
    const n = Math.ceil(G.countT - 0.6);
    count.textContent = n > 0 ? n : "GO!";
    count.style.display = "block";
    $("lights").style.display = "flex";
    [...$("lights").children].forEach((el, i) => {
      el.className = "light" + (i < 4 - Math.max(0, n) ? " on" : "");
    });
  } else {
    count.style.display = "none";
    $("lights").style.display = "none";
  }
  if (++hudTick % 6 === 0) {
    $("standings").innerHTML = order.map((k, i) => {
      const gap = i === 0 ? "" :
        "+" + ((order[0].progress - k.progress) / 6300).toFixed(1);
      return `<div class="${k.isPlayer ? "me" : ""}">${i + 1}` +
        `<span class="dot" style="background:${k.color}"></span>${k.name}` +
        `<span class="gap">${gap}</span></div>`;
    }).join("");
    SKY.drawMinimap(mmCtx, minimap.width, minimap.height, G);
    const seg = SKY.segAt(track, p.progress);
    $("zone").textContent = "✦ " + SKY.ZONES[seg.zone].name;
  }
}

// ------------------------------------------------------------ main loop
let lastT = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  if (!paused && !menuOpen) {
    if (G.frozen) {
      G.time += dt;
      if (G.msgT > 0) G.msgT -= dt;
      for (const cf of G.confetti) {
        cf.y += cf.vy * dt; cf.rot += cf.vr * dt;
        if (cf.y > 1.05) cf.y = -0.05;
      }
    } else {
      const input = humanInput();
      G.humanInput = input;
      // Fixed substeps keep physics identical at any refresh rate.
      let remain = dt;
      while (remain > 0) {
        const step = Math.min(remain, 1 / 120);
        SKY.stepRace(G, step, input);
        remain -= step;
      }
    }
  }
  SKY.render(ctx, W, H, G);
  updateHud();
  const p = G.player;
  SKY.Audio.update(Math.abs(p.speed) / 7000, p.driftDir !== 0, G.state === "race");
}

// ------------------------------------------------------------ shot staging
// Deterministic, composed moments for the four entry screenshots. The
// sim is frozen after staging (ambient animation continues), so every
// shot shows exactly the intended scene with no click needed.
function stage(name) {
  const byName = (n) => G.karts.find(k => k.name === n);
  const place = (kart, progress, x, speed) => {
    kart.progress = progress; kart.x = x; kart.speed = speed || 6600;
    kart.lap = SKY.clamp(Math.floor(progress / track.length) + 1, 1, SKY.LAPS);
  };
  G.human = true;
  $("demoBanner").style.display = "none";
  G.frozen = true;

  if (name === "start") {
    G.state = "countdown"; G.countT = 3.4; G.raceT = 0;
    // Grid as set by newRace: gantry and grandstands ahead.
    SKY.setMsg(G, "", "#fff", 0);
  } else if (name === "cover") {
    // Final lap at Rainbow Falls: boosting past YUKI for 2nd, NOVA ahead,
    // the pack behind, rainbow + waterfalls + balloons in frame.
    const base = track.length * 2 + (track.marks[2] + 52) * SKY.SEG_LEN;
    G.state = "race"; G.raceT = 49.6;
    place(G.player, base, -0.34, 8800);
    G.player.boostT = 1.2; G.player.item = "rocket";
    G.player.bestLap = 16.8; G.player.draft = 0.7;
    place(byName("NOVA"), base + 3400, 0.18);
    place(byName("YUKI"), base + 1150, 0.52);
    place(byName("PIP"), base - 1500, -0.72);
    place(byName("BRAM"), base - 2100, 0.66);
    place(byName("ZEPH"), base - 3300, -0.2);
    place(byName("COCO"), base - 4600, 0.4);
    place(byName("OTTO"), base - 5900, -0.55);
    place(byName("IVY"), base - 7200, 0.15);
    place(byName("RUE"), base - 8500, -0.3);
    SKY.setMsg(G, "🏁 FINAL LAP — GO FOR THE WIN!", "#ffd23f", 99);
  } else if (name === "play") {
    // Crystal Canyon drift: gold sparks, shield up, rocket in flight,
    // item boxes on the line, rivals either side.
    const base = track.length + (track.marks[1] + 30) * SKY.SEG_LEN;
    G.state = "race"; G.raceT = 27.8;
    place(G.player, base, 0.3, 7200);
    G.player.driftDir = 1; G.player.driftCharge = 1.9;
    G.player.steerVis = 0.85; G.player.shieldT = 6;
    G.player.item = "star"; G.player.bestLap = 17.3;
    place(byName("NOVA"), base + 4200, -0.3);
    place(byName("ZEPH"), base + 2600, 0.55);
    place(byName("YUKI"), base + 1350, -0.62);
    place(byName("COCO"), base - 1250, -0.78);
    place(byName("PIP"), base - 1900, 0.72);
    place(byName("BRAM"), base - 3400, -0.25);
    place(byName("OTTO"), base - 4800, 0.35);
    place(byName("IVY"), base - 6100, -0.5);
    place(byName("RUE"), base - 7400, 0.2);
    G.rockets.push({ progress: base + 2100, x: 0.1, target: byName("ZEPH"), owner: G.player, life: 3 });
    G.bananas.push({ progress: base + 3000, x: -0.15, owner: byName("YUKI"), age: 2 });
    for (let i = 0; i < 26; i++)
      G.particles.push({
        progress: base - 300 - i * 55, x: 0.3 + (Math.random() - 0.5) * 0.5,
        y: 30 + Math.random() * 150, vx: -1, vy: 200, life: 0.8,
        color: i % 3 ? "#ffd23f" : "#ff6ec7", size: 34 + Math.random() * 34,
      });
    SKY.setMsg(G, "✨ GOLD SPARKS — RELEASE!", "#ffd23f", 99);
  } else if (name === "finish") {
    // Aurora summit victory: podium card over confetti and the pack.
    const base = track.length * 2 + (track.marks[4] + 20) * SKY.SEG_LEN;
    G.state = "race"; G.raceT = 52.6;
    place(G.player, base, 0, 5200);
    G.player.finished = true; G.player.finishT = 52.6; G.player.bestLap = 16.9;
    const rest = ["NOVA", "YUKI", "ZEPH", "PIP", "COCO", "BRAM", "IVY", "OTTO", "RUE"];
    rest.forEach((n, i) => {
      const k = byName(n);
      place(k, base - 1700 - i * 1250, [-0.55, 0.5, -0.2, 0.75, -0.8, 0.25, -0.45, 0.6, -0.1][i], 5400);
      if (i < 2) { k.finished = true; k.finishT = 53.3 + i * 0.9; }
    });
    G.state = "finish";
    G.finishOrder = SKY.standings(G);
    for (let i = 0; i < 150; i++)
      G.confetti.push({
        x: Math.random(), y: Math.random() * 0.85,
        vx: 0, vy: 0.1 + Math.random() * 0.2,
        rot: Math.random() * 6.3, vr: (Math.random() - 0.5) * 7,
        color: ["#ffd23f", "#ff5d8f", "#37e0d4", "#7fe8a8", "#b388ff", "#ffffff"][i % 6],
        size: 6 + Math.random() * 8,
      });
    SKY.onFinish(G, 1);
    $("finish").classList.add("show");
    SKY.setMsg(G, "", "#fff", 0);
  }
  updateHud();
}

const shot = new URLSearchParams(location.search).get("shot");
if (shot) stage(shot);
requestAnimationFrame(frame);

// Headless test surface: fast-forward the demo race and report.
window.__kart = {
  get state() { return G.state; },
  raceT: () => G.raceT,
  standings: () => SKY.standings(G).map(k => ({
    short: k.name, lap: k.lap, finished: k.finished,
    finishT: k.finishT, progress: k.progress,
  })),
  fastForward(seconds) {
    G.frozen = false;
    let t = 0;
    while (t < seconds && G.state !== "finish") {
      SKY.stepRace(G, 1 / 60, humanInput());
      t += 1 / 60;
    }
    // Let the AI finish too, for a complete order.
    let extra = 0;
    while (extra < 40 && G.karts.some(k => !k.finished)) {
      for (const k of G.karts) {
        if (!k.finished) {
          k.progress += 6200 / 60;
          if (k.progress >= track.length * SKY.LAPS) {
            k.finished = true; k.finishT = G.raceT + extra;
          }
        }
      }
      extra += 1 / 60;
    }
    updateHud();
  },
};
