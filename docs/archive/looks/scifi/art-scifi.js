/* Star Foundry, the sci-fi skin: an orbital station of gunmetal panels lit cyan, mining asteroids to build starships.
   It registers with art.js (addSkin) and draws with its helpers; see INDUSTRIAL in art.js for what a skin gives. */
(function (root) {
'use strict';
const A = root.FFArt || require('./art.js');
const K = A.kit, { T, px, rows, light, dark, mix, step, corners, wheel, leds, item, gem, random, textureUrl, liftLabel, lip, F, TIERS } = K;
const L = '#070b18', GLOW = '#59dcff', DIM = '#1d4a66', NIGHT = '#121a2c';

/* ---------- goods: [shape, colour] ---------- */
const SHAPES = {
  rock: ['..........', '...oooo...', '.oollmmo..', '.olmmkmmo.', 'olmkdmmmdo', 'ommmmmlmdo', 'omdmmmmkdo', '.ommkdmmdo', '..oddmddo.', '...ooooo..'],
  crystal: ['....oo....', '...olmo...', '...olmo.o.', '..olgmdolo', '..olgmdolo', '.oolgmddoo', '.olmgmmdo.', '.olmmmmdo.', '..ommmdo..', '...oooo...'],
  bar: ['..........', '..........', '..oooooooo', '.olllllldo', 'ogggggggdo', 'ommmmmmmdo', 'ommmmmmmo.', 'oooooooo..', '..........', '..........'],
  wafer: ['...oooo...', '.oolllloo.', '.olmlmlmo.', 'olmlmlmldo', 'oglmlmlmdo', 'olmlmlmldo', 'omlmlmlmdo', '.omdmdmdo.', '.oodddddo.', '...oooo...'],
  hexplate: ['..oooooo..', '.ollllllo.', 'olllmmmldo', 'olkmmmmkdo', 'olmmmmmmdo', 'olmmgmmmdo', 'olkmmmmkdo', '.oddddddo.', '..oooooo..', '..........'],
  spool: ['..........', '.oooooooo.', '.osssssso.', '..ommmmo..', '..olmmmo..', '..omlmmo..', '..ommlmo..', '..ommmmo..', '.osssssso.', '.oooooooo.'],
  qubit: ['...gggg...', '.gg.oo.gg.', 'g..olmo..g', 'g.olwlmo.g', '.golmmmdog', 'g.ommmmdog', 'g..omddo.g', '.gg.oo.gg.', '...gggg...', '..........'],
  reactor: ['..oooooo..', '.osssssso.', '.ommmmmmo.', 'oomggggmoo', 'osmgwwgmso', 'osmgwwgmso', 'oomggggmoo', '.ommmmmmo.', '.osssssso.', '..oooooo..'],
  core: ['...oooo...', '..ollllo..', '.olgggglo.', 'olgwwwwgdo', 'olgwmmwgdo', 'omgwmmwgdo', 'omgwwwwgdo', '.odggggdo.', '..oddddo..', '...oooo...'],
  android: ['..oooooo..', '.ommmmmmo.', '.olmmmmmo.', '.okggkggo.', '.ommmmmmo.', '.ommkkmmo.', '..ommmmo..', '..oosso...', '.olmmmmdo.', '.oooooooo.'],
  vial: ['...oooo...', '...osso...', '...owwo...', '...owlo...', '..owwmmo..', '.owmmmmmo.', '.ogmmmmdo.', '.ommmmmdo.', '..ommddo..', '...oooo...'],
  tablet: ['.oooooooo.', '.osssssso.', '.okgkkkko.', '.okkggkko.', '.okkkkgko.', '.okgggkko.', '.okkkkkko.', '.osssssso.', '.ooosoooo.', '..........'],
  holo: ['...gggg...', '..g.oo.g..', '.goolloog.', 'gollmmmlog', 'golmmmmdog', 'gommmmddog', '.goodddog.', '..g.oo.g..', '...gggg...', '..........'],
  datacrystal: ['....oo....', '...olgo...', '..olggmo..', '.olgmmmdo.', 'olgmmmmddo', 'ommmmmddmo', '.ommmddmo.', '..ommmdo..', '...omdo...', '....oo....'],
  warpcoil: ['..oooooo..', '.ogggggo..', 'ogoooooogo', 'og.ommo.go', 'og.omdo.go', 'og.omdo.go', 'og.ommo.go', 'ogoooooogo', '.ogggggo..', '..oooooo..'],
  starship: ['....oo....', '...owmo...', '...owmo...', '..owgmdo..', '..owmmdo..', '.oowmmdoo.', 'olowmmdolo', 'ooowmmdooo', '..oommoo..', '...gggg...'],
};
const ITEMS = {
  iron_ore: ['rock', '#8a90a8'], copper_ore: ['crystal', '#d9734a'], coal: ['rock', '#3a3f4e'], sand: ['flux', '#d8e0ea'],
  gold_ore: ['crystal', '#f2c94c'], bauxite: ['rock', '#c86a8a'], lithium: ['crystal', '#7fe8ff'], titanium_ore: ['rock', '#7d8fa6'],
  rare_earth: ['crystal', '#6fe890'], slag: ['slag', '#6f7a5a'], scrap: ['scrap', '#8a96b0'],
  iron_ingot: ['bar', '#9aa8bc'], copper_ingot: ['bar', '#f0915a'], glass: ['wafer', '#7a88c8'], gold_ingot: ['bar', '#ffd84d'],
  aluminium: ['bar', '#d8e8f8'], plate: ['hexplate', '#a8b4c4'], wire: ['spool', '#ff9a52'], gear: ['gear', '#c8dcec'],
  lens: ['lens', '#7ff0ff'], foil: ['foil', '#c8f0ff'], steel: ['bar', '#5f7a96'], beam: ['beam', '#8ea4c5'], motor: ['motor', '#4fd6c0'],
  circuit: ['board', '#2fb5a0'], cell: ['cell', '#7ffff0'], chip: ['qubit', '#b48cff'], engine: ['reactor', '#ff6a5a'],
  sensor: ['sensor', '#6aa8ff'], computer: ['core', '#7fe0c3'], drone: ['drone', '#ffb347'], robot: ['android', '#e2eaf6'],
  satellite: ['sat', '#ffd1f0'], flux: ['vial', '#6fffb0'], assay_report: ['tablet', '#9fd8ff'], stress_report: ['holo', '#59dcff'],
  dossier: ['datacrystal', '#b48cff'], titanium: ['bar', '#a9b6c6'], magnet: ['magnet', '#ff5a8a'], frame: ['frame', '#c7d3e0'],
  servo: ['servo', '#e3a33c'], fuel: ['canister', '#ff6af0'], thruster: ['warpcoil', '#59dcff'], avionics: ['avionics', '#5ce0a0'],
  rocket: ['starship', '#e8eef8'],
};
// A credit chip for trade ports, an atom for analyzers, a spark for each sale.
const CREDIT = ['..........', 'oooooooooo', 'ogggggggwo', 'ogyyoggggo', 'ogyyoggggo', 'ogoooggggo', 'ogggggggbo', 'ogbgbgbggo', 'oooooooooo', '..........'];
const ATOM = ['...gggg...', '.gg....gg.', 'g...oo...g', 'g..owwo..g', '.gowwwwog.', '.gowwwwog.', 'g..owwo..g', 'g...oo...g', '.gg....gg.', '...gggg...'];
const SPARK = ['...o...', '..ogo..', '.ogwgo.', 'ogwwwgo', '.ogwgo.', '..ogo..', '...o...'];

/* ---------- bodies ---------- */
// Panels with cut corners, a bevel, and a status strip along the foot.
function body(g, c) {
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.35)'); px(g, 23, 3, 1, 20, 'rgba(0,0,0,.35)');
  px(g, 3, 1, 18, 22, L); px(g, 1, 3, 22, 18, L); px(g, 2, 2, 20, 20, L);
  px(g, 3, 2, 18, 20, c); px(g, 2, 3, 20, 18, c);
  px(g, 3, 2, 18, 1, light(c, .5)); px(g, 2, 3, 1, 14, light(c, .25));
  px(g, 21, 3, 1, 14, dark(c, .25)); px(g, 2, 18, 20, 1, dark(c, .2)); px(g, 2, 19, 20, 2, dark(c, .42)); px(g, 3, 21, 18, 1, dark(c, .42));
  px(g, 7, 20, 10, 1, DIM);
}
function bigBody(g, c, W, H) {
  px(g, 3, H - 1, W - 4, 1, 'rgba(0,0,0,.35)'); px(g, W - 1, 3, 1, H - 4, 'rgba(0,0,0,.35)');
  px(g, 3, 1, W - 6, H - 2, L); px(g, 1, 3, W - 2, H - 6, L); px(g, 2, 2, W - 4, H - 4, L);
  px(g, 3, 2, W - 6, H - 4, c); px(g, 2, 3, W - 4, H - 6, c);
  px(g, 3, 2, W - 6, 1, light(c, .5)); px(g, 2, 3, 1, H - 9, light(c, .25));
  px(g, W - 3, 3, 1, H - 9, dark(c, .25)); px(g, 2, H - 6, W - 4, 1, dark(c, .2)); px(g, 2, H - 5, W - 4, 3, dark(c, .42));
  px(g, 7, H - 4, W - 14, 1, DIM);
}
// A screen: the product shows on it.
function hatch(g, c) {
  px(g, 5, 4, 14, 14, L); px(g, 6, 5, 12, 12, c); px(g, 6, 5, 12, 1, light(c, .22)); px(g, 6, 16, 12, 1, dark(c, .3));
  for (const [x, y] of [[5, 4], [18, 4], [5, 17], [18, 17]]) px(g, x, y, 1, 1, GLOW);
}

/* ---------- machinery: each machine's moving parts, in the side columns or the corners ---------- */
const arcs = col => (g, t, on) => { // electrodes with a spark crackling between them
  for (const x of [2, 19]) { px(g, x, 3, 3, 2, L); px(g, x + 1, 3, 1, 1, '#c8d4e4'); px(g, x, 17, 3, 2, L); px(g, x + 1, 18, 1, 1, '#c8d4e4'); }
  if (!on) { for (const x of [3, 20]) px(g, x, 10, 1, 2, dark(col, .4)); return; }
  const f = step(t, 16, 4);
  for (const x of [3, 20]) for (let y = 5; y < 17; y++) px(g, x + [0, 1, 0, -1][(y + f) % 4], y, 1, 1, (y + f) % 3 ? col : '#ffffff');
};
const vents = col => (g, t, on) => { // fans turning in the corners
  const at = on ? step(t, 14, 4) : 0;
  corners((x, y, k) => wheel(g, x, y, (at + k) % 4, col, '#eaf6ff'));
  for (const x of [2, 20]) for (let y = 8; y < 16; y += 2) px(g, x, y, 2, 1, dark(col, .45));
};
const tanks = col => (g, t, on) => { // tubes of glowing fluid, rising and falling
  const lv = on ? [0, 1, 2, 1][step(t, 5, 4)] : 1;
  for (const x of [2, 19]) {
    px(g, x, 2, 3, 19, L); px(g, x + 1, 3, 1, 17, NIGHT); px(g, x + 1, 9 - lv, 1, 11 + lv, col);
    if (on) px(g, x + 1, 18 - step(t + x / 7, 7, 8) * 2, 1, 1, '#ffffff');
  }
};
const beams = col => (g, t, on) => { // emitters at the top, a beam running down each side
  for (const x of [2, 19]) {
    px(g, x, 2, 3, 3, L); px(g, x + 1, 3, 1, 1, on ? '#ffffff' : '#5a6a88');
    if (on) { px(g, x + 1, 5, 1, 15, col); px(g, x + 1, 5 + step(t + x / 5, 12, 14), 1, 2, '#ffffff'); }
    else px(g, x + 1, 5, 1, 15, dark(col, .6));
  }
};
const rings = col => (g, t, on) => { // ring emitters with a light chasing round
  const at = on ? step(t, 12, 8) : 0, P = [[1, 0], [2, 0], [3, 1], [3, 2], [2, 3], [1, 3], [0, 2], [0, 1]];
  corners((x, y, k) => {
    px(g, x, y, 4, 4, L); px(g, x + 1, y + 1, 2, 2, dark(col, .55));
    const [a, b] = P[(at + k * 2) % 8]; px(g, x + a, y + b, 1, 1, on ? col : dark(col, .3));
  });
};
const pistons = col => (g, t, on) => { // rams pumping, over striped feet
  const s = on ? [0, 1, 2, 1][step(t, 9, 4)] : 0;
  for (const x of [2, 19]) {
    px(g, x + 1, 2, 1, 3 + s, '#9fb4cc'); px(g, x, 5 + s, 3, 2, col); px(g, x, 7 + s, 3, 1, L);
    for (let y = 17; y < 21; y++) px(g, x, y, 3, 1, y % 2 ? GLOW : NIGHT);
  }
};
const scan = col => (g, t, on) => { // a scan line sweeping down each side
  for (const x of [2, 19]) { px(g, x, 2, 3, 19, L); px(g, x + 1, 3, 1, 17, '#1a2438'); }
  const y = on ? 3 + step(t, 10, 17) : 11;
  for (const x of [2, 19]) { px(g, x, y, 3, 1, on ? col : dark(col, .5)); if (on) px(g, x + 1, y, 1, 1, '#ffffff'); }
};
const bars = col => (g, t, on) => { // level bars bouncing
  for (const x of [2, 19]) for (let k = 0; k < 3; k++) {
    const h = on ? 2 + ((step(t, 6, 5) + k * 2 + x) % 5) : 2;
    px(g, x + k, 19 - h, 1, h, k === 1 ? light(col, .3) : col); px(g, x + k, 19, 1, 1, L);
  }
  for (const x of [2, 19]) px(g, x, 3, 3, 3, L);
};
const orbit = col => (g, t, on) => { // light running round the screen
  const path = [];
  for (let x = 3; x < 21; x++) path.push([x, 2]);
  for (let y = 3; y < 20; y++) path.push([21, y]);
  for (let x = 20; x > 2; x--) path.push([x, 20]);
  for (let y = 19; y > 2; y--) path.push([2, y]);
  for (const [x, y] of path) if ((x + y) % 4 === 0) px(g, x, y, 1, 1, dark(col, .55));
  if (!on) return;
  const n = path.length, at = Math.floor(t * 40) % n;
  for (let k = 0; k < 6; k++) { const [x, y] = path[(at - k + n) % n]; px(g, x, y, 1, 1, k ? col : '#ffffff'); }
};
const dish = col => (g, t, on) => { // two dishes and a blinking beacon
  for (const [x, flip] of [[1, 0], [18, 1]]) {
    for (const [a, b, w] of [[0, 1, 1], [0, 2, 2], [1, 3, 3], [2, 4, 2]]) px(g, flip ? x + 4 - a - w : x + a, b, w, 1, '#d8e4f4');
    px(g, flip ? x : x + 4, 1, 1, 1, L);
  }
  px(g, 2, 17, 3, 4, L); px(g, 19, 17, 3, 4, L);
  const lit = on && step(t, 3, 2);
  px(g, 3, 18, 1, 2, lit ? col : dark(col, .5)); px(g, 20, 18, 1, 2, lit ? dark(col, .5) : on ? col : dark(col, .5));
};
const lights = col => (g, t, on) => { corners((x, y, k) => leds(g, x, y, on, k, t)); for (const x of [2, 20]) px(g, x, 10, 2, 3, on ? col : dark(col, .5)); };

const LOOKS = {
  smelter: ['#b8563f', '#2a1018', arcs('#ff9a3d')], blast: ['#6a6488', '#3a1420', arcs('#ffffff')], crucible: ['#b86a3a', '#3a1a10', tanks('#ffb02e')],
  kiln: ['#7a8aa8', '#1a2238', orbit('#9fd8ff')], refinery: ['#a8902a', '#3a3010', tanks('#ffe066')], electro: ['#4a68b0', '#101c44', arcs('#7fe8ff')],
  crusher: ['#6e7a6a', '#1e2820', pistons('#c8e070')], recycler: ['#3f8a5a', '#10301c', vents('#8dff96')], press: ['#4d76b2', '#14243c', pistons('#59dcff')],
  drawer: ['#2f8a9e', '#0d2c38', rings('#ff9a52')], cutter: ['#8a94aa', '#262c3a', vents('#dfe8f4')], grinder: ['#2fa0a0', '#0c3434', beams('#bff8f2')],
  roller: ['#90a4bc', '#283646', scan('#e8f6ff')], beammill: ['#55667e', '#1c2433', pistons('#ff7a1a')], converter: ['#7a52b0', '#26183c', tanks('#d9b2ff')],
  winder: ['#3a8a74', '#10342b', rings('#ffd06a')], etcher: ['#2a8a4a', '#0a2c16', beams('#7dff8a')], chipfab: ['#c4cede', '#1a2c50', orbit('#b48cff')],
  cellplant: ['#6e5cc0', '#201648', bars('#8dff96')], bench: ['#30569a', '#0c1830', dish('#ff6b8a')], motorshop: ['#a44a3e', '#381410', rings('#ff6a5a')],
  compute: ['#2a5266', '#06161e', lights('#7dffb0')], dronebay: ['#c48a24', '#3a2606', vents('#fff6dc')], robotshop: ['#8a8e98', '#24262e', scan('#ff6b5a')],
  satbay: ['#743c88', '#200a2c', dish('#ffb8f0')], fluxmill: ['#98763a', '#382814', bars('#6fffb0')], washer: ['#3a88a8', '#0c2c3a', tanks('#7fd4f0')],
  assaylab: ['#b8c6d8', '#323a4c', scan('#59dcff')], stresslab: ['#767c8c', '#1e2230', bars('#ff8a3d')], analytics: ['#2c3c68', '#0a0e22', orbit('#59dcff')],
  tifurnace: ['#687486', '#2a1a18', arcs('#dff4ff')], magnetizer: ['#b44a40', '#2a0e0e', rings('#ff9a8a')], welder: ['#5a6880', '#1a222e', beams('#ffffff')],
  fuelplant: ['#2c7ca6', '#0a2232', tanks('#ff6af0')], servoline: ['#c48a30', '#382406', vents('#ffe9c0')], thrusterworks: ['#883e2c', '#280c06', beams('#ff7b3d')],
  avionics: ['#1e5c48', '#061a14', dish('#5ce0a0')], rocketyard: ['#3a4864', '#0c1020', scan('#ffd23f')],
  center: ['#5a3e88', '#1a1030', orbit('#ffd23f')], bigsell: ['#2a7a9a', '#0c2a38', bars('#6ff2ff')], biglab: ['#4a3a9a', '#160e40', scan('#c9a2ff')],
  lab: ['#463c94', '#160e40', scan('#b48cff')],
};

/* ---------- the special buildings ---------- */
const TRIM = ['#8aa0b8', '#59dcff', '#8dff96', '#ffd23f', '#ff9ff0', '#ffffff']; // a cargo drop's contract, worst to best
function buyer(g, c, time, on) { // a landing pad: the pod comes down a tractor beam
  body(g, '#3c4a64');
  const trim = TRIM[c.g || 0];
  corners((x, y, k) => { px(g, x + 1, y + 1, 2, 2, L); px(g, x + 1, y + 1, 1, 1, on && (step(time, 4, 2) + k) % 2 ? trim : dark(trim, .45)); });
  px(g, 5, 4, 14, 14, L); px(g, 6, 5, 12, 12, NIGHT);
  for (const x of [8, 11, 14]) px(g, x, 5, 2, 12, '#1a2f4a'); // the beam
  const drop = on ? step(time, 10, 6) : 5;
  item(g, c.ore, 12, 6 + drop);
  if (on) px(g, 10, Math.max(5, drop), 4, 1, light(trim, .3));
  px(g, 5, 4, 14, 1, trim);
  for (let k = 0; k < (c.g || 0); k++) { const x = [2, 19, 2, 19, 2][k], y = [12, 12, 9, 9, 15][k]; px(g, x, y, 3, 2, L); px(g, x + 1, y, 1, 1, trim); }
}
function seller(g, c, time) { // a trade port: an antenna beacon over a credit reader
  body(g, '#1f6f8a');
  px(g, 11, 1, 2, 4, '#c8d8ec'); px(g, 9, 4, 6, 1, '#c8d8ec');
  const lit = Math.floor(time * 2) % 2 === 0;
  px(g, 11, 0, 2, 1, lit ? '#ffffff' : GLOW);
  for (const x of [3, 19]) { px(g, x, 4, 2, 1, lit ? GLOW : DIM); px(g, x, 7, 2, 1, lit ? DIM : GLOW); }
  rows(g, CREDIT, Object.assign({}, palette(), { g: '#2fb5a0' }), 7, 8);
  if (Math.floor(time * 2) % 4 === 0) px(g, 15, 10, 1, 2, '#ffffff');
}
function lift(g, c, time) { // a teleporter pad: rings of light, the room number on top
  const up = c.t === 'lift', base = up ? '#2a5a8a' : '#6a3a8a', ring = up ? GLOW : '#ff9ff0';
  body(g, base);
  const k = step(time || 0, 6, 3);
  for (let r = 0; r < 3; r++) { const s = 3 + r * 2; px(g, 12 - s, 15 - (r === k ? 1 : 0), s * 2, 1, r === k ? ring : dark(ring, .45)); }
  liftLabel(g, c, light(ring, .5));
}
function split(g) { // a junction: a plate with a lit hub
  px(g, 4, 4, 16, 16, L); px(g, 5, 5, 14, 14, '#3a4c66'); px(g, 5, 5, 14, 1, '#7f9cc0'); px(g, 5, 17, 14, 2, '#26324a');
  px(g, 8, 8, 8, 8, L); px(g, 9, 9, 6, 6, '#1a2438'); px(g, 10, 10, 4, 4, GLOW); px(g, 11, 11, 2, 2, '#ffffff');
}
function sorter(g, c) { // a filter gate: a scanner window showing what it picks
  px(g, 3, 3, 18, 18, L); px(g, 4, 4, 16, 16, '#4a5a7a'); px(g, 4, 4, 16, 1, '#a6c0e0'); px(g, 4, 18, 16, 2, '#2a3450');
  px(g, 7, 7, 10, 10, L); px(g, 8, 8, 8, 8, NIGHT); px(g, 8, 8, 8, 1, GLOW);
  if (c.mode === 'item') return item(g, c.item === F.WASTE ? 'slag' : c.item, 12, 12);
  rows(g, K.GEM, { o: L, c: TIERS[F.tierOf(c.min)].c, w: '#ffffff' }, 9, 9);
}
function scrubber(g, c, time, on) { // a shield node: a dome that pulses while it burns catalyst
  body(g, '#2f6a6a');
  px(g, 7, 5, 10, 2, L); px(g, 5, 7, 14, 9, L); px(g, 8, 6, 8, 1, '#7fe8d8'); px(g, 6, 8, 12, 7, '#15403c');
  const r = on ? step(time, 6, 4) : -1;
  for (let k = 0; k < 4; k++) px(g, 8 - k + 2, 9 + k, 4 + (k > 0 ? (k - 1) * 2 + 2 : 0), 1, k === r ? '#bfffee' : '#2a6a62');
  for (let k = 0; k < F.SCRUB.hold; k++) px(g, 6 + k * 3, 18, 2, 2, k < (c.fx || 0) ? '#6fffb0' : '#1f4a46');
  if (on) px(g, 10 + step(time, 5, 3), 1, 3, 1, 'rgba(190,255,238,.85)');
}
function generator(g, c, time, on) { // a carbon reactor: a core that throbs while it burns
  body(g, '#3a3f52');
  px(g, 5, 5, 11, 11, L); px(g, 6, 6, 9, 9, '#161a28');
  const f = on ? step(time, 8, 4) : -1, core = ['#ff9a3d', '#ffd23f', '#ffffff', '#ffd23f'];
  if (on) { px(g, 8, 8, 5, 5, core[f]); px(g, 9, 9, 3, 3, '#ffffff'); px(g, 7, 10, 7, 1, core[(f + 1) % 4]); px(g, 10, 7, 1, 7, core[(f + 1) % 4]); }
  else px(g, 9, 9, 3, 3, '#4a3a3a');
  for (let k = 0; k < F.BURNERS.generator.hold; k++) px(g, 17, 6 + k * 3, 3, 2, k < (c.fx || 0) ? '#3a3f4e' : '#7a8296');
  px(g, 5, 18, 14, 1, GLOW);
}
function depot(g, c, time, on) { // a repair bay: a robot arm at work under a warning lamp
  body(g, '#8a6a2a');
  px(g, 4, 5, 16, 12, L); px(g, 5, 6, 14, 10, '#3a2c14');
  const s = on ? [0, 1, 2, 1][step(time, 6, 4)] : 0;
  px(g, 7, 13, 3, 2, '#c8d4e4'); px(g, 8, 9 + s, 1, 4 - s, '#c8d4e4'); px(g, 8, 9 + s, 6, 1, '#c8d4e4'); px(g, 13, 9 + s, 2, 3, '#ffd23f');
  if (on && step(time, 10, 2)) px(g, 14, 12 + s, 1, 1, '#ffffff');
  px(g, 3, 1, 4, 3, L); px(g, 4, 2, 2, 1, on && step(time, 3, 2) ? '#ff6b5a' : '#5a3a2a');
  for (let k = 0; k < F.BURNERS.depot.hold; k++) px(g, 6 + k * 3, 18, 2, 2, k < (c.fx || 0) ? '#c8dcec' : '#4a3a1a');
}
function solar(g, time) { // a solar array: deep blue cells with a cyan glint crossing them
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.35)');
  px(g, 1, 3, 22, 18, L); px(g, 2, 4, 20, 16, '#5a6a88');
  for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) { px(g, 3 + x * 5, 5 + y * 5, 4, 4, '#14204a'); px(g, 3 + x * 5, 5 + y * 5, 4, 1, '#2a56b8'); }
  const k = step(time, 2, 12);
  if (k < 4) for (let y = 0; y < 3; y++) px(g, 3 + k * 5, 6 + y * 5, 1, 1, GLOW);
  px(g, 10, 20, 4, 3, L); px(g, 11, 20, 2, 2, '#7a8296');
}
function partition(g) { // a bulkhead: steel plates with a hazard band, to be cut open
  px(g, 0, 0, T, T, '#10141e');
  for (let y = 1; y < T; y += 6) { px(g, 0, y, T, 5, '#3a4458'); px(g, 0, y, T, 1, '#6a7894'); px(g, (y * 7) % 19 + 2, y + 2, 1, 1, '#1a2030'); }
  for (let y = 10; y < 14; y++) for (let x = 0; x < T; x++) px(g, x, y, 1, 1, (x + y) % 6 < 3 ? '#ffd23f' : '#141820');
}
function crate(g) { // a support column, with a light at its foot
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.35)');
  px(g, 2, 1, 20, 22, L); px(g, 3, 2, 18, 20, '#4a5670'); px(g, 3, 2, 18, 2, '#8a9cb8'); px(g, 3, 20, 18, 2, '#2a3248');
  for (const x of [6, 11, 16]) px(g, x, 4, 2, 15, '#3a4458');
  for (const [x, y] of [[4, 3], [19, 3], [4, 19], [19, 19]]) px(g, x, y, 1, 1, '#a6c4ea');
  px(g, 10, 18, 4, 1, GLOW);
}
// Crew: a helmet in their rarity's colour, a face behind the visor, a suit with a chest light.
const PERSON = ['....oooooo....', '...ohhwhhho...', '..ohhwhhhhho..', '.ohhooooooohho', '.ohosssssssoho', '.ohoseessesoho', '.ohosssssssoho', '.ohossmmsssoho',
  '.ohhoooooooHho', '..ohhhhhhhhho.', '...oooggooo...', '..oottttttoo..', '.ottTtggtTtto.', '.ostTttttTtso.', '.oooTTTTTTooo.'];
const SHIRTS = ['#3a5a8a', '#5a6a7a', '#2a7a7a', '#6a4a8a', '#8a5a3a', '#3a6a4a'];

/* ---------- floors and walls ---------- */
const plates = (base, seam, size, r, g, w, h, rivet) => {
  for (let y = 0; y < h; y += size) for (let x = 0; x < w; x += size) {
    const c = mix(base, r() < .5 ? '#000000' : '#ffffff', r() * .06);
    px(g, x, y, size, size, seam); px(g, x + 1, y + 1, size - 2, size - 2, c); px(g, x + 1, y + 1, size - 2, 1, light(c, .12));
    if (rivet) for (const [a, b] of [[2, 2], [size - 3, 2], [2, size - 3], [size - 3, size - 3]]) px(g, x + a, y + b, 1, 1, rivet);
  }
};
const FLOORS = [
  (g, w, h, r) => { // Docking bay: deck plates
    plates('#5a6478', '#3a4254', 12, r, g, w, h, '#7a86a0');
  },
  (g, w, h) => { // Cargo hold: open grating
    px(g, 0, 0, w, h, '#2e3646');
    for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { px(g, x, y, 3, 3, '#4a5468'); px(g, x, y, 3, 1, '#5e6a82'); }
  },
  (g, w, h, r) => { // Hab wing: soft panels with lit seams
    plates('#6f8aa6', '#4a6480', T, r, g, w, h);
    for (let y = 0; y < h; y += T) px(g, 0, y + T - 2, w, 1, '#8fd8ff');
  },
  (g, w, h) => { // Reactor ring: a dark deck ruled in glowing lines
    px(g, 0, 0, w, h, '#1a2036');
    for (let x = 0; x < w; x += 6) px(g, x, 0, 1, h, '#232c48');
    for (let y = 0; y < h; y += 6) px(g, 0, y, w, 1, '#232c48');
    for (let x = 0; x < w; x += 2 * T) px(g, x, 0, 1, h, '#3a8ab8');
    for (let y = 0; y < h; y += 2 * T) px(g, 0, y, w, 1, '#3a8ab8');
  },
  (g, w, h) => { // Shuttle bay: dark tread plate
    px(g, 0, 0, w, h, '#4a5a78');
    for (let y = 1; y < h; y += 8) for (let x = 1; x < w; x += 8) {
      const flip = ((x + y - 2) / 8) % 2;
      for (let k = 0; k < 4; k++) { const a = x + 1 + k, b = y + 1 + (flip ? 3 - k : k); px(g, a, b, 2, 1, '#6a7c9c'); px(g, a, b + 1, 2, 1, '#34405a'); }
    }
  },
  (g, w, h, r) => { // Surface: grey regolith and craters, out in the open
    px(g, 0, 0, w, h, '#7c7e86');
    for (let k = 0; k < w * h / 8; k++) px(g, (r() * w) | 0, (r() * h) | 0, 1, 1, ['#6e7078', '#8a8c94', '#74767e', '#9a9ca4'][(r() * 4) | 0]);
    for (let k = 0; k < w * h / 2400; k++) {
      const cx = (r() * w) | 0, cy = (r() * h) | 0, rad = 3 + (r() * 6 | 0);
      for (let a = 0; a < 40; a++) { const t = a / 40 * 6.28; px(g, cx + Math.cos(t) * rad | 0, cy + Math.sin(t) * rad | 0, 1, 1, t > 3 ? '#5c5e66' : '#a8aab2'); }
    }
  },
  (g, w, h) => { // Twin hull: hexagonal tiles
    px(g, 0, 0, w, h, '#3c4a5e');
    for (let y = 0; y < h; y += 8) for (let x = (y / 8) % 2 ? -6 : 0; x < w; x += 12) {
      px(g, x + 2, y, 6, 1, '#55668a'); px(g, x, y + 1, 10, 6, '#4a5a74'); px(g, x + 2, y + 7, 6, 1, '#2e3a4c');
    }
  },
  (g, w, h, r) => { // Mass driver: pale launch slabs with glowing guide lines
    px(g, 0, 0, w, h, '#b8c0cc');
    for (let y = 0; y < h; y += 2 * T) for (let x = 0; x < w; x += 2 * T) {
      const c = ['#b8c0cc', '#b0b8c4', '#c0c8d4'][(r() * 3) | 0];
      px(g, x, y, 2 * T, 2 * T, '#7e8896'); px(g, x + 1, y + 1, 2 * T - 2, 2 * T - 2, c);
    }
    for (let x = T; x < w; x += 3 * T) { px(g, x, 0, 2, h, '#59dcff'); px(g, x, 0, 1, h, '#c8f4ff'); }
  },
  (g, w, h, r) => { // Derelict vault: dark plating, flecked with old green light
    px(g, 0, 0, w, h, '#141a22');
    plates('#1a222c', '#0c1016', 2 * T, r, g, w, h);
    for (let k = 0; k < w * h / 70; k++) px(g, (r() * w) | 0, (r() * h) | 0, 1, 1, r() < .6 ? '#2f8a5a' : '#7dffb0');
  },
];
function wall(g, X, Y, sides) { // hull plating, with a lit trim where it meets the deck
  px(g, X, Y, T, T, '#0e1320');
  for (let y = 0; y < T; y += 8) { px(g, X, Y + y, T, 7, '#1c2436'); px(g, X, Y + y, T, 1, '#2a3550'); px(g, X + (y * 5) % 17 + 3, Y + y + 3, 1, 1, '#3a4868'); }
  for (const side of sides) lip(g, X, Y, side, [L, GLOW, '#2a5a7a', L]);
}

/* ---------- page textures ---------- */
function textures() {
  return {
    brick: textureUrl(32, 16, (g, r) => { // hull plates
      px(g, 0, 0, 32, 16, '#0b101c');
      for (const [x, y, w] of [[0, 0, 16], [16, 0, 16], [0, 8, 10], [10, 8, 22]]) {
        const c = ['#151d30', '#18213a', '#131a2c'][(r() * 3) | 0];
        px(g, x, y, w - 1, 7, c); px(g, x, y, w - 1, 1, light(c, .1)); px(g, x + 1, y + 2, 1, 1, '#2a3654'); px(g, x + w - 3, y + 2, 1, 1, '#2a3654');
      }
    }),
    wood: textureUrl(64, 32, (g, r) => { // brushed metal
      px(g, 0, 0, 64, 32, '#34506e');
      for (let y = 0; y < 32; y++) if (r() < .5) px(g, 0, y, 64, 1, r() < .5 ? '#3a5878' : '#2f4864');
      for (const y of [0, 16]) { px(g, 0, y, 64, 1, '#5d86ad'); px(g, 0, y + 15, 64, 1, '#223650'); }
    }),
    board: textureUrl(64, 32, (g, r) => { // dark console panels
      px(g, 0, 0, 64, 32, '#0f1626');
      for (let y = 0; y < 32; y += 8) { px(g, 0, y, 64, 1, '#18223a'); if (r() < .5) px(g, (r() * 56) | 0, y + 4, 6, 1, '#1d2a46'); }
    }),
    paper: textureUrl(32, 32, (g, r) => { // a pale display, faintly ruled
      px(g, 0, 0, 32, 32, '#e6eef8');
      for (let k = 0; k < 32; k += 8) { px(g, k, 0, 1, 32, '#dbe6f2'); px(g, 0, k, 32, 1, '#dbe6f2'); }
      for (let k = 0; k < 30; k++) px(g, (r() * 31) | 0, (r() * 31) | 0, 1, 1, '#f2f7fc');
    }),
  };
}

/* ---------- fixers ---------- */
function fixer(g, c, time, on) { // a service hub: a lit docking bay that stands empty while its unit is out
  body(g, '#3a4458');
  px(g, 4, 5, 16, 13, L); px(g, 5, 6, 14, 11, on ? '#0b1626' : '#16304a'); px(g, 5, 6, 14, 1, GLOW);
  if (!on) { px(g, 8, 14, 8, 1, '#5b6c8f'); px(g, 11, 12, 2, 2, '#5b6c8f'); } // the empty cradle shows only when it is home
  else for (let k = 0; k < 3; k++) px(g, 7 + k * 4, 11, 2, 1, step(time, 6, 3) === k ? GLOW : DIM); // a chase of lights while it's out
  px(g, 3, 1, 4, 3, L); px(g, 4, 2, 2, 1, on ? (step(time, 3, 2) ? '#ffb327' : '#5a3a1a') : GLOW);
  px(g, 5, 19, 14, 2, '#5b6c8f'); for (let x = 6; x < 18; x += 3) px(g, x, 19, 1, 2, '#ffd23f');
}
function rebooter(g, c, time, on) { // a reset relay: a ring of lights round a relay coil, chasing while its unit is out
  body(g, '#2c3446');
  px(g, 5, 4, 14, 14, L); px(g, 6, 5, 12, 12, NIGHT);
  const ring = [[11, 5], [15, 7], [16, 11], [15, 15], [11, 16], [7, 15], [6, 11], [7, 7]];
  ring.forEach(([x, y], k) => px(g, x, y, 2, 1, on ? (step(time, 8, 8) === k ? '#ffffff' : DIM) : GLOW));
  px(g, 9, 9, 6, 5, L); for (let y = 10; y < 13; y++) px(g, 10, y, 4, 1, y % 2 ? '#c87a3a' : '#e8a060'); // the coil
  px(g, 3, 1, 4, 3, L); px(g, 4, 2, 2, 1, on ? (step(time, 3, 2) ? '#ffb327' : '#5a3a1a') : GLOW);
  px(g, 5, 19, 14, 2, '#5b6c8f'); for (let x = 6; x < 18; x += 3) px(g, x, 19, 1, 2, GLOW);
}
const TRIP = ['00011', '00110', '01100', '11111', '00110', '01100', '11000']; // a bolt: a fault
const HELPER_INK = { y: '#e8eef6', s: '#e8eef6', e: GLOW, b: '#b8c4d6', B: '#7d8fa6', k: '#2a3448', r: GLOW, m: '#4a5670', l: GLOW };

const palette = () => ({ o: L, w: '#ffffff', k: '#1b1b22', y: '#ffd23f', s: '#cfd6de', b: '#4fb4ff', r: '#ef5a43', g: GLOW });
A.addSkin('scifi', {
  cacheArt: ['#5f9cab', ['..oooooo..', '.ollllllo.', 'olmmmmmmlo', 'omomoomomo', 'omomoomomo', 'ommmmmmmdo', 'odldlldddo', '.oddddddo.', '..oooooo..', '..........']],
  line: L, gold: GLOW, glow: GLOW,
  belt: { surface: '#1b2440', chevron: '#59dcff', rail: '#5b6c8f', railHi: '#a6c4ea' },
  deck: ['#a6c4ea', '#3a6aa0'],
  items: ITEMS, shapes: SHAPES,
  body, bigBody, hatch, looks: LOOKS, trim: TRIM,
  buyer, seller, lift, split, sorter, scrubber, generator, depot, solar, partition, crate, fixer, rebooter, trip: TRIP,
  helpers: { walker: K.walker, claw: K.claw, drone: K.drone, ink: HELPER_INK }, boom: ['#4a5670', GLOW], // a suited tech, a manipulator arm, a drone
  person: { rows: PERSON, shirts: SHIRTS, mat: '#1a2438', visor: '#0b1020' },
  coin: CREDIT, flask: ATOM, spark: SPARK,
  floors: FLOORS, wall, textures, haze: [70, 150, 100],
});
})(typeof globalThis !== 'undefined' ? globalThis : this);
