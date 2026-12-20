// Small hand-drawn SVG art used across the game.
export function defaultPhotoSvg() {
  return `<svg viewBox="0 0 300 300" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="300" height="300" fill="#0E3B2A"/><circle cx="60" cy="50" r="3" fill="#FFF8EE"/><circle cx="240" cy="70" r="2" fill="#FFF8EE"/><circle cx="200" cy="30" r="2.5" fill="#FFF8EE"/><circle cx="30" cy="140" r="2" fill="#FFF8EE"/><circle cx="270" cy="150" r="2.5" fill="#FFF8EE"/><polygon points="150,40 230,190 70,190" fill="#2C8A57"/><polygon points="150,80 250,240 50,240" fill="#1F6B44"/><rect x="138" y="240" width="24" height="34" fill="#7A4A1E"/><polygon points="150,22 156,38 172,38 159,47 164,62 150,53 136,62 141,47 128,38 144,38" fill="#F2C14E"/><circle cx="120" cy="150" r="9" fill="#C8242F"/><circle cx="180" cy="175" r="9" fill="#F2C14E"/><circle cx="140" cy="205" r="9" fill="#4A8FE7"/><circle cx="200" cy="225" r="9" fill="#C8242F"/><circle cx="100" cy="225" r="9" fill="#FFF8EE"/><rect x="20" y="262" width="60" height="30" fill="#C8242F"/><rect x="46" y="262" width="8" height="30" fill="#F2C14E"/><rect x="220" y="258" width="56" height="34" fill="#F2C14E"/><rect x="244" y="258" width="8" height="34" fill="#C8242F"/></svg>`;
}

// Christmas 2048 tiers: background, text colour, image (Microsoft Fluent Emoji, MIT; see assets/tiles).
export const TIER_ART = [
  { bg: '#2C8A57', fg: '#FFF8EE', img: 'assets/tiles/tree.png' },
  { bg: '#6B3FA0', fg: '#FFF8EE', img: 'assets/tiles/gift.png' },
  { bg: '#4A8FE7', fg: '#FFF8EE', img: 'assets/tiles/snowman.png' },
  { bg: '#8A5A2B', fg: '#FFF8EE', img: 'assets/tiles/reindeer.png' },
  { bg: '#14532F', fg: '#FFF8EE', img: 'assets/tiles/sleigh.png' },
  { bg: '#C9455A', fg: '#FFF8EE', img: 'assets/tiles/mrs-claus.png' },
  { bg: '#7A1621', fg: '#F2C14E', img: 'assets/tiles/santa.png' }
];
// Load the tile pictures early so the first merge doesn't flash.
TIER_ART.forEach((t) => { const i = new Image(); i.src = t.img; });

// The puzzle box, pulled apart so all four faces show. `hl` = faces to light up ('A'..'D').
// A = Lid (top), B = Front, C = Drawer (side), D = Base (bottom).
export function boxSvg(hl = [], { labels = true, width = 260 } = {}) {
  const on = (f) => hl.includes(f);
  const hasHl = hl.length > 0;
  // Highlighted faces are gold; others wood-red (darker when something else is highlighted).
  const c = (f, gold, wood, dull) => (on(f) ? gold : hasHl ? dull : wood);
  const ink = (f) => (on(f) ? '#2A1418' : hasHl ? 'rgba(255,248,238,.7)' : '#FFF8EE');
  const edge = (f) => (on(f) ? '#FFF1C9' : hasHl ? 'rgba(242,193,78,.45)' : '#F2C14E');
  const lbl = (x, y, f, t, rot = 0, size = 15) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="${size}" font-weight="800" fill="${ink(f)}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}>${t}</text>`;
  return `<svg viewBox="0 0 260 290" width="${width}" style="max-width:100%;display:block;margin:0 auto" role="img" aria-label="The puzzle box: Lid on top, Front, Drawer on the side, Base underneath${hasHl ? '. Your part is highlighted in gold' : ''}">
    <!-- Base (pulled down) -->
    <polygon points="40,232 130,272 130,282 40,242" fill="${c('D', '#D9A33A', '#5E1420', '#3A1218')}"/>
    <polygon points="130,272 220,232 220,242 130,282" fill="${c('D', '#C38F2C', '#4A0F19', '#2E0E13')}"/>
    <polygon points="40,232 130,192 220,232 130,272" fill="${c('D', '#F2C14E', '#7A1C29', '#4A1620')}" stroke="${edge('D')}" stroke-width="2"/>
    <!-- Front -->
    <polygon points="40,86 130,126 130,190 40,150" fill="${c('B', '#F2C14E', '#A12B3B', '#5A1E28')}" stroke="${edge('B')}" stroke-width="2"/>
    <!-- Drawer side -->
    <polygon points="130,126 220,86 220,150 130,190" fill="${c('C', '#E0AE3F', '#8A2230', '#4E1922')}" stroke="${edge('C')}" stroke-width="2"/>
    <polygon points="150,148 200,126 200,148 150,170" fill="none" stroke="${edge('C')}" stroke-width="2"/>
    <rect x="169" y="144" width="12" height="5" rx="2" transform="rotate(-24 175 146)" fill="${edge('C')}"/>
    <!-- Lid (lifted) -->
    <polygon points="40,52 130,92 130,102 40,62" fill="${c('A', '#D9A33A', '#7A1C29', '#3A1218')}"/>
    <polygon points="130,92 220,52 220,62 130,102" fill="${c('A', '#C38F2C', '#5E1420', '#2E0E13')}"/>
    <polygon points="40,52 130,12 220,52 130,92" fill="${c('A', '#F2C14E', '#B3202E', '#5A1E28')}" stroke="${edge('A')}" stroke-width="2"/>
    ${labels ? lbl(130, 58, 'A', 'Lid') + lbl(84, 128, 'B', 'Front', 24) + lbl(176, 122, 'C', 'Drawer', -24) + lbl(130, 238, 'D', 'Base') : ''}
  </svg>`;
}
