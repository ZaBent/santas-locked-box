// Small hand-drawn SVG art used across the game.
export function defaultPhotoSvg() {
  return `<svg viewBox="0 0 300 300" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="300" height="300" fill="#0E3B2A"/><circle cx="60" cy="50" r="3" fill="#FFF8EE"/><circle cx="240" cy="70" r="2" fill="#FFF8EE"/><circle cx="200" cy="30" r="2.5" fill="#FFF8EE"/><circle cx="30" cy="140" r="2" fill="#FFF8EE"/><circle cx="270" cy="150" r="2.5" fill="#FFF8EE"/><polygon points="150,40 230,190 70,190" fill="#2C8A57"/><polygon points="150,80 250,240 50,240" fill="#1F6B44"/><rect x="138" y="240" width="24" height="34" fill="#7A4A1E"/><polygon points="150,22 156,38 172,38 159,47 164,62 150,53 136,62 141,47 128,38 144,38" fill="#F2C14E"/><circle cx="120" cy="150" r="9" fill="#C8242F"/><circle cx="180" cy="175" r="9" fill="#F2C14E"/><circle cx="140" cy="205" r="9" fill="#4A8FE7"/><circle cx="200" cy="225" r="9" fill="#C8242F"/><circle cx="100" cy="225" r="9" fill="#FFF8EE"/><rect x="20" y="262" width="60" height="30" fill="#C8242F"/><rect x="46" y="262" width="8" height="30" fill="#F2C14E"/><rect x="220" y="258" width="56" height="34" fill="#F2C14E"/><rect x="244" y="258" width="8" height="34" fill="#C8242F"/></svg>`;
}

// Christmas 2048 tiers: background, text colour, image (Microsoft Fluent Emoji, MIT; see assets/tiles).
export const TIER_ART = [
  { bg: '#2C8A57', fg: '#FFF8EE', img: 'assets/tiles/tree.png' },
  { bg: '#6B3FA0', fg: '#FFF8EE', img: 'assets/tiles/gift.png' },
  { bg: '#20406E', fg: '#FFF8EE', img: 'assets/tiles/bell.png' },
  { bg: '#4A8FE7', fg: '#FFF8EE', img: 'assets/tiles/snowman.png' },
  { bg: '#8A5A2B', fg: '#FFF8EE', img: 'assets/tiles/reindeer.png' },
  { bg: '#14532F', fg: '#FFF8EE', img: 'assets/tiles/sleigh.png' },
  { bg: '#C9455A', fg: '#FFF8EE', img: 'assets/tiles/mrs-claus.png' },
  { bg: '#7A1621', fg: '#F2C14E', img: 'assets/tiles/santa.png' }
];
// Load the tile pictures early so the first merge doesn't flash.
TIER_ART.forEach((t) => { const i = new Image(); i.src = t.img; });
