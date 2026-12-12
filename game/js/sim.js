'use strict';
// Grill Line Brawl — sim core. Top-down fast-food arena battler.
const SIM = (() => {
  const A = () => DATA.arena;

  function create() {
    return { phase: 'title', wave: 0, score: 0, time: 0,
      player: null, enemies: [], pickups: [], particles: [],
      spawnQueue: [], spawnT: 0, interT: 0, msg: '', msgT: 0, shake: 0 };
  }

  function toast(s, m) { s.msg = m; s.msgT = 1.4; }

  function startWave(s) {
    const w = DATA.waves[s.wave];
    s.spawnQueue = [];
    for (const [type, n] of w) for (let i = 0; i < n; i++) s.spawnQueue.push(type);
    // shuffle
    for (let i = s.spawnQueue.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [s.spawnQueue[i], s.spawnQueue[j]] = [s.spawnQueue[j], s.spawnQueue[i]]; }
    s.spawnT = 0.4;
  }

  function spawnEnemy(s, type) {
    const d = DATA.enemies[type];
    const side = (Math.random() * 4) | 0;
    let x, y;
    if (side === 0) { x = Math.random() * A().w; y = -20; }
    else if (side === 1) { x = Math.random() * A().w; y = A().h + 20; }
    else if (side === 2) { x = -20; y = Math.random() * A().h; }
    else { x = A().w + 20; y = Math.random() * A().h; }
    s.enemies.push({ type, x, y, hp: d.hp, maxHp: d.hp, speed: d.speed * (0.9 + Math.random() * 0.2),
      radius: d.radius, dmg: d.dmg, score: d.score, color: d.color, name: d.name,
      hitT: 0, wob: Math.random() * 6 });
  }

  function start(s) {
    s.wave = 0; s.score = 0; s.time = 0;
    s.player = { x: A().w / 2, y: A().h / 2, hp: DATA.player.hp, maxHp: DATA.player.hp,
      speedMul: 1, dmgMul: 1, armor: 0, armorT: 0, atkCd: 0, hurtT: 0, face: 0, alive: true };
    s.enemies = []; s.pickups = []; s.particles = []; s.spawnQueue = [];
    s.phase = 'play'; s.interT = 0; s.shake = 0;
    startWave(s);
    toast(s, 'WAVE 1 — FRIES INCOMING!');
  }

  function burst(s, x, y, color, n) {
    for (let i = 0; i < n; i++) s.particles.push({ x, y, vx: (Math.random() - 0.5) * 220, vy: (Math.random() - 0.5) * 220,
      t: 0.5 + Math.random() * 0.3, color, r: 2 + Math.random() * 3 });
  }

  function hurtPlayer(s, dmg) {
    const p = s.player;
    if (!p.alive || p.hurtT > 0) return;
    if (p.armor > 0) { p.armor--; p.hurtT = DATA.physics.contactIFrames; toast(s, 'ARMOR BLOCKED!'); burst(s, p.x, p.y, '#ffd54f', 8); return; }
    p.hp -= dmg; p.hurtT = DATA.physics.contactIFrames; s.shake = 0.3;
    burst(s, p.x, p.y, '#ef5350', 10);
    if (p.hp <= 0) { p.hp = 0; p.alive = false; s.phase = 'over'; s.overT = 0; }
  }

  function dropPickup(s, x, y) {
    // weighted random
    let r = Math.random(), acc = 0;
    for (const pk of DATA.pickups) { acc += pk.w; if (r <= acc) { s.pickups.push({ x, y, ...pk, t: 12 }); return; } }
  }

  function collectPickup(s, pk) {
    const p = s.player;
    if (pk.effect === 'heal') { p.hp = Math.min(p.maxHp, p.hp + pk.amt); toast(s, `+${pk.amt} HP`); }
    else if (pk.effect === 'maxhp') { p.maxHp += pk.amt; p.hp += pk.amt; toast(s, `+${pk.amt} MAX HP`); }
    else if (pk.effect === 'speed') { p.speedMul = pk.amt; p.speedT = pk.dur; toast(s, 'SPEED SODA!'); }
    else if (pk.effect === 'dmg') { p.dmgMul = pk.amt; p.dmgT = pk.dur; toast(s, 'SPICY! DMG UP'); }
    else if (pk.effect === 'armor') { p.armor += pk.amt; p.armorT = pk.dur; toast(s, 'ONION ARMOR!'); }
    else if (pk.effect === 'score') { s.score += pk.amt; toast(s, `+${pk.amt}`); }
  }

  function step(s, input, dt) {
    s.time += dt;
    if (s.msgT > 0) s.msgT -= dt;
    if (s.shake > 0) s.shake -= dt;
    if (s.phase === 'over') { s.overT += dt; return; }
    if (s.phase === 'inter') { s.interT -= dt; if (s.interT <= 0) { s.wave++; s.phase = 'play'; startWave(s); toast(s, `WAVE ${s.wave + 1}`); } return; }
    if (s.phase !== 'play') return;
    const p = s.player;
    if (!p.alive) { s.phase = 'over'; s.overT = 0; return; }

    // timers
    if (p.hurtT > 0) p.hurtT -= dt;
    if (p.atkCd > 0) p.atkCd -= dt;
    if (p.armorT > 0) { p.armorT -= dt; if (p.armorT <= 0) p.armor = 0; }
    if (p.speedT > 0) { p.speedT -= dt; if (p.speedT <= 0) p.speedMul = 1; }
    if (p.dmgT > 0) { p.dmgT -= dt; if (p.dmgT <= 0) p.dmgMul = 1; }

    // player move (8-dir)
    const mx = (input.r ? 1 : 0) - (input.l ? 1 : 0);
    const my = (input.d ? 1 : 0) - (input.u ? 1 : 0);
    const ml = Math.hypot(mx, my) || 1;
    if (mx || my) {
      p.face = Math.atan2(my, mx);
      const sp = DATA.player.speed * p.speedMul;
      p.x = Math.max(20, Math.min(A().w - 20, p.x + mx / ml * sp * dt));
      p.y = Math.max(20, Math.min(A().h - 20, p.y + my / ml * sp * dt));
    }
    // attack
    if (input.fire && p.atkCd <= 0) {
      p.atkCd = DATA.player.attackCd;
      let hitAny = false;
      for (const e of s.enemies) {
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < DATA.player.attackRange + e.radius) {
          const ea = Math.atan2(e.y - p.y, e.x - p.x);
          let da = ea - p.face; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
          if (Math.abs(da) < DATA.player.attackArc || d < 24) {
            e.hp -= DATA.player.attackDmg * p.dmgMul; e.hitT = 0.15; hitAny = true;
            e.x += Math.cos(ea) * 14; e.y += Math.sin(ea) * 14;
            burst(s, e.x, e.y, e.color, 5);
          }
        }
      }
      if (hitAny) s.shake = Math.max(s.shake, 0.12);
    }

    // spawn queue
    if (s.spawnQueue.length) {
      s.spawnT -= dt;
      if (s.spawnT <= 0) { s.spawnT = 0.5; spawnEnemy(s, s.spawnQueue.shift()); }
    }

    // enemies: chase + contact
    for (const e of s.enemies) {
      if (e.hitT > 0) e.hitT -= dt;
      const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
      // boss: slight sine weave
      const weave = e.type === 'boss' ? Math.sin(s.time * 2 + e.wob) * 0.4 : 0;
      const wx = dx / d - dy / d * weave, wy = dy / d + dx / d * weave;
      e.x += wx * e.speed * dt; e.y += wy * e.speed * dt;
      e.x = Math.max(10, Math.min(A().w - 10, e.x));
      e.y = Math.max(10, Math.min(A().h - 10, e.y));
      // separation (cheap)
      for (const o of s.enemies) {
        if (o === e) continue;
        const ox = e.x - o.x, oy = e.y - o.y, od = Math.hypot(ox, oy);
        const min = e.radius + o.radius;
        if (od > 0.01 && od < min) { e.x += ox / od * (min - od) * 0.3; e.y += oy / od * (min - od) * 0.3; }
      }
      if (p.alive && d < e.radius + DATA.player.radius - 4 && p.hurtT <= 0) hurtPlayer(s, e.dmg);
    }
    // deaths
    for (let i = s.enemies.length - 1; i >= 0; i--) {
      const e = s.enemies[i];
      if (e.hp <= 0) {
        s.score += e.score; toast(s, `${e.name} +${e.score}`);
        burst(s, e.x, e.y, e.color, 14);
        if (Math.random() < 0.18) dropPickup(s, e.x, e.y);
        s.enemies.splice(i, 1);
      }
    }

    // pickups
    for (let i = s.pickups.length - 1; i >= 0; i--) {
      const pk = s.pickups[i];
      pk.t -= dt;
      if (Math.hypot(pk.x - p.x, pk.y - p.y) < DATA.player.radius + 10) { collectPickup(s, pk); s.pickups.splice(i, 1); }
      else if (pk.t <= 0) s.pickups.splice(i, 1);
    }
    // particles
    for (let i = s.particles.length - 1; i >= 0; i--) {
      const pt = s.particles[i];
      pt.t -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      if (pt.t <= 0) s.particles.splice(i, 1);
    }

    // wave clear?
    if (!s.spawnQueue.length && !s.enemies.length) {
      s.score += 250 * (s.wave + 1);
      if (s.wave + 1 >= DATA.waves.length) { s.phase = 'win'; s.overT = 0; }
      else { s.phase = 'inter'; s.interT = 2.0; toast(s, `WAVE ${s.wave + 1} CLEAR!`); }
    }
  }

  return { create, start, step, A: () => A() };
})();
if (typeof module !== 'undefined') module.exports = SIM;
