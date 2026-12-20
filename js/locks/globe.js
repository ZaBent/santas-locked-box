import { h, esc } from '../ui.js';
import { sfx, haptic, motion, motionButton } from '../fx.js';

// Shake the snow globe; three numbers show through as the snow settles. Pick the right one.
export default {
  mount(el, { p, solve, fail }) {
    el.append(h(`<p class="muted">Shake your phone (or rub the globe back and forth with your finger) until the snow swirls. Three words show as it settles. Your manual-holder has the question; tap the answer.</p>`));
    const wrap = h(`<div style="display:flex;flex-direction:column;align-items:center;gap:0">
      <div id="globe" style="position:relative;width:min(300px,78vw);aspect-ratio:1;border-radius:50%;overflow:hidden;touch-action:none;background:radial-gradient(circle at 35% 30%, rgba(255,255,255,.35), rgba(255,255,255,0) 30%), radial-gradient(circle at 50% 60%, #2C6B8A, #0B2A3D 75%);box-shadow:inset 0 -12px 30px rgba(0,0,0,.45), 0 0 0 5px rgba(255,248,238,.6)">
        <div id="nums" style="position:absolute;inset:12% 14% 34%;display:flex;flex-direction:column;justify-content:space-around;align-items:center;gap:6px;opacity:0;transition:opacity 1.2s ease"></div>
        <svg viewBox="0 0 100 100" style="position:absolute;left:0;bottom:0;width:100%;height:34%" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60 Q25 35 50 55 T100 50 V100 H0Z" fill="#F4F7F9"/><polygon points="72,48 80,20 88,48" fill="#1F6B44"/><rect x="78.5" y="48" width="3" height="6" fill="#7A4A1E"/></svg>
        <canvas id="snow" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none"></canvas>
      </div>
      <div style="width:min(220px,58vw);height:46px;margin-top:-8px;border-radius:0 0 18px 18px;background:linear-gradient(#C8242F,#7A1621);box-shadow:0 8px 16px rgba(0,0,0,.35)"></div>
      <div style="width:100%;margin-top:16px"><div style="height:10px;border-radius:5px;background:rgba(255,248,238,.15);overflow:hidden"><div id="meter" style="height:100%;width:0;background:var(--gold);transition:width .15s"></div></div></div>
    </div>`);
    el.append(wrap);
    const mb = motion.live ? null : motionButton(); if (mb) el.append(mb);
    const globe = wrap.querySelector('#globe'), nums = wrap.querySelector('#nums'), meter = wrap.querySelector('#meter');
    const cv = wrap.querySelector('#snow'), g = cv.getContext('2d');
    p.options.forEach((n) => {
      const b = h(`<button style="min-width:60%;max-width:100%;min-height:40px;padding:6px 14px;border-radius:999px;border:2px solid rgba(255,248,238,.8);background:rgba(10,30,45,.55);color:#FFF8EE;font-weight:800;font-size:15px;pointer-events:none">${esc(String(n))}</button>`);
      b.onclick = () => pick(n, b);
      nums.append(b);
    });
    let energy = 0, phase = 'idle', raf = 0, lastX = null, lastDir = 0, settleT = 0;
    const flakes = Array.from({ length: 140 }, () => ({ x: Math.random(), y: 0.7 + Math.random() * 0.25, vx: 0, vy: 0, r: 1 + Math.random() * 2.2 }));
    const offShake = motion.onShake(() => kick(0.22));
    globe.addEventListener('pointerdown', (e) => { globe.setPointerCapture(e.pointerId); lastX = e.clientX; });
    globe.addEventListener('pointermove', (e) => {
      if (lastX == null) return;
      const dx = e.clientX - lastX;
      if (Math.abs(dx) > 18) { const d = Math.sign(dx); if (d !== lastDir) { kick(0.12); lastDir = d; } lastX = e.clientX; }
    });
    globe.addEventListener('pointerup', () => (lastX = null));
    function kick(amount) {
      if (phase === 'settled' || phase === 'done') return;
      energy = Math.min(1, energy + amount); haptic(12);
      flakes.forEach((f) => { f.vx += (Math.random() - 0.5) * 0.06; f.vy -= Math.random() * 0.05; });
      if (energy >= 1 && phase !== 'settling') { phase = 'settling'; settleT = performance.now(); sfx.click(); }
    }
    function frame(now) {
      const w = cv.clientWidth, hh = cv.clientHeight;
      if (cv.width !== w * 2) { cv.width = w * 2; cv.height = hh * 2; }
      g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, w, hh);
      const settling = phase === 'settling' || phase === 'settled';
      flakes.forEach((f) => {
        f.vy += settling ? 0.0006 : 0.00015; f.vx *= 0.97; f.vy *= 0.97;
        f.x += f.vx; f.y += f.vy;
        if (f.x < 0.05 || f.x > 0.95) f.vx *= -1, f.x = Math.max(0.05, Math.min(0.95, f.x));
        if (f.y > 0.92) { f.y = 0.92; f.vy = 0; }
        if (f.y < 0.05) { f.y = 0.05; f.vy = Math.abs(f.vy); }
        g.beginPath(); g.arc(f.x * w, f.y * hh, f.r, 0, 7); g.fillStyle = 'rgba(255,255,255,.9)'; g.fill();
      });
      if (!settling) energy = Math.max(0, energy - 0.003);
      meter.style.width = (phase === 'idle' ? energy * 100 : 100) + '%';
      if (phase === 'settling' && now - settleT > 1800) { phase = 'settled'; nums.style.opacity = '1'; nums.querySelectorAll('button').forEach((b) => (b.style.pointerEvents = 'auto')); }
      raf = requestAnimationFrame(frame);
    }
    function pick(n) {
      if (phase !== 'settled') return;
      if (n === p.a) { phase = 'done'; solve(); return; }
      fail('The snow swirls back up. Shake again.', 3);
      phase = 'idle'; energy = 0; nums.style.opacity = '0';
      nums.querySelectorAll('button').forEach((b) => (b.style.pointerEvents = 'none'));
      flakes.forEach((f) => { f.vy = -Math.random() * 0.03; f.vx = (Math.random() - 0.5) * 0.04; });
    }
    raf = requestAnimationFrame(frame);
    return { destroy() { cancelAnimationFrame(raf); offShake(); mb && mb._off(); }, testSolve() { phase = 'settled'; pick(p.a); } };
  }
};
