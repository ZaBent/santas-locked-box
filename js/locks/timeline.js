import { h, esc } from '../ui.js';
import { sfx, haptic } from '../fx.js';

// Put family names or events in order. Whole team helps from memory.
export default {
  mount(el, { p, solve, fail, saved, save }) {
    el.append(h(`<p class="muted">${esc(p.q)}. Move each one up or down until the order is right, then check. Everyone on your team can help.</p>`));
    const list = h(`<div class="card" style="gap:6px;padding:12px"></div>`);
    el.append(list);
    const btn = h(`<button class="btn gold" style="width:100%;margin-top:14px">Check the order</button>`);
    el.append(btn);
    const prev = saved && saved();
    let items = prev && prev.length === p.items.length ? prev : p.start.slice();
    const arrow = (d) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="${d ? 'M6 9l6 6 6-6' : 'M6 15l6-6 6 6'}"/></svg>`;
    function draw(moved) {
      list.innerHTML = '';
      items.forEach((name, i) => {
        const row = h(`<div style="display:flex;align-items:center;gap:8px;min-height:50px;border-radius:10px;padding:0 4px 0 12px;background:${i === moved ? '#F4ECDD' : 'transparent'};transition:background .3s">
          <span style="width:22px;font-weight:700;color:var(--muted-ink)">${i + 1}</span>
          <span style="flex:1;font-size:17px;font-weight:600">${esc(name)}</span>
          <button class="icon-btn" aria-label="Move ${esc(name)} up" style="color:var(--red-deep);border-color:#E3D3BC" ${i === 0 ? 'disabled' : ''}>${arrow(0)}</button>
          <button class="icon-btn" aria-label="Move ${esc(name)} down" style="color:var(--red-deep);border-color:#E3D3BC" ${i === items.length - 1 ? 'disabled' : ''}>${arrow(1)}</button></div>`);
        const [up, down] = row.querySelectorAll('button');
        up.onclick = () => move(i, -1);
        down.onclick = () => move(i, 1);
        list.append(row);
      });
    }
    function move(i, d) {
      const j = i + d; if (j < 0 || j >= items.length) return;
      [items[i], items[j]] = [items[j], items[i]]; sfx.tick(); haptic(6); draw(j); save && save(items);
    }
    function check() {
      const right = items.filter((x, i) => x === p.items[i]).length;
      if (right === items.length) solve();
      else fail(`${right} of ${items.length} are in the right spot.`, 4);
    }
    btn.onclick = check;
    draw();
    return { destroy() {}, testSolve() { items = p.items.slice(); draw(); check(); } };
  }
};
