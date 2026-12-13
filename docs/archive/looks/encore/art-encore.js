/* Encore, the music skin: a band's kit, from a bedroom to an arena, turning hums and beats into songs, albums and a
   world tour. Its kit is road cases in black tolex with aluminium edging and corner caps, a coloured front panel and
   a lit screen for the hatch: nothing on the floor is drawn as a building of its own. It registers with art.js
   (addSkin) and draws with its helpers; see INDUSTRIAL in art.js. */
(function (root) {
'use strict';
const A = root.FFArt || require('./art.js');
const K = A.kit, { T, px, rows, light, dark, mix, step, corners, item, textureUrl, liftLabel, lip, F, TIERS } = K;
const L = '#120e14', TOLEX = '#24202a', ALU = '#c8ccd4', ALU_LO = '#8a8e98', RED = '#e8243c', AMBER = '#ffb43a', CREAM = '#f4ecdc',
  CABLE = '#2a2630', GLOW = '#ffe08a';

/* ---------- goods: [shape, colour]; e is stage red, n amber, a spotlight cream ---------- */
const SHAPES = {
  clef: ['...ooloo..', '...ololo..', '...ololo..', '..oolloo..', '.oolloo...', 'oololloo..', 'oloololo..', 'oloololo..', 'oolllloo..', '.oolloo...'],
  rest4: ['..ooooo...', '..owowo...', '..owowo...', '..owwwo...', '..ooowo...', 'oo..ooo.oo', 'looooooool', 'lmmmmmmmml', 'lmmmmmmmml', 'looooooool'],
  rest2: ['oooooooooo', 'lloolollol', 'lmmmoolmmm', 'oooloooolo', '.oloo.oloo', 'oolo.oolo.', 'oloo.oloo.', 'olo..olo..', 'ooo..ooo..', '..........'],
  rest1: ['oooo..ooo.', 'olloooolo.', 'ollloollo.', 'oollllmoo.', '.ooooloo..', '...ollo...', '..ooloo...', '..ollo....', '..oloo....', '..ooo.....'],
  wrong: ['....oooo..', '....olloo.', '....olmloo', '....olomlo', 'oooooloolo', 'oeooeloooo', 'ooeeooo...', 'ooeeoo....', 'oeooeo....', 'oooooo....'],
  synth: ['..........', 'oooooooooo', 'ommmmmmmmo', 'omwmymmbmo', 'owkkwkkkwo', 'owkkwkkkwo', 'owswswsswo', 'owswswsswo', 'oooooooooo', '..........'],
  pencil: ['......oooo', '.....ooeee', '....ooeeeo', '...oolmdoo', '..oolmdoo.', '.oolmdoo..', 'oolmdoo...', 'oaaaoo....', 'okooo.....', 'ooo.......'],
  hum: ['......oo..', '...oo..lo.', '....lo..lo', '.oo..lo.lo', 'olmo.mo.mo', 'omdo.mo.mo', '.oo..do.do', '....do..do', '...oo..do.', '......oo..'],
  drum: ['..........', '.k......k.', '..k....k..', '..oooooo..', '.owwwwwwo.', 'olwwwwwwmo', 'oommmmmmoo', 'omdmdmdmdo', 'ommmmmmmdo', '.oooooooo.'],
  zigzag: ['..........', '.o.....o..', 'olo...olo.', 'omlo.olmo.', '.omloldmo.', '..omlmo.o.', '..omdmo.lo', '...odo.olo', '....o..oo.', '..........'],
  bulb: ['...oooo...', '..ollllo..', '.ollwwllo.', '.olwllmlo.', '.ollmmmmo.', '..ommmmo..', '...ommo...', '...osso...', '...osso...', '....oo....'],
  mic: ['..oooooo..', '.oossssoo.', '.oswkskso.', '.osksksko.', '.osskskso.', '.oossssoo.', '..omllmo..', '..oolmoo..', '...omdo...', '...oooo...'],
  horn: ['.......ooo', '.oooooooll', '.owowowolm', 'oolllllolm', 'llllllllmm', 'oommmmmomm', '.ooooooodd', '.......ooo', '..........', '..........'],
  record: ['..oooooo..', '.okkkkkko.', 'okkskkkkko', 'okkmmmmkko', 'okkmwwmkko', 'okkmwwmkko', 'okkmmmmkko', 'okkkkkskko', '.okkkkkko.', '..oooooo..'],
  tape: ['..........', '.oo....oo.', 'okko..okko', '.ookooko..', '...okko...', '..okooko..', '.okoo.oko.', 'oko....oko', '.o......o.', '..........'],
  note: ['....ooo...', '....ollo..', '....olmlo.', '....oloolo', '....olo.oo', '....olo...', '.oooolo...', 'olllllo...', 'ommmmdo...', '.ooooo....'],
  slip: ['..........', '..........', 'oooooooooo', 'owwwwwwwwo', 'owkkkwkkwo', 'owwwwwwwwo', 'owkkwkkkwo', 'oooooooooo', '..........', '..........'],
  pad: ['..........', '.oooooooo.', '.ollollmo.', '.ollollmo.', '.oooooooo.', '.ollollmo.', '.ommommdo.', '.oooooooo.', '..........', '..........'],
  notes: ['..oooooooo', '..ollllllo', '..ommmmmmo', '..oloooolo', '..olo..olo', '..olo..olo', '.oolo.oolo', 'ollloolllo', 'ommdoommdo', '.ooo..ooo.'],
  hook: ['..oooooooo', '..ollllllo', '..oooooooo', '..ollllllo', '..oloooolo', '..olo..olo', '.oolo.oolo', 'ollloolllo', 'ommdoommdo', '.ooo..ooo.'],
  couplet: ['..........', 'oooooooooo', 'owwwwwwwwo', 'owkkkkkwwo', 'owwwwwwwwo', 'owkkkkwwwo', 'owwwwwwwwo', 'owkkkkkkwo', 'oooooooooo', '..........'],
  box: ['..........', '.ooooooo..', '.olllllmo.', '.olkkkklmo', '.olkwwklmo', '.olkkkklmo', '.olllllmmo', '.ommmmmmdo', '.oooooooo.', '..........'],
  pick: ['..........', '.oooooooo.', 'olllllllmo', 'olwlllllmo', '.ollllmmo.', '.olllmmdo.', '..ollmdo..', '..ommdo...', '...odo....', '....o.....'],
  eight: ['...oooo...', '..olllmo..', '.olo..omo.', '.omo..omo.', '..olmmdo..', '.olo..omo.', '.omo..odo.', '.omo..odo.', '..ommddo..', '...oooo...'],
  sheet: ['oooooooooo', 'owwwwwwwwo', 'okkkkkkkko', 'owwwwkwwwo', 'okkkkkokko', 'owwwwwwwwo', 'okkkkkkkko', 'owwkwwwwwo', 'okokkkkkko', 'oooooooooo'],
  chord: ['.....oloo.', '.ooooolloo', '.olllllolo', '.ommmdlooo', '.ooooolo..', '.olllllo..', '.ommmdlo..', '.ooooolo..', '.olllllo..', '.ommmdoo..'],
  score: ['oooooooooo', 'owwwwwwwwo', 'okkkokkkko', 'owwwowwowo', 'okkoookoko', 'owoowwooow', 'okookkooko', 'owwwwwwwwo', 'ommmmmmmmo', 'oooooooooo'],
  disc: ['..oooooo..', '.olllllmo.', 'ollwwllmmo', 'olwlmmlmmo', 'ollmkkmmdo', 'olmmkkmddo', 'olmmmmmmdo', 'ommmmmmddo', '.oddddddo.', '..oooooo..'],
  sleeve: ['..........', 'oooooooo..', 'olllllloo.', 'olwllloko.', 'olllllokko', 'olllllokwo', 'olllllokko', 'ommmmmoko.', 'oooooooo..', '..........'],
  ep: ['....oooo..', '...okkkko.', '..okkkkkko', 'oooooookko', 'olllllloko', 'olwlllloko', 'olllllloo.', 'ollllmmo..', 'ommmmmdo..', 'oooooooo..'],
  album: ['oooooooooo', 'onnnnnnnno', 'onnollonno', 'onollmmono', 'onolmmdono', 'onnommonno', 'onnnoonnno', 'oeeeeeeeeo', 'oeeeeeeeeo', 'oooooooooo'],
  cup: ['..w..w....', '...w..w...', '..w..w....', 'oooooooo..', 'olllllmooo', 'olwwwwmo.o', 'olllllmo.o', 'ommmmmdooo', '.oooooo...', 'oooooooo..'],
  mag: ['oooooooo..', 'oeeeeeeeo.', 'oewwwwweo.', 'oellllleoo', 'oelmmmmeoo', 'oelmkkmeoo', 'oewwwwweoo', 'oekkkwkeo.', 'oooooooooo', '..........'],
  book: ['..........', '.ooooooo..', 'olllllllo.', 'olwwwwwmoo', 'olwkkkwmoo', 'olwwwwwmoo', 'olllllllmo', 'ommmmmmmdo', 'owwwwwwwwo', 'oooooooooo'],
  fanfare: ['w.......oo', '.w.....olo', '......olmo', 'ooooooommo', 'ossssslmmo', 'ommmmmlmmo', 'ooooooommo', '......olmo', '.w.....olo', 'w.......oo'],
  worm: ['..........', '.......oo.', '......olko', '.oo..olmmo', 'olmo.olmo.', 'ommlolmo..', '.ommmmdo..', '..oommo...', '....oo....', '..........'],
  baton: ['.........o', '........ow', '.......ow.', '......ow..', '.....ow...', '....ow....', '..ooo.....', '.olmo.....', '.omdo.....', '..oo......'],
  radio: ['......o...', '.......o..', 'oooooooooo', 'ollllllllo', 'okkkoyyymo', 'okwkoyoymo', 'okkkoyyymo', 'ommmmmmmdo', 'oooooooooo', '.o......o.'],
  flame: ['....o.....', '...olo....', '...olo.o..', '..ollmoyo.', '.olylmoyo.', '.olyymmlo.', 'olyywymmo.', 'olywwymdo.', '.ommmmdo..', '..oooooo..'],
  star: ['....oo....', '....oo....', '...olmo...', 'oooolmoooo', 'olllwllmmo', '.olllmmdo.', '..ollmmo..', '.olmooomo.', '.omo..omo.', '.oo....oo.'],
  globe: ['..oooooo..', '.ollbbbbo.', 'olllbbblbo', 'olbbllbbbo', 'obbblllbbo', 'obbbblbbbo', 'obllbbbbdo', 'obblbbbddo', '.obbbbddo.', '..oooooo..'],
};
const ITEMS = {
  iron_ore: ['hum', '#f4e8c8'], copper_ore: ['drum', '#e8543a'], coal: ['zigzag', '#8a6ad8'], sand: ['pencil', '#ffc040'],
  gold_ore: ['bulb', '#ffe27a'], bauxite: ['mic', '#9aa0aa'], lithium: ['synth', '#5ad8e8'], titanium_ore: ['horn', '#e8b84a'],
  rare_earth: ['record', '#e86a3a'], slag: ['tape', '#6a5a48'], scrap: ['wrong', '#9a8ea0'],
  iron_ingot: ['note', '#ff8aa8'], copper_ingot: ['rest1', '#ff9a4a'], glass: ['slip', '#e4dcc8'], gold_ingot: ['bulb', '#ffc83a'],
  aluminium: ['pad', '#7ac8f0'], plate: ['notes', '#ff6a8a'], wire: ['rest2', '#ff8a3a'], gear: ['hook', '#e8e0f0'],
  lens: ['couplet', '#d8d0bc'], foil: ['box', '#6ab0e8'], steel: ['pick', '#c84ae8'], beam: ['eight', '#a86ae8'],
  motor: ['rest4', '#f0a050'], circuit: ['sheet', '#efe6d0'], cell: ['record', '#4ac8d8'], chip: ['chord', '#ff5a7a'],
  engine: ['score', '#e8dcc0'], sensor: ['clef', '#ff7aa8'], computer: ['disc', '#d8dce8'], drone: ['sleeve', '#ff7a4a'],
  robot: ['ep', '#5ab8f0'], satellite: ['album', '#e84a6a'], flux: ['cup', '#8a5a3a'], assay_report: ['paper', '#f4ecd8'],
  stress_report: ['mag', '#ff6a5a'], dossier: ['book', '#5a7ae8'], titanium: ['fanfare', '#ffd04a'], magnet: ['worm', '#ff9ad8'],
  frame: ['baton', '#f4f0e8'], servo: ['radio', '#e86a4a'], fuel: ['flame', '#ff7a2a'], thruster: ['star', '#ffd84a'],
  avionics: ['disc', '#ffd23f'], rocket: ['globe', '#4ad890'],
};
// A plectrum coin at the merch stand, headphones at the labs, and a coin for each sale.
const COIN = ['..oooooo..', '.oyyyyyyo.', 'oyyyeeyyyo', 'oyyeyyeyyo', 'oyyyyyeyyo', '.oyyyyeyo.', '.oyyyeyyo.', '..oyeeeo..', '...oyyo...', '....oo....'];
const PHONES = ['...oooo...', '..okkkko..', '.oko..oko.', '.oko..oko.', 'ooko..okoo', 'orro..orro', 'orro..orro', 'orro..orro', 'oooo..oooo', '..........'];
const SPARK = ['..ooo..', '.oyyyo.', 'oyywyyo', 'oywwwyo', 'oyywyyo', '.oyyyo.', '..ooo..'];

/* ---------- bodies: road cases in black tolex, aluminium edging and corner caps, a coloured front ---------- */
function body(g, c) {
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.35)'); px(g, 23, 3, 1, 20, 'rgba(0,0,0,.35)');
  px(g, 2, 1, 20, 22, L); px(g, 1, 2, 22, 20, L);
  px(g, 2, 2, 20, 20, TOLEX);
  px(g, 4, 4, 16, 16, c); px(g, 4, 4, 16, 1, light(c, .25)); px(g, 4, 19, 16, 1, dark(c, .3)); // the front panel
  px(g, 2, 2, 20, 1, ALU); px(g, 2, 21, 20, 1, ALU_LO); px(g, 2, 2, 1, 20, ALU); px(g, 21, 2, 1, 20, ALU_LO); // the edging
  corners((x, y) => { px(g, x, y, 3, 3, ALU); px(g, x + (x > 12 ? 0 : 1), y + (y > 12 ? 0 : 1), 2, 2, ALU_LO); px(g, x + 1, y + 1, 1, 1, '#ffffff'); });
}
function bigBody(g, c, W, H) {
  px(g, 3, H - 1, W - 4, 1, 'rgba(0,0,0,.35)'); px(g, W - 1, 3, 1, H - 4, 'rgba(0,0,0,.35)');
  px(g, 2, 1, W - 4, H - 2, L); px(g, 1, 2, W - 2, H - 4, L);
  px(g, 2, 2, W - 4, H - 4, TOLEX);
  px(g, 4, 4, W - 8, H - 8, c); px(g, 4, 4, W - 8, 1, light(c, .25)); px(g, 4, H - 5, W - 8, 1, dark(c, .3));
  px(g, 2, 2, W - 4, 1, ALU); px(g, 2, H - 3, W - 4, 1, ALU_LO); px(g, 2, 2, 1, H - 4, ALU); px(g, W - 3, 2, 1, H - 4, ALU_LO);
  for (const [x, y] of [[2, 2], [W - 5, 2], [2, H - 5], [W - 5, H - 5]]) { px(g, x, y, 3, 3, ALU); px(g, x + 1, y + 1, 1, 1, '#ffffff'); }
}
// A lit screen in a bezel: the product shows in it.
function hatch(g, c) {
  px(g, 5, 4, 14, 14, L); px(g, 6, 5, 12, 12, c); px(g, 6, 5, 12, 1, light(c, .35));
  for (let y = 7; y < 17; y += 2) px(g, 6, y, 12, 1, dark(c, .08)); // scan lines
}

/* ---------- each kit's life: in its side columns or its corners ---------- */
const SIDES = [2, 19];
const vu = col => (g, t, on) => { // VU meters bouncing up each side
  for (const [x, k] of [[2, 0], [19, 1]]) {
    px(g, x, 6, 3, 13, L);
    const lvl = on ? 3 + (step(t, 7, 9) * (k ? 5 : 3) + k * 2) % 9 : 1;
    for (let j = 0; j < lvl; j++) px(g, x + 1, 17 - j, 1, 1, j > 8 ? RED : j > 6 ? AMBER : col);
  }
};
const lamps = col => (g, t, on) => { // three LEDs down each side, chasing
  const f = on ? step(t, 6, 3) : -1;
  for (const x of SIDES) for (let j = 0; j < 3; j++) { px(g, x, 7 + j * 4, 3, 3, L); px(g, x + 1, 8 + j * 4, 1, 1, f === j ? col : dark(col, .6)); }
};
const knobs = col => (g, t, on) => { // knobs turning down each side
  const f = on ? step(t, 3, 4) : 0;
  for (const x of SIDES) for (const y of [7, 13]) {
    px(g, x, y, 3, 3, L); px(g, x + 1, y + 1, 1, 1, col);
    const k = (f + (y > 10 ? 2 : 0)) % 4; px(g, x + [1, 2, 1, 0][k], y + [0, 1, 2, 1][k], 1, 1, '#ffffff');
  }
};
const notes = col => (g, t, on) => { // notes drifting up each side
  for (const [x, k] of [[2, 0], [19, 1]]) {
    if (!on) { px(g, x + 1, 15, 1, 2, col); continue; }
    const y = 17 - ((step(t, 4, 11) + k * 5) % 11);
    px(g, x, y + 1, 2, 2, col); px(g, x + 1, y - 2, 1, 3, L); px(g, x + 2, y - 2, 1, 1, L);
  }
};
const strings = col => (g, t, on) => { // strings down each side, humming while played
  const f = on ? step(t, 12, 2) : 0;
  for (const x of SIDES) { px(g, x, 5, 3, 1, L); px(g, x, 18, 3, 1, L); for (let j = 0; j < 3; j += 2) for (let y = 6; y < 18; y++) px(g, x + j + (f && j && y > 8 && y < 15 ? -1 : 0), y, 1, 1, f && y > 8 && y < 15 ? light(col, .4) : col); }
};
const reels = col => (g, t, on) => { // tape reels turning in the corners
  const f = on ? step(t, 8, 4) : 0;
  for (const [x, y] of [[2, 5], [19, 5], [2, 15], [19, 15]]) {
    px(g, x, y, 3, 3, L); px(g, x + 1, y + 1, 1, 1, col);
    px(g, x + [1, 2, 1, 0][f], y + [0, 1, 2, 1][f], 1, 1, light(col, .4));
  }
};
const sticks = col => (g, t, on) => { // drumsticks tapping on a pad at each side
  const up = on ? step(t, 6, 2) : 1;
  for (const [x, k] of [[2, 0], [19, 1]]) {
    const hit = (up + k) % 2;
    px(g, x, 16, 3, 2, L); px(g, x, 16, 3, 1, col);
    px(g, x + 1, 8 + (hit ? 4 : 0), 1, 4, '#e8c890'); px(g, x + 1, 8 + (hit ? 4 : 0), 1, 1, '#ffffff');
    if (hit && on) px(g, x + (k ? -1 : 3), 15, 1, 1, '#ffffff');
  }
};
const cones = col => (g, t, on) => { // speaker cones pumping down each side
  const p = on ? step(t, 5, 2) : 0;
  for (const x of SIDES) for (const y of [6, 13]) {
    px(g, x, y, 3, 4, L); px(g, x, y + 1 - p, 3, 2 + p, dark(col, .3)); px(g, x + 1, y + 1, 1, 2, col);
  }
};
const faders = col => (g, t, on) => { // faders sliding in their slots
  for (const [x, k] of [[2, 0], [19, 1]]) {
    px(g, x + 1, 6, 1, 12, L);
    const y = 7 + (on ? [0, 3, 7, 9, 5, 2][(step(t, 2, 6) + k * 3) % 6] : 6);
    px(g, x, y, 3, 2, L); px(g, x, y, 3, 1, col);
  }
};
const keys = col => (g, t, on) => { // piano keys down each side, pressed in turn
  const f = on ? step(t, 5, 6) : -1;
  for (const x of SIDES) for (let j = 0; j < 6; j++) {
    const y = 6 + j * 2;
    px(g, x, y, 3, 2, L); px(g, x, y, f === j ? 2 : 3, 1, f === j ? col : '#f4f0e8');
    if (j % 3 !== 2) px(g, x, y + 1, 2, 1, '#1b1b22');
  }
};
const vinyl = col => (g, t, on) => { // records spinning in the corners
  const f = on ? step(t, 10, 4) : 0;
  corners((x, y) => { px(g, x, y + 3, 3, 3, L); px(g, x + 1, y + 4, 1, 1, col); px(g, x + [0, 2, 2, 0][f], y + 3 + [0, 0, 2, 2][f], 1, 1, '#5a5468'); });
};
const flames = col => (g, t, on) => { // flame jets flickering at each side
  for (const x of SIDES) {
    px(g, x, 16, 3, 2, L); px(g, x, 16, 3, 1, '#5a5468');
    if (!on) continue;
    const h = 4 + step(t, 9, 4);
    px(g, x, 16 - h, 3, h, col); px(g, x + 1, 16 - h + 1, 1, h - 1, AMBER); px(g, x + 1, 15, 1, 1, '#ffffff');
  }
};
const spots = col => (g, t, on) => { // spotlights in the top corners, beams falling down each side
  const f = on ? step(t, 2, 2) : 0;
  for (const x of SIDES) {
    px(g, x, 5, 3, 3, L); px(g, x + 1, 6, 1, 1, on ? '#ffffff' : dark(col, .4));
    if (on) for (let y = 8; y < 18; y++) px(g, x + ((y + f) % 3 === 0 ? 1 : 0) + (y > 12 ? 1 : 0), y, 1, 1, col);
  }
};
const steam = col => (g, t, on) => { // cups at each side, steam curling up
  for (const [x, k] of [[2, 0], [19, 1]]) {
    px(g, x, 15, 3, 3, L); px(g, x, 15, 3, 1, col);
    if (on) for (let j = 0; j < 2; j++) { const y = 13 - ((step(t, 3, 6) + j * 3 + k) % 6); px(g, x + ((y + j) % 2) + 0, y, 1, 1, '#f4f0e8'); }
  }
};
const twinkle = col => (g, t, on) => { // stars twinkling in the corners
  const f = on ? step(t, 4, 4) : -1;
  corners((x, y, k) => { px(g, x + 1, y + 3, 1, 3, k === f ? '#ffffff' : col); px(g, x, y + 4, 3, 1, k === f ? '#ffffff' : col); });
};
const eq = col => (g, t, on) => { // graphic-equalizer bars up each side
  for (const [x, k] of [[2, 0], [19, 1]]) for (let j = 0; j < 3; j++) {
    const h = on ? 2 + ((step(t, 6, 8) + j * 3 + k * 5) * 7) % 10 : 2;
    px(g, x + j, 18 - h, 1, h, j === 1 ? light(col, .3) : col);
  }
};
const cables = col => (g, t, on) => { // patch cables swinging from jacks down each side
  const s = on ? step(t, 2, 2) : 0;
  for (const x of SIDES) {
    for (const y of [6, 11]) { px(g, x, y, 3, 2, L); px(g, x + 1, y, 1, 1, ALU); }
    for (let y = 8; y < 18; y++) px(g, x + 1 + (y > 12 ? (s ? 1 : -1) * (y % 2) : 0), y, 1, 1, col);
  }
};
const banner = (a, b) => g => { // a band banner in two colours
  for (let x = 4; x < 20; x++) for (let y = 4; y < 7; y++) px(g, x, y, 1, 1, (x >> 1) % 2 ? a : b);
  px(g, 4, 7, 16, 1, 'rgba(0,0,0,.25)');
};

const LOOKS = {
  smelter: ['#913b91', '#502050', keys('#ff8aa8')], blast: ['#913b3b', '#502020', cones('#ff6a3a')], crucible: ['#91583b', '#503020', sticks('#e8543a')],
  kiln: ['#91913b', '#505020', faders('#ece4d0')], refinery: ['#91743b', '#504020', twinkle('#ffe27a')], electro: ['#3b7491', '#204050', vu('#7ac8f0')],
  crusher: ['#91613b', '#503520', reels('#6a5a48')], recycler: ['#3b3b91', '#202050', knobs('#9a8ea0')], press: ['#923a50', '#50202c', strings('#ff6a8a')],
  drawer: ['#9e662e', '#54381c', lamps('#ff8a3a')], cutter: ['#3b3b91', '#202050', reels('#e8e0f0')], grinder: ['#91743b', '#504020', notes('#d8d0bc')],
  roller: ['#2d6f9f', '#1c3d54', lamps('#6ab0e8')], beammill: ['#583b91', '#302050', reels('#a86ae8')], converter: ['#7e3399', '#451c54', cones('#c84ae8')],
  winder: ['#966136', '#52351e', eq('#f0a050')], etcher: ['#91793b', '#504320', cables('#efe6d0')], chipfab: ['#993355', '#541c2f', notes('#ff5a7a')],
  cellplant: ['#378795', '#1e4a52', vinyl('#4ac8d8')], bench: ['#913b66', '#502038', lamps('#ff7aa8')], motorshop: ['#3b3b91', '#202050', keys('#e8dcc0')],
  compute: ['#3b5191', '#202d50', faders('#d8dce8')], dronebay: ['#994e33', '#542b1c', reels('#ff7a4a')], robotshop: ['#336999', '#1c3a54', vu('#5ab8f0')],
  satbay: ['#9e2e4a', '#541c2a', vinyl('#e84a6a')], fluxmill: ['#915c3b', '#503320', steam('#8a5a3a')], washer: ['#91603b', '#503520', steam('#c87a4a')],
  assaylab: ['#91783b', '#504220', notes('#f4ecd8')], stresslab: ['#91423b', '#502420', eq('#ff6a5a')], analytics: ['#3b4d91', '#202a50', vinyl('#5a7ae8')],
  tifurnace: ['#997e33', '#54451c', cones('#ffd04a')], magnetizer: ['#913b72', '#50203f', twinkle('#ff9ad8')], welder: ['#91663b', '#503820', knobs('#f4f0e8')],
  fuelplant: ['#9e512e', '#542e1c', flames('#ff7a2a')], servoline: ['#914c3b', '#502a20', cables('#e86a4a')], thrusterworks: ['#977e35', '#53451d', spots('#ffd84a')],
  avionics: ['#978735', '#534a1d', sticks('#ffd23f')], rocketyard: ['#3b916a', '#20503a', spots('#4ad890')],
  center: ['#91703b', '#503e20', notes('#ffb43a')], bigsell: ['#913b51', '#50202d', banner(RED, CREAM)], biglab: ['#3b3b91', '#202050', eq('#9ae8f4')],
  lab: ['#3b3b91', '#202050', knobs('#9ae8f4')],
};

/* ---------- the special buildings ---------- */
const TRIM = ['#8a8e98', '#e4dcc8', '#4ad890', '#ffd23f', '#ff5a7a', '#ffffff']; // a voice memo's deal, worst to best
function buyer(g, c, time, on) { // a voice memo: a phone on a stand recording, the idea dropping onto its screen
  const trim = TRIM[c.g || 0];
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.35)'); px(g, 23, 3, 1, 20, 'rgba(0,0,0,.35)');
  px(g, 5, 1, 14, 22, L); px(g, 4, 2, 16, 20, L);
  px(g, 5, 2, 14, 20, '#2a2a32'); px(g, 5, 2, 14, 1, '#4a4a58');
  px(g, 6, 4, 12, 13, '#101018'); // the screen
  const drop = on ? step(time, 10, 5) : 4;
  item(g, c.ore, 12, 6 + drop);
  for (let x = 6; x < 18; x++) px(g, x, 16 - ((x * 7 + (on ? step(time, 8, 5) : 0)) % 3), 1, 1, RED); // the waveform
  px(g, 6, 4, 12, 1, trim);
  px(g, 10, 19, 4, 2, on ? RED : '#5a5468'); px(g, 11, 19, 2, 1, on ? '#ff9aa8' : '#7a7488'); // the record button
  for (let k = 0; k < (c.g || 0); k++) { const x = [1, 20, 1, 20, 1][k], y = [4, 4, 9, 9, 14][k]; px(g, x, y, 3, 3, L); px(g, x + 1, y + 1, 1, 1, trim); }
}
function seller(g, c, time) { // a merch stand: a band T-shirt on a table under a red-and-cream banner, and the takings
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.35)');
  px(g, 2, 1, 20, 22, L); px(g, 1, 2, 22, 20, L); px(g, 2, 2, 20, 20, TOLEX);
  for (let x = 2; x < 22; x++) for (let y = 2; y < 6; y++) px(g, x, y, 1, 1, (x >> 1) % 2 ? RED : CREAM);
  px(g, 2, 6, 20, 1, 'rgba(0,0,0,.3)'); px(g, 2, 19, 20, 3, ALU_LO); px(g, 2, 19, 20, 1, ALU);
  rows(g, COIN, palette(), 7, 8);
  if (Math.floor(time * 2) % 4 === 0) px(g, 9, 10, 1, 2, '#ffffff');
}
function lift(g, c, time) { // a snake: a multicore drum, signal running down it, the venue's number on its stage box
  const up = c.t === 'lift', base = up ? '#5a2a3a' : '#2a4a3a';
  body(g, base);
  px(g, 9, 5, 6, 14, L); px(g, 10, 5, 4, 14, CABLE);
  const f = step(time || 0, 6, 6);
  for (let k = 0; k < 3; k++) px(g, 11 + (k % 2), (up ? 17 - ((f + k * 2) % 12) : 6 + ((f + k * 2) % 12)), 1, 1, up ? AMBER : '#4ad890');
  liftLabel(g, c, CREAM);
}
function split(g) { // a Y-cable: a moulded junction with a jack on every side
  px(g, 3, 9, 18, 6, L); px(g, 9, 3, 6, 18, L);
  px(g, 4, 10, 16, 4, CABLE); px(g, 10, 4, 4, 16, CABLE); px(g, 4, 10, 16, 1, '#4a4654'); px(g, 10, 4, 1, 16, '#4a4654');
  px(g, 8, 8, 8, 8, L); px(g, 9, 9, 6, 6, ALU); px(g, 9, 9, 6, 1, '#ffffff'); px(g, 11, 11, 2, 2, L);
}
function sorter(g, c) { // a patch bay: a row of jacks in a rack panel, showing what it sends ahead
  px(g, 3, 3, 18, 18, L); px(g, 4, 4, 16, 16, '#2a2a32'); px(g, 4, 4, 16, 1, '#4a4a58');
  for (let x = 5; x < 19; x += 3) { px(g, x, 5, 2, 2, L); px(g, x, 17, 2, 2, L); px(g, x, 5, 1, 1, ALU); px(g, x, 17, 1, 1, ALU); }
  px(g, 7, 8, 10, 8, L); px(g, 8, 9, 8, 6, '#101018');
  if (c.mode === 'item') return item(g, c.item === F.WASTE ? 'slag' : c.item, 12, 12);
  rows(g, K.GEM, { o: L, c: TIERS[F.tierOf(c.min)].c, w: '#ffffff' }, 9, 9);
}
function scrubber(g, c, time, on) { // a foam panel: grey pyramid foam on a stand, soaking up the noise while it is fed
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.35)');
  px(g, 3, 2, 18, 18, L); px(g, 4, 3, 16, 16, '#4a4a58');
  for (let y = 3; y < 19; y += 4) for (let x = 4; x < 20; x += 4) { px(g, x, y, 4, 4, '#5a5a6a'); px(g, x, y, 2, 2, '#7a7a8c'); px(g, x + 2, y + 2, 2, 2, '#3a3a46'); }
  if (on) { const f = step(time, 6, 6); for (let k = 0; k < 3; k++) px(g, 2 + ((f + k * 2) % 6) * 3, 7 + k * 4, 1, 1, AMBER); } // noise drawn in
  px(g, 5, 20, 14, 2, L);
  for (let k = 0; k < F.SCRUB.hold; k++) px(g, 6 + k * 3, 20, 2, 1, k < (c.fx || 0) ? '#8a5a3a' : '#2a2630');
}
function generator(g, c, time, on) { // a feedback loop: an amp head with a cable looping back into it, its valves glowing
  body(g, '#3a2a22');
  px(g, 6, 6, 12, 8, L); px(g, 7, 7, 10, 6, '#2a2026');
  for (let x = 8; x < 17; x += 2) px(g, x, 8, 1, 4, '#4a3e44'); // the grille
  for (const x of [7, 11, 15]) px(g, x, 15, 2, 2, on ? [GLOW, AMBER, '#ff8a3a'][(step(time, 8, 3) + x) % 3] : '#4a3a30'); // valves
  for (let k = 0; k < 9; k++) px(g, 5 + Math.round(7 * (1 + Math.cos(k * .7))), 4 + Math.round(1.5 * Math.sin(k * .7)), 1, 1, '#1b1b22'); // the loop
  for (let k = 0; k < F.BURNERS.generator.hold; k++) px(g, 19, 6 + k * 3, 2, 2, k < (c.fx || 0) ? '#8a6ad8' : '#3a3440');
}
function depot(g, c, time, on) { // a tech table: guitars on a stand ready to swap in; one is out being restrung
  body(g, '#3a3436');
  px(g, 5, 17, 14, 2, L); px(g, 5, 17, 14, 1, ALU);
  const out = on ? step(time, 1.5, 3) : -1;
  [7, 12, 17].forEach((x, k) => {
    if (k === out) return;
    px(g, x - 1, 12, 3, 5, L); px(g, x - 1, 13, 3, 3, ['#e8243c', '#ffb43a', '#5ab8f0'][k]); px(g, x, 5, 1, 7, '#8a6a4a'); px(g, x, 5, 1, 1, ALU);
  });
  for (let k = 0; k < F.BURNERS.depot.hold; k++) px(g, 6 + k * 3, 20, 2, 1, k < (c.fx || 0) ? '#e8e0f0' : '#2a2630');
}
function solar(g, time) { // a bike dynamo: a bike on a stand, its back wheel always turning
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.35)');
  const f = step(time, 8, 4);
  for (const cx of [7, 17]) {
    px(g, cx - 5, 9, 10, 10, L); px(g, cx - 4, 10, 8, 8, '#3a3a46'); px(g, cx - 3, 11, 6, 6, L); px(g, cx - 1, 13, 2, 2, ALU);
    const s = cx > 12 ? f : 0; px(g, cx + [-3, 2, 2, -3][s], 11 + [0, 0, 5, 5][s], 1, 1, ALU);
  }
  px(g, 7, 7, 10, 2, L); px(g, 8, 7, 8, 1, RED); px(g, 11, 4, 3, 4, L); px(g, 12, 4, 1, 3, RED); // the frame and the saddle post
  px(g, 10, 3, 5, 2, L); px(g, 11, 3, 3, 1, '#4a4654');
}
function partition(g) { // a curtain: red velvet folds hanging floor to ceiling, where it can be pulled
  px(g, 0, 0, T, T, '#7a0e1e');
  for (let x = 0; x < T; x += 4) { px(g, x, 0, 2, T, '#9a1a2a'); px(g, x + 3, 0, 1, T, '#5a0814'); px(g, x, 0, 1, T, '#b8283a'); }
  px(g, 0, 0, T, 2, '#d8a83a'); px(g, 0, 2, T, 1, '#8a6420');
}
function crate(g) { // a stack of road cases
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.35)');
  for (const [y, h] of [[12, 10], [3, 9]]) {
    px(g, 2, y, 20, h, L); px(g, 3, y + 1, 18, h - 2, TOLEX); px(g, 3, y + 1, 18, 1, ALU); px(g, 3, y + h - 2, 18, 1, ALU_LO);
    for (const x of [3, 19]) px(g, x, y + 1, 2, 2, ALU);
    px(g, 10, y + (h >> 1) - 1, 4, 2, ALU_LO); px(g, 11, y + (h >> 1) - 1, 2, 1, '#ffffff');
  }
  px(g, 5, 6, 6, 3, CREAM); px(g, 6, 7, 4, 1, RED); // a stencilled label
}
// Musicians: spiky hair in their rank's colour, shades, and a jacket with a strap across it.
const PERSON = ['..............', '...o.oo.oo....', '..ohohhohho...', '..ohhhhhhhho..', '..ohwhhhhhho..', '..ohssssssho..', '..ovvvvvvvvo..', '..osssssssso..',
  '...ossmmsso...', '....oooooo....', '..oottttttoo..', '.otttttttggto.', '.ostttttggtso.', '.ostTttggtTso.', '.oooTTggTTooo.'];
const SHIRTS = ['#1e1a22', '#3a2a4a', '#5a1e2a', '#1e3a5a', '#2a4a2a', '#e8e0d0'];

/* ---------- floors and walls ---------- */
const speckle = (g, w, h, r, base, flecks, n) => { px(g, 0, 0, w, h, base); for (let k = 0; k < w * h / n; k++) px(g, (r() * w) | 0, (r() * h) | 0, 1, 1 + (r() < .3), flecks[(r() * flecks.length) | 0]); };
const boards = (g, w, h, r, base, joint, wide) => {
  for (let y = 0; y < h; y += wide) {
    const c = mix(base, r() < .5 ? '#000000' : '#ffffff', r() * .08);
    px(g, 0, y, w, wide, c); px(g, 0, y + wide - 1, w, 1, joint);
    for (let x = (r() * 40) | 0; x < w; x += 40 + ((r() * 30) | 0)) px(g, x, y, 1, wide - 1, joint);
  }
};
const tape = (g, w, h, r, col, n) => { for (let k = 0; k < w * h / n; k++) { const x = (r() * w) | 0, y = (r() * h) | 0; if (r() < .5) px(g, x, y, 6, 1, col); else px(g, x, y, 1, 6, col); } };
const FLOORS = [
  (g, w, h, r) => { // Bedroom: a worn rug over carpet
    speckle(g, w, h, r, '#6a4a6a', ['#5e425e', '#765276', '#644864'], 4);
    for (let y = 30; y < h; y += 70) for (let x = 20; x < w; x += 90) { px(g, x, y, 40, 26, '#74506e'); for (let k = 3; k < 26; k += 6) px(g, x, y + k, 40, 2, '#7e5a76'); }
  },
  (g, w, h, r) => { // Garage: oil-stained concrete
    speckle(g, w, h, r, '#8a8a86', ['#80807c', '#949490', '#868682'], 5);
    for (let k = 0; k < w * h / 2400; k++) { const x = (r() * w) | 0, y = (r() * h) | 0; px(g, x, y, 8, 5, '#6a6a68'); px(g, x + 2, y + 1, 5, 3, '#5e5e5c'); }
  },
  (g, w, h, r) => { // Rehearsal room: grey carpet tiles, gaffer tape marks
    speckle(g, w, h, r, '#5a5a62', ['#52525a', '#62626a', '#56565e'], 4);
    for (let x = 0; x < w; x += 16) px(g, x, 0, 1, h, '#4e4e56'); for (let y = 0; y < h; y += 16) px(g, 0, y, w, 1, '#4e4e56');
    tape(g, w, h, r, '#e8c84a', 900);
  },
  (g, w, h, r) => { // Studio: warm wood
    boards(g, w, h, r, '#a8784a', '#7a522e', 6);
  },
  (g, w, h, r) => { // Club: black and white chequers, scuffed
    for (let y = 0; y < h; y += 12) for (let x = 0; x < w; x += 12) px(g, x, y, 12, 12, ((x + y) / 12) % 2 ? '#2a2630' : '#d8d4cc');
    for (let k = 0; k < w * h / 300; k++) px(g, (r() * w) | 0, (r() * h) | 0, 2, 1, '#8a8690');
  },
  (g, w, h, r) => { // Festival field: trampled grass
    speckle(g, w, h, r, '#6a9a4a', ['#5e8e42', '#76a652', '#8aa858', '#9a8a5a'], 4);
  },
  (g, w, h, r) => { // Twin stages: black stage boards
    boards(g, w, h, r, '#2e2a30', '#1a171c', 8);
    tape(g, w, h, r, '#e8e4dc', 1400);
  },
  (g, w, h, r) => { // Arena: painted floor with court lines
    speckle(g, w, h, r, '#3a4a6a', ['#364462', '#3e5070', '#384866'], 6);
    for (let y = 40; y < h; y += 96) px(g, 0, y, w, 2, '#e8e4dc'); for (let x = 60; x < w; x += 120) px(g, x, 0, 2, h, '#e8e4dc');
  },
  (g, w, h, r) => { // Green room: green carpet, a scatter of set lists
    speckle(g, w, h, r, '#2e5a3e', ['#2a5238', '#346444', '#2c563c'], 4);
    for (let k = 0; k < w * h / 2600; k++) { const x = (r() * w) | 0, y = (r() * h) | 0; px(g, x, y, 5, 7, '#f4ecdc'); px(g, x + 1, y + 1, 3, 1, '#5a5468'); px(g, x + 1, y + 3, 3, 1, '#5a5468'); }
  },
];
function wall(g, X, Y, sides) { // a wall of black acoustic panels with a red trim where it meets the floor
  px(g, X, Y, T, T, '#1a171c');
  for (let y = 0; y < T; y += 6) for (let x = 0; x < T; x += 6) { px(g, X + x, Y + y, 5, 5, '#2e2a32'); px(g, X + x, Y + y, 5, 1, '#3e3a44'); }
  for (const side of sides) lip(g, X, Y, side, [L, '#ff5a6a', RED, L]);
}

/* ---------- page textures ---------- */
function textures() {
  return {
    brick: textureUrl(32, 16, (g, r) => { // black acoustic panels
      px(g, 0, 0, 32, 16, '#141116');
      for (let y = 0; y < 16; y += 4) for (let x = (y % 8 ? -4 : 0); x < 32; x += 8) {
        const c = mix('#2e2a34', r() < .5 ? '#000000' : '#ffffff', r() * .1);
        px(g, x + 1, y + 1, 6, 2, c); px(g, x + 1, y + 1, 6, 1, light(c, .12));
      }
    }),
    wood: textureUrl(64, 32, (g, r) => { // a worn stage floor
      for (let y = 0; y < 32; y += 8) {
        const c = mix('#6a4a32', r() < .5 ? '#000000' : '#ffffff', r() * .08), joint = (r() * 60) | 0;
        px(g, 0, y, 64, 8, c); px(g, 0, y, 64, 1, light(c, .16)); px(g, 0, y + 7, 64, 1, '#2a1a10');
        for (let k = 0; k < 5; k++) px(g, (r() * 52) | 0, y + 2 + ((r() * 4) | 0), 3 + ((r() * 9) | 0), 1, dark(c, .12));
        px(g, joint, y, 1, 7, '#2a1a10');
      }
    }),
    board: textureUrl(64, 32, (g, r) => { // black tolex
      px(g, 0, 0, 64, 32, '#1e1a22');
      for (let k = 0; k < 140; k++) px(g, (r() * 64) | 0, (r() * 32) | 0, 1, 1, r() < .5 ? '#2a2630' : '#16131a');
    }),
    paper: textureUrl(32, 32, (g, r) => { // a cream gig poster, faintly printed
      px(g, 0, 0, 32, 32, '#f6efe0');
      for (let k = 0; k < 40; k++) px(g, (r() * 31) | 0, (r() * 31) | 0, 1 + ((r() * 3) | 0), 1, '#e8dfcc');
    }),
  };
}

const palette = () => ({ o: L, w: '#ffffff', k: '#1b1b22', y: '#ffd23f', s: '#cfd6de', b: '#4fb4ff', r: '#ef5a43', g: '#a8f4ff', e: RED, n: AMBER, a: CREAM });
/* ---------- fixers ---------- */
function fixer(g, c, time, on) { // a flight case: the roadie's lanyard hangs on it while they are home; while they are out its lid stands open
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.35)');
  px(g, 2, 9, 20, 13, L); px(g, 3, 10, 18, 11, TOLEX); px(g, 3, 10, 18, 1, ALU); px(g, 3, 20, 18, 1, ALU_LO);
  for (const x of [3, 19]) { px(g, x, 10, 2, 2, ALU); px(g, x, 18, 2, 2, ALU); }
  if (on) { // the lid up, the foam inside showing
    px(g, 2, 2, 20, 8, L); px(g, 3, 3, 18, 6, '#4a4a58'); for (let x = 4; x < 20; x += 3) px(g, x, 4 + (step(time, 2, 2) && x % 2 ? 1 : 0), 2, 2, '#5a5a6a');
  } else {
    px(g, 3, 9, 18, 1, ALU);
    px(g, 11, 11, 2, 4, '#5ab8f0'); px(g, 9, 15, 6, 4, L); px(g, 10, 16, 4, 2, CREAM); px(g, 10, 16, 4, 1, RED); // the lanyard and pass
  }
}
function rebooter(g, c, time, on) { // a power distro: a road case of sockets and breakers, its lamp blinking while the roadie is out
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.35)');
  px(g, 2, 4, 20, 18, L); px(g, 3, 5, 18, 16, TOLEX); px(g, 3, 5, 18, 1, ALU); px(g, 3, 20, 18, 1, ALU_LO);
  for (const x of [3, 19]) { px(g, x, 5, 2, 2, ALU); px(g, x, 18, 2, 2, ALU); }
  for (let k = 0; k < 3; k++) { px(g, 5 + k * 5, 8, 4, 4, ALU_LO); px(g, 6 + k * 5, 9, 2, 2, L); } // sockets
  for (let k = 0; k < 5; k++) px(g, 5 + k * 3, 14, 2, 3, on && k === step(time, 2, 5) ? RED : ALU); // breakers
  px(g, 17, 1, 4, 4, L); px(g, 18, 2, 2, 2, on ? (step(time, 3, 2) ? AMBER : '#5a3a1a') : '#3a8a3a'); // the lamp
}
const TRIP = ['00011', '00110', '01100', '11111', '00110', '01100', '11000']; // a bolt: a blown fuse
const ROADIE = ['...oooo...', '..okkkko..', '.okkkkkko.', '.oooooooo.', '..osesso..', '..osssso..', '.okkkkkko.',
  'okkrkkrkko', '.okkkkkko.', '.okkookko.', 'oyyo..oyyo']; // a black cap, a crew T-shirt and boots
const HELPER_INK = { figure: ROADIE, n: AMBER, y: '#5a4a3a', s: '#e0a878', e: '#1b1210', b: '#5ab8f0', B: '#2a5a7a', k: '#1e1a22', r: RED, m: ALU_LO, l: ALU };

A.addSkin('encore', {
  cacheArt: ['#7d788e', ['..oooooo..', '.ollllllo.', 'olommoomlo', 'omoggogodo', 'omommoomdo', 'omoooooodo', 'odmlmmlddo', '.oooooooo.', '..oo..oo..', '..........']],
  line: L, gold: AMBER, glow: GLOW, ink: { e: RED, n: AMBER, a: CREAM },
  belt: { surface: '#2a2630', chevron: '#ff5a6a', rail: '#8a8e98', railHi: '#c8ccd4' },
  deck: ['#4a4654', '#1e1a22'],
  items: ITEMS, shapes: SHAPES,
  body, bigBody, hatch, looks: LOOKS, trim: TRIM,
  buyer, seller, lift, split, sorter, scrubber, generator, depot, solar, partition, crate, fixer, rebooter, trip: TRIP,
  helpers: { walker: K.walker, claw: K.claw, drone: K.drone, ink: HELPER_INK }, boom: [ALU, '#2a2630'], // a roadie, a mic boom's arm, a camera drone
  person: { rows: PERSON, shirts: SHIRTS, mat: '#1e1a22', visor: '#1b1b22' },
  coin: COIN, flask: PHONES, spark: SPARK,
  floors: FLOORS, wall, textures, haze: [110, 90, 130],
});
})(typeof globalThis !== 'undefined' ? globalThis : this);
