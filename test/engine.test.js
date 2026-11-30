const F = require('../src/engine.js');
const assert = require('assert');
const at = (x, y) => y * F.W + x;
const [N_, E, S, Wd] = [0, 1, 2, 3];
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function rich() {
  const s = F.newState();
  s.money = 1e9; s.rooms[0] = new Array(F.N).fill(null);
  for (const t of F.RESEARCH) s.research[t.id] = true;
  return s;
}
const put = (s, x, y, t, d, extra = {}, r = 0) => {
  const res = F.place(s, r, at(x, y), Object.assign({ t, d }, extra));
  assert(res.ok, `${t}@${x},${y}: ${res.err}`);
};
const line = (s, pts, r = 0) => pts.forEach(([x, y, d]) => put(s, x, y, 'belt', d, {}, r));

test('starter line earns the theoretical 2.67/s', () => {
  const p = F.project(F.newState());
  assert(Math.abs(p.money - 4 / 1.5) < 0.1, p.money);
});
test('two-input mixer needs both side ports', () => {
  const s = rich();
  put(s, 0, 1, 'drill', E, { ore: 'iron_ore' }); put(s, 1, 1, 'furnace', E, { r: 'iron_ingot' });
  put(s, 2, 1, 'belt', S); put(s, 2, 2, 'mixer', E, { r: 'steel' });
  put(s, 2, 4, 'drill', N_, { ore: 'coal' }); put(s, 2, 3, 'belt', N_);
  put(s, 3, 2, 'seller', 0);
  const p = F.project(s);
  assert(Math.abs(p.money - 16 * 0.5) < 0.6, 'steel $/s ' + p.money);
});
test('back port of a mixer rejects input', () => {
  const s = rich();
  put(s, 0, 2, 'drill', E, { ore: 'coal' }); put(s, 1, 2, 'mixer', E, { r: 'steel' });
  F.createSim(s).run(10);
  assert.strictEqual(s.rooms[0][at(1, 2)].inv.coal || 0, 0);
});
test('merging belts share evenly', () => {
  const s = rich();
  put(s, 0, 2, 'drill', E, { ore: 'iron_ore' }); line(s, [[1, 2, E], [2, 2, E]]);
  put(s, 2, 0, 'drill', S, { ore: 'copper_ore' }); line(s, [[2, 1, S]]);
  line(s, [[3, 2, E]]); put(s, 4, 2, 'seller', 0);
  s.rooms[0][at(0, 2)].p = 0;
  // saturate: four drills on a single belt
  put(s, 1, 1, 'drill', S, { ore: 'iron_ore' }); put(s, 1, 3, 'drill', N_, { ore: 'iron_ore' });
  put(s, 2, 3, 'drill', N_, { ore: 'copper_ore' });
  const p = F.project(s);
  const cu = p.sold.copper_ore || 0, fe = p.sold.iron_ore || 0;
  assert(cu + fe > 1.9, 'belt capacity ' + (cu + fe));
  assert(cu > 0.4 && fe > 0.4, `starved: cu ${cu} fe ${fe}`);
});
test('splitter divides between outputs', () => {
  const s = rich();
  put(s, 0, 2, 'drill', E, { ore: 'iron_ore' }); put(s, 1, 2, 'split', E);
  put(s, 2, 2, 'seller', 0); put(s, 1, 1, 'belt', N_); put(s, 1, 0, 'lab', 0);
  const p = F.project(s);
  assert(Math.abs(p.sold.iron_ore - 0.5) < 0.05, p.sold.iron_ore);
  assert(p.rp > 0.1);
});
test('splitter ignores a belt that does not lead away', () => {
  const s = rich();
  put(s, 0, 2, 'drill', E, { ore: 'iron_ore' }); put(s, 1, 2, 'split', E); put(s, 2, 2, 'seller', 0);
  put(s, 1, 1, 'belt', E);
  F.createSim(s).run(20);
  assert.strictEqual(s.rooms[0][at(1, 1)].item, null);
});
test('bridge crosses two lines without mixing', () => {
  const s = rich();
  put(s, 0, 2, 'drill', E, { ore: 'iron_ore' }); line(s, [[1, 2, E]]); put(s, 2, 2, 'bridge', 0);
  line(s, [[3, 2, E]]); put(s, 4, 2, 'furnace', E, { r: 'iron_ingot' }); put(s, 5, 2, 'seller', 0);
  put(s, 2, 0, 'drill', S, { ore: 'copper_ore' }); line(s, [[2, 1, S], [2, 3, S]]); put(s, 2, 4, 'seller', 0);
  const p = F.project(s);
  assert(Math.abs(p.sold.iron_ingot - 0.667) < 0.05); assert(Math.abs(p.sold.copper_ore - 1) < 0.05);
});
test('lift moves items between rooms', () => {
  const s = rich(); assert(F.buyRoom(s).ok);
  put(s, 0, 0, 'drill', E, { ore: 'iron_ore' }); put(s, 1, 0, 'lift', E, { to: 1 });
  put(s, 2, 0, 'seller', 0, {}, 1);
  const p = F.project(s);
  assert(Math.abs(p.money - 1) < 0.05, p.money);
  F.remove(s, 1, at(1, 0));
  assert.strictEqual(s.rooms[0][at(1, 0)], null);
});
test('full motor chain produces motors', () => {
  const s = rich();
  put(s, 0, 0, 'drill', E, { ore: 'iron_ore' }); put(s, 1, 0, 'furnace', E, { r: 'iron_ingot' });
  put(s, 2, 0, 'shaper', E, { r: 'plate' }); put(s, 3, 0, 'shaper', E, { r: 'gear' }); line(s, [[4, 0, S]]);
  put(s, 4, 1, 'mixer', E, { r: 'motor' });
  put(s, 0, 2, 'drill', E, { ore: 'copper_ore' }); put(s, 1, 2, 'furnace', E, { r: 'copper_ingot' });
  put(s, 2, 2, 'shaper', E, { r: 'wire' }); line(s, [[3, 2, E], [4, 2, N_]]);
  put(s, 5, 1, 'seller', 0);
  const p = F.project(s);
  assert(Math.abs(p.sold.motor - 0.333) < 0.04, 'motors/s ' + p.sold.motor);
});
test('removal refunds exactly what was paid', () => {
  const s = rich(); const m = s.money;
  put(s, 0, 0, 'drill', E, { ore: 'iron_ore' }); put(s, 1, 0, 'drill', E, { ore: 'iron_ore' });
  put(s, 2, 0, 'mixer', E, { r: 'steel' });
  F.remove(s, 0, at(0, 0)); F.remove(s, 0, at(1, 0)); F.remove(s, 0, at(2, 0));
  assert.strictEqual(s.money, m);
});
test('staff boost only tiles in reach', () => {
  const s = rich();
  put(s, 0, 0, 'drill', E, { ore: 'iron_ore' }); put(s, 1, 0, 'seller', 0);
  const before = F.project(s).money;
  s.staff.push({ id: 99, name: 'T', rar: 0, perks: [{ k: 'speed', t: 'drill', m: 0.5 }], paid: 0 });
  put(s, 5, 5, 'staff', 0, { sid: 99 });
  assert(Math.abs(F.project(s).money - before) < 0.02);
  put(s, 0, 1, 'staff', 0, { sid: 99 });
  assert.strictEqual(s.rooms[0][at(5, 5)], null, 'staff moved, not cloned');
  assert(F.project(s).money > before * 1.4);
});
test('yield perk adds output without extra input', () => {
  const s = F.newState();
  s.staff.push({ id: 99, name: 'T', rar: 0, perks: [{ k: 'yield', t: 'furnace', m: 0.2 }], paid: 0 });
  const before = F.project(s).money;
  put(s, 3, 2, 'staff', 0, { sid: 99 });
  assert(F.project(s).money > before * 1.15);
});
test('recruit, pity, promote, dismiss', () => {
  const s = rich();
  for (let k = 1; k <= 16; k++) {
    assert(F.recruit(s).ok); assert(!F.recruit(s).ok, 'must choose first');
    if (k % F.PITY === 0) assert(s.applicants.some(a => a.rar >= 2), 'pity');
    F.hire(s, 0);
  }
  for (let k = 0; k < 3; k++) s.staff.push(F.makeStaff(s, 0, Math.random));
  const n = s.staff.length; const r = F.promote(s, 0);
  assert(r.ok && r.staff.rar === 1 && s.staff.length === n - 2);
  assert(F.dismiss(s, r.staff.id).ok);
});
test('away earnings are capped and scaled', () => {
  const s = F.newState(); const r = F.applyAway(s, 100 * 3600);
  assert.strictEqual(r.used, 8 * 3600); assert(Math.abs(r.money - 8 * 3600 * 0.5 * 8 / 3) < 8 * 3600 * 0.08);
});
test('save round trip, junk rejected', () => {
  const s = F.newState(); F.createSim(s).run(30);
  assert(F.revive(JSON.parse(JSON.stringify(s)))); assert.strictEqual(F.revive({ v: 1, rooms: [] }), null);
  assert.strictEqual(F.revive(null), null);
});
test('research tree is fully reachable and every recipe is satisfiable', () => {
  const s = F.newState(); s.rp = 1e9;
  let progress = true;
  while (progress) { progress = false; for (const t of F.RESEARCH) if (F.buyResearch(s, t.id).ok) progress = true; }
  assert(F.RESEARCH.every(t => s.research[t.id]));
  for (const t of F.RESEARCH) {
    const have = F.newState(); const need = id => { have.research[id] = true; F.RESEARCH.find(x => x.id === id).req.forEach(need); };
    need(t.id);
    const outs = new Set(F.oreList(have));
    ['furnace', 'shaper', 'mixer', 'assembler'].forEach(m => F.recipeList(have, m).forEach(r => outs.add(r)));
    for (const r of t.recipes) {
      for (const i of F.RECIPES[r].in) assert(outs.has(i), `${t.id}: ${r} needs ${i}, not unlocked by its prerequisites`);
      assert(F.unlocked(have, F.RECIPES[r].m), `${t.id}: ${r} needs machine ${F.RECIPES[r].m}`);
    }
  }
});
test('every recipe adds value', () => {
  for (const [k, r] of Object.entries(F.RECIPES)) {
    const cost = r.in.reduce((t, i) => t + F.ITEMS[i].v, 0);
    assert(F.ITEMS[k].v > cost * 2, `${k}: ${F.ITEMS[k].v} vs ${cost}`);
  }
});
test('projection is fast enough for a full factory', () => {
  const s = rich(); for (let k = 0; k < 4; k++) F.buyRoom(s);
  s.rooms.forEach((cells, r) => { for (let y = 0; y < F.H; y++) {
    if (!cells[at(0, y)]) put(s, 0, y, 'drill', E, { ore: 'iron_ore' }, r);
    for (let x = 1; x < 6; x++) if (!cells[at(x, y)]) put(s, x, y, 'belt', E, {}, r);
    if (!cells[at(6, y)]) put(s, 6, y, 'seller', 0, {}, r);
  } });
  const t = Date.now(); F.project(s); const ms = Date.now() - t;
  console.log('   projection ms (5 full rooms):', ms); assert(ms < 1500);
});
test('every item has a well formed 10 x 10 sprite', () => {
  const A = require('../src/art.js'), known = new Set('.omldwkysbr');
  for (const [k, item] of Object.entries(F.ITEMS)) {
    const rows = A.SHAPES[item.shape];
    assert(rows, `${k}: no sprite for shape ${item.shape}`);
    assert.strictEqual(rows.length, 10, item.shape);
    for (const row of rows) { assert.strictEqual(row.length, 10, `${item.shape}: "${row}"`); for (const ch of row) assert(known.has(ch), `${item.shape}: unknown pixel ${ch}`); }
    assert(/^#[0-9a-f]{6}$/i.test(item.c), `${k}: colour must be #rrggbb`);
  }
  for (const rows of [A.COIN, A.FLASK]) { assert.strictEqual(rows.length, 10); rows.forEach(r => assert.strictEqual(r.length, 10, r)); }
  for (const rows of Object.values(A.ICONS)) { assert.strictEqual(rows.length, 12); rows.forEach(r => assert.strictEqual(r.length, 12, r)); }
  A.PERSON.forEach(r => assert.strictEqual(r.length, 14, r));
});
test('goods follow the drawn belt from edge to edge', () => {
  const A = require('../src/art.js'), T = A.T;
  const edge = d => [T / 2 + F.DX[d] * T / 2, T / 2 + F.DY[d] * T / 2];
  for (let f = 0; f < 4; f++) for (let o = 0; o < 4; o++) {
    if (f === o) continue;
    for (const [p, side] of [[0, f], [1, o]]) A.pathPoint(f, o, p).forEach((v, k) => assert(Math.abs(v - edge(side)[k]) < 1e-6, `${f}>${o} at ${p}`));
    for (let p = 0; p <= 1; p += .1) { const [x, y] = A.pathPoint(f, o, p); assert(A.measure(f, o, x, y)[0] < 1e-6, `${f}>${o} leaves the belt`); }
  }
});
console.log(passed, 'tests passed');
