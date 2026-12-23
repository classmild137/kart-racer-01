// Skyfall Isles GP — race simulation.
//
// Ten karts, three laps. The player (or the demo driver, until the first
// keypress) steers, drifts for boost, slipstreams rivals, and spends
// items: turbo, banana, shield, homing rocket and the rainbow star.
// Nine AI rivals hold their own racing lines, dodge bananas, drop their
// own, and rubber-band just enough that the pack stays in shot without
// ever feeling scripted. Progress is one number per kart (world units
// from the start line), so standings, laps and gaps all derive from it.
"use strict";
window.SKY = window.SKY || {};

SKY.RACERS = [
  { name: "YOU",  number: 1, color: "#e63950", stripe: "#ffd23f", helmet: "#e63950",
    suit: "#ffffff", accessory: "ears" },
  { name: "NOVA", number: 7, color: "#7b3fe4", stripe: "#37e0d4", helmet: "#5b2bb8",
    suit: "#2c3557", accessory: "antenna" },
  { name: "PIP",  number: 3, color: "#27b06a", stripe: "#ffffff", helmet: "#1d9459",
    suit: "#14532d", accessory: "cap" },
  { name: "BRAM", number: 9, color: "#f2762e", stripe: "#2c3557", helmet: "#d95d1e",
    suit: "#2c3557", accessory: "horns" },
  { name: "YUKI", number: 5, color: "#f4f6fb", stripe: "#ff5d8f", helmet: "#ffd9ec",
    suit: "#ff5d8f", accessory: "bow" },
  { name: "ZEPH", number: 2, color: "#1e9eC9", stripe: "#ffd23f", helmet: "#177a9e",
    suit: "#e8f7ff", accessory: "mohawk" },
  { name: "COCO", number: 8, color: "#ff5d8f", stripe: "#ffffff", helmet: "#e83e7a",
    suit: "#7b1d5e", accessory: "flower" },
  { name: "OTTO", number: 4, color: "#f2b705", stripe: "#2c3557", helmet: "#d99e06",
    suit: "#2c3557", accessory: "crown" },
  { name: "IVY",  number: 6, color: "#0e9594", stripe: "#b8f26d", helmet: "#0b7372",
    suit: "#eaffea", accessory: "halo" },
  { name: "RUE",  number: 10, color: "#3a4fd8", stripe: "#ff9e4d", helmet: "#2c3cb0",
    suit: "#ffd9b3", accessory: "ears" },
];
SKY.ITEMS = {
  turbo:  { icon: "⚡", label: "TURBO" },
  banana: { icon: "🍌", label: "BANANA" },
  shield: { icon: "🛡️", label: "SHIELD" },
  rocket: { icon: "🚀", label: "ROCKET" },
  star:   { icon: "⭐", label: "STAR" },
};

const MAX_SPEED = 7000;      // world units / second
const BOOST_SPEED = 9100;
const ACCEL = 2900, BRAKE = 5600, COAST = 1000;

SKY.newRace = function (track) {
  const rnd = SKY.rng((Math.random() * 1e9) | 0);
  const karts = SKY.RACERS.map((r, i) => ({
    ...r, isPlayer: i === 0,
    progress: 0, x: 0, speed: 0, steerVis: 0,
    item: null, shieldT: 0, starT: 0, boostT: 0, spinT: 0, spinDir: 1,
    driftDir: 0, driftCharge: 0, draft: 0, offroad: false,
    finished: false, finishT: 0, lap: 1, lapStart: 0, bestLap: 0,
    skill: i === 0 ? 1 : 0.9 + rnd() * 0.1,
    line: (rnd() * 2 - 1) * 0.45,
    itemTimer: 4 + rnd() * 8, wobble: rnd() * 9,
  }));
  // Grid: two columns, player at the back so there is a field to chase.
  const order = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
  order.forEach((ki, slot) => {
    const row = (slot / 2) | 0;
    karts[ki].progress = -row * 950 - 600;
    karts[ki].x = slot % 2 === 0 ? -0.42 : 0.42;
  });
  return {
    track, karts, player: karts[0],
    state: "countdown", countT: 3.6, raceT: 0, time: 0,
    bananas: [], rockets: [], particles: [], confetti: [],
    msg: "", msgColor: "#ffd23f", msgT: 0,
    human: false, frozen: false, finishOrder: null,
    skyOff: 0, shake: 0, lastCount: 4, rnd,
  };
};

SKY.segAt = function (track, progress) {
  const i = Math.floor(progress / SKY.SEG_LEN);
  return track.segs[((i % track.N) + track.N) % track.N];
};
SKY.standings = function (G) {
  return [...G.karts].sort((a, b) =>
    (a.finished && b.finished) ? a.finishT - b.finishT
    : a.finished ? -1 : b.finished ? 1
    : b.progress - a.progress);
};
SKY.positionOf = function (G, kart) {
  return SKY.standings(G).indexOf(kart) + 1;
};

function setMsg(G, text, color, dur) {
  G.msg = text; G.msgColor = color || "#ffd23f"; G.msgT = dur || 2.2;
}
SKY.setMsg = setMsg;

function burst(G, progress, x, y, colors, n, spread) {
  for (let i = 0; i < n; i++) {
    G.particles.push({
      progress: progress + (Math.random() - 0.5) * 300,
      x: x + (Math.random() - 0.5) * 0.3, y: y + Math.random() * 120,
      vx: (Math.random() - 0.5) * (spread || 1.6),
      vy: 260 + Math.random() * 520, life: 0.7 + Math.random() * 0.7,
      color: colors[(Math.random() * colors.length) | 0],
      size: 26 + Math.random() * 42,
    });
  }
}
SKY.burst = burst;

function giveItem(G, kart) {
  const pos = SKY.positionOf(G, kart);
  // Catch-up weighting: leaders get bananas, the back gets rockets/stars.
  const pool = pos <= 2 ? ["banana", "banana", "shield", "turbo"]
    : pos <= 5 ? ["turbo", "banana", "shield", "rocket"]
    : ["turbo", "rocket", "rocket", "star", "shield"];
  kart.item = pool[(G.rnd() * pool.length) | 0];
  if (kart.isPlayer) SKY.Audio.pickup();
}

function useItem(G, kart) {
  if (!kart.item || kart.spinT > 0) return;
  const item = kart.item;
  kart.item = null;
  if (item === "turbo") {
    kart.boostT = Math.max(kart.boostT, 1.5);
    if (kart.isPlayer) { setMsg(G, "⚡ TURBO!", "#7df3ff", 1.2); SKY.Audio.boost(); }
  } else if (item === "shield") {
    kart.shieldT = 9;
    if (kart.isPlayer) setMsg(G, "🛡️ SHIELD UP!", "#7df3ff", 1.2);
  } else if (item === "star") {
    kart.starT = 6.5; kart.boostT = Math.max(kart.boostT, 6.5);
    if (kart.isPlayer) { setMsg(G, "⭐ STAR POWER!", "#ffd23f", 1.6); SKY.Audio.boost(); }
  } else if (item === "banana") {
    G.bananas.push({ progress: kart.progress - 750, x: kart.x, owner: kart, age: 0 });
    if (kart.isPlayer) setMsg(G, "🍌 BANANA DROPPED!", "#ffd23f", 1.2);
  } else if (item === "rocket") {
    let target = null, best = 1e12;
    for (const k of G.karts) {
      if (k === kart || k.finished) continue;
      const d = k.progress - kart.progress;
      if (d > 400 && d < best) { best = d; target = k; }
    }
    G.rockets.push({ progress: kart.progress + 700, x: kart.x, target, owner: kart, life: 4 });
    if (kart.isPlayer) { setMsg(G, "🚀 ROCKET AWAY!", "#ff9e4d", 1.2); SKY.Audio.rocket(); }
  }
}
SKY.useItem = useItem;

function hitKart(G, kart, cause) {
  if (kart.starT > 0) return false;
  if (kart.shieldT > 0) {
    kart.shieldT = 0;
    burst(G, kart.progress, kart.x, 200, ["#7df3ff", "#ffffff"], 16, 2);
    if (kart.isPlayer) setMsg(G, "🛡️ SHIELD BLOCKED IT!", "#7df3ff", 1.4);
    return true;
  }
  kart.spinT = 1.15;
  kart.spinDir = Math.random() < 0.5 ? -1 : 1;
  kart.speed *= 0.32;
  kart.boostT = 0; kart.driftDir = 0; kart.driftCharge = 0;
  burst(G, kart.progress, kart.x, 220, ["#ffd23f", "#ffffff", "#ff5d73"], 20, 2.4);
  if (kart.isPlayer) {
    setMsg(G, cause === "rocket" ? "💥 ROCKET HIT!" : "🍌 BANANA SPIN!", "#ff5d73", 1.6);
    G.shake = 0.55; SKY.Audio.spin();
  }
  return true;
}

// The demo driver: races the player's kart until a human takes over.
// Also the benchmark that the race is winnable — it must finish first.
function demoInput(G, dt) {
  const p = G.player, track = G.track;
  const ahead = SKY.segAt(track, p.progress + 2600);
  const ahead2 = SKY.segAt(track, p.progress + 5200);
  let target = SKY.clamp(-ahead.curve * 0.13, -0.68, 0.68);
  if (ahead.shortcut) target = 0.78;               // take the rainbow cut
  for (const b of G.bananas) {
    const d = b.progress - p.progress;
    if (d > 0 && d < 2400 && Math.abs(b.x - target) < 0.45)
      target = SKY.clamp(b.x + (target >= b.x ? 0.75 : -0.75), -0.85, 0.85);
  }
  for (const k of G.karts) {
    if (k === p) continue;
    const d = k.progress - p.progress;
    if (d > 0 && d < 1700 && Math.abs(k.x - target) < 0.42)
      target = SKY.clamp(k.x + (p.x >= k.x ? 0.72 : -0.72), -0.88, 0.88);
  }
  const steer = SKY.clamp((target - p.x) * 2.4, -1, 1);
  const wantDrift = Math.abs(ahead.curve) > 2.5 && p.speed > 4600;
  // Spend items like a racer, not a hoarder.
  if (p.item === "shield" || p.item === "star") useItem(G, p);
  else if (p.item === "turbo" && Math.abs(ahead2.curve) < 1.6) useItem(G, p);
  else if (p.item === "rocket") useItem(G, p);
  else if (p.item === "banana") {
    const behind = G.karts.some(k => k !== p &&
      p.progress - k.progress > 0 && p.progress - k.progress < 2600);
    if (behind) useItem(G, p);
  }
  return { steer, throttle: 1, brake: 0, drift: wantDrift };
}

function aiInput(G, kart, dt) {
  const track = G.track;
  const ahead = SKY.segAt(track, kart.progress + 2400);
  let target = SKY.clamp(-ahead.curve * 0.12 + kart.line * 0.55, -0.8, 0.8);
  if (ahead.shortcut && kart.skill > 0.94) target = 0.78;
  for (const b of G.bananas) {
    const d = b.progress - kart.progress;
    if (d > 0 && d < 2000 && Math.abs(b.x - target) < 0.4)
      target = SKY.clamp(b.x + (target >= b.x ? 0.7 : -0.7), -0.85, 0.85);
  }
  for (const k of G.karts) {
    if (k === kart) continue;
    const d = k.progress - kart.progress;
    if (d > 0 && d < 1300 && Math.abs(k.x - target) < 0.4)
      target = SKY.clamp(k.x + (kart.x >= k.x ? 0.68 : -0.68), -0.88, 0.88);
  }
  kart.itemTimer -= dt;
  if (kart.item && kart.itemTimer <= 0) {
    useItem(G, kart);
    kart.itemTimer = 5 + G.rnd() * 9;
  }
  return { steer: SKY.clamp((target - kart.x) * 2.2, -1, 1), target };
}

function stepKart(G, kart, input, dt) {
  const track = G.track;
  const seg = SKY.segAt(track, kart.progress);
  const ratio = kart.speed / MAX_SPEED;
  kart.steerVis = SKY.lerp(kart.steerVis, input.steer, Math.min(1, dt * 9));

  if (kart.spinT > 0) {
    kart.spinT -= dt;
    kart.speed = Math.max(0, kart.speed - 4200 * dt);
    kart.x += kart.spinDir * 0.55 * dt;
  } else {
    // Drift: hold + steer at speed to charge; release to boost.
    const wantDrift = input.drift && Math.abs(input.steer) > 0.25 && kart.speed > 3800;
    if (wantDrift && kart.driftDir === 0) {
      kart.driftDir = Math.sign(input.steer);
      kart.driftCharge = 0;
    }
    if (kart.driftDir !== 0) {
      if (!input.drift || kart.speed < 2600) {
        if (kart.driftCharge > 0.55) {
          kart.boostT = Math.max(kart.boostT, 0.55 + kart.driftCharge * 0.75);
          if (kart.isPlayer) {
            setMsg(G, kart.driftCharge > 1.5 ? "🔥 GOLD DRIFT BOOST!" : "💨 DRIFT BOOST!",
                   kart.driftCharge > 1.5 ? "#ffd23f" : "#7df3ff", 1.1);
            SKY.Audio.boost();
          }
        }
        kart.driftDir = 0; kart.driftCharge = 0;
      } else {
        kart.driftCharge = Math.min(2.2, kart.driftCharge + dt * (0.75 + Math.abs(seg.curve) * 0.12));
        if (kart.isPlayer && kart.driftCharge > 1.5 && G.msgT <= 0)
          setMsg(G, "✨ GOLD SPARKS — RELEASE!", "#ffd23f", 0.9);
        // Sparks stream from the rear tyres, blue → pink → gold.
        const col = kart.driftCharge > 1.5 ? "#ffd23f"
          : kart.driftCharge > 0.8 ? "#ff6ec7" : "#5cc8ff";
        for (let i = 0; i < 2; i++)
          G.particles.push({
            progress: kart.progress - 350, x: kart.x + (Math.random() - 0.5) * 0.35,
            y: 40, vx: -kart.driftDir * (0.7 + Math.random()),
            vy: 160 + Math.random() * 300, life: 0.45 + Math.random() * 0.3,
            color: col, size: 30 + Math.random() * 36,
          });
      }
    }

    // Lateral movement + centrifugal push out of bends.
    const steerRate = kart.driftDir !== 0 ? 1.25 : 2.05;
    kart.x += input.steer * steerRate * dt * SKY.clamp(ratio + 0.25, 0, 1.15);
    kart.x -= seg.curve * 0.21 * ratio * ratio * dt * (kart.driftDir !== 0 ? 0.45 : 1);
    kart.x = SKY.clamp(kart.x, -2.1, 2.1);

    // Slipstream: tuck in behind a rival and the air pulls you along.
    kart.draft = 0;
    if (kart.isPlayer || kart.skill > 0.93) {
      for (const k of G.karts) {
        if (k === kart) continue;
        const d = k.progress - kart.progress;
        if (d > 750 && d < 2900 && Math.abs(k.x - kart.x) < 0.34) {
          kart.draft = 1 - (d - 750) / 2150;
          break;
        }
      }
    }

    // Speed target.
    kart.offroad = Math.abs(kart.x) > 1.02 &&
      !(seg.shortcut && kart.x > 0.45 && kart.x < 1.3);
    let top = MAX_SPEED;
    if (kart.boostT > 0) top = BOOST_SPEED;
    else if (kart.starT > 0) top = 8500;
    else if (!kart.isPlayer) {
      top = MAX_SPEED * (0.878 + kart.skill * 0.052);
      const diff = G.player.progress - kart.progress;
      top += SKY.clamp(diff * 0.014, -380, 500);          // rubber band
      top *= 1 - Math.min(0.3, Math.abs(seg.curve) * 0.042); // bend caution
    }
    if (kart.draft > 0) top += 620 * kart.draft;
    if (kart.offroad && kart.starT <= 0) top = Math.min(top, 3300);
    if (input.throttle > 0) {
      kart.speed += ACCEL * dt * (kart.speed < top ? 1 : -0.6);
      if (kart.speed > top) kart.speed = Math.max(top, kart.speed - 1500 * dt);
    } else if (input.brake > 0) {
      kart.speed -= BRAKE * dt;
      if (kart.speed < -1700) kart.speed = -1700;
    } else {
      kart.speed = Math.max(0, kart.speed - COAST * dt);
    }
    if (kart.driftDir !== 0) kart.speed = Math.max(3400, kart.speed - 620 * dt);
  }

  kart.boostT = Math.max(0, kart.boostT - dt);
  kart.shieldT = Math.max(0, kart.shieldT - dt);
  kart.starT = Math.max(0, kart.starT - dt);
  if (kart.starT > 0 && Math.random() < 0.75)
    G.particles.push({
      progress: kart.progress - 400, x: kart.x + (Math.random() - 0.5) * 0.4,
      y: 60 + Math.random() * 160, vx: (Math.random() - 0.5) * 0.8,
      vy: 120 + Math.random() * 220, life: 0.6,
      color: `hsl(${(G.time * 340 + Math.random() * 90) % 360},95%,65%)`,
      size: 34 + Math.random() * 40,
    });

  const prevLap = kart.lap;
  kart.progress += kart.speed * dt;
  kart.lap = SKY.clamp(Math.floor(kart.progress / track.length) + 1, 1, SKY.LAPS);
  if (kart.lap > prevLap && !kart.finished) {
    const lapT = G.raceT - kart.lapStart;
    if (kart.lapStart > 0 && (kart.bestLap === 0 || lapT < kart.bestLap))
      kart.bestLap = lapT;
    kart.lapStart = G.raceT;
    if (kart.isPlayer) {
      if (kart.lap === SKY.LAPS) { setMsg(G, "🏁 FINAL LAP!", "#ffd23f", 2.4); SKY.Audio.lap(true); }
      else { setMsg(G, `LAP ${kart.lap} / ${SKY.LAPS}`, "#ffffff", 2); SKY.Audio.lap(false); }
      burst(G, kart.progress + 1200, kart.x, 500,
            ["#ffd23f", "#ff5d8f", "#37e0d4", "#ffffff"], 26, 2.6);
    }
  }
  if (!kart.finished && kart.progress >= track.length * SKY.LAPS) {
    kart.finished = true;
    kart.finishT = G.raceT;
    const lapT = G.raceT - kart.lapStart;
    if (kart.bestLap === 0 || lapT < kart.bestLap) kart.bestLap = lapT;
    if (kart.isPlayer) finishRace(G);
  }

  // Item boxes + boost pads under this kart.
  const segIdx = Math.floor(kart.progress / SKY.SEG_LEN);
  for (let d = -1; d <= 1; d++) {
    const s = track.segs[((segIdx + d) % track.N + track.N) % track.N];
    for (const box of s.boxes) {
      if (box.timer <= 0 && !kart.item && Math.abs(box.x - kart.x) < 0.42 &&
          Math.abs((segIdx + d) * SKY.SEG_LEN - kart.progress) < 420) {
        box.timer = 6;
        giveItem(G, kart);
        burst(G, kart.progress, kart.x, 260, ["#ffd23f", "#ffffff"], 12, 1.6);
      }
    }
    for (const pad of s.pads) {
      if (Math.abs(pad.x - kart.x) < 0.5 &&
          Math.abs((segIdx + d) * SKY.SEG_LEN - kart.progress) < 420 &&
          kart.boostT < 0.4) {
        kart.boostT = Math.max(kart.boostT, 0.85);
        if (kart.isPlayer) SKY.Audio.boost();
      }
    }
  }
}

function finishRace(G) {
  G.state = "finish";
  G.finishOrder = SKY.standings(G);
  const pos = G.finishOrder.indexOf(G.player) + 1;
  SKY.Audio.fanfare(pos === 1);
  for (let i = 0; i < 170; i++)
    G.confetti.push({
      x: Math.random(), y: -Math.random() * 0.5,
      vx: (Math.random() - 0.5) * 0.05, vy: 0.12 + Math.random() * 0.22,
      rot: Math.random() * 6.3, vr: (Math.random() - 0.5) * 7,
      color: ["#ffd23f", "#ff5d8f", "#37e0d4", "#7fe8a8", "#b388ff", "#ffffff"][i % 6],
      size: 6 + Math.random() * 8,
    });
  if (SKY.onFinish) SKY.onFinish(G, pos);
}

SKY.stepRace = function (G, dt, humanInput) {
  G.time += dt;
  if (G.msgT > 0) G.msgT -= dt;
  G.shake = Math.max(0, G.shake - dt * 1.6);

  if (G.state === "countdown") {
    G.countT -= dt;
    const n = Math.ceil(G.countT - 0.6);
    if (n !== G.lastCount && n >= 0) {
      G.lastCount = n;
      SKY.Audio.beep(n === 0);
      if (n === 0) { G.state = "race"; setMsg(G, "GO! 🚦", "#7fe8a8", 1.4); }
    }
    return;
  }
  if (G.state === "finish") {
    // Victory lap: karts keep rolling, confetti falls.
    for (const k of G.karts) {
      k.speed = SKY.lerp(k.speed, 2600, dt * 0.7);
      k.progress += k.speed * dt;
    }
    for (const cf of G.confetti) {
      cf.x += cf.vx * dt + Math.sin(G.time * 3 + cf.rot) * 0.02 * dt;
      cf.y += cf.vy * dt; cf.rot += cf.vr * dt;
      if (cf.y > 1.05) { cf.y = -0.05; cf.x = Math.random(); }
    }
    updateParticles(G, dt);
    return;
  }
  if (G.state !== "race") return;
  G.raceT += dt;

  for (const kart of G.karts) {
    let input;
    if (kart.isPlayer) {
      input = G.human ? humanInput : demoInput(G, dt);
    } else {
      const ai = aiInput(G, kart, dt);
      input = { steer: ai.steer, throttle: 1, brake: 0,
                drift: Math.abs(SKY.segAt(G.track, kart.progress + 2000).curve) > 3.4 &&
                       kart.skill > 0.95 };
    }
    stepKart(G, kart, input, dt);
    if (G.state !== "race") return; // player crossed the line mid-step
  }

  // Kart-on-kart bumps.
  for (let i = 0; i < G.karts.length; i++) {
    for (let j = i + 1; j < G.karts.length; j++) {
      const a = G.karts[i], b = G.karts[j];
      const dz = a.progress - b.progress, dx = a.x - b.x;
      if (Math.abs(dz) < 640 && Math.abs(dx) < 0.44) {
        const push = (0.44 - Math.abs(dx)) * 0.5 * Math.sign(dx || 1);
        a.x += push; b.x -= push;
        if (a.starT > 0 && b.spinT <= 0) hitKart(G, b, "star");
        else if (b.starT > 0 && a.spinT <= 0) hitKart(G, a, "star");
        else {
          const behind = dz < 0 ? a : b, ahead = dz < 0 ? b : a;
          if (behind.speed > ahead.speed) behind.speed = ahead.speed * 0.96;
          if ((a.isPlayer || b.isPlayer) && Math.abs(dz) < 420) {
            G.shake = Math.max(G.shake, 0.22);
            SKY.Audio.bump();
          }
        }
      }
    }
  }

  // Bananas.
  for (const b of G.bananas) b.age += dt;
  G.bananas = G.bananas.filter(b => {
    if (b.age > 45) return false;
    for (const k of G.karts) {
      if (k === b.owner && b.age < 1.2) continue;
      if (Math.abs(k.progress - b.progress) < 430 && Math.abs(k.x - b.x) < 0.4 &&
          k.spinT <= 0) {
        hitKart(G, k, "banana");
        return false;
      }
    }
    return true;
  });

  // Rockets home in on their target.
  G.rockets = G.rockets.filter(r => {
    r.life -= dt;
    if (r.life <= 0) return false;
    if (r.target && !r.target.finished) {
      r.x = SKY.lerp(r.x, r.target.x, Math.min(1, dt * 3.2));
      if (Math.abs(r.progress - r.target.progress) < 520 &&
          Math.abs(r.x - r.target.x) < 0.55) {
        hitKart(G, r.target, "rocket");
        burst(G, r.progress, r.x, 300, ["#ff9e4d", "#ffd23f", "#ffffff"], 24, 2.6);
        return false;
      }
    }
    r.progress += 10200 * dt;
    if (Math.random() < 0.8)
      G.particles.push({
        progress: r.progress - 300, x: r.x, y: 200, vx: 0, vy: 60,
        life: 0.5, color: "rgba(255,220,200,0.9)", size: 40,
      });
    return true;
  });

  // Item box respawn timers (shared rows tick once via their first seg).
  for (const s of G.track.segs)
    for (const box of s.boxes)
      if (box.timer > 0) box.timer -= dt;

  updateParticles(G, dt);
  const pSeg = SKY.segAt(G.track, G.player.progress);
  G.skyOff += pSeg.curve * (G.player.speed / MAX_SPEED) * dt * 0.55;
};

function updateParticles(G, dt) {
  for (const pt of G.particles) {
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy -= 900 * dt;
  }
  G.particles = G.particles.filter(pt => pt.life > 0);
}
