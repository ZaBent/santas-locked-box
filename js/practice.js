// Practice page: play any single puzzle on its own, plus a tilt & shake check.
// No sync, no teams, nothing saved. The helper's clue can be shown on the same screen.
import { loadContent, teamPlan, LOCK_TITLES, FACES, manualPage } from './content.js';
import { LOCKS } from './locks/index.js';
import { sfx, haptic, motion } from './fx.js';
import { h, esc } from './ui.js';
import { defaultPhotoSvg, boxSvg, box3dSvg } from './art.js';

const app = document.getElementById('app');
let content, seed = 'practice-' + Math.random().toString(36).slice(2, 7), mounted = null, panel = null;

const ORDER = ['star', 'knot', 'lights', 'globe', 'merge', 'maze', 'photo', 'wires'];
const BLURB = {
  star: 'Tap four gold charms in the right order', knot: 'Press and hold the right ornament', drawer: 'Tip the phone to open a hidden drawer',
  maze: 'Tilt a ball through a maze to the right exit', globe: 'Shake, then pick the right word', lights: 'Repeat the flashing lights, with a twist',
  wires: 'Use everyone\'s clues to plug in the right strand', merge: 'Christmas 2048 up to Santa', photo: 'Slide a Christmas picture back together'
};
const USES_MOTION = { maze: 'tilt', globe: 'shake' };

function menu() {
  if (mounted) { mounted.destroy && mounted.destroy(); mounted = null; }
  app.innerHTML = '';
  const el = h(`<div class="screen">
    <div style="display:flex;flex-direction:column;gap:6px"><div class="eyebrow">Practice</div><h1>Try each puzzle</h1>
      <p class="muted">Play any puzzle on its own. Nothing here touches the real games.</p></div>
    ${box3dSvg({ width: 220 })}
    <div class="card" style="flex-direction:row;align-items:center;gap:14px"><div style="width:110px;flex-shrink:0">${boxSvg([], { width: 110 })}</div>
      <p style="font-size:14px">In the real game each player holds one side of the box: <b>Front</b>, <b>Right</b>, <b>Back</b> or <b>Left</b>. Each side has a panel and a drawer, and solving your panel opens a teammate's drawer. When all 8 are open, the whole team opens the <b>Lid</b>.</p></div>
    <div class="panel" id="mot"></div>
    <div id="list" style="display:grid;gap:10px"></div>
  </div>`);
  app.append(el);
  panel = el.querySelector('#mot'); motionPanel(panel);
  const list = el.querySelector('#list');
  ORDER.forEach((type) => {
    const L = content.layout.find((x) => x.type === type);
    if (!L) return;
    const b = h(`<button class="card" style="flex-direction:row;align-items:center;justify-content:space-between;text-align:left;border:0;padding:16px 18px;cursor:pointer">
      <span style="display:flex;flex-direction:column;gap:2px"><b style="font-family:var(--display);font-size:20px">${LOCK_TITLES[type]}</b>
      <span class="muted" style="font-size:14px">${BLURB[type]}${USES_MOTION[type] ? ` · uses ${USES_MOTION[type]}` : ''}</span></span>
      <span style="font-size:13px;font-weight:700;color:var(--red-deep);text-align:right">${FACES[L.face].short}<br><span style="font-weight:600;color:var(--muted-ink)">${L.stage}</span></span></button>`);
    b.onclick = () => play(L);
    list.append(b);
  });
}

// Live tilt & shake readout, so you can tell whether the phone is sending motion at all.
function motionPanel(box) {
  box.innerHTML = '';
  const el = h(`<div style="display:flex;flex-direction:column;gap:12px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
      <b>Tilt &amp; shake check</b><span id="st" style="font-size:13px;font-weight:700"></span></div>
    <div style="position:relative;height:120px;border-radius:12px;background:#0A2E21;border:1px solid rgba(242,193,78,.35);overflow:hidden">
      <div style="position:absolute;left:50%;top:0;bottom:0;width:1px;background:rgba(255,248,238,.15)"></div>
      <div style="position:absolute;top:50%;left:0;right:0;height:1px;background:rgba(255,248,238,.15)"></div>
      <div id="dot" style="position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#C9CED6 45%,#7D8590);transition:transform .08s linear"></div>
    </div>
    <div style="display:flex;justify-content:space-between;font-size:14px" class="muted"><span>Shakes counted: <b id="sh" style="color:var(--cream)">0</b></span><span id="hint"></span></div>
    <button class="btn gold small" id="on">Turn on tilt &amp; shake</button>
  </div>`);
  box.append(el);
  const st = el.querySelector('#st'), dot = el.querySelector('#dot'), sh = el.querySelector('#sh'), on = el.querySelector('#on'), hint = el.querySelector('#hint');
  const paint = () => {
    if (motion.live) { st.textContent = 'Working ✓'; st.style.color = '#7EE2A0'; on.style.display = 'none'; hint.textContent = 'Tilt the phone; shake it hard'; }
    else if (motion.enabled) { st.textContent = 'Waiting for motion…'; st.style.color = 'var(--gold)'; hint.textContent = 'Try tilting the phone'; }
    else { st.textContent = 'Off'; st.style.color = '#F08A80'; hint.textContent = 'Tap the button below'; }
  };
  paint();
  let shakes = 0;
  const offT = motion.onTilt((t) => { const x = Math.max(-1, Math.min(1, t.x)), y = Math.max(-1, Math.min(1, t.y)); dot.style.transform = `translate(${x * 120}px, ${y * 44}px)`; });
  const offS = motion.onShake(() => { shakes++; sh.textContent = shakes; haptic(15); });
  const offL = motion.onLive(paint);
  on.onclick = async () => {
    sfx.unlock();
    const ok = await motion.request();
    if (!ok) {
      st.textContent = 'Blocked'; st.style.color = '#F08A80';
      hint.textContent = '';
      box.append(h(`<p class="muted" style="font-size:14px;margin-top:10px">Your phone refused motion for this site. On an iPhone, close the tab, open the link again and tap <b>Allow</b> when asked. If it never asks, the setting may have been denied earlier: clearing this site's data in Settings › Safari usually brings the question back. Every tilt or shake puzzle also works with your finger.</p>`));
      return;
    }
    paint();
    setTimeout(paint, 1500);
  };
  box._cleanup = () => { offT(); offS(); offL(); };
}

function play(L) {
  if (mounted) { mounted.destroy && mounted.destroy(); mounted = null; }
  if (panel && panel._cleanup) { panel._cleanup(); panel = null; }
  seed = 'practice-' + Math.random().toString(36).slice(2, 7);
  const p = teamPlan(content, seed, 't0', Math.floor(Math.random() * 4))[L.id];
  app.innerHTML = '';
  const el = h(`<div class="screen">
    <div class="topbar"><button class="btn ghost small" id="back">‹ All puzzles</button><button class="btn ghost small" id="again">New puzzle</button></div>
    <div class="lockhead" style="align-items:center"><div style="display:flex;flex-direction:column;gap:2px"><div class="eyebrow">${FACES[L.face].name} · practice</div><h2>${LOCK_TITLES[L.type]}</h2></div><div aria-hidden="true" style="width:54px;flex-shrink:0">${boxSvg([L.face], { labels: false, width: 54 })}</div></div>
    <div class="stage"></div>
    <div id="clue"></div>
  </div>`);
  app.append(el);
  el.querySelector('#back').onclick = () => { sfx.tick(); menu(); window.scrollTo(0, 0); };
  el.querySelector('#again').onclick = () => { sfx.tick(); play(L); window.scrollTo(0, 0); };
  const stage = el.querySelector('.stage');
  const clueBox = el.querySelector('#clue');
  const pg = manualPage(L, p, content);
  if (pg) {
    const btn = h(`<button class="btn ghost small" style="width:100%">Show the helper's clue</button>`);
    clueBox.append(btn);
    btn.onclick = () => {
      btn.remove();
      clueBox.append(h(`<div class="manual"><h3>${pg.title}<small>Helper's page</small></h3>${pg.lines.map((x) => `<p>${esc(x)}</p>`).join('')}${pg.image ? `<img src="${esc(pg.image)}" alt="">` : (L.type === 'photo' ? `<div style="aspect-ratio:1;border-radius:6px;overflow:hidden">${defaultPhotoSvg()}</div>` : '')}</div>`));
    };
  }
  let frozen = false;
  mounted = LOCKS[L.type].mount(stage, {
    p, L, content, saved: () => null, save: () => {},
    solve: () => {
      sfx.chime(); haptic([20, 30, 60]);
      if (mounted) { mounted.destroy && mounted.destroy(); mounted = null; }
      stage.innerHTML = '';
      stage.append(h(`<div class="solved"><h2>Solved!</h2><p class="muted">That's how it opens in the real game.</p></div>`));
      const row = h(`<div style="display:flex;gap:10px;width:100%"><button class="btn gold" style="flex:1">Play again</button><button class="btn ghost" style="flex:1">All puzzles</button></div>`);
      const [a, b] = row.querySelectorAll('button');
      a.onclick = () => play(L); b.onclick = () => menu();
      stage.firstElementChild.append(row);
    },
    fail: (msg, secs = 5) => {
      if (frozen) return;
      frozen = true; sfx.buzz(); haptic([60, 40, 60]);
      stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake');
      const ov = h(`<div class="freeze"><div>${esc(msg)}<div style="font-size:15px;font-weight:500;margin-top:8px" class="cd">${secs}</div></div></div>`);
      stage.append(ov);
      let n = secs;
      const t = setInterval(() => { n--; ov.querySelector('.cd').textContent = n; if (n <= 0) { clearInterval(t); ov.remove(); frozen = false; } }, 1000);
    }
  });
}

window.__practice = { testSolve: () => mounted && mounted.testSolve && mounted.testSolve(), mounted: () => mounted };

(async () => {
  try { content = await loadContent('test'); } catch (e) { app.innerHTML = `<h2>Couldn't load</h2><p>${esc(e.message)}</p>`; return; }
  menu();
})();
