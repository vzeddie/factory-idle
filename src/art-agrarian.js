/* Harvest Home, the agrarian skin: a farm estate of plank barns, straw and green fields, pressing, baking and cooking
   its way to harvest feasts. Its workbenches are oak cabinets with iron brackets: nothing on the floor is drawn as a
   building of its own. It registers with art.js (addSkin) and draws with its helpers; see INDUSTRIAL in art.js. */
(function (root) {
'use strict';
const A = root.FFArt || require('./art.js');
const K = A.kit, { T, px, rows, light, dark, mix, step, corners, wheel, stack, item, textureUrl, liftLabel, lip, F, TIERS } = K;
const L = '#2a1a0e', SUN = '#ffe27a', STRAW = '#e2c070', LEAF = '#5a9a3a', BARN = '#a8362a', OAK = '#8a5e2e', OAK_HI = '#c08a50';

/* ---------- goods: [shape, colour]; e is leaf green ---------- */
const SHAPES = {
  wheat: ['....oo....', '...olmo...', '..oloomo..', '..olmodo..', '..oloomo..', '..olmodo..', '...olmo...', '....od....', '...oyyo...', '..od..do..'],
  grapes: ['.....oo...', '....oeeo..', '..ooooo...', '.olmolmo..', '.ommommoo.', '..olmolmo.', '..ommommo.', '...olmlo..', '....omo...', '.....o....'],
  firewood: ['......ooo.', '.....ossso', '.....oso..', '....odo...', '...odo....', '..oooooo..', '.ollllllo.', '.olmdmmlo.', '.ommmmmdo.', '..oooooo..'],
  milk: ['...oooo...', '...obbo...', '...owwo...', '..owwwwo..', '.owwwwwwo.', '.owwwwwwo.', '.obbbbbbo.', '.owwwwwwo.', '.owwwwwso.', '..oooooo..'],
  honeycomb: ['...oooo...', '.oolmmloo.', 'olmmoommlo', 'ommoyyommo', 'omoyyyyomo', 'omoyyyyomo', 'ommoyyommo', 'olmmoommlo', '.oommmmoo.', '...oooo...'],
  apple: ['.....o....', '....oeeeo.', '..oooeoo..', '.olloommo.', 'olwlmmmmdo', 'olmmmmmmdo', 'ommmmmmmdo', 'ommmmmmddo', '.ommmmddo.', '..oooooo..'],
  cucumber: ['..........', '.......oo.', '......olmo', '.....olmdo', '....olmdo.', '...olmdo..', '..olmdo...', '.olmdo....', 'oedo......', '.oo.......'],
  log: ['..........', '..........', '..........', '.oooooooo.', 'ollllllolo', 'ommmmmmoko', 'oddddddolo', '.oooooooo.', '..........', '..........'],
  eggs: ['..........', '..........', '..oo...oo.', '.owlo.owlo', '.olmo.olmo', '.ommo.ommo', 'yoddoyoddo', 'yyooyyooyy', '.yyyyyyyy.', '..........'],
  crumbs: ['..........', '..........', '..o.....o.', '.olo..ooo.', '..o..olmo.', '.....oddo.', '.oo...oo..', 'olmo......', 'oddo...oo.', '.oo...olo.'],
  sack: ['...oooo...', '....yy....', '..oooooo..', '.olllllmo.', 'olmmmmmmdo', 'olmmmmmmdo', 'oyyyyyyyyo', 'olmmmmmmdo', '.oddddddo.', '..oooooo..'],
  jug: ['...oooo...', '...owwo...', '..oommoo..', '.olmmmmooo', '.olmmmmo.o', '.olmmmmo.o', '.ommmmmooo', '.ommmmdo..', '..oddddo..', '...oooo...'],
  butter: ['..........', '..........', '..oooooo..', '.ollllllo.', '.olmmmmdo.', '.ommmmmdo.', '.oddddddo.', 'osssssssso', '.oooooooo.', '..........'],
  honeypot: ['....o.....', '...ooooo..', '..odddddo.', '.ollllllo.', 'olmmmmmmdo', 'olmyymmmdo', 'ommmmmmmdo', 'ommmmmmddo', '.oddddddo.', '..oooooo..'],
  bottle: ['....oo....', '...oddo...', '...owmo...', '...owmo...', '..owmmmo..', '.owmmmmmo.', '.owmmmmmo.', '.owyyyymo.', '.ommmmmdo.', '..oooooo..'],
  dough: ['..........', '..........', '...oooo...', '.oollllo..', 'olllmmmmo.', 'ollmmmmmdo', 'ommmmmmmdo', '.oddmmmddo', '..oooooo..', '..........'],
  wine: ['.oo.......', '.oo.......', '.oo.......', 'olmo.oooo.', 'olmo.ommo.', 'olmo.ommo.', 'olmo..oo..', 'omdo..oo..', 'omdo.oooo.', 'oooo......'],
  loaf: ['..........', '..........', '..oooooo..', '.ollllllo.', 'olmlmlmldo', 'ommmmmmmdo', 'ommmmmmmdo', '.oddddddo.', '..oooooo..', '..........'],
  cheese: ['..........', '.......o..', '.....oolo.', '...oollllo', '.oollllllo', 'ommmmmmmmo', 'omdmmmdmmo', 'ommmdmmmdo', 'oooooooooo', '..........'],
  cruet: ['...oooo...', '...owwo...', '....oo....', '...olmo...', '..olmmmo..', '.olmmmmmo.', '.ommmmmdo.', '.ommmmmdo.', '..oddddo..', '...oooo...'],
  biscuit: ['..........', '...oooo...', '..ollllo..', '.olmdmmlo.', '.olmmmdmo.', '.omdmmmmo.', '.ommmdmdo.', '..oddddo..', '...oooo...', '..........'],
  pie: ['..........', '..........', '..oooooo..', '.olmlmlmo.', 'olmlmlmlmo', 'omlmlmlmdo', 'oooooooooo', 'osssssssso', '.oooooooo.', '..........'],
  basket: ['...oooo...', '..o....o..', '..o....o..', 'oooooooooo', 'orwrwrwrwo', 'olmlmlmldo', 'omlmlmlmdo', 'olmlmlmldo', '.oddddddo.', '..oooooo..'],
  sauceboat: ['..........', '..........', 'ooooooo...', '.ommmmmoo.', '..owwwwo.o', '..owwwwooo', '...owwo...', '..oooooo..', '..........', '..........'],
  picklejar: ['..oooooo..', '..osssso..', '..oooooo..', '.owwwwwwo.', '.owmwmwmo.', '.owmwmwmo.', '.owmwmwmo.', '.owmmmmmo.', '.owwwwwwo.', '..oooooo..'],
  glazepot: ['......oo..', '.....oo...', '....oo....', '.oooooooo.', 'olmmmmmmlo', 'oddddddddo', 'odyddddydo', 'oddddddddo', '.oddddddo.', '..oooooo..'],
  hamper: ['...oooo...', '..oorroo..', 'oooooooooo', 'olllllllmo', 'oooooooooo', 'olmlmlmldo', 'omlmlmlmdo', 'olmlmlmldo', 'omlmlmlmdo', 'oooooooooo'],
  cheeseboard: ['..........', '..........', '..ooo..oo.', '.oyyyo.oro', '.oyyyoorro', 'oooooooooo', 'olllllllmo', 'ommmmmmmdo', 'oooooooooo', '..........'],
  roast: ['..........', '.oo....oo.', 'owo....owo', '.oooooooo.', 'ollllllmdo', 'olmmmmmmdo', 'ommmmmmmdo', '.oddmmddo.', 'osssssssso', '.oooooooo.'],
  picnic: ['...oooo...', '..o....o..', '..oooooo..', '..oyyyyo..', '..oyyyyo..', 'oooooooooo', 'owmwmwmwmo', 'omwmwmwmwo', 'owmwmwmwmo', 'oooooooooo'],
  cloche: ['..........', '....oo....', '..oooooo..', '.owllllmo.', 'owlmmmmmdo', 'olmmmmmmdo', 'ommmmmmmdo', 'oooooooooo', 'oyyyyyyyyo', '.oooooooo.'],
  buffet: ['....oo....', '...oyyo...', '....oo....', '..oooooo..', '..oreyro..', '....oo....', 'oooooooooo', 'oyreyreyro', 'oooooooooo', '....oo....'],
  book: ['..........', '.ooooooo..', '.ommmmmmo.', '.omwwwwmlo', '.ommmmmmlo', '.ommyymmlo', '.ommmmmmlo', '.ommmmmmlo', '.oooooooso', '..ooooooo.'],
  almanac: ['.oooooooo.', '.ommmmmmlo', '.omyyyymlo', '.omyggymlo', '.omyggymlo', '.omyyyymlo', '.ommmmmmlo', '.ommmmmmlo', '.oooooooso', '..ooooooo.'],
  planks: ['..........', '..........', 'oooooooooo', 'ollllllllo', 'oooooooooo', 'ommmmmmmdo', 'oooooooooo', 'olllllllmo', 'oddddddddo', 'oooooooooo'],
  bowl: ['......o...', '.....ooo..', '.....ooo..', 'oooooooooo', 'olmmmmmmlo', '.owwwwwwo.', '.owwwwwso.', '..owwwso..', '...oooo...', '..........'],
  table: ['..........', '..........', '.oro.oyo..', 'oooooooooo', 'owwwwwwwwo', 'olllllllmo', 'oooooooooo', '.om....mo.', '.om....mo.', '.oo....oo.'],
  cake: ['....r.....', '....o.....', '..oooooo..', '.owwwwwwo.', '.owmwmwmo.', '.ommmmmmo.', '.ommmmmmo.', '.oddddddo.', 'osssssssso', '.oooooooo.'],
  kindling: ['..........', '.oooooooo.', 'oldmldmlmo', 'oldmldmlmo', 'oyyyyyyyyo', 'oldmldmlmo', 'oldmldmlmo', 'oldmldmlmo', '.oooooooo.', '..........'],
  bonfire: ['....r.....', '...ryr....', '..ryyyr.r.', '..rygyyrr.', '.rygggyyr.', '.rygwgyyr.', '..ryyyyr..', 'odddoodddo', '.ooddddoo.', '..oooooo..'],
  teapot: ['....oo....', '...oooo...', '..olllmo..', 'o.olmmmooo', 'oolmwmmdoo', '.olmmmmdo.', '..ommmdo..', '...oooo...', '..oooooo..', '..........'],
  cornucopia: ['..........', '.....oooo.', '....oryeyo', '...oomryeo', '..olmmooo.', '.olmmmdo..', 'olmmmdo...', 'ommdoo....', 'oddo......', '.oo.......'],
};
const ITEMS = {
  iron_ore: ['wheat', '#e2b84a'], copper_ore: ['grapes', '#7a3a8a'], coal: ['firewood', '#8a5a32'], sand: ['milk', '#f4f0e8'],
  gold_ore: ['honeycomb', '#e0a030'], bauxite: ['apple', '#c8362a'], lithium: ['cucumber', '#4a8a3a'], titanium_ore: ['log', '#b08a5a'],
  rare_earth: ['eggs', '#efe2c8'], slag: ['slag', '#6a5a3a'], scrap: ['crumbs', '#d0a060'],
  iron_ingot: ['sack', '#efe6d0'], copper_ingot: ['jug', '#8a3a6a'], glass: ['butter', '#f2d86a'], gold_ingot: ['honeypot', '#e8a020'],
  aluminium: ['bottle', '#e0b050'], plate: ['dough', '#efe0c0'], wire: ['wine', '#6a1a3a'], gear: ['loaf', '#c88a40'],
  lens: ['cheese', '#f2c84a'], foil: ['cruet', '#c8a868'], steel: ['biscuit', '#d8a860'], beam: ['pie', '#d89040'],
  motor: ['basket', '#b08040'], circuit: ['sauceboat', '#8a4a2a'], cell: ['picklejar', '#5a8a3a'], chip: ['glazepot', '#e8a040'],
  engine: ['hamper', '#a07040'], sensor: ['cheeseboard', '#c08a50'], computer: ['roast', '#b8682a'], drone: ['picnic', '#c8362a'],
  robot: ['cloche', '#c0c8d0'], satellite: ['buffet', '#e8d8c0'], flux: ['flux', '#6a4a2a'], assay_report: ['paper', '#f4ecd2'],
  stress_report: ['book', '#a0603a'], dossier: ['almanac', '#3a6a3a'], titanium: ['planks', '#c8985a'], magnet: ['bowl', '#f0d890'],
  frame: ['table', '#9a6a3a'], servo: ['cake', '#f0c8d0'], fuel: ['kindling', '#b08050'], thruster: ['bonfire', '#c86a2a'],
  avionics: ['teapot', '#5a7ac8'], rocket: ['cornucopia', '#c8984a'], catalyst: ['pellet', '#e8d8a8'],
};
// A jar of coins at the farm stand, a bowl of soup at the tasting table, and a coin for each sale.
const COINJAR = ['..oooooo..', '..osssso..', '..oooooo..', '.owyywwyo.', '.owyyyyyo.', '.oyyyyyyo.', '.oyyyyyyo.', '.oyyyyyyo.', '.owyyyyyo.', '..oooooo..'];
const TASTE = ['..w..w....', '...w..w...', '..w..w..o.', '.......o..', 'oooooooooo', 'olyyyyyylo', '.owwwwwwo.', '.owwwwwso.', '..owwwso..', '...oooo...'];
const COIN = ['..ooo..', '.oyyyo.', 'oyywyyo', 'oywyyyo', 'oyyyyyo', '.oyyyo.', '..ooo..'];

/* ---------- bodies ---------- */
const IRON = '#4a4a52', IRON_HI = '#a8a8b2';
// Iron brackets on the four corners of a w × h frame at (x, y), each with a rivet.
function brackets(g, x, y, w, h) {
  const r = x + w - 1, b = y + h - 1;
  for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [r, y, -1, 1], [x, b, 1, -1], [r, b, -1, -1]]) {
    px(g, sx > 0 ? cx : cx - 2, cy, 3, 1, IRON); px(g, cx, sy > 0 ? cy : cy - 2, 1, 3, IRON);
    px(g, cx + sx, cy + sy, 1, 1, IRON_HI);
  }
}
// A workbench: a planked cabinet under an oak top rail, with iron brackets on its corners.
function body(g, c) {
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)'); px(g, 23, 3, 1, 20, 'rgba(0,0,0,.3)');
  px(g, 2, 1, 20, 22, L); px(g, 1, 2, 22, 20, L);
  px(g, 2, 2, 20, 20, c);
  for (const x of [6, 10, 14, 18]) px(g, x, 4, 1, 14, dark(c, .16));
  px(g, 2, 2, 20, 2, OAK); px(g, 2, 2, 20, 1, OAK_HI);
  px(g, 2, 4, 1, 14, light(c, .2)); px(g, 21, 4, 1, 14, dark(c, .2));
  px(g, 2, 18, 20, 1, dark(c, .15)); px(g, 2, 19, 20, 3, dark(c, .35));
  brackets(g, 2, 2, 20, 20);
}
function bigBody(g, c, W, H) {
  px(g, 3, H - 1, W - 4, 1, 'rgba(0,0,0,.3)'); px(g, W - 1, 3, 1, H - 4, 'rgba(0,0,0,.3)');
  px(g, 2, 1, W - 4, H - 2, L); px(g, 1, 2, W - 2, H - 4, L);
  px(g, 2, 2, W - 4, H - 4, c);
  for (let x = 6; x < W - 3; x += 4) px(g, x, 4, 1, H - 10, dark(c, .16));
  px(g, 2, 2, W - 4, 2, OAK); px(g, 2, 2, W - 4, 1, OAK_HI);
  px(g, 2, 4, 1, H - 10, light(c, .2)); px(g, W - 3, 4, 1, H - 10, dark(c, .2));
  px(g, 2, H - 6, W - 4, 1, dark(c, .15)); px(g, 2, H - 5, W - 4, 3, dark(c, .35));
  brackets(g, 2, 2, W - 4, H - 4);
}
// An opening in the bench, riveted at its corners: the product shows in it.
function hatch(g, c) {
  px(g, 5, 5, 14, 13, L); px(g, 6, 6, 12, 11, c); px(g, 6, 6, 12, 1, dark(c, .3));
  for (const [x, y] of [[5, 5], [18, 5], [5, 17], [18, 17]]) px(g, x, y, 1, 1, IRON_HI);
}

/* ---------- machinery: each building's moving parts, in the side columns or the corners ---------- */
const flicker = (g, x, y, f, col) => { px(g, x, y + 1, 3, 2, col); px(g, x + (f % 2), y + (f === 1 ? 0 : 1) - 1, 2, 2, light(col, .45)); if (f !== 2) px(g, x + 1, y - 1, 1, 1, '#fff6d8'); };
const RING = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
const millstones = col => (g, t, on) => { // millstones grinding in the top corners, the meal sifting down chutes into sacks
  const f = on ? step(t, 8, 8) : 0;
  for (const cx of [4, 19]) {
    px(g, cx - 1, 1, 3, 5, L); px(g, cx - 2, 2, 5, 3, L); px(g, cx - 1, 2, 3, 3, '#b8b4aa');
    for (const k of [f, (f + 4) % 8]) px(g, cx + RING[k][0], 3 + RING[k][1], 1, 1, '#6a665e'); // its furrows, turning
    px(g, cx, 3, 1, 1, L);
  }
  for (const x of [2, 19]) {
    px(g, x + 1, 6, 1, 7, L); // the chute
    px(g, x - 1, 13, 5, 6, L); px(g, x, 14, 3, 4, '#e8dcc0'); px(g, x, 14, 3, 1, col); // a sack, tied
  }
  if (on) for (const x of [2, 19]) px(g, x + 1, 6 + step(t + x / 9, 7, 7), 1, 1, col);
};
const wheels = col => (g, t, on) => { // wheels turning in the corners
  const at = on ? step(t, 10, 4) : 0;
  corners((x, y, k) => wheel(g, x, y, (at + k) % 4, col, '#fff4d8'));
  for (const x of [2, 20]) for (let y = 8; y < 16; y += 3) px(g, x, y, 2, 2, dark(col, .4));
};
const barrels = col => (g, t, on) => { // barrels down each side, one dripping
  for (const x of [2, 19]) for (const y of [5, 12]) {
    px(g, x - 1, y, 5, 6, L); px(g, x, y + 1, 3, 4, OAK); px(g, x, y + 1, 1, 4, OAK_HI);
    for (const b of [y + 1, y + 4]) px(g, x, b, 3, 1, '#6a6a70');
  }
  if (on) { const f = step(t, 6, 4); px(g, 3, 11 + f, 1, 1, col); px(g, 20, 18 + (f % 2), 1, 1, col); }
};
const sacks = col => (g, t, on) => { // sacks piled down each side, one puffing
  for (const x of [2, 19]) for (const y of [6, 12]) { px(g, x - 1, y, 5, 5, L); px(g, x, y + 1, 3, 3, '#e8dcc0'); px(g, x + 1, y, 1, 1, col); }
  if (on) { const f = step(t, 5, 3); px(g, 3 + (f === 1), 4 - f, 1, 1, '#ffffff'); px(g, 20 - (f === 2), 17 + f, 1, 1, '#ffffff'); }
};
const pails = col => (g, t, on) => { // milk pails on each side, filling drop by drop
  for (const x of [2, 19]) {
    px(g, x - 1, 12, 5, 7, L); px(g, x, 13, 3, 5, '#a8b0b8'); px(g, x, 13, 3, 1, col); px(g, x, 15, 3, 1, '#7a828a');
    px(g, x - 1, 10, 1, 2, L); px(g, x + 3, 10, 1, 2, L); px(g, x, 9, 3, 1, L); // the handle
  }
  if (on) for (const x of [2, 19]) { const f = step(t + x / 11, 6, 4); px(g, x + 1, 4 + f * 2, 1, 1, col); }
  for (const x of [2, 19]) px(g, x, 4, 3, 1, dark(col, .45));
};
const hens = col => (g, t, on) => { // hens pecking in the lower corners
  const peck = on ? step(t, 4, 2) : 0;
  for (const [x, flip] of [[2, 0], [18, 1]]) {
    px(g, x, 16, 4, 3, L); px(g, x + 1, 17, 2, 1, col);
    const hx = flip ? x - 1 : x + 3;
    px(g, hx, 14 + peck * 2, 2, 2, L); px(g, flip ? hx : hx + 1, 14 + peck * 2, 1, 1, col); px(g, flip ? hx - 1 : hx + 2, 15 + peck * 2, 1, 1, '#ffb02e');
  }
  for (const x of [2, 19]) px(g, x, 5, 3, 4, dark(col, .5));
};
const steam = col => (g, t, on) => { // pots on each side, steaming
  for (const x of [2, 19]) { px(g, x - 1, 14, 5, 5, L); px(g, x, 15, 3, 3, '#4a4a52'); px(g, x - 1, 13, 5, 1, L); }
  if (on) for (const x of [2, 19]) { const f = step(t + x / 7, 6, 4); px(g, x + (f % 2), 11 - f * 2, 1, 2, col); px(g, x + 2 - (f % 2), 9 - f, 1, 1, col); }
};
const flowers = col => (g, t, on) => { // pots of flowers in the corners, nodding
  const sway = on ? step(t, 3, 2) : 0;
  corners((x, y, k) => {
    if (k < 2) { px(g, x + 1 + (sway && k % 2 ? 1 : 0), y, 2, 2, col); px(g, x + 1, y + 2, 1, 2, LEAF); return; }
    px(g, x, y + 1, 4, 3, '#b0603a'); px(g, x, y + 1, 4, 1, '#d08a5a'); px(g, x + 1 + (sway ? 1 : 0), y - 2, 2, 2, col); px(g, x + 1, y, 1, 1, LEAF);
  });
};
const bees = col => (g, t, on) => { // skeps, with bees about them
  for (const x of [2, 19]) { px(g, x - 1, 15, 5, 5, L); px(g, x, 16, 3, 3, STRAW); px(g, x, 17, 3, 1, dark(STRAW, .3)); px(g, x + 1, 18, 1, 1, L); }
  if (!on) return;
  const P = [[3, 4], [20, 6], [4, 10], [19, 12], [2, 13], [21, 3]];
  P.forEach(([x, y], k) => { if ((step(t, 8, 6) + k) % 3) return; px(g, x, y, 1, 1, col); px(g, x + 1, y, 1, 1, L); });
};
const churns = col => (g, t, on) => { // churns with their dashers going up and down
  const s = on ? [0, 1, 2, 1][step(t, 8, 4)] : 0;
  for (const x of [2, 19]) {
    px(g, x - 1, 10, 5, 9, L); px(g, x, 11, 3, 7, '#d8c8a8'); px(g, x, 13, 3, 1, OAK);
    px(g, x + 1, 3 + s, 1, 7, OAK_HI); px(g, x, 3 + s, 3, 1, OAK);
    if (on && s === 2) px(g, x + 1, 10, 1, 1, col);
  }
};
const ovens = col => (g, t, on) => { // oven mouths glowing low on each side
  const f = step(t, 8, 3);
  for (const x of [2, 19]) { px(g, x - 1, 13, 5, 6, L); px(g, x, 13, 3, 1, '#7a6a62'); px(g, x, 14, 3, 4, '#2a1a14'); }
  for (const x of [2, 19]) on ? flicker(g, x, 15, (f + x) % 3, col) : px(g, x + 1, 17, 1, 1, dark(col, .4));
};
const flues = col => (g, t, on) => { // a stove's iron flue pipes, smoking, over a firebox glowing low on each side
  const f = step(t, 7, 3);
  stack(g, 1, '#5a5a62', false, f); stack(g, 18, '#5a5a62', false, f);
  if (on) for (const x of [2, 19]) px(g, x + (f === 1), f === 2 ? 0 : 1, 2, 2, col);
  for (const x of [2, 19]) { px(g, x - 1, 14, 5, 4, L); px(g, x, 15, 3, 2, on ? '#ff8a2a' : '#4a2a1a'); }
};
const axes = col => (g, t, on) => { // axes splitting logs on a block at each side
  const s = on ? [0, 1, 3, 1][step(t, 6, 4)] : 0;
  for (const x of [2, 19]) {
    px(g, x - 1, 14, 5, 5, L); px(g, x, 15, 3, 3, OAK); px(g, x, 15, 3, 1, OAK_HI); px(g, x + 1, 16, 1, 1, dark(OAK, .3)); // the block
    px(g, x + 1, 4 + s, 1, 6, OAK_HI); px(g, x, 4 + s, 3, 2, col); px(g, x, 4 + s, 3, 1, light(col, .4)); // the axe
    if (on && s === 3) { px(g, x - 1, 12, 1, 1, '#e8c890'); px(g, x + 3, 12, 1, 1, '#e8c890'); } // chips flying
  }
};
const lanterns = col => (g, t, on) => { // lanterns hanging in the top corners
  const f = step(t, 9, 3);
  for (const x of [2, 19]) {
    px(g, x + 1, 5, 1, 2, L); px(g, x, 7, 3, 4, L); px(g, x + 1, 8, 1, 2, on ? (f === x % 3 ? '#ffffff' : col) : dark(col, .5));
    px(g, x, 15, 3, 3, OAK); px(g, x, 15, 3, 1, OAK_HI);
  }
};
const bunting = col => (g, t, on) => { // bunting along the top, fluttering
  const f = on ? step(t, 5, 2) : 0, C = [col, '#ffffff', LEAF, '#5a7ac8'];
  for (let k = 0; k < 6; k++) { const x = 2 + k * 3 + (k > 2 ? 1 : 0); px(g, x, 5, 2, 2 + ((k + f) % 2), C[k % 4]); }
  for (const x of [2, 20]) for (let y = 11; y < 18; y += 3) px(g, x, y, 2, 2, C[(y + x) % 4]);
};
const saws = col => (g, t, on) => { // saws working back and forth
  const s = on ? [0, 1, 2, 1][step(t, 10, 4)] : 0;
  for (const x of [2, 19]) {
    px(g, x - 1, 15, 5, 3, OAK); px(g, x - 1, 15, 5, 1, OAK_HI);
    px(g, x, 6 + s, 3, 6, col); for (let y = 6; y < 12; y += 2) px(g, x + (x < 12 ? 3 : -1), y + s, 1, 1, col); px(g, x + 1, 4 + s, 1, 2, OAK);
  }
};
const awning = (a, b) => g => { // a market awning in checks
  for (let x = 2; x < 22; x++) for (let y = 2; y < 6; y++) px(g, x, y, 1, 1, ((x >> 1) + (y >> 1)) % 2 ? a : b);
  px(g, 2, 6, 20, 1, 'rgba(0,0,0,.18)');
};

const LOOKS = {
  smelter: ['#b89a6a', '#3a2a18', millstones('#f0e6d0')], blast: ['#7a8a9a', '#1a2a3a', wheels('#5a8ac8')], crucible: ['#8a5a6a', '#2a1020', barrels('#7a2a4a')],
  kiln: ['#d8c8a0', '#3a3020', churns('#f2d86a')], refinery: ['#c8a050', '#3a2a10', bees('#ffd23f')], electro: ['#9a6a3a', '#2a1a0a', barrels('#e0b050')],
  crusher: ['#a87a5a', '#2a1a10', pails('#ffffff')], recycler: ['#b8a080', '#2e2414', millstones('#e0c890')], press: ['#c8b08a', '#3a2c1a', churns('#efe0c0')],
  drawer: ['#6a4a5a', '#1a0e14', barrels('#6a1a3a')], cutter: ['#b05a3a', '#2a1008', ovens('#ff8a2a')], grinder: ['#c8b070', '#2e2814', churns('#f2c84a')],
  roller: ['#8a7a4a', '#22200c', barrels('#c8a868')], beammill: ['#a8603a', '#2a1208', ovens('#ffb02e')], converter: ['#9a5a4a', '#261008', flues('#e8e0d8')],
  winder: ['#b8904a', '#2e200a', wheels('#c8a060')], etcher: ['#8a4a3a', '#24100a', steam('#ffffff')], chipfab: ['#c08a3a', '#301e08', steam('#ffe08a')],
  cellplant: ['#5a7a4a', '#16220e', barrels('#5a8a3a')], bench: ['#d8b878', '#302410', lanterns('#ffd86a')], motorshop: ['#a87848', '#2a1a0a', sacks('#c8362a')],
  compute: ['#8a3a2a', '#200806', ovens('#ff6a1a')], dronebay: ['#6a9a4a', '#18260e', flowers('#ff8ab0')], robotshop: ['#9a7a6a', '#241a14', steam('#f0e8e0')],
  satbay: ['#b88a8a', '#2a1414', bunting('#c8362a')], fluxmill: ['#7a6a3a', '#1e1a0c', hens('#efe2c8')], washer: ['#5a7a3a', '#141e0c', flowers('#ffd23f')],
  assaylab: ['#d8c8b0', '#302820', steam('#d0e8ff')], stresslab: ['#a89880', '#26201a', lanterns('#ffb050')], analytics: ['#5a6a4a', '#121a0e', lanterns('#e0f0a0')],
  tifurnace: ['#8a7050', '#22180c', saws('#d0d8e0')], magnetizer: ['#e0d0a8', '#3a3220', churns('#f0d890')], welder: ['#94703e', '#22140a', saws('#e8e0d0')],
  fuelplant: ['#7a5a3a', '#1e140a', axes('#c8c8d0')], servoline: ['#e0b0b8', '#3a1e22', bunting('#f0c8d0')], thrusterworks: ['#6a5a4a', '#1a120c', ovens('#ffd23f')],
  avionics: ['#8aa0c8', '#16203a', flowers('#c8a8ff')], rocketyard: ['#5a8a4a', '#12200c', bunting('#ffd23f')],
  arcfoundry: ['#c89058', '#301a08', ovens('#ff9a4a')], reactor: ['#8a9a7a', '#1e2416', steam('#c8f0d0')], digester: ['#6a5a3a', '#1a140a', hens('#c8a070')], heatcore: ['#a84a2a', '#2a0e06', ovens('#ff5a1a')],
  condenser: ['#7a6a4a', '#1e1a10', (g, t, on) => { // a mill wheel turning in the race
    px(g, 3, 3, 7, 7, L); px(g, 4, 4, 5, 5, OAK); const f = on ? step(t, 4, 2) : 0; px(g, 6, 4, 1, 5, f ? OAK_HI : OAK); px(g, 4, 6, 5, 1, f ? OAK : OAK_HI);
  }],
  booster: ['#8a6a3a', '#24180a', (g, t, on) => { // a cart wheel turning in the yard
    px(g, 2, 14, 7, 7, L); px(g, 3, 15, 5, 5, OAK); px(g, 5, 15 + (on ? step(t, 4, 2) * 2 : 0), 1, 3, OAK_HI); px(g, 4, 17, 3, 1, OAK_HI);
  }],
  booster2: ['#9a5a2a', '#28140a', (g, t, on) => { // an inn sign swinging, and a lit window
    px(g, 18, 2, 1, 7, L); px(g, 16 + (on ? step(t, 6, 2) : 0), 5, 4, 3, BARN);
    px(g, 2, 15, 5, 5, L); px(g, 3, 16, 3, 3, on ? SUN : '#4a3a2a');
  }],
  wastedepot: ['#6a5a3a', '#1a140a', (g, t, on) => { // a dung heap, steaming
    px(g, 2, 17, 7, 3, L); px(g, 3, 16, 5, 3, OAK); if (on) px(g, 4 + step(t, 4, 3), 13 + step(t, 3, 2), 1, 2, '#e0d8c8');
  }],
  sanitation: ['#5a4a2a', '#160e06', (g, t, on) => { // a muck cart tipping
    px(g, 2, 15, 7, 5, L); px(g, 3, 16 + (on ? step(t, 4, 2) : 0), 5, 3, OAK_HI); px(g, 18, 3, 3, 3, L); px(g, 19, 4, 1, 1, on ? STRAW : OAK);
  }],
  center: ['#8a6a4a', '#221a10', lanterns('#ffd23f')], bigsell: ['#b8904a', '#2e200a', awning(BARN, '#f6ecd0')], biglab: ['#a88a6a', '#261c12', steam('#ffe8c0')],
  lab: ['#a88a6a', '#261c12', lanterns('#ffe08a')],
};

/* ---------- the special buildings ---------- */
const TRIM = ['#c8b088', '#e8d4a0', '#8ac45a', '#e8b23a', '#d86a4a', '#ffffff']; // a produce crate's deal, worst to best
function buyer(g, c, time, on) { // a produce crate: slatted oak with iron corners, the crop tumbling in at its open top
  const trim = TRIM[c.g || 0];
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)'); px(g, 23, 3, 1, 20, 'rgba(0,0,0,.3)');
  px(g, 2, 1, 20, 22, L); px(g, 1, 2, 22, 20, L);
  for (let y = 2; y < 22; y += 4) { px(g, 2, y, 20, 4, OAK_HI); px(g, 2, y, 20, 1, light(OAK_HI, .3)); px(g, 2, y + 3, 20, 1, dark(OAK, .25)); } // the slats
  for (const x of [2, 20]) { px(g, x, 2, 2, 20, OAK); px(g, x, 2, 1, 20, light(OAK, .2)); } // the corner posts
  px(g, 5, 4, 14, 14, L); px(g, 6, 5, 12, 12, '#2a1a10');
  const drop = on ? step(time, 10, 6) : 5;
  item(g, c.ore, 12, 6 + drop);
  px(g, 5, 4, 14, 2, L); px(g, 6, 4, 12, 1, trim); // its rim, coloured by the deal
  brackets(g, 2, 2, 20, 20);
  for (let k = 0; k < (c.g || 0); k++) { const x = [2, 19, 2, 19, 10][k], y = [18, 18, 13, 13, 19][k]; px(g, x, y, 3, 3, L); px(g, x + 1, y + 1, 1, 1, trim); }
}
function seller(g, c, time) { // a farm stand: a checked awning over a jar of coins
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)');
  px(g, 2, 1, 20, 22, L); px(g, 1, 2, 22, 20, L); px(g, 2, 2, 20, 20, OAK_HI);
  for (let x = 2; x < 22; x++) for (let y = 2; y < 7; y++) px(g, x, y, 1, 1, ((x >> 1) + (y >> 1)) % 2 ? BARN : '#f6ecd0');
  px(g, 2, 7, 20, 1, 'rgba(0,0,0,.18)'); px(g, 2, 19, 20, 3, OAK); px(g, 2, 19, 20, 1, light(OAK, .3));
  rows(g, COINJAR, palette(), 7, 8);
  if (Math.floor(time * 2) % 4 === 0) px(g, 9, 11, 1, 2, '#ffffff');
}
function lift(g, c) { // a hoist: a frame and pulley, the plot's number on its board
  const up = c.t === 'lift', base = up ? '#9a6a3a' : '#6a8a4a';
  body(g, base);
  px(g, 4, 5, 2, 14, OAK); px(g, 18, 5, 2, 14, OAK); px(g, 4, 5, 16, 2, OAK);
  px(g, 11, 7, 2, 2, '#8a8a90'); px(g, 12, 9, 1, 3, '#e8d4a0');
  liftLabel(g, c, '#fff6dc');
}
function split(g) { // a signpost: a post with boards pointing every way
  px(g, 10, 3, 4, 18, L); px(g, 11, 4, 2, 16, OAK);
  for (const [y, x, w] of [[5, 4, 16], [10, 6, 12], [15, 4, 16]]) { px(g, x, y, w, 4, L); px(g, x + 1, y + 1, w - 2, 2, OAK_HI); }
  px(g, 8, 19, 8, 2, LEAF);
}
function sorter(g, c) { // a sorting table: a frame of planks round a tray, showing what it sends ahead
  px(g, 3, 3, 18, 18, L); px(g, 4, 4, 16, 16, OAK_HI); px(g, 4, 4, 16, 1, light(OAK_HI, .3)); px(g, 4, 18, 16, 2, OAK);
  px(g, 7, 7, 10, 10, L); px(g, 8, 8, 8, 8, '#3a2a18');
  if (c.mode === 'item') return item(g, c.item === F.WASTE ? 'slag' : c.item, 12, 12);
  rows(g, K.GEM, { o: L, c: TIERS[F.tierOf(c.min)].c, w: '#ffffff' }, 9, 9);
}
function scrubber(g, c, time, on) { // a bird table: a tray on a post, and birds coming down to peck while it is stocked
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)');
  px(g, 10, 10, 4, 12, L); px(g, 11, 10, 2, 11, OAK); px(g, 11, 10, 1, 11, OAK_HI); // the post
  px(g, 6, 20, 12, 3, L); px(g, 7, 21, 10, 1, OAK); // its foot
  px(g, 3, 6, 18, 6, L); px(g, 4, 7, 16, 4, '#c8985a'); px(g, 4, 7, 16, 1, light('#c8985a', .3)); px(g, 4, 10, 16, 1, OAK); // the tray
  if (on) {
    const f = step(time, 3, 4);
    for (const [x, d, look] of [[6, 0, 1], [14, 2, -1]]) {
      const down = (f + d) % 4 < 2, y = down ? 4 : 3;
      px(g, x, y, 4, 3, L); px(g, x + 1, y + 1, 2, 1, '#8a5a3a'); px(g, look > 0 ? x + 4 : x - 1, y + (down ? 2 : 1), 1, 1, '#ffb02e');
    }
  }
  for (let k = 0; k < F.SCRUB.hold; k++) px(g, 6 + k * 3, 16, 2, 2, k < (c.fx || 0) ? '#6a4a2a' : '#c8b088');
}
function generator(g, c, time, on) { // a traction engine: a boiler and chimney on a great wheel
  body(g, '#4a5a4a');
  px(g, 4, 6, 12, 7, L); px(g, 5, 7, 10, 5, '#2a3a2a'); px(g, 5, 7, 10, 1, '#6a7a6a');
  stack(g, 4, '#3a3a3a', on, step(time, 7, 3));
  const at = on ? step(time, 6, 4) : 0;
  px(g, 5, 13, 7, 7, L); px(g, 6, 14, 5, 5, BARN); px(g, 8, 16, 1, 1, '#ffd23f');
  const [a, b] = [[2, 0], [4, 2], [2, 4], [0, 2]][at]; px(g, 6 + a, 14 + b, 1, 1, '#ffffff');
  if (on) px(g, 13, 10 + step(time, 9, 2), 2, 1, '#ff8a2a');
  for (let k = 0; k < F.BURNERS.generator.hold; k++) px(g, 17, 6 + k * 3, 3, 2, k < (c.fx || 0) ? '#8a5a32' : '#a8a08a');
}
function depot(g, c, time, on) { // a tool rack: tools hung on a board painted with their outlines; one is out at work at a time
  body(g, '#6a7a5a');
  const board = '#d8b888', shade = dark(board, .22), steel = '#c8c8d0';
  px(g, 4, 4, 16, 13, L); px(g, 5, 5, 14, 11, board); px(g, 5, 5, 14, 1, light(board, .3));
  const out = on ? step(time, 1.5, 3) : -1;
  const tools = [
    (m, w) => { px(g, 7, 9, 1, 6, w); px(g, 6, 8, 3, 1, m); for (const x of [6, 8]) px(g, x, 6, 1, 2, m); px(g, 7, 6, 1, 2, m); }, // a fork
    (m, w) => { px(g, 11, 9, 1, 6, w); px(g, 9, 7, 5, 2, m); }, // a hammer
    (m, w) => { px(g, 15, 6, 3, 5, m); for (let y = 7; y < 11; y += 2) px(g, 18, y, 1, 1, m); px(g, 15, 11, 3, 3, w); }, // a saw
  ];
  tools.forEach((draw, k) => k === out ? draw(shade, shade) : draw(steel, OAK));
  px(g, 3, 1, 4, 3, L); px(g, 4, 2, 2, 1, on && step(time, 3, 2) ? '#ffd23f' : '#5a3a2a'); // the lamp
  for (let k = 0; k < F.BURNERS.depot.hold; k++) px(g, 6 + k * 3, 18, 2, 2, k < (c.fx || 0) ? '#c88a40' : '#4a3a2a');
}
/* A treadwheel: a great wooden wheel on its frame, always turning. Its rim, and its spokes and rungs at each of six
   turns, are worked out once here and drawn once each. */
const WHEEL = (() => {
  const cx = 12, cy = 10.5, rim = [], turns = [];
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const d = Math.hypot(x + .5 - cx, y + .5 - cy);
    if (d <= 9.3 && d > 8.3) rim.push([x, y, 0]); else if (d <= 8.3 && d > 7) rim.push([x, y, 1]);
  }
  for (let f = 0; f < 6; f++) {
    const a0 = f * Math.PI / 12, spokes = new Set(), rungs = [];
    for (let k = 0; k < 4; k++) for (let r = 2; r < 7.2; r += .5) { const a = a0 + k * Math.PI / 2; spokes.add(Math.floor(cx + r * Math.cos(a)) + ',' + Math.floor(cy + r * Math.sin(a))); }
    for (let k = 0; k < 12; k++) { const a = a0 + k * Math.PI / 6; rungs.push([Math.floor(cx + 7.7 * Math.cos(a)), Math.floor(cy + 7.7 * Math.sin(a))]); }
    turns.push({ spokes: [...spokes].map(p => p.split(',').map(Number)), rungs });
  }
  return { rim, turns };
})();
function solar(g, time) {
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)');
  for (const s of [-1, 1]) for (let k = 0; k <= 9; k++) px(g, 12 + s * Math.round(k * .7) - (s < 0 ? 2 : 0), 11 + k, 2, 1, L); // the frame's legs
  px(g, 2, 19, 20, 4, L); px(g, 3, 20, 18, 2, OAK); px(g, 3, 20, 18, 1, OAK_HI); // its base
  const f = step(time, 6, 6);
  g.drawImage(K.cached('agrarian-wheel:' + f, T, T, c => {
    for (const [x, y, k] of WHEEL.rim) px(c, x, y, 1, 1, k ? OAK_HI : L);
    for (const [x, y] of WHEEL.turns[f].rungs) px(c, x, y, 1, 1, OAK);
    for (const [x, y] of WHEEL.turns[f].spokes) px(c, x, y, 1, 1, L);
  }), 0, 0);
  px(g, 10, 9, 4, 4, L); px(g, 11, 10, 2, 2, '#c8c8d0'); // the axle
}
function partition(g) { // a hedge, with a gate band where it can be knocked through
  px(g, 0, 0, T, T, '#1e3a14');
  for (let y = 0; y < T; y += 3) for (let x = (y % 6 ? 1 : 0); x < T; x += 3) px(g, x, y, 2, 2, (x * 7 + y) % 5 ? '#3a6a24' : '#4a8a2e');
  for (let x = 0; x < T; x++) { px(g, x, 10, 1, 1, OAK_HI); px(g, x, 13, 1, 1, OAK_HI); }
  for (let x = 1; x < T; x += 5) px(g, x, 10, 1, 4, OAK);
}
function crate(g) { // a hay bale
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)');
  px(g, 1, 3, 22, 18, L); px(g, 2, 4, 20, 16, STRAW);
  for (let y = 5; y < 19; y += 2) for (let x = 3 + (y % 4 ? 1 : 0); x < 21; x += 4) px(g, x, y, 2, 1, dark(STRAW, .18));
  for (const x of [7, 16]) px(g, x, 4, 1, 16, BARN);
  px(g, 2, 4, 20, 1, light(STRAW, .35));
}
// Hands: a hat with a band in their rarity's colour, a checked shirt and overalls.
const PERSON = ['....oooooo....', '...ohhhhhho...', '...ohwhhhho...', 'ooHHHHHHHHHHoo', '.oossssssssoo.', '..osesssseso..', '..osssssssso..', '...ossmmsso...',
  '....oooooo....', '..oottttttoo..', '.ottTTTTTTtto.', '.ottTwTTwTtto.', '.ostTTTTTTtso.', '.ostTTTTTTtso.', '.oooTTTTTTooo.'];
const SHIRTS = ['#c8362a', '#5a7ac8', '#c89a3a', '#5a8a3a', '#9a6ab8', '#8a8070'];

/* ---------- floors and walls ---------- */
const grass = (g, w, h, r, base, tufts) => {
  px(g, 0, 0, w, h, base);
  for (let k = 0; k < w * h / 6; k++) px(g, (r() * w) | 0, (r() * h) | 0, 1, 1 + (r() < .3), tufts[(r() * tufts.length) | 0]);
};
const boards = (g, w, h, r, cols, seam, hay) => {
  for (let y = 0; y < h; y += 6) {
    let x = -((r() * 30) | 0);
    while (x < w) {
      const len = 26 + ((r() * 30) | 0), c = cols[(r() * cols.length) | 0];
      px(g, x, y, len, 6, c); px(g, x, y + 5, len, 1, seam); px(g, x + len - 1, y, 1, 6, seam);
      x += len;
    }
  }
  if (hay) for (let k = 0; k < w * h / 60; k++) { const x = (r() * w) | 0, y = (r() * h) | 0; px(g, x, y, 3, 1, hay); }
};
const FLOORS = [
  (g, w, h, r) => { // Cottage: terracotta tiles
    for (let y = 0; y < h; y += 12) for (let x = 0; x < w; x += 12) {
      const c = ['#c0704a', '#b8684a', '#c87852', '#b06244'][(r() * 4) | 0];
      px(g, x, y, 12, 12, '#7a4a32'); px(g, x + 1, y + 1, 10, 10, c); px(g, x + 1, y + 1, 10, 1, light(c, .15));
    }
  },
  (g, w, h, r) => boards(g, w, h, r, ['#a07848', '#986e40', '#a88050', '#906a3c'], '#5a3a20', '#e2c070'), // Barn: boards strewn with straw
  (g, w, h, r) => { // Granary: pale planks, grain in the cracks
    boards(g, w, h, r, ['#c8a878', '#c0a070', '#d0b080', '#b89868'], '#7a5a38');
    for (let k = 0; k < w * h / 90; k++) px(g, (r() * w) | 0, (r() * h) | 0, 1, 1, '#f0d890');
  },
  (g, w, h, r) => { // Walled garden: lawn with gravel paths
    grass(g, w, h, r, '#5a9a3a', ['#4e8a32', '#66a842', '#54923a', '#70b24a']);
    for (let x = 2 * T; x < w; x += 4 * T) { px(g, x - 5, 0, 10, h, '#c8b898'); for (let y = 0; y < h; y += 3) px(g, x - 5 + ((r() * 10) | 0), y, 1, 1, '#a89878'); }
    for (let k = 0; k < w * h / 700; k++) px(g, (r() * w) | 0, (r() * h) | 0, 2, 2, ['#ff8ab0', '#ffd23f', '#ffffff'][(r() * 3) | 0]);
  },
  (g, w, h, r) => { // Tithe barn: packed earth, straw across it
    px(g, 0, 0, w, h, '#8a6a48');
    for (let k = 0; k < w * h / 5; k++) px(g, (r() * w) | 0, (r() * h) | 0, 1, 1, ['#7e6040', '#967452', '#80623e'][(r() * 3) | 0]);
    for (let k = 0; k < w * h / 50; k++) { const x = (r() * w) | 0, y = (r() * h) | 0; px(g, x, y, 4, 1, '#d8b860'); }
  },
  (g, w, h, r) => { // Pasture: open grass with daisies
    grass(g, w, h, r, '#6aaa42', ['#5e9c3a', '#78b84e', '#62a23e', '#84c258']);
    for (let k = 0; k < w * h / 350; k++) { const x = (r() * w) | 0, y = (r() * h) | 0; px(g, x, y, 2, 2, '#ffffff'); px(g, x, y, 1, 1, '#ffd23f'); }
  },
  (g, w, h, r) => { // Stable block: cobbles and straw
    px(g, 0, 0, w, h, '#5a524a');
    for (let y = 0; y < h; y += 5) for (let x = (y / 5) % 2 ? -3 : 0; x < w; x += 6) {
      const c = ['#8a8070', '#948a7a', '#7e7466'][(r() * 3) | 0];
      px(g, x + 1, y + 1, 4, 3, c); px(g, x + 1, y + 1, 4, 1, light(c, .15));
    }
    for (let k = 0; k < w * h / 80; k++) { const x = (r() * w) | 0, y = (r() * h) | 0; px(g, x, y, 3, 1, '#d8b860'); }
  },
  (g, w, h, r) => { // Village green: lush grass, worn in a ring where the dancers go
    grass(g, w, h, r, '#58a03a', ['#4c9032', '#64ae44', '#509636', '#6eb84c']);
    const cx = w / 2, cy = h / 2, R = Math.min(w, h) * .38;
    for (let a = 0; a < 6.28; a += .004) { const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R; px(g, x | 0, y | 0, 3, 3, '#a89060'); }
  },
  (g, w, h, r) => { // Root cellar: dark earth threaded with roots
    px(g, 0, 0, w, h, '#2e2218');
    for (let k = 0; k < w * h / 4; k++) px(g, (r() * w) | 0, (r() * h) | 0, 1, 1, ['#2a1e14', '#36281c', '#3a2c1e'][(r() * 3) | 0]);
    for (let k = 0; k < w * h / 500; k++) { let x = (r() * w) | 0, y = (r() * h) | 0; for (let s = 0; s < 16; s++) { px(g, x, y, 1, 1, '#6a5030'); x += 1; y += (r() * 3 | 0) - 1; } }
  },
];
function wall(g, X, Y, sides) { // drystone, with grass where it meets the ground
  px(g, X, Y, T, T, '#4a4640');
  for (let row = 0; row < T; row += 5) for (let bx = (row % 10 ? -3 : 0); bx < T; bx += 6) {
    const x = X + Math.max(0, bx), w = Math.min(5, T - Math.max(0, bx), 5 + bx);
    if (w > 0) { px(g, x, Y + row, w, 4, (bx + row) % 3 ? '#8a8478' : '#7a7468'); px(g, x, Y + row, w, 1, '#a8a294'); }
  }
  for (const side of sides) lip(g, X, Y, side, [L, '#6aaa42', '#4a8a2e', L]);
}

/* ---------- page textures ---------- */
function textures() {
  return {
    brick: textureUrl(32, 16, (g, r) => { // red barn boards
      for (let x = 0; x < 32; x += 4) {
        const c = mix(BARN, r() < .5 ? '#000000' : '#ffffff', r() * .08);
        px(g, x, 0, 4, 16, c); px(g, x, 0, 1, 16, dark(c, .3)); px(g, x + 1, 0, 1, 16, light(c, .08));
        if (r() < .4) px(g, x + 2, (r() * 14) | 0, 1, 2, dark(c, .15));
      }
    }),
    wood: textureUrl(64, 32, (g, r) => { // pale oak planks
      for (let y = 0; y < 32; y += 8) {
        const c = mix('#b8864a', r() < .5 ? '#000000' : '#ffffff', r() * .07), joint = (r() * 60) | 0;
        px(g, 0, y, 64, 8, c); px(g, 0, y, 64, 1, light(c, .18)); px(g, 0, y + 7, 64, 1, '#6a4420');
        for (let k = 0; k < 5; k++) px(g, (r() * 52) | 0, y + 2 + ((r() * 4) | 0), 3 + ((r() * 9) | 0), 1, dark(c, .12));
        px(g, joint, y, 1, 7, '#6a4420');
      }
    }),
    board: textureUrl(64, 32, (g, r) => { // green-painted boards
      for (let y = 0; y < 32; y += 8) {
        const c = mix('#2e4a2a', r() < .5 ? '#000000' : '#ffffff', r() * .07);
        px(g, 0, y, 64, 8, c); px(g, 0, y, 64, 1, light(c, .12)); px(g, 0, y + 7, 64, 1, '#16220e');
      }
    }),
    paper: textureUrl(32, 32, (g, r) => { // cream cloth, faintly checked
      px(g, 0, 0, 32, 32, '#fbf4e0');
      for (let k = 0; k < 32; k += 8) { px(g, k, 0, 4, 32, 'rgba(200,120,90,.06)'); px(g, 0, k, 32, 4, 'rgba(200,120,90,.06)'); }
      for (let k = 0; k < 40; k++) px(g, (r() * 31) | 0, (r() * 31) | 0, 1, 1, '#f2e8cc');
    }),
  };
}

const palette = () => ({ o: L, w: '#ffffff', k: '#1b1b22', y: '#ffd23f', s: '#cfd6de', b: '#4fb4ff', r: '#ef5a43', g: SUN, e: LEAF });
/* ---------- fixers ---------- */
function fixer(g, c, time, on) { // a bell post: the handyman's hat hangs on its peg while they are home; while they are out the peg is bare and the bell swings
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)');
  px(g, 5, 19, 14, 4, L); px(g, 6, 20, 12, 2, OAK); px(g, 6, 20, 12, 1, OAK_HI); // the foot
  px(g, 10, 2, 4, 18, L); px(g, 11, 2, 2, 18, OAK); px(g, 11, 2, 1, 18, OAK_HI); // the post
  px(g, 13, 3, 7, 3, L); px(g, 13, 4, 6, 1, OAK_HI); // the bracket
  const sw = on ? [-1, 0, 1, 0][step(time, 6, 4)] : 0;
  px(g, 17, 6, 1, 2, L); px(g, 15 + sw, 8, 5, 5, L); px(g, 16 + sw, 8, 3, 4, '#e8b23a'); px(g, 16 + sw, 8, 1, 4, '#ffe08a'); px(g, 17 + sw, 13, 1, 1, L); // the bell
  if (on && sw) { px(g, 21, 7, 1, 1, '#ffffff'); px(g, 21, 11, 1, 1, '#ffffff'); }
  px(g, 6, 11, 4, 1, L); // the peg
  if (!on) { px(g, 4, 7, 5, 4, L); px(g, 5, 8, 3, 2, STRAW); px(g, 5, 9, 3, 1, BARN); px(g, 2, 11, 9, 2, L); px(g, 3, 11, 7, 1, STRAW); } // the hat on it
  for (let k = 0; k < 3; k++) px(g, 4 + k * 2, 16, 1, 3, OAK_HI); // tally marks of jobs done
}
function rebooter(g, c, time, on) { // a water trough: the bucket hangs on its post while the hand is home, and is gone, ripples spreading, while they are out
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)');
  px(g, 2, 11, 20, 10, L); px(g, 3, 12, 18, 8, OAK); px(g, 3, 12, 18, 1, OAK_HI); px(g, 3, 19, 18, 1, '#5a3a1a'); // the trough
  px(g, 4, 13, 16, 3, '#3a7ab0'); px(g, 4, 13, 16, 1, '#8ac4e8'); // the water
  if (on) { const k = step(time, 4, 3); px(g, 9 - k, 14, 2 + k * 2, 1, '#cfe8f8'); }
  for (const x of [4, 18]) { px(g, x, 20, 2, 3, L); }
  px(g, 19, 2, 3, 10, L); px(g, 20, 2, 1, 10, OAK_HI); // the post
  if (!on) { px(g, 14, 4, 6, 1, L); px(g, 14, 5, 5, 5, L); px(g, 15, 6, 3, 3, '#9aa0aa'); px(g, 15, 6, 3, 1, '#c8ccd4'); } // the bucket on its hook
}
const TRIP = ['01110', '11011', '10001', '10001', '10001', '11011', '11011']; // a horseshoe: a balk
const FARMHAND = ['...oooo...', '..oyyyyo..', 'ooyyyyyyoo', 'oyyyyyyyyo', 'oooooooooo', '..osesso..', '..osssso..', '.obbbbbbo.',
  'osbBbbBbso', '.obbbbbbo.', '..oboobo..']; // a straw hat with a wide brim, and overalls
function pigeon(g, time, o) { // a carrier pigeon, wings beating; what it carries hangs below in its feet
  const up = step(time, 12, 2), y = o.moving || o.work ? Math.round(Math.sin(time * 6)) : 0, wy = (up ? -7 : -3) + y;
  for (const x of [-9, 4]) { px(g, x, wy, 6, 2, L); px(g, x + 1, wy, 4, 1, '#c8ccd4'); }
  px(g, -4, -5 + y, 8, 6, L); px(g, -3, -4 + y, 6, 4, '#9aa0aa'); px(g, -3, -4 + y, 6, 1, '#c8ccd4');
  const hx = o.dir < 0 ? -6 : 3;
  px(g, hx, -7 + y, 4, 4, L); px(g, hx + 1, -6 + y, 2, 2, '#8a90a0'); px(g, hx + 1, -4 + y, 2, 1, '#5a9a7a'); // the head, a green sheen at the neck
  px(g, o.dir < 0 ? hx - 1 : hx + 4, -6 + y, 1, 1, '#ffb02e'); // the beak
  if (o.work && step(time, 8, 2)) { px(g, -2, 3, 1, 1, '#ffffff'); px(g, 2, 4, 1, 1, '#e8d4a0'); }
  if (o.carry) item(g, o.carry, 0, 7 + y);
}
const HELPER_INK = { figure: FARMHAND, y: STRAW, s: '#e0a878', e: '#1b1210', b: '#4a6a9a', B: '#34507a', k: '#6a4a2a', r: '#b08040', m: OAK, l: '#d8d8e0' };

A.addSkin('agrarian', {
  cacheArt: ['#b6824a', ['....oo....', '...ollo...', '..olmmdo..', '.olmmmddo.', 'ooooogoooo', '.omomomdo.', '.omolomdo.', '.odomoddo.', '.oooooooo.', '..........']],
  line: L, gold: '#e8b23a', glow: SUN, ink: { e: LEAF },
  belt: { surface: '#7a5a38', chevron: '#e8d4a0', rail: '#5a8a3a', railHi: '#8ab85a' },
  deck: ['#d8b07a', '#8a5e2e'],
  items: ITEMS, shapes: SHAPES,
  body, bigBody, hatch, looks: LOOKS, trim: TRIM,
  buyer, seller, lift, split, sorter, scrubber, generator, depot, solar, partition, crate, fixer, rebooter, trip: TRIP,
  helpers: { walker: K.walker, claw: K.claw, drone: pigeon, ink: HELPER_INK }, boom: [OAK, OAK_HI], // a farmhand, a grapple fork on a wooden boom, a carrier pigeon
  person: { rows: PERSON, shirts: SHIRTS, mat: '#3a2a18' },
  coin: COINJAR, flask: TASTE, spark: COIN,
  floors: FLOORS, wall, textures, haze: [110, 90, 50],
  steam: { grate: '#4a6a7a', puff: '#bfe6ff', pipe: '#7a5a3a', core: '#5aa8e0' }, // a spring and its ditches
});
})(typeof globalThis !== 'undefined' ? globalThis : this);
