// Game layout, built-in Christmas trivia, and per-team puzzle generation.
import { rng } from './rng.js';

// Each player holds one side of the box. The Lid is the finale the whole team opens together.
export const FACES = {
  A: { name: 'The Front', short: 'Front' },
  B: { name: 'The Right', short: 'Right' },
  C: { name: 'The Back', short: 'Back' },
  D: { name: 'The Left', short: 'Left' }
};

export const TEAM_NAMES = ['Candy Cane', 'Gingerbread', 'Mistletoe', 'Snowflake', 'Jingle Bell', 'Nutcracker'];

export const TAGS = ['TINSEL', 'HOLLY', 'COCOA', 'SLEIGH', 'GARLAND', 'MITTEN', 'CAROL', 'WREATH', 'FROST', 'CANDLE', 'RIBBON', 'NOEL'];

// Each side has a panel (open from the start) and a drawer. Solving your panel slides open a
// TEAMMATE's drawer: Front panel opens the Right drawer, Right → Back, Back → Left, Left → Front.
// When all 8 are solved, the Lid dial (the family question) opens the box.
export const DEFAULT_LAYOUT = [
  { id: 'A1', face: 'A', type: 'star', helpers: ['D'], stage: 'Panel' },
  { id: 'B1', face: 'B', type: 'knot', helpers: ['A'], stage: 'Panel' },
  { id: 'C1', face: 'C', type: 'lights', helpers: ['B'], stage: 'Panel' },
  { id: 'D1', face: 'D', type: 'globe', helpers: ['C'], stage: 'Panel' },
  { id: 'B2', face: 'B', type: 'merge', helpers: [], stage: 'Drawer', after: 'A1' },
  { id: 'C2', face: 'C', type: 'maze', helpers: ['D'], stage: 'Drawer', after: 'B1' },
  { id: 'D2', face: 'D', type: 'photo', helpers: ['A'], stage: 'Drawer', after: 'C1' },
  { id: 'A2', face: 'A', type: 'wires', helpers: ['B', 'C', 'D'], stage: 'Drawer', after: 'D1' }
];

export const LOCK_TITLES = {
  star: 'Golden charms', knot: 'Ornament hunt', timeline: 'Family timeline', drawer: 'Secret drawer', maze: 'Marble maze', globe: 'Snow globe',
  dial: 'Year dial', lights: 'Light-up sequence', lid: 'The Lid', wires: 'Tangled lights', merge: 'Christmas 2048', photo: 'Picture puzzle'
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
  { q: 'The toy Arnold Schwarzenegger hunts for in Jingle All the Way', a: 'Turbo-Man', wrong: ['Buzz Lightyear', 'Power Ranger', 'Action Man'] },
  { q: "Rudolph's father in the 1964 TV special", a: 'Donner', wrong: ['Comet', 'Blitzen', 'Dasher'] },
  { q: 'What the Grinch dresses his dog Max up as', a: 'Reindeer', wrong: ['Elf', 'Snowman', 'Angel'] },
  { q: "Kevin's brother with the pet tarantula in Home Alone", a: 'Buzz', wrong: ['Jeff', 'Fuller', 'Rod'] },
  { q: "Ralphie's little brother in A Christmas Story", a: 'Randy', wrong: ['Flick', 'Schwartz', 'Farkus'] },
  { q: "George Bailey's youngest daughter in It's a Wonderful Life", a: 'Zuzu', wrong: ['Janie', 'Mary', 'Violet'] },
  { q: 'The little Who who catches the Grinch taking the tree', a: 'Cindy Lou', wrong: ['Martha May', 'Betty Lou', 'Mary Lou'] },
  { q: "Clark Griswold's cousin who shows up in an RV", a: 'Eddie', wrong: ['Frank', 'Art', 'Lewis'] },
  { q: 'The villain in Die Hard', a: 'Hans Gruber', wrong: ['Karl', 'Ellis', 'Al Powell'] },
  { q: "Scott Calvin's son in The Santa Clause", a: 'Charlie', wrong: ['Bernard', 'Neal', 'Tommy'] },
  { q: 'The head elf in The Santa Clause', a: 'Bernard', wrong: ['Judy', 'Curtis', 'Neal'] },
  { q: 'What brings Frosty the Snowman to life', a: 'A magic hat', wrong: ['A scarf', 'A broom', 'A pipe'] },
  { q: 'The narrator of the 1966 How the Grinch Stole Christmas!', a: 'Boris Karloff', wrong: ['Vincent Price', 'Bela Lugosi', 'Burl Ives'] },
  { q: 'The department store where Buddy gets a job in Elf', a: 'Gimbels', wrong: ["Macy's", 'Woolworth', 'Sears'] },
  { q: "Buddy's dad's first name in Elf", a: 'Walter', wrong: ['Frank', 'Leon', 'Miles'] },
  { q: 'Who plays Buddy in Elf', a: 'Will Ferrell', wrong: ['Jim Carrey', 'Jack Black', 'Adam Sandler'] },
  { q: 'Who plays the Grinch in the 2000 live-action movie', a: 'Jim Carrey', wrong: ['Will Ferrell', 'Steve Martin', 'Mike Myers'] },
  { q: 'Who plays Clark Griswold in Christmas Vacation', a: 'Chevy Chase', wrong: ['Steve Martin', 'Bill Murray', 'Dan Aykroyd'] },
  { q: 'Who plays Harry, the shorter burglar, in Home Alone', a: 'Joe Pesci', wrong: ['Danny DeVito', 'Daniel Stern', 'Bob Hoskins'] },
  { q: "The 'major award' Ralphie's dad wins in A Christmas Story", a: 'A leg lamp', wrong: ['A trophy', 'A clock', 'A turkey'] },
  { q: "What Flick's tongue gets stuck to in A Christmas Story", a: 'A flagpole', wrong: ['A mailbox', 'A lamppost', 'A fence'] },
  { q: 'The animal that bursts out of the Christmas tree in Christmas Vacation', a: 'Squirrel', wrong: ['Raccoon', 'Cat', 'Possum'] },
  { q: "John McClane's wife in Die Hard", a: 'Holly', wrong: ['Ellen', 'Grace', 'Karen'] },
  { q: 'The city where Die Hard takes place', a: 'Los Angeles', wrong: ['Chicago', 'Denver', 'Houston'] },
  { q: "The banker who wants to ruin George Bailey in It's a Wonderful Life", a: 'Mr. Potter', wrong: ['Mr. Gower', 'Mr. Martini', 'Mr. Welch'] },
  { q: "Scrooge's clerk in A Christmas Carol", a: 'Bob Cratchit', wrong: ['Fezziwig', 'Fred', 'Topper'] },
  { q: "Scrooge's kind old boss from his youth", a: 'Fezziwig', wrong: ['Cratchit', 'Topper', 'Dilber'] },
  { q: "Jack Skellington's ghost dog", a: 'Zero', wrong: ['Bones', 'Spooky', 'Shadow'] },
  { q: 'The Abominable Snow Monster in the Rudolph TV special', a: 'Bumble', wrong: ['Yukon', 'Grumble', 'Frost'] },
  { q: 'The doe who likes Rudolph in the 1964 TV special', a: 'Clarice', wrong: ['Clara', 'Cupid', 'Daisy'] },
  { q: 'The town where the Whos live', a: 'Whoville', wrong: ['Whoburg', 'Snowtown', 'Merryville'] },
  { q: 'Who recites the Christmas story in A Charlie Brown Christmas', a: 'Linus', wrong: ['Lucy', 'Schroeder', 'Snoopy'] },
  { q: 'Who first sang Santa Baby in 1953', a: 'Eartha Kitt', wrong: ['Peggy Lee', 'Doris Day', 'Ella Fitzgerald'] },
  { q: 'The band behind Little Saint Nick', a: 'Beach Boys', wrong: ['Beatles', 'Monkees', 'Ronettes'] },
  { q: 'Who sings Wonderful Christmastime', a: 'Paul McCartney', wrong: ['John Lennon', 'Elton John', 'Rod Stewart'] },
  { q: 'Who sings Christmas (Baby Please Come Home)', a: 'Darlene Love', wrong: ['Ronnie Spector', 'Brenda Lee', 'Diana Ross'] }
];

// Number trivia for the snow globe.
export const NUMBER_TRIVIA = [
  { q: "How many reindeer are named in 'Twas the Night Before Christmas", a: 8 },
  { q: "How many sizes the Grinch's heart grew", a: 3 },
  { q: 'How many spirits visit Scrooge, not counting Marley', a: 3 },
  { q: 'The street number in Miracle on 34th Street', a: 34 },
  { q: 'How old Kevin is in Home Alone', a: 8 },
  { q: "How many reindeer pull Santa's sleigh in the Rudolph TV special, counting Rudolph", a: 9 },
  { q: 'How many years Jacob Marley has been dead when A Christmas Carol begins', a: 7 },
  { q: 'How many points a snowflake has', a: 6 },
  { q: 'How many gifts the Wise Men brought', a: 3 },
  { q: 'The date of Christmas in December', a: 25 },
  { q: 'How many Home Alone movies Macaulay Culkin starred in', a: 2 }
];

// Seven steps up to Santa (the 128 tile in regular 2048).
// Four-digit Christmas years for the year dial (release years).
export const YEAR_TRIVIA = [
  { q: 'The year Home Alone came out', a: '1990' },
  { q: 'The year Elf came out', a: '2003' },
  { q: 'The year A Christmas Story came out', a: '1983' },
  { q: "The year It's a Wonderful Life came out", a: '1946' },
  { q: 'The year Die Hard came out', a: '1988' },
  { q: "The year National Lampoon's Christmas Vacation came out", a: '1989' },
  { q: 'The year The Santa Clause came out', a: '1994' },
  { q: 'The year The Polar Express came out', a: '2004' },
  { q: 'The year Love Actually came out', a: '2003' },
  { q: 'The year The Nightmare Before Christmas came out', a: '1993' }
];

export const MERGE_TIERS = ['Tree', 'Gift', 'Snowman', 'Reindeer', 'Sleigh', 'Mrs. Claus', 'Santa'];

export async function loadContent(family) {
  const res = await fetch(`content/${family}.json`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Could not load content/' + family + '.json');
  const c = await res.json();
  c.layout = c.layout || DEFAULT_LAYOUT;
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

// Tangled lights: 5 strands, top to bottom, each with a row of colored bulbs (some dark).
// The plugger sees the lights; teammates hold clues about the one strand to plug in. EVERY clue is
// true of that strand, and only that strand fits them all. Clues are mostly about the bulbs.
const POS = ['top', 'second', 'middle', 'fourth', 'bottom'];
const BULB_COLORS = ['Red', 'Gold', 'Blue', 'Green', 'White'];
function wireClues(strands) {
  const n = strands.length;
  const cands = [];
  const add = (text, test, kind = 'bulb') => cands.push({ text, test, kind });
  const lit = (s) => s.bulbs.filter((b) => !b.dark);
  const count = (s, c) => lit(s).filter((b) => b.color === c).length;
  const darkN = (s) => s.bulbs.filter((b) => b.dark).length;
  for (let k = 3; k <= 6; k++) add(`It has exactly ${k} bulbs, counting dark ones.`, (i) => strands[i].bulbs.length === k);
  add('It has 5 or more bulbs, counting dark ones.', (i) => strands[i].bulbs.length >= 5);
  add('It has 4 bulbs or fewer, counting dark ones.', (i) => strands[i].bulbs.length <= 4);
  add('It has an even number of lit bulbs.', (i) => lit(strands[i]).length % 2 === 0);
  add('It has an odd number of lit bulbs.', (i) => lit(strands[i]).length % 2 === 1);
  BULB_COLORS.forEach((c) => {
    const lc = c.toLowerCase();
    add(`It has at least one lit ${lc} bulb.`, (i) => count(strands[i], c) >= 1);
    add(`It has no lit ${lc} bulbs.`, (i) => count(strands[i], c) === 0);
    add(`It has two or more lit ${lc} bulbs.`, (i) => count(strands[i], c) >= 2);
    add(`Its first bulb on the left is ${lc} and lit.`, (i) => !strands[i].bulbs[0].dark && strands[i].bulbs[0].color === c);
    add(`Its last bulb on the right is not ${lc}.`, (i) => { const b = strands[i].bulbs.at(-1); return b.dark || b.color !== c; });
  });
  [['Red', 'Green'], ['Gold', 'Blue'], ['White', 'Red'], ['Blue', 'Green'], ['Gold', 'White']].forEach(([x, y]) => {
    add(`It has more lit ${x.toLowerCase()} bulbs than lit ${y.toLowerCase()} bulbs.`, (i) => count(strands[i], x) > count(strands[i], y));
  });
  add('It has at least one dark bulb.', (i) => darkN(strands[i]) >= 1);
  add('Every one of its bulbs is lit.', (i) => darkN(strands[i]) === 0);
  add('It has exactly one dark bulb.', (i) => darkN(strands[i]) === 1);
  add('Its lit bulbs are all different colors.', (i) => { const c = lit(strands[i]).map((b) => b.color); return new Set(c).size === c.length; });
  add('Two lit bulbs of the same color sit right next to each other on it.', (i) => strands[i].bulbs.some((b, k) => k > 0 && !b.dark && !strands[i].bulbs[k - 1].dark && b.color === strands[i].bulbs[k - 1].color));
  add('It has more lit bulbs than the strand directly above it.', (i) => i > 0 && lit(strands[i]).length > lit(strands[i - 1]).length, 'pos');
  add('It has fewer lit bulbs than the strand directly below it.', (i) => i < n - 1 && lit(strands[i]).length < lit(strands[i + 1]).length, 'pos');
  add('A strand touching it, above or below, has a dark bulb.', (i) => (i > 0 && darkN(strands[i - 1])) || (i < n - 1 && darkN(strands[i + 1])), 'pos');
  add('It is not the top strand or the bottom strand.', (i) => i > 0 && i < n - 1, 'pos');
  return cands;
}
function makeWires(r) {
  for (let tries = 0; tries < 3000; tries++) {
    const strands = [0, 1, 2, 3, 4].map(() => {
      const len = 3 + r.int(4);
      return { bulbs: Array.from({ length: len }, () => ({ color: r.pick(BULB_COLORS), dark: false })) };
    });
    // 3-5 dark bulbs spread over the strands.
    for (let k = 3 + r.int(3); k > 0; k--) { const s = r.pick(strands); r.pick(s.bulbs).dark = true; }
    if (strands.some((s) => s.bulbs.every((b) => b.dark))) continue;
    const answer = r.int(5);
    const ok = (c) => [0, 1, 2, 3, 4].filter((i) => c.test(i)).length >= 2; // no single clue gives it away
    const cands = wireClues(strands).filter((c) => c.test(answer) && ok(c));
    // Bulb clues first; at most one position clue.
    // One clue per kind of clue (so it isn't all "has a red bulb"), kinds in random order.
    const fam = new Map();
    r.shuffle(cands).forEach((c) => { const k = c.text.replace(/red|gold|blue|green|white|\d/g, '_'); if (!fam.has(k)) fam.set(k, c); });
    const picks = [...fam.values()];
    const order = [...r.shuffle(picks.filter((c) => c.kind === 'bulb')), ...r.shuffle(picks.filter((c) => c.kind === 'pos')).slice(0, 1)];
    let left = [0, 1, 2, 3, 4];
    const chosen = [];
    for (const c of order) {
      const next = left.filter((i) => c.test(i));
      if (next.length < left.length) { chosen.push(c); left = next; }
      if (left.length === 1) break;
    }
    if (left.length !== 1 || chosen.length < 3 || chosen.length > 5) continue;
    // Every clue must matter: leave out any one (or more) and at least two strands still fit.
    const fits = (cs) => [0, 1, 2, 3, 4].filter((i) => cs.every((c) => c.test(i))).length;
    let needed = true;
    for (let mask = 1; mask < (1 << chosen.length) - 1 && needed; mask++) {
      if (fits(chosen.filter((_, k) => mask & (1 << k))) < 2) needed = false;
    }
    if (!needed) continue;
    return { strands, answer, clues: r.shuffle(chosen).map((c) => c.text) };
  }
  const strands = [0, 1, 2, 3, 4].map((i) => ({ bulbs: BULB_COLORS.slice(0, 3 + (i % 3)).map((color, k) => ({ color, dark: k === i % 2 })) }));
  return { strands, answer: 2, clues: ['It is not the top strand or the bottom strand.', 'It has exactly 5 bulbs, counting dark ones.', 'It has at least one lit gold bulb.'] };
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
      // Four trivia questions with short answers; their answers are tapped in order among 9 word studs.
      const short = CHOICE_TRIVIA.filter((t) => t.a.length <= 12);
      const qs = [];
      while (qs.length < 4) { const t = pickFresh(short.filter((x) => !qs.some((y) => y.a === x.a)), 'star' + qs.length); qs.push(t); }
      p.path = qs.map((t) => t.a);
      p.pathQs = qs.map((t) => t.q);
      const decoys = lr.shuffle([...new Set(qs.flatMap((t) => t.wrong).filter((w) => w.length <= 12 && !p.path.includes(w)))]).slice(0, 5);
      p.studs = lr.shuffle([...p.path, ...decoys]);
    } else if (L.type === 'knot') {
      const q = pools.smallNumbers[teamIndex] || pickFresh(NUMBER_TRIVIA, 'orn');
      const a = Number(q.a);
      const lo = Math.max(0, a - lr.int(9));
      const nums = Array.from({ length: 12 }, (_, k) => lo + k);
      p.q = q.q; p.a = a; p.knots = lr.shuffle(nums);
    } else if (L.type === 'maze') {
      const t = pools.choices[teamIndex] || pickFresh(CHOICE_TRIVIA, 'maze');
      p.q = t.q; p.a = t.a; p.exits = lr.shuffle([t.a, ...t.wrong.slice(0, 3)]); p.mazeSeed = seed + ':maze';
    } else if (L.type === 'globe') {
      const t = pickFresh(CHOICE_TRIVIA.filter((x) => x.a.length <= 14), 'globe');
      p.q = t.q; p.a = t.a; p.options = lr.shuffle([t.a, ...lr.shuffle(t.wrong).slice(0, 2)]);
    } else if (L.type === 'dial') {
      const q = pickFresh(YEAR_TRIVIA, 'year');
      p.q = q.q; p.a = String(q.a).replace(/\D/g, '');
    } else if (L.type === 'wires') {
      Object.assign(p, makeWires(lr));
    } else if (L.type === 'lights') {
      // Six colored lights; three rounds of 4, 5 and 6 flashes. The rule (skip one color, or tap
      // another color in its place) is only on a teammate's manual page.
      const cols = ['Red', 'Gold', 'Blue', 'Green', 'White', 'Purple'];
      const color = lr.pick(cols);
      p.rule = lr.int(2) ? { kind: 'skip', color } : { kind: 'swap', color, to: lr.pick(cols.filter((c) => c !== color)) };
      p.rounds = [4, 5, 6].map((len) => {
        const seq = [];
        for (let k = 0; k < len; k++) { let c; do { c = lr.pick(cols); } while (c === seq[k - 1]); seq.push(c); }
        if (!seq.includes(color)) { let k = 1 + lr.int(len - 1); seq[k] = color; if (seq[k - 1] === color || seq[k + 1] === color) seq[k] = color; }
        return seq;
      });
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
  // The Lid: the family question, shown to everyone at the end.
  const fam = pools.years[0] || { q: 'The year this game was made', a: '2026' };
  plan.LID = { q: fam.q, a: String(fam.a).replace(/\D/g, ''), showQ: true };
  return plan;
}

// Text for the helper's manual page.
export function manualPage(L, p, content, viewerFaces) {
  const exception = content.wireException;
  switch (L.type) {
    case 'star': return { title: 'Golden charms', lines: [
      `${FACES[L.face].name} has 9 Christmas-shaped gold charms, each engraved with a name or word. Work out these four answers and have them tap the charms in this order:`,
      ...p.pathQs.map((q, i) => `${i + 1}. ${q}`) ] };
    case 'knot': return { title: 'Ornament hunt', lines: [
      `${FACES[L.face].name} has a tree with 12 numbered ornaments. The right one opens the panel when held for 2 seconds.`,
      `Hold the ornament numbered with: ${p.q}.` ] };
    case 'drawer': {
      const how = { left: ['to the left', 'swipe left'], right: ['to the right', 'swipe right'], away: ['forward, top away from them', 'swipe up'], toward: ['back, top toward them', 'swipe down'] }[p.dir];
      return { title: 'Secret drawer', lines: [
        'The Front has a hidden drawer with a brass key inside. The Lid needs that key.',
        `Tell them to tip their phone ${how[0]} and hold it there. (Or, if tilting is off: ${how[1]} across the panel.)`,
        'Tipping the wrong way just rattles the drawer.' ] };
    }
    case 'maze': return { title: 'Marble maze', lines: [
      `${FACES[L.face].name} has a maze with a colored exit in each corner. Their screen lists the answer that goes with each color.`,
      `The right exit: ${p.q}.` ] };
    case 'globe': return { title: 'Snow globe', lines: [
      `${FACES[L.face].name} has a snow globe. After a good shake, three words show through the snow.`,
      `The right word: ${p.q}.` ] };
    case 'lights': return { title: 'Light-up sequence', lines: [
      `${FACES[L.face].name} has six Christmas lights that flash a pattern: three rounds, each longer. They repeat each pattern by tapping the lights.`,
      p.rule.kind === 'skip'
        ? `The catch: whenever the ${p.rule.color.toLowerCase()} light flashes, they must NOT tap it. Skip it and tap every other light in order.`
        : `The catch: whenever the ${p.rule.color.toLowerCase()} light flashes, they must tap the ${p.rule.to.toLowerCase()} light instead. Every other light is tapped as it flashed.`,
      'Tell them before they start. A wrong tap makes them start the round over.' ] };
    case 'dial': return { title: 'Year dial', lines: [
      `${FACES[L.face].name} has a brass dial that takes a four-digit year. Nothing on their screen says which year.`,
      `Engraved inside this page: "${p.q}."` ] };
    case 'wires': {
      // Clues are dealt round-robin to the helper sides, so several teammates each hold a few.
      const mine = p.clues.map((t, i) => ({ t, n: i + 1, face: L.helpers[i % L.helpers.length] }))
        .filter((c) => !viewerFaces || viewerFaces.includes(c.face));
      return { title: 'Tangled lights', lines: [
        `${FACES[L.face].name} has five light strands and must plug in the one that powers the latch. ${mine.length === p.clues.length ? `You hold all ${p.clues.length} clues.` : `You hold ${mine.length} clue${mine.length === 1 ? '' : 's'} out of ${p.clues.length}; teammates hold the rest.`} Every clue is true of the right strand.`,
        ...mine.map((c) => `Clue ${c.n}: ${c.t}`),
        "Have them describe each strand's bulbs top to bottom (colors, how many, which are dark), then put all the clues together. Only one strand fits them all." ] };
    }
    case 'photo': return { title: 'Picture puzzle', lines: [
      `${FACES[L.face].name} is sliding a scrambled Christmas picture back together. This is what it looks like when it's done.` ], image: p.src };
    default: return null;
  }
}
