import { h } from '../ui.js';
import { sfx, haptic } from '../fx.js';

// Press and hold the right numbered knot in the wood for 2 seconds.
const SPOTS = [[14, 14], [46, 9], [80, 16], [27, 34], [62, 31], [88, 42], [11, 56], [42, 54], [72, 62], [24, 80], [56, 84], [86, 82]];

export default {
  mount(el, { p, solve, fail }) {
    el.append(h(`<p class="muted">Twelve knots in the wood, each with a tiny carved number. Hold the right one for 2 seconds. Ask whoever has your manual page.</p>`));
    const panel = h(`<div style="position:relative;aspect-ratio:1;border-radius:20px;border:3px solid var(--gold);overflow:hidden;touch-action:none;background:repeating-linear-gradient(98deg,#6B4425 0 7px,#5C3A1F 7px 15px,#74502E 15px 19px);box-shadow:inset 0 2px 22px rgba(0,0,0,.55)"></div>`);
    el.append(panel);
    let timer = null, holding = null;
    const knots = p.knots.map((n, i) => {
      const [x, y] = SPOTS[i];
      const b = h(`<button aria-label="Knot ${n}" style="position:absolute;left:${x}%;top:${y}%;transform:translate(-50%,-50%);width:58px;height:46px;border-radius:50%;border:0;background:radial-gradient(ellipse at 50% 45%, #3A220F 0 28%, #5A3519 30% 48%, #4A2C14 50% 70%, transparent 72%);color:#F4DDB5;font-weight:700;font-size:13px;display:grid;place-items:center">
        <svg viewBox="0 0 60 48" style="position:absolute;inset:-6px;width:70px;height:60px;transform:rotate(-90deg);pointer-events:none" aria-hidden="true"><ellipse cx="30" cy="24" rx="27" ry="21" fill="none" stroke="#F2C14E" stroke-width="4" stroke-dasharray="152" stroke-dashoffset="152" class="r"/></svg>
        <span style="position:relative">${n}</span></button>`);
      panel.append(b);
      const ring = b.querySelector('.r');
      const start = (e) => {
        e.preventDefault(); if (holding) return;
        holding = b; sfx.tick(); haptic(10);
        ring.style.transition = 'stroke-dashoffset 2s linear'; ring.style.strokeDashoffset = '0';
        timer = setTimeout(() => { holding = null; ring.style.transition = 'none'; ring.style.strokeDashoffset = '152'; check(n); }, 2000);
      };
      const stop = () => { if (holding !== b) return; clearTimeout(timer); holding = null; ring.style.transition = 'stroke-dashoffset .2s'; ring.style.strokeDashoffset = '152'; };
      b.addEventListener('pointerdown', start);
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, stop));
      b.addEventListener('contextmenu', (e) => e.preventDefault());
      return b;
    });
    function check(n) {
      if (n === p.a) solve();
      else fail('Just a knot. Nothing moves.', 3);
    }
    return { destroy() { clearTimeout(timer); }, testSolve() { check(p.a); } };
  }
};
