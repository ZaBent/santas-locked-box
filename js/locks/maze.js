import { h, esc } from '../ui.js';
import { sfx, haptic, motion, motionButton } from '../fx.js';
import { rng } from '../rng.js';

// A real maze: tilt the phone (or drag) to roll a small bell from the middle to the right corner exit.
// The maze is generated from the team's seed, so every phone on a team sees the same one.
const N = 7;                 // 7 x 7 cells
const CS = 1 / N;            // cell size (arena is 0..1)
const T = 0.014;             // wall thickness
const R = 0.027;             // bell radius
const EXITS = [
  { r: 0, c: 0, name: 'Top left', color: '#E5534B' },
  { r: 0, c: N - 1, name: 'Top right', color: '#F2C14E' },
  { r: N - 1, c: 0, name: 'Bottom left', color: '#4A8FE7' },
  { r: N - 1, c: N - 1, name: 'Bottom right', color: '#F7F1E3' }
];

function buildMaze(seed) {
  const g = rng(seed);
  // walls: right[r][c] = wall on the right of cell; down[r][c] = wall below cell
  const right = Array.from({ length: N }, () => Array(N).fill(true));
  const down = Array.from({ length: N }, () => Array(N).fill(true));
  const seen = Array.from({ length: N }, () => Array(N).fill(false));
  const stack = [[3, 3]]; seen[3][3] = true;
  while (stack.length) {
    const [r, c] = stack[stack.length - 1];
    const nb = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N && !seen[a][b]);
    if (!nb.length) { stack.pop(); continue; }
    const [a, b] = nb[g.int(nb.length)];
    if (a === r) right[r][Math.min(c, b)] = false; else down[Math.min(r, a)][c] = false;
    seen[a][b] = true; stack.push([a, b]);
  }
  // Knock out a few extra walls so there's more than one route (still a maze, less of a slog).
  for (let k = 0; k < 7; k++) {
    const r = g.int(N), c = g.int(N - 1);
    if (g.next() < 0.5) right[r][c] = false; else if (r < N - 1) down[r][c] = false;
  }
  const rects = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (c < N - 1 && right[r][c]) rects.push([(c + 1) * CS - T / 2, r * CS - T / 2, T, CS + T]);
    if (r < N - 1 && down[r][c]) rects.push([c * CS - T / 2, (r + 1) * CS - T / 2, CS + T, T]);
  }
  return rects;
}

export default {
  mount(el, { p, solve, fail }) {
    el.append(h(`<p class="muted">Tilt your phone (or drag your finger) to roll the gold bell through the maze to the right corner. Ask whoever has your manual page which exit.</p>`));
    const walls = buildMaze(p.mazeSeed || p.q || 'maze');
    const arena = h(`<div style="position:relative;aspect-ratio:1;border-radius:16px;border:3px solid var(--gold);background:radial-gradient(circle at 50% 45%, #1F5A3F, #0A2E21 85%);overflow:hidden;touch-action:none;box-shadow:inset 0 2px 22px rgba(0,0,0,.5)">
      ${walls.map(([x, y, w, hh]) => `<div style="position:absolute;left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${hh * 100}%;background:linear-gradient(#FFE7A3,#C9962E);border-radius:3px;box-shadow:0 2px 3px rgba(0,0,0,.35)"></div>`).join('')}
      ${EXITS.map((e) => `<div style="position:absolute;left:${(e.c + 0.5) * CS * 100}%;top:${(e.r + 0.5) * CS * 100}%;transform:translate(-50%,-50%);width:${CS * 70}%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#020B07 52%,${e.color} 56%,${e.color} 66%,transparent 70%)"></div>`).join('')}
      <div id="ball" style="position:absolute;left:0;top:0;width:${R * 200}%;aspect-ratio:1;will-change:transform;filter:drop-shadow(0 2px 2px rgba(0,0,0,.6))"><svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true"><path d="M12 2.5c-.9 0-1.6.7-1.6 1.5v.6C7.4 5.4 5.6 8 5.6 11v4.2L3.8 17.6c-.3.4 0 1 .5 1h15.4c.5 0 .8-.6.5-1l-1.8-2.4V11c0-3-1.8-5.6-4.8-6.4V4c0-.8-.7-1.5-1.6-1.5z" fill="#F2C14E" stroke="#8A6418" stroke-width="1"/><circle cx="12" cy="20.6" r="1.9" fill="#C9962E"/><path d="M8.6 9.5c.4-1.4 1.4-2.4 2.6-2.8" stroke="#FFF4C9" stroke-width="1.2" fill="none" stroke-linecap="round"/></svg></div>
    </div>`);
    el.append(arena);
    const legend = h(`<div class="card" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 14px;padding:14px 16px;margin-top:12px">
      ${EXITS.map((e, i) => `<div style="display:flex;align-items:center;gap:10px;min-width:0"><span style="flex-shrink:0;width:18px;height:18px;border-radius:50%;background:#020B07;box-shadow:inset 0 0 0 4px ${e.color}"></span><span style="display:flex;flex-direction:column;min-width:0"><span style="font-size:11px;color:var(--muted-ink);font-weight:700;text-transform:uppercase;letter-spacing:.06em">${e.name}</span><b style="font-size:14px;line-height:1.2">${esc(p.exits[i])}</b></span></div>`).join('')}
    </div>`);
    el.append(legend);
    const mb = motion.live ? null : motionButton(); if (mb) { mb.style.marginTop = '12px'; el.append(mb); }
    const ball = arena.querySelector('#ball');
    const start = () => ({ x: 3.5 * CS, y: 3.5 * CS });
    let { x, y } = start(), vx = 0, vy = 0, tx = 0, ty = 0, target = null, raf = 0, last = performance.now(), busy = false;
    const offTilt = motion.onTilt((t) => { tx = Math.max(-1, Math.min(1, t.x)); ty = Math.max(-1, Math.min(1, t.y)); });
    const pos = (e) => { const r = arena.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    arena.addEventListener('pointerdown', (e) => { try { arena.setPointerCapture(e.pointerId); } catch {} target = pos(e); });
    arena.addEventListener('pointermove', (e) => { if (target) target = pos(e); });
    arena.addEventListener('pointerup', () => (target = null));
    function collide() {
      for (const [wx, wy, ww, wh] of walls) {
        const cx = Math.max(wx, Math.min(x, wx + ww)), cy = Math.max(wy, Math.min(y, wy + wh));
        const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
        if (d < R) {
          const nx = d ? dx / d : 0, ny = d ? dy / d : -1;
          x = cx + nx * R; y = cy + ny * R;
          const dot = vx * nx + vy * ny;
          if (dot < 0) { vx -= 1.4 * dot * nx; vy -= 1.4 * dot * ny; if (dot < -0.3) haptic(4); }
        }
      }
      if (x < R) { x = R; vx = Math.abs(vx) * 0.3; } if (x > 1 - R) { x = 1 - R; vx = -Math.abs(vx) * 0.3; }
      if (y < R) { y = R; vy = Math.abs(vy) * 0.3; } if (y > 1 - R) { y = 1 - R; vy = -Math.abs(vy) * 0.3; }
    }
    function step(now) {
      const dt = Math.min(0.033, (now - last) / 1000); last = now;
      if (!busy) {
        // Small steps so the faster bell never skips through a wall.
        const sub = 8, h2 = dt / sub;
        for (let s = 0; s < sub; s++) {
          let ax = tx * 3.4, ay = ty * 3.4;
          if (target) { ax = (target[0] - x) * 30 - vx * 7; ay = (target[1] - y) * 30 - vy * 7; }
          vx = (vx + ax * h2) * 0.999; vy = (vy + ay * h2) * 0.999;
          const sp = Math.hypot(vx, vy); if (sp > 1.5) { vx *= 1.5 / sp; vy *= 1.5 / sp; }
          x += vx * h2; y += vy * h2;
          collide();
        }
        EXITS.forEach((e, i) => { const px = (e.c + 0.5) * CS, py = (e.r + 0.5) * CS; if (!busy && Math.hypot(x - px, y - py) < 0.04) drop(i, px, py); });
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
        fail(`Not that exit. The bell rolls back to the middle.`, 3);
        setTimeout(() => { ({ x, y } = start()); ball.style.opacity = '1'; busy = false; }, 600);
      }, 350);
    }
    raf = requestAnimationFrame(step);
    return {
      destroy() { cancelAnimationFrame(raf); offTilt(); mb && mb._off(); },
      testSolve() { const i = p.exits.indexOf(p.a); drop(i, (EXITS[i].c + 0.5) * CS, (EXITS[i].r + 0.5) * CS); },
      _walls: walls
    };
  }
};
