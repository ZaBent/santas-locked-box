// Small hand-drawn SVG art used across the game.
// The built-in sliding-puzzle picture: a 3x3 grid where every square holds its own whole picture,
// so it's always clear where a piece goes. The bottom-right square (the empty space) is plain snow.
export function defaultPhotoSvg() {
  const num = (k, x, y) => `<g><circle cx="${x + 14}" cy="${y + 14}" r="10" fill="#0E3B2A" opacity=".85"/><text x="${x + 14}" y="${y + 18.5}" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="13" font-weight="800" fill="#FFF8EE">${k}</text></g>`;
  const items = [
    // 1 moon
    `<mask id="phmoon"><rect width="100" height="100" fill="#fff"/><circle cx="63" cy="43" r="23" fill="#000"/></mask><circle cx="50" cy="52" r="26" fill="#FFF1C9" mask="url(#phmoon)"/><circle cx="82" cy="30" r="2" fill="#FFF8EE"/><circle cx="78" cy="80" r="2.5" fill="#FFF8EE"/><circle cx="24" cy="22" r="1.8" fill="#FFF8EE"/>`,
    // 2 shooting star
    `<path d="M20 78 L62 40" stroke="#F2C14E" stroke-width="5" stroke-linecap="round" opacity=".55"/><path d="M66 22l5.3 11.8 12.9 1.2-9.8 8.5 2.9 12.6L66 49.5l-11.3 6.6 2.9-12.6-9.8-8.5 12.9-1.2z" fill="#F2C14E" stroke="#FFF1C9" stroke-width="1.5"/>`,
    // 3 snowflake
    `<g stroke="#DDF0FF" stroke-width="5" stroke-linecap="round" fill="none"><path d="M50 20v60M24 35l52 30M24 65l52-30"/><path d="M42 26l8 8 8-8M42 74l8-8 8 8M24 46l11-3-3-11M76 54l-11 3 3 11M24 54l11 3-3 11M76 46l-11-3 3-11"/></g>`,
    // 4 tree
    `<polygon points="50,12 76,52 24,52" fill="#2C8A57"/><polygon points="50,30 84,78 16,78" fill="#1F6B44"/><rect x="44" y="78" width="12" height="12" fill="#7A4A1E"/><circle cx="40" cy="60" r="4.5" fill="#C8242F"/><circle cx="60" cy="68" r="4.5" fill="#F2C14E"/><circle cx="52" cy="44" r="4" fill="#4A8FE7"/><path d="M50 6l2.6 5.4 5.9.6-4.4 4 1.3 5.8L50 18.8l-5.4 3 1.3-5.8-4.4-4 5.9-.6z" fill="#F2C14E"/>`,
    // 5 house
    `<polygon points="50,18 86,48 14,48" fill="#C8242F"/><path d="M14 48 L50 18 L86 48" fill="none" stroke="#FFF8EE" stroke-width="5" stroke-linejoin="round"/><rect x="22" y="48" width="56" height="38" fill="#8A5A2B"/><rect x="31" y="56" width="16" height="14" fill="#FFD66B"/><rect x="56" y="60" width="13" height="26" fill="#5B3A1A"/><circle cx="66" cy="74" r="1.5" fill="#F2C14E"/>`,
    // 6 snowman
    `<circle cx="50" cy="70" r="18" fill="#FFF8EE"/><circle cx="50" cy="40" r="13" fill="#FFF8EE"/><rect x="39" y="18" width="22" height="12" fill="#222"/><rect x="34" y="28" width="32" height="4" fill="#222"/><circle cx="45" cy="38" r="1.8" fill="#222"/><circle cx="55" cy="38" r="1.8" fill="#222"/><path d="M50 42l9 3-9 2z" fill="#F08A24"/><rect x="38" y="51" width="24" height="5" rx="2" fill="#C8242F"/><circle cx="50" cy="66" r="2" fill="#222"/><circle cx="50" cy="75" r="2" fill="#222"/>`,
    // 7 present
    `<rect x="22" y="40" width="56" height="44" rx="3" fill="#C8242F"/><rect x="18" y="32" width="64" height="12" rx="3" fill="#E03A44"/><rect x="45" y="32" width="10" height="52" fill="#F2C14E"/><path d="M50 32c-6-14-22-12-16-2 2 3 9 3 16 2zM50 32c6-14 22-12 16-2-2 3-9 3-16 2z" fill="#F2C14E"/>`,
    // 8 sled
    `<rect x="22" y="50" width="56" height="12" rx="3" fill="#C8242F"/><rect x="28" y="44" width="44" height="6" rx="2" fill="#E03A44"/><path d="M18 72 H78 C88 72 90 60 82 58" fill="none" stroke="#5B3A1A" stroke-width="5" stroke-linecap="round"/><path d="M34 62v10M66 62v10" stroke="#5B3A1A" stroke-width="5"/>`
  ];
  const cells = items.map((g, k) => {
    const x = (k % 3) * 100, y = Math.floor(k / 3) * 100;
    return `<g transform="translate(${x} ${y})">${g}</g>${num(k + 1, x, y)}`;
  }).join('');
  return `<svg viewBox="0 0 300 300" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="phsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B2340"/><stop offset=".62" stop-color="#1D4C7A"/><stop offset=".64" stop-color="#EAF4FB"/><stop offset="1" stop-color="#CFE3F1"/></linearGradient></defs>
    <rect width="300" height="300" fill="url(#phsky)"/>
    ${cells}
  </svg>`;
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
      ? [0, 1, 2, 3].map((k) => `<rect x="${x + 11 + k * 12.5}" y="${y + S / 2 + (labels ? 0 : -8)}" width="10" height="${labels ? 16 : 18}" rx="2" fill="none" stroke="${edge(f)}" stroke-width="2"/>`).join('')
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

// The whole puzzle box in 3D (isometric): the Lid on top with its four number wheels, the Front and
// Right sides facing you, each with a panel (left square) and a drawer (right square with a handle).
// Every label is drawn flat on its face, so it slants with the box.
export function box3dSvg({ width = 240 } = {}) {
  const T0 = [120, 26], T1 = [212, 72], T2 = [120, 118], T3 = [28, 72], H = 92;
  const P = (pts) => pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');
  const L = (u, v) => [T3[0] + u * (T2[0] - T3[0]), T3[1] + u * (T2[1] - T3[1]) + v * H];
  const R = (u, v) => [T2[0] + u * (T1[0] - T2[0]), T2[1] + u * (T1[1] - T2[1]) + v * H];
  const quad = (F, u0, u1, v0, v1) => P([F(u0, v0), F(u1, v0), F(u1, v1), F(u0, v1)]);
  const font = 'font-family="Inter,system-ui,sans-serif" text-anchor="middle"';
  // Text lying on a side face: x runs along the face's top edge, y straight down.
  const onFace = (F, u, v, txt, size, weight, fill) => {
    const [x, y] = F(u, v); const k = F === L ? 0.5 : -0.5;
    return `<text transform="matrix(1 ${k} 0 1 ${x.toFixed(1)} ${y.toFixed(1)})" ${font} font-size="${size}" font-weight="${weight}" fill="${fill}">${txt}</text>`;
  };
  const face = (F, name, shade) => `
    <polygon points="${quad(F, 0, 1, 0, 1)}" fill="${shade}" stroke="#F2C14E" stroke-width="2.5" stroke-linejoin="round"/>
    <polyline points="${P([F(0, 0.1), F(1, 0.1)])}" stroke="rgba(242,193,78,.55)" stroke-width="1.5"/>
    <polygon points="${quad(F, 0.1, 0.44, 0.32, 0.74)}" fill="rgba(0,0,0,.22)" stroke="#F2C14E" stroke-width="2"/>
    <polygon points="${quad(F, 0.56, 0.9, 0.32, 0.74)}" fill="rgba(0,0,0,.22)" stroke="#F2C14E" stroke-width="2"/>
    <polygon points="${quad(F, 0.66, 0.8, 0.51, 0.57)}" fill="#F2C14E"/>
    ${onFace(F, 0.5, 0.25, name, 12, 800, '#FFF8EE')}
    ${onFace(F, 0.27, 0.88, 'panel', 8.5, 700, '#FFE7A3')}${onFace(F, 0.73, 0.88, 'drawer', 8.5, 700, '#FFE7A3')}`;
  // The Lid's plane: origin at its centre, x along the front edges, y toward the Front. Square -46..46.
  const lid = (inner) => `<g transform="matrix(1 0.5 -1 0.5 120 72)">${inner}</g>`;
  const wheels = [0, 1, 2, 3].map((k) => {
    const x = -31 + k * 16;
    return `<rect x="${x}" y="-7" width="13" height="20" rx="2" fill="#FFF8EE" stroke="#7A5512" stroke-width="1"/>
      <rect x="${x}" y="-7" width="13" height="5" rx="2" fill="rgba(0,0,0,.18)"/><rect x="${x}" y="8" width="13" height="5" rx="2" fill="rgba(0,0,0,.18)"/>
      <text x="${x + 6.5}" y="7.5" ${font} font-size="11" font-weight="800" fill="#2A1418">0</text>`;
  }).join('');
  return `<svg viewBox="10 0 220 230" width="${width}" style="max-width:100%;display:block;margin:0 auto;overflow:visible" role="img" aria-label="The Christmas puzzle box: a locked box with four number wheels on the Lid, and a panel and a drawer on every side">
    <ellipse cx="120" cy="214" rx="92" ry="12" fill="rgba(0,0,0,.28)"/>
    ${face(L, 'Front', '#A12B3B')}
    ${face(R, 'Right', '#7E1F2C')}
    <polygon points="${P([T0, T1, T2, T3])}" fill="#C23545" stroke="#F2C14E" stroke-width="2.5" stroke-linejoin="round"/>
    ${lid(`<rect x="-37" y="-10" width="74" height="28" rx="4" fill="#7A5512"/>
      <rect x="-37" y="-12" width="74" height="28" rx="4" fill="#E2B656" stroke="#FFF1C9" stroke-width="1"/>
      ${wheels}
      <text x="0" y="-22" ${font} font-size="11" font-weight="800" fill="#FFF8EE">Lid</text>`)}
  </svg>`;
}
