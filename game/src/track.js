// Skyfall Isles GP — circuit definition.
//
// A floating-island circuit above a sea of clouds, built from short road
// segments (the classic pseudo-3D racer model): every segment has a curve
// and a height, and the renderer projects a window of them each frame.
// Five themed zones ring the lap — dawn harbour, crystal canyon, rainbow
// falls, lantern village and the aurora summit — each with its own sky
// palette, ground colours and roadside scenery, so a lap constantly
// changes mood. Scenery placement is seeded, so the track is identical
// every load and screenshots are reproducible.
"use strict";
window.SKY = window.SKY || {};

SKY.SEG_LEN = 200;          // world units per segment
SKY.ROAD_W = 2100;          // road half-width in world units
SKY.CAM_H = 1080;           // camera height above the road
SKY.DRAW_DIST = 96;         // segments drawn ahead
SKY.LAPS = 3;

// Zone palettes: sky gradient stops, ground pair, rumble pair, road pair,
// and the accent used for edge glow lines and gates.
SKY.ZONES = [
  { name: "Dawn Harbour", sky: ["#2b1b69", "#7b2d8b", "#ff7e5f", "#ffd9a0"],
    ground: ["#2fae72", "#27965f"], rumble: ["#ff5d73", "#fff3e2"],
    road: ["#3d3a5c", "#373454"], accent: "#ffd23f", fog: "rgba(255,150,110," },
  { name: "Crystal Canyon", sky: ["#160b3d", "#3b1d7a", "#8b3fa0", "#e88bb0"],
    ground: ["#5b3a8e", "#4c2f7a"], rumble: ["#37e0d4", "#f4f0ff"],
    road: ["#332b52", "#2d2649"], accent: "#37e0d4", fog: "rgba(150,110,220," },
  { name: "Rainbow Falls", sky: ["#1d3a8f", "#2f7fd0", "#57c8e8", "#c9f2e4"],
    ground: ["#35b57f", "#2ca06e"], rumble: ["#ff5d8f", "#ffffff"],
    road: ["#3a4066", "#343a5e"], accent: "#ff5d8f", fog: "rgba(140,210,240," },
  { name: "Lantern Village", sky: ["#1a1440", "#4a2060", "#a03a5e", "#ff9e64"],
    ground: ["#2e7d5b", "#26694c"], rumble: ["#ffb84d", "#fff6e0"],
    road: ["#3b3358", "#352d50"], accent: "#ffb84d", fog: "rgba(220,140,120," },
  { name: "Aurora Summit", sky: ["#050d2e", "#0d2a5e", "#14524e", "#7fe8c8"],
    ground: ["#dfeef7", "#c9e2f2"], rumble: ["#37e0a0", "#ffffff"],
    road: ["#2c3557", "#272f4f"], accent: "#5cf2b8", fog: "rgba(110,220,190," },
];

// Deterministic RNG so scenery, crowd colours and speckles never shuffle.
SKY.rng = function (seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};
SKY.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
SKY.lerp = (a, b, t) => a + (b - a) * t;
// Stable per-segment hash for ground speckles / flower dots.
SKY.hash = function (n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

SKY.buildTrack = function () {
  // [segments, curve, hill, zone] — curve > 0 bends right, hill is the
  // total height gained across the section (eased in and out).
  const plan = [
    [50, 0.0, 0, 0],     // harbour start straight, grandstands
    [40, 2.1, 500, 0],   // right sweeper past the balloons
    [32, -3.1, 700, 1],  // crystal esses
    [32, 3.2, 500, 1],
    [40, 1.4, 1600, 1],  // canyon climb
    [40, 5.0, -400, 2],  // the falls hairpin (rainbow shortcut inside)
    [46, 0.0, -900, 2],  // rainbow falls straight
    [40, -2.6, -300, 3], // lantern village left
    [27, 3.6, 200, 3],   // village chicane
    [27, -3.6, 200, 3],
    [48, -1.5, 2200, 4], // aurora summit climb
    [46, 2.6, -2600, 4], // downhill sweeper off the summit
    [56, 0.4, -600, 0],  // final run back to the harbour
  ];
  const segs = [];
  let y = 0;
  for (const [len, curve, hill, zone] of plan) {
    const y0 = y;
    for (let i = 0; i < len; i++) {
      const t = i / len, t2 = (i + 1) / len;
      const ease = (u) => u * u * (3 - 2 * u);
      segs.push({
        index: segs.length, curve, zone,
        y1: y0 + hill * ease(t), y2: y0 + hill * ease(t2),
        sprites: [], boxes: [], pads: [], shortcut: false,
        p1: { world: { x: 0, y: 0, z: 0 }, screen: {} },
        p2: { world: { x: 0, y: 0, z: 0 }, screen: {} },
      });
    }
    y = y0 + hill;
  }
  const N = segs.length;
  // Close the loop vertically: bleed any residual height out evenly.
  for (let i = 0; i < N; i++) {
    const drop = y * (i / N), drop2 = y * ((i + 1) / N);
    segs[i].y1 -= drop; segs[i].y2 -= drop2;
    segs[i].p1.world = { x: 0, y: segs[i].y1, z: i * SKY.SEG_LEN };
    segs[i].p2.world = { x: 0, y: segs[i].y2, z: (i + 1) * SKY.SEG_LEN };
  }
  // Blend factor toward the next zone's palette over the last 16 segments
  // of each zone run, so skies melt instead of snapping.
  for (let i = 0; i < N; i++) {
    let d = 0;
    while (d < 16 && segs[(i + d) % N].zone === segs[i].zone) d++;
    segs[i].blend = d >= 16 ? 0 : 1 - d / 16;
    segs[i].nextZone = segs[(i + 16) % N].zone;
  }

  const rnd = SKY.rng(20261223);
  const add = (i, type, offset, scale) =>
    segs[((i % N) + N) % N].sprites.push({ type, offset, scale: scale || 1, seed: rnd() });

  // Roadside dressing per zone. Density is the point: something characterful
  // every few segments on both sides, near and far.
  const dressing = [
    ["stand", "flag", "balloon", "pine", "lamp", "island"],
    ["crystal", "crystal", "rock", "pine", "lamp", "island"],
    ["waterfall", "pine", "balloon", "flower", "lamp", "island"],
    ["house", "lantern", "pine", "lantern", "house", "island"],
    ["pine", "crystal", "snowman", "lamp", "pine", "island"],
  ];
  for (let i = 6; i < N; i++) {
    const z = segs[i].zone;
    if (i % 3 === 0) add(i, dressing[z][(rnd() * 6) | 0], -(1.45 + rnd() * 1.5), 0.8 + rnd() * 0.9);
    if (i % 3 === 1) add(i, dressing[z][(rnd() * 6) | 0], 1.45 + rnd() * 1.5, 0.8 + rnd() * 0.9);
    if (i % 5 === 2) add(i, "cloud", (rnd() < 0.5 ? -1 : 1) * (1.55 + rnd() * 0.9), 0.9 + rnd() * 1.1);
    if (i % 11 === 4) add(i, "island", (rnd() < 0.5 ? -1 : 1) * (3.4 + rnd() * 2.2), 1.6 + rnd() * 1.4);
    if (i % 7 === 3) add(i, "flag", (rnd() < 0.5 ? -1 : 1) * 1.22, 0.85);
    // Chevron boards on the outside of real bends.
    if (Math.abs(segs[i].curve) > 2.4 && i % 6 === 0)
      add(i, "chevron", (segs[i].curve > 0 ? -1 : 1) * 1.3, 1);
  }
  // Grandstands + start gantry at the harbour line.
  for (const i of [2, 10, 18, N - 14, N - 6]) { add(i, "stand", -2.1, 1.25); add(i + 4, "stand", 2.1, 1.25); }
  add(0, "gantry", 0, 1);
  // Zone gates: a banner arch as each new world begins.
  let prevZone = segs[N - 1].zone;
  const marks = {};
  for (let i = 0; i < N; i++) {
    if (segs[i].zone !== prevZone) {
      add(i, "gate", 0, 1);
      if (marks[segs[i].zone] === undefined) marks[segs[i].zone] = i;
      prevZone = segs[i].zone;
    }
  }
  // Lantern strings across the village road.
  for (let i = 0; i < N; i++)
    if (segs[i].zone === 3 && i % 9 === 0) add(i, "lanternString", 0, 1);
  // The rainbow shortcut: a paved ribbon inside the falls hairpin.
  for (let i = 0; i < N; i++)
    if (segs[i].zone === 2 && segs[i].curve > 4) segs[i].shortcut = true;

  // Item boxes: rows of three, respawning. Boost pads on corner exits.
  for (let i = 30; i < N; i += 46) {
    for (const x of [-0.55, 0, 0.55]) segs[i].boxes.push({ x, timer: 0, seed: rnd() });
    segs[i + 1].boxes = segs[i].boxes;
  }
  for (let i = 12; i < N; i++) {
    const c = Math.abs(segs[i].curve), ahead = Math.abs(segs[(i + 8) % N].curve);
    if (c > 2.2 && ahead < c - 1.2 && i % 4 === 0) segs[i].pads.push({ x: segs[i].curve > 0 ? 0.45 : -0.45 });
  }

  // Minimap outline: integrate heading from curve, then normalise.
  const pts = [];
  let hx = 0, hy = 0, heading = -Math.PI / 2;
  const totalCurve = segs.reduce((a, sg) => a + sg.curve, 0);
  for (let i = 0; i < N; i++) {
    pts.push([hx, hy]);
    heading += segs[i].curve * (Math.PI * 2 / totalCurve);
    hx += Math.cos(heading); hy += Math.sin(heading);
  }
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const [px, py] of pts) {
    minX = Math.min(minX, px); maxX = Math.max(maxX, px);
    minY = Math.min(minY, py); maxY = Math.max(maxY, py);
  }
  const mapPts = pts.map(([px, py]) => [
    (px - minX) / (maxX - minX), (py - minY) / (maxY - minY)]);

  return { segs, N, length: N * SKY.SEG_LEN, marks, mapPts };
};
