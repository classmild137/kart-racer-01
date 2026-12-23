// Skyfall Isles GP — renderer.
//
// Classic segmented pseudo-3D: project a window of road segments from
// the camera, paint them near-to-far with hill clipping, then paint
// scenery, items and karts far-to-near into the same frame. Above the
// horizon: a zone-blended sky with sun, rainbow or aurora, parallax
// floating isles and a sea of clouds the track floats over. Speed is
// sold with a widening field of view under boost, slipstream streaks,
// drift sparks and a soft vignette — all cheap canvas work.
"use strict";
window.SKY = window.SKY || {};

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mixHex(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",")})`;
}

function poly2(c, x1, y1, x2, y2, x3, y3, x4, y4) {
  c.beginPath();
  c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.lineTo(x4, y4);
  c.closePath(); c.fill();
}

// Distant floating isles + balloons, two parallax layers.
const SKYLINE = (() => {
  const rnd = SKY.rng(777);
  const items = [];
  for (let i = 0; i < 26; i++)
    items.push({ x: rnd(), y: 0.05 + rnd() * 0.26, s: 0.5 + rnd() * 1.1,
                 layer: i % 2, balloon: rnd() < 0.3, seed: rnd() });
  return items;
})();

SKY.render = function (c, w, h, G) {
  const track = G.track, p = G.player;
  const baseSeg = SKY.segAt(track, p.progress);
  const zone = SKY.ZONES[baseSeg.zone];
  const zone2 = SKY.ZONES[baseSeg.nextZone];
  const blend = baseSeg.blend;
  const horizon = h * 0.46;

  // ------------------------------------------------------------ sky
  const sky = c.createLinearGradient(0, 0, 0, horizon * 1.25);
  for (let i = 0; i < 4; i++)
    sky.addColorStop(i / 3, mixHex(zone.sky[i], zone2.sky[i], blend));
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);

  const dark = baseSeg.zone === 4 || baseSeg.zone === 1;
  if (dark) { // stars
    c.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 90; i++) {
      const sx = ((SKY.hash(i * 3.1) - G.skyOff * 0.004) % 1 + 1) % 1 * w;
      const sy = SKY.hash(i * 7.7) * horizon * 0.75;
      const r = 0.8 + SKY.hash(i) * 1.6;
      c.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(G.time * 1.4 + i));
      c.fillRect(sx, sy, r, r);
    }
    c.globalAlpha = 1;
  }
  // Sun / moon with halo.
  const sunX = w * 0.74 - (G.skyOff * 14 % (w * 0.3)), sunY = horizon * 0.52;
  const halo = c.createRadialGradient(sunX, sunY, 4, sunX, sunY, h * 0.34);
  halo.addColorStop(0, dark ? "rgba(200,240,255,0.5)" : "rgba(255,220,150,0.75)");
  halo.addColorStop(1, "rgba(255,220,150,0)");
  c.fillStyle = halo;
  c.beginPath(); c.arc(sunX, sunY, h * 0.34, 0, Math.PI * 2); c.fill();
  c.fillStyle = dark ? "#eaf6ff" : "#fff3c4";
  c.beginPath(); c.arc(sunX, sunY, h * (dark ? 0.045 : 0.075), 0, Math.PI * 2); c.fill();
  if (dark) {
    c.fillStyle = mixHex(zone.sky[1], zone2.sky[1], blend);
    c.beginPath(); c.arc(sunX + h * 0.03, sunY - h * 0.018, h * 0.04, 0, Math.PI * 2); c.fill();
  }
  // Rainbow over the falls; aurora ribbons over the summit.
  const rainbowAmt = (baseSeg.zone === 2 ? 1 - blend : 0) +
                     (baseSeg.nextZone === 2 ? blend : 0);
  if (rainbowAmt > 0.02) {
    c.save(); c.globalAlpha = 0.55 * rainbowAmt; c.lineWidth = h * 0.022;
    const cols = ["#ff5d5d", "#ff9e4d", "#ffd23f", "#5fd35f", "#37b6e0", "#8b5cf6"];
    cols.forEach((col, i) => {
      c.strokeStyle = col;
      c.beginPath();
      c.arc(w * 0.5, horizon * 1.28, h * (0.62 - i * 0.024), Math.PI * 1.08, Math.PI * 1.92);
      c.stroke();
    });
    c.restore();
  }
  const auroraAmt = (baseSeg.zone === 4 ? 1 - blend : 0) +
                    (baseSeg.nextZone === 4 ? blend : 0);
  if (auroraAmt > 0.02) {
    c.save();
    for (let band = 0; band < 3; band++) {
      const g = c.createLinearGradient(0, h * 0.02, 0, h * 0.34);
      const col = ["rgba(80,255,180,", "rgba(90,200,255,", "rgba(200,120,255,"][band];
      g.addColorStop(0, col + "0)");
      g.addColorStop(0.55, col + (0.34 * auroraAmt) + ")");
      g.addColorStop(1, col + "0)");
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(-40, h * (0.16 + band * 0.05));
      for (let x = -40; x <= w + 40; x += 40) {
        const y = h * (0.16 + band * 0.05) +
          Math.sin(x / w * 5.2 + G.time * 0.55 + band * 1.7) * h * 0.045;
        c.lineTo(x, y);
      }
      for (let x = w + 40; x >= -40; x -= 40) {
        const y = h * (0.3 + band * 0.05) +
          Math.sin(x / w * 5.2 + G.time * 0.55 + band * 1.7 + 0.7) * h * 0.05;
        c.lineTo(x, y);
      }
      c.closePath(); c.fill();
    }
    c.restore();
  }
  // Parallax isles and balloons.
  for (const layer of [0, 1]) {
    for (const it of SKYLINE) {
      if (it.layer !== layer) continue;
      const speed = layer === 0 ? 0.012 : 0.03;
      const sx = (((it.x - G.skyOff * speed) % 1.25) + 1.25) % 1.25 * w - w * 0.12;
      const sy = it.y * h + Math.sin(G.time * 0.5 + it.seed * 8) * 5;
      const s = it.s * h * (layer === 0 ? 0.05 : 0.082);
      c.save();
      c.globalAlpha = layer === 0 ? 0.42 : 0.68;
      SKY.drawSprite(c, it.balloon ? "balloon" : "island", sx, sy + s * 0.5, s, it.seed, G.time, baseSeg.zone);
      c.restore();
    }
  }
  // Cloud sea at the horizon.
  for (let i = 0; i < 16; i++) {
    const cx = (((i / 16 - G.skyOff * 0.02) % 1.1) + 1.1) % 1.1 * w - w * 0.05;
    const cy = horizon + h * 0.015 + SKY.hash(i * 5.3) * h * 0.03;
    c.fillStyle = `rgba(255,255,255,${0.5 + SKY.hash(i) * 0.4})`;
    c.beginPath();
    c.ellipse(cx, cy, w * (0.07 + SKY.hash(i * 2) * 0.06), h * 0.028, 0, 0, Math.PI * 2);
    c.fill();
  }

  // ------------------------------------------------------------ road
  const boostKick = p.boostT > 0 || p.starT > 0 ? 1 : 0;
  G.fovKick = SKY.lerp(G.fovKick || 0, boostKick, 0.06);
  const camDepth = 0.84 - 0.13 * G.fovKick;      // wider under boost
  const playerZ = SKY.CAM_H * camDepth;
  const camProgress = p.progress - playerZ;
  const baseIdx = Math.floor(camProgress / SKY.SEG_LEN);
  const basePct = (camProgress - baseIdx * SKY.SEG_LEN) / SKY.SEG_LEN;
  const playerSeg = SKY.segAt(track, p.progress);
  const playerPct = (p.progress % SKY.SEG_LEN) / SKY.SEG_LEN;
  const playerY = SKY.lerp(playerSeg.y1, playerSeg.y2, playerPct);
  const shakeX = G.shake > 0 ? (Math.random() - 0.5) * G.shake * 22 : 0;
  const shakeY = G.shake > 0 ? (Math.random() - 0.5) * G.shake * 16 : 0;

  let x = 0, dx = -(baseSeg.curve * basePct);
  let maxY = h;
  const drawables = [];

  for (let n = 0; n < SKY.DRAW_DIST; n++) {
    const idx = ((baseIdx + n) % track.N + track.N) % track.N;
    const seg = track.segs[idx];
    const camX = p.x * SKY.ROAD_W - x;
    const camY = playerY + SKY.CAM_H;
    // Effective world z for this window slot, so laps and the grid
    // behind the start line project correctly across the wrap.
    const effZ = (baseIdx + n) * SKY.SEG_LEN;
    project(seg.p1, camX, camY, camProgress, w, h, camDepth, effZ);
    project(seg.p2, camX - dx, camY, camProgress, w, h, camDepth, effZ + SKY.SEG_LEN);
    x += dx; dx += seg.curve;

    seg.clip = maxY;
    if (seg.p1.camera.z <= camDepth || seg.p2.screen.y >= seg.p1.screen.y ||
        seg.p2.screen.y >= maxY) {
      seg.hidden = true;
      continue;
    }
    seg.hidden = false;
    const zc = SKY.ZONES[seg.zone];
    const alt = (idx >> 1) % 2;
    // Ground: island grass/snow with speckle texture, then a soft
    // cloud-white fringe where the island edge falls away.
    c.fillStyle = zc.ground[alt];
    c.fillRect(0, seg.p2.screen.y, w, seg.p1.screen.y - seg.p2.screen.y);
    if (seg.p1.screen.w > 26) {
      c.fillStyle = "rgba(255,255,255,0.16)";
      for (let i = 0; i < 5; i++) {
        const fx = SKY.hash(idx * 13.7 + i * 7.1) * w;
        const fy = seg.p2.screen.y + SKY.hash(idx * 3.3 + i) * (seg.p1.screen.y - seg.p2.screen.y);
        const fr = Math.max(1.2, seg.p1.screen.w * 0.012);
        c.beginPath(); c.ellipse(fx, fy, fr * 2.2, fr, 0, 0, Math.PI * 2); c.fill();
      }
    }
    const r1 = seg.p1.screen.w * 1.14, r2 = seg.p2.screen.w * 1.14;
    if (alt === 0 && seg.p1.screen.w > 30) {
      c.fillStyle = "rgba(255,255,255,0.26)";
      for (const sd of [-1, 1]) {
        const ex = seg.p1.screen.x + sd * r1 * (1.35 + SKY.hash(idx * 1.7 + sd) * 0.5);
        c.beginPath();
        c.ellipse(ex, seg.p1.screen.y, seg.p1.screen.w * 0.22,
                  Math.max(2, seg.p1.screen.w * 0.07), 0, 0, Math.PI * 2);
        c.fill();
      }
    }
    // Rumble strips.
    c.fillStyle = zc.rumble[alt];
    poly2(c, seg.p1.screen.x - r1, seg.p1.screen.y, seg.p1.screen.x + r1, seg.p1.screen.y,
             seg.p2.screen.x + r2, seg.p2.screen.y, seg.p2.screen.x - r2, seg.p2.screen.y);
    // Rainbow shortcut ribbon inside the hairpin.
    if (seg.shortcut) {
      const hue = (idx * 14 + G.time * 60) % 360;
      c.fillStyle = `hsl(${hue},85%,62%)`;
      poly2(c, seg.p1.screen.x + seg.p1.screen.w * 0.5, seg.p1.screen.y,
               seg.p1.screen.x + seg.p1.screen.w * 1.32, seg.p1.screen.y,
               seg.p2.screen.x + seg.p2.screen.w * 1.32, seg.p2.screen.y,
               seg.p2.screen.x + seg.p2.screen.w * 0.5, seg.p2.screen.y);
    }
    // Asphalt.
    c.fillStyle = zc.road[alt];
    poly2(c, seg.p1.screen.x - seg.p1.screen.w, seg.p1.screen.y,
             seg.p1.screen.x + seg.p1.screen.w, seg.p1.screen.y,
             seg.p2.screen.x + seg.p2.screen.w, seg.p2.screen.y,
             seg.p2.screen.x - seg.p2.screen.w, seg.p2.screen.y);
    // Glowing edge lines.
    c.fillStyle = zc.accent;
    for (const s of [-1, 1]) {
      const e1 = seg.p1.screen.w * 0.035, e2 = seg.p2.screen.w * 0.035;
      poly2(c, seg.p1.screen.x + s * seg.p1.screen.w - e1, seg.p1.screen.y,
               seg.p1.screen.x + s * seg.p1.screen.w + e1, seg.p1.screen.y,
               seg.p2.screen.x + s * seg.p2.screen.w + e2, seg.p2.screen.y,
               seg.p2.screen.x + s * seg.p2.screen.w - e2, seg.p2.screen.y);
    }
    // Start/finish checkerboard.
    if (idx < 2) {
      for (let i = 0; i < 10; i++) {
        c.fillStyle = (i + idx) % 2 ? "#14141f" : "#ffffff";
        const fx1 = seg.p1.screen.x + seg.p1.screen.w * (i / 5 - 1);
        const fx2 = seg.p1.screen.x + seg.p1.screen.w * ((i + 1) / 5 - 1);
        const gx1 = seg.p2.screen.x + seg.p2.screen.w * (i / 5 - 1);
        const gx2 = seg.p2.screen.x + seg.p2.screen.w * ((i + 1) / 5 - 1);
        poly2(c, fx1, seg.p1.screen.y, fx2, seg.p1.screen.y,
                 gx2, seg.p2.screen.y, gx1, seg.p2.screen.y);
      }
    }
    // Lane dashes.
    if (alt === 0) {
      c.fillStyle = "rgba(255,255,255,0.75)";
      for (const lx of [-0.36, 0.36]) {
        const d1 = seg.p1.screen.w * 0.016, d2 = seg.p2.screen.w * 0.016;
        poly2(c, seg.p1.screen.x + lx * seg.p1.screen.w - d1, seg.p1.screen.y,
                 seg.p1.screen.x + lx * seg.p1.screen.w + d1, seg.p1.screen.y,
                 seg.p2.screen.x + lx * seg.p2.screen.w + d2, seg.p2.screen.y,
                 seg.p2.screen.x + lx * seg.p2.screen.w - d2, seg.p2.screen.y);
      }
    }
    // Boost pads: pulsing teal chevrons.
    for (const pad of seg.pads) {
      const pulse = 0.65 + 0.35 * Math.sin(G.time * 7 + idx);
      c.fillStyle = `rgba(55,224,212,${pulse})`;
      const cx1 = seg.p1.screen.x + pad.x * seg.p1.screen.w;
      const cx2 = seg.p2.screen.x + pad.x * seg.p2.screen.w;
      const pw1 = seg.p1.screen.w * 0.34, pw2 = seg.p2.screen.w * 0.34;
      poly2(c, cx1 - pw1, seg.p1.screen.y, cx1 + pw1, seg.p1.screen.y,
               cx2 + pw2, seg.p2.screen.y, cx2 - pw2, seg.p2.screen.y);
      c.fillStyle = "rgba(255,255,255,0.9)";
      poly2(c, cx1 - pw1 * 0.55, seg.p1.screen.y, cx1, seg.p1.screen.y - (seg.p1.screen.y - seg.p2.screen.y) * 0.7,
               cx1 + pw1 * 0.55, seg.p1.screen.y, cx1, seg.p1.screen.y - (seg.p1.screen.y - seg.p2.screen.y) * 0.35);
    }
    // Fog toward the horizon.
    const fogAmt = Math.pow(n / SKY.DRAW_DIST, 2.1) * 0.82;
    if (fogAmt > 0.02) {
      c.fillStyle = zc.fog + fogAmt.toFixed(3) + ")";
      c.fillRect(0, seg.p2.screen.y, w, seg.p1.screen.y - seg.p2.screen.y);
    }
    maxY = seg.p1.screen.y;
    drawables.push({ seg, idx, n });
  }

  // --------------------------------------------- sprites/karts far→near
  const place = (progress, lateral) => {
    // Screen position for anything at a world progress + lateral offset,
    // via the segment it sits in. Returns null when behind/too far.
    const rel = progress - p.progress;
    if (rel < -1400 || rel > SKY.DRAW_DIST * SKY.SEG_LEN) return null;
    const segIdx = Math.floor(progress / SKY.SEG_LEN);
    const seg = track.segs[((segIdx % track.N) + track.N) % track.N];
    if (seg.hidden) return null;
    const pct = (progress - segIdx * SKY.SEG_LEN) / SKY.SEG_LEN;
    const sx = SKY.lerp(seg.p1.screen.x, seg.p2.screen.x, pct) +
               lateral * SKY.lerp(seg.p1.screen.w, seg.p2.screen.w, pct);
    const sy = SKY.lerp(seg.p1.screen.y, seg.p2.screen.y, pct);
    const scale = SKY.lerp(seg.p1.screen.scale, seg.p2.screen.scale, pct);
    return { x: sx, y: sy, scale, clip: seg.clip, seg };
  };
  G._place = place;

  for (let di = drawables.length - 1; di >= 0; di--) {
    const { seg, idx } = drawables[di];
    const roadHalf = seg.p1.screen.w;
    c.save();
    c.beginPath(); c.rect(0, 0, w, seg.clip); c.clip();
    // Roadside sprites.
    for (const sp of seg.sprites) {
      const sx = seg.p1.screen.x + sp.offset * roadHalf;
      if (sp.type === "gantry" || sp.type === "gate" || sp.type === "lanternString") {
        const label = sp.type === "gantry" ? "★ SKYFALL ISLES GP ★"
          : SKY.ZONES[seg.zone].name.toUpperCase();
        SKY.drawArch(c, sp.type, seg.p1.screen.x, seg.p1.screen.y, roadHalf,
                     sp.seed, G.time, seg.zone, label);
      } else {
        const typeScale = { balloon: 0.5, island: 0.62, stand: 0.78, cloud: 0.55,
          chevron: 0.68, waterfall: 1.05, house: 0.9 }[sp.type] || 1;
        const size = seg.p1.screen.scale * 980 * sp.scale * typeScale * (w / 2);
        SKY.drawSprite(c, sp.type, sx, seg.p1.screen.y, size, sp.seed, G.time, seg.zone);
      }
    }
    // Item boxes (only on their home segment to avoid doubles).
    if (seg.boxes.length && idx % 46 === 30 % 46 || (seg.boxes.length && seg.boxes[0].home === idx)) {
      for (const box of seg.boxes) {
        if (box.timer > 0) continue;
        const bx = seg.p1.screen.x + box.x * roadHalf;
        SKY.drawItemBox(c, bx, seg.p1.screen.y, Math.min(96, roadHalf * 0.27), box.seed, G.time);
      }
    }
    c.restore();
  }

  // Bananas, rockets, particles, rival karts — sorted far to near.
  const ents = [];
  for (const b of G.bananas) ents.push({ p: b.progress, kind: "banana", o: b });
  for (const r of G.rockets) ents.push({ p: r.progress, kind: "rocket", o: r });
  for (const k of G.karts) if (!k.isPlayer) ents.push({ p: k.progress, kind: "kart", o: k });
  for (const pt of G.particles) ents.push({ p: pt.progress, kind: "particle", o: pt });
  ents.sort((a, b) => b.p - a.p);
  for (const e of ents) {
    const o = e.o;
    const pos = place(e.p, o.x);
    if (!pos) continue;
    c.save();
    c.beginPath(); c.rect(0, 0, w, pos.clip); c.clip();
    if (e.kind === "kart") {
      const kw = pos.scale * 920 * (w / 2) * 0.92;
      if (kw > 7) {
        const spin = o.spinT > 0 ? Math.sin(G.time * 22) * 0.5 : 0;
        SKY.drawKart(c, pos.x, pos.y, kw, o, {
          time: G.time, steer: o.steerVis, name: true,
          tilt: spin + (o.driftDir ? -o.driftDir * 0.16 : o.steerVis * 0.05),
          flame: o.boostT > 0 ? 1 : 0,
          shield: o.shieldT > 0, star: o.starT > 0,
        });
      }
    } else if (e.kind === "banana") {
      SKY.drawBanana(c, pos.x, pos.y, pos.scale * 620 * (w / 2), G.time);
    } else if (e.kind === "rocket") {
      SKY.drawRocket(c, pos.x, pos.y, pos.scale * 540 * (w / 2), G.time);
    } else {
      const r = Math.max(1.4, pos.scale * o.size * (w / 2) * 0.5);
      c.globalAlpha = Math.min(1, o.life * 2.2);
      c.fillStyle = o.color;
      c.beginPath();
      c.arc(pos.x, pos.y - o.y * pos.scale * (h / 2), r, 0, Math.PI * 2);
      c.fill();
      c.globalAlpha = 1;
    }
    c.restore();
  }

  // ------------------------------------------------------------ player
  const speedRatio = Math.abs(p.speed) / 7000;
  const bounce = Math.sin(G.time * 21) * speedRatio * 3.2 +
                 (p.offroad && p.speed > 1200 ? Math.sin(G.time * 47) * 4 : 0);
  const kartW = w * 0.265;
  const kartX = w / 2 + p.steerVis * w * 0.012 + shakeX;
  const kartY = h * 0.962 + bounce + shakeY;
  const spin = p.spinT > 0 ? Math.sin(G.time * 22) * 0.55 : 0;
  SKY.drawKart(c, kartX, kartY, kartW, p, {
    time: G.time, steer: p.steerVis,
    tilt: spin + (p.driftDir ? -p.driftDir * 0.17 : p.steerVis * 0.055),
    flame: p.boostT > 0 ? 1 : p.draft > 0.4 ? 0.35 : 0,
    shield: p.shieldT > 0, star: p.starT > 0,
    brake: G.humanInput && G.humanInput.brake > 0,
  });

  // Drift sparks streaming off the player's rear tyres (screen space,
  // so they read even though the tyres are beside the camera).
  if (p.driftDir !== 0 && G.state === "race") {
    const col = p.driftCharge > 1.5 ? "#ffd23f"
      : p.driftCharge > 0.8 ? "#ff6ec7" : "#5cc8ff";
    c.save();
    for (let i = 0; i < 34; i++) {
      const ph = (G.time * 2.6 + SKY.hash(i * 7.3)) % 1;
      const side = i % 2 ? 1 : -1;
      const sx = kartX + side * kartW * 0.38 - p.driftDir * ph * kartW * 0.55 +
                 (SKY.hash(i * 3.1) - 0.5) * 26;
      const sy = kartY - kartW * 0.04 + ph * kartW * 0.16 -
                 Math.sin(ph * Math.PI) * kartW * 0.13;
      c.globalAlpha = 1 - ph;
      c.fillStyle = i % 4 ? col : "#ffffff";
      c.beginPath();
      c.arc(sx, sy, 2 + (1 - ph) * 4.2, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }
  // Slipstream / boost speed streaks.
  const streakAmt = Math.max(p.draft, G.fovKick * 0.8, speedRatio > 1.12 ? 0.7 : 0);
  if (streakAmt > 0.08 && G.state === "race") {
    c.save();
    c.strokeStyle = `rgba(210,245,255,${0.5 * streakAmt})`;
    c.lineWidth = 2.4; c.lineCap = "round";
    for (let i = 0; i < 26; i++) {
      const a = SKY.hash(i * 9.4 + Math.floor(G.time * 9)) * Math.PI * 2;
      const r0 = h * (0.34 + SKY.hash(i * 3.3 + Math.floor(G.time * 9)) * 0.3);
      const len = h * 0.07 * streakAmt + 14;
      const cx0 = w / 2 + Math.cos(a) * r0 * 1.5, cy0 = h * 0.55 + Math.sin(a) * r0;
      c.beginPath();
      c.moveTo(cx0, cy0);
      c.lineTo(cx0 + Math.cos(a) * len * 1.5, cy0 + Math.sin(a) * len);
      c.stroke();
    }
    c.restore();
  }
  // Confetti (finish).
  for (const cf of G.confetti) {
    c.save();
    c.translate(cf.x * w, cf.y * h);
    c.rotate(cf.rot);
    c.fillStyle = cf.color;
    c.fillRect(-cf.size / 2, -cf.size / 4, cf.size, cf.size / 2);
    c.restore();
  }
  // Vignette.
  const vg = c.createRadialGradient(w / 2, h * 0.55, h * 0.42, w / 2, h * 0.55, h * 0.95);
  vg.addColorStop(0, "rgba(10,4,36,0)");
  vg.addColorStop(1, "rgba(10,4,36,0.34)");
  c.fillStyle = vg;
  c.fillRect(0, 0, w, h);
};

function project(p, camX, camY, camZ, w, h, camDepth, effZ) {
  p.camera = p.camera || {};
  p.camera.x = (p.world.x || 0) - camX;
  p.camera.y = (p.world.y || 0) - camY;
  p.camera.z = effZ - camZ;
  p.screen.scale = camDepth / Math.max(1, p.camera.z);
  p.screen.x = Math.round(w / 2 + p.screen.scale * p.camera.x * w / 2);
  p.screen.y = Math.round(h / 2 - p.screen.scale * p.camera.y * h / 2);
  p.screen.w = Math.round(p.screen.scale * SKY.ROAD_W * w / 2);
}

// Minimap: track outline + live dots, player ringed in gold.
SKY.drawMinimap = function (c, w, h, G) {
  c.clearRect(0, 0, w, h);
  const pad = 12;
  const X = (u) => pad + u * (w - pad * 2);
  const Y = (u) => pad + u * (h - pad * 2);
  c.lineJoin = "round"; c.lineCap = "round";
  c.strokeStyle = "rgba(10,6,40,0.85)"; c.lineWidth = 9;
  c.beginPath();
  G.track.mapPts.forEach(([u, v], i) => i ? c.lineTo(X(u), Y(v)) : c.moveTo(X(u), Y(v)));
  c.closePath(); c.stroke();
  c.strokeStyle = "#e8ecf4"; c.lineWidth = 4.5; c.stroke();
  for (const k of G.karts) {
    const idx = ((Math.floor(k.progress / SKY.SEG_LEN) % G.track.N) + G.track.N) % G.track.N;
    const [u, v] = G.track.mapPts[idx];
    c.fillStyle = k.color;
    c.beginPath(); c.arc(X(u), Y(v), k.isPlayer ? 5.5 : 4, 0, Math.PI * 2); c.fill();
    if (k.isPlayer) {
      c.strokeStyle = "#ffd23f"; c.lineWidth = 2.2; c.stroke();
    }
  }
};
