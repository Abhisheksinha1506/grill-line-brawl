# Playtest notes — Grill Line Brawl

## What was verified (automated)
- Title → start → play transition; spawn queue drains into live enemies.
- 8-direction movement; attack arc damages enemies within range.
- Contact damage with hurt i-frames; armor pickup blocks a hit.
- Speed pickup applies multiplier; wave-clear → intermission → next wave.
- Long random-input simulation (thousands of steps) keeps state consistent.
- Game-over / win → Enter returns to title; restart produces fresh state.

## Manual notes
- Arena is fully visible (no scrolling); edge clamping keeps player on the grill.
- Boss (Head Chef) weaves sinusoidally — dodge perpendicular to its charge line.
- Pickup drop rate ~18% per kill; Onions grant one-hit armor, most valuable vs boss.

## Known gaps
- No audio (docs give no sound info); no high-score persistence beyond session.
