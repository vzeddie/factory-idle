/* Foundry Floor engine: pure game logic, no DOM. Runs in the page and under Node for tests. */
(function (root) {
'use strict';

const W = 7, H = 9, N = W * H, DT = 0.1, EPS = 1e-9;
// A belt tile queues this many goods, spaced evenly. Goods only advance into free space, so a jam backs up.
const SLOTS = 3, GAP = 1 / SLOTS;
const TURBO = 2.5; // how much faster the turbo smelter is than the basic one
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0]; // N E S W
const opp = d => (d + 2) & 3;
const nb = (i, d) => {
  const x = (i % W) + DX[d], y = ((i / W) | 0) + DY[d];
  return x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x;
};

/* ---------- items and recipes ---------- */
const I = (n, v, shape, c) => ({ n, v, shape, c, rp: Math.max(0.3, Math.round(Math.pow(v, 0.7) / 2.5 * 100) / 100) });
const ITEMS = {
  iron_ore:    I('Iron ore', 1, 'ore', '#c08566'),
  copper_ore:  I('Copper ore', 1, 'ore', '#e0904a'),
  coal:        I('Coal', 2, 'ore', '#3b3f45'),
  sand:        I('Sand', 2, 'ore', '#e3d29b'),
  gold_ore:    I('Gold ore', 6, 'ore', '#e8c547'),
  bauxite:     I('Bauxite', 5, 'ore', '#b8584a'),
  lithium:     I('Lithium', 10, 'ore', '#d6b8e8'),
  iron_ingot:  I('Iron ingot', 4, 'ingot', '#b9c3c9'),
  copper_ingot:I('Copper ingot', 4, 'ingot', '#f09a5c'),
  glass:       I('Glass', 7, 'pane', '#a8e4ee'),
  gold_ingot:  I('Gold ingot', 22, 'ingot', '#ffd84d'),
  aluminium:   I('Aluminium', 20, 'ingot', '#dfe9f2'),
  plate:       I('Iron plate', 11, 'plate', '#c9d2d8'),
  wire:        I('Copper wire', 11, 'coil', '#ff9a52'),
  gear:        I('Gear', 28, 'gear', '#d7dde2'),
  lens:        I('Lens', 20, 'lens', '#8fd8ff'),
  foil:        I('Foil', 50, 'foil', '#eef6ff'),
  steel:       I('Steel', 16, 'ingot', '#6f8394'),
  beam:        I('Steel beam', 40, 'beam', '#8ea4b5'),
  motor:       I('Motor', 95, 'motor', '#5fb59a'),
  circuit:     I('Circuit', 48, 'board', '#46b56a'),
  cell:        I('Battery cell', 160, 'cell', '#b59cf0'),
  chip:        I('Chip', 180, 'chip', '#2d3236'),
  engine:      I('Engine', 420, 'engine', '#e0654f'),
  sensor:      I('Sensor', 480, 'sensor', '#6aa8ff'),
  computer:    I('Computer', 700, 'screen', '#7fe0c3'),
  drone:       I('Drone', 2000, 'drone', '#ffb347'),
  robot:       I('Robot', 3800, 'robot', '#f4f1e8'),
  satellite:   I('Satellite', 4500, 'sat', '#ffd1f0'),
};

const R = (m, inp, t) => ({ m, in: inp, t });
const RECIPES = {
  iron_ingot:   R('furnace', ['iron_ore'], 2),
  copper_ingot: R('furnace', ['copper_ore'], 2),
  glass:        R('furnace', ['sand'], 2),
  gold_ingot:   R('furnace', ['gold_ore'], 3),
  aluminium:    R('furnace', ['bauxite'], 3),
  plate:        R('shaper', ['iron_ingot'], 1.5),
  wire:         R('shaper', ['copper_ingot'], 1.5),
  gear:         R('shaper', ['plate'], 1.5),
  lens:         R('shaper', ['glass'], 2),
  foil:         R('shaper', ['aluminium'], 2),
  beam:         R('shaper', ['steel'], 2),
  steel:        R('mixer', ['iron_ingot', 'coal'], 2),
  motor:        R('mixer', ['gear', 'wire'], 3),
  circuit:      R('mixer', ['wire', 'glass'], 2.5),
  chip:         R('mixer', ['circuit', 'gold_ingot'], 4),
  cell:         R('mixer', ['lithium', 'foil'], 3),
  sensor:       R('mixer', ['lens', 'chip'], 4),
  engine:       R('assembler', ['motor', 'beam', 'gear'], 5),
  computer:     R('assembler', ['chip', 'circuit', 'foil'], 5),
  drone:        R('assembler', ['motor', 'cell', 'sensor'], 8),
  robot:        R('assembler', ['engine', 'computer', 'cell'], 10),
  satellite:    R('assembler', ['computer', 'sensor', 'cell'], 10),
};

const PROCESSORS = ['furnace', 'blast', 'shaper', 'mixer', 'assembler'];
const isProc = t => PROCESSORS.indexOf(t) >= 0;
const family = t => t === 'blast' ? 'furnace' : t; // both smelters share recipes and staff
const byDir = c => (c.d + c.side) & 3; // where a turbo smelter pushes its coal

const BUILD = {
  belt:      { n: 'Belt', cost: 1 },
  drill:     { n: 'Drill', cost: 25 },
  furnace:   { n: 'Smelter', cost: 40 },
  blast:     { n: 'Turbo smelter', cost: 220 },
  shaper:    { n: 'Shaper', cost: 150 },
  mixer:     { n: 'Mixer', cost: 500 },
  assembler: { n: 'Assembler', cost: 3000 },
  seller:    { n: 'Seller', cost: 15 },
  lab:       { n: 'Lab', cost: 100 },
  split:     { n: 'Splitter', cost: 10 },
  bridge:    { n: 'Bridge', cost: 25 },
  lift:      { n: 'Lift', cost: 500 },
};
const DRILL_COST = { iron_ore: 25, copper_ore: 40, coal: 60, sand: 80, gold_ore: 600, bauxite: 1500, lithium: 5000 };

const ROOMS = [
  { n: 'Garage',  cost: 0,       pillars: [] },
  { n: 'Annex',   cost: 3000,    pillars: [[3, 4]] },
  { n: 'Mill',    cost: 40000,   pillars: [[2, 2], [4, 6]] },
  { n: 'Foundry', cost: 400000,  pillars: [[3, 3], [3, 4], [3, 5]] },
  { n: 'Hangar',  cost: 3000000, pillars: [[1, 2], [5, 2], [1, 6], [5, 6]] },
];

/* ---------- research ---------- */
const T = (id, n, cost, req, u) => Object.assign({ id, n, cost, req, machines: [], ores: [], recipes: [] }, u);
const RESEARCH = [
  T('shaping', 'Shaping', 15, [], { machines: ['shaper'], recipes: ['plate'] }),
  T('copper', 'Copper', 25, [], { ores: ['copper_ore'], recipes: ['copper_ingot'] }),
  T('logistics', 'Logistics', 30, [], { machines: ['split', 'bridge'] }),
  T('turbo', 'Turbo smelting', 80, ['logistics'], { machines: ['blast'] }),
  T('wire', 'Wire drawing', 40, ['copper', 'shaping'], { recipes: ['wire'] }),
  T('gears', 'Gear cutting', 60, ['shaping'], { recipes: ['gear'] }),
  T('alloys', 'Alloys', 100, ['shaping'], { machines: ['mixer'], ores: ['coal'], recipes: ['steel'] }),
  T('glass', 'Glassworks', 150, ['alloys'], { ores: ['sand'], recipes: ['glass', 'lens'] }),
  T('motors', 'Motors', 220, ['gears', 'wire', 'alloys'], { recipes: ['motor'] }),
  T('beams', 'Rolled steel', 250, ['alloys'], { recipes: ['beam'] }),
  T('circuits', 'Circuits', 350, ['wire', 'glass'], { recipes: ['circuit'] }),
  T('gold', 'Gold and chips', 700, ['circuits'], { ores: ['gold_ore'], recipes: ['gold_ingot', 'chip'] }),
  T('assembly', 'Assembly', 900, ['motors', 'beams'], { machines: ['assembler'], recipes: ['engine'] }),
  T('aluminium', 'Aluminium', 1500, ['gold'], { ores: ['bauxite'], recipes: ['aluminium', 'foil'] }),
  T('computing', 'Computing', 2800, ['aluminium', 'assembly'], { recipes: ['computer'] }),
  T('batteries', 'Batteries', 4000, ['aluminium'], { ores: ['lithium'], recipes: ['cell'] }),
  T('optics', 'Optics', 4500, ['gold'], { recipes: ['sensor'] }),
  T('drones', 'Drones', 9000, ['optics', 'batteries', 'assembly'], { recipes: ['drone'] }),
  T('robotics', 'Robotics', 15000, ['computing', 'batteries'], { recipes: ['robot'] }),
  T('orbital', 'Orbital', 30000, ['computing', 'optics', 'batteries'], { recipes: ['satellite'] }),
];
const REPEAT = [
  { id: 'belt', n: 'Faster belts', d: 'Belts carry 25% more', base: 80, mult: 3.5, max: 4 },
  { id: 'drill', n: 'Harder drill bits', d: 'Drill speed +10%', base: 120, mult: 2.2, max: 20 },
  { id: 'mach', n: 'Machine tuning', d: 'Machine speed +8%', base: 300, mult: 2.4, max: 20 },
  { id: 'market', n: 'Better contracts', d: 'Sale value +10%', base: 150, mult: 2.2, max: 30 },
  { id: 'labs', n: 'Lab methods', d: 'Research output +15%', base: 200, mult: 2.3, max: 20 },
];
const AWAY = [
  { id: 'cap', n: 'Night shift', d: 'Away earnings last 4 hours longer', base: 5000, mult: 6, max: 4 },
  { id: 'eff', n: 'Remote monitoring', d: 'Away earnings rate +12.5 points', base: 10000, mult: 7, max: 4 },
];

/* ---------- staff ---------- */
const RARITY = [
  { n: 'Common', w: 58, m: 0.15, perks: 1, reach: 1, c: '#c3cbcd' },
  { n: 'Uncommon', w: 27, m: 0.20, perks: 1, reach: 1, c: '#72d37a' },
  { n: 'Rare', w: 11, m: 0.24, perks: 2, reach: 1, c: '#5fb0ff' },
  { n: 'Epic', w: 3.5, m: 0.30, perks: 2, reach: 2, c: '#c793ff' },
  { n: 'Legendary', w: 0.5, m: 0.38, perks: 3, reach: 3, c: '#ffb327' },
];
// stat, target, strength multiplier, roll weight, job title
const PERKS = [
  ['speed', 'drill', 1, 10, 'Driller'], ['speed', 'furnace', 1.2, 10, 'Smelter'],
  ['speed', 'shaper', 1.2, 10, 'Machinist'], ['speed', 'mixer', 1.2, 9, 'Chemist'],
  ['speed', 'assembler', 1.2, 7, 'Fitter'], ['speed', 'any', 0.7, 4, 'Foreman'],
  ['yield', 'drill', 0.6, 4, 'Prospector'], ['yield', 'furnace', 0.6, 4, 'Metallurgist'],
  ['yield', 'shaper', 0.6, 4, 'Toolmaker'], ['yield', 'mixer', 0.6, 3, 'Blender'],
  ['yield', 'assembler', 0.5, 2, 'Inspector'], ['value', 'seller', 0.8, 9, 'Broker'],
  ['rp', 'lab', 1.4, 9, 'Scientist'],
];
const NAMES = ['Ada', 'Bram', 'Cleo', 'Dario', 'Edie', 'Faisal', 'Greta', 'Hollis', 'Ines', 'Juno', 'Kofi', 'Lupe',
  'Milo', 'Nia', 'Otto', 'Pilar', 'Quinn', 'Rafi', 'Sunny', 'Teo', 'Uma', 'Vera', 'Wren', 'Yusuf', 'Zed', 'Mags',
  'Hiro', 'Noor', 'Bex', 'Cato', 'Dell', 'Fern', 'Gil', 'Ivo', 'Lark', 'Moss', 'Opal', 'Pax', 'Sol', 'Tove'];
const CAPS = { speed: 1.5, yield: 0.75, value: 1.0, rp: 1.5 };

function weighted(list, weight, rng) {
  let total = 0; for (const x of list) total += weight(x);
  let r = rng() * total;
  for (const x of list) { r -= weight(x); if (r < 0) return x; }
  return list[list.length - 1];
}
function makeStaff(state, rar, rng) {
  const def = RARITY[rar], perks = [];
  let title = '';
  for (let k = 0; k < def.perks; k++) {
    const pool = PERKS.filter(p => !perks.some(q => q.k === p[0] && q.t === p[1]));
    const p = weighted(pool, x => x[3], rng);
    const m = Math.max(0.05, Math.round(def.m * p[2] * (0.85 + rng() * 0.3) * 100) / 100);
    perks.push({ k: p[0], t: p[1], m });
    if (k === 0) title = p[4];
  }
  return { id: state.nextId++, name: NAMES[(rng() * NAMES.length) | 0], title, rar, perks, look: (rng() * 100000) | 0, paid: 0 };
}
const recruitCost = s => Math.round(150 * Math.pow(1.35, s.hires));
const PITY = 8;
function recruit(s, rng = Math.random) {
  if (s.applicants) return { ok: false, err: 'Pick one of the current applicants first' };
  const cost = recruitCost(s);
  if (s.money < cost) return { ok: false, err: 'Not enough money' };
  s.money -= cost;
  const list = [];
  for (let k = 0; k < 3; k++) list.push(makeStaff(s, RARITY.indexOf(weighted(RARITY, x => x.w, rng)), rng));
  s.hires++;
  if (s.hires % PITY === 0 && !list.some(a => a.rar >= 2)) list[(rng() * 3) | 0] = makeStaff(s, 2, rng);
  list.forEach(a => { a.paid = cost; });
  s.applicants = list;
  return { ok: true };
}
function hire(s, k) {
  if (!s.applicants || !s.applicants[k]) return { ok: false, err: 'No applicant there' };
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
  if (k < 0 || staffPos(s, sid)) return { ok: false, err: 'Bench them first' };
  s.money += Math.round(s.staff[k].paid * 0.25);
  s.staff.splice(k, 1);
  return { ok: true };
}
const benched = (s, rar) => s.staff.filter(a => a.rar === rar && !staffPos(s, a.id));
function promote(s, rar, rng = Math.random) {
  const pool = benched(s, rar);
  if (rar >= RARITY.length - 1 || pool.length < 3) return { ok: false, err: 'Needs three benched staff of one rarity' };
  const used = pool.slice(0, 3);
  s.staff = s.staff.filter(a => !used.includes(a));
  const a = makeStaff(s, rar + 1, rng);
  a.paid = used.reduce((t, x) => t + x.paid, 0);
  s.staff.push(a);
  return { ok: true, staff: a };
}
function reachCells(i, reach) {
  const out = [], x = i % W, y = (i / W) | 0;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    const man = Math.abs(dx) + Math.abs(dy), che = Math.max(Math.abs(dx), Math.abs(dy));
    if (!man) continue;
    if (reach === 1 && man !== 1) continue;
    if (reach === 2 && che !== 1) continue;
    if (reach === 3 && man > 2) continue;
    const X = x + dx, Y = y + dy;
    if (X >= 0 && Y >= 0 && X < W && Y < H) out.push(Y * W + X);
  }
  return out;
}
function computeMods(s) {
  const mods = s.rooms.map(() => new Array(N).fill(null));
  s.rooms.forEach((cells, r) => cells.forEach((c, i) => {
    if (!c || c.t !== 'staff') return;
    const a = s.staff.find(x => x.id === c.sid);
    if (!a) return;
    for (const j of reachCells(i, RARITY[a.rar].reach)) {
      const t = cells[j] && cells[j].t;
      if (!t) continue;
      for (const p of a.perks) {
        if (!(p.t === family(t) || (p.t === 'any' && (isProc(t) || t === 'drill')))) continue;
        const m = mods[r][j] || (mods[r][j] = { speed: 0, yield: 0, value: 0, rp: 0, by: [] });
        m[p.k] = Math.min(CAPS[p.k], m[p.k] + p.m);
        m.by.push({ name: a.name, k: p.k, m: p.m });
      }
    }
  }));
  return mods;
}

/* ---------- state ---------- */
function emptyRoom(k) {
  const cells = new Array(N).fill(null);
  for (const [x, y] of ROOMS[k].pillars) cells[y * W + x] = { t: 'pillar' };
  return cells;
}
function newState() {
  const s = {
    v: 1, money: 120, rp: 0, tick: 0, rooms: [emptyRoom(0)], research: {},
    rep: { belt: 0, drill: 0, mach: 0, market: 0, labs: 0 }, away: { cap: 0, eff: 0 },
    staff: [], applicants: null, hires: 0, nextId: 1, earned: 0, made: {},
    pick: { drill: 'iron_ore', furnace: 'iron_ingot', blast: 'iron_ingot', shaper: 'plate', mixer: 'steel', assembler: 'engine' },
    lastSeen: 0,
  };
  const c = s.rooms[0], at = (x, y) => y * W + x;
  c[at(1, 1)] = newCell('drill', 1, { ore: 'iron_ore' });
  c[at(2, 1)] = newCell('belt', 1);
  c[at(3, 1)] = newCell('furnace', 1, { r: 'iron_ingot' });
  c[at(4, 1)] = newCell('belt', 1);
  c[at(5, 1)] = newCell('seller', 1);
  return s;
}
function newCell(t, d, extra) {
  const c = { t, d: d || 0 };
  if (t === 'belt' || t === 'exit' || t === 'lift') c.q = []; // goods on board, front first
  if (t === 'split') { c.q = []; c.rr = 0; }
  if (t === 'bridge') c.lanes = [[], []];
  if (t === 'drill') Object.assign(c, { p: 0, out: 0, acc: 0, u: 0, w: 0 });
  if (isProc(t)) Object.assign(c, { inv: {}, out: [], p: null, acc: 0, u: 0, w: 0 });
  if (t === 'blast') Object.assign(c, { by: 0, side: 1 }); // coal waiting to leave; 1 = right of the output, 3 = left
  return Object.assign(c, extra || {});
}

/* ---------- unlocks and prices ---------- */
const has = (s, kind, x) => RESEARCH.some(t => s.research[t.id] && t[kind].includes(x));
function unlocked(s, t) {
  if (['belt', 'drill', 'furnace', 'seller', 'lab'].includes(t)) return true;
  if (t === 'lift') return s.rooms.length > 1;
  return has(s, 'machines', t);
}
const oreList = s => Object.keys(DRILL_COST).filter(o => o === 'iron_ore' || has(s, 'ores', o));
const recipeList = (s, m) => Object.keys(RECIPES).filter(r => RECIPES[r].m === family(m) && (r === 'iron_ingot' || has(s, 'recipes', r)));
function drillCount(s, ore) {
  let n = 0;
  for (const cells of s.rooms) for (const c of cells) if (c && c.t === 'drill' && c.ore === ore) n++;
  return n;
}
const drillPrice = (ore, n) => Math.round(DRILL_COST[ore] * Math.pow(1.15, n));
const price = (s, t, ore) => t === 'drill' ? drillPrice(ore, drillCount(s, ore)) : BUILD[t].cost;
function refundOf(s, c) {
  if (c.t === 'drill') return drillPrice(c.ore, drillCount(s, c.ore) - 1);
  if (c.t === 'exit') return BUILD.lift.cost;
  return BUILD[c.t] ? BUILD[c.t].cost : 0;
}

/* ---------- editing ---------- */
function place(s, r, i, spec) {
  const cells = s.rooms[r];
  if (!cells || i < 0 || i >= N) return { ok: false, err: 'Off the floor' };
  if (cells[i]) return { ok: false, err: 'That tile is taken' };
  const t = spec.t;
  if (t === 'staff') {
    if (!s.staff.some(a => a.id === spec.sid)) return { ok: false, err: 'Unknown staff' };
    const old = staffPos(s, spec.sid);
    if (old) s.rooms[old.r][old.i] = null;
    cells[i] = { t: 'staff', sid: spec.sid, d: 0 };
    return { ok: true };
  }
  if (!BUILD[t] || !unlocked(s, t)) return { ok: false, err: 'Not unlocked yet' };
  const extra = {};
  if (t === 'drill') {
    extra.ore = spec.ore || s.pick.drill;
    if (!oreList(s).includes(extra.ore)) return { ok: false, err: 'Ore not unlocked' };
  }
  if (isProc(t)) {
    const list = recipeList(s, t);
    extra.r = spec.r || s.pick[t];
    if (!list.includes(extra.r)) extra.r = list[0];
    if (!extra.r) return { ok: false, err: 'No recipe unlocked' };
  }
  if (t === 'blast') extra.side = spec.side === 3 ? 3 : 1;
  if (t === 'lift') {
    const to = spec.to;
    if (to === r || !s.rooms[to]) return { ok: false, err: 'Choose another room for the lift' };
    if (s.rooms[to][i]) return { ok: false, err: 'The matching tile in ' + ROOMS[to].n + ' is taken' };
    extra.to = to;
  }
  const cost = price(s, t, extra.ore);
  if (s.money < cost) return { ok: false, err: 'Need $' + cost };
  s.money -= cost;
  cells[i] = newCell(t, spec.d, extra);
  if (t === 'lift') s.rooms[spec.to][i] = newCell('exit', spec.d, { from: r });
  return { ok: true, cost };
}
function remove(s, r, i) {
  const c = s.rooms[r][i];
  if (!c || c.t === 'pillar') return { ok: false, err: 'Nothing to remove' };
  if (c.t === 'staff') { s.rooms[r][i] = null; return { ok: true, refund: 0 }; }
  const refund = refundOf(s, c);
  s.money += refund;
  s.rooms[r][i] = null;
  if (c.t === 'lift') s.rooms[c.to][i] = null;
  if (c.t === 'exit') s.rooms[c.from][i] = null;
  return { ok: true, refund };
}
function setRecipe(s, r, i, rec) {
  const c = s.rooms[r][i];
  if (!c || !isProc(c.t) || !recipeList(s, c.t).includes(rec)) return { ok: false, err: 'Not available' };
  if (c.r !== rec) Object.assign(c, { r: rec, inv: {}, out: [], p: null });
  s.pick[c.t] = rec;
  return { ok: true };
}
function flip(s, r, i) {
  const c = s.rooms[r][i];
  if (!c || c.t !== 'blast') return { ok: false, err: 'No coal port there' };
  c.side = 4 - c.side;
  return { ok: true };
}
function setOre(s, r, i, ore) {
  const c = s.rooms[r][i];
  if (!c || c.t !== 'drill' || !oreList(s).includes(ore)) return { ok: false, err: 'Not available' };
  if (c.ore === ore) return { ok: true };
  const back = refundOf(s, c), cost = drillPrice(ore, drillCount(s, ore));
  if (s.money + back < cost) return { ok: false, err: 'Need $' + (cost - back) + ' more' };
  s.money += back - cost;
  Object.assign(c, { ore, p: 0, out: 0 });
  s.pick.drill = ore;
  return { ok: true };
}
function move(s, r, i, r2, i2) {
  const c = s.rooms[r][i];
  if (!c || c.t === 'pillar') return { ok: false, err: 'Nothing to move' };
  if (r === r2 && i === i2) return { ok: true };
  if (s.rooms[r2][i2]) return { ok: false, err: 'That tile is taken' };
  if (c.t === 'lift' || c.t === 'exit') return { ok: false, err: 'Lifts can’t move. Remove it and place a new one.' };
  s.rooms[r2][i2] = c; s.rooms[r][i] = null;
  return { ok: true };
}
function buyRoom(s) {
  const k = s.rooms.length, def = ROOMS[k];
  if (!def) return { ok: false, err: 'You own every room' };
  if (s.money < def.cost) return { ok: false, err: 'Need $' + def.cost };
  s.money -= def.cost; s.rooms.push(emptyRoom(k));
  return { ok: true };
}
function buyResearch(s, id) {
  const t = RESEARCH.find(x => x.id === id);
  if (!t || s.research[id]) return { ok: false, err: 'Already done' };
  if (!t.req.every(q => s.research[q])) return { ok: false, err: 'Research the earlier steps first' };
  if (s.rp < t.cost) return { ok: false, err: 'Need more research points' };
  s.rp -= t.cost; s.research[id] = true;
  return { ok: true };
}
const repeatCost = (s, u) => Math.round(u.base * Math.pow(u.mult, s.rep[u.id]));
function buyRepeat(s, id) {
  const u = REPEAT.find(x => x.id === id);
  if (!u || s.rep[id] >= u.max) return { ok: false, err: 'Maxed out' };
  const cost = repeatCost(s, u);
  if (s.rp < cost) return { ok: false, err: 'Need more research points' };
  s.rp -= cost; s.rep[id]++;
  return { ok: true };
}
const awayCost = (s, u) => Math.round(u.base * Math.pow(u.mult, s.away[u.id]));
function buyAway(s, id) {
  const u = AWAY.find(x => x.id === id);
  if (!u || s.away[id] >= u.max) return { ok: false, err: 'Maxed out' };
  const cost = awayCost(s, u);
  if (s.money < cost) return { ok: false, err: 'Need $' + cost };
  s.money -= cost; s.away[id]++;
  return { ok: true };
}

/* ---------- simulation ---------- */
const beltSpeed = s => 0.8 * (1 + 0.25 * s.rep.belt); // tiles per second
const beltRate = s => beltSpeed(s) * SLOTS; // the most goods per second one belt can carry
const drillRate = (s, m) => (1 + 0.1 * s.rep.drill) * (1 + (m ? m.speed : 0));
const craftRate = (s, c, m) => (c.t === 'blast' ? TURBO : 1) * (1 + 0.08 * s.rep.mach) * (1 + (m ? m.speed : 0)) / RECIPES[c.r].t;

/* ---- belt queues ---- */
const hasRoom = q => q.length < SLOTS && (!q.length || q[q.length - 1].p >= GAP - 1e-6);
function advance(q, step) {
  let cap = Infinity;
  for (const g of q) {
    if (g.p < cap) g.p = Math.min(g.p + step, cap);
    cap = g.p - GAP;
  }
}
function settle(q) { // after a blocked step: the front waits at the edge and the rest queue behind it
  let cap = 1;
  for (const g of q) { if (g.p > cap) g.p = cap; cap = g.p - GAP; }
}
function enqueue(q, g, step) {
  if (q.length) { // join behind the last one; if the queue is packed, sit exactly one space back
    const x = Math.max(0, q[q.length - 1].p - GAP);
    g.p = x < step ? x : Math.min(g.p, x);
  }
  q.push(g);
}

/* Why a drill or machine has stopped for lack of space: 'out', 'coal', or null. */
function blocked(c) {
  if (c.t === 'drill') return c.out >= 2 ? 'out' : null;
  if (!isProc(c.t) || c.p !== null) return null;
  if (c.t === 'blast' && c.by >= 2) return 'coal';
  return c.out.length >= 2 ? 'out' : null;
}
/* `jam` is the share of the last few seconds a tile spent blocked. `clogged` switches on and off at
   different levels so the warning on the floor holds steady while a queue inches forward. */
function track(c, stuck, on, off) {
  c.jam = (c.jam || 0) + ((stuck ? 1 : 0) - (c.jam || 0)) * DT / 4;
  c.clogged = c.jam > (c.clogged ? off : on);
}
/* Share of recent time a drill or machine spent working. `w` corrects for ones that were only just built. */
const load = c => c.w === undefined ? c.u : c.w ? Math.min(1, c.u / c.w) : 0;
/* Average load of the drills and machines in a room, or null if none has run yet. */
function efficiency(cells) {
  let total = 0, n = 0;
  for (const c of cells) if (c && (c.t === 'drill' || isProc(c.t)) && c.w !== 0) { total += load(c); n++; }
  return n ? total / n : null;
}

function canTake(c, from, it) {
  if (!c) return false;
  switch (c.t) {
    case 'belt': return from !== c.d && hasRoom(c.q);
    case 'split': return from === opp(c.d) && hasRoom(c.q);
    case 'bridge': { const q = c.lanes[from & 1]; return hasRoom(q) && (!q.length || q[0].f === from); }
    case 'lift': return hasRoom(c.q);
    case 'seller': case 'lab': return true;
    case 'furnace': case 'blast': case 'shaper': if (from !== opp(c.d)) return false; break;
    case 'mixer': if (from === c.d || from === opp(c.d)) return false; break;
    case 'assembler': if (from === c.d) return false; break;
    default: return false;
  }
  return RECIPES[c.r].in.includes(it) && (c.inv[it] || 0) < 2;
}

/* What a tile is ready to hand to its neighbor in direction d, or null. */
function offering(c, d, tick) {
  if (!c) return null;
  const ready = g => g && g.p >= 1 - EPS && g.m !== tick ? g.i : null;
  if (c.t === 'belt' || c.t === 'exit') return c.d === d ? ready(c.q[0]) : null;
  if (c.t === 'bridge') {
    const g = c.lanes[opp(d) & 1][0];
    return g && opp(g.f) === d ? ready(g) : null;
  }
  if (c.t === 'split') return d !== opp(c.d) ? ready(c.q[0]) : null;
  if (c.t === 'drill') return c.d === d && c.out > 0 && c.m !== tick ? c.ore : null;
  if (c.t === 'blast' && byDir(c) === d) return c.by > 0 && c.m2 !== tick ? 'coal' : null;
  if (isProc(c.t)) return c.d === d && c.out.length && c.m !== tick ? c.out[0] : null;
  return null;
}

function createSim(s) {
  const sim = { s, mods: computeMods(s), earned: 0, rp: 0, sold: {} };
  sim.refresh = () => { sim.mods = computeMods(s); };

  function give(r, j, from, it, carry) {
    const c = s.rooms[r][j];
    const g = { i: it, p: carry, f: from, m: s.tick };
    switch (c.t) {
      case 'belt': case 'split': case 'lift': enqueue(c.q, g, beltSpeed(s) * DT); c.last = from; break;
      case 'bridge': enqueue(c.lanes[from & 1], g, beltSpeed(s) * DT); break;
      case 'seller': {
        const m = sim.mods[r][j];
        const v = ITEMS[it].v * (1 + 0.1 * s.rep.market) * (1 + (m ? m.value : 0));
        s.money += v; s.earned += v; sim.earned += v; sim.sold[it] = (sim.sold[it] || 0) + 1;
        if (sim.onSale) sim.onSale(r, j);
        break;
      }
      case 'lab': {
        const m = sim.mods[r][j];
        const v = ITEMS[it].rp * (1 + 0.15 * s.rep.labs) * (1 + (m ? m.rp : 0));
        s.rp += v; sim.rp += v; break;
      }
      default: c.inv[it] = (c.inv[it] || 0) + 1;
    }
  }
  function push(r, i, d, it, carry) {
    const j = nb(i, d);
    if (j < 0) return false;
    const c = s.rooms[r][j], from = opp(d);
    if (!canTake(c, from, it)) return false;
    // Merges take turns: of the waiting feeders, the next side clockwise from the last one served wins.
    if ((c.t === 'belt' || c.t === 'lift') && c.last !== undefined) {
      const rank = side => (side - c.last + 3) & 3;
      for (let side = 0; side < 4; side++) {
        if (side === from || rank(side) >= rank(from) || (c.t === 'belt' && side === c.d)) continue;
        const k = nb(j, side);
        if (k < 0) continue;
        const t = s.rooms[r][k];
        if (offering(t, opp(side), s.tick) === null) continue;
        if (t.t === 'split' && c.t === 'belt' && opp(side) !== t.d && c.d !== opp(side)) continue;
        return false;
      }
    }
    give(r, j, from, it, carry);
    return true;
  }

  sim.step = function () {
    s.tick++;
    const tick = s.tick, step = beltSpeed(s) * DT, src = [];
    for (let r = 0; r < s.rooms.length; r++) {
      const cells = s.rooms[r];
      for (let i = 0; i < N; i++) {
        const c = cells[i];
        if (!c) continue;
        const m = sim.mods[r][i];
        if (c.t === 'drill') {
          const busy = c.out < 2;
          if (busy) {
            c.p += DT * drillRate(s, m);
            if (c.p >= 1 - EPS) {
              c.p = Math.max(0, c.p - 1); c.out++;
              c.acc += m ? m.yield : 0;
              if (c.acc >= 1) { c.acc -= 1; c.out++; }
            }
          }
          c.u += ((busy ? 1 : 0) - c.u) * DT / 12;
          if (c.out > 0) src.push(r, i, 0);
        } else if (isProc(c.t)) {
          const rec = RECIPES[c.r], turbo = c.t === 'blast';
          const ready = () => c.out.length < 2 && !(turbo && c.by >= 2) && rec.in.every(x => c.inv[x] > 0);
          const start = p => { for (const x of rec.in) c.inv[x]--; c.p = p; };
          if (c.p === null && ready()) start(0);
          const busy = c.p !== null;
          if (busy) {
            const inc = DT * craftRate(s, c, m);
            c.p += inc;
            if (c.p >= 1 - EPS) {
              const carry = Math.min(Math.max(0, c.p - 1), inc);
              c.out.push(c.r); s.made[c.r] = (s.made[c.r] || 0) + 1;
              c.acc += m ? m.yield : 0;
              if (c.acc >= 1) { c.acc -= 1; c.out.push(c.r); }
              if (turbo) c.by++; // every turbo melt leaves a lump of coal behind
              c.p = null;
              if (ready()) start(carry);
            }
          }
          c.u += ((busy ? 1 : 0) - c.u) * DT / 12;
          if (c.out.length) src.push(r, i, 0);
          if (turbo && c.by > 0) src.push(r, i, 1);
        } else if (c.t === 'bridge') {
          for (let k = 0; k < 2; k++) {
            const q = c.lanes[k];
            if (!q.length) continue;
            advance(q, step);
            if (q[0].p >= 1 - EPS) src.push(r, i, k);
          }
        } else if (c.q && c.q.length) {
          advance(c.q, step);
          if (c.q[0].p >= 1 - EPS) src.push(r, i, 0);
        }
      }
    }
    const carryOf = g => Math.min(Math.max(0, g.p - 1), step);
    let moved = true;
    while (moved) {
      moved = false;
      for (let n = 0; n < src.length; n += 3) {
        const r = src[n], i = src[n + 1], k = src[n + 2];
        if (r < 0) continue;
        const c = s.rooms[r][i];
        let ok = false;
        if (c.t === 'drill') {
          if (c.out > 0 && c.m !== tick && push(r, i, c.d, c.ore, 0)) { c.out--; c.m = tick; ok = true; }
        } else if (c.t === 'blast' && k === 1) {
          if (c.by > 0 && c.m2 !== tick && push(r, i, byDir(c), 'coal', 0)) { c.by--; c.m2 = tick; ok = true; }
        } else if (isProc(c.t)) {
          if (c.out.length && c.m !== tick && push(r, i, c.d, c.out[0], 0)) { c.out.shift(); c.m = tick; ok = true; }
        } else {
          const q = c.t === 'bridge' ? c.lanes[k] : c.q, g = q[0];
          if (!g || g.p < 1 - EPS || g.m === tick) continue;
          if (c.t === 'belt' || c.t === 'exit') ok = push(r, i, c.d, g.i, carryOf(g));
          else if (c.t === 'bridge') ok = push(r, i, opp(g.f), g.i, carryOf(g));
          else if (c.t === 'split') {
            const outs = [c.d, (c.d + 1) & 3, (c.d + 3) & 3];
            for (let a = 0; a < 3 && !ok; a++) {
              const idx = (c.rr + a) % 3, d = outs[idx], j = nb(i, d);
              if (j < 0) continue;
              const t = s.rooms[r][j];
              // Side outputs only feed belts that lead away from the splitter.
              if (idx > 0 && t && t.t === 'belt' && t.d !== d) continue;
              if (push(r, i, d, g.i, carryOf(g))) { c.rr = (idx + 1) % 3; ok = true; }
            }
          } else if (c.t === 'lift') {
            const e = s.rooms[c.to] && s.rooms[c.to][i];
            if (e && e.t === 'exit' && hasRoom(e.q)) {
              enqueue(e.q, { i: g.i, p: carryOf(g), f: opp(e.d), m: tick }, step); ok = true;
            }
          }
          if (ok) q.shift();
        }
        if (ok) { src[n] = -1; moved = true; }
      }
    }
    // Whatever is still waiting queues up, and each tile keeps track of how blocked it has been.
    for (const cells of s.rooms) for (let i = 0; i < N; i++) {
      const c = cells[i];
      if (!c) continue;
      if (c.t === 'bridge') { for (const q of c.lanes) if (q.length && q[0].p >= 1 - EPS) settle(q); }
      else if (c.q) {
        const stuck = c.q.length > 0 && c.q[0].p >= 1 - EPS;
        if (stuck) settle(c.q);
        track(c, stuck, .4, .25);
      } else if (c.t === 'drill' || isProc(c.t)) {
        const why = blocked(c);
        if (why) c.why = why;
        track(c, why, .3, .15);
        if (c.w !== undefined) c.w += (1 - c.w) * DT / 12;
      }
    }
  };
  sim.run = seconds => { for (let n = Math.round(seconds / DT); n > 0; n--) sim.step(); };
  return sim;
}

/* Steady-state earnings, measured on a copy so the real floor is untouched. */
function project(s, warm = 150, measure = 180) {
  const copy = JSON.parse(JSON.stringify(s));
  const sim = createSim(copy);
  sim.run(warm);
  sim.earned = 0; sim.rp = 0; sim.sold = {};
  sim.run(measure);
  const sold = {};
  for (const k in sim.sold) sold[k] = sim.sold[k] / measure;
  return { money: sim.earned / measure, rp: sim.rp / measure, sold };
}
const awayHours = s => 8 + 4 * s.away.cap;
const awayRate = s => 0.5 + 0.125 * s.away.eff;
function applyAway(s, seconds) {
  const used = Math.min(seconds, awayHours(s) * 3600), p = project(s), eff = awayRate(s);
  const money = p.money * used * eff, rp = p.rp * used * eff;
  s.money += money; s.earned += money; s.rp += rp;
  return { seconds, used, eff, money, rp };
}

function revive(raw) {
  if (!raw || raw.v !== 1 || !Array.isArray(raw.rooms) || !raw.rooms.length || raw.rooms.length > ROOMS.length) return null;
  if (!raw.rooms.every(c => Array.isArray(c) && c.length === N)) return null;
  const base = newState(), pick = Object.assign({}, base.pick, raw.pick);
  const s = Object.assign(base, raw, { pick });
  s.rep = Object.assign({ belt: 0, drill: 0, mach: 0, market: 0, labs: 0 }, raw.rep);
  s.away = Object.assign({ cap: 0, eff: 0 }, raw.away);
  if (!Number.isFinite(s.money) || !Number.isFinite(s.rp) || !Array.isArray(s.staff)) return null;
  const int = (x, max) => Number.isInteger(x) && x >= 0 && x <= max;
  const okStaff = a => a && int(a.rar, RARITY.length - 1) && Array.isArray(a.perks) && a.perks.every(p => p && CAPS[p.k] && Number.isFinite(p.m));
  if (!s.staff.every(okStaff) || !(s.applicants === null || (Array.isArray(s.applicants) && s.applicants.every(okStaff)))) return null;
  // Saves from before belts held queues kept a single item per tile.
  const list = x => Array.isArray(x) ? x : x ? [x] : [];
  const okQueue = q => Array.isArray(q) && q.length <= SLOTS && q.every(g => g && ITEMS[g.i] && Number.isFinite(g.p) && int(g.f, 3));
  for (const cells of s.rooms) for (const c of cells) {
    if (!c) continue;
    if (['belt', 'exit', 'lift', 'split'].includes(c.t)) {
      if (!c.q) { c.q = list(c.item); delete c.item; }
      if (!okQueue(c.q)) return null;
    }
    if (c.t === 'bridge') {
      c.lanes = [0, 1].map(k => list(c.lanes && c.lanes[k]));
      if (!c.lanes.every(okQueue)) return null;
    }
    if (c.t === 'blast') { c.side = c.side === 3 ? 3 : 1; c.by = int(c.by, 2) ? c.by : 0; }
    if (c.t === 'lift' && !(int(c.to, s.rooms.length - 1) && s.rooms[c.to])) return null;
    if (c.t === 'drill' && !DRILL_COST[c.ore]) return null;
    if (isProc(c.t) && !(RECIPES[c.r] && c.inv && Array.isArray(c.out))) return null;
    if (c.t !== 'staff' && c.t !== 'pillar' && c.t !== 'exit' && !BUILD[c.t]) return null;
  }
  return s;
}

const api = {
  W, H, N, DT, DX, DY, opp, nb, ITEMS, RECIPES, BUILD, DRILL_COST, ROOMS, RESEARCH, REPEAT, AWAY, RARITY, PERKS, PITY,
  isProc, newState, newCell, revive, unlocked, oreList, recipeList, price, refundOf, place, remove, setRecipe, setOre, move,
  buyRoom, buyResearch, buyRepeat, repeatCost, buyAway, awayCost, awayHours, awayRate, applyAway,
  recruit, recruitCost, hire, dismiss, promote, benched, staffPos, reachCells, computeMods, makeStaff,
  createSim, project, canTake, beltSpeed, beltRate, drillRate, craftRate,
  SLOTS, GAP, TURBO, family, byDir, flip, blocked, load, efficiency,
};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.FF = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
