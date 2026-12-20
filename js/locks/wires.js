import { h } from '../ui.js';
import { sfx, haptic } from '../fx.js';

// Five strands of Christmas lights. Cut the right one; the rules are in a teammate's manual.
const COLORS = { Red: '#E5534B', Gold: '#F2C14E', Blue: '#4A8FE7', Green: '#3DBE6B', White: '#F7F1E3' };
const CURVES = ['M0 22 C40 6 70 38 115 22 S190 6 230 22', 'M0 22 C50 38 80 6 120 22 S200 38 230 22', 'M0 22 C30 8 90 36 130 20 S200 10 230 22', 'M0 22 C40 36 80 8 120 24 S190 36 230 20', 'M0 22 C60 6 90 38 140 22 S210 10 230 22'];

export default {
  mount(el, { p, solve, fail }) {
    el.append(h(`<p class="muted">One strand powers the latch. Your teammates each hold clues about it, and every clue is true of the right strand. Describe each strand's bulbs, top to bottom (colors, how many, which are dark), then cut the one that fits every clue.</p>`));
    const panel = h(`<div style="background:#07251A;border:2px solid var(--red);border-radius:18px;padding:8px 12px;display:flex;flex-direction:column"></div>`);
    el.append(panel);
    const bulb = (x, y, b, k, up) => {
      const rot = up ? 180 : 0;
      const fill = b.dark ? '#1A2620' : COLORS[b.color];
      const glow = b.dark ? '' : `<circle cx="0" cy="9" r="12" fill="${COLORS[b.color]}" opacity=".18"/>`;
      return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(1.6)">${glow}
        <rect x="-3.5" y="-1" width="7" height="5" rx="1.2" fill="#2F4A3A"/>
        <path d="M0 3 C-7 5 -7.5 12 -4.5 16 C-2.5 19 2.5 19 4.5 16 C7.5 12 7 5 0 3Z" fill="${fill}" stroke="${b.dark ? '#55635B' : 'rgba(0,0,0,.25)'}" stroke-width="1.2">
        ${b.dark ? '' : `<animate attributeName="opacity" values="1;.8;1" dur="${1.5 + k * 0.27}s" repeatCount="indefinite"/>`}</path>
        ${b.dark ? '' : '<ellipse cx="-2" cy="9" rx="1.4" ry="3" fill="#fff" opacity=".45"/>'}</g>`;
    };
    const rows = p.strands.map((s, i) => {
      const n = s.bulbs.length;
      const xs = s.bulbs.map((_, k) => 18 + (184 / Math.max(1, n - 1)) * k);
      const wy = (x) => 12 + 5 * Math.sin((x / 220) * Math.PI * 2 + i); // gentle sag
      const wire = Array.from({ length: 23 }, (_, k) => `${k * 10},${wy(k * 10).toFixed(1)}`).join(' ');
      const row = h(`<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:${i < 4 ? '1px solid rgba(255,248,238,.1)' : '0'}">
        <span style="width:38px;flex-shrink:0;font-size:11px;font-weight:700;color:var(--muted);line-height:1.2">${i === 0 ? 'Top' : i === 4 ? 'Bottom' : ''}<br><span style="font-size:17px;color:var(--cream)">${i + 1}</span></span>
        <svg viewBox="0 0 220 50" style="flex:1 1 0;min-width:0;width:100%;height:auto;overflow:visible" role="img" aria-label="Strand ${i + 1}: ${s.bulbs.map((b) => b.dark ? 'dark' : b.color.toLowerCase()).join(', ')}">
          <polyline points="${wire}" fill="none" stroke="#3E6B52" stroke-width="3" class="wire"/>
          ${xs.map((x, k) => bulb(x, wy(x) - 1, s.bulbs[k], k, false)).join('')}
        </svg>
        <button class="btn small" aria-label="Cut strand ${i + 1}" style="flex-shrink:0;width:48px;height:48px;padding:0;display:grid;place-items:center"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12"/></svg></button>
      </div>`);
      panel.append(row);
      row.querySelector('button').onclick = () => cut(i, row);
      return row;
    });
    function cut(i, row) {
      sfx.click(); haptic(25);
      const w = row.querySelector('.wire');
      w.setAttribute('stroke-dasharray', '100 16 400');
      if (i === p.answer) setTimeout(solve, 350);
      else {
        panel.style.filter = 'brightness(.25)';
        fail('Wrong strand! The box goes dark.', 5);
        setTimeout(() => { panel.style.filter = ''; w.removeAttribute('stroke-dasharray'); }, 5000);
      }
    }
    return { destroy() {}, testSolve() { cut(p.answer, rows[p.answer]); } };
  }
};
