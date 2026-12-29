# Grill Line Brawl

![Concept art: A furious chef swings a spatula at an army of fries, nuggets, pickles and shakes on a chequered grill.](docs/concept-art.svg)

Head chef against an army of angry fast food. Swing your spatula and survive six waves.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://grill-line-brawl.vercel.app

![grill-line-brawl Architecture](docs/architecture.svg)

<details>
<summary>Technical Architecture &amp; Audit Flowchart (Mermaid)</summary>

```mermaid
flowchart TB
    subgraph Entry["1. Entry & Interface (JavaScript/HTML)"]
        UI["render.js, fx.js"]
    end
    subgraph Core["2. Audited Code Modules"]
        Logic["floor, steel, counters, begin"]
    end
    subgraph Data["3. State, Assets & Integrations"]
        Store["Local Runtime"]
        Audit["[AUDIT] No CI/CD workflow (.github/workflows)"]
    end
    UI -->|"Invokes / Events"| Logic
    Logic -->|"Reads / Writes"| Store
    Logic -.->|"Audit Finding"| Audit
```

</details>

## Features

- Top-down arena combat on a checkerboard "grill" with fryer-wire borders.
- Chef protagonist with a forward 120° spatula attack arc and knockback.
- Five enemy food types — Fries, Pickles, Nuggets, Shakes, and a weaving
  Head Chef boss — across six escalating waves.
- Contact damage with invulnerability frames and a screen-shake hit feel.
- Six weighted pickup drops: healing, speed, damage, max-HP, one-hit armor,
  and score bonuses.
- Particle bursts, hit-flash, pickup expiry blinking, and a full HUD.
- Pure headless-testable simulation core; no dependencies, no build step.

## How to play / controls

Open `game/index.html` in any modern browser — no install required.

- **WASD / Arrow keys** — move the chef in eight directions.
- **Space / Z / J** — swing the spatula.
- **Enter** — start from the title screen, or return to title after a
  game-over or victory screen.

You spawn in the center of the arena; food enemies stream in from the edges
in staggered waves and chase you. Each landed hit knocks an enemy back and
flashes it white. Each enemy that reaches you deals contact damage, but you
have brief invulnerability frames after every hit, so trading blows is
viable if you are careful. Clearing a wave awards a score bonus scaling
with the wave number and buys a two-second breather.

## Getting started / run

There is no build step. Either:

1. Open `game/index.html` directly in a browser, or
2. Serve the folder statically, e.g. `python3 -m http.server` in the repo
   root, then visit `http://localhost:8000/game/`.

To run the checks instead:

```
node --check game/js/data.js game/js/sim.js game/js/render.js game/js/game.js
node game/tests/smoke.js
```

The smoke suite prints `15 passed, 0 failed` and exits non-zero on failure.

## Game content

Six waves of increasing chaos:

1. **Fries** — fast, weak, numerous; learn the spacing game.
2. **Fries + Pickles** — pickles are slower but hit harder.
3. **Nuggets + Fries** — nuggets are the first fast bruisers.
4. **Shakes + Pickles** — shakes are tanks; pickles punish cornering.
5. **Nuggets + Shakes** — the heaviest wave before the boss.
6. **Head Chef + Fries escort** — a 400-HP boss that weaves sinusoidally.

Pickups drop on roughly one in five kills and expire after twelve seconds:
Fries heal 30 HP, Shakes grant +40% speed for eight seconds, Sodas grant
+50% damage for eight seconds, Burgers permanently raise max HP by 25 and
heal the same, Onions grant a one-hit armor charge for six seconds (the
most valuable drop against the boss), and Pickles are worth 250 flat score.

## Project structure

- `game/js/data.js` — every tunable: player stats, enemy table, wave
  compositions, pickup weights, arena dimensions.
- `game/js/sim.js` — pure simulation core (`create`, `start`, `step`)
  with zero DOM access, so the whole game is headless-testable.
- `game/js/render.js` — canvas renderer: floor, enemies, chef, particles,
  screen shake, HUD, title and end screens.
- `game/js/game.js` — browser shell: keyboard input and the rAF loop.
- `game/tests/smoke.js` — fifteen headless checks covering data sanity,
  spawning, movement, combat, contact damage, pickups, wave progression,
  and restart.
- `docs/` — build plan, playtest notes, and known issues.

## Roadmap / known issues

Planned but unimplemented: localStorage high-score table, WebAudio sound
effects, 2P versus mode, and further wave/difficulty tuning. Known
limitations: no audio at all, per-session score only, simple seek-and-
separate enemy AI with no pathfinding (unnecessary on an open arena), and
no touch controls. See `docs/KNOWN_ISSUES.md` for details.

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
