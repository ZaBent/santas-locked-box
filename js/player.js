import { connect, isLocalMode } from './net.js';
import { loadContent, teamPlan, FACES, LOCK_TITLES, manualPage } from './content.js';
import { sfx, haptic, motion } from './fx.js';
import { LOCKS } from './locks/index.js';
import { h, toast, esc } from './ui.js';
import { defaultPhotoSvg, boxSvg } from './art.js';

const qs = new URLSearchParams(location.search);
const gameId = qs.get('game') || 'christmas';
const family = qs.get('family') || 'demo';
const idStore = isLocalMode() ? sessionStorage : localStorage;
const ID_KEY = `slb-me:${gameId}`;
const app = document.getElementById('app');

let store, content, state = {}, me = null;
let viewKey = '', tab = null, mounted = null, ack = new Set(JSON.parse(idStore.getItem(ID_KEY + ':ack') || '[]'));
let holdTimer = null;

function saveAck() { idStore.setItem(ID_KEY + ':ack', JSON.stringify([...ack])); }
function loadMe() { try { return JSON.parse(idStore.getItem(ID_KEY)); } catch { return null; } }

async function boot() {
  try {
    content = await loadContent(family);
    store = await connect(gameId);
  } catch (e) {
    app.innerHTML = `<div class="screen center" style="justify-content:center"><h2>Couldn't load the game</h2><p class="muted">${esc(e.message)}</p></div>`;
    return;
  }
  document.title = content.title || "Santa's Locked Box";
  me = loadMe();
  store.subscribe((s) => { state = s || {}; render(); });
  // iPhones forget motion permission on reload; ask again (no prompt shows) on the first tap.
  if (localStorage.getItem('slb-motion') === '1' && motion.needsPermission) {
    const again = () => { motion.request(); window.removeEventListener('pointerdown', again, true); };
    window.addEventListener('pointerdown', again, true);
  }
}

// ---------- derived state ----------
function myTeam() {
  if (!me || !state.teams) return null;
  for (const [tid, t] of Object.entries(state.teams)) if (t.members && t.members[me.pid]) return { tid, ...t, index: t.index ?? 0 };
  return null;
}
function lockState(team, L) {
  const solved = state.solved && state.solved[team.tid] || {};
  if (solved[L.id]) return 'solved';
  const after = [].concat(L.after || []);
  if (after.some((a) => !solved[a])) return 'locked';
  return 'active';
}
function memberName(team, face) {
  for (const [pid, faces] of Object.entries(team.members)) if (faces.includes(face)) return state.players?.[pid]?.name || '?';
  return '?';
}
const planCache = {};
function plan(team) {
  const k = `${state.seed}:${team.tid}`;
  return planCache[k] || (planCache[k] = teamPlan(content, state.seed || 'seed', team.tid, team.index));
}

// ---------- rendering ----------
let lastKind = '';
function setView(key, build) {
  if (key === viewKey) return false;
  const kind = key.split(/[:|]/)[0] + (key.split('|')[2] || '');
  const same = kind === lastKind;
  lastKind = kind;
  viewKey = key;
  document.documentElement.classList.toggle('noanim', same);
  if (mounted) { mounted.destroy && mounted.destroy(); mounted = null; }
  app.innerHTML = '';
  build();
  return true;
}

function render() {
  const player = me && state.players && state.players[me.pid];
  const phase = state.phase || 'lobby';
  if (!player) {
    if (phase === 'running') return setView('late', () => app.append(h(`<div class="screen center" style="justify-content:center"><div class="eyebrow">${esc(content.family || '')}</div><h1>The game has started</h1><p class="muted">Ask HQ to add you for the next round.</p></div>`)));
    return setView('join', renderJoin);
  }
  if (phase === 'lobby') return setView('lobby:' + Object.keys(state.players).length, renderLobby);
  const team = myTeam();
  if (!team) return setView('noteam:' + phase, () => app.append(h(`<div class="screen center" style="justify-content:center"><h1>You're in the lobby</h1><p class="muted">HQ will add you to a team next round.</p></div>`)));
  if (phase === 'teams') return setView('teams:' + team.tid + ':' + JSON.stringify(team.members), () => renderTeam(team));
  if (state.finished && state.finished[team.tid]) return setView('final:' + team.tid, () => renderFinale(team));
  renderGame(team);
}

function renderJoin() {
  const el = h(`<div class="screen">
    <div class="center" style="display:flex;flex-direction:column;gap:10px;margin-top:24px">
      ${giftSvg()}
      <div class="eyebrow">${esc(content.family || '')} · Christmas ${new Date().getFullYear()}</div>
      <h1 style="font-size:40px">Santa's<br>Locked Box</h1>
    </div>
    <form class="card" id="joinform">
      <label for="name" style="font-family:var(--display);font-size:21px;font-weight:700">What should Santa call you?</label>
      <input class="field" id="name" maxlength="18" autocomplete="off" placeholder="Your name" required>
      <button class="btn" type="submit">Join the game</button>
      <p class="muted center" style="font-size:13px;text-align:center">Teams are drawn at random when HQ starts.</p>
    </form>
  </div>`);
  app.append(el);
  el.querySelector('#joinform').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = el.querySelector('#name').value.trim();
    if (!name) return;
    sfx.unlock();
    const existing = Object.entries(state.players || {}).find(([, p]) => p.name.toLowerCase() === name.toLowerCase());
    const pid = existing ? existing[0] : 'p' + Math.random().toString(36).slice(2, 9);
    me = { pid, name };
    idStore.setItem(ID_KEY, JSON.stringify(me));
    if (!existing) await store.update({ [`players/${pid}`]: { name, joined: Date.now() } });
    viewKey = ''; render();
  });
}

function renderLobby() {
  const names = Object.values(state.players || {}).map((p) => p.name);
  app.append(h(`<div class="screen center" style="justify-content:center">
    ${giftSvg()}
    <div class="eyebrow">You're in, ${esc(me.name)}</div>
    <h1>Waiting for HQ to draw teams</h1>
    <div class="eyebrow" style="margin-top:20px">In the lobby · ${names.length}</div>
    <div class="chips">${names.map((n) => `<span class="chip">${esc(n)}</span>`).join('')}</div>
  </div>`));
}

function renderTeam(team) {
  const rows = Object.entries(team.members).map(([pid, faces]) => {
    const n = state.players?.[pid]?.name || '?';
    return `<div style="display:flex;justify-content:space-between;align-items:center;min-height:48px;border-bottom:1px solid #EEDFCB;gap:12px">
      <span style="font-size:16px;${pid === me.pid ? 'font-weight:700' : ''}">${esc(n)}${pid === me.pid ? ' (you)' : ''}</span>
      <span style="font-size:14px;font-weight:600;color:${pid === me.pid ? 'var(--red-deep)' : 'var(--muted-ink)'};text-align:right">${faces.map((f) => FACES[f].name).join(' + ')}</span></div>`;
  }).join('');
  const mine = team.members[me.pid].map((f) => FACES[f].name).join(' + ');
  const el = h(`<div class="screen" style="background:transparent">
    <div class="center" style="display:flex;flex-direction:column;gap:8px;margin-top:20px">
      <div class="eyebrow">The draw is in</div>
      <h1 style="font-size:40px">Team ${esc(team.name)}</h1>
      <p>You hold <b style="color:var(--gold)">${mine}</b></p>
    </div>
    <div style="display:flex;flex-direction:column;align-items:center;gap:6px">${boxSvg(team.members[me.pid], { width: 190 })}
      <p class="muted" style="font-size:14px;text-align:center">Your part of the box is in gold.</p></div>
    <div class="card" style="gap:0;padding:10px 20px">${rows}</div>
    <p class="center muted" style="text-align:center">Find your teammates and huddle up.</p>
    <div style="margin-top:auto;display:flex;flex-direction:column;gap:10px">
      <button class="btn gold" id="cal">${motion.enabled ? 'Box calibrated ✓' : 'Calibrate my piece of the box'}</button>
      <p class="center muted" style="text-align:center;font-size:14px">HQ starts everyone at once.</p>
    </div>
  </div>`);
  app.append(el);
  el.querySelector('#cal').addEventListener('click', async (e) => {
    sfx.unlock(); sfx.chime(); haptic(30);
    const btn = e.currentTarget;
    const ok = await motion.request();
    btn.textContent = ok ? 'Box calibrated ✓' : 'Motion was blocked. Finger controls will still work.';
  });
}

// ---------- the game ----------
let panes = {}; // tab -> { el, key, mounted }
function destroyPanes() { Object.values(panes).forEach((x) => x.mounted && x.mounted.destroy && x.mounted.destroy()); panes = {}; }

function currentLockFor(team, f) {
  const fl = content.layout.filter((L) => L.face === f);
  const unacked = fl.find((L) => lockState(team, L) === 'solved' && !ack.has(team.tid + L.id));
  return unacked || fl.find((L) => lockState(team, L) === 'active') || fl.find((L) => lockState(team, L) === 'locked') || null;
}

function showTab() {
  Object.entries(panes).forEach(([t, x]) => (x.el.style.display = t === tab ? 'flex' : 'none'));
  app.querySelectorAll('.tab').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
  const mt = app.querySelector('.tab[data-tab="manual"] .dot');
  if (mt && tab === 'manual') mt.remove();
}

function renderGame(team) {
  const p = plan(team);
  const myFaces = team.members[me.pid];
  const layout = content.layout;
  const pieceLocks = layout.filter((L) => L.piece !== undefined);
  const allPieces = pieceLocks.every((L) => lockState(team, L) === 'solved');
  const helpLocks = layout.filter((L) => L.helpers.some((f) => myFaces.includes(f)));
  const tabs = [...myFaces.map((f) => 'face:' + f), ...(helpLocks.length ? ['manual'] : [])];
  if (allPieces) return setView('core:' + team.tid, () => renderCore(team));
  if (!tab || !tabs.includes(tab)) tab = tabs[0];
  const helpActive = helpLocks.some((L) => !myFaces.includes(L.face) && lockState(team, L) === 'active');

  const rebuilt = setView(['game', team.tid, tabs.join(',')].join('|'), () => {
    destroyPanes();
    const el = h(`<div class="screen">
      <div class="offline-banner">Reconnecting… keep playing, it will catch up.</div>
      <div class="topbar">
        <div style="display:flex;flex-direction:column;gap:2px"><div class="eyebrow">Team ${esc(team.name)}</div>
        <div style="font-size:14px;color:var(--muted)">${esc(me.name)} · ${myFaces.map((f) => FACES[f].name).join(' + ')}</div></div>
        <button class="icon-btn" id="mute" aria-label="Sound on or off">${sfx.muted ? muteSvg(true) : muteSvg(false)}</button>
      </div>
      <div id="body" style="display:flex;flex-direction:column;gap:16px;flex:1"></div>
      ${tabs.length > 1 ? `<div class="tabs">${tabs.map((t) => `<button class="tab" data-tab="${t}">${t === 'manual' ? 'Manual' : FACES[t.slice(5)].name}</button>`).join('')}</div>` : ''}
    </div>`);
    app.append(el);
    el.querySelector('#mute').onclick = (e) => { sfx.toggle(); e.currentTarget.innerHTML = muteSvg(sfx.muted); };
    el.querySelectorAll('.tab').forEach((b) => (b.onclick = () => { if (tab === b.dataset.tab) return; tab = b.dataset.tab; sfx.tick(); haptic(8); showTab(); window.scrollTo(0, 0); }));
    const body = el.querySelector('#body');
    tabs.forEach((t) => { const pe = h('<div class="pane" style="display:none;flex-direction:column;gap:16px;flex:1"></div>'); body.append(pe); panes[t] = { el: pe, key: null, mounted: null }; });
    mounted = { destroy: destroyPanes, testSolve: () => panes[tab] && panes[tab].mounted && panes[tab].mounted.testSolve && panes[tab].mounted.testSolve() };
  });

  // Rebuild only the panes whose content actually changed.
  tabs.forEach((t) => {
    const pane = panes[t];
    let key;
    if (t === 'manual') key = helpLocks.map((L) => lockState(team, L)[0]).join('');
    else {
      const f = t.slice(5), cur = currentLockFor(team, f);
      key = (cur ? cur.id + ':' + lockState(team, cur) : 'none') + '|' + layout.filter((L) => L.face === f).map((L) => lockState(team, L)[0]).join('');
    }
    if (pane.key === key) return;
    pane.key = key;
    if (pane.mounted && pane.mounted.destroy) pane.mounted.destroy();
    pane.mounted = null; pane.el.innerHTML = '';
    if (t === 'manual') renderManual(pane.el, team, p, helpLocks, myFaces);
    else pane.mounted = renderFace(pane.el, team, p, t.slice(5), currentLockFor(team, t.slice(5)));
  });
  showTab();
  const mt = app.querySelector('.tab[data-tab="manual"]');
  if (mt) {
    const want = helpActive && tab !== 'manual';
    const dot = mt.querySelector('.dot');
    if (want && !dot) { mt.append(h('<span class="dot"></span>')); if (!rebuilt) { sfx.tick(); haptic(15); } }
    if (!want && dot) dot.remove();
  }
}

function renderFace(body, team, p, face, L) {
  const fl = content.layout.filter((x) => x.face === face);
  body.append(h(`<div class="progress">${fl.map((x) => `<span class="${lockState(team, x) === 'solved' ? 'done' : x === L ? 'now' : ''}"></span>`).join('')}</div>`));
  if (!L) {
    body.append(h(`<div class="solved">${boxSvg([face], { width: 140 })}<h2>${FACES[face].name} is fully open</h2><p class="muted">Help your teammates with your manual. When every piece of the code is found, the core opens.</p></div>`));
    return;
  }
  const st = lockState(team, L);
  const lp = p[L.id];
  const head = h(`<div class="lockhead" style="align-items:center"><div style="display:flex;flex-direction:column;gap:2px"><div class="eyebrow">${FACES[face].name} · ${L.stage}</div><h2>${LOCK_TITLES[L.type]}</h2></div><div aria-hidden="true" style="flex-shrink:0;width:54px">${boxSvg([face], { labels: false, width: 54 })}</div></div>`);
  body.append(head);
  if (st === 'solved') {
    const el = h(`<div class="solved">
      <div style="font-size:15px;color:var(--gold);font-weight:700">Click. Something opened inside the box.</div>
      ${lp.piece ? `<div class="card center" style="align-items:center"><div class="muted" style="font-size:13px;font-weight:700;letter-spacing:.1em;text-transform:uppercase">Piece of the lockbox code</div><div style="font-family:var(--display);font-size:56px;font-weight:700;line-height:1">${esc(lp.piece)}</div></div>` : ''}
      <div class="tag"><small>Gift tag</small><b>${lp.tag}</b><span style="font-size:13px;color:var(--muted-ink)">Backup code if a teammate's phone gets stuck.</span></div>
      <button class="btn gold" id="next" style="width:100%">Continue</button>
    </div>`);
    body.append(el);
    // Ignore taps for a moment so the finger that solved the lock doesn't also hit Continue.
    const next = el.querySelector('#next');
    next.disabled = true; setTimeout(() => (next.disabled = false), 700);
    next.onclick = () => { ack.add(team.tid + L.id); saveAck(); sfx.tick(); render(); };
    return;
  }
  if (st === 'locked') {
    const solvedNow = (state.solved && state.solved[team.tid]) || {};
    const prevId = [].concat(L.after).find((a) => !solvedNow[a]);
    const prev = content.layout.find((x) => x.id === prevId);
    const el = h(`<div class="panel center" style="align-items:center;text-align:center">
      <h2>Still locked</h2><p class="muted">${prev.type === 'drawer'
        ? `This lock needs the brass key from ${FACES[prev.face].name}'s secret drawer. Ask ${esc(memberName(team, prev.face))} to find it.`
        : `Opens when ${FACES[prev.face].name} solves ${LOCK_TITLES[prev.type]} (${esc(memberName(team, prev.face))}).`}</p>
      <form id="tagf" style="display:flex;gap:8px;width:100%"><input class="field" style="border-color:var(--gold);font-size:16px" placeholder="Have their gift tag?" id="tagin"><button class="btn gold small" style="height:56px">Open</button></form></div>`);
    body.append(el);
    el.querySelector('#tagf').onsubmit = (e) => {
      e.preventDefault();
      if (el.querySelector('#tagin').value.trim().toUpperCase() === p[prev.id].tag) solveLock(team, prev, true);
      else { toast('That tag doesn\'t fit.'); sfx.buzz(); }
    };
    return;
  }
  const stage = h(`<div class="stage"></div>`);
  body.append(stage);
  const impl = LOCKS[L.type];
  window.__slb.mounts = (window.__slb.mounts || 0) + 1;
  let frozen = false;
  const saveKey = `slb-lock:${gameId}:${state.seed}:${team.tid}:${L.id}`;
  return impl.mount(stage, {
    p: lp, L, content,
    saved: () => { try { return JSON.parse(localStorage.getItem(saveKey)); } catch { return null; } },
    save: (v) => { try { localStorage.setItem(saveKey, JSON.stringify(v)); } catch {} },
    solve: () => solveLock(team, L),
    fail: (msg, secs = 5) => {
      if (frozen) return;
      frozen = true; sfx.buzz(); haptic([60, 40, 60]);
      stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake');
      if (!secs) { toast(msg); frozen = false; return; }
      const ov = h(`<div class="freeze"><div>${esc(msg)}<div style="font-size:15px;font-weight:500;margin-top:8px" class="cd">${secs}</div></div></div>`);
      stage.append(ov);
      let n = secs;
      const t = setInterval(() => { n--; ov.querySelector('.cd').textContent = n; if (n <= 0) { clearInterval(t); ov.remove(); frozen = false; } }, 1000);
    }
  });
}

async function solveLock(team, L, viaTag) {
  const path = `solved/${team.tid}/${L.id}`;
  if (state.solved?.[team.tid]?.[L.id]) return;
  sfx.chime(); haptic([20, 30, 60]);
  await store.update({ [path]: { by: me.pid, at: Date.now(), tag: !!viaTag } });
}

function renderManual(body, team, p, helpLocks, myFaces) {
  body.append(h(`<div style="display:flex;flex-direction:column;gap:4px"><div class="eyebrow">Santa's Manual</div><p class="muted" style="font-size:14px">Your teammates need these pages. Don't show the screen — read it out.</p></div>`));
  helpLocks.forEach((L) => {
    const st = lockState(team, L);
    const pg = manualPage(L, p[L.id], content);
    if (!pg) return;
    const who = memberName(team, L.face);
    const status = st === 'solved' ? '✓ Solved' : st === 'active' ? 'They need this now' : 'Not open yet';
    const el = h(`<div class="manual" style="${st === 'solved' ? 'opacity:.55' : ''}">
      <h3>${pg.title}<small>${status}</small></h3>
      <div style="display:flex;align-items:center;gap:10px"><div aria-hidden="true" style="width:40px;flex-shrink:0">${boxSvg([L.face], { labels: false, width: 40 })}</div><p style="font-size:13px;color:var(--muted-ink);font-weight:600">For ${FACES[L.face].name} · ${esc(who)}</p></div>
      ${pg.lines.map((x) => `<p>${esc(x)}</p>`).join('')}
      ${pg.image ? `<img src="${esc(pg.image)}" alt="The finished photo" onerror="this.outerHTML='<div style=&quot;aspect-ratio:1;border-radius:6px;overflow:hidden&quot;>'+window.__slbDefaultPhoto+'</div>'">` : (L.type === 'photo' ? `<div style="aspect-ratio:1;border-radius:6px;overflow:hidden">${defaultPhotoSvg()}</div>` : '')}
    </div>`);
    body.append(el);
  });
}

// ---------- core ----------
function renderCore(team) {
  const memberIds = Object.keys(team.members);
  const el = h(`<div class="screen center" style="align-items:center">
    <div class="eyebrow">Team ${esc(team.name)} · The core</div>
    <h1>All hands on the box</h1>
    <p class="muted">Everyone press and hold your key at the same time.</p>
    <button class="stage" id="key" aria-label="Press and hold your key" style="width:230px;height:230px;border-radius:50%;border:6px solid var(--gold);background:radial-gradient(circle at 40% 35%, #E03A44, #7A1621 70%);box-shadow:0 0 0 10px rgba(242,193,78,.15),0 20px 40px rgba(0,0,0,.45);display:grid;place-items:center;position:relative">
      <svg width="72" height="112" viewBox="0 0 70 110" aria-hidden="true"><circle cx="35" cy="34" r="24" fill="#F2C14E"/><circle cx="35" cy="34" r="10" fill="#7A1621"/><rect x="29" y="56" width="12" height="46" rx="3" fill="#F2C14E"/><rect x="41" y="80" width="12" height="7" fill="#F2C14E"/><rect x="41" y="92" width="8" height="7" fill="#F2C14E"/></svg>
      <svg viewBox="0 0 240 240" style="position:absolute;inset:-11px;width:252px;height:252px;transform:rotate(-90deg)" aria-hidden="true"><circle id="ring" cx="120" cy="120" r="114" fill="none" stroke="#FFF8EE" stroke-width="6" stroke-dasharray="716" stroke-dashoffset="716" stroke-linecap="round"/></svg>
    </button>
    <div id="who" class="chips"></div>
  </div>`);
  app.append(el);
  const key = el.querySelector('#key'), ring = el.querySelector('#ring'), who = el.querySelector('#who');
  const path = `holds/${team.tid}/${me.pid}`;
  let holding = false;
  const down = (e) => { e.preventDefault(); if (holding) return; holding = true; try { key.setPointerCapture(e.pointerId); } catch {} sfx.click(); haptic(20); store.setEphemeral(path, true); };
  const up = () => { if (!holding) return; holding = false; store.setEphemeral(path, null); };
  key.addEventListener('pointerdown', down);
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => key.addEventListener(ev, up));
  key.addEventListener('contextmenu', (e) => e.preventDefault());
  let start = 0, raf = 0;
  const update = (s) => {
    const holds = (s.holds && s.holds[team.tid]) || {};
    who.innerHTML = memberIds.map((pid) => `<span class="chip" style="${holds[pid] ? 'background:var(--gold);color:var(--ink);font-weight:700' : ''}">${esc(s.players?.[pid]?.name || '?')}</span>`).join('');
    const all = memberIds.every((pid) => holds[pid]);
    if (all && !start) {
      start = performance.now();
      const loop = () => {
        const t = Math.min(1, (performance.now() - start) / 2000);
        ring.setAttribute('stroke-dashoffset', String(716 * (1 - t)));
        if (t >= 1) { if (!(s.finished && s.finished[team.tid])) store.update({ [`finished/${team.tid}`]: Date.now() }); return; }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    } else if (!all && start) { start = 0; cancelAnimationFrame(raf); ring.setAttribute('stroke-dashoffset', '716'); }
  };
  const unsub = store.subscribe(update);
  mounted = { destroy() { unsub(); cancelAnimationFrame(raf); up(); } };
}

function renderFinale(team) {
  const order = Object.entries(state.finished || {}).sort((a, b) => a[1] - b[1]).map(([t]) => t);
  const place = order.indexOf(team.tid) + 1;
  const ord = ['', '1st', '2nd', '3rd', '4th', '5th', '6th'][place] || place + 'th';
  sfx.chime(); haptic([40, 40, 120]);
  app.append(h(`<div class="screen center" style="align-items:center;justify-content:center;text-align:center">
    ${giftSvg(true)}
    <div class="eyebrow">Team ${esc(team.name)} · finished ${ord}</div>
    <h1 style="font-size:40px">The box is open!</h1>
    <div class="card" style="align-items:center;width:100%">
      <div class="muted" style="font-size:13px;font-weight:700;letter-spacing:.12em;text-transform:uppercase">Lockbox code</div>
      <div style="font-family:var(--display);font-size:64px;font-weight:700;letter-spacing:.12em;line-height:1">${esc(content.lockboxCode || '')}</div>
    </div>
    <p style="font-size:17px">${esc(content.finalMessage || 'Run to the box!')}</p>
  </div>`));
}

// ---------- art ----------
function giftSvg(open) {
  return `<svg width="76" height="76" viewBox="0 0 64 64" aria-hidden="true" style="align-self:center"><rect x="10" y="24" width="44" height="32" rx="4" fill="#C8242F"/><rect x="28" y="24" width="8" height="32" fill="#F2C14E"/><g ${open ? 'transform="rotate(-14 8 18) translate(-2 -6)"' : ''}><rect x="6" y="16" width="52" height="10" rx="3" fill="#E03A44"/><rect x="28" y="16" width="8" height="10" fill="#F2C14E"/><path d="M32 16 C22 2 12 10 22 16 M32 16 C42 2 52 10 42 16" fill="none" stroke="#F2C14E" stroke-width="4" stroke-linecap="round"/></g></svg>`;
}
function muteSvg(m) {
  return m ? '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M23 9l-6 6M17 9l6 6"/></svg>'
    : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>';
}
// Test hook: solve whatever lock is on screen.
window.__slbDefaultPhoto = defaultPhotoSvg();
window.__slb = { testSolve: () => mounted && mounted.testSolve && mounted.testSolve(), state: () => state, me: () => me };

boot();
