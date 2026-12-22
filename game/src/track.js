// track.js — Sunset Cay circuit: segment road builder, scenery placement,
// item-box rows, boost pads and the tide-causeway shortcut strip.
'use strict';
window.KART = window.KART || {};

const SEG_LEN = 200;          // world units per road segment
const RUMBLE = 3;             // segments per rumble-strip band
const ROAD_W = 2100;          // half width of the asphalt
const LAPS = 3;

function lastY(segs) { return segs.length === 0 ? 0 : segs[segs.length - 1].p2.world.y; }

function addSegment(segs, curve, y) {
  const n = segs.length;
  segs.push({
    index: n,
    curve: curve,
    p1: { world: { y: lastY(segs), z: n * SEG_LEN }, camera: {}, screen: {} },
    p2: { world: { y: y, z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
    sprites: [],
    cars: [],
    itemRow: null,      // [{offset, taken, respawnAt}] when this segment holds item boxes
    boostPad: 0,        // -1 / +1 side, 0 = none
    causeway: 0,        // shortcut strip side (-1 left, +1 right), 0 = none
    startLine: false,
    fog: 0,
    clip: 0,
    looped: false,
    band: Math.floor(n / RUMBLE) % 2
  });
}

function easeInOut(a, b, t) { return a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5); }
function easeIn(a, b, t) { return a + (b - a) * t * t; }

function addRoad(segs, enter, hold, leave, curve, dy) {
  const startY = lastY(segs);
  const endY = startY + dy * SEG_LEN;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++)
    addSegment(segs, easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
  for (let n = 0; n < hold; n++)
    addSegment(segs, curve, easeInOut(startY, endY, (enter + n) / total));
  for (let n = 0; n < leave; n++)
    addSegment(segs, easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
}

function addSprite(segs, n, kind, offset, scale) {
  const seg = segs[((n % segs.length) + segs.length) % segs.length];
  seg.sprites.push({ kind: kind, offset: offset, scale: scale || 1 });
}

// Deterministic scenery scatter so every load (and screenshot) matches.
function mulberry(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function buildTrack() {
  const segs = [];
  // The lap: start straight past the grandstand, palm esses, a climb to the
  // lighthouse, the long sea sweeper, hairpin, causeway cut, harbour chicane.
  addRoad(segs, 25, 25, 25, 0, 0);        // start / finish straight
  addRoad(segs, 30, 30, 30, 2, 6);        // gentle right, rising
  addRoad(segs, 25, 25, 25, -3, 4);       // palm esses left
  addRoad(segs, 25, 25, 25, 3, -2);       // esses right
  addRoad(segs, 35, 35, 35, 0, 14);       // lighthouse climb
  addRoad(segs, 30, 30, 30, -4, 2);       // crest sweeper left
  addRoad(segs, 40, 40, 40, -2, -16);     // long sea sweeper, descending
  addRoad(segs, 20, 20, 20, 5, 0);        // hairpin right (causeway inside)
  addRoad(segs, 25, 25, 25, 1, 3);        // beach run
  addRoad(segs, 20, 20, 20, -5, 0);       // harbour chicane left
  addRoad(segs, 20, 20, 20, 4, -3);       // chicane right
  addRoad(segs, 30, 30, 30, -1, -8);      // downhill to the line
  addRoad(segs, 20, 20, 20, 0, 0);        // home straight

  const N = segs.length;
  const rnd = mulberry(20261223);

  // Start line + grid paint zone.
  for (let n = 0; n < 4; n++) segs[n].startLine = true;

  // Item-box rows: three boxes across the road, respawning.
  const itemRowsAt = [70, 210, 360, 560, 720, 900];
  for (const at of itemRowsAt) {
    if (at >= N) continue;
    segs[at].itemRow = [-0.55, 0, 0.55].map(function (off) {
      return { offset: off, taken: false, respawnAt: 0 };
    });
  }

  // Boost pads on corner exits, alternating sides.
  const padsAt = [[150, -0.45], [300, 0.45], [500, -0.45], [700, 0.45], [860, -0.45], [985, 0.4]];
  for (const pair of padsAt) if (pair[0] < N) segs[pair[0]].boostPad = pair[1];

  // Tide causeway: paved shortcut strip inside the hairpin (right side).
  // Riding it skips the sand slowdown and the worst of the centrifugal push.
  for (let n = 638; n < 688 && n < N; n++) segs[n].causeway = 1;

  // --- Scenery -------------------------------------------------------------
  // Start/finish: gantry, grandstands, bunting poles, crowd.
  addSprite(segs, 2, 'gantry', 0, 1);
  for (let n = 6; n < 66; n += 12) {
    addSprite(segs, n, 'grandstand', -2.6, 1);
    addSprite(segs, n + 6, 'grandstand', 2.6, 1);
  }
  for (let n = 0; n < 80; n += 8) {
    addSprite(segs, n, 'bunting', -1.7, 1);
    addSprite(segs, n + 4, 'bunting', 1.7, 1);
  }
  // Billboards around the lap.
  const boards = [[110, -2.4, 'boardSunset'], [260, 2.4, 'boardTurbo'], [400, -2.4, 'boardDrift'],
    [600, 2.4, 'boardSunset'], [790, -2.4, 'boardTurbo'], [940, 2.4, 'boardDrift']];
  for (const b of boards) if (b[0] < N) addSprite(segs, b[0], b[2], b[1], 1);
  // Lighthouse on the crest, sailboats off the sea sweeper, balloons.
  addSprite(segs, 405, 'lighthouse', -3.4, 1);
  for (let n = 520; n < 625; n += 22) addSprite(segs, n, 'sailboat', -4.5 - rnd() * 2, 1);
  addSprite(segs, 180, 'balloon', -5, 1);
  addSprite(segs, 560, 'balloon', 5, 1);
  addSprite(segs, 880, 'balloon', -5.5, 1);
  // Causeway flags marking the shortcut.
  for (let n = 640; n < 688; n += 6) addSprite(segs, n, 'flag', 2.05, 1);
  // Palms, bushes, rocks, umbrellas, tire stacks everywhere else.
  const kinds = ['palm', 'palm', 'palm', 'bush', 'rock', 'umbrella', 'tires', 'palm'];
  for (let n = 84; n < N; n += 3) {
    if (rnd() < 0.62) {
      const side = rnd() < 0.5 ? -1 : 1;
      const kind = kinds[Math.floor(rnd() * kinds.length)];
      addSprite(segs, n, kind, side * (1.9 + rnd() * 2.6), 0.85 + rnd() * 0.5);
    }
    if (rnd() < 0.3) {
      const side = rnd() < 0.5 ? -1 : 1;
      addSprite(segs, n + 1, 'palm', side * (3.4 + rnd() * 3), 1.1 + rnd() * 0.6);
    }
  }
  return segs;
}

// 2D outline of the circuit for the minimap: a closed Catmull-Rom loop
// through hand-placed control points (start straight at the bottom, palm
// esses, lighthouse climb, sea sweeper, hairpin, chicane), one point per
// road segment so kart dots track their true lap position.
function trackOutline(segs) {
  const ctrl = [
    [16, 56], [36, 61], [57, 59], [73, 51], [84, 39], [79, 25], [65, 15],
    [50, 20], [38, 11], [24, 15], [13, 27], [19, 41], [10, 50]
  ];
  const pts = [];
  const M = ctrl.length;
  for (let i = 0; i < segs.length; i++) {
    const t = (i / segs.length) * M;
    const j = Math.floor(t) % M, f = t - Math.floor(t);
    const p0 = ctrl[(j + M - 1) % M], p1 = ctrl[j];
    const p2 = ctrl[(j + 1) % M], p3 = ctrl[(j + 2) % M];
    function cr(a, b, c, d) {
      return 0.5 * ((2 * b) + (-a + c) * f +
        (2 * a - 5 * b + 4 * c - d) * f * f +
        (-a + 3 * b - 3 * c + d) * f * f * f);
    }
    pts.push({ x: cr(p0[0], p1[0], p2[0], p3[0]), y: cr(p0[1], p1[1], p2[1], p3[1]) });
  }
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const p of pts) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  return { pts: pts, minX: minX, maxX: maxX, minY: minY, maxY: maxY };
}

window.KART.track = {
  SEG_LEN: SEG_LEN, RUMBLE: RUMBLE, ROAD_W: ROAD_W, LAPS: LAPS,
  buildTrack: buildTrack, trackOutline: trackOutline, mulberry: mulberry
};
