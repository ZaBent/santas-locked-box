import { h, esc } from '../ui.js';
import { sfx, haptic } from '../fx.js';
import { defaultPhotoSvg } from '../art.js';

// Classic 3x3 sliding puzzle of a Christmas picture: one empty space, slide tiles until the picture is whole.
// If the content gives a question, it's asked once the picture is complete.
export default {
  mount(el, { p, solve, fail, saved, save }) {
    const fallback = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(defaultPhotoSvg().replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
    let src = p.src || fallback;
    el.append(h(`<p class="muted">A Christmas picture got scrambled. Tap a square next to the empty space to slide it in. Your manual-holder can see the finished picture.</p>`));
    const board = h(`<div style="position:relative;aspect-ratio:1;border-radius:14px;overflow:hidden;border:3px solid var(--gold);background:#07251A;touch-action:none"></div>`);
    el.append(board);
    const moves = h(`<p class="muted" style="text-align:center;font-size:14px">Moves: <b id="mv" style="color:var(--cream)">0</b></p>`);
    el.append(moves);
    const quiz = h(`<div class="card" style="display:none"><b style="font-family:var(--display);font-size:21px">${esc(p.q || '')}</b><div id="opts" style="display:grid;gap:8px"></div></div>`);
    el.append(quiz);

    const prev = saved && saved();
    let order = prev && prev.order && prev.order.length === 9 ? prev.order : p.order.slice(); // order[slot] = piece; piece 8 is the blank
    let done = false, count = (prev && prev.count) || 0;
    const tiles = [];
    for (let piece = 0; piece < 8; piece++) {
      const r = Math.floor(piece / 3), c = piece % 3;
      const t = h(`<button aria-label="Photo piece" style="position:absolute;width:33.3333%;height:33.3333%;border:0;padding:0;background-size:300% 300%;background-position:${c * 50}% ${r * 50}%;box-shadow:inset 0 0 0 1.5px rgba(242,193,78,.9);transition:left .14s ease, top .14s ease"></button>`);
      t.onclick = () => tap(piece);
      board.append(t);
      tiles[piece] = t;
    }
    const last = h(`<div style="position:absolute;left:66.6667%;top:66.6667%;width:33.3333%;height:33.3333%;background-size:300% 300%;background-position:100% 100%;opacity:0;pointer-events:none;transition:opacity .5s ease"></div>`);
    board.append(last);
    function paintSrc() { [...tiles, last].forEach((t) => (t.style.backgroundImage = `url("${src}")`)); }
    function layout() {
      order.forEach((piece, slot) => {
        if (piece === 8) return;
        tiles[piece].style.left = (slot % 3) * 33.3333 + '%';
        tiles[piece].style.top = Math.floor(slot / 3) * 33.3333 + '%';
      });
    }
    function tap(piece) {
      if (done) return;
      const slot = order.indexOf(piece), blank = order.indexOf(8);
      const adj = (Math.abs(slot - blank) === 3) || (Math.abs(slot - blank) === 1 && Math.floor(slot / 3) === Math.floor(blank / 3));
      if (!adj) { haptic(5); return; }
      [order[slot], order[blank]] = [order[blank], order[slot]];
      count++; moves.querySelector('#mv').textContent = count;
      sfx.tick(); haptic(8); layout(); save && save({ order, count });
      if (order.every((v, i) => v === i)) finish();
    }
    function finish() {
      done = true;
      setTimeout(() => {
        last.style.opacity = '1';
        tiles.forEach((t) => (t.style.boxShadow = 'none'));
        sfx.chime(); haptic([20, 30, 40]);
        if (!p.q) { setTimeout(solve, 1400); return; }
        quiz.style.display = 'flex';
        const opts = quiz.querySelector('#opts');
        p.options.forEach((o) => {
          const b = h(`<button class="btn ghost" style="color:var(--ink);border-color:#DCC9A8;background:#fff">${esc(o)}</button>`);
          b.onclick = () => (o === p.a ? solve() : fail('Not quite. Look again.', 4));
          opts.append(b);
        });
        quiz.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }, 180);
    }
    if (p.src) { const probe = new Image(); probe.onerror = () => { src = fallback; paintSrc(); }; probe.src = p.src; }
    paintSrc(); layout(); moves.querySelector('#mv').textContent = count;
    return {
      destroy() {},
      testSolve() {
        order = [0, 1, 2, 3, 4, 5, 6, 7, 8]; layout(); finish();
        if (p.q) setTimeout(() => [...quiz.querySelectorAll('button')].find((b) => b.textContent === p.a).click(), 300);
      }
    };
  }
};
