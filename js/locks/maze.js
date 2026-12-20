import { h, esc } from '../ui.js';
import { sfx, haptic, motion, motionButton } from '../fx.js';

// Tilt the phone (or drag) to roll a bell into the right one of four named exits.
// Four bars around the middle with wide gaps at each corner so the bell can roll out to the exits.
const WALLS = [[0.37, 0.22, 0.26, 0.045], [0.37, 0.735, 0.26, 0.045], [0.22, 0.37, 0.045, 0.26], [0.735, 0.37, 0.045, 0.26]];
const POCKETS = [[0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]];
const R = 0.045;

export default {
  mount(el, { p, solve, fail }) {
    el.append(h(`<p class="muted">Tilt your phone (or drag your finger) to roll the silver bell into the right exit. Ask whoever has your manual page which one.</p>`));
    const arena = h(`<div style="position:relative;aspect-ratio:1;border-radius:20px;border:3px solid var(--gold);background:radial-gradient(circle at 50% 45%, #1F5A3F, #0A2E21 80%);overflow:hidden;touch-action:none;box-shadow:inset 0 2px 22px rgba(0,0,0,.5)">
      ${WALLS.map(([x, y, w, hh]) => `<div style="position:absolute;left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${hh * 100}%;background:linear-gradient(#FFE7A3,#C9962E);border-radius:6px;box-shadow:0 3px 6px rgba(0,0,0,.4)"></div>`).join('')}
      ${POCKETS.map(([x, y], i) => `<div style="position:absolute;left:${x * 100}%;top:${y * 100}%;transform:translate(-50%,-50%);width:15%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#020B07 55%,#3A6B52 58%,transparent 62%)"></div>
        <div style="position:absolute;${x < 0.5 ? 'left:4%' : 'right:4%'};${y < 0.5 ? 'top:19%' : 'bottom:19%'};max-width:34%;font-size:13px;font-weight:700;color:var(--cream);text-align:${x < 0.5 ? 'left' : 'right'};line-height:1.2;text-shadow:0 1px 3px #000">${esc(p.exits[i])}</div>`).join('')}
      <div id="ball" style="position:absolute;left:0;top:0;width:${R * 200}%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 35% 30%,#FFFFFF,#C9CED6 45%,#7D8590);box-shadow:0 4px 8px rgba(0,0,0,.5);will-change:transform"></div>
    </div>`);
    el.append(arena);
    const mb = motion.live ? null : motionButton(); if (mb) el.append(mb);
    const ball = arena.querySelector('#ball');
    let x = 0.5, y = 0.5, vx = 0, vy = 0, tx = 0, ty = 0, target = null, raf = 0, last = performance.now(), busy = false;
    const offTilt = motion.onTilt((t) => { tx = Math.max(-1, Math.min(1, t.x)); ty = Math.max(-1, Math.min(1, t.y)); });
    const pos = (e) => { const r = arena.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    arena.addEventListener('pointerdown', (e) => { arena.setPointerCapture(e.pointerId); target = pos(e); });
    arena.addEventListener('pointermove', (e) => { if (target) target = pos(e); });
    arena.addEventListener('pointerup', () => (target = null));
    function collide() {
      for (const [wx, wy, ww, wh] of WALLS) {
        const cx = Math.max(wx, Math.min(x, wx + ww)), cy = Math.max(wy, Math.min(y, wy + wh));
        const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
        if (d < R && d > 0) {
          const nx = dx / d, ny = dy / d;
          x = cx + nx * R; y = cy + ny * R;
          const dot = vx * nx + vy * ny;
          if (dot < 0) { vx -= 1.5 * dot * nx; vy -= 1.5 * dot * ny; if (dot < -0.25) haptic(5); }
        }
      }
      if (x < R) { x = R; vx = Math.abs(vx) * 0.4; } if (x > 1 - R) { x = 1 - R; vx = -Math.abs(vx) * 0.4; }
      if (y < R) { y = R; vy = Math.abs(vy) * 0.4; } if (y > 1 - R) { y = 1 - R; vy = -Math.abs(vy) * 0.4; }
    }
    function step(now) {
      const dt = Math.min(0.033, (now - last) / 1000); last = now;
      if (!busy) {
        let ax = tx * 2.2, ay = ty * 2.2;
        if (target) { ax = (target[0] - x) * 14 - vx * 4; ay = (target[1] - y) * 14 - vy * 4; }
        vx = (vx + ax * dt) * 0.985; vy = (vy + ay * dt) * 0.985;
        const sp = Math.hypot(vx, vy); if (sp > 1.4) { vx *= 1.4 / sp; vy *= 1.4 / sp; }
        x += vx * dt; y += vy * dt;
        collide();
        POCKETS.forEach(([px, py], i) => { if (!busy && Math.hypot(x - px, y - py) < 0.075) drop(i, px, py); });
      }
      const w = arena.clientWidth;
      ball.style.transform = `translate(${(x - R) * w}px, ${(y - R) * w}px)`;
      raf = requestAnimationFrame(step);
    }
    function drop(i, px, py) {
      busy = true; x = px; y = py; vx = vy = 0; target = null;
      ball.style.transition = 'opacity .3s'; ball.style.opacity = '.3';
      sfx.click(); haptic(30);
      setTimeout(() => {
        if (p.exits[i] === p.a) { solve(); return; }
        fail('Not that exit. The bell rolls back.', 3);
        setTimeout(() => { x = 0.5; y = 0.5; ball.style.opacity = '1'; busy = false; }, 600);
      }, 350);
    }
    raf = requestAnimationFrame(step);
    return {
      destroy() { cancelAnimationFrame(raf); offTilt(); mb && mb._off(); },
      testSolve() { const i = p.exits.indexOf(p.a); drop(i, POCKETS[i][0], POCKETS[i][1]); }
    };
  }
};
