import { h } from '../ui.js';
import { sfx, haptic, motion } from '../fx.js';
import { TIER_ART } from '../art.js';
import { MERGE_TIERS } from '../content.js';

// Christmas 2048: merge matching tiles up to Santa. One snow-globe reshuffle when stuck.
const N = 4, GAP = 8, SLIDE = 140;
const SLIDE_CSS = `left ${SLIDE}ms cubic-bezier(.2,.7,.3,1), top ${SLIDE}ms cubic-bezier(.2,.7,.3,1)`;

export default {
  mount(el, { p, solve, saved, save }) {
    const goal = Math.min(p.target || 8, MERGE_TIERS.length) - 1;
    el.append(h(`<p class="muted">Swipe to slide everything. Keep merging until you make Santa.</p>`));
    const board = h(`<div data-board="2048" style="position:relative;aspect-ratio:1;border-radius:18px;background:#07251A;border:3px solid var(--red);touch-action:none;overflow:hidden"></div>`);
    el.append(board);
    for (let i = 0; i < N * N; i++) board.append(h(`<div class="cellbg" style="position:absolute;border-radius:12px;background:rgba(255,248,238,.07)"></div>`));
    const bar = h(`<div style="display:flex;gap:10px;align-items:center">
      <button class="btn ghost small" id="shake" style="flex:1">Shake the snow globe (1 left)</button>
      <button class="btn ghost small" id="fresh" style="display:none;flex:1">Fresh board</button></div>`);
    el.append(bar);
    // Legend: what each pair turns into, Tree up to Santa. The best one made so far gets a gold ring.
    const legend = h(`<div style="display:flex;flex-direction:column;gap:6px;align-items:center">
      <p class="muted" style="font-size:13px;text-align:center">Two of a kind make the next one. Best so far: <b id="best" style="color:var(--cream)">Tree</b></p>
      <div style="display:flex;align-items:center;justify-content:center;gap:2px;width:100%">${TIER_ART.map((a, i) => `${i ? '<span aria-hidden="true" style="color:var(--gold);font-weight:800;font-size:13px">›</span>' : ''}<div class="lg" data-i="${i}" title="${MERGE_TIERS[i]}" style="flex:1 1 0;max-width:44px;aspect-ratio:1;border-radius:9px;background:${a.bg};display:grid;place-items:center;box-shadow:0 0 0 0 transparent;transition:box-shadow .2s, opacity .2s"><img src="${a.img}" alt="${MERGE_TIERS[i]}" style="width:78%;height:78%;object-fit:contain"></div>`).join('')}</div>
      <div style="display:flex;justify-content:space-between;width:100%;font-size:11px;font-weight:700;color:var(--muted)"><span>${MERGE_TIERS[0]}</span><span>${MERGE_TIERS[MERGE_TIERS.length - 1]}</span></div>
    </div>`);
    board.before(legend); // sits above the board, so it's seen first
    const best = legend;
    const markBest = () => legend.querySelectorAll('.lg').forEach((d) => {
      const i = +d.dataset.i;
      d.style.opacity = i <= bestTier ? '1' : '.45';
      d.style.boxShadow = i === bestTier ? '0 0 0 3px var(--gold)' : 'none';
    });
    let tiles = [], nextId = 1, shakes = 1, bestTier = 0, won = false, busy = false;
    const cell = () => (board.clientWidth - GAP * (N + 1)) / N;
    function place(t, instant) {
      const c = cell();
      if (instant) t.el.style.transition = 'none';
      t.el.style.width = t.el.style.height = c + 'px';
      t.el.style.left = GAP + t.c * (c + GAP) + 'px';
      t.el.style.top = GAP + t.r * (c + GAP) + 'px';
      if (instant) { void t.el.offsetWidth; t.el.style.transition = SLIDE_CSS; }
    }
    function paint(t) {
      const a = TIER_ART[t.v];
      t.el.style.background = a.bg; t.el.style.color = a.fg;
      t.el.innerHTML = `<img src="${a.img}" alt="" draggable="false" style="width:62%;height:62%;object-fit:contain;pointer-events:none;filter:drop-shadow(0 2px 2px rgba(0,0,0,.25))"><span style="font-size:11px;font-weight:700;line-height:1">${MERGE_TIERS[t.v]}</span>`;
      t.el.setAttribute('aria-label', MERGE_TIERS[t.v]);
    }
    function layoutBg() {
      const c = cell();
      board.querySelectorAll('.cellbg').forEach((b, i) => { const r = Math.floor(i / N), cc = i % N; Object.assign(b.style, { width: c + 'px', height: c + 'px', left: GAP + cc * (c + GAP) + 'px', top: GAP + r * (c + GAP) + 'px' }); });
      tiles.forEach((t) => place(t, true));
    }
    function make(v, r, c, pop = true) {
      const t = { id: nextId++, v, r, c, el: h(`<div role="img" style="position:absolute;border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;box-shadow:0 3px 0 rgba(0,0,0,.25)"></div>`) };
      paint(t); board.append(t.el); place(t, true);
      if (pop) t.el.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 160, easing: 'ease-out' });
      tiles.push(t);
      return t;
    }
    const at = (r, c) => tiles.find((t) => t.r === r && t.c === c && !t.dead);
    function spawn() {
      const empty = [];
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!at(r, c)) empty.push([r, c]);
      if (!empty.length) return;
      const [r, c] = empty[Math.floor(Math.random() * empty.length)];
      make(Math.random() < 0.88 ? 0 : 1, r, c);
    }
    function canMove() {
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
        const t = at(r, c); if (!t) return true;
        const rt = at(r, c + 1), dn = at(r + 1, c);
        if ((rt && rt.v === t.v) || (dn && dn.v === t.v)) return true;
      }
      return false;
    }
    function move(dir) {
      if (busy || won) return;
      const dr = dir === 'up' ? -1 : dir === 'down' ? 1 : 0, dc = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
      let moved = false; const merged = [];
      const order = [];
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) order.push([i, j]);
      order.sort((a, b) => (dr ? (dr > 0 ? b[0] - a[0] : a[0] - b[0]) : (dc > 0 ? b[1] - a[1] : a[1] - b[1])));
      const fused = new Set();
      for (const [r0, c0] of order) {
        const t = at(r0, c0); if (!t) continue;
        let r = r0, c = c0;
        while (true) {
          const nr = r + dr, nc = c + dc;
          if (nr < 0 || nr >= N || nc < 0 || nc >= N) break;
          const o = at(nr, nc);
          if (!o) { r = nr; c = nc; continue; }
          if (o.v === t.v && !fused.has(o.id) && o.v < TIER_ART.length - 1) { t.dead = true; t.el.style.zIndex = 3; fused.add(o.id); merged.push([t, o]); r = nr; c = nc; }
          break;
        }
        if (r !== t.r || c !== t.c) { t.r = r; t.c = c; place(t); moved = true; }
      }
      if (!moved) { board.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }], { duration: 120 }); return; }
      busy = true; sfx.tick();
      setTimeout(() => {
        merged.forEach(([a, b]) => {
          // The sliding tile lands on its twin and melts into it; the twin pops up as the next tier.
          a.el.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.55)', opacity: 0 }], { duration: 110, easing: 'ease-in', fill: 'forwards' });
          setTimeout(() => { a.el.remove(); }, 110);
          tiles = tiles.filter((x) => x !== a);
          b.v += 1; paint(b);
          b.el.style.zIndex = 2;
          b.el.animate([
            { transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(255,231,163,0)' },
            { transform: 'scale(1.22)', boxShadow: '0 0 0 6px rgba(255,231,163,.55)', offset: 0.45 },
            { transform: 'scale(1)', boxShadow: '0 3px 0 rgba(0,0,0,.25)' }], { duration: 240, easing: 'ease-out' });
          setTimeout(() => { b.el.style.zIndex = ''; }, 250);
          if (b.v > bestTier) { bestTier = b.v; best.querySelector('#best').textContent = MERGE_TIERS[b.v]; markBest(); sfx.chime(); haptic([15, 20, 30]); }
        });
        if (merged.length) haptic(8);
        spawn(); busy = false; persist();
        if (bestTier >= goal) { won = true; setTimeout(solve, 900); return; }
        if (!canMove()) stuck();
      }, SLIDE);
    }
    function stuck() {
      if (shakes > 0) { bar.querySelector('#shake').classList.add('shake'); }
      else bar.querySelector('#fresh').style.display = '';
    }
    function shakeBoard() {
      if (shakes <= 0 || won) return;
      shakes--; sfx.click(); haptic([30, 30, 30]);
      const vals = tiles.map((t) => t.v).sort(() => Math.random() - 0.5);
      tiles.forEach((t, i) => { t.v = vals[i]; paint(t); });
      // Reseat tiles so equal neighbours are likely: sort by value into a snake pattern.
      const sorted = tiles.slice().sort((a, b) => b.v - a.v);
      sorted.forEach((t, i) => { const r = Math.floor(i / N); const c = r % 2 ? N - 1 - (i % N) : i % N; t.r = r; t.c = c; place(t); });
      const btn = bar.querySelector('#shake'); btn.textContent = 'Snow globe used'; btn.disabled = true; btn.classList.remove('shake');
      persist();
    }
    function persist() { save && save({ tiles: tiles.filter((t) => !t.dead).map((t) => [t.v, t.r, t.c]), shakes, bestTier }); }
    function fresh() {
      tiles.forEach((t) => t.el.remove()); tiles = [];
      shakes = 1; const b = bar.querySelector('#shake'); b.disabled = false; b.textContent = 'Shake the snow globe (1 left)';
      bar.querySelector('#fresh').style.display = 'none';
      spawn(); spawn(); persist();
    }
    bar.querySelector('#shake').onclick = shakeBoard;
    bar.querySelector('#fresh').onclick = fresh;
    const offShake = motion.onShake(() => { if (!canMove()) shakeBoard(); });
    let sx = null, sy = null;
    board.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; board.setPointerCapture(e.pointerId); });
    board.addEventListener('pointerup', (e) => {
      if (sx == null) return;
      const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    });
    const ro = new ResizeObserver(layoutBg); ro.observe(board);
    const prev = saved && saved();
    if (prev && prev.tiles && prev.tiles.length) {
      prev.tiles.forEach(([v, r, c]) => make(v, r, c, false));
      shakes = prev.shakes ?? 1; bestTier = prev.bestTier || 0;
      best.querySelector('#best').textContent = MERGE_TIERS[bestTier];
      markBest();
      if (!shakes) { const b2 = bar.querySelector('#shake'); b2.textContent = 'Snow globe used'; b2.disabled = true; }
      if (!canMove()) stuck();
    } else { spawn(); spawn(); persist(); }
    markBest();
    layoutBg();
    return {
      destroy() { ro.disconnect(); offShake(); },
      testSolve() { tiles.forEach((t) => t.el.remove()); tiles = []; make(goal - 1, 0, 0, false); make(goal - 1, 0, 1, false); move('left'); },
      _move: move
    };
  }
};
