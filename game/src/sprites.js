// sprites.js — every picture in Sunset Cay GP is painted here in code:
// karts (rear view, per-racer colours), palms, grandstands, billboards,
// lighthouse, sailboats, balloons, item boxes and pickups. No image files.
'use strict';
window.KART = window.KART || {};

function paint(w, h, fn) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  fn(c.getContext('2d'), w, h);
  return c;
}
function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * f));
  const b = Math.min(255, Math.round((n & 255) * f));
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

// Rear three-quarter kart: fat rear tyres, spoiler, driver with helmet,
// number roundel, twin exhausts. Painted once per racer colour.
function paintKart(body, accent, number) {
  return paint(280, 210, function (g) {
    // rear tyres
    for (const sx of [18, 206]) {
      g.fillStyle = '#17181c'; rr(g, sx, 108, 56, 92, 16); g.fill();
      g.fillStyle = '#26282f'; rr(g, sx + 7, 116, 42, 76, 12); g.fill();
      g.fillStyle = '#3a3d46';
      for (let i = 0; i < 4; i++) g.fillRect(sx + 8, 126 + i * 18, 40, 6);
      g.fillStyle = '#c8ccd6'; g.beginPath(); g.arc(sx + 28, 154, 15, 0, 7); g.fill();
      g.fillStyle = accent; g.beginPath(); g.arc(sx + 28, 154, 8, 0, 7); g.fill();
    }
    // front tyres peeking out
    for (const sx of [52, 196]) {
      g.fillStyle = '#1b1c21'; rr(g, sx, 128, 32, 58, 11); g.fill();
      g.fillStyle = '#c8ccd6'; g.beginPath(); g.arc(sx + 16, 157, 8, 0, 7); g.fill();
    }
    // chassis / bodywork
    const grad = g.createLinearGradient(0, 70, 0, 190);
    grad.addColorStop(0, shade(body, 1.25));
    grad.addColorStop(0.55, body);
    grad.addColorStop(1, shade(body, 0.62));
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(58, 188); g.lineTo(66, 118); g.quadraticCurveTo(70, 92, 104, 86);
    g.lineTo(176, 86); g.quadraticCurveTo(210, 92, 214, 118); g.lineTo(222, 188);
    g.quadraticCurveTo(140, 202, 58, 188); g.closePath(); g.fill();
    // side pods
    g.fillStyle = shade(body, 0.8);
    rr(g, 44, 138, 44, 40, 12); g.fill();
    rr(g, 192, 138, 44, 40, 12); g.fill();
    g.fillStyle = accent;
    rr(g, 44, 150, 44, 9, 4); g.fill();
    rr(g, 192, 150, 44, 9, 4); g.fill();
    // seat + driver torso
    g.fillStyle = '#20222b'; rr(g, 102, 52, 76, 66, 16); g.fill();
    g.fillStyle = shade(accent, 0.95); rr(g, 110, 66, 60, 52, 14); g.fill();
    g.fillStyle = 'rgba(255,255,255,.85)'; rr(g, 132, 66, 16, 52, 6); g.fill();
    // arms to the wheel
    g.strokeStyle = shade(accent, 0.8); g.lineWidth = 15; g.lineCap = 'round';
    g.beginPath(); g.moveTo(112, 84); g.lineTo(88, 108); g.stroke();
    g.beginPath(); g.moveTo(168, 84); g.lineTo(192, 108); g.stroke();
    g.fillStyle = '#f2c79b';
    g.beginPath(); g.arc(88, 108, 9, 0, 7); g.fill();
    g.beginPath(); g.arc(192, 108, 9, 0, 7); g.fill();
    // helmet
    const hg = g.createRadialGradient(128, 26, 6, 140, 44, 46);
    hg.addColorStop(0, shade(body, 1.45)); hg.addColorStop(1, shade(body, 0.75));
    g.fillStyle = hg; g.beginPath(); g.arc(140, 44, 37, 0, 7); g.fill();
    g.fillStyle = accent; rr(g, 126, 8, 28, 74, 12); g.fill();      // centre stripe
    g.fillStyle = 'rgba(20,24,40,.88)'; rr(g, 106, 40, 68, 17, 8); g.fill(); // visor
    g.fillStyle = 'rgba(160,230,255,.75)'; rr(g, 112, 43, 30, 6, 3); g.fill();
    // spoiler on struts
    g.fillStyle = '#20222b'; g.fillRect(88, 66, 9, 34); g.fillRect(183, 66, 9, 34);
    const sg = g.createLinearGradient(0, 44, 0, 72);
    sg.addColorStop(0, shade(body, 1.3)); sg.addColorStop(1, shade(body, 0.7));
    g.fillStyle = sg; rr(g, 52, 44, 176, 26, 9); g.fill();
    g.fillStyle = accent; rr(g, 52, 60, 176, 8, 4); g.fill();
    g.fillStyle = shade(body, 0.65);
    rr(g, 46, 38, 12, 40, 5); g.fill(); rr(g, 222, 38, 12, 40, 5); g.fill();
    // number roundel + exhausts
    g.fillStyle = '#fff8ec'; g.beginPath(); g.arc(140, 146, 27, 0, 7); g.fill();
    g.lineWidth = 4; g.strokeStyle = accent; g.stroke();
    g.fillStyle = '#23202e'; g.font = '900 34px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(number), 140, 148);
    for (const ex of [96, 172]) {
      g.fillStyle = '#565b68'; rr(g, ex, 178, 14, 18, 4); g.fill();
      g.fillStyle = '#14151a'; g.beginPath(); g.ellipse(ex + 7, 193, 5.5, 3.5, 0, 0, 7); g.fill();
    }
  });
}

function paintPalm() {
  return paint(220, 300, function (g) {
    g.strokeStyle = '#8a5a34'; g.lineWidth = 17; g.lineCap = 'round';
    g.beginPath(); g.moveTo(96, 300); g.quadraticCurveTo(104, 190, 128, 96); g.stroke();
    g.strokeStyle = 'rgba(90,55,25,.55)'; g.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      g.beginPath(); g.moveTo(98 + i * 5, 282 - i * 32); g.lineTo(112 + i * 5, 276 - i * 32); g.stroke();
    }
    g.fillStyle = '#6b4423';
    g.beginPath(); g.arc(120, 96, 11, 0, 7); g.fill();
    g.beginPath(); g.arc(140, 100, 10, 0, 7); g.fill();
    const fronds = [[-96, -52], [-70, -84], [-24, -98], [30, -94], [78, -70], [96, -30], [-104, -8], [104, 6]];
    for (const f of fronds) {
      g.strokeStyle = '#1e9e6a'; g.lineWidth = 11;
      g.beginPath(); g.moveTo(130, 90);
      g.quadraticCurveTo(130 + f[0] * 0.6, 90 + f[1] - 26, 130 + f[0], 90 + f[1] + 34); g.stroke();
      g.strokeStyle = '#35c98a'; g.lineWidth = 5;
      g.beginPath(); g.moveTo(130, 88);
      g.quadraticCurveTo(130 + f[0] * 0.6, 88 + f[1] - 26, 130 + f[0], 88 + f[1] + 30); g.stroke();
    }
  });
}

function paintBush() {
  return paint(180, 110, function (g) {
    const blobs = [[50, 74, 42], [92, 58, 50], [132, 76, 40], [72, 84, 36], [114, 86, 34]];
    for (const b of blobs) {
      const gr = g.createRadialGradient(b[0] - 10, b[1] - 14, 6, b[0], b[1], b[2]);
      gr.addColorStop(0, '#3fce8f'); gr.addColorStop(1, '#177a4e');
      g.fillStyle = gr; g.beginPath(); g.arc(b[0], b[1], b[2], 0, 7); g.fill();
    }
    g.fillStyle = '#ff5d8f';
    const spots = [[44, 62], [86, 44], [128, 64], [66, 84], [108, 80], [146, 84], [96, 66]];
    for (const s of spots) { g.beginPath(); g.arc(s[0], s[1], 6, 0, 7); g.fill(); }
    g.fillStyle = '#ffd23f';
    for (const s of spots) { g.beginPath(); g.arc(s[0], s[1], 2.4, 0, 7); g.fill(); }
  });
}

function paintRock() {
  return paint(170, 110, function (g) {
    g.fillStyle = '#7d7f8c';
    g.beginPath(); g.moveTo(8, 106); g.lineTo(34, 44); g.lineTo(84, 18); g.lineTo(136, 40); g.lineTo(162, 106); g.closePath(); g.fill();
    g.fillStyle = '#9a9cab';
    g.beginPath(); g.moveTo(34, 44); g.lineTo(84, 18); g.lineTo(104, 60); g.lineTo(58, 78); g.closePath(); g.fill();
    g.fillStyle = '#5d5f6b';
    g.beginPath(); g.moveTo(104, 60); g.lineTo(136, 40); g.lineTo(162, 106); g.lineTo(112, 106); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,180,120,.35)';
    g.beginPath(); g.moveTo(84, 18); g.lineTo(136, 40); g.lineTo(118, 52); g.lineTo(80, 34); g.closePath(); g.fill();
  });
}

function paintUmbrella() {
  return paint(200, 190, function (g) {
    g.strokeStyle = '#e8e2d4'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(100, 188); g.lineTo(104, 66); g.stroke();
    const cols = ['#ff5d5d', '#fff3e0', '#14b8a6', '#fff3e0'];
    for (let i = 0; i < 8; i++) {
      g.fillStyle = cols[i % 4];
      g.beginPath(); g.moveTo(104, 30);
      g.arc(104, 78, 96, Math.PI + i * Math.PI / 8, Math.PI + (i + 1) * Math.PI / 8);
      g.closePath(); g.fill();
    }
    g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(104, 26, 8, 0, 7); g.fill();
    g.fillStyle = '#ff8fab'; rr(g, 40, 168, 52, 16, 6); g.fill();
    g.fillStyle = '#38bdf8'; rr(g, 112, 168, 52, 16, 6); g.fill();
  });
}

function paintTires() {
  return paint(130, 120, function (g) {
    const cols = ['#f43f5e', '#f8fafc', '#14b8a6'];
    for (let i = 0; i < 3; i++) {
      const y = 84 - i * 30;
      g.fillStyle = '#1c1d22'; rr(g, 14, y, 102, 34, 13); g.fill();
      g.fillStyle = cols[i]; rr(g, 14, y + 11, 102, 11, 5); g.fill();
      g.fillStyle = 'rgba(255,255,255,.16)'; rr(g, 22, y + 3, 86, 7, 3); g.fill();
    }
  });
}

function paintGrandstand() {
  return paint(460, 300, function (g) {
    // stand body
    g.fillStyle = '#334155'; g.fillRect(20, 120, 420, 180);
    const rows = ['#f43f5e', '#f59e0b', '#14b8a6', '#38bdf8', '#a78bfa'];
    for (let r = 0; r < 5; r++) {
      g.fillStyle = shade(rows[r], 0.55); g.fillRect(28, 128 + r * 33, 404, 30);
      for (let i = 0; i < 46; i++) {
        const x = 36 + i * 8.7 + ((r * 37 + i * 13) % 5);
        const y = 140 + r * 33 + ((i * 29 + r * 7) % 9);
        g.fillStyle = rows[(i + r) % 5];
        g.beginPath(); g.arc(x, y, 4.6, 0, 7); g.fill();
        g.fillStyle = '#f2c79b'; g.beginPath(); g.arc(x, y - 6, 3.2, 0, 7); g.fill();
      }
    }
    // roof + banner
    g.fillStyle = '#0f766e';
    g.beginPath(); g.moveTo(0, 118); g.lineTo(46, 58); g.lineTo(414, 58); g.lineTo(460, 118); g.closePath(); g.fill();
    g.fillStyle = '#14b8a6'; g.fillRect(46, 58, 368, 12);
    g.fillStyle = '#fff7e6'; rr(g, 86, 76, 288, 40, 8); g.fill();
    g.fillStyle = '#e11d63'; g.font = '900 30px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('SUNSET CAY GP', 230, 97);
    g.fillStyle = '#1e293b'; g.fillRect(34, 118, 10, 182); g.fillRect(416, 118, 10, 182);
  });
}

function paintBillboard(lines, bg, fg, accent) {
  return paint(380, 260, function (g) {
    g.fillStyle = '#3f3a33'; g.fillRect(66, 190, 16, 70); g.fillRect(298, 190, 16, 70);
    const gr = g.createLinearGradient(0, 10, 0, 200);
    gr.addColorStop(0, shade(bg, 1.2)); gr.addColorStop(1, shade(bg, 0.75));
    g.fillStyle = gr; rr(g, 8, 8, 364, 192, 16); g.fill();
    g.lineWidth = 8; g.strokeStyle = accent; rr(g, 14, 14, 352, 180, 12); g.stroke();
    g.fillStyle = fg; g.textAlign = 'center';
    g.font = '900 58px Arial'; g.fillText(lines[0], 190, 96);
    g.font = '900 40px Arial'; g.fillStyle = accent; g.fillText(lines[1], 190, 156);
  });
}

function paintGantry() {
  return paint(900, 330, function (g) {
    for (const x of [26, 838]) {
      g.fillStyle = '#26303f'; rr(g, x, 60, 36, 270, 8); g.fill();
      g.fillStyle = '#f43f5e'; g.fillRect(x, 120, 36, 26); g.fillRect(x, 210, 36, 26);
    }
    const gr = g.createLinearGradient(0, 0, 0, 118);
    gr.addColorStop(0, '#7c2d5e'); gr.addColorStop(1, '#e11d63');
    g.fillStyle = gr; rr(g, 8, 6, 884, 112, 18); g.fill();
    g.lineWidth = 6; g.strokeStyle = '#ffd23f'; rr(g, 16, 14, 868, 96, 14); g.stroke();
    g.fillStyle = '#fff7e6'; g.font = '900 64px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('★ SUNSET CAY GP ★', 450, 64);
    // start lights
    for (let i = 0; i < 5; i++) {
      g.fillStyle = '#14151a'; g.beginPath(); g.arc(370 + i * 40, 146, 17, 0, 7); g.fill();
      g.fillStyle = i < 3 ? '#ff3b30' : '#3a3d46';
      g.beginPath(); g.arc(370 + i * 40, 146, 12, 0, 7); g.fill();
    }
  });
}

function paintLighthouse() {
  return paint(200, 460, function (g) {
    g.fillStyle = '#6b7280';
    g.beginPath(); g.moveTo(10, 460); g.lineTo(52, 392); g.lineTo(150, 392); g.lineTo(192, 460); g.closePath(); g.fill();
    for (let i = 0; i < 5; i++) {
      g.fillStyle = i % 2 ? '#e11d48' : '#fff7e6';
      const y = 392 - (i + 1) * 58, wTop = 62 - i * 4, wBot = 66 - i * 4;
      g.beginPath();
      g.moveTo(100 - wBot / 2, y + 58); g.lineTo(100 - wTop / 2, y);
      g.lineTo(100 + wTop / 2, y); g.lineTo(100 + wBot / 2, y + 58);
      g.closePath(); g.fill();
    }
    g.fillStyle = '#26303f'; rr(g, 66, 66, 68, 40, 6); g.fill();
    g.fillStyle = '#ffe27a'; g.beginPath(); g.arc(100, 86, 15, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,226,122,.4)';
    g.beginPath(); g.moveTo(112, 78); g.lineTo(198, 52); g.lineTo(198, 112); g.closePath(); g.fill();
    g.fillStyle = '#e11d48';
    g.beginPath(); g.moveTo(58, 68); g.lineTo(100, 26); g.lineTo(142, 68); g.closePath(); g.fill();
  });
}

function paintSailboat() {
  return paint(220, 240, function (g) {
    g.strokeStyle = '#5b4632'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(110, 226); g.lineTo(110, 30); g.stroke();
    g.fillStyle = '#fff7e6';
    g.beginPath(); g.moveTo(116, 36); g.lineTo(116, 190); g.lineTo(188, 190); g.closePath(); g.fill();
    g.fillStyle = '#ffb3c7';
    g.beginPath(); g.moveTo(104, 52); g.lineTo(104, 190); g.lineTo(44, 190); g.closePath(); g.fill();
    g.fillStyle = '#0e7490';
    g.beginPath(); g.moveTo(28, 198); g.lineTo(196, 198); g.lineTo(172, 230); g.lineTo(56, 230); g.closePath(); g.fill();
    g.fillStyle = '#ffd23f'; g.fillRect(28, 198, 168, 8);
  });
}

function paintBalloon() {
  return paint(240, 320, function (g) {
    const cols = ['#e11d63', '#ffd23f', '#14b8a6', '#fff7e6'];
    for (let i = 0; i < 8; i++) {
      g.fillStyle = cols[i % 4];
      g.beginPath();
      g.ellipse(120, 112, 104 * Math.abs(Math.cos(i * Math.PI / 8)) + 8, 108, 0, 0, 7);
      g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,.28)';
    g.beginPath(); g.ellipse(84, 70, 30, 52, -0.4, 0, 7); g.fill();
    g.strokeStyle = '#5b4632'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(84, 196); g.lineTo(100, 252); g.stroke();
    g.beginPath(); g.moveTo(156, 196); g.lineTo(140, 252); g.stroke();
    g.fillStyle = '#8a5a34'; rr(g, 96, 252, 48, 40, 6); g.fill();
    g.fillStyle = '#6b4423'; g.fillRect(96, 264, 48, 6);
  });
}

function paintBunting() {
  return paint(90, 260, function (g) {
    g.fillStyle = '#26303f'; g.fillRect(40, 30, 9, 230);
    const cols = ['#e11d63', '#ffd23f', '#14b8a6', '#38bdf8', '#ff8fab'];
    for (let i = 0; i < 5; i++) {
      g.fillStyle = cols[i];
      const y = 36 + i * 34;
      g.beginPath(); g.moveTo(49, y); g.lineTo(88, y + 12); g.lineTo(49, y + 26); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(40, y + 12); g.lineTo(2, y + 24); g.lineTo(40, y + 38); g.closePath(); g.fill();
    }
    g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(44, 24, 10, 0, 7); g.fill();
  });
}

function paintFlag() {
  return paint(90, 200, function (g) {
    g.fillStyle = '#e8e2d4'; g.fillRect(12, 26, 7, 174);
    g.fillStyle = '#14b8a6';
    g.beginPath(); g.moveTo(19, 28); g.quadraticCurveTo(56, 18, 84, 34);
    g.quadraticCurveTo(56, 52, 19, 62); g.closePath(); g.fill();
    g.fillStyle = '#fff7e6'; g.font = '900 24px Arial'; g.textAlign = 'center';
    g.fillText('»', 48, 52);
  });
}

function paintItemBox() {
  return paint(150, 150, function (g) {
    const gr = g.createRadialGradient(75, 66, 8, 75, 75, 78);
    gr.addColorStop(0, 'rgba(255,240,170,.95)');
    gr.addColorStop(0.55, 'rgba(255,170,60,.85)');
    gr.addColorStop(1, 'rgba(255,120,40,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(75, 75, 76, 0, 7); g.fill();
    // isometric crate
    g.fillStyle = '#ffb020';
    g.beginPath(); g.moveTo(75, 26); g.lineTo(122, 52); g.lineTo(75, 78); g.lineTo(28, 52); g.closePath(); g.fill();
    g.fillStyle = '#e07b1f';
    g.beginPath(); g.moveTo(28, 52); g.lineTo(75, 78); g.lineTo(75, 128); g.lineTo(28, 102); g.closePath(); g.fill();
    g.fillStyle = '#c85f12';
    g.beginPath(); g.moveTo(122, 52); g.lineTo(75, 78); g.lineTo(75, 128); g.lineTo(122, 102); g.closePath(); g.fill();
    g.fillStyle = '#fff7e6'; g.font = '900 52px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('?', 75, 92);
    g.fillStyle = '#fff';
    for (const s of [[30, 30], [120, 36], [104, 122], [40, 118]]) {
      g.beginPath();
      g.moveTo(s[0], s[1] - 9); g.lineTo(s[0] + 3, s[1] - 3); g.lineTo(s[0] + 9, s[1]);
      g.lineTo(s[0] + 3, s[1] + 3); g.lineTo(s[0], s[1] + 9); g.lineTo(s[0] - 3, s[1] + 3);
      g.lineTo(s[0] - 9, s[1]); g.lineTo(s[0] - 3, s[1] - 3);
      g.closePath(); g.fill();
    }
  });
}

function paintBanana() {
  return paint(110, 90, function (g) {
    g.lineCap = 'round';
    for (const a of [-0.9, -0.3, 0.35, 0.95]) {
      g.strokeStyle = '#f7c948'; g.lineWidth = 15;
      g.beginPath(); g.moveTo(55, 30);
      g.quadraticCurveTo(55 + Math.sin(a) * 34, 52, 55 + Math.sin(a) * 46, 76);
      g.stroke();
      g.strokeStyle = '#ffe27a'; g.lineWidth = 6;
      g.beginPath(); g.moveTo(55, 30);
      g.quadraticCurveTo(55 + Math.sin(a) * 32, 50, 55 + Math.sin(a) * 43, 72);
      g.stroke();
    }
    g.fillStyle = '#8a5a34'; rr(g, 48, 12, 14, 20, 5); g.fill();
  });
}

function paintRocket() {
  return paint(90, 170, function (g) {
    const gr = g.createLinearGradient(20, 0, 70, 0);
    gr.addColorStop(0, '#cbd5e1'); gr.addColorStop(0.5, '#ffffff'); gr.addColorStop(1, '#94a3b8');
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(45, 4); g.quadraticCurveTo(72, 44, 70, 104);
    g.lineTo(20, 104); g.quadraticCurveTo(18, 44, 45, 4); g.closePath(); g.fill();
    g.fillStyle = '#e11d48'; g.fillRect(21, 84, 48, 14);
    g.fillStyle = '#38bdf8'; g.beginPath(); g.arc(45, 56, 13, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(40, 51, 5, 0, 7); g.fill();
    g.fillStyle = '#e11d48';
    g.beginPath(); g.moveTo(22, 92); g.lineTo(2, 130); g.lineTo(24, 124); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(68, 92); g.lineTo(88, 130); g.lineTo(66, 124); g.closePath(); g.fill();
    const fg = g.createLinearGradient(0, 108, 0, 168);
    fg.addColorStop(0, '#fff3b0'); fg.addColorStop(0.5, '#ff9a3f'); fg.addColorStop(1, 'rgba(255,80,40,0)');
    g.fillStyle = fg;
    g.beginPath(); g.moveTo(30, 108); g.lineTo(60, 108); g.lineTo(45, 168); g.closePath(); g.fill();
  });
}

const RACERS = [
  { name: 'YOU',   body: '#e11d48', accent: '#ffd23f' },
  { name: 'Kai',   body: '#0ea5e9', accent: '#ffffff' },
  { name: 'Mira',  body: '#a855f7', accent: '#fde68a' },
  { name: 'Rex',   body: '#22c55e', accent: '#052e16' },
  { name: 'Luna',  body: '#f8fafc', accent: '#e11d63' },
  { name: 'Bolt',  body: '#f59e0b', accent: '#1e293b' },
  { name: 'Suki',  body: '#14b8a6', accent: '#fff7e6' },
  { name: 'Vex',   body: '#312e81', accent: '#38bdf8' }
];

function buildSprites() {
  return {
    karts: RACERS.map(function (r, i) { return paintKart(r.body, r.accent, i + 1); }),
    palm: paintPalm(),
    bush: paintBush(),
    rock: paintRock(),
    umbrella: paintUmbrella(),
    tires: paintTires(),
    grandstand: paintGrandstand(),
    boardSunset: paintBillboard(['SUNSET', 'CAY GP'], '#7c2d5e', '#fff7e6', '#ffd23f'),
    boardTurbo: paintBillboard(['TURBO', 'COLA ★'], '#0e7490', '#ffffff', '#ffd23f'),
    boardDrift: paintBillboard(['DRIFT!', '★ BOOST ★'], '#b45309', '#fff7e6', '#7df3ff'),
    gantry: paintGantry(),
    lighthouse: paintLighthouse(),
    sailboat: paintSailboat(),
    balloon: paintBalloon(),
    bunting: paintBunting(),
    flag: paintFlag(),
    itemBox: paintItemBox(),
    banana: paintBanana(),
    rocket: paintRocket()
  };
}

// World-width each sprite kind spans, in road half-widths (for projection).
const SPRITE_WIDTH = {
  palm: 0.62, bush: 0.55, rock: 0.5, umbrella: 0.55, tires: 0.38,
  grandstand: 2.5, boardSunset: 1.5, boardTurbo: 1.5, boardDrift: 1.5,
  gantry: 2.7, lighthouse: 0.9, sailboat: 1.1, balloon: 1.2,
  bunting: 0.3, flag: 0.3, itemBox: 0.34, banana: 0.3, rocket: 0.3
};

window.KART.sprites = { buildSprites: buildSprites, RACERS: RACERS, SPRITE_WIDTH: SPRITE_WIDTH, shade: shade };
