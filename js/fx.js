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
  bell(f) { tone(f, 0, 0.9, 'sine', 0.12); tone(f * 2, 0, 0.4, 'sine', 0.03); }
};

export function haptic(p = 15) { try { navigator.vibrate && navigator.vibrate(p); } catch {} }

// ---- motion ----
const tiltSubs = new Set(), shakeSubs = new Set();
let motionOn = false, lastShake = 0;
export const motion = {
  get enabled() { return motionOn; },
  async request() {
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) {
        const r = await DeviceOrientationEvent.requestPermission();
        if (r !== 'granted') return false;
      }
      if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) {
        const r = await DeviceMotionEvent.requestPermission();
        if (r !== 'granted') return false;
      }
    } catch { return false; }
    start();
    return true;
  },
  start,
  onTilt(cb) { tiltSubs.add(cb); return () => tiltSubs.delete(cb); },
  onShake(cb) { shakeSubs.add(cb); return () => shakeSubs.delete(cb); }
};
function start() {
  if (motionOn) return;
  motionOn = true;
  window.addEventListener('deviceorientation', (e) => {
    if (e.gamma == null) return;
    tiltSubs.forEach((cb) => cb({ x: e.gamma / 45, y: (e.beta - 20) / 45 }));
  });
  window.addEventListener('devicemotion', (e) => {
    const a = e.acceleration && e.acceleration.x != null ? e.acceleration : null;
    let m;
    if (a) m = Math.hypot(a.x, a.y, a.z);
    else if (e.accelerationIncludingGravity) { const g = e.accelerationIncludingGravity; m = Math.abs(Math.hypot(g.x, g.y, g.z) - 9.8); }
    if (m > 14 && Date.now() - lastShake > 120) { lastShake = Date.now(); shakeSubs.forEach((cb) => cb(m)); }
  });
}
