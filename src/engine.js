/* Foundry Floor engine: pure game logic, no DOM. Runs in the page and under Node for tests. */
(function (root) {
'use strict';
const Words = root.FW || require('./words.js'); // every name the game shows: see words.js

const DT = 0.1, EPS = 1e-9;
// A belt tile queues this many goods, spaced evenly. Goods only advance into free space, so a jam backs up.
// Deeper belts (an upgrade) add slots, packing the goods closer: see slotsOf.
const SLOTS = 3, GAP = 1 / SLOTS;
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0]; // N E S W
const opp = d => (d + 2) & 3;
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

/* ---------- rooms ---------- */
// "#" is wall, "o" is a pillar, "=" a partition wall that can be blasted open for money. Partitions are bonus floor:
// a room's price buys everything else, and each stretch blasted open (see BLAST) adds its tiles on top.
// Each room costs far more than the one before, so each takes longer to reach: minutes, then days, then weeks.
const room = (id, cost, plan) => Words.named({ id, cost, plan, w: plan[0].length, h: plan.length }, 'room', id, ['n']);
const ROOMS = [
  room('garage', 0, [
    '.......',
    '.......',
    '.......',
    '.......',
    '.......',
    '.......',
    '.......',
    '.......',
    '.......',
  ]),
  room('annex', 100000, [
    '...........',
    '...........',
    '...........',
    '........o..',
    '...........',
    '...........',
    '...........',
    '...........',
    '...........',
    '........o..',
    '..o........',
    '...........',
    '...........',
  ]),
  room('mill', 2000000, [
    '.......#######',
    '.......#######',
    '.......#######',
    '..o....#######',
    '.......###====',
    '.......###====',
    '.......###====',
    '.......###====',
    '.........#....',
    '.........#....',
    '.........#....',
    '....o....=....',
    '.........=....',
    '.......o.#....',
    '.........#....',
  ]),
  room('foundry', 1500000000, [
    '##.........##',
    '#...........#',
    '.............',
    '..........o..',
    '....##=##....',
    '....#===#....',
    '....#===#....',
    '....#===#....',
    '....#===#....',
    '....#===#....',
    '....##=##....',
    '..o..........',
    '.............',
    '#...........#',
    '##.........##',
  ]),
  room('hangar', 8200000000, [
    '##............##',
    '##............##',
    '==............##',
    '==............##',
    '==...o....o...##',
    '##............==',
    '##............==',
    '##............==',
    '##...o....o...##',
    '==............##',
    '==............##',
    '==............##',
    '##...o....o...==',
    '##............==',
    '##............==',
    '##............##',
  ]),
  room('yard', 40000000000, [
    '..##........##..',
    '................',
    '................',
    '........o.......',
    '................',
    '................',
    '#####======###..',
    '................',
    '................',
    '#..o.......o...#',
    '................',
    '................',
    '..###======#####',
    '................',
    '................',
    '.......o........',
    '................',
    '..##........##..',
  ]),
  room('works', 200000000000, [
    '.......###.......',
    '.......###.......',
    '.......###.......',
    '.......###.......',
    '.......===.......',
    '...o...===.......',
    '.......===.......',
    '.................',
    '.................',
    '.................',
    '.................',
    '.......===.......',
    '.......===...o...',
    '.......===.......',
    '.......###.......',
    '.......###.......',
    '.......###.......',
    '.......###.......',
  ]),
  room('launch', 500000000000, [
    '===............===',
    '==..............==',
    '=................=',
    '...o..............',
    '..................',
    '..................',
    '.....###==###.....',
    '.....#......#.....',
    '.....#......#.....',
    '.....=......=.....',
    '.....=......=.....',
    '.....#......#.....',
    '.....#......#.....',
    '.....###==###.....',
    '..................',
    '..................',
    '..............o...',
    '=................=',
    '==..............==',
    '===............===',
  ]),
  // A secret. It is never for sale: it opens by itself once every wall is blasted and every tile of the rooms above is
  // built on (see hiddenReady). Bigger than any of them, and bare.
  Object.assign(room('hidden', 0, Array(24).fill('.'.repeat(22))), { hidden: true }),
];
const BUYABLE = ROOMS.filter(def => !def.hidden).length; // the rooms that can be bought: the hidden one comes last
ROOMS[5].outdoor = ROOMS[7].outdoor = true; // open air: it clears smog faster (see SMOG)
/* Plots: once the Hangar is owned, an open rectangle the size of any room already owned, three of each a run (see
   buyPlot). A plot costs `tile` a tile or `premium` times its room, whichever is more, so an open copy of the newest room
   always costs more than the room itself; each one bought of a size doubles the next. They come after the hidden room
   in ROOMS, so s.rooms holds [] for a room or plot not owned below the last one that is. */
const PLOT = { slots: 3, tile: 8e7, premium: 1.5, step: 2, from: 1, after: ROOMS.findIndex(def => def.id === 'hangar') };
const PLOT0 = ROOMS.length;
const sig2 = n => { const p = Math.pow(10, Math.floor(Math.log10(n)) - 1); return Math.round(n / p) * p; };
for (let k = 0; k < BUYABLE; k++) for (let j = 0; j < PLOT.slots; j++) {
  const base = ROOMS[k], cost = sig2(Math.max(PLOT.tile * base.w * base.h, PLOT.premium * base.cost)) * Math.pow(PLOT.step, j);
  const def = { id: base.id + '_plot' + (j + 1), cost, plan: Array(base.h).fill('.'.repeat(base.w)), w: base.w, h: base.h, outdoor: base.outdoor, plot: k, slot: j };
  ROOMS.push(Object.defineProperty(def, 'n', { get: () => base.n + ' ' + ['I', 'II', 'III'][j] })); // the base room's name in the skin and language in use
}
const isPlot = r => !!ROOMS[r] && ROOMS[r].plot !== undefined;
// Real rooms bought, the Garage included: they fill s.rooms from the start, in order.
const roomCount = s => { let n = 0; while (n < BUYABLE && s.rooms[n] && s.rooms[n].length) n++; return n; };
const plotsOpen = s => roomCount(s) > PLOT.from; // from the second room; `after` (the Hangar) only floors what a plot's pieces cost
const plotsOwned = (s, k) => { let n = 0; for (let j = 0; j < PLOT.slots; j++) if (s.rooms[PLOT0 + k * PLOT.slots + j]?.length) n++; return n; };
/* What a full set of plots adds to the speed of its room and the plots of that size. */
const PLOT_SET = 0.05;
const setOn = (s, r) => { const k = r < BUYABLE ? r : ROOMS[r] && ROOMS[r].plot; return k !== undefined && !!s.mile['plots_' + ROOMS[k].id]; }; // r undefined: none
const setSpeed = (s, r) => setOn(s, r) ? PLOT_SET : 0;
// The plot of size k for sale next (its index in ROOMS), or -1 when all three are bought or the size isn't owned yet.
const nextPlot = (s, k) => { if (!plotsOpen(s) || k >= roomCount(s)) return -1; for (let j = 0; j < PLOT.slots; j++) { const r = PLOT0 + k * PLOT.slots + j; if (!(s.rooms[r] && s.rooms[r].length)) return r; } return -1; };
// Lifts join next-door rooms, and a plot to any room or plot.
const nextDoor = (a, b) => a !== b && (Math.abs(a - b) === 1 || isPlot(a) || isPlot(b));
const roomName = (s, r) => (s.names && s.names[r]) || ROOMS[r].n;
const nb = (r, i, d) => {
  const w = ROOMS[r].w, x = (i % w) + DX[d], y = ((i / w) | 0) + DY[d];
  return x < 0 || y < 0 || x >= w || y >= ROOMS[r].h ? -1 : y * w + x;
};
const isFixed = c => !!c && (c.t === 'pillar' || c.t === 'wall' || c.t === 'partition' || c.t === 'vent'); // a vent: see VENT

/* ---------- items ---------- */
// Research points follow value, unless given: reports are worth far more to a lab than to a buyer.
const I = (v, shape, c, rp) => ({ v, shape, c, rp: rp || Math.max(0.3, Math.round(Math.pow(v, 0.7) / 2.5 * 100) / 100) });
const ITEMS = {
  iron_ore:    I(1, 'ore', '#c08566'),
  copper_ore:  I(1, 'ore', '#e0904a'),
  coal:        I(2, 'ore', '#3b3f45'),
  sand:        I(2, 'ore', '#e3d29b'),
  gold_ore:    I(3, 'ore', '#e8c547'),
  bauxite:     I(3, 'ore', '#b8584a'),
  lithium:     I(4, 'ore', '#d6b8e8'),
  titanium_ore:I(5, 'ore', '#7c8794'),
  rare_earth:  I(6, 'ore', '#6fae8c'),
  // Refuse is next to worthless, to buyers and to labs: it is worth something only once it is made into something.
  slag:        I(0.005, 'slag', '#8d7466', 0.002),
  scrap:       I(0.01, 'scrap', '#a5a3b4', 0.003),
  iron_ingot:  I(4, 'ingot', '#b9c3c9'),
  copper_ingot:I(4, 'ingot', '#f09a5c'),
  glass:       I(7, 'pane', '#a8e4ee'),
  gold_ingot:  I(22, 'ingot', '#ffd84d'),
  aluminium:   I(20, 'ingot', '#dfe9f2'),
  plate:       I(11, 'plate', '#c9d2d8'),
  wire:        I(11, 'coil', '#ff9a52'),
  gear:        I(28, 'gear', '#d7dde2'),
  lens:        I(20, 'lens', '#8fd8ff'),
  foil:        I(90, 'foil', '#eef6ff'),
  steel:       I(25, 'ingot', '#6f8394'),
  beam:        I(85, 'beam', '#8ea4b5'),
  motor:       I(110, 'motor', '#5fb59a'),
  circuit:     I(65, 'board', '#46b56a'),
  cell:        I(220, 'cell', '#b59cf0'),
  chip:        I(330, 'chip', '#2d3236'),
  engine:      I(790, 'engine', '#e0654f'),
  sensor:      I(800, 'sensor', '#6aa8ff'),
  computer:    I(1190, 'screen', '#7fe0c3'),
  drone:       I(2700, 'drone', '#ffb347'),
  robot:       I(6500, 'robot', '#f4f1e8'),
  satellite:   I(7000, 'sat', '#ffd1f0'),
  flux:        I(7, 'flux', '#d9c27a'),
  assay_report:I(70, 'paper', '#f4ecd2', 15),
  stress_report:I(530, 'paper', '#ffc9a8', 90),
  dossier:     I(6600, 'folder', '#6fa8ff', 600),
  // The aerospace goods, past satellites.
  titanium:    I(40, 'ingot', '#a9b6c6'),
  magnet:      I(36, 'magnet', '#d8463a'),
  frame:       I(700, 'frame', '#c7d3e0'),
  servo:       I(560, 'servo', '#e3a33c'),
  fuel:        I(40, 'canister', '#7ad3ff'),
  thruster:    I(2300, 'nozzle', '#ff7b3d'),
  avionics:    I(8800, 'avionics', '#5ce0a0'),
  rocket:      I(60000, 'rocket', '#f2f2f6'),
  // Megaworks: a Catalytic reactor needs one for every cycle and gives most of them back (see `cat`).
  catalyst:    I(6, 'pellet', '#5fd6b4'),
};
// Without purity in play (prestige 0), a good is worth its value times its markup: about what an average contract
// for its stage of the game used to make it worth. Raw goods keep their value; the further up the chain, the more
// (`STD`: from `lo` and below to `hi` and above, the markup climbs from 1 to 1 + `top`, by the log of the value).
for (const k in ITEMS) Words.named(ITEMS[k], 'item', k, ['n']);
const STD = { lo: 4, hi: 4000, top: 1.8 };
for (const k in ITEMS) ITEMS[k].std = 1 + STD.top * Math.max(0, Math.min(1, Math.log(ITEMS[k].v / STD.lo) / Math.log(STD.hi / STD.lo)));
const REPORTS = ['assay_report', 'stress_report', 'dossier']; // what a Research center takes
const BULK = 1.15; // a Wholesale dock pays, and a Lab hall teaches, this much more for every good
const CENTER_RP = 2.5;

/* ---------- purity ---------- */
// Every good carries a purity from 0 to 100. It scales what the good is worth and what advanced machines accept.
const TIERS = [
  { min: 0, c: '#8d899c' },
  { min: 40, c: '#f6f2e6' },
  { min: 55, c: '#4fdc66' },
  { min: 70, c: '#45a6ff' },
  { min: 85, c: '#ff9f1c' },
];
TIERS.forEach((t, k) => Words.named(t, 'tier', k, ['n']));
const THRESHOLDS = TIERS.slice(1).map(t => t.min); // what a sorter can be set to
const tierOf = pu => { let k = TIERS.length - 1; while (k && pu < TIERS[k].min) k--; return k; };
const worth = pu => 0.3 + pu / 50; // 35% pure is par; 100% is worth 2.3 times as much
const PAR = 35; // what everything is without purity in play (prestige 0): worth exactly its value
// Purity is the prestige 1 mechanic (see LEVELS). Without it every good is worth its value, no machine has a minimum,
// there are no contracts, sorters pick goods by kind, and the washer, Better suppliers and Assayers don't exist.
const pure = s => mech(s, 'purity');
const puritySort = s => pure(s) && feature(s, 'puritysort'); // Assaying lets a sorter split a line by purity
const minPu = (s, t) => !s || pure(s) ? MACHINES[t].min : 0; // a machine's minimum purity, in this run
const BYPRODUCT = 0.6; // byproducts come out dirtier than what went in

/* ---------- ore purchasers ---------- */
const BUY_COST = { iron_ore: 25, copper_ore: 40, coal: 300, sand: 400, gold_ore: 7000, bauxite: 27000, lithium: 36000, titanium_ore: 500000, rare_earth: 600000, catalyst: 2000000 };
const UPGRADE = [6, 25, 120, 600, 4000]; // contract upgrade prices, as multiples of the purchaser's base price
const MAX_GRADE = UPGRADE.length;
function purityRange(s, g) {
  const bonus = 2 * s.rep.assay;
  return [Math.min(100, 20 + 14 * g + bonus), Math.min(100, 50 + 12 * g + bonus)];
}
const upgradeCost = (ore, g) => BUY_COST[ore] * UPGRADE[g];

/* ---------- machines: one building per product ---------- */
// `by` is a byproduct made every `every` cycles; `min` is the lowest input purity a machine will take.
// `q` gives how many of an input one cycle takes (1 unless listed) and `makes` how many products it gives.
// `ports` overrides how many sides take goods in. A `mixed` machine takes all its inputs on one belt and stores more
// of each (holdOf), so a belt that runs a little rich in one good backs up late rather than at once. Once Smart
// routing is researched, one can be set to pass anything it has no room for out of its byproduct side instead.
// Past the Garage, cycle times and amounts are deliberately awkward, so that lines balance only with care.
// Past the Garage too, a machine costs its value added a second (at base speed) times a payback that grows with
// its era: about 10 min for the Annex's machines, 40 min the Mill's, 2.5 h the Foundry's, 10 h the Hangar's and
// a day or more for aerospace. tools/pacing.js checks that the whole game takes a strong player about a month.
const M = (group, cost, inp, out, t, extra) => Object.assign({ group, cost, in: inp, out, t, by: null, every: 1, min: 0 }, extra);
const MACHINES = {
  smelter:   M('smelt', 40, ['iron_ore'], 'iron_ingot', 2),
  blast:     M('smelt', 220, ['iron_ore'], 'iron_ingot', 0.8, { by: 'coal' }),
  crucible:  M('smelt', 60, ['copper_ore'], 'copper_ingot', 2, { by: 'slag', every: 2 }),
  kiln:      M('smelt', 1400, ['sand'], 'glass', 2.2),
  refinery:  M('smelt', 15000, ['gold_ore'], 'gold_ingot', 3.3, { by: 'sand' }),
  electro:   M('smelt', 50000, ['bauxite'], 'aluminium', 3.1, { by: 'slag' }),
  crusher:   M('smelt', 780, ['slag'], 'sand', 1.5),
  recycler:  M('smelt', 940, ['scrap'], 'iron_ingot', 2.5),
  press:     M('parts', 150, ['iron_ingot'], 'plate', 1.5),
  drawer:    M('parts', 180, ['copper_ingot'], 'wire', 1.5),
  cutter:    M('parts', 250, ['plate'], 'gear', 1.5, { by: 'scrap', every: 2 }),
  grinder:   M('parts', 3000, ['glass'], 'lens', 2.8, { by: 'sand', every: 2 }),
  roller:    M('parts', 160000, ['aluminium'], 'foil', 2.9, { q: { aluminium: 2 } }),
  beammill:  M('parts', 17000, ['steel'], 'beam', 3.4, { by: 'scrap', every: 2, q: { steel: 3 }, makes: 2 }),
  converter: M('combine', 3500, ['iron_ingot', 'coal'], 'steel', 2.6, { by: 'slag', every: 2, q: { iron_ingot: 2 }, ports: 1, mixed: true }),
  winder:    M('combine', 11000, ['gear', 'wire'], 'motor', 3.3, { q: { wire: 2 } }),
  etcher:    M('combine', 32000, ['wire', 'glass'], 'circuit', 2.7, { min: 40, q: { wire: 2 } }),
  chipfab:   M('combine', 91000, ['circuit', 'gold_ingot'], 'chip', 4.7, { min: 55, by: 'scrap', every: 2, q: { circuit: 2 } }),
  cellplant: M('combine', 310000, ['lithium', 'foil'], 'cell', 3.7, { min: 40 }),
  bench:     M('combine', 900000, ['lens', 'chip'], 'sensor', 4.3, { min: 55, q: { lens: 2 } }),
  motorshop: M('assemble', 190000, ['motor', 'beam', 'gear'], 'engine', 5.3, { min: 40, q: { beam: 2, gear: 3 } }),
  compute:   M('assemble', 940000, ['chip', 'circuit', 'foil'], 'computer', 6.1, { min: 55, q: { circuit: 2 } }),
  dronebay:  M('assemble', 5800000, ['motor', 'cell', 'sensor'], 'drone', 9.1, { min: 55, q: { motor: 2 } }),
  robotshop: M('assemble', 11000000, ['engine', 'computer', 'cell'], 'robot', 11.8, { min: 70, q: { engine: 2 } }),
  satbay:    M('assemble', 10000000, ['computer', 'sensor', 'cell'], 'satellite', 13.3, { min: 70, q: { sensor: 2, cell: 2 } }),
  fluxmill:  M('smelt', 4900, ['slag', 'coal'], 'flux', 2.4, { q: { slag: 2 } }),
  // The washer takes any ore and a flux, and gives back the same ore 12 points purer (`wash`).
  washer:    M('smelt', 3600, ['flux'], null, 1.7, { wash: 12, ports: 2, mech: 'purity' }),
  assaylab:  M('combine', 25000, ['steel', 'glass'], 'assay_report', 3.6),
  stresslab: M('assemble', 560000, ['beam', 'foil', 'assay_report'], 'stress_report', 4.6, { min: 40 }),
  analytics: M('assemble', 19000000, ['computer', 'engine', 'stress_report'], 'dossier', 6.7, { min: 55, q: { stress_report: 2 } }),
  // Aerospace: the goods past satellites, ending in the rocket.
  tifurnace: M('smelt', 430000, ['titanium_ore', 'coal'], 'titanium', 4.3, { min: 40, by: 'slag', every: 2, q: { titanium_ore: 2 } }),
  magnetizer: M('combine', 390000, ['rare_earth', 'iron_ingot'], 'magnet', 3.7, { min: 40, q: { iron_ingot: 2 } }),
  welder:    M('combine', 4600000, ['titanium', 'beam'], 'frame', 5.9, { min: 55, by: 'scrap', every: 3, q: { titanium: 3, beam: 2 } }),
  fuelplant: M('combine', 380000, ['coal', 'lithium', 'flux'], 'fuel', 4.4, { min: 40, q: { coal: 2 } }),
  servoline: M('assemble', 3300000, ['motor', 'magnet', 'circuit'], 'servo', 6.3, { min: 55, q: { magnet: 2 } }),
  thrusterworks: M('assemble', 12000000, ['engine', 'titanium', 'fuel'], 'thruster', 12.6, { min: 70, q: { titanium: 2, fuel: 3 } }),
  avionics:  M('assemble', 40000000, ['computer', 'sensor', 'servo'], 'avionics', 14.3, { min: 70, q: { sensor: 2, servo: 2 } }),
  rocketyard: M('assemble', 130000000, ['frame', 'thruster', 'avionics', 'satellite'], 'rocket', 31.7, { min: 85, q: { frame: 4, thruster: 3 } }),
  // Megaworks: 3×3 machines with ports on fixed edges (PORTS), one good to each port and several products, each out of
  // its own port (`outs`: how many of each a cycle makes; `out` is the first). `kw`: power drawn, past the usual.
  // The Arc foundry smelts and alloys in one: more from the same ore than smelters, crucibles and converters (a test
  // holds it to that), and no belts between them. The Catalytic reactor etches circuits and chips at once, using up a
  // catalyst each cycle and giving 9 in 10 back out of a port of their own (`cat`), to be looped back in. The Scrap
  // digester eats refuse by the beltload and gives ores back.
  arcfoundry: M('smelt', 40000000, ['iron_ore', 'copper_ore', 'coal'], 'iron_ingot', 4.5, { by: 'slag', q: { iron_ore: 12, copper_ore: 6, coal: 4 }, outs: { iron_ingot: 6, copper_ingot: 8, steel: 5 }, kw: 10 }),
  reactor:   M('combine', 80000000, ['wire', 'glass', 'gold_ingot', 'catalyst'], 'circuit', 5.2, { min: 55, q: { wire: 6, glass: 3 }, outs: { circuit: 3, chip: 1 }, cat: 0.9, kw: 8 }),
  digester:  M('smelt', 60000000, ['slag', 'scrap'], 'iron_ore', 2, { q: { slag: 12, scrap: 6 }, outs: { iron_ore: 3, copper_ore: 2, gold_ore: 1, rare_earth: 1 }, kw: 6 }),
};
for (const k in MACHINES) Words.named(MACHINES[k], 'machine', k, ['n']);
const WASHABLE = it => own(BUY_COST, it); // anything a purchaser sells
const takesIn = (rec, it) => rec.in.includes(it) || (!!rec.wash && WASHABLE(it));
const need = (rec, it) => (rec.q && rec.q[it]) || 1;
/* How many of an input a machine stores: two cycles' worth, or for a mixed machine up to MIX_HOLD. */
const MIX_HOLD = 10;
const holdOf = (c, it) => Math.max(isMixed(c) ? MIX_HOLD : 0, 2 * need(MACHINES[c.t], it));
const makes = rec => rec.outs ? rec.outs[rec.out] : rec.makes || 1;
// [id, heading, the work as a noun, the work as a verb], all but the id from the dictionary
const GROUPS = ['smelt', 'parts', 'combine', 'assemble'].map(id => Words.named([id], 'group', id, ['1', '2', '3']));
const MACHINE_IDS = new Set(Object.keys(MACHINES)); // a Set: checked for every tile, every tick
const isMachine = t => MACHINE_IDS.has(t);
const isMaker = t => t === 'buyer' || isMachine(t); // anything that produces goods and can stall
const family = t => isMachine(t) ? MACHINES[t].group : t === 'center' || t === 'biglab' ? 'lab' : t === 'bigsell' ? 'seller' : t;
const sideDir = c => (c.d + c.side) & 3; // a sorter's reject lane, or a one-input machine's byproduct port
const portsOf = t => isCache(t) ? 2 * (FOOT[t][0] + FOOT[t][1]) - 1 : t === 'sorter' ? 1 : MACHINES[t].ports || MACHINES[t].in.length; // how many sides take goods in
/* Sellers and labs take goods through `ins`, their open sides. Research sets how many there can be:
   one (the way it faces), two opposite, any two, any three, then all four. */
const intakeLevel = s => ['intake1', 'intake2', 'intake3', 'intake4'].filter(f => feature(s, f)).length;
const intakeCap = L => [1, 2, 2, 3, 4][L];
const isDoor = t => t === 'seller' || t === 'lab';
const isBigDoor = t => t === 'bigsell' || t === 'biglab'; // takes the long sides, and every side with `all` (Open ground)
const defaultIns = (s, d) => { const L = intakeLevel(s); return L >= 4 ? [0, 1, 2, 3] : L >= 1 ? [d, opp(d)].sort() : [d]; };
/* Retooling: which sides of a machine take goods in, counted from its output (1 right, 2 back, 3 left). */
const defaultRel = t => [[2], [1, 3], [1, 2, 3]][portsOf(t) - 1];
/* The side waste leaves by, counted from the output: a one-input machine's flippable side; else one chosen with
   Retooling (`bySide`); else the side its inputs leave over (behind, before retooling). */
const byRel = c => portsOf(c.t) === 1 ? c.side : c.bySide !== undefined ? c.bySide : c.inRel ? [1, 2, 3].find(k => !c.inRel.includes(k)) : 2;
// Retooling II can assign an unused side for spares on a machine with no byproduct.
const wasteDir = c => c.t === 'sorter' ? sideDir(c) : !isMachine(c.t) || !(MACHINES[c.t].by || c.bySide !== undefined) ? -1 : (c.d + byRel(c)) & 3;
const byDir = c => isMachine(c.t) && !MACHINES[c.t].by && !c.spill && !c.pass?.length ? -1 : wasteDir(c);
/* A machine fed on one side (a big one, on one edge: Retooling III) though its recipe takes several goods is mixed, like a converter. */
const isMixed = c => isMachine(c.t) && (!!MACHINES[c.t].mixed || (portsOf(c.t) > 1 && (c.inRel || c.inAt || []).length === 1));
const canSpill = c => isMachine(c.t) && !isBig(c.t) && (isMixed(c) || portsOf(c.t) > 1) && wasteDir(c) >= 0;
const retoolable = t => t === 'sorter' || (isMachine(t) && !isBig(t)); // the pieces whose sides Retooling picks
const baseCost = t => (isMachine(t) ? MACHINES : BUILD)[t].cost;
const hasSide = t => t === 'sorter' || (isMachine(t) && !!MACHINES[t].by && portsOf(t) === 1);
/* A sorter sends goods that match ahead and the rest out of its side. In purity mode a good matches at or above
   the mark; in item mode (with Smart routing) it matches by kind, or by being waste. */
const WASTE = '*waste', WASTE_ITEMS = ['slag', 'scrap'];
const sortsAhead = (c, it, pu) => c.mode === 'item' ? (c.item === WASTE ? WASTE_ITEMS.includes(it) : it === c.item) : pu >= c.min;
/* The side a sorter sends good g out of. A smart one (Clog sensing) sends everything aside while it is backed up. */
const sortDir = (c, g) => sortsAhead(c, g.i, g.pu) && !(c.smart && c.clogged) ? c.d : sideDir(c);
/* Operating modes. Clean makes no byproduct but runs slower; Overdrive runs faster, doubles the byproduct and
   costs ten points of purity. Each multiplies with tuning, staff and research. */
const OPS = {
  std: { speed: 1, by: 1, pure: 0 },
  clean: { speed: 1 / 1.2, by: 0, pure: 0 },
  over: { speed: 1 / 0.75, by: 2, pure: -10 },
};
for (const k in OPS) Words.named(OPS[k], 'op', k, ['n']);
const opOf = c => OPS[c.op] || OPS.std;
/* Is mode op worth having on a machine of kind t in this run: does it change more than speed? Both change the byproduct,
   and smog with pollution on (not a green machine's); Overdrive also costs purity and wear when those are on. */
const opFits = (s, t, op) => op === 'std' || !!MACHINES[t].by || (mech(s, 'pollution') && !own(SMOG.green, t))
  || (op === 'over' && (pure(s) || mech(s, 'wear')));
/* One input comes from behind, two from the sides, three from the sides and behind. */
function takesFrom(c, from) {
  if (c.t === 'split') return true;
  if (c.t !== 'sorter' && !isMachine(c.t)) return false;
  const rel = (from - c.d + 4) & 3, n = portsOf(c.t);
  if (c.inRel) return c.inRel.includes(rel);
  return n === 1 ? rel === 2 : n === 2 ? (rel & 1) === 1 : rel !== 0;
}
function outDirs(c) {
  if (c.t === 'belt' || c.t === 'exit' || c.t === 'buyer') return [c.d];
  if (isMachine(c.t)) return byDir(c) >= 0 ? [c.d, byDir(c)] : [c.d];
  if (c.t === 'sorter') return [c.d, sideDir(c)];
  return []; // a splitter's outputs depend on its neighbours: see splitLinks
}

/* ---------- splitters ---------- */
// A splitter has no facing. Whatever leads into it feeds it, and it shares the goods among its other connected sides.
const SIDES = [0, 1, 2, 3];
/* The first tile in direction d that isn't a bridge, or -1. A bridge only carries a connection through. */
function beyond(cells, r, i, d) {
  let j = nb(r, i, d);
  while (j >= 0 && cells[j] && cells[j].t === 'bridge') j = nb(r, j, d);
  return j;
}
const splitterAt = (cells, j) => j >= 0 && !!cells[j] && cells[j].t === 'split';
/* Does whatever is connected on side k of tile i deliver into it? Splitters are judged separately. */
function delivers(cells, r, i, k) {
  const j = beyond(cells, r, i, k);
  return j >= 0 && !!cells[j] && outsAt(cells, r, j).includes(opp(k));
}
/* The splitters touching tile i, directly or through each other, each numbered by how far it is from a supply. */
function groupDepth(cells, r, i) {
  const kept = linkMemo && memoOf(cells).depth;
  if (kept && kept.has(i)) return kept.get(i);
  const group = [i], seen = new Set(group);
  for (let n = 0; n < group.length; n++) for (const k of SIDES) {
    const m = beyond(cells, r, group[n], k);
    if (splitterAt(cells, m) && !seen.has(m)) { seen.add(m); group.push(m); }
  }
  const depth = new Map();
  let ring = group.filter(j => SIDES.some(k => delivers(cells, r, j, k)));
  for (let n = 0; ring.length; n++) {
    for (const j of ring) depth.set(j, n);
    const next = new Set();
    for (const j of ring) for (const k of SIDES) {
      const m = beyond(cells, r, j, k);
      if (splitterAt(cells, m) && !depth.has(m)) next.add(m);
    }
    ring = [...next];
  }
  const at = j => depth.has(j) ? depth.get(j) : Infinity;
  if (kept) for (const j of group) kept.set(j, at); // the same answer for every splitter in the group
  return at;
}
/* Splitter links depend only on the layout, which can't change during a tick or a drawn frame, but each is asked for
   many times in one, and works through its whole splitter group: a long chain cost its length squared. While
   `linkMemo` is on (see memoLinks), answers are kept, per room; callers must not change what they get. */
let linkMemo = null;
function memoLinks(fn, cache) {
  const outer = linkMemo;
  linkMemo = cache || outer || new Map();
  try { return fn(); } finally { linkMemo = outer; }
}
const memoOf = cells => linkMemo.get(cells) || linkMemo.set(cells, { links: new Map(), depth: new Map() }).get(cells);
/* The sides of the splitter at i that bring goods in, and the sides it sends them out of. */
function splitLinks(cells, r, i) {
  if (!linkMemo) return linkedSides(cells, r, i);
  const m = memoOf(cells).links;
  let v = m.get(i);
  if (!v) m.set(i, v = linkedSides(cells, r, i));
  return v;
}
function linkedSides(cells, r, i) {
  const me = cells[i];
  if (me && me.ins && me.outs) return { ins: me.ins.slice(), outs: me.outs.slice() }; // set by hand: exactly that
  const depth = groupDepth(cells, r, i);
  const takes = (j, d) => { // is there something other than a splitter that side d of j can send to?
    const m = beyond(cells, r, j, d), c = m >= 0 && cells[m];
    if (!c || c.t === 'split' || delivers(cells, r, j, d)) return false;
    // A belt counts if it leads away, or if it turns here and nothing else feeds it.
    if (c.t === 'belt') return (!c.ins || c.ins.includes(opp(d))) && (c.d === d || !SIDES.some(k => k !== opp(d) && delivers(cells, r, m, k)));
    return takesAt(cells, r, m, opp(d));
  };
  const places = j => SIDES.filter(d => {
    const m = beyond(cells, r, j, d);
    return splitterAt(cells, m) ? depth(m) > depth(j) : takes(j, d);
  }).length;
  // Between splitters goods move away from the supply, or, level with each other, to the one with
  // more places to put them. The order only runs one way, so goods can never bounce between two.
  const passes = (a, b) => depth(a) !== depth(b) ? depth(a) < depth(b) : places(a) < places(b);
  const ins = [], outs = [];
  for (const d of SIDES) {
    const m = beyond(cells, r, i, d);
    if (splitterAt(cells, m) && cells[m].ins && cells[m].outs) { // a neighbour set by hand says which way goods go
      if (cells[m].outs.includes(opp(d))) ins.push(d); else if (cells[m].ins.includes(opp(d))) outs.push(d);
    } else if (splitterAt(cells, m)) {
      if (passes(i, m)) outs.push(d); else if (passes(m, i)) ins.push(d);
    } else if (delivers(cells, r, i, d)) ins.push(d);
    else if (takes(i, d)) outs.push(d);
  }
  return { ins, outs };
}

/* ---------- big buildings ---------- */
// A big building covers several tiles. Its top-left tile holds the building; each other tile holds
// { t: 'sub', at } pointing back to it, so a tap, a belt or a staff member on any part finds the whole.
// Sizes are given facing East. Turning swaps width and height. The output leaves from the front-right
// corner; every other outside edge takes goods in.
const CACHE = { cache: 25, bigcache: 50 };
const isCache = t => own(CACHE, t);
const hasBigOutput = t => isBig(t) && (isMachine(t) || isCache(t));
const FOOT = { cache: [2, 1], bigcache: [2, 2], motorshop: [2, 1], compute: [2, 1], dronebay: [2, 2], robotshop: [2, 2], satbay: [2, 2], stresslab: [2, 1], analytics: [2, 2], center: [2, 2], bigsell: [2, 1], biglab: [2, 1],
  servoline: [2, 1], thrusterworks: [2, 2], avionics: [2, 2], rocketyard: [3, 3], sanitation: [2, 2], arcfoundry: [3, 3], reactor: [3, 3], digester: [3, 3], heatcore: [2, 2], condenser: [2, 1] };
const isBig = t => own(FOOT, t);
const footSize = (t, d) => { const [w, h] = FOOT[t] || [1, 1]; return d & 1 ? [w, h] : [h, w]; };
/* The tiles a building of type t facing d would cover with its top-left at i, or null if it runs off the floor. */
function footTiles(r, i, t, d) {
  const W = ROOMS[r].w, x = i % W, y = (i / W) | 0, [w, h] = footSize(t, d), out = [];
  if (x + w > W || y + h > ROOMS[r].h) return null;
  for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) out.push(i + dy * W + dx);
  return out;
}
/* A big machine's output edge as [x, y, side] as if it faced East: the front-right corner unless moved with Retooling II. */
const outEdge = c => c.outAt || [FOOT[c.t][0] - 1, FOOT[c.t][1] - 1, 1];
const edgeTile = (r, i, c, e) => { // the tile edge e (as if facing East) is on, with the building at i facing c.d
  const [w, h] = FOOT[c.t];
  let [x, y] = e, bh = h, bw = w;
  for (let k = (c.d + 3) & 3; k > 0; k--) { [x, y] = [bh - 1 - y, x]; [bw, bh] = [bh, bw]; } // a quarter turn clockwise
  return i + y * ROOMS[r].w + x;
};
const edgeSide = (c, e) => (e[2] + c.d + 3) & 3;
const edgeOk = (t, e) => { const [w, h] = FOOT[t]; return Array.isArray(e) && e.length === 3 && int(e[0], w - 1) && int(e[1], h - 1) && int(e[2], 3) && [e[1] === 0, e[0] === w - 1, e[1] === h - 1, e[0] === 0][e[2]]; };
const outSide = c => isBig(c.t) ? edgeSide(c, outEdge(c)) : c.d;
const outTile = (r, i, c) => edgeTile(r, i, c, outEdge(c));
/* The edge (as if facing East) that is tile j's side `side` of the building at i, or null. */
function edgeAt(r, i, c, j, side) {
  const [w, h] = FOOT[c.t];
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) for (let k = 0; k < 4; k++) {
    const e = [x, y, k];
    if (edgeOk(c.t, e) && edgeTile(r, i, c, e) === j && edgeSide(c, e) === side) return e;
  }
  return null;
}
/* ---------- ported machines: bigger than 6 tiles ---------- */
// A machine of more than 6 tiles (the Rocket yard and the Megaworks 3×3s) takes one good on each input edge, set in its
// inspector's edge map, never a mixed belt. The Rocket yard's edges are its usual ones (every edge but the output,
// or those Retooling III leaves open); a Megaworks machine has fixed ports (PORTS: edges as if facing East, so
// turning it turns them all). `by` sends its byproduct, `cat` its catalyst in and out. Setting a port's good is free.
const ported = t => isMachine(t) && own(FOOT, t) && FOOT[t][0] * FOOT[t][1] > 6;
const PORTS = {
  arcfoundry: { in: [[0, 0, 3], [0, 1, 3], [0, 2, 3]], out: [[2, 0, 1], [2, 1, 1], [2, 2, 1]], by: [1, 2, 2] },
  reactor: { in: [[0, 0, 3], [0, 1, 3], [0, 2, 3]], out: [[2, 1, 1], [2, 2, 1]], cat: [[0, 0, 0], [2, 0, 0]] },
  digester: { in: [[0, 0, 3], [0, 1, 3], [0, 2, 3], [1, 0, 0]], out: [[2, 0, 1], [2, 1, 1], [2, 2, 1], [1, 2, 2]] },
};
const fixedPorts = t => own(PORTS, t);
const key = e => String(e);
/* Every outside edge of a big building of kind t, as if facing East, in a fixed order. */
const edgesOf = t => { const [w, h] = FOOT[t], out = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 4; k++) if (edgeOk(t, [x, y, k])) out.push([x, y, k]); return out; };
/* A ported machine's input edges, in order: its fixed ports, or every open edge but the output; a catalyst port last. */
function inPorts(c) {
  const P = PORTS[c.t];
  if (P) return P.cat ? P.in.concat([P.cat[0]]) : P.in;
  const out = key(outEdge(c)), open = c.inAt ? new Set(c.inAt.map(key)) : null;
  return edgesOf(c.t).filter(e => key(e) !== out && (!open || open.has(key(e))));
}
const outPorts = c => PORTS[c.t] ? PORTS[c.t].out : [outEdge(c)];
const setGoods = rec => rec.in.filter(x => x !== 'catalyst'); // the goods a player assigns to input ports
const products = rec => rec.outs ? Object.keys(rec.outs) : [rec.out];
/* The good each edge takes (or gives): `chosen`, what the player set (c.eg or c.og, by edge), then the rest in turn so
   that every good has an edge; if what was set leaves a good with none, the last doubled-up edges give way. */
function spread(edges, goods, chosen) {
  const got = edges.map(e => chosen && goods.includes(chosen[key(e)]) ? chosen[key(e)] : null);
  const missing = () => goods.filter(g => !got.includes(g));
  let turn = 0;
  for (let n = 0; n < got.length; n++) if (!got[n]) got[n] = missing()[0] || goods[turn++ % goods.length];
  for (let n = got.length - 1; n >= 0 && missing().length; n--) if (got.filter(g => g === got[n]).length > 1) got[n] = missing()[0];
  return got;
}
function inGoods(c) {
  const rec = MACHINES[c.t], edges = inPorts(c), cat = PORTS[c.t] && PORTS[c.t].cat;
  const goods = spread(cat ? edges.slice(0, -1) : edges, setGoods(rec), c.eg);
  return cat ? goods.concat(['catalyst']) : goods;
}
const outGoods = c => spread(outPorts(c), products(MACHINES[c.t]), c.og);
/* Does the ported machine c take good it at input port n (a landing's `from` of -2 - n)? */
const portOk = (c, from, it) => from > -2 || !ported(c.t) || inGoods(c)[-2 - from] === it;
/* Inspector: tap a port of a ported machine to move it on to the next good. Each good keeps at least one port, so a
   good leaving its last port swaps with one that had the good arriving. A catalyst or byproduct port can't change. */
function setPortGood(s, r, i, j, side) {
  i = anchorOf(s.rooms[r], i);
  const c = s.rooms[r][i];
  if (!c || !ported(c.t)) return no('Only a machine bigger than six tiles has ports to set');
  const e = edgeAt(r, i, c, j, side);
  if (!e) return no('Not an outside edge');
  const ins = inPorts(c), outs = outPorts(c), rec = MACHINES[c.t];
  let edges, goods, list, field, n = ins.findIndex(x => key(x) === key(e));
  if (n >= 0 && (!PORTS[c.t] || !PORTS[c.t].cat || n < ins.length - 1)) { edges = ins; goods = inGoods(c); list = setGoods(rec); field = 'eg'; }
  else if ((n = outs.findIndex(x => key(x) === key(e))) >= 0) { edges = outs; goods = outGoods(c); list = products(rec); field = 'og'; }
  else return no('That port can’t change');
  if (list.length < 2) return no('It has only one good for that');
  const was = goods[n], next = list[(list.indexOf(was) + 1) % list.length];
  if (goods.filter(g => g === was).length === 1) { const k = goods.indexOf(next); goods[k] = was; } // a swap: nothing loses its port
  goods[n] = next;
  c[field] = Object.fromEntries(edges.map((x, k) => [key(x), goods[k]]).filter(([, g]) => g !== 'catalyst'));
  return { ok: true };
}
/* Retooling III: a big machine's input edges, at least one for each good its recipe takes (Retooling IV: at least one,
   but never below one a good for a ported machine); none chosen means every edge but the output. */
const inMin = (s, t) => isCache(t) ? 1 : ported(t) || !feature(s, 'retool4') ? MACHINES[t].in.length : 1;
const inAtOk = (t, a, out) => Array.isArray(a) && a.length >= (ported(t) ? MACHINES[t].in.length : 1) && a.every(e => edgeOk(t, e)) && new Set(a.map(String)).size === a.length && !a.some(e => String(e) === String(out));
const anchorOf = (cells, j) => j >= 0 && cells[j] && cells[j].t === 'sub' ? cells[j].at : j;
const partOf = (cells, k, a) => k >= 0 && (k === a || (!!cells[k] && cells[k].t === 'sub' && cells[k].at === a));
/* What side `side` of tile j is for the big building at a: 'out', 'in', or null for an edge inside it. */
function portAt(cells, r, a, j, side) {
  const c = cells[a];
  if (partOf(cells, nb(r, j, side), a)) return null;
  if (c.t === 'condenser') return null; // takes no goods
  if (isBigDoor(c.t) && !c.all && (side & 1) === (c.d & 1)) return null; // only its two long sides are open, until Open ground
  if (fixedPorts(c.t)) { // only its ports are open: goods in, products, byproduct and catalyst out
    const e = edgeAt(r, a, c, j, side), k = e && key(e), P = PORTS[c.t];
    return !e ? null : inPorts(c).some(x => key(x) === k) ? 'in' : P.out.concat(P.by ? [P.by] : [], P.cat ? [P.cat[1]] : []).some(x => key(x) === k) ? 'out' : 'closed';
  }
  if (hasBigOutput(c.t) && side === outSide(c) && j === outTile(r, a, c)) return 'out';
  if (isDump(c.t) && c.oe !== undefined) { const o = dumpOut(r, a, c); if (o.j === j && o.d === side) return 'out'; }
  return c.inAt && !c.inAt.some(e => edgeTile(r, a, c, e) === j && edgeSide(c, e) === side) ? 'closed' : 'in';
}
/* Every outside edge of the big building at a ('in', 'out' or 'closed'), for drawing its arrows. */
function footPorts(cells, r, a) {
  const c = cells[a], list = [];
  for (const j of footTiles(r, a, c.t, c.d) || []) for (const side of SIDES) {
    if (nb(r, j, side) < 0) continue;
    const kind = portAt(cells, r, a, j, side);
    if (kind) list.push({ j, side, kind });
  }
  if (ported(c.t)) { // and the good each port of a ported machine takes or gives
    const at = e => list.find(p => p.j === edgeTile(r, a, c, e) && p.side === edgeSide(c, e)), P = PORTS[c.t];
    inPorts(c).forEach((e, n) => { const p = at(e); if (p) p.it = inGoods(c)[n]; });
    outPorts(c).forEach((e, n) => { const p = at(e); if (p) p.it = outGoods(c)[n]; });
    if (P && P.by) { const p = at(P.by); if (p) { p.it = MACHINES[c.t].by; p.fixed = true; } }
    if (P && P.cat) for (const e of P.cat) { const p = at(e); if (p) { p.it = 'catalyst'; p.fixed = true; } }
  }
  return list;
}
/* How many of a big machine's input edges have nothing delivering into them. It won't start a cycle until it is 0; a wall,
   pillar or partition can't deliver, so those edges don't count. */
function unfedEdges(cells, r, a) {
  return footPorts(cells, r, a).filter(({ j, side, kind }) => {
    return kind === 'in' && !isFixed(cells[nb(r, j, side)]) && !fedFrom(cells, r, j, side);
  }).length;
}
/* Does something deliver into side `side` of tile j? */
function fedFrom(cells, r, j, side) {
  const m = beyond(cells, r, j, side);
  return splitterAt(cells, m) ? splitLinks(cells, r, m).outs.includes(opp(side)) : delivers(cells, r, j, side);
}
/* A small machine with several input sides but only one of them fed runs off one mixed line, like a mixed machine. */
const oneFed = (cells, r, j) => !isBig(cells[j].t) && SIDES.filter(k => takesFrom(cells[j], k) && fedFrom(cells, r, j, k)).length <= 1;
/* The tiles the building would cover, if they are all free (or already its own, for `self`), else null. */
function fits(cells, r, i, t, d, self) {
  const tiles = footTiles(r, i, t, d);
  if (!tiles) return null;
  return tiles.every(k => !cells[k] || (self !== undefined && anchorOf(cells, k) === self && !isFixed(cells[k]))) ? tiles : null;
}
function setFoot(cells, a, tiles) { for (const k of tiles) if (k !== a) cells[k] = { t: 'sub', at: a }; }
function clearFoot(cells, r, a) {
  const c = cells[a];
  for (const k of footTiles(r, a, c.t, c.d) || []) if (k !== a && partOf(cells, k, a)) cells[k] = null;
}
/* The sides tile j sends goods out of, for any part of any building. */
function outsAt(cells, r, j) {
  const c = j >= 0 && cells[j];
  if (!c) return [];
  if (c.t === 'sub' || isBig(c.t)) {
    const a = anchorOf(cells, j), m = cells[a];
    if (m && fixedPorts(m.t)) return SIDES.filter(side => portAt(cells, r, a, j, side) === 'out');
    return m && hasBigOutput(m.t) && outTile(r, a, m) === j ? [outSide(m)] : [];
  }
  return outDirs(c);
}
/* Does tile j take goods arriving from side `from`? Splitters are judged by splitLinks. */
function takesAt(cells, r, j, from) {
  const c = j >= 0 && cells[j];
  if (!c) return false;
  if (c.t === 'sub' || isBig(c.t)) { const a = anchorOf(cells, j); return !!cells[a] && portAt(cells, r, a, j, from) === 'in'; }
  if (isDoor(c.t)) return !c.ins || c.ins.includes(from);
  return c.t === 'lift' || own(BURNERS, c.t) || (c.t !== 'split' && takesFrom(c, from));
}

const BUILD = {
  belt:   { cost: 1 },
  buyer:  { cost: 25 },
  seller: { cost: 15 },
  lab:    { cost: 100 },
  split:  { cost: 10 },
  bridge: { cost: 25 },
  sorter: { cost: 60 },
  cache: { cost: 320000 },
  bigcache: { cost: 42000000 },
  lift:   { cost: 500 },
  center: { cost: 25000 },
  bigsell: { cost: 2500 },
  biglab: { cost: 6000 },
  scrub1: { cost: 3000, mech: 'pollution' }, // scrubbers, tiers 1 to 3 (see SCRUBBERS): only in runs with pollution
  scrubber: { cost: 8000, mech: 'pollution' },
  scrub3: { cost: 90000, mech: 'pollution' },
  gen1: { cost: 500, mech: 'power' }, // power plants, tiers 1 to 3 (see PLANTS): only in runs with power
  generator: { cost: 1200, mech: 'power' },
  gen3: { cost: 150000, mech: 'power' },
  depot: { cost: 1000, mech: 'wear' }, // there from the start of a run with wear: no research
  solar: { cost: 300, mech: 'power' },
  fixer: { cost: 2500 }, // clears jams in its reach (see FIXER)
  rebooter: { cost: 2500, mech: 'power' }, // restarts tripped machines in its reach (see FIXER and TRIP)
  booster: { cost: 8000 }, // speeds purchasers in reach while it burns waste or flux (see BOOSTERS)
  booster2: { cost: 3000000 },
  pipe: { cost: 50, mech: 'vents' }, // joins vents and the buildings touching it into a steam network (see VENT)
  condenser: { cost: 400000, mech: 'vents' }, // 2×1: takes the steam that reaches it and turns it into money (see VENT)
  heatcore: { cost: 20000000 }, // 2×2: burns flux to speed up machines near it, and slows labs and sellers there (see HEAT)
  wastedepot: { cost: 10000000 }, // takes the slag and scrap of the machines in its reach (see DUMPS)
  sanitation: { cost: 250000000 }, // 2×2: the same, much farther and faster
};
for (const k in BUILD) Words.named(BUILD[k], 'build', k, ['n']);
for (const k in MACHINES) BUILD[k] = Words.named(Object.assign({ cost: MACHINES[k].cost }, MACHINES[k].mech ? { mech: MACHINES[k].mech } : {}), 'machine', k, ['n']);

/* ---------- research ---------- */
// Ideas are hidden. One shows up as a clue once its prerequisites are researched, and becomes researchable once
// the clue is met. A clue is [kind, item, count]: 'study' counts goods a lab has taken in, 'make' goods produced
// (byproducts and bought ore included) and 'sell' goods sold. An item of '*' means any good.
const T = (id, cost, req, clue, u) => Words.named(Object.assign({ id, cost, req, clue, machines: [], ores: [], ups: [], bonus: null, feature: null }, u), 'research', id, ['n']);
const FREE_SEATS = 3, PAID_SEATS = 7;
const RESEARCH = [
  T('shaping', 15, [], [['study', 'iron_ingot', 10]], { machines: ['press'] }),
  T('copper', 25, [], [['study', 'iron_ore', 15]], { ores: ['copper_ore'], machines: ['crucible'] }),
  T('logistics', 30, [], [['make', 'iron_ingot', 60]], { machines: ['split', 'bridge'], ups: ['belt'] }),
  T('fixing', 300, ['logistics'], [['jam', '*', 10]], { machines: ['fixer'] }), // found by having a machine jammed
  T('assaying', 50, ['logistics', 'copper'], [['study', 'copper_ore', 20]], { feature: 'puritysort', ups: ['assay'], mech: 'purity' }),
  T('turbo', 80, ['logistics'], [['make', 'iron_ingot', 250]], { machines: ['blast'] }),
  T('wire', 40, ['copper', 'shaping'], [['study', 'copper_ingot', 10]], { machines: ['drawer'] }),
  T('gears', 60, ['shaping'], [['study', 'plate', 10]], { machines: ['cutter'] }),
  T('routing', 2000, ['logistics', 'copper'], [['sell', '*', 2500]], { feature: 'routing', machines: ['sorter'] }), // sorters, by good; Assaying adds by purity
  T('sensing', 150000, ['routing'], [['sell', '*', 12000]], { feature: 'sensing', ups: ['depth'] }),
  // Sellers and labs start with one open side. Each step opens more, at a much higher price.
  T('dock1', 3200, ['logistics'], [['sell', '*', 3000]], { feature: 'intake1' }),
  T('dock2', 3800000, ['dock1', 'routing'], [['sell', '*', 20000]], { feature: 'intake2' }),
  T('dock3', 38000000, ['dock2'], [['sell', '*', 100000]], { feature: 'intake3', machines: ['bigsell', 'biglab'] }),
  T('dock4', 120000000, ['dock3'], [['sell', '*', 400000]], { feature: 'intake4' }),
  T('timing', 960, ['logistics', 'shaping'], [['make', 'plate', 100]], { feature: 'ratios' }),
  T('activetune', 2400, ['timing'], [['make', 'plate', 300]], { feature: 'activetune' }),
  T('undo2', 200000, ['timing'], [['make', '*', 20000]], { feature: 'undo2' }),
  T('retool', 6400, ['timing'], [['make', '*', 3000]], { feature: 'retool' }),
  T('retool2', 150000, ['retool', 'routing'], [['make', '*', 20000]], { feature: 'retool2' }), // 60K RP slowed the third room in the pacing model
  T('drafting', 64000, ['timing'], [['make', '*', 8000]], { feature: 'bp10' }), // blueprint slots: 5, then 10, then 20 (bpCap)
  T('recycling', 720, ['gears', 'copper'], [['make', 'scrap', 20], ['make', 'slag', 20]], { machines: ['recycler', 'crusher'] }),
  T('alloys', 800, ['shaping'], [['study', 'iron_ingot', 60]], { ores: ['coal'], machines: ['converter'] }),
  T('lube', 2400, ['alloys'], [['study', 'coal', 30]], { bonus: { speed: 0.1 } }),
  T('modes', 120000, ['lube'], [['make', 'slag', 150], ['study', 'steel', 30]], { feature: 'modes' }),
  T('glass', 1200, ['alloys'], [['study', 'slag', 10]], { ores: ['sand'], machines: ['kiln', 'grinder'] }),
  T('motors', 1800, ['gears', 'wire', 'alloys'], [['study', 'gear', 15], ['study', 'wire', 15]], { machines: ['winder'] }),
  T('fixarm', 90000, ['fixing', 'motors'], [['make', 'motor', 150]], { feature: 'fixer2' }), // fixers reach further and look more often
  T('beams', 2000, ['alloys'], [['study', 'steel', 15]], { machines: ['beammill'] }),
  T('ledger', 3200, ['logistics'], [['sell', '*', 1500]], { feature: 'ledger' }),
  T('circuits', 35000, ['wire', 'glass', 'assaying'], [['study', 'glass', 15], ['study', 'wire', 25]], { machines: ['etcher'] }),
  T('gold', 70000, ['circuits'], [['study', 'circuit', 10]], { ores: ['gold_ore'], machines: ['refinery', 'chipfab'] }),
  T('undo3', 48000000, ['undo2', 'motors'], [['make', '*', 200000]], { feature: 'undo3' }),
  T('balance', 29000000, ['sensing', 'motors', 'beams'], [['make', '*', 60000]], { feature: 'balance' }),
  T('assembly', 90000, ['motors', 'beams'], [['study', 'motor', 10], ['study', 'beam', 10]], { machines: ['motorshop'] }),
  T('buffers', 3200000, ['sensing', 'assembly'], [['study', 'motor', 25]], { room: 2, machines: ['cache'] }),
  T('appraisal', 3000000, ['gold'], [['sell', 'gold_ingot', 100]], { bonus: { value: 0.1 } }),
  T('aluminium', 2300000, ['gold'], [['study', 'gold_ingot', 15]], { ores: ['bauxite'], machines: ['electro', 'roller'] }),
  T('computing', 4200000, ['aluminium', 'assembly'], [['study', 'chip', 10], ['study', 'foil', 10]], { machines: ['compute'] }),
  T('archives', 9000000, ['drafting', 'computing'], [['make', '*', 120000]], { feature: 'bp20' }),
  T('batteries', 6000000, ['aluminium'], [['study', 'foil', 25]], { ores: ['lithium'], machines: ['cellplant'] }),
  T('optics', 6800000, ['gold'], [['study', 'lens', 20], ['study', 'chip', 5]], { machines: ['bench'] }),
  T('dispatch', 30000, ['recycling', 'motors'], [['make', 'scrap', 300]], { machines: ['booster'] }), // purchaser boosters, mid game
  T('fluxing', 40000, ['recycling', 'alloys'], [['make', 'slag', 200]], { machines: ['fluxmill', 'washer'] }),
  T('reports', 50000, ['alloys', 'glass'], [['study', 'steel', 40], ['study', 'glass', 40]], { machines: ['assaylab'] }),
  T('testing', 4500000, ['reports', 'beams', 'aluminium'], [['study', 'assay_report', 20]], { machines: ['stresslab', 'center'] }),
  T('analytics', 38000000, ['testing', 'computing', 'assembly'], [['study', 'stress_report', 10]], { machines: ['analytics'] }),
  T('precision', 9000000, ['assembly'], [['study', 'engine', 10]], { bonus: { speed: 0.1 }, ups: ['tick'] }),
  T('headhunting', 12000000, ['ledger', 'computing'], [['sell', '*', 60000]], { feature: 'reroll', ups: ['scouts'] }), // rerolls: new applicants without the wait
  T('drones', 29000000, ['optics', 'batteries', 'assembly'], [['study', 'sensor', 5], ['study', 'cell', 5]], { machines: ['dronebay'] }),
  T('fixdrone', 30000000, ['fixarm', 'drones'], [['study', 'drone', 10]], { feature: 'fixer3' }),
  T('robotics', 48000000, ['computing', 'batteries'], [['study', 'computer', 5], ['study', 'engine', 5]], { machines: ['robotshop'] }),
  T('hubs', 60000000, ['dispatch', 'robotics', 'fluxing'], [['make', 'flux', 3000]], { machines: ['booster2'] }), // and late
  T('orbital', 96000000, ['computing', 'optics', 'batteries'], [['study', 'computer', 10], ['study', 'sensor', 10]], { machines: ['satbay'] }),
  T('retool3', 150000000, ['retool2', 'orbital'], [['make', '*', 2000000]], { feature: 'retool3' }), // choose a big machine's input edges, one a good at least
  // Aerospace, and the last tools.
  T('titanium', 96000000, ['aluminium', 'precision'], [['study', 'engine', 30]], { ores: ['titanium_ore'], machines: ['tifurnace'] }),
  T('bulkstorage', 125000000, ['buffers', 'titanium'], [['study', 'titanium', 30]], { room: 4, machines: ['bigcache'] }),
  T('magnetics', 120000000, ['motors', 'aluminium'], [['study', 'motor', 200]], { ores: ['rare_earth'], machines: ['magnetizer'] }),
  T('propellant', 120000000, ['batteries', 'fluxing'], [['make', 'flux', 2000]], { machines: ['fuelplant'] }),
  T('airframes', 200000000, ['titanium', 'beams'], [['study', 'titanium', 60]], { machines: ['welder'] }),
  T('servos', 240000000, ['magnetics', 'circuits', 'assembly'], [['study', 'magnet', 80]], { machines: ['servoline'] }),
  T('thrust', 320000000, ['propellant', 'titanium', 'precision'], [['study', 'fuel', 150], ['study', 'engine', 60]], { machines: ['thrusterworks'] }),
  T('avionics', 480000000, ['servos', 'orbital'], [['study', 'servo', 40], ['study', 'satellite', 15]], { machines: ['avionics'] }),
  T('rocketry', 800000000, ['airframes', 'thrust', 'avionics'], [['study', 'frame', 30], ['study', 'thruster', 20], ['study', 'avionics', 10]], { machines: ['rocketyard'] }),
  T('retool4', 1000000000, ['retool3', 'rocketry'], [['make', '*', 10000000]], { feature: 'retool4' }), // a big machine down to one edge
  // Megaworks: the heat core, and the 3×3 machines that take one good to a port (see PORTS).
  T('heat', 60000000, ['fluxing', 'precision'], [['make', 'flux', 5000]], { machines: ['heatcore'] }),
  T('arcworks', 150000000, ['titanium', 'beams'], [['make', 'steel', 20000]], { machines: ['arcfoundry'] }),
  T('catalysis', 250000000, ['arcworks', 'orbital'], [['study', 'chip', 200]], { ores: ['catalyst'], machines: ['reactor'] }),
  T('digestion', 350000000, ['arcworks', 'recycling'], [['make', 'slag', 100000]], { machines: ['digester'] }),
  // Waste depots: one with the Foundry, a bigger one with the Hangar.
  T('sweeping', 5000000, ['fluxing', 'assembly'], [['make', 'slag', 20000]], { room: 3, machines: ['wastedepot'] }),
  T('sanitation', 150000000, ['sweeping', 'titanium'], [['make', 'scrap', 200000]], { room: 4, machines: ['sanitation'] }),
  T('heat2', 500000000, ['heat', 'arcworks'], [['make', '*', 5000000]], { feature: 'heat2' }), // a second heat core in each room
  T('finetune', 640000000, ['precision', 'robotics'], [['make', '*', 5000000]], { feature: 'finetune' }),
  T('talentnetwork', 8000000, [], [['seat', '*', FREE_SEATS + PAID_SEATS]], { feature: 'talentnetwork' }),
  // More seats than money buys (see SEAT_CAPS).
  T('personnel', 40000000, ['headhunting', 'robotics'], [['sell', '*', 8000000]], { feature: 'seats25' }),
  T('quarters', 150000000, ['personnel', 'titanium'], [['sell', '*', 30000000]], { feature: 'seats50' }),
  T('township', 400000000, ['quarters', 'avionics'], [['sell', '*', 40000000]], { feature: 'seats100' }),
  // Pollution: these exist only at prestige levels that have it (see LEVELS).
  T('scrubbing', 60000, ['fluxing'], [['make', 'flux', 30]], { machines: ['scrubber'], mech: 'pollution' }),
  T('catalysts', 2500000, ['scrubbing', 'gold'], [['study', 'flux', 40]], { bonus: { smog: 0.2 }, mech: 'pollution' }),
  T('scrubtune', 3000, [], [['scrub', '*', 5000]], { feature: 'scrubtune', mech: 'pollution' }), // found by scrubbing smog: then scrubbers tune
  T('scrubbing3', 4000000, ['scrubbing'], [['scrub', '*', 200000]], { machines: ['scrub3'], mech: 'pollution' }),
  T('stacks', 20000000, ['catalysts', 'assembly'], [['sell', '*', 500000]], { bonus: { air: 0.25 }, mech: 'pollution' }),
  // Power.
  T('solar', 60, ['logistics'], [['make', 'iron_ingot', 150]], { machines: ['solar'], mech: 'power' }),
  T('coalpower', 900, ['alloys'], [['study', 'coal', 20]], { machines: ['generator'], mech: 'power' }),
  T('breakers', 2000, ['coalpower'], [['trip', '*', 3]], { machines: ['rebooter'], mech: 'power' }), // found by having machines trip
  T('drives', 150000, ['coalpower', 'motors'], [['make', 'motor', 300]], { bonus: { power: 0.2 }, mech: 'power' }),
  T('grid', 6000000, ['drives', 'circuits'], [['study', 'circuit', 300]], { bonus: { gen: 0.25 }, mech: 'power' }),
  T('traps', 120, ['logistics'], [['make', 'iron_ingot', 100]], { bonus: { leak: 0.5 }, mech: 'vents' }), // pipes leak half
  T('superheat', 2500, ['alloys'], [['study', 'steel', 20]], { bonus: { steam: 0.25 }, mech: 'vents' }),
  T('superheat2', 400000, ['superheat', 'motors'], [['make', 'motor', 2000]], { bonus: { steam: 0.25 }, mech: 'vents' }),
  T('condensers', 3000000, ['superheat2'], [['study', 'motor', 300]], { machines: ['condenser'], mech: 'vents' }), // the late answer to a network too big for its machines
  T('fuelcells', 30000000, ['grid', 'batteries'], [['study', 'cell', 300]], { machines: ['gen3'], mech: 'power' }),
  // Wear.
  T('hardened', 120000, ['beams'], [['make', 'beam', 200]], { bonus: { wear: 0.3 }, mech: 'wear' }),
  T('crews', 4000000, ['hardened', 'motors', 'assembly'], [['study', 'motor', 300]], { feature: 'crews', mech: 'wear' }),
  // Rust.
  T('coating', 1000000, ['logistics', 'alloys'], [['make', 'steel', 200]], { feature: 'coated', mech: 'rust' }),
  T('sealed', 9000000, ['coating', 'aluminium'], [['study', 'foil', 100]], { feature: 'sealed', mech: 'rust' }),
  // Charters: a second and a third reroll of each offer.
  T('terms', 20000, ['ledger'], [['sell', '*', 8000]], { feature: 'charterlen', mech: 'charters' }),
  T('negotiation', 60000, ['ledger'], [['sell', '*', 20000]], { feature: 'charter2', mech: 'charters' }),
  T('lobbying', 5000000, ['negotiation', 'assembly'], [['sell', '*', 200000]], { feature: 'charter3', mech: 'charters' }),
];
// Upgrades bought with research points. Each stays hidden until a research or milestone opens it (see upOpen).
// Each level costs `mult` times the last and then `steep` times more again for every level already bought, so
// prices climb faster and faster: the first few come easily, the last only near the end of the game.
const REPEAT = [
  { id: 'belt', base: 160, mult: 21, steep: 3, max: 4 },
  { id: 'depth', base: 300000, mult: 100, max: 2 }, // opened by Clog sensing
  { id: 'buy', base: 120, mult: 2.39, steep: 1.12, max: 11 },
  { id: 'assay', base: 240, mult: 3.56, steep: 1.2, max: 8, mech: 'purity' },
  { id: 'mach', base: 400, mult: 2.75, steep: 1.15, max: 10 },
  { id: 'market', base: 240, mult: 2.35, steep: 1.1, max: 12 },
  { id: 'labs', base: 320, mult: 2.57, steep: 1.15, max: 10 },
  { id: 'tick', base: 24000000, mult: 1.19, steep: 1.3, max: 6 },
  { id: 'scouts', base: 60000000, mult: 5, max: 2 },
];
// Tuning one machine, bought with money: level n costs `cost` times its price, times `grow`^n (a scrubber kind, `scrub`).
// It opens once that kind has run `after` cycles. Fine tuning (research) adds `fine` levels past `max`.
for (const u of REPEAT) Words.named(u, 'upgrade', u.id, ['n', 'd']);
const TUNE = { step: 0.12, max: 10, fine: 5, after: 50, cost: 4.5, scrub: 10, grow: 1.45 };
const tuneMax = s => TUNE.max + (feature(s, 'finetune') ? TUNE.fine : 0);
// Keep the first two tiers affordable in the Annex and spread the final tiers across later play.
const AWAY = [
  { id: 'cap', costs: [5000, 40000, 640000, 12000000] },
  { id: 'eff', costs: [10000, 90000, 1200000, 35000000] },
].map(u => ({ ...u, max: u.costs.length }));

/* ---------- staff ---------- */
// Roll perk count and footprint separately. The old base reach remains the fallback for older saves.
const RARITY = [
  { m: 0.15, reach: 1, focus: 1, perks: [[1, 90], [2, 10]], rolls: [[1, 90], [2, 10]], c: '#c3cbcd' },
  { m: 0.20, reach: 1, focus: 1, perks: [[1, 65], [2, 35]], rolls: [[1, 40], [2, 35], [3, 25]], c: '#72d37a' },
  { m: 0.24, reach: 1, focus: 2, perks: [[1, 20], [2, 65], [3, 15]], rolls: [[1, 15], [2, 55], [3, 25], [4, 5]], c: '#5fb0ff' },
  { m: 0.30, reach: 2, focus: 3, perks: [[2, 60], [3, 35], [4, 5]], rolls: [[2, 15], [3, 45], [4, 35], [5, 5]], c: '#c793ff' },
  { m: 0.38, reach: 4, focus: 4, perks: [[2, 20], [3, 65], [4, 15]], rolls: [[3, 15], [4, 50], [5, 30], [6, 5]], c: '#ffb327' },
];
const REACH_TILES = [0, 4, 8, 12, 24, 48, 80], MAX_REACH = REACH_TILES.length - 1;
const staffReach = a => a.reach || RARITY[a.rar].reach; // staff from before reach rolled have their rarity's
AWAY.forEach(u => Words.named(u, 'away', u.id, ['n', 'd']));
RARITY.forEach((r, k) => Words.named(r, 'rarity', k, ['n']));

// Total earned this run, on a log scale. These anchor the opening, late Annex, Hangar and post-Launch odds.
const HIRING_ODDS = [
  [2000, [90, 9, 1, 0, 0]],
  [2000000, [62, 31, 6, 0.9, 0.1]],
  [10000000000, [20, 35, 32, 11, 2]],
  [1000000000000, [0, 5, 30, 55, 10]],
];
const TALENT_SHIFT = 0.05;
function oddsOf(s) {
  const earned = Math.max(HIRING_ODDS[0][0], Math.min(HIRING_ODDS[HIRING_ODDS.length - 1][0], s.earned));
  const i = HIRING_ODDS.findIndex(([goal], k) => k > 0 && earned <= goal);
  const [low, from] = HIRING_ODDS[i - 1], [high, to] = HIRING_ODDS[i];
  const p = (Math.log(earned / low) / Math.log(high / low)) ** 0.8;
  const odds = from.map((n, k) => (n + (to[k] - n) * p) / 100);
  if (!s.research?.talentnetwork) return odds;
  // Move a slice of eligible applicants up exactly one tier. Already Legendary applicants stay there.
  const legendary = odds.length - 1, moved = TALENT_SHIFT / (1 - odds[legendary]);
  return odds.map((n, k) => n * (k === legendary ? 1 : 1 - moved) + (odds[k - 1] || 0) * moved);
}
// stat, target, strength multiplier, roll weight; then, for perks that belong to a prestige mechanic, the
// mechanic (they are only rolled while it is in play) and what they weigh in wages per point of strength (1 if not
// given), so a perk with a big multiplier isn't paid as if it were that much stronger.
// Targets: a family (buyer, smelt, parts, combine, assemble, seller, lab), `any` (purchasers and machines), `machine`,
// `all` (every building: purchasers, machines, sellers, labs and burners), `belt` (belts, splitters and sorters) and
// `room`: a whole-room perk, only for Epic and Legendary staff, of which the strongest of each kind in a room counts.
// Job titles are in the dictionary (words.js), by stat and target.
const PERKS = [
  ['speed', 'buyer', 1, 9], ['speed', 'smelt', 1.2, 10],
  ['speed', 'parts', 1.2, 10], ['speed', 'combine', 1.2, 9],
  ['speed', 'assemble', 1.2, 7], ['speed', 'any', 0.7, 4],
  ['yield', 'buyer', 0.6, 4], ['yield', 'smelt', 0.6, 4],
  ['yield', 'parts', 0.6, 4], ['yield', 'combine', 0.6, 3],
  ['yield', 'assemble', 0.5, 2], ['value', 'seller', 0.8, 9],
  ['rp', 'lab', 1.4, 9], ['purity', 'buyer', 0.8, 7, 'purity'],
  ['refine', 'machine', 0.6, 6, 'purity'], ['grade', 'machine', 1, 5, 'purity'],
  ['smog', 'all', 1.5, 7, 'pollution', 2 / 3], ['power', 'all', 1.5, 7, 'power', 2 / 3],
  ['wear', 'machine', 2.5, 7, 'wear', 0.4], ['rust', 'belt', 3, 6, 'rust', 1 / 3],
  ['speed', 'room', 0.25, 3, null, 5], // a named room, with its own strength roll
  ['air', 'room', 0.8, 5, 'pollution', 1.25], ['mains', 'room', 1, 5, 'power', 1.25],
  ['wear', 'room', 0.8, 4, 'wear', 1.25], ['rust', 'room', 0.8, 4, 'rust', 1.25],
  ['fix', 'fixer', 1.5, 4, 'fixer', 0.5], // Troubleshooters: fixers in reach look more often, move faster and reach further
  ['steam', 'machine', 1.5, 7, 'vents', 2 / 3], // Pipefitters: machines in reach draw less steam
  // Reach comes in whole tiles (see wholeReach): a ring more round a waste depot or a heat core in theirs.
  ['reach', 'wastedepot', 4, 4, null, 0.25], ['reach', 'heatcore', 4, 3, null, 0.25],
  ['heat', 'heatcore', 1.5, 3, null, 2 / 3], // a heat core in reach speeds its machines more
];
/* Whether a perk or flaw tied to `k` is in play: a prestige mechanic, or 'fixer' once Troubleshooting is known
   (in this run or an earlier one, so kept staff don't lose it at a fresh start). */
const inPlay = (s, k) => k === 'fixer' ? knownIdea(s, 'fixing') : mech(s, k);
const ROOM_RAR = 3; // Epic and up can roll whole-room perks
/* Flaws, from prestige 1: stat, target, strength multiplier, roll weight, mechanic; their names are in the dictionary.
   A flaw works like a perk turned around, on the tiles in the staffer's reach (its strength is negative); Pricey raises
   their pay instead.
   Most applicants have one, fewer the rarer they are and no Legendary; a flawed staffer's perks roll `boost` times
   as strong and their wage drops by `cut` of their rarity's strength (Pricey's goes up by half instead). A flaw never
   works against one of the staffer's own perks: a Smelter is never slow at smelting, a Steward never a Smoker. */
const FLAWS = [
  ['value', 'seller', 0.8, 6], ['rp', 'lab', 1, 4],
  ['speed', 'buyer', 1, 2], ['speed', 'smelt', 1, 2], ['speed', 'parts', 1, 2],
  ['speed', 'combine', 1, 2], ['speed', 'assemble', 1, 2], ['wage', 'self', 0.5, 4],
  ['refine', 'machine', 0.6, 5, 'purity'], ['smog', 'all', 1.5, 5, 'pollution'],
  ['power', 'all', 1.5, 5, 'power'], ['wear', 'machine', 2.5, 5, 'wear'],
  ['rust', 'belt', 3, 5, 'rust'], ['fix', 'fixer', 1.5, 3, 'fixer'],
  ['leak', 'pipe', 3, 5, 'vents'], // Leaky: pipes in reach leak more
  ['reach', 'wastedepot', 4, 3], ['reach', 'heatcore', 4, 2], ['heat', 'heatcore', 1.5, 2],
];
// A reach perk or flaw is a whole number of rings, at least one: its roll rounded.
const wholeReach = (k, m) => k === 'reach' ? Math.sign(m) * Math.max(1, Math.round(Math.abs(m))) : m;
const FLAW = { odds: [0.7, 0.55, 0.35, 0.2, 0], boost: 1.35, cut: 1, from: 1 }; // `from`: the first prestige level with flaws
const flawOf = f => f && FLAWS.find(x => x[0] === f.k && x[1] === f.t);
// Names, in the skin in use: a member of staff is named for their first perk; a flaw has a name of its own.
const perkTitle = p => Words.word('perk', p.k + ':' + p.t);
const flawTitle = f => Words.word('flaw', f.k + ':' + f.t);
const staffTitle = a => a.perks.length ? perkTitle(a.perks[0]) : a.title;
// The families each target covers, to tell whether a flaw would work against a perk.
const MAKERS = ['buyer', 'smelt', 'parts', 'combine', 'assemble'];
const namedRoomSpeed = p => p.k === 'speed' && p.t === 'room';
const SPAN = { any: MAKERS, machine: MAKERS.slice(1), all: [...MAKERS, 'seller', 'lab', 'burner'], room: [...MAKERS.slice(1), 'belt'] };
const spanOf = p => namedRoomSpeed(p) ? MAKERS : SPAN[p.t] || [p.t];
const clash = (a, b) => a.k === b.k && spanOf(a).some(x => spanOf(b).includes(x));
const BELTS = new Set(['belt', 'split', 'sorter', 'lift', 'bridge']); // the belt pieces goods rust on (a lift counts once, its exit not)
/* Does a perk or flaw aimed at `t` reach a building of kind `type`? */
function hits(t, type) {
  switch (t) {
    case 'any': return isMaker(type);
    case 'machine': return isMachine(type);
    case 'all': return isMaker(type) || family(type) === 'seller' || family(type) === 'lab' || own(BURNERS, type);
    case 'belt': return BELTS.has(type);
    case 'fixer': return type === 'fixer' || type === 'rebooter'; // Troubleshooters work on rebooters too
    case 'wastedepot': return isDump(type); // both sizes
    default: return t === family(type);
  }
}
const NAMES = Words.names(0); // a save keeps the industrial name; each skin shows its own in the same place
// The most staff can add to a tile, and (FLOOR) the most flaws can take: a tile's figures are summed, then held between.
const CAPS = { speed: 1.5, yield: 0.75, value: 1.0, rp: 1.5, purity: 0.5, refine: 0.4, grade: 0.5, smog: 0.6, power: 0.6, wear: 1, rust: 1, air: 1, mains: 1, fix: 1.5, steam: 0.6, leak: 1, reach: 2, heat: 1 };
const FLOOR = { speed: -0.5, value: -0.5, rp: -0.5, refine: -0.4, smog: -1, power: -1, wear: -1, rust: -1, fix: -0.5, steam: -1, leak: -2, reach: -2, heat: -0.9 };
const PURITY_POINTS = 50; // a purity perk of 0.2 adds 10 points; so do refine and grade perks

function weighted(list, weight, rng) {
  let total = 0; for (const x of list) total += weight(x);
  let r = rng() * total;
  for (const x of list) { r -= weight(x); if (r < 0) return x; }
  return list[list.length - 1];
}
function makeStaff(state, rar, rng) {
  const def = RARITY[rar], perks = [];
  const roll = table => weighted(table, x => x[1], rng)[0];
  const count = roll(def.perks), reach = roll(def.rolls);
  const typicalCount = rar < 2 ? 1 : rar < 4 ? 2 : 3;
  const breadth = Math.sqrt(typicalCount / count);
  const focus = Math.sqrt(REACH_TILES[def.focus] / REACH_TILES[reach]);
  const flawed = level(state) >= FLAW.from && rng() < FLAW.odds[rar], boost = flawed ? FLAW.boost : 1;
  const strength = (mult, more = 1) => Math.max(0.05, Math.round(def.m * mult * more * (0.85 + rng() * 0.3) * 100) / 100);
  const families = new Set(Object.keys(BUILD).filter(t => unlocked(state, t)).map(family));
  if (families.has('rebooter')) families.add('fixer');
  const localTargets = [...MAKERS, 'seller', 'lab', 'fixer', 'wastedepot', 'heatcore'];
  const available = p => (!p[4] || inPlay(state, p[4])) && (!localTargets.includes(p[1]) || families.has(p[1]));
  const pool = PERKS.filter(p => available(p) && (p[1] !== 'room' || rar >= ROOM_RAR));
  for (let k = 0; k < count; k++) {
    const p = weighted(pool, x => x[3], rng);
    pool.splice(pool.indexOf(p), 1);
    const perk = { k: p[0], t: p[1] };
    if (namedRoomSpeed(perk)) {
      perk.room = Math.floor(rng() * roomCount(state));
      const scale = Math.sqrt(floorTiles(0) / floorTiles(perk.room));
      perk.m = Math.max(0.02, Math.min(0.10, Math.round((5 + rng() * 5) * breadth * scale) / 100));
    } else perk.m = wholeReach(p[0], strength(p[2], boost * breadth * (p[1] === 'room' ? 1 : focus)));
    perks.push(perk);
  }
  const first = perks[0];
  const a = { id: state.nextId++, name: NAMES[(rng() * NAMES.length) | 0], title: Words.canon('perk', first.k + ':' + first.t),
    rar, perks, look: (rng() * 100000) | 0, paid: 0, reach };
  if (flawed) { // Pricey clashes with nothing, so there is always one to roll
    const f = weighted(FLAWS.filter(f => available(f) && !perks.some(p => clash(p, { k: f[0], t: f[1] }))), x => x[3], rng);
    a.flaw = { k: f[0], t: f[1], m: f[0] === 'wage' ? f[2] : wholeReach(f[0], -strength(f[2])) };
  }
  return a;
}
/* Makes a member of staff fit the run. A perk or flaw whose pressure is off isn't rolled again: it goes dormant
   (`dormant`), doing nothing and costing no wage this run, and works again in a run with that pressure on. A perk
   this version doesn't know, or a whole-room perk below Epic, is rolled again from those in play, keeping how strong
   a roll it was; so is a flaw this version doesn't know, or one that would work against one of their perks; and below
   prestige 1 the flaw goes, and with it the strength it gave their perks (the dev build's level switch, or a save
   from one). Returns whether anything changed. */
const dormant = (s, p) => { const e = PERKS.find(x => x[0] === p.k && x[1] === p.t) || flawOf(p); return !!(e && e[4] && !inPlay(s, e[4])); };
function fitStaff(s, a, rng) {
  const def = RARITY[a.rar], on = e => !!e && (!e[4] || inPlay(s, e[4])), entry = p => PERKS.find(x => x[0] === p.k && x[1] === p.t);
  const round = m => Math.max(0.05, Math.round(m * 100) / 100);
  let changed = false;
  if (a.flaw && level(s) < FLAW.from) {
    for (const p of a.perks) if (!namedRoomSpeed(p)) p.m = round(p.m / FLAW.boost);
    delete a.flaw; changed = true;
  }
  a.perks.forEach((p, k) => {
    const e = entry(p);
    if (e && (p.t !== 'room' || a.rar >= ROOM_RAR) && (!namedRoomSpeed(p) || int(p.room, ROOMS.length - 1))) return; // known: in play, or dormant
    const pool = PERKS.filter(x => !(x[0] === 'speed' && x[1] === 'room') && on(x) && !a.perks.some(q => q.k === x[0] && q.t === x[1]) && (x[1] !== 'room' || a.rar >= ROOM_RAR));
    const x = weighted(pool, y => y[3], rng);
    delete p.room;
    Object.assign(p, { k: x[0], t: x[1], m: wholeReach(x[0], round(p.m / (e ? e[2] : 1) * x[2])) });
    if (k === 0) a.title = Words.canon('perk', x[0] + ':' + x[1]);
    changed = true;
  });
  if (a.flaw) {
    const f = flawOf(a.flaw);
    if (!f || a.perks.some(p => clash(p, a.flaw))) {
      const x = weighted(FLAWS.filter(y => on(y) && !a.perks.some(p => clash(p, { k: y[0], t: y[1] }))), y => y[3], rng);
      const size = f && f[0] !== 'wage' ? -a.flaw.m / f[2] : def.m; // the roll's strength, before its multiplier
      a.flaw = { k: x[0], t: x[1], m: x[0] === 'wage' ? x[2] : wholeReach(x[0], -round(size * x[2])) };
      changed = true;
    }
  }
  return changed;
}
/* Fits every member of staff, and any applicants waiting, to the level in play; returns how many changed. */
function fitRoster(s, rng = () => random(s)) {
  let n = 0;
  for (const a of s.staff.concat(s.applicants || [])) if (fitStaff(s, a, rng)) n++;
  return n;
}
/* Wages. Staff take a share of every sale, after the pollution levy. The share grows with the factory, so early on
   staff cost next to nothing and wages become something to weigh later in the game. A member of staff's weight is 0.5
   plus their perks' strength (big-multiplier perks counted for their strength before it: see PERKS), less a flaw's
   cut, a quarter more for each step of reach past the first, and half as much again for the Pricey. Each point of
   weight takes `rate` of sales once every room is owned, and (rooms owned ÷ all rooms)² of that before: 1/64 of it in
   the Garage, a quarter with four rooms. Benched staff take half. A share under `min` is nothing at all: they work for
   the experience (everyone in the Garage, until about the Mill). A share of each sale can always be paid, so wages
   never put a factory in debt or stop its staff; together they take at most `cap`. */
const WAGE = { rate: 0.002, base: 0.5, bench: 0.5, cap: 0.9, min: 0.0001 };
const perkPay = p => { const e = PERKS.find(x => x[0] === p.k && x[1] === p.t); return p.m * (e && e[5] || 1); };
function wageWeight(a, s = null) { // `s`: the run, whose dormant perks cost nothing
  const f = a.flaw, cut = f && f.k !== 'wage' ? FLAW.cut * RARITY[a.rar].m : 0;
  return Math.max(WAGE.base / 2, WAGE.base + a.perks.reduce((t, p) => t + (s && dormant(s, p) ? 0 : perkPay(p)), 0) - cut)
    * (1 + (staffReach(a) - 1) / 4) * (f && f.k === 'wage' ? 1 + f.m : 1);
}
const wageRate = s => WAGE.rate * Math.pow(roomCount(s) / BUYABLE, 2); // a point of weight's share
/* The share of every sale one member of staff takes: on the floor, or benched. */
const wageOf = (s, a, bench = false) => { const w = wageWeight(a, s) * wageRate(s) * (bench ? WAGE.bench : 1) * (1 - charterSum(s, 'wage')); return w < WAGE.min ? 0 : w; };
function onFloor(s) {
  const on = new Set();
  for (const cells of s.rooms) for (const c of cells) if (c && c.t === 'staff') on.add(c.sid);
  return on;
}
function payroll(s) { // the share of every sale all staff take together
  const on = onFloor(s);
  return Math.min(WAGE.cap, s.staff.reduce((t, a) => t + wageOf(s, a, !on.has(a.id)), 0));
}
/* Seats: everyone on staff has one, on the floor or benched. Three come free and seven more can be bought, each about
   eleven times the last, up to ten (the tenth near the Hangar's price). Research then raises the number of seats to
   25, 50 and 100 (SEAT_CAPS), seats and all. A factory with more staff than seats keeps them, but can't recruit or
   hire until it has a seat free. */
const SEATS = { base: 5000, mult: 11, max: PAID_SEATS };
const SEAT_CAPS = [['seats25', 25], ['seats50', 50], ['seats100', 100]];
const seatsOf = s => SEAT_CAPS.reduce((n, [f, k]) => feature(s, f) ? Math.max(n, k) : n, FREE_SEATS + s.seats);
const seatsFull = s => s.staff.length >= seatsOf(s);
const benchCount = s => { const on = onFloor(s); return s.staff.filter(a => !on.has(a.id)).length; };
const seatCost = s => Math.round(SEATS.base * Math.pow(SEATS.mult, s.seats));
const canBuySeat = s => s.seats < SEATS.max && seatsOf(s) < FREE_SEATS + SEATS.max + 1;
function buySeat(s) {
  if (!canBuySeat(s)) return no(s.seats >= SEATS.max ? 'Ten {seat/s} is as many as money buys: {research} brings more' : '{Research} has brought more {seat/s} than money buys');
  const cost = seatCost(s);
  if (s.money < cost) return no('Not enough money');
  pay(s, cost, 'staff'); s.seats++;
  return { ok: true, cost };
}
const recruitCost = s => Math.round(150 * Math.pow(1.2, s.hires));
/* After each recruit the next waits HIRING.wait seconds times the number of staff then (on the floor or benched) to the
   power HIRING.pow: 1 min with one or nobody, 8 with four, 32 with ten, 2 h with 25, 6 h with 50 and 17 h with 100,
   so a roster of a hundred takes about a month of waits. Letting someone go afterwards doesn't shorten it. It counts
   down in game time, time away included. */
const HIRING = { wait: 60, pow: 1.5 };
const hireWait = s => HIRING.wait * Math.pow(Math.max(1, s.staff.length), HIRING.pow) * (1 - charterSum(s, 'wait'));
/* Three applicants at today's odds. Nothing is guaranteed: a Rare is luck, and rerolls. */
function batch(s, rng) {
  const odds = oddsOf(s), list = [];
  for (let k = 0; k < 3; k++) list.push(makeStaff(s, RARITY.indexOf(weighted(RARITY, x => odds[RARITY.indexOf(x)], rng)), rng));
  return list;
}
function recruit(s, rng = Math.random) {
  if (!feature(s, 'staff')) return no('Nobody is hiring yet');
  if (s.applicants) return no('Hire one of the current applicants, or decline them all, first');
  if (seatsFull(s)) return no('Every {seat} is taken: buy {seat/a}, promote or let someone go');
  if (s.wait > 0) return no('No new applicants yet');
  const cost = recruitCost(s);
  if (s.money < cost) return no('Not enough money');
  pay(s, cost, 'staff');
  const list = batch(s, rng);
  s.hires++; s.wait = hireWait(s);
  list.forEach(a => { a.paid = cost; });
  s.applicants = list;
  return { ok: true };
}
/* Send every applicant away. The next batch comes when the wait that began with this recruit runs out. */
function decline(s) {
  if (!s.applicants) return no('Nobody is waiting');
  s.applicants = null;
  return { ok: true };
}
/* Rerolls (Headhunting): send the applicants on show away and see three new ones at once, without the wait. The bank
   holds one, and one more for each level of Talent scouts, up to three; a new place in it comes with a reroll in it.
   A spent reroll is banked again after the same wait as the next batch of applicants would take (hireWait, as it
   stands when the wait starts), in game time and while away, one at a time. */
const REROLL = { base: 1 };
const rerollCap = s => feature(s, 'reroll') ? REROLL.base + (s.rep.scouts || 0) : 0;
function bankRerolls(s, dt) {
  const b = s.reroll, cap = rerollCap(s);
  if (cap > b.cap) b.n += cap - b.cap;
  b.cap = cap; b.n = Math.min(b.n, cap);
  if (b.n >= cap) { b.wait = 0; return; }
  if (!(b.wait > 0)) b.wait = hireWait(s);
  b.wait -= dt;
  while (b.wait <= 0 && b.n < cap) { b.n++; b.wait = b.n < cap ? b.wait + hireWait(s) : 0; }
}
function reroll(s, rng = Math.random) {
  bankRerolls(s, 0);
  if (!rerollCap(s)) return no('Needs {research:headhunting}');
  if (!s.applicants) return no('Nobody to send away');
  if (s.reroll.n < 1) return no('No reroll banked yet');
  s.reroll.n--;
  const paid = s.applicants[0].paid, list = batch(s, rng);
  list.forEach(a => { a.paid = paid; });
  s.applicants = list;
  bankRerolls(s, 0); // the wait for the next one starts now
  return { ok: true };
}
function hire(s, k) {
  if (!s.applicants || !s.applicants[k]) return no('No applicant there');
  if (seatsFull(s)) return no('Every {seat} is taken: buy {seat/a}, promote or let someone go');
  s.staff.push(s.applicants[k]); s.applicants = null;
  return { ok: true };
}
function staffPos(s, sid) {
  for (let r = 0; r < s.rooms.length; r++) {
    const i = s.rooms[r].findIndex(c => c && c.t === 'staff' && c.sid === sid);
    if (i >= 0) return { r, i };
  }
  return null;
}
function dismiss(s, sid) {
  const k = s.staff.findIndex(a => a.id === sid);
  if (k < 0 || staffPos(s, sid)) return no('Bench them first');
  pay(s, -Math.round(s.staff[k].paid * 0.25), 'staff');
  s.staff.splice(k, 1);
  return { ok: true };
}
const benched = (s, rar) => s.staff.filter(a => a.rar === rar && !staffPos(s, a.id));
function promote(s, rar, rng = Math.random) {
  const pool = benched(s, rar);
  if (rar >= RARITY.length - 1 || pool.length < 3) return no('Needs three benched {staff} of one rarity');
  const used = pool.slice(0, 3);
  s.staff = s.staff.filter(a => !used.includes(a));
  const a = makeStaff(s, rar + 1, rng);
  a.paid = used.reduce((t, x) => t + x.paid, 0);
  s.staff.push(a);
  return { ok: true, staff: a };
}
/* The tiles a reach covers around tile i: 1 the four sides, 2 the eight around, 3 a diamond of radius 2, and 4, 5
   and 6 squares of 5×5, 7×7 and 9×9. */
function inReach(dx, dy, reach) {
  const man = Math.abs(dx) + Math.abs(dy), che = Math.max(Math.abs(dx), Math.abs(dy));
  return man > 0 && (reach === 1 ? man === 1 : reach === 2 ? che === 1 : reach === 3 ? man <= 2 : che <= reach - 2);
}
function reachCells(r, i, reach) {
  const out = [], w = ROOMS[r].w, h = ROOMS[r].h, x = i % w, y = (i / w) | 0, R = Math.max(2, reach - 2);
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    if (!inReach(dx, dy, reach)) continue;
    const X = x + dx, Y = y + dy;
    if (X >= 0 && Y >= 0 && X < w && Y < h) out.push(Y * w + X);
  }
  return out;
}
/* Staff boosts (and flaws) by tile: mods[r][i] holds a building's figures, summed over the staff in reach and held
   between FLOOR and CAPS, with `by` listing who gives what. mods.room[r] holds a room's whole-room perks: of each
   kind, the strongest placed in that room. */
const noMods = () => ({ speed: 0, yield: 0, value: 0, rp: 0, purity: 0, refine: 0, grade: 0, smog: 0, power: 0, wear: 0, rust: 0, fix: 0, steam: 0, leak: 0, reach: 0, heat: 0, by: [] });
function computeMods(s) {
  const mods = s.rooms.map(cells => new Array(cells.length).fill(null));
  mods.room = s.rooms.map(() => null);
  const supervisors = s.rooms.map(() => null);
  s.rooms.forEach((cells, r) => cells.forEach((c, i) => {
    if (!c || c.t !== 'staff') return;
    const a = s.staff.find(x => x.id === c.sid);
    if (!a) return;
    const live = a.perks.filter(p => !dormant(s, p)), x = staffBoost(s, a); // perks and flaws of pressures that are off do nothing; a charter can make perks stronger or weaker
    for (const p of live) if (p.t === 'room') {
      const pm = p.m * x;
      if (namedRoomSpeed(p)) {
        if (p.room === r && pm > (supervisors[r]?.m || 0)) supervisors[r] = { name: a.name, k: p.k, m: pm, room: true };
        continue;
      }
      const R = mods.room[r] || (mods.room[r] = { air: 0, mains: 0, wear: 0, rust: 0, by: [] });
      if (pm > R[p.k]) { R[p.k] = pm; R.by = R.by.filter(b => b.k !== p.k).concat({ name: a.name, k: p.k, m: pm }); }
    }
    const near = live.filter(p => p.t !== 'room').concat(a.flaw && a.flaw.k !== 'wage' && !dormant(s, a.flaw) ? [a.flaw] : []);
    const done = new Set();
    for (const k of reachCells(r, i, staffReach(a))) {
      const j = anchorOf(cells, k), t = cells[j] && cells[j].t;
      if (!t || done.has(j)) continue;
      done.add(j);
      for (const p of near) {
        if (!hits(p.t, t)) continue;
        const m = mods[r][j] || (mods[r][j] = noMods()), pm = p === a.flaw ? p.m : p.m * x;
        m[p.k] += pm;
        m.by.push({ name: a.name, k: p.k, m: pm, flaw: p === a.flaw });
      }
    }
  }));
  supervisors.forEach((lead, r) => {
    if (!lead) return;
    s.rooms[r].forEach((c, i) => {
      if (!c || !isMaker(c.t)) return;
      const m = mods[r][i] || (mods[r][i] = noMods());
      m.speed += lead.m; m.by.push(lead);
    });
  });
  for (const room of mods) for (const m of room) if (m) for (const k in CAPS) if (k in m) m[k] = Math.max(FLOOR[k] || 0, Math.min(CAPS[k], m[k]));
  // The charter's clauses on buildings come on top of staff, past their caps; nothing runs, sells or teaches below a tenth.
  const ch = charterNow(s).filter(onTile);
  if (ch.length) s.rooms.forEach((cells, r) => cells.forEach((c, i) => {
    if (!c) return;
    for (const cl of ch) if (clauseHits(cl, r, c)) {
      const m = mods[r][i] || (mods[r][i] = noMods());
      m[cl.k] += cl.m; m.by.push({ charter: cl, k: cl.k, m: cl.m, flaw: cl.m < 0 });
      for (const k of ['speed', 'value', 'rp']) m[k] = Math.max(-0.9, m[k]);
    }
  }));
  return mods;
}
/* A staff figure on a tile: what staff in reach give, plus the room's whole-room perk of that kind, within the caps.
   `mods` may be null: no staff. */
function staffStat(mods, r, i, k) {
  if (!mods) return 0;
  const m = mods[r] && mods[r][i], R = mods.room && mods.room[r];
  return Math.max(FLOOR[k] || 0, Math.min(CAPS[k], (m ? m[k] || 0 : 0) + (R ? R[k] || 0 : 0)));
}

/* ---------- state ---------- */
/* A room's floor as built. `open` lists partition tiles already blasted away. */
function emptyRoom(k, open) {
  const out = [];
  for (const row of ROOMS[k].plan) for (const ch of row) out.push(ch === '#' ? { t: 'wall' } : ch === 'o' ? { t: 'pillar' } : ch === '=' ? { t: 'partition' } : null);
  for (const i of open || []) if (out[i] && out[i].t === 'partition') out[i] = null;
  return out;
}
/* The partition tiles joined to tile i, which blast open together, and what that costs. */
const BLAST = 0.02; // of the room's price, per tile
function blastArea(s, r, i) {
  const cells = s.rooms[r];
  if (!cells || !cells[i] || cells[i].t !== 'partition') return null;
  const area = [i], seen = new Set(area);
  for (let n = 0; n < area.length; n++) for (let d = 0; d < 4; d++) {
    const j = nb(r, area[n], d);
    if (j >= 0 && !seen.has(j) && cells[j] && cells[j].t === 'partition') { seen.add(j); area.push(j); }
  }
  return { tiles: area, cost: Math.round(ROOMS[r].cost * BLAST * area.length) };
}
function blast(s, r, i) {
  const b = blastArea(s, r, i);
  if (!b) return no('No {partition} there');
  if (s.money < b.cost) return no('Need ' + Words.cash(b.cost));
  pay(s, b.cost, 'rooms');
  for (const j of b.tiles) s.rooms[r][j] = null;
  while (s.open.length <= r) s.open.push([]);
  s.open[r].push(...b.tiles);
  return { ok: true, cost: b.cost, tiles: b.tiles.length };
}
/* Tallies by item: `made` (produced or bought), `sales`, `study` (taken in by labs). `runs` counts machine
   cycles by kind, `jammed` seconds spent jammed by kind of machine, `tune` holds the best tuning level each kind has reached (a machine's own level is `tn`; scrubbers tune by kind), `mile` the milestones reached, `told` what has been announced. */
const TALLIES = ['made', 'sales', 'study', 'runs', 'jammed'];
function newState() {
  const s = {
    v: 5, money: 120, rp: 0, tick: 0, rng: 7, rooms: [emptyRoom(0)], research: {},
    rep: { belt: 0, depth: 0, buy: 0, assay: 0, mach: 0, market: 0, labs: 0, tick: 0, scouts: 0 }, away: { cap: 0, eff: 0 },
    staff: [], applicants: null, hires: 0, nextId: 1, earned: 0,
    made: {}, sales: {}, study: {}, runs: {}, jammed: {}, tripped: {}, scrubbed: {}, tune: {}, tuneOwn: 1, mile: {}, best: 0,
    told: { 'item:iron_ore': 1, 'item:iron_ingot': 1 }, // the starter line needs no introduction
    pick: { buyer: 'iron_ore', sorter: 40, sort: 'item' },
    lastSeen: 0,
    owed: 0, warp: 0, // away time not yet collected or banked, and banked warp time, in seconds
    box: { n: 0, wait: CRATE.first, up: false, rush: 0, spark: 0, gold: false, g: 0, grush: 0, gspark: 0 }, // crates: opened this run, seconds of play to the next, one waiting, boosts' seconds left, whether the waiting one is golden, golden ones opened and golden boosts' seconds left (see CRATE)
    open: [], // per room, the partition tiles blasted away
    names: {}, // plots the player renamed, by room index (see renamePlot)
    seats: 0, // bench seats bought beyond the first three
    smartOpt: 1, // set once splitters' smart routing became opt-in: a save without it has every splitter smart
    tut: 0, // tutorial steps seen; a new run starts at the first
    tips: {}, // the card each topic tutorial has reached (see TOPICS); a topic not started has none
    nudge: {}, // the tick labs or staff opened, until the reminder (see nudges)
    demoAt: {}, // where this run's demo lines were laid in the Garage, by pressure: [x, y] (see demo)
    wait: 0, // seconds until the next recruit
    reroll: { n: 0, wait: 0, cap: 0 }, // rerolls banked, seconds until the next is, and the bank's size when last looked
    // Totals for the ledger: money spent by kind (refunds taken off), research points earned and spent, time away,
    // when the factory began (set by the page), and its income history (see record).
    spent: {}, rpEarned: 0, rpSpent: 0, awayTime: 0, born: 0, skew: 0, hist: { every: HIST.every, pts: [], sum: [0, 0, 0] },
    prestige: 0, // the prestige level: how many fresh starts this factory has had (see LEVELS)
    legacy: { goods: [], ideas: [], miles: [], mile: {}, runs: [], skinWarned: false, demos: {}, looks: [], builds: [] }, // what earlier runs found (builds: buildings unlocked, shown greyed in Build), the level each milestone was last reached at, how each run went, whether a look purchase was ever confirmed, the pressures whose demo line has been laid (see DEMOS), and the looks owned
    red: 0, // seconds Red Lining has held (see REDLINE)
    puff: 0, // seconds Full head of steam has held (see VENT)
    sale: true, // the lift sale, once earned: a setting (see onSale)
    flow: [], // per room, seconds it has held Flawless's busy rule in a row (see flowOK)
    smog: 0, // smog made a second, smoothed (pollution only)
    pw: { use: 0, gen: 0, ot: 0 }, // `ot`: seconds overloaded toward the next trip check (see TRIP); power drawn and made (generators and panels) a second, in kW, smoothed (power only)
    seed: { money: 0, rp: 0 }, // what this run started with besides the usual (see seedOf), for the ledger
    lost: { rust: 0, brown: 0, trip: 0 }, // what rust has cost sales ($), the floor's output lost to brownouts (seconds of full output), and machine-seconds lost to trips
    charter: null, // the charter in force, its clock and the offer, with Charters on (see charters)
    pressures: null, // the pressures (mechanics, see LEVELS) this run plays under, chosen at its start; null: all its level allows (the dev build's level switch)
    sandbox: false, // the run became a sandbox (see sandbox): it earns no milestones and never counts
    skin: 'industrial', // the look and words the player chose (see words.js); it changes nothing else
    chosen: false, // whether the player has picked this factory's skin yet: a new factory asks first
    skinBuys: 0, // looks bought this run, which sets the next one's price (see skinCost)
  };
  const c = s.rooms[0], at = (x, y) => y * ROOMS[0].w + x;
  c[at(1, 1)] = newCell('buyer', 1, { ore: 'iron_ore' });
  c[at(2, 1)] = newCell('belt', 1);
  c[at(3, 1)] = newCell('smelter', 1);
  c[at(4, 1)] = newCell('belt', 1);
  c[at(5, 1)] = newCell('seller', 3); // its open side faces the belt
  return s;
}
function newCell(t, d, extra) {
  const c = { t, d: d || 0 };
  if (t === 'belt' || t === 'exit' || t === 'lift') c.q = []; // goods on board, front first
  if (t === 'split') { c.q = []; c.rr = 0; }
  if (isCache(t)) { c.q = []; c.cool = 0; }
  if (t === 'sorter') Object.assign(c, { q: [], min: THRESHOLDS[0], side: 1 });
  if (t === 'bridge') c.lanes = [[], []];
  // `out` and `by` hold the purity of each finished good waiting to leave; `inv` does the same per input.
  if (t === 'buyer') Object.assign(c, { g: 0, p: 0, out: [], acc: 0, u: 0, w: 0 });
  if (isMachine(t)) Object.assign(c, { inv: {}, out: [], by: [], n: 0, cur: 0, side: 1, p: null, acc: 0, u: 0, w: 0 });
  if (isMachine(t) && MACHINES[t].wash) Object.assign(c, { outIt: [], curIt: null }); // which ore each finished one is
  if (isMachine(t) && MACHINES[t].mixed) c.pass = []; // [item, purity] passing straight through
  if (isMachine(t) && MACHINES[t].outs) c.po = {}; // each product's finished goods, waiting at its own port
  if (isMachine(t) && MACHINES[t].cat) Object.assign(c, { cq: [], ca: 0 }); // catalyst waiting to go back out, and the share owed
  if (isDoor(t)) c.ins = [c.d];
  if (own(BURNERS, t)) Object.assign(c, { fx: 0, burn: 0 }); // fuel waiting, and seconds left on the one burning
  if (t === 'depot' || isBooster(t)) c.fq = []; // which goods are waiting, in order; `fi` is the one burning
  if (isDump(t)) Object.assign(c, { q: [], cool: 0 }); // waste held, and the share of the next one dumped or sent
  return Object.assign(c, extra || {});
}

/* ---------- discovery ---------- */
const total = o => { let n = 0; for (const k in o) n += o[k]; return n; };
const BOOKS = { study: 'study', make: 'made', sell: 'sales', jam: 'jammed', trip: 'tripped', scrub: 'scrubbed' }; // jam: seconds machines spent jammed; trip: trips; scrub: smog scrubbers took out, by kind
const tally = (s, kind, item) => kind === 'seat' ? seatsOf(s) : item === '*' ? total(s[BOOKS[kind]]) : s[BOOKS[kind]][item] || 0;
const clueMet = (s, t) => t.clue.every(([kind, item, n]) => tally(s, kind, item) >= n);
/* 'done', 'open' (researchable), 'known' (clue met, earlier research missing), 'clue' (prerequisites done,
   clue not met yet) or 'hidden'. */
/* An idea's prerequisites in this run. One that belongs to a mechanic the run doesn't have is replaced by its own
   prerequisites, so the tree holds together at every prestige level. */
const RESEARCH_ID = new Map(RESEARCH.map(t => [t.id, t]));
const byId = id => RESEARCH_ID.get(id);
const reqs = (s, t) => t.req.flatMap(q => live(s, byId(q)) ? [q] : reqs(s, byId(q)));
function ideaState(s, t) {
  if (!live(s, t)) return 'hidden'; // belongs to a prestige mechanic this run doesn't have
  if (s.research[t.id]) return 'done';
  if (t.room !== undefined && roomCount(s) <= t.room) return 'hidden';
  const ready = reqs(s, t).every(q => s.research[q]), known = clueMet(s, t);
  return known ? (ready ? 'open' : 'known') : ready ? 'clue' : 'hidden';
}
const seen = (s, it) => !!(s.told['item:' + it] || s.made[it] || s.sales[it] || s.study[it]);
const goodsMade = s => { let n = 0; for (const k in s.made) if (!own(BUY_COST, k)) n += s.made[k]; return n; };
function owned(s, t) { // how many of a kind of building, or of any kind that passes a test
  const ok = typeof t === 'function' ? c => t(c.t) : c => c.t === t;
  let n = 0;
  for (const cells of s.rooms) for (const c of cells) if (c && ok(c)) n++;
  return n;
}
/* The busiest room with at least `min` machines: their average load as a whole percentage. Purchasers don't count. */
function roomLoad(s, min) {
  let best = 0;
  for (const cells of s.rooms) {
    let sum = 0, n = 0;
    for (const c of cells) if (c && isMachine(c.t)) { sum += load(c); n++; }
    if (n >= min) best = Math.max(best, sum / n * 100);
  }
  return Math.floor(best + 1e-6);
}
const researched = s => ideas(s).filter(t => s.research[t.id]).length;
const tuneOpen = (s, t) => (s.runs[t] || 0) >= TUNE.after;
const maxTune = s => Math.max(0, ...Object.entries(s.tune).filter(([t]) => isMachine(t)).map(([, n]) => n)); // machines only
const kindsOf = s => Object.keys(MACHINES).filter(t => live(s, MACHINES[t])); // the kinds of machine this run has
const tunedTo = (s, n) => kindsOf(s).filter(t => (s.tune[t] || 0) >= n).length; // kinds tuned at least that far
const PARTITIONS = ROOMS.reduce((n, def) => n + def.plan.join('').split('=').length - 1, 0);
const blasted = s => s.open.reduce((n, l) => n + l.length, 0);
const goodsSeen = s => Object.keys(ITEMS).filter(it => seen(s, it)).length;
const upLevels = s => REPEAT.filter(u => live(s, u)).reduce((n, u) => n + s.rep[u.id], 0);
const upMax = s => REPEAT.filter(u => !s || live(s, u)).reduce((n, u) => n + u.max, 0);
function bestGrade(s) {
  let g = -1;
  for (const cells of s.rooms) for (const c of cells) if (c && c.t === 'buyer' && c.g > g) g = c.g;
  return g + 1;
}
const legends = s => s.staff.filter(a => a.rar === RARITY.length - 1).length;
/* Flawless, one per room you can buy: at least `need[r]` machines of that many kinds, averaging `load`% busy for `hold`
   seconds in a row. Kinds rule out one long line of the same machine; `s.flow[r]` is how long the room has held it. */
const FLAWLESS = { hold: 300, load: 95, need: [[6, 3], [12, 4], [18, 6], [24, 8], [30, 10], [36, 12], [40, 14], [45, 16]] };
function roomFlow(s, r) {
  let sum = 0, n = 0;
  const kinds = new Set();
  for (const c of s.rooms[r] || []) if (c && isMachine(c.t)) { sum += load(c); n++; kinds.add(c.t); }
  return { n, kinds: kinds.size, load: n ? Math.floor(sum / n * 100 + 1e-6) : 0 };
}
const flowOK = (s, r) => { const f = roomFlow(s, r), [n, k] = FLAWLESS.need[r] || [Infinity, 0]; return f.n >= n && f.kinds >= k && f.load >= FLAWLESS.load; };
const flawlessAny = s => ROOMS.some(def => s.mile['flawless_' + def.id]);
/* Wall to wall: every floor tile of the rooms you can buy with something on it. Partitions count as built on, and
   blasted open they are floor to fill; walls and pillars are not floor. */
const floorTiles = r => ROOMS[r].plan.join('').replace(/[#o]/g, '').length;
const FLOOR_TILES = ROOMS.slice(0, BUYABLE).reduce((n, _, r) => n + floorTiles(r), 0);
const filled = s => s.rooms.slice(0, BUYABLE).reduce((n, cells, r) => n + cells.slice(0, ROOMS[r].w * ROOMS[r].h).filter(c => c && c.t !== 'wall' && c.t !== 'pillar').length, 0); // a vent stands on floor: it counts as built on
// Mastery: a kind of machine tuned all the way, fine tuning included. A collection in the journal, not a milestone.
const mastered = (s, t) => (s.tune[t] || 0) >= TUNE.max + TUNE.fine; // by kind; a machine's own mark is masteredAt

/* ---------- crates ---------- */
/* Once the Mill is bought, a crate turns up now and then while the game runs (never while away), and the player taps it
   before it goes (see ui.js). Inside is one of: Windfall, minutes of income at once; Eureka, minutes of research;
   Rush, sales worth 3x for a while; Spark, research 3x for a while; Overtime, banked warp, up to 8 hours in the bank,
   past the Night shift cap. Rush makes a Windfall opened during it 3x too, and Spark a Eureka; boosts opened while one
   runs add their time. Minutes come as 1 + 9u³ (u even in 0–1): mostly a couple of minutes, now and then ten. With one
   every 4 minutes or so, a player who opens them all earns about a third more while playing. The crate achievements
   make all but Overtime bigger. Very rarely (1 in 40) one comes up golden: 7x the minutes, a x7 Rush or Spark on its own
   clock (a normal one adds no time to it), or 2–4 h of Overtime. */
const CRATE = {
  room: 3, // rooms owned: the Mill is the third
  first: 60, wait: [120, 360], // seconds of play to the first crate, then between crates
  odds: { cash: 30, idea: 25, rush: 15, spark: 15, warp: 15 },
  mins: [1, 9], // Windfall and Eureka: mins[0] + mins[1]·u³ minutes of the measured rate
  boost: 3, last: [60, 90], most: 600, // Rush and Spark: x3 for 60–90 s, stacked to at most 10 min
  warp: [900, 3600], warpMax: 8 * 3600, // Overtime: 15–60 min of warp, banked up to 8 h
  miles: [20, 100, 400, 1000], bonus: 0.02,
  gold: 1 / 40, goldX: 7, goldWarp: [7200, 14400], goldMile: 5, goldBonus: 0.1, // golden crates: odds, worth, Overtime, their achievement and what it adds to the odds
};
const crateOpen = s => roomCount(s) >= CRATE.room;
const warpHold = s => Math.max(warpCap(s), CRATE.warpMax); // what the bank may hold: Overtime can fill it past the cap
const between = (s, [a, b]) => a + random(s) * (b - a);
function crateTick(s, dt) {
  const b = s.box;
  if (b.rush > 0) b.rush = Math.max(0, b.rush - dt);
  if (b.spark > 0) b.spark = Math.max(0, b.spark - dt);
  if (b.grush > 0) b.grush = Math.max(0, b.grush - dt);
  if (b.gspark > 0) b.gspark = Math.max(0, b.gspark - dt);
  if (!b.up && crateOpen(s) && (b.wait -= dt) <= 0) { b.up = true; b.gold = random(s) < CRATE.gold * (1 + bonuses(s).gold); }
}
// What a crate may hold now: no Overtime once the bank holds 8 hours, and with the rate `p` given, nothing for research
// while labs make none (nor for money while the floor earns none).
const crateKinds = (s, p) => Object.keys(CRATE.odds).filter(k => k === 'warp' ? s.warp < CRATE.warpMax - 60
  : !p || (k === 'cash' || k === 'rush' ? p.money > 0 : p.rp > 0));
const nextCrate = s => { s.box.up = false; s.box.gold = false; s.box.wait = between(s, CRATE.wait); };
// What a Rush (sales) or Spark (labs) multiplies by now: a golden one's x7 over a normal one's x3.
const crateBoost = (b, k) => b['g' + k] > 0 ? CRATE.goldX : b[k] > 0 ? CRATE.boost : 1;
/* Opens the waiting crate. `p` is the floor's measured rate (project), which Windfall and Eureka pay minutes of. */
function openCrate(s, p = project(s)) {
  const b = s.box;
  if (!b.up) return no('No {crate} to open');
  const gold = b.gold, x = gold ? CRATE.goldX : 1;
  nextCrate(s); b.n++; if (gold) b.g++;
  const kinds = crateKinds(s, p);
  if (!kinds.length) kinds.push('cash'); // a floor that earns nothing gets an empty Windfall
  const sum = kinds.reduce((n, k) => n + CRATE.odds[k], 0);
  let roll = random(s) * sum, kind = kinds[kinds.length - 1];
  for (const k of kinds) if ((roll -= CRATE.odds[k]) < 0) { kind = k; break; }
  const more = 1 + bonuses(s).crate, u = random(s);
  const mins = (CRATE.mins[0] + CRATE.mins[1] * u * u * u) * more;
  if (kind === 'cash') {
    const by = crateBoost(b, 'rush'), got = Math.max(0, p.money) * mins * 60 * x * by;
    s.money += got; s.earned += got;
    return { ok: true, kind, gold, got, mins, by };
  }
  if (kind === 'idea') {
    const by = crateBoost(b, 'spark'), got = Math.max(0, p.rp) * mins * 60 * x * by;
    s.rp += got; s.rpEarned += got;
    return { ok: true, kind, gold, got, mins, by };
  }
  if (kind === 'warp') {
    const got = Math.min(CRATE.warpMax - s.warp, between(s, gold ? CRATE.goldWarp : CRATE.warp));
    s.warp += got;
    return { ok: true, kind, gold, got };
  }
  const key = (gold ? 'g' : '') + kind, add = between(s, CRATE.last) * more;
  b[key] = Math.min(CRATE.most, b[key] + add);
  return { ok: true, kind, gold, got: add, left: b[key], by: gold ? CRATE.goldX : CRATE.boost };
}
// A crate left too long goes, and the next one is on its way.
const missCrate = s => { if (s.box.up) nextCrate(s); };

/* Milestones (the screen calls them achievements; ids and saves keep the old name). Reaching one gives something: a feature, an upgrade to buy, or a lasting bonus. A milestone
   shows in the journal once `show` holds; what it gives stays a surprise until it is reached. */
const Mi = (id, unit, progress, show, gives) => {
  const research = typeof show === 'string' ? show : null;
  return Words.named({ id, unit, progress, show: research ? s => !!s.research[research] : show, gives, research }, 'milestone', id, ['n', 'goal']);
};
const after = id => s => !!s.mile[id];
// Next-door pairs of rooms you can buy joined by at least one lift, for Full chain.
const chained = s => new Set(s.rooms.flatMap((cells, r) => cells.filter(c => c && c.t === 'lift' && Math.abs(c.to - r) === 1).map(c => Math.min(r, c.to))).filter(r => r < BUYABLE - 1)).size;
// The look a save shows: a one-look (bare) build shows its first look whatever the save says.
const shownSkin = s => Words.SKINS.some(k => k.id === s.skin) ? s.skin : Words.SKINS[0].id;
// Red Lining: seconds in a row the floor has drawn 95-100% of the power supplied, with no trip (see the tick and tripOne).
const REDLINE = { hold: 600, low: 0.95, mains: 0.1 }; // mains: what it adds to the mains
const MILESTONES = [
  Mi('black', '$', s => [s.earned, 250], null, { feature: 'labs' }),
  Mi('supply', '', s => [owned(s, 'buyer'), 4], null, { up: 'buy' }),
  Mi('curious', '', s => [total(s.study), 40], after('black'), { up: 'labs' }),
  Mi('payroll', '$', s => [s.earned, 2000], after('black'), { feature: 'staff' }),
  Mi('line', '', s => [goodsMade(s), 1000], after('black'), { up: 'mach' }),
  Mi('elbow', '', s => [Math.min(roomCount(s), 2), 2], s => roomShown(s) || roomCount(s) > 1, { feature: 'away' }),
  Mi('portals', '', s => [Math.min(1, owned(s, 'lift')), 1], s => roomCount(s) > 1, { feature: 'liftsale' }),
  // One for each room bought after the Annex (Elbow room is the Annex's), shown once the room before it is owned.
  ...ROOMS.slice(2, BUYABLE).map((def, k) => Mi('room_' + def.id, '', s => [roomCount(s) > k + 2 ? 1 : 0, 1], s => roomCount(s) >= k + 2, { bonus: { speed: 0.02 } })),
  Object.assign(Mi('fine', '%', s => [s.best, 55], after('black'), { bonus: { value: 0.05 } }), { mech: 'purity' }),
  Mi('clock', '%', s => [roomLoad(s, 8), 90], after('line'), { bonus: { speed: 0.05 } }),
  Mi('scholar', '', s => [researched(s), 6], after('curious'), { bonus: { rp: 0.1 } }),
  Mi('tinker', '', s => [maxTune(s), 3], s => Object.keys(MACHINES).some(t => tuneOpen(s, t)), { bonus: { speed: 0.03 } }),
  Mi('trader', '$', s => [s.earned, 25000], after('payroll'), { up: 'market' }),
  Object.assign(Mi('pristine', '%', s => [s.best, 85], after('fine'), { bonus: { value: 0.1 } }), { mech: 'purity' }),
  Mi('star', '', s => [s.staff.some(a => a.rar === RARITY.length - 1) ? 1 : 0, 1], after('payroll'), { bonus: { rp: 0.1 } }),
  Mi('waste', '', s => [(s.runs.recycler || 0) + (s.runs.crusher || 0), 300], 'recycling', { bonus: { speed: 0.05 } }),
  ...ROOMS.slice(0, BUYABLE).map((def, r) => Mi('flawless_' + def.id, 's', s => [Math.min(FLAWLESS.hold, Math.floor(s.flow[r] || 0)), FLAWLESS.hold],
    s => roomCount(s) > r && !!s.mile.clock, { bonus: { speed: 0.02 } })),
  Mi('professor', '', s => [researched(s), 15], after('scholar'), { bonus: { rp: 0.15 } }),
  Mi('tycoon', '$', s => [s.earned, 1e6], after('trader'), { bonus: { value: 0.1 } }),
  Mi('automaton', '', s => [s.made.robot || 0, 1], 'robotics', { bonus: { speed: 0.05 } }),
  Mi('liftoff', '', s => [s.made.satellite || 0, 1], 'orbital', { bonus: { value: 0.15 } }),
  Object.assign(Mi('washed', '', s => [s.runs.washer || 0, 200], 'fluxing', { bonus: { value: 0.05 } }), { mech: 'purity' }),
  Mi('peer', '', s => [REPORTS.reduce((n, k) => n + (s.study[k] || 0), 0), 50], 'reports', { bonus: { rp: 0.1 } }),
  Mi('magnate', '$', s => [s.earned, 1e8], after('tycoon'), { bonus: { value: 0.2 } }),
  // The long haul: each of these takes days, and the last of them weeks.
  Mi('mass', '', s => [goodsMade(s), 1e7], after('line'), { bonus: { speed: 0.05 } }),
  Object.assign(Mi('topgrade', '', s => [bestGrade(s), MAX_GRADE + 1], after('pristine'), { bonus: { value: 0.05 } }), { mech: 'purity' }),
  Object.assign(Mi('perfect', '%', s => [s.best, 100], after('pristine'), { bonus: { value: 0.1 } }), { mech: 'purity' }),
  Mi('symphony', '%', s => [roomLoad(s, 40), 97], flawlessAny, { bonus: { speed: 0.1 } }),
  Mi('perfectionist', '', s => [maxTune(s), TUNE.max], after('tinker'), { bonus: { speed: 0.05 } }),
  Mi('clockmaker', '', s => [tunedTo(s, 5), kindsOf(s).length], after('perfectionist'), { bonus: { speed: 0.1 } }),
  Mi('virtuoso', '', s => [tunedTo(s, TUNE.max), kindsOf(s).length], after('clockmaker'), { bonus: { value: 0.2 } }),
  Mi('grandmaster', '', s => [tunedTo(s, TUNE.max + TUNE.fine), kindsOf(s).length], 'finetune', { bonus: { speed: 0.15 } }),
  Mi('dreamteam', '', s => [legends(s), 3], after('star'), { bonus: { speed: 0.05 } }),
  Mi('estate', '', s => [roomCount(s), BUYABLE], s => roomCount(s) >= 5, { bonus: { speed: 0.1 } }),
  Mi('fullchain', '', s => [chained(s), BUYABLE - 1], after('estate'), { bonus: { value: 0.02 } }),
  // One for each room size: own all its plots this run, and the room and its plots run faster (see setSpeed).
  ...ROOMS.slice(0, BUYABLE).map((def, k) => Mi('plots_' + def.id, '', s => [plotsOwned(s, k), PLOT.slots], s => plotsOpen(s) && roomCount(s) > k, { set: k })),
  // One for each look in this build: own the Foundry (the fourth room) while using it. Nothing but the honour.
  ...Words.SKINS.map(k => Mi('look_' + k.id, '', s => [roomCount(s) >= 4 && shownSkin(s) === k.id ? 1 : 0, 1], s => roomCount(s) >= 4 && skinOpen(s, k.id), {})),
  // Crates, from the Mill on: each tier makes what crates give 2% bigger (Overtime aside).
  ...CRATE.miles.map(n => Mi('crates_' + n, '', s => [s.box.n, n], crateOpen, { bonus: { crate: CRATE.bonus } })),
  Mi('golden', '', s => [s.box.g, CRATE.goldMile], s => s.box.g > 0, { bonus: { gold: CRATE.goldBonus } }), // shown once one golden crate is opened
  Mi('openplan', '', s => [blasted(s), PARTITIONS], s => blasted(s) > 0, { bonus: { value: 0.05 } }),
  Mi('walltowall', '', s => [filled(s), FLOOR_TILES], after('estate'), { bonus: { value: 0.05 } }),
  Mi('nightowl', '', s => [s.away.cap + s.away.eff, AWAY.reduce((n, u) => n + u.max, 0)], after('elbow'), { bonus: { value: 0.05 } }),
  Mi('collector', '', s => [goodsSeen(s), Object.keys(ITEMS).length], s => goodsSeen(s) >= 20, { bonus: { value: 0.05 } }),
  Mi('polymath', '', s => [researched(s), ideas(s).length], after('professor'), { bonus: { rp: 0.2 } }),
  Mi('maxed', '', s => [upLevels(s), upMax(s)], after('scholar'), { bonus: { rp: 0.1 } }),
  Mi('thinktank', '', s => [total(s.study), 1e6], after('peer'), { bonus: { rp: 0.15 } }),
  Mi('archivist', '', s => [s.study.dossier || 0, 500], 'analytics', { bonus: { rp: 0.15 } }),
  Mi('zerowaste', '', s => [(s.runs.recycler || 0) + (s.runs.crusher || 0), 1e6], after('waste'), { bonus: { speed: 0.05 } }),
  Object.assign(Mi('sweep', '', s => [s.runs.washer || 0, 1e6], after('washed'), { bonus: { value: 0.05 } }), { mech: 'purity' }),
  Mi('swarm', '', s => [s.made.drone || 0, 1000], 'drones', { bonus: { value: 0.05 } }),
  Mi('workforce', '', s => [s.made.robot || 0, 1000], after('automaton'), { bonus: { speed: 0.05 } }),
  Mi('constellation', '', s => [s.made.satellite || 0, 500], after('liftoff'), { bonus: { value: 0.1 } }),
  Mi('titanic', '', s => [s.made.titanium || 0, 1e4], 'titanium', { bonus: { speed: 0.05 } }),
  Mi('industry', '$', s => [s.earned, 1e11], after('magnate'), { bonus: { value: 0.1 } }),
  Mi('mogul', '$', s => [s.earned, 1e12], after('industry'), { bonus: { value: 0.15 } }),
  Mi('escape', '', s => [s.made.rocket || 0, 1], 'rocketry', { bonus: { value: 0.15 } }),
  Mi('program', '', s => [s.made.rocket || 0, 1000], after('escape'), { bonus: { speed: 0.1 } }),
  Mi('armada', '', s => [s.made.rocket || 0, 1e5], after('program'), { bonus: { value: 0.25 } }),
  // Pollution, at prestige levels that have it.
  Object.assign(Mi('blueskies', '', s => [smogUnder(s) ? Math.min(20, owned(s, isMachine)) : 0, 20], after('line'), { bonus: { value: 0.02 } }), { mech: 'pollution' }),
  Object.assign(Mi('freshair', '', s => [(s.runs.scrubber || 0) + (s.runs.scrub3 || 0), 1000], 'scrubbing', { bonus: { smog: 0.1 } }), { mech: 'pollution' }),
  // Power.
  Object.assign(Mi('lightson', '', s => [powerOK(s) ? Math.min(20, owned(s, isMachine)) : 0, 20], after('line'), { bonus: { value: 0.02 } }), { mech: 'power' }),
  Object.assign(Mi('sunny', '', s => [owned(s, 'solar'), 40], 'solar', { bonus: { speed: 0.01 } }), { mech: 'power' }),
  Object.assign(Mi('redline', 's', s => [Math.min(REDLINE.hold, Math.floor(s.red || 0)), REDLINE.hold], s => roomCount(s) >= 3, { bonus: { mains: REDLINE.mains } }), { mech: 'power' }),
  Object.assign(Mi('surplus', '', s => [supplied(s) >= 2 * s.pw.use && owned(s, isMachine) >= 40 ? 1 : 0, 1], after('lightson'), { bonus: { speed: 0.02 } }), { mech: 'power' }),
  // Rust.
  Object.assign(Mi('spotless', '', s => [s.runs.fresh || 0, 1e4], after('black'), { bonus: { value: 0.05 } }), { mech: 'rust' }),
  Object.assign(Mi('tightship', '', s => [Math.min(30, s.rooms.reduce((n, cells) => n + cells.filter(c => c && isMachine(c.t) && c.rl !== undefined && c.rl < 1).length, 0)), 30], after('line'), { bonus: { speed: 0.03 } }), { mech: 'rust' }),
  // Wear.
  Object.assign(Mi('wellkept', '', s => [owned(s, isMachine) >= 1 && worstWear(s) <= 0.1 ? Math.min(20, owned(s, isMachine)) : 0, 20], after('line'), { bonus: { value: 0.05 } }), { mech: 'wear' }),
  Object.assign(Mi('crewchief', '', s => [s.runs.depot || 0, 1000], null, { bonus: { wear: 0.1 } }), { mech: 'wear' }),
  Object.assign(Mi('overhaul', '', s => [s.rooms.reduce((n, cells) => n + cells.filter(burning).filter(c => c.t === 'depot').length, 0), 10], null, { bonus: { speed: 0.03 } }), { mech: 'wear' }),
  // Vents.
  Object.assign(Mi('fullsteam', 's', s => [Math.min(VENT.hold, Math.floor(s.puff || 0)), VENT.hold], after('line'), { bonus: { steam: 0.1 } }), { mech: 'vents' }),
  Object.assign(Mi('shortruns', '', s => [s.rooms.some((_, r) => { const st = steamOf(s, r); return st.on.size >= 6 && steamFull(st) && st.nets.reduce((n, x) => n + x.pipes, 0) < 6; }) ? 1 : 0, 1], after('line'), { bonus: { speed: 0.03 } }), { mech: 'vents' }),
  Object.assign(Mi('onemain', '', s => [s.rooms.some((cells, r) => cells.length && (() => { const st = steamOf(s, r), k = cells.map((c, i) => isVent(c) ? st.net[i] : -1).filter(k => k >= 0); return k.length >= 3 && k.every(x => x === k[0]); })()) ? 1 : 0, 1], s => roomCount(s) >= 2, { bonus: { leak: 0.1 } }), { mech: 'vents' }),
  Object.assign(Mi('netzero', '', s => [s.smog <= 0.01 && owned(s, isMachine) >= 40 ? 1 : 0, 1], after('blueskies'), { bonus: { speed: 0.02 } }), { mech: 'pollution' }),
];
const mileShown = (s, m) => live(s, m) && (!!s.mile[m.id] || !m.show || m.show(s));
const mileDone = (s, m) => { const [have, need] = m.progress(s); return have >= need; };
/* What research and milestones add on top of everything else, as fractions. */
function bonuses(s) {
  const b = { value: 0, speed: 0, rp: 0, smog: 0, air: 0, power: 0, gen: 0, wear: 0, mains: 0, steam: 0, leak: 0, crate: 0, gold: 0 }; // crate: more from crates; gold: likelier golden crates; steam: more from vents; leak: less lost by pipes; smog: less made; air: more cleared; power: less drawn; gen: more made; wear: less speed lost; mains: more from the mains
  const add = x => { if (x) for (const k in x) b[k] += x[k]; };
  for (const t of RESEARCH) if (t.bonus && s.research[t.id] && live(s, t)) add(t.bonus);
  for (const m of MILESTONES) if (m.gives.bonus && s.mile[m.id]) add(m.gives.bonus);
  b.air += charterSum(s, 'air');
  return b;
}
const feature = (s, f) => RESEARCH.some(t => t.feature === f && s.research[t.id] && live(s, t)) || MILESTONES.some(m => m.gives.feature === f && s.mile[m.id]);
/* Everything there is to get, as [name, have, of]: finishing the game is having all of it. */
function completion(s) {
  const kinds = kindsOf(s).length, cap = TUNE.max + TUNE.fine;
  const counted = goals(s).filter(m => m.gives.set === undefined && (!m.id.startsWith('look_') || skinOpen(s, m.id.slice(5)))); // a locked look's achievement can't be had yet; plots are a side option and don't count
  const parts = [
    [Words.word('part', 'research'), researched(s), ideas(s).length],
    [Words.word('part', 'miles'), counted.filter(m => s.mile[m.id]).length, counted.length],
    [Words.word('part', 'goods'), goodsSeen(s), Object.keys(ITEMS).length],
    [Words.word('part', 'rooms'), roomCount(s), BUYABLE], // the hidden room is a secret: it never counts
    [Words.word('part', 'walls'), blasted(s), PARTITIONS],
    [Words.word('part', 'ups'), upLevels(s), upMax(s)],
    [Words.word('part', 'tuning'), kindsOf(s).reduce((n, t) => n + Math.min(cap, s.tune[t] || 0), 0), kinds * cap],
    [Words.word('part', 'night'), s.away.cap + s.away.eff, AWAY.reduce((n, u) => n + u.max, 0)],
    [Words.word('part', 'seats'), Math.min(SEATS.max, seatsOf(s) - FREE_SEATS), SEATS.max], // bought, or brought by research
  ];
  // Bigger parts count for more, by the square root of their size, so three bench seats don't weigh as much as all the tuning.
  const weight = parts.reduce((t, [, , of]) => t + Math.sqrt(of), 0);
  return { parts, share: parts.reduce((t, [, have, of]) => t + Math.sqrt(of) * Math.min(1, have / of), 0) / weight };
}
const upOpen = (s, id) => RESEARCH.some(t => s.research[t.id] && t.ups.includes(id) && live(s, t)) || MILESTONES.some(m => s.mile[m.id] && m.gives.up === id);
// The next room shows up for sale once the factory has earned a quarter of its price. The hidden room is never for sale.
const roomShown = s => roomCount(s) < BUYABLE && s.earned >= roomCost(s, roomCount(s)) / 4;
/* The hidden room opens once every wall is blasted and every tile of every other room is built on: nothing left
   free, nothing left to blast. Belts, staff and the other parts of big buildings all count as built on. Plots don't count. */
const hiddenReady = s => roomCount(s) === BUYABLE && !(s.rooms[BUYABLE] && s.rooms[BUYABLE].length) && s.rooms.slice(0, BUYABLE).every(cells => cells.every(c => c && c.t !== 'partition'));

/* ---------- prestige ---------- */
// Once the Hangar is bought, a factory may start over. Each level runs purchasers, machines and belts 20% of a first
// run's speed faster, up to 3x at level 10 (ratios stay as they were, and away pay and warp follow because they measure
// the floor; past 3x goods would start skipping belt tiles). The five mechanics in LEVELS are "pressures" on screen:
// prestige N lets a run switch on up to full(N) of them, any mix, chosen at the start. Once starting over is open, a
// run can become a sandbox instead (see sandbox): any pressures, no milestones, and it never counts. A run that owns
// the Hangar with full(N) on, and isn't a sandbox, counts: starting over from it goes to N+1. Any other start over (from prestige 1,
// any time) stays at N. Each fresh start brings seed money and RP (`seedOf`) and keeps every member of staff and the
// seats bought. Research, milestones and buildings with a `mech` exist only in runs with that pressure on, and a
// pressure's rules in the simulation ask mech(s, id) before they apply.
// gate: rooms owned (the Hangar is the fifth); speed: added per level, up to speedMax;
// seed: money and RP a fresh start at level 1 brings, doubling each level up to seedMax.
const PRESTIGE = { gate: 5, speed: 0.2, speedMax: 3, seed: { money: 10000, rp: 2000 }, seedMax: 5 };
// `tease` is the one line a prestige 0 player sees of pressures; `short` sums one up in the start-over menu and `d`
// explains it. `stars` (1-3) is its difficulty, from `node tools/pacing.js --every`: money earned in the first 20 days of
// a prestige 1 run with only that pressure on, against none (1 star at 0.97 or more, 2 at 0.85 or more). The model plays
// perfectly, so these measure lost income, not confusion: adjust them by hand after play-testing.
// After the balance pass of 2026-12-13 (docs/balance/2026-12-13-pressures): purity x1.04, pollution x1.14, power x1.02,
// wear x0.90, rust x1.02, charters x0.94. Vents keeps the 3 stars it came with (x0.78 by income on day 20).
const STARS = { purity: 1, pollution: 1, power: 1, wear: 2, rust: 1, charters: 2, vents: 3 };
const LEVELS = ['purity', 'pollution', 'power', 'wear', 'rust', 'charters', 'vents'].map(mech => Words.named({ mech, stars: STARS[mech] }, 'level', mech, ['n', 'tease', 'd', 'staff', 'short']));
const level = s => s.prestige || 0;
const MECHS = LEVELS.map(L => L.mech); // in the order the levels bring them
const full = n => Math.min(n, MECHS.length); // pressures a run at prestige n may have on, and needs on to count
const pressuresOf = s => s.pressures || MECHS.slice(0, full(level(s)));
const mech = (s, id) => pressuresOf(s).includes(id);
const live = (s, x) => !x.mech || mech(s, x.mech); // does this research, milestone or building exist in this run?
const ideas = s => RESEARCH.filter(t => live(s, t));
const goals = s => MILESTONES.filter(m => live(s, m));
const canPrestige = s => roomCount(s) >= PRESTIGE.gate; // the Hangar is owned
const counts = s => canPrestige(s) && !s.sandbox && pressuresOf(s).length >= full(level(s)); // starting over goes up a level
const canStartOver = s => level(s) >= 1 || canPrestige(s); // from prestige 1, giving up is allowed at any time
/* Skins (words.js). A new factory picks one of the first skins (`first`) for free, and owns it. Any other look is
   bought once, for money, more each time in a run (SKIN_COST), and is owned for good (legacy.looks): switching
   between owned looks is free, and the first skin (Foundry Floor) is always owned. Before the first prestige only the
   first skins can be bought; after it every skin opens at once, none worth more than another. Whether a skin's art is
   drawn (`ready`) is the page's business: the dev build offers the rest too. */
const SKIN_COST = [5e4, 5e5, 5e6, 5e7]; // the 1st, 2nd, 3rd, and 4th and later look bought in a run
const skinCost = s => SKIN_COST[Math.min(s.skinBuys, SKIN_COST.length - 1)];
const skinsOpen = s => level(s) >= 1 || s.legacy.runs.length > 0;
const skinOpen = (s, id) => skinsOpen(s) || id === s.skin || Words.SKINS.some(k => k.id === id && k.first);
const owns = (s, id) => id === Words.SKINS[0].id || id === s.skin || s.legacy.looks.includes(id);
function chooseSkin(s, id, final = false) { // `final` settles a new factory's pick, which (like trying looks before it) is free
  if (!Words.SKINS.some(k => k.id === id)) return no('No such look');
  if (!skinOpen(s, id)) return no('That look opens at prestige 1');
  if (s.chosen && !owns(s, id)) {
    const cost = skinCost(s);
    if (s.money < cost) return no('Buying a look costs ' + Words.cash(cost));
    pay(s, cost, 'look'); s.skinBuys++; s.legacy.skinWarned = true; s.legacy.looks.push(id);
  }
  s.skin = id;
  if (final) { s.chosen = true; if (!s.legacy.looks.includes(id)) s.legacy.looks.push(id); }
  return { ok: true };
}
const speedOf = n => Math.min(PRESTIGE.speedMax, 1 + PRESTIGE.speed * n);
// Seed money and RP go into the bank, not into what was earned or studied: no milestone or staff odds count them.
const seedOf = n => { const x = n < 1 ? 0 : Math.pow(2, Math.min(n, PRESTIGE.seedMax) - 1); return { money: PRESTIGE.seed.money * x, rp: PRESTIGE.seed.rp * x }; };
const sow = s => { const g = seedOf(level(s)); s.money += g.money; s.rp += g.rp; s.seed = g; };
// Names found in any run show in later runs (as names, not as discoveries: milestones still count this run's finds).
const known = (s, it) => seen(s, it) || s.legacy.goods.includes(it);
const knownIdea = (s, id) => !!s.research[id] || s.legacy.ideas.includes(id);
// Latest finished run at each pressure count. Ending a run early still belongs in history.
function prestigePins(s) {
  const pins = new Map();
  for (const run of s.legacy.runs) {
    if (run.finished) pins.set(run.pressures.length, run.skin);
  }
  return [...pins].sort(([a], [b]) => a - b);
}
/* What starting over from here means: the level it starts at, whether this run counts, how many pressures the next
   run may have on (cap) and which to offer first (pick: this run's, plus the next one in LEVELS when moving up),
   speed and seed there, and what is still to find in this run, for a player weighing playing on against starting over. */
function prestigeInfo(s) {
  const up = counts(s), next = level(s) + (up ? 1 : 0), cap = full(next), now = pressuresOf(s);
  const keep = now.slice(0, cap), more = MECHS.find(id => !keep.includes(id));
  const pick = MECHS.filter(id => keep.includes(id) || (up && id === more && keep.length < cap));
  return { next, counts: up, cap, pick, now, ready: canStartOver(s), hangar: canPrestige(s), speed: speedOf(next), seed: seedOf(next), staff: s.staff.length,
    goods: Object.keys(ITEMS).filter(it => !seen(s, it)).length,
    ideas: ideas(s).filter(t => !s.research[t.id]).length,
    goals: goals(s).filter(m => !s.mile[m.id]).length };
}
/* Start over with these pressures on: one level up if this run counts, at the same level otherwise. Returns
   { ok, state } with a fresh factory that keeps: the names of goods, ideas and milestones found in any run, a record
   of each run, the tutorial as seen, banked warp up to the new cap, the seats bought, and every member of staff, who
   rejoin on the bench at a beginner's wage, so a run never starts in debt to its stars. Blueprints are kept on the
   device, apart from the save, so they come along by themselves. `force` (the dev build) counts the run as if the
   Hangar were owned. */
/* For the dev build: put this factory at prestige level n as it stands, or (`fresh`) start a new one at that level.
   Switching keeps the floor, money and research and changes only the level, and so the mechanics and speed that come
   with it; the pressures become all the level allows. Things a level doesn't have stay where they are but count
   for nothing (research), sit idle (a washer with nothing to wash) or stop mattering (purity, smog). A fresh factory
   keeps what earlier runs found and nothing else. */
function setLevel(s, n, fresh = false, now = 0) {
  if (!int(n, 999)) return no('No such level');
  if (fresh) {
    const next = newState();
    Object.assign(next, { prestige: n, pressures: MECHS.slice(0, full(n)), legacy: s.legacy, rng: s.rng, nextId: s.nextId, tut: s.tut, tips: doneTips(s), born: now, lastSeen: s.lastSeen, skin: s.skin, chosen: true });
    sow(next); demo(next); ventStart(next); placeAllVents(next);
    return { ok: true, state: next };
  }
  s.prestige = n; s.pressures = MECHS.slice(0, full(n)); s.sandbox = false;
  if (!mech(s, 'pollution')) s.smog = 0;
  placeAllVents(s);
  return { ok: true, state: s, refit: fitRoster(s) }; // staff from a higher level lose what isn't in play
}
/* Make this run a sandbox, or switch a sandbox's pressures: every building in every room is removed and refunded
   (staff go to the bench), then any mix of pressures is on, whatever the level. Rooms, money, research and upgrades
   stay. A sandbox earns no milestones and never counts, so moving up takes a fresh run from the Garage. On the
   cleared floor the demo line of each pressure new to the player is laid, and a free coal purchaser comes with
   pollution or power, as at a start. Smog clears; Charters waits for its first pick. Returns the refund. */
function sandbox(s, pressures) {
  if (!canStartOver(s)) return no(`Buy the ${ROOMS[PRESTIGE.gate - 1].n} first`);
  if (!Array.isArray(pressures) || pressures.some(id => !MECHS.includes(id))) return no('No such {pressure}');
  const was = s.money;
  s.rooms.forEach((cells, r) => cells.forEach((c, i) => {
    if (!cells[i] || isFixed(cells[i])) return;
    if (keptFree(s, cells[anchorOf(cells, i)])) cells[i] = null; // the free coal purchaser: nothing to refund
    else remove(s, r, i);
  }));
  s.sandbox = true; s.pressures = MECHS.filter(id => pressures.includes(id)); s.smog = 0;
  demo(s); coalStart(s); fitRoster(s);
  return { ok: true, refund: s.money - was };
}
function prestige(s, pressures = [], now = 0, force = false) {
  if (!force && !canStartOver(s)) return no(`Buy the ${ROOMS[PRESTIGE.gate - 1].n} first`);
  const up = force ? pressuresOf(s).length >= full(level(s)) : counts(s), lvl = level(s) + (up ? 1 : 0);
  if (!Array.isArray(pressures) || pressures.some(id => !MECHS.includes(id))) return no('No such {pressure}');
  const list = MECHS.filter(id => pressures.includes(id));
  if (list.length > full(lvl)) return no(`Prestige ${lvl} allows ${full(lvl)} {pressure/s}`);
  const L = s.legacy, next = newState(), union = (a, b) => [...new Set(a.concat(b))];
  next.prestige = lvl; next.pressures = list; next.seats = s.seats;
  next.legacy = {
    goods: union(L.goods, Object.keys(ITEMS).filter(it => seen(s, it))),
    ideas: union(L.ideas, RESEARCH.filter(t => ['done', 'open', 'known'].includes(ideaState(s, t))).map(t => t.id)),
    miles: union(L.miles, Object.keys(s.mile)),
    mile: Object.assign({}, L.mile, ...Object.keys(s.mile).map(id => ({ [id]: level(s) }))),
    runs: L.runs.concat([{ level: level(s), earned: s.earned, rp: s.rpEarned, sold: total(s.sales), studied: total(s.study), born: s.born, end: now, share: completion(s).share,
      pressures: pressuresOf(s), counted: up, finished: force || canPrestige(s), skin: s.skin }]),
    skinWarned: L.skinWarned, demos: L.demos, looks: L.looks, builds: union(L.builds, Object.keys(BUILD).filter(t => unlocked(s, t))), ...(L.goodsFrom ? { goodsFrom: L.goodsFrom } : {}),
  };
  Object.assign(next, { rng: s.rng, nextId: s.nextId, tut: s.tut, tips: doneTips(s), born: now, lastSeen: s.lastSeen, skin: s.skin, chosen: true });
  next.warp = Math.min(s.warp, warpHold(next));
  sow(next); demo(next); ventStart(next); coalStart(next); placeAllVents(next); // vents last: they fall on the floor left free
  next.staff = s.staff.map(a => Object.assign(JSON.parse(JSON.stringify(a)), { paid: recruitCost(next) }));
  fitRoster(next);
  return { ok: true, state: next };
}
/* Reach any milestones that are due and return what is new since the last call, each thing once:
   {k: 'mile'|'item'|'idea'|'tune'|'room', id}. */
function discover(s) {
  const news = [];
  if (hiddenReady(s)) { s.rooms[BUYABLE] = emptyRoom(BUYABLE); placeAllVents(s); news.push({ k: 'room', id: 'hidden' }); }
  if (!s.sandbox) for (const m of goals(s)) if (!s.mile[m.id] && mileDone(s, m)) { s.mile[m.id] = 1; news.push({ k: 'mile', id: m.id }); }
  const tell = (k, id) => { if (!s.told[k + ':' + id]) { s.told[k + ':' + id] = 1; news.push({ k, id }); } };
  if (canPrestige(s)) tell('menu', 'prestige'); // the Hangar: Journal > Prestige opens (key kept so old saves aren't told twice)
  for (const it in ITEMS) if (seen(s, it)) tell('item', it);
  for (const t of RESEARCH) if (ideaState(s, t) === 'open') tell('idea', t.id);
  for (const t in MACHINES) if (tuneOpen(s, t)) tell('tune', t);
  return news;
}

/* ---------- unlocks and prices ---------- */
const has = (s, kind, x) => RESEARCH.some(t => s.research[t.id] && t[kind].includes(x) && live(s, t)); // research out of play counts for nothing
function unlocked(s, t) {
  if (own(BUILD, t) && BUILD[t].mech && !mech(s, BUILD[t].mech)) return false;
  if (['belt', 'buyer', 'smelter', 'seller', 'scrub1', 'gen1', 'depot', 'pipe'].includes(t)) return true; // scrub1 only with pollution, gen1 with power, depot with wear and pipe with vents, checked above
  if (t === 'lab') return feature(s, 'labs');
  if (t === 'lift') return roomCount(s) > 1;
  return has(s, 'machines', t);
}
const oreList = s => Object.keys(BUY_COST).filter(o => o === 'iron_ore' || has(s, 'ores', o));
function buyerCount(s, ore) {
  let n = 0;
  for (const cells of s.rooms) for (const c of cells) if (c && c.t === 'buyer' && c.ore === ore) n++;
  return n;
}
const buyerPrice = (ore, n) => Math.round(BUY_COST[ore] * Math.pow(1.15, n));
const cacheBasePrice = (s, t, r, extra = 0) => BUILD[t].cost * 1.25 ** (extra + (s.rooms[r] || []).reduce((n, c) => n + (c && isCache(c.t) ? 1 : 0), 0));
/* Lifts join next-door rooms and cost 2% of the dearer one; routing, power, pollution and wear pieces double in price with every room further on. */
const BY_ROOM = ['split', 'sorter', 'bridge', 'fixer', 'pipe', 'booster', 'solar', 'gen1', 'generator', 'gen3', 'rebooter', 'scrub1', 'scrubber', 'scrub3', 'depot'];
const liftCost = (r, to) => Math.round(0.02 * Math.max(ROOMS[r].cost, ROOMS[to].cost));
const roomPrice = (t, r) => BY_ROOM.includes(t) ? BUILD[t].cost * Math.pow(2, isPlot(r) ? Math.max(ROOMS[r].plot, PLOT.after) : r) : BUILD[t].cost; // a plot prices like its room, the Hangar at least
// The lift sale (Now you're thinking with portals!): a cent off every lift, while the setting is on.
const onSale = s => feature(s, 'liftsale') && s.sale !== false;
const sale = (s, t) => t === 'lift' && onSale(s) ? 0.01 : 0;
const price = (s, t, ore, r = 0, to = r > 0 ? r - 1 : 1) => Math.round((t === 'buyer' ? buyerPrice(ore, buyerCount(s, ore)) : t === 'lift' ? liftCost(r, to) : isCache(t) ? cacheBasePrice(s, t, r) : roomPrice(t, r)) * (1 - charterSum(s, 'cost', 'build'))) - sale(s, t);
// A room's price, and a research's in RP, under the charter.
const roomCost = (s, k) => Math.round(ROOMS[k].cost * (1 - charterSum(s, 'cost', 'room')));
const ideaCost = (s, t) => Math.round(t.cost * (1 - charterSum(s, 'cost', 'research')));
function refundOf(s, c) {
  if (c.paid !== undefined) return c.paid; // bought in an earlier version, at its prices
  if (c.t === 'buyer') {
    let total = buyerPrice(c.ore, buyerCount(s, c.ore) - 1);
    for (let g = 0; g < c.g; g++) total += upgradeCost(c.ore, g);
    return total;
  }
  if (c.t === 'exit') return refundOf(s, s.rooms[c.from][c.at]); // a lift's price sits on its entry
  return own(BUILD, c.t) ? BUILD[c.t].cost : 0;
}

/* ---------- editing ---------- */
const no = err => ({ ok: false, err: Words.tr(err) }); // a refusal, in the words of the skin in use
/* Every purchase and refund goes through here, so the ledger can say where the money went. */
const SPENT = {};
for (const k of ['build', 'rooms', 'tuning', 'contracts', 'staff', 'wages', 'levy', 'night', 'fixes', 'look']) Object.defineProperty(SPENT, k, { get: () => Words.word('spent', k), enumerable: true });
function pay(s, cost, kind) { s.money -= cost; s.spent[kind] = (s.spent[kind] || 0) + cost; }
/* Income history for the ledger's graph: [time, money earned, research earned, power share, smog share, buildings placed, average load] every
   `every` seconds. Once there are more than HIST.max points, every other one is dropped and the spacing doubles:
   totals are cumulative, so the rate across a gap is the average of the two it replaced, and a month fits in the same
   number of points as an hour. The shares are averages over the stretch a point closes (power drawn ÷ supplied, smog
   ÷ what the air clears; 1 is 100%), kept as running sums in `sum` ([seconds, power × seconds, smog × seconds]) until
   the point is taken; null where that pressure is off, and missing in points from before they were kept.
   `now` is the device's clock in seconds; skipping ahead in the dev build moves the history's clock on too.
   A fresh start (prestige) begins a new history: every graph is the run's own. */
const HIST = { every: 300, max: 120, cap: 10 }; // `cap`: a share is never drawn past 1000%
const shareOf = (a, b) => b > 0 ? Math.min(HIST.cap, a / b) : a > 0 ? HIST.cap : 0;
function addShares(s, seconds, pw, smog) { const a = s.hist.sum; a[0] += seconds; a[1] += pw * seconds; a[2] += smog * seconds; }
/* Every building placed, by kind: belts, staff, walls and pillars, the extra tiles of big buildings and a lift's far end are not counted (only kinds in BUILD are). */
function placed(s) {
  const o = {};
  for (const cells of s.rooms) for (const c of cells) if (c && c.t !== 'belt' && own(BUILD, c.t)) o[c.t] = (o[c.t] || 0) + 1;
  return o;
}
function record(s, now) {
  const t = Math.round(now + s.skew), h = s.hist, last = h.pts[h.pts.length - 1];
  if (last && t - last[0] < h.every) return false;
  const a = h.sum, avg = (m, k) => mech(s, m) && a[0] > 0 ? a[k] / a[0] : null;
  h.pts.push([t, s.earned, s.rpEarned, avg('power', 1), avg('pollution', 2), Object.values(placed(s)).reduce((a, b) => a + b, 0), efficiency(s.rooms.flat())]); h.sum = [0, 0, 0]; // the load is as it stands, not an average
  if (h.pts.length > HIST.max) {
    const p = h.pts, n = p.length;
    for (let k = 1; k < n - 1; k += 2) for (const j of [3, 4]) { // a dropped point's stretch joins the next one's
      const d1 = p[k][0] - p[k - 1][0], d2 = p[k + 1][0] - p[k][0], x = p[k][j], y = p[k + 1][j];
      if (x === null || x === undefined) continue;
      p[k + 1][j] = y === null || y === undefined ? x : (x * d1 + y * d2) / Math.max(1, d1 + d2);
    }
    h.pts = p.filter((_, k) => k % 2 === 0 || k === n - 1); h.every *= 2;
  }
  return true;
}
/* The free tile in room `to` closest to the same spot as tile i of room r. */
function nearestFree(s, to, r, i) {
  const x = i % ROOMS[r].w, y = (i / ROOMS[r].w) | 0, w = ROOMS[to].w;
  let best = -1, far = Infinity;
  s.rooms[to].forEach((c, j) => {
    const d = Math.abs(j % w - x) + Math.abs(((j / w) | 0) - y);
    if (!c && d < far) { far = d; best = j; }
  });
  return best;
}
function place(s, r, i, spec) {
  const cells = s.rooms[r];
  if (!cells || i < 0 || i >= cells.length) return no('Off the {floor}');
  if (cells[i]) return no('That tile is taken');
  const t = spec.t;
  if (t === 'staff') {
    if (!s.staff.some(a => a.id === spec.sid)) return no('Unknown {staff}');
    const old = staffPos(s, spec.sid);
    if (old) s.rooms[old.r][old.i] = null;
    cells[i] = { t: 'staff', sid: spec.sid, d: 0 };
    return { ok: true };
  }
  if (!own(BUILD, t) || !unlocked(s, t)) return no('Not unlocked yet');
  const extra = {};
  if (t === 'buyer') {
    extra.ore = spec.ore || s.pick.buyer;
    if (!oreList(s).includes(extra.ore)) return no('Ore not unlocked');
  }
  if (isMachine(t) || t === 'sorter') extra.side = spec.side === 3 || spec.side === 2 ? spec.side : 1;
  if (isDoor(t)) extra.ins = defaultIns(s, spec.d || 0);
  if (isBigDoor(t) && intakeLevel(s) >= 4) extra.all = true;
  if (t === 'sorter') extra.min = THRESHOLDS.includes(spec.min) ? spec.min : s.pick.sorter;
  if (t === 'sorter' && !((spec.mode || s.pick.sort) === 'purity' && puritySort(s))) Object.assign(extra, { mode: 'item', item: spec.item === WASTE || own(ITEMS, spec.item) ? spec.item : WASTE }); // by good, unless Assaying and asked for purity
  if (t === 'lift') {
    const to = spec.to;
    if (!int(to, ROOMS.length - 1) || !nextDoor(r, to) || !(s.rooms[to] && s.rooms[to].length)) return no('{Build:lift/s} only join next-door {room/s}, or a {plot} to any');
    const at = spec.at === undefined ? nearestFree(s, to, r, i) : spec.at;
    if (at < 0 || at >= s.rooms[to].length || s.rooms[to][at]) return no('No free tile there');
    Object.assign(extra, { to, at });
  }
  if (t === 'heatcore' && heatIn(s, r) >= heatCap(s)) return no(heatCap(s) > 1 ? 'Two {build:heatcore/sl} to a {room} at most' : 'One {build:heatcore/l} to a {room}');
  let tiles = null;
  if (isBig(t)) {
    tiles = fits(cells, r, i, t, spec.d || 0);
    if (!tiles) { const [w, h] = footSize(t, spec.d || 0); return no(`Needs a clear ${w}×${h} space from here`); }
  }
  const cost = price(s, t, extra.ore, r, extra.to);
  if (s.money < cost) return no('Need ' + Words.cash(cost));
  pay(s, cost, 'build');
  cells[i] = newCell(t, spec.d, extra);
  if (t === 'lift' || BY_ROOM.includes(t) || isCache(t)) cells[i].paid = cost; // its price depends on the room, so refunds use what was paid
  if (tiles) setFoot(cells, i, tiles);
  if (t === 'lift') s.rooms[extra.to][extra.at] = newCell('exit', spec.d, { from: r, at: i });
  return { ok: true, cost };
}
function remove(s, r, i) {
  i = anchorOf(s.rooms[r], i);
  const c = s.rooms[r][i];
  if (!c || isFixed(c)) return no('Nothing to remove');
  if (keptFree(s, c)) return no('Yours to keep until {research:alloys}: move it, but it can’t be sold yet');
  if (isBig(c.t)) clearFoot(s.rooms[r], r, i);
  if (c.t === 'staff') {
    s.rooms[r][i] = null; return { ok: true, refund: 0 }; // back to the bench, in the same seat
  }
  const refund = refundOf(s, c);
  pay(s, -refund, 'build');
  s.rooms[r][i] = null;
  if (c.t === 'lift') s.rooms[c.to][c.at] = null;
  if (c.t === 'exit') s.rooms[c.from][c.at] = null;
  return { ok: true, refund };
}
function upgradeBuyer(s, r, i) {
  if (!pure(s)) return no('{Contract/s} come with {purity}');
  const c = s.rooms[r][i];
  if (!c || c.t !== 'buyer') return no('Not {purchaser/a}');
  if (c.g >= MAX_GRADE) return no('Best {contract} already');
  const cost = upgradeCost(c.ore, c.g);
  if (s.money < cost) return no('Need ' + Words.cash(cost));
  pay(s, cost, 'contracts'); c.g++;
  return { ok: true, cost };
}
function setMin(s, r, i, min) {
  const c = s.rooms[r][i];
  if (!c || c.t !== 'sorter' || !THRESHOLDS.includes(min) || !puritySort(s)) return no('Not available');
  c.min = min; s.pick.sorter = min;
  return { ok: true };
}
/* Set a belt by hand: the side it sends goods out of, and the sides it takes them from (any of the other
   three: a straight, a corner, a two-way or a three-way merge). With `ins` null it goes back to automatic:
   it takes from any side but its front, and its bend is drawn from its neighbours. */
const okSides = a => Array.isArray(a) && a.length > 0 && a.every(k => int(k, 3)) && new Set(a).size === a.length;
function setBelt(s, r, i, d, ins) {
  const c = s.rooms[r][i];
  if (!c || c.t !== 'belt') return no('Not {build:belt/la}');
  if (!int(d, 3)) return no('No such direction');
  if (typeof ins === 'number') ins = [ins];
  if (ins !== undefined && ins !== null && (!okSides(ins) || ins.includes(d))) return no('{Belt/a} needs one way out and at least one other way in');
  c.d = d;
  if (ins === undefined || ins === null) delete c.ins; else c.ins = ins.slice().sort();
  return { ok: true };
}
/* Set a splitter by hand: exactly which sides take goods in and which send them out. Null for both goes back
   to working it out from its neighbours. */
function setSplit(s, r, i, ins, outs) {
  const c = s.rooms[r][i];
  if (!c || c.t !== 'split') return no('Not a splitter');
  if (ins === null && outs === null) { delete c.ins; delete c.outs; return { ok: true }; }
  if (!okSides(ins) || !okSides(outs) || ins.some(k => outs.includes(k))) return no('{Build:split/la} needs at least one way in and one way out');
  c.ins = ins.slice().sort(); c.outs = outs.slice().sort();
  if (c.prio !== undefined && !c.outs.includes(c.prio)) delete c.prio;
  return { ok: true };
}
/* Choose a seller's or lab's open sides, within what research allows. */
function setIntake(s, r, i, sides) {
  const c = s.rooms[r][i], L = intakeLevel(s);
  if (!c || !isDoor(c.t)) return no('Not {build:seller/la} or {build:lab/l}');
  if (L < 2) return no('Choosing sides needs {research:dock2}');
  if (L >= 4) return no('It already takes from every side');
  if (!Array.isArray(sides) || !sides.length || sides.length > intakeCap(L) || !sides.every(k => int(k, 3)) || new Set(sides).size !== sides.length)
    return no(`Choose 1 to ${intakeCap(L)} sides`);
  c.ins = sides.slice().sort();
  return { ok: true };
}
/* Turn a seller or lab until the given side is open (a belt was drawn up to it). */
function faceIntake(s, r, i, side) {
  const c = s.rooms[r][i];
  if (!c || !isDoor(c.t) || c.ins.includes(side)) return { ok: true };
  for (let k = 0; k < 4 && !c.ins.includes(side); k++) turn(s, r, i);
  return { ok: true };
}
/* Opening more sides applies at once to every seller and lab. */
function refreshIntakes(s) {
  const L = intakeLevel(s);
  for (const cells of s.rooms) for (const c of cells) {
    if (c && isBigDoor(c.t)) { if (L >= 4) c.all = true; continue; }
    if (!c || !isDoor(c.t)) continue;
    if (L >= 4) c.ins = [0, 1, 2, 3];
    else if (L >= 1 && c.ins.length === 1) c.ins = [c.ins[0], opp(c.ins[0])].sort();
  }
}
/* Retooling a machine costs its price times one more than the machines of its kind already retooled, factory-wide,
   so the nth retooled smelter costs n smelters. Each machine pays once; later changes to it are free. */
const retooledCount = (s, t) => s.rooms.reduce((n, cells) => n + cells.filter(c => c && c.t === t && c.retooled).length, 0);
const retoolCost = (s, t, extra = 0) => (retooledCount(s, t) + 1 + extra) * baseCost(t);
function payRetool(s, c) {
  if (c.retooled) return null;
  const cost = retoolCost(s, c.t);
  if (s.money < cost) return no('Retooling costs ' + Words.cash(cost));
  pay(s, cost, 'build'); c.retooled = true;
  return null;
}
const keepsPass = c => isMixed(c) || c.spill || (c.pass?.length && canSpill(c));
const syncPass = c => { if (keepsPass(c)) c.pass ??= []; else delete c.pass; };
/* Retooling: each side of a small machine or a sorter is in, out, waste or closed. Retooling I keeps the number of inputs;
   Retooling II allows one to three, and one makes it mixed. Paid for once per machine. */
const ROLES = ['in', 'out', 'waste', 'closed'];
const sidesOf = c => SIDES.map(k => k === c.d ? 'out' : takesFrom(c, k) ? 'in' : k === wasteDir(c) ? 'waste' : 'closed');
function sidesErr(s, c, roles) {
  if (!Array.isArray(roles) || roles.length !== 4 || !roles.every(x => ROLES.includes(x))) return 'Not an arrangement';
  const n = x => roles.filter(y => y === x).length, ins = n('in'), want = portsOf(c.t), by = c.t === 'sorter' || MACHINES[c.t].by; // a sorter's reject lane is its waste side
  if (n('out') !== 1) return 'One side sends goods out';
  const two = feature(s, 'retool2');
  if (two ? ins < 1 : ins !== want) return two ? 'At least one side takes goods in' : `It takes goods in on ${want} side${want > 1 ? 's' : ''}`;
  if (by ? n('waste') !== 1 : n('waste') > (two && want > 1 ? 1 : 0)) return by ? 'Its waste needs a side' : 'It makes no waste';
  return null;
}
function applySides(c, roles) {
  const d = roles.indexOf('out'), w = roles.indexOf('waste'), rel = k => (k - d + 4) & 3;
  c.d = d;
  c.inRel = SIDES.filter(k => roles[k] === 'in').map(rel).sort();
  delete c.bySide;
  if (w >= 0) { if (portsOf(c.t) === 1) c.side = rel(w); else c.bySide = rel(w); }
  if (!canSpill(c)) { delete c.spill; delete c.pass; }
  syncPass(c);
}
function setSides(s, r, i, roles) {
  const c = s.rooms[r][i];
  if (!c || !retoolable(c.t)) return no('Only small {machine/s} and {build:sorter/s} can be retooled');
  if (!feature(s, 'retool')) return no('Needs {research:retool}');
  const err = sidesErr(s, c, roles);
  if (err) return no(err);
  const bad = payRetool(s, c);
  if (bad) return bad;
  applySides(c, roles);
  return { ok: true };
}
/* Retooling II: a big machine's output moves to the outside edge (tile j, side) the player taps. */
function setOut(s, r, i, j, side) {
  i = anchorOf(s.rooms[r], i);
  const c = s.rooms[r][i];
  if (!c || !hasBigOutput(c.t)) return no('This building has no output edge to move');
  if (fixedPorts(c.t)) return no('Its ports are fixed: turn it to move them');
  if (!feature(s, 'retool2')) return no('Needs {research:retool2}');
  const e = edgeAt(r, i, c, j, side);
  if (!e) return no('Not an outside edge');
  const bad = payRetool(s, c);
  if (bad) return bad;
  c.outAt = e;
  if (c.inAt) { c.inAt = c.inAt.filter(x => String(x) !== String(e)); if (!c.inAt.length) delete c.inAt; syncPass(c); } // it can't also be an input
  return { ok: true };
}
/* Retooling III: tap an outside edge of a big machine to close or reopen it as an input. Every edge starts open, so the
   first tap closes one; `inMin` says how few may stay. A buffer (Retooling II) instead starts by opening only the edge
   tapped, and closing its last opens them all again. */
function setIn(s, r, i, j, side) {
  i = anchorOf(s.rooms[r], i);
  const c = s.rooms[r][i];
  if (!c || !hasBigOutput(c.t)) return no('This building has no input edges to choose');
  if (fixedPorts(c.t)) return no('Its ports are fixed: turn it to move them');
  const research = isCache(c.t) ? 'retool2' : 'retool3';
  if (!feature(s, research)) return no(`Needs {research:${research}}`);
  const e = edgeAt(r, i, c, j, side);
  if (!e) return no('Not an outside edge');
  if (String(e) === String(outEdge(c))) return no('That is the output');
  const open = (c.inAt || []).map(String).includes(String(e));
  const every = inPorts(Object.assign({}, c, { inAt: null })), all = !c.inAt && !isCache(c.t) ? every : null;
  const next = all ? all.filter(x => String(x) !== String(e)) : !c.inAt ? [e] : open ? c.inAt.filter(x => String(x) !== String(e)) : c.inAt.concat([e]);
  const min = inMin(s, c.t);
  if (next.length && next.length < min) return no(`It needs an edge for each of its ${min} goods`);
  if (!next.length && !isCache(c.t)) return no('It needs an edge');
  const bad = payRetool(s, c);
  if (bad) return bad;
  if (next.length && next.length < every.length) c.inAt = next; else delete c.inAt;
  syncPass(c);
  return { ok: true };
}
function setSort(s, r, i, mode, item) {
  const c = s.rooms[r][i];
  if (!c || c.t !== 'sorter') return no('Not {build:sorter/la}');
  if (mode === 'purity') { if (!puritySort(s)) return no(pure(s) ? 'Needs Assaying' : 'Nothing has a purity yet'); delete c.mode; delete c.item; return { ok: true }; }
  if (mode !== 'item') return no('No such setting');
  if (item !== WASTE && !own(ITEMS, item)) return no('Unknown good');
  c.mode = 'item'; c.item = item;
  return { ok: true };
}
function setPrio(s, r, i, side) {
  const c = s.rooms[r][i];
  if (!c || c.t !== 'split') return no('Not a splitter');
  if (side === null || side === undefined) { delete c.prio; return { ok: true }; }
  if (!feature(s, 'routing')) return no('Needs {research:routing}');
  if (!int(side, 3)) return no('No such side');
  c.prio = side;
  return { ok: true };
}
/* Turn a splitter's smart routing (Clog sensing, Load balancing) on, or back off so it just takes turns; a sorter's
   (see sortDir) the same way. Off to begin with. */
function setSmart(s, r, i, on) {
  const c = s.rooms[r][i];
  if (!c || (c.t !== 'split' && c.t !== 'sorter')) return no('Not a splitter or sorter');
  if (!on) { delete c.smart; return { ok: true }; }
  if (!routeLevel(s)) return no('Needs {research:sensing}');
  c.smart = true;
  return { ok: true };
}
function setOp(s, r, i, op) {
  const c = s.rooms[r][i];
  if (!c || !isMachine(c.t)) return no('Only {machine/s} have modes');
  if (!own(OPS, op)) return no('No such mode');
  if (op !== 'std' && !feature(s, 'modes')) return no('Needs {research:modes}');
  if (!opFits(s, c.t, op)) return no('It would only change its speed here');
  if (op === 'std') delete c.op; else c.op = op;
  return { ok: true };
}
/* Smart routing: an overflowing ingredient can leave through a spare or byproduct outlet. */
function setSpill(s, r, i, on) {
  const c = s.rooms[r][i];
  if (!c || !isMachine(c.t) || isBig(c.t) || !(isMixed(c) || portsOf(c.t) > 1)) return no('Only small {machine/s} with multiple ingredients can spill');
  if (on && !feature(s, 'routing')) return no('Needs {research:routing}');
  if (on && !canSpill(c)) return no('Give it a spare outlet first');
  if (on) c.spill = true; else delete c.spill;
  syncPass(c);
  return { ok: true };
}
function flip(s, r, i) {
  const c = s.rooms[r][i];
  if (!c || !hasSide(c.t)) return no('No side port there');
  if (c.inRel) { const free = [1, 2, 3].filter(k => !c.inRel.includes(k)); c.side = free.find(k => k !== c.side) || c.side; }
  else c.side = 4 - c.side;
  return { ok: true };
}
function move(s, r, i, r2, i2) {
  i = anchorOf(s.rooms[r], i);
  const c = s.rooms[r][i];
  if (!c || isFixed(c)) return no('Nothing to move');
  if (r === r2 && i === i2) return { ok: true };
  if (isBig(c.t)) {
    const tiles = fits(s.rooms[r2], r2, i2, c.t, c.d, r === r2 ? i : undefined);
    if (!tiles) return no('Not enough room there');
    if (c.t === 'heatcore' && r2 !== r && heatIn(s, r2) >= heatCap(s)) return no('That {room} has all the {build:heatcore/sl} it can take');
    if (r !== r2 && isCache(c.t)) {
      const cost = price(s, c.t, null, r2), due = cost - refundOf(s, c);
      if (s.money < due) return no('Need ' + Words.cash(due));
      pay(s, due, 'build'); c.paid = cost;
    }
    clearFoot(s.rooms[r], r, i); s.rooms[r][i] = null;
    s.rooms[r2][i2] = c; setFoot(s.rooms[r2], i2, tiles);
    return { ok: true };
  }
  if (s.rooms[r2][i2]) return no('That tile is taken');
  if (r2 !== r && (c.t === 'lift' || c.t === 'exit' || BY_ROOM.includes(c.t))) { // another room, another price: settle the difference
    const pair = c.t === 'lift' ? [r2, c.to] : c.t === 'exit' ? [c.from, r2] : null, owner = c.t === 'exit' ? s.rooms[c.from][c.at] : c;
    if (pair && !nextDoor(...pair)) return no('{Build:lift/s} only join next-door {room/s}, or a {plot} to any');
    const now = pair ? liftCost(...pair) - sale(s, 'lift') : roomPrice(c.t, r2), due = now - refundOf(s, owner);
    if (s.money < due) return no('Need ' + Words.cash(due));
    pay(s, due, 'build'); owner.paid = now;
  }
  const mate = c.t === 'lift' ? s.rooms[c.to][c.at] : c.t === 'exit' ? s.rooms[c.from][c.at] : null;
  s.rooms[r2][i2] = c; s.rooms[r][i] = null;
  if (mate) { mate[c.t === 'lift' ? 'from' : 'to'] = r2; mate.at = i2; }
  return { ok: true };
}
/* Throw away the goods on a belt, splitter, sorter, bridge or lift: for a line stuck behind a good
   nothing ahead will take. On a machine, throw away the inputs it has stored and any spares waiting to pass
   on; a cycle under way and finished goods stay. Returns how many were thrown away. */
function clearGoods(s, r, i) {
  i = s.rooms[r][i] ? anchorOf(s.rooms[r], i) : i;
  const c = s.rooms[r][i];
  if (!c) return no('Nothing there');
  if (isMachine(c.t)) {
    const n = Object.values(c.inv).reduce((a, q) => a + q.length, 0) + (c.pass ? c.pass.length : 0);
    c.inv = {}; if (c.pass) c.pass = [];
    delete c.full; delete c.fullIt;
    return { ok: true, n };
  }
  const qs = c.t === 'bridge' ? c.lanes : c.q ? [c.q] : null;
  if (!qs) return no('Only {belt/s} and the like carry goods');
  const n = qs.reduce((a, q) => a + q.length, 0);
  for (const q of qs) q.length = 0;
  delete c.laneTraffic;
  c.jam = 0; c.clogged = false; c.halt = 0; c.stopped = false;
  return { ok: true, n };
}
/* Turn a building a quarter clockwise. A big one keeps its top-left tile, and skips facings it has no room for. */
function turn(s, r, i) {
  const cells = s.rooms[r];
  i = anchorOf(cells, i);
  const c = cells[i];
  if (!c || isFixed(c) || c.d === undefined) return no('Nothing to turn');
  if (!isBig(c.t)) {
    c.d = (c.d + 1) & 3;
    if (c.ins) c.ins = c.ins.map(k => (k + 1) & 3).sort();
    if (c.outs) c.outs = c.outs.map(k => (k + 1) & 3).sort();
    if (c.prio !== undefined) c.prio = (c.prio + 1) & 3;
    if (c.oe !== undefined) c.oe = (c.oe + 1) & 3; // a waste depot's outlet turns with it
    return { ok: true };
  }
  for (let k = 1; k < 4; k++) {
    const d = (c.d + k) & 3, tiles = fits(cells, r, i, c.t, d, i);
    if (!tiles) continue;
    clearFoot(cells, r, i); c.d = d; setFoot(cells, i, tiles);
    return { ok: true };
  }
  return no('No room to turn it');
}
/* ---------- areas and blueprints ---------- */
// An area is the rectangle x0..x1, y0..y1 (inclusive) of one room. A building belongs to it when its top-left
// tile does. A blueprint is { w, h, cells: [{ dx, dy, t, d, ...settings }] }: buildings only, never staff or lifts.
const KEEP = ['side', 'ore', 'min', 'mode', 'item', 'prio', 'smart', 'op', 'ins', 'outs', 'inRel', 'bySide', 'outAt', 'inAt', 'spill', 'eg', 'og']; // settings a blueprint carries
function inArea(s, r, a) {
  const W = ROOMS[r].w, out = [];
  s.rooms[r].forEach((c, i) => {
    const x = i % W, y = (i / W) | 0;
    if (c && !isFixed(c) && c.t !== 'sub' && x >= a.x0 && x <= a.x1 && y >= a.y0 && y <= a.y1) out.push(i);
  });
  return out;
}
const tilesOf = (r, i, c) => isBig(c.t) ? footTiles(r, i, c.t, c.d) || [i] : [i];
function capture(s, r, a) {
  const W = ROOMS[r].w, cells = [];
  let w = a.x1 - a.x0 + 1, h = a.y1 - a.y0 + 1;
  for (const i of inArea(s, r, a)) {
    const c = s.rooms[r][i];
    if (c.t === 'staff' || c.t === 'lift' || c.t === 'exit') continue;
    const e = { dx: i % W - a.x0, dy: ((i / W) | 0) - a.y0, t: c.t, d: c.d };
    for (const k of KEEP) if (c[k] !== undefined) e[k] = c[k];
    if (isBig(c.t)) { const [fw, fh] = footSize(c.t, c.d); w = Math.max(w, e.dx + fw); h = Math.max(h, e.dy + fh); }
    cells.push(e);
  }
  return { w, h, cells };
}
/* The tiles a blueprint entry covers, relative to the blueprint's corner. */
function bpTiles(e) { const [fw, fh] = footSize(e.t, e.d), out = []; for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) out.push([e.dx + x, e.dy + y]); return out; }
/* Turn a blueprint a quarter clockwise, or mirror it left to right. Facings, side ports and priorities follow. */
function rotateBp(bp) {
  const cells = bp.cells.map(e => {
    const pts = bpTiles(e).map(([x, y]) => [bp.h - 1 - y, x]);
    const n = Object.assign({}, e, { dx: Math.min(...pts.map(p => p[0])), dy: Math.min(...pts.map(p => p[1])), d: (e.d + 1) & 3 });
    if (e.prio !== undefined) n.prio = (e.prio + 1) & 3;
    if (e.ins) n.ins = e.ins.map(k => (k + 1) & 3).sort();
    if (e.outs) n.outs = e.outs.map(k => (k + 1) & 3).sort();
    return n;
  });
  return { w: bp.h, h: bp.w, cells };
}
const flipX = d => d & 1 ? opp(d) : d;
function mirrorBp(bp) {
  const cells = bp.cells.map(e => {
    const n = Object.assign({}, e, { d: flipX(e.d) });
    n.dx = Math.min(...bpTiles(e).map(([x]) => bp.w - 1 - x)); // flipping East and West keeps the footprint's shape
    if (e.side !== undefined) n.side = 4 - e.side;
    if (e.prio !== undefined) n.prio = flipX(e.prio);
    if (e.ins) n.ins = e.ins.map(flipX).sort();
    if (e.outs) n.outs = e.outs.map(flipX).sort();
    if (e.inRel) n.inRel = e.inRel.map(k => 4 - k).sort(); // left and right swap places
    if (e.bySide !== undefined) n.bySide = 4 - e.bySide;
    const flip = a => [a[0], FOOT[e.t][1] - 1 - a[1], a[2] & 1 ? a[2] : 2 - a[2]]; // its right is +y facing East
    if (e.outAt && own(FOOT, e.t)) n.outAt = flip(e.outAt);
    if (e.inAt && own(FOOT, e.t)) n.inAt = e.inAt.map(flip);
    return n;
  });
  return { w: bp.w, h: bp.h, cells };
}
/* A blueprint can hold buildings this run hasn't unlocked yet (it may come from before a fresh start). Stamping
   builds the rest and leaves those out, so `usableBp` is the part that can be built now, with how many it skips. */
const bpLocked = (s, e) => !own(BUILD, e.t) || !unlocked(s, e.t) || (e.t === 'buyer' && !oreList(s).includes(e.ore));
function usableBp(s, bp) {
  const cells = bp.cells.filter(e => !bpLocked(s, e));
  return { w: bp.w, h: bp.h, cells, skip: bp.cells.length - cells.length };
}
/* What stamping a blueprint costs: purchasers get dearer one by one, as when they are built singly. */
function stampCost(s, bp, r = 0) {
  const extra = {}, retools = {};
  let total = 0, caches = 0;
  for (const e of usableBp(s, bp).cells) {
    if (e.t === 'buyer') { total += buyerPrice(e.ore, buyerCount(s, e.ore) + (extra[e.ore] || 0)); extra[e.ore] = (extra[e.ore] || 0) + 1; }
    else if (isCache(e.t)) total += Math.round(cacheBasePrice(s, e.t, r, caches++) * (1 - charterSum(s, 'cost', 'build')));
    else total += roomPrice(e.t, r);
    if (isCache(e.t) && feature(s, 'retool2') && (edgeOk(e.t, e.outAt) || inAtOk(e.t, e.inAt, outEdge(e)))) {
      total += retoolCost(s, e.t, retools[e.t] || 0); retools[e.t] = (retools[e.t] || 0) + 1;
    }
    if ((e.inRel || e.outAt || e.inAt) && (isMachine(e.t) || e.t === 'sorter')) { total += retoolCost(s, e.t, retools[e.t] || 0); retools[e.t] = (retools[e.t] || 0) + 1; }
  }
  return total;
}
/* Can the blueprint go here with its corner at (x, y)? Returns the tiles in the way (empty when it fits). */
function stampClash(s, r, x, y, bp) {
  const W = ROOMS[r].w, H = ROOMS[r].h, cells = s.rooms[r], clash = [];
  for (const e of usableBp(s, bp).cells) for (const [tx, ty] of bpTiles(e)) {
    const X = x + tx, Y = y + ty;
    if (X < 0 || Y < 0 || X >= W || Y >= H) clash.push(-1);
    else if (cells[Y * W + X]) clash.push(Y * W + X);
  }
  return clash;
}
function stamp(s, r, x, y, bp) {
  if (!bp.cells.length) return no('Nothing to build');
  const use = usableBp(s, bp);
  if (!use.cells.length) return no('Nothing in it is unlocked yet');
  if (stampClash(s, r, x, y, bp).length) return no('Something is in the way');
  if (heatIn(s, r) + use.cells.filter(e => e.t === 'heatcore').length > heatCap(s)) return no('Too many {build:heatcore/sl} for this {room}');
  const cost = stampCost(s, bp, r);
  if (s.money < cost) return no('Need ' + Words.cash(cost));
  const W = ROOMS[r].w;
  for (const e of use.cells) {
    const i = (y + e.dy) * W + x + e.dx, res = place(s, r, i, { t: e.t, d: e.d, side: e.side, ore: e.ore, min: e.min, mode: e.mode === 'item' ? 'item' : 'purity', item: e.item });
    if (!res.ok) return res; // cannot happen once the checks above pass
    const c = s.rooms[r][i];
    if (e.t === 'split' && int(e.prio, 3) && feature(s, 'routing')) c.prio = e.prio;
    if ((e.t === 'split' || e.t === 'sorter') && e.smart === true && routeLevel(s)) c.smart = true;
    if (e.t === 'belt' && okSides(e.ins) && !e.ins.includes(e.d)) c.ins = e.ins.slice();
    if (e.t === 'split' && okSides(e.ins) && okSides(e.outs) && !e.ins.some(k => e.outs.includes(k))) Object.assign(c, { ins: e.ins.slice(), outs: e.outs.slice() });
    if (isDoor(e.t) && Array.isArray(e.ins) && intakeLevel(s) >= 2 && intakeLevel(s) < 4 && e.ins.length <= intakeCap(intakeLevel(s)) && e.ins.every(k => int(k, 3))) c.ins = e.ins.slice();
    if (retoolable(e.t) && okSides(e.inRel) && !e.inRel.includes(0)) { // as retooled, if this run allows it
      const t = Object.assign({}, c, { inRel: e.inRel, bySide: int(e.bySide, 3) && e.bySide > 0 && !e.inRel.includes(e.bySide) ? e.bySide : undefined }), roles = sidesOf(t);
      if (!sidesErr(s, t, roles)) { applySides(c, roles); c.retooled = true; }
    }
    if (hasSide(e.t) && !c.inRel && c.side === 2) c.side = 1; // a side behind needs the retooling that moved the input
    if (isCache(e.t) && feature(s, 'retool2')) {
      const customOut = edgeOk(e.t, e.outAt), customIn = inAtOk(e.t, e.inAt, outEdge(e));
      if (customOut || customIn) payRetool(s, c);
      if (customOut) c.outAt = e.outAt.slice();
      if (customIn) c.inAt = e.inAt.map(x => x.slice());
    }
    if (isMachine(e.t) && isBig(e.t) && edgeOk(e.t, e.outAt)) { c.outAt = e.outAt.slice(); c.retooled = true; }
    if (isMachine(e.t) && isBig(e.t) && feature(s, 'retool3') && inAtOk(e.t, e.inAt, outEdge(c)) && e.inAt.length >= inMin(s, e.t)) { c.inAt = e.inAt.map(x => x.slice()); c.retooled = true; syncPass(c); }
    if (isMachine(e.t) && own(OPS, e.op) && e.op !== 'std' && feature(s, 'modes') && opFits(s, e.t, e.op)) c.op = e.op;
    if (e.spill === true && canSpill(c) && feature(s, 'routing')) { c.spill = true; syncPass(c); }
  }
  return { ok: true, cost, n: use.cells.length, skip: use.skip };
}
/* A blueprint from storage, checked and cleaned, or null. */
function cleanBp(bp) {
  if (!bp || !Array.isArray(bp.cells) || !int(bp.w, 40) || !int(bp.h, 40)) return null;
  const cells = [];
  for (const e of bp.cells) {
    if (!e || !own(BUILD, e.t) || e.t === 'lift' || !int(e.d, 3) || !int(e.dx, 39) || !int(e.dy, 39)) return null;
    const n = { dx: e.dx, dy: e.dy, t: e.t, d: e.d };
    for (const k of KEEP) if (e[k] !== undefined) n[k] = e[k];
    if (n.t === 'buyer' && !own(BUY_COST, n.ore)) return null;
    cells.push(n);
  }
  return { w: bp.w, h: bp.h, cells };
}
/* Slide everything in an area one tile in direction d, keeping each building's state, tuning and staff. */
function shift(s, r, a, d) {
  const cells = s.rooms[r], W = ROOMS[r].w, H = ROOMS[r].h, moving = inArea(s, r, a);
  if (!moving.length) return no('Nothing there to move');
  const mine = new Set(moving.flatMap(i => tilesOf(r, i, cells[i])));
  for (const k of mine) {
    const x = k % W + DX[d], y = ((k / W) | 0) + DY[d];
    if (x < 0 || y < 0 || x >= W || y >= H) return no('That would go off the {floor}');
    const j = y * W + x;
    if (cells[j] && !mine.has(j)) return no('Something is in the way');
  }
  const step = DY[d] * W + DX[d], lifted = moving.map(i => [i, cells[i]]);
  for (const k of mine) cells[k] = null;
  for (const [i, c] of lifted) {
    const j = i + step;
    cells[j] = c;
    if (isBig(c.t)) setFoot(cells, j, footTiles(r, j, c.t, c.d));
    if (c.t === 'lift') s.rooms[c.to][c.at].at = j;
    if (c.t === 'exit') s.rooms[c.from][c.at].at = j;
  }
  return { ok: true, area: { x0: a.x0 + DX[d], x1: a.x1 + DX[d], y0: a.y0 + DY[d], y1: a.y1 + DY[d] } };
}
/* ---------- undo ---------- */
// An undo puts back the tiles one edit changed and the money it cost or refunded: never the time since.
// A tile's layout is the building and its settings; goods on it and its progress don't count as a change.
const VOLATILE = new Set(['q', 'cool', 'lanes', 'laneTraffic', 'inv', 'out', 'by', 'pass', 'po', 'cq', 'ca', 'mp', 'm4', 'outIt', 'p', 'cur', 'curIt', 'n', 'acc', 'u', 'w', 'm', 'm2', 'm3', 'rr',
  'jam', 'clogged', 'halt', 'stopped', 'why', 'hun', 'starved', 'rej', 'rejPu', 'rejIt', 'odd', 'oddIt', 'oddAt', 'full', 'fullIt', 'job', 'look', 'trip', 'sent', 'flow', 'last', 'sm', 'sa', 'fx', 'fq', 'fi', 'burn', 'pk', 'pa', 'wr', 'rl']);
const layoutSig = c => !c ? '' : JSON.stringify(Object.keys(c).filter(k => !VOLATILE.has(k)).sort().map(k => [k, c[k]]));
const undoCap = s => 5 + (feature(s, 'undo2') ? 5 : 0) + (feature(s, 'undo3') ? 5 : 0);
/* How many blueprints can be saved. Blueprints live on the device, so after a fresh start there can be more than
   this: they all stay and can be placed, and saving waits until there is room. */
const bpCap = s => feature(s, 'bp20') ? 20 : feature(s, 'bp10') ? 10 : 5;
/* The tiles whose layout differs between `before` (a copy of s.rooms taken earlier) and now. */
function editDiff(before, s) {
  const tiles = [];
  before.forEach((cells, r) => cells.forEach((c, i) => {
    const now = s.rooms[r] && s.rooms[r][i];
    if (layoutSig(c) !== layoutSig(now)) tiles.push({ r, i, before: c ? JSON.parse(JSON.stringify(c)) : null, after: layoutSig(now) });
  }));
  return tiles;
}
/* The edit that would reverse `edit` as things stand now: undoing it, then undoing this, puts the floor back.
   Taken just before an undo, it is the redo (and taken before a redo, the undo again). */
function invertEdit(s, edit) {
  return {
    tiles: edit.tiles.map(t => { const c = s.rooms[t.r][t.i]; return { r: t.r, i: t.i, before: c ? JSON.parse(JSON.stringify(c)) : null, after: layoutSig(t.before) }; }),
    spent: -edit.spent,
  };
}
/* Undo an edit: { tiles, spent } with `spent` the money it cost (negative for a refund). */
function undoEdit(s, edit) {
  if (edit.tiles.some(t => !s.rooms[t.r] || layoutSig(s.rooms[t.r][t.i]) !== t.after)) return no('Something has changed there since');
  if (edit.spent < 0 && s.money < -edit.spent) return no('Undoing that costs ' + Words.cash(Math.ceil(-edit.spent)));
  const back = new Set(edit.tiles.map(t => t.r + ':' + t.i));
  for (const t of edit.tiles) {
    let c = t.before ? JSON.parse(JSON.stringify(t.before)) : null;
    if (c && c.t === 'staff') {
      if (!s.staff.some(a => a.id === c.sid)) c = null; // they have left since
      else { const at = staffPos(s, c.sid); if (at && !back.has(at.r + ':' + at.i)) s.rooms[at.r][at.i] = null; } // one place at a time
    }
    s.rooms[t.r][t.i] = c;
  }
  pay(s, -edit.spent, 'build');
  return { ok: true };
}
function buyRoom(s) {
  const k = roomCount(s), def = ROOMS[k];
  if (!def || def.hidden) return no('You own every {room}');
  const cost = roomCost(s, k);
  if (s.money < cost) return no('Need ' + Words.cash(cost));
  pay(s, cost, 'rooms'); s.rooms[k] = emptyRoom(k, s.open[k]); placeVents(s, k);
  return { ok: true, r: k };
}
/* Buy the next plot the size of room k. */
function buyPlot(s, k) {
  const r = nextPlot(s, k);
  if (r < 0) return no(plotsOpen(s) && k < roomCount(s) ? 'All ' + PLOT.slots + ' bought this run' : 'Not for sale');
  const cost = roomCost(s, r);
  if (s.money < cost) return no('Need ' + Words.cash(cost));
  pay(s, cost, 'rooms');
  while (s.rooms.length < r) s.rooms.push([]);
  s.rooms[r] = emptyRoom(r); placeVents(s, r);
  return { ok: true, r };
}
/* A plot's own name; an empty one goes back to the default (Garage I and so on). */
function renamePlot(s, r, name) {
  if (!isPlot(r) || !(s.rooms[r] && s.rooms[r].length)) return no('Only a {plot} you own can be renamed');
  name = String(name || '').replace(/[{}]/g, '').trim().slice(0, 24); // braces are word tokens on screen
  if (name && name !== ROOMS[r].n) s.names[r] = name; else delete s.names[r];
  return { ok: true };
}
function buyResearch(s, id) {
  const t = RESEARCH.find(x => x.id === id);
  if (!t || !live(s, t)) return no('Nobody here knows of that idea');
  if (s.research[id]) return no('Already done');
  if (t.room !== undefined && roomCount(s) <= t.room) return no('Open ' + ROOMS[t.room].n + ' first');
  if (!reqs(s, t).every(q => s.research[q])) return no('{Learn} the earlier steps first');
  if (!clueMet(s, t)) return no('Nobody has had that idea yet');
  const cost = ideaCost(s, t);
  if (s.rp < cost) return no('Need more {rp}');
  s.rp -= cost; s.rpSpent += cost; s.research[id] = true;
  if (t.feature && t.feature.startsWith('intake')) refreshIntakes(s);
  return { ok: true };
}
const repeatCost = (s, u, n = s.rep[u.id]) => Math.round(u.base * Math.pow(u.mult, n) * Math.pow(u.steep || 1, n * (n - 1) / 2) * (1 - charterSum(s, 'cost', 'research')));
function buyRepeat(s, id) {
  const u = REPEAT.find(x => x.id === id);
  if (!u || !upOpen(s, id)) return no('Not discovered yet');
  if (s.rep[id] >= u.max) return no('Maxed out');
  const cost = repeatCost(s, u);
  if (s.rp < cost) return no('Need more {rp}');
  s.rp -= cost; s.rpSpent += cost; s.rep[id]++;
  return { ok: true };
}
/* Each machine is tuned on its own: `tn` is the level it has bought, `ta` the lower one it runs at by choice (kept only
   while below `tn`). `s.tune[kind]` remembers the best level any machine of the kind has reached: it opens milestones,
   Mastery and the Journal, and is what a figure with no machine in hand (the build book, the pacing model) uses. */
const levelOf = c => c.tn || 0;
const activeTune = c => c.ta ?? levelOf(c);
const masteredAt = c => levelOf(c) >= TUNE.max + TUNE.fine;
function setTuneLevel(s, r, i, level) {
  const c = s.rooms[r][anchorOf(s.rooms[r], i)];
  if (!feature(s, 'activetune')) return no('{Learn} {research:activetune} first');
  if (!c || !isMachine(c.t)) return no('Only {machine/s} are tuned one by one');
  const bought = levelOf(c);
  if (level < 1 || !int(level, bought)) return no('Choose a purchased tuning level');
  if (level === bought) delete c.ta;
  else c.ta = level;
  return { ok: true };
}
// Each level is rounded separately, so buying a batch costs the same as buying the levels one at a time.
function machineTuneCost(c, target = levelOf(c) + 1) {
  const base = baseCost(c.t) * TUNE.cost;
  let cost = 0;
  for (let level = levelOf(c); level < target; level++) cost += Math.round(base * Math.pow(TUNE.grow, level));
  return cost;
}
const tuneCost = (s, t) => Math.round(baseCost(t) * (own(SCRUBBERS, t) || isBooster(t) ? TUNE.scrub : TUNE.cost) * Math.pow(TUNE.grow, s.tune[t] || 0)); // a kind's: the model's, and a scrubber's
// Scrubbers tune too, once Scrubber tuning is researched, up to TUNE.max (fine tuning is for machines).
const scrubTunable = (s, t) => own(SCRUBBERS, t) && feature(s, 'scrubtune') && unlocked(s, t);
// Kinds tuned as a whole: scrubbers once Scrubber tuning is in, boosters from the start.
const kindTunable = (s, t) => scrubTunable(s, t) || (isBooster(t) && unlocked(s, t));
const tuneTop = (s, t) => isMachine(t) ? tuneMax(s) : TUNE.max;
function buyTune(s, t) { // a kind of scrubber or booster
  if (!kindTunable(s, t)) return no('Your crew needs more time with it');
  if ((s.tune[t] || 0) >= tuneTop(s, t)) return no('Fully tuned');
  const cost = tuneCost(s, t);
  if (s.money < cost) return no('Need ' + Words.cash(cost));
  pay(s, cost, 'tuning'); s.tune[t] = (s.tune[t] || 0) + 1;
  return { ok: true, cost };
}
function tuneMachine(s, r, i, target) { // one machine, the one at tile i
  const c = s.rooms[r][anchorOf(s.rooms[r], i)];
  if (!c || !isMachine(c.t) || !tuneOpen(s, c.t)) return no('Your crew needs more time with it');
  const bought = levelOf(c), max = tuneMax(s);
  if (bought >= max) return no('Fully tuned');
  if (target === undefined) target = bought + 1;
  if (!int(target, max) || target <= bought) return no('Choose a higher tuning level');
  const cost = machineTuneCost(c, target);
  if (s.money < cost) return no('Need ' + Words.cash(cost));
  pay(s, cost, 'tuning'); c.tn = target; // a lower level it was set to run at stays
  s.tune[c.t] = Math.max(s.tune[c.t] || 0, c.tn);
  return { ok: true, cost };
}
const awayCost = (s, u) => u.costs[s.away[u.id]] ?? 0;
function buyAway(s, id) {
  const u = AWAY.find(x => x.id === id);
  if (!u || !feature(s, 'away')) return no('Not discovered yet');
  if (s.away[id] >= u.max) return no('Maxed out');
  const cost = awayCost(s, u);
  if (s.money < cost) return no('Need ' + Words.cash(cost));
  pay(s, cost, 'night'); s.away[id]++;
  return { ok: true };
}

/* ---------- pollution (prestige 2 and up: see LEVELS) ---------- */
// Work makes smog: a purchaser while it buys, a machine while it runs, and each good sold. Idle buildings make
// none, and a machine makes the same smog a second however fast it runs, so tuning and upgrades get more out of the
// same smog. Smelting is dirtiest. Slag or scrap that leaves the factory, sold or studied, is dumped, dirtier still;
// recyclers, slag crushers and flux mills take smog back out while they run. A building within reach of a burning
// scrubber makes a share less smog (see SCRUBBERS), and Clean mode halves a machine's (Overdrive doubles it). The air of every room
// clears smog by its floor area, twice as fast outdoors. Smog beyond that takes a share of every sale, in a straight
// line: each 10% over takes 5% of sales, up to 90%. It never takes more than sales bring in, so pollution can thin
// a factory's profit but never sink it.
const SMOG = {
  buy: 0.5, // a second, while a purchaser buys
  run: { smelt: 1, parts: 0.5, combine: 0.5, assemble: 0.5 }, // a second, while a machine runs, by kind
  green: { recycler: -1.5, crusher: -1.5, fluxmill: -1.5 }, // a second, while they run: these take smog out
  sale: 0.25, dump: 3, // per good sold, and per slag or scrap sold or studied
  op: { std: 1, clean: 0.5, over: 2 }, // operating modes
  air: 0.08, outdoor: 2, // cleared a second per floor tile, and the open-air rooms' multiple
  rate: 0.5, cap: 0.9, // share of sales taken per 100% over what the air clears, and the most it can take
  ease: 20, // seconds the smog reading takes to settle
};
// Burners: buildings that burn a good fed from any side. One lasts `every` seconds and a burner holds `hold` more.
// While one burns the building does its job: a scrubber cuts the smog of the buildings in `reach` (see inReach: 4, 5
// and 6 are the 5×5, 7×7 and 9×9 squares), a generator makes power.
const BURNERS = {
  scrub1: { fuel: 'coal', every: 8, hold: 4, reach: 4 },
  scrubber: { fuel: 'flux', every: 8, hold: 4, reach: 5 },
  scrub3: { fuel: 'flux', every: 8, hold: 4, reach: 6 },
  gen1: { fuel: 'coal', every: 6, hold: 4, reach: 0 },
  generator: { fuel: 'coal', every: 4, hold: 4, reach: 0 },
  gen3: { fuel: 'cell', every: 20, hold: 4, reach: 0 },
  depot: { fuel: null, every: 10, hold: 4, reach: 3 }, // burns any Shape good (REPAIR)
  booster: { fuel: null, every: 10, hold: 6, reach: 4 }, // burn waste or flux (BOOST_FUEL); both reach the 5×5 square
  booster2: { fuel: null, every: 10, hold: 6, reach: 4 },
  heatcore: { fuel: 'flux', every: 5, hold: 4, reach: 4 }, // reach 4 from each of its four tiles: two tiles round it
};
/* The heat core: while it burns, machines in its reach run `speed` times as fast, sellers there pay `sell` of the price
   and labs there study at `rp`. It makes `smog` a second. One to a room, two after Twin cores. */
const HEAT = { speed: 1.5, sell: 0.8, rp: 0.7, smog: 4, cap: 1, cap2: 2 };
const heatCap = s => feature(s, 'heat2') ? HEAT.cap2 : HEAT.cap;
const heatIn = (s, r) => s.rooms[r].filter(c => c && c.t === 'heatcore').length;
/* Is the building at anchor j in room r in reach of a burning heat core? `cover` is coverOf(s, 'heatcore'). */
const heated = (cells, cover, j) => !!cover && !!cover.get(j) && cover.get(j).some(k => burning(cells[k]));
/* How much faster the heat core at anchor k makes machines: `speed`, its boost made stronger or weaker by a Stoker in
   reach (or a flaw) and the charter, never under a tenth of it. */
const heatPower = (s, mods, r, k) => 1 + (HEAT.speed - 1) * Math.max(0.1, 1 + staffStat(mods, r, k, 'heat') + charterSum(s, 'heat', 'heatcore'));
/* What the strongest burning heat core reaching anchor j multiplies a machine's speed by: 1 for none. */
function heatAt(s, mods, cells, cover, r, j) {
  let n = 1;
  if (cover && cover.get(j)) for (const k of cover.get(j)) if (burning(cells[k])) n = Math.max(n, heatPower(s, mods, r, k));
  return n;
}
const SCRUB = BURNERS.scrubber;
/* Scrubbers in three tiers. Tier 1 is there from the start of every run with pollution on and burns coal (such a run
   starts with one coal purchaser to feed it, see coalStart); tier 2 comes with Scrubbing and tier 3 later, both burning
   flux. A burning scrubber cuts the smog of each building in its reach by `cut`; tuning (after Scrubber tuning) raises
   that in even steps to `top` at TUNE.max, just past the next tier's `cut`, so a fully tuned tier scrubs a little more
   than the next one untuned, which reaches farther. Where several reach a building only the strongest counts. `kw`:
   power drawn while burning, where power is on. Charters can move the reach a ring, the cut and the fuel burnt. */
const SCRUBBERS = {
  scrub1: { tier: 1, cut: 0.3, top: 0.525, kw: 0.3 },
  scrubber: { tier: 2, cut: 0.5, top: 0.68, kw: 0.5 },
  scrub3: { tier: 3, cut: 0.65, top: 0.8, kw: 1 },
};
const SCRUB_KINDS = Object.keys(SCRUBBERS);
const isScrubber = t => own(SCRUBBERS, t);
/* The share of smog a scrubber of kind t takes off the buildings in its reach, with tuning and the charter. */
const scrubCut = (s, t) => Math.max(0, Math.min(0.9, (SCRUBBERS[t].cut + (SCRUBBERS[t].top - SCRUBBERS[t].cut) * Math.min(TUNE.max, s.tune[t] || 0) / TUNE.max) * (1 + charterSum(s, 'scrub'))));
// Seconds one fuel lasts in a burner: a charter's fuel clause makes every scrubber's last longer or shorter.
const burnTime = (s, t) => BURNERS[t].every * (isScrubber(t) ? Math.max(0.2, 1 + charterSum(s, 'fuel')) : 1);
const burning = c => !!c && own(BURNERS, c.t) && c.burn > 0;
const fuelOk = (t, it) => t === 'depot' ? own(REPAIR, it) : isBooster(t) ? own(BOOST_FUEL, it) : it === BURNERS[t].fuel;
const AIR = ROOMS.map((_, r) => emptyRoom(r).filter(c => !c).length); // each room's floor tiles, before any blasting
/* Smog the air of the rooms owned clears a second. Blasted partitions are floor too. An Air warden on staff clears
   more in their room. `R` is the rooms' whole-room perks (computeMods(s).room), or null for none. */
const roomsOf = s => computeMods(s).room;
function clearing(s, B = bonuses(s), R = roomsOf(s)) {
  let n = 0;
  for (let r = 0; r < s.rooms.length; r++) if (s.rooms[r].length) n += (AIR[r] + (s.open[r] ? s.open[r].length : 0)) * (ROOMS[r].outdoor ? SMOG.outdoor : 1) * (1 + (R && R[r] ? R[r].air : 0));
  return n * SMOG.air * (1 + B.air);
}
/* The share of every sale the levy takes, for smog made and cleared a second. */
const levyOf = (smog, clear) => Math.min(SMOG.cap, SMOG.rate * Math.max(0, smog / clear - 1));
const levy = s => mech(s, 'pollution') ? levyOf(s.smog, clearing(s)) : 0;
const smogUnder = s => mech(s, 'pollution') && s.smog <= clearing(s);
/* Smog a machine of kind t makes a second while it runs, before scrubbers and research. */
const smogOf = (t, op) => own(SMOG.green, t) ? SMOG.green[t] : SMOG.run[MACHINES[t].group] * (SMOG.op[op] || 1);
/* For each room, a map from each building (by its anchor tile) to the burners of kind t (or kinds, a list) that reach it. */
function coverOf(s, t, mods = own(RINGS, t) || (Array.isArray(t) && t.some(x => own(RINGS, x))) ? computeMods(s) : null) {
  const ok = Array.isArray(t) ? x => t.includes(x) : x => x === t;
  return s.rooms.map((cells, r) => {
    const cover = new Map();
    cells.forEach((c, i) => {
      if (!c || !ok(c.t)) return;
      for (const k of tilesOf(r, i, c).flatMap(x => reachCells(r, x, reachOf(s, c.t, mods, r, i)))) { // a big burner reaches from every tile
        const j = anchorOf(cells, k);
        if (j < 0 || j === i || !cells[j] || isFixed(cells[j])) continue;
        if (!cover.has(j)) cover.set(j, []);
        if (!cover.get(j).includes(i)) cover.get(j).push(i);
      }
    });
    return cover;
  });
}
// A scrubber's reach is a square `ring` tiles out (tier + 1), one ring more or less under a charter, never less than one.
const ringReach = ring => ring <= 1 ? 2 : ring + 2;
const reachOf = (s, t, mods = null, r = 0, i = -1) => isScrubber(t) ? ringReach(Math.max(1, SCRUBBERS[t].tier + 1 + Math.sign(charterSum(s, 'reach', 'scrubber'))))
  : own(RINGS, t) ? ringReach(ringOf(s, t, mods, r, i))
  : t === 'depot' && feature(s, 'crews') ? 4 : BURNERS[t].reach; // depots reach 12 tiles, 24 with Field crews
/* Waste depots and heat cores reach `RINGS` rings round every tile of theirs, a ring more or less for each whole point
   of the staff's reach stat on that building (a Sweeper or Stoker in reach, or a flaw), and one more or less under a
   charter; never less than one. */
const RINGS = { wastedepot: 2, sanitation: 4, heatcore: 2 };
const ringTarget = t => t === 'heatcore' ? 'heatcore' : 'wastedepot';
const ringOf = (s, t, mods, r, i) => Math.max(1, RINGS[t] + (i >= 0 ? Math.round(staffStat(mods, r, i, 'reach')) : 0) + Math.sign(charterSum(s, 'span', ringTarget(t))));
const scrubCover = s => coverOf(s, SCRUB_KINDS);
const scrubbing = c => !!c && isScrubber(c.t) && c.burn > 0;
/* The strongest burning scrubber among `by` (tile indices in room cells), or null. */
function bestScrub(s, cells, by) {
  let best = null, top = 0;
  if (by) for (const k of by) { const c = cells[k]; if (scrubbing(c)) { const x = scrubCut(s, c.t); if (x > top) { top = x; best = c; } } }
  return best && { c: best, cut: top };
}

/* ---------- boosters ---------- */
// Dispatch offices (mid-game research) and logistics hubs (late) burn waste or flux and make every purchaser in their
// reach buy faster: the 5×5 square round either. Where several reach one purchaser their boosts
// add up. Fuel goes in loads of `every` seconds: slag and scrap are a third of a load each, in any mix, and flux, made on
// purpose, two whole loads. Tuning is by kind, like scrubbers', open as soon as the kind is: each level raises the boost
// evenly from `add` to `top` at TUNE.max, and a hub's last level jumps to `peak`.
const BOOSTERS = { booster: { tier: 1, add: 0.25, top: 0.5 }, booster2: { tier: 2, add: 0.5, top: 0.75, peak: 1 } };
const BOOST_KINDS = Object.keys(BOOSTERS);
const BOOST_FUEL = { slag: 1 / 3, scrap: 1 / 3, flux: 2 }; // loads a good lasts
const isBooster = t => own(BOOSTERS, t);
/* What a burning booster of kind t adds to a purchaser's speed, with its kind's tuning. */
function boostOf(s, t) {
  const b = BOOSTERS[t], n = Math.min(TUNE.max, s.tune[t] || 0);
  return n >= TUNE.max && b.peak ? b.peak : b.add + (b.top - b.add) * n / TUNE.max;
}
/* All the burning boosters among `by` (tile indices in room cells) add, summed. */
const boostSum = (s, cells, by) => by ? by.reduce((n, k) => cells[k] && isBooster(cells[k].t) && burning(cells[k]) ? n + boostOf(s, cells[k].t) : n, 0) : 0;
/* Seconds one good lasts in a burner: a booster's by the good, the rest by burnTime. */
const fuelTime = (s, c, it) => isBooster(c.t) ? BURNERS[c.t].every * (BOOST_FUEL[it] || 0) : burnTime(s, c.t);

/* ---------- waste depots ---------- */
/* A waste depot (Sweeping, with the Foundry) takes the slag and scrap every machine in its reach makes, straight from
   the machine, before it would leave by the machine's waste side; belts can bring it waste too. It holds `hold` and
   gets rid of `rate` a second, dumped like waste sold (smog, with Pollution). With Retooling it can instead send all of
   it out of one side (the sanitation depot: one outside edge), a mixed line of waste, at belt speed. Full, it takes no
   more and the machines' waste goes out of their waste sides as before. The sanitation depot (Sanitation, with the
   Hangar) is a 2×2 that reaches four rings round it, the 10×10 square. Reach: see RINGS. */
const DUMPS = { wastedepot: { hold: 12, rate: 2 }, sanitation: { hold: 40, rate: 8 } };
const DUMP_KINDS = Object.keys(DUMPS);
const isDump = t => own(DUMPS, t);
/* Where a depot set to send its waste on sends it: { j: the tile it leaves from, d: the side }, or null to dump it. */
const dumpOut = (r, i, c) => c.oe === undefined ? null : isBig(c.t) ? { j: edgeTile(r, i, c, c.oe), d: edgeSide(c, c.oe) } : { j: i, d: c.oe };
/* With Retooling: send a depot's waste out of side `side` of tile j (any outside edge), or dump it again (side -1). */
function setDump(s, r, i, j, side) {
  i = anchorOf(s.rooms[r], i);
  const c = s.rooms[r][i];
  if (!c || !isDump(c.t)) return no('Not a waste depot');
  if (!feature(s, 'retool')) return no('Needs {research:retool}');
  if (side < 0) { delete c.oe; return { ok: true }; }
  const e = isBig(c.t) ? edgeAt(r, i, c, j, side) : int(side, 3) && j === i ? side : null;
  if (e === null) return no('Not an outside edge');
  const bad = payRetool(s, c);
  if (bad) return bad;
  c.oe = e;
  return { ok: true };
}

/* ---------- rust (prestige 5 and up: see LEVELS) ---------- */
// A good loses a point of purity for every `tiles` belt tiles it rides (splitters, sorters, lifts and bridges all count;
// a lift's exit doesn't). Each good counts its own tiles (`w`) and the points it has lost (`l`), so a route always costs the same.
// Coated belts and Sealed lines each double the tiles a point takes.
const RUST = { tiles: 2 };
const REACHES = new Set(['seller', 'bigsell', 'lab', 'biglab', 'center']); // where goods leave the floor
const rustTiles = s => RUST.tiles * (feature(s, 'coated') ? 2 : 1) * (feature(s, 'sealed') ? 2 : 1);
// Without purity every good starts at par (PAR) and only rust lowers it, through every stage of a line, so rust costs
// value directly: 2% a point at par. With purity on, saleValue prices the purity itself, so this is 1.
const rustCut = (sim, pu) => sim.rusty && !sim.pure ? worth(pu) / worth(PAR) : 1;

/* ---------- wear (prestige 4 and up: see LEVELS) ---------- */
// A machine wears while it runs, and a fully worn machine runs `loss` slower. A first-class machine goes from new to
// fully worn in `rise` seconds of work; each class up wears `step` times as fast, and Overdrive twice as fast.
// A maintenance depot burns any Shape good (REPAIR): while it burns, every machine in its reach sheds a share of its
// wear each second, `step` times more for each tier of good, so a machine at work settles where wear and repair meet
// (wearHold): 5% when the good's tier matches the machine's class, three times that for each tier short.
// Every class has a good of its tier made by a lower class, so no machine needs its own good to stay in repair.
// Wear settles within minutes, so the measured rate holds for time away.
const WEAR = { rise: 300, fix: 15, loss: 0.3, step: 3 };
const REPAIR = { plate: 1, wire: 1, lens: 2, gear: 2, beam: 3, foil: 3 }; // what each Shape good is worth to a depot
const wearClass = t => MACHINES[t].cost < 1000 ? 1 : MACHINES[t].cost < 100000 ? 2 : 3; // Garage era, then to $100K, then the rest
const wearRate = (t, op) => WEAR.step ** (wearClass(t) - 1) * (op === 'over' ? 2 : 1) / WEAR.rise; // wear a second of work
const fixRate = k => k > 0 ? WEAR.step ** (k - 1) / WEAR.fix : 0; // the share of its wear a machine sheds a second, in reach of a tier-k good burning
const wearHold = (t, k, op) => k > 0 ? Math.min(1, wearRate(t, op) / fixRate(k)) : 1; // where a machine always at work settles
/* The best tier burning among the depots `by` (tile indices in room cells) reach a tile from, or 0. */
const repairOf = (cells, by) => by ? by.reduce((m, k) => burning(cells[k]) ? Math.max(m, REPAIR[cells[k].fi] || 1) : m, 0) : 0;
const wearOf = c => c && isMachine(c.t) ? c.wr || 0 : 0;
// The share of its speed a machine keeps; `k` is the staff figure for wear on its tile (Mechanics and Crew bosses
// lessen the loss, Heavy-handed staff add to it).
const wornSpeed = (s, c, B = bonuses(s), k = 0) => 1 - WEAR.loss * Math.max(0, 1 - B.wear) * (1 - k) * wearOf(c);
function worstWear(s) { let w = 0; for (const cells of s.rooms) for (const c of cells) w = Math.max(w, wearOf(c)); return w; }

/* ---------- power (prestige 3 and up: see LEVELS) ---------- */
// Purchasers and machines draw power while they work, and scrubbers while they burn. The mains give every room a
// little, by its floor area; coal generators (while they burn, and making smog where pollution is in play) and solar
// panels add more. When the floor wants more than it has, everything that draws power runs at supply ÷ demand of
// its speed: a brownout, never a stop. Belts need no power.
const POWER = {
  buy: 0.5, run: { smelt: 2, parts: 1, combine: 1.5, assemble: 3 }, burner: 0.5, // kW drawn while working
  mains: 0.15, // kW the mains give per floor tile of every room owned
  solar: 2, // kW from a solar panel, always
  ease: 5, // seconds the readings take to settle
};
/* Power plants in three tiers, all burners. Tier 1 is there from the start of every run with power on and burns coal
   (such a run starts with one coal purchaser to feed it, see coalStart); tier 2 comes with Coal power and tier 3 with Fuel
   cells, which burn battery cells. While it burns a plant makes `kw`, and `bond` more of that for each plant or solar
   panel touching one of its sides (its bundle; a charter can make the bond stronger or weaker), and `smog` a second
   where pollution is on too: lower tiers are dirtier for the power they make. */
const PLANTS = {
  gen1: { tier: 1, kw: 3, bond: 0.05, smog: 1.2 },
  generator: { tier: 2, kw: 6.5, bond: 0.1, smog: 1.5 }, // 8 kW before bundles: 6.5 kW bundled 3 deep makes about that
  gen3: { tier: 3, kw: 40, bond: 0.15, smog: 0.8 },
};
const PLANT_KINDS = Object.keys(PLANTS);
const isPlant = t => own(PLANTS, t);
const bundles = c => !!c && (isPlant(c.t) || c.t === 'solar');
/* The plants and panels touching tile i of room r on a side. */
const bundleOf = (s, r, i) => [0, 1, 2, 3].filter(d => { const j = nb(r, i, d); return j >= 0 && bundles(s.rooms[r][j]); }).length;
const bondOf = (s, t) => PLANTS[t].bond * Math.max(0, 1 + charterSum(s, 'bond'));
/* kW a burning plant of kind t makes with n neighbours, before research and staff. */
const plantKw = (s, t, n) => PLANTS[t].kw * (1 + n * bondOf(s, t));
function mains(s, R = roomsOf(s)) { // a Grid boss on staff raises their room's
  let n = 0;
  for (let r = 0; r < s.rooms.length; r++) if (s.rooms[r].length) n += (AIR[r] + (s.open[r] ? s.open[r].length : 0)) * (1 + (R && R[r] ? R[r].mains : 0));
  return n * POWER.mains * (1 + (s.mile.redline ? REDLINE.mains : 0)); // Red Lining's bonus, read here rather than through bonuses(), which is slow for every tick
}
/* What a building draws (kW) while it works, before research. */
const drawOf = t => isMachine(t) ? MACHINES[t].kw || POWER.run[MACHINES[t].group] : t === 'buyer' ? POWER.buy : isScrubber(t) ? SCRUBBERS[t].kw : own(BURNERS, t) && !isPlant(t) ? POWER.burner : 0;
const supplied = (s, R) => (mains(s, R) + s.pw.gen) * (1 + charterSum(s, 'gen')); // a charter's power budget
/* The share of full speed everything that draws power runs at: 1 unless demand passes supply. */
const voltage = (s, R) => mech(s, 'power') && s.pw.use > 0 ? Math.min(1, supplied(s, R) / s.pw.use) : 1;
const powerOK = s => mech(s, 'power') && voltage(s) >= 1;
/* Trips, on top of the brownout: every `every` seconds the grid is overloaded, a working purchaser or machine trips
   with a chance equal to the overload (demand ÷ supply − 1, at most 1), picked at random weighted by what it draws.
   A tripped one stops and draws nothing for `time` seconds, then restarts by itself; Reboot restarts it now. Each
   trip sheds load, so the grid settles where it fits. */
const TRIP = { every: 10, time: 180 };
const overload = v => v < 1 ? Math.min(1, 1 / Math.max(v, 1e-9) - 1) : 0; // from the voltage
const tripped = c => !!c && c.trip > 0;
function tripOne(s) {
  const pick = []; let sum = 0;
  s.rooms.forEach((cells, r) => cells.forEach((c, i) => {
    if (!c || tripped(c)) return;
    const kw = c.t === 'buyer' ? (c.out.length < 2 ? POWER.buy : 0) : isMachine(c.t) && c.p !== null ? drawOf(c.t) : 0;
    if (kw > 0) { sum += kw; pick.push([sum, c]); }
  }));
  if (!sum) return null;
  const x = random(s) * sum, c = pick.find(([n]) => x < n)[1];
  c.trip = TRIP.time; bump(s.tripped, c.t); s.red = 0;
  return c;
}
/* Restart a tripped purchaser or machine by hand: free, whenever (paused too). */
function reboot(s, r, i) {
  const cells = s.rooms[r];
  i = cells[i] ? anchorOf(cells, i) : i;
  const c = cells[i];
  if (!tripped(c)) return no('Not tripped');
  delete c.trip;
  return { ok: true };
}
/* The tripped purchasers and machines in a room, by anchor tile. */
function tripsIn(s, r) {
  const out = [];
  s.rooms[r].forEach((c, i) => { if (tripped(c)) out.push(i); });
  return out;
}

/* ---------- vents (a pressure: see LEVELS) ---------- */
// Every room has a few steam vents: fixed tiles, like pillars, put at random when the room comes (from the run's own
// random numbers, so an undo or a reload never moves them), one for every `per` floor tiles and at least `min`, two
// tiles or more from the room's edge and never touching each other. Pipes (a building, a tile each) join vents side to
// side into networks. A machine with a tile beside a network's pipe or vent draws from it what it would
// draw in kW of power (drawOf), working or not. Each vent gives `steam`; it flows out as pressure, fading `leak` a pipe
// tile, and machines take it as it passes (steamOf); a machine short of it runs at the share it gets, never below
// `crawl`, and one on no network crawls.
// steam 20 from `node tools/pacing.js --every`: income x0.78 on day 20 alone at prestige 1, the hardest pressure (3 stars);
// kept at 20 for the flow model (Vents alone: the Hangar at 0.84 of a first run's time, as before).
// Condensers pay `cond` of what the factory earns for each unit of steam its machines draw (condenseValue); Full head
// of steam wants a room's `full` or more machines all at full speed for `hold` seconds.
const VENT = { per: 45, min: 2, steam: 20, leak: 0.05, crawl: 0.1, cond: 0.3, full: 12, hold: 300 };
const isVent = c => !!c && c.t === 'vent';
const ventsFor = r => Math.max(VENT.min, Math.round(AIR[r] / VENT.per));
/* Put room r's vents where they fall, on free floor only, in a run with vents on, up to its number. Returns how many. */
function placeVents(s, r) {
  const cells = s.rooms[r], W = ROOMS[r].w, H = ROOMS[r].h;
  if (!mech(s, 'vents') || !cells || !cells.length) return 0; // [] holds the place of a room not owned
  const ok = i => {
    const x = i % W, y = (i / W) | 0;
    if (cells[i] || x < 2 || y < 2 || x > W - 3 || y > H - 3) return false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const c = cells[(y + dy) * W + x + dx];
      if (isVent(c) || (!dx !== !dy && isFixed(c))) return false; // a pipe can reach each side
    }
    return true;
  };
  let n = 0;
  for (let k = ventsFor(r) - cells.filter(isVent).length; k > 0; k--, n++) {
    const spots = cells.map((_, i) => i).filter(ok);
    if (!spots.length) break;
    cells[spots[Math.floor(random(s) * spots.length)]] = { t: 'vent' };
  }
  return n;
}
const placeAllVents = s => { for (let r = 0; r < s.rooms.length; r++) placeVents(s, r); };
/* A fresh run with vents: the Garage's vents are always the same, to start easy (its `ventsFor` is 2, so none fall at
   random there). The first is under the starter line's smelter, with two pipes laid free along the row, so the first
   line and a pressure's demo line below it run and show how pipes join; the second is two tiles east, under the
   seller, where one more pipe joins the two into a header. (5, 2) is free whatever pressures are on: the demo lines
   fill most of the rest. The other rooms' vents fall where they fall (placeAllVents). */
const STARTER_VENT = { vents: [[3, 2], [5, 2]], pipes: [[1, 2], [2, 2]] };
function ventStart(s) {
  const W = ROOMS[0].w, cells = s.rooms[0], at = ([x, y]) => y * W + x, all = [...STARTER_VENT.vents, ...STARTER_VENT.pipes];
  if (!mech(s, 'vents') || cells.some(isVent) || all.some(p => cells[at(p)])) return false;
  for (const v of STARTER_VENT.vents) cells[at(v)] = { t: 'vent' };
  for (const p of STARTER_VENT.pipes) cells[at(p)] = newCell('pipe', 0, { paid: 0 });
  return true;
}
/* The average speed of machines on a line that gives S and is asked D: the first served in full, the rest at the crawl
   (the pacing model's view of a starving line; the floor works it out machine by machine in steamOf). */
const steamSpeed = (S, D) => D <= S ? 1 : S / D + VENT.crawl * (1 - S / D);
const steamDraw = t => isMachine(t) ? drawOf(t) : 0; // machines only: purchasers need no steam
/* Room r's steam, as pressure flowing out from the vents.
   - A network is vents and pipes joined side to side. Its vents, and the pipes on the shortest paths between them, are
     its header: one pool of every vent's steam, less what the header's pipes fade.
   - From the header, steam flows out along the shortest path; where a line forks (the header included), what is left
     splits evenly among the branches going on. Each pipe tile fades `leak` as steam enters it.
   - A machine takes from every pipe or vent tile it touches, in proportion to the pressure each would carry with nothing
     drawn, so a line carrying 8 and one carrying 4 give it two parts to one. What a tile carries goes to the machines on
     it first (pro rata when it falls short), then to any condenser there, which takes all the rest: nothing goes on.
   - A machine runs at the share of its draw it gets, never below the crawl; one touching nothing crawls.
   Returns { net: network of each tile (-1 none), nets: [{ vents, pipes, header, leak, S, D, got, f, users, conds }]
   (D: what machines ask of it, their parts only; got: what it gives them; f: got / D; users: machines drawing on it),
   p: pressure at each pipe or vent tile, kids: tile -> tiles it feeds, on: machine -> its main network (-1 none),
   speed: machine -> share of full speed, want: machine -> steam it draws, got: machine -> steam it gets, cond: condenser -> network (-1 none), took: condenser -> steam it takes }. */
function steamOf(s, r, B = bonuses(s), mods = null) {
  const cells = s.rooms[r], N = cells.length, net = new Array(N).fill(-1), nets = [], on = new Map(), cond = new Map(), took = new Map(), speed = new Map();
  const p = new Array(N).fill(0), kids = new Map();
  // Vents give more or less with research, milestones and the charter; pipes fade less with research and the charter,
  // more beside a Leaky staffer; a Pipefitter's machines draw less.
  const give = VENT.steam * Math.max(0.1, 1 + B.steam + charterSum(s, 'steam')), leak = VENT.leak * Math.max(0, 1 - B.leak) * Math.max(0, 1 - charterSum(s, 'leak'));
  const fade = j => cells[j].t === 'pipe' ? leak * (1 - staffStat(mods, r, j, 'leak')) : 0;
  const joins = c => !!c && (c.t === 'vent' || c.t === 'pipe');
  const around = j => { const out = []; for (let d = 0; d < 4; d++) { const m = nb(r, j, d); if (m >= 0 && joins(cells[m])) out.push(m); } return out; };
  const bfs = from => { const dist = new Map(from.map(j => [j, 0])), order = [...from]; for (let q = 0; q < order.length; q++) for (const m of around(order[q])) if (!dist.has(m)) { dist.set(m, dist.get(order[q]) + 1); order.push(m); } return { dist, order }; };
  const head = new Array(N).fill(false), parent = new Array(N).fill(-1), seen = new Array(N).fill(false), A = new Array(N).fill(0); // A: what a tile carries with nothing drawn
  for (let i = 0; i < N; i++) if (joins(cells[i]) && net[i] < 0) {
    const k = nets.length, tiles = bfs([i]).order, vents = tiles.filter(j => cells[j].t === 'vent');
    const n = { vents: vents.length, pipes: tiles.length - vents.length, header: 0, leak: 0, S: 0, D: 0, got: 0, f: 1, users: 0, conds: 0, tiles, branches: [] };
    nets.push(n); for (const j of tiles) net[j] = k;
    // The header: the vents, and every tile on a shortest path between two of them.
    const from = vents.map(v => bfs([v]).dist);
    for (const v of vents) head[v] = true;
    for (let a = 0; a < vents.length; a++) for (let b = a + 1; b < vents.length; b++) {
      const ab = from[a].get(vents[b]);
      for (const j of tiles) if (from[a].get(j) + from[b].get(j) === ab) head[j] = true;
    }
    for (const j of tiles) if (head[j]) { n.header++; n.leak += fade(j); }
    n.S = Math.max(0, n.vents * give - n.leak);
    // Shortest paths out from the header: each other tile is fed by its neighbour nearer the header.
    const hs = tiles.filter(j => head[j]);
    for (const j of hs) seen[j] = true;
    for (let q = 0; q < hs.length; q++) for (const m of around(hs[q])) if (!seen[m]) { seen[m] = true; parent[m] = hs[q]; hs.push(m); }
    for (const j of tiles) if (!head[j] && parent[j] >= 0) { if (head[parent[j]]) n.branches.push(j); (kids.get(parent[j]) || kids.set(parent[j], []).get(parent[j])).push(j); }
    // With nothing drawn: the header carries S; each branch an even share, faded tile by tile and split at every fork.
    const pass = (j, x) => { A[j] = Math.max(0, x - fade(j)); const ks = kids.get(j) || []; for (const m of ks) pass(m, A[j] / ks.length); };
    for (const j of tiles) if (head[j]) A[j] = n.S;
    for (const j of n.branches) pass(j, n.S / n.branches.length);
  }
  // What each machine asks of each tile it touches, in proportion to what those tiles carry with nothing drawn.
  const ask = new Map(), want = new Map(), condAt = new Map(); // ask: tile -> [[machine, steam]]
  const touching = (i, c) => { const out = new Set(); for (const t of tilesOf(r, i, c)) for (let d = 0; d < 4; d++) { const m = nb(r, t, d); if (m >= 0 && net[m] >= 0) out.add(m); } return [...out]; };
  for (let i = 0; i < N; i++) {
    const c = cells[i];
    if (!c) continue;
    if (c.t === 'condenser') { const ts = touching(i, c); cond.set(i, ts.length ? net[ts[0]] : -1); took.set(i, 0); for (const t of ts) (condAt.get(t) || condAt.set(t, []).get(t)).push(i); if (ts.length) nets[net[ts[0]]].conds++; continue; }
    const w = steamDraw(c.t) * Math.max(0, 1 - staffStat(mods, r, i, 'steam'));
    if (!steamDraw(c.t)) continue;
    want.set(i, w);
    const ts = touching(i, c), sum = ts.reduce((x, t) => x + A[t], 0);
    if (!ts.length) { on.set(i, -1); continue; }
    let main = -1, most = -1; const by = new Map(); // network -> its part
    for (const t of ts) {
      const part = w * (sum > 0 ? A[t] / sum : 1 / ts.length);
      (ask.get(t) || ask.set(t, []).get(t)).push([i, part]);
      by.set(net[t], (by.get(net[t]) || 0) + part);
    }
    for (const [k, part] of by) { nets[k].users++; nets[k].D += part; if (part > most) { most = part; main = k; } }
    on.set(i, main);
  }
  // The flow, with what is drawn: a tile serves its machines, then its condensers take the rest, then it goes on.
  const gotBy = new Map();
  const serve = (tiles, x) => { // tiles that share one supply x; returns what is left after machines and condensers
    let asked = 0; for (const t of tiles) for (const [, a] of ask.get(t) || []) asked += a;
    const share = asked > 0 ? Math.min(1, x / asked) : 0;
    for (const t of tiles) for (const [i, a] of ask.get(t) || []) { gotBy.set(i, (gotBy.get(i) || 0) + a * share); nets[net[t]].got += a * share; }
    let left = Math.max(0, x - asked);
    const cs = [...new Set(tiles.flatMap(t => condAt.get(t) || []))];
    if (cs.length && left > 0) { for (const i of cs) took.set(i, took.get(i) + left / cs.length); left = 0; }
    return left;
  };
  const flow = (j, x) => { p[j] = Math.max(0, x - fade(j)); const left = serve([j], p[j]), ks = kids.get(j) || []; for (const m of ks) flow(m, left / ks.length); };
  for (const n of nets) {
    const hs = n.tiles.filter(j => head[j]);
    for (const j of hs) p[j] = n.S;
    const left = serve(hs, n.S);
    for (const j of n.branches) flow(j, left / n.branches.length);
  }
  for (const [i, w] of want) {
    const g = gotBy.get(i) || 0, k = on.get(i);
    speed.set(i, k < 0 ? VENT.crawl : Math.max(VENT.crawl, w > 0 ? Math.min(1, g / w) : 1));
  }
  for (const n of nets) { n.f = n.D > 0 ? Math.min(1, n.got / n.D) : 1; delete n.tiles; }
  return { net, nets, p, kids, on, speed, want, got: gotBy, cond, took, head };
}
/* The speed steam lets the machine at tile i run at, from steamOf's answer `st`. */
const steamAt = (st, i) => st.speed.has(i) ? st.speed.get(i) : 1;
/* What a condenser pays for each unit of steam it takes: `cond` of what the factory earns for each unit its machines
   draw (or its vents give, if more), so steam does more good in a machine than in a condenser. */
const condenseValue = (rate, drawn, given) => rate > 0 ? VENT.cond * rate / Math.max(1, drawn, given) : 0;
/* The steam room r's condensers take a second, all told. */
const condensed = st => [...st.took.values()].reduce((a, b) => a + b, 0);
/* Does every machine on room r's steam run at full speed? */
const steamFull = st => [...st.speed.values()].every(f => f >= 1);

/* ---------- charters (a pressure: see LEVELS) ---------- */
/* With Charters on, the factory works to a charter: boons and at least one demerit, drawn at random and sized to the
   rooms owned. A run starts held: the floor waits, like a pause, until the first pick. A charter runs its term (3
   hours; 2 to 6 with research, chosen for the next pick); then it lapses: three new ones are offered and the old one
   holds for `grace` more. Past that comes the penalty: the old charter stops counting, and until a pick the floor runs
   at `penalty` of its speed and goods sell and teach for `penalty` of their worth. Time away counts, like the hiring
   wait. Picking is in the Journal; `rolls` rerolls of the whole offer, more with research.
   s.charter = { now: clauses in force (null until the first pick), left: seconds until the penalty, term: the length
   of the charter in force, len: hours the next one runs, offer: three clause lists or null, rolls: rerolls used on
   this offer }.
   A clause is { k, t, m }: a stat, what it reaches, and a signed size (+ is good for the player). */
const CHARTER = { term: 3 * 3600, grace: 3 * 3600, penalty: 0.5, lens: [2, 6], rolls: 1, base: 0.1, grow: 0.025, top: 0.25, most: 10, cap: 0.6, dear: 1 };
// A clause's size is base × a roll from its scope's range: the narrower what it reaches, the stronger it is.
const SPEC = { all: [0.7, 1.3], group: [1, 2], one: [2, 3.5], staff: [5, 10] };
// The group whose machines make each good, for clauses on "goods from smelting" and so on.
const MADE = {};
for (const t in MACHINES) { const out = MACHINES[t].out; if (out && !MADE[out] && !own(BUY_COST, out)) MADE[out] = MACHINES[t].group; } // ore from a digester is still bought ore
const groupsOpen = s => GROUPS.map(g => g[0]).filter(g => Object.keys(MACHINES).some(t => MACHINES[t].group === g && unlocked(s, t)));
const goodsOpen = s => Object.keys(MADE).filter(it => seen(s, it));
const madeOpen = s => [...new Set(goodsOpen(s).map(it => MADE[it]))];
const roomsOpen = s => roomCount(s) > 1 ? s.rooms.slice(0, PLOT0).flatMap((cells, r) => cells.length ? ['room:' + r] : []) : []; // one room is the whole factory; charters never name a plot
const labsOpen = s => feature(s, 'labs');
const jobKey = a => a.perks.length ? a.perks[0].k + ':' + a.perks[0].t : null; // a staffer is named for their first perk
const staffSlices = s => {
  if (!s.staff.length) return [];
  const jobs = s.staff.filter(a => a.perks.length && !dormant(s, a.perks[0])).map(a => 'job:' + jobKey(a));
  return [...new Set(jobs), 'name:al', 'name:mz', ...new Set(s.staff.map(a => 'rar:' + a.rar))];
};
/* What a clause can be: stat, scope (SPEC), the targets open in this run, and `bad`: only ever a demerit. Building
   prices never fall, so building under one charter and selling back under another can't make money. */
const CLAUSES = [
  ['speed', 'all', () => ['any']],
  ['speed', 'group', s => ['buyer', ...groupsOpen(s)]],
  ['speed', 'one', s => [...oreList(s).map(o => 'ore:' + o), ...Object.keys(MACHINES).filter(t => MACHINES[t].out && unlocked(s, t))]],
  ['speed', 'group', roomsOpen],
  ['value', 'all', () => ['seller']],
  ['value', 'group', s => [...roomsOpen(s), ...madeOpen(s).map(g => 'made:' + g)]],
  ['value', 'one', s => goodsOpen(s).map(it => 'good:' + it)],
  ['rp', 'all', s => labsOpen(s) ? ['lab'] : []],
  ['rp', 'group', s => labsOpen(s) ? [...roomsOpen(s), ...madeOpen(s).map(g => 'made:' + g)] : []],
  ['rp', 'one', s => labsOpen(s) ? goodsOpen(s).map(it => 'good:' + it) : []],
  ['belt', 'all', () => ['belt']],
  ['cost', 'all', () => ['build'], true],
  ['cost', 'all', s => roomCount(s) < BUYABLE ? ['room'] : []],
  ['cost', 'all', s => labsOpen(s) ? ['research'] : []],
  ['wage', 'all', s => s.staff.length ? ['staff'] : []],
  ['wait', 'all', s => feature(s, 'staff') ? ['hire'] : []],
  ['staff', 'staff', staffSlices],
  ['purity', 'all', s => mech(s, 'purity') ? ['buyer'] : []],
  ['smog', 'all', s => mech(s, 'pollution') ? ['all'] : []],
  ['air', 'all', s => mech(s, 'pollution') ? ['air'] : []],
  ['scrub', 'all', s => mech(s, 'pollution') ? ['scrubber'] : []], // how much smog scrubbers take
  ['reach', 'all', s => mech(s, 'pollution') ? ['scrubber'] : []], // a ring more or less, whatever the size
  ['fuel', 'all', s => mech(s, 'pollution') ? ['scrubber'] : []], // how long their fuel lasts
  ['power', 'all', s => mech(s, 'power') ? ['all'] : []],
  ['gen', 'all', s => mech(s, 'power') ? ['gen'] : []],
  ['bond', 'all', s => mech(s, 'power') ? ['plant'] : []], // how much a bundle of plants adds
  ['wear', 'all', s => mech(s, 'wear') ? ['machine'] : []],
  ['rust', 'all', s => mech(s, 'rust') ? ['belt'] : []],
  ['steam', 'all', s => mech(s, 'vents') ? ['vent'] : []], // how much every vent gives
  ['leak', 'all', s => mech(s, 'vents') ? ['pipe'] : []], // how much pipes leak
  ['span', 'all', s => unlocked(s, 'wastedepot') ? ['wastedepot'] : []], // waste depots reach a ring more or less
  ['span', 'all', s => unlocked(s, 'heatcore') ? ['heatcore'] : []], // and heat cores
  ['heat', 'all', s => unlocked(s, 'heatcore') ? ['heatcore'] : []], // how much heat cores speed machines
];
const PRICEY = new Set(['cost', 'wage', 'wait']); // a boon here makes something cheaper or shorter, by at most `cap`
const round2 = x => Math.max(0.01, Math.round(x * 100) / 100);
/* A new charter for this factory as it stands: 2 clauses a room owned, up to `most`; about half boons and at least
   one demerit. Sizes grow with the rooms, and rolls lean to the top of their range by the Hangar; demerits weigh
   `lean` times the boons, 2 in the Garage falling to 1 at the Hangar. */
function charterShape(rooms) { // n clauses, base size, progress p (0 in the Garage, 1 at the Hangar), lean; the pacing model reads it too
  rooms = Math.min(rooms, BUYABLE);
  const p = Math.min(1, (rooms - 1) / (PRESTIGE.gate - 1));
  return { n: Math.min(CHARTER.most, 2 * rooms), base: Math.min(CHARTER.top, CHARTER.base + CHARTER.grow * (rooms - 1)), p, lean: 2 - p };
}
function rollCharter(s, rng = () => random(s)) {
  const { n, base, p, lean } = charterShape(roomCount(s));
  const boons = Math.max(1, Math.min(n - 1, Math.round(n / 2) + (n > 2 ? Math.floor(rng() * 3) - 1 : 0))), bad = n - boons;
  const used = new Set(), out = [];
  for (let j = 0; j < n; j++) {
    const good = j < boons;
    const kinds = CLAUSES.map(([k, scope, list, worse]) => ({ k, scope, ts: good && worse ? [] : list(s).filter(t => !used.has(k + '|' + t)) })).filter(x => x.ts.length);
    if (!kinds.length) break;
    const x = kinds[Math.floor(rng() * kinds.length)], t = x.ts[Math.floor(rng() * x.ts.length)], [lo, hi] = SPEC[x.scope];
    used.add(x.k + '|' + t);
    const size = base * (lo + (hi - lo) * Math.pow(rng(), 1 - p / 2));
    const m = good ? (PRICEY.has(x.k) ? Math.min(CHARTER.cap, size) : size) : -Math.min(PRICEY.has(x.k) ? CHARTER.dear : CHARTER.cap, size * lean * boons / bad);
    out.push({ k: x.k, t, m: Math.sign(m) * round2(Math.abs(m)) });
  }
  return out;
}
const charterOn = s => mech(s, 'charters');
/* The run's charter, made on first sight (a fresh start, an old save, the dev level switch); opens the next offer
   once the term is up. Null without Charters on. */
function charterOf(s) {
  if (!charterOn(s)) return null;
  if (!s.charter) s.charter = { now: null, left: 0, term: CHARTER.term, len: CHARTER.term / 3600, offer: null, rolls: 0 };
  const c = s.charter;
  if (c.left <= CHARTER.grace && !c.offer) { c.offer = [0, 1, 2].map(() => rollCharter(s)); c.rolls = 0; }
  return c;
}
const NONE = [];
// Nothing picked yet this run: the floor waits.
const held = s => charterOn(s) && !(s.charter && s.charter.now);
// Where the clock stands: 'held', 'term' (in force), 'lapsed' (an offer open, the old charter holds) or 'penalty'; null without Charters.
const charterPhase = s => !charterOn(s) ? null : held(s) ? 'held' : s.charter.left <= 0 ? 'penalty' : s.charter.left <= CHARTER.grace ? 'lapsed' : 'term';
// Checked every tick and every sale, so the cheap test comes first.
const penalized = s => !!s.charter && s.charter.left <= 0 && !!s.charter.now && charterOn(s);
const charterNow = s => s.charter && s.charter.left > 0 && s.charter.now && charterOn(s) ? s.charter.now : NONE;
const charterSum = (s, k, t) => { let n = 0; for (const c of charterNow(s)) if (c.k === k && (t === undefined || c.t === t)) n += c.m; return n; };
const rerollsOf = s => CHARTER.rolls + (feature(s, 'charter2') ? 1 : 0) + (feature(s, 'charter3') ? 1 : 0);
function pickCharter(s, k) {
  const c = charterOf(s);
  if (!c || !c.offer) return no('Nothing on offer yet');
  if (!int(k, c.offer.length - 1)) return no('No such {charter}');
  const term = c.len * 3600;
  Object.assign(c, { now: c.offer[k], offer: null, term, left: term + CHARTER.grace, rolls: 0 });
  return { ok: true };
}
// With research, how many hours the next charter runs.
function setCharterLen(s, h) {
  const c = charterOf(s), [lo, hi] = CHARTER.lens;
  if (!c || !feature(s, 'charterlen')) return no('Not yet');
  if (!Number.isInteger(h) || h < lo || h > hi) return no(`From ${lo} to ${hi} hours`);
  c.len = h;
  return { ok: true };
}
function rerollCharter(s) {
  const c = charterOf(s);
  if (!c || !c.offer) return no('Nothing on offer yet');
  if (c.rolls >= rerollsOf(s)) return no('No rerolls left');
  c.offer = [0, 1, 2].map(() => rollCharter(s)); c.rolls++;
  return { ok: true };
}
/* The charter's clock runs `dt` seconds: played, or away. It waits for the first pick. */
function charterPass(s, dt) {
  const c = charterOf(s);
  if (c && c.now) { c.left = Math.max(0, c.left - dt); charterOf(s); }
}
/* Of `seconds` away from now: how many run as the floor runs now, and how many under a penalty that starts partway
   (the charter gone, half speed, half worth: measured on a copy). Held, none run. A projection measured under the
   penalty already shows it. */
function charterAway(s, seconds) {
  const ph = charterPhase(s);
  if (ph === 'held') return [0, 0];
  if (!ph || ph === 'penalty') return [seconds, 0];
  const now = Math.min(seconds, s.charter.left);
  return [now, seconds - now];
}
// The floor as it runs once the penalty starts, to measure time away past it.
const penaltyCopy = s => ({ ...s, charter: { ...s.charter, left: 0 } });
/* Clauses on buildings: does clause `cl` reach the building `c` in room r? */
const TILE_STATS = new Set(['speed', 'value', 'rp', 'purity', 'smog', 'power', 'wear', 'rust']);
const onTile = cl => TILE_STATS.has(cl.k) && !/^(good|made):/.test(cl.t);
function clauseHits(cl, r, c) {
  const [a, b] = cl.t.split(':');
  if (a === 'room') return +b === r && (cl.k === 'value' ? family(c.t) === 'seller' : cl.k === 'rp' ? family(c.t) === 'lab' : isMaker(c.t));
  if (a === 'ore') return c.t === 'buyer' && c.ore === b;
  if (MACHINE_IDS.has(a)) return c.t === a;
  return hits(a, c.t);
}
// A good's worth to sellers (k 'value') or labs ('rp') under the charter's clauses on goods.
const goodCh = (ch, it, k) => { let n = 1; for (const c of ch) if (c.k === k && (c.t === 'good:' + it || c.t === 'made:' + MADE[it])) n += c.m; return Math.max(0.1, n); };
const charterWorth = (s, it, k) => s.charter ? goodCh(charterNow(s), it, k) * (penalized(s) ? CHARTER.penalty : 1) : 1;
/* A clause in words, in the skin in use: "Smelters: 20% faster". */
function clauseText(c) {
  const up = c.m > 0, x = Math.round(Math.abs(c.m) * 100) + '%', [a, b] = c.t.split(':'), more = up ? 'more' : 'less';
  const noun = g => GROUPS.find(G => G[0] === g)[2], room = () => 'the ' + ROOMS[+b].n;
  const who = () => a === 'any' ? '{Purchaser/s} and {machine/s}' : a === 'buyer' ? '{Purchaser/s}' : a === 'ore' ? ITEMS[b].n + ' {purchaser/s}'
    : MACHINE_IDS.has(a) ? `{Machine:${a}/s}` : a === 'room' ? 'Everything in ' + room() : `{Machine/s} for ${noun(a)}`;
  let out;
  switch (c.k) {
    case 'speed': out = `${who()}: ${x} ${up ? 'faster' : 'slower'}`; break;
    case 'value': out = a === 'seller' ? `{Build:seller/s} pay ${x} ${more}` : a === 'room' ? `{Build:seller/s} in ${room()} pay ${x} ${more}`
      : `${a === 'good' ? `{Item:${b}/s}` : `Goods from ${noun(b)}`}: ${x} ${more} when sold`; break;
    case 'rp': out = a === 'lab' ? `{Build:lab/s} earn ${x} ${more} {rp}` : a === 'room' ? `{Build:lab/s} in ${room()} earn ${x} ${more} {rp}`
      : `${a === 'good' ? `{Item:${b}/s}` : `Goods from ${noun(b)}`}: ${x} ${more} when studied`; break;
    case 'belt': out = `{Belt/s}: ${x} ${up ? 'faster' : 'slower'}`; break;
    case 'cost': out = `${a === 'build' ? 'Everything you build' : a === 'room' ? 'The next {room}' : '{Research}'}: ${x} ${up ? 'cheaper' : 'dearer'}`; break;
    case 'wage': out = `Wages: ${x} ${up ? 'lower' : 'higher'}`; break;
    case 'wait': out = `Waiting for applicants: ${x} ${up ? 'shorter' : 'longer'}`; break;
    case 'staff': out = `${a === 'job' ? Words.plural('perk', c.t.slice(4)) : a === 'rar' ? RARITY[+b].n + ' {staff}' : `{Staff} named ${b === 'al' ? 'A to L' : 'M to Z'}`}: ${x} ${more} effective`; break;
    case 'purity': out = `{Purity} from {purchaser/s}: ${up ? '+' : '−'}${Math.round(Math.abs(c.m) * PURITY_POINTS)} points`; break;
    case 'smog': out = `{Smog} made: ${x} ${up ? 'less' : 'more'}`; break;
    case 'air': out = `{Room/s} clear ${x} ${more} {smog}`; break;
    case 'scrub': out = `{Build:scrubber/s} take ${x} ${more} {smog}`; break;
    case 'reach': out = `{Build:scrubber/s} reach ${up ? 'one tile farther' : 'one tile less far'}`; break;
    case 'span': out = `${a === 'heatcore' ? '{Build:heatcore/s}' : '{Build:wastedepot/s} and {build:sanitation/sl}'} reach ${up ? 'one tile farther' : 'one tile less far'}`; break;
    case 'heat': out = `{Build:heatcore/s}: {machine/s} sped up ${x} ${up ? 'more' : 'less'}`; break;
    case 'fuel': out = `{Build:scrubber/s}: fuel lasts ${x} ${up ? 'longer' : 'less long'}`; break;
    case 'power': out = `{Power} drawn: ${x} ${up ? 'less' : 'more'}`; break;
    case 'gen': out = `{Power} budget: ${up ? '+' : '−'}${x}`; break;
    case 'bond': out = `Bundle bonus of {generator/s}: ${x} ${up ? 'stronger' : 'weaker'}`; break;
    case 'wear': out = `Speed lost to {wear}: ${x} ${up ? 'less' : 'more'}`; break;
    case 'rust': out = `{Rust}: ${x} ${up ? 'slower' : 'faster'}`; break;
    case 'steam': out = `{Steam} from {vent/s}: ${x} ${more}`; break;
    case 'leak': out = `{Build:pipe/s} leak ${x} ${up ? 'less' : 'more'}`; break;
    default: out = c.k;
  }
  return Words.tr(out);
}
/* How much stronger a member of staff's perks are under the charter: a job, half the alphabet, or a rarity. */
function staffBoost(s, a) {
  let n = 1;
  for (const c of charterNow(s)) {
    if (c.k !== 'staff') continue;
    const [kind, x] = c.t.split(':'), first = (Words.staffName(a.name) || '?')[0].toUpperCase();
    if (kind === 'job' ? c.t.slice(4) === jobKey(a) : kind === 'rar' ? +x === a.rar : (first <= 'L') === (x === 'al')) n += c.m;
  }
  return Math.max(0.4, n);
}

/* A run with pollution or power on starts with one coal purchaser, free, to feed tier-1 scrubbers and plants until coal purchasers open
   (Alloys). It lands on a random free Garage tile with nothing beside it, so it feeds nothing until the player says.
   It can be moved but not sold until then, so it can't be lost by mistake. Returns its tile, or -1. */
function coalStart(s) {
  if (!mech(s, 'pollution') && !mech(s, 'power')) return -1; // one in all, with either or both
  const cells = s.rooms[0], W = ROOMS[0].w, H = ROOMS[0].h;
  const alone = i => [0, 1, 2, 3].every(d => {
    const x = i % W + DX[d], y = (i / W | 0) + DY[d];
    return x < 0 || y < 0 || x >= W || y >= H || !cells[y * W + x] || isFixed(cells[y * W + x]);
  });
  const spots = cells.map((c, i) => i).filter(i => !cells[i] && alone(i));
  if (!spots.length) return -1;
  const i = spots[Math.floor(random(s) * spots.length)];
  cells[i] = newCell('buyer', Math.floor(random(s) * 4), { ore: 'coal', paid: 0, free: 1 });
  return i;
}
const keptFree = (s, c) => !!c && c.free === 1 && !oreList(s).includes('coal');

/* ---------- topic tutorials and demo lines ---------- */
/* Short tutorials beyond the first one (the page holds their cards): labs and staff when they first open, and each
   pressure (prestige mechanic) on the first run with it on (see demo). `s.tips[k]` is the card topic k has reached; a topic
   not started has none. */
const TOPICS = ['labs', 'staff', ...MECHS];
const TIP_DONE = 99; // a topic read to the end, or skipped
const doneTips = s => Object.fromEntries(Object.entries(s.tips).filter(([, n]) => n === TIP_DONE)); // what a new run keeps: a topic left half-read starts again when its thing next opens
const NUDGE = 600; // seconds labs or staff can stay unused before a reminder
/* Start the labs and staff topics as their features open, and return the reminders now due: 'labs' when labs have
   been open NUDGE seconds with none built, 'staff' when staff have with nobody hired. Each reminder comes once. */
function nudges(s) {
  const out = [], idle = { labs: () => !owned(s, t => t === 'lab' || t === 'biglab'), staff: () => !s.hires };
  for (const k of ['labs', 'staff']) {
    if (s.tips[k] === undefined && feature(s, k)) { s.tips[k] = 0; s.nudge[k] = s.tick; }
    if (s.nudge[k] === undefined) continue;
    if (!idle[k]()) delete s.nudge[k];
    else if ((s.tick - s.nudge[k]) * DT >= NUDGE) { delete s.nudge[k]; out.push(k); }
  }
  return out;
}
/* Show every topic whose thing is open again from its first card (Menu → Show the tutorial again). */
function replayTips(s) {
  s.tips = {};
  for (const k of TOPICS) if (MECHS.includes(k) ? mech(s, k) : feature(s, k)) s.tips[k] = 0;
}
/* A tiny line per pressure (prestige mechanic), laid free in the Garage below the starter line on the first run with
   that pressure on, for its topic to point at. Each is a blueprint whose cells may carry what they start with: a
   better contract, wear, a forced trip, gears in stock. One may hold a building not researched yet: it works, but
   building more still needs the research. Built with `paid: 0`, so removing it refunds nothing. Every line keeps its
   goods inside its own rectangle, so lines laid side by side never feed each other. */
const demoLine = (ore, mid) => [{ dx: 0, dy: 0, t: 'buyer', d: 1, ore }, { dx: 1, dy: 0, t: 'belt', d: 1 }, Object.assign({ dx: 2, dy: 0, t: 'smelter', d: 1 }, mid), { dx: 3, dy: 0, t: 'belt', d: 1 }, { dx: 4, dy: 0, t: 'seller', d: 3 }];
const demoBp = cells => ({ w: Math.max(...cells.map(e => e.dx)) + 1, h: Math.max(...cells.map(e => e.dy)) + 1, cells });
const DEMOS = {
  purity: demoBp([{ dx: 0, dy: 0, t: 'buyer', d: 1, ore: 'iron_ore', g: 1 }, ...demoLine('iron_ore').slice(1)]),
  pollution: demoBp([{ dx: 0, dy: 0, t: 'buyer', d: 1, ore: 'copper_ore' }, { dx: 1, dy: 0, t: 'crucible', d: 1, side: 1 }, { dx: 2, dy: 0, t: 'seller', d: 3 },
    { dx: 1, dy: 1, t: 'belt', d: 1 }, { dx: 2, dy: 1, t: 'crusher', d: 1 }, { dx: 3, dy: 1, t: 'seller', d: 3 }, // the crucible's slag goes down and on to the crusher
    { dx: 0, dy: 1, t: 'scrub1', d: 0, fx: BURNERS.scrub1.hold, burn: BURNERS.scrub1.every }]), // a tier-1 scrubber, stocked with coal
  power: demoBp([...demoLine('iron_ore', { trip: TRIP.time }), // its smelter starts tripped; a bundle of two tier-1 plants, stocked with coal
    ...[5, 6].map(dx => ({ dx, dy: 0, t: 'gen1', d: 0, fx: BURNERS.gen1.hold, burn: BURNERS.gen1.every }))]),
  wear: demoBp([...demoLine('iron_ore', { wr: 0.6 }), { dx: 2, dy: 1, t: 'depot', d: 0, fx: BURNERS.depot.hold, fq: Array(BURNERS.depot.hold).fill('plate'), fi: 'plate', burn: BURNERS.depot.every }]),
  rust: demoBp([{ dx: 0, dy: 0, t: 'buyer', d: 1, ore: 'iron_ore' }, { dx: 1, dy: 0, t: 'smelter', d: 1 }, // a U of six belt tiles
    ...[[2, 0, 1], [3, 0, 1], [4, 0, 2], [4, 1, 3], [3, 1, 3], [2, 1, 3]].map(([dx, dy, d]) => ({ dx, dy, t: 'belt', d })), { dx: 1, dy: 1, t: 'seller', d: 1 }]),
};
const DEMO_X = 1, DEMO_Y = 3; // the first demo's corner in the Garage; more stack below it
/* Lay the demo of every pressure on in this run that no run has had before, and start its topic. Returns where each
   went: { id: [x, y] }. Lines stack down the Garage, a row apart when there is room; one that no longer fits waits
   for a later run with that pressure on. */
function demo(s) {
  const L = s.legacy, W = ROOMS[0].w;
  // A pressure with nothing to show on the floor (Charters: its place is the Journal) starts its topic straight away.
  for (const m of MECHS) if (mech(s, m) && !L.demos[m] && !DEMOS[m]) { L.demos = Object.assign({}, L.demos, { [m]: 1 }); s.tips[m] = 0; }
  const fresh = MECHS.filter(m => mech(s, m) && !L.demos[m]), H = ROOMS[0].h, cells = s.rooms[0], out = {};
  const room = H - DEMO_Y, need = fresh.reduce((n, m) => n + DEMOS[m].h, 0), gap = need + fresh.length - 1 <= room ? 1 : 0;
  let y = DEMO_Y;
  for (const m of fresh) {
    const b = DEMOS[m];
    if (y + b.h > H) break;
    for (const e of b.cells) {
      const { dx, dy, t, d, ...extra } = e, i = (y + dy) * W + DEMO_X + dx;
      cells[i] = newCell(t, d, Object.assign(JSON.parse(JSON.stringify(extra)), { paid: 0 })); // a copy: the demo's own arrays stay as they are
    }
    L.demos = Object.assign({}, L.demos, { [m]: 1 });
    s.tips[m] = 0; out[m] = [DEMO_X, y];
    y += b.h + gap;
  }
  s.demoAt = out;
  return out;
}
/* ---------- simulation ---------- */
const clock = s => (1 + 0.05 * (s.rep.tick || 0)) * speedOf(level(s)) * (penalized(s) ? CHARTER.penalty : 1); // Overclock and prestige: the whole floor runs faster; a charter's penalty, slower
const BELT = 0.8; // a belt's speed with no bonuses, in tiles a second
const beltSpeed = (s, r) => BELT * (1 + 0.25 * s.rep.belt) * (1 + charterSum(s, 'belt')) * clock(s) * (1 + setSpeed(s, r)); // tiles per second; in room r, with its full set of plots
/* Goods a belt tile holds: three, and Deeper belts add one each, and so does a room's full set of plots (in room r). They
   sit closer, so a belt carries more a second and a jam holds more goods before it backs up. */
const slotsOf = (s, r) => SLOTS + (s.rep.depth || 0) + (setOn(s, r) ? 1 : 0);
const gapOf = (s, r) => 1 / slotsOf(s, r);
const beltRate = (s, r) => beltSpeed(s, r) * slotsOf(s, r); // the most goods per second one belt can carry
// `m` is a tile's staff boosts and `B` the research and milestone bonuses, worked out once a tick in the simulation.
const buyRate = (s, m) => (1 + 0.1 * s.rep.buy) * clock(s) * (1 + (m ? m.speed : 0));
// `lvl` is the machine's tuning level; with none, the best level the kind has reached.
const craftRate = (s, t, m, B = bonuses(s), lvl = s.tune[t] || 0) =>
  (1 + 0.1 * s.rep.mach) * clock(s) * (1 + TUNE.step * lvl) * (1 + B.speed) * (1 + (m ? m.speed : 0)) / MACHINES[t].t;
// Raw goods (anything a purchaser sells, byproduct coal and sand too) fetch and teach RAW of their worth.
const RAW = 0.1, rawCut = it => own(BUY_COST, it) ? RAW : 1;
const saleValue = (s, it, pu, m, B = bonuses(s)) => rawCut(it) * ITEMS[it].v * (pure(s) ? worth(pu) : ITEMS[it].std) * (1 + 0.1 * s.rep.market) * (1 + B.value) * (1 + (m ? m.value : 0)) * charterWorth(s, it, 'value');
const labValue = (s, it, pu, m, B = bonuses(s)) => rawCut(it) * ITEMS[it].rp * (pure(s) ? worth(pu) : ITEMS[it].std) * (1 + 0.15 * s.rep.labs) * (1 + B.rp) * (1 + (m ? m.rp : 0)) * charterWorth(s, it, 'rp');
const bump = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
/* Seeded, so a saved factory replays the same way and tests are repeatable. */
function random(s) {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), s.rng | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/* ---- belt queues ---- */
// `n` is how many goods a tile holds (slotsOf), and so how far apart they sit.
const hasRoom = (q, n = SLOTS) => q.length < n && (!q.length || q[q.length - 1].p >= 1 / n - 1e-6);
function advance(q, step, n = SLOTS) {
  let cap = Infinity;
  const gap = 1 / n;
  for (const g of q) {
    if (g.p < cap) g.p = Math.min(g.p + step, cap);
    cap = g.p - gap;
  }
}
function settle(q, n = SLOTS) { // after a blocked step: the front waits at the edge and the rest queue behind it
  let cap = 1;
  const gap = 1 / n;
  for (const g of q) { if (g.p > cap) g.p = cap; cap = g.p - gap; }
}
function enqueue(q, g, step, n = SLOTS) {
  if (q.length) { // join behind the last one; if the queue is packed, sit exactly one space back
    const x = Math.max(0, q[q.length - 1].p - 1 / n);
    g.p = x < step ? x : Math.min(g.p, x);
  }
  q.push(g);
}

/* Why a purchaser or machine has stopped for lack of space: 'out', 'by' (byproduct), or null. */
function blocked(c) {
  if (c.t === 'buyer') return c.out.length >= 2 ? 'out' : null;
  if (!isMachine(c.t) || c.p !== null) return null;
  if (c.by.length >= 2) return 'by';
  return c.out.length >= 2 ? 'out' : null;
}
/* `jam` is the share of the last few seconds a tile spent blocked. `clogged` switches on and off at
   different levels so the warning on the floor holds steady while a queue inches forward. */
function track(c, stuck, on, off) {
  c.jam = (c.jam || 0) + ((stuck ? 1 : 0) - (c.jam || 0)) * DT / 4;
  c.clogged = c.jam > (c.clogged ? off : on);
}
/* A belt, splitter, sorter or lift keeps a second pair the same way: `halt`, the share of the last few seconds it
   was held up by something that has stopped (see halted), and `stopped`. */
function trackHalt(c, held) {
  c.halt = (c.halt || 0) + ((held ? 1 : 0) - (c.halt || 0)) * DT / 4;
  c.stopped = c.halt > (c.stopped ? .25 : .4);
}
/* Share of recent time a purchaser or machine spent working. `w` corrects for ones that were only just built. */
const load = c => c.w === undefined ? c.u : c.w ? Math.min(1, c.u / c.w) : 0;
/* Did this machine turn a good away within the last few ticks: (`rej`) for its purity, or (`odd`) for being
   a good it doesn't use at all? */
const lately = (s, t) => t !== undefined && s.tick - t >= 0 && s.tick - t < 6;
const refusing = (s, c) => !!c && isMachine(c.t) && lately(s, c.odd);
const jammed = (s, c) => !!c && isMachine(c.t) && lately(s, c.full);
/* A jam: a machine that can't get going again by itself. A good it has no use for blocks its line (refusing), or a
   mixed machine is full of the front good and can't find its missing ingredient in the adjacent queue (jammed).
   An ordinary output back-up clears itself and isn't a jam. */
const jamAt = (s, c) => refusing(s, c) || jammed(s, c);
/* Free a jammed machine: throw away every good it holds and, if a stray good blocks it, that good at the head of the
   line feeding it. Returns how many goods went and what they would have sold for. */
function fixJam(s, r, i) {
  const cells = s.rooms[r];
  i = cells[i] ? anchorOf(cells, i) : i;
  const c = cells[i];
  if (!c || !jamAt(s, c)) return no('Not jammed');
  const gone = [];
  for (const k in c.inv) for (const pu of c.inv[k]) gone.push([k, pu]);
  if (c.pass) for (const g of c.pass) gone.push(g);
  c.inv = {}; if (c.pass) c.pass = [];
  const f = refusing(s, c) && c.oddAt !== undefined && cells[anchorOf(cells, c.oddAt)], it = c.oddIt;
  if (f) { // the stray good: whichever of the feeder's queues has it at the front
    const head = q => q.length > 0 && q[0].i === it;
    const q = f.q ? [f.q] : f.lanes ? f.lanes : [];
    const lane = q.find(head);
    if (lane) { const g = lane.shift(); gone.push([g.i, g.pu]); }
    else if (f.t === 'buyer' && f.ore === it && f.out.length) gone.push([it, f.out.shift()]);
    else if (isMachine(f.t)) {
      const rec = MACHINES[f.t];
      if ((rec.out === it || (f.outIt && f.outIt[0] === it)) && f.out.length) { gone.push([it, f.out.shift()]); if (f.outIt) f.outIt.shift(); }
      else if (rec.by === it && f.by.length) gone.push([it, f.by.shift()]);
      else if (f.pass && f.pass.length && f.pass[0][0] === it) gone.push(f.pass.shift());
    }
  }
  for (const k of ['full', 'fullIt', 'odd', 'oddIt', 'oddAt']) delete c[k];
  c.jam = 0; c.clogged = false;
  const value = gone.reduce((t, [k, pu]) => t + saleValue(s, k, pu), 0);
  return { ok: true, n: gone.length, value, gone };
}
/* The jammed machines in a room, by anchor tile. */
function jamsIn(s, r) {
  const out = [];
  s.rooms[r].forEach((c, i) => { if (c && jamAt(s, c)) out.push(i); });
  return out;
}
/* Clear every jam in a room by hand: free, whenever. */
function clearJams(s, r) {
  let n = 0, goods = 0;
  for (const i of jamsIn(s, r)) { const res = fixJam(s, r, i); if (res.ok) { n++; goods += res.n; } }
  return { ok: true, n, goods };
}

/* ---------- fixers ---------- */
/* A fixer looks for jams in its reach (a square, `reach` tiles each way) every `every` seconds. Seeing one, it goes
   out at `speed` tiles a second, works `work` seconds, throws away what blocked the machine and comes back, taking
   a `fee` of what those goods would have sold for. It handles one jam at a time. Research brings better ones:
   a handyman, then a claw on an overhead arm, then drones. Troubleshooters on staff make them quicker and reach
   further; a Butterfingers does the opposite. A rebooter (power only) is the same with another job: it restarts
   tripped purchasers and machines, for no fee, as nothing is thrown away. */
const FIXER = { fee: 0.1, tiers: [
  { reach: 4, every: 5, speed: 3, work: 1.5 },
  { reach: 6, every: 3, speed: 5, work: 1 },
  { reach: 8, every: 2, speed: 7, work: 0.8 },
] };
const fixTier = s => feature(s, 'fixer3') ? 2 : feature(s, 'fixer2') ? 1 : 0;
function fixerStat(s, mods, r, i) {
  const tier = fixTier(s), base = FIXER.tiers[tier], m = staffStat(mods, r, i, 'fix');
  return { tier, reach: Math.max(1, base.reach + Math.trunc(m * 4)), every: base.every / (1 + m), speed: base.speed * (1 + m), work: base.work / (1 + m) };
}
/* How far a building's nearest tile is from a fixer, counted as a king moves, and the straight-line distance to its middle. */
function fixReach(cells, r, i, j) {
  const w = ROOMS[r].w, x = i % w, y = (i / w) | 0, c = cells[j];
  const [fw, fh] = c && isBig(c.t) ? footSize(c.t, c.d) : [1, 1], X = j % w, Y = (j / w) | 0;
  const dx = Math.max(0, X - x, x - (X + fw - 1)), dy = Math.max(0, Y - y, y - (Y + fh - 1));
  return { steps: Math.max(dx, dy), dist: Math.hypot(X + (fw - 1) / 2 - x, Y + (fh - 1) / 2 - y) };
}
/* Why a purchaser or machine is not working, for the floor's warning badges, or null. A machine turned
   goods away for being too impure, or for being of no use to it, within the last few ticks; it is choked
   when its byproduct can't leave. */
function stall(s, c) {
  if (!c || !isMaker(c.t)) return null;
  if (tripped(c)) return 'tripped';
  if (refusing(s, c)) return 'wrong';
  if (jammed(s, c)) return 'jammed';
  if (isMachine(c.t) && lately(s, c.rej)) return 'impure';
  if (c.clogged) return c.why === 'by' ? 'choked' : 'blocked';
  return c.starved ? 'starved' : null;
}
/* Average load of the purchasers and machines in a room, or null if none has run yet. */
function efficiency(cells) {
  let total = 0, n = 0;
  for (const c of cells) if (c && isMaker(c.t) && c.w !== 0) { total += load(c); n++; }
  return n ? total / n : null;
}

/* Would this machine take the item here, purity aside? */
const wants = (c, from, it) => isMachine(c.t) && (from < 0 || takesFrom(c, from)) && takesIn(MACHINES[c.t], it) && portOk(c, from, it) && !(c.inv[it] && c.inv[it].length >= holdOf(c, it));
/* Would a machine set to spill take this good only to pass it straight on? */
const spills = (c, from, it) => !!c.spill && canSpill(c) && (from < 0 || takesFrom(c, from)) && takesIn(MACHINES[c.t], it) && c.pass.length < 2;
const washerOre = c => Object.keys(c.inv).find(k => WASHABLE(k) && c.inv[k].length);
/* A full input blocks the front good while an idle machine is short of another ingredient. */
function blockedByFullInput(c, from, it) {
  if (!c || !isMachine(c.t) || c.p !== null || !(from < 0 || takesFrom(c, from))) return false;
  const rec = MACHINES[c.t];
  return takesIn(rec, it) && (c.inv[it]?.length || 0) >= holdOf(c, it) &&
    (rec.in.some(x => (c.inv[x]?.length || 0) < need(rec, x)) || !!rec.wash && !washerOre(c));
}
const jamsOn = (c, from, it, one) => !!c && !c.spill && blockedByFullInput(c, from, it) && (isMixed(c) || one()); // the cheap tests first
// With `soon`, a queue that is only waiting for its last good to move up counts as having room. `slack` is the points
// of purity a Grader on staff lets a machine take under its minimum (gradeSlack).
function canTake(c, from, it, pu, s, soon, slack = 0, r, slots) { // `s` decides whether purity is in play; without it, it is
  if (!c) return false;
  const n = slots ?? (s ? slotsOf(s, r) : SLOTS), room = q => soon ? q.length < n : hasRoom(q, n);
  switch (c.t) {
    case 'cache': case 'bigcache': return from < 0 && c.q.length < CACHE[c.t];
    case 'belt': return from !== c.d && (!c.ins || c.ins.includes(from)) && room(c.q);
    case 'split': return (!c.ins || c.ins.includes(from)) && room(c.q);
    case 'sorter': return takesFrom(c, from) && room(c.q);
    case 'bridge': { const q = c.lanes[from & 1]; return room(q) && (!q.length || q[0].f === from); }
    case 'lift': return room(c.q);
    case 'seller': case 'lab': return !c.ins || c.ins.includes(from);
    case 'bigsell': case 'biglab': return true; // its edges were checked by the caller
    case 'wastedepot': return WASTE_ITEMS.includes(it) && from !== c.oe && c.q.length < DUMPS[c.t].hold;
    case 'sanitation': return WASTE_ITEMS.includes(it) && c.q.length < DUMPS[c.t].hold;
    case 'center': return REPORTS.includes(it);
    case 'scrub1': case 'scrubber': case 'scrub3': case 'gen1': case 'generator': case 'gen3': case 'depot': case 'heatcore': case 'booster': case 'booster2': return fuelOk(c.t, it) && c.fx < BURNERS[c.t].hold;
    default: return (wants(c, from, it) || spills(c, from, it)) && pu + slack >= minPu(s, c.t);
  }
}

/* Is a tile ready to hand something to its neighbor in direction d? */
function offering(c, d, tick) {
  if (!c) return false;
  const ready = g => !!g && g.p >= 1 - EPS && g.m !== tick;
  if (isCache(c.t)) return d === outSide(c) && c.cool <= EPS && c.q.length > 0 && c.q[0].m !== tick;
  if (isDump(c.t)) return c.oe !== undefined && d === (isBig(c.t) ? edgeSide(c, c.oe) : c.oe) && c.cool >= 1 && c.q.length > 0;
  if (c.t === 'belt' || c.t === 'exit') return c.d === d && ready(c.q[0]);
  if (c.t === 'bridge') {
    const g = c.lanes[opp(d) & 1][0];
    return !!g && opp(g.f) === d && ready(g);
  }
  if (c.t === 'split') return ready(c.q[0]); // which sides it can use is up to splitLinks
  if (c.t === 'sorter') return ready(c.q[0]) && d === sortDir(c, c.q[0]);
  if (c.t === 'buyer') return c.d === d && c.out.length > 0 && c.m !== tick;
  if (!isMachine(c.t)) return false;
  if (fixedPorts(c.t)) return c.m !== tick && (Object.values(c.po || {}).some(q => q.length) || c.by.length > 0 || (c.cq || []).length > 0); // which port it is was settled by outsAt
  if (byDir(c) === d) return (c.by.length > 0 && c.m2 !== tick) || (!!c.pass && c.pass.length > 0 && c.m3 !== tick);
  return outSide(c) === d && c.out.length > 0 && c.m !== tick;
}

/* What lies down side d of the splitter at i, up to ROUTE_LOOK tiles along the belts: whether the line is
   backed up, and how many free places it has. Splitters use this once Clog sensing / Load balancing is known.
   Given good `it`, a machine counts only its free places for that good, so gold isn't sent to a fab with room for circuits. */
const ROUTE_LOOK = 6;
function branchAhead(s, r, i, d, budget = ROUTE_LOOK, memo = null, it = null) {
  const cells = s.rooms[r];
  const key = memo && `${r}:${i}:${d}:${budget}:${it}`;
  if (memo && memo.has(key)) return memo.get(key);
  const slots = slotsOf(s, r), cap = slots * ROUTE_LOOK;
  let at = i, dir = d, room = 0, clogged = false, sink = false;
  for (let n = 0; n < budget; n++) {
    const j = nb(r, at, dir), c = j >= 0 && cells[anchorOf(cells, j)];
    if (!c) break;
    if (c.t === 'belt') { room += slots - c.q.length; clogged = clogged || !!c.clogged; at = j; dir = c.d; continue; }
    if (c.t === 'bridge') { const q = c.lanes[dir & 1]; room += slots - q.length; at = j; continue; } // straight on through
    if (c.t === 'split') { // look on through it, down its roomiest line
      room += slots - c.q.length; clogged = clogged || !!c.clogged;
      const rest = budget - n - 1;
      const subs = rest > 0 ? splitLinks(cells, r, j).outs.map(k => branchAhead(s, r, j, k, rest, memo, it)) : [];
      room += Math.max(0, ...subs.map(b => b.room));
      sink = subs.length > 0 && subs.every(b => b.sink); // only sellers and labs further on
    } else if (isCache(c.t)) {
      if (landing(cells, r, at, dir)) room += CACHE[c.t] - c.q.length;
      clogged = clogged || !!c.clogged;
    } else if (c.q) { room += slots - c.q.length; clogged = clogged || !!c.clogged; } // a sorter or lift: the end of the look
    else if (isMachine(c.t)) { // the free places left in its input buffers
      const rec = MACHINES[c.t];
      room += rec.in.filter(x => !it || x === it).reduce((t, x) => t + Math.max(0, holdOf(c, x) - (c.inv[x] ? c.inv[x].length : 0)), 0);
      clogged = clogged || !!c.clogged;
    } else if (!isMaker(c.t)) { room = cap; sink = true; } // sellers and labs never fill up
    break;
  }
  const out = { room: Math.min(room, cap), clogged, sink }; // capped, so lines that all end in sellers count the same
  if (memo) memo.set(key, out);
  return out;
}
const routeLevel = s => feature(s, 'balance') ? 2 : feature(s, 'sensing') ? 1 : 0;
/* Where a good handed out of side d of tile i arrives: the tile (a big building's top-left) and the side it comes
   in by (-1 for a big building, whose edge is checked here), or null if nothing there could take it. */
/* Points of purity under its minimum that a Grader on staff lets the machine at r, j take. */
const gradeSlack = (mods, r, j) => { const m = mods && mods[r] && mods[r][j]; return m && m.grade ? m.grade * PURITY_POINTS : 0; };
function landing(cells, r, i, d) {
  const k = nb(r, i, d);
  if (k < 0) return null;
  const j = anchorOf(cells, k), c = cells[j];
  if (c && isBig(c.t)) {
    if (portAt(cells, r, j, k, opp(d)) !== 'in') return null;
    if (!ported(c.t)) return { j, from: -1 };
    const e = edgeAt(r, j, c, k, opp(d)), n = inPorts(c).findIndex(x => key(x) === key(e));
    return { j, from: -2 - n }; // which port: its good is checked by portOk
  }
  return { j, from: opp(d) };
}
/* The sides the splitter at i tries for its front good, in order. A priority side comes first and the rest take
   turns. With Clog sensing, lines backed up further on are left out while any other is moving; with Load
   balancing, the line with the most free room for the front good goes first, then lines ending in sellers or labs, and
   ties keep taking turns. A splitter
   not set to smart (`smart`, off to begin with) does neither. */
function splitOrder(s, r, i, L = routeLevel(s), memo = null) {
  const c = s.rooms[r][i], outs = splitLinks(s.rooms[r], r, i).outs, it = c.q[0] ? c.q[0].i : null;
  if (!c.smart) L = 0;
  const ahead = L ? new Map(outs.map(d => [d, branchAhead(s, r, i, d, ROUTE_LOOK, memo, it)])) : null;
  const open = L ? outs.filter(d => !ahead.get(d).clogged) : outs, use = open.length ? open : outs;
  let order = SIDES.map(a => (c.rr + a) & 3).filter(d => d !== c.prio && use.includes(d));
  // A seller or lab never fills, so it would win every time: it ranks just above a full line and gets what the rest can't use.
  const room = d => ahead.get(d).sink ? 0.5 : ahead.get(d).room;
  if (L >= 2) order = order.sort((a, b) => room(b) - room(a));
  return c.prio !== undefined && use.includes(c.prio) ? [c.prio, ...order] : order;
}
/* The side the splitter's front good is headed out of, so the floor draws it going where it will really go: the
   first side it will try with room for it, or about to have room; failing that, the first side it will try.
   Undefined with no way out. */
function splitAim(s, r, i, mods = null) {
  const cells = s.rooms[r], g = cells[i].q[0], order = splitOrder(s, r, i);
  const fits = d => { const to = landing(cells, r, i, d); return !!to && canTake(cells[to.j], to.from, g.i, g.pu, s, true, gradeSlack(mods, r, to.j), r); };
  return (g && order.find(fits)) ?? order[0];
}
/* Would tile c take this good, arriving from side `from`, once it has room for it? */
function accepts(c, from, it, pu, s, slack = 0) {
  if (!c) return false;
  switch (c.t) {
    case 'belt': return from !== c.d && (!c.ins || c.ins.includes(from));
    case 'split': case 'seller': case 'lab': return !c.ins || c.ins.includes(from);
    case 'sorter': return takesFrom(c, from);
    case 'cache': case 'bigcache': case 'lift': case 'bigsell': case 'biglab': return true;
    case 'center': return REPORTS.includes(it);
    case 'wastedepot': return WASTE_ITEMS.includes(it) && from !== c.oe;
    case 'sanitation': return WASTE_ITEMS.includes(it);
    case 'scrub1': case 'scrubber': case 'scrub3': case 'gen1': case 'generator': case 'gen3': case 'depot': case 'heatcore': case 'booster': case 'booster2': return fuelOk(c.t, it);
    default: return isMachine(c.t) && (from < 0 || takesFrom(c, from)) && takesIn(MACHINES[c.t], it) && portOk(c, from, it) && pu + slack >= minPu(s, c.t);
  }
}
/* Is good g, waiting to leave tile i by side d, held up by something that has stopped, rather than by a line that
   is only slow? It is if nothing there will ever take it, if the machine there is idle, or if the line there has
   stopped too. A line queuing for a busy machine has not. */
function stoppedAhead(s, r, i, d, g, mods = null) {
  const cells = s.rooms[r], to = landing(cells, r, i, d);
  if (!to) return true;
  const c = cells[to.j];
  if (c && c.t === 'bridge') return stoppedAhead(s, r, to.j, d, g, mods); // its lane runs straight on through
  if (!accepts(c, to.from, g.i, g.pu, s, gradeSlack(mods, r, to.j))) return true;
  if (c.q) return !!c.stopped;
  if (isMachine(c.t)) return c.p === null;
  return false; // sellers, labs and burners take what they accept, in time
}
/* Is the good at the front of this belt, splitter, sorter or lift held up by a stop further on? */
function halted(s, r, i, c, mods = null) { // `mods`: staff figures, for Graders
  const g = c.q[0];
  if (c.t === 'lift') { const e = s.rooms[c.to] && s.rooms[c.to][c.at]; return !e || !!e.stopped; }
  if (c.t === 'split') return splitLinks(s.rooms[r], r, i).outs.every(d => stoppedAhead(s, r, i, d, g, mods));
  if (c.t === 'sorter') return stoppedAhead(s, r, i, sortDir(c, g), g, mods);
  return stoppedAhead(s, r, i, c.d, g, mods);
}
/* Counters for the Ledger's conditions, measured with everything else: purity of goods sold, money rust cost at
   the sellers, and the voltage tick by tick. */
const CONDITION_COUNTS = () => ({ puSum: 0, puN: 0, rustLoss: 0, voltSum: 0, ticks: 0 });
/* The floor as it stands, for the Ledger: machines' wear and how many are kept in repair, power drawn and made, how
   much purity goods lose on the way, and burners out of fuel, by kind. */
function conditions(s, mods = computeMods(s)) {
  const depots = coverOf(s, 'depot'), out = Object.fromEntries(Object.keys(BURNERS).map(k => [k, 0]));
  let n = 0, wear = 0, keep = 0, fixing = 0, rl = 0, rn = 0;
  s.rooms.forEach((cells, r) => cells.forEach((c, i) => {
    if (!c) return;
    if (isMachine(c.t)) {
      n++; wear += wearOf(c); keep += wornSpeed(s, c, undefined, staffStat(mods, r, i, 'wear'));
      if (repairOf(cells, depots[r].get(i))) fixing++;
    }
    if (c.rl !== undefined) { rl += c.rl; rn++; }
    if (own(BURNERS, c.t) && !burning(c)) out[c.t]++;
  }));
  return { machines: n, wear: n ? wear / n : 0, keep: n ? keep / n : 1, fixing, rust: rn ? rl / rn : null, out,
    use: s.pw.use, gen: s.pw.gen, mains: mains(s, mods && mods.room) };
}
function createSim(s) {
  // `sold` counts goods sold by item; `value` and `rpBy` are the money and research each item brought in.
  const sim = { s, mods: computeMods(s), rush: 1, spark: 1, earned: 0, rp: 0, sold: {}, value: {}, rpBy: {}, B: bonuses(s), wages: 0, levy: 0, ...CONDITION_COUNTS() };
  const steamNow = () => mech(s, 'vents') ? s.rooms.map((_, r) => steamOf(s, r, bonuses(s), sim.mods)) : null;
  sim.refresh = () => { sim.mods = computeMods(s); sim.pay = payroll(s); sim.payN = s.staff.length; sim.cover = scrubCover(s); sim.depots = coverOf(s, 'depot'); sim.heat = coverOf(s, 'heatcore', sim.mods); sim.dumps = coverOf(s, DUMP_KINDS, sim.mods); sim.steam = steamNow(); sim.boosts = coverOf(s, BOOST_KINDS); };
  sim.depots = coverOf(s, 'depot'); sim.heat = coverOf(s, 'heatcore', sim.mods); sim.dumps = coverOf(s, DUMP_KINDS, sim.mods); sim.steam = steamNow();
  sim.boosts = coverOf(s, BOOST_KINDS);
  const boosted = (r, i) => sim.boosts[r] ? boostSum(s, s.rooms[r], sim.boosts[r].get(i)) : 0; // purchasers: what boosters in reach add
  const steamy = (r, i) => sim.steam && sim.steam[r] ? steamAt(sim.steam[r], i) : 1;
  const hot = (r, j) => heated(s.rooms[r], sim.heat[r], j);
  /* Each factor in a purchaser's or machine's speed now, in the order the tick multiplies them: {k, x} with x ≠ 1, and
     for the additive ones (`bonus`, `staff`) what adds up to them. Their product times the base rate is the speed. */
  sim.speedParts = (r, i) => {
    const c = s.rooms[r][i], buyer = c.t === 'buyer', m = sim.mods && sim.mods[r] && sim.mods[r][i], B = sim.B || bonuses(s), out = [];
    const add = (k, x, more) => { if (Math.abs(x - 1) > 1e-9) out.push(Object.assign({ k, x }, more)); };
    const up = buyer ? 'buy' : 'mach';
    add('upgrade', 1 + 0.1 * s.rep[up], { id: up, lvl: s.rep[up] });
    add('upgrade', 1 + 0.05 * (s.rep.tick || 0), { id: 'tick', lvl: s.rep.tick || 0 });
    add('prestige', speedOf(level(s)), { lvl: level(s) });
    if (penalized(s)) add('penalty', CHARTER.penalty);
    if (!buyer) {
      add('tune', 1 + TUNE.step * activeTune(c), { lvl: activeTune(c) });
      const from = [...RESEARCH.filter(t => t.bonus && t.bonus.speed && s.research[t.id] && live(s, t)).map(t => ({ research: t.id, m: t.bonus.speed })),
        ...MILESTONES.filter(x => x.gives.bonus && x.gives.bonus.speed && s.mile[x.id]).map(x => ({ mile: x.id, m: x.gives.bonus.speed }))];
      add('bonus', 1 + B.speed, { from });
    }
    if (m) add('staff', 1 + m.speed, { from: m.by.filter(b => b.k === 'speed') });
    add('set', 1 + setSpeed(s, r));
    if (!buyer) add('mode', opOf(c).speed, { op: c.op || 'std' });
    add('power', sim.volt === undefined ? 1 : sim.volt);
    if (buyer) add('boost', 1 + boosted(r, i));
    else {
      add('steam', steamy(r, i));
      add('heat', heatAt(s, sim.mods, s.rooms[r], sim.heat[r], r, i));
      add('wear', sim.worn ? wornSpeed(s, c, B, staffStat(staffNow(), r, i, 'wear')) : 1);
    }
    return out;
  };
  /* A waste depot in reach of machine i, with room, takes its slag or scrap (`it`) straight away. */
  function sweep(r, i, it, pu) {
    const by = WASTE_ITEMS.includes(it) && sim.dumps[r] && sim.dumps[r].get(i);
    if (by) for (const k of by) {
      const d = s.rooms[r][k];
      if (d && isDump(d.t) && d.q.length < DUMPS[d.t].hold) { d.q.push({ i: it, pu, p: 1, f: 0, m: s.tick }); return true; }
    }
    return false;
  }
  /* A depot sending waste onto bare floor throws it to the first waste depot in line, up to twice its rings and one
     more tiles away, over anything in between, walls too. Not in the help: for players to find. */
  function hop(r, i, c, o, g) {
    const cells = s.rooms[r];
    let k = nb(r, o.j, o.d);
    if (k < 0 || cells[k]) return false;
    for (let n = 2 * ringOf(s, c.t, sim.mods, r, i) + 1; n > 0 && k >= 0; n--, k = nb(r, k, o.d)) {
      const a = anchorOf(cells, k), t = cells[a];
      if (!t || !isDump(t.t) || a === i) continue;
      if (!canTake(t, opp(o.d), g.i, g.pu, s, false, 0, r)) return false; // a full one backs the line up
      give(r, a, opp(o.d), g.i, g.pu, 0, g);
      return true;
    }
    return false;
  }
  const repaired = (r, j) => repairOf(s.rooms[r], sim.depots[r] && sim.depots[r].get(j)); // the tier of good repairing it, or 0
  // Power drawn (kW) by a working building, and made by a generator or panel, this tick; each keeps its own reading.
  function draw(r, j, kw) {
    if (!sim.powered) return;
    const m = modAt(r, j); // an Electrician in reach draws less, a Wasteful one more
    kw *= Math.max(0, 1 - sim.B.power) * (m ? 1 - m.power : 1); sim.use += kw;
    const c = s.rooms[r][j]; if (c) c.pa = (c.pa || 0) + kw;
  }
  function supply(r, j, kw) {
    if (!sim.powered) return;
    kw *= 1 + sim.B.gen; sim.gen += kw;
    const c = s.rooms[r][j]; if (c) c.pa = (c.pa || 0) - kw;
  }
  sim.cover = scrubCover(s);
  // Smog made this tick (n is in smog, not smog a second). A building in reach of a burning scrubber makes a share less
  // (the strongest scrubber's), counted toward Scrubber tuning; research cuts everything a little. What green
  // machines take out is not scrubbed.
  function emit(r, j, n) {
    if (!sim.dirty) return;
    if (n > 0) {
      const m = modAt(r, j), k = Math.max(0, 1 - sim.B.smog) * (m ? 1 - m.smog : 1); // a Steward in reach makes less, a Smoker more
      const sc = bestScrub(s, s.rooms[r], sim.cover[r] && sim.cover[r].get(j));
      if (sc) { bump(s.scrubbed, sc.c.t, n * k * sc.cut); n *= 1 - sc.cut; }
      n *= k;
    }
    sim.smog += n;
    const c = s.rooms[r][j];
    if (c) c.sa = (c.sa || 0) + n; // this tick's share, for the building's own reading (`sm`)
  }
  sim.pay = payroll(s); sim.payN = s.staff.length;
  const modAt = (r, i) => sim.mods[r][i];
  sim.fees = 0;
  /* A fixer's round (see FIXER), and a rebooter's: it looks now and then; seeing jams (trips) in reach that no other is on its way to,
     it goes to the nearest, frees it, and comes back. `job.ph` is 0 going, 1 working, 2 coming back; `job.t` the
     seconds left of it. */
  function fixerStep(r, i, c) {
    const st = fixerStat(s, sim.mods, r, i), cells = s.rooms[r], boots = c.t === 'rebooter';
    c.look = (c.look === undefined ? st.every : c.look) - DT;
    const job = c.job;
    if (job) {
      job.t -= DT;
      if (job.t > 0) return;
      if (job.ph === 0) { job.ph = 1; job.t += st.work; return; }
      if (job.ph === 1) {
        const res = boots ? reboot(s, r, job.at) : fixJam(s, r, job.at);
        if (boots) { if (res.ok) bump(s.runs, c.t); }
        else if (res.ok) {
          const fee = Math.min(res.value * FIXER.fee, Math.max(0, s.money));
          s.money -= fee; s.spent.fixes = (s.spent.fixes || 0) + fee; sim.fees += fee; bump(s.runs, 'fixer');
          if (res.gone.length) job.it = res.gone[0][0]; // what it carries back, for the floor
        }
        job.ph = 2; job.t += job.d / st.speed; return;
      }
      c.job = null;
      return;
    }
    if (c.look > 0) return;
    c.look = st.every;
    const busy = new Set();
    for (const f of cells) if (f && f.t === c.t && f.job && f.job.ph < 2) busy.add(f.job.at);
    let best = null;
    for (const j of boots ? tripsIn(s, r) : jamsIn(s, r)) {
      if (busy.has(j)) continue;
      const k = fixReach(cells, r, i, j);
      if (k.steps <= st.reach && (!best || k.dist < best.dist)) best = { j, dist: k.dist };
    }
    if (best) c.job = { at: best.j, ph: 0, t: best.dist / st.speed, d: best.dist };
  }
  const staffNow = () => sim.mods;

  // The movement pass uses the same speed and capacity as the production pass.
  const steps = [], slotsIn = [];
  function give(r, j, from, it, pu, carry, g0) {
    const c = s.rooms[r][j];
    const g = { i: it, pu, p: carry, f: from, m: s.tick };
    if (sim.rusty) { g.w = g0 && g0.w || 0; g.l = g0 && g0.l || 0; } // tiles ridden towards the next point, and points lost
    if (sim.rusty && BELTS.has(c.t)) { // Greasers and Line bosses slow it, Careless staff speed it up
      g.w += 1 - staffStat(staffNow(), r, j, 'rust');
      if (g.w >= sim.rustEvery) { g.w -= sim.rustEvery; if (g.pu > 0) { g.pu--; g.l++; } }
    }
    if (sim.rusty && (isMachine(c.t) || REACHES.has(c.t))) { // where goods end up: how much purity they lose on the way here
      const lost = g0 && g0.l || 0;
      c.rl = c.rl === undefined ? lost : c.rl + (lost - c.rl) * 0.1;
      if ((c.t === 'seller' || c.t === 'bigsell') && !lost) bump(s.runs, 'fresh');
    }
    switch (c.t) {
      case 'belt': case 'split': case 'sorter': case 'lift': enqueue(c.q, g, steps[r], slotsIn[r]); c.last = from; break;
      case 'bridge': enqueue(c.lanes[from & 1], g, steps[r], slotsIn[r]); break;
      case 'cache': case 'bigcache': case 'wastedepot': case 'sanitation': g.f = 0; g.p = 1; c.q.push(g); break;
      case 'seller': case 'bigsell': {
        const v = saleValue(s, it, pu, modAt(r, j), sim.B) * sim.rush * (c.t === 'bigsell' ? BULK : 1) * rustCut(sim, pu) * (hot(r, j) ? HEAT.sell : 1), cut = v * sim.share, wage = (v - cut) * sim.pay;
        s.money += v - cut - wage; s.earned += v; sim.earned += v; bump(sim.sold, it); bump(sim.value, it, v);
        if (wage) { s.spent.wages = (s.spent.wages || 0) + wage; sim.wages += wage; } // staff take their share after the levy
        if (sim.pure) { sim.puSum += pu; sim.puN++; }
        if (sim.rusty && g0 && g0.l) { // what this good would have fetched without the points it lost on the way
          const loss = v * (worth(Math.min(100, pu + g0.l)) / worth(pu) - 1);
          sim.rustLoss += loss; s.lost.rust += loss;
        }
        if (cut) { s.spent.levy = (s.spent.levy || 0) + cut; sim.levy += cut; }
        emit(r, j, WASTE_ITEMS.includes(it) ? SMOG.dump : SMOG.sale);
        bump(s.sales, it); if (pu > s.best) s.best = pu;
        if (sim.onSale) sim.onSale(r, j);
        break;
      }
      case 'lab': case 'center': case 'biglab': {
        const v = labValue(s, it, pu, modAt(r, j), sim.B) * sim.spark * (c.t === 'center' ? CENTER_RP : c.t === 'biglab' ? BULK : 1) * rustCut(sim, pu) * (hot(r, j) ? HEAT.rp : 1);
        s.rp += v; s.rpEarned += v; sim.rp += v; bump(sim.rpBy, it, v); bump(s.study, it);
        if (WASTE_ITEMS.includes(it)) emit(r, j, SMOG.dump);
        break;
      }
      case 'scrub1': case 'scrubber': case 'scrub3': case 'gen1': case 'generator': case 'gen3': case 'depot': case 'heatcore': case 'booster': case 'booster2': c.fx++; if (c.fq) c.fq.push(it); break;
      default:
        if (c.spill && c.inv[it] && c.inv[it].length >= holdOf(c, it)) c.pass.push([it, pu]); // no room: on it goes
        else (c.inv[it] || (c.inv[it] = [])).push(pu);
    }
  }
  // Routes stay fixed during a projection. A live floor can change between ticks.
  function destination(cells, r, i, d) {
    if (!sim.routes) return landing(cells, r, i, d);
    const routes = sim.routes[r], key = i * 4 + d;
    if (routes[key] === undefined) routes[key] = landing(cells, r, i, d);
    return routes[key];
  }
  function push(r, i, d, it, pu, carry, g0) {
    // Any part of a big building counts as the building, through one of its input edges.
    const cells = s.rooms[r], to = destination(cells, r, i, d);
    if (!to) return false;
    const { j, from } = to, c = cells[j];
    if (!canTake(c, from, it, pu, s, false, gradeSlack(sim.mods, r, j), r, slotsIn[r])) {
      if (!c || !isMachine(c.t)) return false;
      // A machine turning something away only for its purity says so on the floor.
      if (wants(c, from, it)) { c.rej = s.tick; c.rejPu = pu; c.rejIt = it; }
      // So does one being offered a good it has no use for: the line may stay stuck if the adjacent queue has nothing useful.
      else if (!takesIn(MACHINES[c.t], it) && (from < 0 || takesFrom(c, from))) { c.odd = s.tick; c.oddIt = it; c.oddAt = i; }
      // And a mixed machine (or one fed on a single side) full of this good while what it lacks is stuck behind it.
      else if (jamsOn(c, from, it, () => oneFed(cells, r, j))) { c.full = s.tick; c.fullIt = it; }
      return false;
    }
    // Merges take turns: of the waiting feeders, the next side clockwise from the last one served wins.
    if ((c.t === 'belt' || c.t === 'lift' || c.t === 'split') && c.last !== undefined) {
      const rank = side => (side - c.last + 3) & 3;
      for (let side = 0; side < 4; side++) {
        if (side === from || rank(side) >= rank(from) || (c.t === 'belt' && (side === c.d || (c.ins && !c.ins.includes(side))))) continue;
        const k = nb(r, j, side);
        if (k < 0) continue;
        let t = cells[k];
        if (t && (t.t === 'sub' || isBig(t.t))) { // a big building offers only from its output tiles
          const a = anchorOf(cells, k), m = cells[a];
          t = m && outsAt(cells, r, k).includes(opp(side)) ? m : null;
        }
        if (!offering(t, opp(side), s.tick)) continue;
        if (t.t === 'split' && !splitLinks(s.rooms[r], r, k).outs.includes(opp(side))) continue;
        return false;
      }
    }
    give(r, j, from, it, pu, carry, g0);
    return true;
  }
  // The destination machine can draw from its adjacent router. Keep the other goods in their original order.
  function pickInput(r, i, router, q, d, first = 1) {
    if (q.length <= first) return -1;
    const cells = s.rooms[r], to = destination(cells, r, i, d);
    if (!to) return -1;
    const c = cells[to.j];
    if (!c || !isMachine(c.t)) return -1;
    const rec = MACHINES[c.t], slack = gradeSlack(sim.mods, r, to.j);
    const needsOre = !!rec.wash && !washerOre(c);
    let candidate = -1;
    for (let n = first; n < q.length; n++) {
      const g = q[n];
      if (g.m === s.tick || !wants(c, to.from, g.i) || g.pu + slack < minPu(s, c.t)) continue;
      if (router.t === 'sorter' && d !== sortDir(router, g)) continue;
      if (router.t === 'bridge' && opp(g.f) !== d) continue;
      if (candidate < 0) candidate = n;
      const needed = rec.in.includes(g.i) ? (c.inv[g.i]?.length || 0) < need(rec, g.i) : needsOre && WASHABLE(g.i);
      if (c.p === null && needed) { candidate = n; break; }
      if (c.p !== null) break;
    }
    if (candidate >= 0) {
      const g = q[candidate];
      give(r, to.j, to.from, g.i, g.pu, 0, g);
      delete c.full; delete c.fullIt;
      if (c.oddAt === i) { delete c.odd; delete c.oddIt; delete c.oddAt; }
    }
    return candidate;
  }
  function buy(c, m) {
    const range = purityRange(s, c.g);
    const pu = !sim.pure ? PAR : Math.max(0, Math.min(100, Math.round(range[0] + random(s) * (range[1] - range[0]) + (m ? m.purity * PURITY_POINTS : 0))));
    c.out.push(pu); bump(s.made, c.ore);
    c.acc += m ? m.yield : 0;
    if (c.acc >= 1) { c.acc -= 1; c.out.push(pu); }
  }

  sim.step = () => memoLinks(tick, sim.fixedLinks);
  function tick() {
    if (held(s)) return; // a run with Charters on waits for its first pick
    const ch = charterNow(s); // a new pick, or the penalty ending the old charter, changes what buildings get
    // a room or plot bought into a [] slot keeps the length, so look at each room too
    if (sim.mods.length !== s.rooms.length || sim.mods.some((m, r) => m.length !== s.rooms[r].length) || ch !== sim.ch) { sim.ch = ch; sim.refresh(); }
    if (sim.payN !== s.staff.length) { sim.pay = payroll(s); sim.payN = s.staff.length; }
    sim.B = bonuses(s); sim.route = routeLevel(s); sim.ahead = sim.route ? new Map() : null;
    // Pollution: this tick's sales pay the levy for the smog as it stands; what this tick makes moves the reading.
    sim.dirty = mech(s, 'pollution'); sim.smog = 0; sim.pure = pure(s);
    // Power: this tick runs at the voltage the readings give; what it draws and makes moves them.
    const R = sim.mods.room; // whole-room perks: Air wardens and Grid bosses
    sim.powered = mech(s, 'power'); sim.use = 0; sim.gen = 0; sim.volt = voltage(s, R);
    sim.worn = mech(s, 'wear');
    if (s.tick % 10 === 0 && sim.steam) { // once a second, so a floor changed anywhere is caught
      sim.steam = steamNow();
      // Condensers' money: a share of what the factory earns for each unit of steam its machines draw (condenseValue),
      // from income over the last minute or so, condensers left out; seeded from the ledger's last stretch.
      if (sim.rate === undefined) { const q = s.hist.pts, a = q[q.length - 2], b = q[q.length - 1]; sim.rate = a && b && b[0] > a[0] ? Math.max(0, (b[1] - a[1]) / (b[0] - a[0])) : 0; sim.was = s.earned; }
      const sec = 10 * DT, got = Math.max(0, s.earned - sim.was) / sec;
      sim.rate += (got - sim.rate) * Math.min(1, sec / 60);
      let drawn = 0, given = 0;
      for (const st of sim.steam) { for (const n of st.nets) { drawn += n.D; given += n.S; } }
      sim.steamValue = condenseValue(sim.rate, drawn, given);
      const v = sec * sim.steamValue * sim.steam.reduce((n, st) => n + condensed(st), 0);
      if (v > 0) { s.money += v; s.earned += v; sim.earned += v; sim.condensed = (sim.condensed || 0) + v; }
      sim.was = s.earned; // after the condensers' money, so the next second's income leaves it out
      s.puff = sim.steam.some(st => st.on.size >= VENT.full && steamFull(st)) ? (s.puff || 0) + 10 * DT : 0; // Full head of steam's clock
    }
    sim.rusty = mech(s, 'rust'); sim.rustEvery = rustTiles(s);
    sim.voltSum += sim.volt; sim.ticks++;
    if (sim.volt < 1) s.lost.brown += (1 - sim.volt) * DT;
    if (sim.powered && sim.volt < 1 && (s.pw.ot = (s.pw.ot || 0) + DT) >= TRIP.every - EPS) { // see TRIP
      s.pw.ot = Math.max(0, s.pw.ot - TRIP.every);
      if (random(s) < overload(sim.volt)) tripOne(s);
    }
    sim.share = sim.dirty ? levyOf(Math.max(0, s.smog), clearing(s, sim.B, R)) : 0;
    s.tick++;
    if (s.wait > 0) s.wait = Math.max(0, s.wait - DT);
    crateTick(s, DT); sim.rush = crateBoost(s.box, 'rush'); sim.spark = crateBoost(s.box, 'spark');
    if (s.charter || s.tick % 10 === 0) charterPass(s, s.charter ? DT : 10 * DT); // the charter's clock; a run without one checks now and then whether it has Charters on
    if (s.reroll.cap || s.tick % 10 === 0) bankRerolls(s, DT); // checks for a new bank now and then, so it costs little until there is one
    if (!sim.measuring && s.tick % 10 === 0) for (let r = 0; r < roomCount(s); r++) s.flow[r] = flowOK(s, r) ? (s.flow[r] || 0) + 10 * DT : 0; // Flawless's clock, once a second
    if (s.tick % 10 === 0) {
      const sup = supplied(s, R); s.red = sim.powered && s.pw.use >= REDLINE.low * sup && s.pw.use <= sup && s.pw.use > 0 ? (s.red || 0) + 10 * DT : 0; // Red Lining's
      if (sim.powered || sim.dirty) addShares(s, 10 * DT, sim.powered ? shareOf(s.pw.use, sup) : 0, sim.dirty ? shareOf(Math.max(0, s.smog), clearing(s, sim.B, R)) : 0); // the history's
    }
    const src = [];
    produce(src);
    transfer(src, s.tick);
    settleQueues();
  }
  function produce(src) {
    for (let r = 0; r < s.rooms.length; r++) {
      const cells = s.rooms[r];
      if (!cells.length) continue;
      steps[r] = beltSpeed(s, r) * DT;
      slotsIn[r] = slotsOf(s, r);
      const plotSpeed = 1 + setSpeed(s, r);
      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];
        if (!c) continue;
        const m = modAt(r, i);
        if (c.trip !== undefined) { // tripped: no work, no draw, until the countdown runs out
          c.trip -= DT; s.lost.trip += DT;
          if (c.trip <= EPS) delete c.trip;
        }
        if (c.t === 'buyer') {
          const busy = c.out.length < 2 && !c.trip;
          if (busy) {
            c.p += DT * buyRate(s, m) * sim.volt * (1 + boosted(r, i)) * plotSpeed; emit(r, i, SMOG.buy * DT); draw(r, i, POWER.buy);
            if (c.p >= 1 - EPS) { c.p = Math.max(0, c.p - 1); buy(c, m); }
          }
          if (!sim.measuring) c.u += ((busy ? 1 : 0) - c.u) * DT / 12;
          if (c.out.length) src.push(r, i, 0);
        } else if (isMachine(c.t)) {
          const rec = MACHINES[c.t];
          const refine = sim.pure && m ? Math.round(m.refine * PURITY_POINTS) : 0; // a Refiner in reach adds points, a Sloppy one takes them
          const ready = () => (rec.outs ? Object.entries(rec.outs).every(([x, n]) => !c.po[x] || c.po[x].length < 2 * n) && (!rec.cat || c.cq.length < 2) : c.out.length < 2) && c.by.length < 2 && rec.in.every(x => c.inv[x] && c.inv[x].length >= need(rec, x)) && (!rec.wash || !!washerOre(c)) && (!isBig(c.t) || !unfedEdges(s.rooms[r], r, i));
          const start = p => { // what comes out is as pure as the average of what went in
            if (rec.wash) { // a washer passes the ore on, cleaner: the flux is used up, not averaged in
              const k = washerOre(c); c.inv.flux.shift();
              c.curIt = k; c.cur = Math.min(100, Math.max(0, c.inv[k].shift() + rec.wash + opOf(c).pure + refine)); c.p = p;
              return;
            }
            let sum = 0, n = 0;
            for (const x of rec.in) for (let k = need(rec, x); k > 0; k--) { sum += c.inv[x].shift(); n++; }
            c.cur = Math.min(100, Math.max(0, Math.round(sum / n) + (sim.pure ? opOf(c).pure + refine : 0))); c.p = p;
          };
          if (c.p === null && ready() && !c.trip) start(0);
          const busy = c.p !== null && !c.trip;
          if (sim.worn) { // wear while running; a depot at work in reach repairs too, running or not
            const w = c.wr || 0;
            c.wr = Math.max(0, Math.min(1, w + DT * ((busy ? wearRate(c.t, c.op) : 0) - w * fixRate(repaired(r, i)))));
          }
          if (busy) {
            const inc = DT * craftRate(s, c.t, m, sim.B, activeTune(c)) * plotSpeed * opOf(c).speed * sim.volt * steamy(r, i) * heatAt(s, sim.mods, s.rooms[r], sim.heat[r], r, i) * (sim.worn ? wornSpeed(s, c, sim.B, staffStat(staffNow(), r, i, 'wear')) : 1);
            c.p += inc; emit(r, i, smogOf(c.t, c.op) * DT); draw(r, i, drawOf(c.t));
            if (c.p >= 1 - EPS) {
              const carry = Math.min(Math.max(0, c.p - 1), inc);
              if (rec.outs) for (const [x, n] of Object.entries(rec.outs)) { const q = c.po[x] || (c.po[x] = []); for (let k = n; k > 0; k--) q.push(c.cur); bump(s.made, x, n); }
              else for (let k = makes(rec); k > 0; k--) c.out.push(c.cur);
              if (rec.cat) { c.ca += rec.cat; while (c.ca >= 1 - EPS) { c.ca -= 1; c.cq.push(c.cur); } } // most of the catalyst comes back
              bump(s.runs, c.t);
              if (rec.outs) { /* counted above */ } else if (rec.out) bump(s.made, rec.out, makes(rec)); else c.outIt.push(c.curIt);
              c.acc += m ? m.yield : 0;
              if (c.acc >= 1) { c.acc -= 1; if (rec.outs) c.po[rec.out].push(c.cur); else c.out.push(c.cur); if (!rec.out) c.outIt.push(c.curIt); }
              if (rec.by && opOf(c).by) { // Overdrive counts two cycles toward each byproduct
                c.n += opOf(c).by;
                while (c.n >= rec.every) { c.n -= rec.every; c.by.push(sim.pure ? Math.round(c.cur * BYPRODUCT) : c.cur); bump(s.made, rec.by); }
              }
              c.p = null;
              if (ready()) start(carry);
            }
          }
          if (!sim.measuring) c.u += ((busy ? 1 : 0) - c.u) * DT / 12;
          if (c.out.length) src.push(r, i, 0);
          if (c.by.length) src.push(r, i, 1);
          if (c.pass && c.pass.length) src.push(r, i, 2);
          if (c.cq && c.cq.length) src.push(r, i, 3);
          if (c.po) outGoods(c).forEach((x, n) => { if (c.po[x] && c.po[x].length) src.push(r, i, 10 + n); }); // each product from its own port
        } else if (own(BURNERS, c.t)) { // burns one at a time: a scrubber cuts smog in reach, a plant makes power
          if (c.burn > 0) c.burn = Math.max(0, c.burn - DT);
          if (c.burn <= 0 && c.fx > 0) { c.fx--; if (c.fq) c.fi = c.fq.shift() || c.fi; c.burn += fuelTime(s, c, c.fi); bump(s.runs, c.t); }
          if (c.burn > 0 && isPlant(c.t)) { supply(r, i, plantKw(s, c.t, bundleOf(s, r, i))); emit(r, i, PLANTS[c.t].smog * DT); }
          else if (c.burn > 0) draw(r, i, drawOf(c.t));
          if (c.burn > 0 && c.t === 'heatcore') emit(r, i, HEAT.smog * DT);
        } else if (c.t === 'solar') { supply(r, i, POWER.solar);
        } else if (c.t === 'fixer' || c.t === 'rebooter') { fixerStep(r, i, c);
        } else if (c.t === 'bridge') {
          for (let k = 0; k < 2; k++) {
            const q = c.lanes[k];
            if (!q.length) continue;
            advance(q, steps[r], slotsIn[r]);
            if (q[0].p >= 1 - EPS) src.push(r, i, k);
          }
        } else if (isDump(c.t)) { // dumps waste at its rate, or sends it out at belt speed
          const D = DUMPS[c.t], each = c.oe === undefined ? D.rate : beltRate(s, r);
          c.cool = Math.min(c.cool + DT * each, Math.max(1, DT * each));
          if (c.oe === undefined) while (c.cool >= 1 && c.q.length) { c.q.shift(); c.cool -= 1; emit(r, i, SMOG.dump); bump(s.runs, c.t); }
          else if (c.q.length && c.cool >= 1) src.push(r, i, 0);
        } else if (isCache(c.t)) {
          // One outlet, with the same dispatch rate as one packed belt.
          c.cool = Math.max(c.q.length ? -DT : 0, c.cool - DT);
          if (c.q.length && c.cool <= EPS) src.push(r, i, 0);
        } else if (c.q && c.q.length) {
          advance(c.q, steps[r], slotsIn[r]);
          if (c.q[0].p >= 1 - EPS) src.push(r, i, 0);
        }
      }
    }
  }
  function transfer(src, tick) {
    const carryOf = (g, r) => Math.min(Math.max(0, g.p - 1), steps[r]);
    let moved = true;
    while (moved) {
      moved = false;
      for (let n = 0; n < src.length; n += 3) {
        const r = src[n], i = src[n + 1], k = src[n + 2];
        if (r < 0) continue;
        const c = s.rooms[r][i];
        const machine = isMachine(c.t);
        let ok = false;
        if (c.t === 'buyer') {
          if (c.out.length && c.m !== tick && push(r, i, c.d, c.ore, c.out[0], 0)) { c.out.shift(); c.m = tick; ok = true; }
        } else if (machine && k >= 10) { // a product of a Megaworks machine, out of its own port
          const e = outPorts(c)[k - 10], x = outGoods(c)[k - 10], q = c.po[x];
          c.mp = c.mp || [];
          if (q.length && c.mp[k - 10] !== tick && push(r, edgeTile(r, i, c, e), edgeSide(c, e), x, q[0], 0)) { q.shift(); c.mp[k - 10] = tick; ok = true; }
        } else if (machine && k === 3) { // catalyst going back out
          const e = PORTS[c.t].cat[1];
          if (c.cq.length && c.m4 !== tick && push(r, edgeTile(r, i, c, e), edgeSide(c, e), 'catalyst', c.cq[0], 0)) { c.cq.shift(); c.m4 = tick; ok = true; }
        } else if (machine && k === 1 && c.by.length && c.m2 !== tick && sweep(r, i, MACHINES[c.t].by, c.by[0])) { // to a waste depot in reach
          c.by.shift(); c.m2 = tick; ok = true;
        } else if (machine && k === 1 && fixedPorts(c.t)) { // a byproduct out of its fixed port
          const e = PORTS[c.t].by;
          if (c.by.length && c.m2 !== tick && push(r, edgeTile(r, i, c, e), edgeSide(c, e), MACHINES[c.t].by, c.by[0], 0)) { c.by.shift(); c.m2 = tick; ok = true; }
        } else if (machine && k === 2) {
          const g = c.pass[0];
          if (g && c.m3 !== tick && push(r, i, byDir(c), g[0], g[1], 0)) { c.pass.shift(); c.m3 = tick; ok = true; }
        } else if (machine && k === 1) {
          if (c.by.length && c.m2 !== tick && push(r, i, byDir(c), MACHINES[c.t].by, c.by[0], 0)) { c.by.shift(); c.m2 = tick; ok = true; }
        } else if (machine) {
          const it = MACHINES[c.t].out || c.outIt[0];
          if (c.out.length && c.m !== tick && push(r, isBig(c.t) ? outTile(r, i, c) : i, outSide(c), it, c.out[0], 0)) { c.out.shift(); if (c.outIt) c.outIt.shift(); c.m = tick; ok = true; }
        } else {
          const q = c.t === 'bridge' ? c.lanes[k] : c.q, g = q[0];
          if (!g || g.p < 1 - EPS || g.m === tick) continue;
          let picked = 0;
          if (isDump(c.t)) {
            const o = dumpOut(r, i, c);
            if (o && c.cool >= 1 && (push(r, o.j, o.d, g.i, g.pu, 0, g) || hop(r, i, c, o, g))) { ok = true; c.cool -= 1; bump(s.runs, c.t); }
          } else if (isCache(c.t)) {
            const from = outTile(r, i, c), d = outSide(c);
            const n = pickInput(r, from, c, q, d, 0);
            if (n >= 0) { picked = n; ok = true; }
            else ok = push(r, from, d, g.i, g.pu, 0, g);
            if (ok) c.cool += 1 / beltRate(s, r);
          } else if (c.t === 'split') {
            // Try all eligible outlets for the front good before looking farther back.
            const order = splitOrder(s, r, i, sim.route, sim.ahead);
            let sent;
            for (const d of order) {
              if (push(r, i, d, g.i, g.pu, carryOf(g, r), g)) { sent = d; break; }
            }
            if (sent === undefined) for (const d of order) {
              const n = pickInput(r, i, c, q, d);
              if (n >= 0) { picked = n; sent = d; break; }
            }
            if (sent !== undefined) {
              if (sent !== c.prio) c.rr = (sent + 1) & 3;
              ok = true;
            }
          } else if (c.t === 'lift') {
            const e = s.rooms[c.to] && s.rooms[c.to][c.at];
            if (e && e.t === 'exit' && hasRoom(e.q, slotsIn[c.to])) {
              enqueue(e.q, Object.assign({ i: g.i, pu: g.pu, p: carryOf(g, r), f: opp(e.d), m: tick }, g.w !== undefined ? { w: g.w, l: g.l } : {}), steps[c.to], slotsIn[c.to]); ok = true; c.sent = (c.sent || 0) + 1;
            }
          } else {
            const d = c.t === 'bridge' ? opp(g.f) : c.t === 'sorter' ? sortDir(c, g) : c.d;
            // Hidden: a sorter sending waste out of its front feeds a waste depot in reach straight away, as machines do;
            // a smart one sends it aside while the depots in reach are full and its front takes nothing.
            const eat = c.t === 'sorter' && d === c.d && c.mode === 'item' && c.item === WASTE;
            ok = eat && sweep(r, i, g.i, g.pu) || push(r, i, d, g.i, g.pu, carryOf(g, r), g)
              || eat && c.smart && !!(sim.dumps[r] && sim.dumps[r].get(i)) && push(r, i, sideDir(c), g.i, g.pu, carryOf(g, r), g);
            if (!ok) {
              const n = pickInput(r, i, c, q, d);
              if (n >= 0) { picked = n; ok = true; }
              else if (c.t === 'sorter') {
                const other = d === c.d ? sideDir(c) : c.d;
                const otherPick = pickInput(r, i, c, q, other);
                if (otherPick >= 0) { picked = otherPick; ok = true; }
              }
            }
          }
          if (picked) q.splice(picked, 1);
          else if (ok) q.shift();
        }
        if (ok) { src[n] = -1; moved = true; }
      }
    }
  }
  function settleQueues() {
    // Whatever is still waiting queues up, and each tile keeps track of how blocked it has been.
    for (let r = 0; r < s.rooms.length; r++) for (let i = 0, cells = s.rooms[r]; i < cells.length; i++) {
      const c = cells[i];
      if (!c) continue;
      if (sim.powered && (c.pa || c.pk)) { // each building's power (kW, drawn less made), smoothed, for the Power overlay
        c.pk = (c.pk || 0) + ((c.pa || 0) - (c.pk || 0)) * DT / POWER.ease; c.pa = 0;
        if (Math.abs(c.pk) < 1e-4) c.pk = 0;
      }
      if (sim.dirty && (c.sa || c.sm)) { // each building's smog a second, smoothed like the factory's, for the Smog overlay
        c.sm = (c.sm || 0) + ((c.sa || 0) / DT - (c.sm || 0)) * DT / SMOG.ease; c.sa = 0;
        if (Math.abs(c.sm) < 1e-4) c.sm = 0;
      }
      if (c.t === 'bridge') {
        if (!sim.measuring && !c.laneTraffic) c.laneTraffic = [{}, {}];
        for (let lane = 0; lane < c.lanes.length; lane++) {
          const q = c.lanes[lane], g = q[0], stuck = !!g && g.p >= 1 - EPS;
          if (stuck) settle(q, slotsIn[r]);
          if (!sim.measuring) {
            const traffic = c.laneTraffic[lane];
            track(traffic, stuck, .4, .25);
            trackHalt(traffic, stuck && stoppedAhead(s, r, i, opp(g.f), g, sim.mods));
          }
        }
      } else if (isDump(c.t)) { // its queue never moves on a belt
      } else if (isCache(c.t)) {
        const full = c.q.length >= CACHE[c.t];
        track(c, full, .4, .25);
        if (!sim.measuring) trackHalt(c, full && stoppedAhead(s, r, outTile(r, i, c), outSide(c), c.q[0], sim.mods));
      } else if (c.q) {
        const stuck = c.q.length > 0 && c.q[0].p >= 1 - EPS;
        if (stuck) settle(c.q, slotsIn[r]);
        track(c, stuck, .4, .25);
        // Queuing behind a slow line is one thing (yellow on the floor); held up by a stop is another (red). Only
        // the floor shows it, so a measurement on a copy doesn't spend the time.
        if (!sim.measuring) trackHalt(c, stuck && halted(s, r, i, c, sim.mods));
        if (c.t === 'lift') { c.flow = (c.flow || 0) + ((c.sent || 0) / DT - (c.flow || 0)) * DT / 6; c.sent = 0; } // goods a second, smoothed
      } else if (isMaker(c.t)) {
        const why = blocked(c);
        if (why) c.why = why;
        track(c, why, .3, .15);
        if (jamAt(s, c)) bump(s.jammed, c.t, DT);
        if (!sim.measuring && isMachine(c.t)) { // idle with something missing: the same slow average, so a steady trickle never flags
          const empty = !why && c.p === null && MACHINES[c.t].in.some(x => !(c.inv[x] && c.inv[x].length));
          c.hun = (c.hun || 0) + ((empty ? 1 : 0) - (c.hun || 0)) * DT / 4;
          c.starved = c.hun > (c.starved ? .5 : .7);
        }
        if (!sim.measuring && c.w !== undefined) c.w += (1 - c.w) * DT / 12;
      }
    }
    if (sim.dirty) s.smog += (sim.smog / DT - s.smog) * DT / SMOG.ease;
    if (sim.powered) { s.pw.use += (sim.use - s.pw.use) * DT / POWER.ease; s.pw.gen += (sim.gen - s.pw.gen) * DT / POWER.ease; }
  }
  sim.run = seconds => { for (let n = Math.round(seconds / DT); n > 0; n--) sim.step(); };
  return sim;
}

/* Steady-state earnings, measured on a copy so the real floor is untouched. Returns a function that
   does up to `ticks` of the work per call, so a big factory can be measured without freezing the page. */
function projector(s, warm = 150, measure = 180) {
  const copy = JSON.parse(JSON.stringify(s));
  copy.rng = 1; // the same layout always measures the same
  copy.box = Object.assign({}, copy.box, { rush: 0, spark: 0, grush: 0, gspark: 0 }); // a crate's boost is a moment, not the floor's rate
  const sim = createSim(copy); sim.measuring = true;
  // Only this private copy has a fixed layout for the entire measurement.
  sim.fixedLinks = new Map();
  sim.routes = copy.rooms.map(() => []);
  let before = Math.round(warm / DT), during = Math.round(measure / DT);
  // The tallies (goods made, sold and studied, machine runs) as measuring starts, to count what the floor adds.
  const books = () => JSON.parse(JSON.stringify(TALLIES.reduce((o, k) => Object.assign(o, { [k]: copy[k] }), {})));
  let start = before ? null : books();
  const totalTicks = before + during;
  const measureTicks = ticks => {
    while (before > 0 && ticks > 0) { sim.step(); before--; ticks--; if (!before) { Object.assign(sim, { earned: 0, rp: 0, sold: {}, value: {}, rpBy: {}, wages: 0, levy: 0, fees: 0 }, CONDITION_COUNTS()); copy.hist.sum = [0, 0, 0]; start = books(); } }
    while (!before && during > 0 && ticks > 0) { sim.step(); during--; ticks--; }
    if (before || during) return null;
    const rate = o => { const out = {}; for (const k in o) out[k] = o[k] / measure; return out; };
    const tallies = {};
    for (const k of TALLIES) { tallies[k] = {}; for (const it in copy[k]) { const n = copy[k][it] - (start[k][it] || 0); if (n > 0) tallies[k][it] = n / measure; } }
    // Money is what is left after wages, the pollution levy and fixers' fees; it can be negative when staff cost more than the floor earns.
    return { money: (sim.earned - sim.wages - sim.levy - sim.fees) / measure, wages: sim.wages / measure, levy: sim.levy / measure, fees: sim.fees / measure, rp: sim.rp / measure, sold: rate(sim.sold), value: rate(sim.value), rpBy: rate(sim.rpBy),
      tallies, best: copy.best, smog: copy.smog, clear: clearing(copy, undefined, sim.mods.room), volt: sim.ticks ? sim.voltSum / sim.ticks : 1,
      pu: sim.puN ? sim.puSum / sim.puN : null, rustLoss: sim.rustLoss / measure, cond: conditions(copy, sim.mods),
      shares: copy.hist.sum[0] > 0 ? [copy.hist.sum[1] / copy.hist.sum[0], copy.hist.sum[2] / copy.hist.sum[0]] : null };
  };
  measureTicks.progress = () => 1 - (before + during) / totalTicks;
  return measureTicks;
}
/* Jump ahead as if the floor had run for `seconds` at its measured rate: money, research, and the tallies that
   clues and milestones count. For the dev build, to reach the late game in minutes; the game itself never calls it. */
function fastForward(s, seconds, p = project(s)) {
  const money = credit(s, seconds, p);
  for (const k of TALLIES) for (const it in p.tallies[k]) s[k][it] = (s[k][it] || 0) + p.tallies[k][it] * seconds;
  s.best = Math.max(s.best, p.best);
  if (s.wait > 0) s.wait = Math.max(0, s.wait - seconds);
  bankRerolls(s, seconds); charterPass(s, seconds);
  s.skew += seconds; // the income history's clock moves on too
  return { seconds, money, rp: p.rp * seconds };
}
/* Pay `seconds` of the measured rate: sales, less wages (never past $0), and research. Returns the change in money. */
function credit(s, seconds, p) {
  const cut = (p.levy || 0) * seconds, fees = (p.fees || 0) * seconds, gross = (p.money + p.wages + (p.fees || 0)) * seconds + cut;
  const wages = Math.max(0, Math.min(p.wages * seconds, s.money + gross - cut - fees)), rp = p.rp * seconds;
  s.money += gross - cut - fees - wages; s.earned += gross; s.spent.wages = (s.spent.wages || 0) + wages;
  if (cut) s.spent.levy = (s.spent.levy || 0) + cut;
  if (fees) s.spent.fixes = (s.spent.fixes || 0) + fees;
  s.lost.rust += (p.rustLoss || 0) * seconds; s.lost.brown += (1 - (p.volt === undefined ? 1 : p.volt)) * seconds; // time away suffers them too
  if (p.shares) addShares(s, seconds, p.shares[0], p.shares[1]); // and the history's power and smog
  s.rp += rp; s.rpEarned += rp;
  return gross - wages - fees;
}
const project = (s, warm, measure) => projector(s, warm, measure)(Infinity);
const awayHours = s => 8 + 4 * s.away.cap;
const awayRate = s => 0.5 + 0.125 * s.away.eff;
// Work from the floor at the start of the calculation. A charter expiring
// during an absence requires a second measurement at the penalty rate.
function earningsProjector(s, warp = false, seconds = s.owed) {
  const normal = projector(s);
  const [, late] = charterAway(s, Math.min(seconds, awayHours(s) * 3600));
  const penalty = !warp && late ? projector(penaltyCopy(s)) : null;
  let p;
  const measure = ticks => {
    if (!p) p = normal(ticks);
    if (!p) return null;
    if (warp) return { p, gain: { seconds, money: p.money * seconds, rp: p.rp * seconds } };
    const q = penalty ? penalty(ticks) : p;
    return q ? { p, gain: awayGain(s, seconds, p, q) } : null;
  };
  measure.progress = () => penalty ? (normal.progress() + penalty.progress()) / 2 : normal.progress();
  return measure;
}
function awayGain(s, seconds, p = project(s), penalty) {
  const used = Math.min(seconds, awayHours(s) * 3600), eff = awayRate(s), [now, late] = charterAway(s, used);
  const q = late ? penalty || project(penaltyCopy(s)) : p; // a charter's penalty that starts while away: measured, then paid from then on
  return { seconds, used, eff, now, late, q, money: (p.money * now + q.money * late) * eff, rp: (p.rp * now + q.rp * late) * eff, warp: used * eff };
}
function applyAway(s, seconds, p = project(s), r = awayGain(s, seconds, p)) {
  r.money = credit(s, r.now * r.eff, p) + (r.late ? credit(s, r.late * r.eff, r.q) : 0); // wages can eat savings, but never past nothing
  // Jams while away count a sixtieth toward finding Troubleshooting: ten minutes away jammed count as ten seconds played.
  const jams = p.tallies && p.tallies.jammed || {};
  for (const k in jams) s.jammed[k] = (s.jammed[k] || 0) + jams[k] * r.used / 60;
  return r;
}
const warpCap = s => 4 * 3600 * (1 + s.away.cap); // each Night shift adds four hours more
function bankAway(s, seconds) {
  const used = Math.min(seconds, awayHours(s) * 3600), eff = awayRate(s), before = s.warp;
  s.warp = Math.max(s.warp, Math.min(warpCap(s), s.warp + used * eff)); // never takes away what Overtime banked past the cap
  return { seconds, used, eff, warp: s.warp - before };
}
/* Away time waits in `owed` until the player picks, so closing the game before choosing loses nothing. */
function collectOwed(s, bank, p, gain) {
  // Another absence may have accrued while this offer was waiting.
  const seconds = gain ? gain.seconds : s.owed;
  s.owed = Math.max(0, s.owed - seconds);
  s.awayTime += seconds; if (s.wait > 0) s.wait = Math.max(0, s.wait - seconds); // the hiring wait runs while away
  bankRerolls(s, seconds); // and so does the wait for a reroll
  const r = bank ? bankAway(s, seconds) : applyAway(s, seconds, p, gain);
  charterPass(s, seconds); // and the charter's clock, after the pay that counted it
  return r;
}
/* Game speed. Until the Foundry is bought, 2x is free: at prestige 0 once $250K is earned, from minute one after a
   fresh start. After that the speed button is half and normal speed, and banked warp is spent as a skip ahead
   (skipAhead). The whole clock (prestige, Overclock and the speed button together) never passes FAST.cap. */
const FAST = { earned: 250000, rooms: 4, free: 2, cap: 15 }; // rooms: the Foundry is the fourth
const freeFast = s => roomCount(s) < FAST.rooms && (level(s) >= 1 || s.earned >= FAST.earned);
const topSpeed = (s, speed) => Math.min(speed, FAST.cap / clock(s));
const freeSpeed = s => freeFast(s) ? FAST.free : 1; // the fastest the button may run
/* Spend up to `seconds` of banked warp: the floor is credited that long at the rate it earns now (p, as for the dev
   build's skip), so the bank pays what the floor is worth when it is spent, not when it was banked. */
function skipAhead(s, seconds, p) {
  if (s.earnings) return no('Claim earnings first');
  return spendWarp(s, seconds, p);
}
function spendWarp(s, seconds, p) {
  const n = Math.min(seconds, s.warp);
  if (!(n > 0)) return no('No {warp} banked');
  s.warp -= n;
  return Object.assign({ ok: true }, fastForward(s, n, p));
}

// Keep the reserved time in its original bank until the player claims it.
// Any extra warp earned during the calculation stays available afterwards.
function claimEarnings(s, bank = false) {
  const pending = s.earnings;
  if (!pending?.result || (bank && pending.warp)) return no('No earnings ready');
  const { p, gain } = pending.result;
  const payout = pending.warp ? spendWarp(s, pending.seconds, p) : collectOwed(s, bank, p, gain);
  if (payout.ok === false) return payout;
  delete s.earnings;
  return { ...payout, ok: true };
}

/* ---------- saves ---------- */
const int = (x, max) => Number.isInteger(x) && x >= 0 && x <= max;
const list = x => Array.isArray(x) ? x : x ? [x] : [];

/* Version 4 prices, from before the long-game rebalance: what earlier buildings refund. */
const V4_PRICE = { kiln: 150, refinery: 900, electro: 2000, crusher: 200, recycler: 180, grinder: 300, roller: 1500, beammill: 600, converter: 500,
  winder: 800, etcher: 900, chipfab: 2500, cellplant: 4000, bench: 5000, motorshop: 3000, compute: 8000, dronebay: 15000, robotshop: 30000,
  satbay: 50000, fluxmill: 600, washer: 900, assaylab: 1200, stresslab: 6000, analytics: 20000 };
const V4_BUY = { coal: 60, sand: 80, gold_ore: 600, bauxite: 1500, lithium: 5000 }, V4_UPGRADE = [6, 20, 70, 240];
const okClauses = x => Array.isArray(x) && x.every(c => c && typeof c.k === 'string' && typeof c.t === 'string' && Number.isFinite(c.m));
const okCharter = c => !!c && (c.now === null || okClauses(c.now)) && Number.isFinite(c.left) && c.left >= 0 && (c.offer === null || (Array.isArray(c.offer) && c.offer.every(okClauses))) && int(c.rolls, 9)
  && (c.term === undefined || Number.isFinite(c.term) && c.term > 0) && (c.len === undefined || Number.isInteger(c.len) && c.len >= CHARTER.lens[0] && c.len <= CHARTER.lens[1]);
function revive(raw) {
  if (!raw) return null;
  if (!raw || ![2, 3, 4, 5].includes(raw.v) || !Array.isArray(raw.rooms) || !raw.rooms.length || raw.rooms.length > ROOMS.length) return null;
  // [] holds the place of a room or plot not owned; the rooms you buy in order never skip one.
  const realN = raw.rooms.slice(0, BUYABLE).findIndex(c => !Array.isArray(c) || !c.length);
  if (!raw.rooms.every((c, r) => Array.isArray(c) && (c.length === ROOMS[r].w * ROOMS[r].h || (!c.length && r > 0)))) return null;
  if (realN >= 0 && raw.rooms.slice(realN, BUYABLE).some(c => c.length)) return null;
  const old = raw.v === 2, cheap = raw.v < 5, base = newState();
  const s = Object.assign(base, raw, { pick: Object.assign({}, base.pick, raw.pick), v: 5 });
  s.rep = Object.assign({ belt: 0, buy: 0, assay: 0, mach: 0, market: 0, labs: 0, tick: 0 }, raw.rep);
  for (const u of REPEAT) s.rep[u.id] = int(s.rep[u.id], 999) ? Math.min(s.rep[u.id], u.max) : 0; // caps came down once
  s.away = Object.assign({ cap: 0, eff: 0 }, raw.away);
  if (!Number.isFinite(s.money) || !Number.isFinite(s.rp) || !Array.isArray(s.staff)) return null;
  const counts = o => !!o && typeof o === 'object' && !Array.isArray(o) && Object.values(o).every(n => Number.isFinite(n) && n >= 0);
  if (![...TALLIES, 'mile', 'told'].every(k => counts(s[k])) || !Number.isFinite(s.best)) return null;
  if (!Object.entries(s.tune).every(([t, n]) => (isMachine(t) || isScrubber(t) || isBooster(t)) && int(n, TUNE.max + TUNE.fine))) return null;
  // Before machines were tuned one by one, a kind had one level, and an active one it ran at: each machine takes them.
  const kindActive = counts(s.tuneActive) ? Object.fromEntries(Object.entries(s.tuneActive)
    .filter(([t, n]) => isMachine(t) && n >= 1 && int(n, (s.tune[t] || 0) - 1))) : {};
  delete s.tuneActive;
  // Players who already slowed a machine kind keep the ability to adjust it.
  if (Object.keys(kindActive).length && !s.research?.activetune) s.research = { ...s.research, activetune: true };
  // Retooling III used to allow one edge: a factory with a big machine on fewer edges than goods gets Retooling IV.
  if (raw.rooms.some(cells => cells.some(c => c && isMachine(c.t) && isBig(c.t) && !ported(c.t) && Array.isArray(c.inAt) && c.inAt.length < MACHINES[c.t].in.length))) s.research = { ...s.research, retool4: true };
  if (!Number.isInteger(s.rng)) s.rng = 7;
  for (const k of ['owed', 'warp']) if (!(Number.isFinite(s[k]) && s[k] >= 0)) s[k] = 0;
  if (!int(s.seats, SEATS.max)) s.seats = 0;
  const rr = raw.reroll;
  s.reroll = rr && int(rr.n, 9) && int(rr.cap, 9) && Number.isFinite(rr.wait) && rr.wait >= 0 ? { n: rr.n, wait: rr.wait, cap: rr.cap } : { n: 0, wait: 0, cap: 0 };
  if (!int(s.prestige, 999)) s.prestige = 0;
  // A save from before pressures were chosen has what its level brings, plus `always`: purity, for a factory from
  // before purity moved to prestige 1 (no prestige field at all).
  const always = Array.isArray(raw.always) ? raw.always : raw.prestige === undefined ? ['purity'] : [];
  s.pressures = MECHS.filter(id => Array.isArray(raw.pressures) ? raw.pressures.includes(id) : MECHS.slice(0, full(s.prestige)).includes(id) || always.includes(id));
  delete s.always;
  s.sandbox = raw.sandbox === true;
  if (!Number.isFinite(s.smog)) s.smog = 0;
  // Build info (see snap in ui.js): for bug reports only, so a damaged one is dropped, never a reason to refuse a save.
  const bi = o => o && typeof o.v === 'string' && typeof o.commit === 'string' ? { v: o.v.slice(0, 24), commit: o.commit.slice(0, 24) } : null;
  const mi = bi(raw.meta), fi = bi(raw.meta && raw.meta.first);
  if (mi) s.meta = Object.assign(mi, { saved: Number.isFinite(raw.meta.saved) ? raw.meta.saved : 0 }, fi && { first: fi }); else delete s.meta;
  s.charter = okCharter(raw.charter) ? { term: CHARTER.term, len: CHARTER.term / 3600, ...raw.charter } : null; // a broken one is made anew: no charter yet, and an offer
  // A skin this version doesn't know, or none, becomes the first; a one-look (bare) build keeps another look's id, so
  // the save shows in it again back in the full build.
  if (typeof s.skin !== 'string' || (Words.SKINS.length > 1 && !Words.SKINS.some(k => k.id === s.skin))) s.skin = Words.SKINS[0].id;
  s.chosen = raw.chosen !== false; // a factory from before the pick has its skin already
  s.lost = s.lost && Number.isFinite(s.lost.rust) && Number.isFinite(s.lost.brown) ? { rust: Math.max(0, s.lost.rust), brown: Math.max(0, s.lost.brown), trip: Number.isFinite(s.lost.trip) ? Math.max(0, s.lost.trip) : 0 } : { rust: 0, brown: 0, trip: 0 };
  if (!counts(s.tripped)) s.tripped = {}; // not in TALLIES, so a save from before trips still loads
  if (!counts(s.scrubbed)) s.scrubbed = {}; // nor this, from before scrubber tiers
  s.seed = s.seed && [s.seed.money, s.seed.rp].every(n => Number.isFinite(n) && n >= 0) ? { money: s.seed.money, rp: s.seed.rp } : { money: 0, rp: 0 };
  s.pw = s.pw && Number.isFinite(s.pw.use) && Number.isFinite(s.pw.gen) ? { use: Math.max(0, s.pw.use), gen: Math.max(0, s.pw.gen), ot: Number.isFinite(s.pw.ot) ? Math.min(TRIP.every, Math.max(0, s.pw.ot)) : 0 } : { use: 0, gen: 0, ot: 0 };
  // One Flawless became one per room: a factory that had it has the Garage's.
  const was = id => id === 'flawless' ? 'flawless_garage' : id;
  // Bare hides other looks' pins but carries earned look achievements through a save round-trip.
  const isMile = id => MILESTONES.some(m => m.id === id) || (Words.SKINS.length === 1 && /^look_[a-z0-9_]+$/.test(id));
  if (s.mile.flawless) { delete s.mile.flawless; s.mile.flawless_garage = 1; }
  if (!(Number.isFinite(s.red) && s.red >= 0)) s.red = 0;
  if (!(Number.isFinite(s.puff) && s.puff >= 0)) s.puff = 0;
  s.sale = raw.sale !== false;
  s.flow = Array.isArray(raw.flow) ? raw.flow.slice(0, BUYABLE).map(n => Number.isFinite(n) && n >= 0 ? n : 0) : [];
  const L = s.legacy && typeof s.legacy === 'object' ? s.legacy : {}, ids = (a, ok) => Array.isArray(a) ? [...new Set(a.filter(ok))] : [];
  const lm = L.mile && typeof L.mile === 'object' ? L.mile : {};
  s.legacy = { goods: ids(L.goods, it => own(ITEMS, it)), ideas: ids(L.ideas, id => RESEARCH.some(t => t.id === id)),
    miles: ids(Array.isArray(L.miles) ? L.miles.map(was) : [], isMile),
    mile: Object.fromEntries(Object.entries(lm).map(([id, n]) => [was(id), n]).filter(([id, n]) => isMile(id) && int(n, 999))),
    runs: Array.isArray(L.runs) ? L.runs.filter(x => x && int(x.level, 999) && [x.earned, x.rp, x.born, x.end, x.share].every(Number.isFinite))
      .map(x => { for (const k of ['sold', 'studied']) if (!(Number.isFinite(x[k]) && x[k] >= 0)) delete x[k]; return x; }) // runs from before goods were counted have none
      .map(x => Object.assign(x, { pressures: MECHS.filter(id => Array.isArray(x.pressures) ? x.pressures.includes(id) : MECHS.indexOf(id) < full(x.level)), counted: x.counted !== false,
        finished: x.finished === true || x.counted !== false, skin: typeof x.skin === 'string' && x.skin ? x.skin : s.skin })) : [],
    // A factory from before owned looks owns the ones it has played in.
    looks: [...new Set((Array.isArray(L.looks) ? L.looks : [s.skin, ...(Array.isArray(L.runs) ? L.runs.map(x => x && x.skin) : [])]).filter(id => Words.SKINS.some(k => k.id === id)))],
    // A factory from before this was kept: the buildings of the ideas earlier runs found (a few may only have been open).
    builds: Array.isArray(L.builds) ? ids(L.builds, t => own(BUILD, t)) : [...new Set(RESEARCH.filter(t => Array.isArray(L.ideas) && L.ideas.includes(t.id)).flatMap(t => t.machines))],
    skinWarned: L.skinWarned === true, ...(typeof L.goodsFrom === 'string' ? { goodsFrom: L.goodsFrom.slice(0, 24) } : {}), // the version that began counting goods sold and studied per run
    // A factory from before demos has had the pressures it plays under now, and every one below its level.
    demos: L.demos && typeof L.demos === 'object' && !Array.isArray(L.demos) ? Object.fromEntries(MECHS.filter(m => L.demos[m] === 1).map(m => [m, 1]))
      : Object.fromEntries(MECHS.filter((m, n) => mech(s, m) || n < level(s)).map(m => [m, 1])) };
  if (!int(s.skinBuys, 999)) s.skinBuys = 0;
  if (!int(raw.tut, 99)) s.tut = 99; // a factory from before the tutorial knows the ropes already
  const tip = raw.tips && typeof raw.tips === 'object' ? raw.tips : null;
  s.tips = tip ? Object.fromEntries(TOPICS.filter(k => int(tip[k], TIP_DONE)).map(k => [k, tip[k]])) : {};
  // A factory from before topics has seen what is open already.
  if (!tip) for (const k of TOPICS) if (MECHS.includes(k) ? mech(s, k) : feature(s, k)) s.tips[k] = TIP_DONE;
  const da = raw.demoAt && typeof raw.demoAt === 'object' ? raw.demoAt : {};
  s.demoAt = Object.fromEntries(MECHS.filter(m => Array.isArray(da[m]) && int(da[m][0], ROOMS[0].w - 1) && int(da[m][1], ROOMS[0].h - 1)).map(m => [m, da[m].slice(0, 2)]));
  const nu = raw.nudge && typeof raw.nudge === 'object' ? raw.nudge : {};
  s.nudge = Object.fromEntries(['labs', 'staff'].filter(k => Number.isInteger(nu[k]) && nu[k] >= 0).map(k => [k, nu[k]]));
  for (const k of ['wait', 'rpEarned', 'rpSpent', 'awayTime', 'born', 'skew']) if (!(Number.isFinite(s[k]) && s[k] >= 0)) s[k] = 0;
  if (raw.rpEarned === undefined) { s.rpEarned = s.rp; s.partial = 1; } // totals from before they were kept start from what there is
  if (!(s.spent && typeof s.spent === 'object' && !Array.isArray(s.spent) && Object.values(s.spent).every(Number.isFinite))) s.spent = {};
  const okShare = x => x === null || (Number.isFinite(x) && x >= 0); // points from before the shares have none
  const okHist = h => h && Number.isFinite(h.every) && h.every > 0 && Array.isArray(h.pts) && h.pts.length <= HIST.max + 1
    && h.pts.every(p => Array.isArray(p) && (p.length === 3 || p.length === 5 || p.length === 6 || p.length === 7) && p.slice(0, 3).every(Number.isFinite) && p.slice(3).every(okShare));
  if (!okHist(s.hist)) s.hist = { every: HIST.every, pts: [] };
  if (!(Array.isArray(s.hist.sum) && s.hist.sum.length === 3 && s.hist.sum.every(n => Number.isFinite(n) && n >= 0))) s.hist.sum = [0, 0, 0];
  if (!Array.isArray(s.open)) s.open = [];
  s.names = raw.names && typeof raw.names === 'object' ? Object.fromEntries(Object.entries(raw.names).filter(([r, n]) => isPlot(+r) && s.rooms[+r] && s.rooms[+r].length && typeof n === 'string' && n.trim()).map(([r, n]) => [r, n.trim().slice(0, 24)])) : {};
  s.open = s.open.slice(0, s.rooms.length).map((l, r) => Array.isArray(l) ? l.filter(i => int(i, ROOMS[r].w * ROOMS[r].h - 1)) : []);
  s.warp = Math.min(s.warp, warpHold(s));
  // A damaged offer can be measured again from the time still in the bank.
  const pending = s.earnings;
  if (!pending || typeof pending.warp !== 'boolean' || !Number.isFinite(pending.seconds) ||
      pending.seconds <= 0 || pending.seconds > (pending.warp ? s.warp : s.owed)) delete s.earnings;
  else if (pending.result) {
    const { p, gain } = pending.result;
    const rate = x => x && [x.money, x.rp, x.wages, x.best].every(Number.isFinite) &&
      TALLIES.every(k => counts(x.tallies?.[k]));
    if (!rate(p) || gain?.seconds !== pending.seconds || ![gain.money, gain.rp].every(Number.isFinite) ||
        (!pending.warp && (!rate(gain.q) || ![gain.now, gain.late, gain.used, gain.eff, gain.warp].every(Number.isFinite)))) delete pending.result;
  }
  const bx = raw.box, okN = n => Number.isFinite(n) && n >= 0;
  const most = n => okN(n) ? Math.min(CRATE.most, n) : 0; // a save from before golden crates has no golden boosts
  s.box = bx && int(bx.n, 1e9) && Number.isFinite(bx.wait) && okN(bx.rush) && okN(bx.spark)
    ? { n: bx.n, wait: Math.max(0, bx.wait), up: bx.up === true, rush: most(bx.rush), spark: most(bx.spark),
      gold: bx.up === true && bx.gold === true, g: int(bx.g, bx.n) ? bx.g : 0, grush: most(bx.grush), gspark: most(bx.gspark) }
    : newState().box; // a save from before crates has none yet
  if (!own(BUY_COST, s.pick.buyer)) s.pick.buyer = 'iron_ore';
  if (!THRESHOLDS.includes(s.pick.sorter)) s.pick.sorter = THRESHOLDS[0];
  if (s.pick.sort !== 'purity') s.pick.sort = 'item';
  const okStaff = a => a && int(a.rar, RARITY.length - 1) && Array.isArray(a.perks) && a.perks.every(p => p && own(CAPS, p.k) && Number.isFinite(p.m))
    && (a.flaw === undefined || (a.flaw && (own(FLOOR, a.flaw.k) || a.flaw.k === 'wage') && Number.isFinite(a.flaw.m)))
    && (a.reach === undefined || (int(a.reach, MAX_REACH) && a.reach >= 1)); // saves from before rolled reach have none
  if (!s.staff.every(okStaff) || !(s.applicants === null || (Array.isArray(s.applicants) && s.applicants.every(okStaff)))) return null;
  fitRoster(s); // a save from another level (or another version) keeps only staff perks and flaws in play here
  const okPure = (a, n = 8) => Array.isArray(a) && a.length <= n && a.every(x => int(x, 100));
  const okQueue = (q, capacity = slotsOf(s)) => Array.isArray(q) && q.length <= capacity && q.every(g => g && own(ITEMS, g.i) && Number.isFinite(g.p) && int(g.f, 3) && int(g.pu, 100)
    && (g.w === undefined || (Number.isFinite(g.w) && g.w >= 0 && g.w < 100)) && (g.l === undefined || int(g.l, 100)));
  for (let r = 0; r < s.rooms.length; r++) {
    const cells = s.rooms[r], plan = emptyRoom(r, s.open[r]);
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      if (plan[i]) { cells[i] = plan[i]; continue; } // walls and pillars come from the room's layout
      if (!c) continue;
      if (c.t === 'vent') { cells[i] = mech(s, 'vents') ? { t: 'vent' } : null; continue; }
      if (c.t === 'sub') { cells[i] = null; continue; } // the parts of big buildings are laid out again below
      if (c.t === 'staff') continue;
      if (c.t !== 'exit' && !own(BUILD, c.t)) return null;
      if (!int(c.d, 3)) return null;
      if (isCache(c.t)) {
        if (!okQueue(c.q, CACHE[c.t])) return null;
        if (!Number.isFinite(c.cool) || c.cool < -DT || c.cool > 1) c.cool = 0;
      }
      if (isDump(c.t)) { // waste held, its clock, and the edge it sends waste out of, if any
        if (!okQueue(c.q, DUMPS[c.t].hold)) c.q = [];
        if (!Number.isFinite(c.cool) || c.cool < 0 || c.cool > 1) c.cool = 0;
        if (c.oe !== undefined && !(isBig(c.t) ? edgeOk(c.t, c.oe) : int(c.oe, 3))) delete c.oe;
      }
      if (['belt', 'exit', 'lift', 'split', 'sorter'].includes(c.t) && !okQueue(c.q, slotsOf(s, r))) return null;
      if (c.t === 'bridge') {
        if (!(Array.isArray(c.lanes) && c.lanes.length === 2 && c.lanes.every(q => okQueue(q, slotsOf(s, r))))) return null;
        const trafficOk = t => t && [t.jam, t.halt].every(v => Number.isFinite(v) && v >= 0 && v <= 1)
          && typeof t.clogged === 'boolean' && typeof t.stopped === 'boolean';
        if (!(Array.isArray(c.laneTraffic) && c.laneTraffic.length === 2 && c.laneTraffic.every(trafficOk))) delete c.laneTraffic;
      }
      if (isMachine(c.t)) {
        if (!raw.tuneOwn) { if (s.tune[c.t]) c.tn = s.tune[c.t]; if (kindActive[c.t]) c.ta = kindActive[c.t]; }
        if (c.tn !== undefined && !(int(c.tn, TUNE.max + TUNE.fine) && c.tn > 0)) delete c.tn;
        if (c.ta !== undefined && !(c.tn > 1 && int(c.ta, c.tn - 1) && c.ta > 0)) delete c.ta;
      } else { delete c.tn; delete c.ta; }
      if (c.t === 'sorter' && !(THRESHOLDS.includes(c.min) && (c.side === 1 || c.side === 2 || c.side === 3))) return null;
      if (c.t === 'sorter' && c.mode !== undefined && !(c.mode === 'item' && (c.item === WASTE || own(ITEMS, c.item)))) { delete c.mode; delete c.item; }
      if (c.t === 'split' && c.prio !== undefined && !int(c.prio, 3)) delete c.prio;
      if (c.t === 'split' && !raw.smartOpt) { if (!c.plain) c.smart = true; delete c.plain; } // before smart routing was opt-in, every splitter was smart
      if (c.smart !== undefined && !((c.t === 'split' || c.t === 'sorter') && c.smart === true)) delete c.smart;
      if (c.t === 'belt' && c.from !== undefined) { if (int(c.from, 3) && c.from !== c.d) c.ins = [c.from]; delete c.from; } // one input side, as it was
      if (c.t === 'belt' && c.ins !== undefined && !(okSides(c.ins) && !c.ins.includes(c.d))) delete c.ins;
      if (c.t === 'split' && (c.ins !== undefined || c.outs !== undefined) && !(okSides(c.ins) && okSides(c.outs) && !c.ins.some(k => c.outs.includes(k)))) { delete c.ins; delete c.outs; }
      if (c.trip !== undefined && !(Number.isFinite(c.trip) && c.trip > 0 && c.trip <= TRIP.time)) delete c.trip;
      if ((c.t === 'fixer' || c.t === 'rebooter') && c.job !== undefined && !(c.job && int(c.job.ph, 2) && int(c.job.at, ROOMS[r].w * ROOMS[r].h - 1) && [c.job.t, c.job.d].every(Number.isFinite))) delete c.job;
      if ((c.t === 'fixer' || c.t === 'rebooter') && c.look !== undefined && !Number.isFinite(c.look)) delete c.look;
      if (isMachine(c.t) && MACHINES[c.t].wash && !(Array.isArray(c.outIt) && c.outIt.length === c.out.length && c.outIt.every(WASHABLE))) { c.out = []; c.outIt = []; }
      if (isMachine(c.t) && c.op !== undefined && !(own(OPS, c.op) && opFits(s, c.t, c.op))) delete c.op;
      if (c.t === 'buyer' && !(own(BUY_COST, c.ore) && int(c.g, MAX_GRADE) && okPure(c.out))) return null;
      if (c.free !== undefined && !(c.t === 'buyer' && c.free === 1)) delete c.free;
      if (c.sm !== undefined && !Number.isFinite(c.sm)) delete c.sm;
      delete c.sa;
      const rec = isMachine(c.t) && MACHINES[c.t], goodQ = q => Array.isArray(q) && q.length <= 64 && q.every(x => int(x, 100));
      if (rec && rec.outs && !(c.po && typeof c.po === 'object' && Object.entries(c.po).every(([k, q]) => own(rec.outs, k) && goodQ(q)))) c.po = {}; // products waiting at their ports
      if (rec && rec.cat && !(goodQ(c.cq) && Number.isFinite(c.ca) && c.ca >= 0 && c.ca < 1)) Object.assign(c, { cq: [], ca: 0 }); // catalysts on their way back
      for (const f of ['eg', 'og']) if (c[f] !== undefined && !(ported(c.t) && c[f] && typeof c[f] === 'object' && !Array.isArray(c[f]) && Object.values(c[f]).every(g => own(ITEMS, g)))) delete c[f]; // port goods: spread drops any it can't use
      if (own(BURNERS, c.t) && !(int(c.fx, BURNERS[c.t].hold) && Number.isFinite(c.burn) && c.burn >= 0 && c.burn <= BURNERS[c.t].every * (isBooster(c.t) ? BOOST_FUEL.flux : 1))) Object.assign(c, { fx: 0, burn: 0 });
      if (isBooster(c.t) && !(Array.isArray(c.fq) && c.fq.length === c.fx && c.fq.every(g => own(BOOST_FUEL, g)))) Object.assign(c, { fx: 0, fq: [] });
      if (isBooster(c.t) && c.burn > 0 && !own(BOOST_FUEL, c.fi)) c.fi = 'slag';
      if (c.t === 'depot' && !(Array.isArray(c.fq) && c.fq.length === c.fx && c.fq.every(g => own(REPAIR, g)))) c.fq = Array(c.fx).fill('gear'); // depots burnt only gears before
      if (c.t === 'depot' && !own(REPAIR, c.fi)) c.fi = 'gear';
      if (c.pk !== undefined && !Number.isFinite(c.pk)) delete c.pk;
      if (c.wr !== undefined && !(Number.isFinite(c.wr) && c.wr >= 0 && c.wr <= 1)) delete c.wr;
      if (c.rl !== undefined && !(Number.isFinite(c.rl) && c.rl >= 0)) delete c.rl;
      delete c.pa;
      if (isMachine(c.t) && !(c.inv && Object.entries(c.inv).every(([k, a]) => okPure(a, own(ITEMS, k) ? Math.max(MIX_HOLD, 2 * need(MACHINES[c.t], k)) : MIX_HOLD)) && okPure(c.out) && okPure(c.by) && (c.side === 1 || c.side === 2 || c.side === 3))) return null;
      if ((isMachine(c.t) || c.t === 'sorter') && c.inRel !== undefined && !(okSides(c.inRel) && !c.inRel.includes(0) && !isBig(c.t)
        && !(hasSide(c.t) && c.inRel.includes(c.side)) && !((c.t === 'sorter' || MACHINES[c.t].by) && c.inRel.length === 3))) delete c.inRel;
      if ((isMachine(c.t) || c.t === 'sorter') && !c.inRel && c.side === 2) c.side = 1;
      if (isMachine(c.t) && c.bySide !== undefined && !(c.inRel && portsOf(c.t) > 1 && [1, 2, 3].includes(c.bySide) && !c.inRel.includes(c.bySide) && (MACHINES[c.t].by || c.inRel.length <= 2))) delete c.bySide;
      if ((isMachine(c.t) || isCache(c.t)) && c.outAt !== undefined && !(isBig(c.t) && edgeOk(c.t, c.outAt))) delete c.outAt;
      if ((isMachine(c.t) || isCache(c.t)) && c.inAt !== undefined && !(isBig(c.t) && inAtOk(c.t, c.inAt, outEdge(c)))) delete c.inAt;
      if (isMachine(c.t) && c.spill !== undefined && !(c.spill === true && canSpill(c))) delete c.spill;
      if (isMachine(c.t)) {
        if (!(Array.isArray(c.pass) && c.pass.length <= 4 && c.pass.every(g => Array.isArray(g) && own(ITEMS, g[0]) && int(g[1], 100)))) delete c.pass;
        syncPass(c);
      }
      if (isDoor(c.t) && c.ins === undefined) c.ins = [0, 1, 2, 3]; // from before sellers had sides: leave its belts working
      if (isDoor(c.t) && !(Array.isArray(c.ins) && c.ins.length >= 1 && c.ins.length <= 4 && c.ins.every(k => int(k, 3)) && new Set(c.ins).size === c.ins.length)) c.ins = [c.d];
      if (c.t === 'lift' || c.t === 'exit') {
        const to = c.t === 'lift' ? c.to : c.from;
        const mate = int(to, s.rooms.length - 1) && s.rooms[to][c.at];
        if (!mate || mate.t !== (c.t === 'lift' ? 'exit' : 'lift') || mate.at !== i) return null;
      }
    }
  }
  // Big buildings spread over their footprint again. One that has no room (from a save where it took one
  // tile, say) is taken out and paid back in full.
  s.rooms.forEach((cells, r) => cells.forEach((c, i) => {
    if (!c || !isBig(c.t)) return;
    if (isBigDoor(c.t)) { if (intakeLevel(s) >= 4) c.all = true; else delete c.all; }
    const tiles = fits(cells, r, i, c.t, c.d, i);
    if (tiles) setFoot(cells, i, tiles);
    else { s.money += refundOf(s, c); cells[i] = null; }
  }));
  // A factory from before discoveries keeps what it had already found, without a flood of announcements.
  // Buildings from before the long-game prices refund what was paid for them, not today's dearer prices.
  if (cheap) {
    const n = {};
    for (const cells of s.rooms) for (const c of cells) if (c && c.t === 'buyer') n[c.ore] = (n[c.ore] || 0) + 1;
    for (const cells of s.rooms) for (const c of cells) {
      if (!c || c.paid !== undefined) continue;
      if (c.t === 'buyer') {
        const base = V4_BUY[c.ore] || BUY_COST[c.ore];
        c.paid = Math.round(base * Math.pow(1.15, n[c.ore] - 1)) + V4_UPGRADE.slice(0, c.g).reduce((t, k) => t + base * k, 0);
      } else if (own(V4_PRICE, c.t)) c.paid = V4_PRICE[c.t];
    }
  }
  // A power run from before plant tiers has no coal for its tier-1 plants: it gets the free coal purchaser now.
  if (mech(s, 'power') && !oreList(s).includes('coal') && !s.rooms.some(cells => cells.some(c => c && c.t === 'buyer' && c.ore === 'coal'))) coalStart(s);
  if (old) discover(s);
  return s;
}

const api = {
  DT, DX, DY, opp, nb, isFixed, ITEMS, MACHINES, GROUPS, BUILD, BUY_COST, MAX_GRADE, TIERS, THRESHOLDS, ROOMS, BUYABLE, RESEARCH, REPEAT, AWAY, RARITY, PERKS, MAX_REACH, staffReach, RAW, PURITY_POINTS,
  prestigePins, MILESTONES, REDLINE, onSale, chained, FLAWLESS, roomFlow, flowOK, filled, FLOOR_TILES, mastered, TUNE, tally, clueMet, ideaState, seen, discover, bonuses, feature, upOpen, roomShown, hiddenReady, mileShown, roomLoad, owned,
  tuneOpen, activeTune, levelOf, masteredAt, setTuneLevel, tuneCost, machineTuneCost, buyTune, tuneMachine, tuneMax, maxTune, blasted, upMax, completion,
  isMachine, isMaker, family, sideDir, byDir, hasSide, portsOf, takesFrom, outDirs, splitLinks, memoLinks, splitAim, tierOf, worth, purityRange, upgradeCost,
  newState, newCell, emptyRoom, revive, unlocked, oreList, price, refundOf, place, remove, upgradeBuyer, setMin, flip, move,
  clearGoods, refusing, jammed, jamAt, jamsIn, clearJams, FIXER, fixerStat, TRIP, overload, tripped, tripOne, reboot, tripsIn, inPlay, setSpill, canSpill, MIX_HOLD, holdOf, CACHE, isCache, setSort, setPrio, setSmart, setOp, setBelt, setSplit, turn, layoutSig, editDiff, undoEdit, invertEdit, undoCap, bpCap, branchAhead, routeLevel, setIntake, faceIntake, refreshIntakes, intakeLevel, intakeCap, isDoor, retoolable, setSides, sidesOf, sidesErr, setOut, setIn, isMixed, wasteDir, outSide, retoolCost, BULK, need, makes, inArea, capture, rotateBp, mirrorBp, stampCost, stamp, usableBp, bpLocked, cleanBp, shift, bpTiles, blast, blastArea, BLAST, REPORTS, CENTER_RP, WASHABLE, takesIn, FOOT, isBig, footSize, footTiles, outTile, anchorOf, portAt, footPorts, unfedEdges, fits, outsAt, takesAt, sortsAhead, sortDir, OPS, opOf, opFits, WASTE, WASTE_ITEMS,
  chained, buyRoom, buyPlot, plotsOwned, setOn, setSpeed, PLOT_SET, renamePlot, nextPlot, plotsOpen, isPlot, roomCount, roomName, nextDoor, PLOT, PLOT0, buyResearch, buyRepeat, repeatCost, buyAway, awayCost, awayHours, awayRate, applyAway, clock, awayGain,
  bankAway, warpCap, warpHold, CRATE, crateOpen, crateKinds, crateBoost, openCrate, missCrate, collectOwed, skipAhead, freeSpeed, FAST, freeFast, topSpeed,
  recruit, recruitCost, hire, dismiss, decline, reroll, rerollCap, bankRerolls, promote, WAGE, wageOf, wageWeight, wageRate, payroll, SEATS, SEAT_CAPS, seatsOf, seatsFull, canBuySeat, benchCount, seatCost, buySeat, benched, staffPos, reachCells, inReach, computeMods, makeStaff,
  FLAWS, FLAW, flawOf, flawTitle, staffTitle, ROOM_RAR, FLOOR, BELTS, hits, clash, staffStat,
  createSim, project, projector, awayProjector: earningsProjector, earningsProjector, claimEarnings, fastForward, credit, record, placed, HIST, SPENT, pay, oddsOf, hireWait, HIRING, canTake, BELT, beltSpeed, beltRate, buyRate, craftRate, saleValue, labValue,
  CHARTER, CLAUSES, MADE, charterOf, charterNow, charterSum, charterAway, charterPass, charterPhase, held, penalized, setCharterLen, rollCharter, charterShape, clauseText, pickCharter, rerollCharter, rerollsOf, clauseHits, goodCh, staffBoost, roomCost, ideaCost,
  PRESTIGE, LEVELS, level, mech, dormant, live, ideas, goals, reqs, pure, puritySort, minPu, PAR, kindsOf, canPrestige, skinsOpen, skinOpen, owns, skinCost, chooseSkin, full, pressuresOf, counts, sandbox, canStartOver, speedOf, seedOf, known, knownIdea, prestigeInfo, prestige, setLevel, TOPICS, TIP_DONE, NUDGE, nudges, replayTips, DEMOS, DEMO_X, DEMO_Y, demo,
  DUMPS, DUMP_KINDS, isDump, dumpOut, setDump, edgeTile, edgeSide, RINGS, ringOf, heatPower, heatAt, wholeReach,
  BOOSTERS, BOOST_KINDS, BOOST_FUEL, isBooster, boostOf, boostSum, fuelTime, fuelOk, kindTunable,
  SMOG, SCRUB, SCRUBBERS, SCRUB_KINDS, isScrubber, scrubCut, burnTime, bestScrub, coalStart, keptFree, scrubTunable, tuneTop, AIR, clearing, levyOf, levy, smogOf, scrubbing, BURNERS, burning,
  VENT, isVent, ventsFor, placeVents, placeAllVents, ventStart, STARTER_VENT, steamSpeed, steamDraw, steamOf, steamAt, tilesOf, condenseValue, condensed, steamFull,
  POWER, PLANTS, PLANT_KINDS, isPlant, bundleOf, bondOf, plantKw, mains, drawOf, supplied, voltage, conditions, WEAR, REPAIR, wearClass, wearRate, fixRate, wearHold, repairOf, wearOf, wornSpeed, reachOf, rustTiles,
  SLOTS, GAP, slotsOf, gapOf, blocked, stall, load, efficiency,
  ported, PORTS, fixedPorts, inPorts, outPorts, inGoods, outGoods, portOk, setPortGood, products, HEAT, heatCap, heatIn, heated, coverOf,
};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.FF = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
