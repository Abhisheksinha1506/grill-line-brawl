'use strict';
// Grill Line Brawl — browser shell. Canvas fills the window.
(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const s = SIM.create();
  const keys = {};
  let last = 0;

  function fit() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  fit();
  addEventListener('resize', fit);

  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)) e.preventDefault();
    if (!keys[k]) {
      if (s.phase === 'title' && k === 'enter') SIM.start(s);
      else if ((s.phase === 'over' || s.phase === 'win') && k === 'enter') { s.phase = 'title'; s.score = 0; }
    }
    keys[k] = true;
  });
  addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!last) last = ts;
    const dt = Math.min(0.05, (ts - last) / 1000); last = ts;
    if (s.phase === 'play' || s.phase === 'inter' || s.phase === 'over') {
      SIM.step(s, {
        u: keys['arrowup'] || keys['w'], d: keys['arrowdown'] || keys['s'],
        l: keys['arrowleft'] || keys['a'], r: keys['arrowright'] || keys['d'],
        fire: keys[' '] || keys['z'] || keys['j'],
      }, dt);
    }
    RENDER.draw(ctx, s, canvas.clientWidth, canvas.clientHeight);
  }
  requestAnimationFrame(frame);
})();
