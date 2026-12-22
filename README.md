# kart-racer-01

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/classmild137/kart-racer-01/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/classmild137/kart-racer-01/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Neon Harbor GP** — a top-down kart racer on a neon-lit harbor circuit at dusk. Six karts on the grid, three laps past container stacks, bobbing boats and string lights: drift through the bends to charge a boost, grab item boxes for a turbo, a banana peel or a shield, hit the glowing boost pads, and cross the checkered line first.

![Neon Harbor GP](screenshots/1-cover.jpg)

## How to play

The countdown starts the moment the page loads — no menus. Until you touch a key, a demo driver keeps your kart in the race; your first input hands you the wheel.

- **W / ↑** drive · **S / ↓** brake & reverse · **A D / ← →** steer
- **SPACE** (hold while steering) drift — sparks turn pink, then gold; release for a boost
- **E** use item · **P** pause · **R** restart · touch buttons on mobile
- Off the asphalt the quay slows you down; the harbor rail bounces you back in

## The race

- **5 AI rivals** (Kai, Mira, Rex, Luna, Bolt) with their own lines and rubber-banding, so the pack stays close and positions actually change
- **Items**: 🚀 turbo, 🍌 banana peel (spins whoever hits it), 🛡️ shield (blocks one banana), plus cyan boost pads on the racing line
- **HUD**: live position, lap counter, race timer + best lap, speedometer, drift-charge bar, item slot, standings tower and a minimap with live dots
- **Finish**: podium screen with your placing, total time, best lap and the full order — then race again
- Procedural WebAudio engine hum and effects, muted until you switch sound on

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

Static files under `game/`, no build step, no network, no external assets — the track, karts, harbor and sound are all drawn and synthesized in code (`game/src/main.js`).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
