import { connect, isLocalMode } from './net.js';
import { loadContent, teamPlan, FACES, LOCK_TITLES, TEAM_NAMES } from './content.js';
import { h, esc, toast } from './ui.js';

const qs = new URLSearchParams(location.search);
const gameId = qs.get('game') || 'christmas';
const family = qs.get('family') || 'demo';
const app = document.getElementById('app');
let store, content, state = {}, showAnswers = false, resetArmed = false;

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
  start && (start.onclick = () => store.update({ phase: 'running', startedAt: Date.now() }));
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
  store.subscribe((s) => { state = s || {}; render(); });
})();
