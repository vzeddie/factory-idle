/* Arcane Works, the fantasy skin: an enchanted workshop of stone, oak and vellum, lit violet and teal, building sky
   galleons. It registers with art.js (addSkin) and draws with its helpers; see INDUSTRIAL in art.js for what a skin gives. */
(function (root) {
'use strict';
const A = root.FFArt || require('./art.js');
const K = A.kit, { T, px, rows, light, dark, mix, step, corners, wheel, item, random, textureUrl, liftLabel, lip, F, TIERS } = K;
const L = '#1a1220', GLOW = '#9ff0d0', OAK = '#7a5232', OAK_HI = '#a07448', IRON = '#4a4250';

/* ---------- goods: [shape, colour] ---------- */
const SHAPES = {
  stone: ['..........', '...oooo...', '..ollmmo..', '.olmmmmmo.', 'olmwmmmmdo', 'ommmmmlmdo', 'ommmmmmddo', '.ommmmmddo', '..oddddo..', '...oooo...'],
  ember: ['..........', '...oooo...', '..ommmmo..', '.ommrmmmo.', 'ommryrmmdo', 'ommmrmmmdo', 'omrmmmrmdo', '.omyrmrmdo', '..oddddo..', '...oooo...'],
  geode: ['...oooo...', '.ooddddoo.', '.odlwllddo', 'odlwmmmldo', 'odlmmmmldo', 'odlmmmmldo', 'odllmmlldo', '.oddllddo.', '.ooddddoo.', '...oooo...'],
  wisp: ['....gg....', '...gwwg...', '..gwwwwg..', '..gwmmwg..', '...gmmg...', '....mg....', '...g.m....', '....g.....', '..........', '..........'],
  bone: ['.oo.......', 'owlo......', 'olwlo.....', '.ooolo....', '...olwo...', '....owlo..', '.....olooo', '......olwo', '......owlo', '.......oo.'],
  shards: ['..........', '..o.....o.', '.olo...olo', '.olmo..omo', '.ommo.olmo', 'olmmdoommo', 'ommdo.omdo', '.odo..odo.', '..o....o..', '..........'],
  gem: ['..........', '..oooooo..', '.olwllmmo.', 'olwlllmmdo', 'oooooooooo', '.olmmmmdo.', '..olmmdo..', '...olmo...', '....oo....', '..........'],
  prism: ['....oo....', '...olmo...', '...olmo...', '..olwmmo..', '..olmmmo..', '.olwmmmdo.', '.olmmmmdo.', 'olmmmmmmdo', 'oooooooooo', '.ryyggbb..'],
  spar: ['..........', '..........', 'oooooooooo', 'olllslllso', 'ommmsmmmso', 'ommmsmmmso', 'oddddsddso', 'oooooooooo', '..........', '..........'],
  clockwork: ['...osso...', '....oo....', '.oooooooo.', '.olmmmmdo.', '.omkyykmo.', '.omyyyymo.', '.omkyykmo.', '.olmmmmdo.', '.oooooooo.', '..........'],
  runestone: ['..oooooo..', '.ollllmmo.', '.olgmmgmo.', '.olmgggmo.', '.olmmgmmo.', '.olmgmgmo.', '.olgmmmgdo', '.olmmmmddo', '.oddddddo.', '..oooooo..'],
  soulgem: ['....oo....', '...olmo...', '..olwlmo..', '.olwggmmo.', 'olwgwgmmdo', 'olmggmmmdo', '.olmmmmdo.', '..olmmdo..', '...omdo...', '....oo....'],
  sigil: ['...oooo...', '.oommmmoo.', '.omgmmgmo.', 'omgmggmgmo', 'ommgmmgmmo', 'ommgmmgmmo', 'omgmggmgmo', '.omgmmgmo.', '.oommmmoo.', '...oooo...'],
  spring: ['..oooooo..', '.ollllllo.', '..oooooo..', '.ommmmmmo.', '..oooooo..', '.olllllo..', '..oooooo..', '.ommmmmmo.', '..oooooo..', '..........'],
  eye: ['..........', '...oooo...', '.oowwwwoo.', 'owwwmmwwwo', 'owwmkkmwwo', 'owwmkkmwwo', 'owwwmmwwwo', '.oowwwwoo.', '...oooo...', '..........'],
  book: ['..........', '.ooooooo..', '.ommmmmmo.', '.omymmmmlo', '.ommgmmmlo', '.ommmmmmlo', '.omyyymmlo', '.ommmmmmlo', '.oooooooso', '..ooooooo.'],
  owl: ['..........', '.o......o.', '.oooooooo.', 'omwwmmwwmo', 'omwkmmkwmo', 'omwwyywwmo', '.ommllmmo.', '.omllllmo.', '..ommmmo..', '...o..o...'],
  golem: ['..oooooo..', '.ommmmmmo.', 'olmmmmmmdo', 'olggmmggdo', 'olmmmmmmdo', 'ommmkkmmdo', '.ommmmmdo.', 'oolmmmmdoo', 'olmmmmmmdo', 'oooooooooo'],
  orb: ['...oooo...', '..owwllo..', '.owlmmmlo.', '.olmmmmmo.', '.olmmmmdo.', '..ommmdo..', '...oooo...', '..oyyyyo..', '.oyyyyyyo.', '.oooooooo.'],
  jar: ['..oooooo..', '..osssso..', '...oooo...', '..owwwwo..', '.owmmmmlo.', '.owmmmmlo.', '.owmmmmlo.', '.olmmmmdo.', '..oooooo..', '..........'],
  scroll: ['..........', '.oooooooo.', 'oslllllldo', '.olkkkkmo.', '.olllllmo.', '.olkkklmo.', '.olllllmo.', 'oslllllldo', '.oooooooo.', '..........'],
  codex: ['.oooooooo.', '.ommmmmmlo', '.omyyyymlo', '.omyggymlo', '.omyggymlo', '.omyyyymlo', '.ommmmmmlo', '.ommmmmmlo', '.oooooooso', '..ooooooo.'],
  keel: ['..........', 'o........o', 'oo......oo', 'olo....olo', 'olmo..omdo', '.olmoomdo.', '..olmmdo..', '...olmdo..', '....oo....', '..........'],
  flame: ['....r.....', '...ryr....', '...ryyr...', '....oo....', '...owwo...', '..owmmmo..', '.owmmmmmo.', '.ommmmmdo.', '..ommddo..', '...oooo...'],
  sail: ['...o......', '...oo.....', '...owo....', '...owwo...', '...owwwo..', '...owwlwo.', '...owllwwo', '...ooooooo', '...o......', '..ooo.....'],
  astrolabe: ['...oooo...', '.ooyyyyoo.', '.oyommoyo.', 'oyomwmmoyo', 'oyommmwoyo', 'oyommmmoyo', '.oyommoyo.', '.ooyyyyoo.', '...oooo...', '....oo....'],
  galleon: ['....o.....', '...owo.o..', '..owwwowo.', '.owwwwowwo', '....o..o..', 'oooooooooo', 'olllllllmo', '.ommmmmmo.', '..odddddo.', '...gggg...'],
};
const ITEMS = {
  iron_ore: ['stone', '#8a7f8a'], copper_ore: ['stone', '#3fae7a'], coal: ['ember', '#3a2a2a'], sand: ['flux', '#d8d0f0'],
  gold_ore: ['stone', '#e0b84a'], bauxite: ['geode', '#c8a0e8'], lithium: ['wisp', '#c0fff0'], titanium_ore: ['stone', '#4a4a62'],
  rare_earth: ['bone', '#efe6cf'], slag: ['slag', '#8a8580'], scrap: ['shards', '#b0a8c8'],
  iron_ingot: ['ingot', '#a8b0b8'], copper_ingot: ['ingot', '#e08a4a'], glass: ['gem', '#a8e8ff'], gold_ingot: ['ingot', '#ffd84d'],
  aluminium: ['ingot', '#eef6ff'], plate: ['plate', '#b8c0c8'], wire: ['coil', '#e8944a'], gear: ['gear', '#c8a060'],
  lens: ['prism', '#bfe8ff'], foil: ['foil', '#f4e8b0'], steel: ['ingot', '#5a7ab0'], beam: ['spar', '#9a6a3a'], motor: ['clockwork', '#b08a50'],
  circuit: ['runestone', '#8a94b0'], cell: ['soulgem', '#b070ff'], chip: ['sigil', '#e0b84a'], engine: ['spring', '#c0a060'],
  sensor: ['eye', '#6aa8ff'], computer: ['book', '#7a3a8a'], drone: ['owl', '#b08850'], robot: ['golem', '#9a9088'],
  satellite: ['orb', '#c8a8ff'], flux: ['jar', '#f4f0e8'], assay_report: ['scroll', '#f4ecd2'], stress_report: ['book', '#a0603a'],
  dossier: ['codex', '#3a5a8a'], titanium: ['ingot', '#5e6a7e'], magnet: ['magnet', '#9a4a3a'], frame: ['keel', '#9a6a3a'],
  servo: ['servo', '#c08a3a'], fuel: ['flame', '#ff6a2a'], thruster: ['sail', '#f0e8d8'], avionics: ['astrolabe', '#d8b04a'],
  rocket: ['galleon', '#9a6a3a'],
};
// A purse of gold for the market, an open book for scriptoria, a star for each sale.
const POUCH = ['...oooo...', '....yy....', '..oooooo..', '.oyyyyyyo.', 'oyyywyyyyo', 'oyyyykyyyo', 'oyyykkkyyo', 'oyyyykyyyo', '.oyyyyyyo.', '..oooooo..'];
const OPENBOOK = ['..........', '.ooo..ooo.', 'owwwoowwwo', 'owkkwwkkwo', 'owwwwwwwwo', 'owkkwwkkwo', 'owwwwwwwwo', 'oooooooooo', '....gg....', '..........'];
const STAR = ['...o...', '..oyo..', 'ooyyyoo', '.oywyo.', 'ooyyyoo', '..oyo..', '...o...'];

/* ---------- bodies ---------- */
// A block of coursed stone under an oak lintel, iron studs at its corners.
function body(g, c) {
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)'); px(g, 23, 3, 1, 20, 'rgba(0,0,0,.3)');
  px(g, 2, 1, 20, 22, L); px(g, 1, 2, 22, 20, L);
  px(g, 2, 2, 20, 20, c);
  for (const y of [8, 13]) { px(g, 2, y, 20, 1, dark(c, .14)); px(g, (y * 3) % 7 + 4, y - 4, 1, 4, dark(c, .1)); px(g, (y * 5) % 9 + 12, y + 1, 1, 4, dark(c, .1)); }
  px(g, 2, 3, 1, 15, light(c, .2)); px(g, 21, 3, 1, 15, dark(c, .22));
  px(g, 2, 2, 20, 2, OAK); px(g, 2, 2, 20, 1, OAK_HI);
  px(g, 2, 18, 20, 1, dark(c, .15)); px(g, 2, 19, 20, 3, dark(c, .35));
  for (const [x, y] of [[3, 5], [20, 5], [3, 17], [20, 17]]) px(g, x, y, 1, 1, IRON);
}
function bigBody(g, c, W, H) {
  px(g, 3, H - 1, W - 4, 1, 'rgba(0,0,0,.3)'); px(g, W - 1, 3, 1, H - 4, 'rgba(0,0,0,.3)');
  px(g, 2, 1, W - 4, H - 2, L); px(g, 1, 2, W - 2, H - 4, L);
  px(g, 2, 2, W - 4, H - 4, c);
  for (let y = 8; y < H - 6; y += 5) px(g, 2, y, W - 4, 1, dark(c, .14));
  px(g, 2, 3, 1, H - 9, light(c, .2)); px(g, W - 3, 3, 1, H - 9, dark(c, .22));
  px(g, 2, 2, W - 4, 2, OAK); px(g, 2, 2, W - 4, 1, OAK_HI);
  px(g, 2, H - 6, W - 4, 1, dark(c, .15)); px(g, 2, H - 5, W - 4, 3, dark(c, .35));
}
// An arched window: the product shows through it.
function hatch(g, c) {
  px(g, 8, 3, 8, 1, L); px(g, 6, 4, 12, 1, L); px(g, 5, 5, 14, 13, L);
  px(g, 8, 4, 8, 1, c); px(g, 6, 5, 12, 12, c); px(g, 6, 5, 12, 1, dark(c, .3));
  px(g, 5, 17, 14, 1, OAK);
}

/* ---------- machinery: each machine's moving parts, in the side columns or the corners ---------- */
const flame = (g, x, y, f, col) => { // a small flame, three frames
  px(g, x, y + 2, 3, 2, col); px(g, x + (f % 2), y + 1 - (f === 1), 2, 2, light(col, .45)); if (f !== 2) px(g, x + 1, y + (f === 0 ? 0 : -1), 1, 1, '#fff6d8');
};
const flames = col => (g, t, on) => { // braziers burning in the lower corners
  for (const x of [2, 19]) { px(g, x - 1, 19, 5, 2, L); px(g, x, 19, 3, 1, IRON); }
  const f = step(t, 8, 3);
  for (const x of [2, 19]) on ? flame(g, x, 14, (f + x) % 3, col) : px(g, x + 1, 18, 1, 1, dark(col, .3));
  if (on) for (const x of [3, 20]) px(g, x, 12 - step(t + x / 9, 6, 6), 1, 1, light(col, .5));
};
const smoke = col => (g, t, on) => { // stone chimneys breathing coloured smoke
  const f = step(t, 7, 3);
  for (const x of [1, 18]) { px(g, x, 0, 5, 7, L); px(g, x + 1, 1, 3, 5, '#6a6070'); px(g, x + 1, 1, 3, 1, '#8a8090'); if (on) px(g, x + 1 + (f === 1), f === 2 ? 0 : 1, 2, 2, col); }
  if (on) for (const x of [2, 19]) { px(g, x, 17, 3, 3, L); px(g, x + 1, 18, 1, 1, col); }
};
const bubbles = col => (g, t, on) => { // glass vessels, bubbling
  for (const x of [2, 19]) { px(g, x - 1, 4, 4, 17, L); px(g, x, 5, 2, 15, '#2a2232'); px(g, x, 10, 2, 10, col); px(g, x, 10, 1, 10, light(col, .35)); }
  if (on) for (const x of [2, 19]) { const f = step(t + x / 9, 7, 6); px(g, x + (f % 2), 18 - f * 2, 1, 1, '#ffffff'); }
};
const runes = col => (g, t, on) => { // glyphs down each side, lighting one by one
  const GLYPHS = [[[0, 0], [1, 1], [2, 0], [1, 2]], [[0, 0], [0, 2], [1, 1], [2, 2]], [[1, 0], [0, 1], [2, 1], [1, 2]], [[0, 0], [2, 0], [1, 1], [1, 2]]];
  const lit = on ? step(t, 5, 8) : -1;
  for (const [x, y, k] of [[2, 4, 0], [2, 9, 1], [2, 14, 2], [19, 4, 3], [19, 9, 4], [19, 14, 5]])
    for (const [a, b] of GLYPHS[k % 4]) px(g, x + a, y + b, 1, 1, k === lit || k === lit - 2 ? col : dark(col, .55));
};
const cogs = col => (g, t, on) => { // brass cogs turning in the corners
  const at = on ? step(t, 10, 4) : 0;
  corners((x, y, k) => wheel(g, x, y, (at + (k % 2 ? 3 - k : k)) % 4, col, '#fff4d8'));
  for (const x of [2, 20]) for (let y = 8; y < 16; y += 3) px(g, x, y, 2, 2, dark(col, .4));
};
const candles = col => (g, t, on) => { // candles in the corners, guttering
  const f = step(t, 9, 3);
  corners((x, y, k) => {
    if (k < 2) return;
    px(g, x + 1, y, 2, 4, '#f4ecd8'); px(g, x + 1, y + 3, 2, 1, '#c8b89a');
    if (on) { px(g, x + 1 + ((f + k) % 2), y - 2, 1, 2, col); px(g, x + 1 + ((f + k) % 2), y - 2, 1, 1, '#ffffff'); }
  });
  for (const x of [2, 19]) { px(g, x, 5, 3, 6, OAK); px(g, x, 5, 3, 1, OAK_HI); px(g, x + 1, 6, 1, 1, on ? col : dark(col, .5)); }
};
const sparkle = col => (g, t, on) => { // motes of magic drifting round the window
  const SPOTS = [[3, 3], [20, 4], [3, 12], [20, 15], [10, 1], [14, 20], [2, 19], [21, 9]];
  SPOTS.forEach(([x, y], k) => {
    const lit = on && (step(t, 6, 8) + k * 3) % 8 < 3;
    px(g, x, y, 1, 1, lit ? '#ffffff' : dark(col, .5));
    if (lit) { px(g, x - 1, y, 1, 1, col); px(g, x + 1, y, 1, 1, col); px(g, x, y - 1, 1, 1, col); px(g, x, y + 1, 1, 1, col); }
  });
};
const crystals = col => (g, t, on) => { // crystal clusters glinting in the corners
  const glint = on ? step(t, 4, 4) : -1;
  corners((x, y, k) => {
    px(g, x + 1, y, 1, 4, L); px(g, x, y + 1, 3, 3, L); px(g, x + 1, y + 1, 1, 3, col); px(g, x + 2, y + 2, 1, 2, dark(col, .25));
    px(g, x + 1, y + 1, 1, 1, k === glint ? '#ffffff' : light(col, .3));
  });
};
const hammer = col => (g, t, on) => { // hammers rising and falling on anvils
  const s = on ? [0, 2, 3, 1][step(t, 8, 4)] : 3;
  for (const x of [2, 19]) {
    px(g, x, 17, 3, 2, IRON); px(g, x - 1, 19, 5, 1, L);
    px(g, x + 1, 5 + s, 1, 7, OAK); px(g, x, 11 + s, 3, 2, col); px(g, x, 13 + s, 3, 1, L);
    if (on && s === 3) px(g, x + 3, 16, 1, 1, '#ffd23f');
  }
};
const books = col => (g, t, on) => { // shelves of books, a page fluttering
  for (const x of [2, 19]) for (let k = 0; k < 3; k++) {
    const y = 4 + k * 5;
    px(g, x, y + 4, 3, 1, OAK);
    for (let b = 0; b < 3; b++) px(g, x + b, y, 1, 4, ['#7a3a4a', '#3a5a7a', '#5a7a3a', '#7a6a2a'][(b + k + x) % 4]);
  }
  if (on) { const f = step(t, 6, 6); px(g, f < 3 ? 3 : 20, 5 + (f % 3) * 5, 1, 1, col); }
};
const moons = col => (g, t, on) => { // orbs waxing and waning in the corners
  const phase = on ? step(t, 3, 4) : 0;
  corners((x, y, k) => {
    px(g, x, y, 4, 4, L); px(g, x + 1, y + 1, 2, 2, '#1a1430');
    const p = (phase + k) % 4;
    if (p > 0) px(g, x + 1, y + 1, p > 1 ? 2 : 1, 2, col);
    if (p === 3) px(g, x + 1, y + 1, 1, 1, '#ffffff');
  });
};
const wind = col => (g, t, on) => { // gusts curling up each side
  const f = on ? step(t, 10, 6) : 0;
  for (const x of [2, 19]) for (let k = 0; k < 3; k++) {
    const y = 18 - ((f + k * 2) % 6) * 2;
    px(g, x, y, 2, 1, on ? col : dark(col, .5)); px(g, x + 2, y - 1, 1, 1, on ? light(col, .4) : dark(col, .5));
  }
};
const awning = (a, b) => g => { // a market awning, stripe by stripe
  for (let x = 2; x < 22; x++) { px(g, x, 2, 1, 4, ((x - 2) >> 2) % 2 ? b : a); }
  px(g, 2, 6, 20, 1, 'rgba(0,0,0,.18)');
};

const LOOKS = {
  smelter: ['#7a6a62', '#2a1410', flames('#ff7a1a')], blast: ['#5e5466', '#3a1008', flames('#fff0b0')], crucible: ['#9a6a4a', '#3a1a10', bubbles('#ffb02e')],
  kiln: ['#b89a7a', '#3a2a1a', crystals('#a8e8ff')], refinery: ['#a89040', '#3a3010', bubbles('#ffe066')], electro: ['#4a5a90', '#141c40', sparkle('#e8f0ff')],
  crusher: ['#7a7468', '#2a2620', hammer('#c8c0b0')], recycler: ['#4a7a50', '#163018', sparkle('#8dff96')], press: ['#5a6a80', '#1a2230', hammer('#ffd23f')],
  drawer: ['#9a6a3a', '#2a1a0c', cogs('#e8944a')], cutter: ['#8a8a7a', '#2a2a22', cogs('#d0b070')], grinder: ['#3a8a88', '#0c3030', crystals('#bfe8ff')],
  roller: ['#a89a7a', '#2e2818', hammer('#f4e8b0')], beammill: ['#6a5038', '#22160c', cogs('#b08050')], converter: ['#7a4a8a', '#26142e', bubbles('#d9b2ff')],
  winder: ['#4a7a6a', '#10302a', cogs('#c0a060')], etcher: ['#5a6a5a', '#1a221a', runes('#9ff0d0')], chipfab: ['#b8a888', '#2a2418', runes('#ffd23f')],
  cellplant: ['#5a3a8a', '#1a0e30', crystals('#b070ff')], bench: ['#3a4a7a', '#0e1428', candles('#6aa8ff')], motorshop: ['#8a4a3a', '#2e1410', cogs('#ffb050')],
  compute: ['#4a2a5a', '#160a1e', books('#d0a0ff')], dronebay: ['#8a7040', '#2a200c', sparkle('#fff0c0')], robotshop: ['#7a7470', '#22201e', runes('#ff8a5a')],
  satbay: ['#5a3a7a', '#1a0a26', moons('#ffd1f0')], fluxmill: ['#8a7a5a', '#2a2418', bubbles('#f4f0e8')], washer: ['#4a7a9a', '#102a3a', bubbles('#9ff0ff')],
  assaylab: ['#a8987a', '#2e281c', candles('#ffd23f')], stresslab: ['#6a5a6a', '#1e161e', books('#ffd0a0')], analytics: ['#3a2e5a', '#0e0a1e', books('#9ff0d0')],
  tifurnace: ['#4a4a5a', '#200e0c', flames('#9ff0ff')], magnetizer: ['#8a3a3a', '#260a0a', moons('#ff9a8a')], welder: ['#5a4a3a', '#1a1208', hammer('#ff9a3d')],
  fuelplant: ['#8a3a20', '#280a04', smoke('#ff6a2a')], servoline: ['#a07a30', '#302206', cogs('#ffe9c0')], thrusterworks: ['#6a7a8a', '#1a2028', wind('#f0e8d8')],
  avionics: ['#2a3a5a', '#0a1020', moons('#5ce0a0')], rocketyard: ['#4a5a6a', '#10161e', wind('#ffd23f')],
  center: ['#5a3a7a', '#1a1030', candles('#ffd23f')], bigsell: ['#8a5a8a', '#2a102a', awning('#7a3aa0', '#f4ecd8')], biglab: ['#4a5a7a', '#141c30', books('#9ff0d0')],
  lab: ['#4a5a7a', '#141c30', candles('#ffe08a')],
};

/* ---------- the special buildings ---------- */
const TRIM = ['#b8a888', '#9ff0d0', '#8dff96', '#ffd23f', '#d0a0ff', '#ffffff']; // a trader's pact, worst to best
function buyer(g, c, time, on) { // a trader's cart: goods tumbling in under a canvas cover, wheels turning
  const trim = TRIM[c.g || 0];
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)');
  px(g, 2, 3, 20, 16, L); px(g, 3, 4, 18, 14, OAK); px(g, 3, 4, 18, 1, OAK_HI);
  for (const x of [7, 12, 17]) px(g, x, 5, 1, 12, '#5a3a22');
  px(g, 1, 1, 22, 4, L); px(g, 2, 2, 20, 2, '#e8dcc0'); for (let x = 2; x < 22; x += 4) px(g, x, 2, 2, 2, trim); // the cover
  px(g, 5, 5, 14, 11, '#2a1a10');
  const drop = on ? step(time, 10, 6) : 5;
  item(g, c.ore, 12, 6 + drop);
  const at = on ? step(time, 8, 4) : 0;
  for (const x of [3, 17]) { px(g, x, 17, 5, 5, L); px(g, x + 1, 18, 3, 3, '#8a6a42'); px(g, x + 2, 19, 1, 1, IRON); const [a, b] = [[2, 0], [4, 2], [2, 4], [0, 2]][at]; px(g, x + a, 17 + b, 1, 1, '#c8a878'); }
  for (let k = 0; k < (c.g || 0); k++) { const x = [9, 14, 9, 14, 11][k], y = [19, 19, 21, 21, 20][k]; px(g, x, y, 2, 2, L); px(g, x, y, 1, 1, trim); }
}
function seller(g, c, time) { // a market stall: a striped awning over a purse of gold
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)');
  px(g, 2, 1, 20, 22, L); px(g, 1, 2, 22, 20, L); px(g, 2, 2, 20, 20, '#6a4a7a');
  for (let x = 2; x < 22; x++) {
    const col = ((x - 2) >> 2) % 2 ? '#f4ecd8' : '#7a3aa0';
    px(g, x, 2, 1, 4, col); if ((x - 2) % 4 === 1 || (x - 2) % 4 === 2) px(g, x, 6, 1, 1, col);
  }
  px(g, 2, 7, 20, 1, 'rgba(0,0,0,.18)'); px(g, 2, 19, 20, 3, OAK); px(g, 2, 19, 20, 1, OAK_HI);
  rows(g, POUCH, palette(), 7, 8);
  if (Math.floor(time * 2) % 4 === 0) px(g, 10, 12, 1, 2, '#ffffff');
}
function lift(g, c, time) { // a portal: a ring of light swirling, the room number in it
  const up = c.t === 'lift', base = up ? '#3a2a5a' : '#2a5a4a', ring = up ? '#c9a2ff' : GLOW;
  body(g, base);
  const at = step(time || 0, 8, 8), P = [[12, 4], [17, 6], [19, 11], [17, 16], [12, 18], [7, 16], [5, 11], [7, 6]];
  P.forEach(([x, y], k) => px(g, x - 1, y - 1, 2, 2, k === at || k === (at + 4) % 8 ? '#ffffff' : dark(ring, .3)));
  liftLabel(g, c, light(ring, .4));
}
function split(g) { // a fork: a round stone with a rune at its heart
  px(g, 6, 4, 12, 16, L); px(g, 4, 6, 16, 12, L); px(g, 5, 5, 14, 14, L);
  px(g, 6, 5, 12, 14, '#7a7088'); px(g, 5, 6, 14, 12, '#7a7088'); px(g, 6, 5, 12, 1, '#a8a0b8'); px(g, 5, 16, 14, 2, '#5a5268');
  px(g, 10, 9, 4, 6, L); px(g, 9, 10, 6, 4, L); px(g, 11, 10, 2, 4, GLOW); px(g, 10, 11, 4, 2, GLOW);
}
function sorter(g, c) { // a sieve: a wooden frame round a mesh, showing what it lets through ahead
  px(g, 3, 3, 18, 18, L); px(g, 4, 4, 16, 16, OAK); px(g, 4, 4, 16, 1, OAK_HI); px(g, 4, 18, 16, 2, '#5a3a22');
  px(g, 7, 7, 10, 10, L); px(g, 8, 8, 8, 8, '#2a2232');
  for (let k = 8; k < 16; k += 2) { px(g, k, 8, 1, 8, '#3a3242'); px(g, 8, k, 8, 1, '#3a3242'); }
  if (c.mode === 'item') return item(g, c.item === F.WASTE ? 'slag' : c.item, 12, 12);
  rows(g, K.GEM, { o: L, c: TIERS[F.tierOf(c.min)].c, w: '#ffffff' }, 9, 9);
}
function scrubber(g, c, time, on) { // a wardstone: a standing stone whose rune pulses while it burns salt
  body(g, '#5a6a6a');
  px(g, 8, 4, 8, 13, L); px(g, 9, 4, 6, 12, '#8a9a9a'); px(g, 9, 4, 6, 1, '#b8c8c8');
  const lit = on ? step(time, 5, 4) : -1, col = lit >= 0 ? (lit % 2 ? GLOW : '#ffffff') : '#4a5a5a';
  for (const [a, b] of [[11, 6], [12, 7], [11, 8], [12, 9], [11, 10], [10, 11], [13, 11], [11, 12], [12, 13]]) px(g, a, b, 1, 1, col);
  for (let k = 0; k < F.SCRUB.hold; k++) px(g, 6 + k * 3, 18, 2, 2, k < (c.fx || 0) ? '#f4f0e8' : '#3a4a4a');
  if (on) px(g, 10 + step(time, 5, 3), 1, 3, 1, 'rgba(190,255,230,.85)');
}
function generator(g, c, time, on) { // an ember well: a ring of stones round a fire that gives off mana
  body(g, '#5a4e58');
  px(g, 5, 6, 12, 10, L); px(g, 6, 7, 10, 8, '#2a1a1a');
  for (let x = 5; x < 17; x += 3) px(g, x, 6, 2, 1, '#8a7e88');
  if (on) { const f = step(time, 9, 3); flame(g, 7, 9, f, '#ff7a1a'); flame(g, 11, 10, (f + 1) % 3, '#ffd23f'); px(g, 10 + f, 4, 1, 1, GLOW); }
  else px(g, 7, 13, 8, 1, '#5a3a2a');
  for (let k = 0; k < F.BURNERS.generator.hold; k++) px(g, 18, 6 + k * 3, 3, 2, k < (c.fx || 0) ? '#3a2a2a' : '#7a6e78');
  px(g, 5, 18, 14, 1, GLOW);
}
function depot(g, c, time, on) { // a tinkery: a shed where a hammer rises and falls, under a lantern
  body(g, '#8a6a42');
  px(g, 4, 5, 16, 12, L); px(g, 5, 6, 14, 10, '#3a2614');
  const s = on ? [0, 2, 3, 1][step(time, 8, 4)] : 3;
  px(g, 7, 14, 6, 2, IRON); px(g, 8, 13, 4, 1, '#6a6270');
  px(g, 13, 7 + s, 1, 5, OAK_HI); px(g, 11, 6 + s, 4, 2, '#c8c0b0');
  if (on && s === 3) px(g, 12, 12, 1, 1, '#ffd23f');
  px(g, 3, 1, 4, 3, L); px(g, 4, 2, 2, 1, on && step(time, 3, 2) ? '#ffd23f' : '#5a3a2a');
  for (let k = 0; k < F.BURNERS.depot.hold; k++) px(g, 6 + k * 3, 18, 2, 2, k < (c.fx || 0) ? '#c8a060' : '#4a3020');
}
function solar(g, time) { // a sun altar: a stone slab bearing a golden sun whose rays turn
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)');
  px(g, 2, 14, 20, 8, L); px(g, 3, 15, 18, 6, '#8a8296'); px(g, 3, 15, 18, 1, '#b0a8bc');
  px(g, 7, 3, 10, 10, L); px(g, 8, 4, 8, 8, '#ffd23f'); px(g, 9, 5, 6, 6, '#fff0a0'); px(g, 10, 6, 2, 2, '#ffffff');
  const k = step(time, 3, 2), RAYS = k ? [[11, 0], [11, 14], [3, 7], [19, 7]] : [[5, 1], [17, 1], [5, 12], [17, 12]];
  for (const [x, y] of RAYS) px(g, x, y, 2, 2, '#ffd23f');
}
function partition(g) { // an inner wall of boards bound in iron, a glowing crack across it where it will break
  px(g, 0, 0, T, T, '#1a1218');
  for (let y = 1; y < T; y += 6) { px(g, 0, y, T, 5, '#6a4a32'); px(g, 0, y, T, 1, '#8a6a48'); px(g, (y * 7) % 19 + 2, y + 2, 1, 1, '#3a2618'); }
  for (const x of [4, 19]) px(g, x, 0, 2, T, IRON);
  for (let x = 0; x < T; x++) { const y = 11 + ((x * 7) % 5 > 2 ? 1 : 0) + (x % 6 === 0 ? -1 : 0); px(g, x, y, 1, 2, x % 3 ? '#b88cff' : '#e6d4ff'); }
}
function crate(g) { // a stone pillar, moss at its foot
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)');
  px(g, 3, 1, 18, 22, L); px(g, 4, 2, 16, 20, '#8a8296'); px(g, 4, 2, 16, 2, '#aca4b8'); px(g, 4, 20, 16, 2, '#5a5468');
  for (let y = 6; y < 20; y += 5) px(g, 4, y, 16, 1, '#6a6278');
  for (const x of [5, 8, 15, 18]) px(g, x, 19, 2, 2, '#5a8a4a');
  px(g, 10, 20, 3, 1, '#7aaa5a');
}
// Hirelings: a pointed hat in their rarity's colour over a wide brim, a robe below.
const PERSON = ['......oo......', '.....ohho.....', '....ohhhwo....', '...ohhhhhho...', '.ooHHHHHHHHoo.', 'oHHHHHHHHHHHHo', '.oossssssssoo.', '..osesssseso..',
  '..osssssssso..', '...ossmmsso...', '....oooooo....', '..oottttttoo..', '.ottTttttTtto.', '.ostTttttTtso.', '.oooTTTTTTooo.'];
const ROBES = ['#5a3a7a', '#2a5a5a', '#7a3a3a', '#3a4a7a', '#6a5a2a', '#4a6a3a'];

/* ---------- floors and walls ---------- */
const flags = (g, w, h, r, size, cols, seam) => { // flagstones in uneven courses
  px(g, 0, 0, w, h, seam);
  for (let y = 0; y < h; y += size) {
    let x = -((r() * size) | 0);
    while (x < w) {
      const len = size + ((r() * size) | 0), c = cols[(r() * cols.length) | 0];
      px(g, x + 1, y + 1, len - 2, size - 2, c); px(g, x + 1, y + 1, len - 2, 1, light(c, .12));
      if (r() < .3) px(g, x + 3 + ((r() * (len - 6)) | 0), y + 3 + ((r() * (size - 6)) | 0), 2, 1, dark(c, .15));
      x += len;
    }
  }
};
const FLOORS = [
  (g, w, h, r) => flags(g, w, h, r, 12, ['#8a8296', '#827a8e', '#928a9e', '#7a7286'], '#4a4458'), // Cellar: flagstones
  (g, w, h, r) => { // Undercroft: old brick laid herringbone-ish
    for (let y = 0; y < h; y += 6) for (let x = -(y % 12 ? 6 : 0); x < w; x += 12) {
      const c = ['#8a5a4e', '#7e5246', '#94624f', '#744a40'][(r() * 4) | 0];
      px(g, x, y, 12, 6, '#4a2e2a'); px(g, x, y, 11, 5, c); px(g, x, y, 11, 1, light(c, .14));
    }
  },
  (g, w, h, r) => { // Watermill: worn planks
    for (let y = 0; y < h; y += 6) {
      let x = -((r() * 30) | 0);
      while (x < w) {
        const len = 26 + ((r() * 30) | 0), c = ['#9a7048', '#8e6640', '#a27850', '#86603c'][(r() * 4) | 0];
        px(g, x, y, len, 6, c); px(g, x, y + 5, len, 1, '#5a3a22'); px(g, x + len - 1, y, 1, 6, '#5a3a22');
        px(g, x + 4, y + 2, 3 + (r() * 9 | 0), 1, dark(c, .1));
        x += len;
      }
    }
  },
  (g, w, h, r) => { // Dragon's lair: scorched stone, embers in the cracks
    flags(g, w, h, r, 16, ['#4a3a3a', '#52403e', '#443434', '#5a4644'], '#1e1414');
    for (let k = 0; k < w * h / 300; k++) px(g, (r() * w) | 0, (r() * h) | 0, 1, 1, r() < .5 ? '#ff7a1a' : '#ffb02e');
  },
  (g, w, h) => { // Great hall: chequered marble
    for (let y = 0; y < h; y += 12) for (let x = 0; x < w; x += 12) {
      const c = ((x + y) / 12) % 2 ? '#d8d0e0' : '#6a5a7a';
      px(g, x, y, 12, 12, c); px(g, x, y, 12, 1, light(c, .15)); px(g, x + 11, y, 1, 12, dark(c, .12));
    }
  },
  (g, w, h, r) => { // Courtyard: grass, out in the open, with worn paths
    px(g, 0, 0, w, h, '#5a8a4a');
    for (let k = 0; k < w * h / 6; k++) px(g, (r() * w) | 0, (r() * h) | 0, 1, 1 + (r() < .3), ['#4e7e40', '#669656', '#548446', '#70a060'][(r() * 4) | 0]);
    for (let x = 4 * T; x < w; x += 6 * T) { px(g, x - 6, 0, 12, h, '#a8987a'); for (let y = 0; y < h; y += 4) px(g, x - 6 + ((r() * 12) | 0), y, 2, 1, '#8a7a5e'); }
    for (let k = 0; k < w * h / 900; k++) { const x = (r() * w) | 0, y = (r() * h) | 0; px(g, x, y, 2, 2, r() < .5 ? '#f4e8a0' : '#e8a0c8'); }
  },
  (g, w, h, r) => { // Twin keep: cobbles
    px(g, 0, 0, w, h, '#4a4652');
    for (let y = 0; y < h; y += 5) for (let x = (y / 5) % 2 ? -3 : 0; x < w; x += 6) {
      const c = ['#7a7486', '#847e90', '#6e687a'][(r() * 3) | 0];
      px(g, x + 1, y + 1, 4, 3, c); px(g, x + 1, y + 1, 4, 1, light(c, .15));
    }
  },
  (g, w, h, r) => { // Sky harbour: a stone quay in the open air, with mooring rings
    flags(g, w, h, r, 2 * T, ['#b8b0c4', '#b0a8bc', '#c0b8cc'], '#7e7890');
    for (let y = T; y < h; y += 3 * T) for (let x = T; x < w; x += 3 * T) { px(g, x - 2, y - 2, 4, 4, '#4a4250'); px(g, x - 1, y - 1, 2, 2, '#c8a060'); }
  },
  (g, w, h, r) => { // Lost crypt: dark stone, its runes still faintly lit
    flags(g, w, h, r, 2 * T, ['#2a2634', '#262230', '#2e2a38'], '#141018');
    for (let k = 0; k < w * h / 400; k++) {
      const x = (r() * w) | 0, y = (r() * h) | 0;
      for (const [a, b] of [[0, 0], [1, 1], [2, 0], [1, 2]]) px(g, x + a, y + b, 1, 1, '#4a9a8a');
    }
  },
];
function wall(g, X, Y, sides) { // castle stone, with moss where it meets the floor
  px(g, X, Y, T, T, '#2a2632');
  for (let row = 0; row < T; row += 8) for (let bx = (row % 16 ? -6 : 0); bx < T; bx += 12) px(g, X + Math.max(0, bx), Y + row, Math.min(11, T - Math.max(0, bx), 11 + bx), 7, '#4a4456');
  for (const side of sides) lip(g, X, Y, side, [L, '#7aaa5a', '#4a7a3a', L]);
}

/* ---------- page textures ---------- */
function textures() {
  const planks = (base, seam) => (g, r) => {
    for (let y = 0; y < 32; y += 8) {
      const c = mix(base, r() < .5 ? '#000000' : '#ffffff', r() * .07), joint = (r() * 60) | 0;
      px(g, 0, y, 64, 8, c); px(g, 0, y, 64, 1, light(c, .16)); px(g, 0, y + 7, 64, 1, seam);
      for (let k = 0; k < 5; k++) px(g, (r() * 52) | 0, y + 2 + ((r() * 4) | 0), 3 + ((r() * 9) | 0), 1, dark(c, .13));
      px(g, joint, y, 1, 7, seam);
    }
  };
  return {
    brick: textureUrl(32, 16, (g, r) => { // castle stone
      px(g, 0, 0, 32, 16, '#28222e');
      const shade = [0, 1, 2, 3].map(() => ['#4a4456', '#443e50', '#504a5c'][(r() * 3) | 0]);
      [[0, 0, 0], [16, 0, 1], [-8, 8, 2], [8, 8, 3], [24, 8, 2]].forEach(([x, y, n]) => {
        px(g, x, y, 15, 7, shade[n]); px(g, x, y, 15, 1, light(shade[n], .1)); px(g, x, y + 6, 15, 1, dark(shade[n], .2));
      });
    }),
    wood: textureUrl(64, 32, planks('#6e4c32', '#3e2a1a')),
    board: textureUrl(64, 32, planks('#3a2a20', '#1e140e')),
    paper: textureUrl(32, 32, (g, r) => { // vellum
      px(g, 0, 0, 32, 32, '#f5ecd6');
      for (let k = 0; k < 70; k++) px(g, (r() * 31) | 0, (r() * 31) | 0, 1 + (r() < .3), 1, r() < .5 ? '#ece0c4' : '#fbf4e4');
    }),
  };
}

/* ---------- fixers ---------- */
function fixer(g, c, time, on) { // a gnome nook: an alcove carved in a block of stone under a rune arch, a candle lit while the gnome is home
  body(g, '#6a6070');
  px(g, 7, 6, 10, 14, L); px(g, 8, 5, 8, 1, L); px(g, 9, 4, 6, 1, L); // the arch
  const inside = on ? '#1a1220' : '#4a3020';
  px(g, 8, 7, 8, 12, inside); px(g, 9, 6, 6, 1, inside); px(g, 10, 5, 4, 1, inside);
  if (!on) { px(g, 11, 15, 2, 3, '#e8dcc0'); px(g, 11, 13 + step(time, 5, 2), 2, 2, step(time, 3, 2) ? '#ffd88a' : '#ffb040'); } // a candle
  const glow = on ? (step(time, 3, 2) ? GLOW : '#4a8a7a') : GLOW;
  for (const [x, y] of [[5, 8], [5, 12], [5, 16], [18, 8], [18, 12], [18, 16], [9, 2], [14, 2]]) px(g, x, y, 1, 2, glow); // runes
  px(g, 6, 19, 12, 2, '#8a8090'); px(g, 6, 19, 12, 1, '#b0a8b8'); // the step
}
function rebooter(g, c, time, on) { // a wisp lantern on a stone post: its wisp glows inside while home, and the glass stands dark while it is out
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)');
  px(g, 7, 18, 10, 4, L); px(g, 8, 19, 8, 2, '#8a8090'); px(g, 8, 19, 8, 1, '#b0a8b8'); // the plinth
  px(g, 10, 12, 4, 7, L); px(g, 11, 12, 2, 7, '#6a6070');
  px(g, 7, 2, 10, 11, L); px(g, 8, 4, 8, 7, on ? '#1a1220' : 'rgba(159,240,208,.35)'); px(g, 9, 1, 6, 2, L); px(g, 8, 3, 8, 1, IRON); px(g, 8, 11, 8, 1, IRON);
  for (const x of [8, 15]) px(g, x, 4, 1, 7, IRON);
  if (!on) { const y = 6 + step(time, 3, 2); px(g, 10, y, 4, 3, GLOW); px(g, 11, y - 1, 2, 1, '#ffffff'); px(g, 11, y + 1, 1, 1, '#ffffff'); } // the wisp
  else if (step(time, 2, 2)) px(g, 11, 7, 2, 1, '#4a8a7a'); // a last ember
}
const TRIP = ['01000', '00100', '01000', '00000', '01110', '01110', '01110']; // a snuffed candle: a fizzle
function hand(g, time, o) { // a spectral hand at the end of a ribbon of light: it pinches while it works
  const shut = o.work ? step(time, 4, 2) : o.carry ? 1 : 0;
  px(g, -6, -7, 13, 14, 'rgba(200,168,255,.28)');
  px(g, -4, -5, 9, 6, L); px(g, -3, -4, 7, 4, '#c8a8ff'); px(g, -3, -4, 7, 1, '#efe2ff');
  for (let k = 0; k < 4; k++) { const len = shut ? 2 : 4; px(g, -4 + k * 2, 0, 3, len + 1, L); px(g, -3 + k * 2, 0, 1, len, '#c8a8ff'); }
  if (o.carry) item(g, o.carry, 0, 8);
}
function pixie(g, time, o) { // a pixie on fluttering wings, leaving sparkles behind it
  const flap = step(time, 14, 2), y = o.moving || o.work ? Math.round(Math.sin(time * 7)) : 0;
  for (const sx of [-1, 1]) px(g, sx < 0 ? -7 : 3, -7 + y + flap, 4, flap ? 3 : 5, 'rgba(200,255,240,.75)');
  px(g, -2, -6 + y, 5, 9, L); px(g, -1, -2 + y, 3, 4, GLOW); px(g, -1, -5 + y, 3, 3, '#f5d8c0'); px(g, -1, -6 + y, 3, 1, '#b88cff');
  if (o.moving && step(time, 6, 2)) px(g, o.dir < 0 ? 5 : -6, 2 + y, 1, 1, '#ffd23f');
  if (o.work) for (let k = 0; k < 3; k++) if (step(time, 6, 3) === k) px(g, -4 + k * 4, 4, 1, 1, '#ffffff');
  if (o.carry) item(g, o.carry, 0, 9 + y);
}
const GNOME = ['....o.....', '...oyo....', '...oyyo...', '..oyyyyo..', '.oyyyyyyo.', '.oooooooo.', '..osesso..',
  '..owwwwo..', '.obwwwwbo.', 'osbbwwbbso', 'osbBbbBbso', '.obbbbbbo.', '..oboobo..']; // a pointed red cap and a white beard
const HELPER_INK = { figure: GNOME, w: '#f0ece0', y: '#c0392b', s: '#d8a878', e: '#1a1220', b: '#4f7a3a', B: '#355a26', k: '#3a2614', r: '#c8a060', m: IRON, l: '#c8a8ff' };

const palette = () => ({ o: L, w: '#ffffff', k: '#1b1b22', y: '#ffd23f', s: '#cfd6de', b: '#4fb4ff', r: '#ef5a43', g: GLOW });
A.addSkin('fantasy', {
  cacheArt: ['#8f62ae', ['..oooooo..', '.olmmmmdo.', 'olmmgmmmdo', 'ommlglmmdo', 'omggwggmdo', 'ommlglmddo', 'odmmgmdddo', '.oddddddo.', '..oooooo..', '..........']],
  line: L, gold: '#b88cff', glow: GLOW,
  belt: { surface: '#2f2346', chevron: '#9ff0d0', rail: '#7d7466', railHi: '#b9ad98' },
  deck: ['#c9b89a', '#7a6a50'],
  items: ITEMS, shapes: SHAPES,
  body, bigBody, hatch, looks: LOOKS, trim: TRIM,
  buyer, seller, lift, split, sorter, scrubber, generator, depot, solar, partition, crate, fixer, rebooter, trip: TRIP,
  helpers: { walker: K.walker, claw: hand, drone: pixie, ink: HELPER_INK }, boom: ['#6a4a9a', '#c8a8ff'], // a gnome, a spectral hand, a pixie
  person: { rows: PERSON, shirts: ROBES, mat: '#2a2234' },
  coin: POUCH, flask: OPENBOOK, spark: STAR,
  floors: FLOORS, wall, textures, haze: [110, 60, 140],
});
})(typeof globalThis !== 'undefined' ? globalThis : this);
