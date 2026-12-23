// Skyfall Isles GP — all artwork, painted in code.
//
// Every kart, driver and roadside object is drawn with canvas paths at
// whatever size the projection asks for, so the game ships zero image
// assets. Karts get a gradient body, fat treaded tyres, a spoiler, a
// scarf that streams in the wind, exhaust flames under boost and a driver
// with a personal accessory (cat ears, crown, mohawk, antenna, bow,
// horns, halo, flower, cap) so the ten racers read as characters, not
// coloured boxes.
"use strict";
window.SKY = window.SKY || {};

function rr(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); }
function ell(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); }
function poly(c, pts) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) * f), g = Math.min(255, ((n >> 8) & 255) * f),
        b = Math.min(255, (n & 255) * f);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
SKY.shade = shade;

// ---------------------------------------------------------------- karts
// Drawn centred on (x, y) = ground contact, w = overall width in px.
SKY.drawKart = function (c, x, y, w, kart, opts) {
  opts = opts || {};
  const t = opts.time || 0;
  const col = kart.color, dark = shade(col, 0.62), light = shade(col, 1.35);
  c.save();
  c.translate(x, y);
  if (opts.tilt) c.rotate(opts.tilt);
  const u = w / 100; // unit: kart is 100 wide, ~78 tall

  // Ground shadow.
  c.fillStyle = "rgba(10,6,40,0.35)";
  ell(c, 0, -2 * u, 52 * u, 9 * u); c.fill();

  // Boost flames behind the exhausts (drawn first, licking downward).
  if (opts.flame > 0) {
    for (const s of [-1, 1]) {
      const fl = (11 + 10 * opts.flame) * (0.85 + 0.3 * Math.sin(t * 47 + s * 2));
      const g = c.createLinearGradient(0, -14 * u, 0, (-14 + fl) * u);
      g.addColorStop(0, "rgba(190,250,255,0.95)");
      g.addColorStop(0.35, "rgba(80,200,255,0.9)");
      g.addColorStop(0.7, "rgba(255,150,60,0.85)");
      g.addColorStop(1, "rgba(255,60,90,0)");
      c.fillStyle = g;
      poly(c, [[s * 13 * u - 6.5 * u, -15 * u], [s * 13 * u + 6.5 * u, -15 * u],
               [s * 13 * u, (-14 + fl) * u]]);
      c.fill();
    }
  }

  // Rear tyres: fat, treaded, hubbed.
  for (const s of [-1, 1]) {
    const tx = s * 38 * u, tw = 21 * u, th = 34 * u, ty = -th;
    c.fillStyle = "#191926";
    rr(c, tx - tw / 2, ty, tw, th, 7 * u); c.fill();
    c.fillStyle = "rgba(255,255,255,0.13)";
    for (let i = 0; i < 4; i++) c.fillRect(tx - tw / 2 + 2 * u, ty + (4 + i * 8) * u, tw - 4 * u, 2.6 * u);
    c.fillStyle = "#e8ecf4"; circ(c, tx, -13 * u, 6.4 * u); c.fill();
    c.fillStyle = col; circ(c, tx, -13 * u, 3.6 * u); c.fill();
    // Front tyres peek out ahead, smaller.
    c.fillStyle = "#191926";
    rr(c, s * 34 * u - 7 * u, -30 * u, 14 * u, 20 * u, 5 * u); c.fill();
    c.fillStyle = "#cfd6e4"; circ(c, s * 34 * u, -16 * u, 3.8 * u); c.fill();
  }

  // Side pods + main body shell with a glossy gradient.
  for (const s of [-1, 1]) {
    c.fillStyle = dark;
    rr(c, s * 30 * u - 11 * u, -26 * u, 22 * u, 15 * u, 6 * u); c.fill();
  }
  const body = c.createLinearGradient(0, -46 * u, 0, -8 * u);
  body.addColorStop(0, light); body.addColorStop(0.45, col); body.addColorStop(1, dark);
  c.fillStyle = body;
  poly(c, [[-30 * u, -10 * u], [-34 * u, -30 * u], [-24 * u, -44 * u],
           [24 * u, -44 * u], [34 * u, -30 * u], [30 * u, -10 * u]]);
  c.fill();
  // Racing stripe down the spine.
  c.fillStyle = kart.stripe;
  poly(c, [[-6 * u, -44 * u], [6 * u, -44 * u], [8 * u, -12 * u], [-8 * u, -12 * u]]);
  c.fill();
  // Rear light bar + exhausts.
  c.fillStyle = opts.brake ? "#ff2244" : "#ff5d73";
  rr(c, -24 * u, -19 * u, 48 * u, 4.6 * u, 2.3 * u); c.fill();
  c.fillStyle = "rgba(255,120,150,0.35)";
  rr(c, -24 * u, -21 * u, 48 * u, 8 * u, 4 * u); c.fill();
  for (const s of [-1, 1]) {
    c.fillStyle = "#9aa4b8"; circ(c, s * 13 * u, -13 * u, 4.4 * u); c.fill();
    c.fillStyle = "#23232f"; circ(c, s * 13 * u, -13 * u, 2.8 * u); c.fill();
  }
  // Number roundel.
  c.fillStyle = "#ffffff"; circ(c, 0, -30 * u, 10.5 * u); c.fill();
  c.lineWidth = 1.6 * u; c.strokeStyle = dark; c.stroke();
  c.fillStyle = "#1d1d2e";
  c.font = `900 ${13 * u}px "Arial Rounded MT Bold",system-ui,sans-serif`;
  c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText(String(kart.number), 0, -29.4 * u);

  // Spoiler on twin struts, endplates, stripe.
  c.fillStyle = dark;
  c.fillRect(-19 * u, -58 * u, 4 * u, 15 * u);
  c.fillRect(15 * u, -58 * u, 4 * u, 15 * u);
  const wing = c.createLinearGradient(0, -66 * u, 0, -56 * u);
  wing.addColorStop(0, light); wing.addColorStop(1, col);
  c.fillStyle = wing;
  rr(c, -42 * u, -66 * u, 84 * u, 9 * u, 4 * u); c.fill();
  c.fillStyle = kart.stripe;
  c.fillRect(-42 * u, -62.5 * u, 84 * u, 2.6 * u);
  c.fillStyle = dark;
  rr(c, -45 * u, -70 * u, 6 * u, 16 * u, 2.5 * u); c.fill();
  rr(c, 39 * u, -70 * u, 6 * u, 16 * u, 2.5 * u); c.fill();

  // Driver: suit, arms to the wheel, streaming scarf.
  const lean = (opts.steer || 0) * 3 * u;
  c.fillStyle = kart.suit;
  poly(c, [[-13 * u, -42 * u], [-11 * u + lean, -60 * u],
           [11 * u + lean, -60 * u], [13 * u, -42 * u]]);
  c.fill();
  c.fillStyle = kart.stripe;
  c.fillRect(-2.4 * u + lean * 0.6, -60 * u, 4.8 * u, 17 * u);
  c.strokeStyle = kart.suit; c.lineWidth = 6.5 * u; c.lineCap = "round";
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(s * 11 * u + lean, -56 * u);
    c.quadraticCurveTo(s * 19 * u, -50 * u, s * 13 * u, -43 * u);
    c.stroke();
    c.fillStyle = "#ffd9b3"; circ(c, s * 13 * u, -43 * u, 3.6 * u); c.fill();
  }
  // Steering wheel.
  c.strokeStyle = "#23232f"; c.lineWidth = 3 * u;
  ell(c, lean * 0.4, -45 * u, 10.5 * u, 5 * u); c.stroke();
  c.lineWidth = 2 * u;
  c.beginPath();
  c.moveTo(lean * 0.4 - 10 * u, -45 * u); c.lineTo(lean * 0.4 + 10 * u, -45 * u);
  c.stroke();
  // Scarf: two fluttering tails behind the neck.
  const flut = Math.sin(t * 13 + kart.number) * 3;
  c.fillStyle = kart.stripe;
  for (const s of [-1, 1]) {
    poly(c, [[s * 4 * u + lean, -60 * u],
             [s * (16 + flut) * u, -50 * u + Math.sin(t * 17 + s) * 3 * u],
             [s * 9 * u, -44 * u],
             [s * 2 * u + lean, -53 * u]]);
    c.fill();
  }
  // Helmet: shell, stripe, visor glint, accessory.
  const hx = lean, hy = -70 * u, hr = 13.5 * u;
  const helm = c.createRadialGradient(hx - 5 * u, hy - 6 * u, 3 * u, hx, hy, hr * 1.25);
  helm.addColorStop(0, shade(kart.helmet, 1.5));
  helm.addColorStop(0.6, kart.helmet);
  helm.addColorStop(1, shade(kart.helmet, 0.65));
  c.fillStyle = helm; circ(c, hx, hy, hr); c.fill();
  c.save();
  circ(c, hx, hy, hr); c.clip();
  c.fillStyle = kart.stripe;
  c.fillRect(hx - 3.4 * u, hy - hr, 6.8 * u, hr * 2);
  c.fillStyle = "rgba(20,24,48,0.88)";           // visor band (seen from behind-side)
  rr(c, hx - hr, hy - 4.5 * u, hr * 2, 6.5 * u, 3 * u); c.fill();
  c.fillStyle = "rgba(160,230,255,0.75)";
  rr(c, hx - hr + 3 * u, hy - 3.6 * u, 9 * u, 2.2 * u, 1.1 * u); c.fill();
  c.restore();
  drawAccessory(c, kart.accessory, hx, hy, hr, u, t, kart.stripe);

  // Shield bubble / star aura.
  if (opts.shield) {
    c.strokeStyle = "rgba(110,230,255,0.9)"; c.lineWidth = 2.4 * u;
    c.fillStyle = "rgba(110,230,255,0.13)";
    ell(c, 0, -38 * u, 54 * u, 44 * u); c.fill(); c.stroke();
    c.strokeStyle = "rgba(255,255,255,0.8)"; c.lineWidth = 1.6 * u;
    c.beginPath(); c.arc(0, -38 * u, 50 * u, Math.PI * 1.15, Math.PI * 1.55); c.stroke();
  }
  if (opts.star) {
    c.strokeStyle = `hsl(${(t * 320) % 360},95%,65%)`; c.lineWidth = 3 * u;
    ell(c, 0, -38 * u, 55 * u, 45 * u); c.stroke();
  }
  c.restore();

  // Name plate for rivals.
  if (opts.name && w > 46) {
    c.save();
    c.font = `900 ${Math.max(11, w * 0.085)}px "Arial Rounded MT Bold",system-ui,sans-serif`;
    const tw = c.measureText(kart.name).width + 16;
    const ny = y - w * 0.86;
    c.fillStyle = "rgba(16,10,44,0.66)";
    rr(c, x - tw / 2, ny - 11, tw, 22, 11); c.fill();
    c.fillStyle = col; circ(c, x - tw / 2 + 12, ny, 4.5); c.fill();
    c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText(kart.name, x + 6, ny + 0.5);
    c.restore();
  }
};

function drawAccessory(c, kind, hx, hy, hr, u, t, accent) {
  c.save();
  if (kind === "ears") {
    c.fillStyle = "#2b2b3d";
    for (const s of [-1, 1]) {
      poly(c, [[hx + s * 11 * u, hy - 8 * u], [hx + s * 15 * u, hy - 22 * u], [hx + s * 3 * u, hy - 13 * u]]);
      c.fill();
      c.fillStyle = "#ff9ec6";
      poly(c, [[hx + s * 10 * u, hy - 10 * u], [hx + s * 12.5 * u, hy - 18 * u], [hx + s * 5.5 * u, hy - 12.5 * u]]);
      c.fill(); c.fillStyle = "#2b2b3d";
    }
  } else if (kind === "crown") {
    c.fillStyle = "#ffd23f";
    poly(c, [[hx - 10 * u, hy - 11 * u], [hx - 10 * u, hy - 20 * u], [hx - 4 * u, hy - 14 * u],
             [hx, hy - 22 * u], [hx + 4 * u, hy - 14 * u], [hx + 10 * u, hy - 20 * u],
             [hx + 10 * u, hy - 11 * u]]);
    c.fill();
    c.fillStyle = "#ff5d73"; circ(c, hx, hy - 14 * u, 2.2 * u); c.fill();
  } else if (kind === "mohawk") {
    c.fillStyle = accent;
    for (let i = 0; i < 5; i++) {
      const a = -0.9 + i * 0.45;
      poly(c, [[hx + Math.sin(a) * hr * 0.8 - 2.4 * u, hy - Math.cos(a) * hr * 0.82],
               [hx + Math.sin(a) * hr * 1.5, hy - Math.cos(a) * hr * 1.5 - 4 * u],
               [hx + Math.sin(a) * hr * 0.8 + 2.4 * u, hy - Math.cos(a) * hr * 0.82]]);
      c.fill();
    }
  } else if (kind === "antenna") {
    c.strokeStyle = "#cfd6e4"; c.lineWidth = 2 * u;
    c.beginPath(); c.moveTo(hx, hy - hr + 2 * u);
    c.quadraticCurveTo(hx + 4 * u, hy - hr - 9 * u, hx + 8 * u, hy - hr - 13 * u); c.stroke();
    const pulse = 0.7 + 0.3 * Math.sin(t * 6);
    c.fillStyle = `rgba(255,210,63,${pulse})`;
    circ(c, hx + 8 * u, hy - hr - 14 * u, 4.2 * u); c.fill();
  } else if (kind === "bow") {
    c.fillStyle = "#ff5d8f";
    for (const s of [-1, 1]) {
      poly(c, [[hx + 7 * u, hy - 12 * u], [hx + (7 + s * 11) * u, hy - 18 * u],
               [hx + (7 + s * 11) * u, hy - 6 * u]]);
      c.fill();
    }
    circ(c, hx + 7 * u, hy - 12 * u, 3.4 * u); c.fill();
  } else if (kind === "horns") {
    c.fillStyle = "#f4ead2";
    for (const s of [-1, 1]) {
      poly(c, [[hx + s * 9 * u, hy - 9 * u], [hx + s * 19 * u, hy - 19 * u],
               [hx + s * 13 * u, hy - 4 * u]]);
      c.fill();
    }
  } else if (kind === "halo") {
    c.strokeStyle = "rgba(255,226,120,0.95)"; c.lineWidth = 3 * u;
    ell(c, hx, hy - hr - 6 * u + Math.sin(t * 3) * 1.5 * u, 11 * u, 3.6 * u); c.stroke();
  } else if (kind === "flower") {
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2;
      c.fillStyle = "#ff9ec6";
      circ(c, hx + 10 * u + Math.cos(a) * 4.4 * u, hy - 11 * u + Math.sin(a) * 4.4 * u, 3.8 * u);
      c.fill();
    }
    c.fillStyle = "#ffd23f"; circ(c, hx + 10 * u, hy - 11 * u, 3 * u); c.fill();
  } else if (kind === "cap") {
    c.fillStyle = accent;
    c.beginPath(); c.arc(hx, hy - 3 * u, hr * 1.02, Math.PI, Math.PI * 2); c.fill();
    rr(c, hx - hr - 5 * u, hy - 5 * u, hr * 2 + 10 * u, 4 * u, 2 * u); c.fill();
  }
  c.restore();
}

// ------------------------------------------------------------- scenery
// Each sprite: drawn with base at (x, y), size s px tall-ish, seed 0..1.
SKY.drawSprite = function (c, type, x, y, s, seed, time, zone) {
  if (s < 3) return;
  const u = s / 100;
  c.save(); c.translate(x, y);
  switch (type) {
    case "pine": {
      c.fillStyle = "#6b4226"; c.fillRect(-3 * u, -22 * u, 6 * u, 22 * u);
      const greens = zone === 4 ? ["#1d6e5e", "#25856f", "#2f9e7e"] : ["#177a4c", "#1d9459", "#27b06a"];
      for (let i = 0; i < 3; i++) {
        c.fillStyle = greens[i];
        const wdt = (46 - i * 11) * u, top = (-98 + i * 26) * u;
        poly(c, [[-wdt / 2, top + 40 * u], [0, top], [wdt / 2, top + 40 * u]]); c.fill();
      }
      if (zone === 4) { c.fillStyle = "rgba(255,255,255,0.85)";
        poly(c, [[-9 * u, -82 * u], [0, -98 * u], [9 * u, -82 * u]]); c.fill(); }
      break;
    }
    case "crystal": {
      const cols = ["#37e0d4", "#8b5cf6", "#ff5d8f", "#5cc8ff"];
      for (let i = 0; i < 4; i++) {
        const bx = (i - 1.5) * 15 * u, hgt = (55 + ((seed * 97 + i * 31) % 45)) * u;
        c.fillStyle = cols[(i + ((seed * 4) | 0)) % 4];
        c.globalAlpha = 0.92;
        poly(c, [[bx - 9 * u, 0], [bx - 4 * u, -hgt * 0.7], [bx, -hgt],
                 [bx + 5 * u, -hgt * 0.62], [bx + 9 * u, 0]]);
        c.fill();
        c.fillStyle = "rgba(255,255,255,0.45)";
        poly(c, [[bx - 4 * u, -hgt * 0.7], [bx, -hgt], [bx + 1 * u, -hgt * 0.4], [bx - 2 * u, 0], [bx - 6 * u, 0]]);
        c.fill();
      }
      c.globalAlpha = 1;
      break;
    }
    case "rock": {
      c.fillStyle = "#4c3a6e";
      poly(c, [[-30 * u, 0], [-22 * u, -34 * u], [-4 * u, -52 * u], [18 * u, -40 * u], [30 * u, 0]]);
      c.fill();
      c.fillStyle = "#5f4a86";
      poly(c, [[-22 * u, -34 * u], [-4 * u, -52 * u], [4 * u, -18 * u], [-12 * u, -6 * u]]);
      c.fill();
      break;
    }
    case "balloon": {
      const bob = Math.sin(time * 0.7 + seed * 9) * 6 * u;
      c.translate(0, (-95 + bob / u) * u);
      const cols = [["#ff5d73", "#ffd23f"], ["#37b6e0", "#ffffff"], ["#8b5cf6", "#ff9ec6"],
                    ["#27b06a", "#ffd23f"]][(seed * 4) | 0];
      c.save();
      c.beginPath(); c.ellipse(0, 0, 34 * u, 40 * u, 0, 0, Math.PI * 2); c.clip();
      for (let i = 0; i < 7; i++) {
        c.fillStyle = cols[i % 2];
        c.fillRect((-34 + i * 9.8) * u, -42 * u, 10 * u, 84 * u);
      }
      c.restore();
      c.strokeStyle = "rgba(30,20,60,0.35)"; c.lineWidth = 1.6 * u;
      c.beginPath(); c.ellipse(0, 0, 34 * u, 40 * u, 0, 0, Math.PI * 2); c.stroke();
      c.fillStyle = "rgba(255,255,255,0.35)";
      ell(c, -13 * u, -16 * u, 9 * u, 16 * u); c.fill();
      c.strokeStyle = "rgba(40,30,60,0.7)"; c.lineWidth = 1.6 * u;
      for (const sx of [-14, 14]) {
        c.beginPath(); c.moveTo(sx * u, 32 * u); c.lineTo(sx * 0.55 * u, 52 * u); c.stroke();
      }
      c.fillStyle = "#8a5a2e"; rr(c, -11 * u, 52 * u, 22 * u, 15 * u, 3 * u); c.fill();
      c.fillStyle = "#6e451f"; c.fillRect(-11 * u, 52 * u, 22 * u, 4 * u);
      break;
    }
    case "island": {
      // A whole floating isle: grassy top, rocky underside, a tree, falls.
      c.fillStyle = "#7a5a8e";
      poly(c, [[-55 * u, -30 * u], [55 * u, -30 * u], [26 * u, 6 * u], [0, 44 * u], [-28 * u, 4 * u]]);
      c.fill();
      c.fillStyle = "#9370ad";
      poly(c, [[-55 * u, -30 * u], [0, -30 * u], [0, 44 * u], [-28 * u, 4 * u]]);
      c.fill();
      c.fillStyle = zone === 4 ? "#e8f4fb" : "#35b57f";
      ell(c, 0, -31 * u, 56 * u, 13 * u); c.fill();
      c.fillStyle = "#6b4226"; c.fillRect(-2.4 * u, -54 * u, 4.8 * u, 21 * u);
      c.fillStyle = zone === 4 ? "#25856f" : "#1d9459";
      circ(c, 0, -62 * u, 15 * u); c.fill();
      circ(c, -12 * u, -53 * u, 10 * u); c.fill();
      circ(c, 12 * u, -53 * u, 10 * u); c.fill();
      c.fillStyle = zone === 4 ? "#2f9e7e" : "#27b06a";
      circ(c, -5 * u, -66 * u, 9 * u); c.fill();
      // Waterfall spilling off the edge into the clouds.
      const wg = c.createLinearGradient(0, -30 * u, 0, 40 * u);
      wg.addColorStop(0, "rgba(160,230,255,0.85)"); wg.addColorStop(1, "rgba(160,230,255,0)");
      c.fillStyle = wg;
      c.fillRect(30 * u, -30 * u, 9 * u, 70 * u);
      break;
    }
    case "waterfall": {
      c.fillStyle = "#3f7a5e";
      poly(c, [[-34 * u, 0], [-30 * u, -95 * u], [30 * u, -95 * u], [34 * u, 0]]);
      c.fill();
      c.fillStyle = "#35b57f"; ell(c, 0, -95 * u, 32 * u, 9 * u); c.fill();
      const wg = c.createLinearGradient(0, -95 * u, 0, 6 * u);
      wg.addColorStop(0, "rgba(200,245,255,0.95)");
      wg.addColorStop(0.7, "rgba(110,205,255,0.85)");
      wg.addColorStop(1, "rgba(220,250,255,0.95)");
      c.fillStyle = wg;
      c.fillRect(-13 * u, -95 * u, 26 * u, 100 * u);
      c.fillStyle = "rgba(255,255,255,0.55)";
      for (let i = 0; i < 3; i++)
        c.fillRect((-9 + i * 8) * u, -95 * u + ((time * 60 + i * 37 + seed * 80) % 95) * u, 3 * u, 16 * u);
      c.fillStyle = "rgba(240,252,255,0.9)";
      ell(c, 0, 2 * u, 26 * u, 7 * u); c.fill();
      break;
    }
    case "house": {
      c.fillStyle = ["#fff2dd", "#ffe3ec", "#e2f2ff"][(seed * 3) | 0];
      rr(c, -30 * u, -44 * u, 60 * u, 44 * u, 3 * u); c.fill();
      c.fillStyle = ["#c94f6d", "#7a4a9e", "#2f7f9e"][(seed * 3) | 0];
      poly(c, [[-37 * u, -42 * u], [0, -74 * u], [37 * u, -42 * u]]); c.fill();
      c.fillStyle = "#ffd98a";
      rr(c, -20 * u, -34 * u, 13 * u, 13 * u, 2 * u); c.fill();
      rr(c, 8 * u, -34 * u, 13 * u, 13 * u, 2 * u); c.fill();
      c.fillStyle = "#6b4226"; rr(c, -7 * u, -26 * u, 14 * u, 26 * u, 5 * u); c.fill();
      // String of lanterns under the eaves.
      for (let i = 0; i < 5; i++) {
        c.fillStyle = ["#ff5d73", "#ffd23f", "#37e0d4", "#ff9e4d", "#ff5d8f"][i];
        circ(c, (-26 + i * 13) * u, (-40 + Math.sin(i * 1.4) * 3) * u, 4 * u); c.fill();
      }
      break;
    }
    case "lantern": {
      c.strokeStyle = "#3a2c4e"; c.lineWidth = 4 * u;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -78 * u);
      c.quadraticCurveTo(0, -88 * u, 14 * u, -88 * u); c.stroke();
      const glow = c.createRadialGradient(16 * u, -72 * u, 2 * u, 16 * u, -72 * u, 30 * u);
      glow.addColorStop(0, "rgba(255,190,90,0.55)"); glow.addColorStop(1, "rgba(255,190,90,0)");
      c.fillStyle = glow; circ(c, 16 * u, -72 * u, 30 * u); c.fill();
      c.fillStyle = ["#ff5d73", "#ffb84d", "#ff5d8f"][(seed * 3) | 0];
      ell(c, 16 * u, -72 * u, 11 * u, 13 * u); c.fill();
      c.strokeStyle = "rgba(120,30,40,0.6)"; c.lineWidth = 1.4 * u;
      for (const dx of [-6, 0, 6]) {
        c.beginPath(); c.ellipse(16 * u, -72 * u, Math.abs(dx) * u + 2 * u, 13 * u, 0, 0, Math.PI * 2); c.stroke();
      }
      c.fillStyle = "#ffd23f"; c.fillRect(13 * u, -58 * u, 6 * u, 9 * u);
      break;
    }
    case "lamp": {
      c.strokeStyle = "#2c3557"; c.lineWidth = 4 * u;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -84 * u); c.stroke();
      const glow = c.createRadialGradient(0, -90 * u, 2 * u, 0, -90 * u, 34 * u);
      glow.addColorStop(0, "rgba(255,240,190,0.6)"); glow.addColorStop(1, "rgba(255,240,190,0)");
      c.fillStyle = glow; circ(c, 0, -90 * u, 34 * u); c.fill();
      c.fillStyle = "#fff3c4"; circ(c, 0, -90 * u, 8 * u); c.fill();
      c.fillStyle = "#2c3557";
      poly(c, [[-11 * u, -96 * u], [0, -106 * u], [11 * u, -96 * u]]); c.fill();
      break;
    }
    case "stand": {
      // Grandstand: roof, tiers of crowd dots, banner.
      c.fillStyle = "#4a3a72"; rr(c, -62 * u, -58 * u, 124 * u, 58 * u, 4 * u); c.fill();
      const rnd = SKY.rng((seed * 1e6) | 0);
      const cols = ["#ffd23f", "#ff5d73", "#37e0d4", "#ff9e4d", "#b388ff", "#7fe8a8", "#ffffff"];
      for (let row = 0; row < 5; row++)
        for (let i = 0; i < 22; i++) {
          c.fillStyle = cols[(rnd() * cols.length) | 0];
          circ(c, (-56 + i * 5.2 + (row % 2) * 2) * u, (-48 + row * 10) * u, 2.6 * u); c.fill();
        }
      c.fillStyle = "#2f7f9e";
      poly(c, [[-70 * u, -58 * u], [-58 * u, -76 * u], [58 * u, -76 * u], [70 * u, -58 * u]]);
      c.fill();
      c.fillStyle = "#ffffff"; rr(c, -44 * u, -74 * u, 88 * u, 13 * u, 6 * u); c.fill();
      c.fillStyle = "#c2185b";
      c.font = `900 ${10.5 * u}px "Arial Rounded MT Bold",system-ui,sans-serif`;
      c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText("SKYFALL GP", 0, -67 * u);
      break;
    }
    case "flag": {
      c.strokeStyle = "#e8ecf4"; c.lineWidth = 3 * u;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -92 * u); c.stroke();
      const wave = Math.sin(time * 5 + seed * 8) * 4 * u;
      const cols = ["#ff5d73", "#ffd23f", "#37e0d4", "#8b5cf6"];
      c.fillStyle = cols[(seed * 4) | 0];
      poly(c, [[0, -92 * u], [34 * u, -86 * u + wave], [34 * u, -68 * u + wave], [0, -72 * u]]);
      c.fill();
      c.fillStyle = "rgba(255,255,255,0.85)";
      circ(c, 15 * u, -80 * u + wave * 0.7, 5.5 * u); c.fill();
      break;
    }
    case "flower": {
      c.fillStyle = "#1d9459";
      ell(c, 0, -12 * u, 30 * u, 15 * u); c.fill();
      const cols = ["#ff5d8f", "#ffd23f", "#ffffff", "#b388ff"];
      const rnd = SKY.rng((seed * 1e6) | 0);
      for (let i = 0; i < 14; i++) {
        c.fillStyle = cols[(rnd() * 4) | 0];
        circ(c, (rnd() * 52 - 26) * u, (-6 - rnd() * 20) * u, 3.4 * u); c.fill();
      }
      break;
    }
    case "snowman": {
      c.fillStyle = "#ffffff";
      circ(c, 0, -16 * u, 17 * u); c.fill();
      circ(c, 0, -42 * u, 12 * u); c.fill();
      c.fillStyle = "#ff8a3d";
      poly(c, [[0, -42 * u], [15 * u, -39 * u], [0, -37 * u]]); c.fill();
      c.fillStyle = "#23232f";
      circ(c, -4 * u, -46 * u, 1.8 * u); c.fill();
      circ(c, 4 * u, -46 * u, 1.8 * u); c.fill();
      c.fillStyle = "#ff5d73"; rr(c, -11 * u, -34 * u, 22 * u, 6 * u, 3 * u); c.fill();
      c.strokeStyle = "#6b4226"; c.lineWidth = 3 * u;
      c.beginPath(); c.moveTo(-13 * u, -26 * u); c.lineTo(-30 * u, -42 * u); c.stroke();
      c.beginPath(); c.moveTo(13 * u, -26 * u); c.lineTo(30 * u, -40 * u); c.stroke();
      break;
    }
    case "cloud": {
      c.fillStyle = "rgba(255,255,255,0.92)";
      ell(c, 0, -14 * u, 42 * u, 16 * u); c.fill();
      ell(c, -24 * u, -22 * u, 24 * u, 15 * u); c.fill();
      ell(c, 22 * u, -24 * u, 26 * u, 17 * u); c.fill();
      ell(c, 0, -30 * u, 28 * u, 18 * u); c.fill();
      c.fillStyle = "rgba(190,215,245,0.55)";
      ell(c, 0, -6 * u, 38 * u, 9 * u); c.fill();
      break;
    }
    case "chevron": {
      c.fillStyle = "#2c3557"; c.fillRect(-3 * u, -34 * u, 6 * u, 34 * u);
      c.fillStyle = "#ffd23f"; rr(c, -26 * u, -62 * u, 52 * u, 30 * u, 5 * u); c.fill();
      c.strokeStyle = "#1d1d2e"; c.lineWidth = 5 * u; c.lineCap = "round";
      for (let i = 0; i < 2; i++) {
        c.beginPath();
        c.moveTo((-14 + i * 16) * u, -56 * u);
        c.lineTo((-4 + i * 16) * u, -47 * u);
        c.lineTo((-14 + i * 16) * u, -38 * u);
        c.stroke();
      }
      break;
    }
  }
  c.restore();
};

// Arches spanning the road: start gantry, zone gates, lantern strings.
// (x, y) = road centre at that segment, roadHalf = projected half width.
SKY.drawArch = function (c, type, x, y, roadHalf, seed, time, zone, label) {
  const h = roadHalf * 0.92;
  if (h < 8) return;
  c.save(); c.translate(x, y);
  if (type === "lanternString") {
    c.strokeStyle = "rgba(30,20,50,0.8)"; c.lineWidth = Math.max(1, roadHalf * 0.012);
    c.beginPath();
    c.moveTo(-roadHalf * 1.25, -h * 0.95);
    c.quadraticCurveTo(0, -h * 0.62, roadHalf * 1.25, -h * 0.95);
    c.stroke();
    const cols = ["#ff5d73", "#ffd23f", "#37e0d4", "#ff9e4d", "#ff5d8f", "#b388ff"];
    for (let i = 0; i < 9; i++) {
      const t = i / 8, lx = (t * 2 - 1) * roadHalf * 1.18;
      const ly = -h * (0.95 - 0.30 * (1 - Math.pow(t * 2 - 1, 2))) + roadHalf * 0.05;
      const r = roadHalf * 0.055;
      const glow = c.createRadialGradient(lx, ly, 1, lx, ly, r * 2.6);
      glow.addColorStop(0, "rgba(255,200,110,0.5)"); glow.addColorStop(1, "rgba(255,200,110,0)");
      c.fillStyle = glow; circ(c, lx, ly, r * 2.6); c.fill();
      c.fillStyle = cols[i % cols.length];
      ell(c, lx, ly, r * 0.82, r); c.fill();
    }
    c.restore(); return;
  }
  const accent = SKY.ZONES[zone].accent;
  // Pillars with stripes.
  for (const s of [-1, 1]) {
    const px = s * roadHalf * 1.22;
    c.fillStyle = "#2c3557";
    rr(c, px - roadHalf * 0.07, -h, roadHalf * 0.14, h, roadHalf * 0.04); c.fill();
    c.fillStyle = accent;
    for (let i = 0; i < 4; i++)
      c.fillRect(px - roadHalf * 0.07, -h + i * h * 0.25, roadHalf * 0.14, h * 0.09);
    c.fillStyle = "#ffd23f"; circ(c, px, -h - roadHalf * 0.05, roadHalf * 0.075); c.fill();
  }
  // Banner beam.
  const bw = roadHalf * 2.62, bh = roadHalf * 0.34;
  const g = c.createLinearGradient(-bw / 2, 0, bw / 2, 0);
  if (type === "gantry") { g.addColorStop(0, "#7b1d5e"); g.addColorStop(0.5, "#c2185b"); g.addColorStop(1, "#7b1d5e"); }
  else { g.addColorStop(0, shade(accent, 0.55)); g.addColorStop(0.5, accent); g.addColorStop(1, shade(accent, 0.55)); }
  c.fillStyle = g;
  rr(c, -bw / 2, -h - bh, bw, bh, bh * 0.32); c.fill();
  c.lineWidth = Math.max(1.5, roadHalf * 0.018);
  c.strokeStyle = "#ffffff"; c.stroke();
  c.fillStyle = "#ffffff";
  c.font = `900 italic ${bh * 0.52}px "Arial Rounded MT Bold",system-ui,sans-serif`;
  c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText(label || "", 0, -h - bh / 2 + 1);
  if (type === "gantry") {
    // Start lights under the banner.
    for (let i = 0; i < 5; i++) {
      c.fillStyle = "#1d1d2e";
      circ(c, (i - 2) * roadHalf * 0.17, -h + roadHalf * 0.1, roadHalf * 0.075); c.fill();
    }
  }
  // Bunting triangles along the beam.
  const cols = ["#ff5d73", "#ffd23f", "#37e0d4", "#ff9e4d", "#b388ff"];
  for (let i = 0; i < 13; i++) {
    const bx = -bw / 2 + (i + 0.5) * bw / 13;
    c.fillStyle = cols[i % cols.length];
    poly(c, [[bx - bw / 30, -h], [bx + bw / 30, -h], [bx, -h + bh * 0.42]]);
    c.fill();
  }
  c.restore();
};

// Floating item box: a glowing, slowly tumbling cube with a star.
SKY.drawItemBox = function (c, x, y, s, seed, time) {
  if (s < 4) return;
  const bob = Math.sin(time * 2.6 + seed * 9) * s * 0.1;
  const sq = 0.8 + 0.2 * Math.cos(time * 2.2 + seed * 7); // fake spin
  c.save(); c.translate(x, y - s * 0.62 + bob);
  const glow = c.createRadialGradient(0, 0, 1, 0, 0, s * 1.15);
  glow.addColorStop(0, "rgba(255,210,80,0.55)"); glow.addColorStop(1, "rgba(255,210,80,0)");
  c.fillStyle = glow; circ(c, 0, 0, s * 1.15); c.fill();
  c.scale(sq, 1);
  const g = c.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
  g.addColorStop(0, "#ffe27a"); g.addColorStop(0.5, "#ffb84d"); g.addColorStop(1, "#ff7a3d");
  c.fillStyle = g;
  rr(c, -s / 2, -s / 2, s, s, s * 0.18); c.fill();
  c.lineWidth = Math.max(1.5, s * 0.06); c.strokeStyle = "#fff6e0"; c.stroke();
  c.fillStyle = "#ffffff";
  c.font = `900 ${s * 0.72}px "Arial Rounded MT Bold",system-ui,sans-serif`;
  c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText("?", 0, s * 0.04);
  c.restore();
  // Sparkles.
  c.save();
  c.fillStyle = "rgba(255,240,180,0.95)";
  for (let i = 0; i < 3; i++) {
    const a = time * 2 + seed * 9 + i * 2.1;
    const sx = x + Math.cos(a) * s * 0.85, sy = y - s * 0.62 + bob + Math.sin(a) * s * 0.5;
    const r = s * 0.09;
    poly(c, [[sx, sy - r], [sx + r * 0.35, sy - r * 0.35], [sx + r, sy],
             [sx + r * 0.35, sy + r * 0.35], [sx, sy + r], [sx - r * 0.35, sy + r * 0.35],
             [sx - r, sy], [sx - r * 0.35, sy - r * 0.35]]);
    c.fill();
  }
  c.restore();
};

SKY.drawBanana = function (c, x, y, s, time) {
  if (s < 3) return;
  c.save(); c.translate(x, y);
  c.fillStyle = "rgba(10,6,40,0.3)"; ell(c, 0, 0, s * 0.55, s * 0.14); c.fill();
  c.strokeStyle = "#ffd23f"; c.lineWidth = s * 0.3; c.lineCap = "round";
  for (const a of [-0.9, -0.3, 0.35, 0.95]) {
    c.beginPath();
    c.moveTo(0, -s * 0.25);
    c.quadraticCurveTo(Math.sin(a) * s * 0.7, -s * 0.75, Math.sin(a) * s * 0.95, -s * 0.15);
    c.stroke();
  }
  c.fillStyle = "#7a4a1e"; circ(c, 0, -s * 0.28, s * 0.16); c.fill();
  c.restore();
};

SKY.drawRocket = function (c, x, y, s, time) {
  if (s < 3) return;
  c.save(); c.translate(x, y - s * 0.5);
  // Flame trail.
  const fl = s * (0.9 + 0.35 * Math.sin(time * 40));
  const g = c.createLinearGradient(0, s * 0.3, 0, s * 0.3 + fl);
  g.addColorStop(0, "rgba(255,240,190,0.95)");
  g.addColorStop(0.5, "rgba(255,150,60,0.9)");
  g.addColorStop(1, "rgba(255,60,90,0)");
  c.fillStyle = g;
  poly(c, [[-s * 0.2, s * 0.3], [s * 0.2, s * 0.3], [0, s * 0.3 + fl]]);
  c.fill();
  // Fins, body, nose, window.
  c.fillStyle = "#ff5d73";
  poly(c, [[-s * 0.22, s * 0.05], [-s * 0.52, s * 0.42], [-s * 0.2, s * 0.42]]); c.fill();
  poly(c, [[s * 0.22, s * 0.05], [s * 0.52, s * 0.42], [s * 0.2, s * 0.42]]); c.fill();
  const bg = c.createLinearGradient(-s * 0.3, 0, s * 0.3, 0);
  bg.addColorStop(0, "#c9d4e8"); bg.addColorStop(0.5, "#ffffff"); bg.addColorStop(1, "#aab8d4");
  c.fillStyle = bg;
  poly(c, [[-s * 0.26, s * 0.42], [-s * 0.26, -s * 0.25], [0, -s * 0.78],
           [s * 0.26, -s * 0.25], [s * 0.26, s * 0.42]]);
  c.fill();
  c.fillStyle = "#ff5d73";
  poly(c, [[-s * 0.26, -s * 0.25], [0, -s * 0.78], [s * 0.26, -s * 0.25]]); c.fill();
  c.fillStyle = "#37b6e0"; circ(c, 0, -s * 0.02, s * 0.15); c.fill();
  c.strokeStyle = "#8a97b4"; c.lineWidth = s * 0.05; c.stroke();
  c.restore();
};
