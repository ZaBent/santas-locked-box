import { h, esc } from '../ui.js';
import { sfx, haptic } from '../fx.js';
import { defaultPhotoSvg } from '../art.js';

// Unscramble a 3x3 family photo by swapping tiles, then answer who is in it.
export default {
  mount(el, { p, solve, fail }) {
    const fallback = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(defaultPhotoSvg().replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
    let src = p.src || fallback;
    if (p.src) { const probe = new Image(); probe.onerror = () => { src = fallback; draw(); }; probe.src = p.src; }
    el.append(h(`<p class="muted">An old family photo got scrambled. Tap two squares to swap them. Your manual-holder can see the finished picture.</p>`));
    const board = h(`<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;aspect-ratio:1;border-radius:14px;overflow:hidden;border:3px solid var(--gold);background:var(--gold)"></div>`);
    el.append(board);
    const quiz = h(`<div class="card" style="display:none"><b style="font-family:var(--display);font-size:21px">${esc(p.q)}</b><div id="opts" style="display:grid;gap:8px"></div></div>`);
    el.append(quiz);
    let order = p.order.slice(), sel = null, done = false;
    const draw = () => {
      board.innerHTML = '';
      order.forEach((piece, slot) => {
        const r = Math.floor(piece / 3), c = piece % 3;
        const t = h(`<button aria-label="Photo piece" style="border:0;padding:0;aspect-ratio:1;background-image:url(&quot;${src}&quot;);background-size:300% 300%;background-position:${c * 50}% ${r * 50}%;transition:transform .15s, box-shadow .15s;${sel === slot ? 'transform:scale(.92);box-shadow:0 0 0 4px #FFF8EE' : ''}"></button>`);
        t.onclick = () => tap(slot);
        board.append(t);
      });
    };
    function tap(slot) {
      if (done) return;
      if (sel === null) { sel = slot; sfx.tick(); haptic(6); draw(); return; }
      if (sel !== slot) { [order[sel], order[slot]] = [order[slot], order[sel]]; sfx.click(); haptic(10); }
      sel = null; draw();
      if (order.every((v, i) => v === i)) finish();
    }
    function finish() {
      done = true; board.style.gap = '0'; sfx.chime(); haptic([20, 30, 40]);
      quiz.style.display = 'flex';
      const opts = quiz.querySelector('#opts');
      p.options.forEach((o) => {
        const b = h(`<button class="btn ghost" style="color:var(--ink);border-color:#DCC9A8;background:#fff">${esc(o)}</button>`);
        b.onclick = () => (o === p.a ? solve() : fail('Not quite. Look again.', 4));
        opts.append(b);
      });
      quiz.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
    draw();
    return { destroy() {}, testSolve() { order = [0, 1, 2, 3, 4, 5, 6, 7, 8]; draw(); finish(); [...quiz.querySelectorAll('button')].find((b) => b.textContent === p.a).click(); } };
  }
};
