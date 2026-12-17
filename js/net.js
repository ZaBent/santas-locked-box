// Shared game state. Firebase Realtime Database when configured, otherwise a
// same-browser test mode (localStorage + BroadcastChannel) for playtesting in tabs.
import { FIREBASE_CONFIG } from './config.js';

const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';

export function isLocalMode() {
  const p = new URLSearchParams(location.search);
  return p.get('local') === '1' || !FIREBASE_CONFIG.apiKey;
}

function applyUpdates(obj, updates) {
  for (const [path, val] of Object.entries(updates)) {
    const parts = path.split('/').filter(Boolean);
    let o = obj;
    for (let i = 0; i < parts.length - 1; i++) {
      if (typeof o[parts[i]] !== 'object' || o[parts[i]] === null) o[parts[i]] = {};
      o = o[parts[i]];
    }
    const last = parts[parts.length - 1];
    if (val === null || val === undefined) delete o[last];
    else o[last] = val;
  }
  return obj;
}

async function connectLocal(gameId) {
  const key = 'slb-game:' + gameId;
  const chan = new BroadcastChannel(key);
  const subs = new Set();
  const read = () => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
  const emit = () => { const s = read(); subs.forEach((cb) => cb(s)); };
  chan.onmessage = emit;
  window.addEventListener('storage', (e) => { if (e.key === key) emit(); });
  const myHolds = new Set();
  window.addEventListener('pagehide', () => {
    if (myHolds.size) { const u = {}; myHolds.forEach((p) => (u[p] = null)); write(u); }
  });
  function write(updates) {
    const s = applyUpdates(read(), updates);
    localStorage.setItem(key, JSON.stringify(s));
    chan.postMessage('x');
    emit();
  }
  return {
    mode: 'local',
    subscribe(cb) { subs.add(cb); cb(read()); return () => subs.delete(cb); },
    async update(updates) { write(updates); },
    async setEphemeral(path, val) {
      if (val === null) myHolds.delete(path); else myHolds.add(path);
      write({ [path]: val });
    },
    async online() { return true; }
  };
}

async function connectFirebase(gameId) {
  const { initializeApp } = await import(FB + 'firebase-app.js');
  const db = await import(FB + 'firebase-database.js');
  const app = initializeApp(FIREBASE_CONFIG);
  const database = db.getDatabase(app);
  const root = db.ref(database, 'games/' + gameId);
  let connected = true;
  db.onValue(db.ref(database, '.info/connected'), (s) => { connected = !!s.val(); document.documentElement.dataset.offline = connected ? '' : '1'; });
  return {
    mode: 'firebase',
    subscribe(cb) { return db.onValue(root, (snap) => cb(snap.val() || {})); },
    async update(updates) { await db.update(root, updates); },
    async setEphemeral(path, val) {
      const r = db.ref(database, 'games/' + gameId + '/' + path);
      if (val === null) { await db.onDisconnect(r).cancel(); await db.remove(r); }
      else { await db.onDisconnect(r).remove(); await db.set(r, val); }
    },
    async online() { return connected; }
  };
}

export async function connect(gameId) {
  return isLocalMode() ? connectLocal(gameId) : connectFirebase(gameId);
}
