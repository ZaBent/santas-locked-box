import { h, esc } from '../ui.js';
import { sfx, haptic, motion, motionButton } from '../fx.js';
import { rng } from '../rng.js';

// A real maze: tilt the phone (or drag) to roll a small silver ball from the middle to the right corner exit.
// The maze is generated from the team's seed, so every phone on a team sees the same one.
const N = 7;                 // 7 x 7 cells
const CS = 1 / N;            // cell size (arena is 0..1)
const T = 0.014;             // wall thickness
const R = 0.027;             // ball radius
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
  // Corners are exit holes, so the paths never run through them: carve the maze around them,
  // then hang each corner off one neighbour as a dead end.
  const isCorner = (r, c) => (r === 0 || r === N - 1) && (c === 0 || c === N - 1);
  EXITS.forEach((e) => (seen[e.r][e.c] = true));
  const stack = [[3, 3]]; seen[3][3] = true;
  while (stack.length) {
    const [r, c] = stack[stack.length - 1];
    const nb = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N && !seen[a][b]);
    if (!nb.length) { stack.pop(); continue; }
    const [a, b] = nb[g.int(nb.length)];
    if (a === r) right[r][Math.min(c, b)] = false; else down[Math.min(r, a)][c] = false;
    seen[a][b] = true; stack.push([a, b]);
  }
  EXITS.forEach(({ r, c }) => {
    const opts = [];
    opts.push(() => { right[r][c === 0 ? 0 : c - 1] = false; });   // open toward the side neighbour
    opts.push(() => { down[r === 0 ? 0 : r - 1][c] = false; });    // open toward the up/down neighbour
    opts[g.int(2)]();
  });
  // Knock out a few extra walls so there's more than one route (still a maze, less of a slog),
  // never one that touches a corner.
  for (let k = 0; k < 7; k++) {
    const r = g.int(N), c = g.int(N - 1);
    if (g.next() < 0.5) { if (!isCorner(r, c) && !isCorner(r, c + 1)) right[r][c] = false; }
    else if (r < N - 1 && !isCorner(r, c) && !isCorner(r + 1, c)) down[r][c] = false;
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
    el.append(h(`<p class="muted">Tilt the phone (or drag on the maze) to roll the ball into the right answer's hole. Your manual-holder has the question.</p>`));
    const walls = buildMaze(p.mazeSeed || p.q || 'maze');
    const arena = h(`<div style="position:relative;aspect-ratio:1;border-radius:16px;border:3px solid var(--gold);background:radial-gradient(circle at 50% 45%, #1F5A3F, #0A2E21 85%);overflow:hidden;touch-action:none;box-shadow:inset 0 2px 22px rgba(0,0,0,.5)">
      ${walls.map(([x, y, w, hh]) => `<div style="position:absolute;left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${hh * 100}%;background:linear-gradient(#FFE7A3,#C9962E);border-radius:3px;box-shadow:0 2px 3px rgba(0,0,0,.35)"></div>`).join('')}
      ${EXITS.map((e) => `<div style="position:absolute;left:${(e.c + 0.5) * CS * 100}%;top:${(e.r + 0.5) * CS * 100}%;transform:translate(-50%,-50%);width:${CS * 70}%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#020B07 52%,${e.color} 56%,${e.color} 66%,transparent 70%)"></div>`).join('')}
      <div id="ball" style="position:absolute;left:0;top:0;width:${R * 200}%;aspect-ratio:1;will-change:transform;filter:drop-shadow(0 2px 2px rgba(0,0,0,.6))"><div style="width:100%;height:100%;border-radius:50%;background:radial-gradient(circle at 34% 30%, #FFFFFF 0 12%, #E8EEF2 30%, #9AA9B3 72%, #5D6B74 100%)"></div></div>
    </div>`);
    // The exit answers sit right at their corners, above and below the maze, and the maze shrinks
    // on short screens so all four answers always fit without scrolling.
    const tag = (i, align) => { const e = EXITS[i]; return `<div style="display:flex;align-items:center;gap:8px;min-width:0;${align === 'flex-end' ? 'flex-direction:row-reverse;justify-content:flex-start;text-align:right' : 'justify-content:flex-start'}"><span style="flex-shrink:0;width:18px;height:18px;border-radius:50%;background:#020B07;box-shadow:inset 0 0 0 4px ${e.color}"></span><b style="font-size:15px;line-height:1.15;color:var(--cream);min-width:0;overflow-wrap:anywhere">${esc(p.exits[i])}</b></div>`; };
    const corner = (r, c) => EXITS.findIndex((e) => e.r === r && e.c === c);
    const N1 = Math.round(1 / CS) - 1;
    const mb = motion.live ? null : motionButton(); if (mb) el.append(mb);
    const wrap = h(`<div style="width:min(100%, max(230px, calc(100vh - 400px)));margin:0 auto;display:flex;flex-direction:column;gap:8px">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${tag(corner(0, 0), 'flex-start')}${tag(corner(0, N1), 'flex-end')}</div>
      <div id="slot"></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${tag(corner(N1, 0), 'flex-start')}${tag(corner(N1, N1), 'flex-end')}</div>
    </div>`);
    wrap.querySelector('#slot').replaceWith(arena);
    el.append(wrap);
    motion.calibrate(); // "level" is however they're holding the phone right now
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
        // Small steps so the faster ball never skips through a wall.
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
        fail(`Not that exit. The ball rolls back to the middle.`, 3);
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
