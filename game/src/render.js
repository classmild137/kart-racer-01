// render.js — pseudo-3D road renderer for Sunset Cay GP: segmented track
// with curves and hills, sunset sky with parallax islands, projected
// sprites and karts, fog, particles, boost flames and the minimap.
'use strict';
window.KART = window.KART || {};

const CAM_H = 1150;
const CAM_DEPTH = 0.84;
const PLAYER_Z = CAM_H * CAM_DEPTH;
const DRAW_DIST = 150;

const PALETTE = {
  skyTop: '#33155e', skyMid: '#b83a6e', skyLow: '#ff9a5c', horizon: '#ffd9a0',
  sun: '#fff3b0', sea: '#1b7f9e', seaLight: '#39c2d7',
  mountainFar: '#5b2a6e', mountainNear: '#3d1d52',
  groundA: '#2fae7d', groundB: '#27996c', sand: '#f2d492', sandB: '#e9c87e',
  roadA: '#454e66', roadB: '#3e465e', lane: '#fff3d6',
  rumbleA: '#ff5d5d', rumbleB: '#fff3e0', fog: '255,170,120'
};

function createRenderer(canvas, sprites) {
  const g = canvas.getContext('2d');
  const T = window.KART.track;
  const SPRITE_W = window.KART.sprites.SPRITE_WIDTH;
  let W = 1280, H = 800;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = canvas.clientWidth || window.innerWidth;
    H = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function polygon(x1, y1, x2, y2, x3, y3, x4, y4, color) {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.lineTo(x4, y4);
    g.closePath(); g.fill();
  }

  function project(p, camX, camY, camZ) {
    p.camera.x = -camX;
    p.camera.y = p.world.y - camY;
    p.camera.z = p.world.z - camZ;
    p.screen.scale = CAM_DEPTH / Math.max(1, p.camera.z);
    p.screen.x = Math.round(W / 2 + p.screen.scale * p.camera.x * W / 2);
    p.screen.y = Math.round(H / 2 - p.screen.scale * p.camera.y * H / 2);
    p.screen.w = Math.round(p.screen.scale * T.ROAD_W * W / 2);
  }

  function drawSky(view) {
    const grad = g.createLinearGradient(0, 0, 0, H * 0.62);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.45, PALETTE.skyMid);
    grad.addColorStop(0.8, PALETTE.skyLow);
    grad.addColorStop(1, PALETTE.horizon);
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    // low sun with retro slice lines
    const sunX = W * 0.72 - (view.skyOff * 0.35 % (W * 1.4));
    const sunY = H * 0.345, sunR = H * 0.155;
    const sg = g.createRadialGradient(sunX, sunY, 8, sunX, sunY, sunR * 1.9);
    sg.addColorStop(0, 'rgba(255,243,176,.95)');
    sg.addColorStop(0.4, 'rgba(255,190,110,.55)');
    sg.addColorStop(1, 'rgba(255,150,90,0)');
    g.fillStyle = sg;
    g.beginPath(); g.arc(sunX, sunY, sunR * 1.9, 0, 7); g.fill();
    g.fillStyle = PALETTE.sun;
    g.beginPath(); g.arc(sunX, sunY, sunR, 0, 7); g.fill();
    g.fillStyle = 'rgba(184,58,110,.55)';
    for (let i = 0; i < 4; i++) g.fillRect(sunX - sunR, sunY + sunR * (0.18 + i * 0.2), sunR * 2, 3 + i * 2.4);
    // clouds
    g.fillStyle = 'rgba(255,205,190,.52)';
    for (let i = 0; i < 7; i++) {
      const cx = ((i * 331 + view.time * 6 - view.skyOff * 0.6) % (W + 360) + W + 360) % (W + 360) - 180;
      const cy = 36 + (i * 53) % Math.round(H * 0.24);
      const s = 0.7 + (i % 3) * 0.35;
      g.beginPath();
      g.ellipse(cx, cy, 74 * s, 17 * s, 0, 0, 7);
      g.ellipse(cx + 44 * s, cy + 6 * s, 52 * s, 13 * s, 0, 0, 7);
      g.ellipse(cx - 48 * s, cy + 7 * s, 46 * s, 12 * s, 0, 0, 7);
      g.fill();
    }
    // birds
    g.strokeStyle = 'rgba(40,18,60,.8)'; g.lineWidth = 2.4; g.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const bx = ((i * 263 + view.time * 26) % (W + 120)) - 60;
      const by = 60 + (i * 41) % 120 + Math.sin(view.time * 2 + i) * 5;
      const flap = Math.sin(view.time * 7 + i * 1.7) * 5;
      g.beginPath();
      g.moveTo(bx - 11, by + flap); g.quadraticCurveTo(bx - 4, by - 5, bx, by);
      g.quadraticCurveTo(bx + 4, by - 5, bx + 11, by + flap);
      g.stroke();
    }
    // sea band just above the road horizon, islands rising out of it
    const seaY = H * 0.472;
    const seaGrad = g.createLinearGradient(0, seaY, 0, H * 0.53);
    seaGrad.addColorStop(0, PALETTE.seaLight);
    seaGrad.addColorStop(1, PALETTE.sea);
    g.fillStyle = seaGrad;
    g.fillRect(0, seaY, W, H * 0.058);
    g.fillStyle = 'rgba(255,240,200,.8)';
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 197 + Math.sin(view.time * 1.6 + i) * 22) % W + W) % W;
      const sy = seaY + 3 + (i * 29) % Math.round(H * 0.045);
      g.fillRect(sx, sy, 16 + (i % 4) * 9, 2.2);
    }
    // island silhouettes, two parallax layers
    drawIslands(view.hillOff * 0.4, H * 0.5, 62, PALETTE.mountainFar, 0.5);
    drawIslands(view.hillOff, H * 0.522, 88, PALETTE.mountainNear, 0.82);
  }

  function drawIslands(offset, baseY, amp, color, alpha) {
    g.save();
    g.globalAlpha = alpha;
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, baseY);
    const span = 420;
    for (let x = 0; x <= W + span; x += 14) {
      const wx = x + offset;
      const y = baseY - Math.abs(Math.sin(wx / span * Math.PI)) * amp
        - Math.sin(wx / 97) * amp * 0.16;
      g.lineTo(x, y);
    }
    g.lineTo(W, baseY);
    g.closePath(); g.fill();
    g.restore();
  }

  function renderSegment(seg, x1, y1, w1, x2, y2, w2) {
    const band = seg.band;
    // ground (full width strip)
    g.fillStyle = band ? PALETTE.groundB : PALETTE.groundA;
    g.fillRect(0, y2, W, y1 - y2);
    // sand shoulder
    polygon(x1 - w1 * 1.22, y1, x1 + w1 * 1.22, y1, x2 + w2 * 1.22, y2, x2 - w2 * 1.22, y2,
      band ? PALETTE.sandB : PALETTE.sand);
    // causeway shortcut strip (paved, teal-edged) on the right
    if (seg.causeway === 1) {
      polygon(x1 + w1 * 1.02, y1, x1 + w1 * 1.92, y1, x2 + w2 * 1.92, y2, x2 + w2 * 1.02, y2, '#d9c9a8');
      polygon(x1 + w1 * 1.86, y1, x1 + w1 * 1.95, y1, x2 + w2 * 1.95, y2, x2 + w2 * 1.86, y2, '#14b8a6');
    }
    // rumble strips
    polygon(x1 - w1 * 1.09, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 * 1.09, y2,
      band ? PALETTE.rumbleB : PALETTE.rumbleA);
    polygon(x1 + w1, y1, x1 + w1 * 1.09, y1, x2 + w2 * 1.09, y2, x2 + w2, y2,
      band ? PALETTE.rumbleA : PALETTE.rumbleB);
    // asphalt
    polygon(x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2,
      band ? PALETTE.roadB : PALETTE.roadA);
    // start / finish checkerboard
    if (seg.startLine) {
      const cols = 10;
      for (let c = 0; c < cols; c++) {
        if ((c + seg.index) % 2) continue;
        const fx1 = x1 - w1 + (2 * w1 * c) / cols, fx2 = x1 - w1 + (2 * w1 * (c + 1)) / cols;
        const gx1 = x2 - w2 + (2 * w2 * c) / cols, gx2 = x2 - w2 + (2 * w2 * (c + 1)) / cols;
        polygon(fx1, y1, fx2, y1, gx2, y2, gx1, y2, '#f8fafc');
      }
    } else if (band === 0) {
      // dashed lane lines
      for (const lane of [-0.34, 0.34]) {
        const lw1 = Math.max(1, w1 * 0.016), lw2 = Math.max(1, w2 * 0.016);
        polygon(x1 + w1 * lane - lw1, y1, x1 + w1 * lane + lw1, y1,
          x2 + w2 * lane + lw2, y2, x2 + w2 * lane - lw2, y2, PALETTE.lane);
      }
    }
    // boost pad chevrons
    if (seg.boostPad !== 0) {
      const cx1 = x1 + w1 * seg.boostPad, cx2 = x2 + w2 * seg.boostPad;
      const pw1 = w1 * 0.3, pw2 = w2 * 0.3;
      polygon(cx1 - pw1, y1, cx1 + pw1, y1, cx2 + pw2, y2, cx2 - pw2, y2, 'rgba(20,220,200,.85)');
      polygon(cx1 - pw1 * 0.55, y1, cx1, (y1 + y2) / 2, cx1 + pw1 * 0.55, y1,
        cx1, y1 - (y1 - y2) * 0.001, '#eafffb');
    }
    // sunset fog
    if (seg.fog > 0.01) {
      g.fillStyle = 'rgba(' + PALETTE.fog + ',' + seg.fog.toFixed(3) + ')';
      g.fillRect(0, y2, W, y1 - y2);
    }
  }

  function drawSprite(img, kind, seg, offset, scaleMul, bobY) {
    const scale = seg.p1.screen.scale;
    const destW = (SPRITE_W[kind] || 0.5) * (scaleMul || 1) * seg.p1.screen.w;
    if (destW < 2) return;
    const destH = destW * img.height / img.width;
    const destX = seg.p1.screen.x + scale * offset * T.ROAD_W * W / 2 - destW / 2;
    const destY = seg.p1.screen.y - destH + (bobY || 0);
    const clipH = seg.clip ? Math.max(0, destY + destH - seg.clip) : 0;
    if (clipH >= destH) return;
    if (clipH > 0) {
      g.drawImage(img, 0, 0, img.width, img.height * (1 - clipH / destH),
        destX, destY, destW, destH - clipH);
    } else {
      g.drawImage(img, destX, destY, destW, destH);
    }
    return { x: destX, y: destY, w: destW, h: destH };
  }

  function drawRivalKart(rival, seg, view) {
    const scale = seg.p1.screen.scale;
    const destW = 0.36 * seg.p1.screen.w;
    if (destW < 3) return;
    const img = sprites.karts[rival.idx];
    const destH = destW * img.height / img.width;
    const cx = seg.p1.screen.x + scale * rival.x * T.ROAD_W * W / 2;
    const bounce = Math.sin(view.time * 17 + rival.wobble) * destH * 0.012 * (rival.speed / 12000);
    const baseY = seg.p1.screen.y + bounce;
    // shadow
    g.fillStyle = 'rgba(20,16,40,.38)';
    g.beginPath(); g.ellipse(cx, baseY - destH * 0.02, destW * 0.52, destH * 0.1, 0, 0, 7); g.fill();
    g.save();
    g.translate(cx, baseY - destH / 2);
    if (rival.spinT > 0) g.rotate(rival.spinT * 9);
    else g.rotate(clampLean(rival) * 0.05);
    const clipH = seg.clip ? Math.max(0, baseY - seg.clip) : 0;
    if (clipH < destH) {
      if (clipH > 0) {
        g.drawImage(img, 0, 0, img.width, img.height * (1 - clipH / destH),
          -destW / 2, -destH / 2, destW, destH - clipH);
      } else g.drawImage(img, -destW / 2, -destH / 2, destW, destH);
    }
    g.restore();
    // name plate when close enough to read
    const dz = rival.totalZ - view.playerZ;
    if (destW > 46 && dz > -600 && dz < 15000) {
      g.font = '800 ' + Math.max(11, Math.min(17, destW * 0.09)) + 'px Arial';
      const tw = g.measureText(rival.name).width;
      const nx = cx - tw / 2 - 8, ny = baseY - destH - 26;
      g.fillStyle = 'rgba(24,16,48,.62)';
      rrPath(nx, ny, tw + 16, 21, 10); g.fill();
      g.fillStyle = '#fff7e6'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(rival.name, cx, ny + 11);
    }
  }
  function clampLean(rival) {
    return Math.sin(rival.totalZ * 0.00032 + rival.lanePhase) * 1.4;
  }
  function rrPath(x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function drawPlayerKart(state, view) {
    const p = state.player;
    const img = sprites.karts[0];
    const kartW = Math.min(W * 0.315, 402);
    const kartH = kartW * img.height / img.width;
    const speedPct = p.speed / 12000;
    const shake = p.offroad && p.speed > 2000 ? (Math.random() - 0.5) * 9 : 0;
    const bounce = Math.sin(view.time * 19) * 2.2 * speedPct + shake;
    const cx = W / 2 + p.steerVis * 34 + (p.drifting ? p.driftDir * 26 : 0);
    const baseY = H - 60 + bounce;
    // shadow
    g.fillStyle = 'rgba(20,16,40,.42)';
    g.beginPath(); g.ellipse(cx, baseY - 4, kartW * 0.54, kartH * 0.11, 0, 0, 7); g.fill();
    // boost flames from the exhausts
    if (p.boostT > 0) {
      for (const side of [-1, 1]) {
        const ex = cx + side * kartW * 0.135, ey = baseY - kartH * 0.07;
        const len = kartH * (0.55 + Math.random() * 0.4);
        const fg = g.createLinearGradient(0, ey, 0, ey + len);
        fg.addColorStop(0, '#fff3b0'); fg.addColorStop(0.35, '#ff9a3f');
        fg.addColorStop(0.75, '#ff5d5d'); fg.addColorStop(1, 'rgba(255,80,80,0)');
        g.fillStyle = fg;
        g.beginPath();
        g.moveTo(ex - kartW * 0.045, ey);
        g.quadraticCurveTo(ex, ey + len, ex + kartW * 0.045, ey);
        g.closePath(); g.fill();
        g.fillStyle = 'rgba(125,243,255,.85)';
        g.beginPath();
        g.moveTo(ex - kartW * 0.02, ey);
        g.quadraticCurveTo(ex, ey + len * 0.55, ex + kartW * 0.02, ey);
        g.closePath(); g.fill();
      }
    }
    g.save();
    g.translate(cx, baseY - kartH / 2);
    if (p.spinT > 0) g.rotate((1.25 - p.spinT) * 10);
    else g.rotate(p.steerVis * 0.045 + (p.drifting ? p.driftDir * 0.14 : 0));
    g.drawImage(img, -kartW / 2, -kartH / 2, kartW, kartH);
    g.restore();
    // shield bubble
    if (p.shieldT > 0) {
      const pulse = 1 + Math.sin(view.time * 6) * 0.03;
      g.strokeStyle = 'rgba(125,243,255,.9)'; g.lineWidth = 4;
      g.fillStyle = 'rgba(125,243,255,.13)';
      g.beginPath();
      g.ellipse(cx, baseY - kartH * 0.48, kartW * 0.52 * pulse, kartH * 0.56 * pulse, 0, 0, 7);
      g.fill(); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3;
      g.beginPath();
      g.ellipse(cx, baseY - kartH * 0.48, kartW * 0.52 * pulse, kartH * 0.56 * pulse, 0, Math.PI * 1.05, Math.PI * 1.45);
      g.stroke();
    }
    // speed streaks while boosting
    if (p.boostT > 0 && p.speed > 11000) {
      g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 3; g.lineCap = 'round';
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + view.time * 3;
        const r1 = Math.min(W, H) * (0.46 + (i % 3) * 0.09);
        const sx = W / 2 + Math.cos(a) * r1, sy = H / 2 + Math.sin(a) * r1 * 0.72;
        g.beginPath(); g.moveTo(sx, sy);
        g.lineTo(sx + Math.cos(a) * 46, sy + Math.sin(a) * 33); g.stroke();
      }
    }
  }

  function draw(state, view) {
    const segs = state.segs, N = state.N, trackLen = state.trackLen;
    const p = state.player;
    const position = (((p.totalZ - PLAYER_Z) % trackLen) + trackLen) % trackLen;
    const playerSeg = state.segAt(p.totalZ);
    const baseSeg = state.segAt(position);
    const basePct = (((position % T.SEG_LEN) + T.SEG_LEN) % T.SEG_LEN) / T.SEG_LEN;
    const playerPct = (((p.totalZ % T.SEG_LEN) + T.SEG_LEN) % T.SEG_LEN) / T.SEG_LEN;
    const playerY = playerSeg.p1.world.y +
      (playerSeg.p2.world.y - playerSeg.p1.world.y) * playerPct;
    const camX = p.x * T.ROAD_W;
    const camY = CAM_H + playerY;

    drawSky(view);
    // ground base below horizon (segments paint over it)
    g.fillStyle = PALETTE.groundB;
    g.fillRect(0, H * 0.52, W, H * 0.48);

    // bucket rivals / bananas / rockets by segment for painter's order
    const buckets = {};
    function bucket(totalZ, obj) {
      const idx = state.segAt(totalZ).index;
      (buckets[idx] = buckets[idx] || []).push(obj);
    }
    for (const r of state.rivals) bucket(r.totalZ, { kind: 'rival', obj: r });
    for (const b of state.bananas) bucket(b.totalZ, { kind: 'banana', obj: b });
    for (const rk of state.rockets) bucket(rk.totalZ, { kind: 'rocket', obj: rk });

    let maxy = H;
    let x = 0, dx = -(baseSeg.curve * basePct);
    const visible = [];
    for (let n = 0; n < DRAW_DIST; n++) {
      const seg = segs[(baseSeg.index + n) % N];
      seg.looped = seg.index < baseSeg.index;
      seg.fog = 1 - Math.exp(-2.6 * Math.pow(n / DRAW_DIST, 2.1));
      seg.clip = maxy;
      const loopZ = seg.looped ? trackLen : 0;
      project(seg.p1, camX - x, camY, position - loopZ);
      project(seg.p2, camX - x - dx, camY, position - loopZ);
      x += dx; dx += seg.curve;
      if (seg.p1.camera.z <= CAM_DEPTH || seg.p2.screen.y >= seg.p1.screen.y ||
          seg.p2.screen.y >= maxy) continue;
      renderSegment(seg, seg.p1.screen.x, seg.p1.screen.y, seg.p1.screen.w,
        seg.p2.screen.x, seg.p2.screen.y, seg.p2.screen.w);
      maxy = seg.p1.screen.y;
      visible.push(seg);
    }

    // sprites + karts, far to near
    view.playerZ = p.totalZ;
    for (let i = visible.length - 1; i >= 0; i--) {
      const seg = visible[i];
      for (const spr of seg.sprites) {
        const bob = spr.kind === 'balloon' ? Math.sin(view.time * 0.7 + seg.index) * 14 : 0;
        const lift = spr.kind === 'balloon' ? -seg.p1.screen.w * 1.5 : 0;
        drawSprite(sprites[spr.kind], spr.kind, seg, spr.offset, spr.scale, bob + lift);
      }
      if (seg.itemRow) {
        for (const box of seg.itemRow) {
          if (box.taken) continue;
          const bob = Math.sin(view.time * 3.4 + seg.index + box.offset * 4) * seg.p1.screen.w * 0.035;
          drawSprite(sprites.itemBox, 'itemBox', seg, box.offset, 1,
            bob - seg.p1.screen.w * 0.1);
        }
      }
      const items = buckets[seg.index];
      if (items) {
        for (const it of items) {
          if (it.kind === 'rival') drawRivalKart(it.obj, seg, view);
          else if (it.kind === 'banana')
            drawSprite(sprites.banana, 'banana', seg, it.obj.x, 1, 0);
          else if (it.kind === 'rocket')
            drawSprite(sprites.rocket, 'rocket', seg, it.obj.x, 1,
              -seg.p1.screen.w * 0.16 + Math.sin(view.time * 22) * 3);
        }
      }
    }

    // world particles (drift sparks, dust, boost embers)
    for (const pt of state.particles) {
      let dz = pt.z - position;
      dz = ((dz % trackLen) + trackLen) % trackLen;
      if (dz < 240 || dz > 26000) continue;
      const scale = CAM_DEPTH / dz;
      const sx = W / 2 + scale * (pt.x * T.ROAD_W - camX) * W / 2;
      const sy = H / 2 - scale * (pt.y + playerY - camY) * H / 2;
      const r = Math.max(1.5, pt.size * scale * W / 2 * 0.2);
      g.globalAlpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
      g.fillStyle = pt.color;
      g.beginPath(); g.arc(sx, sy, r, 0, 7); g.fill();
    }
    g.globalAlpha = 1;

    if (!view.hidePlayer) drawPlayerKart(state, view);

    // confetti (finish celebration, screen space)
    if (view.confetti && view.confetti.length) {
      for (const c of view.confetti) {
        g.save();
        g.translate(c.x, c.y); g.rotate(c.rot);
        g.fillStyle = c.color;
        g.fillRect(-c.s / 2, -c.s / 4, c.s, c.s / 2);
        g.restore();
      }
    }
    // gentle vignette
    const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.55, W / 2, H / 2, Math.max(W, H) * 0.78);
    vg.addColorStop(0, 'rgba(30,10,50,0)');
    vg.addColorStop(1, 'rgba(30,10,50,.32)');
    g.fillStyle = vg;
    g.fillRect(0, 0, W, H);
  }

  function drawMinimap(mm, state, outline) {
    const mg = mm.getContext('2d');
    const mw = mm.width, mh = mm.height;
    mg.clearRect(0, 0, mw, mh);
    const pad = 12;
    const sx = (mw - pad * 2) / Math.max(1, outline.maxX - outline.minX);
    const sy = (mh - pad * 2) / Math.max(1, outline.maxY - outline.minY);
    const s = Math.min(sx, sy);
    const ox = pad + (mw - pad * 2 - (outline.maxX - outline.minX) * s) / 2;
    const oy = pad + (mh - pad * 2 - (outline.maxY - outline.minY) * s) / 2;
    function pt(p) { return [ox + (p.x - outline.minX) * s, oy + (p.y - outline.minY) * s]; }
    mg.lineJoin = 'round'; mg.lineCap = 'round';
    mg.strokeStyle = 'rgba(255,247,230,.92)'; mg.lineWidth = 7;
    mg.beginPath();
    outline.pts.forEach(function (p, i) {
      const q = pt(p);
      if (i === 0) mg.moveTo(q[0], q[1]); else mg.lineTo(q[0], q[1]);
    });
    mg.closePath(); mg.stroke();
    mg.strokeStyle = '#454e66'; mg.lineWidth = 4;
    mg.stroke();
    const colors = window.KART.sprites.RACERS;
    const all = state.rivals.concat([state.player]);
    for (const k of all) {
      const idx = state.segAt(k.totalZ).index;
      const q = pt(outline.pts[idx]);
      mg.fillStyle = colors[k.idx].body;
      mg.beginPath(); mg.arc(q[0], q[1], k.isPlayer ? 6 : 4.6, 0, 7); mg.fill();
      mg.lineWidth = 2; mg.strokeStyle = k.isPlayer ? '#ffffff' : 'rgba(20,16,40,.7)';
      mg.stroke();
    }
  }

  return { resize: resize, draw: draw, drawMinimap: drawMinimap, PLAYER_Z: PLAYER_Z };
}

window.KART.render = { createRenderer: createRenderer, PLAYER_Z: PLAYER_Z };
