'use strict';
// Grill Line Brawl — canvas renderer.
// Kitchen backdrop, scaled fryer arena, food-enemy sprites, chef,
// particles, lighting, styled HUD. Responsive: arena fits the window.
const RENDER = (() => {
  const VW = 800, VH = 620; // reference size for text/HUD scaling

  // ---------- kitchen backdrop (cached per size bucket) ----------
  const bgCache = new Map();
  function makeBg(w, h) {
    const key = `${w}x${h}`;
    if (bgCache.has(key)) return bgCache.get(key);
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const c = cv.getContext('2d');
    const rng = FX.rng(4242);
    // wall: dark kitchen tiles
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#241610'); g.addColorStop(0.6, '#1c110a'); g.addColorStop(1, '#120b06');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    // subway tile band
    const th = h * 0.42;
    c.fillStyle = '#2e1d10'; c.fillRect(0, 0, w, th);
    c.strokeStyle = 'rgba(255,179,0,0.07)'; c.lineWidth = 1;
    const ts = Math.max(28, w / 26);
    for (let y = 0; y < th; y += ts) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    for (let y = 0; y < th; y += ts) for (let x = ((y / ts) | 0) % 2 * ts / 2; x < w; x += ts) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, Math.min(y + ts, th)); c.stroke(); }
    // hanging lamps
    for (const lx of [w * 0.22, w * 0.5, w * 0.78]) {
      c.strokeStyle = '#0c0705'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(lx, 0); c.lineTo(lx, h * 0.10); c.stroke();
      const lg = c.createRadialGradient(lx, h * 0.13, 4, lx, h * 0.13, h * 0.35);
      lg.addColorStop(0, 'rgba(255,200,90,0.5)'); lg.addColorStop(1, 'rgba(255,200,90,0)');
      c.fillStyle = lg;
      c.beginPath(); c.moveTo(lx - 26, h * 0.10); c.lineTo(lx + 26, h * 0.10); c.lineTo(lx + 12, h * 0.22); c.lineTo(lx - 12, h * 0.22); c.closePath(); c.fill();
      c.fillStyle = '#ffb300';
      c.beginPath(); c.moveTo(lx - 26, h * 0.10); c.lineTo(lx + 26, h * 0.10); c.lineTo(lx + 12, h * 0.22); c.lineTo(lx - 12, h * 0.22); c.closePath(); c.fill();
      c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(lx, h * 0.20, 4, 0, 7); c.fill();
    }
    // counter strip at bottom
    c.fillStyle = '#3a2415'; c.fillRect(0, h * 0.86, w, h * 0.14);
    c.fillStyle = '#2a180d'; c.fillRect(0, h * 0.86, w, 6);
    // grill grate hints
    c.strokeStyle = 'rgba(0,0,0,0.35)';
    for (let x = 0; x < w; x += 46) { c.beginPath(); c.moveTo(x, h * 0.88); c.lineTo(x, h); c.stroke(); }
    // faint steam wisps baked in
    c.strokeStyle = 'rgba(255,255,255,0.05)'; c.lineWidth = 8; c.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const sx = rng() * w, sy = h * (0.15 + rng() * 0.3);
      c.beginPath(); c.moveTo(sx, sy);
      c.bezierCurveTo(sx + 14, sy - 30, sx - 14, sy - 60, sx + 6, sy - 90); c.stroke();
    }
    bgCache.set(key, cv);
    if (bgCache.size > 8) bgCache.delete(bgCache.keys().next().value);
    return cv;
  }

  // ---------- decor particles (screen space) ----------
  let decor = [];
  let T = 0;
  function stepDecor(s, vw, vh, dt) {
    if (FX.motion() && Math.random() < 0.25) {
      decor.push({ x: Math.random() * vw, y: vh + 8, vx: (Math.random() - 0.5) * 12, vy: -(18 + Math.random() * 26),
        life: 5 + Math.random() * 3, ttl: 6, r: 6 + Math.random() * 14, color: '#e8e0d0', kind: 'smoke', drag: 0.995, grav: -4, alpha: 0.05 });
    }
    // ember glints near arena bottom
    if (FX.motion() && Math.random() < 0.3) {
      const aw = DATA.arena.w, ah = DATA.arena.h;
      const sc = Math.min((vw - 40) / aw, (vh - 140) / ah);
      decor.push({ x: vw / 2 - aw * sc / 2 + Math.random() * aw * sc, y: vh / 2 - ah * sc / 2 + ah * sc - Math.random() * 30,
        vx: (Math.random() - 0.5) * 20, vy: -(10 + Math.random() * 30), life: 1.4, ttl: 1.4, r: 1.5 + Math.random() * 2,
        color: Math.random() < 0.5 ? '#ffb300' : '#ff7043', kind: 'dot', grav: -30, drag: 0.98 });
    }
    FX.stepParts(decor, dt);
    decor = decor.filter(d => d.life > 0 && d.y > -40);
  }

  // ---------- arena ----------
  function arenaRect(vw, vh) {
    const aw = DATA.arena.w, ah = DATA.arena.h;
    const sc = Math.min((vw - 48) / aw, (vh - 150) / ah);
    return { sc, ox: (vw - aw * sc) / 2, oy: (vh - ah * sc) / 2 + 24, aw: aw * sc, ah: ah * sc };
  }

  function drawArena(ctx, s, R) {
    const aw = DATA.arena.w, ah = DATA.arena.h;
    ctx.save();
    ctx.translate(R.ox, R.oy); ctx.scale(R.sc, R.sc);
    if (s.shake > 0) ctx.translate((Math.random() - 0.5) * s.shake * 30, (Math.random() - 0.5) * s.shake * 30);

    // floor: dark grease metal with scuffs
    const fg = ctx.createLinearGradient(0, 0, 0, ah);
    fg.addColorStop(0, '#33241a'); fg.addColorStop(1, '#241811');
    ctx.fillStyle = fg; ctx.fillRect(0, 0, aw, ah);
    // tile seams
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
    for (let y = 40; y < ah; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(aw, y); ctx.stroke(); }
    for (let x = 40; x < aw; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ah); ctx.stroke(); }
    // grease stains (deterministic)
    const rng = FX.rng(77);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    for (let i = 0; i < 14; i++) {
      ctx.beginPath(); ctx.ellipse(rng() * aw, rng() * ah, 20 + rng() * 40, 10 + rng() * 22, rng() * 3, 0, 7); ctx.fill();
    }
    // fryer border: riveted steel frame
    ctx.fillStyle = '#4a4038'; ctx.fillRect(-14, -14, aw + 28, ah + 28);
    ctx.fillStyle = '#5d5348'; ctx.fillRect(-14, -14, aw + 28, 10); ctx.fillRect(-14, ah + 4, aw + 28, 10);
    ctx.fillRect(-14, -14, 10, ah + 28); ctx.fillRect(aw + 4, -14, 10, ah + 28);
    ctx.fillStyle = '#2e2822'; ctx.fillRect(-4, -4, aw + 8, ah + 8);
    // rivets
    ctx.fillStyle = '#8a8078';
    for (let x = 10; x < aw; x += 60) { ctx.beginPath(); ctx.arc(x, -9, 3, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(x, ah + 9, 3, 0, 7); ctx.fill(); }
    for (let y = 10; y < ah; y += 60) { ctx.beginPath(); ctx.arc(-9, y, 3, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(aw + 9, y, 3, 0, 7); ctx.fill(); }
    // hazard stripe inner edge
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, aw, ah); ctx.clip();
    ctx.strokeStyle = 'rgba(255,179,0,0.5)'; ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, aw - 6, ah - 6);
    ctx.restore();

    // pickups
    for (const pk of s.pickups) {
      const blink = pk.t < 3 && ((pk.t * 6) | 0) % 2 === 0;
      if (blink) continue;
      const bob = Math.sin(s.time * 4 + pk.x) * 2;
      ctx.save(); ctx.translate(pk.x, pk.y + bob);
      FX.glow(ctx, 0, 0, 26, pk.color, 0.5);
      drawPickupIcon(ctx, pk);
      ctx.restore();
    }

    // enemies
    const p = s.player;
    for (const e of s.enemies) drawEnemy(ctx, s, e, p);

    // player
    if (p.alive) drawChef(ctx, s, p);

    // sim particles
    for (const pt of s.particles) {
      ctx.globalAlpha = Math.min(1, pt.t * 2);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // attack swoosh
    if (p.alive && p.atkCd > DATA.player.attackCd - 0.16) drawSwoosh(ctx, p);
    ctx.restore();
  }

  function drawPickupIcon(ctx, pk) {
    ctx.save();
    if (pk.name === 'Fries') {
      ctx.fillStyle = '#d84315';
      ctx.beginPath(); ctx.moveTo(-9, -4); ctx.lineTo(9, -4); ctx.lineTo(6, 9); ctx.lineTo(-6, 9); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#a03010'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = '#ffd54f';
      for (let i = -2; i <= 2; i++) { ctx.fillRect(i * 3 - 1.4, -12, 2.8, 10); }
    } else if (pk.name === 'Shake') {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.moveTo(-8, -8); ctx.lineTo(8, -8); ctx.lineTo(5, 10); ctx.lineTo(-5, 10); ctx.closePath(); ctx.fill();
      ctx.fillStyle = pk.color; ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = '#b060d0'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = '#ff8a65'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(3, -14); ctx.lineTo(6, -4); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -9, 3, 0, 7); ctx.fill();
    } else if (pk.name === 'Soda') {
      ctx.fillStyle = '#4fc3f7';
      ctx.beginPath(); ctx.moveTo(-7, -6); ctx.lineTo(7, -6); ctx.lineTo(5, 10); ctx.lineTo(-5, 10); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#2a7ab0'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = '#e1f5fe'; ctx.fillRect(-7, -6, 14, 4);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-3, -12); ctx.quadraticCurveTo(0, -16, 3, -12); ctx.stroke();
    } else if (pk.name === 'Burger') {
      ctx.fillStyle = '#8d5a2b'; ctx.beginPath(); ctx.ellipse(0, -4, 10, 5, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#7cb342'; ctx.fillRect(-9, -5, 18, 3);
      ctx.fillStyle = '#d7a86e'; ctx.fillRect(-8, 0, 16, 4);
      ctx.fillStyle = '#5d3a1a'; ctx.fillRect(-8, 5, 16, 3);
      ctx.fillStyle = '#8d5a2b'; ctx.beginPath(); ctx.ellipse(0, 9, 9, 4, 0, 0, Math.PI); ctx.fill();
    } else if (pk.name === 'Onion') {
      ctx.fillStyle = '#ff8a65';
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, 7); ctx.fill();
      ctx.strokeStyle = '#e06a45'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, 7); ctx.stroke();
      ctx.fillStyle = '#4a7a3a'; ctx.fillRect(-1.5, -12, 3, 4);
    } else { // Pickle
      ctx.fillStyle = '#558b2f';
      ctx.beginPath(); ctx.ellipse(0, 0, 11, 6, 0.4, 0, 7); ctx.fill();
      ctx.strokeStyle = '#33691e'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = '#9ccc65';
      ctx.beginPath(); ctx.ellipse(-2, -1, 4, 1.6, 0.4, 0, 7); ctx.fill();
    }
    ctx.restore();
  }

  function drawEnemy(ctx, s, e, p) {
    ctx.save(); ctx.translate(e.x, e.y);
    const wob = Math.sin(s.time * 6 + e.wob) * 0.06;
    const flash = e.hitT > 0;
    ctx.rotate(wob);
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(0, e.radius * 0.8, e.radius * 0.9, e.radius * 0.35, 0, 0, 7); ctx.fill();
    const body = flash ? '#ffffff' : e.color;
    const dark = flash ? '#ffffff' : FX.shade(e.color, -0.35);
    if (e.type === 'fry') {
      // fry carton
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.moveTo(-e.radius, e.radius * 0.5); ctx.lineTo(e.radius, e.radius * 0.5); ctx.lineTo(0, -e.radius * 1.1); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = flash ? '#fff' : '#ffd54f';
      for (let i = -2; i <= 2; i++) { ctx.save(); ctx.translate(i * 4, -e.radius * 0.9); ctx.rotate(i * 0.12); ctx.fillRect(-2, -8, 4, 10); ctx.restore(); }
    } else if (e.type === 'pickle') {
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.ellipse(0, 0, e.radius, e.radius * 0.75, 0.3, 0, 7); ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = flash ? '#fff' : '#aed581';
      ctx.beginPath(); ctx.ellipse(-3, -2, e.radius * 0.4, e.radius * 0.25, 0.3, 0, 7); ctx.fill();
      // angry eyes
      ctx.fillStyle = '#1a2a10';
      const la = Math.atan2(p ? p.y - e.y : 0, p ? p.x - e.x : 1);
      ctx.beginPath(); ctx.arc(Math.cos(la) * 3 - 3, Math.sin(la) * 3 - 2, 2, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(Math.cos(la) * 3 + 4, Math.sin(la) * 3 - 2, 2, 0, 7); ctx.fill();
    } else if (e.type === 'nugget') {
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.ellipse(0, 0, e.radius * 1.1, e.radius * 0.8, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = flash ? '#fff' : '#ffe0b2';
      ctx.beginPath(); ctx.ellipse(-3, -3, e.radius * 0.45, e.radius * 0.3, -0.4, 0, 7); ctx.fill();
      // crumbs
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.arc(e.radius * 0.5, -e.radius * 0.4, 2, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(-e.radius * 0.6, e.radius * 0.3, 1.6, 0, 7); ctx.fill();
      ctx.fillStyle = '#3a2410';
      ctx.beginPath(); ctx.arc(-4, -4, 2, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(4, -4, 2, 0, 7); ctx.fill();
    } else if (e.type === 'shake') {
      ctx.fillStyle = flash ? '#fff' : 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.moveTo(-e.radius * 0.8, -e.radius * 0.7); ctx.lineTo(e.radius * 0.8, -e.radius * 0.7); ctx.lineTo(e.radius * 0.55, e.radius); ctx.lineTo(-e.radius * 0.55, e.radius); ctx.closePath(); ctx.fill();
      ctx.fillStyle = body; ctx.globalAlpha = 0.6; ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = '#ff8a65'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(e.radius * 0.3, -e.radius * 1.3); ctx.lineTo(e.radius * 0.5, -e.radius * 0.5); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -e.radius * 0.8, e.radius * 0.3, 0, 7); ctx.fill();
    } else { // boss: Head Chef
      const r = e.radius;
      // body: big apron blob
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.ellipse(0, 2, r, r * 0.85, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.stroke();
      // toque
      ctx.fillStyle = flash ? '#fff' : '#f5f5f5';
      ctx.beginPath(); ctx.ellipse(0, -r * 0.75, r * 0.55, r * 0.3, 0, Math.PI, 0); ctx.fill();
      ctx.fillRect(-r * 0.3, -r * 0.95, r * 0.6, r * 0.22);
      // face
      ctx.fillStyle = '#f0c8a0'; ctx.beginPath(); ctx.arc(0, -r * 0.25, r * 0.4, 0, 7); ctx.fill();
      ctx.fillStyle = '#3a2410';
      ctx.beginPath(); ctx.arc(-r * 0.15, -r * 0.3, 2.4, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(r * 0.15, -r * 0.3, 2.4, 0, 7); ctx.fill();
      // angry brows
      ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-r * 0.3, -r * 0.45); ctx.lineTo(-r * 0.05, -r * 0.38); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(r * 0.3, -r * 0.45); ctx.lineTo(r * 0.05, -r * 0.38); ctx.stroke();
      // cleaver arm
      const aa = Math.atan2(p ? p.y - e.y : 0, p ? p.x - e.x : 0);
      ctx.save(); ctx.rotate(aa);
      ctx.strokeStyle = '#f0c8a0'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(r * 0.6, 0); ctx.lineTo(r * 1.15, 0); ctx.stroke();
      ctx.fillStyle = '#b0bec5';
      ctx.fillRect(r * 1.1, -8, 14, 16);
      ctx.restore();
    }
    ctx.restore();
    // boss hp bar (screen-space above boss)
    if (e.type === 'boss') {
      const bw = 60;
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(e.x - bw / 2, e.y - e.radius - 18, bw, 7);
      ctx.fillStyle = '#ef5350'; ctx.fillRect(e.x - bw / 2, e.y - e.radius - 18, bw * Math.max(0, e.hp / e.maxHp), 7);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.strokeRect(e.x - bw / 2, e.y - e.radius - 18, bw, 7);
    }
  }

  function drawChef(ctx, s, p) {
    ctx.save(); ctx.translate(p.x, p.y);
    if (p.hurtT > 0 && ((p.hurtT * 14) | 0) % 2 === 0) ctx.globalAlpha = 0.45;
    const r = DATA.player.radius;
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(0, r * 0.85, r * 0.9, r * 0.35, 0, 0, 7); ctx.fill();
    const wob = Math.sin(s.time * 5) * 0.04;
    ctx.rotate(wob);
    // body: chef coat
    ctx.fillStyle = '#eceff1';
    ctx.beginPath(); ctx.arc(0, 2, r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#9aa5ad'; ctx.lineWidth = 2; ctx.stroke();
    // apron strap
    ctx.strokeStyle = '#cfd8dc'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-r * 0.4, -r * 0.6); ctx.lineTo(-r * 0.15, r * 0.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(r * 0.4, -r * 0.6); ctx.lineTo(r * 0.15, r * 0.4); ctx.stroke();
    // toque
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, -r * 0.75, r * 0.5, r * 0.28, 0, Math.PI, 0); ctx.fill();
    ctx.fillRect(-r * 0.28, -r * 0.95, r * 0.56, r * 0.2);
    // face
    ctx.fillStyle = '#f0c8a0'; ctx.beginPath(); ctx.arc(0, -r * 0.1, r * 0.42, 0, 7); ctx.fill();
    // mustache
    ctx.fillStyle = '#5d4037';
    ctx.beginPath(); ctx.ellipse(-3, 0, 4, 2, 0.2, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(3, 0, 4, 2, -0.2, 0, 7); ctx.fill();
    // eyes look toward facing
    const fa = p.face;
    ctx.fillStyle = '#263238';
    ctx.beginPath(); ctx.arc(Math.cos(fa) * 4 - 4, Math.sin(fa) * 3 - 4, 2, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(Math.cos(fa) * 4 + 4, Math.sin(fa) * 3 - 4, 2, 0, 7); ctx.fill();
    // spatula arm toward facing
    const swinging = p.atkCd > DATA.player.attackCd - 0.16;
    const ang = swinging ? fa - 1.1 + (DATA.player.attackCd - p.atkCd) * 9 : fa;
    ctx.save(); ctx.rotate(ang);
    ctx.strokeStyle = '#eceff1'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(r * 0.5, 0); ctx.lineTo(r * 1.25, 0); ctx.stroke();
    ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(r * 1.2, 0); ctx.lineTo(r * 1.7, 0); ctx.stroke();
    ctx.fillStyle = '#b0bec5';
    ctx.save(); ctx.translate(r * 1.75, 0); ctx.rotate(0.3);
    ctx.fillRect(-2, -7, 9, 14);
    ctx.restore();
    ctx.restore();
    // status rings
    if (p.armor > 0) { ctx.strokeStyle = '#7cb342'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.arc(0, 0, r + 5, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    if (p.speedMul > 1) { ctx.strokeStyle = '#4fc3f7'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r + 8, 0, 7); ctx.stroke(); }
    if (p.dmgMul > 1) { ctx.strokeStyle = '#ff8a65'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r + 11, 0, 7); ctx.stroke(); }
    ctx.restore();
  }

  function drawSwoosh(ctx, p) {
    const t = (DATA.player.attackCd - p.atkCd) / 0.16; // 0..1
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.face);
    ctx.globalAlpha = (1 - t) * 0.7;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 5 * (1 - t) + 1; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, DATA.player.attackRange * 0.8, -0.9 + t * 1.4, 0.2 + t * 1.4); ctx.stroke();
    ctx.restore(); ctx.globalAlpha = 1;
  }

  // ---------- screens ----------
  function drawTitle(ctx, s, vw, vh) {
    const bg = makeBg(vw, vh);
    ctx.drawImage(bg, 0, 0, vw, vh);
    // grill flame glow center-bottom
    FX.glow(ctx, vw / 2, vh * 0.78, Math.min(vw, vh) * 0.4, '#ff6a00', 0.30);
    // chef silhouette with spatula
    ctx.save(); ctx.translate(vw / 2, vh * 0.66); ctx.scale(vh / 620, vh / 620);
    ctx.fillStyle = 'rgba(20,12,6,0.85)';
    ctx.beginPath(); ctx.arc(0, -30, 34, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -88, 22, 12, 0, Math.PI, 0); ctx.fill();
    ctx.fillRect(-16, -102, 32, 16);
    ctx.strokeStyle = 'rgba(20,12,6,0.85)'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(24, -10); ctx.lineTo(70, -55); ctx.stroke();
    ctx.fillStyle = 'rgba(20,12,6,0.85)';
    ctx.save(); ctx.translate(74, -58); ctx.rotate(0.5); ctx.fillRect(-3, -10, 26, 20); ctx.restore();
    // little food enemies orbiting
    const t = T;
    for (let i = 0; i < 5; i++) {
      const a = t * 0.7 + i * 1.256;
      const fx = Math.cos(a) * 150, fy = Math.sin(a) * 46 - 30;
      ctx.fillStyle = ['#ffb300', '#7cb342', '#d7a86e', '#ce93d8', '#ff8a65'][i];
      ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.arc(fx, fy, 12 + (i % 3) * 3, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    // title text in device px
    const u = Math.min(vw / VW, vh / VH);
    FX.text(ctx, 'GRILL LINE BRAWL', vw / 2, vh * 0.20, Math.max(26, 64 * u), '#ffb300', { bold: true, stroke: true, strokeColor: 'rgba(0,0,0,0.7)' });
    FX.text(ctx, 'The fast food fights back', vw / 2, vh * 0.27, Math.max(13, 20 * u), '#d7a86e', { stroke: true, strokeColor: 'rgba(0,0,0,0.7)' });
    FX.text(ctx, 'one spatula against the whole menu', vw / 2, vh * 0.315, Math.max(11, 15 * u), '#9a8a70', {});
    FX.text(ctx, 'WASD / ARROWS — move      SPACE / Z — attack      ENTER — start', vw / 2, vh * 0.82, Math.max(11, 15 * u), '#e8dcc8', { stroke: true, strokeColor: 'rgba(0,0,0,0.7)' });
    FX.text(ctx, 'survive 6 waves · grab dropped pickups · M — reduce motion', vw / 2, vh * 0.87, Math.max(10, 13 * u), '#8a7a60', {});
    if (s.score) FX.text(ctx, `high score: ${s.score}`, vw / 2, vh * 0.92, Math.max(11, 14 * u), '#ffd54f', {});
    FX.vignette(ctx, vw, vh, 0.4);
  }

  function drawEnd(ctx, s, vw, vh) {
    const bg = makeBg(vw, vh);
    ctx.drawImage(bg, 0, 0, vw, vh);
    FX.darkness(ctx, vw, vh, 0.72);
    const u = Math.min(vw / VW, vh / VH);
    const win = s.phase === 'win';
    FX.text(ctx, win ? 'KITCHEN CONQUERED!' : 'GAME OVER', vw / 2, vh * 0.42, Math.max(26, 46 * u), win ? '#ffd54f' : '#ef5350', { bold: true, stroke: true, strokeColor: 'rgba(0,0,0,0.8)' });
    FX.text(ctx, `SCORE ${s.score} — reached wave ${s.wave + 1}`, vw / 2, vh * 0.52, Math.max(14, 20 * u), '#fff', { stroke: true, strokeColor: 'rgba(0,0,0,0.8)' });
    FX.text(ctx, 'ENTER — back to title', vw / 2, vh * 0.60, Math.max(12, 16 * u), '#ffd54f', { stroke: true, strokeColor: 'rgba(0,0,0,0.8)' });
  }

  // ---------- HUD ----------
  function drawHUD(ctx, s, vw, vh) {
    const u = Math.min(vw / VW, vh / VH);
    // top bar
    FX.panel(ctx, 0, 0, vw, Math.max(44, 52 * u), { fill: 'rgba(12,8,4,0.82)', radius: 0 });
    FX.text(ctx, `WAVE ${s.wave + 1}/${DATA.waves.length}`, 14, 20 * u + 8, Math.max(12, 16 * u), '#ffb300', { align: 'left', bold: true });
    FX.text(ctx, `SCORE ${s.score}`, 14, 38 * u + 8, Math.max(11, 14 * u), '#e8dcc8', { align: 'left' });
    // hp bar right
    const p = s.player, bw = Math.min(220, vw * 0.3), bx = vw - bw - 14, by = 10 * u;
    FX.text(ctx, 'HP', bx, by + 14 * u, Math.max(10, 12 * u), '#ef5350', { align: 'left', bold: true });
    FX.bar(ctx, bx + 26 * u, by + 4 * u, bw - 30 * u, Math.max(8, 12 * u), p.hp / p.maxHp, { fg: '#ef5350', bg: 'rgba(0,0,0,0.55)' });
    FX.text(ctx, `${p.hp}/${p.maxHp}`, bx + bw - 8 * u, by + 14 * u, Math.max(10, 12 * u), '#fff', { align: 'right' });
    if (p.armor > 0) FX.text(ctx, `ARMOR x${p.armor}`, bx, by + 30 * u, Math.max(10, 12 * u), '#7cb342', { align: 'left' });
    // toast
    if (s.msgT > 0) {
      const a = Math.min(1, s.msgT / 0.4);
      FX.text(ctx, s.msg, vw / 2, vh - Math.max(18, 26 * u), Math.max(14, 20 * u), '#ffd54f', { bold: true, alpha: a, stroke: true, strokeColor: 'rgba(0,0,0,0.8)' });
    }
    if (s.phase === 'inter') {
      FX.darkness(ctx, vw, vh, 0.45);
      FX.text(ctx, 'WAVE CLEAR!', vw / 2, vh / 2, Math.max(26, 44 * u), '#ffd54f', { bold: true, stroke: true, strokeColor: 'rgba(0,0,0,0.8)' });
      FX.text(ctx, `next: wave ${s.wave + 2}`, vw / 2, vh / 2 + 36 * u, Math.max(13, 18 * u), '#fff', { stroke: true, strokeColor: 'rgba(0,0,0,0.8)' });
    }
  }

  // ---------- main ----------
  function draw(ctx, s, vw, vh) {
    vw = vw || VW; vh = vh || VH;
    const dt = 1 / 60; T += dt;
    stepDecor(s, vw, vh, dt);

    if (s.phase === 'title') { drawTitle(ctx, s, vw, vh); return; }
    if (s.phase === 'over' || s.phase === 'win') { drawEnd(ctx, s, vw, vh); return; }

    const bg = makeBg(vw, vh);
    ctx.drawImage(bg, 0, 0, vw, vh);
    const R = arenaRect(vw, vh);
    drawArena(ctx, s, R);
    FX.drawParts(ctx, decor);
    drawHUD(ctx, s, vw, vh);
    FX.vignette(ctx, vw, vh, 0.35);
  }

  return { draw, VW, VH };
})();
if (typeof module !== 'undefined') module.exports = RENDER;
