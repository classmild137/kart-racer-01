# kart-racer-01

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/classmild137/kart-racer-01/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/classmild137/kart-racer-01/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Sunset Cay GP** — a pseudo-3D kart racer round a tropical island at golden hour. Eight karts on the grid, three laps past grandstands, palm esses, a lighthouse climb, sailboats on the sea sweeper and a harbour chicane: drift the bends until your sparks turn gold, ride the teal tide-causeway shortcut inside the hairpin, grab item boxes, and cross the checkered line first.

![Sunset Cay GP](screenshots/1-cover.jpg)

## How to play

The countdown starts the moment the page loads — no menus in the way. Until you touch a key, a demo driver races your kart; your first input hands you the wheel. Press **M** any time for the menu.

- **W / ↑** drive · **S / ↓** brake & reverse · **A D / ← →** steer (the mouse steers too)
- **SPACE** (hold while steering) drift — sparks turn pink, then gold; release for a boost
- **E** or click use item · **P** pause · **R** restart · touch buttons on mobile
- Sand slows you down; teal chevron pads boost; the flagged causeway strip inside the hairpin is a paved shortcut

## The race

- **7 AI rivals** (Kai, Mira, Rex, Luna, Bolt, Suki, Vex) with their own racing lines, banana-dodging and rubber-banding, so the pack stays close and positions actually change
- **Items**: ⚡ turbo, 🍌 banana peel (spins whoever hits it — exactly once), 🛡️ shield (blocks one hit), 🚀 homing rocket, plus glowing item boxes that refill and boost pads on corner exits
- **Track**: a segmented pseudo-3D circuit with curves and hills — start straight and grandstands, palm esses, lighthouse climb, sea sweeper, hairpin with the causeway cut, beach run, harbour chicane, downhill to the line
- **HUD**: live position, lap counter, race timer + best lap, speedometer, drift-charge bar, item slot, standings tower with gaps and a minimap with live dots
- **Finish**: confetti and a podium card with your placing, total time, best lap and the full order — then race again
- Procedural WebAudio engine hum, drift screech, jingles and a sunny marimba loop, muted until you switch sound on

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

Static files under `game/`, no build step, no network, no external assets — the track, karts, island and sound are all drawn and synthesized in code, split by job: `game/src/track.js` (circuit + scenery), `sprites.js` (painted art), `race.js` (physics, AI, items), `render.js` (pseudo-3D renderer + minimap), `audio.js` (WebAudio), `main.js` (input, states, HUD).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
