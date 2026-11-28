# Feather & Fury: Thanksgiving Dash

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/lingxiansen2/hakimi-turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/lingxiansen2/hakimi-turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

An original 100% offline HTML5 Canvas + Web Audio turkey-escape arcade game built for [make.fun](https://make.fun/r/ej85s8ey) (`turkey-run-game-01`).

## Features & Biomes
Guide **Pip** the turkey past **Farmer Greaves**, glowing cast-iron ovens, and spinning carving knives across three escalating autumn biomes (`0m -> 2100m`):
1. **Golden Barnyard** (`0m – 700m`): Hay bale cover, farmyard ovens, pitchfork lunges, mud puddles, and golden corn trails.
2. **Kitchen Gauntlet** (`700m – 1450m`): Checkered hearth floor, blazing brick ovens, airborne carving knives, rolling pins, gravy slicks, and Spice-Pepper Turbo pickups.
3. **Pine Sanctuary** (`1450m – 2100m`): Moonlit autumn forest final sprint to the Sanctuary Gate.

## Controls
- **`A` / `D` or `←` / `→`**: Steer & outrun Farmer Greaves
- **`W` / `↑`**: Jump & double-flap
- **`S` / `↓` / `Shift`**: Duck under high knives & **Hide in Cover** behind hay bales, crates, or stumps
- **`Space`**: **Feather Dash** (invulnerability burst + speed surge)
- **Mouse Aim + Left Click**: Toss **Decoy Corn-Cob** to parry flying knives (`DECOY PARRY!`), slam oven doors shut (`OVEN SLAM!`), or bonk the farmer (`FARMER BONK!`)
- **`P` / `M`**: Pause / Toggle procedural Web Audio SFX & chase music

## Architecture & Running Locally
- **Offline Static Game (`game/`)**: Zero build step, zero external network requests, modular ES modules under `game/src/` (`main.js`, `config.js`, `assets.js`, `audio.js`, `input.js`, `entities.js`, `spawner.js`, `renderer.js`, `engine.js`) with local cel-shaded storybook art in `game/assets/`.
- **Dossier Hand-in (`main.ts`)**: Node 22 entrypoint using `./vendor/makefun-game.ts`:
  ```bash
  MAKEFUN_OUTPUT_DIR=out node main.ts
  ```
- **Competition Referral**: https://make.fun/r/ej85s8ey
