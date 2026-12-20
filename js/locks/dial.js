import { h } from '../ui.js';
import { sfx, haptic } from '../fx.js';

// Brass combination dial. The question is on a teammate's manual page.
export default {
  mount(el, { p, solve, fail }) {
    const n = Math.max(1, p.a.length);
    el.append(h(p.showQ
      ? `<div class="card" style="gap:6px"><span class="muted" style="font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase">Engraved on the Lid</span><b style="font-family:var(--display);font-size:21px;line-height:1.25">${p.q}</b></div>`
      : `<p class="muted">A brass dial that takes a four-digit year. Nothing here says which year. Ask whoever has your manual page.</p>`));
    const panel = h(`<div style="border-radius:20px;border:3px solid var(--gold);padding:22px 14px;background:linear-gradient(160deg,#B3202E,#7A1621);box-shadow:inset 0 2px 18px rgba(0,0,0,.45);display:flex;flex-direction:column;gap:18px">
      <div id="dials" style="display:grid;grid-template-columns:repeat(${n},minmax(0,1fr));gap:10px;max-width:${n * 78}px;margin:0 auto;width:100%"></div>
      <button class="btn gold" id="try">Try the latch</button></div>`);
    el.append(panel);
    const vals = Array(n).fill(0);
    const dials = panel.querySelector('#dials');
    const faces = vals.map((_, i) => {
      const col = h(`<div style="display:flex;flex-direction:column;align-items:center;gap:6px">
        <button class="icon-btn" aria-label="Dial ${i + 1} up" style="border:0;color:var(--gold)"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg></button>
        <div class="dig" style="width:100%;max-width:66px;height:86px;border-radius:12px;background:linear-gradient(#FFE7A3,#C9962E 50%,#FFE7A3);display:grid;place-items:center;font-family:var(--display);font-size:44px;font-weight:700;color:#3A1418;touch-action:none;box-shadow:inset 0 0 0 2px rgba(0,0,0,.15)">0</div>
        <button class="icon-btn" aria-label="Dial ${i + 1} down" style="border:0;color:var(--gold)"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button></div>`);
      dials.append(col);
      const [up, down] = col.querySelectorAll('button');
      const dig = col.querySelector('.dig');
      const set = (d) => { vals[i] = (vals[i] + d + 10) % 10; dig.textContent = vals[i]; sfx.tick(); haptic(6); };
      up.onclick = () => set(1); down.onclick = () => set(-1);
      let y0 = null;
      dig.addEventListener('pointerdown', (e) => { y0 = e.clientY; dig.setPointerCapture(e.pointerId); });
      dig.addEventListener('pointermove', (e) => { if (y0 == null) return; const dy = e.clientY - y0; if (Math.abs(dy) > 26) { set(dy < 0 ? 1 : -1); y0 = e.clientY; } });
      dig.addEventListener('pointerup', () => (y0 = null));
      return dig;
    });
    const check = () => { if (vals.join('') === p.a) solve(); else fail("The latch won't budge.", 4); };
    panel.querySelector('#try').onclick = check;
    return { destroy() {}, testSolve() { p.a.split('').forEach((d, i) => { vals[i] = +d; faces[i].textContent = d; }); check(); } };
  }
};
