import { h } from '../ui.js';
import { sfx, haptic } from '../fx.js';

// Light-up sequence: six Christmas lights flash a pattern; repeat it, three rounds, each longer.
// The twist is on a teammate's manual page: one color is skipped, or swapped for another.
export const LIGHT_COLORS = {
  Red: ['#E5534B', 523], Gold: ['#F2C14E', 587], Blue: ['#4A8FE7', 659],
  Green: ['#3DBE6B', 784], White: ['#F7F1E3', 880], Purple: ['#A77BE0', 988]
};

export function expected(p, round) {
  const out = [];
  for (const c of p.rounds[round]) {
    if (p.rule.kind === 'skip' && c === p.rule.color) continue;
    out.push(p.rule.kind === 'swap' && c === p.rule.color ? p.rule.to : c);
  }
  return out;
}

export default {
  mount(el, { p, solve, fail }) {
    el.append(h(`<p class="muted">Tap <b>Play the lights</b> and watch the pattern, then tap the lights back in the same order. Three rounds, each one longer. Your manual-holder knows the catch.</p>`));
    const board = h(`<div style="position:relative;border-radius:22px;border:3px solid var(--red);background:radial-gradient(circle at 50% 0%, #123F2C, #06190F 80%);padding:18px 10px 14px;touch-action:manipulation">
      <svg viewBox="0 0 300 40" style="position:absolute;left:0;right:0;top:20px;width:100%;height:40px" aria-hidden="true"><path d="M0 6 Q75 40 150 14 T300 6" fill="none" stroke="#3E6B52" stroke-width="4"/></svg>
      <div id="grid" style="position:relative;display:grid;grid-template-columns:repeat(3,1fr);gap:12px 6px;justify-items:center"></div>
      <div id="status" style="text-align:center;margin-top:12px;font-weight:700;color:var(--cream);min-height:22px"></div>
    </div>`);
    el.append(board);
    const playBtn = h(`<button class="btn gold" style="width:100%">Play the lights</button>`);
    el.append(playBtn);
    const grid = board.querySelector('#grid'), status = board.querySelector('#status');
    const names = Object.keys(LIGHT_COLORS);
    const bulbs = {};
    names.forEach((name) => {
      const [col] = LIGHT_COLORS[name];
      const b = h(`<button aria-label="${name} light" data-c="${name}" style="width:78px;height:96px;border:0;background:none;padding:0;display:grid;place-items:center">
        <svg viewBox="0 0 60 80" width="70" height="90" aria-hidden="true" style="overflow:visible;pointer-events:none">
          <circle class="glow" cx="30" cy="46" r="34" fill="${col}" opacity="0"/>
          <rect x="22" y="2" width="16" height="12" rx="3" fill="#2F4A3A"/>
          <path class="glass" d="M30 12 C12 16 10 36 17 48 C21 56 24 62 30 66 C36 62 39 56 43 48 C50 36 48 16 30 12Z" fill="${col}" opacity=".38" stroke="${col}" stroke-width="2"/>
          <ellipse cx="23" cy="32" rx="3.5" ry="8" fill="#fff" opacity=".3"/>
        </svg></button>`);
      grid.append(b);
      bulbs[name] = b;
      b.onclick = () => tap(name);
    });
    let round = 0, input = [], playing = false, ready = false, done = false, timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    function flash(name, ms = 380) {
      const b = bulbs[name]; const g = b.querySelector('.glass'), gl = b.querySelector('.glow');
      g.setAttribute('opacity', '1'); gl.setAttribute('opacity', '.45'); b.style.transform = 'scale(1.08)';
      sfx.bell(LIGHT_COLORS[name][1]);
      setTimeout(() => { g.setAttribute('opacity', '.38'); gl.setAttribute('opacity', '0'); b.style.transform = ''; }, ms);
    }
    const setStatus = (t) => { status.textContent = t; };
    function play() {
      if (playing || done) return;
      playing = true; ready = false; input = [];
      playBtn.disabled = true;
      setStatus(`Round ${round + 1} of ${p.rounds.length}: watch…`);
      p.rounds[round].forEach((c, i) => later(() => flash(c), 500 + i * 650));
      later(() => { playing = false; ready = true; playBtn.disabled = false; playBtn.textContent = 'Play them again'; setStatus(`Round ${round + 1} of ${p.rounds.length}: your turn`); }, 500 + p.rounds[round].length * 650);
    }
    function tap(name) {
      if (playing || done) return;
      flash(name, 220); haptic(10);
      if (!ready) return;
      input.push(name);
      const want = expected(p, round);
      const k = input.length - 1;
      if (input[k] !== want[k]) {
        ready = false; input = [];
        setStatus(`Round ${round + 1} of ${p.rounds.length}`);
        playBtn.textContent = 'Play the lights';
        fail('Wrong light! The string flickers out.', 3);
        return;
      }
      if (input.length === want.length) {
        ready = false; round++;
        if (round >= p.rounds.length) { done = true; setStatus('All three rounds!'); names.forEach((n, i) => later(() => flash(n, 500), i * 90)); later(solve, 900); return; }
        sfx.chime(); setStatus('Nice! Next round…'); playBtn.textContent = 'Play the lights';
        later(play, 1300);
      }
    }
    playBtn.onclick = () => { sfx.tick(); play(); };
    window.__lightsRounds = p.rounds; // for the automated tests
    setStatus(`Round 1 of ${p.rounds.length}`);
    return {
      destroy() { timers.forEach(clearTimeout); },
      testSolve() { timers.forEach(clearTimeout); playing = false; done = false; round = p.rounds.length - 1; const w = expected(p, round); input = w.slice(0, -1); ready = true; tap(w[w.length - 1]); }
    };
  }
};
