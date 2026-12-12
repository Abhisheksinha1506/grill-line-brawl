'use strict';
// Grill Line Brawl — canvas renderer.
const RENDER = (() => {
  const VW = 800, VH = 620;

  function draw(ctx, s, vw, vh) {
    ctx.fillStyle = '#1a120b'; ctx.fillRect(0, 0, vw, vh);
    if (s.phase === 'title') return drawTitle(ctx, s, vw, vh);
    if (s.phase === 'over' || s.phase === 'win') return drawEnd(ctx, s, vw, vh);

    const aw = DATA.arena.w, ah = DATA.arena.h;
    const ox = (vw - aw) / 2, oy = (vh - ah) / 2 + 14;
    ctx.save();
    if (s.shake > 0) ctx.translate((Math.random() - 0.5) * s.shake * 30, (Math.random() - 0.5) * s.shake * 30);

    // arena: checker floor + fryer border
    for (let y = 0; y < ah; y += 40) for (let x = 0; x < aw; x += 40) {
      ctx.fillStyle = ((x / 40 + y / 40) | 0) % 2 ? '#241a10' : '#2b2013';
      ctx.fillRect(ox + x, oy + y, 40, 40);
    }
    ctx.strokeStyle = '#ffb300'; ctx.lineWidth = 6; ctx.strokeRect(ox, oy, aw, ah);
    ctx.strokeStyle = '#d7a86e'; ctx.lineWidth = 2; ctx.strokeRect(ox + 4, oy + 4, aw - 8, ah - 8);

    // pickups
    for (const pk of s.pickups) {
      const blink = pk.t < 3 && ((pk.t * 6) | 0) % 2 === 0;
      if (blink) continue;
      ctx.fillStyle = pk.color;
      ctx.beginPath(); ctx.arc(ox + pk.x, oy + pk.y, 9, 0, 7); ctx.fill();
      ctx.fillStyle = '#000'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(pk.name[0], ox + pk.x, oy + pk.y + 1);
    }

    // enemies (food blobs)
    for (const e of s.enemies) {
      const X = ox + e.x, Y = oy + e.y;
      ctx.fillStyle = e.hitT > 0 ? '#fff' : e.color;
      ctx.beginPath(); ctx.arc(X, Y, e.radius, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#000';
      const look = Math.atan2(s.player.y - e.y, s.player.x - e.x);
      ctx.beginPath(); ctx.arc(X + Math.cos(look) * e.radius * 0.4 - Math.sin(look) * 3, Y + Math.sin(look) * e.radius * 0.4 + Math.cos(look) * 3, 2.4, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(X + Math.cos(look) * e.radius * 0.4 + Math.sin(look) * 3, Y + Math.sin(look) * e.radius * 0.4 - Math.cos(look) * 3, 2.4, 0, 7); ctx.fill();
      if (e.type === 'boss') {
        ctx.fillStyle = '#5d1a1a'; ctx.fillRect(X - e.radius, Y - e.radius - 10, e.radius * 2, 5);
        ctx.fillStyle = '#ef5350'; ctx.fillRect(X - e.radius, Y - e.radius - 10, e.radius * 2 * e.hp / e.maxHp, 5);
      }
    }

    // player: chef
    const p = s.player;
    if (p.alive) {
      const X = ox + p.x, Y = oy + p.y;
      ctx.globalAlpha = p.hurtT > 0 && ((p.hurtT * 14) | 0) % 2 === 0 ? 0.4 : 1;
      ctx.fillStyle = '#eceff1'; ctx.beginPath(); ctx.arc(X, Y, 14, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X, Y - 4, 10, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#263238';
      ctx.beginPath(); ctx.arc(X - 5, Y - 2, 2.2, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(X + 5, Y - 2, 2.2, 0, 7); ctx.fill();
      // spatula toward facing
      const fa = p.face;
      ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(X + Math.cos(fa) * 12, Y + Math.sin(fa) * 12);
      ctx.lineTo(X + Math.cos(fa) * 34, Y + Math.sin(fa) * 34); ctx.stroke();
      ctx.fillStyle = '#b0bec5';
      ctx.beginPath(); ctx.arc(X + Math.cos(fa) * 36, Y + Math.sin(fa) * 36, 6, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
      if (p.armor > 0) { ctx.strokeStyle = '#7cb342'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.arc(X, Y, 18, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
      if (p.speedMul > 1) { ctx.strokeStyle = '#4fc3f7'; ctx.beginPath(); ctx.arc(X, Y, 18, 0, 7); ctx.stroke(); }
      if (p.dmgMul > 1) { ctx.strokeStyle = '#ff8a65'; ctx.beginPath(); ctx.arc(X, Y, 21, 0, 7); ctx.stroke(); }
    }

    // particles
    for (const pt of s.particles) {
      ctx.globalAlpha = Math.min(1, pt.t * 2);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(ox + pt.x, oy + pt.y, pt.r, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // HUD
    ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(0, 0, vw, 46);
    ctx.fillStyle = '#ffb300'; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(`WAVE ${s.wave + 1}/${DATA.waves.length}`, 12, 20);
    ctx.fillText(`SCORE ${s.score}`, 12, 38);
    const p2 = s.player;
    ctx.fillStyle = '#ef5350'; ctx.fillRect(vw - 190, 12, 160, 12);
    ctx.fillStyle = '#7cb342'; ctx.fillRect(vw - 190, 12, 160 * p2.hp / p2.maxHp, 12);
    ctx.strokeStyle = '#fff'; ctx.strokeRect(vw - 190, 12, 160, 12);
    ctx.fillStyle = '#fff'; ctx.font = '11px monospace';
    ctx.fillText(`${p2.hp}/${p2.maxHp}`, vw - 186, 22);
    if (p2.armor > 0) { ctx.fillStyle = '#7cb342'; ctx.fillText(`ARMOR x${p2.armor}`, vw - 186, 38); }
    if (s.msgT > 0) { ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 17px monospace'; ctx.textAlign = 'center'; ctx.fillText(s.msg, vw / 2, vh - 12); }
    if (s.phase === 'inter') { ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, vw, vh); ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 32px monospace'; ctx.textAlign = 'center'; ctx.fillText('WAVE CLEAR!', vw / 2, vh / 2); }
  }

  function drawTitle(ctx, s, vw, vh) {
    ctx.fillStyle = '#1a120b'; ctx.fillRect(0, 0, vw, vh);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb300'; ctx.font = 'bold 46px monospace';
    ctx.fillText('GRILL LINE BRAWL', vw / 2, vh / 2 - 80);
    ctx.fillStyle = '#d7a86e'; ctx.font = 'bold 18px monospace';
    ctx.fillText('The fast food fights back', vw / 2, vh / 2 - 52);
    ctx.fillStyle = '#999'; ctx.font = '15px monospace';
    ctx.fillText('one spatula against the whole menu', vw / 2, vh / 2 - 22);
    ctx.fillStyle = '#ccc'; ctx.font = '16px monospace';
    ctx.fillText('WASD/ARROWS move · SPACE/Z attack · ENTER start', vw / 2, vh / 2 + 16);
    ctx.fillStyle = '#777'; ctx.font = '13px monospace';
    ctx.fillText('survive 6 waves of hungry food · grab dropped pickups', vw / 2, vh / 2 + 44);
    ctx.fillText(`high score: ${s.score || 0}`, vw / 2, vh - 40);
  }
  function drawEnd(ctx, s, vw, vh) {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, vw, vh);
    ctx.textAlign = 'center';
    ctx.fillStyle = s.phase === 'win' ? '#ffd54f' : '#ef5350';
    ctx.font = 'bold 36px monospace';
    ctx.fillText(s.phase === 'win' ? 'KITCHEN CONQUERED!' : 'GAME OVER', vw / 2, vh / 2 - 30);
    ctx.fillStyle = '#fff'; ctx.font = '18px monospace';
    ctx.fillText(`SCORE ${s.score} — wave ${s.wave + 1}`, vw / 2, vh / 2 + 10);
    ctx.fillText('ENTER — title', vw / 2, vh / 2 + 44);
  }

  return { draw, VW, VH };
})();
