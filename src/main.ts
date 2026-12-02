import './style.css';

// ---------------------------------------------------------------------------
// Sweater geometry: a grid of knit stitches, mirrored around the middle.
// ---------------------------------------------------------------------------

const W = 70;
const H = 66;
const MID = (W - 1) / 2;
const CW = 12; // stitch width in scene px
const CH = 11; // stitch height
const SW = W * CW;
const SH = H * CH;
const SCENE_W = 1000;
const SCENE_H = 980;
const OX = (SCENE_W - SW) / 2;
const OY = 206;
const SLEEVE_END = 50;

const NONE = 0;
const KNIT = 1;
const RIB = 2;

function cellKind(c: number, r: number): number {
  const d = Math.abs(c - MID);
  const m = c <= MID ? c : W - 1 - c;
  const ny = r - 0.5;
  const hole = (d / 7.5) ** 2 + (ny / 5) ** 2 < 1;
  if (hole) return NONE;
  const collar = (d / 10) ** 2 + (ny / 7.4) ** 2 < 1;
  if (m >= 19) {
    const top = 2 + Math.max(0, d - 9) * 0.25;
    if (r < top || r >= H) return NONE;
    if (collar || r >= H - 5) return RIB;
    return KNIT;
  }
  if (r > SLEEVE_END) return NONE;
  const outer = 17 - (r - 4) * 0.36;
  const inner = r < 20 ? 19 : 19 - (r - 20) * 0.33;
  const top = 3.6 + (19 - m) * 0.2;
  if (r < top || m < outer || m >= inner) return NONE;
  return r > SLEEVE_END - 5 ? RIB : KNIT;
}

const kind = new Uint8Array(W * H);
for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) kind[r * W + c] = cellKind(c, r);
const inside = (c: number, r: number): boolean => c >= 0 && r >= 0 && c < W && r < H && kind[r * W + c] !== NONE;

// ---------------------------------------------------------------------------
// Yarn, motifs, bands
// ---------------------------------------------------------------------------

const YARN = [
  '#c62032', '#7c1222', '#f07aa8', '#f08a24', '#e8b230', '#9ccc3a', '#1f7a3e', '#0f4a2a',
  '#7fb8e0', '#1d2f5e', '#6b3fa0', '#7a4a2a', '#f3efe4', '#9a9aa3', '#1c1a1f', '#3ec6b8',
];
const YARN_NAMES = [
  'Santa red', 'Mulled wine', 'Bubblegum', 'Satsuma', 'Tinsel gold', 'Elf lime', 'Fir green', 'Deep pine',
  'Ice blue', 'Midnight', 'Plum', 'Gingerbread', 'Snow', 'Slush', 'Coal', 'Mint',
];
const Y = { red: 0, wine: 1, pink: 2, orange: 3, gold: 4, lime: 5, green: 6, pine: 7, ice: 8, navy: 9, plum: 10, brown: 11, white: 12, grey: 13, coal: 14, mint: 15 };
const FIXED: Record<string, number> = { r: Y.red, g: Y.green, w: Y.white, y: Y.gold, b: Y.brown, k: Y.coal, p: Y.pink, n: Y.navy, o: Y.orange };

interface Motif {
  name: string;
  rows: string[];
  eye?: [number, number]; // a spot for a googly eye (and its mirror)
  nose?: [number, number]; // a spot for a pom-pom nose
}

const MOTIFS: Motif[] = [
  {
    name: 'Reindeer',
    rows: [
      'x.x.x..........',
      '.xxx...........',
      '..x.x..........',
      '...xx..........',
      '...xxx.........',
      '..xxkx.........',
      '.rxxxx.........',
      '....xxxxxxxxx.x',
      '....xxxxxxxxxx.',
      '....xxxxxxxxxx.',
      '....xx.x...xxx.',
      '....x..x...x..x',
      '....x..x...x..x',
    ],
    eye: [4, 5],
    nose: [1, 6],
  },
  {
    name: 'Tree',
    rows: [
      '....y....',
      '...yyy...',
      '....x....',
      '...xxx...',
      '..xxrxx..',
      '...xxx...',
      '..xxxxx..',
      '.xxwxxyx.',
      '..xxxxx..',
      '.xxxxxxx.',
      'xxyxxxrxx',
      '....b....',
      '...bbb...',
    ],
  },
  {
    name: 'Snowflake',
    rows: [
      '....x....',
      '.x..x..x.',
      '..x.x.x..',
      '...xxx...',
      'xxxxxxxxx',
      '...xxx...',
      '..x.x.x..',
      '.x..x..x.',
      '....x....',
    ],
  },
  {
    name: 'Cat',
    rows: [
      'x.......x',
      'xx.....xx',
      'xxxxxxxxx',
      'xyyxxxyyx',
      'xykxxxkyx',
      'xxxxpxxxx',
      'wxxkxkxxw',
      '.xxxxxxx.',
      '..xxxxx..',
    ],
    eye: [2, 4],
    nose: [4, 5],
  },
  {
    name: 'Snowman',
    rows: [
      '..kkk..',
      '..kkk..',
      '.kkkkk.',
      '..www..',
      '..kwk..',
      '..wwo..',
      '.rrrrr.',
      'wwwrwww',
      'wwwkwww',
      'wwwwwww',
      '.wwkww.',
    ],
    eye: [2, 4],
  },
  {
    name: 'Ginger',
    rows: [
      '...bbb...',
      '..bwbwb..',
      '..bbbbb..',
      '...bwb...',
      'bbbbbbbbb',
      'w.bbrbb.w',
      '..bbbbb..',
      '..bbrbb..',
      '..bb.bb..',
      '.bbb.bbb.',
    ],
    eye: [3, 1],
    nose: [4, 5],
  },
  {
    name: 'Present',
    rows: [
      '..y...y..',
      '...y.y...',
      '....y....',
      'xxxxyxxxx',
      'xxxxyxxxx',
      'yyyyyyyyy',
      'xxxxyxxxx',
      'xxxxyxxxx',
      'xxxxyxxxx',
    ],
  },
  {
    name: 'Heart',
    rows: ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'],
  },
  {
    name: 'Star',
    rows: ['...x...', '...x...', 'xxxxxxx', '.xxxxx.', '..xxx..', '.xx.xx.', '.x...x.'],
  },
  {
    name: 'Cane',
    rows: ['.rwr.', 'w...w', 'r...r', '....w', '....r', '....w', '....r', '....w', '....r'],
  },
  {
    name: 'Pudding',
    rows: ['...g.g...', '....r....', '..wwwww..', '.wwbwwww.', 'bbbbbbbbb', 'bkbbbbkbb', 'bbbbkbbbb', '.bkbbbbb.', '..bbbbb..'],
  },
  {
    name: 'HO HO HO',
    rows: [
      'x.x.xxx..x.x.xxx..x.x.xxx',
      'x.x.x.x..x.x.x.x..x.x.x.x',
      'xxx.x.x..xxx.x.x..xxx.x.x',
      'x.x.x.x..x.x.x.x..x.x.x.x',
      'x.x.xxx..x.x.xxx..x.x.xxx',
    ],
  },
];

interface Band {
  name: string;
  h: number;
  on: (i: number, j: number) => boolean;
}

const BANDS: Band[] = [
  { name: 'Zigzag', h: 5, on: (i, j) => j === Math.abs((i % 8) - 4) },
  { name: 'Diamonds', h: 7, on: (i, j) => { const d = Math.abs((i % 8) - 4) + Math.abs(j - 3); return d === 3 || d === 0; } },
  { name: 'Checks', h: 4, on: (i, j) => (Math.floor(i / 2) + Math.floor(j / 2)) % 2 === 0 },
  { name: 'Crosses', h: 3, on: (i, j) => (i % 4 === 1) || (j === 1 && i % 4 !== 3) },
  { name: 'Trees', h: 6, on: (i, j) => { const x = Math.abs((i % 6) - 2.5); return j < 5 ? x <= j * 0.6 && x < 2.5 : x < 1; } },
  { name: 'Flakes', h: 5, on: (i, j) => { const x = (i % 6) - 2, y = j - 2; return x !== 3 && ((x === 0 || y === 0) ? Math.abs(x) + Math.abs(y) <= 2 : Math.abs(x) === Math.abs(y) && Math.abs(x) === 1); } },
  { name: 'Waves', h: 4, on: (i, j) => j === Math.round(1.5 + 1.5 * Math.sin((i * Math.PI) / 3)) },
  { name: 'Stripe', h: 2, on: () => true },
];

type DecorKind = 'pompom' | 'bulb' | 'bell' | 'googly' | 'star' | 'bow';
interface Decor {
  k: DecorKind;
  x: number; // sweater px
  y: number;
  col: number;
  s?: number; // lights string id
  seed: number;
}
const DECOR_LIST: { k: DecorKind | 'lights'; name: string; ic: string }[] = [
  { k: 'lights', name: 'Lights', ic: '💡' },
  { k: 'pompom', name: 'Pom-pom', ic: '🧶' },
  { k: 'googly', name: 'Googly eye', ic: '👀' },
  { k: 'bell', name: 'Bell', ic: '🔔' },
  { k: 'star', name: 'Felt star', ic: '⭐' },
  { k: 'bow', name: 'Bow', ic: '🎀' },
];
const BULB_COLS = ['#ff3b4e', '#ffd23f', '#3be36b', '#4fb3ff', '#ff7ae0', '#ff9a2e'];

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

type Tool = 'knit' | 'fill' | 'motif' | 'band' | 'decor' | 'unpick';
const grid = new Uint8Array(W * H);
let decor: Decor[] = [];
let base = Y.red;
let name = 'The Festive Regret';
let tool: Tool = 'knit';
let colour = Y.white;
let brush = 1;
let mirror = true;
let wear = true;
let motifIx = 0;
let mscale = 1;
let bandIx = 0;
let decorIx = 0;
let stringId = 1;
const undo: { g: Uint8Array; d: Decor[]; b: number }[] = [];

const rand = (a: number, b: number): number => a + Math.random() * (b - a);
const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)] as T;

function snapshot(): void {
  undo.push({ g: grid.slice(), d: decor.map((d) => ({ ...d })), b: base });
  if (undo.length > 60) undo.shift();
}

function doUndo(): void {
  const s = undo.pop();
  if (!s) return;
  grid.set(s.g);
  decor = s.d;
  base = s.b;
  changed();
}

// ---------------------------------------------------------------------------
// Editing
// ---------------------------------------------------------------------------

function setCell(c: number, r: number, col: number): void {
  if (inside(c, r)) grid[r * W + c] = col;
}

function paintAt(c: number, r: number, col: number): void {
  const rad = brush - 1;
  for (let dy = -rad; dy <= rad; dy++)
    for (let dx = -rad; dx <= rad; dx++) {
      if (dx * dx + dy * dy > rad * rad + rad) continue;
      setCell(c + dx, r + dy, col);
      if (mirror) setCell(W - 1 - (c + dx), r + dy, col);
    }
}

function motifCells(m: Motif, c: number, r: number, flip: boolean): { c: number; r: number; col: number }[] {
  const out: { c: number; r: number; col: number }[] = [];
  const h = m.rows.length;
  const w = m.rows[0]?.length ?? 0;
  const s = mscale;
  const c0 = c - Math.floor((w * s) / 2);
  const r0 = r - Math.floor((h * s) / 2);
  for (let j = 0; j < h; j++) {
    const row = m.rows[j] ?? '';
    for (let i = 0; i < w; i++) {
      const ch = row[flip ? w - 1 - i : i] ?? '.';
      if (ch === '.') continue;
      const col = ch === 'x' ? colour : FIXED[ch];
      if (col === undefined) continue;
      for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) out.push({ c: c0 + i * s + a, r: r0 + j * s + b, col });
    }
  }
  return out;
}

function motifPoint(m: Motif, c: number, r: number, p: [number, number]): { x: number; y: number } {
  const w = m.rows[0]?.length ?? 0;
  const c0 = c - Math.floor((w * mscale) / 2);
  const r0 = r - Math.floor((m.rows.length * mscale) / 2);
  return { x: (c0 + (p[0] + 0.5) * mscale) * CW, y: (r0 + (p[1] + 0.5) * mscale) * CH };
}

function stampMotif(m: Motif, c: number, r: number): void {
  for (const p of motifCells(m, c, r, false)) setCell(p.c, p.r, p.col);
  const w = (m.rows[0]?.length ?? 0) * mscale;
  const mc = W - 1 - c + (w % 2 === 0 ? 1 : 0);
  if (mirror && Math.abs(c - MID) > w / 2) for (const p of motifCells(m, mc, r, true)) setCell(p.c, p.r, p.col);
}

function bandCells(b: Band, r: number): { c: number; r: number }[] {
  const out: { c: number; r: number }[] = [];
  const r0 = r - Math.floor(b.h / 2);
  for (let j = 0; j < b.h; j++)
    for (let c = 0; c < W; c++) {
      const i = Math.floor(Math.abs(c - MID));
      if (b.on(i, j) && inside(c, r0 + j)) out.push({ c, r: r0 + j });
    }
  return out;
}

function fillAt(c: number, r: number, col: number): void {
  if (!inside(c, r)) return;
  const from = grid[r * W + c];
  if (from === col) return;
  const stack = [r * W + c];
  while (stack.length) {
    const i = stack.pop() as number;
    if (grid[i] !== from || kind[i] === NONE) continue;
    grid[i] = col;
    const x = i % W;
    if (x > 0) stack.push(i - 1);
    if (x < W - 1) stack.push(i + 1);
    if (i >= W) stack.push(i - W);
    if (i < W * (H - 1)) stack.push(i + W);
  }
}

function addDecor(k: DecorKind, x: number, y: number, col: number, s?: number): void {
  const seed = Math.random();
  decor.push({ k, x, y, col, s, seed });
  if (mirror && Math.abs(x - SW / 2) > 14) decor.push({ k, x: SW - x, y, col, s: s === undefined ? undefined : -s, seed: seed + 0.5 });
}

function unpickAt(c: number, r: number, x: number, y: number): void {
  paintAt(c, r, base);
  const before = decor.length;
  decor = decor.filter((d) => {
    const hit = Math.hypot(d.x - x, d.y - y) < 20 || (mirror && Math.hypot(d.x - (SW - x), d.y - y) < 20);
    return !hit;
  });
  if (decor.length !== before) sfx.pop(0.6);
}

// ---------------------------------------------------------------------------
// Generator: "make it uglier"
// ---------------------------------------------------------------------------

const ADJ = ['Festive', 'Questionable', 'Itchy', 'Blinding', 'Regrettable', 'Jolly', 'Unhinged', 'Merry', 'Lumpy', 'Glorious', 'Tragic', 'Overstuffed', 'Radioactive', 'Sparkly', 'Forbidden', 'Nana-Approved'];
const NOUN = ['Regret', 'Reindeer Incident', 'Cardigan of Doom', 'Jingle Disaster', 'Fleece Navidad', 'Yule Mistake', "Grandma's Revenge", 'Sleigh Wreck', 'Tinsel Tantrum', 'Cocoa Catastrophe', 'Knitmare', 'Elf Crime', 'Mistletoe Malfunction', 'Office Party', 'Holly Folly'];
const newName = (): string => `The ${pick(ADJ)} ${pick(NOUN)}`;

function contrast(not: number[]): number {
  const options = [Y.white, Y.gold, Y.red, Y.green, Y.pink, Y.lime, Y.ice, Y.orange, Y.mint, Y.navy].filter((c) => !not.includes(c));
  return pick(options);
}

function generate(): void {
  base = pick([Y.red, Y.green, Y.navy, Y.pine, Y.wine, Y.plum, Y.red, Y.green, Y.orange, Y.mint]);
  grid.fill(base);
  const trim = contrast([base]);
  for (let i = 0; i < W * H; i++) if (kind[i] === RIB) grid[i] = trim;
  const keep = colour;
  // bands
  const rows = [10, 41, 55];
  for (const r of rows) {
    if (r === 55 && Math.random() < 0.3) continue;
    const b = pick(BANDS.slice(0, 7));
    const col = contrast([base]);
    for (const p of bandCells(b, r)) grid[p.r * W + p.c] = col;
    if (Math.random() < 0.6) {
      const s = BANDS[7] as Band;
      for (const p of bandCells(s, r - Math.ceil(b.h / 2) - 1)) grid[p.r * W + p.c] = trim;
      for (const p of bandCells(s, r + Math.ceil(b.h / 2) + 1)) grid[p.r * W + p.c] = trim;
    }
  }
  // hero motif
  const hero = pick(MOTIFS.slice(0, 7));
  colour = hero.name === 'Reindeer' || hero.name === 'Cat' ? pick([Y.brown, Y.white, Y.gold, Y.grey]) : contrast([base]);
  const mirrorWas = mirror;
  const scaleWas = mscale;
  mirror = true;
  const pair = hero.rows.length > 11;
  const hc = pair ? Math.round(MID) - 9 : Math.round(MID);
  mscale = pair ? 1 : 2;
  stampMotif(hero, hc, 27);
  const eye = hero.eye ? motifPoint(hero, hc, 27, hero.eye) : null;
  const nose = hero.nose ? motifPoint(hero, hc, 27, hero.nose) : null;
  mscale = 1;
  // little ones on the sides and the sleeves
  const small = pick([MOTIFS[2], MOTIFS[7], MOTIFS[8], MOTIFS[9]]) as Motif;
  colour = contrast([base]);
  if (pair) stampMotif(small, 10, 22);
  stampMotif(small, 10, 33);
  if (Math.random() < 0.45) {
    colour = contrast([base]);
    stampMotif(MOTIFS[11] as Motif, Math.round(MID), 49);
  }
  colour = keep;
  // decorations
  decor = [];
  if (Math.random() < 0.8) {
    stringId++;
    const n = 12;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = SW * (0.3 + 0.4 * t);
      const y = 13.5 * CH + Math.sin(t * Math.PI) * 34;
      decor.push({ k: 'bulb', x, y, col: i % BULB_COLS.length, s: stringId, seed: Math.random() });
    }
  }
  const pc = contrast([base]);
  if (nose && Math.random() < 0.75) addDecor('pompom', nose.x, nose.y, Y.red);
  else if (Math.random() < 0.6) addDecor('pompom', 10 * CW + 6, 27 * CH, pc);
  if (eye && Math.random() < 0.8) {
    if (pair) addDecor('googly', eye.x, eye.y, 0);
    else decor.push({ k: 'googly', x: eye.x, y: eye.y, col: 0, seed: Math.random() });
    if (!pair) decor.push({ k: 'googly', x: SW - eye.x, y: eye.y, col: 0, seed: Math.random() });
  }
  if (Math.random() < 0.5) addDecor('bell', 5.8 * CW, (SLEEVE_END - 5) * CH, 0);
  if (Math.random() < 0.35) addDecor('bow', SW / 2, 9 * CH, Y.red);
  if (Math.random() < 0.3) addDecor('star', 23 * CW, 36 * CH, Y.gold);
  mirror = mirrorWas;
  mscale = scaleWas;
  name = newName();
}

// ---------------------------------------------------------------------------
// Ugliness
// ---------------------------------------------------------------------------

function ugliness(): { score: number; quip: string } {
  const used = new Set<number>();
  for (let i = 0; i < W * H; i++) if (kind[i] !== NONE) used.add(grid[i] as number);
  let s = used.size * 7;
  const has = (c: number): boolean => used.has(c);
  if (has(Y.red) && has(Y.green)) s += 8;
  if (has(Y.pink) && has(Y.orange)) s += 12;
  if (has(Y.lime) && has(Y.plum)) s += 10;
  if (has(Y.mint) && has(Y.wine)) s += 8;
  for (const d of decor) s += d.k === 'googly' ? 7 : d.k === 'bulb' ? 1.2 : 4;
  const score = Math.max(3, Math.min(100, Math.round(s)));
  const quips: [number, string][] = [
    [15, 'Tasteful. Suspiciously tasteful.'],
    [30, 'Your colleagues might actually compliment this.'],
    [45, 'Getting there. Add more regret.'],
    [60, 'Grandma would be proud.'],
    [75, 'Strangers will stare. Good.'],
    [90, 'The office party will talk about this for years.'],
    [101, 'Legally a hazard. Perfection.'],
  ];
  const quip = quips.find(([t]) => score < t)?.[1] ?? '';
  return { score, quip };
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

const canvas = document.createElement('canvas');
canvas.id = 'c';
const mainCtx = canvas.getContext('2d') as CanvasRenderingContext2D;
let ctx = mainCtx;
let K = 1; // device px per scene px
let fit = 1; // css px per scene px

function hexRgb(h: string): [number, number, number] {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function shade(h: string, f: number): string {
  const [r, g, b] = hexRgb(h);
  const t = f < 0 ? 0 : 255;
  const a = Math.abs(f);
  return `rgb(${Math.round(r + (t - r) * a)},${Math.round(g + (t - g) * a)},${Math.round(b + (t - b) * a)})`;
}

const PAD = 4;
const spriteCache = new Map<string, HTMLCanvasElement>();
function stitchSprite(col: number, rib: boolean): HTMLCanvasElement {
  const key = `${col}|${rib}|${K}`;
  const hit = spriteCache.get(key);
  if (hit) return hit;
  const cv = document.createElement('canvas');
  cv.width = Math.ceil((CW + PAD * 2) * K);
  cv.height = Math.ceil((CH + PAD * 2) * K);
  const g = cv.getContext('2d') as CanvasRenderingContext2D;
  g.scale(K, K);
  g.translate(PAD, PAD);
  const hex = YARN[col] as string;
  const leaf = (cx: number, rot: number): void => {
    g.save();
    g.translate(cx, CH * 0.48);
    g.rotate(rot);
    const rx = rib ? CW * 0.19 : CW * 0.23;
    const ry = rib ? CH * 0.74 : CH * 0.68;
    const gr = g.createLinearGradient(0, -ry, 0, ry);
    gr.addColorStop(0, shade(hex, 0.32));
    gr.addColorStop(0.45, hex);
    gr.addColorStop(1, shade(hex, -0.38));
    g.beginPath();
    g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    g.fillStyle = gr;
    g.fill();
    g.lineWidth = 0.8;
    g.strokeStyle = shade(hex, -0.55);
    g.stroke();
    // fibre twist lines
    g.strokeStyle = shade(hex, 0.18);
    g.globalAlpha = 0.55;
    g.lineWidth = 0.6;
    for (let k = -1; k <= 1; k++) {
      g.beginPath();
      g.moveTo(-rx * 0.6, k * ry * 0.38 - ry * 0.15);
      g.quadraticCurveTo(0, k * ry * 0.38 + ry * 0.05, rx * 0.6, k * ry * 0.38 - ry * 0.12);
      g.stroke();
    }
    g.globalAlpha = 1;
    g.restore();
  };
  const tilt = rib ? 0.28 : 0.52;
  leaf(CW * (rib ? 0.31 : 0.3), -tilt);
  leaf(CW * (rib ? 0.69 : 0.7), tilt);
  spriteCache.set(key, cv);
  return cv;
}

const hash = (a: number, b: number): number => {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

const knitCv = document.createElement('canvas');
const shadowCv = document.createElement('canvas');
let knitDirty = true;

function renderKnit(): void {
  knitCv.width = Math.ceil((SW + PAD * 2) * K);
  knitCv.height = Math.ceil((SH + PAD * 2) * K);
  const g = knitCv.getContext('2d') as CanvasRenderingContext2D;
  g.setTransform(K, 0, 0, K, PAD * K, PAD * K);
  // gaps between stitches
  for (let r = 0; r < H; r++)
    for (let c = 0; c < W; c++) {
      const i = r * W + c;
      if (kind[i] === NONE) continue;
      g.fillStyle = shade(YARN[grid[i] as number] as string, -0.62);
      g.fillRect(c * CW - 0.5, r * CH - 0.5, CW + 1, CH + 1);
    }
  g.setTransform(1, 0, 0, 1, 0, 0);
  for (let r = 0; r < H; r++)
    for (let c = 0; c < W; c++) {
      const i = r * W + c;
      const k = kind[i];
      if (k === NONE) continue;
      const sp = stitchSprite(grid[i] as number, k === RIB);
      const jx = (hash(c, r) - 0.5) * 0.9;
      const jy = (hash(r, c + 7) - 0.5) * 0.7;
      g.drawImage(sp, Math.round((c * CW + jx) * K), Math.round((r * CH + jy) * K));
    }
  g.setTransform(K, 0, 0, K, PAD * K, PAD * K);
  g.globalCompositeOperation = 'source-atop';
  // per-stitch wobble in tone: hand-knit, not printed
  for (let r = 0; r < H; r++)
    for (let c = 0; c < W; c++) {
      if (kind[r * W + c] === NONE) continue;
      const v = hash(c * 3 + 1, r * 5 + 2) - 0.5;
      g.fillStyle = v > 0 ? `rgba(255,240,220,${v * 0.12})` : `rgba(20,0,10,${-v * 0.16})`;
      g.fillRect(c * CW, r * CH, CW, CH);
    }
  // rib: recess every other column
  for (let r = 0; r < H; r++)
    for (let c = 0; c < W; c += 2) {
      if (kind[r * W + c] !== RIB) continue;
      g.fillStyle = 'rgba(30,0,10,0.16)';
      g.fillRect(c * CW, r * CH, CW, CH);
    }
  // folds and body volume
  const body = g.createLinearGradient(19 * CW, 0, 51 * CW, 0);
  body.addColorStop(0, 'rgba(20,0,10,0.32)');
  body.addColorStop(0.18, 'rgba(20,0,10,0)');
  body.addColorStop(0.5, 'rgba(255,240,220,0.06)');
  body.addColorStop(0.82, 'rgba(20,0,10,0)');
  body.addColorStop(1, 'rgba(20,0,10,0.32)');
  g.fillStyle = body;
  g.fillRect(19 * CW, 0, 32 * CW, SH);
  const top = g.createLinearGradient(0, 0, 0, SH);
  top.addColorStop(0, 'rgba(255,240,220,0.14)');
  top.addColorStop(0.3, 'rgba(255,240,220,0)');
  top.addColorStop(0.85, 'rgba(20,0,10,0)');
  top.addColorStop(1, 'rgba(20,0,10,0.25)');
  g.fillStyle = top;
  g.fillRect(0, 0, SW, SH);
  for (const s of [-1, 1]) {
    // sleeve shading along its length
    const cx = s < 0 ? 0 : SW;
    const sl = g.createLinearGradient(cx + s * -19 * CW, 20 * CH, cx + s * -2 * CW, 12 * CH);
    sl.addColorStop(0, 'rgba(20,0,10,0.34)');
    sl.addColorStop(0.35, 'rgba(20,0,10,0)');
    sl.addColorStop(1, 'rgba(20,0,10,0.18)');
    g.fillStyle = sl;
    g.fillRect(s < 0 ? 0 : 51 * CW, 0, 19 * CW, SLEEVE_END * CH + CH);
    // armpit crease
    g.strokeStyle = 'rgba(20,0,10,0.22)';
    g.lineWidth = 6;
    g.beginPath();
    const ax = s < 0 ? 19 * CW : 51 * CW;
    g.moveTo(ax + s * 4, 19 * CH);
    g.quadraticCurveTo(ax + s * 40, 26 * CH, ax + s * 22, 34 * CH);
    g.stroke();
  }
  g.globalCompositeOperation = 'source-over';
  knitDirty = false;
}

function renderShadow(): void {
  shadowCv.width = Math.ceil((SW + 80) * K);
  shadowCv.height = Math.ceil((SH + 80) * K);
  const g = shadowCv.getContext('2d') as CanvasRenderingContext2D;
  g.setTransform(K, 0, 0, K, 40 * K, 40 * K);
  g.filter = `blur(${10 * K}px)`;
  g.fillStyle = 'rgba(15,3,2,0.55)';
  for (let r = 0; r < H; r++)
    for (let c = 0; c < W; c++) if (kind[r * W + c] !== NONE) g.fillRect(c * CW, r * CH, CW, CH);
  g.filter = 'none';
}

const bgCv = document.createElement('canvas');
function renderBg(): void {
  bgCv.width = Math.ceil(SCENE_W * K);
  bgCv.height = Math.ceil(SCENE_H * K);
  const g = bgCv.getContext('2d') as CanvasRenderingContext2D;
  g.scale(K, K);
  // cosy wallpaper
  const wall = g.createLinearGradient(0, 0, 0, SCENE_H);
  wall.addColorStop(0, '#5a2620');
  wall.addColorStop(1, '#3a1714');
  g.fillStyle = wall;
  g.fillRect(0, 0, SCENE_W, SCENE_H);
  for (let x = 0; x < SCENE_W; x += 50) {
    g.fillStyle = 'rgba(255,220,180,0.045)';
    g.fillRect(x, 0, 22, SCENE_H);
  }
  g.fillStyle = 'rgba(255,220,170,0.08)';
  for (let y = 25; y < SCENE_H; y += 50)
    for (let x = 36; x < SCENE_W; x += 50) {
      const xx = x + ((y / 50) % 2 ? 25 : 0);
      g.beginPath();
      g.moveTo(xx, y - 6);
      g.lineTo(xx + 5, y);
      g.lineTo(xx, y + 6);
      g.lineTo(xx - 5, y);
      g.fill();
    }
  // warm lamp glow
  const glow = g.createRadialGradient(SCENE_W / 2, 380, 40, SCENE_W / 2, 420, 640);
  glow.addColorStop(0, 'rgba(255,190,120,0.28)');
  glow.addColorStop(1, 'rgba(255,190,120,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, SCENE_W, SCENE_H);
  const vig = g.createRadialGradient(SCENE_W / 2, SCENE_H / 2, 300, SCENE_W / 2, SCENE_H / 2, 760);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(10,0,0,0.5)');
  g.fillStyle = vig;
  g.fillRect(0, 0, SCENE_W, SCENE_H);
}

// garland across the top of the wall
function drawGarland(t: number): void {
  ctx.strokeStyle = '#173d24';
  ctx.lineWidth = 3;
  const pts: [number, number][] = [];
  for (let i = 0; i <= 40; i++) {
    const x = (i / 40) * SCENE_W;
    const y = 18 + Math.abs(Math.sin((i / 40) * Math.PI * 3)) * 34;
    pts.push([x, y]);
  }
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  for (let i = 0; i < pts.length; i += 2) {
    const [x, y] = pts[i] as [number, number];
    const on = Math.sin(t * 2.2 + i * 1.3) > -0.2;
    drawBulb(x, y + 6, BULB_COLS[(i / 2) % BULB_COLS.length] as string, on, 0.8, 0);
  }
}

function drawBulb(x: number, y: number, col: string, on: boolean, s: number, rot: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  if (on) {
    ctx.globalCompositeOperation = 'lighter';
    const gl = ctx.createRadialGradient(0, 7, 0, 0, 7, 26);
    gl.addColorStop(0, col + 'aa');
    gl.addColorStop(1, col + '00');
    ctx.fillStyle = gl;
    ctx.fillRect(-26, -19, 52, 52);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.fillStyle = '#1d3b22';
  ctx.fillRect(-3, -4, 6, 6);
  ctx.beginPath();
  ctx.ellipse(0, 8, 5, 8, 0, 0, Math.PI * 2);
  ctx.fillStyle = on ? shade(col, 0.25) : shade(col, -0.45);
  ctx.fill();
  ctx.fillStyle = on ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.ellipse(-1.8, 5, 1.4, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const eyes = new Map<Decor, { x: number; y: number; vx: number; vy: number }>();

function drawDecor(t: number, sx: number, sy: number): void {
  // light strings first: wire, then bulbs
  const strings = new Map<number, Decor[]>();
  for (const d of decor) if (d.k === 'bulb' && d.s !== undefined) strings.set(d.s, [...(strings.get(d.s) ?? []), d]);
  ctx.strokeStyle = '#163a20';
  ctx.lineWidth = 2.2;
  for (const list of strings.values()) {
    ctx.beginPath();
    list.forEach((d, i) => {
      const x = sx + d.x;
      const y = sy + d.y;
      if (i === 0) ctx.moveTo(x, y);
      else {
        const p = list[i - 1] as Decor;
        const px = sx + p.x;
        const py = sy + p.y;
        ctx.quadraticCurveTo((x + px) / 2, (y + py) / 2 + Math.hypot(x - px, y - py) * 0.3, x, y);
      }
    });
    ctx.stroke();
  }
  for (const d of decor) {
    const x = sx + d.x;
    const y = sy + d.y;
    const sway = Math.sin(t * 1.6 + d.seed * 9);
    if (d.k === 'bulb') {
      const phase = Math.floor(t * 2.4 + d.seed * 3) % 3;
      const on = (d.col + phase) % 3 !== 0;
      drawBulb(x, y, BULB_COLS[d.col % BULB_COLS.length] as string, on, 1, sway * 0.12 + (d.seed - 0.5) * 0.6);
    } else if (d.k === 'pompom') {
      const hex = YARN[d.col] as string;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = 'rgba(15,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(3, 5, 20, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = shade(hex, -0.35);
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 320; i++) {
        const a = hash(i, Math.floor(d.seed * 1000)) * Math.PI * 2;
        const rr = Math.sqrt(hash(i + 99, Math.floor(d.seed * 997))) * 18;
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        const lit = -(px + py) / 30;
        ctx.strokeStyle = shade(hex, lit * 0.8 + (hash(i, 3) - 0.5) * 0.3);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px * 0.5, py * 0.5);
        ctx.lineTo(px * 1.12 + (hash(i, 7) - 0.5) * 3, py * 1.12 + (hash(i, 8) - 0.5) * 3);
        ctx.stroke();
      }
      ctx.restore();
    } else if (d.k === 'bell') {
      ctx.save();
      ctx.translate(x, y - 4);
      ctx.rotate(sway * 0.25);
      ctx.fillStyle = 'rgba(15,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(3, 16, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      const gr = ctx.createLinearGradient(-12, 0, 12, 0);
      gr.addColorStop(0, '#fff2a0');
      gr.addColorStop(0.4, '#e8b230');
      gr.addColorStop(1, '#8a5a10');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.moveTo(-3, 0);
      ctx.quadraticCurveTo(-10, 2, -10, 10);
      ctx.lineTo(-13, 16);
      ctx.lineTo(13, 16);
      ctx.lineTo(10, 10);
      ctx.quadraticCurveTo(10, 2, 3, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#6a4008';
      ctx.beginPath();
      ctx.arc(0, 17, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c62032';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -2, 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (d.k === 'googly') {
      let e = eyes.get(d);
      if (!e) {
        e = { x: 0, y: 4, vx: 0, vy: 0 };
        eyes.set(d, e);
      }
      const R = 15;
      const dx = pointer.x - x;
      const dy = pointer.y - y;
      const dist = Math.hypot(dx, dy) || 1;
      const reach = Math.min(1, dist / 120) * R * 0.48;
      const tx = (dx / dist) * reach;
      const ty = (dy / dist) * reach + 1.5;
      e.vx = (e.vx + (tx - e.x) * 0.18) * 0.78;
      e.vy = (e.vy + (ty - e.y) * 0.18 + 0.25) * 0.78;
      e.x += e.vx;
      e.y += e.vy;
      const m = Math.hypot(e.x, e.y);
      if (m > R * 0.5) {
        e.x *= (R * 0.5) / m;
        e.y *= (R * 0.5) / m;
      }
      ctx.fillStyle = 'rgba(15,0,0,0.35)';
      ctx.beginPath();
      ctx.arc(x + 2.5, y + 3.5, R, 0, Math.PI * 2);
      ctx.fill();
      const wg = ctx.createRadialGradient(x - 5, y - 6, 2, x, y, R);
      wg.addColorStop(0, '#ffffff');
      wg.addColorStop(1, '#d8d8de');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(x, y, R, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(x + e.x, y + e.y, R * 0.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(x - 5, y - 6, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.k === 'star') {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((d.seed - 0.5) * 0.6);
      const path = new Path2D();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rr = i % 2 ? 9 : 21;
        if (i) path.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else path.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      path.closePath();
      ctx.fillStyle = 'rgba(15,0,0,0.35)';
      ctx.translate(2, 3);
      ctx.fill(path);
      ctx.translate(-2, -3);
      ctx.fillStyle = YARN[d.col] as string;
      ctx.fill(path);
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.4;
      ctx.scale(0.78, 0.78);
      ctx.stroke(path);
      ctx.restore();
    } else if (d.k === 'bow') {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(sway * 0.05);
      const hex = YARN[d.col] as string;
      ctx.fillStyle = 'rgba(15,0,0,0.3)';
      ctx.fillRect(-20, 4, 44, 10);
      for (const s of [-1, 1]) {
        ctx.fillStyle = hex;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(s * 24, -20, s * 24, 0);
        ctx.quadraticCurveTo(s * 24, 16, 0, 0);
        ctx.fill();
        ctx.fillStyle = shade(hex, -0.3);
        ctx.beginPath();
        ctx.moveTo(s * 2, 3);
        ctx.lineTo(s * 12, 24);
        ctx.lineTo(s * 7, 22);
        ctx.lineTo(s * 4, 26);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = shade(hex, 0.15);
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

const SKIN = '#f3c9a2';
function drawWearerBack(sy: number): void {
  // neck, seen through the collar, and hands out of the cuffs
  ctx.fillStyle = shade(SKIN, -0.12);
  ctx.beginPath();
  ctx.ellipse(SCENE_W / 2, sy + 22, 60, 50, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(80,20,10,0.3)';
  ctx.beginPath();
  ctx.ellipse(SCENE_W / 2, sy + 52, 68, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const s of [-1, 1]) {
    const cx = SCENE_W / 2 + s * (SW / 2 - 6 * CW);
    const cy = sy + (SLEEVE_END + 1) * CH;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(s * -0.3);
    ctx.fillStyle = SKIN;
    ctx.beginPath();
    ctx.ellipse(0, 18, 30, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(s * 26, 8, 9, 15, s * -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = shade(SKIN, -0.25);
    ctx.lineWidth = 2;
    for (const f of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.moveTo(f, 38);
      ctx.lineTo(f * 0.9, 50);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawHead(t: number, sy: number): void {
  const cx = SCENE_W / 2;
  const cy = sy - 74;
  const tilt = Math.sin(t * 0.9) * 0.05;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);
  // ears
  ctx.fillStyle = shade(SKIN, -0.06);
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(s * 78, 8, 16, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // face
  const fg = ctx.createRadialGradient(-20, -20, 10, 0, 0, 95);
  fg.addColorStop(0, shade(SKIN, 0.12));
  fg.addColorStop(1, shade(SKIN, -0.1));
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.ellipse(0, 4, 80, 88, 0, 0, Math.PI * 2);
  ctx.fill();
  // cheeks
  ctx.fillStyle = 'rgba(230,80,90,0.35)';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(s * 46, 30, 17, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // eyes (blink now and then)
  const blink = t % 4.3 < 0.12;
  ctx.fillStyle = '#2a1a14';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    if (blink) ctx.ellipse(s * 28, 2, 9, 2, 0, 0, Math.PI * 2);
    else ctx.ellipse(s * 28 + (pointer.x - cx) * 0.008, 2 + (pointer.y - cy) * 0.006, 7, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // brows: hopeful
  ctx.strokeStyle = '#5a3020';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 16, -20);
    ctx.lineTo(s * 40, -26);
    ctx.stroke();
  }
  // the proud grin
  const u = ugliness().score;
  const grin = 10 + u * 0.18;
  ctx.fillStyle = '#7a1a22';
  ctx.beginPath();
  ctx.moveTo(-30, 36);
  ctx.quadraticCurveTo(0, 36 + grin * 1.6, 30, 36);
  ctx.quadraticCurveTo(0, 40, -30, 36);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(-26, 37);
  ctx.quadraticCurveTo(0, 41, 26, 37);
  ctx.lineTo(24, 41);
  ctx.quadraticCurveTo(0, 46, -24, 41);
  ctx.fill();
  // Santa hat
  ctx.fillStyle = '#c62032';
  ctx.beginPath();
  ctx.moveTo(-82, -42);
  ctx.quadraticCurveTo(-30, -150, 40, -128);
  ctx.quadraticCurveTo(100, -110, 116, -60);
  ctx.quadraticCurveTo(70, -90, 82, -42);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.beginPath();
  ctx.moveTo(40, -128);
  ctx.quadraticCurveTo(100, -110, 116, -60);
  ctx.quadraticCurveTo(70, -90, 82, -42);
  ctx.lineTo(50, -44);
  ctx.closePath();
  ctx.fill();
  const fur = (x: number, y: number, rx: number, ry: number): void => {
    ctx.fillStyle = '#f6f1ea';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  for (let i = -4; i <= 4; i++) fur(i * 20, -44 + Math.abs(i) * 1.5, 16, 14);
  fur(118, -56, 18, 18);
  ctx.restore();
}

function drawHanger(sy: number): void {
  const cx = SCENE_W / 2;
  ctx.strokeStyle = '#c9c2b8';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, sy + 6);
  ctx.lineTo(cx, sy - 50);
  ctx.arc(cx + 18, sy - 50, 18, Math.PI, Math.PI * 1.9);
  ctx.stroke();
  ctx.fillStyle = '#3a2a24';
  ctx.beginPath();
  ctx.arc(cx + 18, sy - 68, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5a30';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(cx - 250, sy + 60);
  ctx.quadraticCurveTo(cx, sy - 10, cx + 250, sy + 60);
  ctx.stroke();
}

function drawGhost(sx: number, sy: number): void {
  if (!pointer.over || down) return;
  const c = Math.floor((pointer.x - sx) / CW);
  const r = Math.floor((pointer.y - sy) / CH);
  const cells: { c: number; r: number; col: number }[] = [];
  if (tool === 'motif') {
    const m = MOTIFS[motifIx] as Motif;
    cells.push(...motifCells(m, c, r, false));
    const w = (m.rows[0]?.length ?? 0) * mscale;
    if (mirror && Math.abs(c - MID) > w / 2) cells.push(...motifCells(m, W - 1 - c + (w % 2 === 0 ? 1 : 0), r, true));
  } else if (tool === 'band') {
    for (const p of bandCells(BANDS[bandIx] as Band, r)) cells.push({ ...p, col: colour });
  } else if (tool === 'knit' || tool === 'unpick') {
    const rad = brush - 1;
    for (let dy = -rad; dy <= rad; dy++)
      for (let dx = -rad; dx <= rad; dx++) {
        if (dx * dx + dy * dy > rad * rad + rad) continue;
        cells.push({ c: c + dx, r: r + dy, col: tool === 'knit' ? colour : base });
        if (mirror) cells.push({ c: W - 1 - (c + dx), r: r + dy, col: tool === 'knit' ? colour : base });
      }
  }
  ctx.globalAlpha = 0.75;
  for (const p of cells) {
    if (!inside(p.c, p.r)) continue;
    ctx.fillStyle = YARN[p.col] as string;
    ctx.fillRect(sx + p.c * CW + 2, sy + p.r * CH + 2, CW - 4, CH - 4);
  }
  ctx.globalAlpha = 1;
  if (tool === 'decor' || tool === 'fill') {
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(pointer.x, pointer.y, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function sceneY(t: number): number {
  return OY + (wear ? Math.sin(t * 1.4) * 3 : 0);
}

function drawScene(t: number, opts: { ghost: boolean }): void {
  ctx.drawImage(bgCv, 0, 0, SCENE_W, SCENE_H);
  drawGarland(t);
  const sy = sceneY(t);
  const sx = OX;
  if (wear) drawWearerBack(sy);
  else drawHanger(sy);
  ctx.drawImage(shadowCv, sx - 40 + 8, sy - 40 + 14, SW + 80, SH + 80);
  if (knitDirty) renderKnit();
  ctx.drawImage(knitCv, sx - PAD, sy - PAD, SW + PAD * 2, SH + PAD * 2);
  if (wear) drawHead(t, sy);
  drawDecor(t, sx, sy);
  if (opts.ghost) drawGhost(sx, sy);
}

// ---------------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------------

const pointer = { x: -999, y: -999, over: false };
let down = false;
let last: { c: number; r: number } | null = null;
let lastBulb: { x: number; y: number } | null = null;
let bulbCol = 0;
let curString = 0;

function toScene(e: PointerEvent): { x: number; y: number } {
  const b = canvas.getBoundingClientRect();
  return { x: ((e.clientX - b.left) / b.width) * SCENE_W, y: ((e.clientY - b.top) / b.height) * SCENE_H };
}

function cellOf(x: number, y: number): { c: number; r: number } {
  const sy = sceneY(performance.now() / 1000);
  return { c: Math.floor((x - OX) / CW), r: Math.floor((y - sy) / CH) };
}

function strokeTo(c: number, r: number, fn: (c: number, r: number) => void): void {
  if (!last) {
    fn(c, r);
    last = { c, r };
    return;
  }
  const dx = c - last.c;
  const dy = r - last.r;
  const n = Math.max(Math.abs(dx), Math.abs(dy));
  for (let i = 1; i <= n; i++) fn(Math.round(last.c + (dx * i) / n), Math.round(last.r + (dy * i) / n));
  if (n === 0) fn(c, r);
  last = { c, r };
}

function sweaterPx(x: number, y: number): { x: number; y: number } {
  return { x: x - OX, y: y - sceneY(performance.now() / 1000) };
}

canvas.addEventListener('pointerdown', (e) => {
  sfx.ensure();
  const p = toScene(e);
  pointer.x = p.x;
  pointer.y = p.y;
  const { c, r } = cellOf(p.x, p.y);
  const sp = sweaterPx(p.x, p.y);
  const onSweater = inside(c, r);
  // clicking a bell rings it, whatever the tool
  const bell = decor.find((d) => d.k === 'bell' && Math.hypot(d.x - sp.x, d.y - sp.y) < 18);
  if (bell && tool !== 'unpick') {
    sfx.jingle();
    bell.seed += 0.37;
    return;
  }
  if (!onSweater && tool !== 'decor') return;
  snapshot();
  down = true;
  last = null;
  canvas.setPointerCapture(e.pointerId);
  if (tool === 'knit') {
    strokeTo(c, r, (a, b) => paintAt(a, b, colour));
    sfx.knit();
  } else if (tool === 'unpick') {
    strokeTo(c, r, (a, b) => unpickAt(a, b, sp.x, sp.y));
    sfx.knit();
  } else if (tool === 'fill') {
    fillAt(c, r, colour);
    if (mirror) fillAt(W - 1 - c, r, colour);
    sfx.whoosh();
    down = false;
  } else if (tool === 'motif') {
    stampMotif(MOTIFS[motifIx] as Motif, c, r);
    sfx.stamp();
    down = false;
  } else if (tool === 'band') {
    for (const q of bandCells(BANDS[bandIx] as Band, r)) grid[q.r * W + q.c] = colour;
    sfx.whoosh();
    down = false;
  } else if (tool === 'decor') {
    const k = (DECOR_LIST[decorIx] as { k: DecorKind | 'lights' }).k;
    if (k === 'lights') {
      curString = ++stringId;
      addDecor('bulb', sp.x, sp.y, bulbCol++ % BULB_COLS.length, curString);
      lastBulb = sp;
      sfx.pop(1.4);
    } else {
      const col = k === 'star' ? (colour === base ? Y.gold : colour) : k === 'bow' ? colour : colour;
      addDecor(k, sp.x, sp.y, col);
      if (k === 'bell') sfx.jingle();
      else sfx.pop(1);
      down = false;
    }
  }
  changed();
});

canvas.addEventListener('pointermove', (e) => {
  const p = toScene(e);
  pointer.x = p.x;
  pointer.y = p.y;
  pointer.over = true;
  if (!down) return;
  const { c, r } = cellOf(p.x, p.y);
  const sp = sweaterPx(p.x, p.y);
  if (tool === 'knit') {
    const before = last;
    strokeTo(c, r, (a, b) => paintAt(a, b, colour));
    if (before && (before.c !== c || before.r !== r)) sfx.knit();
    changed();
  } else if (tool === 'unpick') {
    strokeTo(c, r, (a, b) => unpickAt(a, b, sp.x, sp.y));
    changed();
  } else if (tool === 'decor' && lastBulb && Math.hypot(sp.x - lastBulb.x, sp.y - lastBulb.y) > 34) {
    addDecor('bulb', sp.x, sp.y, bulbCol++ % BULB_COLS.length, curString);
    lastBulb = sp;
    sfx.pop(1.4);
    changed();
  }
});

const endStroke = (): void => {
  down = false;
  last = null;
  lastBulb = null;
};
canvas.addEventListener('pointerup', endStroke);
canvas.addEventListener('pointercancel', endStroke);
canvas.addEventListener('pointerleave', () => {
  pointer.over = false;
});

// ---------------------------------------------------------------------------
// Sound: little woolly clicks, pops and jingles
// ---------------------------------------------------------------------------

class Sfx {
  ac: AudioContext | null = null;
  out: GainNode | null = null;
  muted = false;
  lastKnit = 0;
  ensure(): void {
    if (this.ac) {
      if (this.ac.state === 'suspended') void this.ac.resume();
      return;
    }
    try {
      this.ac = new AudioContext();
      this.out = this.ac.createGain();
      this.out.gain.value = 0.5;
      this.out.connect(this.ac.destination);
    } catch {
      this.ac = null;
    }
  }
  private tone(freq: number, dur: number, type: OscillatorType, vol: number, when = 0, glide = 1): void {
    if (!this.ac || !this.out || this.muted) return;
    const t = this.ac.currentTime + when;
    const o = this.ac.createOscillator();
    const g = this.ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(freq * glide, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  private noise(dur: number, freq: number, vol: number, q = 1): void {
    if (!this.ac || !this.out || this.muted) return;
    const t = this.ac.currentTime;
    const len = Math.ceil(this.ac.sampleRate * dur);
    const buf = this.ac.createBuffer(1, len, this.ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
    const s = this.ac.createBufferSource();
    s.buffer = buf;
    const f = this.ac.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.ac.createGain();
    g.gain.value = vol;
    s.connect(f).connect(g).connect(this.out);
    s.start(t);
  }
  knit(): void {
    const now = performance.now();
    if (now - this.lastKnit < 45) return;
    this.lastKnit = now;
    this.noise(0.03, 3200 + Math.random() * 1500, 0.5, 4);
    this.tone(1800 + Math.random() * 400, 0.025, 'triangle', 0.04);
  }
  pop(p: number): void {
    this.tone(320 * p, 0.12, 'sine', 0.35, 0, 2.2);
  }
  stamp(): void {
    this.noise(0.12, 900, 0.7, 0.8);
    this.tone(180, 0.15, 'sine', 0.3, 0, 0.6);
  }
  whoosh(): void {
    this.noise(0.35, 1400, 0.5, 0.6);
  }
  jingle(): void {
    for (let i = 0; i < 6; i++) {
      const f = [2637, 3136, 2793, 3520][i % 4] as number;
      this.tone(f * (1 + Math.random() * 0.02), 0.5, 'sine', 0.08, i * 0.045 + Math.random() * 0.02);
      this.tone(f * 2.76, 0.25, 'sine', 0.03, i * 0.045);
    }
  }
  tada(): void {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.35, 'triangle', 0.12, i * 0.07));
    this.jingle();
  }
}
const sfx = new Sfx();

// ---------------------------------------------------------------------------
// UI
// ---------------------------------------------------------------------------

const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');

app.innerHTML = `
  <aside class="panel">
    <h1 class="brand">Ugly Sweater <span>Studio</span></h1>
    <p class="sub">Knit the worst sweater of the season.</p>
    <div class="tag">
      <div class="name"><b id="name"></b><button id="rename" title="New name" aria-label="New name" style="border:0;background:none;font-size:18px">🎲</button></div>
      <div class="fine">100% acrylic · hand wash cold · do not iron the bells</div>
      <div class="meter"><i id="meter"></i></div>
      <div class="quip"><b id="score"></b> <span id="quip"></span></div>
    </div>
    <h2>Tool</h2>
    <div class="tools" id="tools"></div>
    <h2 id="ctxTitle">Yarn</h2>
    <div class="swatches" id="swatches"></div>
    <div id="ctx"></div>
    <h2>Options</h2>
    <div class="row">
      <button id="mirror">Mirror</button>
      <button id="wear">On the hanger</button>
      <button id="undo">↶ Undo</button>
    </div>
    <div class="big">
      <button id="uglier">✨ Make it uglier</button>
      <button id="save" class="alt">📸 Save picture</button>
    </div>
    <div class="row" style="margin-top:8px">
      <button id="plain">Start from plain wool</button>
      <button id="mute">🔊 Sound on</button>
    </div>
  </aside>
  <section class="stage" id="stage"><p class="hint" id="hint"></p></section>
`;

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
$('stage').prepend(canvas);

const TOOLS: { t: Tool; name: string; ic: string; hint: string }[] = [
  { t: 'knit', name: 'Knit', ic: '🪡', hint: 'Drag across the sweater to knit stitches.' },
  { t: 'fill', name: 'Dye', ic: '🪣', hint: 'Tap an area to dye every touching stitch of that colour.' },
  { t: 'motif', name: 'Motif', ic: '🦌', hint: 'Tap to knit a motif. Mirror puts its twin on the other side.' },
  { t: 'band', name: 'Band', ic: '〰️', hint: 'Tap a row to knit a Fair Isle band all the way round.' },
  { t: 'decor', name: 'Stick on', ic: '🔔', hint: 'Tap to sew things on. Drag with lights to string them.' },
  { t: 'unpick', name: 'Unpick', ic: '✂️', hint: 'Drag to unpick stitches and pull off decorations.' },
];

function miniCanvas(rows: string[], col: number): HTMLCanvasElement {
  const w = rows[0]?.length ?? 1;
  const h = rows.length;
  const cv = document.createElement('canvas');
  const s = Math.max(1, Math.floor(Math.min(44 / w, 36 / h)));
  cv.width = 44;
  cv.height = 36;
  const g = cv.getContext('2d') as CanvasRenderingContext2D;
  const ox = Math.floor((44 - w * s) / 2);
  const oy = Math.floor((36 - h * s) / 2);
  g.fillStyle = YARN[base === col ? (col === Y.white ? Y.red : Y.white) : base] as string;
  g.globalAlpha = 0.25;
  g.fillRect(0, 0, 44, 36);
  g.globalAlpha = 1;
  rows.forEach((row, j) =>
    [...row].forEach((ch, i) => {
      if (ch === '.') return;
      const c = ch === 'x' ? col : FIXED[ch];
      if (c === undefined) return;
      g.fillStyle = YARN[c] as string;
      g.fillRect(ox + i * s, oy + j * s, s, s);
    }),
  );
  return cv;
}

function bandRows(b: Band): string[] {
  const rows: string[] = [];
  for (let j = 0; j < b.h; j++) {
    let s = '';
    for (let i = 0; i < 20; i++) s += b.on(i, j) ? 'x' : '.';
    rows.push(s);
  }
  return rows;
}

function buildUI(): void {
  const tools = $('tools');
  tools.innerHTML = '';
  for (const t of TOOLS) {
    const b = document.createElement('button');
    b.innerHTML = `<span class="ic">${t.ic}</span>${t.name}`;
    b.className = tool === t.t ? 'on' : '';
    b.onclick = () => {
      tool = t.t;
      sfx.ensure();
      buildUI();
    };
    tools.append(b);
  }
  const sw = $('swatches');
  sw.innerHTML = '';
  YARN.forEach((hex, i) => {
    const b = document.createElement('button');
    b.style.background = hex;
    b.title = YARN_NAMES[i] as string;
    b.setAttribute('aria-label', YARN_NAMES[i] as string);
    b.className = colour === i ? 'on' : '';
    b.onclick = () => {
      colour = i;
      buildUI();
    };
    sw.append(b);
  });
  $('ctxTitle').textContent = `Yarn · ${YARN_NAMES[colour]}`;
  const box = $('ctx');
  box.innerHTML = '';
  const section = (title: string, items: { label: string; node?: HTMLElement; on: boolean; click: () => void }[], cls = 'picks'): void => {
    const h = document.createElement('h2');
    h.textContent = title;
    const grid = document.createElement('div');
    grid.className = cls;
    for (const it of items) {
      const b = document.createElement('button');
      if (it.node) b.append(it.node);
      b.append(it.label);
      b.className = it.on ? 'on' : '';
      b.onclick = it.click;
      grid.append(b);
    }
    box.append(h, grid);
  };
  if (tool === 'knit' || tool === 'unpick') {
    section('Needle size', [1, 2, 3].map((n) => ({ label: ['Fine', 'Chunky', 'Huge'][n - 1] as string, on: brush === n, click: () => { brush = n; buildUI(); } })), 'row');
  } else if (tool === 'motif') {
    section('Size', [1, 2].map((n) => ({ label: n === 1 ? 'Normal' : 'Double', on: mscale === n, click: () => { mscale = n; buildUI(); } })), 'row');
    section('Motif', MOTIFS.map((m, i) => ({ label: m.name, node: miniCanvas(m.rows, colour), on: motifIx === i, click: () => { motifIx = i; buildUI(); } })));
  } else if (tool === 'band') {
    section('Band', BANDS.map((b, i) => ({ label: b.name, node: miniCanvas(bandRows(b), colour), on: bandIx === i, click: () => { bandIx = i; buildUI(); } })));
  } else if (tool === 'decor') {
    section('Sew on', DECOR_LIST.map((d, i) => ({ label: d.name, node: Object.assign(document.createElement('span'), { textContent: d.ic, style: 'font-size:22px' }), on: decorIx === i, click: () => { decorIx = i; buildUI(); } })));
  }
  $('mirror').className = mirror ? 'on' : '';
  $('mirror').textContent = mirror ? '⇋ Mirror on' : '⇋ Mirror off';
  $('wear').textContent = wear ? '🧥 On the hanger' : '🙂 Wear it';
  $('mute').textContent = sfx.muted ? '🔇 Sound off' : '🔊 Sound on';
  $('hint').textContent = (TOOLS.find((t) => t.t === tool) as { hint: string }).hint;
}

function updateTag(): void {
  $('name').textContent = name;
  const u = ugliness();
  $('meter').style.width = `${u.score}%`;
  $('score').textContent = `Ugliness ${u.score}%.`;
  $('quip').textContent = u.quip;
}

let saveTimer = 0;
function changed(): void {
  knitDirty = true;
  updateTag();
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    try {
      localStorage.setItem('ugly-sweater', JSON.stringify({ g: Array.from(grid), d: decor, b: base, n: name }));
    } catch {
      /* storage may be unavailable */
    }
  }, 400);
}

function load(): boolean {
  try {
    const raw = localStorage.getItem('ugly-sweater');
    if (!raw) return false;
    const s = JSON.parse(raw) as { g: number[]; d: Decor[]; b: number; n: string };
    if (!Array.isArray(s.g) || s.g.length !== W * H) return false;
    grid.set(s.g);
    decor = Array.isArray(s.d) ? s.d : [];
    base = s.b;
    name = s.n || newName();
    stringId = decor.reduce((m, d) => Math.max(m, Math.abs(d.s ?? 0)), 0) + 1;
    return true;
  } catch {
    return false;
  }
}

$('rename').onclick = () => {
  name = newName();
  sfx.ensure();
  sfx.pop(1.2);
  changed();
};
$('mirror').onclick = () => {
  mirror = !mirror;
  buildUI();
};
$('wear').onclick = () => {
  wear = !wear;
  sfx.ensure();
  sfx.pop(0.8);
  buildUI();
};
$('undo').onclick = doUndo;
$('uglier').onclick = () => {
  sfx.ensure();
  snapshot();
  generate();
  sfx.tada();
  changed();
  buildUI();
};
$('plain').onclick = () => {
  snapshot();
  base = colour;
  grid.fill(base);
  decor = [];
  sfx.ensure();
  sfx.whoosh();
  changed();
};
$('mute').onclick = () => {
  sfx.muted = !sfx.muted;
  buildUI();
};
$('save').onclick = () => {
  sfx.ensure();
  sfx.stamp();
  const keepK = K;
  setScale(2);
  const out = document.createElement('canvas');
  out.width = SCENE_W * 2;
  out.height = SCENE_H * 2;
  const g = out.getContext('2d') as CanvasRenderingContext2D;
  g.setTransform(2, 0, 0, 2, 0, 0);
  ctx = g;
  drawScene(performance.now() / 1000, { ghost: false });
  ctx = mainCtx;
  g.setTransform(2, 0, 0, 2, 0, 0);
  g.font = '600 22px Fredoka, sans-serif';
  const tw = Math.max(g.measureText(name).width, 230) + 40;
  g.save();
  g.translate(22, 92);
  g.rotate(-0.04);
  g.fillStyle = 'rgba(255,250,241,0.95)';
  g.beginPath();
  g.roundRect(0, 0, tw, 58, 10);
  g.fill();
  g.fillStyle = '#c62032';
  g.fillText(name, 20, 28);
  g.fillStyle = '#8a6a50';
  g.font = '500 13px Fredoka, sans-serif';
  g.fillText(`Ugliness ${ugliness().score}% · Ugly Sweater Studio`, 20, 46);
  g.restore();
  setScale(keepK);
  out.toBlob((blob) => {
    if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }, 'image/png');
};
window.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    doUndo();
  }
});

// ---------------------------------------------------------------------------
// Sizing and loop
// ---------------------------------------------------------------------------

function setScale(k: number): void {
  if (k === K) return;
  K = k;
  spriteCache.clear();
  renderBg();
  renderShadow();
  knitDirty = true;
}

function resize(): void {
  const stage = $('stage');
  const r = stage.getBoundingClientRect();
  const pad = window.innerWidth <= 820 ? 8 : 24;
  fit = Math.min((r.width - pad * 2) / SCENE_W, (r.height - pad * 2) / SCENE_H);
  fit = Math.max(0.2, fit);
  canvas.style.width = `${SCENE_W * fit}px`;
  canvas.style.height = `${SCENE_H * fit}px`;
  const k = Math.min(3, Math.max(0.5, Math.round(fit * (window.devicePixelRatio || 1) * 4) / 4));
  canvas.width = Math.round(SCENE_W * k);
  canvas.height = Math.round(SCENE_H * k);
  setScale(k);
  if (bgCv.width === 0) {
    renderBg();
    renderShadow();
  }
}

function frame(now: number): void {
  const t = now / 1000;
  ctx.setTransform(K, 0, 0, K, 0, 0);
  drawScene(t, { ghost: true });
  requestAnimationFrame(frame);
}

if (!load() || location.hash.includes('fresh')) generate();
buildUI();
updateTag();
window.addEventListener('resize', resize);
resize();
requestAnimationFrame(frame);
