// Sound, vibration and phone-motion helpers.
let ctx = null;
let muted = localStorage.getItem('slb-muted') === '1';

function audio() {
  if (muted) return null;
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = 'sine', vol = 0.12) {
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq;
  const t = a.currentTime + start;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
}

export const sfx = {
  get muted() { return muted; },
  toggle() { muted = !muted; localStorage.setItem('slb-muted', muted ? '1' : '0'); return muted; },
  unlock() { audio(); },
  tick() { tone(1400, 0, 0.05, 'triangle', 0.05); },
  click() { tone(660, 0, 0.08, 'triangle', 0.08); },
  chime() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.09, 0.6, 'sine', 0.1)); },
  buzz() { tone(140, 0, 0.25, 'sawtooth', 0.06); },
  bell(f) { tone(f, 0, 0.9, 'sine', 0.12); tone(f * 2, 0, 0.4, 'sine', 0.03); },
  // A short tune: notes = [[freq, startSeconds, lengthSeconds], ...]
  tune(notes, type = 'sine', vol = 0.12) { notes.forEach(([f, st, d]) => tone(f, st, d, type, vol)); },
  get ready() { return !!ctx && ctx.state === 'running'; }
};

export function haptic(p = 15) { try { navigator.vibrate && navigator.vibrate(p); } catch {} }

// ---- motion ----
// iPhones only send tilt/shake after the player taps a button that asks for permission, and they
// forget it when the page reloads, so every motion lock offers a "turn on" button as well.
const tiltSubs = new Set(), shakeSubs = new Set(), liveSubs = new Set();
let motionOn = false, live = false, lastShake = 0;
// Tilt is measured from how the player is holding the phone when a tilt puzzle opens (calibrate()).
let base = { g: 0, b: 20 }, lastRaw = null, wantCal = false;
const needsPermission = () => typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function';
export const motion = {
  get enabled() { return motionOn; },
  get live() { return live; },            // true once the phone has actually sent motion
  get needsPermission() { return needsPermission(); },
  async request() {
    try {
      // Ask for both in the same tap: iPhones refuse a second request after an await.
      const asks = [];
      if (needsPermission()) asks.push(DeviceOrientationEvent.requestPermission());
      if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') asks.push(DeviceMotionEvent.requestPermission());
      const res = await Promise.all(asks);
      if (res.some((r) => r !== 'granted')) return false;
    } catch { return false; }
    start();
    try { localStorage.setItem('slb-motion', '1'); } catch {}
    return true;
  },
  start,
  calibrate() { if (lastRaw) base = { ...lastRaw }; else wantCal = true; },
  onTilt(cb) { tiltSubs.add(cb); return () => tiltSubs.delete(cb); },
  onShake(cb) { shakeSubs.add(cb); return () => shakeSubs.delete(cb); },
  onLive(cb) { if (live) { cb(); return () => {}; } liveSubs.add(cb); return () => liveSubs.delete(cb); }
};
function markLive() { if (live) return; live = true; liveSubs.forEach((cb) => cb()); liveSubs.clear(); }
function start() {
  if (motionOn) return;
  motionOn = true;
  window.addEventListener('deviceorientation', (e) => {
    if (e.gamma == null) return;
    markLive();
    lastRaw = { g: e.gamma, b: e.beta };
    if (wantCal) { base = { ...lastRaw }; wantCal = false; }
    tiltSubs.forEach((cb) => cb({ x: (e.gamma - base.g) / 45, y: (e.beta - base.b) / 45 }));
  });
  window.addEventListener('devicemotion', (e) => {
    const a = e.acceleration && e.acceleration.x != null ? e.acceleration : null;
    let m;
    if (a) m = Math.hypot(a.x, a.y, a.z);
    else if (e.accelerationIncludingGravity) { const g = e.accelerationIncludingGravity; m = Math.abs(Math.hypot(g.x, g.y, g.z) - 9.8); }
    if (m == null || isNaN(m)) return;
    markLive();
    if (m > 11 && Date.now() - lastShake > 120) { lastShake = Date.now(); shakeSubs.forEach((cb) => cb(m)); }
  });
}
// Android and desktop need no permission: listen right away.
if (!needsPermission()) start();

// A button any motion lock can show: "Turn on tilt & shake". Hides itself once motion arrives.
export function motionButton(onReady) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn ghost small';
  b.style.width = '100%';
  b.className = 'btn gold small';
  b.textContent = 'Tap to turn on tilt & shake';
  const hide = () => { b.style.display = 'none'; onReady && onReady(); };
  b.onclick = async () => {
    const ok = await motion.request();
    if (!ok) { b.className = 'btn ghost small'; b.textContent = "Tilt is blocked on this phone, so drag with your finger instead. (iPhone: close this tab, reopen the link, and tap Allow.)"; return; }
    b.textContent = 'Turned on. Give it a tilt…';
    setTimeout(() => { if (!motion.live) b.textContent = 'No motion yet. Use your finger instead.'; }, 2500);
  };
  const off = motion.onLive(hide);
  b._off = off;
  return b;
}
