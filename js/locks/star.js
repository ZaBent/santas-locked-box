import { h, esc } from '../ui.js';
import { sfx, haptic } from '../fx.js';

// Golden charms: 9 Christmas-shaped gold charms, each engraved with a word. Tap the 4 answers in order.
const G = 'url(#gold)';
const CANE = 'M12 45V17A15 15 0 0 1 42 17V24A5 5 0 0 1 32 24V17A5 5 0 0 0 22 17V45A5 5 0 0 1 12 45Z';
// Raised-and-engraved detail: a groove (dark line) with a highlight just below-right, like cast metal.
const groove = (d, w = 1.6) => `<path d="${d}" fill="none" stroke="#8E5E0C" stroke-opacity=".55" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" transform="translate(.6 .7)" fill="none" stroke="#FFF6D2" stroke-opacity=".6" stroke-width="${w * 0.6}" stroke-linecap="round" stroke-linejoin="round"/>`;
const SHAPES = [
  // star: five raised facets
  `<path d="M24 3l5.9 13.2 14.4 1.3-10.9 9.5 3.2 14.1L24 33.8 11.4 41.1l3.2-14.1L3.7 17.5l14.4-1.3z" fill="${G}"/>${groove('M24 6.5V25M41 18.5L24 25M34 38.5L24 25M14 38.5L24 25M7 18.5L24 25', 1.2)}`,
  // tree: garlands and baubles
  `<path d="M24 3l9 12h-4l9 11h-5l10 13H5l10-13h-5l9-11h-4z" fill="${G}"/><rect x="20" y="38" width="8" height="8" rx="1" fill="${G}"/>${groove('M19 12.5Q24 15.5 29 12.5M14.5 23.5Q24 28 33 23M10 35Q24 40.5 38 35')}${groove('M22 19.5a1.6 1.6 0 1 0 .1 0M29 29a1.6 1.6 0 1 0 .1 0M17 30.5a1.6 1.6 0 1 0 .1 0', 1.3)}`,
  // bell: shoulder and rim bands
  `<path d="M24 5a3 3 0 0 1 3 3v1.5c7 1.8 10.5 8 10.5 16.5 0 5 2.5 8 5.5 10v3H5v-3c3-2 5.5-5 5.5-10 0-8.5 3.5-14.7 10.5-16.5V8a3 3 0 0 1 3-3z" fill="${G}"/><circle cx="24" cy="43" r="4" fill="${G}"/>${groove('M14 17.5Q24 14 34 17.5M10.6 29Q24 26.5 37.4 29M7.5 35.5H40.5')}`,
  // stocking: cuff seam, heel and toe patches
  `<rect x="13" y="3" width="20" height="8" rx="2.5" fill="${G}"/><path d="M15 10h16v15c0 2.2 1 3.3 3 4.6l4.5 3c4.5 3 4 9.6-1.2 11.2-3 .9-6 .2-8.8-1.8l-9.5-6.8C16 33.3 15 31 15 27.5z" fill="${G}"/>${groove('M15.5 11H30.5M17.5 7H29')}`,
  // candy cane: one smooth cast piece with engraved stripes
  `<clipPath id="caneclip"><path d="${CANE}"/></clipPath><path d="${CANE}" fill="${G}"/><g clip-path="url(#caneclip)">${groove('M10 41L24 34M10 33L24 26M10 25L24 18M12 15L22 9M24 2L28 12M34 4L31 13M40 11L33 16M42 20L33 22', 1.8)}</g>`,
  // wreath: leaves and berries
  `<g fill="${G}"><circle cx="38.5" cy="23.0" r="6.5"/><circle cx="36.6" cy="30.2" r="6.5"/><circle cx="31.2" cy="35.6" r="6.5"/><circle cx="24.0" cy="37.5" r="6.5"/><circle cx="16.8" cy="35.6" r="6.5"/><circle cx="11.4" cy="30.2" r="6.5"/><circle cx="9.5" cy="23.0" r="6.5"/><circle cx="11.4" cy="15.8" r="6.5"/><circle cx="16.7" cy="10.4" r="6.5"/><circle cx="24.0" cy="8.5" r="6.5"/><circle cx="31.2" cy="10.4" r="6.5"/><circle cx="36.6" cy="15.7" r="6.5"/><path d="M24 39l-7 7.5h4.5L24 42l2.5 4.5H31z"/></g>${groove('M34.6 25.8L41.4 27.7 M31.8 30.8L36.7 35.7 M26.8 33.6L28.7 40.4 M21.2 33.6L19.3 40.4 M16.2 30.8L11.3 35.7 M13.4 25.8L6.6 27.7 M13.4 20.2L6.6 18.3 M16.2 15.2L11.3 10.3 M21.2 12.4L19.3 5.6 M26.8 12.4L28.7 5.6 M31.8 15.2L36.7 10.3 M34.6 20.2L41.4 18.3', 1.1)}`,
  // ornament: cap ridges and decorative bands
  `<circle cx="24" cy="27" r="17" fill="${G}"/><rect x="19" y="5" width="10" height="7" rx="1.5" fill="${G}"/>${groove('M21.5 6.5V10.5M24 6.5V10.5M26.5 6.5V10.5', 1.1)}${groove('M8 23Q24 18 40 23M8 31Q24 36 40 31')}${groove('M16 27l2-2 2 2-2 2zM22 27l2-2 2 2-2 2zM28 27l2-2 2 2-2 2z', 1.1)}`,
  // snowflake: ridged arms and a hexagon centre
  `<g fill="${G}"><g transform="rotate(0 24 24)"><rect x="21" y="2" width="6" height="22" rx="3"/><rect x="21.5" y="6" width="5" height="11" rx="2.5" transform="rotate(48 24 14)"/><rect x="21.5" y="6" width="5" height="11" rx="2.5" transform="rotate(-48 24 14)"/></g><g transform="rotate(60 24 24)"><rect x="21" y="2" width="6" height="22" rx="3"/><rect x="21.5" y="6" width="5" height="11" rx="2.5" transform="rotate(48 24 14)"/><rect x="21.5" y="6" width="5" height="11" rx="2.5" transform="rotate(-48 24 14)"/></g><g transform="rotate(120 24 24)"><rect x="21" y="2" width="6" height="22" rx="3"/><rect x="21.5" y="6" width="5" height="11" rx="2.5" transform="rotate(48 24 14)"/><rect x="21.5" y="6" width="5" height="11" rx="2.5" transform="rotate(-48 24 14)"/></g><g transform="rotate(180 24 24)"><rect x="21" y="2" width="6" height="22" rx="3"/><rect x="21.5" y="6" width="5" height="11" rx="2.5" transform="rotate(48 24 14)"/><rect x="21.5" y="6" width="5" height="11" rx="2.5" transform="rotate(-48 24 14)"/></g><g transform="rotate(240 24 24)"><rect x="21" y="2" width="6" height="22" rx="3"/><rect x="21.5" y="6" width="5" height="11" rx="2.5" transform="rotate(48 24 14)"/><rect x="21.5" y="6" width="5" height="11" rx="2.5" transform="rotate(-48 24 14)"/></g><g transform="rotate(300 24 24)"><rect x="21" y="2" width="6" height="22" rx="3"/><rect x="21.5" y="6" width="5" height="11" rx="2.5" transform="rotate(48 24 14)"/><rect x="21.5" y="6" width="5" height="11" rx="2.5" transform="rotate(-48 24 14)"/></g><circle cx="24" cy="24" r="6.5"/></g>${groove('M24.0 16.0L24.0 5.0 M30.9 20.0L40.5 14.5 M30.9 28.0L40.5 33.5 M24.0 32.0L24.0 43.0 M17.1 28.0L7.5 33.5 M17.1 20.0L7.5 14.5', 1.1)}${groove('M24.0 20.0 L27.5 22.0 L27.5 26.0 L24.0 28.0 L20.5 26.0 L20.5 22.0Z', 1.1)}`,
  // present: ribbon edges and bow loops
  `<path d="M24 12c-3-7-12-8-11-2 .5 2.5 5 2.5 11 2zM24 12c3-7 12-8 11-2-.5 2.5-5 2.5-11 2z" fill="${G}"/><rect x="6" y="18" width="36" height="26" rx="2.5" fill="${G}"/><rect x="4" y="11" width="40" height="9" rx="2" fill="${G}"/>${groove('M20.5 20.5V43M27.5 20.5V43M20.5 11.5V19M27.5 11.5V19M6.5 20H41.5')}${groove('M22 11c-3-4-7-5-7-2M26 11c3-4 7-5 7-2', 1.1)}`
];

export default {
  mount(el, { p, solve, fail }) {
    el.append(h(`<p class="muted">Nine gold charms, each engraved with a word. Tap the four right ones in order and a gold chain links them. Your manual-holder has the four questions.</p>`));
    const board = h(`<div style="position:relative;aspect-ratio:1;border-radius:22px;border:3px solid var(--gold);background:radial-gradient(circle at 30% 20%, #1D5A40, #08261A 78%);box-shadow:inset 0 2px 22px rgba(0,0,0,.6);touch-action:none">
      <svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none" aria-hidden="true"><defs><linearGradient id="gold" gradientUnits="userSpaceOnUse" x1="0" y1="2" x2="14" y2="46"><stop offset="0" stop-color="#FFE48A"/><stop offset=".45" stop-color="#F2C14E"/><stop offset="1" stop-color="#C08A1E"/></linearGradient>
  <filter id="brass" x="-15%" y="-15%" width="130%" height="130%">
    <feGaussianBlur in="SourceAlpha" stdDeviation="1.4" result="b"/>
    <feSpecularLighting in="b" surfaceScale="4" specularConstant="1" specularExponent="16" lighting-color="#FFF7D6" result="spec"><feDistantLight azimuth="225" elevation="40"/></feSpecularLighting>
    <feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn"/>
    <feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="2" seed="7" result="noise"/>
    <feColorMatrix in="noise" type="matrix" values="0 0 0 0 .45  0 0 0 0 .32  0 0 0 0 .05  0 0 0 .28 0" result="grain"/>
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
        <span style="pointer-events:none;background:linear-gradient(180deg,#FFE48A,#F2C14E 55%,#C99A2E);color:#3A2206;text-shadow:0 1px 0 rgba(255,240,194,.6);font-weight:800;font-size:12px;line-height:1.1;padding:3px 7px;border-radius:6px;max-width:100%;box-shadow:inset 0 1px 0 rgba(255,240,194,.7),inset 0 -1px 0 rgba(0,0,0,.3),0 2px 4px rgba(0,0,0,.45)">${esc(word)}</span></button>`);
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
