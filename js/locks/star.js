import { h } from '../ui.js';
import { sfx, haptic } from '../fx.js';

// Swipe (or tap) a path across 9 numbered brass studs.
export default {
  mount(el, { p, solve, fail }) {
    el.append(h(`<p class="muted">Nine brass studs are set into the lid. Trace the right ones in order, in one swipe. Your manual-holder knows the path.</p>`));
    const board = h(`<div style="position:relative;aspect-ratio:1;border-radius:22px;border:3px solid var(--gold);background:radial-gradient(circle at 30% 20%, #B3202E, #6E1019 75%);box-shadow:inset 0 2px 22px rgba(0,0,0,.5);touch-action:none">
      <svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none" aria-hidden="true"><polyline id="line" fill="none" stroke="#F2C14E" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/></svg>
      <div id="grid" style="position:absolute;inset:8%;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);place-items:center"></div>
    </div>`);
    el.append(board);
    const controls = h(`<div style="display:flex;gap:10px"><button class="btn ghost small" style="flex:1" id="reset">Start over</button></div>`);
    el.append(controls);
    const grid = board.querySelector('#grid'), line = board.querySelector('#line');
    const studs = p.studs.map((n) => {
      const b = h(`<button aria-label="Stud ${n}" data-n="${n}" style="width:62px;height:62px;border-radius:50%;border:0;background:radial-gradient(circle at 35% 30%, #FFE7A3, #C9962E 60%, #8A6418);box-shadow:0 4px 10px rgba(0,0,0,.45);font-family:var(--display);font-weight:700;font-size:22px;color:#4A2A08;transition:transform .12s, box-shadow .12s">${n}</button>`);
      grid.append(b);
      return b;
    });
    let seq = [], drawing = false;
    const center = (b) => {
      const r = b.getBoundingClientRect(), br = board.getBoundingClientRect();
      return [r.left + r.width / 2 - br.left, r.top + r.height / 2 - br.top];
    };
    const redraw = () => {
      line.setAttribute('points', seq.map((n) => center(studs.find((s) => +s.dataset.n === n)).join(',')).join(' '));
      studs.forEach((s) => {
        const on = seq.includes(+s.dataset.n);
        s.style.transform = on ? 'scale(1.1)' : '';
        s.style.boxShadow = on ? '0 0 0 4px #FFF8EE, 0 4px 14px rgba(0,0,0,.5)' : '0 4px 10px rgba(0,0,0,.45)';
      });
    };
    const add = (n) => { if (seq[seq.length - 1] === n || seq.includes(n)) return; seq.push(n); sfx.tick(); haptic(10); redraw(); };
    const hit = (x, y) => { const t = document.elementFromPoint(x, y); return t && t.dataset && t.dataset.n ? +t.dataset.n : null; };
    const check = () => {
      if (seq.length < p.path.length) return;
      if (seq.length === p.path.length && seq.every((n, i) => n === p.path[i])) solve();
      else { fail('The lid stays shut. Try another path.', 3); seq = []; setTimeout(redraw, 300); }
    };
    board.addEventListener('pointerdown', (e) => { e.preventDefault(); drawing = true; board.setPointerCapture(e.pointerId); const n = hit(e.clientX, e.clientY); if (n) add(n); });
    board.addEventListener('pointermove', (e) => { if (!drawing) return; const n = hit(e.clientX, e.clientY); if (n) add(n); });
    board.addEventListener('pointerup', () => { drawing = false; check(); });
    controls.querySelector('#reset').onclick = () => { seq = []; redraw(); sfx.tick(); };
    const onResize = () => redraw();
    window.addEventListener('resize', onResize);
    return {
      destroy() { window.removeEventListener('resize', onResize); },
      testSolve() { seq = p.path.slice(); check(); }
    };
  }
};
