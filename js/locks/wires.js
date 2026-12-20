import { h } from '../ui.js';
import { sfx, haptic } from '../fx.js';

// Five strands of Christmas lights. Cut the right one; the rules are in a teammate's manual.
const COLORS = { Red: '#E5534B', Gold: '#F2C14E', Blue: '#4A8FE7', Green: '#3DBE6B', White: '#F7F1E3' };
const CURVES = ['M0 22 C40 6 70 38 115 22 S190 6 230 22', 'M0 22 C50 38 80 6 120 22 S200 38 230 22', 'M0 22 C30 8 90 36 130 20 S200 10 230 22', 'M0 22 C40 36 80 8 120 24 S190 36 230 20', 'M0 22 C60 6 90 38 140 22 S210 10 230 22'];

export default {
  mount(el, { p, solve, fail }) {
    el.append(h(`<p class="muted">One strand powers the latch. Your teammates each hold clues about it, and every clue is true of the right strand. Describe your strands top to bottom, then cut the one that fits them all.</p>`));
    const panel = h(`<div style="background:#07251A;border:2px solid var(--red);border-radius:18px;padding:8px 12px;display:flex;flex-direction:column"></div>`);
    el.append(panel);
    const rows = p.strands.map((s, i) => {
      const xs = Array.from({ length: s.bulbs }, (_, k) => 30 + (170 / Math.max(1, s.bulbs - 1)) * k);
      const darkIdx = s.dark ? s.bulbs - 1 : -1;
      const row = h(`<div style="display:flex;align-items:center;gap:10px;min-height:64px;border-bottom:${i < 4 ? '1px solid rgba(255,248,238,.08)' : '0'}">
        <span style="width:46px;font-size:12px;font-weight:700;color:var(--muted)">${i === 0 ? 'Top' : i === 4 ? 'Bottom' : ''}</span>
        <svg viewBox="0 0 230 44" style="flex:1;height:44px;overflow:visible" role="img" aria-label="${s.color} strand, ${s.bulbs} bulbs${s.dark ? ', one dark' : ''}">
          <path d="${CURVES[i]}" fill="none" stroke="#5B8C6E" stroke-width="4" class="wire"/>
          ${xs.map((x, k) => k === darkIdx
            ? `<circle cx="${x}" cy="${22 + (k % 2 ? 7 : -7)}" r="9" fill="#1D2A22" stroke="${COLORS[s.color]}" stroke-width="2"/>`
            : `<circle cx="${x}" cy="${22 + (k % 2 ? 7 : -7)}" r="9" fill="${COLORS[s.color]}"><animate attributeName="opacity" values="1;.75;1" dur="${1.6 + k * 0.3}s" repeatCount="indefinite"/></circle>`).join('')}
        </svg>
        <button class="btn small" aria-label="Cut the ${s.color.toLowerCase()} strand" style="width:52px;height:48px;padding:0;display:grid;place-items:center"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12"/></svg></button>
      </div>`);
      panel.append(row);
      row.querySelector('button').onclick = () => cut(i, row);
      return row;
    });
    function cut(i, row) {
      sfx.click(); haptic(25);
      const w = row.querySelector('.wire');
      w.setAttribute('stroke-dasharray', '108 14 400');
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
