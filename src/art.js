/* Foundry Floor pixel art. Everything is drawn in art pixels, 24 to a tile, and scaled up by the page.
   Nothing touches the DOM until something is drawn, so Node can check the sprite data.
   This file draws the industrial skin and holds what every skin shares. The other skins (art-<id>.js)
   register with addSkin; useSkin picks the one in use, and everything is drawn again in it. */
(function (root) {
'use strict';
const F = root.FF || require('./engine.js');
const { ITEMS, MACHINES, ROOMS, TIERS, DX, DY, RARITY, opp } = F;
const T = 24, MID = T / 2;
// The skin in use sets these (see useSkin): the outline colour, the accent, and the belts'.
let LINE = '#241410', GOLD = '#ffd23f';
let SURFACE = '#4b465c', CHEVRON = '#b6acd8', RAIL = '#a7b0c2', RAIL_HI = '#dde3ee';
const JAM_SURFACE = '#6e2f38', JAM_CHEVRON = '#e8604f'; // a line that has stopped
const QUEUE_SURFACE = '#6b5530', QUEUE_CHEVRON = '#f2c14e'; // a line that is queuing but still moving
// Arrowheads on the edges of fixtures: [fill, outline, shine]. The same in every skin, so the arrows always read alike.
const portColours = () => ({
  in: ['#46dd74', LINE, '#c4ffd4'], out: ['#ffd23f', LINE, '#fff3b0'],
  by: ['#2a2c35', '#ff8a3d', '#6b6f7e'], swept: ['#3a8fe8', '#ff8a3d', '#bfe0ff'], low: ['#8d899c', LINE, '#c9c6d6'], stuck: ['#ff4f3d', LINE, '#ffc4bb'],
  prio: ['#ffffff', LINE, '#ffd23f'], // a splitter's priority side
});
let PORT = portColours();

/* ---------- sprites: one character per art pixel, "." is clear ---------- */
const SHAPES = {
  ore: ['..........', '...oooo...', '..ollmmo..', '.ollmmmmo.', '.olmmmmmdo', 'ommmmddmdo', 'ommmddmmdo', 'ommmmmmddo', '.oddmmdddo', '..oooooo..'],
  ingot: ['..........', '..........', '...oooooo.', '..ollllllo', '.olllllloo', 'ommmmmmodo', 'ommmmmmodo', 'ommmmmmoo.', 'oooooooo..', '..........'],
  pane: ['..........', '.oooooooo.', '.omwwmmmo.', '.owwmmmmo.', '.owmmmmwo.', '.ommmmwwo.', '.ommmwwdo.', '.ommmmddo.', '.oooooooo.', '..........'],
  plate: ['..........', 'oooooooooo', 'ollllllllo', 'olkmmmmkdo', 'olmmmmmmdo', 'olmmmmmmdo', 'olkmmmmkdo', 'oddddddddo', 'oooooooooo', '..........'],
  coil: ['...oooo...', '.oollmmoo.', '.olmmmmmo.', 'olmoooommo', 'olmo..ommo', 'ommo..ommo', 'ommmoooodo', '.ommmmmdo.', '.oommddoo.', '...oooo...'],
  gear: ['....oo....', '.o.olmo.o.', 'omoollmomo', '.ommmmmmo.', 'oolmkkmmoo', 'ommmkkmmdo', '.ommmmmdo.', 'omoomddomo', '.o.omdo.o.', '....oo....'],
  lens: ['...oooo...', '..ommmmo..', '.omwwmmmo.', 'omwwmmmmmo', 'omwmmmmmmo', 'ommmmmmmdo', 'ommmmmmddo', '.ommmmddo.', '..ommddo..', '...oooo...'],
  foil: ['..........', '..........', '...ooooooo', '...olwlmdo', '..olwlmdo.', '..olwlmdo.', '.olwlmdo..', '.olwlmdo..', 'ooooooo...', '..........'],
  beam: ['..........', 'oooooooooo', 'ollllllllo', 'odddmmdddo', 'oooommoooo', '...omdo...', 'oooommoooo', 'ollmmmmmmo', 'oooooooooo', '..........'],
  motor: ['..........', '.ooooooo..', '.olllllo..', '.omdmdmooo', '.omdmdmsso', '.omdmdmsso', '.omdmdmooo', '.odddddo..', '.ooooooo..', '..........'],
  board: ['..........', 'oooooooooo', 'ommmmmmmmo', 'omyyymkkmo', 'ommmymkkmo', 'omkkyyymmo', 'omkkmmmymo', 'omsmsmmymo', 'oooooooooo', '..........'],
  chip: ['..y.yy.y..', '.oooooooo.', 'yommmmmmoy', '.omwwmmmo.', 'yomwmmmmoy', '.ommmmmmo.', 'yommmmmmoy', '.ommmmmmo.', '.oooooooo.', '..y.yy.y..'],
  cell: ['...oooo...', '...osso...', '.oooooooo.', '.olmmmmdo.', '.olmmymdo.', '.olmyymdo.', '.olyymmdo.', '.olmymmdo.', '.olmmmmdo.', '.oooooooo.'],
  engine: ['..........', '.ooo..ooo.', '.osooooso.', '.osllllso.', 'ooommmmooo', 'osmmkkmmso', 'ooommmmooo', '.oddddddo.', '.oooooooo.', '..........'],
  sensor: ['...oooo...', '.oossssoo.', '.ossmmsso.', 'ossmmmmsso', 'osmmwkmmso', 'osmmkkmmso', 'ossmmmmsso', '.ossmmsso.', '.oossssoo.', '...oooo...'],
  screen: ['..........', 'oooooooooo', 'osssssssso', 'oskmmkkkso', 'oskkkkkkso', 'oskmmmmkso', 'oooooooooo', '...osso...', '..oooooo..', '..........'],
  drone: ['ssss..ssss', '.oo....oo.', '.oo....oo.', '..oooooo..', '..ommmmo..', '..omkkmo..', '..oooooo..', '.oo....oo.', '.oo....oo.', 'ssss..ssss'],
  robot: ['....yy....', '....oo....', '.oooooooo.', '.ommmmmmo.', '.ombmmbmo.', '.ommmmmmo.', '.omkkkkmo.', '.oddddddo.', '.oooooooo.', '..oo..oo..'],
  sat: ['..........', '....yy....', '....oo....', 'oooommoooo', 'obbomlobbo', 'obbommobbo', 'obbomdobbo', 'oooommoooo', '....ss....', '..........'],
  slag: ['..........', '..........', '...ooo....', '..olmmoo..', '.olmkmmmo.', '.ommmmkmdo', 'ommkmmmmdo', 'omdmmmddo.', '.ooooooo..', '..........'],
  flux: ['..........', '..........', '....oo....', '...olmo...', '..olmwmo..', '.olmmmmdo.', '.ommmwmdo.', 'olmmmmmmdo', 'oddddddddo', 'oooooooooo'],
  paper: ['.ooooooo..', '.olllllmo.', '.olkkkkmmo', '.olllllmmo', '.olkkkklmo', '.olllllllo', '.olkkklllo', '.ollllllmo', '.ommmmmmdo', '.oooooooo.'],
  folder: ['..........', '.oooo.....', 'olllloooo.', 'ollllllllo', 'ommmmmmmmo', 'ommmmyymmo', 'ommmmyymmo', 'ommmmmmmmo', 'oddddddddo', 'oooooooooo'],
  scrap: ['..........', '.oo....o..', '.olo..olo.', '..omo.omdo', '..ommoomo.', '.oommmmo..', 'olmmkmmoo.', 'ommoommmdo', '.oo..oooo.', '..........'],
  magnet: ['..oooooo..', '.ollmmmmo.', 'olmmmmmmdo', 'omdoooomdo', 'omdo..omdo', 'omdo..omdo', 'oooo..oooo', 'owso..owso', 'osso..osso', 'oooo..oooo'],
  frame: ['..........', 'oooooooooo', 'olllllllmo', 'oomo..omoo', 'o.omoomo.o', 'o..ommo..o', 'o.omoomo.o', 'oomo..omoo', 'ommmmmmmdo', 'oooooooooo'],
  servo: ['..oooooo..', '..owwwso..', '...osso...', 'oooooooooo', 'ollllllldo', 'olmmmmmmdo', 'olmkkkkmdo', 'olmmmmmmdo', 'oddddddddo', 'oooooooooo'],
  canister: ['...oooo...', '...osso...', '..oooooo..', '.olllmmdo.', '.olmmmmdo.', '.olwwmmdo.', '.olmmmmdo.', '.olmmmmdo.', '.oddddddo.', '..oooooo..'],
  nozzle: ['...oooo...', '...olmo...', '...olmo...', '..olmmdo..', '..olmmdo..', '.olmmmmdo.', 'olmmmmmmdo', 'oooooooooo', '..ryyyyr..', '...rrrr...'],
  avionics: ['..y....y..', '..o....o..', 'oooooooooo', 'olllllllmo', 'olkkkkomdo', 'olkmmkowdo', 'olkkkkomdo', 'olmmmmmmdo', 'oddddddddo', 'oooooooooo'],
  pellet: ['..........', '..oo..oo..', '.olmooldo.', '.ommoommo.', '..oolmdo..', '.ooommooo.', 'olmo.oolmo', 'ommo..ommo', '.oo....oo.', '..........'], // catalyst pellets
  rocket: ['....oo....', '...orro...', '...owmo...', '..owmmdo..', '..owbmdo..', '..owmmdo..', '.oowmmdoo.', 'orowmmdoro', 'oooommoooo', '...yrry...'],
};
// An undiscovered good: a dark crate with a question mark.
const UNKNOWN = ['.oooooooo.', 'okkkkkkkko', 'okkwwwwkko', 'okwwkkwwko', 'okkkkkwwko', 'okkkkwwkko', 'okkkwwkkko', 'okkkkkkkko', 'okkkwwkkko', '.oooooooo.'];
const GEM = ['...o...', '..oco..', '.owcco.', 'occccco', '.occco.', '..oco..', '...o...'];
const COIN = ['...oooo...', '.ooykyyoo.', '.oykkkkyo.', 'oykykyyyyo', 'oyykkkyyyo', 'oyyykykyyo', 'oykkkkyyyo', '.oyykyyyo.', '.ooyyyyoo.', '...oooo...'];
const FLASK = ['...oooo...', '....ww....', '...owwo...', '...owwo...', '..owwwwo..', '..obbbbo..', '.obbwbbbo.', 'obbbbbbbbo', 'obbbbbwbbo', 'oooooooooo'];
const ICONS = {
  select: ['..o.........', '..oo........', '..owo.......', '..owwo......', '..owwwo.....', '..owwwwo....', '..owwwwwo...', '..owwwwwwo..', '..owwwoooo..', '..owoowo....', '..oo..owo...', '......ooo...'],
  erase: ['.oo......oo.', 'orro....orro', 'orrro..orrro', '.orrroorrro.', '..orrrrrro..', '...orrrro...', '...orrrro...', '..orrrrrro..', '.orrroorrro.', 'orrro..orrro', 'orro....orro', '.oo......oo.'],
  move: ['.....oo.....', '....owwo....', '...owwwwo...', '..o.owwo.o..', '.owoowwoowo.', 'owwwwwwwwwwo', 'owwwwwwwwwwo', '.owoowwoowo.', '..o.owwo.o..', '...owwwwo...', '....owwo....', '.....oo.....'],
};
const PERSON = ['....oooooo....', '...ohwwhhho...', '..ohwhhhhhho..', '..ohhhhhhhho..', '.oHHHHHHHHHHo.', '.oooooooooooo.', '..osssssssso..', '..osesssseso..', '..osssssssso..', '...ossmmsso...', '....oooooo....', '..oottttttoo..', '.ottTttttTtto.', '.ostTttttTtso.', '.oooTTTTTTooo.'];
const FONT = {
  0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'],
  3: ['111', '001', '111', '001', '111'], 4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'],
  6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '001', '010', '010'], 8: ['111', '101', '111', '101', '111'],
  9: ['111', '101', '111', '001', '111'], '%': ['101', '001', '010', '100', '101'],
  '.': ['0', '0', '0', '0', '1'], '/': ['001', '001', '010', '100', '100'], ':': ['0', '1', '0', '1', '0'], '-': ['000', '000', '111', '000', '000'], '+': ['000', '010', '111', '010', '000'],
  '^': ['00100', '01110', '10101', '00100', '00100'], v: ['00100', '00100', '10101', '01110', '00100'],
  // Capitals, for the labels on plain buildings (see plainBlock).
  A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'], C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'], E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'],
  G: ['011', '100', '101', '101', '011'], H: ['101', '101', '111', '101', '101'], I: ['111', '010', '010', '010', '111'],
  J: ['001', '001', '001', '101', '010'], K: ['101', '101', '110', '101', '101'], L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '111', '101', '101'], N: ['110', '101', '101', '101', '101'], O: ['010', '101', '101', '101', '010'],
  P: ['110', '101', '110', '100', '100'], Q: ['010', '101', '101', '110', '011'], R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'], U: ['101', '101', '101', '101', '111'],
  V: ['101', '101', '101', '101', '010'], W: ['101', '101', '111', '111', '101'], X: ['101', '101', '010', '101', '101'],
  Y: ['101', '101', '010', '010', '010'], Z: ['111', '001', '010', '100', '111'],
};
const SKIN = ['#f3c9a5', '#d9a278', '#b07850', '#845636', '#e8b48c', '#6a432b'];
const SHIRT = ['#5b86b5', '#b5645b', '#6f9d6a', '#8b73b0', '#c09348', '#5e9aa0'];

/* ---------- helpers ---------- */
const px = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function mix(a, b, t) {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
  return '#' + [16, 8, 0].map(s => { const p = (x >> s) & 255; return Math.round(p + (((y >> s) & 255) - p) * t).toString(16).padStart(2, '0'); }).join('');
}
const light = (c, t) => mix(c, '#ffffff', t === undefined ? .4 : t);
const dark = (c, t) => mix(c, '#000000', t === undefined ? .35 : t);
function surface(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const cache = new Map();
function cached(key, w, h, paint) {
  let c = cache.get(key);
  if (!c) { c = surface(w, h); paint(c.getContext('2d')); cache.set(key, c); }
  return c;
}
/* Art that never changes, painted once at tile size and then copied. Drawn scaled (a small tier, an icon), it is painted
   afresh: a scaled copy would not match rectangles drawn at that scale. */
function still(g, key, paint) {
  const m = g.getTransform();
  if (m.a !== 1 || m.d !== 1 || m.b || m.c) return paint(g);
  g.drawImage(cached(key, T, T, paint), 0, 0);
}
function rows(g, art, pal, x, y, k) {
  x = x || 0; y = y || 0; k = k || 1;
  art.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const col = pal[row[i]]; if (col) px(g, x + i * k, y + j * k, k, k, col); } });
}
// Sprite letters: o outline, m l d the good's colour (and lighter and darker), w white, k near black, y gold, s silver,
// b blue, r red, g the skin's glow, and any letters the skin adds (`ink`).
const palette = (skin = S) => Object.assign({ o: skin.line, w: '#ffffff', k: '#1b1b22', y: '#ffd23f', s: '#cfd6de', b: '#4fb4ff', r: '#ef5a43', g: skin.glow }, skin.ink);
let basePalette = { o: LINE, w: '#ffffff', k: '#1b1b22', y: '#ffd23f', s: '#cfd6de', b: '#4fb4ff', r: '#ef5a43', g: GOLD };
/* ---------- plain goods and buildings: an accessibility setting ---------- */
// With it on, every good is a plain shape in a dull colour, the same in every look. The shape gives its stage (square:
// raw goods and waste, circle: parts, diamond: assemblies, hexagon: top products) and a pattern, its place in that list,
// tells goods of one stage apart without colour.
const PLAIN_STAGES = {
  square: 'iron_ore copper_ore coal sand gold_ore bauxite lithium titanium_ore rare_earth slag scrap',
  circle: 'iron_ingot copper_ingot glass gold_ingot aluminium plate wire steel magnet titanium foil flux fuel catalyst',
  diamond: 'gear lens beam motor circuit cell chip assay_report stress_report frame',
  hexagon: 'engine sensor computer drone robot satellite dossier servo thruster avionics rocket',
};
const OUTLINE = {
  square: (x, y) => x >= 1 && x <= 8 && y >= 1 && y <= 8,
  circle: (x, y) => (x - 4.5) ** 2 + (y - 4.5) ** 2 <= 4.1 ** 2,
  diamond: (x, y) => Math.abs(x - 4.5) + Math.abs(y - 4.5) <= 5,
  hexagon: (x, y) => Math.abs(y - 4.5) <= 5 - Math.abs(x - 4.5) / 2, // pointed top and bottom, straight sides
};
const PATTERNS = [() => false, (x, y) => (x + y) % 3 === 0, (x, y) => x % 3 === 2 && y % 3 === 2, (x, y) => ((x >> 1) + (y >> 1)) % 2 === 0,
  (x, y) => x === 4 || x === 5 || y === 4 || y === 5, (x, y) => y % 2 === 0, x => x % 2 === 0]; // plain, stripes, dots, checks, cross, rows, columns
const lum = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).reduce((a, v, i) => a + v * [.299, .587, .114][i], 0);
const dull = c => { const l = Math.round(lum(c)).toString(16).padStart(2, '0'); return mix(c, '#' + l + l + l, .5); };
const PLAIN = {}; // good → [its shape key, dull colour]; a dark good's pattern is lighter, not darker
for (const shape in PLAIN_STAGES) PLAIN_STAGES[shape].split(' ').forEach((id, k) => {
  if (ITEMS[id]) PLAIN[id] = [`plain:${shape}:${k % PATTERNS.length}:${lum(ITEMS[id].c) < 90 ? 'l' : 'd'}`, dull(ITEMS[id].c)];
});
const plainArt = (key, n = 10) => { // n x n pixels; 6 for the small one on a plain building
  const [, shape, p, ink] = key.split(':'), at = v => (v + .5) * 10 / n - .5;
  const inside = (x, y) => x >= 0 && y >= 0 && x < n && y < n && OUTLINE[shape](at(x), at(y));
  return [...Array(n).keys()].map(y => [...Array(n).keys()].map(x => !inside(x, y) ? '.'
    : [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !inside(x + a, y + b)) ? 'o' : PATTERNS[p](x, y) ? ink : 'm').join(''));
};
let plainShown = false;
let labels = null; // each building's label in the look in use, made when first needed
const showPlain = on => { plainShown = !!on; cache.clear(); };
/* A good's [shape, colour] in the skin in use: the industrial skin uses the engine's own. */
const lookOf = id => plainShown ? PLAIN[id] : S.items ? S.items[id] : [ITEMS[id].shape, ITEMS[id].c];
// Pins can carry a good from a different look without changing the floor or its plain-goods setting.
function pinItem(g, skin, id, x, y, size) {
  const [shape, col] = skin.items ? skin.items[id] : [ITEMS[id].shape, ITEMS[id].c];
  const art = skin.shapes[shape] || SHAPES[shape];
  const pal = Object.assign(palette(skin),
    { m: col, l: light(col), d: dark(col) });
  g.save();
  g.translate(x - size / 2, y - size / 2);
  g.scale(size / 20, size / 20);
  rows(g, double(art), pal);
  g.restore();
}
const sprite = (id, k = 1) => {
  const [shape, col] = lookOf(id), art = S.shapes[shape] || SHAPES[shape] || plainArt(shape);
  return cached(`item:${id}:${k}`, 10 * k, 10 * k, c => rows(c, k === 2 ? double(art) : art, Object.assign({}, basePalette, { m: col, l: light(col), d: dark(col) })));
};
/* Sprite letter rows at twice the size, for the big buildings, where a stretched sprite looks coarse beside the
   building's own one-pixel lines. Scale2x rounds its diagonals and corners, then its outer outline is thinned back to
   one pixel. */
function double(art) {
  const H = art.length, W = art[0].length, at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? '.' : art[y][x]);
  const out = Array.from({ length: H * 2 }, () => Array(W * 2).fill('.'));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const P = at(x, y), A = at(x, y - 1), B = at(x + 1, y), C = at(x - 1, y), D = at(x, y + 1);
    let e = [P, P, P, P];
    if (C !== B && A !== D) e = [C === A ? C : P, A === B ? B : P, C === D ? C : P, D === B ? B : P];
    out[2 * y][2 * x] = e[0]; out[2 * y][2 * x + 1] = e[1]; out[2 * y + 1][2 * x] = e[2]; out[2 * y + 1][2 * x + 1] = e[3];
  }
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], get = (x, y) => (out[y] && out[y][x]) || '.';
  const rim = (x, y) => at(x, y) === 'o' && N4.some(([dx, dy]) => at(x + dx, y + dy) === '.'); // an outer outline pixel
  const thin = out.map(r => r.slice());
  for (let y = 0; y < H * 2; y++) for (let x = 0; x < W * 2; x++) {
    if (out[y][x] !== 'o' || !rim(x >> 1, y >> 1)) continue;
    let open = false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (get(x + dx, y + dy) === '.') open = true;
    if (open) continue;
    const fill = N4.map(([dx, dy]) => get(x + dx, y + dy)).find(c => c !== 'o' && c !== '.');
    if (fill) thin[y][x] = fill;
  }
  return thin.map(r => r.join(''));
}
// Purity marks (a good's tier pip, a machine's minimum) show only while purity is in play; the interface says so.
let pureShown = true;
const showPurity = on => { pureShown = !!on; };
// The meters of what idle machines are holding are a setting, off unless the player turns them on (see `stash`).
let stashShown = false;
const showStash = on => { stashShown = !!on; };
function item(g, id, x, y, pu, k = 1) { // centred on (x, y); a corner pip shows the purity tier of a real good
  const X = Math.round(x), Y = Math.round(y), smooth = g.imageSmoothingEnabled;
  g.imageSmoothingEnabled = false; // a 3x or bigger good is stretched, but never blurred
  g.drawImage(sprite(id, k === 2 ? 2 : 1), X - 5 * k, Y - 5 * k, 10 * k, 10 * k);
  g.imageSmoothingEnabled = smooth;
  if (pu === undefined || !pureShown) return;
  px(g, X + 1, Y + 1, 4, 4, LINE); px(g, X + 2, Y + 2, 2, 2, TIERS[F.tierOf(pu)].c);
}
function unknown(g, x, y) {
  g.drawImage(cached('unknown', 10, 10, c => rows(c, UNKNOWN, { o: LINE, k: '#5d4b6e', w: '#e2d8f0' })), Math.round(x) - 5, Math.round(y) - 5);
}
/* A 7x7 diamond in a tier's colour, used wherever a purity requirement is shown. */
function gem(g, x, y, tier, color) { rows(g, GEM, { o: LINE, c: color || TIERS[tier].c, w: '#ffffff' }, x, y); }
const textWidth = (str, k) => [...str].reduce((n, ch) => n + (FONT[ch][0].length + 1) * k, -k);
function text(g, str, x, y, color, k) {
  for (const ch of str) { rows(g, FONT[ch], { 1: color }, x, y, k); x += (FONT[ch][0].length + 1) * k; }
}

/* ---------- belts ---------- */
const sidePoint = d => [MID + DX[d] * MID, MID + DY[d] * MID];
const corner = (a, b) => [a === 1 || b === 1 ? T : 0, a === 2 || b === 2 ? T : 0];
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function bend(f, o) { // the quarter circle that joins two neighbouring sides
  const c = corner(f, o), a = sidePoint(f), b = sidePoint(o);
  const start = Math.atan2(a[1] - c[1], a[0] - c[0]);
  return { c, start, turn: wrap(Math.atan2(b[1] - c[1], b[0] - c[0]) - start) };
}
/* Where something p (0..1) of the way from side f to side o sits. o = null stops at the centre. */
function pathPoint(f, o, p) {
  const a = sidePoint(f), m = [MID, MID];
  if (o === null) return lerp(a, m, p);
  if (o === opp(f)) return lerp(a, sidePoint(o), p);
  if (o === f) return p < .5 ? lerp(a, m, p * 2) : lerp(m, a, p * 2 - 1);
  const q = bend(f, o), t = q.start + q.turn * p;
  return [q.c[0] + MID * Math.cos(t), q.c[1] + MID * Math.sin(t)];
}
/* For one pixel: distance from the track's centre line, and distance along it (0..24). */
function measure(f, o, x, y) {
  if (o === opp(f)) {
    const a = sidePoint(f), ex = x - a[0], ey = y - a[1];
    return [Math.abs(ex * DY[f] - ey * DX[f]), -(ex * DX[f] + ey * DY[f])];
  }
  const q = bend(f, o), t = wrap(Math.atan2(y - q.c[1], x - q.c[0]) - q.start) / q.turn;
  return [Math.abs(Math.hypot(x - q.c[0], y - q.c[1]) - MID), Math.max(0, Math.min(1, t)) * T];
}
/* `jam` is 0 for a belt running freely, 1 for one queuing (yellow; its chevrons still move) and 2 for one that has
   stopped (red; its chevrons stop). */
function track(ins, outs, frame, jam = 0) {
  if (jam === 2) frame = 0;
  const [surface, chevron] = jam === 2 ? [JAM_SURFACE, JAM_CHEVRON] : jam ? [QUEUE_SURFACE, QUEUE_CHEVRON] : [SURFACE, CHEVRON];
  return cached(`track:${ins.join('')}:${outs.join('')}:${frame}:${jam}`, T, T, g => {
    const segs = [];
    for (const f of ins) for (const o of outs) if (f !== o) segs.push([f, o]);
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      let v = 99, u = 0;
      for (const [f, o] of segs) { const m = measure(f, o, x + .5, y + .5); if (m[0] < v) { v = m[0]; u = m[1]; } }
      let col = null;
      if (v < 5) col = v < 4 && ((u + v - frame) % 8 + 8) % 8 < 2.2 ? chevron : surface;
      else if (v < 6.6) col = v < 5.6 ? RAIL_HI : RAIL;
      else if (v < 7.6) col = LINE;
      if (col) px(g, x, y, 1, 1, col);
    }
  });
}
function bridge(g, vFrom, hFrom, frame, vJam = 0, hJam = 0) {
  g.drawImage(track([vFrom], [opp(vFrom)], frame, vJam), 0, 0);
  px(g, 0, 3, T, 19, 'rgba(20,8,4,.4)');
  g.drawImage(track([hFrom], [opp(hFrom)], frame, hJam), 0, 0);
  // The deck rails stay visible when the upper lane is packed with goods.
  const [hi, lo] = hJam === 2 ? [JAM_CHEVRON, JAM_SURFACE] : hJam ? [QUEUE_CHEVRON, QUEUE_SURFACE] : S.deck;
  for (const y of [2, 19]) {
    px(g, 1, y, 22, 4, LINE); px(g, 2, y + 1, 20, 1, hi); px(g, 2, y + 2, 20, 1, lo);
    for (const x of [1, 11, 20]) { px(g, x, y - 1, 3, 5, LINE); px(g, x + 1, y, 1, 3, GOLD); }
  }
}

/* ---------- machines ---------- */
/* A rectangle described against the top edge, turned to face the given side. */
function sideRect(g, side, x, y, w, h, c) {
  if (side === 0) px(g, x, y, w, h, c);
  else if (side === 1) px(g, T - y - h, x, h, w, c);
  else if (side === 2) px(g, T - x - w, T - y - h, w, h, c);
  else px(g, y, T - x - w, h, w, c);
}
/* A small blue arrowhead on one edge, pointing out: which way steam flows on, in the Steam view. Smaller than a port's
   and steam-blue, so the two never read alike. */
function steamArrow(g, side) {
  g.drawImage(cached(`steam:${side}`, T, T, c => {
    [2, 4, 6].forEach((w, y) => sideRect(c, side, MID - w / 2 - 1, y + 1, w + 2, 1, '#123a52'));
    sideRect(c, side, MID - 3, 4, 6, 1, '#123a52');
    [2, 4, 6].forEach((w, y) => sideRect(c, side, MID - w / 2, y + 1, w, 1, '#8fd8ff'));
  }), 0, 0);
}
/* A fat arrowhead on one edge, pointing into the fixture for an input and out of it for an output. */
function port(g, side, kind, inward) {
  g.drawImage(cached(`port:${side}:${kind}:${inward ? 1 : 0}`, T, T, c => {
    const [fill, rim, shine] = PORT[kind];
    const widths = inward ? [12, 10, 8, 6, 4, 2] : [2, 4, 6, 8, 10, 12];
    widths.forEach((w, y) => sideRect(c, side, MID - w / 2 - 1, y, w + 2, 1, rim));
    sideRect(c, side, MID - widths[5] / 2, 6, widths[5], 1, rim);
    widths.forEach((w, y) => sideRect(c, side, MID - w / 2, y, w, 1, fill));
    sideRect(c, side, MID - 1, inward ? 1 : 3, 2, 2, shine);
  }), 0, 0);
}
/* The good a port of a big machine takes or gives: a swatch of its colour beside the arrow, on the same edge. */
function portGood(g, side, it) {
  const col = lookOf(it)[1];
  sideRect(g, side, MID + 7, 0, 5, 5, LINE); sideRect(g, side, MID + 8, 1, 3, 3, col);
}
/* Where goods go in and come out, drawn over the top of everything so a queue never hides it.
   `o.fed` lists the sides a belt arrives on (for sellers and labs); `o.stuck` flashes a blocked output. */
function ports(g, c, o) {
  o = o || {};
  const bad = k => o.stuck === k && Math.floor((o.time || 0) * 3) % 2 === 0;
  if (c.t === 'seller' || c.t === 'lab') { for (const k of c.ins || [0, 1, 2, 3]) port(g, k, 'in', true); return; } // every open side, fed or not
  if (F.isDump(c.t)) { // a waste depot: arrows where fed, and out of the side its waste is sent on from, once chosen
    for (const k of o.fed || []) if (k !== c.oe) port(g, k, 'in', true);
    if (c.oe !== undefined) port(g, c.oe, 'out', false);
    return;
  }
  if (c.t === 'lift' || F.BURNERS[c.t]) { for (const k of o.fed || []) port(g, k, 'in', true); return; } // any side; arrows where fed
  if (c.t === 'solar' || c.t === 'fixer' || c.t === 'rebooter' || c.t === 'pipe') return; // takes nothing in
  if (c.t === 'buyer' || c.t === 'exit') return port(g, c.d, bad('out') ? 'stuck' : 'out', false);
  if (c.t === 'split') { // arrows on connected sides only, or a grey one on every side while nothing is attached
    const ins = o.ins || [3], outs = o.outs || [0, 1, 2];
    if (!ins.length && !outs.length) for (let k = 0; k < 4; k++) port(g, k, 'low', false);
    for (const k of ins) port(g, k, 'in', true);
    for (const k of outs) port(g, k, k === c.prio ? 'prio' : 'out', false);
    return;
  }
  if (c.t !== 'sorter' && !F.isMachine(c.t)) return;
  for (let k = 0; k < 4; k++) if (F.takesFrom(c, k)) port(g, k, 'in', true);
  port(g, c.d, bad('out') ? 'stuck' : 'out', false);
  if (c.t === 'sorter') return port(g, F.sideDir(c), 'low', false);
  if (F.byDir(c) >= 0) port(g, F.byDir(c), bad('by') ? 'stuck' : o.swept ? 'swept' : 'by', false); // blue: a waste depot takes it
}
function body(g, c) {
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)'); px(g, 23, 3, 1, 20, 'rgba(0,0,0,.3)');
  px(g, 2, 1, 20, 22, LINE); px(g, 1, 2, 22, 20, LINE);
  px(g, 2, 2, 20, 20, c);
  px(g, 2, 2, 20, 1, light(c, .45)); px(g, 2, 3, 1, 15, light(c, .25));
  px(g, 21, 3, 1, 15, dark(c, .22)); px(g, 2, 18, 20, 1, dark(c, .15)); px(g, 2, 19, 20, 3, dark(c, .35));
}
/* The same frame as body(), stretched over a big building's whole footprint. */
function bigBody(g, c, W, H) {
  px(g, 3, H - 1, W - 4, 1, 'rgba(0,0,0,.3)'); px(g, W - 1, 3, 1, H - 4, 'rgba(0,0,0,.3)');
  px(g, 2, 1, W - 4, H - 2, LINE); px(g, 1, 2, W - 2, H - 4, LINE);
  px(g, 2, 2, W - 4, H - 4, c);
  px(g, 2, 2, W - 4, 1, light(c, .45)); px(g, 2, 3, 1, H - 9, light(c, .25));
  px(g, W - 3, 3, 1, H - 9, dark(c, .22)); px(g, 2, H - 6, W - 4, 1, dark(c, .15)); px(g, 2, H - 5, W - 4, 3, dark(c, .35));
}
/* What an idle machine is sitting on, where a working one shows its progress: a meter for each input, filled in that
   good's colour, with a notch between the goods it can hold when that is only a few. `x`, `y` and `w` place the
   meter's inner track (2 px tall); nothing is drawn while it holds nothing. */
function stash(g, c, rec, x, y, w) {
  const inv = c.inv || {}, extra = Object.keys(inv).filter(k => !rec.in.includes(k) && inv[k].length); // a washer's ore is not one of its inputs
  const kinds = rec.in.concat(extra);
  if (!kinds.some(k => inv[k] && inv[k].length)) return;
  const n = kinds.length, seg = Math.max(1, Math.floor((w - (n - 1)) / n)), total = seg * n + n - 1, x0 = x + Math.floor((w - total) / 2);
  px(g, x0 - 1, y - 1, total + 2, 4, LINE);
  kinds.forEach((k, j) => {
    const cap = rec.in.includes(k) ? F.holdOf(c, k) : 2, have = inv[k] ? inv[k].length : 0, sx = x0 + j * (seg + 1);
    const col = ITEMS[k] ? lookOf(k)[1] : '#ffffff', rgb = [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16));
    px(g, sx, y, seg, 2, rgb[0] * .299 + rgb[1] * .587 + rgb[2] * .114 < 90 ? '#a39a92' : '#4a3a31'); // dark goods (coal) need a pale track
    if (have) px(g, sx, y, Math.min(seg, Math.max(1, Math.round(seg * have / cap))), 2, col);
    if (cap <= 4 && seg >= cap * 2) for (let u = 1; u < cap; u++) px(g, sx + Math.round(seg * u / cap), y, 1, 2, LINE);
  });
}
/* A routing buffer shows stored volume below its hatch. */
function cacheTile(g, c, fw, fh) {
  const W = fw * T, H = fh * T, k = F.CACHE[c.t] === 50 ? 2 : 1;
  const bw = W - 12, by = H - 6, load = Math.round(bw * c.q.length / F.CACHE[c.t]);
  const body = cached(`storage:${c.t}:${fw}`, W, H, p => {
    const [color, shape] = S.cacheArt, x = W / 2, y = Math.floor(H / 2) - 1;
    S.bigBody(p, color, W, H);
    px(p, x - 6 * k, y - 6 * k, 12 * k, 12 * k, LINE);
    px(p, x - 6 * k + 1, y - 6 * k + 1, 12 * k - 2, 12 * k - 2, dark(color, .5));
    rows(p, shape, { o: LINE, l: light(color, .6), m: color, d: dark(color, .32), g: GOLD, w: '#faf4df' }, x - 5 * k, y - 5 * k, k);
    px(p, 5, by - 1, bw + 2, 4, LINE);
    px(p, 6, by, bw, 2, dark(color, .55));
  });
  g.drawImage(body, 0, 0);
  if (load) px(g, 6, by, load, 2, GOLD);
}
/* A big building: its machinery repeated on every tile, and a wide hatch showing the product in the middle. */
function bigTile(g, c, o, fw, fh) {
  const look = S.looks[c.t], W = fw * T, H = fh * T, time = o.time || 0, on = !!o.working;
  S.bigBody(g, look[0], W, H);
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) { g.save(); g.translate(x * T, y * T); look[2](g, time + (x + y) * .37, on); g.restore(); }
  const k = fw > 1 && fh > 1 ? 2 : 1, hs = 14 * k, x0 = Math.round(W / 2 - hs / 2), y0 = Math.round(H / 2 - hs / 2) - k;
  px(g, x0 - 1, y0 - 1, hs + 2, hs + 2, LINE); px(g, x0, y0, hs, hs, look[1]); px(g, x0, y0, hs, k, dark(look[1], .3));
  const rec = MACHINES[c.t];
  if (c.t === 'heatcore') item(g, 'flux', W / 2, y0 + hs / 2, undefined, k); // the fuel it burns
  else if (F.isDump(c.t)) item(g, c.q && c.q.length ? c.q[0].i : 'slag', W / 2, y0 + hs / 2, undefined, k); // the waste it holds
  else if (!rec) { // a coin or a flask, drawn at the hatch's own scale
    const art = c.t === 'bigsell' || c.t === 'condenser' ? S.coin : S.flask;
    g.drawImage(cached(`big:${c.t}:${k}`, 10 * k, 10 * k, x => rows(x, k === 2 ? double(art) : art, Object.assign({}, basePalette, { b: '#63ecc9' }))), x0 + (hs - 10 * k) / 2, y0 + (hs - 10 * k) / 2);
  }
  else {
    item(g, rec.out, W / 2, y0 + hs / 2, undefined, k);
    if (c.p !== null && c.p !== undefined) {
      const bw = 10 * k, bx = Math.round(W / 2 - bw / 2 - 1), by = y0 + hs + 1;
      px(g, bx, by, bw + 2, 3, LINE); px(g, bx + 1, by + 1, bw, 1, '#5a463c'); px(g, bx + 1, by + 1, Math.round(bw * Math.min(1, c.p)), 1, '#8dff96');
    } else if (stashShown) stash(g, c, rec, Math.round(W / 2 - 5 * k), y0 + hs + 2, 10 * k);
    if (rec.min && pureShown) gem(g, W - 7, H - 7, F.tierOf(rec.min));
  }
}
function hatch(g, c) { px(g, 5, 4, 14, 14, LINE); px(g, 6, 5, 12, 12, c); px(g, 6, 5, 12, 1, dark(c, .3)); }
const step = (time, rate, n) => Math.floor(time * rate) % n;
const corners = fn => [[2, 2], [18, 2], [2, 17], [18, 17]].forEach(([x, y], k) => fn(x, y, k)); // 4 x 4 spots
function wheel(g, x, y, at, rim, spoke) { // a small spinning disc
  px(g, x + 1, y, 2, 4, LINE); px(g, x, y + 1, 4, 2, LINE); px(g, x + 1, y + 1, 2, 2, rim);
  const [a, b] = [[1, 0], [3, 1], [2, 3], [0, 2]][at]; px(g, x + a, y + b, 1, 1, spoke);
}
function leds(g, x, y, on, k, time) {
  for (let j = 0; j < 3; j++) { px(g, x, y + j * 2, 4, 1, LINE); px(g, x + 1 + ((j + k) % 2), y + j * 2, 1, 1, on && (step(time, 7, 3) + j + k) % 3 ? '#7dffb0' : '#3f6a60'); }
}
function stack(g, x, brick, on, f) {
  px(g, x, 0, 5, 7, LINE); px(g, x + 1, 1, 3, 5, brick); px(g, x + 1, 1, 3, 1, light(brick, .45));
  if (on) px(g, x + 1 + (f === 1), f === 2 ? 0 : 1, 2, 2, 'rgba(250,244,236,.85)');
}
/* Every product has its own building: a body colour, the inside of its hatch, and moving parts. */
const LOOK = {
  smelter: ['#c2503c', '#3d2b30', (g, t, on) => {
    const f = step(t, 7, 3); stack(g, 1, '#6d5a55', on, f);
    for (const y of [8, 13]) { px(g, 2, y, 3, 1, '#8c3427'); px(g, 19, y, 3, 1, '#8c3427'); }
    if (on) for (const x of [2, 19]) { px(g, x, 18, 3, 3, '#ff7a1a'); px(g, x + (f % 2), 16 + (f === 1), 2, 3, GOLD); }
    else for (const x of [3, 20]) px(g, x, 19, 1, 1, '#ff7a1a');
  }],
  blast: ['#6d6478', '#7a2c12', (g, t, on) => { // twin stacks, hazard collar and a white-hot mouth
    const f = step(t, 11, 3);
    stack(g, 1, '#3a3440', false, f); stack(g, 18, '#3a3440', false, f);
    for (const x of [2, 19]) { px(g, x, 3, 3, 1, GOLD); if (on) px(g, x + (f === 1), f === 2 ? 0 : 1, 2, 2, '#3c343e'); }
    for (let x = 2; x < 22; x++) for (let y = 18; y < 21; y++) px(g, x, y, 1, 1, (x + y) % 6 < 3 ? '#ff8a3d' : '#2a2226');
    for (const x of [2, 19]) {
      if (on) { px(g, x, 11, 3, 6, '#ff5a1a'); px(g, x + (f % 2), 9 + (f === 1), 2, 6, GOLD); px(g, x + 1, 13, 1, 3, '#ffffff'); }
      else px(g, x, 14, 3, 2, '#7a3a24');
    }
  }],
  crucible: ['#b9662c', '#4a2414', (g, t, on) => {
    for (const x of [1, 17]) {
      px(g, x, 16, 6, 6, LINE); px(g, x + 1, 17, 4, 4, '#5a4a50'); px(g, x + 1, 17, 4, 2, on ? '#ffb02e' : '#a1531f');
      if (on) px(g, x + 1 + step(t + x, 6, 4), 17, 1, 1, '#fff3b0');
    }
    px(g, 2, 2, 3, 3, '#e8975a'); px(g, 19, 2, 3, 3, '#e8975a'); if (on) px(g, 3, 5 + step(t, 8, 8), 1, 2, '#ffd23f');
  }],
  kiln: ['#d39a62', '#6b3416', (g, t, on) => { // a domed brick oven
    for (const [x, y, w] of [[1, 1, 5], [1, 2, 3], [1, 3, 2], [1, 4, 1], [18, 1, 5], [20, 2, 3], [21, 3, 2], [22, 4, 1]]) px(g, x, y, w, 1, LINE);
    for (let y = 6; y < 22; y += 4) for (const x of [2, 19]) { px(g, x, y, 3, 1, '#a76c3e'); px(g, x + ((y / 2) % 3 | 0), y - 3, 1, 3, '#a76c3e'); }
    if (on) { const f = step(t, 6, 3); for (const x of [3, 20]) px(g, x - (f === 1), 3 + f, 2, 1, '#fff3d0'); }
  }],
  refinery: ['#a98a1e', '#4a3a10', (g, t, on) => {
    for (const x of [2, 20]) { px(g, x - 1, 2, 4, 20, LINE); px(g, x, 2, 2, 20, '#e8c547'); px(g, x, 2, 1, 20, '#fff0a0'); }
    for (const y of [3, 18]) for (const x of [1, 18]) { px(g, x, y, 5, 3, LINE); px(g, x + 1, y + 1, 3, 1, '#c2503c'); }
    if (on) for (const x of [20, 2]) px(g, x, 6 + step(t + x / 7, 9, 11), 2, 2, '#ffffff');
  }],
  electro: ['#4a68b0', '#101c44', (g, t, on) => {
    corners((x, y) => { px(g, x, y, 4, 4, LINE); px(g, x + 1, y + 1, 2, 2, '#c8d8ff'); });
    const f = step(t, 14, 4);
    for (const x of [3, 19]) for (let k = 0; k < 11; k++) {
      if (!on && k % 4) continue;
      px(g, x + (on ? [0, 1, 2, 1][(k + f) % 4] : 1), 6 + k, 1, 1, on ? (f % 2 ? '#ffffff' : '#7fe8ff') : '#8fa4d8');
    }
  }],
  crusher: ['#837b6e', '#2c2824', (g, t, on) => {
    const s = on ? step(t, 10, 2) : 0;
    for (const x of [2, 6, 15, 19]) {
      px(g, x, 2, 3, 2 + s, '#e8e2d4'); px(g, x + 1, 4 + s, 1, 2, '#e8e2d4');
      px(g, x, 20 - s, 3, 2 + s, '#e8e2d4'); px(g, x + 1, 18 - s, 1, 2, '#e8e2d4');
    }
    for (const x of [2, 19]) { px(g, x, 9, 3, 6, LINE); px(g, x + 1, 10 + s, 1, 4, '#c9a24a'); }
  }],
  recycler: ['#4c8c4a', '#173a1c', (g, t, on) => {
    const at = on ? step(t, 6, 4) : 0;
    corners((x, y, k) => {
      const turn = (k + at) % 4;
      px(g, x, y, 4, 4, '#2f6a30');
      [[[0, 0, 4, 1], [3, 1, 1, 2]], [[3, 0, 1, 4], [1, 3, 2, 1]], [[0, 3, 4, 1], [0, 1, 1, 2]], [[0, 0, 1, 4], [1, 0, 2, 1]]][turn]
        .forEach(([a, b, w, h]) => px(g, x + a, y + b, w, h, '#b6ffa8'));
    });
  }],
  press: ['#4779bd', '#17283f', (g, t, on) => {
    const s = on ? [0, 1, 2, 1][step(t, 9, 4)] : 0;
    for (const x of [2, 19]) {
      px(g, x + 1, 2, 1, 2 + s, '#aab6c8'); px(g, x, 4 + s, 3, 2, '#e6ecf4'); px(g, x, 6 + s, 3, 1, LINE);
      for (let y = 17; y < 21; y++) for (let k = 0; k < 3; k++) px(g, x + k, y, 1, 1, (x + k + y) % 4 < 2 ? GOLD : '#2a2226');
    }
  }],
  drawer: ['#2f7f9e', '#0f2c38', (g, t, on) => {
    const at = on ? step(t, 12, 4) : 0;
    corners((x, y, k) => wheel(g, x, y, (at + k) % 4, '#ff9a52', '#fff0d8'));
    for (const x of [3, 20]) { px(g, x, 6, 1, 11, '#ff9a52'); if (on) px(g, x, 6 + step(t, 16, 11), 1, 1, '#ffffff'); }
  }],
  cutter: ['#8f97aa', '#2a2e3a', (g, t, on) => {
    const at = on ? step(t, 14, 2) : 0;
    corners((x, y) => {
      px(g, x, y, 4, 4, '#5f6678'); px(g, x + 1, y + 1, 2, 2, '#f4f7fb');
      (at ? [[0, 0], [3, 0], [0, 3], [3, 3]] : [[1, -1], [3, 1], [2, 3], [-1, 2]]).forEach(([a, b]) => px(g, x + a, y + b, 1, 1, '#ffffff'));
    });
    for (const x of [2, 20]) for (let y = 7; y < 17; y += 3) px(g, x, y, 2, 1, '#59607a');
  }],
  grinder: ['#35a3a0', '#0d3534', (g, t, on) => {
    const at = on ? step(t, 18, 4) : 0;
    wheel(g, 2, 2, at, '#d9d2c0', '#6a5f4a'); wheel(g, 18, 17, at, '#d9d2c0', '#6a5f4a');
    for (const [x, y] of [[20, 3], [3, 19]]) { px(g, x - 1, y, 3, 1, '#bff8f2'); px(g, x, y - 1, 1, 3, '#bff8f2'); }
    if (on) { const f = step(t, 11, 3); px(g, 6 + f, 2 + f, 1, 1, GOLD); px(g, 17 - f, 21 - f, 1, 1, GOLD); }
  }],
  roller: ['#93a7bd', '#2b3848', (g, t, on) => {
    const at = on ? step(t, 12, 4) : 0;
    for (const y of [2, 18]) for (const x of [2, 15]) {
      px(g, x, y, 7, 4, LINE); px(g, x, y + 1, 7, 2, '#e8f0f8');
      for (let k = at; k < 7; k += 4) px(g, x + k, y + 1, 1, 2, '#5d7089');
    }
  }],
  beammill: ['#55677f', '#1c2533', (g, t, on) => {
    const at = on ? step(t, 9, 4) : 0;
    for (const x of [2, 20]) {
      for (let y = 2 + at; y < 21; y += 4) px(g, x - 1, y, 4, 1, '#8c5a34');
      px(g, x, 2, 1, 20, '#dfe8f2'); px(g, x + 1, 2, 1, 20, '#8ea4b5');
    }
    if (on) for (const x of [6, 17]) px(g, x, 20, 1, 2, '#ff7a1a');
  }],
  converter: ['#8a58b0', '#2c1a40', (g, t, on) => {
    for (const x of [2, 19]) { px(g, x, 3, 3, 2, '#d9c2ee'); px(g, x + 1, 5, 1, 2, '#d9c2ee'); }
    for (let k = 0; k < 4; k++) {
      const y = on ? 20 - (Math.floor(t * 9) + k * 3) % 12 : 14 + k * 2;
      if (on || k % 3 === 0) px(g, (k < 2 ? 2 : 20) + (k % 2 ? 1 : 0), y, on ? 2 - (k % 2) : 1, on ? 2 - (k % 2) : 1, '#f2ddff');
    }
  }],
  winder: ['#3f8f78', '#10342b', (g, t, on) => {
    const at = on ? step(t, 12, 4) : 0;
    corners((x, y, k) => {
      px(g, x, y, 4, 4, '#d9772f'); px(g, x + 1, y + 1, 2, 2, LINE);
      const [a, b] = [[0, 0], [3, 0], [3, 3], [0, 3]][(at + k) % 4]; px(g, x + a, y + b, 1, 1, '#ffe0b8');
    });
    for (const x of [2, 19]) for (let y = 8; y < 16; y += 2) px(g, x, y, 3, 1, '#ff9a52');
  }],
  etcher: ['#2f8f48', '#0c2e17', (g, t, on) => {
    for (const [x, y, w, h] of [[2, 3, 4, 1], [5, 3, 1, 2], [18, 2, 1, 4], [19, 5, 3, 1], [3, 15, 1, 6], [4, 20, 3, 1], [20, 14, 1, 7], [17, 20, 3, 1], [2, 9, 3, 1], [19, 11, 3, 1]]) px(g, x, y, w, h, '#e8c547');
    const f = on ? step(t, 8, 4) : -1;
    [[2, 3], [21, 5], [3, 15], [17, 20]].forEach(([x, y], k) => px(g, x, y, 1, 1, f === k ? '#ffffff' : '#fff0a0'));
  }],
  chipfab: ['#ccd5e4', '#1c2f52', (g, t, on) => {
    corners((x, y) => { px(g, x, y, 4, 4, LINE); px(g, x + 1, y + 1, 2, 2, '#4fb4ff'); });
    for (const x of [2, 19]) { px(g, x, 7, 3, 10, '#7f8ca8'); px(g, x, on ? 7 + step(t, 14, 10) : 11, 3, 1, '#6ff2ff'); }
  }],
  cellplant: ['#7460c4', '#22174a', (g, t, on) => {
    const level = on ? step(t, 4, 5) : 1;
    for (const x of [2, 18]) for (const y of [2, 15]) {
      px(g, x, y, 4, 7, LINE); px(g, x + 1, y - 1, 2, 1, '#e6ecf4');
      for (let k = 0; k < 4; k++) px(g, x + 1, y + 5 - k, 2, 1, k < level ? '#8dff96' : '#4a3d80');
    }
  }],
  bench: ['#33589a', '#0c1830', (g, t, on) => {
    for (const x of [1, 18]) { px(g, x + 1, 1, 3, 5, LINE); px(g, x, 2, 5, 3, LINE); px(g, x + 1, 2, 3, 3, '#8fd8ff'); px(g, x + 1, 2, 1, 1, '#ffffff'); }
    for (const x of [3, 20]) { px(g, x, 15, 1, 7, '#cfe4ff'); px(g, x - 1, 18, 3, 1, '#cfe4ff'); }
    if (on) px(g, step(t, 3, 2) ? 3 : 20, 3, 1, 1, '#ff6b5a');
  }],
  motorshop: ['#a8453a', '#3a1512', (g, t, on) => {
    const s = on ? step(t, 6, 3) : 0;
    corners((x, y) => { px(g, x, y, 3, 3, LINE); px(g, x + 1, y + 1, 1, 1, GOLD); });
    px(g, 2, 7 + s, 4, 2, '#e6ecf4'); px(g, 18, 13 - s, 4, 2, '#e6ecf4'); px(g, 2, 6 + s, 1, 4, '#8a95a8'); px(g, 21, 12 - s, 1, 4, '#8a95a8');
  }],
  compute: ['#2e5568', '#071820', (g, t, on) => { corners((x, y, k) => leds(g, x, y, on, k, t)); }],
  dronebay: ['#c98d1f', '#3c2706', (g, t, on) => {
    const a = on ? step(t, 16, 2) : 0;
    corners((x, y) => {
      px(g, x + 1, y + 1, 2, 2, LINE);
      if (a) { px(g, x, y, 1, 1, '#fff6dc'); px(g, x + 3, y + 3, 1, 1, '#fff6dc'); px(g, x + 3, y, 1, 1, '#fff6dc'); px(g, x, y + 3, 1, 1, '#fff6dc'); }
      else { px(g, x - 1, y + 1, 6, 1, '#fff6dc'); px(g, x + 1, y - 1, 1, 2, '#fff6dc'); }
    });
    for (const x of [2, 20]) for (let y = 8; y < 16; y += 3) px(g, x, y, 2, 2, '#2a2226');
  }],
  robotshop: ['#8d9098', '#26282e', (g, t, on) => {
    const s = on ? step(t, 5, 2) : 1;
    for (const x of [2, 19]) {
      px(g, x + 1, 2, 1, 5, '#ffd23f'); px(g, x - s + 1, 7, 1 + s * 2, 1, '#ffd23f'); px(g, x - s + 1, 8, 1, 2, '#ffd23f'); px(g, x + s + 1, 8, 1, 2, '#ffd23f');
      px(g, x, 15, 3, 6, LINE); px(g, x + 1, 16 + (on ? step(t + x, 7, 4) : 0), 1, 1, '#ff6b5a');
    }
  }],
  satbay: ['#7a3f8c', '#220c2e', (g, t, on) => {
    for (const [x, y, w] of [[2, 2, 2], [2, 3, 3], [2, 4, 4], [3, 5, 4], [4, 6, 3]]) px(g, x, y, w, 1, '#e8ecf6');
    px(g, 5, 2, 2, 2, GOLD); px(g, 2, 7, 1, 2, '#e8ecf6');
    const f = on ? step(t, 5, 3) : 0;
    for (let k = 0; k <= f; k++) { px(g, 18 + k, 2 + k, 1, 1, '#ffb8f0'); px(g, 19 + k, 1 + k, 1, 1, '#ffb8f0'); }
    corners((x, y, k) => { if (k > 1) { px(g, x, y, 4, 4, LINE); px(g, x + 1, y + 1, 2, 2, '#d7a8ff'); } });
  }],
  fluxmill: ['#9c7a3c', '#3a2a14', (g, t, on) => { // two hoppers trickling powder
    for (const x of [2, 18]) { px(g, x, 2, 4, 5, LINE); px(g, x + 1, 3, 2, 3, '#d9c27a'); }
    if (on) { const f = step(t, 8, 4); for (const x of [3, 19]) px(g, x, 7 + f * 3, 1, 1, '#fff3b0'); }
    for (const x of [2, 19]) px(g, x, 18, 3, 3, '#5a4a30');
  }],
  washer: ['#3f8fb0', '#0e2f3c', (g, t, on) => { // water tanks with rising bubbles
    for (const x of [2, 19]) { px(g, x - 1, 3, 4, 18, LINE); px(g, x, 4, 2, 16, '#7fd4f0'); px(g, x, 4, 1, 16, '#bfeeff'); }
    if (on) for (const x of [2, 19]) { const f = step(t + x / 9, 7, 8); px(g, x + (f % 2), 18 - f * 2, 1, 1, '#ffffff'); }
  }],
  assaylab: ['#d8d0b8', '#3a3a48', (g, t, on) => { // test tubes
    for (const x of [2, 19]) { px(g, x, 3, 3, 14, LINE); px(g, x + 1, 4, 1, 12, '#ffffff'); px(g, x + 1, 10, 1, 6, on ? '#ff6fa0' : '#a04060'); }
    if (on) px(g, 3, 9 - step(t, 5, 3), 1, 1, '#ffd6e6');
  }],
  stresslab: ['#7a7f8c', '#1f2230', (g, t, on) => { // load rams and a pair of gauges
    const s = on ? [0, 1, 2, 1][step(t, 6, 4)] : 0;
    for (const x of [2, 19]) { px(g, x + 1, 2, 1, 3 + s, '#c0c6d2'); px(g, x, 5 + s, 3, 2, '#ff8a3d'); }
    px(g, 2, 17, 4, 4, LINE); px(g, 3, 18, 2, 2, '#fff3b0');
    px(g, 18, 17, 4, 4, LINE); px(g, 19, 18, 2, 2, on ? '#8dff96' : '#3f6a60');
  }],
  analytics: ['#2f3e6b', '#0b1022', (g, t, on) => { // racks of blinking lights
    leds(g, 2, 3, on, 0, t); leds(g, 18, 3, on, 1, t); leds(g, 2, 15, on, 2, t); leds(g, 18, 15, on, 0, t);
  }],
  tifurnace: ['#6b7686', '#2a1a18', (g, t, on) => { // twin stacks over a white-hot titanium bath
    const f = step(t, 9, 3); stack(g, 1, '#4b5462', on, f); stack(g, 18, '#4b5462', on, (f + 1) % 3);
    for (const x of [2, 19]) { px(g, x, 16, 3, 5, LINE); px(g, x + 1, 17, 1, 3, on ? '#dff4ff' : '#5d6a7a'); }
  }],
  magnetizer: ['#b8433a', '#2c0f0e', (g, t, on) => { // pole pieces and a pulsing field
    for (const x of [2, 18]) { px(g, x, 3, 4, 3, '#cfd6de'); px(g, x, 6, 4, 1, LINE); }
    const f = on ? step(t, 10, 4) : 0;
    for (const x of [3, 19]) for (let k = 0; k < 4; k++) px(g, x + (k === f ? 1 : 0), 15 + k * 2, 2, 1, on && k === f ? '#ffffff' : '#ff9a8a');
  }],
  welder: ['#5a6a80', '#1a222e', (g, t, on) => { // two torches throwing sparks
    for (const x of [2, 19]) { px(g, x, 2, 3, 6, LINE); px(g, x + 1, 3, 1, 4, '#9aa7b8'); px(g, x, 18, 3, 3, '#3a4252'); }
    if (on) { const f = step(t, 14, 4); for (const x of [3, 20]) { px(g, x - 1 + (f % 3), 9 + (f >> 1), 1, 1, '#ffffff'); px(g, x + 1 - (f % 2), 10, 1, 1, GOLD); } }
  }],
  fuelplant: ['#2f7fa8', '#0c2433', (g, t, on) => { // two tanks, sloshing
    const lv = on ? [0, 1, 2, 1][step(t, 5, 4)] : 1;
    for (const x of [2, 18]) { px(g, x, 2, 4, 20, LINE); px(g, x + 1, 3, 2, 18, '#bfe9ff'); px(g, x + 1, 10 - lv, 2, 11 + lv, '#7ad3ff'); }
  }],
  servoline: ['#c98a2a', '#3a2406', (g, t, on) => { // servo horns turning on the test rigs
    const a = on ? step(t, 8, 4) : 0;
    corners((x, y, k) => { px(g, x, y, 4, 4, LINE); px(g, x + 1, y + 1, 2, 2, '#ffe9c0'); const [p, q] = [[0, 1], [1, 0], [3, 2], [2, 3]][(a + k) % 4]; px(g, x + p, y + q, 1, 1, '#ffffff'); });
  }],
  thrusterworks: ['#8a3f2a', '#2a0e06', (g, t, on) => { // a test nozzle and its flickering flame
    px(g, 2, 2, 4, 4, LINE); px(g, 3, 3, 2, 2, '#c0c6d2');
    const f = on ? step(t, 12, 3) : -1;
    for (let k = 0; k < 3; k++) px(g, 19 + (k === 1), 16 + k * 2, 3 - (k === 1), 2, f >= 0 ? ['#ff7b3d', GOLD, '#ffffff'][(f + k) % 3] : '#5a3020');
  }],
  avionics: ['#1f5f4a', '#071c15', (g, t, on) => { // four screens and a sweep going round them
    corners((x, y) => { px(g, x, y, 4, 4, LINE); px(g, x + 1, y + 1, 2, 2, '#0e3a2c'); });
    if (on) { const [x, y] = [[2, 2], [18, 2], [18, 17], [2, 17]][step(t, 6, 4)]; px(g, x + 1, y + 1, 2, 2, '#5ce0a0'); }
  }],
  rocketyard: ['#3c4a66', '#0d1220', (g, t, on) => { // gantries with lights blinking up them in turn
    for (const x of [2, 20]) { px(g, x, 1, 2, 22, '#aab6c8'); for (let y = 3; y < 22; y += 4) px(g, x - 1, y, 4, 1, '#6a7890'); }
    const f = on ? step(t, 4, 6) : -1;
    for (let k = 0; k < 6; k++) px(g, k < 3 ? 2 : 20, 3 + (k % 3) * 8, 2, 2, f === k ? '#ff6b5a' : '#5a2a2a');
  }],
  // Megaworks: each 3×3 draws one of these on every tile, and the heat core on each of its four.
  arcfoundry: ['#6a4a3a', '#1c0e08', (g, t, on) => { // two electrodes and an arc jumping between them
    for (const x of [3, 18]) { px(g, x, 2, 3, 9, LINE); px(g, x + 1, 3, 1, 7, '#c0c6d2'); }
    if (on) { const f = step(t, 10, 3); for (let x = 6; x < 18; x++) px(g, x, 6 + ((x + f) % 3) - 1, 1, 1, f === 2 ? '#ffffff' : '#9ad8ff'); }
  }],
  reactor: ['#3a6a62', '#0c201c', (g, t, on) => { // a column of catalyst bed, bubbling
    px(g, 2, 2, 4, 20, LINE); px(g, 3, 3, 2, 18, '#5fd6b4');
    for (let y = 5; y < 20; y += 4) px(g, 3, y, 2, 1, '#2a7a64');
    if (on) { const f = step(t, 6, 4); px(g, 19, 18 - f * 4, 2, 2, '#c8fff0'); px(g, 20, 16 - ((f + 2) % 4) * 4, 1, 1, '#ffffff'); }
  }],
  digester: ['#5a5a3a', '#16160a', (g, t, on) => { // a churning drum of waste
    px(g, 2, 2, 6, 6, LINE); px(g, 3, 3, 4, 4, '#8a7a5a');
    const a = on ? step(t, 6, 4) : 0, [dx, dy] = [[0, 0], [2, 0], [2, 2], [0, 2]][a];
    px(g, 3 + dx, 3 + dy, 2, 2, '#c8b890'); px(g, 18, 18, 3, 3, LINE); px(g, 19, 19, 1, 1, on ? '#ffd23f' : '#5a4a2a');
  }],
  heatcore: ['#8a3a1a', '#2a0a04', (g, t, on) => { // a firebox and heat rising off it
    px(g, 2, 15, 6, 6, LINE); px(g, 3, 16, 4, 4, on ? ['#ff7b3d', '#ffd23f', '#ff5a1a'][step(t, 8, 3)] : '#4a2010');
    if (on) for (let k = 0; k < 3; k++) { const y = 3 + ((step(t, 5, 6) + k * 2) % 6); px(g, 17 + k * 2, y, 1, 2, '#ffb05a'); }
  }],
  condenser: ['#6a8a9a', '#16242c', (g, t, on) => { // coils, beaded with water that drips while it works
    for (const y of [4, 8, 12]) px(g, 3, y, 18, 1, '#b8d0dc');
    if (on) px(g, 6 + step(t, 4, 3) * 5, 14 + step(t, 6, 3) * 2, 1, 2, '#8fd8ff');
  }],
  booster: ['#3a6a9a', '#0e1a2a', (g, t, on) => { // a dispatcher's phone and a lamp that blinks with each call
    px(g, 2, 15, 6, 5, LINE); px(g, 3, 16, 4, 3, '#2a2a30'); px(g, 3, 15, 4, 1, '#e0e4ea');
    px(g, 18, 3, 3, 3, LINE); px(g, 19, 4, 1, 1, on && step(t, 4, 2) ? '#ffd23f' : '#4a4a3a');
  }],
  booster2: ['#2a5a8a', '#0a1422', (g, t, on) => { // a radio mast sending out rings
    px(g, 19, 3, 1, 8, LINE); px(g, 18, 3, 3, 1, '#c0c8d0');
    if (on) { const f = step(t, 6, 3); px(g, 18 - f, 2, 1, 3 + f, '#8fd8ff'); px(g, 21 + f, 2, 1, 3 + f, '#8fd8ff'); }
    px(g, 2, 16, 5, 4, LINE); px(g, 3, 17, 3, 2, on ? '#63ecc9' : '#2a4a4a');
  }],
  wastedepot: ['#5a6a4a', '#141a0e', (g, t, on) => { // a skip, its lid lifting as waste drops in
    px(g, 2, 15, 7, 5, LINE); px(g, 3, 16, 5, 3, '#6a7a3a'); px(g, 2, on ? 13 + step(t, 4, 2) : 14, 7, 1, '#9aa86a');
    px(g, 18, 3, 3, 3, LINE); px(g, 19, 4, 1, 1, on ? '#3a8fe8' : '#2a3a4a');
  }],
  sanitation: ['#3a5a6a', '#0a161c', (g, t, on) => { // a compactor ram, and its blue lamp
    px(g, 2, 15, 7, 5, LINE); px(g, 3, 16, 5, 3, '#2a3a40'); px(g, 3 + (on ? step(t, 3, 3) : 0), 16, 2, 3, '#c0c8d0');
    px(g, 18, 3, 3, 3, LINE); px(g, 19, 4, 1, 1, on && step(t, 4, 2) ? '#3a8fe8' : '#2a3a4a');
  }],
  center: ['#5b3f8a', '#1a1030', (g, t) => { // four lit study lamps
    corners((x, y, k) => { px(g, x, y, 4, 4, LINE); px(g, x + 1, y + 1, 2, 2, ['#ffd23f', '#63ecc9', '#ff8fb0', '#8fd8ff'][k]); });
    const f = step(t, 3, 4); px(g, [3, 19, 3, 19][f], [3, 3, 18, 18][f], 1, 1, '#ffffff');
  }],
  bigsell: ['#e0a21c', '#5a3a10', g => { // the seller's striped awning, tile after tile
    for (let x = 2; x < 22; x++) { const col = ((x - 2) >> 2) % 2 ? '#fff1cc' : '#d8432e'; px(g, x, 2, 1, 4, col); }
  }],
  biglab: ['#2f9cb8', '#17586b', (g, t) => { // racks of flasks
    for (const x of [3, 20]) { px(g, x, 4, 1, 5, '#d8f7ff'); px(g, x, 7, 1, 2, x < 12 ? '#7dff8a' : '#ff9ad0'); }
    if (step(t, 3, 2)) px(g, 20, 14, 1, 1, '#ffffff');
  }],
  lab: ['#2f9cb8', '#17586b', (g, t) => {
    for (const x of [3, 20]) { px(g, x, 4, 1, 5, '#d8f7ff'); px(g, x, 7, 1, 2, x < 12 ? '#7dff8a' : '#ff9ad0'); }
    if (step(t, 3, 2)) px(g, 20, 13, 1, 1, '#ffffff'); else px(g, 3, 15, 1, 1, '#ffffff');
  }],
};
/* A purchaser is a delivery hatch. Its trim and gold studs show how good its contract is. */
const TRIM = ['#e2cba8', '#e39a5c', '#dfe8f2', '#ffd23f', '#9ff6ff', '#ff9ff0'];
function buyer(g, c, time, on) {
  const trim = S.trim[c.g || 0];
  still(g, 'buyer:' + trim, g => { // the crate under the falling ore
    body(g, '#8d6440');
    for (let k = 0; k < 4; k++) { px(g, 2 + k, 2 + k, 1, 1, trim); px(g, 21 - k, 2 + k, 1, 1, trim); }
    for (const x of [2, 20]) px(g, x, 6, 2, 12, dark(trim, .25));
    px(g, 2, 2, 20, 1, trim);
    hatch(g, '#2b1b14');
    for (const x of [7, 10, 13, 16]) px(g, x, 5, 1, 12, '#4a3226'); // chute slats
  });
  const drop = on ? step(time, 10, 6) : 5;
  item(g, c.ore, 12, 6 + drop);
  px(g, 5, 4, 14, 2, LINE); px(g, 6, 4, 12, 1, trim);
  for (let k = 0; k < (c.g || 0); k++) { const x = [2, 19, 2, 19, 2][k], y = [19, 19, 15, 15, 11][k]; px(g, x, y, 3, 3, LINE); px(g, x + 1, y + 1, 1, 1, '#fff3b0'); px(g, x, y + 1, 1, 1, GOLD); px(g, x + 1, y, 1, 1, GOLD); }
}
/* A scrubber: a green filter housing with louvres, a fan that turns while it burns flux, and a gauge of the flux it holds. */
function scrubber(g, c, time, on) {
  still(g, 'scrubber', g => { // the housing and louvres
    body(g, '#4f8a72');
    for (let y = 4; y <= 16; y += 3) { px(g, 4, y, 16, 2, '#2f5e4c'); px(g, 4, y, 16, 1, '#78b89c'); }
    px(g, 7, 6, 10, 10, LINE); px(g, 8, 7, 8, 8, '#25463a');
  });
  const blade = on ? '#d6fff0' : '#7fa898';
  if (!on || step(time, 8, 2) === 0) { px(g, 11, 8, 2, 6, blade); px(g, 9, 10, 6, 2, blade); }
  else for (let k = -2; k <= 2; k += 2) { px(g, 11 + k, 10 + k, 2, 2, blade); px(g, 11 - k, 10 + k, 2, 2, blade); }
  px(g, 11, 10, 2, 2, '#ffd23f'); // the hub
  for (let k = 0; k < F.SCRUB.hold; k++) px(g, 6 + k * 3, 18, 2, 2, k < (c.fx || 0) ? '#e6cf86' : '#2f5e4c');
  if (on) px(g, 10 + step(time, 5, 3), 0, 3, 1, 'rgba(235,255,248,.85)'); // clean air leaving the top
}
/* Scrubber tiers share each look's scrubber: tier 1 drawn smaller on a plinth, tier 3 inside a ring, and pips in the
   corner for the tier (tier 2 is the look's own art, with its two pips). */
function scrubberTier(g, c, time, on) {
  const tier = F.SCRUBBERS[c.t].tier;
  if (tier === 1) {
    px(g, 3, 19, 18, 3, LINE); px(g, 4, 19, 16, 1, '#8a8f99');
    g.save(); g.translate(4, 2); g.scale(2 / 3, 2 / 3); S.scrubber(g, c, time, on); g.restore();
  } else S.scrubber(g, c, time, on);
  if (tier === 3) { const ink = on ? '#d6fff0' : '#7fa898'; px(g, 0, 0, 24, 1, ink); px(g, 0, 23, 24, 1, ink); px(g, 0, 0, 1, 24, ink); px(g, 23, 0, 1, 24, ink); }
  for (let k = 0; k < tier; k++) { px(g, 19 - k * 3, 1, 3, 3, LINE); px(g, 20 - k * 3, 2, 1, 1, '#9ff6ff'); }
}
/* Power plant tiers share each look's generator, as scrubber tiers share its scrubber: tier 1 smaller on a plinth,
   tier 3 inside a ring, and pips in the corner for the tier. */
function plantTier(g, c, time, on) {
  const tier = F.PLANTS[c.t].tier;
  if (tier === 1) {
    px(g, 3, 19, 18, 3, LINE); px(g, 4, 19, 16, 1, '#8a8f99');
    g.save(); g.translate(4, 2); g.scale(2 / 3, 2 / 3); S.generator(g, c, time, on); g.restore();
  } else S.generator(g, c, time, on);
  if (tier === 3) { const ink = on ? '#ffd23f' : '#8a7a40'; px(g, 0, 0, 24, 1, ink); px(g, 0, 23, 24, 1, ink); px(g, 0, 0, 1, 24, ink); px(g, 23, 0, 1, 24, ink); }
  for (let k = 0; k < tier; k++) { px(g, 19 - k * 3, 1, 3, 3, LINE); px(g, 20 - k * 3, 2, 1, 1, '#ffd23f'); }
}
/* A coal generator: a squat boiler with a chimney, a firebox that glows while it burns, and a gauge of the coal it holds. */
function generator(g, c, time, on) {
  still(g, 'body:#4d4f5c', g => body(g, '#4d4f5c'));
  stack(g, 17, '#6b5a55', on, step(time, 7, 3));
  px(g, 4, 6, 11, 11, LINE); px(g, 5, 7, 9, 9, '#2b2d36');
  if (on) { const f = step(time, 9, 3); px(g, 6, 11 + (f === 1), 7, 4, '#ff7a1a'); px(g, 7 + f, 10, 3, 3, GOLD); px(g, 8, 13, 2, 1, '#fff3b0'); }
  else px(g, 6, 14, 7, 1, '#5a3a2a');
  for (let k = 0; k < F.BURNERS.generator.hold; k++) px(g, 16, 9 + k * 3, 4, 2, k < (c.fx || 0) ? '#3b3f45' : '#757986');
  px(g, 5, 18, 14, 1, '#ffd23f'); // the busbar
}
/* A maintenance depot: a tool cabinet with a wrench on its door, a lamp that blinks while it works, and its gears. */
function depot(g, c, time, on) {
  still(g, 'depot', g => {
    body(g, '#c08a3e');
    px(g, 4, 4, 16, 13, LINE); px(g, 5, 5, 14, 11, '#8a5a28'); px(g, 5, 5, 14, 1, '#d9a860');
    for (let k = 0; k < 5; k++) px(g, 7 + k * 2, 13 - k * 2, 2, 2, '#d7dde2'); // the wrench
    px(g, 6, 13, 3, 3, '#d7dde2'); px(g, 15, 5, 3, 3, '#d7dde2'); px(g, 16, 6, 1, 1, '#8a5a28');
  });
  px(g, 3, 1, 4, 3, LINE); px(g, 4, 2, 2, 1, on && step(time, 3, 2) ? '#ffd23f' : '#6b4a2a'); // the lamp
  for (let k = 0; k < F.BURNERS.depot.hold; k++) px(g, 6 + k * 3, 18, 2, 2, k < (c.fx || 0) ? '#d7dde2' : '#6b4a2a');
}
/* A solar panel: a tilted grid of blue cells in a frame, with a glint that crosses it. */
function solar(g, time) {
  still(g, 'solar', g => { // the panel, without its glint
    px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)');
    px(g, 1, 3, 22, 18, LINE); px(g, 2, 4, 20, 16, '#c9d2d8');
    for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) { px(g, 3 + x * 5, 5 + y * 5, 4, 4, '#1f4f9a'); px(g, 3 + x * 5, 5 + y * 5, 4, 1, '#3f7fd8'); }
  });
  const k = step(time, 2, 12);
  if (k < 4) for (let y = 0; y < 3; y++) px(g, 3 + k * 5, 6 + y * 5, 1, 1, '#ffffff');
  px(g, 10, 20, 4, 3, LINE); px(g, 11, 20, 2, 2, '#757986'); // the post
}
/* ---------- fixers: the shed, and who goes out from it to clear a jam ---------- */
/* A tool crib: a steel locker on hazard stripes. Its shutter is down while the handyman is home, and rolled up,
   showing the pegboard with a gap where the toolbox hangs, while they are out; a beacon turns while they are. */
function fixer(g, c, time, on) {
  body(g, '#7a8090');
  px(g, 4, 4, 16, 13, LINE);
  if (!on) {
    for (let y = 5; y < 16; y += 2) { px(g, 5, y, 14, 1, '#c9ceda'); px(g, 5, y + 1, 14, 1, '#8d93a6'); } // the shutter
    px(g, 10, 14, 4, 1, LINE);
  } else {
    px(g, 5, 5, 14, 11, '#6b5a40'); px(g, 5, 5, 14, 2, '#c9ceda'); px(g, 5, 7, 14, 1, LINE); // rolled up, over the pegboard
    for (let y = 9; y < 16; y += 2) for (let x = 6; x < 19; x += 2) px(g, x, y, 1, 1, '#4a3a2a');
    px(g, 7, 9, 1, 6, '#c9ceda'); px(g, 6, 9, 3, 2, '#c9ceda'); // a hammer
    px(g, 15, 9, 3, 1, '#c9ceda'); px(g, 16, 10, 1, 5, '#c9ceda'); // a wrench; the toolbox's hook between them is bare
    px(g, 11, 10, 2, 1, '#4a3a2a');
  }
  for (let x = 3; x < 21; x++) for (let y = 18; y < 21; y++) px(g, x, y, 1, 1, (x + y) % 4 < 2 ? GOLD : LINE); // hazard stripes
  px(g, 10, 0, 4, 3, LINE); px(g, 11, 1, 2, 1, on ? (step(time, 4, 2) ? '#ff4f3d' : '#7a2a20') : '#5a5f6e'); // the beacon
}
/* A breaker cabinet: a steel cabinet with a row of breakers behind its door. The door is shut while the handyman is
   home, and open, one breaker thrown back up, while they are out; a beacon turns while they are. */
function rebooter(g, c, time, on) {
  body(g, '#6e7684');
  px(g, 4, 4, 16, 13, LINE); px(g, 5, 5, 14, 11, on ? '#2a2e38' : '#a8b0bc'); px(g, 5, 5, 14, 1, '#d8dee6');
  if (on) {
    for (let k = 0; k < 4; k++) { const x = 6 + k * 3; px(g, x, 7, 2, 7, '#4a5060'); px(g, x, k === step(time, 2, 4) ? 7 : 11, 2, 3, k === 1 ? '#8dff96' : '#e0e4ea'); } // breakers
  } else { px(g, 17, 9, 1, 4, LINE); for (let y = 7; y < 15; y += 3) px(g, 7, y, 8, 1, '#7a8290'); } // the door: a handle and vents
  rows(g, ['00011', '00110', '01111', '00110', '01100'], { 1: GOLD }, 9, on ? 17 : 17); // a lightning sign
  px(g, 10, 0, 4, 3, LINE); px(g, 11, 1, 2, 1, on ? (step(time, 4, 2) ? '#ff4f3d' : '#7a2a20') : '#5a5f6e'); // the beacon
}
/* A purchaser or machine tripped by an overloaded grid: a flashing red tag with the skin's sign for a trip (`trip`,
   5 by 7), and the time until it restarts by itself. */
const TRIP = ['00011', '00110', '01100', '11111', '00110', '01100', '11000'];
function tripped(g, secs, time) {
  const lit = Math.floor(time * 3) % 2 === 0;
  px(g, 0, 0, 9, 11, LINE); px(g, 1, 1, 7, 9, lit ? '#ff4f3d' : '#b3261a');
  rows(g, S.trip, { 1: '#ffffff' }, 2, 2);
  secs = Math.ceil(secs);
  const str = Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0'), w = textWidth(str, 1);
  px(g, 0, T - 7, w + 2, 7, LINE); text(g, str, 1, T - 6, '#ff8a7a', 1);
}
/* Who goes out: a person walking, a claw on an arm, or a drone. Each is drawn round (0, 0), the spot it stands on;
   `o` says whether it is moving, working or carrying, and which way it faces. */
const HANDY = ['...oooo...', '..oyyyyo..', '.oyyyyyyo.', '.oooooooo.', '..osesso..', '..osssso..', '.obbbbbbo.',
  'osbbbbbbso', 'osbBbbBbso', '.obbbbbbo.', '..oboobo..'];
const STRIDE = [['..ob..bo..', '..ok..ko..'], ['.ob....bo.', '.ok....ko.']];
function walker(g, time, o, pal) { // a person with a toolbox, hammering when at work; a skin may give its own figure (`figure`)
  const k = o.moving ? step(time, 6, 2) : 0, bob = o.moving ? k : 0, art = (pal.figure || HANDY).concat(STRIDE[k]);
  rows(g, art, pal, -5, 1 - art.length - bob);
  const side = o.dir < 0 ? -8 : 5;
  if (o.work) {
    const up = step(time, 5, 2);
    px(g, side, -8 - up * 2, 3, 2, LINE); px(g, side + 1, -7 - up * 2, 1, 5, pal.k); // the hammer
    if (!up) { px(g, side + (o.dir < 0 ? -2 : 3), -4, 1, 1, '#ffffff'); px(g, side + (o.dir < 0 ? -3 : 4), -6, 1, 1, pal.y); }
  } else { px(g, side, -5 - bob, 4, 4, LINE); px(g, side + 1, -4 - bob, 2, 2, pal.r); } // the toolbox
  if (o.carry) item(g, o.carry, 0, -18 - bob);
}
function claw(g, time, o, pal) { // a three-pronged claw that opens and shuts while it works
  const shut = o.work ? step(time, 4, 2) : o.carry ? 1 : 0, spread = shut ? 1 : 3;
  px(g, -4, -5, 9, 5, LINE); px(g, -3, -4, 7, 3, pal.m); px(g, -3, -4, 7, 1, pal.l);
  for (const sx of [-1, 1]) { px(g, sx * spread - 1, 0, 3, 5, LINE); px(g, sx * spread, 0, 1, 4, pal.l); }
  px(g, -1, 0, 3, 3, LINE); px(g, 0, 0, 1, 2, pal.l);
  if (o.carry) item(g, o.carry, 0, 7);
}
function drone(g, time, o, pal) { // four rotors that blur, an eye and a blinking light; it hangs what it carries below
  const spin = step(time, 24, 2), y = o.moving || o.work ? 0 : -1;
  px(g, -9, -5 + y, 18, 1, LINE);
  for (const x of [-9, 6]) px(g, x - spin, -7 + y, 4 + spin * 2, 1, pal.l);
  px(g, -4, -5 + y, 9, 6, LINE); px(g, -3, -4 + y, 7, 4, pal.m); px(g, -3, -4 + y, 7, 1, pal.l);
  px(g, -1, -3 + y, 3, 2, pal.e); if (step(time, 2, 2)) px(g, 3, -4 + y, 1, 1, pal.r);
  if (o.work && step(time, 8, 2)) { px(g, -2, 3, 1, 1, '#ffffff'); px(g, 2, 4, 1, 1, pal.y); }
  if (o.carry) item(g, o.carry, 0, 6 + y);
}
const HELPER_INK = { y: '#f2c14e', s: '#e0a878', e: '#1b1210', b: '#3b6fb6', B: '#28508a', k: '#4a3a34', r: '#d8432e', m: '#8d93a6', l: '#c9ceda' };
/* The arm a claw hangs from: a girder from the shed to the claw. */
function boom(g, x0, y0, x1, y1) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))), [main, hi] = S.boom;
  for (const pass of [0, 1]) for (let k = 0; k <= n; k++) {
    const x = Math.round(x0 + (x1 - x0) * k / n), y = Math.round(y0 + (y1 - y0) * k / n);
    if (pass === 0) px(g, x - 2, y - 2, 4, 4, LINE); else px(g, x - 1, y - 1, 2, 2, k % 4 < 2 ? main : hi);
  }
  px(g, Math.round(x0) - 3, Math.round(y0) - 3, 6, 6, LINE); px(g, Math.round(x0) - 2, Math.round(y0) - 2, 4, 4, hi); // the pivot
}
/* One of the shed's helpers, at (x, y) on the floor: tier 0 walks, 1 is a claw, 2 a drone (see FIXER). */
function helper(g, tier, x, y, time, o) {
  const h = S.helpers;
  g.save(); g.translate(Math.round(x), Math.round(y));
  [h.walker, h.claw, h.drone][tier](g, time, o, Object.assign({ o: LINE }, h.ink));
  g.restore();
}

function sorter(g, c) {
  px(g, 3, 3, 18, 18, LINE); px(g, 4, 4, 16, 16, '#6a6f86'); px(g, 4, 4, 16, 1, '#c3c8dc'); px(g, 4, 18, 16, 2, '#434860');
  px(g, 7, 7, 10, 10, LINE); px(g, 8, 8, 8, 8, '#2c3044');
  if (c.mode === 'item') return item(g, c.item === F.WASTE ? 'slag' : c.item, 12, 12); // what it picks out
  const k = F.tierOf(c.min);
  rows(g, GEM, { o: LINE, c: TIERS[k].c, w: '#ffffff' }, 9, 9);
}
/* A boarded-up partition with a hazard band: it can be blasted open. */
function partition(g) {
  px(g, 0, 0, T, T, '#24222a');
  for (let y = 1; y < T; y += 6) { px(g, 0, y, T, 5, '#5f5a68'); px(g, 0, y, T, 1, '#8f8a9a'); px(g, (y * 7) % 19 + 2, y + 2, 1, 1, '#2e2b35'); }
  for (let y = 10; y < 14; y++) for (let x = 0; x < T; x++) px(g, x, y, 1, 1, (x + y) % 6 < 3 ? GOLD : '#2a2226');
}
function crate(g) {
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)');
  px(g, 1, 1, 22, 22, LINE); px(g, 2, 2, 20, 20, '#b9804a');
  px(g, 2, 2, 20, 2, '#e0aa6c'); px(g, 2, 20, 20, 2, '#80512a');
  px(g, 5, 5, 14, 14, '#80512a'); px(g, 6, 6, 12, 12, '#c99258');
  for (let k = 0; k < 12; k++) { px(g, 6 + k, 6 + k, 1, 1, '#80512a'); px(g, 17 - k, 6 + k, 1, 1, '#80512a'); }
  for (let k = 0; k < 11; k++) { px(g, 7 + k, 6 + k, 1, 1, '#e0aa6c'); px(g, 16 - k, 6 + k, 1, 1, '#a06a38'); }
  for (const [x, y] of [[3, 3], [19, 3], [3, 19], [19, 19]]) px(g, x, y, 2, 2, '#4a3a34');
}
function person(g, a, x, y, time) {
  const P = S.person, look = a.look | 0, hat = RARITY[a.rar].c, skin = SKIN[(look >> 3) % 6], shirt = P.shirts[look % P.shirts.length];
  const blink = time !== undefined && (time + (look % 97) / 10) % 4 < .15;
  rows(g, P.rows, { o: LINE, h: hat, H: dark(hat, .3), w: light(hat, .65), s: skin, e: blink ? dark(skin, .2) : '#1b1210', m: dark(skin, .35), t: shirt, T: dark(shirt, .3), g: S.glow, v: P.visor || '#1b1210' }, x, y);
}
function mat(g, rar) {
  const ring = RARITY[rar].c;
  for (let y = 1; y < 23; y++) {
    const cut = Math.max(0, 4 - Math.min(y - 1, 22 - y));
    px(g, 1 + cut, y, 22 - cut * 2, 1, LINE);
    if (y > 1 && y < 22) px(g, 2 + cut, y, 20 - cut * 2, 1, ring);
    if (y > 3 && y < 20) px(g, 4 + cut, y, 16 - cut * 2, 1, S.person.mat);
  }
}
function portrait(g, a, time) { mat(g, a.rar); person(g, a, 5, 4, time); }

function split(g) {
  px(g, 4, 4, 16, 16, LINE); px(g, 5, 5, 14, 14, '#5f7688'); px(g, 5, 5, 14, 1, '#c5d5e0'); px(g, 5, 17, 14, 2, '#3f5363');
  px(g, 9, 9, 6, 6, LINE); px(g, 10, 10, 4, 4, '#c5d5e0'); // the hub; its arrows are ports
}
/* A lift's entry (orange, ^) and exit (green, v), with the number of the room at the other end. */
function lift(g, c) {
  const up = c.t === 'lift', base = up ? '#e58a25' : '#5f9a3e';
  body(g, base);
  liftLabel(g, c, '#fff6dc');
}
function liftLabel(g, c, col, x = 0, y = 0) { // shared: every skin numbers its lifts the same way
  const up = c.t === 'lift', label = String((up ? c.to : c.from) + 1), mark = up ? '^' : 'v';
  for (const [dx, ink] of [[1, LINE], [0, col]]) { text(g, mark, 5 + dx + x, 9 + dx + y, ink, 1); text(g, label, 12 + dx + x, 6 + dx + y, ink, 2); } // clear of the edge arrows
}
function seller(g, c, time) {
  still(g, 'seller', g => { // all but the glint
    body(g, '#e0a21c');
    for (let x = 2; x < 22; x++) {
      const col = ((x - 2) >> 2) % 2 ? '#fff1cc' : '#d8432e';
      px(g, x, 2, 1, 4, col); if ((x - 2) % 4 === 1 || (x - 2) % 4 === 2) px(g, x, 6, 1, 1, col);
    }
    px(g, 2, 7, 20, 1, 'rgba(0,0,0,.18)');
    rows(g, COIN, basePalette, 7, 8);
  });
  if (Math.floor(time * 2) % 4 === 0) px(g, 9, 10, 1, 2, '#ffffff');
}

/* One fixture with its top left at (0,0). Belts underneath are drawn by the caller. */
function tile(g, c, o) {
  o = o || {};
  const time = o.time || 0, on = !!o.working;
  if (c.t === 'wall') return;
  // Pillars and partitions never change: painted once, pixel by pixel, then copied (hundreds of rectangles a tile otherwise).
  if (c.t === 'pillar' || c.t === 'partition') return still(g, 'fixed:' + c.t, x => c.t === 'pillar' ? S.crate(x) : S.partition(x));
  if (c.t === 'staff') { if (o.staff) portrait(g, o.staff, time); return; }
  if (c.t === 'vent') return vent(g, time);
  if (c.t === 'pipe') return pipe(g, o.joins || 0);
  if (plainShown && plainBlock(g, c, o)) return;
  if (F.isBig(c.t)) {
    const [fw, fh] = F.footSize(c.t, c.d);
    return F.isCache(c.t) ? cacheTile(g, c, fw, fh) : bigTile(g, c, o, fw, fh);
  } // its arrows are drawn by the floor
  if (c.t === 'split') {
    S.split(g, c);
    if (o.ports !== false) ports(g, c, o);
    return;
  }
  if (c.t === 'sorter') S.sorter(g, c);
  else if (F.isScrubber(c.t)) scrubberTier(g, c, time, on);
  else if (F.isPlant(c.t)) plantTier(g, c, time, on);
  else if (c.t === 'depot') S.depot(g, c, time, on);
  else if (c.t === 'solar') { S.solar(g, time); return; }
  else if (c.t === 'fixer') { S.fixer(g, c, time, on); return; }
  else if (c.t === 'rebooter') { S.rebooter(g, c, time, on); return; }
  else if (c.t === 'buyer') S.buyer(g, c, time, on);
  else if (c.t === 'lift' || c.t === 'exit') S.lift(g, c, time);
  else if (c.t === 'seller') S.seller(g, c, time);
  else {
    const look = S.looks[c.t];
    if (!look) return;
    still(g, 'body:' + look[0], x => S.body(x, look[0]));
    const spin = c.d && (F.isBooster(c.t) || F.isDump(c.t)); // turned by hand: its fittings go round, the goods stay upright
    if (spin) { g.save(); g.translate(MID, MID); g.rotate(c.d * Math.PI / 2); g.translate(-MID, -MID); }
    look[2](g, time, on);
    if (spin) g.restore();
    S.hatch(g, look[1]);
    if (c.t === 'lab') rows(g, S.flask, Object.assign({}, basePalette, { b: '#63ecc9' }), 7, 6);
    else if (F.isDump(c.t)) { // the waste it holds, and how full it is
      item(g, c.q && c.q.length ? c.q[0].i : 'slag', 12, 10);
      px(g, 6, 15, 12, 3, LINE); px(g, 7, 16, 10, 1, '#5a463c'); px(g, 7, 16, Math.round(10 * Math.min(1, (c.q || []).length / F.DUMPS[c.t].hold)), 1, '#3a8fe8');
    }
    else if (F.isBooster(c.t)) { // the waste or flux it burns, and its loads
      item(g, c.burn > 0 && c.fi || 'scrap', 12, 10);
      for (let k = 0; k < F.BURNERS[c.t].hold; k++) px(g, 6 + k * 2, 16, 1, 2, k < (c.fx || 0) ? GOLD : '#5a463c');
    }
    else {
      const rec = MACHINES[c.t];
      item(g, rec.out || 'flux', 12, 10);
      if (c.p !== null && c.p !== undefined) { // progress, kept clear of the edge arrows
        px(g, 6, 15, 12, 3, LINE); px(g, 7, 16, 10, 1, '#5a463c'); px(g, 7, 16, Math.round(10 * Math.min(1, c.p)), 1, '#8dff96');
      } else if (stashShown) stash(g, c, rec, 7, 16, 10);
      if (rec.min && pureShown) gem(g, 17, 17, F.tierOf(rec.min));
    }
  }
  if (o.ports !== false) ports(g, c, o);
}

/* A building as a plain block in a dull colour, labelled, with the good it makes or buys in the middle: the plain goods
   setting. Belts, splitters, sorters and lifts keep their art. Returns false for those. */
const PLAIN_BODY = { buyer: '#8d6440', seller: '#e0a21c', scrub1: '#5f9a82', scrubber: '#4f8a72', scrub3: '#3f7a62', gen1: '#5d5f6c', generator: '#4d4f5c', gen3: '#3d3f4c', depot: '#c08a3e', booster: '#3a6a9a', booster2: '#2a5a8a', wastedepot: '#5a6a4a', sanitation: '#3a5a6a', solar: '#c9d2d8', fixer: '#7a8090', rebooter: '#6e7684' };
function plainBlock(g, c, o) {
  const look = LOOK[c.t], base = look ? look[0] : PLAIN_BODY[c.t];
  if (!base) return false;
  const big = F.isBig(c.t), [fw, fh] = big ? F.footSize(c.t, c.d) : [1, 1], W = fw * T, H = fh * T, k = fw > 1 && fh > 1 ? 2 : 1;
  if (big) bigBody(g, dull(base), W, H); else body(g, dull(base));
  // The label sits in the middle; the good goes above it, full size where there is room, else 6 px; progress below.
  const ly = plainLabel(g, c), lh = 5 * k + 2;
  const rec = MACHINES[c.t], good = rec ? rec.out : c.t === 'buyer' ? c.ore : null;
  if (good && ly - 3 >= 11) item(g, good, W / 2, Math.round((3 + ly) / 2));
  else if (good) {
    const [key, col] = PLAIN[good];
    g.drawImage(cached(`mini:${good}`, 6, 6, m => rows(m, plainArt(key, 6), Object.assign({}, basePalette, { m: col, l: light(col), d: dark(col) }))), Math.round(W / 2 - 3), ly - 6);
  }
  const bw = 10 * k, bx = Math.round(W / 2 - bw / 2 - 1), by = ly + lh + 1;
  if (rec && c.p !== null && c.p !== undefined) {
    px(g, bx, by, bw + 2, 3, LINE); px(g, bx + 1, by + 1, bw, 1, '#5a463c'); px(g, bx + 1, by + 1, Math.round(bw * Math.min(1, c.p)), 1, '#8dff96');
  } else if (rec && stashShown) stash(g, c, rec, bx + 1, by + 1, bw);
  if (rec && rec.min && pureShown) gem(g, W - 7, H - 7, F.tierOf(rec.min));
  if (!big && !['solar', 'fixer', 'rebooter', 'pipe'].includes(c.t) && o.ports !== false) ports(g, c, o);
  return true;
}
/* A plain building's label, in the middle of it. The floor draws it again over the arrows, which would hide its ends.
   Returns its top, or undefined for a building that isn't drawn plain. */
function plainLabel(g, c) {
  if (!plainShown || !(LOOK[c.t] || PLAIN_BODY[c.t])) return;
  const [fw, fh] = F.isBig(c.t) ? F.footSize(c.t, c.d) : [1, 1], k = fw > 1 && fh > 1 ? 2 : 1, W = fw * T, H = fh * T;
  const label = labelOf(c.t), w = textWidth(label, k), x = Math.round(W / 2 - w / 2), lh = 5 * k + 2, ly = Math.round(H / 2 - lh / 2) - 1;
  px(g, x - 1, ly, w + 2, lh, LINE); text(g, label, x, ly + 1, '#f4efe4', k);
  return ly;
}
/* Up to four capitals from a building's name in the look in use, each word's first letter and its consonants ("Smelter":
   SMLT, "Blast furnace": BLFR), a digit where two would match. */
function labelOf(t) {
  if (!labels) {
    labels = {};
    const used = new Set();
    for (const id in F.BUILD) {
      const n = F.BUILD[id].n, latin = /[\u3400-\u9fff]/.test(n) ? root.FW.english(MACHINES[id] ? 'machine' : 'build', id) : n; // the pixel font has Latin capitals only
      const w = latin.normalize('NFD').toUpperCase().replace(/[^A-Z0-9 ]/g, '').split(' ').filter(Boolean).map(x => x[0] + x.slice(1).replace(/[AEIOU]/g, ''));
      let l = (w.length > 1 ? w[0].slice(0, 2) + w[1].slice(0, 2) : w[0] || 'X').slice(0, 4);
      for (let n = 2; used.has(l); n++) l = l.slice(0, 3) + n;
      used.add(l); labels[id] = l;
    }
  }
  return labels[t] || '';
}

/* ---------- overlays ---------- */
function boost(g) {
  px(g, 18, 0, 5, 7, LINE); px(g, 17, 1, 7, 5, LINE);
  px(g, 20, 1, 1, 5, '#8dff96'); px(g, 18, 3, 5, 1, '#8dff96'); px(g, 19, 2, 3, 3, '#8dff96');
}
/* A machine a burning heat core speeds up: an orange flame in the top left corner. */
function flame(g) {
  px(g, 0, 0, 7, 9, LINE);
  px(g, 2, 1, 2, 2, '#ffb05a'); px(g, 1, 3, 5, 4, '#ff7b2a'); px(g, 2, 4, 3, 3, '#ffd23f'); px(g, 3, 1, 1, 1, '#ff7b2a'); px(g, 3, 5, 1, 2, '#fff3c0');
}
/* A building short of steam (Vents): a little gauge on its right side with its needle fallen, red at the crawl. */
function lowSteam(g, crawl) {
  const ink = crawl ? '#e8402c' : '#ffb327';
  px(g, 17, 8, 7, 8, LINE); px(g, 18, 9, 5, 5, '#e8ecf0'); px(g, 18, 9, 5, 1, '#ffffff');
  px(g, 20, 11, 1, 1, LINE); px(g, 19, 12, 1, 1, ink); px(g, 18, 13, 1, 1, ink); px(g, 18, 14, 5, 1, ink);
}
/* A vent (Vents): a grate in the floor in the look's colours, with puffs rising from it. */
function vent(g, time) {
  const v = S.steam || INDUSTRIAL.steam;
  still(g, 'vent', x => {
    px(x, 2, 2, 20, 20, LINE); px(x, 3, 3, 18, 18, v.grate); px(x, 3, 3, 18, 1, light(v.grate));
    for (let k = 0; k < 4; k++) px(x, 5, 5 + k * 4, 14, 2, dark(v.grate));
  });
  for (let k = 0; k < 3; k++) {
    const t = (time * 0.5 + k / 3) % 1, y = Math.round(16 - t * 14), x = 6 + k * 4 + Math.round(Math.sin((time + k) * 2.5));
    g.globalAlpha = 0.85 * (1 - t); px(g, x, y, 4, 3, v.puff); px(g, x + 1, y - 1, 2, 1, v.puff); g.globalAlpha = 1;
  }
}
/* A pipe (Vents): a run from the middle to each side it joins another pipe or a vent on (`joins`: bit d for side d). */
function pipe(g, joins) {
  const v = S.steam || INDUSTRIAL.steam;
  still(g, 'pipe:' + joins, x => {
    const sides = [0, 1, 2, 3].filter(d => joins & (1 << d));
    const arm = (d, w) => { const a = MID - w / 2; return [[a, 0, w, MID], [MID, a, MID, w], [a, MID, w, MID], [0, a, MID, w]][d]; };
    for (const [w, ink] of [[8, LINE], [6, v.pipe], [2, v.core]]) {
      for (const d of sides) px(x, ...arm(d, w), ink);
      const h = w + 2; px(x, MID - h / 2, MID - h / 2, h, h, ink); // the hub
    }
  });
}
/* A seller or lab a heat core's heat dulls: three orange-red wavy lines in the bottom left corner. */
function shimmer(g) {
  px(g, 0, T - 8, 8, 8, LINE);
  for (let k = 0; k < 3; k++) for (let y = 0; y < 6; y++) px(g, 1 + k * 2 + ((y >> 1) % 2), T - 7 + y, 1, 1, '#ff6a3a');
}
/* A tile some staff member's flaw reaches: a red minus in the corner below where a boost's plus goes. */
function flawMark(g) {
  px(g, 17, T - 7, 7, 5, LINE); px(g, 18, T - 6, 5, 3, '#e8402c'); px(g, 19, T - 5, 3, 1, '#fff2ec');
}
/* A figure on a building for the floor's overlays (loads, smog, …): a coloured frame and the figure in the middle. */
function badge(g, str, color) {
  px(g, 0, 0, T, 2, color); px(g, 0, T - 2, T, 2, color); px(g, 0, 0, 2, T, color); px(g, T - 2, 0, 2, T, color);
  const w = textWidth(str, 1), x = Math.floor((T - w) / 2);
  px(g, x - 2, 8, w + 4, 9, LINE); text(g, str, x, 10, color, 1);
}
const loadBadge = (g, share, color) => badge(g, Math.round(share * 100) + '%', color);
/* A flag on anything that has stopped for lack of space: red when its output is full, and striped in the
   byproduct port's orange when it is the byproduct that has nowhere to go. */
function warn(g, time, choked) {
  const lit = Math.floor(time * 3) % 2 === 0;
  px(g, 0, 0, 7, 9, LINE);
  if (choked) {
    px(g, 1, 1, 5, 7, lit ? PORT.by[1] : '#b35a1f');
    for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) if ((x + y) % 3 === 0) px(g, 1 + x, 1 + y, 1, 1, PORT.by[0]);
  } else px(g, 1, 1, 5, 7, lit ? '#ff4f3d' : '#b3261a');
  px(g, 3, 2, 1, 3, '#ffffff'); px(g, 3, 6, 1, 1, '#ffffff');
}
/* A machine idle for want of inputs: a steady amber tag with three dots. It isn't an emergency, so it doesn't flash. */
function starve(g) {
  px(g, 0, 0, 9, 7, LINE); px(g, 1, 1, 7, 5, '#ffb327');
  for (const x of [2, 4, 6]) px(g, x, 3, 1, 1, LINE);
}
/* A machine turning goods away for being too impure: a red cross beside a flashing requirement. */
function reject(g, need, time) {
  const lit = Math.floor(time * 4) % 2 === 0;
  gem(g, 17, 17, F.tierOf(need), lit ? '#ff4f3d' : undefined);
  px(g, 0, 15, 9, 9, LINE); px(g, 1, 16, 7, 7, lit ? '#ff4f3d' : '#b3261a');
  for (let k = 0; k < 5; k++) { px(g, 2 + k, 17 + k, 1, 1, '#ffffff'); px(g, 6 - k, 17 + k, 1, 1, '#ffffff'); }
}
/* A machine being offered a good it has no use for: a flashing red cross beside the good in the way. */
function wrong(g, it, time) {
  const lit = Math.floor(time * 4) % 2 === 0;
  px(g, 11, 12, 12, 12, LINE); px(g, 12, 13, 10, 10, lit ? '#ff4f3d' : '#b3261a');
  item(g, it, 17, 18);
  px(g, 0, 15, 9, 9, LINE); px(g, 1, 16, 7, 7, lit ? '#ff4f3d' : '#b3261a');
  for (let k = 0; k < 5; k++) { px(g, 2 + k, 17 + k, 1, 1, '#ffffff'); px(g, 6 - k, 17 + k, 1, 1, '#ffffff'); }
}
/* A machine's operating mode, top centre: a blue drop for Clean, red chevrons for Overdrive. */
function mode(g, op) {
  if (op === 'clean') {
    px(g, 10, 0, 5, 7, LINE); px(g, 9, 3, 7, 3, LINE);
    px(g, 11, 1, 3, 5, '#4fb4ff'); px(g, 10, 4, 5, 1, '#4fb4ff'); px(g, 11, 2, 1, 2, '#c4ecff');
  } else if (op === 'over') {
    px(g, 8, 0, 9, 7, LINE);
    for (const x of [9, 13]) for (let k = 0; k < 3; k++) { px(g, x + k, 1 + k, 1, 1, '#ff7a1a'); px(g, x + k, 5 - k, 1, 1, '#ff7a1a'); }
  }
}
/* A machine of a fully tuned kind (Mastery): a small gold bar, bottom centre. */
function mastery(g) {
  px(g, 8, T - 5, 9, 5, LINE); px(g, 9, T - 4, 7, 3, '#ffd23f'); px(g, 10, T - 4, 2, 1, '#fff6c4');
}
/* A tiny padlock in the top-left corner: this belt or splitter was set by hand. */
function lock(g) {
  px(g, 0, 2, 6, 6, LINE); px(g, 1, 0, 4, 3, LINE); px(g, 2, 1, 2, 2, '#c9c6d6');
  px(g, 1, 3, 4, 4, '#ffd23f'); px(g, 3, 4, 1, 2, LINE);
}
function brackets(g, color, W = T, H = T) {
  for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const x = sx ? W - 8 : 0, y = sy ? H - 3 : 0, x2 = sx ? W - 3 : 0, y2 = sy ? H - 8 : 0;
    px(g, x, y, 8, 3, LINE); px(g, x2, y2, 3, 8, LINE);
    px(g, x + (sx ? 0 : 1), y + 1, 7, 1, color); px(g, x2 + 1, y2 + (sy ? 0 : 1), 1, 7, color);
  }
}
const SPARK = ['..ooo..', '.oyyyo.', 'oywyyyo', 'oywyyyo', 'oyyyyyo', '.oyyyo.', '..ooo..'];
function coin(g, x, y) { rows(g, S.spark, basePalette, x, y); }
function glyph(g, id) { rows(g, ICONS[id], basePalette); } // 12 x 12

/* ---------- floors ---------- */
function random(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const FLOORS = [
  (g, w, h, r) => { // Garage: poured concrete
    px(g, 0, 0, w, h, '#939ca4');
    for (let k = 0; k < 2600; k++) px(g, (r() * w) | 0, (r() * h) | 0, 1 + (r() < .2), 1, ['#848d96', '#a3acb3', '#8a939b', '#9ba4ab'][(r() * 4) | 0]);
    for (let k = 0; k < 9; k++) { let x = (r() * w) | 0, y = (r() * h) | 0; for (let s = 0; s < 14; s++) { px(g, x, y, 1, 1, '#6f7881'); x += 1; y += (r() * 3 | 0) - 1; } }
  },
  (g, w, h, r) => { // Annex: sage tiles
    for (let y = 0; y < h; y += 12) for (let x = 0; x < w; x += 12) {
      const c = (x + y) % 24 ? '#8fb48c' : '#7fa47f';
      px(g, x, y, 12, 12, c); px(g, x, y, 12, 1, light(c, .22)); px(g, x, y, 1, 12, light(c, .22)); px(g, x + 11, y + 1, 1, 11, dark(c, .14));
      if (r() < .3) px(g, x + 3 + (r() * 6 | 0), y + 3 + (r() * 6 | 0), 2, 1, dark(c, .1));
    }
  },
  (g, w, h, r) => { // Mill: floorboards
    for (let y = 0; y < h; y += 6) {
      let x = -((r() * 30) | 0);
      while (x < w) {
        const len = 26 + ((r() * 30) | 0), c = ['#bd8a55', '#b27f4c', '#c4935c', '#a97745'][(r() * 4) | 0];
        px(g, x, y, len, 6, c); px(g, x, y + 5, len, 1, '#7d5330'); px(g, x + len - 1, y, 1, 6, '#7d5330');
        px(g, x + 4, y + 2, 3 + (r() * 9 | 0), 1, dark(c, .1)); px(g, x + 2, y + 2, 1, 1, '#5d3c22');
        x += len;
      }
    }
  },
  (g, w, h, r) => { // Foundry: brick pavers
    for (let y = 0; y < h; y += 8) for (let x = -(y % 16 ? 8 : 0); x < w; x += 16) {
      const c = ['#ac7062', '#a0665a', '#b57a68', '#955d53'][(r() * 4) | 0];
      px(g, x, y, 16, 8, '#6e463f'); px(g, x, y, 15, 7, c); px(g, x, y, 15, 1, light(c, .16));
      if (r() < .4) px(g, x + 2 + (r() * 10 | 0), y + 3, 2, 1, dark(c, .18));
    }
  },
  (g, w, h) => { // Hangar: tread plate
    px(g, 0, 0, w, h, '#8199bb');
    for (let y = 1; y < h; y += 8) for (let x = 1; x < w; x += 8) {
      const flip = ((x + y - 2) / 8) % 2;
      for (let k = 0; k < 4; k++) { const a = x + 1 + k, b = y + 1 + (flip ? 3 - k : k); px(g, a, b, 2, 1, '#a6bcda'); px(g, a, b + 1, 2, 1, '#667da0'); }
    }
    for (let y = 0; y < h; y += T) for (let x = 0; x < w; x += T) for (const [a, b] of [[2, 2], [T - 4, 2], [2, T - 4], [T - 4, T - 4]]) px(g, x + a, y + b, 2, 2, '#4f6385');
  },
  (g, w, h, r) => { // Yard: packed gravel
    px(g, 0, 0, w, h, '#a09580');
    for (let k = 0; k < w * h / 9; k++) {
      const c = ['#8b8170', '#b4aa94', '#958a76', '#c2b8a2', '#7a705f'][(r() * 5) | 0], x = (r() * w) | 0, y = (r() * h) | 0;
      px(g, x, y, 1 + (r() < .4), 1 + (r() < .3), c);
    }
    for (let k = 0; k < 14; k++) { const x = (r() * w) | 0, y = (r() * h) | 0; px(g, x, y, 4, 2, '#8e846f'); px(g, x + 1, y, 2, 1, '#b8ae98'); }
  },
  (g, w, h) => { // Works: painted floor with yellow walkways every four tiles
    px(g, 0, 0, w, h, '#6d8577');
    for (let y = 0; y < h; y += 4) for (let x = (y / 4) % 2 ? 2 : 0; x < w; x += 4) px(g, x, y, 1, 1, '#7c9486');
    for (let x = 4 * T; x < w; x += 4 * T) { px(g, x - 2, 0, 3, h, '#e8c547'); px(g, x - 2, 0, 1, h, '#f6dc7a'); }
    for (let y = 4 * T; y < h; y += 4 * T) { px(g, 0, y - 2, w, 3, '#e8c547'); px(g, 0, y - 2, w, 1, '#f6dc7a'); }
  },
  (g, w, h, r) => { // Launch site: big pale slabs, with scorch marks
    px(g, 0, 0, w, h, '#c9c6bc');
    for (let y = 0; y < h; y += 2 * T) for (let x = 0; x < w; x += 2 * T) {
      const c = ['#c9c6bc', '#c2bfb4', '#d0cdc3'][(r() * 3) | 0];
      px(g, x, y, 2 * T, 2 * T, '#8e8b82'); px(g, x + 1, y + 1, 2 * T - 2, 2 * T - 2, c); px(g, x + 1, y + 1, 2 * T - 2, 1, '#dedbd2');
    }
    for (let k = 0; k < 6; k++) {
      const cx = (r() * w) | 0, cy = (r() * h) | 0;
      for (let n = 0; n < 60; n++) { const a = r() * 6.28, d = r() * 14; px(g, cx + Math.cos(a) * d | 0, cy + Math.sin(a) * d | 0, 1, 1, d < 7 ? '#55524c' : '#7d7a72'); }
    }
  },
  (g, w, h, r) => { // Hidden room: dark polished stone, flecked with pale light
    px(g, 0, 0, w, h, '#2f3a4a');
    for (let y = 0; y < h; y += 2 * T) for (let x = 0; x < w; x += 2 * T) {
      const c = ['#2f3a4a', '#2a3544', '#34404f'][(r() * 3) | 0];
      px(g, x, y, 2 * T, 2 * T, '#1c2430'); px(g, x + 1, y + 1, 2 * T - 2, 2 * T - 2, c); px(g, x + 1, y + 1, 2 * T - 2, 1, '#44546a');
    }
    for (let k = 0; k < w * h / 60; k++) px(g, (r() * w) | 0, (r() * h) | 0, 1, 1, r() < .5 ? '#6f86a6' : '#9fb6d4');
  },
];
/* The floor of one room at art size, with its walls built from the room's plan. */
function floor(room) {
  const def = ROOMS[room], w = def.w * T, h = def.h * T;
  return cached('floor:' + room, w, h, g => {
    S.floors[(def.plot === undefined ? room : def.plot) % S.floors.length](g, w, h, random(41 + room * 97)); // a plot is floored like its room
    for (let x = 0; x < w; x += T) { px(g, x + T - 1, 0, 1, h, 'rgba(30,14,8,.2)'); px(g, x, 0, 1, h, 'rgba(255,255,255,.09)'); }
    for (let y = 0; y < h; y += T) { px(g, 0, y + T - 1, w, 1, 'rgba(30,14,8,.2)'); px(g, 0, y, w, 1, 'rgba(255,255,255,.09)'); }
    const solid = (x, y) => x >= 0 && y >= 0 && x < def.w && y < def.h && def.plan[y][x] === '#';
    const open = (x, y) => x >= 0 && y >= 0 && x < def.w && y < def.h && !solid(x, y);
    for (let y = 0; y < def.h; y++) for (let x = 0; x < def.w; x++) {
      if (!solid(x, y)) continue;
      S.wall(g, x * T, y * T, [0, 1, 2, 3].filter(side => open(x + DX[side], y + DY[side])));
    }
  });
}
/* Where a wall stands in a room, and the sides it meets open floor on. The industrial wall is brick with a wooden lip. */
function wall(g, X, Y, sides) {
  px(g, X, Y, T, T, '#2a1611');
  for (let row = 0; row < T; row += 6) for (let bx = (row % 12 ? -6 : 0); bx < T; bx += 12) px(g, X + Math.max(0, bx), Y + row, Math.min(11, T - Math.max(0, bx), 11 + bx), 5, '#4a281f');
  for (const side of sides) lip(g, X, Y, side, [LINE, '#e0a560', '#ad6f3a', LINE]);
}
/* Bands of colour along one side of a wall tile, outermost first: where a wall meets the floor. */
function lip(g, X, Y, side, bands) {
  bands.forEach((col, k) => {
    if (side === 0) px(g, X, Y + k, T, 1, col); else if (side === 2) px(g, X, Y + T - 1 - k, T, 1, col);
    else if (side === 3) px(g, X + k, Y, 1, T, col); else px(g, X + T - 1 - k, Y, 1, T, col);
  });
}

/* ---------- page textures (CSS backgrounds) ---------- */
// Each skin paints four: brick (behind everything), wood (the lower bar), board (the top and tab bars), paper (cards).
const textureUrl = (w, h, paint) => {
  const k = 3, c = surface(w * k, h * k), g = c.getContext('2d');
  g.scale(k, k); paint(g, random(w * 31 + h));
  return `url(${c.toDataURL()})`;
};
const textures = () => S.textures();
function industrialTextures() {
  const url = textureUrl;
  const planks = (base, seam) => (g, r) => {
    for (let y = 0; y < 32; y += 8) {
      const c = mix(base, r() < .5 ? '#000000' : '#ffffff', r() * .07), joint = (r() * 60) | 0;
      px(g, 0, y, 64, 8, c); px(g, 0, y, 64, 1, light(c, .18)); px(g, 0, y + 7, 64, 1, seam);
      for (let k = 0; k < 5; k++) px(g, (r() * 52) | 0, y + 2 + ((r() * 4) | 0), 3 + ((r() * 9) | 0), 1, dark(c, .13));
      px(g, joint, y, 1, 7, seam); px(g, (joint + 2) % 64, y + 3, 1, 1, seam);
    }
  };
  return {
    brick: url(32, 16, (g, r) => {
      px(g, 0, 0, 32, 16, '#3d2019');
      const shade = [0, 1, 2, 3].map(() => ['#7a3f31', '#6f392d', '#844636'][(r() * 3) | 0]);
      [[0, 0, 0], [16, 0, 1], [-8, 8, 2], [8, 8, 3], [24, 8, 2]].forEach(([x, y, n]) => {
        px(g, x, y, 15, 7, shade[n]); px(g, x, y, 15, 1, light(shade[n], .12)); px(g, x, y + 6, 15, 1, dark(shade[n], .18));
      });
    }),
    wood: url(64, 32, planks('#ad6f3a', '#6c4020')),
    board: url(64, 32, planks('#6a4025', '#3a2012')),
    paper: url(32, 32, (g, r) => {
      px(g, 0, 0, 32, 32, '#fbeac0');
      for (let k = 0; k < 70; k++) px(g, (r() * 31) | 0, (r() * 31) | 0, 1 + (r() < .3), 1, r() < .5 ? '#f1dba8' : '#fff4d6');
    }),
  };
}

/* ---------- skins ---------- */
// What a skin draws. Every skin gives all of it (the tests check): its outline, accent and glow colours, its belts
// and bridge rails, each good's [shape, colour] and any shapes of its own, a machine body, big-building body and
// hatch, a look for every machine (and the lab and big buildings), the special buildings, staff, floors for every
// room, walls, page textures, and the colour smog hangs over the floor in.
const INDUSTRIAL = {
  cacheArt: ['#b67a47', ['..........', '.ooooooo..', '.olmlmlo..', '.omdmddooo', '.ooooooolo', '..olmlomdo', '..omdmoodo', '..ooooooo.', '..........', '..........']],
  line: '#241410', gold: '#ffd23f', glow: '#ffd23f',
  belt: { surface: '#4b465c', chevron: '#b6acd8', rail: '#a7b0c2', railHi: '#dde3ee' },
  deck: ['#ffe58a', '#d99b16'],
  items: null, shapes: SHAPES, // the engine's own shapes and colours
  body, bigBody, hatch, looks: LOOK, trim: TRIM,
  buyer, seller, lift, split, sorter, scrubber, generator, depot, solar, partition, crate, fixer, rebooter, trip: TRIP,
  helpers: { walker, claw, drone, ink: HELPER_INK }, boom: ['#f2c14e', '#4a3a34'], // a hazard-striped girder
  person: { rows: PERSON, shirts: SHIRT, mat: '#4a342a' },
  coin: COIN, flask: FLASK, spark: SPARK,
  floors: FLOORS, wall, textures: industrialTextures, haze: [92, 70, 44],
  steam: { grate: '#3a3842', puff: '#eef2f6', pipe: '#8a94a6', core: '#c9d0dc' }, // Vents: a vent's grate and puffs, a pipe and its highlight
};
const SKINS = { industrial: INDUSTRIAL };
let S = INDUSTRIAL;
const addSkin = (id, def) => { SKINS[id] = def; };
/* Draw in a skin from now on. Returns whether it has art of its own (an unknown skin draws as industrial). */
function useSkin(id) {
  S = SKINS[id] || INDUSTRIAL;
  LINE = S.line; GOLD = S.gold;
  ({ surface: SURFACE, chevron: CHEVRON, rail: RAIL, railHi: RAIL_HI } = S.belt);
  PORT = portColours(); basePalette = palette();
  cache.clear(); labels = null;
  return S === SKINS[id];
}
const skinArt = id => SKINS[id];
const haze = () => S.haze;
// Helpers a skin's own file draws with.
const kit = { HANDY, STRIDE, walker, claw, drone, T, MID, px, rows, mix, light, dark, step, corners, wheel, leds, stack, sideRect, item, gem, text, random, textureUrl, liftLabel, lip, cached,
  SHAPES, PERSON, COIN, FLASK, SPARK, GEM, F, ITEMS, MACHINES, ROOMS, TIERS, RARITY, line: () => LINE, gold: () => GOLD };

const API = { T, SHAPES, ICONS, COIN, FLASK, PERSON, FONT, GEM, UNKNOWN, LOOK, pinItem, item, unknown, gem, track, bridge, pathPoint, helper, boom, measure, tile, ports, port, steamArrow, portGood, portrait, glyph, boost, flawMark, flame, shimmer, lowSteam, warn, tripped, starve, reject, wrong, mode, mastery, lock, loadBadge, badge, brackets, showPurity, showStash, showPlain, PLAIN, labelOf, plainLabel, coin, floor, textures,
  INDUSTRIAL, SKINS, addSkin, useSkin, skinArt, haze, lookOf, double, kit };
root.FFArt = API;
if (typeof module !== 'undefined') module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
