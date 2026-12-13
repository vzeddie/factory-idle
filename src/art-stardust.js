/* Stardust, the astrophysics skin: stars, supernovae and disks at work, fusing hydrogen into heavier elements and
   building them into rocky planets. Its sites are framed panels of night sky with something astronomical going on at
   each side: nothing on the floor is drawn as a building of its own. Goods that are elements are drawn as tiles of
   the periodic table, with their symbols. It registers with art.js (addSkin) and draws with its helpers; see
   INDUSTRIAL in art.js. */
(function (root) {
'use strict';
const A = root.FFArt || require('./art.js');
const K = A.kit, { T, px, rows, light, dark, mix, step, corners, item, textureUrl, liftLabel, lip, F, TIERS } = K;
const L = '#05071a', NIGHT = '#141a3a', STAR = '#fff6d8', EMBER = '#ff9a3a', VIOLET = '#a87aff', DUST = '#6a5a7a';

/* ---------- goods: [shape, colour]; n is night sky, e ember, v violet ---------- */
// A 3-by-5 font for element symbols (M and N are 4 wide); lower-case letters sit low, g drops below.
const GLYPH = {
  H: ['k.k', 'k.k', 'kkk', 'k.k', 'k.k'], C: ['.kk', 'k..', 'k..', 'k..', '.kk'], O: ['.k.', 'k.k', 'k.k', 'k.k', '.k.'],
  M: ['k..k', 'kkkk', 'kkkk', 'k..k', 'k..k'], N: ['k..k', 'kk.k', 'k.kk', 'k..k', 'k..k'], S: ['.kk', 'k..', '.k.', '..k', 'kk.'],
  F: ['kkk', 'k..', 'kk.', 'k..', 'k..'], A: ['.k.', 'k.k', 'kkk', 'k.k', 'k.k'], B: ['kk.', 'k.k', 'kk.', 'k.k', 'kk.'],
  T: ['kkk', '.k.', '.k.', '.k.', '.k.'], L: ['k..', 'k..', 'k..', 'k..', 'kkk'],
  e: ['...', '.k.', 'kkk', 'k..', '.kk'], g: ['...', '.kk', 'k.k', '.kk', 'kk.'], i: ['.k.', '...', '.k.', '.k.', '.k.'],
  u: ['...', '...', 'k.k', 'k.k', '.kk'], r: ['...', '...', 'kkk', 'k..', 'k..'], a: ['...', '.kk', 'k.k', 'k.k', '.kk'],
};
function tile(sym) { // a periodic-table tile: lit top and left, shaded bottom and right (no outline, so a symbol at its edge stays readable)
  const g = Array.from({ length: 10 }, (_, y) => Array.from({ length: 10 }, (_, x) =>
    (x === 0 || x === 9) && (y === 0 || y === 9) ? '.' : x === 0 || y === 0 ? 'l' : x === 9 || y === 9 ? 'd' : 'm'));
  const glyphs = sym.split('').map(c => GLYPH[c]), w = glyphs.reduce((s, q) => s + q[0].length, 0) + glyphs.length - 1;
  let x = 1 + Math.floor((8 - w) / 2);
  for (const q of glyphs) { q.forEach((row, y) => row.split('').forEach((c, i) => { if (c === 'k') g[2 + y][x + i] = 'k'; })); x += q[0].length + 1; }
  return g.map(r => r.join(''));
}
const ELEMENTS = { H: 'H', He: 'He', C: 'C', O: 'O', Ne: 'Ne', Mg: 'Mg', Si: 'Si', Fe: 'Fe', Ni: 'Ni', Au: 'Au', Sr: 'Sr', Ba: 'Ba', Ti: 'Ti', B: 'B', Li: 'Li' };
const SHAPES = Object.assign(Object.fromEntries(Object.entries(ELEMENTS).map(([k, s]) => ['el' + k, tile(s)])), {
  cloud: ['..........', '...oooo...', '..ollmmo..', '.oolmmmooo', 'olllmmmlmo', 'olmmmmmmdo', 'ommmmmmddo', '.oddddddo.', '..oooooo..', '..........'],
  dust: ['.l....m...', '....d...l.', '..m.....w.', '.......m..', '.d..l.....', '......d..m', '..l.......', '.....m.l..', '.m.......d', '....d.....'],
  pair: ['..........', '.mm.......', 'mwwm..s...', 'mwwm....s.', '.mm......s', 's......mm.', '.s....mwwm', '...s..mwwm', '.......mm.', '..........'],
  dwarf: ['..........', '....g.....', '...oooo...', '..owwlmo..', '.golmmmog.', '..ommmdo..', '..oddddo..', '...oooo...', '.....g....', '..........'],
  bigstar: ['....ww....', '..oooooo..', '.ollllmmo.', 'olwwlmmmmo', 'wollmmmmdw', 'olmmmmmmdo', 'ommmmmmddo', '.omdddddo.', '..oooooo..', '....ww....'],
  rays: ['w.........', '.lw.......', '..ml..w...', '...m..lw..', '...d...ml.', 'w.......m.', '.lw.....d.', '..ml......', '...m......', '...d......'],
  shell: ['..ol..lo..', '.m......m.', 'o........o', 'l...ww...d', '....ww....', 'm........m', 'o........o', '.d......l.', '..od..mo..', '..........'],
  nuclei: ['.......y..', '......yy..', '..oo.y....', '.olmoo....', '.ommolmo..', '..oomddo..', '.olmoomo..', '.ommdoo...', '..oo......', '..........'],
  ice: ['....o.....', '...olo....', '..ollwo...', '.olwllmo..', 'olllmmmdo.', '.olmmmdo..', '..ommdo...', '...odo....', '....o.....', '..........'],
  hexring: ['....oo....', '..ollmmo..', '.ol....do.', 'ol......do', 'om......do', 'om......do', '.om....do.', '..oddddo..', '....oo....', '..........'],
  gem: ['..........', '...oooo...', '..olwlmo..', '.olllmmmo.', 'oooooooooo', '.odmmmmdo.', '..odmmdo..', '...odmo...', '....oo....', '..........'],
  clay: ['..........', '..........', '...oooooo.', '..ollllmmo', '.ommmmmmdo', 'oddddddddo', 'olllllmmmo', 'ommmmmmmdo', 'oooooooooo', '..........'],
  drops: ['....o.....', '...omo....', '..olmmo...', '..olmdo.o.', '...odo.omo', '....o.olmo', '.o....omdo', 'omo....oo.', 'olmo......', '.oo.......'],
  vein: ['..........', '..oooooo..', '.olllmmmo.', 'olllmmymdo', 'olmmmyymdo', 'ommmyymmdo', 'ommyymmmdo', 'odyymmmddo', '.oddddddo.', '..oooooo..'],
  rock: ['..........', '...ooooo..', '..ollllmo.', '.olldlmmmo', 'ollmdmmmdo', 'olmmmmdmdo', 'ommdmmddmo', '.ommmmddo.', '..oooooo..', '..........'],
  meteor: ['y.........', '.yr.......', '..yr......', '...yroo...', '....olmo..', '...olmmmo.', '...ommmdo.', '...omddo..', '....oo....', '..........'],
  lobes: ['..........', '.ooo......', 'ollmo.....', 'olmmdooo..', '.oddollmo.', '..oolmmmmo', '...ommmmdo', '...ommmddo', '....odddo.', '.....ooo..'],
  comet: ['.......g.g', '......g.g.', '....gg.g..', '...ggwg...', '..owwgg...', '.olwwmo...', '.olmmdo...', '..oddo....', '...oo.....', '..........'],
  moon: ['..........', '...oooo...', '..ollllo..', '.olldllmo.', '.ollllmmo.', '.olmmmdmo.', '.omdmmmdo.', '..ommddo..', '...oooo...', '..........'],
  ball: ['..........', '...oooo...', '..ollmmo..', '.ollmmmmo.', '.olmmmmdo.', '.ommmmmdo.', '.ommmmddo.', '..oddddo..', '...oooo...', '..........'],
  core: ['..........', '...oooo...', '..ommmmo..', '.omeeeemo.', '.omeyyedo.', '.omeyyedo.', '.omeeeedo.', '..oddddo..', '...oooo...', '..........'],
  plasma: ['..........', '...w...w..', '..lml.lml.', '.lmwmlmwml', '.mwwwmwwwm', '.lmwmlmwml', '..lml.lml.', '...m...m..', '..........', '..........'],
  chart: ['oooooooooo', 'owwwwwwwwo', 'owwwrwwwwo', 'owwrwrwwwo', 'owwrwwrwwo', 'owrwwwwrwo', 'orwwwwwwro', 'owwwwwwwwo', 'okkkkkkkko', 'oooooooooo'],
  book: ['.ooooooo..', 'ommmmmmmo.', 'omywmmmmo.', 'ommmmymmo.', 'omymmmmmo.', 'ommmmwmmo.', 'omwmmmymo.', 'ommmmmmmo.', 'ossssssso.', '.ooooooo..'],
  atlas: ['oooooooooo', 'onnnnnnnwo', 'onwnnnnnno', 'onnnwnnyno', 'onnnnsnnno', 'onynnnsnno', 'onnnnnnwno', 'onnwnnnnno', 'onnnnnynno', 'oooooooooo'],
  slab: ['..........', '..........', '.oooooooo.', 'ollllllmmo', 'ommdmmmmdo', 'oddddddddo', 'oeeeeeeeeo', 'orrrrrrrro', 'oooooooooo', '..........'],
  wisps: ['..........', '..l...l...', '.l.m.l.m..', '..m.l..l..', '.l..m.m...', '..ml...ml.', '.m..lm..m.', '..lm..ml..', '..........', '..........'],
  halo: ['..gggggg..', '.g.oooo.g.', 'g.ollmmo.g', 'goolmmmdog', 'gommmmmdog', 'gommmmddog', 'g.oddddo.g', '.g.oooo.g.', '..gggggg..', '..........'],
  field: ['..........', '.mmm..mmm.', 'm...mm...m', 'm..oooo..m', 'm.oblbbo.m', 'm.obbbdo.m', 'm..oooo..m', 'm...mm...m', '.mmm..mmm.', '..........'],
  earth: ['..........', '...oooo...', '..obbmmo..', '.obmmbbbo.', '.obbmmbbo.', '.obbbbmmo.', '.ommbbbbo.', '..obbmbo..', '...oooo...', '..........'],
});
const ITEMS = {
  iron_ore: ['elH', '#9ad0ff'], copper_ore: ['elNe', '#ff8a6a'], coal: ['cloud', '#8a7ac8'], sand: ['dust', '#c8a878'],
  gold_ore: ['pair', '#9ad8ff'], bauxite: ['dwarf', '#e8f0ff'], lithium: ['elLi', '#ffb0d0'], titanium_ore: ['bigstar', '#6a9aff'],
  rare_earth: ['rays', '#c8a0ff'], slag: ['shell', '#ff9a6a'], scrap: ['nuclei', '#8aff9a'],
  iron_ingot: ['elHe', '#ffe08a'], copper_ingot: ['elMg', '#c8d8e0'], glass: ['ice', '#bfe8ff'], gold_ingot: ['elAu', '#ffd23f'],
  aluminium: ['elNi', '#a8c0a0'], plate: ['elC', '#b8b8c4'], wire: ['elSi', '#a8a0d8'], gear: ['elO', '#8ad8a0'],
  lens: ['hexring', '#d89a5a'], foil: ['elFe', '#e8a080'], steel: ['elSr', '#ff9ab8'], beam: ['elBa', '#b8e07a'],
  motor: ['gem', '#7ab88a'], circuit: ['clay', '#c88a5a'], cell: ['drops', '#b8bcc8'], chip: ['vein', '#8a8078'],
  engine: ['rock', '#9a8a7a'], sensor: ['meteor', '#7a6a62'], computer: ['lobes', '#c8906a'], drone: ['comet', '#a8e0ff'],
  robot: ['moon', '#c0c0c8'], satellite: ['ball', '#c86a4a'], flux: ['plasma', '#ff7ad8'], assay_report: ['chart', '#ffffff'],
  stress_report: ['book', '#3a4aa8'], dossier: ['atlas', '#1e2a5a'], titanium: ['elTi', '#c8c0f0'], magnet: ['elB', '#e8c890'],
  frame: ['slab', '#a8988a'], servo: ['core', '#6a5a5a'], fuel: ['wisps', '#b8e8ff'], thruster: ['halo', '#5a8ab8'],
  avionics: ['field', '#5ad8ff'], rocket: ['earth', '#5aa860'], catalyst: ['pellet', '#8ad8c0'],
};
// A coin with a star on it at the stellar wind, a telescope at the spectrographs, and a twinkle for each sale.
const COIN = ['..oooooo..', '.oyyyyyyo.', 'oyyyeyyyyo', 'oyyyeyyyyo', 'oeeeeeeeyo', 'oyyeeeyyyo', 'oyyeyeyyyo', 'oyeyyyeyyo', '.oyyyyyyo.', '..oooooo..'];
const SCOPE = ['.......oo.', '......okko', '.....okkko', '....okkko.', '...okkko..', '..owkko...', '..ooko....', '...oso....', '..os.so...', '.os...so..'];
const SPARK = ['...o...', '..owo..', '.owwwo.', 'owwwwwo', '.owwwo.', '..owo..', '...o...'];

/* ---------- bodies: a framed panel of night sky, lit along the top ---------- */
const SPECKS = [[4, 4], [20, 7], [3, 15], [19, 18], [11, 20], [14, 3], [8, 19], [17, 12]];
function body(g, c) {
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.35)'); px(g, 23, 3, 1, 20, 'rgba(0,0,0,.35)');
  px(g, 2, 1, 20, 22, L); px(g, 1, 2, 22, 20, L);
  px(g, 2, 2, 20, 20, c);
  px(g, 2, 2, 20, 2, light(c, .25)); px(g, 2, 2, 20, 1, light(c, .45)); // the glow along the top
  px(g, 2, 20, 20, 2, dark(c, .35));
  for (const [x, y] of SPECKS) px(g, x, y, 1, 1, light(c, .6));
}
function bigBody(g, c, W, H) {
  px(g, 3, H - 1, W - 4, 1, 'rgba(0,0,0,.35)'); px(g, W - 1, 3, 1, H - 4, 'rgba(0,0,0,.35)');
  px(g, 2, 1, W - 4, H - 2, L); px(g, 1, 2, W - 2, H - 4, L);
  px(g, 2, 2, W - 4, H - 4, c);
  px(g, 2, 2, W - 4, 2, light(c, .25)); px(g, 2, 2, W - 4, 1, light(c, .45));
  px(g, 2, H - 4, W - 4, 2, dark(c, .35));
  for (let k = 0; k < W * H / 60; k++) px(g, 3 + (k * 37) % (W - 6), 4 + (k * 53) % (H - 8), 1, 1, light(c, .5 + (k % 3) * .1));
}
// A window onto deeper space: the product shows in it.
function hatch(g, c) {
  px(g, 5, 5, 14, 13, L); px(g, 6, 6, 12, 11, c); px(g, 6, 6, 12, 1, light(c, .35));
  for (const [x, y] of [[7, 8], [16, 14], [9, 15]]) px(g, x, y, 1, 1, light(c, .55));
}

/* ---------- each site's life: in its side columns or its corners ---------- */
const SIDES = [2, 19];
const twinkle = col => (g, t, on) => { // stars down each side, one flaring at a time
  const f = on ? step(t, 3, 4) : -1;
  for (const x of SIDES) for (let j = 0; j < 4; j++) {
    const y = 5 + j * 4, cx = x + (j % 2);
    if (f === j) { px(g, cx, y - 1, 1, 3, STAR); px(g, cx - 1, y, 3, 1, STAR); } else px(g, cx, y, 1, 1, col);
  }
};
const orbit = col => (g, t, on) => { // a planet circling a star in each corner
  const RING = [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2], [0, 1]], s = on ? step(t, 4, 8) : 0;
  corners((x, y, k) => { px(g, x + 1, y + 1, 1, 1, STAR); const [dx, dy] = RING[(s + k * 2) % 8]; px(g, x + dx, y + dy, 1, 1, col); });
};
const pulse = col => (g, t, on) => { // a star at each side swelling and shrinking
  const r = on ? [0, 1, 2, 1][step(t, 3, 4)] : 0;
  for (const x of SIDES) { px(g, x + 1 - r / 2 | 0, 11 - r, 1 + r, 1 + r * 2, col); px(g, x + 1, 11, 1, 1, STAR); }
};
const flare = col => (g, t, on) => { // loops of hot gas arching up at each side
  const h = on ? step(t, 3, 5) : 0;
  for (const x of SIDES) {
    px(g, x, 18, 3, 2, dark(col, .3));
    for (let y = 0; y < h; y++) { px(g, x, 17 - y * 2, 1, 2, col); px(g, x + 2, 17 - y * 2, 1, 2, col); }
    if (h) px(g, x, 17 - h * 2, 3, 1, light(col, .4));
  }
};
const jets = col => (g, t, on) => { // bright knots streaming up each side
  for (const x of SIDES) {
    px(g, x + 1, 5, 1, 14, dark(col, .5));
    if (on) for (let k = 0; k < 3; k++) { const y = 18 - ((step(t, 8, 14) + k * 5) % 14); px(g, x + 1, y, 1, 2, col); px(g, x, y + 1, 3, 1, light(col, .3)); }
  }
};
const falling = col => (g, t, on) => { // streaks falling diagonally down each side
  for (const x of SIDES) for (let k = 0; k < 2; k++) {
    const y = 4 + ((on ? step(t, 6, 14) : 3) + k * 7) % 14;
    px(g, x, y, 1, 1, light(col, .5)); px(g, x + 1, y + 1, 1, 1, col); px(g, x + 2, y + 2, 1, 1, dark(col, .3));
  }
};
const spin = col => (g, t, on) => { // a pulsar's beam sweeping round in each corner
  const BEAM = [[[0, 1], [2, 1]], [[0, 0], [2, 2]], [[1, 0], [1, 2]], [[2, 0], [0, 2]]], s = on ? step(t, 6, 4) : 0;
  corners((x, y) => { px(g, x + 1, y + 1, 1, 1, STAR); for (const [dx, dy] of BEAM[s]) px(g, x + dx, y + dy, 1, 1, col); });
};
const wave = col => (g, t, on) => { // a wave running up each side
  const s = on ? step(t, 5, 4) : 0;
  for (const x of SIDES) for (let y = 5; y < 19; y++) px(g, x + [0, 1, 2, 1][(y + s) % 4], y, 1, 1, (y + s) % 4 === 2 ? light(col, .4) : col);
};
const burst = col => (g, t, on) => { // sparks bursting outwards at each side
  const r = on ? step(t, 4, 4) : 0;
  for (const x of SIDES) {
    const cx = x + 1, cy = 11;
    px(g, cx, cy, 1, 1, STAR);
    if (r) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) px(g, cx + dx * r, cy + dy * r * 2, 1, 1, col);
  }
};
const drip = col => (g, t, on) => { // drops sinking down each side
  for (const x of SIDES) {
    px(g, x, 19, 3, 1, dark(col, .3));
    if (on) for (let k = 0; k < 2; k++) { const y = 5 + ((step(t, 5, 13) + k * 6) % 13); px(g, x + 1, y, 1, 2, col); px(g, x + 1, y, 1, 1, light(col, .4)); }
  }
};
const rings = col => (g, t, on) => { // rings round a planet at each side, tilting
  const s = on ? step(t, 2, 2) : 0;
  for (const x of SIDES) { px(g, x, 10, 3, 3, dark(col, .2)); px(g, x + 1, 10, 1, 1, light(col, .4)); px(g, x - 1, 11 + (s ? -1 : 0), 5, 1, col); px(g, x - 1, 11 + (s ? 1 : 0), 1, 1, col); }
};
const banner = (a, b) => g => { // a sponsor's banner in two colours
  for (let x = 2; x < 22; x++) for (let y = 2; y < 6; y++) px(g, x, y, 1, 1, (x >> 1) % 2 ? a : b);
  px(g, 2, 6, 20, 1, 'rgba(0,0,0,.18)');
};

const LOOKS = {
  smelter: ['#5a2a3a', '#140a18', twinkle('#ff7a5a')], blast: ['#2a3a7a', '#0a0e2a', pulse('#7ab0ff')], crucible: ['#6a3a2a', '#1a0e0a', flare('#ff8a6a')],
  kiln: ['#2a3a4a', '#0a1018', drip('#bfe8ff')], refinery: ['#5a4a1a', '#1a1408', burst('#ffd23f')], electro: ['#4a4a6a', '#10101e', burst('#e8f0ff')],
  crusher: ['#4a2a4a', '#140a14', falling('#ff9a6a')], recycler: ['#2a4a3a', '#0a140e', burst('#8aff9a')], press: ['#6a4a1a', '#1a1206', flare('#ffe08a')],
  drawer: ['#3a2a6a', '#0e0a20', pulse('#a8a0d8')], cutter: ['#7a2a1a', '#200a06', pulse('#ff6a3a')], grinder: ['#5a3a1a', '#180e06', twinkle('#d89a5a')],
  roller: ['#4a3a3a', '#140e0e', wave('#e8a080')], beammill: ['#3a4a2a', '#0e140a', rings('#b8e07a')], converter: ['#6a2a4a', '#1a0a14', flare('#ff9ab8')],
  winder: ['#2a4a4a', '#0a1414', wave('#7ab88a')], etcher: ['#3a3a5a', '#0e0e1a', drip('#c88a5a')], chipfab: ['#4a3a2a', '#140e0a', jets('#ffd23f')],
  cellplant: ['#6a3a1a', '#1e0e06', drip('#ff9a3a')], bench: ['#5a2a2a', '#180a0a', falling('#ffb04a')], motorshop: ['#3a3a3a', '#101010', orbit('#9a8a7a')],
  compute: ['#4a3a4a', '#140e14', orbit('#c8906a')], dronebay: ['#1a3a5a', '#060e1a', falling('#a8e0ff')], robotshop: ['#5a4a4a', '#181212', burst('#c0c0c8')],
  satbay: ['#5a3a2a', '#180e0a', orbit('#c86a4a')], fluxmill: ['#5a2a5a', '#180a18', wave('#ff7ad8')], washer: ['#1a4a3a', '#06140e', wave('#7affb8')],
  assaylab: ['#3a4a5a', '#0e141a', twinkle('#ffffff')], stresslab: ['#2a2a5a', '#0a0a1a', twinkle('#ffd23f')], analytics: ['#1e2a5a', '#080a1a', spin('#c8d8ff')],
  tifurnace: ['#2a2a6a', '#0a0a20', burst('#c8c0f0')], magnetizer: ['#3a2a5a', '#0e0a1a', falling('#c8a0ff')], welder: ['#5a3a2a', '#1a0e08', drip('#ff6a2a')],
  fuelplant: ['#2a4a5a', '#0a141a', drip('#b8e8ff')], servoline: ['#5a2a1a', '#1a0a06', wave('#ff8a3a')], thrusterworks: ['#3a4a4a', '#0e1414', jets('#b8e8ff')],
  avionics: ['#1a3a5a', '#060e1a', rings('#5ad8ff')], rocketyard: ['#3a2a1a', '#100a06', orbit('#5aa860')],
  arcfoundry: ['#4a2a5a', '#120a1a', burst('#ffe0a0')], reactor: ['#2a4a3a', '#0a140e', spin('#8affd0')], digester: ['#3a2a3a', '#100a10', wave('#c8a0c8')], heatcore: ['#6a1a1a', '#1e0606', pulse('#ff5a2a')],
  condenser: ['#2a2a4a', '#08081a', (g, t, on) => { // a sail spread to catch what flares throw off
    px(g, 3, 3, 9, 7, L); px(g, 4, 4, 7, 5, VIOLET); if (on) px(g, 4 + step(t, 5, 7), 4, 1, 1, STAR);
  }],
  booster: ['#2a2240', '#08060e', (g, t, on) => { // a clump of dark matter, felt by the light bending round it
    px(g, 2, 15, 5, 5, L); px(g, 3, 16, 3, 3, NIGHT); if (on) px(g, [2, 6, 6, 2][step(t, 5, 4)], [15, 15, 19, 19][step(t, 5, 4)], 1, 1, VIOLET);
  }],
  booster2: ['#221a3a', '#06040c', (g, t, on) => { // a halo of it, glinting where light bends
    px(g, 2, 15, 6, 6, L); px(g, 3, 16, 4, 4, NIGHT); px(g, 4, 17, 2, 2, L);
    if (on) { const f = step(t, 4, 4); px(g, 17 + f, 3, 1, 1, STAR); px(g, 21 - f, 6, 1, 1, VIOLET); }
  }],
  wastedepot: ['#2a2a3a', '#08080e', (g, t, on) => { // a sink pulling ejecta in
    px(g, 2, 15, 5, 5, L); px(g, 4, 17, 1, 1, NIGHT); if (on) px(g, [2, 6, 6, 2][step(t, 6, 4)], [15, 15, 19, 19][step(t, 6, 4)], 1, 1, EMBER);
  }],
  sanitation: ['#1a1a2a', '#040408', (g, t, on) => { // a black hole's bright ring
    px(g, 2, 15, 7, 7, EMBER); px(g, 3, 16, 5, 5, L); if (on) px(g, 2 + step(t, 4, 7), 15, 1, 1, STAR);
  }],
  center: ['#2a3a5a', '#0a0e1a', spin('#ffd23f')], bigsell: ['#3a3a6a', '#0e0e20', banner('#ffd23f', '#1e2458')], biglab: ['#1e2a4a', '#080c18', twinkle('#c8e8ff')],
  lab: ['#1e2a4a', '#080c18', spin('#c8e8ff')],
};

/* ---------- the special buildings ---------- */
const TRIM = ['#6a6a8a', '#a8a8c8', '#7affb8', '#ffd23f', '#ff9a3a', '#ffffff']; // a gravity well's orbit, worst to best
function buyer(g, c, time, on) { // a gravity well: rings closing in on a dark middle, the matter falling in
  const trim = TRIM[c.g || 0];
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.35)'); px(g, 23, 3, 1, 20, 'rgba(0,0,0,.35)');
  px(g, 2, 1, 20, 22, L); px(g, 1, 2, 22, 20, L);
  [NIGHT, '#1e2650', '#2a3468', '#1e2650', '#0e1230'].forEach((col, k) => px(g, 2 + k * 2, 2 + k * 2, 20 - k * 4, 20 - k * 4, col));
  const drop = on ? step(time, 10, 6) : 5;
  item(g, c.ore, 12, 6 + drop);
  px(g, 4, 3, 16, 1, trim);
  for (let k = 0; k < (c.g || 0); k++) { const x = [2, 19, 2, 19, 10][k], y = [18, 18, 13, 13, 19][k]; px(g, x, y, 3, 3, L); px(g, x + 1, y + 1, 1, 1, trim); }
}
function seller(g, c, time) { // a stellar wind: a star at the back, gusts streaming past, and the takings
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.35)');
  px(g, 2, 1, 20, 22, L); px(g, 1, 2, 22, 20, L); px(g, 2, 2, 20, 20, NIGHT);
  px(g, 3, 3, 4, 4, EMBER); px(g, 4, 3, 2, 1, STAR);
  const f = step(time, 6, 8);
  for (let k = 0; k < 3; k++) px(g, 3 + ((f + k * 3) % 8) * 2, 18 - k * 2, 3, 1, k % 2 ? '#c8d8ff' : '#ffe0a8');
  rows(g, COIN, palette(), 7, 7);
  if (Math.floor(time * 2) % 4 === 0) px(g, 9, 9, 1, 2, '#ffffff');
}
function lift(g, c, time) { // a jet: a beam of matter shot up (or arriving) through the middle, the region's number on its board
  const up = c.t === 'lift';
  body(g, up ? '#2a2a6a' : '#3a2a5a');
  px(g, 10, 4, 4, 16, L); px(g, 11, 4, 2, 16, '#3a4a9a');
  const f = step(time || 0, 6, 6);
  for (let k = 0; k < 3; k++) px(g, 11 + (k % 2), (up ? 17 - ((f + k * 2) % 12) : 6 + ((f + k * 2) % 12)), 1, 2, '#c8e8ff');
  liftLabel(g, c, STAR);
}
function split(g) { // a branch: streams crossing at a bright knot
  px(g, 3, 9, 18, 6, L); px(g, 9, 3, 6, 18, L);
  px(g, 4, 10, 16, 4, '#2a3468'); px(g, 10, 4, 4, 16, '#2a3468'); px(g, 4, 10, 16, 1, '#6a7ac8'); px(g, 10, 4, 1, 16, '#6a7ac8');
  px(g, 9, 9, 6, 6, L); px(g, 10, 10, 4, 4, '#c8d8ff'); px(g, 11, 11, 2, 2, STAR);
}
function sorter(g, c) { // a prism: a glass triangle splitting the light, showing what it sends ahead
  px(g, 3, 3, 18, 18, L); px(g, 4, 4, 16, 16, NIGHT);
  for (let y = 0; y < 8; y++) px(g, 12 - y, 5 + y, 1 + y * 2, 1, y ? '#bfe8ff' : '#ffffff');
  for (const [k, col] of ['#ff5a5a', '#ffd23f', '#5aff8a', '#5ab8ff'].entries()) px(g, 4, 14 + k, 16, 1, col);
  px(g, 7, 7, 10, 10, L); px(g, 8, 8, 8, 8, '#1e2650');
  if (c.mode === 'item') return item(g, c.item === F.WASTE ? 'slag' : c.item, 12, 12);
  rows(g, K.GEM, { o: L, c: TIERS[F.tierOf(c.min)].c, w: '#ffffff' }, 9, 9);
}
function scrubber(g, c, time, on) { // a magnetosphere: a planet in loops of field, the loops brightening while fed
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.35)');
  px(g, 2, 2, 20, 20, L); px(g, 3, 3, 18, 18, NIGHT);
  px(g, 9, 9, 6, 6, L); px(g, 10, 10, 4, 4, '#3a7ad8'); px(g, 10, 10, 2, 2, '#5aa860');
  const col = on ? ['#5ad8ff', '#a8f0ff'][step(time, 3, 2)] : '#2a4a6a';
  for (const [x, y, w, h] of [[5, 7, 4, 1], [15, 7, 4, 1], [5, 16, 4, 1], [15, 16, 4, 1], [4, 8, 1, 8], [19, 8, 1, 8]]) px(g, x, y, w, h, col);
  for (let k = 0; k < F.SCRUB.hold; k++) px(g, 3 + k * 3, 19 - (k % 2), 2, 2, k < (c.fx || 0) ? '#ff7ad8' : '#3a3a5a');
}
function generator(g, c, time, on) { // a protostar: a glowing ball in its dusty disk, flaring while it has gas
  body(g, '#2a1a3a');
  px(g, 4, 12, 16, 2, DUST); px(g, 5, 12, 14, 1, light(DUST, .3)); // the disk
  const glow = on ? ['#ff9a3a', '#ffb05a', '#ff7a2a'][step(time, 8, 3)] : '#6a3a2a';
  px(g, 9, 8, 6, 8, L); px(g, 10, 9, 4, 6, glow); px(g, 11, 10, 2, 2, on ? STAR : dark(glow, .3));
  if (on) { px(g, 11, 4, 2, 4, '#c8d8ff'); px(g, 11, 16, 2, 4, '#c8d8ff'); } // its jets
  for (let k = 0; k < F.BURNERS.generator.hold; k++) px(g, 18, 6 + k * 3, 3, 2, k < (c.fx || 0) ? '#8a7ac8' : '#3a3a5a');
}
function depot(g, c, time, on) { // a mass donor: a big star feeding a small one along a stream
  body(g, '#1e2a4a');
  px(g, 3, 6, 8, 8, L); px(g, 4, 7, 6, 6, '#ff7a5a'); px(g, 5, 7, 3, 2, '#ffb09a');
  px(g, 15, 9, 5, 5, L); px(g, 16, 10, 3, 3, '#a8c8ff'); px(g, 16, 10, 1, 1, STAR);
  if (on) { const f = step(time, 6, 5); for (let k = 0; k < 5; k++) px(g, 10 + k, 10 + (k > 2 ? 1 : 0), 1, 1, k === f ? STAR : '#ff9a7a'); }
  for (let k = 0; k < F.BURNERS.depot.hold; k++) px(g, 6 + k * 3, 18, 2, 1, k < (c.fx || 0) ? '#8ad8a0' : '#2a3a4a');
}
function solar(g, time) { // a pulsar: a spinning star sweeping its beams round
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.35)');
  px(g, 2, 2, 20, 20, L); px(g, 3, 3, 18, 18, NIGHT);
  const s = step(time, 6, 4), D = [[1, 0], [1, 1], [0, 1], [-1, 1]][s];
  for (let r = 2; r < 9; r++) { px(g, 12 + D[0] * r, 12 + D[1] * r, 1, 1, '#c8e8ff'); px(g, 12 - D[0] * r, 12 - D[1] * r, 1, 1, '#c8e8ff'); }
  px(g, 11, 11, 3, 3, '#a8d8ff'); px(g, 12, 12, 1, 1, STAR);
}
function partition(g) { // a dust lane: a dark, dusty band across the stars, where it can be cleared
  px(g, 0, 0, T, T, '#0a0c20');
  for (const [x, y] of [[3, 2], [17, 4], [9, 20], [21, 18], [5, 15]]) px(g, x, y, 1, 1, '#c8d0ff');
  px(g, 0, 8, T, 8, '#2a1e2e');
  for (let x = 0; x < T; x += 3) { px(g, x, 8 + (x % 2), 2, 1, '#4a3640'); px(g, x + 1, 14 - (x % 2), 2, 1, '#1a121e'); }
}
function crate(g) { // a stray asteroid
  px(g, 3, 22, 20, 1, 'rgba(0,0,0,.35)');
  px(g, 4, 6, 16, 15, L); px(g, 3, 8, 18, 11, L);
  px(g, 5, 7, 14, 13, '#7a6a62'); px(g, 4, 9, 16, 9, '#7a6a62'); px(g, 5, 7, 14, 2, '#9a8a80');
  for (const [x, y] of [[8, 11], [14, 9], [12, 15]]) { px(g, x, y, 3, 2, '#5a4c46'); px(g, x, y, 3, 1, '#4a3e38'); }
}
// Astronomers: a knitted hat in their rarity's colour with a bobble, glasses, and a jumper.
const PERSON = ['......oo......', '.....owwo.....', '...oohhhhoo...', '..ohhwhhhhho..', '..oHHHHHHHHo..', '..osssssssso..', '..ovvvsvvvso..', '..osssssssso..',
  '...ossmmsso...', '....oooooo....', '..oottttttoo..', '.ottTttttTtto.', '.ostTttttTtso.', '.ostTttttTtso.', '.oooTTTTTTooo.'];
const SHIRTS = ['#2a2a5a', '#5a3a6a', '#1e4a5a', '#8a3a3a', '#b8902a', '#3a5a3a'];

/* ---------- floors and walls ---------- */
const sky = (g, w, h, r, base, stars, n) => { px(g, 0, 0, w, h, base); for (let k = 0; k < w * h / n; k++) px(g, (r() * w) | 0, (r() * h) | 0, 1, 1, stars[(r() * stars.length) | 0]); };
const clouds = (g, w, h, r, col, n) => { for (let k = 0; k < w * h / n; k++) { const x = (r() * w) | 0, y = (r() * h) | 0; px(g, x, y, 6, 2, col); px(g, x + 2, y - 1, 3, 4, col); } };
const FLOORS = [
  (g, w, h, r) => { sky(g, w, h, r, '#1a1626', ['#2a2436', '#3a3248', '#c8c0e0'], 30); clouds(g, w, h, r, '#221c30', 90); }, // Bok globule: dark and dusty
  (g, w, h, r) => { sky(g, w, h, r, '#141a30', ['#222a48', '#c8d0ff'], 40); clouds(g, w, h, r, '#1c2440', 70); }, // Dark cloud
  (g, w, h, r) => { // Open cluster: bright blue stars scattered
    sky(g, w, h, r, '#121a3a', ['#1e2850', '#2a3460'], 12);
    for (let k = 0; k < w * h / 200; k++) { const x = (r() * w) | 0, y = (r() * h) | 0; px(g, x, y, 1, 1, '#d8e8ff'); px(g, x - 1, y, 3, 1, 'rgba(160,200,255,.5)'); }
  },
  (g, w, h, r) => { sky(g, w, h, r, '#2a1630', ['#3a2040', '#ffd8e8'], 40); clouds(g, w, h, r, '#3e2244', 50); }, // Stellar nursery: pink nebula
  (g, w, h, r) => { sky(g, w, h, r, '#141e44', ['#1e2a58', '#c8d8ff', '#ffe8c8'], 25); clouds(g, w, h, r, '#1a2650', 60); }, // Spiral arm
  (g, w, h, r) => sky(g, w, h, r, '#0e1024', ['#1a1c38', '#ffe0b0', '#ffd8a0'], 50), // Galactic halo: old, yellowish stars
  (g, w, h, r) => { sky(g, w, h, r, '#201640', ['#2e2254', '#e0d0ff'], 30); clouds(g, w, h, r, '#2a1e4e', 60); }, // Twin galaxies: violet
  (g, w, h, r) => { sky(g, w, h, r, '#122a30', ['#1a3840', '#c8fff0'], 40); clouds(g, w, h, r, '#163238', 80); }, // Habitable zone: teal
  (g, w, h, r) => sky(g, w, h, r, '#05060e', ['#0e1020', '#8890b0'], 120), // Cosmic void: nearly empty
];
function wall(g, X, Y, sides) { // a wall of dark dust, lit violet where starlight catches its edge
  px(g, X, Y, T, T, '#1e1626');
  for (let row = 0; row < T; row += 6) for (let bx = (row % 12 ? -3 : 0); bx < T; bx += 6) {
    const x = X + Math.max(0, bx), w = Math.min(5, T - Math.max(0, bx), 5 + bx);
    if (w > 0) { px(g, x, Y + row, w, 5, '#3a2e48'); px(g, x + 1, Y + row + 1, Math.max(0, w - 2), 3, '#2e2438'); px(g, x, Y + row, w, 1, '#4e4060'); }
  }
  for (const side of sides) lip(g, X, Y, side, [L, '#6a4a9a', VIOLET, L]);
}

/* ---------- page textures ---------- */
function textures() {
  return {
    brick: textureUrl(32, 16, (g, r) => { // the night sky
      px(g, 0, 0, 32, 16, '#0c1028');
      for (let k = 0; k < 10; k++) px(g, (r() * 32) | 0, (r() * 16) | 0, 1, 1, r() < .3 ? '#ffffff' : '#5a6aa8');
    }),
    wood: textureUrl(64, 32, (g, r) => { // a telescope's painted steel
      for (let y = 0; y < 32; y += 8) {
        const c = mix('#4a4a7a', r() < .5 ? '#000000' : '#ffffff', r() * .06);
        px(g, 0, y, 64, 8, c); px(g, 0, y, 64, 1, light(c, .16)); px(g, 0, y + 7, 64, 1, '#24244a');
        for (let k = 0; k < 4; k++) px(g, (r() * 60) | 0, y + 3, 2, 2, dark(c, .2)); // rivets
      }
    }),
    board: textureUrl(64, 32, (g, r) => { // a deep-sky blackboard
      for (let y = 0; y < 32; y += 8) {
        const c = mix('#141a3a', r() < .5 ? '#000000' : '#ffffff', r() * .06);
        px(g, 0, y, 64, 8, c); px(g, 0, y, 64, 1, light(c, .1)); px(g, 0, y + 7, 64, 1, '#080a1a');
      }
      for (let k = 0; k < 8; k++) px(g, (r() * 64) | 0, (r() * 32) | 0, 1, 1, '#8a9ad8');
    }),
    paper: textureUrl(32, 32, (g, r) => { // a star chart, faintly gridded
      px(g, 0, 0, 32, 32, '#f2f0f8');
      for (let k = 0; k < 32; k += 8) { px(g, k, 0, 1, 32, '#e4e2f0'); px(g, 0, k, 32, 1, '#e4e2f0'); }
      for (let k = 0; k < 6; k++) px(g, (r() * 31) | 0, (r() * 31) | 0, 1, 1, '#c8c4dc');
    }),
  };
}

const palette = () => ({ o: L, w: '#ffffff', k: '#1b1b22', y: '#ffd23f', s: '#cfd6de', b: '#3a7ad8', r: '#ef5a43', g: '#a8f4ff', n: NIGHT, e: EMBER, v: VIOLET });
/* ---------- fixers ---------- */
function fixer(g, c, time, on) { // a shepherd moon: parked on its ring while home; while out the ring glints where it passed
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.35)');
  px(g, 2, 2, 20, 20, L); px(g, 3, 3, 18, 18, NIGHT);
  for (let x = 4; x < 20; x++) px(g, x, 12 + Math.round(Math.sin((x - 4) / 15 * Math.PI) * -4), 1, 1, '#c8b89a'); // the ring's arc
  if (on) { const k = step(time, 4, 16); px(g, 4 + k, 12 + Math.round(Math.sin(k / 15 * Math.PI) * -4), 1, 1, '#ffffff'); }
  else { px(g, 10, 5, 5, 5, L); px(g, 11, 6, 3, 3, '#c0c0c8'); px(g, 11, 6, 1, 1, '#ffffff'); }
}
function rebooter(g, c, time, on) { // a density wave: a bright band through a gas cloud; while it is out the band sweeps across and relights a star
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.35)');
  px(g, 2, 2, 20, 20, L); px(g, 3, 3, 18, 18, '#1e1636');
  for (const [x, y] of [[5, 6], [14, 5], [8, 15], [17, 17], [11, 10]]) { px(g, x, y, 3, 2, '#3a2a5a'); px(g, x + 1, y - 1, 1, 1, '#3a2a5a'); } // the gas
  const s = on ? step(time, 4, 14) : 7;
  for (let y = 3; y < 21; y++) px(g, 3 + ((s + (y >> 1)) % 16), y, 2, 1, '#a87aff'); // the band, leaning
  const lit = on && step(time, 4, 2);
  px(g, 11, 11, 1, 1, lit ? STAR : '#6a5a8a');
  if (lit) { px(g, 10, 11, 3, 1, '#ffe0a8'); px(g, 11, 10, 1, 3, '#ffe0a8'); px(g, 11, 11, 1, 1, '#ffffff'); }
}
const TRIP = ['00100', '00100', '11111', '01110', '01110', '11011', '10001']; // a star gone out
const HELPER_INK = { y: '#ffd23f', s: '#e0a878', e: '#1b1210', b: '#5a7ad8', B: '#2a3a8a', k: '#2a2a4a', r: '#e8322a', m: '#8a8aa8', l: '#d8d8f0' };

A.addSkin('stardust', {
  cacheArt: ['#7664bd', ['.......g..', '....oo....', '..oolmoo..', '.olomdgoo.', 'ooolwgldoo', 'oolwowoloo', '.ogddoool.', '..oodooo..', '....oo....', '.g........']],
  line: L, gold: '#ffd27a', glow: '#c8e8ff', ink: { n: NIGHT, e: EMBER, v: VIOLET },
  belt: { surface: '#1e2658', chevron: '#a8c8ff', rail: '#4a5a9a', railHi: '#c8d8ff' },
  deck: ['#2a3266', '#10142e'],
  items: ITEMS, shapes: SHAPES,
  body, bigBody, hatch, looks: LOOKS, trim: TRIM,
  buyer, seller, lift, split, sorter, scrubber, generator, depot, solar, partition, crate, fixer, rebooter, trip: TRIP,
  helpers: { walker: K.walker, claw: K.claw, drone: K.drone, ink: HELPER_INK }, boom: ['#8a8aa8', '#2a2a4a'], // an astronomer, a telescope's arm, a probe
  person: { rows: PERSON, shirts: SHIRTS, mat: '#141a3a', visor: '#1b1b22' },
  coin: COIN, flask: SCOPE, spark: SPARK,
  floors: FLOORS, wall, textures, haze: [150, 60, 170],
  steam: { grate: '#24103a', puff: '#ffb0f0', pipe: '#5a2a7a', core: '#ff8ae0' }, // a flare and its filaments
});
})(typeof globalThis !== 'undefined' ? globalThis : this);
