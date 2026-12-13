/* Greenwood, the forestry skin: a tree nursery of raised beds, potting benches and cold frames, growing seed into
   saplings, crossing and grafting new trees, and planting woodland. Its benches are timber-sided raised beds with a
   mossy rim: nothing on the floor is drawn as a building of its own. It registers with art.js (addSkin) and draws
   with its helpers; see INDUSTRIAL in art.js. */
(function (root) {
'use strict';
const A = root.FFArt || require('./art.js');
const K = A.kit, { T, px, rows, light, dark, mix, step, corners, stack, item, textureUrl, liftLabel, lip, F, TIERS } = K;
const L = '#14200f', LEAF = '#5aa03a', MOSS = '#7ab84a', BARK = '#6a4a2e', TIMBER = '#8a7450', TIMBER_HI = '#b8a070', POT = '#c0683a', SOIL = '#3a2a1a';

/* ---------- goods: [shape, colour]; e is leaf green, n terracotta ---------- */
const SHAPES = {
  birchseed: ['..........', '.ooo..ooo.', 'ollloolllo', 'olllddlllo', 'ollmddmllo', '.olmddmlo.', '..oomdoo..', '....oo....', '..........', '..........'],
  planeseed: ['......o...', '.....o....', '.o.ooooo.o', '..olmlmlo.', 'oolmlmlmdo', '.olmlmlmdo', 'oommlmlddo', '..odmdmdo.', '.o.ooooo.o', '..........'],
  chips: ['..........', '..........', '....oo....', '..oolloo..', '.olmmoldo.', 'oolmoomdoo', 'olmdollmdo', 'omdolmdmdo', 'oooooooooo', '..........'],
  mould: ['..........', '......oo..', '.....oeeo.', '...oooeo..', '..olmmoo..', '.olmdmmdo.', 'olmmdmdmdo', 'omdmmdmmdo', 'oooooooooo', '..........'],
  balls: ['....oo....', '...o..o...', '..o....o..', '.oo....oo.', 'olmloolmlo', 'omlmoomlmo', 'olmdoolmdo', '.ooo..ooo.', '..........', '..........'],
  cone: ['....oo....', '...oeeo...', '..oommoo..', '.olmlmlmo.', '.omdmdmdo.', '.olmlmlmo.', '.omdmdmdo.', '..olmlmo..', '...omdo...', '....oo....'],
  spores: ['.w..w...w.', '...w..w...', '..oooooo..', '.olllmmmo.', 'olmmwmmwdo', 'oooooooooo', '...owwo...', '...owwo...', '..owwwwo..', '..oooooo..'],
  larchrose: ['..........', '...oooo...', '..olmlmo..', '.olmlmlmo.', '.omlmlmdo.', '.olmlmlmo.', '..omdmdo..', '...oooo...', '....oe....', '....oe....'],
  scions: ['...o..o...', '..olo.olo.', '..olo.olo.', '.ololoolo.', '.olololoo.', 'oyyyyyyyo.', '.olololo..', '.olololo..', '.odododo..', '.oooooooo.'],
  litter: ['..........', '..oo......', '.olmo..oo.', '.omdo.olmo', '..ooe.omdo', '.oo..e.oo.', 'olmo..e...', 'omdo.oooo.', '.ooe.olmdo', '.....oooo.'],
  prunings: ['..........', 'o........o', '.oe....eo.', '..o.e.o...', '...oooo...', '..oo..oo..', '.oo.e..oo.', 'oo......oo', 'o.........', '..........'],
  seedling: ['..........', '.oo....oo.', 'olmo..omlo', '.olmooomo.', '...oolo...', '....ol....', '...oolo...', '..okkkko..', '.okkkkkko.', '..oooooo..'],
  planeling: ['....oo....', 'o..olmo..o', 'oloolmoolo', '.olmmmmdo.', '..olmmdo..', '...oldo...', '....ol....', '..okkkko..', '.okkkkkko.', '..oooooo..'], // one broad lobed leaf, where the birch has two small ones
  casts: ['..........', '..oo......', '.olmo..oo.', 'olmmdoolmo', 'ommmdoomdo', 'oooooooooo', '..........', '.oooooo...', 'orrrrrro..', '.oooooo...'],
  pollen: ['....oo....', '...o..o...', '..oooooo..', '.owwwwwwo.', '.owmmmmwo.', '.owmyymwo.', '.owmyymwo.', '.owmmmmwo.', '.owwwwwwo.', '..oooooo..'],
  wingseed: ['..........', '......oo..', '.....olmo.', '....olllo.', '...olllo..', '..olllo...', '.oddo.....', '.oddo.....', '..oo......', '..........'],
  sapling: ['...oooo...', '..olmmlo..', '.olmmmmdo.', '..ommmdo..', '...oowo...', '....ow....', '....kw....', '...oowo...', '..okkkko..', '..oooooo..'],
  whip: ['.....oo...', '....olmo..', '....omo...', '..oo.o....', '.olmoo....', '..oo.o....', '.....o.oo.', '.....oolmo', '.....o.oo.', '...ooooo..'],
  tree: ['..oooooo..', '.olllmmmo.', 'olmmmmmmdo', 'ommmmmmmdo', '.odmmmddo.', '..oowwoo..', '....ow....', '....kw....', '....wk....', '...oooo...'],
  humus: ['..........', '..........', '..oooooo..', '.olllllmo.', 'olmmdmmmdo', 'omdmmmdmdo', 'ommmdmmmdo', 'oddddddddo', '.oooooooo.', '..........'],
  pineling: ['..m..m..m.', '...m.m.m..', '.m..mmm..m', '..mmmlmm..', '....ol....', '....ol....', '....ol....', '..okkkko..', '.okkkkkko.', '..oooooo..'],
  transplant: ['..oo..oo..', '.olmoolmo.', '..olmlmo..', '...oolo...', '....ol....', '...oolo...', '..okkkko..', '.oko.o.ko.', '.o..o.o.o.', '..........'],
  poles: ['..ooo.ooo.', '..owo.owo.', '..olo.olo.', '..omo.omo.', '..omo.omo.', '..omo.omo.', '..omo.omo.', '..odo.odo.', '..odo.odo.', '..ooo.ooo.'],
  nurse: ['.oooo.....', 'olmmmo....', 'ommmdo....', '.oowo.....', '..ow...o..', '..kw..ooo.', '..ow.o.o.o', '..ow...o..', '.okkkkkkko', '..oooooooo'],
  potted: ['...oooo...', '..olmmlo..', '.olmmmmdo.', '.ommmmmdo.', '..oodoo...', '....o.....', '.oooooooo.', '.onnnnnno.', '..onnnno..', '..oooooo..'],
  hybrid: ['..oooooo..', '.olmmlmmo.', 'olmmmmmmdo', 'ommlmmmmdo', '.oddmmddo.', '...oyso...', '...osyo...', '...oyso...', '..oooooo..', '..........'],
  mycor: ['....m.....', '..m.m.m...', '...mmm....', '....ol....', '....ol....', '.w..ol..w.', '..wkkkkw..', '.wkkwkkkw.', '..wkkkkw..', '.w..ww..w.'],
  street: ['..oooooo..', '.olmmmmlo.', 'olmmmmmmdo', '.odmmmmdo.', '...oyso...', '...osyo...', 'oooooooooo', 'osksskskso', 'oooooooooo', '..........'],
  coppice: ['.oo.oo.oo.', 'oeeoeeoeeo', '.oo.oo.oo.', '..o.o..o..', '..o.o.o...', '...ooo....', '..oowwoo..', '.ollllllo.', '.ommmmmdo.', '..oooooo..'],
  arboretum: ['..oooo....', '.olmmlo...', 'olmmmmdo..', '.oddmdo...', '...oo.....', '...ol.oooo', '...ol.owko', '...ol.oooo', '..oooo.o..', '.okkkkoo..'],
  belt: ['..........', '.oo.oo.oo.', 'olmolmolmo', 'ommommommo', 'odmodmodmo', '.oo.oo.oo.', '..o..o..o.', '..o..o..o.', 'oooooooooo', 'okkkkkkkko'],
  mixed: ['...o......', '..omo..oo.', '..omo.olmo', '.ommmoommo', '.ommmoodmo', 'ommmmmooo.', 'oooooo.oo.', '...o...o..', '...o...o..', 'oooooooooo'],
  urban: ['..oooo....', '.olmmlo.o.', 'olmmmmdooo', '.odmmdo.oy', '...oo...o.', '...ol...o.', '...ol...o.', '...ol...o.', 'oooooooooo', 'osssssssso'],
  clipboard: ['...oooo...', '.ooossooo.', '.omwwwwmo.', '.omkkkwmo.', '.omwwwwmo.', '.omkkkkmo.', '.omwwwwmo.', '.omkkwwmo.', '.ommmmmmo.', '.oooooooo.'],
  map: ['oooooooooo', 'owweewwwlo', 'oweeeewwlo', 'owweewbblo', 'owwwwwbblo', 'oeewwwwwlo', 'oeeewwkwlo', 'owewwkkwlo', 'owwwwwwwlo', 'oooooooooo'],
  larch: ['....oo....', '...olmo...', '...ommo...', '..olmmdo..', '..ommmdo..', '.olmmmmdo.', '.ommmmmdo.', 'oddddddddo', '....ok....', '...oooo...'],
  grafted: ['..oooooo..', '.olmmmmlo.', 'olmmmmmmdo', '.oddmmddo.', '...owwo...', '...owwo...', '...oyyo...', '...owwo...', '..okkkko..', '..oooooo..'],
  plantation: ['..........', '.o..o..o..', 'omoomoomo.', 'omoomoomo.', 'lmdlmdlmd.', 'ooooooooo.', '.o..o..o..', '.o..o..o..', 'oooooooooo', 'okkkkkkkko'],
  avenue: ['.oo....oo.', 'olmo..olmo', 'omdo..omdo', '.oo....oo.', '..o.ss.o..', '..o.ss.o..', '..o.ss.o..', '.ooossooo.', 'osssssssso', 'oooooooooo'],
  spawn: ['..oooooo..', '..osssso..', '..oooooo..', '.owwwwwwo.', '.owmwwmwo.', '.omwmwwmo.', '.owmwmwwo.', '.ommmmmmo.', '.owwwwwwo.', '..oooooo..'],
  deadwood: ['..........', '.ooo...oo.', 'orwro.oyyo', '..o....o..', '.oooooooo.', 'ollllllolo', 'ommmmmmoko', 'oddddddolo', '.oooooooo.', '..........'],
  parkland: ['.oooooooo.', 'olmmlmmlmo', 'ommmmmmmdo', 'oddmmmmddo', '.oooooooo.', '....oo....', '....ol....', '...oolo...', 'eeeeeeeeee', 'eeeeeeeeee'],
  oldgrowth: ['.oooooooo.', 'olmmlmmlmo', 'ommmlmmmdo', 'oddmmmmddo', '.oooooooo.', '...okko...', '...okko...', '..okkkko..', '.okkkkkko.', 'oooooooooo'],
};
const ITEMS = {
  iron_ore: ['birchseed', '#c8a878'], copper_ore: ['planeseed', '#a8884a'], coal: ['chips', '#c89a5a'], sand: ['mould', '#5a3a22'],
  gold_ore: ['balls', '#c8b04a'], bauxite: ['cone', '#9a6a3a'], lithium: ['spores', '#c8a070'], titanium_ore: ['larchrose', '#b85a4a'],
  rare_earth: ['scions', '#8a5a3a'], slag: ['litter', '#b8782a'], scrap: ['prunings', '#7a5a3a'],
  iron_ingot: ['seedling', '#7ac84a'], copper_ingot: ['planeling', '#4a9a5a'], glass: ['casts', '#6a4a32'], gold_ingot: ['pollen', '#f0d040'],
  aluminium: ['wingseed', '#b08a5a'], plate: ['sapling', '#8ad05a'], wire: ['whip', '#3a8a4a'], gear: ['tree', '#6ab83a'],
  lens: ['humus', '#4a3220'], foil: ['pineling', '#2a7a4a'], steel: ['transplant', '#9ad86a'], beam: ['poles', '#c8b498'],
  motor: ['nurse', '#7ac04a'], circuit: ['potted', '#4aa05a'], cell: ['mycor', '#2a6a3a'], chip: ['hybrid', '#5ab05a'],
  engine: ['coppice', '#8a6a42'], sensor: ['street', '#4a9a4a'], computer: ['arboretum', '#6aa84a'], drone: ['belt', '#3a8a3a'],
  robot: ['mixed', '#3a7a3a'], satellite: ['urban', '#5aa04a'], flux: ['flux', '#5a3a1e'], assay_report: ['paper', '#e8e4c8'],
  stress_report: ['clipboard', '#8a6a42'], dossier: ['map', '#d8d0a8'], titanium: ['larch', '#8ac05a'], magnet: ['grafted', '#7ab84a'],
  frame: ['plantation', '#4a8a3a'], servo: ['avenue', '#5a9a42'], fuel: ['spawn', '#c8a870'], thruster: ['deadwood', '#6a4a2a'],
  avionics: ['parkland', '#4a9a3a'], rocket: ['oldgrowth', '#2e6a2a'], catalyst: ['pellet', '#3a3a32'],
};
// A coin with an oak leaf at the plant stall, a pressed leaf in the plant press, and a coin for each sale.
const COIN = ['..oooooo..', '.oyyyyyyo.', 'oyywyyyyyo', 'oywyyeeyyo', 'oyyyeeeyyo', 'oyyyyeyyyo', 'oyyyeyyyyo', 'oyyyyyyyyo', '.oyyyyyyo.', '..oooooo..'];
const PRESS = ['oooooooooo', 'owwwwwwwwo', 'owwwweewwo', 'owwweeeewo', 'owweeeewwo', 'owwweewwwo', 'owwewwwwwo', 'oweswwwwwo', 'owwwwwwwwo', 'oooooooooo'];
const SPARK = ['..ooo..', '.oyyyo.', 'oyyeyyo', 'oyeeeyo', 'oyyeyyo', '.oyyyo.', '..ooo..'];

/* ---------- bodies: raised beds of timber sleepers under a mossy rim ---------- */
function body(g, c) {
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)'); px(g, 23, 3, 1, 20, 'rgba(0,0,0,.3)');
  px(g, 2, 1, 20, 22, L); px(g, 1, 2, 22, 20, L);
  px(g, 2, 2, 20, 20, c);
  for (const y of [7, 12, 17]) px(g, 2, y, 20, 1, dark(c, .25)); // the sleepers' joints
  px(g, 2, 2, 20, 2, MOSS); px(g, 2, 2, 20, 1, light(MOSS, .3)); px(g, 2, 4, 20, 1, dark(MOSS, .3)); // the mossy rim
  px(g, 2, 4, 1, 16, light(c, .2)); px(g, 21, 4, 1, 16, dark(c, .2));
  px(g, 2, 19, 20, 3, dark(c, .35));
  for (const x of [2, 20]) { px(g, x, 2, 2, 20, dark(c, .45)); px(g, x, 2, 1, 20, dark(c, .3)); } // corner posts
}
function bigBody(g, c, W, H) {
  px(g, 3, H - 1, W - 4, 1, 'rgba(0,0,0,.3)'); px(g, W - 1, 3, 1, H - 4, 'rgba(0,0,0,.3)');
  px(g, 2, 1, W - 4, H - 2, L); px(g, 1, 2, W - 2, H - 4, L);
  px(g, 2, 2, W - 4, H - 4, c);
  for (let y = 7; y < H - 5; y += 5) px(g, 2, y, W - 4, 1, dark(c, .25));
  px(g, 2, 2, W - 4, 2, MOSS); px(g, 2, 2, W - 4, 1, light(MOSS, .3)); px(g, 2, 4, W - 4, 1, dark(MOSS, .3));
  px(g, 2, 4, 1, H - 8, light(c, .2)); px(g, W - 3, 4, 1, H - 8, dark(c, .2));
  px(g, 2, H - 5, W - 4, 3, dark(c, .35));
  for (const x of [2, W - 4]) { px(g, x, 2, 2, H - 4, dark(c, .45)); px(g, x, 2, 1, H - 4, dark(c, .3)); }
}
// A patch of soil framed in the bed: the product shows in it.
function hatch(g, c) {
  px(g, 5, 5, 14, 13, L); px(g, 6, 6, 12, 11, c); px(g, 6, 6, 12, 1, dark(c, .3));
  for (const [x, y] of [[7, 15], [15, 8], [10, 16]]) px(g, x, y, 1, 1, light(c, .25)); // crumbs of soil
}

/* ---------- each bed's life: in its side columns or its corners ---------- */
const SIDES = [2, 19];
const sprouts = col => (g, t, on) => { // seedlings coming up in turn down each side
  for (const x of SIDES) for (let k = 0; k < 3; k++) {
    const y = 8 + k * 4, h = on ? (step(t, 2, 4) + k) % 4 : 2;
    px(g, x, y + 3, 3, 1, SOIL);
    if (h) { px(g, x + 1, y + 3 - h, 1, h, LEAF); px(g, x, y + 3 - h, 3, 1, col); }
  }
};
const watering = col => (g, t, on) => { // a watering can in the top corners, drops falling down the sides
  const f = on ? step(t, 6, 6) : 0;
  for (const x of SIDES) {
    px(g, x - 1, 5, 4, 3, L); px(g, x, 5, 2, 2, col); px(g, x + (x < 12 ? 3 : -2), 5, 2, 1, L); // the can and its rose
    if (on) for (let k = 0; k < 3; k++) px(g, x + 1, 9 + ((f + k * 2) % 6) * 2, 1, 1, '#8ac8ff');
    px(g, x - 1, 19, 5, 1, SOIL);
  }
};
const mist = col => (g, t, on) => { // mist nozzles on stalks, spraying
  for (const x of SIDES) { px(g, x + 1, 9, 1, 10, '#8a9a9a'); px(g, x, 8, 3, 2, L); px(g, x + 1, 8, 1, 1, col); }
  if (on) { const f = step(t, 8, 4); for (const x of SIDES) for (let k = 0; k < 4; k++) px(g, x - 1 + ((k + f) % 5), 5 + ((k * 3 + f) % 3), 1, 1, '#e0f4ff'); }
};
const leaves = col => (g, t, on) => { // leaves drifting down each side
  for (const x of SIDES) for (let k = 0; k < 2; k++) {
    const y = on ? 6 + ((step(t, 4, 12) + k * 6) % 12) : 9 + k * 6, sway = on && step(t + k, 2, 2);
    px(g, x + sway, y, 2, 1, col); px(g, x + 1 - sway, y + 1, 2, 1, dark(col, .3));
  }
};
const pots = col => (g, t, on) => { // pots down each side, their plants nodding
  const nod = on ? step(t, 3, 2) : 0;
  for (const x of SIDES) for (const y of [8, 14]) {
    px(g, x - 1, y + 2, 5, 4, L); px(g, x, y + 3, 3, 2, POT); px(g, x, y + 3, 3, 1, light(POT, .25));
    px(g, x + 1, y, 1, 2, LEAF); px(g, x + nod, y - 1, 2, 1, col);
  }
};
const worms = col => (g, t, on) => { // worms working through the soil of each side
  for (const x of SIDES) {
    px(g, x - 1, 6, 5, 14, SOIL);
    for (let k = 0; k < 2; k++) { const y = 8 + k * 6 + (on ? step(t + k, 3, 3) : 1); px(g, x, y, 1, 2, col); px(g, x + 1, y + 1, 1, 2, col); px(g, x + 2, y, 1, 1, col); }
  }
};
const steam = col => (g, t, on) => { // heaps on each side, steaming
  for (const x of SIDES) { px(g, x - 1, 15, 5, 4, L); px(g, x, 15, 3, 3, BARK); px(g, x, 15, 3, 1, light(BARK, .3)); }
  if (on) for (const x of SIDES) { const f = step(t + x / 7, 6, 4); px(g, x + (f % 2), 12 - f * 2, 1, 2, col); px(g, x + 2 - (f % 2), 10 - f, 1, 1, col); }
};
const sieves = col => (g, t, on) => { // sieves shaking, fines falling through
  const s = on ? [0, 1, 0, -1][step(t, 10, 4)] : 0;
  for (const x of SIDES) {
    px(g, x - 1 + s, 7, 5, 3, L); px(g, x + s, 8, 3, 1, TIMBER_HI);
    if (on) for (let k = 0; k < 3; k++) px(g, x + ((k + step(t, 9, 3)) % 3), 11 + k * 2 + step(t, 9, 2), 1, 1, col);
    px(g, x - 1, 17, 5, 2, L); px(g, x, 17, 3, 1, col);
  }
};
const shears = col => (g, t, on) => { // secateurs snipping at sprigs
  const open = on ? step(t, 5, 2) : 1;
  for (const x of SIDES) {
    px(g, x + 1, 13, 1, 6, LEAF); px(g, x, 12, 3, 1, LEAF);
    px(g, x - 1, 7 - open, 2, 1, col); px(g, x + 2, 7 - open, 2, 1, col); px(g, x, 8, 3, 1, col); px(g, x + 1, 9, 1, 2, '#c8323a');
  }
};
const labels = col => (g, t, on) => { // plant labels on sticks down each side, one swinging
  const k = on ? step(t, 2, 3) : -1;
  for (const x of SIDES) for (let j = 0; j < 3; j++) {
    const y = 6 + j * 5, w = k === j ? 1 : 0;
    px(g, x + 1, y + 2, 1, 3, TIMBER); px(g, x - 1 + w, y, 5, 3, L); px(g, x + w, y + 1, 3, 1, col);
  }
};
const fungi = col => (g, t, on) => { // mushrooms coming up in the corners
  const h = on ? step(t, 1.5, 3) : 1;
  corners((x, y, k) => {
    const up = (h + k) % 3;
    px(g, x + 1, y + 3 - up, 1, 1 + up, '#efe6d0'); px(g, x, y + 2 - up, 3, 1, col); px(g, x + 1, y + 1 - up, 1, 1, light(col, .3));
  });
};
const birds = col => (g, t, on) => { // birds hopping on the rim of each side
  const hop = on ? step(t, 4, 3) : 0;
  for (const [x, flip] of [[2, 0], [18, 1]]) {
    const y = 14 - (hop === 1 ? 2 : 0);
    px(g, x, y, 4, 3, L); px(g, x + 1, y + 1, 2, 1, col);
    const hx = flip ? x - 1 : x + 3; px(g, hx, y - 1, 2, 2, L); px(g, flip ? hx : hx + 1, y - 1, 1, 1, col); px(g, flip ? hx - 1 : hx + 2, y, 1, 1, '#ffb02e');
  }
  for (const x of SIDES) px(g, x, 6, 3, 3, dark(col, .4));
};
const bees = col => (g, t, on) => { // flowers on each side, and bees going between them
  for (const x of SIDES) for (const y of [8, 15]) { px(g, x + 1, y + 1, 1, 3, LEAF); px(g, x, y, 3, 1, col); px(g, x + 1, y - 1, 1, 1, col); px(g, x + 1, y, 1, 1, '#ffd23f'); }
  if (!on) return;
  [[3, 5], [20, 7], [4, 12], [19, 13], [2, 18], [21, 4]].forEach(([x, y], k) => { if ((step(t, 8, 6) + k) % 3) return; px(g, x, y, 1, 1, '#ffd23f'); px(g, x + 1, y, 1, 1, L); });
};
const sway = col => (g, t, on) => { // little trees in the corners, swaying
  const s = on ? step(t, 2, 2) : 0;
  corners((x, y, k) => {
    px(g, x + 1, y + 2, 1, 2, BARK); px(g, x + (k % 2 ? s : -s), y, 4, 2, L); px(g, x + 1 + (k % 2 ? s : -s), y, 2, 2, col);
  });
};
const cones = col => (g, t, on) => { // cones on each side, opening scale by scale
  const open = on ? step(t, 2, 3) : 0;
  for (const x of SIDES) for (const y of [7, 13]) {
    px(g, x - 1, y, 5, 5, L); px(g, x, y + 1, 3, 3, col);
    for (let k = 0; k < open; k++) { px(g, x - 1, y + 1 + k * 2, 1, 1, light(col, .4)); px(g, x + 3, y + 1 + k * 2, 1, 1, light(col, .4)); }
  }
  if (on && step(t, 5, 4) === 0) for (const x of SIDES) px(g, x + 1, 19, 1, 1, TIMBER_HI);
};
const spades = col => (g, t, on) => { // spades digging at each side
  const d = on ? [0, 1, 2, 1][step(t, 6, 4)] : 0;
  for (const x of SIDES) {
    px(g, x + 1, 5 + d, 1, 7, TIMBER); px(g, x, 5 + d, 3, 1, TIMBER_HI); px(g, x, 12 + d, 3, 3, col); px(g, x, 12 + d, 3, 1, light(col, .4));
    px(g, x - 1, 18, 5, 2, SOIL); if (on && d === 2) px(g, x + 3, 16, 1, 1, SOIL);
  }
};
const lamps = col => (g, t, on) => { // grow lamps over each side
  const f = step(t, 9, 3);
  for (const x of SIDES) {
    px(g, x + 1, 4, 1, 2, L); px(g, x - 1, 6, 5, 2, L); px(g, x, 7, 3, 1, on ? (f === x % 3 ? '#ffffff' : col) : dark(col, .5));
    if (on) for (let y = 9; y < 17; y += 3) px(g, x + 1, y, 1, 1, light(col, .3));
    px(g, x, 17, 3, 2, LEAF);
  }
};
const butterflies = col => (g, t, on) => { // butterflies about the corners
  const f = on ? step(t, 6, 2) : 1;
  corners((x, y, k) => {
    const dy = on ? (step(t, 2, 2) + k) % 2 : 0;
    px(g, x + 1, y + 1 + dy, 1, 2, L); px(g, x + (f ? 0 : 1), y + dy, f ? 1 : 0, 2, col); px(g, x + 2, y + dy, f ? 1 : 0, 2, col);
    if (!f) { px(g, x, y + 1 + dy, 1, 1, col); px(g, x + 2, y + 1 + dy, 1, 1, col); }
  });
};
const rakes = col => (g, t, on) => { // rakes drawing back and forth
  const s = on ? [0, 1, 2, 1][step(t, 7, 4)] : 0;
  for (const x of SIDES) {
    px(g, x + 1, 5 + s, 1, 9, TIMBER); px(g, x - 1, 14 + s, 5, 1, col); for (let k = 0; k < 3; k++) px(g, x + k * 2 - 1, 15 + s, 1, 1, col);
  }
};
const awning = (a, b) => g => { // a stall's awning in stripes
  for (let x = 2; x < 22; x++) for (let y = 2; y < 6; y++) px(g, x, y, 1, 1, (x >> 1) % 2 ? a : b);
  px(g, 2, 6, 20, 1, 'rgba(0,0,0,.18)');
};

const LOOKS = {
  smelter: ['#7a5e3a', '#2a1c10', sprouts('#8ad05a')], blast: ['#6a7a7a', '#1a2420', mist('#a8e0ff')], crucible: ['#8a6a42', '#2a1c10', sprouts('#4a9a5a')],
  kiln: ['#6a5034', '#1e140a', worms('#e88a8a')], refinery: ['#a08a4a', '#2a2410', bees('#f0d040')], electro: ['#8a5a3a', '#24140a', cones('#9a6a3a')],
  crusher: ['#7a6a42', '#22200c', leaves('#c88a3a')], recycler: ['#6a7a4a', '#1a2210', shears('#c8c8d0')], press: ['#8a7048', '#261c0c', spades('#c8c8d0')],
  drawer: ['#5a7a4a', '#141e0c', sprouts('#3a8a4a')], cutter: ['#7a8a4a', '#1e2410', sway('#6ab83a')], grinder: ['#6a5a3e', '#1e160c', sieves('#4a3220')],
  roller: ['#5a6a4a', '#121a0e', sprouts('#2a7a4a')], beammill: ['#8a6a4a', '#221a10', rakes('#c8c8d0')], converter: ['#7a5a3a', '#1e140a', leaves('#c89a5a')],
  winder: ['#6a8a4a', '#16220e', sway('#7ac04a')], etcher: ['#a06a42', '#2a1a0c', pots('#4aa05a')], chipfab: ['#8a8a5a', '#22220e', bees('#ffd86a')],
  cellplant: ['#5a6a5a', '#121a12', fungi('#e8e0c8')], bench: ['#6a6a62', '#1a1a16', lamps('#ffe08a')], motorshop: ['#7a6040', '#1e180c', spades('#9aa0a8')],
  compute: ['#6a7a5a', '#161e10', labels('#f4f0d8')], dronebay: ['#5a7a42', '#14200c', birds('#8a5a3a')], robotshop: ['#4a6a42', '#0e1a0c', butterflies('#f0a040')],
  satbay: ['#7a7a72', '#1c1c18', lamps('#c8f0ff')], fluxmill: ['#5a4a2e', '#16100a', steam('#e8e0d8')], washer: ['#4a7a3a', '#101e0a', watering('#5a8ac8')],
  assaylab: ['#8a8a6a', '#222016', labels('#ffd86a')], stresslab: ['#7a6a52', '#1e1810', labels('#e88a5a')], analytics: ['#5a6a52', '#121a10', lamps('#e0f0a0')],
  tifurnace: ['#6a7a3a', '#161e0a', sway('#8ac05a')], magnetizer: ['#8a7a5a', '#201c10', shears('#ffd23f')], welder: ['#4a6a3a', '#0e1a0a', rakes('#8a9098')],
  fuelplant: ['#7a6a5a', '#1e1a14', fungi('#c8a870')], servoline: ['#6a8a5a', '#16220e', pots('#ff8ab0')], thrusterworks: ['#5a4a32', '#161008', fungi('#e8503a')],
  avionics: ['#5a8a4a', '#12200c', butterflies('#8ab0ff')], rocketyard: ['#3e6a32', '#0c1808', birds('#c8a060')],
  arcfoundry: ['#6a7a52', '#161e10', pots('#8ad05a')], reactor: ['#7a9a8a', '#1a2622', mist('#e0f8ff')], digester: ['#5a4a32', '#16120a', leaves('#8a6a3a')], heatcore: ['#7a4a2a', '#22120a', steam('#ffb08a')],
  condenser: ['#5a6a5a', '#141a14', (g, t, on) => { // a tank on legs, dripping to the beds
    px(g, 3, 3, 8, 6, L); px(g, 4, 4, 6, 4, TIMBER); px(g, 4, 9, 1, 4, L); px(g, 9, 9, 1, 4, L); if (on) px(g, 7, 10 + step(t, 5, 3) * 2, 1, 1, MOSS);
  }],
  booster: ['#7a6a3a', '#1e1a0e', (g, t, on) => { // seed sacks, one spilling
    px(g, 2, 15, 5, 6, L); px(g, 3, 16, 3, 4, TIMBER_HI); if (on) px(g, 7 + step(t, 4, 3), 20, 1, 1, MOSS);
  }],
  booster2: ['#6a7a3a', '#1a1e0e', (g, t, on) => { // jars of seed on a shelf
    for (const x of [2, 6, 18]) { px(g, x, 15, 3, 5, L); px(g, x + 1, 16, 1, 3, on && step(t, 5, 3) === x % 3 ? LEAF : TIMBER); }
  }],
  wastedepot: ['#5a5a2e', '#16160a', (g, t, on) => { // a wire bin of leaves
    px(g, 2, 15, 6, 6, L); px(g, 3, 16, 4, 4, BARK); if (on) px(g, 3 + step(t, 4, 4), 16, 1, 1, MOSS);
  }],
  sanitation: ['#4a5a2a', '#12160a', (g, t, on) => { // a mulch bay with a rake
    px(g, 2, 16, 8, 4, L); px(g, 3, 17, 6, 2, SOIL); px(g, 18, 2, 1, 8, TIMBER); px(g, 17, 9 - (on ? step(t, 4, 2) : 0), 3, 1, TIMBER_HI);
  }],
  center: ['#6a5a3e', '#1e1a10', labels('#c8e0a0')], bigsell: ['#7a6a48', '#221c10', awning('#3a7a3a', '#f0f0d8')], biglab: ['#7a6a52', '#201a12', leaves('#8ad05a')],
  lab: ['#7a6a52', '#201a12', leaves('#c8a040')],
};

/* ---------- the special buildings ---------- */
const TRIM = ['#b8a880', '#d8d0a0', '#8ac45a', '#e8c23a', '#e86a4a', '#ffffff']; // a supply crate's order, worst to best
function buyer(g, c, time, on) { // a supply crate: green-painted slats with a stencil, the delivery tumbling in at its open top
  const trim = TRIM[c.g || 0], paint = '#3a6a3a';
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)'); px(g, 23, 3, 1, 20, 'rgba(0,0,0,.3)');
  px(g, 2, 1, 20, 22, L); px(g, 1, 2, 22, 20, L);
  for (let y = 2; y < 22; y += 4) { px(g, 2, y, 20, 4, paint); px(g, 2, y, 20, 1, light(paint, .25)); px(g, 2, y + 3, 20, 1, dark(paint, .3)); }
  for (const x of [2, 20]) { px(g, x, 2, 2, 20, TIMBER); px(g, x, 2, 1, 20, TIMBER_HI); }
  px(g, 5, 4, 14, 14, L); px(g, 6, 5, 12, 12, SOIL);
  const drop = on ? step(time, 10, 6) : 5;
  item(g, c.ore, 12, 6 + drop);
  px(g, 5, 4, 14, 2, L); px(g, 6, 4, 12, 1, trim);
  px(g, 8, 19, 8, 2, dark(paint, .4)); px(g, 9, 19, 2, 1, '#f0f0d8'); px(g, 13, 19, 2, 1, '#f0f0d8'); // the stencilled leaf
  for (let k = 0; k < (c.g || 0); k++) { const x = [2, 19, 2, 19, 10][k], y = [18, 18, 13, 13, 19][k]; px(g, x, y, 3, 3, L); px(g, x + 1, y + 1, 1, 1, trim); }
}
function seller(g, c, time) { // a plant stall: a striped awning over a tray of pots and the takings
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)');
  px(g, 2, 1, 20, 22, L); px(g, 1, 2, 22, 20, L); px(g, 2, 2, 20, 20, TIMBER_HI);
  for (let x = 2; x < 22; x++) for (let y = 2; y < 7; y++) px(g, x, y, 1, 1, (x >> 1) % 2 ? '#3a7a3a' : '#f0f0d8');
  px(g, 2, 7, 20, 1, 'rgba(0,0,0,.18)'); px(g, 2, 19, 20, 3, TIMBER); px(g, 2, 19, 20, 1, light(TIMBER, .3));
  rows(g, COIN, palette(), 7, 8);
  if (Math.floor(time * 2) % 4 === 0) px(g, 9, 10, 1, 2, '#ffffff');
}
function lift(g, c) { // a ropeway: a pylon with a cable and a hanging carrier, the site's number on its board
  const up = c.t === 'lift', base = up ? '#6a7a4a' : '#7a6a4a';
  body(g, base);
  px(g, 4, 6, 2, 13, TIMBER); px(g, 18, 6, 2, 13, TIMBER); px(g, 3, 6, 18, 1, '#9aa0a8'); // the posts and the cable
  px(g, 11, 7, 2, 3, '#4a4a52'); px(g, 9, 10, 6, 3, L); px(g, 10, 10, 4, 2, BARK);
  liftLabel(g, c, '#f0f8dc');
}
function split(g) { // a waymark: a post with a carved arrow on every face
  px(g, 10, 3, 4, 18, L); px(g, 11, 4, 2, 16, TIMBER);
  for (const [y, x, w] of [[5, 4, 16], [10, 6, 12], [15, 4, 16]]) { px(g, x, y, w, 4, L); px(g, x + 1, y + 1, w - 2, 2, TIMBER_HI); px(g, x + 2, y + 2, 2, 1, LEAF); }
  px(g, 8, 19, 8, 2, MOSS);
}
function sorter(g, c) { // a sorting tray: a slatted frame round a tray, showing what it sends ahead
  px(g, 3, 3, 18, 18, L); px(g, 4, 4, 16, 16, TIMBER_HI); px(g, 4, 4, 16, 1, light(TIMBER_HI, .3)); px(g, 4, 18, 16, 2, TIMBER);
  px(g, 7, 7, 10, 10, L); px(g, 8, 8, 8, 8, SOIL);
  if (c.mode === 'item') return item(g, c.item === F.WASTE ? 'slag' : c.item, 12, 12);
  rows(g, K.GEM, { o: L, c: TIERS[F.tierOf(c.min)].c, w: '#ffffff' }, 9, 9);
}
function scrubber(g, c, time, on) { // a beetle bank: a grassy mound, its beetles out hunting while it is fed
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)');
  px(g, 2, 8, 20, 14, L); px(g, 1, 10, 22, 10, L); px(g, 3, 9, 18, 12, '#6a4a2e'); px(g, 2, 11, 20, 8, '#6a4a2e');
  for (let x = 3; x < 21; x += 2) px(g, x, 7 + (x % 4 ? 0 : 1), 1, 3, x % 3 ? LEAF : MOSS); // the tussocks on top
  if (on) {
    const f = step(time, 4, 4);
    for (const [x, y, d] of [[5, 13, 0], [14, 15, 2]]) { const dx = (f + d) % 4; px(g, x + dx, y, 3, 2, L); px(g, x + dx + 1, y, 1, 1, '#3a8ac8'); }
  }
  for (let k = 0; k < F.SCRUB.hold; k++) px(g, 6 + k * 3, 18, 2, 2, k < (c.fx || 0) ? '#5a3a1e' : '#a89878');
}
function generator(g, c, time, on) { // a chip boiler: a green-enamelled boiler with its flue, and its hopper of chips
  body(g, '#3a5a3a');
  px(g, 5, 6, 12, 12, L); px(g, 6, 7, 10, 10, '#2e6a3e'); px(g, 6, 7, 10, 1, light('#2e6a3e', .3));
  stack(g, 5, '#5a5a62', on, step(time, 7, 3));
  px(g, 8, 12, 6, 4, L); px(g, 9, 13, 4, 2, on ? ['#ff8a2a', '#ffb02e', '#ff6a1a'][step(time, 8, 3)] : '#3a2a1a'); // the firebox window
  for (let k = 0; k < F.BURNERS.generator.hold; k++) px(g, 18, 6 + k * 3, 3, 2, k < (c.fx || 0) ? '#c89a5a' : '#6a7a6a');
}
function depot(g, c, time, on) { // a shelter screen: a woven hurdle with potted birch along it; one is out planted at a time
  body(g, '#5a6a4a');
  px(g, 3, 5, 18, 10, L);
  for (let y = 6; y < 14; y += 2) for (let x = 4; x < 20; x++) px(g, x, y, 1, 1, ((x + y) >> 1) % 2 ? TIMBER_HI : TIMBER); // the weave
  for (const x of [4, 11, 18]) px(g, x, 5, 1, 10, BARK);
  const out = on ? step(time, 1.5, 3) : -1;
  [6, 11, 16].forEach((x, k) => {
    px(g, x - 1, 16, 4, 3, POT);
    if (k !== out) { px(g, x, 12, 1, 4, '#f0f0e8'); px(g, x - 1, 10, 3, 2, LEAF); }
  });
  for (let k = 0; k < F.BURNERS.depot.hold; k++) px(g, 6 + k * 3, 20, 2, 1, k < (c.fx || 0) ? LEAF : '#3a3a2a');
}
function solar(g, time) { // a cold frame: a timber box under a sloping glass lid, catching the sun
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)');
  px(g, 2, 5, 20, 17, L); px(g, 3, 6, 18, 15, TIMBER); px(g, 3, 6, 18, 1, TIMBER_HI);
  px(g, 4, 7, 16, 9, '#9ac8d8'); px(g, 11, 7, 2, 9, TIMBER_HI); // the glass, in two lights
  const f = step(time, 3, 8); if (f < 4) { px(g, 5 + f * 2, 8, 1, 3, '#ffffff'); px(g, 13 + f, 9, 1, 2, '#ffffff'); }
  for (const x of [6, 9, 15, 18]) { px(g, x, 12, 1, 3, LEAF); px(g, x - 1, 12, 3, 1, MOSS); } // seedlings under the glass
  px(g, 3, 17, 18, 3, dark(TIMBER, .3));
}
function partition(g) { // a thicket of bramble and hazel, with a ride where it can be cleared
  px(g, 0, 0, T, T, '#1a2e12');
  for (let y = 0; y < T; y += 3) for (let x = (y % 6 ? 1 : 0); x < T; x += 3) px(g, x, y, 2, 2, (x * 7 + y) % 5 ? '#2e5a20' : '#3e7a2a');
  for (const [x, y] of [[4, 3], [15, 7], [9, 17], [20, 19]]) px(g, x, y, 1, 1, '#8a2a4a'); // brambles' berries
  for (let x = 0; x < T; x++) { px(g, x, 10, 1, 1, TIMBER); px(g, x, 13, 1, 1, TIMBER); }
}
function crate(g) { // a stack of logs
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)');
  for (const [x, y] of [[2, 14], [9, 14], [16, 14], [5, 8], [12, 8], [9, 2]]) {
    px(g, x, y, 7, 7, L); px(g, x + 1, y + 1, 5, 5, '#c8a070'); px(g, x + 2, y + 2, 3, 3, '#a8804a'); px(g, x + 3, y + 3, 1, 1, '#c8a070');
  }
}
// Crew: a beanie in their rarity's colour, and a work shirt.
const PERSON = ['..............', '....oooooo....', '...ohhhhhho...', '...ohwhhhho...', '...oHHHHHHo...', '...ossssssso..', '..osesssseso..', '..osssssssso..',
  '...ossmmsso...', '..oottttttoo..', '.ottTTTTTTtto.', '.ottTwTTwTtto.', '.ostTTTTTTtso.', '.ostTTTTTTtso.', '.oooTTTTTTooo.'];
const SHIRTS = ['#3a7a3a', '#8a5a2a', '#c8a040', '#4a6a8a', '#7a3a3a', '#6a6a5a'];

/* ---------- floors and walls ---------- */
const speckle = (g, w, h, r, base, flecks, n) => { px(g, 0, 0, w, h, base); for (let k = 0; k < w * h / n; k++) px(g, (r() * w) | 0, (r() * h) | 0, 1, 1 + (r() < .3), flecks[(r() * flecks.length) | 0]); };
const leafy = (g, w, h, r, cols, n) => { for (let k = 0; k < w * h / n; k++) { const x = (r() * w) | 0, y = (r() * h) | 0, c = cols[(r() * cols.length) | 0]; px(g, x, y, 2, 1, c); px(g, x + 1, y + 1, 1, 1, c); } };
const FLOORS = [
  (g, w, h, r) => { // Potting shed: concrete, spilt compost
    speckle(g, w, h, r, '#8a8a80', ['#80807a', '#94948a', '#7a7a72'], 5);
    for (let k = 0; k < w * h / 400; k++) { const x = (r() * w) | 0, y = (r() * h) | 0; px(g, x, y, 4, 2, '#4a3420'); px(g, x + 1, y + 2, 2, 1, '#4a3420'); }
  },
  (g, w, h, r) => { // Polytunnel: black weed membrane, its grid printed in green
    px(g, 0, 0, w, h, '#2a2c2a');
    for (let x = 0; x < w; x += 12) px(g, x, 0, 1, h, '#3a5a3a'); for (let y = 0; y < h; y += 12) px(g, 0, y, w, 1, '#3a5a3a');
    for (let k = 0; k < w * h / 60; k++) px(g, (r() * w) | 0, (r() * h) | 0, 1, 1, '#343634');
  },
  (g, w, h, r) => { // Nursery beds: raked soil in rows
    px(g, 0, 0, w, h, '#5a3e26');
    for (let y = 0; y < h; y += 6) { px(g, 0, y, w, 2, '#4a321e'); px(g, 0, y + 2, w, 1, '#6a4a2e'); }
    for (let k = 0; k < w * h / 30; k++) px(g, (r() * w) | 0, (r() * h) | 0, 1, 1, ['#6a4a30', '#4e3620'][(r() * 2) | 0]);
  },
  (g, w, h, r) => { // Seed orchard: mown grass in strips
    for (let x = 0; x < w; x += 2 * T) { px(g, x, 0, T, h, '#5a9a3a'); px(g, x + T, 0, T, h, '#66a842'); }
    for (let k = 0; k < w * h / 6; k++) px(g, (r() * w) | 0, (r() * h) | 0, 1, 1, ['#4e8a32', '#70b24a'][(r() * 2) | 0]);
  },
  (g, w, h, r) => { // Clearing: grass and fallen leaves
    speckle(g, w, h, r, '#5a9a3a', ['#4e8a32', '#66a842', '#54923a'], 6);
    leafy(g, w, h, r, ['#c8822a', '#a85a2a', '#e0a83a'], 120);
  },
  (g, w, h, r) => { // Hillside: moss over stone
    speckle(g, w, h, r, '#6a8a3a', ['#5a7a32', '#7a9a4a', '#62823a'], 5);
    for (let k = 0; k < w * h / 500; k++) { const x = (r() * w) | 0, y = (r() * h) | 0; px(g, x, y, 5, 3, '#8a8a80'); px(g, x + 1, y, 3, 1, '#a8a89a'); }
  },
  (g, w, h, r) => { // Twin glens: bracken
    speckle(g, w, h, r, '#4a7a2e', ['#3e6a26', '#5a8a36', '#6a9a3a'], 5);
    for (let k = 0; k < w * h / 150; k++) { const x = (r() * w) | 0, y = (r() * h) | 0; for (let s = 0; s < 4; s++) px(g, x + s, y + (s % 2), 1, 1, '#8aa84a'); }
  },
  (g, w, h, r) => { // Wildwood: deep leaf litter
    speckle(g, w, h, r, '#5a4028', ['#6a4a2e', '#4e3620', '#7a5a34'], 4);
    leafy(g, w, h, r, ['#a86a2a', '#8a5a22', '#c8902e', '#6a7a2a'], 40);
  },
  (g, w, h, r) => { // Secret glade: moss and bluebells
    speckle(g, w, h, r, '#4a8a3a', ['#3e7a32', '#56983e', '#62a446'], 5);
    for (let k = 0; k < w * h / 120; k++) { const x = (r() * w) | 0, y = (r() * h) | 0; px(g, x, y, 1, 2, '#3a6a2a'); px(g, x - 1, y, 1, 1, '#6a7ad8'); px(g, x + 1, y + 1, 1, 1, '#5a6ac8'); }
  },
];
function wall(g, X, Y, sides) { // a wall of stacked logs, moss where it meets the ground
  px(g, X, Y, T, T, '#3a2818');
  for (let row = 0; row < T; row += 6) for (let bx = (row % 12 ? -3 : 0); bx < T; bx += 6) {
    const x = X + Math.max(0, bx), w = Math.min(5, T - Math.max(0, bx), 5 + bx);
    if (w > 0) { px(g, x, Y + row, w, 5, '#b89060'); px(g, x + 1, Y + row + 1, Math.max(0, w - 2), 3, '#9a7448'); px(g, x, Y + row, w, 1, '#d0aa78'); }
  }
  for (const side of sides) lip(g, X, Y, side, [L, MOSS, LEAF, L]);
}

/* ---------- page textures ---------- */
function textures() {
  return {
    brick: textureUrl(32, 16, (g, r) => { // pine bark in plates
      px(g, 0, 0, 32, 16, '#3a2a1c');
      for (let y = 0; y < 16; y += 4) for (let x = (y % 8 ? -4 : 0); x < 32; x += 8) {
        const c = mix('#6a4a32', r() < .5 ? '#000000' : '#ffffff', r() * .12);
        px(g, x + 1, y + 1, 6, 2, c); px(g, x + 1, y + 1, 6, 1, light(c, .12));
      }
    }),
    wood: textureUrl(64, 32, (g, r) => { // weathered timber
      for (let y = 0; y < 32; y += 8) {
        const c = mix('#7a6a4a', r() < .5 ? '#000000' : '#ffffff', r() * .08), joint = (r() * 60) | 0;
        px(g, 0, y, 64, 8, c); px(g, 0, y, 64, 1, light(c, .16)); px(g, 0, y + 7, 64, 1, '#3e3420');
        for (let k = 0; k < 5; k++) px(g, (r() * 52) | 0, y + 2 + ((r() * 4) | 0), 3 + ((r() * 9) | 0), 1, dark(c, .14));
        px(g, joint, y, 1, 7, '#3e3420');
      }
    }),
    board: textureUrl(64, 32, (g, r) => { // forest-green boards
      for (let y = 0; y < 32; y += 8) {
        const c = mix('#1e3a22', r() < .5 ? '#000000' : '#ffffff', r() * .07);
        px(g, 0, y, 64, 8, c); px(g, 0, y, 64, 1, light(c, .12)); px(g, 0, y + 7, 64, 1, '#0e1a10');
      }
    }),
    paper: textureUrl(32, 32, (g, r) => { // kraft paper with faint fibres
      px(g, 0, 0, 32, 32, '#f4f2e2');
      for (let k = 0; k < 40; k++) px(g, (r() * 31) | 0, (r() * 31) | 0, 1 + ((r() * 3) | 0), 1, '#e8e4cc');
    }),
  };
}

const palette = () => ({ o: L, w: '#ffffff', k: '#1b1b22', y: '#ffd23f', s: '#cfd6de', b: '#4fb4ff', r: '#ef5a43', g: '#c8f080', e: LEAF, n: POT });
/* ---------- fixers ---------- */
function fixer(g, c, time, on) { // a ranger post: the ranger's hat hangs on its peg while they are home; while they are out the lamp blinks
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)');
  px(g, 5, 19, 14, 4, L); px(g, 6, 20, 12, 2, TIMBER); px(g, 6, 20, 12, 1, TIMBER_HI);
  px(g, 10, 2, 4, 18, L); px(g, 11, 2, 2, 18, TIMBER); px(g, 11, 2, 1, 18, TIMBER_HI);
  px(g, 13, 4, 8, 6, L); px(g, 14, 5, 6, 4, '#2e5a2e'); px(g, 15, 6, 4, 1, '#f0f0d8'); px(g, 15, 8, 3, 1, '#f0f0d8'); // the notice board
  px(g, 4, 3, 4, 4, L); px(g, 5, 4, 2, 2, on && step(time, 3, 2) ? '#ffd23f' : '#4a3a2a'); // the lamp
  px(g, 6, 12, 4, 1, L); // the peg
  if (!on) { px(g, 4, 8, 5, 4, L); px(g, 5, 9, 3, 2, '#6a5a3a'); px(g, 5, 10, 3, 1, LEAF); px(g, 2, 12, 9, 2, L); px(g, 3, 12, 7, 1, '#6a5a3a'); }
  for (let k = 0; k < 3; k++) px(g, 4 + k * 2, 16, 1, 3, TIMBER_HI);
}
function rebooter(g, c, time, on) { // a smudge pot: an orchard heater, its flame low while the ranger is home and roaring while they are out
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)');
  px(g, 5, 14, 14, 8, L); px(g, 6, 15, 12, 6, '#3a3a3a'); px(g, 6, 15, 12, 1, '#6a6a6a'); // the pot
  px(g, 9, 5, 6, 10, L); px(g, 10, 5, 4, 10, '#4a4a4a'); px(g, 10, 5, 1, 10, '#7a7a7a'); // the stack
  px(g, 8, 13, 8, 2, L);
  const f = step(time, 6, 2), h = on ? 4 : 2;
  px(g, 10, 5 - h, 4, h, on ? '#ff8a2a' : '#c0683a'); px(g, 11 + f, 5 - h - 1, 2, h, on ? '#ffd23f' : '#ff8a2a'); // the flame
  if (on) for (let k = 0; k < 2; k++) px(g, 7 + k * 9, 9 + step(time, 4, 2), 1, 1, '#ffd23f'); // heat shimmer
}
const TRIP = ['00100', '10101', '01110', '11111', '01110', '10101', '00100']; // a snowflake: a frost
const RANGER = ['...oooo...', '..onnnno..', '.onnnnnno.', 'oooooooooo', '..osesso..', '..osssso..', '.obbbbbbo.',
  'osbBbbBbso', '.obbbbbbo.', '.obbbbbbo.', '..oboobo..']; // a campaign hat and a green jacket
const HELPER_INK = { figure: RANGER, n: '#8a6a3a', y: '#d8b860', s: '#e0a878', e: '#1b1210', b: '#3a6a3a', B: '#2a4e2a', k: '#4a3a2a', r: '#c8323a', m: TIMBER, l: TIMBER_HI };

A.addSkin('forestry', {
  cacheArt: ['#729350', ['.oooooooo.', '.ommmmmoo.', '.olglgolo.', '.oooooooo.', '.ommmmmoo.', '.olglgolo.', '.oooooooo.', '.od....do.', '.oo....oo.', '..........']],
  line: L, gold: '#a8e05a', glow: '#c8f080', ink: { e: LEAF, n: POT },
  belt: { surface: '#6a4e32', chevron: '#d8c08a', rail: '#4a7a32', railHi: '#7aaa4a' },
  deck: ['#c8b080', '#6a5232'],
  items: ITEMS, shapes: SHAPES,
  body, bigBody, hatch, looks: LOOKS, trim: TRIM,
  buyer, seller, lift, split, sorter, scrubber, generator, depot, solar, partition, crate, fixer, rebooter, trip: TRIP,
  helpers: { walker: K.walker, claw: K.claw, drone: K.drone, ink: HELPER_INK }, boom: [TIMBER_HI, BARK], // a ranger, a timber crane's grab, a survey drone
  person: { rows: PERSON, shirts: SHIRTS, mat: '#2a3a22' },
  coin: COIN, flask: PRESS, spark: SPARK,
  floors: FLOORS, wall, textures, haze: [70, 90, 40],
  steam: { grate: '#6a6a62', puff: '#bfe6ff', pipe: '#2e7a3a', core: '#7ad07a' }, // a well and its hoses
});
})(typeof globalThis !== 'undefined' ? globalThis : this);
