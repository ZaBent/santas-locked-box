import { h, esc } from '../ui.js';
import { sfx, haptic } from '../fx.js';

// Golden charms: 9 Christmas-shaped gold charms, each engraved with a word. Tap the 4 answers in order.
const G = 'url(#gold)';
const SHAPES = [
  `<path d="M24 3l5.9 13.2 14.4 1.3-10.9 9.5 3.2 14.1L24 33.8 11.4 41.1l3.2-14.1L3.7 17.5l14.4-1.3z" fill="${G}"/>`, // star
  `<path d="M24 3l9 12h-4l9 11h-5l10 13H5l10-13h-5l9-11h-4z" fill="${G}"/><rect x="20" y="39" width="8" height="7" rx="1" fill="${G}"/>`, // tree
  `<path d="M24 5a3 3 0 0 1 3 3v1.5c7 1.8 10.5 8 10.5 16.5 0 5 2.5 8 5.5 10v3H5v-3c3-2 5.5-5 5.5-10 0-8.5 3.5-14.7 10.5-16.5V8a3 3 0 0 1 3-3z" fill="${G}"/><circle cx="24" cy="43" r="4" fill="${G}"/>`, // bell
  `<path d="M16 3h16v22c0 3 1 4 4 6 5 3.5 6 11-1 13.5-3.5 1.3-7 .2-10-2.5l-9-8c-2.5-2.3-3.5-4-3.5-8V3z" fill="${G}"/><rect x="14" y="3" width="20" height="8" rx="2" fill="#F7DC8E" opacity=".5"/>`, // stocking
  `<path d="M16 45V17a9 9 0 0 1 18 0v3" fill="none" stroke="${G}" stroke-width="8" stroke-linecap="round"/><path d="M16 22l0 6M16 34v6M21 9l4 4M30 11l-3 4" stroke="#7A5512" stroke-width="3" stroke-linecap="round"/>`, // candy cane
  `<circle cx="24" cy="10" r="7" fill="${G}"/><path d="M17 18h14l9 5a3.5 3.5 0 0 1-3 6l-5-2v6l5 10a3.6 3.6 0 0 1-6.5 3L24 37l-6.5 9A3.6 3.6 0 0 1 11 43l5-10v-6l-5 2a3.5 3.5 0 0 1-3-6z" fill="${G}"/>`, // gingerbread
  `<circle cx="24" cy="27" r="17" fill="${G}"/><rect x="19" y="5" width="10" height="6" rx="1.5" fill="${G}"/><path d="M9 24c10 4 20 4 30 0" stroke="#7A5512" stroke-width="3" fill="none"/>`, // ornament
  `<g stroke="${G}" stroke-width="4.5" stroke-linecap="round"><path d="M24 4v40M6.7 14l34.6 20M6.7 34l34.6-20"/><path d="M19 7l5 5 5-5M19 41l5-5 5 5M7 21l7-1-2-6M41 27l-7 1 2 6M7 27l7 1-2 6M41 21l-7-1 2-6" fill="none"/></g>`, // snowflake
  `<rect x="6" y="17" width="36" height="27" rx="2.5" fill="${G}"/><rect x="4" y="11" width="40" height="9" rx="2" fill="${G}"/><path d="M24 11v33" stroke="#7A5512" stroke-width="4"/><path d="M24 11c-6-9-14-4-8 0M24 11c6-9 14-4 8 0" stroke="#7A5512" stroke-width="3" fill="none"/>` // present
];

export default {
  mount(el, { p, solve, fail }) {
    el.append(h(`<p class="muted">Nine gold charms, each engraved with a word. Tap the four right ones in order and a gold chain links them. Your manual-holder has the four questions.</p>`));
    const board = h(`<div style="position:relative;aspect-ratio:1;border-radius:22px;border:3px solid var(--gold);background:radial-gradient(circle at 30% 20%, #1D5A40, #08261A 78%);box-shadow:inset 0 2px 22px rgba(0,0,0,.6);touch-action:none">
      <svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none" aria-hidden="true"><defs><linearGradient id="gold" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="#E9C46A"/><stop offset=".45" stop-color="#B98A2E"/><stop offset="1" stop-color="#7A5512"/></linearGradient>
  <filter id="brass" x="-15%" y="-15%" width="130%" height="130%">
    <feGaussianBlur in="SourceAlpha" stdDeviation="1.4" result="b"/>
    <feSpecularLighting in="b" surfaceScale="4" specularConstant="1" specularExponent="16" lighting-color="#FFF0C2" result="spec"><feDistantLight azimuth="225" elevation="40"/></feSpecularLighting>
    <feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn"/>
    <feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="2" seed="7" result="noise"/>
    <feColorMatrix in="noise" type="matrix" values="0 0 0 0 .35  0 0 0 0 .24  0 0 0 0 .05  0 0 0 .5 0" result="grain"/>
    <feComposite in="grain" in2="SourceAlpha" operator="in" result="grainIn"/>
    <feComposite in="SourceGraphic" in2="specIn" operator="arithmetic" k2="1" k3=".75" result="lit"/>
    <feComposite in="grainIn" in2="lit" operator="over"/>
  </filter></defs><polyline id="line" fill="none" stroke="#F2C14E" stroke-width="5" stroke-dasharray="2 9" stroke-linecap="round" stroke-linejoin="round" opacity=".95"/></svg>
      <div id="grid" style="position:absolute;inset:8%;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);place-items:center"></div>
    </div>`);
    el.append(board);
    const controls = h(`<div style="display:flex;gap:10px"><button class="btn ghost small" style="flex:1" id="reset">Start over</button></div>`);
    el.append(controls);
    const grid = board.querySelector('#grid'), line = board.querySelector('#line');
    const studs = p.studs.map((word, n) => {
      const b = h(`<button aria-label="Charm ${esc(word)}" data-n="${n}" style="width:100%;height:100%;border:0;background:none;padding:2px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;transition:transform .12s;color:inherit">
        <svg viewBox="0 0 48 48" style="width:60%;max-width:64px;pointer-events:none;filter:drop-shadow(0 3px 3px rgba(0,0,0,.55));overflow:visible" aria-hidden="true"><g filter="url(#brass)">${SHAPES[n % SHAPES.length]}</g></svg>
        <span style="pointer-events:none;background:linear-gradient(180deg,#E9C46A,#B98A2E 60%,#93691F);color:#3A2206;text-shadow:0 1px 0 rgba(255,240,194,.6);font-weight:800;font-size:12px;line-height:1.1;padding:3px 7px;border-radius:6px;max-width:100%;box-shadow:inset 0 1px 0 rgba(255,240,194,.7),inset 0 -1px 0 rgba(0,0,0,.3),0 2px 4px rgba(0,0,0,.45)">${esc(word)}</span></button>`);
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
        s.style.transform = on ? 'scale(1.12)' : '';
        s.querySelector('span').style.outline = on ? '2px solid #FFF8EE' : '';
        s.style.filter = on ? 'drop-shadow(0 0 8px rgba(255,231,163,.9))' : '';
      });
    };
    const add = (n) => { if (seq[seq.length - 1] === n || seq.includes(n)) return; seq.push(n); sfx.tick(); haptic(10); redraw(); };
    const hit = (x, y) => { const t = document.elementFromPoint(x, y)?.closest('[data-n]'); return t ? +t.dataset.n : null; };
    const check = () => {
      if (seq.length < p.path.length) return;
      if (seq.length === p.path.length && seq.every((n, i) => p.studs[n] === p.path[i])) solve();
      else { fail('The lid stays shut. Try another path.', 3); seq = []; setTimeout(redraw, 300); }
    };
    // Tap studs one at a time (a swipe would cross studs in between and add them by accident).
    board.addEventListener('pointerdown', (e) => { e.preventDefault(); const n = hit(e.clientX, e.clientY); if (n !== null) { add(n); check(); } });
    controls.querySelector('#reset').onclick = () => { seq = []; redraw(); sfx.tick(); };
    const onResize = () => redraw();
    window.addEventListener('resize', onResize);
    return {
      destroy() { window.removeEventListener('resize', onResize); },
      testSolve() { seq = p.path.map((w) => p.studs.indexOf(w)); check(); }
    };
  }
};
