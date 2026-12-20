// Game layout, built-in Christmas trivia, and per-team puzzle generation.
import { rng } from './rng.js';

export const FACES = {
  A: { name: 'The Lid', short: 'Lid' },
  B: { name: 'The Front', short: 'Front' },
  C: { name: 'The Drawer', short: 'Drawer' },
  D: { name: 'The Base', short: 'Base' }
};

export const TEAM_NAMES = ['Candy Cane', 'Gingerbread', 'Mistletoe', 'Snowflake', 'Jingle Bell', 'Nutcracker'];

export const TAGS = ['TINSEL', 'HOLLY', 'COCOA', 'SLEIGH', 'GARLAND', 'MITTEN', 'CAROL', 'WREATH', 'FROST', 'CANDLE', 'RIBBON', 'NOEL'];

// Default layout for the Dec 21 version. `after` = lock that must be solved first.
// `piece` = which piece of the lockbox code this lock gives.
export const DEFAULT_LAYOUT = [
  { id: 'A1', face: 'A', type: 'star', helpers: ['C'], stage: 'Outer box' },
  { id: 'B1', face: 'B', type: 'knot', helpers: ['A'], stage: 'Outer box' },
  { id: 'C1', face: 'C', type: 'maze', helpers: ['D'], stage: 'Outer box' },
  { id: 'D1', face: 'D', type: 'globe', helpers: ['B'], stage: 'Outer box' },
  { id: 'B3', face: 'B', type: 'drawer', helpers: ['C'], stage: 'Inner box', after: 'B1' },
  // The Lid's dial needs the brass key from The Front's secret drawer.
  { id: 'A2', face: 'A', type: 'dial', helpers: ['B'], stage: 'Inner box', after: ['A1', 'B3'], piece: 0 },
  { id: 'B2', face: 'B', type: 'wires', helpers: ['D'], stage: 'Inner box', after: 'B3', piece: 1 },
  { id: 'C2', face: 'C', type: 'merge', helpers: [], stage: 'Inner box', after: 'C1', piece: 2 },
  { id: 'D2', face: 'D', type: 'photo', helpers: ['A'], stage: 'Inner box', after: 'D1', piece: 3 }
];

export const LOCK_TITLES = {
  star: 'Trace the star', knot: 'Ornament hunt', timeline: 'Family timeline', drawer: 'Secret drawer', maze: 'Marble maze', globe: 'Snow globe',
  dial: 'Family dial', wires: 'Tangled lights', merge: 'Christmas 2048', photo: 'Family photo'
};

// "The Twelve Days of Christmas" (traditional, 18th century).
export const TWELVE_DAYS = [
  { n: 2, name: 'Turtle doves' }, { n: 3, name: 'French hens' }, { n: 4, name: 'Calling birds' },
  { n: 5, name: 'Golden rings' }, { n: 6, name: 'Geese a-laying' }, { n: 7, name: 'Swans a-swimming' },
  { n: 8, name: 'Maids a-milking' }, { n: 9, name: 'Ladies dancing' }, { n: 10, name: 'Lords a-leaping' },
  { n: 11, name: 'Pipers piping' }, { n: 12, name: 'Drummers drumming' }
];

const ORD = { 2: '2nd', 3: '3rd', 4: '4th', 5: '5th', 6: '6th', 7: '7th', 8: '8th', 9: '9th', 10: '10th', 11: '11th', 12: '12th' };

// Four-option Christmas trivia for the marble maze exits.
export const CHOICE_TRIVIA = [
  ...[3, 5, 7, 8, 9].map((d) => {
    const right = TWELVE_DAYS.find((x) => x.n === d).name;
    const wrong = TWELVE_DAYS.filter((x) => x.n !== d && Math.abs(x.n - d) <= 4).slice(0, 3).map((x) => x.name);
    return { q: `The gift on the ${ORD[d]} day of Christmas`, a: right, wrong };
  }),
  { q: "The name of the Grinch's dog", a: 'Max', wrong: ['Buddy', 'Rex', 'Scout'] },
  { q: 'Where the McCallisters fly to in Home Alone', a: 'Paris', wrong: ['London', 'Rome', 'Madrid'] },
  { q: 'What Ralphie wants in A Christmas Story', a: 'BB gun', wrong: ['Sled', 'Bike', 'Train set'] },
  { q: 'The city Buddy travels to in Elf', a: 'New York', wrong: ['Chicago', 'Boston', 'Seattle'] },
  // Movies & TV
  { q: "The angel who earns his wings in It's a Wonderful Life", a: 'Clarence', wrong: ['Gabriel', 'Harold', 'Walter'] },
  { q: "George Bailey's hometown in It's a Wonderful Life", a: 'Bedford Falls', wrong: ['Stars Hollow', 'Mayberry', 'Pine Valley'] },
  { q: 'The family name in Christmas Vacation', a: 'Griswold', wrong: ['McCallister', 'Parker', 'Hopper'] },
  { q: 'The building in Die Hard', a: 'Nakatomi Plaza', wrong: ['Wayne Tower', 'Stark Tower', 'Oscorp Tower'] },
  { q: 'The store where Kris Kringle works in Miracle on 34th Street', a: "Macy's", wrong: ['Sears', "Bloomingdale's", 'Saks'] },
  { q: 'The first gift of Christmas in The Polar Express', a: 'Sleigh bell', wrong: ['Snow globe', 'Ornament', 'Candy cane'] },
  { q: 'The elf who wants to be a dentist in the Rudolph TV special', a: 'Hermey', wrong: ['Bumble', 'Yukon', 'Sam'] },
  { q: "What Frosty the Snowman's nose is made of", a: 'Button', wrong: ['Carrot', 'Coal', 'Cherry'] },
  // Music
  { q: "Who sings All I Want for Christmas Is You", a: 'Mariah Carey', wrong: ['Whitney Houston', 'Celine Dion', 'Christina Aguilera'] },
  { q: 'Who had the classic hit Blue Christmas', a: 'Elvis Presley', wrong: ['Johnny Cash', 'Frank Sinatra', 'Dean Martin'] },
  { q: "Who sings Rockin' Around the Christmas Tree", a: 'Brenda Lee', wrong: ['Patsy Cline', 'Connie Francis', 'Wanda Jackson'] },
  { q: 'Who wrote White Christmas', a: 'Irving Berlin', wrong: ['Cole Porter', 'George Gershwin', 'Johnny Marks'] },
  { q: 'Who sings Jingle Bell Rock', a: 'Bobby Helms', wrong: ['Chuck Berry', 'Bill Haley', 'Buddy Holly'] },
  { q: 'The band behind Last Christmas', a: 'Wham!', wrong: ['Duran Duran', 'Culture Club', 'Tears for Fears'] },
  { q: 'Who sings Feliz Navidad', a: 'José Feliciano', wrong: ['Ricky Martin', 'Julio Iglesias', 'Carlos Santana'] },
  { q: 'Who sings A Holly Jolly Christmas', a: 'Burl Ives', wrong: ['Gene Autry', 'Andy Williams', 'Nat King Cole'] },
  { q: "Who sings It's the Most Wonderful Time of the Year", a: 'Andy Williams', wrong: ['Perry Como', 'Johnny Mathis', 'Bing Crosby'] },
  { q: 'Who had the original hit Rudolph the Red-Nosed Reindeer in 1949', a: 'Gene Autry', wrong: ['Bing Crosby', 'Perry Como', 'Roy Rogers'] },
  // More pop culture
  { q: 'The mountain the Grinch lives on', a: 'Mount Crumpit', wrong: ['Mount Holly', 'Mount Frost', 'Mount Snowcap'] },
  { q: 'The fourth food group in Elf, after candy, candy canes and candy corns', a: 'Syrup', wrong: ['Cookies', 'Cocoa', 'Sprinkles'] },
  { q: 'The town Jack Skellington is king of in The Nightmare Before Christmas', a: 'Halloween Town', wrong: ['Christmas Town', 'Spooky Town', 'Pumpkin Hollow'] },
  { q: 'The TV special with the Island of Misfit Toys', a: 'Rudolph', wrong: ['Frosty', 'The Grinch', 'Charlie Brown'] },
  { q: 'Who wrote A Christmas Carol', a: 'Charles Dickens', wrong: ['Mark Twain', 'Jane Austen', 'Lewis Carroll'] },
  { q: "Scrooge's first name", a: 'Ebenezer', wrong: ['Jacob', 'Bob', 'Fred'] },
  { q: "Bing Crosby's best-selling Christmas single", a: 'White Christmas', wrong: ['Silent Night', 'Jingle Bells', 'Silver Bells'] },
  { q: 'Who plays the Prime Minister in Love Actually', a: 'Hugh Grant', wrong: ['Colin Firth', 'Alan Rickman', 'Liam Neeson'] },
  { q: 'Who voices the conductor in The Polar Express', a: 'Tom Hanks', wrong: ['Tim Allen', 'Robin Williams', 'Jim Carrey'] },
  { q: 'The movie where Tim Allen turns into Santa', a: 'The Santa Clause', wrong: ['Jingle All the Way', 'Fred Claus', 'Jack Frost'] },
  { q: 'The toy Arnold Schwarzenegger hunts for in Jingle All the Way', a: 'Turbo-Man', wrong: ['Buzz Lightyear', 'Power Ranger', 'Action Man'] }
];

// Number trivia for the snow globe.
export const NUMBER_TRIVIA = [
  { q: "How many reindeer are named in 'Twas the Night Before Christmas", a: 8 },
  { q: "How many sizes the Grinch's heart grew", a: 3 },
  { q: 'How many spirits visit Scrooge, not counting Marley', a: 3 },
  { q: 'The street number in Miracle on 34th Street', a: 34 },
  { q: 'How old Kevin is in Home Alone', a: 8 },
  { q: "How many reindeer pull Santa's sleigh in the Rudolph TV special, counting Rudolph", a: 9 },
  ...TWELVE_DAYS.filter((x) => [6, 7, 9, 10, 11, 12].includes(x.n)).map((x) => ({ q: `How many ${x.name.toLowerCase()} are in The Twelve Days of Christmas`, a: x.n }))
];

// Seven steps up to Santa (the 128 tile in regular 2048).
export const MERGE_TIERS = ['Tree', 'Gift', 'Snowman', 'Reindeer', 'Sleigh', 'Mrs. Claus', 'Santa'];

export async function loadContent(family) {
  const res = await fetch(`content/${family}.json`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Could not load content/' + family + '.json');
  const c = await res.json();
  if (!c.layout) {
    // Add the family timeline to The Lid when the content has an ordering question.
    const hasOrder = ((c.pools && c.pools.orders) || []).some((o) => o && Array.isArray(o.items) && o.items.length >= 3);
    c.layout = hasOrder
      ? DEFAULT_LAYOUT.map((L) => (L.id === 'A2' ? { ...L, piece: undefined } : L)).concat([{ id: 'A3', face: 'A', type: 'timeline', helpers: [], stage: 'Inner box', after: 'A2', piece: 0 }])
      : DEFAULT_LAYOUT;
  }
  return c;
}

function rotPick(pool, teamIndex, seed) {
  if (!pool || !pool.length) return null;
  const off = rng(seed + ':rot').int(pool.length);
  return pool[(teamIndex + off) % pool.length];
}

export function codePieces(code, n) {
  const s = String(code || '');
  const out = [];
  const base = Math.floor(s.length / n), extra = s.length % n;
  let i = 0;
  for (let k = 0; k < n; k++) { const len = base + (k < extra ? 1 : 0); out.push(s.slice(i, i + len)); i += len; }
  return out;
}

// Tangled lights: 5 strands, top to bottom. The helper's manual has these rules; the first one that fits wins.
export const WIRE_RULES = [
  'If exactly two strands have a dark bulb, cut the lower of those two.',
  'Otherwise, if the top strand is red and the bottom strand is not gold, cut the second strand from the top.',
  'Otherwise, if the total number of bulbs (dark ones included) is odd, cut the strand with the most bulbs. If two tie, cut the higher one.',
  'Otherwise, if no strand has a dark bulb and the blue strand is above the green strand, cut the white strand.',
  'Otherwise, cut the middle strand.'
];
function wireAnswer(strands, skipRule1) {
  const darks = strands.map((s, i) => (s.dark ? i : -1)).filter((i) => i >= 0);
  const total = strands.reduce((t, s) => t + s.bulbs, 0);
  const idx = (c) => strands.findIndex((s) => s.color === c);
  if (darks.length === 2 && !skipRule1) return { answer: darks[1], rule: 1 };
  if (strands[0].color === 'Red' && strands[4].color !== 'Gold') return { answer: 1, rule: 2 };
  if (total % 2 === 1) { const most = Math.max(...strands.map((s) => s.bulbs)); return { answer: strands.findIndex((s) => s.bulbs === most), rule: 3 }; }
  if (!darks.length && idx('Blue') < idx('Green')) return { answer: idx('White'), rule: 4 };
  return { answer: 2, rule: 5 };
}
function makeWires(r, skipRule1) {
  // Pick which rule should decide this team's puzzle, then deal strands until that rule is the first to fit.
  // That way the earlier rules have to be checked and ruled out, which is the tricky part.
  const want = r.pick(skipRule1 ? [2, 3, 3, 4, 5] : [1, 2, 3, 3, 4, 4, 5]);
  let last = null;
  for (let tries = 0; tries < 400; tries++) {
    const colors = r.shuffle(['Red', 'Gold', 'Blue', 'Green', 'White']);
    const strands = colors.map((color) => ({ color, bulbs: 2 + r.int(4), dark: false }));
    const darkCount = r.pick([0, 0, 1, 1, 2, 3]);
    r.shuffle([0, 1, 2, 3, 4]).slice(0, darkCount).forEach((i) => (strands[i].dark = true));
    last = { strands, ...wireAnswer(strands, skipRule1) };
    if (last.rule === want) return last;
  }
  return last;
}

export function teamPlan(content, gameSeed, teamId, teamIndex) {
  const seed = `${gameSeed}:${teamId}`;
  const r = rng(seed);
  const raw = content.pools || {};
  const num = (x) => x && String(x.a).trim() !== '' && !isNaN(Number(x.a));
  const pools = {
    years: (raw.years || []).filter((x) => num(x) && String(x.a).replace(/\D/g, '').length >= 2),
    smallNumbers: (raw.smallNumbers || []).filter((x) => num(x) && Number(x.a) >= 0 && Number(x.a) <= 99),
    choices: (raw.choices || []).filter((x) => x && x.a && !/TODO/i.test(x.a) && (x.wrong || []).length >= 3),
    orders: (raw.orders || []).filter((x) => x && Array.isArray(x.items) && x.items.length >= 3),
    photos: (raw.photos || []).filter((x) => x && x.src && !(x.q && (!x.a || /TODO/i.test(x.a))))
  };
  const plan = {};
  const tags = r.shuffle(TAGS);
  const pieces = codePieces(content.lockboxCode, 4);
  const usedQ = new Set();
  const pickFresh = (pool, salt) => {
    const fresh = pool.filter((x) => !usedQ.has(x.q));
    const t = rotPick(fresh.length ? fresh : pool, teamIndex, seed + salt);
    usedQ.add(t.q);
    return t;
  };
  content.layout.forEach((L, i) => {
    const p = { tag: tags[i % tags.length] };
    if (L.piece !== undefined) p.piece = pieces[L.piece];
    const lr = rng(seed + ':' + L.id);
    if (L.type === 'star') {
      const items = lr.shuffle(TWELVE_DAYS.filter((x) => x.n <= 9)).slice(0, 4);
      p.path = items.map((x) => x.n);
      p.pathNames = items.map((x) => x.name);
      p.studs = lr.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    } else if (L.type === 'knot') {
      const q = pools.smallNumbers[teamIndex] || pickFresh(NUMBER_TRIVIA, 'orn');
      const a = Number(q.a);
      const lo = Math.max(0, a - lr.int(9));
      const nums = Array.from({ length: 12 }, (_, k) => lo + k);
      p.q = q.q; p.a = a; p.knots = lr.shuffle(nums);
    } else if (L.type === 'maze') {
      const t = pools.choices[teamIndex] || rotPick(CHOICE_TRIVIA, teamIndex, seed + 'maze');
      p.q = t.q; p.a = t.a; p.exits = lr.shuffle([t.a, ...t.wrong.slice(0, 3)]); p.mazeSeed = seed + ':maze';
    } else if (L.type === 'globe') {
      const t = pickFresh(NUMBER_TRIVIA, 'globe');
      const others = lr.shuffle([t.a - 2, t.a - 1, t.a + 1, t.a + 2, t.a + 3].filter((x) => x > 0)).slice(0, 2);
      p.q = t.q; p.a = t.a; p.options = lr.shuffle([t.a, ...others]);
    } else if (L.type === 'dial') {
      const q = rotPick(pools.years, teamIndex, seed) || { q: 'The year this family game was first played', a: '2026' };
      p.q = q.q; p.a = String(q.a).replace(/\D/g, '');
    } else if (L.type === 'wires') {
      Object.assign(p, makeWires(lr, !!(content.wireException && content.wireException.applies)));
    } else if (L.type === 'merge') {
      p.target = content.mergeTarget || MERGE_TIERS.length;
    } else if (L.type === 'drawer') {
      p.dir = lr.pick(['left', 'right', 'away', 'toward']);
    } else if (L.type === 'timeline') {
      const o = rotPick(pools.orders, teamIndex, seed);
      p.q = o.q; p.items = o.items.slice();
      do { p.start = lr.shuffle(p.items); } while (p.start.every((x, k) => x === p.items[k]));
    } else if (L.type === 'photo') {
      const ph = rotPick(pools.photos, teamIndex, seed);
      p.src = ph ? ph.src : null;
      p.q = ph && ph.q ? ph.q : null;
      if (p.q) { p.a = ph.a; p.options = lr.shuffle([ph.a, ...(ph.wrong || [])].slice(0, 4)); }
      // Classic sliding puzzle: piece 8 is the empty space. Shuffle by legal moves so it's always solvable.
      const o = [0, 1, 2, 3, 4, 5, 6, 7, 8];
      let blank = 8, prev = -1;
      for (let k = 0; k < 120 || o.every((v, i) => v === i); k++) {
        const r = Math.floor(blank / 3), c = blank % 3;
        const nb = [r > 0 && blank - 3, r < 2 && blank + 3, c > 0 && blank - 1, c < 2 && blank + 1].filter((x) => x !== false && x !== prev);
        const n = nb[lr.int(nb.length)];
        [o[blank], o[n]] = [o[n], o[blank]]; prev = blank; blank = n;
      }
      p.order = o;
    }
    plan[L.id] = p;
  });
  return plan;
}

// Text for the helper's manual page.
export function manualPage(L, p, content) {
  const exception = content.wireException;
  switch (L.type) {
    case 'star': return { title: 'Trace the star', lines: [
      'The Lid has 9 brass studs, each with a number. Tell them to tap these in order:',
      ...p.pathNames.map((n, i) => `${i + 1}. The number of ${n.toLowerCase()} in The Twelve Days of Christmas`) ] };
    case 'knot': return { title: 'Ornament hunt', lines: [
      'The Front has a tree with 12 numbered ornaments. The right one opens the panel when held for 2 seconds.',
      `Hold the ornament numbered with: ${p.q}.` ] };
    case 'drawer': {
      const how = { left: ['to the left', 'swipe left'], right: ['to the right', 'swipe right'], away: ['forward, top away from them', 'swipe up'], toward: ['back, top toward them', 'swipe down'] }[p.dir];
      return { title: 'Secret drawer', lines: [
        'The Front has a hidden drawer with a brass key inside. The Lid needs that key.',
        `Tell them to tip their phone ${how[0]} and hold it there. (Or, if tilting is off: ${how[1]} across the panel.)`,
        'Tipping the wrong way just rattles the drawer.' ] };
    }
    case 'maze': return { title: 'Marble maze', lines: [
      'The Drawer has a maze with a colored exit in each corner. Their screen lists the answer that goes with each color.',
      `The right exit: ${p.q}.` ] };
    case 'globe': return { title: 'Snow globe', lines: [
      'The Base has a snow globe. After a good shake, three numbers show through the snow.',
      `The right number: ${p.q}.` ] };
    case 'dial': return { title: 'Family dial', lines: [
      'The Lid has a brass combination dial. Nothing on their screen says what to dial.',
      `Engraved inside this page: "${p.q}."` ] };
    case 'wires': return { title: 'Tangled lights', lines: [
      'Have The Front describe their light strands, top to bottom. Do not show them this page. Use the first rule that fits:',
      ...WIRE_RULES.map((t, i) => `${i + 1}. ${t}`),
      ...(exception ? [`Family note: ${exception.text}`] : []) ] };
    case 'photo': return { title: 'Family photo', lines: [
      'The Base is unscrambling an old family photo. This is what it looks like when it is done.' ], image: p.src };
    default: return null;
  }
}
