import { h } from '../ui.js';
import { sfx, haptic, motion, motionButton } from '../fx.js';

// Secret drawer: tip the phone the right way (a teammate's manual says which) and a hidden
// drawer slides out with a brass key. Without motion access, swipe the box that way instead.
const DIRS = {
  left: { label: 'left', dx: -1, dy: 0 },
  right: { label: 'right', dx: 1, dy: 0 },
  away: { label: 'forward, top away from you', dx: 0, dy: -1 },
  toward: { label: 'back, top toward you', dx: 0, dy: 1 }
};

export default {
  mount(el, { p, solve }) {
    el.append(h(`<p class="muted">There's a hidden drawer in this panel. Tip your phone the right way and hold it (or swipe across the panel that way) and it slides out. Your manual-holder knows which way.</p>`));
    const box = h(`<div style="position:relative;aspect-ratio:1;border-radius:20px;border:3px solid var(--gold);overflow:hidden;touch-action:none;background:repeating-linear-gradient(96deg,#8A2230 0 9px,#7A1C29 9px 18px,#93283A 18px 22px);box-shadow:inset 0 2px 22px rgba(0,0,0,.5)">
      <div style="position:absolute;left:10%;right:10%;top:10%;height:18%;border:2px solid rgba(242,193,78,.55);border-radius:8px"></div>
      <div style="position:absolute;left:10%;right:10%;bottom:10%;height:18%;border:2px solid rgba(242,193,78,.55);border-radius:8px"></div>
      <div id="slot" style="position:absolute;left:18%;right:18%;top:40%;height:20%;border-radius:6px;background:#2A0E12;box-shadow:inset 0 6px 14px rgba(0,0,0,.7)"></div>
      <div id="drawer" style="position:absolute;left:18%;right:18%;top:40%;height:20%;border-radius:6px;background:linear-gradient(#A12B3B,#7A1C29);box-shadow:0 0 0 2px rgba(242,193,78,.7);transition:transform .5s cubic-bezier(.2,.8,.2,1);display:grid;place-items:center">
        <span style="width:16%;height:22%;border-radius:4px;background:linear-gradient(#FFE7A3,#B8862B)"></span>
      </div>
      <button id="drawerkey" aria-label="Take the brass key" style="position:absolute;left:50%;top:50%;width:46%;height:24%;transform:translate(-50%,-50%) scale(.6);opacity:0;pointer-events:none;border:0;background:none;transition:opacity .4s .35s, transform .4s .35s">
        <svg viewBox="0 0 120 50" width="100%" height="100%" aria-hidden="true"><circle cx="24" cy="25" r="18" fill="#F2C14E"/><circle cx="24" cy="25" r="8" fill="#7A1C29"/><rect x="40" y="20" width="72" height="10" rx="3" fill="#F2C14E"/><rect x="92" y="30" width="7" height="12" fill="#F2C14E"/><rect x="104" y="30" width="6" height="9" fill="#F2C14E"/></svg>
      </button>
    </div>`);
    el.append(box);
    const hint = h(`<p class="muted" style="text-align:center;font-size:14px">Tip and hold for a moment, or one firm swipe.</p>`);
    el.append(hint);
    const mb = motion.live ? null : motionButton(); if (mb) el.append(mb);
    const drawer = box.querySelector('#drawer'), key = box.querySelector('#drawerkey');
    const want = DIRS[p.dir] || DIRS.left;
    let open = false, base = null, heldSince = 0, lastRattle = 0;

    function openDrawer() {
      if (open) return; open = true;
      drawer.style.transform = `translate(${want.dx * 62}%, ${want.dy * 120}%)`;
      key.style.opacity = '1'; key.style.transform = 'translate(-50%,-50%) scale(1)'; key.style.pointerEvents = 'auto';
      sfx.click(); setTimeout(() => sfx.chime(), 300); haptic([30, 40, 30]);
      hint.textContent = 'A brass key! Tap it to take it.';
    }
    function rattle() {
      if (open || Date.now() - lastRattle < 900) return; lastRattle = Date.now();
      drawer.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-3%)' }, { transform: 'translateX(3%)' }, { transform: 'translateX(0)' }], { duration: 260 });
      haptic(12); sfx.tick();
    }
    key.onclick = () => { if (open) { haptic(20); solve(); } };

    // Tilt: measured from how the phone was held when the lock opened.
    const offTilt = motion.onTilt((t) => {
      if (open) return;
      if (!base) { base = { x: t.x, y: t.y }; return; }
      const x = t.x - base.x, y = t.y - base.y;
      const dir = Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'away' : 'toward');
      const strong = Math.max(Math.abs(x), Math.abs(y)) > 0.55;
      if (!strong) { heldSince = 0; return; }
      if (dir !== p.dir) { heldSince = 0; rattle(); return; }
      if (!heldSince) heldSince = Date.now();
      else if (Date.now() - heldSince > 700) openDrawer();
    });

    // Swipe fallback (and a backup even with tilt on).
    let sx = null, sy = null;
    box.addEventListener('pointerdown', (e) => { if (e.target.closest('#key')) return; sx = e.clientX; sy = e.clientY; try { box.setPointerCapture(e.pointerId); } catch {} });
    box.addEventListener('pointerup', (e) => {
      if (sx == null) return;
      const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 40) return;
      const dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'away' : 'toward');
      if (dir === p.dir) openDrawer(); else rattle();
    });
    return { destroy() { offTilt(); mb && mb._off(); }, testSolve() { openDrawer(); setTimeout(() => key.click(), 900); } };
  },
  DIRS
};
