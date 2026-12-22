// main.js — Sunset Cay GP boot, input (keyboard / mouse / touch), game
// states (countdown, race, finish, menu), HUD, demo driver handover,
// screenshot staging (?shot=cover|start|play|finish) and self-test hooks.
'use strict';
(function () {
  const T = window.KART.track;
  const canvas = document.getElementById('game');
  const minimap = document.getElementById('minimap');
  const sprites = window.KART.sprites.buildSprites();
  const renderer = window.KART.render.createRenderer(canvas, sprites);
  const audio = window.KART.audio.makeAudio();
  const segs = T.buildTrack();
  const outline = T.trackOutline(segs);
  const rng = T.mulberry(987654321);

  const el = {};
  for (const id of ['pos', 'lap', 'timer', 'bestLap', 'standings', 'msg', 'count',
    'itemBox', 'itemIcon', 'itemName', 'speed', 'driftFill', 'demoBanner',
    'menu', 'finish', 'finishTitle', 'finishSub', 'podium', 'soundBtn']) {
    el[id] = document.getElementById(id);
  }

  const ITEM_UI = {
    turbo: ['⚡', 'TURBO'], banana: ['🍌', 'BANANA'],
    shield: ['🛡️', 'SHIELD'], rocket: ['🚀', 'ROCKET']
  };
  const RACERS = window.KART.sprites.RACERS;

  let race = null;
  let mode = 'countdown';           // countdown | race | finish
  let countT = 0, lastCountShown = 9;
  let paused = false, menuOpen = false;
  let humanDriving = false;
  let shotFrozen = false;           // staged screenshot: hold the composition
  let view = { time: 0, skyOff: 0, hillOff: 0, confetti: [], hidePlayer: false };
  let msgUntil = 0, standingsAt = 0;

  const keys = {};
  const touch = {};
  let mouseSteer = 0, mouseSteerAt = -99, itemQueued = false;

  function fmtTime(t) {
    if (!t && t !== 0) return '—';
    const m = Math.floor(t / 60), s = t - m * 60;
    return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
  }
  function ordinal(n) {
    return n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
  }

  function showMsg(text, seconds) {
    el.msg.textContent = text;
    el.msg.style.opacity = '1';
    msgUntil = view.time + (seconds || 1.6);
  }

  function newRace() {
    race = window.KART.race.createRace(segs, rng);
    mode = 'countdown';
    countT = 0; lastCountShown = 9;
    paused = false; menuOpen = false;
    view.confetti = [];
    el.finish.classList.remove('show');
    el.menu.classList.remove('show');
    el.count.textContent = '';
    updateHud(true);
  }

  function spawnConfetti() {
    const colors = ['#ffd23f', '#ff5d8f', '#14b8a6', '#38bdf8', '#ff8a5c', '#a78bfa'];
    for (let i = 0; i < 150; i++) {
      view.confetti.push({
        x: Math.random() * canvas.clientWidth,
        y: -30 - Math.random() * canvas.clientHeight * 0.55,
        vx: (Math.random() - 0.5) * 46, vy: 90 + Math.random() * 150,
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 9,
        s: 8 + Math.random() * 9, color: colors[i % colors.length]
      });
    }
  }

  function handleEvents() {
    for (const ev of race.events) {
      if (ev.type === 'pickup') { audio.pickup(); el.itemBox.classList.remove('pop'); void el.itemBox.offsetWidth; el.itemBox.classList.add('pop'); }
      else if (ev.type === 'itemReady') showMsg(ITEM_UI[ev.data.item][0] + ' ' + ITEM_UI[ev.data.item][1] + '!', 1.1);
      else if (ev.type === 'boost') { audio.boost(); showMsg(ev.data.tier >= 2 ? '🔥 GOLD DRIFT BOOST!' : '💨 BOOST!', 1.1); }
      else if (ev.type === 'pad') { audio.boost(); showMsg('⚡ BOOST PAD!', 0.9); }
      else if (ev.type === 'driftTier') { if (ev.data.tier === 2) showMsg('✨ GOLD SPARKS — RELEASE!', 0.9); }
      else if (ev.type === 'spin') { audio.spin(); showMsg('🍌 SPUN OUT!', 1.5); }
      else if (ev.type === 'rivalSpin') showMsg(ev.data.name + ' spun out!', 1.2);
      else if (ev.type === 'rocketHit') showMsg('🚀 ' + ev.data.name + ' got rocketed!', 1.4);
      else if (ev.type === 'rocket') audio.rocket();
      else if (ev.type === 'shield') showMsg('🛡️ SHIELD UP!', 1.1);
      else if (ev.type === 'shieldBlock') { audio.bump(); showMsg('🛡️ SHIELD BLOCKED IT!', 1.4); }
      else if (ev.type === 'bump') audio.bump();
      else if (ev.type === 'causeway') showMsg('🌊 CAUSEWAY SHORTCUT!', 1.5);
      else if (ev.type === 'lap') { audio.lap(); showMsg('🏁 LAP ' + ev.data.lap + ' / ' + T.LAPS, 1.6); }
      else if (ev.type === 'finalLap') { audio.lap(); showMsg('🔔 FINAL LAP!', 1.9); }
      else if (ev.type === 'finish') onFinish(ev.data.place);
    }
    race.events.length = 0;
  }

  function onFinish(place) {
    mode = 'finish';
    audio.fanfare();
    spawnConfetti();
    const p = race.player;
    el.finishTitle.textContent = place === 1 ? '🏆 YOU WIN!' : '🏁 ' + ordinal(place).toUpperCase() + ' PLACE';
    el.finishSub.textContent = 'Sunset Cay GP · total ' + fmtTime(p.finishT) +
      ' · best lap ' + fmtTime(p.bestLap);
    renderPodium();
    setTimeout(function () { el.finish.classList.add('show'); }, 650);
  }

  function renderPodium() {
    const order = race.standings();
    el.podium.innerHTML = order.map(function (k, i) {
      const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : (i + 1) + '.';
      const time = k.finished ? fmtTime(k.finishT)
        : '+' + Math.max(0, (T.LAPS * race.trackLen - k.totalZ) / 9500).toFixed(1) + 's';
      return '<div class="' + (k.isPlayer ? 'me' : '') + '">' + medal +
        ' <span class="dot" style="background:' + RACERS[k.idx].body + '"></span>' +
        k.name + '<span class="time">' + time + '</span></div>';
    }).join('');
  }

  function updateHud(force) {
    const p = race.player;
    const order = race.standings();
    const place = order.indexOf(p) + 1;
    el.pos.innerHTML = place + '<small>/8</small>';
    el.lap.textContent = 'LAP ' + p.lap + '/' + T.LAPS;
    el.timer.textContent = fmtTime(race.raceT);
    el.bestLap.textContent = p.bestLap ? 'BEST ' + fmtTime(p.bestLap) : '';
    el.speed.textContent = String(Math.round(Math.abs(p.speed) / 12000 * 132));
    el.driftFill.style.width = Math.min(100, p.driftCharge / 1.15 * 100) + '%';
    if (p.itemRollT > 0) {
      const icons = ['⚡', '🍌', '🛡️', '🚀'];
      el.itemIcon.textContent = icons[Math.floor(view.time * 14) % 4];
      el.itemName.textContent = '···';
    } else if (p.item) {
      el.itemIcon.textContent = ITEM_UI[p.item][0];
      el.itemName.textContent = ITEM_UI[p.item][1];
    } else {
      el.itemIcon.textContent = '·';
      el.itemName.textContent = 'NO ITEM';
    }
    el.demoBanner.style.display = humanDriving ? 'none' : 'block';
    if (force || view.time - standingsAt > 0.16) {
      standingsAt = view.time;
      const leader = order[0];
      el.standings.innerHTML = order.map(function (k, i) {
        const gap = i === 0 ? '' :
          '<span class="gap">+' + ((leader.totalZ - k.totalZ) / 10500).toFixed(1) + '</span>';
        return '<div class="' + (k.isPlayer ? 'me' : '') + '">' + (i + 1) +
          ' <span class="dot" style="background:' + RACERS[k.idx].body + '"></span>' +
          k.name + gap + '</div>';
      }).join('');
      if (mode === 'finish') renderPodium();
    }
    if (view.time > msgUntil) el.msg.style.opacity = '0';
  }

  function readInput() {
    if (!humanDriving) return race.demoInput();
    const input = {
      left: !!(keys.ArrowLeft || keys.KeyA || touch.left),
      right: !!(keys.ArrowRight || keys.KeyD || touch.right),
      up: !!(keys.ArrowUp || keys.KeyW || touch.up),
      down: !!(keys.ArrowDown || keys.KeyS || touch.down),
      drift: !!(keys.Space || keys.ShiftLeft || keys.ShiftRight || touch.drift),
      itemPressed: itemQueued || !!touch.itemPressed
    };
    if (!input.left && !input.right && view.time - mouseSteerAt < 2.5) {
      if (mouseSteer < -0.22) input.left = true;
      else if (mouseSteer > 0.22) input.right = true;
    }
    itemQueued = false; touch.itemPressed = false;
    return input;
  }

  function takeWheel() {
    if (!humanDriving) {
      humanDriving = true;
      showMsg('🏎️ YOU HAVE THE WHEEL!', 1.4);
    }
  }

  function step(dt) {
    view.time += dt;
    if (shotFrozen) {
      for (const c of view.confetti) {
        c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt;
        if (c.y > canvas.clientHeight + 30) { c.y = -30; c.x = Math.random() * canvas.clientWidth; }
      }
      updateHud(false);
      return;
    }
    if (mode === 'countdown') {
      countT += dt;
      const shown = countT < 0.9 ? 3 : countT < 1.8 ? 2 : countT < 2.7 ? 1 : 0;
      if (shown !== lastCountShown) {
        lastCountShown = shown;
        el.count.textContent = shown === 0 ? 'GO!' : String(shown);
        audio.beep(shown === 0);
        if (shown === 0) {
          mode = 'race';
          setTimeout(function () { el.count.textContent = ''; }, 750);
        }
      }
      race.player.steerVis *= 0.9;
    } else {
      race.update(dt, readInput());
      handleEvents();
    }
    const p = race.player;
    const seg = race.segAt(p.totalZ);
    const speedPct = p.speed / 12000;
    view.skyOff += seg.curve * speedPct * dt * 16;
    view.hillOff += seg.curve * speedPct * dt * 52;
    audio.engine(Math.abs(speedPct), p.drifting, p.boostT > 0);
    for (const c of view.confetti) {
      c.x += c.vx * dt + Math.sin(view.time * 3 + c.rot) * 22 * dt;
      c.y += c.vy * dt; c.rot += c.vr * dt;
      if (c.y > canvas.clientHeight + 30) { c.y = -30; c.x = Math.random() * canvas.clientWidth; }
    }
    updateHud(false);
  }

  let lastTs = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
    lastTs = ts;
    if (!paused && !menuOpen) step(dt);
    renderer.draw(race, view);
    renderer.drawMinimap(minimap, race, outline);
  }

  // --- input wiring ---------------------------------------------------------
  window.addEventListener('keydown', function (e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code))
      e.preventDefault();
    keys[e.code] = true;
    if (e.code === 'KeyP') paused = !paused;
    else if (e.code === 'KeyR') { takeWheel(); newRace(); }
    else if (e.code === 'KeyM' || e.code === 'Escape') toggleMenu();
    else if (e.code === 'KeyE' || e.code === 'Enter') { takeWheel(); itemQueued = true; }
    else takeWheel();
  });
  window.addEventListener('keyup', function (e) { keys[e.code] = false; });
  canvas.addEventListener('mousemove', function (e) {
    mouseSteer = (e.clientX / window.innerWidth) * 2 - 1;
    mouseSteerAt = view.time;
  });
  canvas.addEventListener('mousedown', function () { takeWheel(); itemQueued = true; });
  for (const btn of document.querySelectorAll('#touch button')) {
    const k = btn.getAttribute('data-k');
    btn.addEventListener('pointerdown', function (e) {
      e.preventDefault(); takeWheel();
      if (k === 'item') touch.itemPressed = true; else touch[k] = true;
    });
    btn.addEventListener('pointerup', function () { touch[k] = false; });
    btn.addEventListener('pointerleave', function () { touch[k] = false; });
  }
  function toggleMenu() {
    menuOpen = !menuOpen;
    el.menu.classList.toggle('show', menuOpen);
  }
  document.getElementById('menuBtn').addEventListener('click', toggleMenu);
  document.getElementById('resumeBtn').addEventListener('click', function () { takeWheel(); toggleMenu(); });
  document.getElementById('menuRestartBtn').addEventListener('click', function () { takeWheel(); newRace(); });
  document.getElementById('pauseBtn').addEventListener('click', function () { paused = !paused; });
  document.getElementById('restartBtn').addEventListener('click', function () { takeWheel(); newRace(); });
  document.getElementById('againBtn').addEventListener('click', function () { takeWheel(); newRace(); });
  el.soundBtn.addEventListener('click', function () {
    const on = audio.toggle();
    el.soundBtn.textContent = on ? '🔊 Sound' : '🔇 Sound';
  });
  window.addEventListener('resize', renderer.resize);

  // --- screenshot staging + self-test hooks ---------------------------------
  function seedSparks(base, x, colors, count) {
    for (let i = 0; i < count; i++) {
      race.particles.push({
        z: base - 140 + Math.random() * 820,
        x: x + (Math.random() - 0.5) * 1.05,
        y: 24 + Math.random() * 190, vz: 0, vx: 0, vy: 0,
        life: 9, maxLife: 9, color: colors[i % colors.length],
        size: 22 + Math.random() * 40
      });
    }
  }

  function stageShot(name) {
    const p = race.player;
    shotFrozen = true;
    humanDriving = true;            // no demo banner in the staged frame
    if (name === 'start') {
      mode = 'countdown'; countT = 0.2; lastCountShown = 3;
      el.count.textContent = '3';
      p.totalZ -= 1150; p.x = 0.12;   // frame the whole grid + gantry
      updateHud(true);
      return;
    }
    mode = 'race';
    el.count.textContent = '';
    if (name === 'cover') {
      // Lap 2 on the home straight: gantry + grandstands ahead, pack in
      // front, boost flames lit, turbo in the item slot.
      const base = race.trackLen + 1000 * T.SEG_LEN;
      p.totalZ = base; p.x = -0.18; p.speed = 12400; p.boostT = 2.4;
      seedSparks(base, p.x, ['#ff9a3f', '#ffd23f', '#ff6ec7'], 26);
      p.item = 'turbo'; p.lap = 2; p.bestLap = 21.4; p.lapStartT = 0;
      race.raceT = 33.6;
      const spots = [[3200, -0.5], [2550, 0.42], [2000, -0.08], [1500, 0.6],
        [1050, -0.62], [700, 0.3], [-950, 0.58]];
      race.rivals.forEach(function (r, i) {
        r.totalZ = base + spots[i][0]; r.x = spots[i][1]; r.speed = 11200;
      });
      showMsg('🏁 LAP 2 / 3', 3);
    } else if (name === 'play') {
      // Beach run: drifting with gold sparks toward the item boxes,
      // shield bubble up, banana waiting on the racing line.
      const base = 702 * T.SEG_LEN;
      p.totalZ = base; p.x = 0.34; p.speed = 10900;
      p.drifting = true; p.driftDir = 1; p.driftCharge = 1.3; p.driftTier = 2;
      p.shieldT = 9; p.item = 'rocket'; p.lap = 1;
      race.raceT = 14.2;
      const spots = [[3300, -0.4], [2400, 0.5], [1250, -0.55], [760, 0.15],
        [-650, -0.5], [-1250, 0.45], [-1900, -0.1]];
      race.rivals.forEach(function (r, i) {
        r.totalZ = base + spots[i][0]; r.x = spots[i][1]; r.speed = 10600;
      });
      race.bananas.push({ totalZ: base + 2100, x: -0.18, owner: 3, born: 0 });
      seedSparks(base, p.x, ['#ffd23f', '#ff6ec7', '#7df3ff'], 44);
      showMsg('✨ GOLD SPARKS — RELEASE!', 3);
    } else if (name === 'finish') {
      const base = T.LAPS * race.trackLen + 900;
      p.totalZ = base; p.x = 0; p.speed = 7200;
      p.finished = true; p.finishT = 64.8; p.bestLap = 20.9; p.lap = T.LAPS;
      race.raceT = 64.8; race.finished = true; race.playerPlace = 1;
      race.rivals.forEach(function (r, i) {
        r.totalZ = base - 2600 - i * 1900;
        r.x = (i % 2 ? 0.45 : -0.45); r.speed = 9800;
        if (i < 2) { r.finished = true; r.finishT = 66.1 + i * 1.7; }
      });
      mode = 'finish';
      el.finishTitle.textContent = '🏆 YOU WIN!';
      el.finishSub.textContent = 'Sunset Cay GP · total ' + fmtTime(p.finishT) +
        ' · best lap ' + fmtTime(p.bestLap);
      renderPodium();
      el.finish.classList.add('show');
      spawnConfetti();
      for (const c of view.confetti) c.y = Math.random() * canvas.clientHeight * 0.8;
    }
    updateHud(true);
  }

  newRace();
  renderer.resize();
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (shot) stageShot(shot);
  requestAnimationFrame(frame);

  window.__kart = {
    get state() { return mode; },
    raceT: function () { return race.raceT; },
    standings: function () {
      return race.standings().map(function (k) {
        return {
          short: k.name, lap: k.isPlayer ? k.lap :
            Math.min(T.LAPS, Math.floor(k.totalZ / race.trackLen) + 1),
          finished: k.finished, finishT: k.finishT || 0, progress: k.totalZ
        };
      });
    },
    fastForward: function (seconds) {
      if (mode === 'countdown') { mode = 'race'; el.count.textContent = ''; }
      const dt = 1 / 30;
      for (let t = 0; t < seconds; t += dt) {
        view.time += dt;
        race.update(dt, race.demoInput());
        handleEvents();
        if (mode === 'finish' && t > 4) {
          if (race.rivals.every(function (r) { return r.finished; })) break;
        }
      }
      updateHud(true);
      renderer.draw(race, view);
    }
  };
})();
