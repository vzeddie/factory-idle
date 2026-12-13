/* Living Reef, the coral-nursery skin: tanks, trays, racks and frames under water, rearing coral spawn into larvae,
   crossing and growing corals, and planting them out until they make an atoll. Its rigs are PVC-framed tanks with a
   water line and a sandy floor: nothing on the floor is drawn as a building of its own. It registers with art.js
   (addSkin) and draws with its helpers; see INDUSTRIAL in art.js. */
(function (root) {
'use strict';
const A = root.FFArt || require('./art.js');
const K = A.kit, { T, px, rows, light, dark, mix, step, corners, item, textureUrl, liftLabel, lip, F, TIERS } = K;
const L = '#0a1a24', WATER = '#3ab8d0', WATER_HI = '#9ae8f4', SAND = '#e8d4a0', SAND_LO = '#c8b078', PVC = '#d8e0e4',
  CORAL = '#ff7a6a', WEED = '#3a9a5a', ROCK = '#8a7a6a', BUBBLE = '#e8fbff';

/* ---------- goods: [shape, colour]; e is coral pink, n sand, a sea water ---------- */
const SHAPES = {
  spawn: ['.....oo...', '.oo.olmo..', 'olmoomdo..', 'omdo.oo...', '.oo...oo..', '..oo.olmo.', '.olmoomdo.', '.omdo.oo..', '..oo......', '..........'],
  branch: ['..w....w..', '.olo..olo.', '.olo..omo.', '.omo..omo.', '..omoomo..', '...ommo...', '...omdo...', '...omdo...', '...omdo...', '....oo....'],
  rubble: ['..........', '..........', '..........', '..oo..oo..', '.olmoolmo.', 'olmmdomddo', 'ommdoolmmo', 'oddooommdo', 'oooooooooo', '..........'],
  heap: ['..........', '..........', '....oo....', '...olmo...', '..olmmmo..', '.olmwmmdo.', 'olmmmmwmdo', 'ommwmmmmdo', 'oooooooooo', '..........'],
  eggs: ['..........', '.lo..lo...', '.oo..oo.lo', '...lo...oo', '...oo.lo..', '.lo...oo..', '.oo.lo..lo', '....oo..oo', '.lo....lo.', '.oo....oo.'],
  cells: ['.oooo.....', 'ollmmo....', 'olkkmo....', 'omkkdo....', 'ommddoooo.', '.oooollmmo', '....olkkmo', '....omkkdo', '....ommddo', '.....oooo.'],
  boulder: ['..........', '..........', '...oooo...', '.oolllloo.', 'olldlldlmo', 'olmdmmdmdo', 'omdmmdmmdo', 'odmmdmmddo', 'oooooooooo', '..........'],
  detritus: ['..........', '.oo...o...', 'olmo.omo..', '.oo...o..o', '...o....od', '..omo..o.o', '...o..omo.', '.o.....o..', 'odo..oo...', '.o...omo..'],
  pieces: ['..........', '.oo.....o.', 'olmo...olo', '.omdo..omo', '..oo...oo.', '....oo....', '...olmo...', '..olmdo...', '...ooo....', '..........'],
  larva: ['..........', '...oooo...', '..ollmmo..', 'wolmmmmdow', 'wommmmmdow', '..ommmdo..', '.wommddow.', '...omdo...', '....oo....', '..........'],
  frag: ['..........', '....o.....', '...olo.o..', '...omoolo.', '...omoomo.', '...ommmo..', '....omo...', '..oooooo..', '.osssssso.', '..oooooo..'],
  plug: ['..........', '..........', '..oooooo..', '.ollllllo.', 'olmmmmmmdo', '.oddddddo.', '...omdo...', '...omdo...', '...oddo...', '....oo....'],
  sperm: ['..........', '.oo...oo..', 'olmww.lmww', '.oo...oo..', '..........', '...oo.....', '..olmww...', '...oo.....', '..........', '..........'],
  veliger: ['..........', '..wwwwww..', '.w.oooo.w.', '..olllmo..', '.olmmmmdo.', '.ommmmmdo.', '.ommmmddo.', '..oddddo..', '...oooo...', '..........'],
  recruit: ['..........', '...l.l.l..', '....lml...', '...olmmo..', '...ommdo..', '...ommdo..', '.oooooooo.', '.osssssso.', '.osssssso.', '.oooooooo.'],
  staghorn: ['.o...o..o.', 'olo.oloolo', 'omo.omoomo', '.ommommmo.', '..ommmmdo.', '...ommdo..', '...omdo...', '...omdo...', '..oooooo..', '..........'],
  colony: ['..........', '..oooooo..', '.olwllwlo.', 'olllmlllmo', 'omwmmmwmdo', 'ommmmmmmdo', 'odmwmmdwdo', '.oddddddo.', '..oooooo..', '..........'],
  clamlet: ['..........', '..........', '..........', '..oooooo..', '.olmlmlmo.', '.obbbbbbo.', 'olmlmlmldo', 'ommmmmmmdo', '.oooooooo.', '..........'],
  seeded: ['..........', '..........', '..........', '..oo..oo..', '.olmooleo.', 'olemdomddo', 'ommdoolemo', 'oddooommdo', 'oooooooooo', '..........'],
  mat: ['..........', '..........', 'oooooooooo', 'osmsmsmsdo', 'osssssssso', 'osmsdsmsdo', 'osssssssso', 'osdsmsdsdo', 'oooooooooo', '..........'],
  garden: ['ssssssssss', '.s...s...s', '.o..oo..o.', 'olooolmolo', 'omoommoomo', '.omoomdomo', '..o..oo.o.', '..........', '..........', '..........'],
  mounted: ['.o...o....', 'olo.olo...', 'omo.omo.o.', '.omoomoolo', '..ommmomo.', '...ommdo..', '..oooooo..', '.osssssso.', '...osso...', '....oo....'],
  clam: ['..........', '.oo.oo.oo.', 'olmolmolmo', 'obbbbbbbbo', 'obwbbwbbbo', 'obbbbbbbbo', 'olmolmolmo', 'ommmmmmmdo', 'oddddddddo', '.oooooooo.'],
  fused: ['.oo...oo..', 'olmo.olmo.', 'ommo.ommoo', '.ommoommdo', '..ommmmdo.', '..ommmdo..', '...ommo...', '...omdo...', '..oooooo..', '..........'],
  patch: ['..........', '...o..oo..', '..olo.lmo.', '..omoommo.', '.oommmmoo.', 'onnnnnnnno', 'onnnnnnnno', '.oooooooo.', '..........', '..........'],
  outplant: ['..o...o...', '.olo.olo..', '.omooomo..', '..ommmo...', '...omo.ss.', '..ooooos..', '.okkkkkko.', 'okkkkkkkko', 'oooooooooo', '..........'],
  tanks: ['oooooooooo', 'oaaaoaaaao', 'oaeaoamaao', 'oeeaomaama', 'oooooooooo', 'oaaaoaaaao', 'oamaoaeeao', 'ommaoeeaao', 'oooooooooo', '.o......o.'],
  bommie: ['...oooo...', '..olmmlo..', '..omwmmo..', '.oommmmoo.', '.olmmmdmo.', '.ommdmmdo.', 'yomwmmmdoy', '.ommmmmdo.', 'oommmmmmoo', 'oooooooooo'],
  fringe: ['nnnnnnnnnn', 'nnnnnnnnnn', 'nnnnnnoonn', 'nnoooolmoo', 'oolmomlmmo', 'ommmmmmmmm', 'aaaaaaaaaa', 'aaaaaaaaaa', 'aawaaaaaaa', 'aaaaaawaaa'],
  barrier: ['nnnnnnnnnn', 'nnnnnnnnnn', 'aaaaaaaaaa', 'aawaaaaaaa', 'aaaaaaawaa', 'oooooooooo', 'olmmolmmlo', 'ommdommdmo', 'aaaaaaaaaa', 'aaaaawaaaa'],
  vial: ['...oooo...', '...osso...', '...owwo...', '...owwo...', '...olmo...', '...omwo...', '...olmo...', '...omdo...', '...omdo...', '....oo....'],
  thermo: ['..oooooo..', '.ossssso..', '.osoooso..', '.osorosso.', '.osorosso.', '.osorosso.', '.osorroso.', '.osoooso..', '.ossssso..', '.ooooooo..'],
  micro: ['..........', 'oooooooooo', 'olmoolmolo', 'omdoomdomo', 'oooooooooo', 'olmoolmolo', 'omdoomdomo', 'oooooooooo', 'osssssssso', 'oooooooooo'],
  reskin: ['..........', '..........', '...oooo...', '.oolmlmoo.', 'olmdolmdlo', 'omdlomdlmo', 'olmdolmdmo', 'odmmodmddo', 'oooooooooo', '..........'],
  crust: ['..........', '..........', '...oo.....', '..olmo.oo.', '.olwmmolmo', 'olmmmmwmdo', 'omwmmmmmdo', 'oddddddddo', 'okkkkkkkko', 'oooooooooo'],
  framework: ['..........', 'o.o.o.o.o.', 'oooooooooo', 'olo.olo.lo', 'omoooomooo', 'o.omo.omdo', 'oooooooooo', 'olmolmolmo', 'ommmmmmmdo', 'oooooooooo'],
  refuge: ['wwwwwwwwww', 'aaaawaaaaa', 'aaaaaaaaaa', 'aaoaaaoaaa', 'aolmoaolmo', 'oommoommoo', 'olmmmmmmdo', 'ommmmmmmdo', 'oddddddddo', 'oooooooooo'],
  atoll: ['..oooooo..', '.olmmmmlo.', 'olaaaaaamo', 'omaawaaamo', 'omaaaaaamo', 'omaaaawamo', 'omaaaaaado', '.odmmmmdo.', '..oooooo..', '..........'],
  map: ['oooooooooo', 'owwwwaaaao', 'owwwaaaeao', 'owwaaaeeao', 'owaaaaaeao', 'oaaeeaaaao', 'oaeeeaakao', 'oaaeaaakao', 'oaaaaaaaao', 'oooooooooo'],
};
const ITEMS = {
  iron_ore: ['spawn', '#ff9aa8'], copper_ore: ['branch', '#d8b088'], coal: ['rubble', '#b8b0a0'], sand: ['heap', '#f0e2b8'],
  gold_ore: ['spawn', '#ffc48a'], bauxite: ['eggs', '#f8d8a0'], lithium: ['cells', '#c8a040'], titanium_ore: ['boulder', '#a89a6a'],
  rare_earth: ['cells', '#c86a3a'], slag: ['detritus', '#8a7a5a'], scrap: ['pieces', '#d8c0a8'],
  iron_ingot: ['larva', '#ff8a9a'], copper_ingot: ['frag', '#d8a878'], glass: ['plug', '#a8b0b8'], gold_ingot: ['sperm', '#ffd8a8'],
  aluminium: ['veliger', '#e8c890'], plate: ['recruit', '#ff7a8a'], wire: ['staghorn', '#d89a68'], gear: ['colony', '#e86a7a'],
  lens: ['plug', '#d88aa8'], foil: ['clamlet', '#c8b898'], steel: ['seeded', '#b8a890'], beam: ['mat', '#9a8a70'],
  motor: ['garden', '#ff8a6a'], circuit: ['mounted', '#c88a58'], cell: ['clam', '#d8c8a8'], chip: ['fused', '#e8a050'],
  engine: ['patch', '#d86a8a'], sensor: ['outplant', '#ff9a5a'], computer: ['tanks', '#6ab8c8'], drone: ['bommie', '#c87a9a'],
  robot: ['fringe', '#e87a5a'], satellite: ['barrier', '#c86a6a'], flux: ['vial', '#8ad0a0'], assay_report: ['paper', '#e8f0f0'],
  stress_report: ['thermo', '#e86a4a'], dossier: ['map', '#e8e0c8'], titanium: ['micro', '#b89a6a'], magnet: ['larva', '#e8a040'],
  frame: ['reskin', '#c8986a'], servo: ['garden', '#ffb04a'], fuel: ['crust', '#d870a0'], thruster: ['framework', '#d8ccb0'],
  avionics: ['refuge', '#5ac890'], rocket: ['atoll', '#f0d8a0'], catalyst: ['pellet', '#6a2a5a'],
};
// A coin with a shell on it at the adoption desk, a microscope at the labs, and a coin for each sale.
const COIN = ['..oooooo..', '.oyyyyyyo.', 'oyyeyeyyyo', 'oyeeeeeyyo', 'oyeyeyeyyo', 'oyyeeeyyyo', 'oyyyeyyyyo', 'oyyyyyyyyo', '.oyyyyyyo.', '..oooooo..'];
const SCOPE = ['...oo.....', '..okko....', '..okbo....', '...oko....', '...okoooo.', '..okkkkko.', '..oko..ko.', '.ooooo.ko.', '.owwwo.ko.', 'oooooooooo'];
const SPARK = ['..ooo..', '.oaaao.', 'oaawaao', 'oawwwao', 'oaawaao', '.oaaao.', '..ooo..'];

/* ---------- bodies: PVC-framed tanks, sea water at the top and sand at the bottom ---------- */
function body(g, c) {
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)'); px(g, 23, 3, 1, 20, 'rgba(0,0,0,.3)');
  px(g, 2, 1, 20, 22, L); px(g, 1, 2, 22, 20, L);
  px(g, 2, 2, 20, 20, c);
  px(g, 2, 2, 20, 2, WATER); px(g, 2, 2, 20, 1, WATER_HI); px(g, 2, 4, 20, 1, dark(WATER, .3)); // the water line
  px(g, 2, 4, 1, 16, light(c, .2)); px(g, 21, 4, 1, 16, dark(c, .2));
  px(g, 2, 19, 20, 3, SAND_LO); px(g, 2, 19, 20, 1, SAND); // the sandy floor
  for (const x of [2, 20]) { px(g, x, 2, 2, 20, PVC); px(g, x + 1, 2, 1, 20, dark(PVC, .2)); } // PVC uprights
}
function bigBody(g, c, W, H) {
  px(g, 3, H - 1, W - 4, 1, 'rgba(0,0,0,.3)'); px(g, W - 1, 3, 1, H - 4, 'rgba(0,0,0,.3)');
  px(g, 2, 1, W - 4, H - 2, L); px(g, 1, 2, W - 2, H - 4, L);
  px(g, 2, 2, W - 4, H - 4, c);
  px(g, 2, 2, W - 4, 2, WATER); px(g, 2, 2, W - 4, 1, WATER_HI); px(g, 2, 4, W - 4, 1, dark(WATER, .3));
  px(g, 2, 4, 1, H - 8, light(c, .2)); px(g, W - 3, 4, 1, H - 8, dark(c, .2));
  px(g, 2, H - 5, W - 4, 3, SAND_LO); px(g, 2, H - 5, W - 4, 1, SAND);
  for (const x of [2, W - 4]) { px(g, x, 2, 2, H - 4, PVC); px(g, x + 1, 2, 1, H - 4, dark(PVC, .2)); }
}
// A glass window into the water: the product shows in it.
function hatch(g, c) {
  px(g, 5, 5, 14, 13, L); px(g, 6, 6, 12, 11, c); px(g, 6, 6, 12, 1, light(c, .3));
  for (const [x, y] of [[7, 8], [16, 13], [8, 15]]) px(g, x, y, 1, 1, light(c, .45)); // specks in the water
}

/* ---------- each rig's life: in its side columns or its corners ---------- */
const SIDES = [2, 19];
const bubbles = col => (g, t, on) => { // bubbles rising up each side
  for (const x of SIDES) { px(g, x, 18, 3, 1, col); if (!on) continue; for (let k = 0; k < 3; k++) px(g, x + (k % 2) + 1, 17 - ((step(t, 6, 12) + k * 4) % 12), 1, 1, BUBBLE); }
};
const polyps = col => (g, t, on) => { // polyps down each side, their tentacles opening and closing
  const open = on ? step(t, 2, 2) : 0;
  for (const x of SIDES) for (const y of [8, 14]) {
    px(g, x, y + 2, 3, 3, dark(col, .3)); px(g, x + 1, y + 1, 1, 1, col);
    if (open) { px(g, x, y, 1, 1, col); px(g, x + 2, y, 1, 1, col); px(g, x + 1, y - 1, 1, 1, light(col, .4)); }
  }
};
const fish = col => (g, t, on) => { // little fish swimming up and down the sides
  for (const [x, k] of [[2, 0], [19, 1]]) {
    const y = 6 + (on ? (step(t, 3, 10) + k * 5) % 10 : 5);
    px(g, x, y, 3, 2, col); px(g, x + (k ? -1 : 3), y, 1, 2, dark(col, .3)); px(g, x + (k ? 2 : 0), y, 1, 1, L);
  }
};
const kelp = col => (g, t, on) => { // weed swaying in the current
  const s = on ? step(t, 2, 2) : 0;
  for (const x of SIDES) for (let y = 7; y < 19; y += 2) px(g, x + ((y >> 1) + s) % 2 + (x > 12 ? 0 : 1), y, 1, 2, (y >> 1) % 2 ? col : dark(col, .2));
};
const rising = col => (g, t, on) => { // spawn bundles rising to the surface
  for (const x of SIDES) {
    px(g, x, 17, 3, 2, dark(col, .4));
    if (on) for (let k = 0; k < 2; k++) { const y = 16 - ((step(t, 5, 11) + k * 6) % 11); px(g, x + 1, y, 1, 1, col); px(g, x, y + 1, 1, 1, light(col, .3)); }
  }
};
const lamps = col => (g, t, on) => { // LED bars over each side, the light falling into the water
  const f = step(t, 9, 3);
  for (const x of SIDES) {
    px(g, x - 1, 5, 5, 2, L); px(g, x, 6, 3, 1, on ? (f === x % 3 ? '#ffffff' : col) : dark(col, .5));
    if (on) for (let y = 9; y < 18; y += 3) px(g, x + 1, y, 1, 1, light(col, .3));
  }
};
const crabs = col => (g, t, on) => { // crabs scuttling along the sand
  const s = on ? step(t, 4, 4) : 0;
  for (const x of SIDES) {
    const dx = [0, 1, 0, -1][s];
    px(g, x + dx, 16, 3, 2, col); px(g, x + dx - 1, 15, 1, 1, col); px(g, x + dx + 3, 15, 1, 1, col); px(g, x + dx, 18, 1, 1, L); px(g, x + dx + 2, 18, 1, 1, L);
  }
};
const snails = col => (g, t, on) => { // snails grazing their way up the glass
  for (const [x, k] of [[2, 0], [19, 1]]) {
    const y = 16 - (on ? (step(t, 1, 9) + k * 4) % 9 : 3);
    px(g, x, y, 3, 3, L); px(g, x + 1, y, 2, 2, col); px(g, x, y + 2, 3, 1, '#e8d8c0');
  }
};
const clams = col => (g, t, on) => { // clams in the corners, gaping and shutting
  const open = on ? step(t, 1.5, 2) : 0;
  corners((x, y) => { px(g, x, y, 3, 3, L); px(g, x, y + (open ? 0 : 1), 3, 1, col); if (open) px(g, x, y + 1, 3, 1, '#3a8ae8'); px(g, x, y + 2, 3, 1, light(col, .3)); });
};
const tags = col => (g, t, on) => { // tags on ties down each side, one swinging in the current
  const k = on ? step(t, 2, 3) : -1;
  for (const x of SIDES) for (let j = 0; j < 3; j++) {
    const y = 6 + j * 5, w = k === j ? 1 : 0;
    px(g, x + 1, y + 2, 1, 3, PVC); px(g, x - 1 + w, y, 5, 3, L); px(g, x + w, y + 1, 3, 1, col);
  }
};
const cucumbers = col => (g, t, on) => { // sea cucumbers inching over the sand
  const s = on ? step(t, 1, 3) : 0;
  for (const x of SIDES) { px(g, x - 1, 15, 5, 3, L); px(g, x, 16, 3 + (s === 1 ? 1 : 0), 1, col); px(g, x, 16 + (s === 2 ? 0 : 1), 1, 1, dark(col, .3)); }
};
const current = col => (g, t, on) => { // streaks of current down each side
  for (const x of SIDES) for (let k = 0; k < 3; k++) {
    const y = 6 + ((on ? step(t, 8, 12) : 0) + k * 4) % 12;
    px(g, x, y, 1, 2, col); px(g, x + 1, y + 1, 1, 2, light(col, .3)); px(g, x + 2, y + 2, 1, 1, col);
  }
};
const fans = col => (g, t, on) => { // sea fans in the corners, bending to the swell
  const s = on ? step(t, 2, 2) : 0;
  corners((x, y, k) => { px(g, x + 1, y + 2, 1, 2, dark(col, .4)); px(g, x + (k % 2 ? s : -s), y, 3, 2, col); px(g, x + 1 + (k % 2 ? s : -s), y, 1, 1, light(col, .4)); });
};
const saws = col => (g, t, on) => { // band-saw wheels turning at each side, spray flying
  const f = on ? step(t, 10, 4) : 0;
  for (const x of SIDES) {
    px(g, x - 1, 7, 5, 5, L); px(g, x, 8, 3, 3, col); px(g, x + [0, 2, 2, 0][f], 8 + [0, 0, 2, 2][f], 1, 1, '#ffffff');
    px(g, x + 1, 12, 1, 6, '#cfd6de'); if (on && f % 2) px(g, x + 2, 14, 1, 1, BUBBLE);
  }
};
const banner = (a, b) => g => { // a sponsor's banner in two colours
  for (let x = 2; x < 22; x++) for (let y = 2; y < 6; y++) px(g, x, y, 1, 1, (x >> 1) % 2 ? a : b);
  px(g, 2, 6, 20, 1, 'rgba(0,0,0,.18)');
};

const LOOKS = {
  smelter: ['#4a7a8a', '#123a4a', rising('#ff9aa8')], blast: ['#5a6a8a', '#14224a', current('#c8f4ff')], crucible: ['#7a6a5a', '#2a2018', saws('#d8b088')],
  kiln: ['#8a8a82', '#2a2a26', bubbles('#a8b0b8')], refinery: ['#8a7a4a', '#2a2412', rising('#ffc48a')], electro: ['#6a7a5a', '#1e2a16', clams('#f8d8a0')],
  crusher: ['#5a6a4a', '#18200e', cucumbers('#3a2a1e')], recycler: ['#4a6a6a', '#10262a', polyps('#d8c0a8')], press: ['#3a7a9a', '#0e2a3e', polyps('#ff7a8a')],
  drawer: ['#6a8a9a', '#1a3040', fish('#ffd23f')], cutter: ['#3a8a7a', '#0e2e28', polyps('#e86a7a')], grinder: ['#7a5a7a', '#281a28', kelp('#d88aa8')],
  roller: ['#6a7a6a', '#1a221a', clams('#c8b898')], beammill: ['#7a7a6a', '#242418', tags('#9a8a70')], converter: ['#5a5a7a', '#1a1a32', rising('#ff8a9a')],
  winder: ['#4a8a9a', '#0e2e3a', fish('#ff8a6a')], etcher: ['#8a7a6a', '#2a2018', tags('#c88a58')], chipfab: ['#6a5a8a', '#1e1838', rising('#e8a050')],
  cellplant: ['#4a6a8a', '#0e1e34', clams('#5ac8e8')], bench: ['#7a6a52', '#241e14', snails('#ff9a5a')], motorshop: ['#5a7a5a', '#142414', fans('#d86a8a')],
  compute: ['#4a6a7a', '#0e1e28', tags('#6ab8c8')], dronebay: ['#6a5a6a', '#221a22', fish('#c87a9a')], robotshop: ['#5a7a8a', '#14283a', fans('#e87a5a')],
  satbay: ['#3a6a8a', '#0a1e32', fish('#ff6a6a')], fluxmill: ['#5a8a6a', '#142a1e', bubbles('#8ad0a0')], washer: ['#3a7a6a', '#0e2a24', current('#8ad0a0')],
  assaylab: ['#8a8a7a', '#26261e', tags('#e8f0f0')], stresslab: ['#8a5a4a', '#2a1610', lamps('#ff8a5a')], analytics: ['#6a6a5a', '#1e1e16', tags('#e8e0c8')],
  tifurnace: ['#6a6a7a', '#1a1a24', saws('#b89a6a')], magnetizer: ['#7a6a3a', '#241e0e', bubbles('#e8a040')], welder: ['#6a5a4a', '#201810', snails('#c8986a')],
  fuelplant: ['#7a4a6a', '#24121e', lamps('#d870a0')], servoline: ['#8a6a4a', '#281c10', lamps('#ffb04a')], thrusterworks: ['#7a7262', '#221e18', crabs('#ff6a4a')],
  avionics: ['#3a7a5a', '#0e241a', kelp('#5ac890')], rocketyard: ['#2a6a7a', '#081c24', fans('#f0d8a0')],
  arcfoundry: ['#3a6a8a', '#0e1e2e', rising('#ffb0c0')], reactor: ['#5a8a8a', '#142828', bubbles('#c8fff0')], digester: ['#6a6a52', '#1e1e14', cucumbers('#5a4a2e')], heatcore: ['#8a5a3a', '#26160a', current('#ffb07a')],
  condenser: ['#3a6a7a', '#0a1a22', (g, t, on) => { // a turbine's blades in the current
    px(g, 5, 5, 3, 3, L); const f = on ? step(t, 3, 2) : 0; px(g, f ? 2 : 6, f ? 6 : 2, f ? 9 : 1, f ? 1 : 9, PVC);
  }],
  booster: ['#3a7aa0', '#0a1e2a', (g, t, on) => { // a dive boat bobbing
    const y = 16 + (on ? step(t, 6, 2) : 0); px(g, 2, y, 7, 3, L); px(g, 3, y, 5, 2, PVC); px(g, 2, 20, 8, 1, WATER);
  }],
  booster2: ['#2a6a90', '#081a26', (g, t, on) => { // a research vessel's sonar pinging
    px(g, 2, 16, 8, 4, L); px(g, 3, 16, 6, 3, PVC); px(g, 18, 3, 3, 3, L); px(g, 19, 4, 1, 1, on && step(t, 4, 2) ? WATER_HI : '#2a3a4a');
  }],
  wastedepot: ['#5a6a5a', '#141a16', (g, t, on) => { // a trap filling with detritus
    px(g, 2, 15, 6, 6, L); px(g, 3, 16, 4, 4, WATER); px(g, 3, 19 - (on ? step(t, 4, 3) : 0), 4, 1, SAND_LO);
  }],
  sanitation: ['#4a5a5a', '#101818', (g, t, on) => { // a settling basin, silt sinking
    px(g, 2, 15, 8, 5, L); px(g, 3, 16, 6, 3, WATER_HI); if (on) px(g, 4 + step(t, 5, 4), 16 + step(t, 3, 3), 1, 1, SAND);
  }],
  center: ['#5a7a8a', '#162630', tags('#ffd23f')], bigsell: ['#7a8a8a', '#1e2626', banner('#ff7a6a', '#f0f8f8')], biglab: ['#4a6a7a', '#122230', kelp('#9ae8f4')],
  lab: ['#4a6a7a', '#122230', fish('#9ae8f4')],
};

/* ---------- the special buildings ---------- */
const TRIM = ['#a8b8b8', '#d8e8e8', '#5ad0a0', '#ffd23f', '#ff7a6a', '#ffffff']; // a collection bag's permit, worst to best
function buyer(g, c, time, on) { // a collection bag: a mesh bag on a float, the collected stock dropping in at its mouth
  const trim = TRIM[c.g || 0], mesh = '#2a6a7a';
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)'); px(g, 23, 3, 1, 20, 'rgba(0,0,0,.3)');
  px(g, 2, 1, 20, 22, L); px(g, 1, 2, 22, 20, L);
  px(g, 2, 2, 20, 20, mesh);
  for (let y = 2; y < 22; y += 3) px(g, 2, y, 20, 1, light(mesh, .25)); for (let x = 3; x < 22; x += 3) px(g, x, 2, 1, 20, light(mesh, .25)); // the netting
  px(g, 5, 4, 14, 14, L); px(g, 6, 5, 12, 12, '#1a4a5a');
  const drop = on ? step(time, 10, 6) : 5;
  item(g, c.ore, 12, 6 + drop);
  px(g, 5, 4, 14, 2, L); px(g, 6, 4, 12, 1, trim);
  px(g, 8, 19, 8, 2, '#ff8a2a'); px(g, 8, 19, 8, 1, '#ffb06a'); // the float
  for (let k = 0; k < (c.g || 0); k++) { const x = [2, 19, 2, 19, 10][k], y = [18, 18, 13, 13, 19][k]; px(g, x, y, 3, 3, L); px(g, x + 1, y + 1, 1, 1, trim); }
}
function seller(g, c, time) { // an adoption desk: a coral-pink cloth over a desk, and the takings
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)');
  px(g, 2, 1, 20, 22, L); px(g, 1, 2, 22, 20, L); px(g, 2, 2, 20, 20, '#f0f4f4');
  for (let x = 2; x < 22; x++) for (let y = 2; y < 7; y++) px(g, x, y, 1, 1, (x >> 1) % 2 ? CORAL : '#f0f8f8');
  px(g, 2, 7, 20, 1, 'rgba(0,0,0,.18)'); px(g, 2, 19, 20, 3, '#3a8aa0'); px(g, 2, 19, 20, 1, light('#3a8aa0', .3));
  rows(g, COIN, palette(), 7, 8);
  if (Math.floor(time * 2) % 4 === 0) px(g, 9, 10, 1, 2, '#ffffff');
}
function lift(g, c, time) { // an airlift: a standpipe with air rising up it, the bay's number on its board
  const up = c.t === 'lift', base = up ? '#4a7a8a' : '#6a7a7a';
  body(g, base);
  px(g, 10, 4, 4, 16, L); px(g, 11, 4, 2, 16, PVC);
  const f = step(time || 0, 6, 6);
  for (let k = 0; k < 3; k++) px(g, 11 + (k % 2), (up ? 17 - ((f + k * 2) % 12) : 6 + ((f + k * 2) % 12)), 1, 1, '#3ab8d0');
  liftLabel(g, c, '#e8fbff');
}
function split(g) { // a tee: a PVC pipe junction open on every side
  px(g, 3, 9, 18, 6, L); px(g, 9, 3, 6, 18, L);
  px(g, 4, 10, 16, 4, PVC); px(g, 10, 4, 4, 16, PVC); px(g, 4, 10, 16, 1, '#ffffff'); px(g, 10, 4, 1, 16, '#ffffff');
  px(g, 9, 9, 6, 6, L); px(g, 10, 10, 4, 4, WATER); px(g, 11, 11, 2, 2, WATER_HI);
}
function sorter(g, c) { // a sorting screen: a mesh screen in a PVC frame, showing what it sends ahead
  px(g, 3, 3, 18, 18, L); px(g, 4, 4, 16, 16, PVC); px(g, 4, 4, 16, 1, '#ffffff'); px(g, 4, 18, 16, 2, dark(PVC, .25));
  px(g, 7, 7, 10, 10, L); px(g, 8, 8, 8, 8, '#1a4a5a');
  for (let k = 8; k < 16; k += 2) { px(g, k, 8, 1, 8, '#2a6a7a'); px(g, 8, k, 8, 1, '#2a6a7a'); }
  if (c.mode === 'item') return item(g, c.item === F.WASTE ? 'slag' : c.item, 12, 12);
  rows(g, K.GEM, { o: L, c: TIERS[F.tierOf(c.min)].c, w: '#ffffff' }, 9, 9);
}
function scrubber(g, c, time, on) { // a protein skimmer: a tall clear column, foam rising into its cup while it is fed
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)');
  px(g, 7, 2, 10, 20, L); px(g, 8, 3, 8, 18, '#9ad8e8'); px(g, 8, 3, 8, 4, '#f0f4e8'); // the column, the cup of foam
  px(g, 6, 7, 12, 2, L); px(g, 7, 7, 10, 1, PVC);
  px(g, 5, 19, 14, 3, L); px(g, 6, 20, 12, 1, '#3a6a7a');
  if (on) { const f = step(time, 8, 10); for (let k = 0; k < 4; k++) px(g, 9 + (k * 2) % 6, 18 - ((f + k * 3) % 10), 1, 1, '#ffffff'); }
  for (let k = 0; k < F.SCRUB.hold; k++) px(g, 3 + k * 3, 19 - (k % 2), 2, 2, k < (c.fx || 0) ? '#8ad0a0' : '#5a7a7a');
}
function generator(g, c, time, on) { // a calcium reactor: a column of rubble media, gas bubbling through it, and its hopper
  body(g, '#4a6a7a');
  px(g, 7, 5, 9, 14, L); px(g, 8, 6, 7, 12, '#a8d8e0');
  for (let y = 9; y < 17; y += 2) for (let x = 8 + (y % 4 ? 1 : 0); x < 15; x += 2) px(g, x, y, 1, 1, '#d8d0c0'); // the media
  if (on) { const f = step(time, 7, 8); for (let k = 0; k < 3; k++) px(g, 9 + k * 2, 16 - ((f + k * 3) % 8), 1, 1, '#ffffff'); }
  px(g, 8, 6, 7, 2, on ? ['#5ad0e8', '#8ae8f8', '#3ab8d0'][step(time, 8, 3)] : '#2a4a5a'); // the dosing lamp
  for (let k = 0; k < F.BURNERS.generator.hold; k++) px(g, 18, 6 + k * 3, 3, 2, k < (c.fx || 0) ? '#b8b0a0' : '#4a5a6a');
}
function depot(g, c, time, on) { // a spares rack: frags on a PVC rack ready to swap in; one is out at a time
  body(g, '#3a6a7a');
  px(g, 3, 6, 18, 2, L); px(g, 3, 6, 18, 1, PVC); px(g, 3, 12, 18, 2, L); px(g, 3, 12, 18, 1, PVC);
  const out = on ? step(time, 1.5, 3) : -1;
  [6, 11, 16].forEach((x, k) => {
    px(g, x - 1, 15, 3, 2, '#a8b0b8');
    if (k !== out) { px(g, x, 9, 1, 3, CORAL); px(g, x - 1, 9, 1, 1, CORAL); px(g, x + 1, 10, 1, 1, light(CORAL, .3)); }
  });
  for (let k = 0; k < F.BURNERS.depot.hold; k++) px(g, 6 + k * 3, 20, 2, 1, k < (c.fx || 0) ? CORAL : '#2a3a4a');
}
function solar(g, time) { // an aragonite bed: a tray of white sand catching the light
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)');
  px(g, 2, 5, 20, 17, L); px(g, 3, 6, 18, 15, PVC); px(g, 3, 6, 18, 1, '#ffffff');
  px(g, 4, 8, 16, 11, '#f4f0e4');
  for (const [x, y] of [[6, 10], [12, 9], [17, 12], [8, 15], [14, 16]]) px(g, x, y, 1, 1, '#d8d0b8');
  const f = step(time, 3, 8); if (f < 4) { px(g, 5 + f * 3, 11, 1, 1, '#ffffff'); px(g, 13 + f, 14, 1, 1, '#9ae8f4'); }
  px(g, 3, 19, 18, 2, dark(PVC, .25));
}
function partition(g) { // a dividing rope: a rope line with floats over deep water, where it can be cut
  px(g, 0, 0, T, T, '#0e3a52');
  for (let y = 0; y < T; y += 4) for (let x = (y % 8 ? 2 : 0); x < T; x += 4) px(g, x, y, 2, 1, '#164a66');
  for (let x = 0; x < T; x++) { px(g, x, 11, 1, 1, '#e8d8a8'); px(g, x, 12, 1, 1, x % 2 ? '#c8b078' : '#e8d8a8'); }
  for (const x of [3, 15]) { px(g, x, 9, 5, 5, L); px(g, x + 1, 10, 3, 3, '#ff8a2a'); px(g, x + 1, 10, 3, 1, '#ffb06a'); }
}
function crate(g) { // a coral head on its rock
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)');
  px(g, 2, 12, 20, 10, L); px(g, 3, 13, 18, 8, ROCK); px(g, 3, 13, 18, 1, light(ROCK, .25));
  px(g, 5, 4, 14, 10, L); px(g, 6, 5, 12, 8, '#c86a8a'); px(g, 6, 5, 12, 1, light('#c86a8a', .3));
  for (const [x, y] of [[8, 7], [12, 8], [15, 6], [10, 10], [14, 11]]) px(g, x, y, 1, 1, '#ffd0e0');
}
// Crew: a hood in their rarity's colour, a dive mask, and a wetsuit.
const PERSON = ['..............', '....oooooo....', '...ohhhhhho...', '...ohwhhhho...', '...oHHHHHHo...', '...ossssssso..', '..ovvvvvvvvo..', '..osssssssso..',
  '...ossmmsso...', '..oottttttoo..', '.ottTTTTTTtto.', '.ottTwTTwTtto.', '.ostTTTTTTtso.', '.ostTTTTTTtso.', '.oooTTTTTTooo.'];
const SHIRTS = ['#1e2a3a', '#2a5a7a', '#1a7a7a', '#c8503a', '#e8b02a', '#5a4a8a'];

/* ---------- floors and walls ---------- */
const speckle = (g, w, h, r, base, flecks, n) => { px(g, 0, 0, w, h, base); for (let k = 0; k < w * h / n; k++) px(g, (r() * w) | 0, (r() * h) | 0, 1, 1 + (r() < .3), flecks[(r() * flecks.length) | 0]); };
const ripples = (g, w, h, r, col, n) => { for (let k = 0; k < w * h / n; k++) { const x = (r() * w) | 0, y = (r() * h) | 0; px(g, x, y, 4, 1, col); px(g, x + 4, y + 1, 2, 1, col); } };
const tufts = (g, w, h, r, cols, n) => { for (let k = 0; k < w * h / n; k++) { const x = (r() * w) | 0, y = (r() * h) | 0, c = cols[(r() * cols.length) | 0]; px(g, x, y, 1, 3, c); px(g, x + 1, y + 1, 1, 2, c); } };
const FLOORS = [
  (g, w, h, r) => { // Wet lab: grey tiles, wet
    px(g, 0, 0, w, h, '#9aa4a8');
    for (let x = 0; x < w; x += 12) px(g, x, 0, 1, h, '#848e92'); for (let y = 0; y < h; y += 12) px(g, 0, y, w, 1, '#848e92');
    for (let k = 0; k < w * h / 500; k++) { const x = (r() * w) | 0, y = (r() * h) | 0; px(g, x, y, 5, 2, '#aab8c0'); px(g, x + 1, y + 2, 3, 1, '#aab8c0'); }
  },
  (g, w, h, r) => { // Tank room: blue epoxy floor with drains
    speckle(g, w, h, r, '#5a7a8a', ['#52707e', '#628494', '#58788a'], 6);
    for (let y = 18; y < h; y += 48) for (let x = 18; x < w; x += 48) { px(g, x, y, 6, 6, '#3a4e58'); for (let k = 0; k < 6; k += 2) px(g, x + k, y, 1, 6, '#7a929e'); }
  },
  (g, w, h, r) => { // Lagoon: pale sand in ripples
    speckle(g, w, h, r, '#e8dcb4', ['#e0d2a8', '#f0e6c4', '#dccca0'], 5);
    ripples(g, w, h, r, '#d4c498', 60);
  },
  (g, w, h, r) => { // Back reef: sand with seagrass
    speckle(g, w, h, r, '#dccc9c', ['#d4c494', '#e4d6aa'], 6);
    tufts(g, w, h, r, ['#4a9a5a', '#3a8a4a', '#5aaa62'], 40);
  },
  (g, w, h, r) => { // Reef flat: rubble and sand
    speckle(g, w, h, r, '#cfc4a4', ['#c4b898', '#d8ceb0', '#b8ac8c'], 4);
    for (let k = 0; k < w * h / 160; k++) { const x = (r() * w) | 0, y = (r() * h) | 0; px(g, x, y, 3, 2, '#e8e0d0'); px(g, x, y + 2, 3, 1, '#a89c80'); }
  },
  (g, w, h, r) => { // Reef crest: pink coralline pavement
    speckle(g, w, h, r, '#c8909c', ['#b8808c', '#d8a0aa', '#c48a96'], 4);
    for (let k = 0; k < w * h / 300; k++) { const x = (r() * w) | 0, y = (r() * h) | 0; px(g, x, y, 4, 3, '#e0b0b8'); px(g, x + 1, y, 2, 1, '#f0c8cc'); }
  },
  (g, w, h, r) => { // Twin bommies: deeper sand, blue in the shade
    speckle(g, w, h, r, '#a8b8b4', ['#9cacaa', '#b4c4c0', '#a0b2b0'], 5);
    ripples(g, w, h, r, '#94a6a4', 70);
  },
  (g, w, h, r) => { // Drop-off: dark rock at the edge of the deep
    speckle(g, w, h, r, '#5a6a72', ['#4e5e66', '#66767e', '#526068'], 4);
    tufts(g, w, h, r, ['#c86a8a', '#e8a04a', '#8a5ab8'], 220);
  },
  (g, w, h, r) => { // Blue hole: deep blue, glinting
    speckle(g, w, h, r, '#1e4a6a', ['#1a4262', '#24547a', '#1c4466'], 5);
    for (let k = 0; k < w * h / 260; k++) px(g, (r() * w) | 0, (r() * h) | 0, 1, 1, '#9ae8f4');
  },
];
function wall(g, X, Y, sides) { // a wall of reef rock, pink coralline where it meets the water
  px(g, X, Y, T, T, '#4a4440');
  for (let row = 0; row < T; row += 6) for (let bx = (row % 12 ? -3 : 0); bx < T; bx += 6) {
    const x = X + Math.max(0, bx), w = Math.min(5, T - Math.max(0, bx), 5 + bx);
    if (w > 0) { px(g, x, Y + row, w, 5, '#a89c88'); px(g, x + 1, Y + row + 1, Math.max(0, w - 2), 3, '#8e8270'); px(g, x, Y + row, w, 1, '#c4b8a4'); }
  }
  for (const side of sides) lip(g, X, Y, side, [L, '#d88aa0', CORAL, L]);
}

/* ---------- page textures ---------- */
function textures() {
  return {
    brick: textureUrl(32, 16, (g, r) => { // reef rock in blocks
      px(g, 0, 0, 32, 16, '#2a3a44');
      for (let y = 0; y < 16; y += 4) for (let x = (y % 8 ? -4 : 0); x < 32; x += 8) {
        const c = mix('#5a7480', r() < .5 ? '#000000' : '#ffffff', r() * .12);
        px(g, x + 1, y + 1, 6, 2, c); px(g, x + 1, y + 1, 6, 1, light(c, .12));
      }
    }),
    wood: textureUrl(64, 32, (g, r) => { // a bleached teak deck
      for (let y = 0; y < 32; y += 8) {
        const c = mix('#a89a7e', r() < .5 ? '#000000' : '#ffffff', r() * .08), joint = (r() * 60) | 0;
        px(g, 0, y, 64, 8, c); px(g, 0, y, 64, 1, light(c, .16)); px(g, 0, y + 7, 64, 1, '#5a5040');
        for (let k = 0; k < 5; k++) px(g, (r() * 52) | 0, y + 2 + ((r() * 4) | 0), 3 + ((r() * 9) | 0), 1, dark(c, .12));
        px(g, joint, y, 1, 7, '#5a5040');
      }
    }),
    board: textureUrl(64, 32, (g, r) => { // deep-sea blue boards
      for (let y = 0; y < 32; y += 8) {
        const c = mix('#123a52', r() < .5 ? '#000000' : '#ffffff', r() * .07);
        px(g, 0, y, 64, 8, c); px(g, 0, y, 64, 1, light(c, .12)); px(g, 0, y + 7, 64, 1, '#061a26');
      }
    }),
    paper: textureUrl(32, 32, (g, r) => { // a waterproof slate, faintly sandy
      px(g, 0, 0, 32, 32, '#f2f4ee');
      for (let k = 0; k < 40; k++) px(g, (r() * 31) | 0, (r() * 31) | 0, 1 + ((r() * 3) | 0), 1, '#e2e6dc');
    }),
  };
}

const palette = () => ({ o: L, w: '#ffffff', k: '#1b1b22', y: '#ffd23f', s: '#cfd6de', b: '#4fb4ff', r: '#ef5a43', g: '#a8f4ff', e: CORAL, n: SAND, a: WATER });
/* ---------- fixers ---------- */
function fixer(g, c, time, on) { // a dive ladder: the diver's mask hangs on it while they are home; while they are out the dive flag flies
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)');
  px(g, 4, 19, 16, 4, L); px(g, 5, 20, 14, 2, '#3a8aa0'); px(g, 5, 20, 14, 1, WATER_HI); // the water at its foot
  for (const x of [6, 13]) { px(g, x, 2, 3, 18, L); px(g, x + 1, 2, 1, 18, PVC); }
  for (let y = 5; y < 19; y += 4) { px(g, 7, y, 7, 2, L); px(g, 8, y, 5, 1, '#cfd6de'); }
  px(g, 16, 2, 2, 12, L); // the flag's staff
  if (on) { const w = step(time, 3, 2); px(g, 17, 3, 6 - w, 5, L); px(g, 18, 4, 4 - w, 3, '#e8322a'); px(g, 18 + (w ? 0 : 1), 4 + (w ? 1 : 0), 2, 1, '#ffffff'); }
  else { px(g, 2, 8, 6, 4, L); px(g, 3, 9, 4, 2, '#5ac8e8'); px(g, 3, 9, 4, 1, '#ffffff'); } // the mask on its hook
}
function rebooter(g, c, time, on) { // a dosing pump: a pump head on a jug of kalkwasser, dripping into the water while the diver is out
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)');
  px(g, 3, 8, 10, 14, L); px(g, 4, 9, 8, 12, '#e8f0f2'); px(g, 4, 9, 8, 1, '#ffffff'); px(g, 4, 15, 8, 6, '#cfe0e4'); // the jug of limewater
  px(g, 6, 5, 4, 4, L); px(g, 7, 6, 2, 2, PVC);
  px(g, 13, 10, 9, 8, L); px(g, 14, 11, 7, 6, '#3a5a6a'); px(g, 15, 12, 3, 3, on ? (step(time, 3, 2) ? '#8dff96' : '#2a6a3a') : '#2a6a3a'); // the pump head and its lamp
  px(g, 9, 4, 9, 1, L); px(g, 17, 4, 1, 6, L); // the tube
  px(g, 13, 19, 9, 3, L); px(g, 14, 20, 7, 1, WATER);
  if (on) px(g, 19, 18 - step(time, 4, 3), 1, 1, WATER_HI); // a drip
}
const TRIP = ['00100', '00100', '01110', '01110', '11111', '11111', '01110']; // a drop: calcium run short
const DIVER = ['...oooo...', '..okkkko..', '.oyyyyyyo.', '.oybbbbyo.', '.oyyyyyyo.', '..okkkko..', '.onkkkkno.',
  'okkkrrkkko', '.okkkkkko.', '.okkookko.', 'oyyo..oyyo']; // hood, mask, a yellow tank and fins
const HELPER_INK = { figure: DIVER, n: '#ffd23f', y: '#ffd23f', s: '#e0a878', e: '#1b1210', b: '#5ac8e8', B: '#2a5a7a', k: '#1e2a3a', r: '#e8322a', m: PVC, l: '#ffffff' };

A.addSkin('reef', {
  cacheArt: ['#3e96a8', ['..........', '.oooooooo.', 'ollllllllo', 'omgmmmmgmo', 'omlgmlgmoo', 'odmmmmdmdo', '.oddddddo.', '..oooooo..', '..........', '..........']],
  line: L, gold: '#ffb07a', glow: '#a8f4ff', ink: { e: CORAL, n: SAND, a: WATER },
  belt: { surface: '#2a7a9a', chevron: '#c8f4ff', rail: '#d8e0e4', railHi: '#ffffff' },
  deck: ['#e8d4a0', '#7a6a52'],
  items: ITEMS, shapes: SHAPES,
  body, bigBody, hatch, looks: LOOKS, trim: TRIM,
  buyer, seller, lift, split, sorter, scrubber, generator, depot, solar, partition, crate, fixer, rebooter, trip: TRIP,
  helpers: { walker: K.walker, claw: K.claw, drone: K.drone, ink: HELPER_INK }, boom: [PVC, '#2a5a7a'], // a diver, a lift bag's arm, an ROV
  person: { rows: PERSON, shirts: SHIRTS, mat: '#123a4a', visor: '#5ac8e8' },
  coin: COIN, flask: SCOPE, spark: SPARK,
  floors: FLOORS, wall, textures, haze: [70, 130, 80],
  steam: { grate: '#1a4a5a', puff: '#a8f4ff', pipe: '#d8e0e4', core: '#5ac8e8' }, // an upwelling and its conduits
});
})(typeof globalThis !== 'undefined' ? globalThis : this);
