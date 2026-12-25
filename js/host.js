import { connect, isLocalMode } from './net.js';
import { loadContent, teamPlan, FACES, LOCK_TITLES, TEAM_NAMES } from './content.js';
import { h, esc, toast } from './ui.js';
import { sfx } from './fx.js';

const qs = new URLSearchParams(location.search);
const gameId = qs.get('game') || 'christmas';
const family = qs.get('family') || 'demo';
const app = document.getElementById('app');
let store, content, state = {}, showAnswers = false, resetArmed = false;
let lastCounts = null, clockTimer = 0;

// Each team has its own color and its own little jingle, so the room can hear who just made progress.
const TEAM_STYLE = {
  'Candy Cane': { color: '#E5534B', type: 'triangle', notes: [[1319, 0, .25], [1568, .11, .25], [2093, .22, .45]] },
  'Gingerbread': { color: '#D98A3D', type: 'square', vol: .05, notes: [[392, 0, .18], [523, .14, .18], [659, .28, .35]] },
  'Mistletoe': { color: '#3DBE6B', type: 'sine', notes: [[1047, 0, .4], [784, .16, .4], [659, .32, .6]] },
  'Snowflake': { color: '#6FB2FF', type: 'sine', notes: [[1760, 0, .2], [1568, .09, .2], [1760, .18, .2], [2349, .27, .5]] },
  'Jingle Bell': { color: '#F2C14E', type: 'triangle', notes: [[988, 0, .15], [988, .15, .15], [988, .3, .35]] },
  'Nutcracker': { color: '#A77BE0', type: 'square', vol: .05, notes: [[523, 0, .15], [659, .12, .15], [784, .24, .15], [1047, .36, .4]] }
};
const styleFor = (t) => TEAM_STYLE[t?.name] || { color: '#F2C14E', type: 'sine', notes: [[880, 0, .3], [1175, .15, .5]] };
function playTeam(t, big) {
  const st = styleFor(t);
  sfx.tune(st.notes, st.type, st.vol || 0.12);
  if (big) { sfx.tune(st.notes.map(([f, a, d]) => [f, a + 0.7, d]), st.type, st.vol || 0.12); setTimeout(() => sfx.chime(), 1400); }
}
// Ding when any team solves a lock (and a bigger fanfare when one opens its Lid).
function listenForProgress() {
  const teams = state.teams || {}, now = {};
  Object.keys(teams).forEach((tid) => { now[tid] = Object.keys((state.solved && state.solved[tid]) || {}).length + (state.finished && state.finished[tid] ? 100 : 0); });
  if (lastCounts && state.phase === 'running') {
    Object.entries(now).forEach(([tid, n]) => { const was = lastCounts[tid] || 0; if (n > was) playTeam(teams[tid], n >= 100 && was < 100); });
  }
  lastCounts = now;
}

const joinUrl = (() => {
  const u = new URL('index.html', location.href);
  u.searchParams.set('game', gameId); u.searchParams.set('family', family);
  if (qs.get('local')) u.searchParams.set('local', '1');
  return u.toString();
})();

function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// Split players into teams of 4, using teams of 3 when the numbers don't divide.
export function drawTeams(pids) {
  const n = pids.length;
  if (!n) return {};
  const count = Math.max(1, Math.ceil(n / 4));
  const sizes = Array.from({ length: count }, (_, i) => Math.floor(n / count) + (i < n % count ? 1 : 0));
  const order = shuffle(pids), names = shuffle(TEAM_NAMES);
  const faceSets = { 1: [['A', 'B', 'C', 'D']], 2: [['A', 'C'], ['B', 'D']], 3: [['A'], ['B'], ['C', 'D']], 4: [['A'], ['B'], ['C'], ['D']] };
  const teams = {}; let k = 0;
  sizes.forEach((size, i) => {
    const members = {};
    const sets = faceSets[Math.min(4, size)];
    for (let m = 0; m < size; m++) members[order[k++]] = sets[m] || [];
    teams['t' + i] = { name: names[i % names.length], index: i, members };
  });
  return teams;
}

function answerFor(L, p) {
  switch (L.type) {
    case 'star': return p.path.join(' → ');
    case 'globe': return String(p.a);
    case 'wires': return `Strand ${p.answer + 1} (${['top', '2nd', 'middle', '4th', 'bottom'][p.answer]})`;
    case 'merge': return 'Make Santa';
    case 'lights': return p.rule.kind === 'skip' ? `Skip ${p.rule.color.toLowerCase()}` : `Tap ${p.rule.to.toLowerCase()} for ${p.rule.color.toLowerCase()}`;
    case 'timeline': return p.items.join(', ');
    case 'drawer': return { left: 'Tip left (swipe left)', right: 'Tip right (swipe right)', away: 'Tip forward (swipe up)', toward: 'Tip back (swipe down)' }[p.dir];
    case 'photo': return p.q ? String(p.a) : 'Slide it whole';
    default: return String(p.a);
  }
}

function todoWarnings() {
  const pools = content.pools || {};
  const all = Object.values(pools).flat();
  const madeUp = all.filter((x) => x && x.madeUp).length;
  const todo = /TODO/i.test(JSON.stringify(pools));
  const out = [];
  if (madeUp) out.push(`This game still uses ${madeUp} made-up test answer${madeUp > 1 ? 's' : ''}. Fine for practice; swap in real ones before the party.`);
  if (todo) out.push('Some family answers in the content file still say TODO.');
  return out.join(' ');
}

function render() {
  clearInterval(clockTimer);
  if ((state.phase || 'lobby') === 'running') return renderRunning();
  const players = state.players || {};
  const phase = state.phase || 'lobby';
  const teams = state.teams || {};
  const finished = state.finished || {};
  const order = Object.entries(finished).sort((a, b) => a[1] - b[1]).map(([t]) => t);
  const warn = todoWarnings();
  const el = h(`<div class="screen" style="gap:20px">
    <div class="topbar"><div><div class="eyebrow">HQ · ${esc(content.family || family)}${isLocalMode() ? ' · local test mode' : ''}</div><h1>Santa's Locked Box</h1></div>
    <div class="row"><a class="btn ghost small" href="practice.html" target="_blank" style="display:inline-grid;place-items:center;text-decoration:none">Practice puzzles</a><button class="btn ghost small" id="ans">${showAnswers ? 'Hide answers' : 'Show answers'}</button></div></div>
    ${warn ? `<div class="panel" style="border-color:var(--gold);color:var(--gold);font-weight:600">${warn}</div>` : ''}
    ${order.length && teams[order[0]] ? `<div class="panel" style="border-color:var(--gold);text-align:center"><div class="eyebrow">Winner</div><h1>Team ${esc(teams[order[0]].name)} opened the box first!</h1></div>` : ''}
    <div class="hq">
      <div class="panel">
        <div class="eyebrow">Scan to join</div>
        <div id="qr"></div>
        <p style="font-size:13px;word-break:break-all" class="muted">${esc(joinUrl)}</p>
      </div>
      <div class="panel">
        <div class="eyebrow">Players · ${Object.keys(players).length}</div>
        <div class="chips" style="justify-content:flex-start">${Object.entries(players).map(([pid, p]) => `<span class="chip">${esc(p.name)}<button data-kick="${pid}" aria-label="Remove ${esc(p.name)}">×</button></span>`).join('') || '<span class="muted">Waiting for people to scan…</span>'}</div>
        <div class="row">
          <button class="btn" id="draw" ${Object.keys(players).length ? '' : 'disabled'}>${phase === 'lobby' ? 'Draw teams' : 'Redraw teams'}</button>
          ${phase === 'teams' ? '<button class="btn gold" id="start">Start the game</button>' : ''}
          ${phase !== 'lobby' ? '<button class="btn ghost" id="lobby">Back to lobby</button>' : ''}
          <button class="btn ghost" id="reset">${resetArmed ? 'Tap again to erase everything' : 'Reset game'}</button>
        </div>
        <p class="muted" style="font-size:13px">Phase: <b>${phase}</b>. Teams are 4 players; groups that don't divide evenly get teams of 3.</p>
      </div>
    </div>
    <div class="hq" id="teams"></div>
  </div>`);
  app.innerHTML = ''; app.append(el);
  if (window.qrcode) { const qr = qrcode(0, 'M'); qr.addData(joinUrl); qr.make(); el.querySelector('#qr').innerHTML = qr.createSvgTag({ cellSize: 6, margin: 0, scalable: true }); }

  const tEl = el.querySelector('#teams');
  Object.entries(teams).forEach(([tid, t]) => {
    const solved = (state.solved && state.solved[tid]) || {};
    const total = content.layout.length;
    const done = content.layout.filter((L) => solved[L.id]).length;
    const plan = teamPlan(content, state.seed || 'seed', tid, t.index ?? 0);
    const place = order.indexOf(tid) + 1;
    const fin = finished[tid];
    const elapsed = fin && state.startedAt ? Math.round((fin - state.startedAt) / 1000) : null;
    const card = h(`<div class="team">
      <h3>Team ${esc(t.name)}<span style="font-size:15px;color:var(--red-deep)">${fin ? `#${place} · ${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, '0')}` : `${done}/${total}`}</span></h3>
      <div class="bar"><span style="width:${(done / total) * 100}%"></span></div>
      <div style="font-size:14px;display:grid;gap:4px">${Object.entries(t.members).map(([pid, faces]) => `<div style="display:flex;justify-content:space-between"><span>${esc(players[pid]?.name || '?')}</span><span style="color:var(--muted-ink)">${faces.map((f) => FACES[f].short).join(' + ')}</span></div>`).join('')}</div>
      ${showAnswers ? `<div class="ans">${content.layout.map((L) => `<b style="color:${solved[L.id] ? '#1F6B44' : 'var(--ink)'}">${solved[L.id] ? '✓ ' : ''}${FACES[L.face].short}: ${LOCK_TITLES[L.type]}</b><span>${esc(answerFor(L, plan[L.id]))}</span>`).join('')}<b style="color:${fin ? '#1F6B44' : 'var(--ink)'}">${fin ? '✓ ' : ''}The Lid</b><span>${esc(plan.LID.a)} (${esc(plan.LID.q)})</span></div>` : ''}
    </div>`);
    tEl.append(card);
  });

  el.querySelector('#ans').onclick = () => { showAnswers = !showAnswers; render(); };
  el.querySelectorAll('[data-kick]').forEach((b) => (b.onclick = () => store.update({ [`players/${b.dataset.kick}`]: null })));
  const draw = el.querySelector('#draw');
  draw && (draw.onclick = () => {
    const pids = Object.keys(players);
    store.update({ phase: 'teams', seed: Math.random().toString(36).slice(2, 10), teams: drawTeams(pids), solved: null, holds: null, finished: null, startedAt: null });
  });
  const start = el.querySelector('#start');
  start && (start.onclick = () => { sfx.unlock(); sfx.chime(); store.update({ phase: 'running', startedAt: Date.now() }); });
  const lobby = el.querySelector('#lobby');
  lobby && (lobby.onclick = () => store.update({ phase: 'lobby', teams: null, solved: null, holds: null, finished: null, startedAt: null }));
  el.querySelector('#reset').onclick = () => {
    if (!resetArmed) { resetArmed = true; render(); setTimeout(() => { resetArmed = false; render(); }, 4000); return; }
    resetArmed = false;
    store.update({ phase: 'lobby', players: null, teams: null, solved: null, holds: null, finished: null, startedAt: null, seed: null });
    toast('Game erased.');
  };
}

(async () => {
  try { content = await loadContent(family); store = await connect(gameId); }
  catch (e) { app.innerHTML = `<h2>HQ couldn't load</h2><p>${esc(e.message)}</p>`; return; }
  store.subscribe((s) => { state = s || {}; listenForProgress(); render(); });
  // Browsers only allow sound after a click on the page.
  window.addEventListener('click', () => sfx.unlock(), true);
})();

// ---------- the game in progress: every team's box, big enough to read across the room ----------
const fmt = (secs) => `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
function renderRunning() {
  const teams = state.teams || {}, players = state.players || {};
  const finished = state.finished || {};
  const order = Object.entries(finished).sort((a, b) => a[1] - b[1]).map(([t]) => t);
  const total = content.layout.length;
  const n = Object.keys(teams).length;
  const cell = (ok, now) => `background:${ok ? 'var(--gold)' : now ? 'rgba(242,193,78,.25)' : 'rgba(255,248,238,.08)'};border:2px solid ${ok || now ? 'var(--gold)' : 'rgba(255,248,238,.15)'};color:${ok ? '#3A2206' : 'var(--cream)'}`;
  const el = h(`<div class="screen" style="gap:18px;max-width:none;width:100%;padding:24px 28px">
    <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap">
      <div><div class="eyebrow">HQ · ${esc(content.family || family)}</div><h1 style="font-size:clamp(28px,4vw,48px)">Santa's Locked Box</h1></div>
      <div style="text-align:right"><div class="eyebrow">Time</div><div id="clock" style="font-family:var(--display);font-size:clamp(36px,5vw,64px);font-weight:700;line-height:1;color:var(--cream)">0:00</div></div>
    </div>
    ${order.length && teams[order[0]] ? `<div class="panel" style="border:3px solid ${styleFor(teams[order[0]]).color};text-align:center;padding:18px"><div class="eyebrow">Winner</div><h1 style="font-size:clamp(28px,4vw,52px)">Team ${esc(teams[order[0]].name)} opened the box first!</h1></div>` : ''}
    <div id="soundhint" class="muted" style="display:${sfx.ready ? 'none' : 'block'};text-align:center;font-size:15px">Click anywhere on this screen to turn on team sounds.</div>
    <div id="grid" style="display:grid;gap:18px;grid-template-columns:repeat(${n === 4 ? 2 : Math.min(3, Math.max(1, n))}, minmax(0,1fr))"></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;opacity:.8">
      <button class="btn ghost small" id="ans">${showAnswers ? 'Hide answers' : 'Show answers'}</button>
      <button class="btn ghost small" id="lobby">Back to lobby</button>
      <button class="btn ghost small" id="reset">${resetArmed ? 'Tap again to erase everything' : 'Reset game'}</button>
    </div>
  </div>`);
  app.innerHTML = ''; app.append(el);
  const grid = el.querySelector('#grid');
  Object.entries(teams).sort((a, b) => (a[1].index ?? 0) - (b[1].index ?? 0)).forEach(([tid, t]) => {
    const st = styleFor(t);
    const solved = (state.solved && state.solved[tid]) || {};
    const done = content.layout.filter((L) => solved[L.id]).length;
    const fin = finished[tid];
    const place = order.indexOf(tid) + 1;
    const open = (L) => !solved[L.id] && [].concat(L.after || []).every((a) => solved[a]);
    const plan = showAnswers ? teamPlan(content, state.seed || 'seed', tid, t.index ?? 0) : null;
    const rows = ['A', 'B', 'C', 'D'].map((f) => {
      const ls = content.layout.filter((L) => L.face === f);
      const who = Object.entries(t.members).filter(([, fs]) => fs.includes(f)).map(([pid]) => players[pid]?.name || '?').join(', ');
      return `<div style="display:grid;grid-template-columns:minmax(0,1.2fr) repeat(${ls.length},minmax(0,1fr));gap:6px;align-items:center">
        <div style="min-width:0"><b style="font-size:15px">${FACES[f].short}</b><div style="font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(who)}</div></div>
        ${ls.map((L) => `<div title="${esc(LOCK_TITLES[L.type])}" data-lock="${esc(LOCK_TITLES[L.type])}"${plan ? ` data-ans="${esc(answerFor(L, plan[L.id]))}"` : ""} style="border-radius:8px;padding:6px 4px;text-align:center;font-size:12px;font-weight:700;${cell(solved[L.id], open(L))}">${solved[L.id] ? '✓ ' : ''}${LOCK_TITLES[L.type]}${plan ? `<div style="font-weight:600;font-size:11px;margin-top:2px">${esc(answerFor(L, plan[L.id]))}</div>` : ''}</div>`).join('')}
      </div>`;
    }).join('');
    const lidOpen = content.layout.every((L) => solved[L.id]);
    const card = h(`<div class="panel" style="border:3px solid ${st.color};gap:12px;padding:18px;${fin ? `box-shadow:0 0 30px ${st.color}66` : ''}">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px">
        <h2 style="color:${st.color};font-size:clamp(22px,2.4vw,32px)">Team ${esc(t.name)}</h2>
        <div style="font-family:var(--display);font-weight:700;font-size:clamp(24px,2.6vw,36px)">${fin ? `${['', '1st', '2nd', '3rd', '4th', '5th', '6th'][place] || place + 'th'}` : `${done}/${total}`}</div>
      </div>
      <div style="height:12px;border-radius:6px;background:rgba(255,248,238,.12);overflow:hidden"><div style="height:100%;width:${fin ? 100 : (done / (total + 1)) * 100}%;background:${st.color};transition:width .6s ease"></div></div>
      <div style="display:grid;gap:8px">${rows}</div>
      <div data-lock="The Lid"${plan ? ` data-ans="${esc(plan.LID.a)}"` : ""} style="border-radius:10px;padding:8px;text-align:center;font-weight:800;${cell(fin, lidOpen && !fin)}">${fin ? `✓ Lid open · ${fmt(Math.round((fin - state.startedAt) / 1000))}` : lidOpen ? 'Working on the Lid…' : 'The Lid'}${plan ? ` · ${esc(plan.LID.a)}` : ''}</div>
    </div>`);
    grid.append(card);
  });
  const clock = el.querySelector('#clock');
  const tick = () => {
    const end = order.length === n && n ? Math.max(...Object.values(finished)) : Date.now();
    clock.textContent = fmt(Math.max(0, Math.round((end - (state.startedAt || Date.now())) / 1000)));
    const hint = el.querySelector('#soundhint'); if (hint && sfx.ready) hint.style.display = 'none';
  };
  tick(); clockTimer = setInterval(tick, 1000);
  el.querySelector('#ans').onclick = () => { showAnswers = !showAnswers; render(); };
  el.querySelector('#lobby').onclick = () => store.update({ phase: 'lobby', teams: null, solved: null, holds: null, finished: null, startedAt: null });
  el.querySelector('#reset').onclick = () => {
    if (!resetArmed) { resetArmed = true; render(); setTimeout(() => { resetArmed = false; render(); }, 4000); return; }
    resetArmed = false;
    store.update({ phase: 'lobby', players: null, teams: null, solved: null, holds: null, finished: null, startedAt: null, seed: null });
    toast('Game erased.');
  };
}
