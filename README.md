# Tank Battle Arena (Web)

Top-down tank shooter built with HTML5 Canvas + JavaScript.

## Features
- 3 difficulty levels (`1-3`) with separate high score storage
- Tank upgrades by score (`Lv1 -> Lv3`) with different body/barrel visuals
- Loot system: `HP`, `Speed`, `Damage`, `Missile`
- Missile skill (AoE explosion) and Shield skill (cooldown + visual ring)
- Pause/Restart flow, game-over report, restart by key
- Key binding settings (`Missile`, `Shield`), including Missile on Mouse Left

## Project Structure
```text
.
|-- index.html
|-- src
|   |-- css
|   |   `-- style.css
|   `-- js
|       `-- game.js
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
- Shoot: `Space` (or Mouse Left if Missile key is set to Mouse Left)
- Missile: default `F` (customizable)
- Shield: default `G` (customizable)
- Pause: `P`
- Restart confirm: `R` while playing

## Main Config Points
- Level tuning: `src/js/game.js` -> `LEVELS`
- Base player stats: `src/js/game.js` -> `createPlayer()`
- Change max HP cap (e.g., 300): find `Math.min(100, ...)` and player hp bars logic in `src/js/game.js`
- Asset path mapping: `src/js/game.js` -> `ASSET_PATHS`

## Credits
- Kenney assets: [https://kenney.nl](https://kenney.nl)
