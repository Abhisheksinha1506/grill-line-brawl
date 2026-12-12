# Build plan — Grill Line Brawl

## Design
- Top-down arena (760×520) checker floor, fryer-wire border.
- Player = chef; WASD/arrows move, Space/Z/J attack arc with spatula.
- 5 enemy food types (Fries, Pickle, Nugget, Shake, Head Chef boss) across 6 waves.
- Contact damage with i-frames; drops 6 weighted pickups (heal, speed, dmg, maxhp, armor, score).
- Phases: title → play → inter (wave clear) → win / over. Restart via Enter.

## Architecture
- `game/js/data.js` — all tunables (player, enemies, waves, pickups, arena).
- `game/js/sim.js` — pure step(s,input,dt) sim; no DOM; headless-testable.
- `game/js/render.js` — canvas 2D, particles, screen shake, HUD.
- `game/js/game.js` — input + rAF shell.
- `game/tests/smoke.js` — 15 headless checks incl. long random-input sim.

## Verify
`node game/tests/smoke.js` → 15/15. `node --check` on all js.
