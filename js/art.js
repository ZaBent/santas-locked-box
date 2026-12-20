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

// The puzzle box unfolded flat: the Lid in the middle, Front below, Back above, Left and Right at the sides.
// Each side shows its panel (square) and drawer (with a handle). `hl` lights up faces: 'A' Front,
// 'B' Right, 'C' Back, 'D' Left, 'L' Lid.
export function boxSvg(hl = [], { labels = true, width = 220 } = {}) {
  const on = (f) => hl.includes(f);
  const any = hl.length > 0;
  const fill = (f) => (on(f) ? '#F2C14E' : any ? '#4E1922' : '#A12B3B');
  const ink = (f) => (on(f) ? '#2A1418' : any ? 'rgba(255,248,238,.65)' : '#FFF8EE');
  const edge = (f) => (on(f) ? '#FFF1C9' : any ? 'rgba(242,193,78,.4)' : '#F2C14E');
  const S = 70, G = 6;               // face size, gap
  const cx = S + G, cy = S + G;      // lid's top-left
  const faces = [
    { f: 'C', x: cx, y: cy - S - G, name: 'Back' },
    { f: 'D', x: cx - S - G, y: cy, name: 'Left' },
    { f: 'L', x: cx, y: cy, name: 'Lid' },
    { f: 'B', x: cx + S + G, y: cy, name: 'Right' },
    { f: 'A', x: cx, y: cy + S + G, name: 'Front' }
  ];
  const side = ({ f, x, y, name }) => {
    const parts = f === 'L'
      ? `<circle cx="${x + S / 2}" cy="${y + S / 2 + (labels ? 8 : 0)}" r="${labels ? 13 : 18}" fill="none" stroke="${edge(f)}" stroke-width="3"/><line x1="${x + S / 2}" y1="${y + S / 2 + (labels ? 8 : 0)}" x2="${x + S / 2}" y2="${y + S / 2 + (labels ? -3 : -12)}" stroke="${edge(f)}" stroke-width="3" stroke-linecap="round"/>`
      : `<rect x="${x + 10}" y="${y + (labels ? 30 : 12)}" width="${S / 2 - 14}" height="${S / 2 - 14}" rx="3" fill="none" stroke="${edge(f)}" stroke-width="2.5"/>
         <rect x="${x + S / 2 + 4}" y="${y + (labels ? 30 : 12)}" width="${S / 2 - 14}" height="${S / 2 - 14}" rx="3" fill="none" stroke="${edge(f)}" stroke-width="2.5"/>
         <rect x="${x + S / 2 + 4 + (S / 2 - 14) / 2 - 5}" y="${y + (labels ? 30 : 12) + (S / 2 - 14) / 2 - 2}" width="10" height="4" rx="2" fill="${edge(f)}"/>`;
    return `<rect x="${x}" y="${y}" width="${S}" height="${S}" rx="8" fill="${fill(f)}" stroke="${edge(f)}" stroke-width="2"/>${parts}
      ${labels ? `<text x="${x + S / 2}" y="${y + 20}" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="14" font-weight="800" fill="${ink(f)}">${name}</text>` : ''}`;
  };
  const W = 3 * S + 2 * G;
  return `<svg viewBox="-3 -3 ${W + 6} ${W + 6}" width="${width}" style="max-width:100%;display:block;margin:0 auto" role="img" aria-label="The puzzle box unfolded: Lid in the middle, Front, Back, Left and Right around it${any ? '. Highlighted in gold: ' + faces.filter((x) => on(x.f)).map((x) => x.name).join(' and ') : ''}">
    ${faces.map(side).join('')}
  </svg>`;
}

// The whole puzzle box in 3D (isometric): the Lid on top with its dial, the Front and Right sides
// facing you, each with a panel (left square) and a drawer (right square with a handle).
export function box3dSvg({ width = 240 } = {}) {
  const T0 = [120, 26], T1 = [212, 72], T2 = [120, 118], T3 = [28, 72], H = 92;
  const P = (pts) => pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');
  // Points on the two side faces: u across (0..1), v down (0..1).
  const L = (u, v) => [T3[0] + u * (T2[0] - T3[0]), T3[1] + u * (T2[1] - T3[1]) + v * H];
  const R = (u, v) => [T2[0] + u * (T1[0] - T2[0]), T2[1] + u * (T1[1] - T2[1]) + v * H];
  const quad = (F, u0, u1, v0, v1) => P([F(u0, v0), F(u1, v0), F(u1, v1), F(u0, v1)]);
  const face = (F, name, shade) => `
    <polygon points="${quad(F, 0, 1, 0, 1)}" fill="${shade}" stroke="#F2C14E" stroke-width="2.5" stroke-linejoin="round"/>
    <polygon points="${quad(F, 0.1, 0.44, 0.3, 0.72)}" fill="rgba(0,0,0,.22)" stroke="#F2C14E" stroke-width="2"/>
    <polygon points="${quad(F, 0.56, 0.9, 0.3, 0.72)}" fill="rgba(0,0,0,.22)" stroke="#F2C14E" stroke-width="2"/>
    <polygon points="${quad(F, 0.66, 0.8, 0.49, 0.55)}" fill="#F2C14E"/>
    <polyline points="${P([F(0, 0.1), F(1, 0.1)])}" stroke="rgba(242,193,78,.55)" stroke-width="1.5"/>
    <text x="${F(0.5, 0.2)[0]}" y="${F(0.5, 0.2)[1] + 4}" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="12" font-weight="800" fill="#FFF8EE">${name}</text>
    ${name === 'Front' ? `<text x="${F(0.27, 0.84)[0]}" y="${F(0.27, 0.84)[1] + 3}" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="8.5" font-weight="700" fill="#FFE7A3">panel</text><text x="${F(0.73, 0.84)[0]}" y="${F(0.73, 0.84)[1] + 3}" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="8.5" font-weight="700" fill="#FFE7A3">drawer</text>` : ''}`;
  const c = [120, 72];
  const ticks = Array.from({ length: 12 }, (_, k) => {
    const a = (k / 12) * Math.PI * 2;
    return `<line x1="${c[0] + Math.cos(a) * 24}" y1="${c[1] + Math.sin(a) * 12}" x2="${c[0] + Math.cos(a) * 29}" y2="${c[1] + Math.sin(a) * 14.5}" stroke="#7A5512" stroke-width="1.5"/>`;
  }).join('');
  return `<svg viewBox="10 0 220 230" width="${width}" style="max-width:100%;display:block;margin:0 auto;overflow:visible" role="img" aria-label="The Christmas puzzle box: a locked box with a dial on the Lid, and a panel and a drawer on every side">
    <ellipse cx="120" cy="214" rx="92" ry="12" fill="rgba(0,0,0,.28)"/>
    ${face(L, 'Front', '#A12B3B')}
    ${face(R, 'Right', '#7E1F2C')}
    <polygon points="${P([T0, T1, T2, T3])}" fill="#C23545" stroke="#F2C14E" stroke-width="2.5" stroke-linejoin="round"/>
    <ellipse cx="${c[0]}" cy="${c[1] + 2}" rx="31" ry="15.5" fill="#7A5512"/>
    <ellipse cx="${c[0]}" cy="${c[1]}" rx="31" ry="15.5" fill="#E2B656" stroke="#FFF1C9" stroke-width="1.5"/>
    ${ticks}
    <ellipse cx="${c[0]}" cy="${c[1]}" rx="11" ry="5.5" fill="#B98A2E" stroke="#7A5512"/>
    <line x1="${c[0]}" y1="${c[1]}" x2="${c[0] + 8}" y2="${c[1] - 8}" stroke="#4A2A08" stroke-width="3" stroke-linecap="round"/>
    <g transform="translate(176 46)"><path d="M0 4 C-18 -12 -22 8 -4 6Z M0 4 C18 -12 22 8 4 6Z" fill="#F2C14E" stroke="#C9962E" stroke-width="1.5"/><circle cx="0" cy="5" r="4" fill="#E2B656" stroke="#C9962E"/></g>
    <text x="${c[0]}" y="${c[1] - 22}" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="12" font-weight="800" fill="#FFF8EE">Lid</text>
  </svg>`;
}
