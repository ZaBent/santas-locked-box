import { h } from '../ui.js';
import { sfx, haptic } from '../fx.js';

// Twelve numbered ornaments on a Christmas tree. Press and hold the right one for 2 seconds.
const SPOTS = [[50, 21], [40, 35], [60, 35], [32, 50], [50, 50], [68, 50], [27, 65], [50, 65], [73, 65], [21, 80], [50, 80], [79, 80]];
const COLORS = [['#E5534B', '#FFF8EE'], ['#F2C14E', '#2A1418'], ['#4A8FE7', '#FFF8EE'], ['#E8E4DC', '#2A1418'], ['#B23CBF', '#FFF8EE'], ['#F08A3A', '#2A1418']];

export default {
  mount(el, { p, solve, fail }) {
    el.append(h(`<p class="muted">Twelve ornaments, each with a number. Press and hold the right one for 2 seconds. Ask whoever has your manual page which number.</p>`));
    const panel = h(`<div style="position:relative;aspect-ratio:1;border-radius:20px;border:3px solid var(--gold);overflow:hidden;touch-action:none;background:radial-gradient(circle at 50% 30%, #12432F, #07251A 75%)">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%" aria-hidden="true">
        <polygon points="50,6 74,38 26,38" fill="#2C8A57"/><polygon points="50,20 82,62 18,62" fill="#237A4C"/><polygon points="50,38 92,90 8,90" fill="#1C6A41"/>
        <rect x="45" y="90" width="10" height="8" fill="#7A4A1E"/>
        <path d="M24 44 Q50 54 76 44 M16 70 Q50 82 84 70" stroke="#F2C14E" stroke-width=".8" fill="none" stroke-dasharray="1.5 1.5" opacity=".7"/>
      </svg>
      <svg viewBox="0 0 24 24" style="position:absolute;left:50%;top:1%;width:11%;transform:translateX(-50%)" aria-hidden="true"><polygon points="12,1 15,9 23,9 16.5,14 19,22 12,17 5,22 7.5,14 1,9 9,9" fill="#F2C14E"/></svg>
    </div>`);
    el.append(panel);
    let timer = null, holding = null;
    p.knots.forEach((n, i) => {
      const [x, y] = SPOTS[i];
      const [bg, fg] = COLORS[i % COLORS.length];
      const b = h(`<button aria-label="Ornament ${n}" style="position:absolute;left:${x}%;top:${y}%;transform:translate(-50%,-50%);width:15%;aspect-ratio:1;border-radius:50%;border:0;padding:0;background:radial-gradient(circle at 35% 30%, rgba(255,255,255,.65), ${bg} 45%, ${bg});box-shadow:0 3px 8px rgba(0,0,0,.45);color:${fg};font-weight:800;font-size:15px;display:grid;place-items:center;transition:transform .15s">
        <span style="position:absolute;top:-14%;left:50%;width:30%;height:16%;transform:translateX(-50%);background:linear-gradient(#E8E4DC,#9A968E);border-radius:2px"></span>
        <svg viewBox="0 0 40 40" style="position:absolute;inset:-12%;width:124%;height:124%;transform:rotate(-90deg);pointer-events:none" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="none" stroke="#FFF8EE" stroke-width="3" stroke-dasharray="113.1" stroke-dashoffset="113.1" class="r"/></svg>
        <span style="position:relative">${n}</span></button>`);
      panel.append(b);
      const ring = b.querySelector('.r');
      const start = (e) => {
        e.preventDefault(); if (holding) return;
        holding = b; sfx.tick(); haptic(10); b.style.transform = 'translate(-50%,-50%) scale(1.12)';
        ring.style.transition = 'stroke-dashoffset 2s linear'; ring.style.strokeDashoffset = '0';
        timer = setTimeout(() => { holding = null; reset(); check(n); }, 2000);
      };
      const reset = () => { ring.style.transition = 'stroke-dashoffset .2s'; ring.style.strokeDashoffset = '113.1'; b.style.transform = 'translate(-50%,-50%)'; };
      const stop = () => { if (holding !== b) return; clearTimeout(timer); holding = null; reset(); };
      b.addEventListener('pointerdown', start);
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, stop));
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    });
    function check(n) {
      if (n === p.a) solve();
      else fail('Just a pretty ornament. Nothing happens.', 3);
    }
    return { destroy() { clearTimeout(timer); }, testSolve() { check(p.a); } };
  }
};
