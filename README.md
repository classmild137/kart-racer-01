# kart-racer-01

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/classmild137/kart-racer-01/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/classmild137/kart-racer-01/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Skyfall Isles GP** — a pseudo-3D kart racer round floating islands above a sea of clouds. Ten characterful karts, three laps through five worlds — dawn harbour grandstands, a crystal canyon, rainbow falls, a lantern-lit village and the aurora summit — drifting for gold-spark boosts, slipstreaming rivals, dodging bananas and daring the rainbow shortcut inside the falls hairpin.

![Skyfall Isles GP](screenshots/1-cover.jpg)

## How to play

The countdown starts the moment the page loads — no menus in the way. Until you touch a key, a demo driver races your kart; your first input hands you the wheel. Press **M** any time for the menu.

- **W / ↑** drive · **S / ↓** brake & reverse · **A D / ← →** steer (the mouse steers too)
- **SPACE** (hold while steering) drift — sparks turn blue, pink, then gold; release for a boost
- **Slipstream** a rival to get pulled along, then slingshot past
- **E** or click use item · **P** pause · **R** restart · touch buttons on mobile
- Clouds slow you down; teal chevron pads boost; the rainbow ribbon inside the falls hairpin is a paved shortcut

## The race

- **9 AI rivals** (Nova, Pip, Bram, Yuki, Zeph, Coco, Otto, Ivy, Rue) — each with their own colours, helmet accessory and racing line; they dodge bananas, drop their own, and rubber-band just enough to keep the pack in shot
- **Items**: ⚡ turbo, 🍌 banana peel (spins whoever hits it), 🛡️ shield (blocks one hit), 🚀 homing rocket, ⭐ rainbow star (invincible + fast), from glowing respawning item boxes; leaders draw weaker items, the back of the pack draws rockets and stars
- **Track**: a segmented pseudo-3D circuit with curves and hills across five themed zones, each with its own sky, scenery and banner gate — grandstands and balloons, crystals, waterfalls under a rainbow, lantern strings and village houses, snow pines under the aurora
- **HUD**: live position, lap counter, race timer + best lap, speedometer, drift-charge bar with slipstream indicator, item slot, standings tower with gaps, zone name and a minimap with live dots
- **Finish**: confetti, a podium with the top three, and the full order with times — then race again
- Procedural WebAudio engine hum, drift screech, jingles, fanfare and a breezy pentatonic loop, muted until you switch sound on

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

Static files under `game/`, no build step, no network, no external assets — the track, karts, islands and sound are all drawn and synthesized in code, split by job: `game/src/track.js` (circuit, zones, scenery), `sprites.js` (painted karts, drivers and roadside art), `race.js` (physics, AI, items), `render.js` (pseudo-3D renderer, sky, minimap), `audio.js` (WebAudio), `main.js` (input, states, HUD).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
