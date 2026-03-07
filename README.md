# Tank Battle Arena (Web)

Top-down tank shooter built with HTML5 Canvas + modular JavaScript.

## Features
- 3 difficulty levels (`1-3`) with separate high score storage
- Tank upgrades by score (`Lv1 -> Lv3`) with different body/barrel visuals
- Loot system: `HP`, `Speed`, `Damage`, `Missile`
- Missile skill (AoE explosion) and Shield skill (cooldown + visual ring)
- Pause/Restart flow, game-over report, restart by key
- Key binding settings (`Missile`, `Shield`), including Missile on Mouse Left
- Dynamic controls hint that follows the current key bindings

## Project Structure
```text
.
|-- index.html
|-- src
|   |-- css
|   |   `-- style.css
|   `-- js
|       |-- config.js
|       |-- entities.js
|       |-- game.js
|       |-- input.js
|       |-- render.js
|       `-- ui.js
|-- public
|   `-- assets
|       |-- tank-pack
|       |-- kenney_board-game-icons
|       |-- kenney_top-down-tanks-redux
|       `-- custom-icons
|-- Effects_v05_Publish.psd
`-- README.md
```

## Run Locally
Use any static server (recommended):

```bash
# Python
python -m http.server 8080
```

Open: `http://localhost:8080`

## Controls
- Move: `WASD` or `Arrow Keys`
- Shoot: `Space` (and Mouse Left when Missile is not bound to Mouse Left)
- Missile: default `F` (customizable)
- Shield: default `G` (customizable)
- Pause: `P`
- Restart confirm: `R` while playing

## Main Config Points
- Level tuning: `src/js/config.js` -> `LEVELS`
- Base player stats: `src/js/entities.js` -> `createPlayer()`
- Change max HP cap (e.g., 300): `src/js/entities.js` loot handling + `src/js/ui.js` hp bar logic
- Asset path mapping: `src/js/config.js` -> `ASSET_PATHS`

## JS Module Split
- `src/js/config.js`: constants, asset paths, storage keys, shared helpers
- `src/js/entities.js`: player/enemy/bullet/loot state and combat logic
- `src/js/render.js`: asset loading, background generation, canvas rendering
- `src/js/input.js`: keyboard, mouse, modal and keybind interactions
- `src/js/ui.js`: DOM references, HUD updates, dynamic hint text
- `src/js/game.js`: orchestration, main loop, reset/game-over flow

## Credits
- Kenney assets: [https://kenney.nl](https://kenney.nl)
