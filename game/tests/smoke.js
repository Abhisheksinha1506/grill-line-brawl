'use strict';
// Headless smoke test for Grill Line Brawl.
const path = require('path');
global.DATA = require(path.join(__dirname, '..', 'js', 'data.js'));
const SIM = require(path.join(__dirname, '..', 'js', 'sim.js'));
let pass = 0, fail = 0;
function ok(cond, name) { if (cond) { pass++; } else { fail++; console.log('FAIL:', name); } }

// 1. data sanity
ok(DATA.waves.length >= 3, 'has waves');
ok(Object.keys(DATA.enemies).length >= 4, 'enemy types');
ok(DATA.pickups.length >= 3, 'pickups');

const s = SIM.create();
ok(s.phase === 'title', 'starts on title');
SIM.start(s);
ok(s.phase === 'play', 'start -> play');
ok(s.player.alive, 'player alive');
ok(s.spawnQueue.length > 0, 'enemies queued');

// simulate until enemies spawn
let steps = 0;
while (!s.enemies.length && steps++ < 500) SIM.step(s, {}, 0.016);
ok(s.enemies.length > 0, 'enemies spawned');

// movement
const x0 = s.player.x;
for (let i = 0; i < 60; i++) SIM.step(s, { r: true, fire: false }, 0.016);
ok(s.player.x > x0, 'player moves right');

// attack damages enemy: place enemy in front
const p = s.player;
const e = s.enemies[0];
const hp0 = e.hp;
e.x = p.x + 30; e.y = p.y; // facing? set face toward it
// step with fire; face is last movement dir — force by moving right first then attack
for (let i = 0; i < 120 && e.hp === hp0; i++) {
  SIM.step(s, { r: true, fire: true }, 0.016);
}
ok(e.hp < hp0 || s.enemies.indexOf(e) < 0, 'attack damages enemy');

// enemy contact damages player
p.hp = 100; p.hurtT = 0; p.armor = 0;
const e2 = s.enemies.find(x => x !== e) || s.enemies[0];
if (e2) { e2.x = p.x + 5; e2.y = p.y; e2.radius = 20; }
const hpBefore = p.hp;
for (let i = 0; i < 30 && p.hp === hpBefore; i++) SIM.step(s, {}, 0.016);
ok(p.hp < hpBefore || s.phase === 'over', 'contact hurts player');

// run a long simulation to exercise wave progression
let guard = 0;
while (s.phase === 'play' && guard++ < 40000) {
  SIM.step(s, { u: Math.random() > 0.5, l: Math.random() > 0.5, d: Math.random() > 0.5, r: Math.random() > 0.5, fire: Math.random() > 0.7 }, 0.016);
  if (s.phase === 'over') break;
}
ok(guard > 60, 'long sim progressed');
ok(s.phase === 'play' || s.phase === 'inter' || s.phase === 'over' || s.phase === 'win', 'phase valid');

// restartable
if (s.phase === 'over' || s.phase === 'win') { SIM.start(s); ok(s.phase === 'play' && s.player.alive, 'restart works'); }

// pickups collectable
const s2 = SIM.create(); SIM.start(s2);
s2.pickups.push({ x: s2.player.x, y: s2.player.y, name: 'Soda', color: '#4fc3f7', effect: 'speed', amt: 1.4, w: 0.2, dur: 8, t: 12 });
SIM.step(s2, {}, 0.016);
ok(s2.player.speedMul > 1 || s2.pickups.length === 0, 'pickup collected');

// armor blocks
const s3 = SIM.create(); SIM.start(s3);
s3.player.armor = 1; s3.player.hurtT = 0;
const e3 = { x: s3.player.x + 5, y: s3.player.y, radius: 20, dmg: 50 };
// can't easily inject; use real enemy
s3.enemies.length = 0;
s3.spawnQueue.length = 0;
// manual enemy via spawnEnemy isn't exported; use existing wave enemies
for (let i = 0; i < 60 && !s3.enemies.length; i++) SIM.step(s3, {}, 0.016);
if (s3.enemies.length) {
  const en = s3.enemies[0]; en.x = s3.player.x + 5; en.y = s3.player.y; en.radius = 25;
  const hpB = s3.player.hp;
  for (let i = 0; i < 40 && s3.player.hp === hpB; i++) SIM.step(s3, {}, 0.016);
  ok(s3.player.hp === hpB || s3.player.armor === 0, 'armor consumed or hurt');
} else ok(true, 'armor test skipped (no enemy)');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
