// race.js — Sunset Cay GP simulation: player kart physics with drift-boost,
// seven AI rivals with rubber-banding, items (turbo / banana / shield /
// rocket), boost pads, the causeway shortcut, laps and standings.
'use strict';
window.KART = window.KART || {};

const MAX_SPEED = 12000;          // world units per second
const BOOST_SPEED = 16500;
const OFFROAD_MAX = 4300;
const ACCEL = 5600;
const BRAKE = 11500;
const ITEMS = ['turbo', 'banana', 'shield', 'rocket'];

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }

function createRace(segs, rng) {
  const T = window.KART.track;
  const N = segs.length;
  const trackLen = N * T.SEG_LEN;
  const racers = window.KART.sprites.RACERS;

  const state = {
    segs: segs, N: N, trackLen: trackLen, raceT: 0,
    events: [], bananas: [], rockets: [], particles: [],
    finished: false, playerPlace: 8, causewayMsgAt: -99
  };

  function gridSlot(slot) {           // slot 0 = pole, two karts per row
    return { z: -350 - Math.floor(slot / 2) * 780, x: slot % 2 === 0 ? -0.46 : 0.46 };
  }

  const pSlot = gridSlot(7);          // player starts 8th: the whole grid ahead
  state.player = {
    isPlayer: true, idx: 0, name: racers[0].name,
    totalZ: pSlot.z, x: pSlot.x, speed: 0, steerVis: 0,
    item: null, itemRollT: 0, shieldT: 0, boostT: 0, spinT: 0,
    drifting: false, driftDir: 0, driftCharge: 0, driftTier: 0,
    lap: 1, lapStartT: 0, bestLap: 0, lastLapT: 0,
    finished: false, finishT: 0, offroad: false, onCauseway: false,
    bumpCd: 0, padSeg: -1
  };

  const skills = [0.962, 0.948, 0.936, 0.924, 0.912, 0.9, 0.888];
  state.rivals = skills.map(function (skill, i) {
    const slot = gridSlot(i);
    return {
      isPlayer: false, idx: i + 1, name: racers[i + 1].name,
      totalZ: slot.z, x: slot.x, speed: 0, skill: skill,
      lanePhase: rng() * 6.28, spinT: 0, finished: false, finishT: 0,
      dropTimer: 8 + rng() * 9, wobble: rng() * 6.28
    };
  });

  function segAt(totalZ) {
    const z = ((totalZ % trackLen) + trackLen) % trackLen;
    return segs[Math.floor(z / T.SEG_LEN) % N];
  }
  function curveAhead(totalZ, dist) { return segAt(totalZ + dist).curve; }
  state.segAt = segAt;

  function emit(type, data) { state.events.push({ type: type, data: data || {} }); }

  function spawnParticles(z, x, count, color, spread, up) {
    for (let i = 0; i < count; i++) {
      state.particles.push({
        z: z - rng() * 160, x: x + (rng() - 0.5) * 0.3,
        y: 30 + rng() * 60, vz: -900 - rng() * 1400,
        vx: (rng() - 0.5) * spread, vy: up * (0.4 + rng()),
        life: 0.45 + rng() * 0.4, maxLife: 0.85, color: color,
        size: 26 + rng() * 44
      });
    }
    if (state.particles.length > 420) state.particles.splice(0, state.particles.length - 420);
  }

  function standings() {
    const all = [state.player].concat(state.rivals);
    return all.slice().sort(function (a, b) {
      if (a.finished && b.finished) return a.finishT - b.finishT;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.totalZ - a.totalZ;
    });
  }
  state.standings = standings;

  function useItem() {
    const p = state.player;
    if (!p.item || p.spinT > 0 || p.finished) return;
    const item = p.item; p.item = null;
    if (item === 'turbo') { p.boostT = Math.max(p.boostT, 1.7); emit('boost', { item: true }); }
    else if (item === 'shield') { p.shieldT = 14; emit('shield'); }
    else if (item === 'banana') {
      state.bananas.push({ totalZ: p.totalZ - 520, x: p.x, owner: 0, born: state.raceT });
      emit('drop');
    } else if (item === 'rocket') {
      state.rockets.push({ totalZ: p.totalZ + 420, x: p.x, speed: MAX_SPEED * 1.45 });
      emit('rocket');
    }
  }
  state.useItem = useItem;

  function spinKart(k, byBanana) {
    if (k.isPlayer && k.shieldT > 0) {
      k.shieldT = 0; emit('shieldBlock'); return;
    }
    k.spinT = k.isPlayer ? 1.25 : 1.7;
    emit(k.isPlayer ? 'spin' : 'rivalSpin', { name: k.name, banana: !!byBanana });
  }

  function updatePlayer(dt, input) {
    const p = state.player;
    const seg = segAt(p.totalZ);
    const speedPct = p.speed / MAX_SPEED;
    const steer = (input.left ? -1 : 0) + (input.right ? 1 : 0);
    p.steerVis = lerp(p.steerVis, steer, Math.min(1, dt * 9));

    // drift: hold drift while steering at speed, release for the boost
    const wantDrift = input.drift && steer !== 0 && p.speed > MAX_SPEED * 0.42 && p.spinT <= 0;
    if (wantDrift && !p.drifting) { p.drifting = true; p.driftDir = steer; p.driftCharge = 0; p.driftTier = 0; }
    if (p.drifting) {
      if (!input.drift || p.speed < MAX_SPEED * 0.3) {
        if (p.driftTier >= 1) {
          p.boostT = Math.max(p.boostT, p.driftTier >= 2 ? 1.35 : 0.75);
          emit('boost', { drift: true, tier: p.driftTier });
        }
        p.drifting = false; p.driftCharge = 0; p.driftTier = 0;
      } else {
        p.driftCharge += dt * (steer === p.driftDir ? 1 : 0.45);
        const tier = p.driftCharge >= 1.15 ? 2 : p.driftCharge >= 0.5 ? 1 : 0;
        if (tier > p.driftTier) { p.driftTier = tier; emit('driftTier', { tier: tier }); }
        spawnParticles(p.totalZ - 300, p.x, 3, tier >= 2 ? '#ffd23f' : tier >= 1 ? '#ff6ec7' : '#7df3ff', 1.6, 260);
      }
    }

    const steerRate = 2.35 * (p.drifting ? 1.5 : 1);
    if (p.spinT > 0) {
      p.spinT -= dt;
      p.speed = Math.max(0, p.speed - BRAKE * 0.75 * dt);
    } else {
      p.x += steer * steerRate * speedPct * dt;
      // centrifugal push out of the bend (causeway cut softens it)
      const push = p.onCauseway ? 0.13 : 0.34;
      p.x -= seg.curve * speedPct * speedPct * push * dt;
    }

    // surface: asphalt, causeway strip, or sand
    p.onCauseway = seg.causeway === 1 && p.x > 1.0 && p.x < 1.9;
    p.offroad = Math.abs(p.x) > 1.02 && !p.onCauseway;
    if (p.onCauseway && state.raceT - state.causewayMsgAt > 14) {
      state.causewayMsgAt = state.raceT; emit('causeway');
    }
    if (p.offroad && p.speed > 2500) spawnParticles(p.totalZ - 260, p.x, 2, '#e8c98f', 2.2, 380);

    // speed
    let top = p.boostT > 0 ? BOOST_SPEED : MAX_SPEED;
    if (p.onCauseway) top *= 1.05;
    if (p.offroad) top = Math.min(top, OFFROAD_MAX);
    if (p.spinT <= 0) {
      if (input.up) p.speed += ACCEL * (1 - p.speed / (top * 1.25)) * dt;
      else if (input.down) p.speed -= BRAKE * dt;
      else p.speed -= 2400 * dt;
      if (p.boostT > 0) p.speed += 9000 * dt;
    }
    p.speed = clamp(p.speed, input.down ? -2600 : 0, BOOST_SPEED);
    if (p.speed > top) p.speed = Math.max(top, p.speed - 5200 * dt);
    if (p.boostT > 0) {
      p.boostT -= dt;
      spawnParticles(p.totalZ - 380, p.x, 2, '#ff9a3f', 0.7, 120);
    }
    if (p.shieldT > 0) p.shieldT -= dt;
    if (p.bumpCd > 0) p.bumpCd -= dt;

    // barriers at the sand's edge
    if (p.x < -2.25 || p.x > 2.25) {
      p.x = clamp(p.x, -2.25, 2.25);
      if (p.speed > 5000) { p.speed *= 0.72; emit('bump', { wall: true }); }
    }

    const prevLap = Math.floor(p.totalZ / trackLen);
    p.totalZ += p.speed * dt;
    const newLap = Math.floor(p.totalZ / trackLen);
    if (newLap > prevLap && newLap >= 1) {
      const lapT = state.raceT - p.lapStartT;
      p.lapStartT = state.raceT;
      if (newLap >= 1 && lapT > 5) {
        p.lastLapT = lapT;
        if (!p.bestLap || lapT < p.bestLap) p.bestLap = lapT;
      }
      if (newLap >= T.LAPS && !p.finished) {
        p.finished = true; p.finishT = state.raceT;
        state.finished = true;
        state.playerPlace = standings().indexOf(p) + 1;
        emit('finish', { place: state.playerPlace });
      } else if (newLap === T.LAPS - 1) emit('finalLap');
      else if (newLap >= 1) emit('lap', { lap: newLap + 1 });
    }
    p.lap = clamp(Math.floor(p.totalZ / trackLen) + 1, 1, T.LAPS);

    // boost pads
    const nowSeg = segAt(p.totalZ);
    if (nowSeg.boostPad !== 0 && nowSeg.index !== p.padSeg &&
        Math.abs(p.x - nowSeg.boostPad) < 0.36 && p.speed > 3000) {
      p.padSeg = nowSeg.index;
      p.boostT = Math.max(p.boostT, 0.9);
      emit('pad');
    }

    // item boxes
    if (nowSeg.itemRow && !p.item && p.itemRollT <= 0) {
      for (const box of nowSeg.itemRow) {
        if (!box.taken && Math.abs(p.x - box.offset) < 0.3) {
          box.taken = true; box.respawnAt = state.raceT + 9;
          p.itemRollT = 0.75;
          emit('pickup');
          break;
        }
      }
    }
    if (p.itemRollT > 0) {
      p.itemRollT -= dt;
      if (p.itemRollT <= 0) {
        const place = standings().indexOf(p) + 1;
        const weights = place <= 2 ? [3, 3, 2, 1] : place <= 5 ? [3, 2, 2, 2] : [3, 1, 2, 4];
        let sum = 0; for (const w of weights) sum += w;
        let roll = rng() * sum;
        p.item = ITEMS[0];
        for (let i = 0; i < 4; i++) { roll -= weights[i]; if (roll <= 0) { p.item = ITEMS[i]; break; } }
        emit('itemReady', { item: p.item });
      }
    }
    if (input.itemPressed) useItem();
  }

  function updateRival(dt, r) {
    const seg = segAt(r.totalZ);
    if (r.spinT > 0) {
      r.spinT -= dt;
      r.speed = Math.max(1400, r.speed - BRAKE * 0.8 * dt);
    } else {
      let target = MAX_SPEED * r.skill;
      target *= 1 - Math.min(0.34, Math.abs(curveAhead(r.totalZ, 2600)) * 0.05);
      const gap = r.totalZ - state.player.totalZ;      // rubber-banding
      if (gap > 11000) target *= 0.925;
      else if (gap < -11000) target *= 1.055;
      if (r.finished) target *= 0.8;
      r.speed += clamp(target - r.speed, -BRAKE * 0.7 * dt, ACCEL * 0.82 * dt);
      // racing line: swing wide, cut to the apex, dodge bananas
      let wantX = Math.sin(r.totalZ * 0.00032 + r.lanePhase) * 0.5
        - curveAhead(r.totalZ, 3200) * 0.085;
      for (const b of state.bananas) {
        const dz = b.totalZ - r.totalZ;
        if (dz > 200 && dz < 2400 && Math.abs(b.x - r.x) < 0.34)
          wantX = b.x + (r.x >= b.x ? 0.62 : -0.62);
      }
      wantX = clamp(wantX, -0.82, 0.82);
      r.x += clamp(wantX - r.x, -dt * 1.15, dt * 1.15);
    }
    r.totalZ += r.speed * dt;
    if (!r.finished && r.totalZ >= T.LAPS * trackLen) {
      r.finished = true; r.finishT = state.raceT;
    }
    // rivals drop bananas when the player is hunting them down
    r.dropTimer -= dt;
    if (r.dropTimer <= 0) {
      r.dropTimer = 10 + rng() * 9;
      const gap = r.totalZ - state.player.totalZ;
      if (gap > 600 && gap < 15000 && !state.finished && state.raceT > 12) {
        state.bananas.push({ totalZ: r.totalZ - 520, x: r.x, owner: r.idx, born: state.raceT });
      }
    }
    // item boxes sometimes vanish as rivals pass (they are racing too)
    if (seg.itemRow) {
      for (const box of seg.itemRow) {
        if (!box.taken && Math.abs(r.x - box.offset) < 0.26 && rng() < 0.5) {
          box.taken = true; box.respawnAt = state.raceT + 9;
        }
      }
    }
  }

  function updateEntities(dt) {
    const p = state.player;
    // bananas: hit check for everyone
    state.bananas = state.bananas.filter(function (b) {
      if (state.raceT - b.born > 45) return false;
      const karts = [p].concat(state.rivals);
      for (const k of karts) {
        if (k.idx === b.owner && state.raceT - b.born < 1.2) continue;
        if (Math.abs(k.totalZ - b.totalZ) < 330 && Math.abs(k.x - b.x) < 0.34 && k.spinT <= 0) {
          spinKart(k, true);
          return false;
        }
      }
      return true;
    });
    // rockets home on the nearest rival ahead
    state.rockets = state.rockets.filter(function (rk) {
      let target = null, best = 1e12;
      for (const r of state.rivals) {
        const dz = r.totalZ - rk.totalZ;
        if (dz > -200 && dz < best) { best = dz; target = r; }
      }
      rk.totalZ += rk.speed * dt;
      if (target) rk.x += clamp(target.x - rk.x, -dt * 2.6, dt * 2.6);
      if (target && Math.abs(target.totalZ - rk.totalZ) < 420 && Math.abs(target.x - rk.x) < 0.5) {
        spinKart(target, false);
        spawnParticles(target.totalZ, target.x, 16, '#ffb020', 3, 520);
        emit('rocketHit', { name: target.name });
        return false;
      }
      return rk.totalZ - p.totalZ < 42000;
    });
    // player <-> rival contact
    if (p.bumpCd <= 0 && p.spinT <= 0) {
      for (const r of state.rivals) {
        if (Math.abs(r.totalZ - p.totalZ) < 400 && Math.abs(r.x - p.x) < 0.44) {
          p.bumpCd = 0.5;
          p.x += (p.x >= r.x ? 0.16 : -0.16);
          if (p.speed > r.speed) p.speed = Math.max(r.speed * 0.96, p.speed * 0.82);
          r.speed *= 1.02;
          spawnParticles(p.totalZ, p.x, 8, '#ffffff', 2.4, 340);
          emit('bump', { name: r.name });
          break;
        }
      }
    }
    // item box respawns
    for (const seg of segs) {
      if (!seg.itemRow) continue;
      for (const box of seg.itemRow)
        if (box.taken && state.raceT >= box.respawnAt) box.taken = false;
    }
    // particles
    for (const pt of state.particles) {
      pt.life -= dt;
      pt.z += pt.vz * dt; pt.x += pt.vx * dt;
      pt.y += pt.vy * dt; pt.vy -= 1500 * dt;
      if (pt.y < 8) { pt.y = 8; pt.vy = 0; }
    }
    state.particles = state.particles.filter(function (pt) { return pt.life > 0; });
  }

  state.update = function (dt, input) {
    state.raceT += dt;
    updatePlayer(dt, input);
    for (const r of state.rivals) updateRival(dt, r);
    updateEntities(dt);
  };

  // Demo driver: races the player kart until a human touches the controls.
  // Also powers the attract mode and the headless full-race self-test.
  state.demoInput = function () {
    const p = state.player;
    const input = { left: false, right: false, up: true, down: false, drift: false, itemPressed: false };
    if (p.finished) { input.up = false; return input; }
    let targetX = clamp(-curveAhead(p.totalZ, 3400) * 0.1, -0.62, 0.62);
    // hunt the next item row when empty-handed
    if (!p.item && p.itemRollT <= 0) {
      for (let d = 600; d < 5200; d += 400) {
        const seg = segAt(p.totalZ + d);
        if (seg.itemRow) {
          let best = null, bd = 9;
          for (const box of seg.itemRow) {
            if (!box.taken && Math.abs(box.offset - p.x) < bd) { bd = Math.abs(box.offset - p.x); best = box; }
          }
          if (best) targetX = best.offset;
          break;
        }
      }
    }
    // dodge bananas and karts directly ahead
    for (const b of state.bananas) {
      const dz = b.totalZ - p.totalZ;
      if (dz > 200 && dz < 2600 && Math.abs(b.x - p.x) < 0.36)
        targetX = clamp(b.x + (p.x >= b.x ? 0.66 : -0.66), -0.85, 0.85);
    }
    for (const r of state.rivals) {
      const dz = r.totalZ - p.totalZ;
      if (dz > 100 && dz < 1500 && Math.abs(r.x - p.x) < 0.4)
        targetX = clamp(r.x + (p.x >= r.x ? 0.7 : -0.7), -0.88, 0.88);
    }
    const err = targetX - p.x;
    if (err < -0.045) input.left = true;
    else if (err > 0.045) input.right = true;
    const curve = curveAhead(p.totalZ, 2400);
    if (Math.abs(curve) >= 3.2 && p.speed > MAX_SPEED * 0.55 && (input.left || input.right))
      input.drift = Math.sign(curve) === (input.right ? 1 : -1);
    if (p.item === 'shield') input.itemPressed = true;
    else if (p.item === 'turbo' && Math.abs(curve) < 1.6) input.itemPressed = true;
    else if (p.item === 'rocket') {
      for (const r of state.rivals) {
        const dz = r.totalZ - p.totalZ;
        if (dz > 800 && dz < 16000) { input.itemPressed = true; break; }
      }
    } else if (p.item === 'banana') {
      for (const r of state.rivals) {
        const dz = p.totalZ - r.totalZ;
        if (dz > 400 && dz < 5000) { input.itemPressed = true; break; }
      }
    }
    return input;
  };

  return state;
}

window.KART.race = {
  createRace: createRace, MAX_SPEED: MAX_SPEED, BOOST_SPEED: BOOST_SPEED, clamp: clamp
};
