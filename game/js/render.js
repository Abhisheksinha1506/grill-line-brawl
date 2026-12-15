'use strict';
// Grill Line Brawl — canvas renderer. Reads the simulation and draws it.
const RENDER = (() => {
  const VW = 800, VH = 620, TAU = FX.TAU;
  const OX = (VW - DATA.arena.w) / 2, OY = (VH - DATA.arena.h) / 2 + 14; // arena corner on the stage
  const DINER = "'Arial Rounded MT Bold','Cooper Black','Trebuchet MS',sans-serif";
  const LINE = '#2a1512';

  let prev = null, shake = 0, stains = [], swing = 0, lastCd = 0;

  // ---------- kitchen ----------
  function floor(g, w, h, v) {
    const ax = OX - v.x, ay = OY - v.y, aw = DATA.arena.w, ah = DATA.arena.h;
    // wall tiles around the room
    g.fillStyle = '#5c2a26'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 22) for (let x = -(y / 22 % 2) * 22; x < w; x += 44) {
      const q = FX.rnd(x * 3 + y); FX.box(g, x + 1, y + 1, 42, 20, 3); g.fillStyle = `rgb(${142 + q * 20},${62 + q * 12},${52 + q * 10})`; g.fill();
      g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(x + 4, y + 3, 34, 3);
    }
    // checkered floor
    g.save(); FX.box(g, ax, ay, aw, ah, 10); g.clip();
    for (let y = 0; y < ah; y += 40) for (let x = 0; x < aw; x += 40) {
      const dark = (x / 40 + y / 40) % 2, q = FX.rnd(x + y * 7) * 10;
      g.fillStyle = dark ? `rgb(${176 + q},${66 + q},${52 + q})` : `rgb(${240 - q},${224 - q},${194 - q})`; g.fillRect(ax + x, ay + y, 40, 40);
      g.fillStyle = 'rgba(255,255,255,.14)'; FX.poly(g, [ax + x + 3, ay + y + 3, ax + x + 26, ay + y + 3, ax + x + 3, ay + y + 26]); g.fill();
      g.strokeStyle = 'rgba(70,24,18,.4)'; g.lineWidth = 1.5; g.strokeRect(ax + x, ay + y, 40, 40);
    }
    for (let i = 0; i < 26; i++) { const x = ax + FX.rnd(i) * aw, y = ay + FX.rnd(i + 40) * ah; g.fillStyle = 'rgba(80,36,14,.1)'; FX.disc(g, x, y, 12 + FX.rnd(i + 9) * 34, 8 + FX.rnd(i + 5) * 18); g.fill(); }
    for (const [x, y] of [[190, 260], [570, 260]]) { // drains
      FX.disc(g, ax + x, ay + y, 17); g.fillStyle = '#6e6a70'; g.fill(); g.strokeStyle = '#3c383e'; g.lineWidth = 3; g.stroke();
      for (let i = -2; i < 3; i++) { g.beginPath(); g.moveTo(ax + x + i * 5, ay + y - 9); g.lineTo(ax + x + i * 5, ay + y + 9); g.stroke(); }
    }
    const inner = FX.fade(g, 0, ay, 0, ay + 46, ['rgba(40,10,8,.55)', 'rgba(40,10,8,0)']); g.fillStyle = inner; g.fillRect(ax, ay, aw, 46);
    g.fillStyle = FX.fade(g, ax, 0, ax + 28, 0, ['rgba(40,10,8,.4)', 'rgba(40,10,8,0)']); g.fillRect(ax, ay, 28, ah);
    g.fillStyle = FX.fade(g, ax + aw - 28, 0, ax + aw, 0, ['rgba(40,10,8,0)', 'rgba(40,10,8,.4)']); g.fillRect(ax + aw - 28, ay, 28, ah);
    g.restore();
    counters(g, w, h, ax, ay, aw, ah);
  }

  function steel(g, x, y, w, h) {
    FX.box(g, x, y, w, h, 6); FX.ink(g, FX.fade(g, 0, y, 0, y + h, ['#e4e8ee', '#9aa2ae', '#c4cad4']), 2.5, LINE);
    g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x + 6, y + 4, w - 12, 3);
  }
  function counters(g, w, h, ax, ay, aw, ah) {
    // a metal rail frames the room, with stations behind it where the window leaves space
    g.strokeStyle = LINE; g.lineWidth = 15; FX.box(g, ax - 4, ay - 4, aw + 8, ah + 8, 13); g.stroke();
    g.strokeStyle = '#b8bec8'; g.lineWidth = 10; g.stroke(); g.strokeStyle = '#f4f6fa'; g.lineWidth = 2.5; FX.box(g, ax - 6, ay - 6, aw + 12, ah + 12, 14); g.stroke();
    const side = ax - 26;
    if (side > 60) for (const s of [0, 1]) {
      const x = s ? ax + aw + 18 : ax - 18 - Math.min(side, 120), cw = Math.min(side, 120);
      for (let i = 0; i < 4; i++) {
        const y = ay + 10 + i * 128; steel(g, x, y, cw, 116);
        const cx = x + cw / 2, cy = y + 58;
        if ((i + s) % 4 === 0) for (const d of [-26, 26]) { FX.disc(g, cx, cy + d, 22); FX.ink(g, '#2c282e', 2, LINE); for (let k = 1; k < 4; k++) { FX.disc(g, cx, cy + d, k * 6); g.strokeStyle = k === 3 ? '#ff6a2a' : '#ffae4a'; g.lineWidth = 2.6; g.stroke(); } }
        else if ((i + s) % 4 === 1) { FX.box(g, cx - 32, cy - 40, 64, 80, 6); FX.ink(g, '#c98a4e', 2, LINE); for (let k = 0; k < 5; k++) { FX.disc(g, cx - 12 + (k % 2) * 24, cy - 26 + k * 13, 9); FX.ink(g, '#e8402e', 1.6, LINE); FX.disc(g, cx - 12 + (k % 2) * 24, cy - 26 + k * 13, 5); g.fillStyle = '#ff9a7a'; g.fill(); } }
        else if ((i + s) % 4 === 2) { FX.box(g, cx - 34, cy - 42, 68, 84, 5); FX.ink(g, '#39343a', 2, LINE); for (let k = 0; k < 8; k++) { g.strokeStyle = '#6c6670'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 30, cy - 36 + k * 10); g.lineTo(cx + 30, cy - 36 + k * 10); g.stroke(); } for (const [dx, dy] of [[-15, -20], [15, -16], [-12, 16], [16, 20]]) { FX.disc(g, cx + dx, cy + dy, 13); FX.ink(g, '#7a3c22', 2, LINE); FX.disc(g, cx + dx - 3, cy + dy - 3, 6); g.fillStyle = 'rgba(255,190,120,.25)'; g.fill(); } }
        else { for (let k = 0; k < 4; k++) { FX.disc(g, cx, cy - 32 + k * 21, 24, 14); FX.ink(g, '#f8f4ea', 1.8, LINE); FX.disc(g, cx, cy - 32 + k * 21, 15, 8); g.strokeStyle = '#d04a3a'; g.lineWidth = 2; g.stroke(); } }
      }
    }
  }

  // ---------- food fighters ----------
  // Each is drawn standing on y = 0, about 34 units tall, looking towards `look` (-1..1).
  function eyes(ctx, x, y, gap, look, size, mood) {
    for (const d of [-1, 1]) {
      FX.disc(ctx, x + d * gap + look * 1.5, y, size, size * 1.15); FX.ink(ctx, '#fff', 1.2, LINE);
      FX.disc(ctx, x + d * gap + look * (1.5 + size * 0.4), y + size * 0.2, size * 0.48); ctx.fillStyle = '#1c0d0a'; ctx.fill();
      ctx.strokeStyle = LINE; ctx.lineWidth = size * 0.5; ctx.beginPath(); ctx.moveTo(x + d * (gap + size * 1.1) + look, y - size * 1.7); ctx.lineTo(x + d * (gap - size * 0.8) + look, y - size * (mood || 0.75)); ctx.stroke();
    }
  }
  function grin(ctx, x, y, w, h) {
    ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x, y - h * 0.4, x + w, y); ctx.quadraticCurveTo(x, y + h * 2, x - w, y); ctx.closePath(); FX.ink(ctx, '#4a0f14', 1.2, LINE);
    ctx.fillStyle = '#fff'; for (let i = -1; i < 2; i++) { FX.poly(ctx, [x + i * w * 0.5 - 1.8, y - h * 0.05, x + i * w * 0.5, y + h * 0.5, x + i * w * 0.5 + 1.8, y - h * 0.05]); ctx.fill(); }
  }
  function limbs(ctx, step, hip, color, shoe, armY, reach) {
    for (const d of [-1, 1]) {
      const lift = Math.max(0, Math.sin(step + (d > 0 ? 0 : Math.PI))) * 4;
      for (const [c, w] of [[LINE, 5.4], [color, 3]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(d * hip, -9); ctx.lineTo(d * hip, -2 - lift); ctx.stroke(); }
      FX.disc(ctx, d * (hip + 1), -1.6 - lift, 4.8, 3); FX.ink(ctx, shoe, 1.2, LINE);
      const sw = Math.sin(step + d) * 3;
      for (const [c, w] of [[LINE, 5]].concat([[color, 2.8]])) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(d * reach * 0.7, armY); ctx.quadraticCurveTo(d * reach * 1.2, armY + 4, d * reach * 1.3, armY - 5 + sw); ctx.stroke(); }
      FX.disc(ctx, d * reach * 1.3, armY - 6 + sw, 3.3); FX.ink(ctx, '#fff', 1.2, LINE);
    }
  }

  const FOOD = {
    fry(ctx, t, look, c) {
      limbs(ctx, t * 11, 5, '#e8a82a', '#c22c24', -16, 10);
      for (let i = 0; i < 6; i++) { const x = -8 + i * 3.2, h = 12 + (i * 7 % 5) * 2, sw = Math.sin(t * 8 + i) * 0.06; ctx.save(); ctx.translate(x, -20); ctx.rotate(sw + (i - 2.5) * 0.05); FX.box(ctx, -2.2, -h, 4.4, h + 4, 1); FX.ink(ctx, c(i % 2 ? '#ffd84e' : '#f8bc30'), 1.2, LINE); ctx.restore(); }
      FX.poly(ctx, [-11, -25, 11, -25, 8.5, -6, -8.5, -6]); FX.ink(ctx, c('#e2382c'), 1.7, LINE);
      ctx.save(); ctx.clip(); ctx.fillStyle = c('#fff2d8'); ctx.fillRect(-4, -26, 3, 22); ctx.fillRect(3, -26, 3, 22); ctx.restore();
      eyes(ctx, 0, -18, 4, look, 3.1); grin(ctx, look, -11.5, 4.2, 3);
    },
    pickle(ctx, t, look, c) {
      limbs(ctx, t * 9, 5, '#5c9632', '#3a5a1e', -17, 11);
      ctx.beginPath(); ctx.moveTo(-10, -12); ctx.bezierCurveTo(-13, -44, 13, -46, 10.5, -12); ctx.bezierCurveTo(9, -3, -8, -3, -10, -12); ctx.closePath(); FX.ink(ctx, c(FX.fade(ctx, -10, 0, 10, 0, ['#b2dc58', '#4e8c2c'])), 1.8, LINE);
      ctx.fillStyle = c('rgba(40,90,20,.55)'); for (const [x, y] of [[-6, -31], [5, -34], [7, -13], [-7, -11], [0, -38], [8, -24]]) { FX.disc(ctx, x, y, 1.7, 1.4); ctx.fill(); }
      ctx.strokeStyle = 'rgba(255,255,220,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-7, -18); ctx.quadraticCurveTo(-9, -28, -5, -34); ctx.stroke();
      eyes(ctx, 0, -24, 4.2, look, 3.4); grin(ctx, look, -15, 5, 3.4);
    },
    nugget(ctx, t, look, c) {
      limbs(ctx, t * 13, 5, '#b87434', '#6c3c1c', -14, 11);
      ctx.beginPath(); ctx.moveTo(-12, -13); ctx.bezierCurveTo(-15, -25, -9, -31, -2, -28); ctx.bezierCurveTo(6, -34, 15, -27, 12, -17); ctx.bezierCurveTo(15, -7, 6, -3, -1, -5); ctx.bezierCurveTo(-8, -2, -13, -6, -12, -13); ctx.closePath(); FX.ink(ctx, c(FX.fade(ctx, 0, -30, 0, -4, ['#f6c060', '#b06a26'])), 1.8, LINE);
      for (let i = 0; i < 16; i++) { ctx.fillStyle = c(i % 2 ? 'rgba(255,236,170,.8)' : 'rgba(110,50,14,.5)'); FX.disc(ctx, -9 + FX.rnd(i) * 18, -26 + FX.rnd(i + 7) * 19, 1); ctx.fill(); }
      FX.box(ctx, -12.5, -25, 25, 5, 1.5); FX.ink(ctx, c('#d22c2c'), 1.2, LINE); FX.poly(ctx, [-12, -23, -21, -27 + Math.sin(t * 12) * 2, -19, -19]); FX.ink(ctx, c('#d22c2c'), 1.2, LINE);
      eyes(ctx, 0, -16.5, 4.4, look, 3.2); grin(ctx, look, -10, 4.4, 2.8);
    },
    shake(ctx, t, look, c) {
      limbs(ctx, t * 7, 6, '#f0b4d4', '#8a3c78', -18, 13);
      ctx.save(); ctx.translate(5, -38); ctx.rotate(0.25); FX.box(ctx, -2, -14, 4, 18, 1.5); FX.ink(ctx, c('#fff'), 1.2, LINE); ctx.fillStyle = c('#e83a4a'); for (let i = 0; i < 3; i++) ctx.fillRect(-2, -12 + i * 6, 4, 2.6); ctx.restore();
      ctx.beginPath(); ctx.moveTo(-13, -33); ctx.bezierCurveTo(-16, -43, -4, -42, -4, -42); ctx.bezierCurveTo(-1, -51, 8, -46, 7, -41); ctx.bezierCurveTo(16, -43, 16, -33, 13, -33); ctx.closePath(); FX.ink(ctx, c('#fff6ec'), 1.6, LINE);
      FX.disc(ctx, -2, -47, 3.6); FX.ink(ctx, c('#e8283a'), 1.3, LINE);
      FX.poly(ctx, [-13, -33, 13, -33, 9.5, -5, -9.5, -5]); FX.ink(ctx, c(FX.fade(ctx, -12, 0, 12, 0, ['#ffc2e0', '#d66cb0'])), 1.8, LINE);
      ctx.fillStyle = c('rgba(255,255,255,.5)'); FX.poly(ctx, [-10, -31, -6, -31, -5, -8, -7.5, -8]); ctx.fill(); ctx.beginPath(); ctx.moveTo(-13, -33); for (let i = 0; i < 5; i++) ctx.quadraticCurveTo(-10.4 + i * 5.2, -24 - (i % 2) * 5, -7.8 + i * 5.2, -33); ctx.fillStyle = c('#fff6ec'); ctx.fill();
      eyes(ctx, 0, -20, 4.8, look, 3.7); grin(ctx, look, -11.5, 5, 3.2);
    },
    boss(ctx, t, look, c) {
      limbs(ctx, t * 6, 11, '#d88a3a', '#3a2420', -24, 27);
      FX.box(ctx, -25, -18, 50, 13, 6); FX.ink(ctx, c(FX.fade(ctx, 0, -18, 0, -5, ['#e8a24c', '#a8602a'])), 2, LINE);
      ctx.beginPath(); ctx.moveTo(-28, -19); for (let i = 0; i <= 8; i++) ctx.quadraticCurveTo(-28 + i * 7 - 3.5, -13 - (i % 2) * 5, -28 + i * 7, -19); ctx.lineTo(28, -24); ctx.lineTo(-28, -24); ctx.closePath(); FX.ink(ctx, c('#74c03c'), 1.6, LINE);
      FX.box(ctx, -27, -31, 54, 10, 5); FX.ink(ctx, c('#6c3018'), 2, LINE);
      FX.poly(ctx, [-27, -32, 27, -32, 20, -25, 10, -31, 0, -22, -10, -31, -20, -25]); FX.ink(ctx, c('#ffc832'), 1.5, LINE);
      FX.box(ctx, -25, -37, 50, 6, 3); FX.ink(ctx, c('#e23a2c'), 1.5, LINE);
      ctx.beginPath(); ctx.moveTo(-27, -36); ctx.bezierCurveTo(-28, -70, 28, -70, 27, -36); ctx.closePath(); FX.ink(ctx, c(FX.fade(ctx, 0, -62, 0, -36, ['#ffcb74', '#c8782e'])), 2.2, LINE);
      ctx.fillStyle = c('#fff0c8'); for (const [x, y] of [[-15, -52], [-5, -59], [8, -58], [17, -51], [1, -54]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(x * 0.05); FX.disc(ctx, 0, 0, 2.5, 1.4); ctx.fill(); ctx.restore(); }
      FX.box(ctx, -15, -71, 30, 10, 2); FX.ink(ctx, c('#fff'), 1.8, LINE); ctx.beginPath(); for (const [x, y, r] of [[-11, -77, 8], [0, -82, 10], [11, -77, 8]]) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); } ctx.strokeStyle = LINE; ctx.lineWidth = 3.6; ctx.stroke(); ctx.fillStyle = c('#fff'); ctx.fill(); ctx.fillRect(-13, -78, 26, 11);
      eyes(ctx, 0, -46, 9, look, 6, 0.6); grin(ctx, look * 2, -30, 13, 7);
    },
  };

  function enemy(ctx, e, p, t) {
    const x = OX + e.x, y = OY + e.y, hop = Math.abs(Math.sin(t * 6 + e.wob)) * (e.type === 'boss' ? 2 : 3.4), k = { fry: 1.08, pickle: 1.05, nugget: 1.12, shake: 1.05, boss: 1.12 }[e.type];
    FX.shadow(ctx, x, y + e.radius * 0.7, e.radius * 1.05, e.radius * 0.36, 0.36);
    if (e.type === 'boss') FX.glow(ctx, x, y - 20, 90, '#ff4020', 0.35 + Math.sin(t * 5) * 0.1);
    ctx.save(); ctx.translate(x, y + e.radius * 0.7 - hop); const hit = Math.max(0, e.hitT) / 0.15;
    ctx.scale(k * (1 + hit * 0.22), k * (1 - hit * 0.2)); ctx.rotate(Math.sin(t * 6 + e.wob) * 0.06);
    FOOD[e.type](ctx, t + e.wob, FX.clamp((p.x - e.x) / 80, -1, 1), e.hitT > 0.04 ? () => '#fff' : q => q); ctx.restore();
    if (e.hp < e.maxHp && e.type !== 'boss') FX.bar(ctx, x - 17, y - e.radius * 2.4 - 18, 34, 7, e.hp / e.maxHp, ['#ffd070', '#e8502c']);
  }

  // ---------- chef ----------
  function spatula(ctx) {
    for (const [c, w] of [[LINE, 6], ['#8a4a28', 3.6]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(11, 0); ctx.stroke(); }
    for (const [c, w] of [[LINE, 4.4], ['#d4dae4', 2.2]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(22, 0); ctx.stroke(); }
    FX.box(ctx, 21, -8.5, 18, 17, 3); FX.ink(ctx, FX.fade(ctx, 21, -8, 39, 8, ['#ffffff', '#9aa6b8']), 1.8, LINE); ctx.fillStyle = LINE; for (const y of [-4.5, 0, 4.5]) { FX.box(ctx, 25, y - 1, 10, 2, 1); ctx.fill(); }
  }
  /** Chef standing on y = 0. `walk` is the stride phase, `face` the facing angle, `sw` swing progress 1..0. */
  function chef(ctx, t, walk, moving, face, sw) {
    const look = Math.cos(face), back = Math.sin(face) < -0.5, dir = look < -0.2 ? -1 : 1, bob = moving ? Math.abs(Math.sin(walk)) * 2 : Math.sin(t * 3) * 0.6;
    const arm = () => {
      ctx.save(); ctx.translate(dir * 8, -19 - bob); const a = face + (sw > 0 ? FX.lerp(1.25, -1.25, sw) : 0.35 * dir) ; ctx.rotate(a);
      for (const [c, w] of [[LINE, 8], ['#fff', 5.4]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(8, 0); ctx.stroke(); }
      FX.disc(ctx, 10, 0, 3.8); FX.ink(ctx, '#f2bd92', 1.3, LINE); ctx.translate(10, 0); spatula(ctx); ctx.restore();
    };
    if (back) arm();
    for (const d of [-1, 1]) { const l = moving ? Math.max(0, Math.sin(walk + (d > 0 ? 0 : Math.PI))) * 5 : 0; FX.box(ctx, d * 5 - 3.5, -12, 7, 11 - l, 2); FX.ink(ctx, '#39456a', 1.4, LINE); FX.disc(ctx, d * 5 + look, -1.5 - l, 5.6, 3.4); FX.ink(ctx, '#2a2226', 1.3, LINE); }
    ctx.save(); ctx.translate(0, -bob);
    FX.box(ctx, -11, -27, 22, 19, 7); FX.ink(ctx, FX.fade(ctx, -11, 0, 11, 0, ['#ffffff', '#d4d9e6']), 1.8, LINE);
    if (!back) {
      FX.poly(ctx, [-7 + look * 2, -18, 7 + look * 2, -18, 9 + look, -7, -9 + look, -7]); FX.ink(ctx, '#e23e30', 1.3, LINE); ctx.fillStyle = '#ffe9c8'; FX.disc(ctx, look * 2, -12, 2.6); ctx.fill();
      ctx.fillStyle = '#3a4468'; for (const y of [-23, -20]) for (const d of [-3, 3]) { FX.disc(ctx, d + look * 2, y, 1); ctx.fill(); }
    }
    ctx.save(); ctx.translate(-dir * 10, -20); ctx.rotate(dir * (0.4 + (moving ? Math.sin(walk) * 0.5 : 0))); FX.box(ctx, -2.8, 0, 5.6, 10, 2.8); FX.ink(ctx, '#f0f2f8', 1.4, LINE); FX.disc(ctx, 0, 11, 3.2); FX.ink(ctx, '#f2bd92', 1.2, LINE); ctx.restore();
    FX.box(ctx, -6, -30, 12, 5, 2); FX.ink(ctx, '#e23e30', 1.3, LINE);
    FX.disc(ctx, 0, -36, 9.6, 8.8); FX.ink(ctx, '#f6c79c', 1.8, LINE);
    if (!back) {
      for (const d of [-1, 1]) { FX.disc(ctx, d * 3.6 + look * 3, -37.5, 1.4, 2); ctx.fillStyle = '#20120e'; ctx.fill(); ctx.strokeStyle = '#4a2818'; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.moveTo(d * 5.6 + look * 3, -42); ctx.lineTo(d * 2 + look * 3, -40.6); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(look * 3, -33.6); ctx.quadraticCurveTo(look * 3 - 4, -36, look * 3 - 8.5, -31); ctx.quadraticCurveTo(look * 3 - 3, -29, look * 3, -32); ctx.quadraticCurveTo(look * 3 + 3, -29, look * 3 + 8.5, -31); ctx.quadraticCurveTo(look * 3 + 4, -36, look * 3, -33.6); ctx.closePath(); FX.ink(ctx, '#5a3018', 1, LINE); FX.disc(ctx, look * 4, -35, 2.3, 1.9); FX.ink(ctx, '#e89a72', 0.9, LINE);
    }
    ctx.beginPath(); for (const [x, y, r] of [[-7, -51, 6.4], [0, -55, 7.8], [7, -51, 6.4]]) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); } ctx.strokeStyle = LINE; ctx.lineWidth = 3.4; ctx.stroke();
    FX.box(ctx, -9, -50, 18, 8.5, 2); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fill(); ctx.beginPath(); for (const [x, y, r] of [[-7, -51, 6.4], [0, -55, 7.8], [7, -51, 6.4]]) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); } ctx.fill();
    ctx.strokeStyle = '#c4cad8'; ctx.lineWidth = 1.3; for (const x of [-4, 0, 4]) { ctx.beginPath(); ctx.moveTo(x, -49); ctx.lineTo(x, -44); ctx.stroke(); } ctx.restore();
    if (!back) arm();
  }

  function pickupArt(ctx, pk) {
    if (pk.effect === 'heal') { ctx.save(); ctx.translate(0, 14); ctx.scale(0.85, 0.85); for (let i = 0; i < 5; i++) { FX.box(ctx, -8 + i * 3.4, -30 - (i % 2) * 4, 3.6, 16, 1); FX.ink(ctx, '#ffd84e', 1.1, LINE); } FX.poly(ctx, [-11, -23, 11, -23, 8, -5, -8, -5]); FX.ink(ctx, '#e2382c', 1.6, LINE); ctx.restore(); }
    else if (pk.effect === 'speed') { FX.poly(ctx, [-7, -6, 7, -6, 5, 11, -5, 11]); FX.ink(ctx, '#f49acb', 1.5, LINE); FX.disc(ctx, 0, -7, 8, 5); FX.ink(ctx, '#fff6ec', 1.4, LINE); FX.disc(ctx, 0, -12, 2.6); FX.ink(ctx, '#e8283a', 1.1, LINE); }
    else if (pk.effect === 'dmg') { FX.box(ctx, -6.5, -11, 13, 22, 3); FX.ink(ctx, FX.fade(ctx, -6, 0, 6, 0, ['#8fe4ff', '#2a8ad0']), 1.6, LINE); FX.poly(ctx, [1, -7, -4, 2, 0, 2, -1, 8, 4, -1, 0, -1]); ctx.fillStyle = '#fff36a'; ctx.fill(); }
    else if (pk.effect === 'maxhp') { FX.box(ctx, -11, 3, 22, 6, 3); FX.ink(ctx, '#d88e40', 1.4, LINE); FX.box(ctx, -12, -1, 24, 5, 2.4); FX.ink(ctx, '#6c3018', 1.4, LINE); FX.box(ctx, -12, -3.6, 24, 3.6, 1.6); FX.ink(ctx, '#74c03c', 1.1, LINE); ctx.beginPath(); ctx.moveTo(-11, -3); ctx.bezierCurveTo(-11, -15, 11, -15, 11, -3); ctx.closePath(); FX.ink(ctx, '#f2b257', 1.5, LINE); }
    else if (pk.effect === 'armor') { for (const [c, w] of [[LINE, 8.6], ['#f2b050', 5.6], ['#ffe0a0', 1.6]]) { ctx.strokeStyle = c; ctx.lineWidth = w; FX.disc(ctx, 0, 0, 8.4); ctx.stroke(); } }
    else { FX.disc(ctx, 0, 0, 10.5); FX.ink(ctx, '#5c9a30', 1.6, LINE); FX.disc(ctx, 0, 0, 7.4); ctx.fillStyle = '#cdea8a'; ctx.fill(); ctx.fillStyle = '#86b84a'; for (let i = 0; i < 5; i++) { FX.disc(ctx, Math.cos(i * 1.26) * 4, Math.sin(i * 1.26) * 4, 1.3); ctx.fill(); } }
  }

  // ---------- events seen by comparing frames ----------
  function react(s) {
    const p = s.player;
    if (!prev || prev.p !== p) { prev = { p, list: [], picks: [], hp: p.hp }; stains = []; FX.clear(); shake = 0; lastCd = 0; swing = 0; }
    const now = new Set(s.enemies);
    for (const e of prev.list) if (!now.has(e)) {
      const x = OX + e.x, y = OY + e.y, big = e.type === 'boss' ? 2.6 : 1;
      stains.push({ x, y: y + 6, r: e.radius * 1.5, c: e.color, seed: e.wob * 50, t: 9 });
      FX.burst(14 * big, 210, { kind: 'chunk', x, y, life: 0.65, size: 3.4 * big, color: e.color, drag: 3 });
      FX.burst(7 * big, 60, { kind: 'smoke', x, y, life: 0.6, size: 8 * big, grow: 24, color: '#fff2dc', alpha: 0.4 });
      FX.emit({ kind: 'ring', x, y, life: 0.3, size: 9, grow: 170 * big, color: '#fff0c0' });
      FX.emit({ kind: 'text', str: '+' + e.score, x, y: y - 26, vx: 0, vy: -50, life: 0.9, size: 18 + big * 2, color: '#ffe27a' });
    }
    for (const e of s.enemies) if (e.hitT > 0.13 && !FX.mem(e).hit) { FX.mem(e).hit = true; FX.burst(7, 220, { kind: 'spark', x: OX + e.x, y: OY + e.y - 8, life: 0.25, size: 3, color: '#fff4c0' }); } else if (e.hitT <= 0) FX.mem(e).hit = false;
    for (const pk of prev.picks) if (!s.pickups.includes(pk) && pk.t > 0.1) FX.burst(16, 150, { kind: 'spark', x: OX + pk.x, y: OY + pk.y, life: 0.5, size: 3, color: pk.color });
    if (p.atkCd > lastCd) swing = 1; lastCd = p.atkCd; swing = Math.max(0, swing - FX.view.dt / 0.2);
    if (p.hp < prev.hp) shake = 9;
    prev.list = s.enemies.slice(); prev.picks = s.pickups.slice(); prev.hp = p.hp;
  }

  function kitchen(ctx, v) { ctx.drawImage(FX.layer('kitchen', v.w, v.h, (g, w, h) => floor(g, w, h, v)), v.x, v.y, v.w, v.h); }

  function world(ctx, v, s) {
    const p = s.player, m = FX.mem(p), moved = m.x !== undefined && Math.hypot(p.x - m.x, p.y - m.y) > 0.2; m.x = p.x; m.y = p.y;
    react(s);
    shake = Math.max(s.shake > 0 ? s.shake * 22 : 0, shake - v.dt * 26);
    ctx.save(); if (!v.calm && shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    kitchen(ctx, v);
    for (const st of stains) { st.t -= v.dt; ctx.globalAlpha = FX.clamp(st.t / 4, 0, 0.62); ctx.fillStyle = st.c; FX.disc(ctx, st.x, st.y, st.r, st.r * 0.62); ctx.fill(); for (let i = 0; i < 7; i++) { const a = i * 0.9 + st.seed, q = st.r * (1.05 + FX.rnd(i + st.seed) * 0.5); FX.disc(ctx, st.x + Math.cos(a) * q, st.y + Math.sin(a) * q * 0.62, 2 + FX.rnd(i + st.seed) * 4); ctx.fill(); } } ctx.globalAlpha = 1; stains = stains.filter(q => q.t > 0);
    for (const pk of s.pickups) {
      if (pk.t < 3 && ((pk.t * 6) | 0) % 2 === 0) continue;
      const x = OX + pk.x, y = OY + pk.y - 4 + Math.sin(v.t * 4 + pk.x) * 3; FX.shadow(ctx, x, OY + pk.y + 12, 11, 4, 0.35); FX.glow(ctx, x, y, 34, pk.color, 0.75);
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2; FX.disc(ctx, x, OY + pk.y + 10, 16 + Math.sin(v.t * 5) * 2, 6); ctx.stroke(); ctx.save(); ctx.translate(x, y); ctx.scale(1.15, 1.15); pickupArt(ctx, pk); ctx.restore();
    }
    const cast = s.enemies.map(e => ({ y: e.y, draw: () => enemy(ctx, e, p, v.t) }));
    if (p.alive) cast.push({ y: p.y, draw: () => {
      const x = OX + p.x, y = OY + p.y; m.walk = (m.walk || 0) + (moved ? v.dt * 13 * p.speedMul : 0);
      FX.shadow(ctx, x, y + 10, 16, 6, 0.4);
      const aura = p.dmgMul > 1 ? '#ff6a2a' : p.speedMul > 1 ? '#5ad0ff' : p.armor > 0 ? '#ffd24a' : null; if (aura) FX.glow(ctx, x, y - 14, 52, aura, 0.75 + Math.sin(v.t * 8) * 0.15);
      if (p.speedMul > 1 && moved && !v.calm) FX.emit({ kind: 'smoke', x, y, vx: 0, vy: 0, life: 0.25, size: 9, color: '#9ae4ff', alpha: 0.35 });
      if (swing > 0) { // swipe shows the real reach of the spatula
        ctx.save(); ctx.translate(x, y - 6); ctx.rotate(p.face); ctx.globalAlpha = swing; const r = DATA.player.attackRange + 6, a = DATA.player.attackArc;
        ctx.beginPath(); ctx.arc(0, 0, r, -a, a); ctx.arc(-9, 0, r * 0.72, a * 0.9, -a * 0.9, true); ctx.closePath(); ctx.fillStyle = 'rgba(255,246,210,.85)'; ctx.fill(); ctx.restore();
      }
      ctx.globalAlpha = p.hurtT > 0 && ((p.hurtT * 14) | 0) % 2 === 0 ? 0.4 : 1; ctx.save(); ctx.translate(x, y + 10); chef(ctx, v.t, m.walk, moved, p.face, swing); ctx.restore(); ctx.globalAlpha = 1;
      if (p.armor > 0) { ctx.strokeStyle = 'rgba(255,210,90,.9)'; ctx.lineWidth = 4; FX.disc(ctx, x, y - 14, 30); ctx.stroke(); }
    } });
    cast.sort((a, b) => a.y - b.y).forEach(c => c.draw());
    for (const pt of s.particles) { ctx.globalAlpha = Math.min(1, pt.t * 2); ctx.fillStyle = pt.color; FX.disc(ctx, OX + pt.x, OY + pt.y, pt.r); ctx.fill(); } ctx.globalAlpha = 1;
    FX.particles(ctx);
    if (!v.calm && Math.random() < v.dt * 5) FX.emit({ kind: 'smoke', x: v.x + Math.random() * v.w, y: OY + (Math.random() < 0.5 ? -8 : DATA.arena.h + 12), vx: 6, vy: -26, life: 2.4, size: 9, grow: 15, color: '#fff', alpha: 0.12 });
    ctx.restore(); FX.vignette(ctx, 0.5, '#1c0606');
    if (p.hp / p.maxHp < 0.3 && p.alive) FX.vignette(ctx, 0.45 + Math.sin(v.t * 6) * 0.15, '#d01c1c');
  }

  // ---------- screens ----------
  const say = (ctx, str, x, y, o) => FX.text(ctx, str, x, y, Object.assign({ font: DINER, line: LINE, width: 5 }, o));

  function hud(ctx, v, s) {
    const p = s.player, L = v.x + 18, R = v.x + v.w - 18, T = v.y + 10, B = v.y + v.h;
    FX.box(ctx, L - 4, T, 238, 34, 17); FX.ink(ctx, 'rgba(48,18,16,.88)', 2, 'rgba(255,220,160,.5)');
    FX.bar(ctx, L + 34, T + 8, 188, 18, p.hp / p.maxHp, p.hp / p.maxHp > 0.3 ? ['#b8ec6a', '#4a9c34'] : ['#ff9a80', '#d8301c']); say(ctx, p.hp + ' / ' + p.maxHp, L + 128, T + 17.5, { size: 12, width: 3 });
    ctx.save(); ctx.beginPath(); ctx.rect(L - 6, T - 8, 44, 41); ctx.clip(); ctx.translate(L + 13, T + 49); ctx.scale(0.68, 0.68); chef(ctx, 0, 0, false, Math.PI / 2 - 0.4, 0); ctx.restore();
    say(ctx, 'Wave ' + (s.wave + 1) + ' of ' + DATA.waves.length, VW / 2, T + 18, { size: 22, color: '#fff0c8' });
    say(ctx, String(s.score), R, T + 18, { size: 28, align: 'right', color: '#ffd24a' });
    const buffs = []; if (p.speedMul > 1) buffs.push(['Speed', p.speedT, 8, '#f49acb']); if (p.dmgMul > 1) buffs.push(['Power', p.dmgT, 8, '#5ac0ff']); if (p.armor > 0) buffs.push(['Armor', p.armorT, 6, '#ffc24a']);
    buffs.forEach((b, i) => { FX.bar(ctx, L, T + 44 + i * 22, 110, 15, b[1] / b[2], ['#fff', b[3]]); say(ctx, b[0], L + 55, T + 52 + i * 22, { size: 11, width: 3 }); });
    const boss = s.enemies.find(e => e.type === 'boss'); if (boss) { FX.bar(ctx, VW / 2 - 170, B - 32, 340, 18, boss.hp / boss.maxHp, ['#ffb060', '#d8301c']); say(ctx, 'Head Chef', VW / 2, B - 23, { size: 14, width: 3 }); }
    if (s.msgT > 0 && s.phase === 'play') say(ctx, s.msg, VW / 2, B - (boss ? 54 : 24), { size: 22, color: '#ffe27a', fit: 700 });
    if (s.phase === 'inter') { ctx.save(); ctx.translate(VW / 2, VH / 2); const k = 1 + Math.max(0, s.interT - 1.7) * 2; ctx.scale(k, k); ctx.rotate(-0.04); say(ctx, 'Wave clear!', 0, 0, { size: 66, color: '#ffd24a', width: 14 }); ctx.restore(); }
  }

  function title(ctx, v, s) {
    const t = v.t; kitchen(ctx, v); ctx.fillStyle = 'rgba(40,10,6,.42)'; ctx.fillRect(v.x, v.y, v.w, v.h);
    const gy = VH * 0.79; FX.glow(ctx, VW / 2, gy - 60, 380, '#ff8a30', 0.7);
    const cast = [['fry', -285, 2.2, 1], ['pickle', -200, 2.3, 1], ['nugget', 212, 2.2, -1], ['shake', 300, 2.2, -1]];
    ctx.save(); ctx.translate(VW / 2 + 74, gy - 22); ctx.scale(2.1, 2.1); FOOD.boss(ctx, t * 0.4, -1, q => q); ctx.restore();
    for (const [k, x, z, l] of cast) { const hop = Math.abs(Math.sin(t * 3 + x)) * 9; FX.shadow(ctx, VW / 2 + x, gy + 2, 32, 9, 0.4); ctx.save(); ctx.translate(VW / 2 + x, gy - hop); ctx.scale(z, z); FOOD[k](ctx, t * 0.6 + x, l, q => q); ctx.restore(); }
    FX.shadow(ctx, VW / 2 - 62, gy + 8, 44, 12, 0.5); ctx.save(); ctx.translate(VW / 2 - 62, gy + 8); ctx.scale(2.7, 2.7); chef(ctx, t, 0, false, -0.15 + Math.sin(t) * 0.1, 0); ctx.restore();
    if (!v.calm && Math.random() < v.dt * 22) FX.emit({ kind: 'spark', x: v.x + Math.random() * v.w, y: v.y + v.h, vx: 10, vy: -110 - Math.random() * 80, life: 2, size: 3, color: '#ffa040' }); FX.particles(ctx); FX.vignette(ctx, 0.6, '#1c0606');
    ctx.save(); ctx.translate(VW / 2, 108); ctx.rotate(-0.03); say(ctx, 'GRILL LINE', 0, -36, { size: 88, color: FX.fade(ctx, 0, -76, 0, 0, ['#fff6c8', '#ffc22e']), width: 20, fit: 620 }); say(ctx, 'BRAWL', 0, 46, { size: 96, color: FX.fade(ctx, 0, 4, 0, 88, ['#ff9a5a', '#dc2a1c']), width: 20 }); ctx.restore();
    say(ctx, 'The fast food fights back', VW / 2, 226, { size: 21, color: '#fff0d0' });
    say(ctx, 'Press Enter to start', VW / 2, VH - 70, { size: 25, color: '#ffe27a' }); say(ctx, 'WASD or arrows to move   Space or Z to swing', VW / 2, VH - 38, { size: 14 });
    if (s.score) say(ctx, 'Last score ' + s.score, VW / 2, VH - 14, { size: 13 });
  }

  function end(ctx, v, s) {
    const win = s.phase === 'win', y = VH / 2 - 130; ctx.fillStyle = 'rgba(30,8,6,.62)'; ctx.fillRect(v.x, v.y, v.w, v.h);
    // order ticket
    ctx.save(); ctx.translate(VW / 2, y); ctx.rotate(-0.015); ctx.beginPath(); ctx.moveTo(-210, 0); ctx.lineTo(210, 0); ctx.lineTo(210, 270); for (let i = 0; i < 21; i++) ctx.lineTo(200 - i * 20, i % 2 ? 270 : 258); ctx.lineTo(-210, 270); ctx.closePath(); ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 30; ctx.fillStyle = '#fff6e2'; ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = win ? '#4a9c34' : '#d8301c'; ctx.fillRect(-210, 0, 420, 14); const row = (q, dy, o) => FX.text(ctx, q, 0, dy, Object.assign({ font: DINER, color: '#3a1a14', fit: 370 }, o));
    row(win ? 'Kitchen conquered!' : 'Kitchen closed', 62, { size: 40, color: win ? '#2f7a22' : '#c8281a' }); row(String(s.score), 128, { size: 58 }); row('Reached wave ' + (s.wave + 1) + ' of ' + DATA.waves.length, 178, { size: 19 }); row('Enter for title', 222, { size: 20, color: '#a8502a' }); ctx.restore();
  }

  function draw(ctx, s) {
    const v = FX.begin(ctx, VW, VH);
    if (s.phase === 'title') { prev = null; title(ctx, v, s); return; }
    world(ctx, v, s);
    if (s.phase === 'over' || s.phase === 'win') end(ctx, v, s); else hud(ctx, v, s);
  }
  return { draw, VW, VH };
})();
