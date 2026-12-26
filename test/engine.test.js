const F = require('../src/engine.js');
const FW = require('../src/words.js');
const assert = require('assert');
const fs = require('fs'), path = require('path');
const [N_, E, S, Wd] = [0, 1, 2, 3];
const at = (x, y, r = 0) => y * F.ROOMS[r].w + x;
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
/* Everything unlocked, but none of the research or milestones that add a bonus, so rates stay at their base. */
function rich(rooms = 1) {
  const s = F.newState(); s.pressures = ['purity']; // purity on at level 0, as in a save from before it moved to prestige 1
  s.money = 1e15; s.rooms = [F.emptyRoom(0)];
  for (const t of F.RESEARCH) if (!t.bonus) s.research[t.id] = true;
  for (const m of F.MILESTONES) if (!m.gives.bonus && m.gives.set === undefined) s.mile[m.id] = 1;
  s.sale = false; // and no lift sale: prices at their base
  while (s.rooms.length < rooms) assert(F.buyRoom(s).ok);
  s.money = 1e9; // enough for anything a test builds, small enough to count cents
  return unheld(s);
}
// A run with Charters on waits for its first pick; an empty charter in force lets a test's floor run as it would without.
function unheld(s) { s.charter = { now: [], left: 1e9, term: 1e9, len: 3, offer: null, rolls: 0 }; return s; }
const flat = o => Object.values(o).every(v => !v);
const put = (s, x, y, t, d, extra = {}, r = 0) => {
  const res = F.place(s, r, at(x, y, r), Object.assign({ t, d }, extra));
  assert(res.ok, `${t}@${x},${y} in room ${r}: ${res.err}`);
};
const cell = (s, x, y, r = 0) => s.rooms[r][at(x, y, r)];
/* A big machine only runs with every input edge fed: put a belt pointing in beside each open edge that has nothing on it. */
function wire(s, x, y, r = 0) {
  const a = at(x, y, r), cells = s.rooms[r];
  for (const { j, side, kind } of F.footPorts(cells, r, a)) { const k = F.nb(r, j, side); if (kind === 'in' && !cells[k]) put(s, k % F.ROOMS[r].w, (k / F.ROOMS[r].w) | 0, 'belt', (side + 2) & 3, {}, r); }
}
const line = (s, pts, r = 0) => pts.forEach(([x, y, d]) => put(s, x, y, 'belt', d, {}, r));
// An ore purchaser, optionally already on a better contract.
const dig = (s, x, y, d, ore = 'iron_ore', g = 0, r = 0) => { put(s, x, y, 'buyer', d, { ore }, r); cell(s, x, y, r).g = g; };
const near = (a, b, tol, msg) => assert(Math.abs(a - b) <= tol, `${msg || ''} got ${a}, wanted ${b} ± ${tol}`);
const goods = (id, pu) => ({ i: id, pu, p: 1, f: Wd, m: 0 });
// The looks in play are all first looks; this makes Stardust one that isn't, for the length of fn, to test the gate.
const notFirst = fn => { const k = FW.SKINS.find(x => x.id === 'stardust'); k.first = false; try { return fn(); } finally { k.first = true; } };
const seeded = (n = 1) => () => { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646; };

/* ---------- basics ---------- */
test('starter line sells what one iron smelter makes, for about $2 a second', () => {
  const p = F.project(F.newState());
  near(p.sold.iron_ingot, 0.5, 0.02);
  near(p.money, 2, 0.15);
});
test('measuring a layout twice gives the same answer, in one go or in slices', () => {
  const s = F.newState(), whole = F.project(s), step = F.projector(s);
  let sliced = null, calls = 0;
  while (!sliced) { sliced = step(97); calls++; assert(calls < 100); }
  assert(calls > 10);
  assert.deepStrictEqual(sliced, whole);
  assert.strictEqual(s.money, F.newState().money, 'the real floor is untouched');
});

/* ---------- ore purchasers and purity ---------- */
function purities(s, ticks) {
  const sim = F.createSim(s), seen = [];
  for (let n = 0; n < ticks; n++) {
    sim.step();
    for (const c of s.rooms[0]) if (c && c.t === 'buyer') seen.push(...c.out);
    for (const c of s.rooms[0]) if (c && c.q) seen.push(...c.q.map(g => g.pu));
  }
  return seen;
}
test('a purchaser delivers within its contract range, and upgrades raise it', () => {
  const s = rich(); dig(s, 0, 0, E); line(s, [[1, 0, E]]); put(s, 2, 0, 'seller', 0);
  assert.deepStrictEqual(F.purityRange(s, 0), [20, 50]);
  let seen = purities(s, 2000);
  assert(Math.min(...seen) >= 20 && Math.max(...seen) <= 50, 'range ' + Math.min(...seen) + '-' + Math.max(...seen));
  assert(Math.min(...seen) < 25 && Math.max(...seen) > 45, 'uses the whole range');
  for (let g = 1; g <= F.MAX_GRADE; g++) assert(F.upgradeBuyer(s, 0, at(0, 0)).ok);
  assert(!F.upgradeBuyer(s, 0, at(0, 0)).ok);
  const range = F.purityRange(s, F.MAX_GRADE);
  cell(s, 1, 0).q = []; cell(s, 0, 0).out = [];
  seen = purities(s, 2000);
  assert(Math.min(...seen) >= range[0] && Math.max(...seen) <= range[1]);
  assert(range[0] >= 70, 'the best contract satisfies the pickiest machine');
});
test('better suppliers raise every contract, never past 100%', () => {
  const s = rich(); s.rep.assay = 8;
  assert.deepStrictEqual(F.purityRange(s, 0), [36, 66]);
  assert.deepStrictEqual(F.purityRange(s, F.MAX_GRADE), [100, 100]);
});
test('purchasers cost more each, and removal refunds purchase and upgrades exactly', () => {
  const s = rich(); const m = s.money;
  assert.strictEqual(F.price(s, 'buyer', 'iron_ore'), 25);
  dig(s, 0, 0, E); assert.strictEqual(F.price(s, 'buyer', 'iron_ore'), 29);
  dig(s, 1, 0, E); put(s, 2, 0, 'converter', E); put(s, 3, 0, 'sorter', E);
  assert(F.upgradeBuyer(s, 0, at(0, 0)).ok); assert(F.upgradeBuyer(s, 0, at(0, 0)).ok);
  for (const x of [0, 1, 2, 3]) assert(F.remove(s, 0, at(x, 0)).ok);
  assert.strictEqual(s.money, m);
});
test('purity sets the sale price, and sellers pay it', () => {
  const s = rich();
  near(F.saleValue(s, 'iron_ingot', 35, null), 4, 1e-9);
  near(F.saleValue(s, 'iron_ingot', 100, null) / F.saleValue(s, 'iron_ingot', 35, null), 2.3, 1e-9);
  for (const pu of [20, 90]) {
    const t = rich(); line(t, [[0, 0, E]]); put(t, 1, 0, 'seller', 0); cell(t, 0, 0).q = [goods('gear', pu)];
    const before = t.money; F.createSim(t).step();
    near(t.money - before, F.saleValue(t, 'gear', pu, null), 1e-6);
  }
});
test('products are as pure as the average of every good that went in, byproducts dirtier', () => {
  const s = rich(); put(s, 1, 1, 'converter', E); // 2 iron ingots and 1 coal make a steel
  cell(s, 1, 1).inv = { iron_ingot: [80, 80, 80, 80], coal: [40, 40] };
  const sim = F.createSim(s); sim.run(10);
  const c = cell(s, 1, 1);
  assert.deepStrictEqual(c.out, [67, 67], '(80 + 80 + 40) / 3');
  assert.deepStrictEqual(c.by, [40], 'one slag per two steel, at 0.6 of the purity');
});
test('sorter sends goods at or above its mark ahead, the rest aside', () => {
  const s = rich();
  dig(s, 0, 2, E, 'iron_ore', 1); line(s, [[1, 2, E]]); put(s, 2, 2, 'sorter', E, { mode: 'purity', min: 55, side: 1 });
  line(s, [[3, 2, E], [4, 2, E], [2, 3, S], [2, 4, S]]); // dead ends, so goods stay visible
  F.createSim(s).run(60);
  const ahead = [...cell(s, 3, 2).q, ...cell(s, 4, 2).q].map(g => g.pu), aside = [...cell(s, 2, 3).q, ...cell(s, 2, 4).q].map(g => g.pu);
  assert(ahead.length && ahead.every(p => p >= 55), 'ahead ' + ahead);
  assert(aside.length && aside.every(p => p < 55), 'aside ' + aside);
});
test('a smart sorter sends everything aside once it backs up; a plain one waits', () => {
  const run = smart => {
    const s = rich(); dig(s, 0, 2, E); put(s, 1, 2, 'sorter', E, { mode: 'item', item: 'iron_ore', side: 1 });
    line(s, [[2, 2, E], [3, 2, E]]); put(s, 1, 3, 'seller', 0); // ahead dead-ends; aside sells
    if (smart) assert(F.setSmart(s, 0, at(1, 2), true).ok);
    const sim = F.createSim(s); sim.run(120);
    return { s, sold: sim.sold.iron_ore || 0 };
  };
  const plain = run(false), smart = run(true);
  assert(!plain.sold, 'plain: every good matches, so nothing goes aside');
  assert(smart.sold > 50, 'smart: sells once the line ahead is full, got ' + smart.sold);
  assert(cell(smart.s, 3, 2).q.length > 0, 'it still sorted ahead first');
  const t = rich(); delete t.research.sensing; delete t.research.balance; put(t, 1, 2, 'sorter', E);
  assert(!F.setSmart(t, 0, at(1, 2), true).ok, 'not before Clog sensing');
  const back = F.revive(JSON.parse(JSON.stringify(smart.s))).rooms[0][at(1, 2)];
  assert.strictEqual(back.smart, true, 'kept in saves');
});
test('sorter splits a stream in the expected proportion and can be retuned', () => {
  const s = rich();
  dig(s, 0, 2, E, 'iron_ore', 1); put(s, 1, 2, 'sorter', E, { mode: 'purity', min: 55, side: 3 }); put(s, 2, 2, 'seller', 0); put(s, 1, 1, 'lab', 0);
  const p = F.project(s, 30, 600);
  near(p.sold.iron_ore, 1 * 8 / 29, 0.05, 'share at 55%+ of a 34-62 contract'); // 55..62 of 34..62
  assert(F.setMin(s, 0, at(1, 2), 40).ok); assert.strictEqual(s.pick.sorter, 40);
  assert(F.project(s, 30, 600).sold.iron_ore > 0.65);
  assert(!F.setMin(s, 0, at(1, 2), 41).ok);
  assert(F.flip(s, 0, at(1, 2)).ok); assert.strictEqual(F.sideDir(cell(s, 1, 2)), S);
});
test('a picky machine refuses impure goods, says so, and takes pure ones', () => {
  const s = rich(); put(s, 1, 0, 'belt', S); put(s, 1, 1, 'etcher', E);
  cell(s, 1, 0).q = [goods('wire', 20)]; cell(s, 1, 0).q[0].f = N_;
  const sim = F.createSim(s); sim.run(6);
  const m = cell(s, 1, 1);
  assert.strictEqual(m.rejPu, 20); assert.strictEqual(m.rejIt, 'wire'); assert(s.tick - m.rej <= 1, 'still being refused');
  assert.strictEqual(cell(s, 1, 0).q.length, 1); assert(cell(s, 1, 0).clogged, 'the line backs up');
  cell(s, 1, 0).q[0].pu = 40; sim.run(2);
  assert.deepStrictEqual(m.inv.wire, [40]);
});

/* ---------- ports ---------- */
test('a two-input machine takes goods from its sides only', () => {
  const s = rich(); line(s, [[1, 2, E]]); put(s, 2, 2, 'etcher', E);
  cell(s, 1, 2).q = [goods('wire', 50)];
  F.createSim(s).run(5);
  assert.deepStrictEqual(cell(s, 2, 2).inv, {}, 'nothing from behind');
  assert.deepStrictEqual([0, 1, 2, 3].map(d => F.takesFrom({ t: 'etcher', d: E }, d)), [true, false, true, false]);
});
test('one input comes from behind, three from behind and both sides', () => {
  assert.deepStrictEqual([0, 1, 2, 3].map(d => F.takesFrom({ t: 'smelter', d: E }, d)), [false, false, false, true]);
  assert.deepStrictEqual([0, 1, 2, 3].map(d => F.takesFrom({ t: 'motorshop', d: E }, d)), [true, false, true, true]);
});
test('byproduct ports sit where goods do not come in', () => {
  for (const [t, m] of Object.entries(F.MACHINES)) for (let d = 0; d < 4; d++) for (const side of [1, 3]) {
    if (F.fixedPorts(t)) continue; // its byproduct has a port of its own (PORTS)
    const c = F.newCell(t, d, { side }), by = F.byDir(c);
    if (!m.by) { assert.strictEqual(by, -1); assert.strictEqual(F.outDirs(c).length, 1); continue; }
    assert(by !== d && !F.takesFrom(c, by), `${t}: byproduct port ${by} facing ${d}`);
    assert(F.portsOf(t) < 3, `${t}: no room for a byproduct port`);
    assert.strictEqual(F.hasSide(t), F.portsOf(t) === 1);
  }
});

/* ---------- logistics ---------- */
test('merging belts share evenly', () => {
  const s = rich();
  dig(s, 0, 2, E); line(s, [[1, 2, E], [2, 2, E]]);
  dig(s, 2, 0, S, 'copper_ore'); line(s, [[2, 1, S], [3, 2, E]]); put(s, 4, 2, 'seller', 0);
  dig(s, 1, 1, S); dig(s, 1, 3, N_); dig(s, 2, 3, N_, 'copper_ore'); // saturate one belt
  const p = F.project(s);
  const cu = p.sold.copper_ore || 0, fe = p.sold.iron_ore || 0, cap = F.beltRate(s);
  near(cu + fe, cap, 0.05, 'belt carries');
  assert(cu > 0.4 && fe > 0.4, `starved: cu ${cu} fe ${fe}`);
});
test('splitter divides between outputs', () => {
  const s = rich(); dig(s, 0, 2, E); put(s, 1, 2, 'split', E);
  put(s, 2, 2, 'seller', 0); put(s, 1, 1, 'belt', N_); put(s, 1, 0, 'lab', 0);
  const p = F.project(s);
  near(p.sold.iron_ore, 0.5, 0.05); assert(p.rp > 0.01);
});
/* One purchaser into a splitter at (2,4), with a smelter and seller on a branch above and below.
   Each branch turns on the very first tile, the way a quick drag out of the splitter draws it. */
function twin(s, facing = E) {
  dig(s, 0, 4, E); line(s, [[1, 4, E]]); put(s, 2, 4, 'split', facing);
  for (const y of [3, 5]) { line(s, [[2, y, E], [3, y, E]]); put(s, 4, y, 'smelter', E); line(s, [[5, y, E]]); put(s, 6, y, 'seller', 0); }
}
const outs = (s, x, y) => F.splitLinks(s.rooms[0], 0, at(x, y)).outs;
const ins = (s, x, y) => F.splitLinks(s.rooms[0], 0, at(x, y)).ins;
test('one purchaser feeds two smelters through a splitter, whichever way it was placed', () => {
  for (const facing of [N_, E, S, Wd]) {
    const s = rich(); twin(s, facing);
    assert.deepStrictEqual(ins(s, 2, 4), [Wd]);
    assert.deepStrictEqual(outs(s, 2, 4), [N_, S]);
    const p = F.project(s);
    near(p.sold.iron_ingot, 1, 0.03, 'both smelters flat out');
    const sim = F.createSim(s); sim.run(60);
    for (const y of [3, 5]) assert(F.load(cell(s, 4, y)) > 0.9, `smelter ${y} load ${F.load(cell(s, 4, y))}`);
  }
});
test('a splitter takes its supply from any side and ignores sides with nothing on them', () => {
  const s = rich(); dig(s, 3, 0, S); line(s, [[3, 1, S]]); put(s, 3, 2, 'split', E);
  line(s, [[2, 2, Wd]]); put(s, 1, 2, 'seller', 0); line(s, [[4, 2, E]]); put(s, 5, 2, 'lab', 0);
  assert.deepStrictEqual(ins(s, 3, 2), [N_]);
  assert.deepStrictEqual(outs(s, 3, 2), [E, Wd]);
  const p = F.project(s);
  near(p.sold.iron_ore, 0.5, 0.02, 'half each, nothing held for the empty side'); assert(p.rp > 0.01);
});
test('a splitter shares between three connected sides, and feeds fixtures right beside it', () => {
  const s = rich(); dig(s, 0, 2, E); put(s, 1, 2, 'split', E);
  put(s, 2, 2, 'seller', 0); put(s, 1, 1, 'seller', 0); put(s, 1, 3, 'lab', 0);
  assert.deepStrictEqual(outs(s, 1, 2), [N_, E, S]);
  const sim = F.createSim(s), sales = [];
  sim.onSale = (r, i) => sales.push(i);
  sim.run(120);
  const up = sales.filter(i => i === at(1, 1)).length, on = sales.filter(i => i === at(2, 2)).length;
  assert(Math.abs(up - on) <= 1 && up > 35, `${up} and ${on}`);
});
test('a full branch passes its share to the others', () => {
  const s = rich(); delete s.research.sensing; delete s.research.balance; // a plain splitter, before routing research
  dig(s, 0, 2, E); put(s, 1, 2, 'split', E);
  line(s, [[1, 1, N_]]); // leads nowhere, so it fills up
  put(s, 2, 2, 'seller', 0);
  near(F.project(s).sold.iron_ore, 1, 0.02);
  F.createSim(s).run(20);
  assert.strictEqual(cell(s, 1, 1).q.length, F.SLOTS);
});
test('a splitter\'s front good is drawn heading for the side it really takes, never a full one', () => {
  for (const [full, drop] of [[false, []], [true, ['sensing', 'balance']], [true, ['balance']], [true, []]]) {
    const s = rich(); for (const k of drop) delete s.research[k];
    dig(s, 2, 0, S); line(s, [[2, 1, S]]); put(s, 2, 2, 'split', E); // fed from the top
    if (full) line(s, [[1, 2, Wd], [0, 2, N_], [0, 1, N_]]); // leads nowhere, so it fills up
    else { line(s, [[1, 2, Wd]]); put(s, 0, 2, 'seller', 0); }
    line(s, [[3, 2, E]]); put(s, 4, 2, 'seller', 0);
    const sim = F.createSim(s), sp = cell(s, 2, 2), sides = { [Wd]: cell(s, 1, 2).q, [E]: cell(s, 3, 2).q };
    sim.run(30);
    const went = { [Wd]: 0, [E]: 0 };
    for (let n = 0; n < 300; n++) {
      const front = sp.q[0], aim = front && F.splitAim(s, 0, at(2, 2)), before = new Set([...sides[Wd], ...sides[E]]);
      sim.step();
      if (!front || sp.q.includes(front)) continue;
      const side = [Wd, E].find(d => sides[d].some(g => !before.has(g)));
      assert.strictEqual(aim, side, `drawn heading ${aim}, went ${side}`);
      went[side]++;
    }
    if (full) assert(went[Wd] === 0 && went[E] > 25, JSON.stringify(went));
    else assert(Math.abs(went[Wd] - went[E]) <= 1 && went[E] > 12, JSON.stringify(went));
  }
});
test('a line queuing for a busy machine is told apart from one that has stopped', () => {
  const state = (tail, x = 1, y = 1) => {
    const s = rich(); dig(s, 0, 1, E); line(s, [[1, 1, E]]); tail(s);
    F.createSim(s).run(60);
    const c = cell(s, x, y); return c.stopped ? 'stopped' : c.clogged ? 'queuing' : 'clear';
  };
  const busy = s => { put(s, 2, 1, 'smelter', E); line(s, [[3, 1, E]]); put(s, 4, 1, 'seller', 0); }; // ore comes faster than it smelts
  assert.strictEqual(state(busy), 'queuing', 'behind a busy smelter');
  assert.strictEqual(state(() => {}), 'stopped', 'leads nowhere');
  assert.strictEqual(state(s => { put(s, 2, 1, 'smelter', E); line(s, [[3, 1, E], [4, 1, E]]); }), 'stopped', 'the smelter has stopped: its output leads nowhere');
  assert.strictEqual(state(s => { put(s, 2, 1, 'press', E); put(s, 3, 1, 'seller', 0); }), 'stopped', 'into a machine that cannot use it');
  assert.strictEqual(state(s => { put(s, 2, 1, 'bridge', 0); put(s, 3, 1, 'smelter', E); line(s, [[4, 1, E]]); put(s, 5, 1, 'seller', 0); }), 'queuing', 'through a bridge');
  // A splitter with one branch stopped and one queuing is only queuing, and so is the line into it.
  const fork = s => { put(s, 2, 1, 'split', E); line(s, [[2, 0, N_]]); put(s, 3, 1, 'smelter', E); line(s, [[4, 1, E]]); put(s, 5, 1, 'seller', 0); };
  assert.strictEqual(state(fork), 'queuing');
  assert.strictEqual(state(fork, 2, 1), 'queuing', 'the splitter');
  assert.strictEqual(state(fork, 2, 0), 'stopped', 'its dead-end branch');
});
test('a splitter leaves alone a belt that is only passing by', () => {
  const s = rich(); dig(s, 0, 2, E); put(s, 1, 2, 'split', E); put(s, 2, 2, 'seller', 0);
  dig(s, 0, 1, E, 'copper_ore'); line(s, [[1, 1, E]]); put(s, 2, 1, 'lab', 0); // runs past the splitter's top
  assert.deepStrictEqual(outs(s, 1, 2), [E]);
  const p = F.project(s);
  near(p.sold.iron_ore, 1, 0.02); assert(!p.sold.copper_ore);
});
test('a belt or purchaser pointing into a splitter is an input, and two inputs take turns', () => {
  const s = rich(); dig(s, 0, 2, E); dig(s, 1, 0, S, 'copper_ore'); line(s, [[1, 1, S]]); put(s, 1, 2, 'split', E);
  dig(s, 1, 3, N_); line(s, [[2, 2, E]]); put(s, 3, 2, 'seller', 0);
  assert.deepStrictEqual(ins(s, 1, 2), [N_, S, Wd]);
  assert.deepStrictEqual(outs(s, 1, 2), [E]);
  const sold = F.project(s).sold;
  near(sold.iron_ore + sold.copper_ore, F.beltRate(s), 0.05, 'outlet is full');
  assert(sold.copper_ore > 0.6, 'copper starved: ' + sold.copper_ore);
});
test('splitters in a row pass goods onward and never back', () => {
  const s = rich(); dig(s, 0, 2, E); put(s, 1, 2, 'split', E); put(s, 2, 2, 'split', E); put(s, 3, 2, 'split', E);
  for (const x of [1, 2, 3]) put(s, x, 1, 'seller', 0);
  assert.deepStrictEqual(outs(s, 1, 2), [N_, E]);
  assert.deepStrictEqual(outs(s, 2, 2), [N_, E]);
  assert.deepStrictEqual(outs(s, 3, 2), [N_]);
  assert.deepStrictEqual(ins(s, 2, 2), [Wd]);
  const sim = F.createSim(s), sales = [0, 0, 0, 0];
  sim.onSale = (r, i) => sales[i % 7]++;
  sim.run(120);
  assert(sales[1] > sales[2] && sales[2] >= sales[3] && sales[3] > 20, sales.join(' '));
  near(sales[1] + sales[2] + sales[3], 120, 4);
});
test('a splitter hands its supply to a neighbour that has its own, if only the neighbour has branches', () => {
  const s = rich(); dig(s, 0, 2, E); put(s, 1, 2, 'split', E); put(s, 2, 2, 'split', E); dig(s, 2, 3, N_, 'copper_ore');
  put(s, 2, 1, 'seller', 0); put(s, 3, 2, 'seller', 0);
  assert.deepStrictEqual(outs(s, 1, 2), [E]); assert.deepStrictEqual(outs(s, 2, 2), [N_, E]);
  assert.deepStrictEqual(ins(s, 2, 2), [S, Wd]);
  const p = F.project(s);
  near(p.sold.iron_ore, 1, 0.03); near(p.sold.copper_ore, 1, 0.03);
});
test('two supplied splitters with a branch each keep to themselves', () => {
  const s = rich(); dig(s, 0, 2, E); put(s, 1, 2, 'split', E); put(s, 2, 2, 'split', E); dig(s, 3, 2, Wd, 'copper_ore');
  put(s, 1, 1, 'seller', 0); put(s, 2, 1, 'seller', 0);
  assert.deepStrictEqual(outs(s, 1, 2), [N_]); assert.deepStrictEqual(outs(s, 2, 2), [N_]);
  near(F.project(s).sold.iron_ore, 1, 0.03);
});
test('no arrangement of splitters passes goods round in a circle', () => {
  let seed = 7; const roll = n => { seed = (seed * 48271) % 2147483647; return seed % n; };
  for (let trial = 0; trial < 400; trial++) {
    const s = rich(), cells = s.rooms[0], w = F.ROOMS[0].w;
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
      const pick = roll(10);
      if (pick < 5) cells[at(x, y)] = F.newCell('split', 0);
      else if (pick === 5) cells[at(x, y)] = F.newCell('buyer', roll(4), { ore: 'iron_ore' });
      else if (pick === 6) cells[at(x, y)] = F.newCell('belt', roll(4));
      else if (pick === 7) cells[at(x, y)] = F.newCell('seller', 0);
      else if (pick === 8) cells[at(x, y)] = F.newCell('bridge', 0);
    }
    const next = i => F.splitLinks(cells, 0, i).outs.map(d => {
      let j = F.nb(0, i, d); while (j >= 0 && cells[j] && cells[j].t === 'bridge') j = F.nb(0, j, d);
      return j;
    }).filter(j => cells[j] && cells[j].t === 'split');
    const state = new Map(), walk = i => {
      assert(state.get(i) !== 1, `circle in trial ${trial} at ${i % w},${(i / w) | 0}`);
      if (state.get(i)) return;
      state.set(i, 1); next(i).forEach(walk); state.set(i, 2);
    };
    cells.forEach((c, i) => { if (c && c.t === 'split') walk(i); });
    F.createSim(s).run(5);
  }
});
test('a floor packed with splitters is still quick to measure', () => {
  const s = rich(5), cells = s.rooms[4];
  cells.forEach((c, i) => { if (!c) cells[i] = F.newCell('split', 0); });
  const first = cells.findIndex(c => c.t === 'split'); cells[first] = F.newCell('buyer', 1, { ore: 'iron_ore' });
  const t = Date.now(), sim = F.createSim(s); sim.run(10);
  console.log(`   10 s of ${cells.filter(c => c.t === 'split').length} touching splitters: ${Date.now() - t} ms`);
  assert(Date.now() - t < 5000);
});
test('splitters with no supply do nothing', () => {
  const s = rich(); put(s, 1, 2, 'split', E); put(s, 2, 2, 'split', E);
  assert.deepStrictEqual(outs(s, 1, 2), []); assert.deepStrictEqual(outs(s, 2, 2), []);
  F.createSim(s).run(5);
});
test('a splitter connects through bridges in both directions', () => {
  const s = rich(); dig(s, 0, 2, E); put(s, 1, 2, 'bridge', 0); put(s, 2, 2, 'split', E);
  put(s, 3, 2, 'bridge', 0); put(s, 4, 2, 'seller', 0); put(s, 2, 1, 'seller', 0);
  assert.deepStrictEqual(ins(s, 2, 2), [Wd]);
  assert.deepStrictEqual(outs(s, 2, 2), [N_, E]);
  near(F.project(s).sold.iron_ore, 1, 0.03);
});
test('bridge crosses two lines without mixing', () => {
  const s = rich();
  dig(s, 0, 2, E); line(s, [[1, 2, E]]); put(s, 2, 2, 'bridge', 0);
  line(s, [[3, 2, E]]); put(s, 4, 2, 'smelter', E); put(s, 5, 2, 'seller', 0);
  dig(s, 2, 0, S, 'copper_ore'); line(s, [[2, 1, S], [2, 3, S]]); put(s, 2, 4, 'seller', 0);
  const p = F.project(s);
  near(p.sold.iron_ingot, 0.5, 0.05); near(p.sold.copper_ore, 1, 0.05);
});
test('bridge tracks queues and stops independently on each lane', () => {
  const s = rich();
  dig(s, 1, 2, E); put(s, 2, 2, 'bridge', 0); put(s, 3, 2, 'press', E);
  dig(s, 2, 1, S); put(s, 2, 3, 'smelter', S); put(s, 2, 4, 'seller', N_);
  const bridge = cell(s, 2, 2), layout = F.layoutSig(bridge);
  const sim = F.createSim(s); sim.run(90);
  assert(bridge.laneTraffic[0].clogged && !bridge.laneTraffic[0].stopped, 'the underpass queues at the slow smelter');
  assert(bridge.laneTraffic[1].stopped, 'the deck stops at the wrong machine');
  assert.strictEqual(F.layoutSig(bridge), layout);
  const saved = F.revive(JSON.parse(JSON.stringify(s)));
  assert.deepStrictEqual(cell(saved, 2, 2).laneTraffic, bridge.laneTraffic);
  delete cell(saved, 2, 2).laneTraffic; // older saves have the goods, but no traffic history
  F.createSim(saved).run(12);
  assert(cell(saved, 2, 2).laneTraffic[1].stopped);
  assert(F.remove(s, 0, at(3, 2)).ok); put(s, 3, 2, 'seller', Wd);
  sim.run(15);
  assert(!bridge.laneTraffic[1].stopped && !bridge.laneTraffic[1].clogged, 'the freed deck runs normally');
  assert(F.clearGoods(s, 0, at(2, 2)).ok);
  assert.strictEqual(bridge.laneTraffic, undefined, 'clearing goods clears the warning');
});
test('lifts join rooms of different sizes', () => {
  const s = rich(2);
  dig(s, 0, 0, E); put(s, 1, 0, 'lift', E, { to: 1, at: at(9, 12, 1) }); put(s, 10, 12, 'seller', 0, {}, 1);
  assert.strictEqual(cell(s, 9, 12, 1).t, 'exit');
  near(F.project(s).sold.iron_ore, 1, 0.05);
  assert(F.revive(JSON.parse(JSON.stringify(s))));
  const m = s.money; assert(F.remove(s, 1, at(9, 12, 1)).ok);
  assert.strictEqual(cell(s, 1, 0), null); assert.strictEqual(s.money, m + 0.02 * F.ROOMS[1].cost);
});
test('lift ends can be moved, but not into the same room or onto a wall', () => {
  const s = rich(3);
  put(s, 6, 8, 'lift', E, { to: 1 });
  const lift = () => cell(s, 6, 8);
  assert.strictEqual(lift().at, at(6, 8, 1), 'same spot when it is free');
  assert(!F.move(s, 1, lift().at, 0, 0).ok);
  assert(!F.place(s, 0, 0, { t: 'lift', d: E, to: 0 }).ok);
  assert(!F.place(s, 0, 0, { t: 'lift', d: E, to: 2, at: at(11, 0, 2) }).ok, 'wall');
  assert.strictEqual(cell(s, 0, 0), null);
  assert(!F.move(s, 1, lift().at, 2, at(0, 0, 2)).ok, 'the Garage and the Mill are not next door');
  assert(F.move(s, 0, at(6, 8), 0, at(5, 5)).ok);
  assert.strictEqual(cell(s, 6, 8, 1).at, at(5, 5));
  const m = s.money; assert(F.move(s, 0, at(5, 5), 2, at(0, 0, 2)).ok, 'the entry moves on to the Mill, next door to the Annex');
  assert.strictEqual(cell(s, 6, 8, 1).from, 2); assert.strictEqual(m - s.money, 0.02 * F.ROOMS[2].cost - 0.02 * F.ROOMS[1].cost, 'and pays the dearer pair\'s price');
  assert(F.revive(JSON.parse(JSON.stringify(s))));
});
test('lifts cost 2% of the dearer room and join only next-door rooms; routing and power pieces double a room', () => {
  const s = rich(3); s.pressures = ['purity', 'power', 'pollution', 'wear'];
  assert(!F.place(s, 0, 0, { t: 'lift', d: E, to: 2 }).ok, 'Garage to Mill skips the Annex');
  let m = s.money; put(s, 0, 0, 'lift', E, { to: 1 }); assert.strictEqual(m - s.money, 0.02 * F.ROOMS[1].cost);
  m = s.money; put(s, 1, 1, 'lift', E, { to: 2 }, 1); assert.strictEqual(m - s.money, 0.02 * F.ROOMS[2].cost);
  m = s.money; assert(F.remove(s, 2, cell(s, 1, 1, 1).at).ok, 'removing the exit'); assert.strictEqual(s.money - m, 0.02 * F.ROOMS[2].cost, 'refunds what the lift cost');
  for (const [t, r] of [['split', 0], ['split', 2], ['sorter', 1], ['bridge', 2], ['fixer', 1], ['solar', 2], ['generator', 1], ['rebooter', 2], ['scrubber', 1], ['depot', 2]]) {
    m = s.money; put(s, 5, 5, t, E, {}, r); assert.strictEqual(m - s.money, F.BUILD[t].cost * 2 ** r, t + ' in room ' + r);
    m = s.money; assert(F.remove(s, r, at(5, 5, r)).ok); assert.strictEqual(s.money - m, F.BUILD[t].cost * 2 ** r);
  }
  m = s.money; put(s, 5, 5, 'smelter', E, {}, 2); assert.strictEqual(m - s.money, F.BUILD.smelter.cost, 'machines cost the same everywhere');
  put(s, 6, 6, 'split', E); m = s.money; assert(F.move(s, 0, at(6, 6), 2, at(6, 6, 2)).ok);
  assert.strictEqual(m - s.money, F.BUILD.split.cost * 3, 'a splitter taken to the Mill pays the difference');
});
test('full motor chain produces motors', () => {
  const s = rich();
  dig(s, 0, 0, E); put(s, 1, 0, 'smelter', E); put(s, 2, 0, 'press', E); put(s, 3, 0, 'cutter', E, { side: 1 });
  put(s, 3, 1, 'seller', 0); put(s, 4, 0, 'belt', S); put(s, 4, 1, 'winder', E);
  dig(s, 0, 2, E, 'copper_ore'); put(s, 1, 2, 'crucible', E, { side: 1 }); put(s, 1, 3, 'seller', 0);
  put(s, 2, 2, 'drawer', E); line(s, [[3, 2, E], [4, 2, N_]]); put(s, 5, 1, 'seller', 0);
  const p = F.project(s);
  // A motor takes 2 wire, and one copper line draws 0.5 wire/s, so the winder (0.30/s flat out) is held to 0.25/s.
  near(p.sold.motor, 0.25, 0.03, 'motors/s'); assert(p.sold.scrap > 0.1 && p.sold.slag > 0.1, JSON.stringify(p.sold));
});

/* ---------- saturation, byproducts and the blast furnace ---------- */
test('warnings hold steady on an overfed line instead of blinking', () => {
  const s = rich(); dig(s, 0, 0, E); line(s, [[1, 0, E], [2, 0, E]]);
  put(s, 3, 0, 'smelter', E); put(s, 4, 0, 'seller', 0);
  const sim = F.createSim(s); sim.run(60);
  const buyer = cell(s, 0, 0), belt = cell(s, 2, 0);
  for (let n = 0; n < 600; n++) { sim.step(); assert(buyer.clogged && belt.clogged, `blink at ${n}: ${buyer.jam} ${belt.jam}`); }
  near(F.load(buyer), 0.5, 0.1);
});
test('a healthy line shows no warnings and new machines are not marked idle', () => {
  const s = rich(); dig(s, 0, 0, E); put(s, 1, 0, 'belt', E); put(s, 2, 0, 'seller', 0);
  const sim = F.createSim(s); sim.run(2);
  assert(F.efficiency(s.rooms[0]) > 0.99, F.efficiency(s.rooms[0]));
  sim.run(60);
  for (const c of s.rooms[0]) if (c) assert(!c.clogged);
});
test('a jam packs the belt, stops the purchaser and lowers efficiency', () => {
  const s = rich(); dig(s, 0, 0, E); line(s, [[1, 0, E], [2, 0, E]]);
  put(s, 3, 0, 'crucible', E); // wrong building: it never takes iron
  const sim = F.createSim(s); sim.run(60);
  const buyer = cell(s, 0, 0);
  for (const x of [1, 2]) {
    const q = cell(s, x, 0).q;
    assert.strictEqual(q.length, F.SLOTS);
    q.forEach((g, k) => near(g.p, 1 - k * F.GAP, 1e-6, 'slot ' + k));
  }
  assert.strictEqual(F.blocked(buyer), 'out'); assert(buyer.clogged); assert(F.load(buyer) < 0.15, F.load(buyer));
  assert(cell(s, 2, 0).clogged, 'belt reports the jam');
  assert(F.efficiency(s.rooms[0]) < 0.15);
});
test('a jam clears once there is somewhere to go', () => {
  const s = rich(); dig(s, 0, 0, E); line(s, [[1, 0, E], [2, 0, E]]);
  const sim = F.createSim(s); sim.run(30);
  assert(F.blocked(cell(s, 0, 0)));
  put(s, 3, 0, 'seller', 0); sim.refresh(); sim.run(30);
  assert(!cell(s, 2, 0).clogged && !cell(s, 0, 0).clogged); assert(F.load(cell(s, 0, 0)) > 0.85);
});
test('spacing never collapses on a busy merge, and nothing vanishes', () => {
  const s = rich(); s.rep.belt = 4;
  for (let y = 0; y < 4; y++) dig(s, 0, y, E);
  line(s, [[1, 0, S], [1, 1, S], [1, 2, S], [1, 3, E], [2, 3, E]]);
  put(s, 3, 3, 'seller', 0);
  const sim = F.createSim(s);
  const aboard = () => s.rooms[0].reduce((n, c) => n + (c ? (c.q ? c.q.length : c.t === 'buyer' ? c.out.length : 0) : 0), 0);
  const buyers = () => s.rooms[0].filter(c => c && c.t === 'buyer');
  let bought = 0;
  for (let n = 0; n < 3000; n++) {
    const before = buyers().map(c => c.p), had = aboard(), soldBefore = sim.sold.iron_ore || 0;
    sim.step();
    for (const c of s.rooms[0]) if (c && c.q) {
      assert(c.q.length <= F.SLOTS);
      c.q.forEach((g, k) => { assert(g.p <= 1.2 && g.p >= -1e-6, 'p ' + g.p); if (k) assert(c.q[k - 1].p - g.p >= F.GAP - 1e-6, `gap ${c.q[k - 1].p - g.p}`); });
    }
    const made = buyers().filter((c, k) => c.p < before[k]).length;
    assert.strictEqual(aboard() + (sim.sold.iron_ore || 0) - soldBefore, had + made, 'goods lost at step ' + n);
    bought += made;
  }
  // four purchasers (4/s) fit inside an upgraded belt (4.8/s), so nearly everything bought has been sold
  assert(bought > 1150 && sim.sold.iron_ore > bought - 20, `bought ${bought}, sold ${sim.sold.iron_ore}`);
});
test('blast furnace is faster and pushes coal out of its side', () => {
  const s = rich();
  dig(s, 1, 1, S); line(s, [[1, 2, E]]); dig(s, 1, 3, N_);
  put(s, 2, 2, 'blast', E); put(s, 3, 2, 'seller', 0); put(s, 2, 3, 'lab', 0);
  const p = F.project(s);
  near(p.sold.iron_ingot, 1.25, 0.05, 'ingots/s'); near(p.rp, 1.25 * F.RAW * F.ITEMS.coal.rp * F.worth(35 * 0.6), 0.006, 'dirty coal into the lab'); assert(!p.sold.coal);
});
test('blast furnace stalls when its coal cannot leave, until the port is turned', () => {
  const s = rich(); dig(s, 0, 1, E); put(s, 1, 1, 'blast', E); put(s, 2, 1, 'seller', 0);
  const sim = F.createSim(s); sim.run(40);
  const c = cell(s, 1, 1);
  assert.strictEqual(c.by.length, 2); assert.strictEqual(F.blocked(c), 'by'); assert.strictEqual(c.why, 'by'); assert(c.u < 0.2);
  assert.strictEqual(sim.sold.iron_ingot, 2, 'two melts, then stuck');
  assert(F.flip(s, 0, at(1, 1)).ok); assert.strictEqual(F.byDir(c), N_);
  put(s, 1, 0, 'seller', 0); sim.refresh(); sim.sold = {}; sim.run(40);
  assert(sim.sold.coal > 10 && sim.sold.iron_ingot > 10, JSON.stringify(sim.sold));
});
test('blast furnace ingots and coal can share one belt into a steel converter', () => {
  const s = rich();
  dig(s, 0, 0, E); put(s, 1, 0, 'blast', E, { side: 1 }); // ingots out of the front, coal out of the south side
  line(s, [[2, 0, S], [2, 1, S], [1, 1, S], [1, 2, E], [2, 2, E]]); // both merge onto the belt at (2,2)
  put(s, 3, 2, 'converter', E, { side: 1 }); put(s, 4, 2, 'seller', 0); // steel ahead; slag and spare coal out of the south side
  let sim = F.createSim(s); sim.run(60);
  assert(sim.sold.steel <= 4 && F.stall(s, cell(s, 3, 2)) === 'choked', 'with nowhere for slag it chokes: ' + JSON.stringify(sim.sold));
  put(s, 3, 3, 'seller', 0); sim.refresh(); sim.sold = {}; sim.run(120);
  // The belt runs rich in coal: once coal fills both the converter and its adjacent belt, it jams.
  assert.strictEqual(F.stall(s, cell(s, 3, 2)), 'jammed'); assert.strictEqual(cell(s, 3, 2).fullIt, 'coal');
  // Set to spill, the coal it has no room for passes out of the side instead.
  assert(F.setSpill(s, 0, at(3, 2), true).ok); sim.sold = {}; sim.run(60);
  assert(sim.sold.steel >= 15 && sim.sold.slag >= 5 && sim.sold.coal > 5, JSON.stringify(sim.sold));
});

/* ---------- staff ---------- */
const hand = (s, k, t, m, rar = 0) => s.staff.push({ id: 99, name: 'T', rar, perks: [{ k, t, m }], paid: 0 });
test('staff boost only tiles in reach', () => {
  const s = rich(); dig(s, 0, 0, E); put(s, 1, 0, 'seller', 0);
  const before = F.project(s).money;
  hand(s, 'speed', 'buyer', 0.5);
  put(s, 5, 5, 'staff', 0, { sid: 99 });
  near(F.project(s).money, before, 0.02);
  put(s, 0, 1, 'staff', 0, { sid: 99 });
  assert.strictEqual(cell(s, 5, 5), null, 'staff moved, not cloned');
  assert(F.project(s).money > before * 1.4);
});
test('perks cover whole machine families', () => {
  const s = rich(); put(s, 1, 1, 'blast', E); put(s, 2, 2, 'press', E);
  hand(s, 'speed', 'smelt', 0.3);
  put(s, 1, 2, 'staff', 0, { sid: 99 });
  const m = F.computeMods(s)[0];
  assert.strictEqual(m[at(1, 1)].speed, 0.3); assert.strictEqual(m[at(2, 2)], null);
  for (const p of F.PERKS.concat(F.FLAWS)) assert(['buyer', 'seller', 'lab', 'any', 'machine', 'all', 'belt', 'room', 'self', 'fixer', 'pipe', 'wastedepot', 'heatcore'].includes(p[1]) || F.GROUPS.some(g => g[0] === p[1]), p[1]);
});
test('a yield perk adds output without extra input', () => {
  const s = F.newState(), before = F.project(s).money;
  hand(s, 'yield', 'smelt', 0.2); put(s, 3, 2, 'staff', 0, { sid: 99 });
  assert(F.project(s).money > before * 1.15);
});
test('a purity perk adds points to what a purchaser buys', () => {
  const s = rich(); dig(s, 0, 0, E); put(s, 1, 0, 'belt', E);
  hand(s, 'purity', 'buyer', 0.2); put(s, 0, 1, 'staff', 0, { sid: 99 });
  const seen = purities(s, 300);
  assert(Math.min(...seen) >= 30 && Math.max(...seen) <= 60, `${Math.min(...seen)}-${Math.max(...seen)}`);
});
test('recruit, promote, dismiss; no Rare is guaranteed', () => {
  const s = rich(); s.earned = 0; delete s.research.talentnetwork;
  for (let k = 1; k <= 16; k++) {
    s.wait = 0; assert(F.recruit(s, () => 0).ok); assert(!F.recruit(s).ok, 'must choose first');
    assert(s.applicants.every(a => a.rar < 2), 'no guaranteed Rare');
    F.hire(s, 0); F.dismiss(s, s.staff[s.staff.length - 1].id); // keep the bench clear
  }
  for (let k = 0; k < 3; k++) s.staff.push(F.makeStaff(s, 0, Math.random));
  const n = s.staff.length, r = F.promote(s, 0);
  assert(r.ok && r.staff.rar === 1 && s.staff.length === n - 2);
  assert(F.dismiss(s, r.staff.id).ok);
});

test('declining all sends the applicants away, and the next batch comes when the recruit\'s wait runs out', () => {
  const s = rich(); s.wait = 0;
  assert(!F.decline(s).ok, 'nobody to decline');
  assert(F.recruit(s).ok); const money = s.money, hires = s.hires;
  assert(!F.recruit(s).ok, 'one batch at a time');
  assert(F.decline(s).ok); assert.strictEqual(s.applicants, null); assert.strictEqual(s.staff.length, 0);
  assert.strictEqual(s.money, money, 'declining is free'); assert.strictEqual(s.hires, hires);
  const res = F.recruit(s); assert(!res.ok && /No new applicants/.test(res.err), 'the wait still runs');
  F.createSim(s).run(F.HIRING.wait + 1);
  assert(F.recruit(s).ok, 'the next batch, once the wait is over');
});
test('Headhunting banks a reroll: three new applicants at once, banked again after the hiring wait, up to three with Talent scouts', () => {
  const s = rich(); delete s.research.headhunting; s.wait = 0; s.staff.push(F.makeStaff(s, 0, seeded(1))); // one on staff: waits of 3 minutes
  assert.strictEqual(F.rerollCap(s), 0); assert(F.recruit(s).ok);
  assert(/Headhunting/.test(F.reroll(s).err));
  assert(F.RESEARCH.find(t => t.id === 'headhunting').ups.includes('scouts'));
  s.research.headhunting = true; F.bankRerolls(s, 0);
  assert.deepStrictEqual([s.reroll.n, s.reroll.cap], [1, 1], 'the research comes with one reroll banked');
  const ids = s.applicants.map(a => a.id), paid = s.applicants[0].paid, wait = s.wait, hires = s.hires, money = s.money;
  assert(F.reroll(s, seeded(3)).ok);
  assert(s.applicants.length === 3 && s.applicants.every(a => !ids.includes(a.id) && a.paid === paid), 'three new applicants, on the same terms');
  assert.deepStrictEqual([s.wait, s.hires, s.money], [wait, hires, money], 'no wait, no new recruit, no cost');
  assert.strictEqual(s.reroll.n, 0); assert.strictEqual(s.reroll.wait, F.hireWait(s), 'banking the next takes as long as the next batch would');
  assert(/banked/.test(F.reroll(s).err));
  const sim = F.createSim(s); sim.run(F.hireWait(s) - 2); assert.strictEqual(s.reroll.n, 0);
  sim.run(3); assert.strictEqual(s.reroll.n, 1, 'banked in game time');
  s.rep.scouts = 2; F.bankRerolls(s, 0); assert.deepStrictEqual([s.reroll.n, s.reroll.cap], [3, 3], 'each new place in the bank comes filled');
  for (let k = 0; k < 3; k++) assert(F.reroll(s).ok);
  const W = F.hireWait(s);
  F.bankRerolls(s, 2.5 * W); assert.strictEqual(s.reroll.n, 2, 'one at a time'); near(s.reroll.wait, 0.5 * W, 1e-6);
  s.owed = 0.5 * W; F.collectOwed(s, true); assert.strictEqual(s.reroll.n, 3, 'and while away'); assert.strictEqual(s.reroll.wait, 0);
  F.bankRerolls(s, 10 * W); assert.strictEqual(s.reroll.n, 3, 'never past the bank\'s size');
  const back = F.revive(JSON.parse(JSON.stringify(s)));
  assert.deepStrictEqual(back.reroll, s.reroll);
  const bad = JSON.parse(JSON.stringify(s)); bad.reroll = { n: -1, wait: 'x' }; assert.deepStrictEqual(F.revive(bad).reroll, { n: 0, wait: 0, cap: 0 });
  delete bad.reroll; assert.deepStrictEqual(F.revive(bad).reroll, { n: 0, wait: 0, cap: 0 }, 'saves from before have none');
});
/* ---------- progression ---------- */
test('away earnings are capped and scaled', () => {
  const s = F.newState(), rate = F.project(s).money, r = F.applyAway(s, 100 * 3600);
  assert.strictEqual(r.used, 8 * 3600); near(r.money, 8 * 3600 * 0.5 * rate, 1);
});
test('machines are locked until researched, labs until the first milestone, the lift until a second room', () => {
  const s = F.newState(); s.money = 1e9;
  assert(!F.place(s, 0, 0, { t: 'press', d: 1 }).ok); assert(!F.place(s, 0, 0, { t: 'buyer', d: 1, ore: 'coal' }).ok);
  for (const t of ['belt', 'buyer', 'smelter', 'seller']) assert(F.unlocked(s, t), t);
  assert(!F.unlocked(s, 'lab'), 'labs are a discovery');
  assert(!F.unlocked(s, 'lift')); F.buyRoom(s); assert(F.unlocked(s, 'lift'));
});
/* Research id and everything before it, and the goods that buildings could then make from bought ore. */
const closure = (id, self = true) => {
  const s = F.newState(), need = k => { s.research[k] = true; F.RESEARCH.find(x => x.id === k).req.forEach(need); };
  if (self) need(id); else F.RESEARCH.find(x => x.id === id).req.forEach(need);
  return s;
};
function makeable(have) {
  const made = new Set(F.oreList(have));
  let grew = true;
  while (grew) {
    grew = false;
    for (const [k, m] of Object.entries(F.MACHINES)) {
      if (!F.unlocked(have, k) || !m.in.every(x => made.has(x))) continue;
      for (const out of [m.out, m.by]) if (out && !made.has(out)) { made.add(out); grew = true; }
    }
  }
  return made;
}
const openTestRooms = s => { s.money = 1e15; while (s.rooms.length < 5) assert(F.buyRoom(s).ok); };
const everywhere = s => { for (const k of ['made', 'sales', 'study']) for (const it in F.ITEMS) s[k][it] = 1e6; s.jammed.converter = 1e6; s.tripped.smelter = 1e6; s.scrubbed.scrub1 = 1e6; s.seats = F.SEATS.max; };
test('research tree is fully reachable and every new building can be supplied', () => {
  const s = F.newState(); s.rp = 1e12; everywhere(s); s.prestige = F.LEVELS.length; s.pressures = null; // every mechanic's research too
  openTestRooms(s);
  let progress = true;
  while (progress) { progress = false; for (const t of F.RESEARCH) if (F.buyResearch(s, t.id).ok) progress = true; }
  assert(F.RESEARCH.every(t => s.research[t.id]));
  for (const t of F.RESEARCH) {
    const made = makeable(closure(t.id));
    for (const k of t.machines) if (F.isMachine(k)) for (const i of F.MACHINES[k].in) assert(made.has(i), `${t.id}: ${k} needs ${i}, not available from its prerequisites`);
  }
});
test('each pressure stands alone: its research opens, its buildings can be fed, and a small factory earns under it', () => {
  for (const L of F.LEVELS) {
    const s = F.newState(); s.prestige = 1; s.pressures = [L.mech]; s.rp = 1e12; everywhere(s); openTestRooms(s);
    let progress = true;
    while (progress) { progress = false; for (const t of F.ideas(s)) if (F.buyResearch(s, t.id).ok) progress = true; }
    assert(F.ideas(s).every(t => s.research[t.id]), `${L.mech} alone: every live idea can be researched`);
    const made = makeable(s);
    for (const k in F.BUILD) if (F.live(s, F.BUILD[k])) {
      assert(F.unlocked(s, k) || k === 'lift' || k === 'lab', `${L.mech} alone: ${k} exists but never unlocks`);
      if (F.isMachine(k)) for (const i of F.MACHINES[k].in) assert(made.has(i), `${L.mech} alone: ${k} needs ${i}`);
    }
    // The starter line, with a longer belt for rust to work on, for half an hour of play.
    const t = F.newState(); t.prestige = 1; t.pressures = [L.mech];
    for (let y = 1; y < 5; y++) t.rooms[0][at(5, y)] = F.newCell('belt', 2);
    t.rooms[0][at(5, 5)] = F.newCell('seller', 0);
    if (L.mech === 'charters') { // the floor waits for the first pick
      F.createSim(t).run(60); assert.strictEqual(t.earned, 0, 'charters alone: nothing runs before the first pick');
      F.charterOf(t); assert(F.pickCharter(t, 0).ok);
    }
    F.createSim(t).run(1800);
    assert(t.earned > 100, `${L.mech} alone: the starter line earns (${t.earned})`);
    if (L.mech === 'rust') assert(t.lost.rust > 0, 'rust without purity costs value');
  }
  // Rust alone costs what the points it took are worth, 2% a point, and nothing else changes.
  const line = on => { const t = F.newState(); t.prestige = 1; t.pressures = on;
    for (let y = 1; y < 5; y++) t.rooms[0][at(5, y)] = F.newCell('belt', 2);
    t.rooms[0][at(5, 5)] = F.newCell('seller', 0); F.createSim(t).run(600); return t; };
  const none = line([]), rust = line(['rust']);
  assert(rust.earned < none.earned); near(rust.earned + rust.lost.rust, none.earned, 1e-6 * none.earned, 'what rust took is what is missing');
});
test('every clue can be met with what the earlier research makes available', () => {
  for (const t of F.RESEARCH) {
    assert(t.clue.length, t.id + ' has no clue');
    const made = makeable(closure(t.id, false));
    for (const [kind, item, n] of t.clue) {
      assert(['study', 'make', 'sell', 'jam', 'trip', 'scrub', 'seat'].includes(kind) && n > 0 && (!['jam', 'trip', 'scrub'].includes(kind) || item === '*'), t.id); // any machine can jam, from the first smelter; tier-1 scrubbers scrub from the start
      assert(item === '*' || made.has(item), `${t.id}: its clue needs ${item}, which nothing before it makes`);
    }
  }
  const ids = F.RESEARCH.map(t => t.id);
  assert.strictEqual(new Set(ids).size, ids.length);
  for (const t of F.RESEARCH) assert(t.req.every(q => ids.indexOf(q) >= 0 && ids.indexOf(q) < ids.indexOf(t.id)), t.id + ' lists a prerequisite after it');
});

/* ---------- discovery ---------- */
test('ideas stay hidden, then show as clues, then open once the clue is met', () => {
  const s = F.newState(); s.rp = 1e6;
  const state = id => F.ideaState(s, F.RESEARCH.find(t => t.id === id));
  assert.strictEqual(state('shaping'), 'clue'); assert.strictEqual(state('gears'), 'hidden');
  assert(!F.buyResearch(s, 'shaping').ok, 'nobody has had the idea yet');
  s.study.iron_ingot = 9; assert.strictEqual(state('shaping'), 'clue');
  s.study.iron_ingot = 10; assert.strictEqual(state('shaping'), 'open');
  assert(F.buyResearch(s, 'shaping').ok); assert.strictEqual(state('shaping'), 'done');
  assert.strictEqual(state('gears'), 'clue');
  s.study.plate = 10; assert.strictEqual(state('gears'), 'open');
  s.made.scrap = 50; s.made.slag = 50; // recycling's clue, before gears and copper are done
  assert.strictEqual(state('recycling'), 'known');
  assert(!F.buyResearch(s, 'recycling').ok);
});
test('labs record what they study, and studying reveals ideas', () => {
  const s = rich(); s.research = {}; s.rp = 0;
  dig(s, 0, 0, E); put(s, 1, 0, 'smelter', E); put(s, 2, 0, 'lab', Wd); // with no research, its one open side faces the smelter
  const sim = F.createSim(s); sim.run(30);
  assert(s.study.iron_ingot >= 10, JSON.stringify(s.study));
  assert(s.made.iron_ore >= 15 && s.made.iron_ingot >= 10, JSON.stringify(s.made));
  assert.strictEqual(s.runs.smelter, s.made.iron_ingot);
  const news = F.discover(s);
  assert(news.some(n => n.k === 'idea' && n.id === 'shaping'), JSON.stringify(news));
  assert.deepStrictEqual(F.discover(s), [], 'each thing is announced once');
});
test('sales are tallied with the purest good sold, byproducts count as made', () => {
  const s = rich(); put(s, 1, 1, 'crucible', E, { side: 1 }); put(s, 2, 1, 'seller', 0); put(s, 1, 2, 'seller', 0);
  cell(s, 1, 1).inv = { copper_ore: [70, 70, 70] };
  F.createSim(s).run(15);
  assert.strictEqual(s.sales.copper_ingot, 3); assert.strictEqual(s.made.slag, 1); assert.strictEqual(s.sales.slag, 1);
  assert.strictEqual(s.best, 70);
  assert(F.seen(s, 'slag') && !F.seen(s, 'gear'));
});
test('the first milestone discovers labs, and new items are announced', () => {
  const s = F.newState();
  let news = F.discover(s);
  assert.deepStrictEqual(news, [], 'nothing new at the start');
  const sim = F.createSim(s);
  for (let n = 0; n < 200 && !s.mile.black; n++) { sim.run(5); news = news.concat(F.discover(s)); }
  assert(s.mile.black && F.unlocked(s, 'lab'), 'earned ' + s.earned);
  assert(s.earned < 300, 'reached as soon as it was due');
  assert(news.some(n => n.k === 'mile' && n.id === 'black'));
  assert(!news.some(n => n.k === 'item'), 'iron ore and ingots are already known');
  s.made.scrap = 1;
  assert.deepStrictEqual(F.discover(s), [{ k: 'item', id: 'scrap' }]);
});
test('upgrades, staff and night shifts are hidden until discovered', () => {
  const s = F.newState(); s.rp = 1e6; s.money = 1e9;
  for (const u of F.REPEAT) assert(!F.upOpen(s, u.id) && !F.buyRepeat(s, u.id).ok, u.id);
  assert(!F.recruit(s).ok); assert(!F.buyAway(s, 'cap').ok);
  s.research.logistics = true; assert(F.buyRepeat(s, 'belt').ok);
  s.earned = 2000; F.discover(s);
  assert(s.mile.black && s.mile.payroll && F.recruit(s).ok);
  for (let k = 0; k < 3; k++) put(s, k, 5, 'buyer', E);
  assert(F.discover(s).some(n => n.id === 'supply')); assert(F.buyRepeat(s, 'buy').ok);
  assert(F.buyRoom(s).ok); F.discover(s); assert(F.buyAway(s, 'cap').ok);
  const reachable = new Set(F.RESEARCH.flatMap(t => t.ups).concat(F.MILESTONES.map(m => m.gives.up)));
  for (const u of F.REPEAT) assert(reachable.has(u.id), u.id + ' can never be found');
});
test('rooms come up for sale once a quarter of their price has been earned', () => {
  const s = F.newState();
  assert(!F.roomShown(s)); s.earned = F.ROOMS[1].cost / 4; assert(F.roomShown(s));
});
test('milestones are well formed, each shows its goal and none is unreachable', () => {
  const ids = new Set();
  for (const m of F.MILESTONES) {
    assert(!ids.has(m.id), m.id); ids.add(m.id);
    assert(m.n && m.goal && ['', '$', '%', 's'].includes(m.unit), m.id);
    const g = m.gives, keys = Object.keys(g);
    assert.strictEqual(keys.length, m.id.startsWith('look_') ? 0 : 1, m.id + ' gives one thing (a look achievement nothing)');
    if (g.up) assert(F.REPEAT.some(u => u.id === g.up), m.id);
    if (g.bonus) assert(Object.keys(g.bonus).every(k => ['value', 'speed', 'rp', 'smog', 'air', 'power', 'gen', 'wear', 'mains', 'steam', 'leak', 'crate', 'gold'].includes(k)), m.id);
    const [have, need] = m.progress(F.newState());
    assert(Number.isFinite(have) && need > 0 && have < need, m.id + ' is done before anything happens');
  }
});
test('crates: from the Mill, pay minutes of income, boost sales, bank Overtime to 8 h, and count toward their achievements', () => {
  const s = rich(), C = F.CRATE, sim = F.createSim(s), p = { money: 100, rp: 10 };
  sim.run(C.first + 1); assert(!s.box.up, 'none before the Mill');
  while (F.roomCount(s) < C.room) assert(F.buyRoom(s).ok);
  sim.run(C.first + 1); assert(s.box.up && F.crateOpen(s), 'one turns up after a minute of play');
  assert(!F.openCrate(F.newState(), p).ok, 'nothing to open when none is up');
  const seen = {};
  for (let k = 0; k < 400; k++) {
    s.box.up = true; s.box.rush = s.box.spark = 0;
    const m0 = s.money, r0 = s.rp, w0 = s.warp, r = F.openCrate(s, p);
    assert(r.ok && !s.box.up && s.box.wait >= C.wait[0] && s.box.wait <= C.wait[1], 'the next is a few minutes off');
    seen[r.kind] = 1;
    if (r.kind === 'cash') assert(r.got >= 60 * p.money * C.mins[0] - 1e-9 && r.got <= 60 * p.money * (C.mins[0] + C.mins[1]) * 1.1 && Math.abs(s.money - m0 - r.got) < 1e-3);
    if (r.kind === 'idea') assert(Math.abs(s.rp - r0 - r.got) < 1e-6 && r.got >= 60 * p.rp * C.mins[0] - 1e-9);
    if (r.kind === 'warp') assert(Math.abs(s.warp - w0 - r.got) < 1e-6 && s.warp <= C.warpMax + 1e-9);
    if (r.kind === 'rush') assert(s.box.rush >= C.last[0] && s.box.rush <= C.last[1] * 1.1);
  }
  assert.deepStrictEqual(Object.keys(seen).sort(), Object.keys(C.odds).sort(), 'every kind comes up');
  for (let k = 0; k < 100; k++) { s.box.up = true; assert(!['idea', 'spark'].includes(F.openCrate(s, { money: 100, rp: 0 }).kind), 'no research from a crate while labs make none'); }
  s.box.n = 400;
  assert(s.box.n === 400 && F.discover(s).some(n => n.id === 'crates_20') && s.mile.crates_100 && s.mile.crates_400 && !s.mile.crates_1000);
  assert(Math.abs(F.bonuses(s).crate - 3 * C.bonus) < 1e-9, 'each crate achievement adds its bonus');
  // Overtime: never once 8 hours are banked, and the bank keeps what it holds past the Night shift cap.
  s.warp = C.warpMax; assert(!F.crateKinds(s).includes('warp'));
  F.bankAway(s, 3600); assert.strictEqual(s.warp, C.warpMax, 'banking away time never takes Overtime away');
  assert.strictEqual(F.revive(JSON.parse(JSON.stringify(s))).warp, C.warpMax, 'nor does loading');
  // Stacking: a Windfall opened during a Rush pays three times; Rush time adds up to its cap.
  s.box.rush = 30; s.box.up = true; let r;
  do { s.box.up = true; r = F.openCrate(s, p); } while (r.kind !== 'cash' && r.kind !== 'rush');
  if (r.kind === 'cash') assert(r.by === C.boost && r.got >= 60 * p.money * C.mins[0] * C.boost - 1e-9);
  else assert(s.box.rush > 30 + C.last[0] - 1e-9);
  s.box.rush = C.most; s.box.up = true; do { s.box.up = true; r = F.openCrate(s, p); } while (r.kind !== 'rush');
  assert.strictEqual(s.box.rush, C.most);
  // A missed crate goes, and the next is on its way; a save from before crates has none.
  s.box.up = true; F.missCrate(s); assert(!s.box.up && s.box.wait > 0);
  const old = JSON.parse(JSON.stringify(s)); delete old.box;
  assert.deepStrictEqual(F.revive(old).box, F.newState().box);
});
test('golden crates: rare, worth goldX, their own Rush clock, and five of them raise the odds', () => {
  const s = rich(), C = F.CRATE, p = { money: 100, rp: 10 };
  while (F.roomCount(s) < C.room) assert(F.buyRoom(s).ok);
  // Roughly one in forty comes up golden.
  const sim = F.createSim(s); let gold = 0;
  for (let k = 0; k < 20000; k++) { s.box.up = false; s.box.wait = 0.05; sim.run(0.1); assert(s.box.up); if (s.box.gold) gold++; }
  assert(gold > 20000 * C.gold * 0.8 && gold < 20000 * C.gold * 1.2, `${gold} golden in 20000`);
  // A golden Windfall pays goldX times a plain one at the same roll.
  const pay = g => { const t = rich(); t.rng = 7; let r; do { t.box.up = true; t.box.gold = g; r = F.openCrate(t, p); } while (r.kind !== 'cash'); return r; };
  const plain = pay(false), shiny = pay(true);
  assert(shiny.gold && !plain.gold && Math.abs(shiny.got / plain.got - C.goldX) < 1e-9, `${plain.got} ${shiny.got}`);
  // A golden Rush runs on its own clock and wins over a plain one while it lasts.
  s.box.rush = 100; s.box.grush = 0; let r;
  do { s.box.up = true; s.box.gold = true; r = F.openCrate(s, p); } while (r.kind !== 'rush');
  assert(r.gold && r.by === C.goldX && s.box.grush > 0 && s.box.rush === 100);
  assert.strictEqual(F.crateBoost(s.box, 'rush'), C.goldX);
  s.box.grush = 0; assert.strictEqual(F.crateBoost(s.box, 'rush'), C.boost);
  // Five golden crates earn the achievement, and it adds goldBonus to the odds.
  s.box.n = 50; s.box.g = C.goldMile - 1; assert(!F.discover(s).some(n => n.id === 'golden'));
  s.box.up = true; s.box.gold = true; F.openCrate(s, p);
  assert(s.box.g === C.goldMile && F.discover(s).some(n => n.id === 'golden'));
  assert(Math.abs(F.bonuses(s).gold - C.goldBonus) < 1e-9);
  // Saves keep the count; a golden flag without a crate up is dropped.
  const o = JSON.parse(JSON.stringify(s)); o.box.up = false; o.box.gold = true;
  const back = F.revive(o).box; assert(back.g === C.goldMile && !back.gold);
});
test('a Rush triples what sellers pay and a Spark what labs give, and measuring leaves both out', () => {
  const earn = (rush, spark) => {
    const s = rich(); put(s, 1, 1, 'buyer', E, { ore: 'iron_ore' }); put(s, 2, 1, 'seller', Wd);
    put(s, 1, 3, 'buyer', E, { ore: 'iron_ore' }); put(s, 2, 3, 'lab', Wd);
    s.box.rush = rush; s.box.spark = spark; const m = s.money, r = s.rp;
    F.createSim(s).run(20); return [s.money - m, s.rp - r];
  };
  const [m0, r0] = earn(0, 0), [m1, r1] = earn(600, 600);
  assert(m0 > 0 && r0 > 0 && Math.abs(m1 / m0 - F.CRATE.boost) < 0.01 && Math.abs(r1 / r0 - F.CRATE.boost) < 0.01, `${m0} ${m1} ${r0} ${r1}`);
  const s = rich(); put(s, 1, 1, 'buyer', E, { ore: 'iron_ore' }); put(s, 2, 1, 'seller', Wd);
  const base = F.project(s).money; s.box.rush = 600;
  assert.strictEqual(F.project(s).money, base, 'the measured rate is the floor\'s own');
});
test('a room kept busy earns Clockwork and its speed bonus', () => {
  const s = rich(); s.mile = { line: 1 };
  for (let y = 0; y < 8; y++) { dig(s, 0, y, E); put(s, 1, y, 'smelter', E); put(s, 2, y, 'seller', 0); }
  const before = F.craftRate(s, 'smelter', null);
  F.createSim(s).run(60);
  assert(F.roomLoad(s, 8) >= 95, 'load ' + F.roomLoad(s, 8)); assert.strictEqual(F.roomLoad(s, 9), 0);
  assert(F.discover(s).some(n => n.id === 'clock'));
  near(F.craftRate(s, 'smelter', null) / before, 1.05, 1e-9);
  assert(F.mileShown(s, F.MILESTONES.find(m => m.id === 'flawless_garage')));
});
test('Flawless is one per room: enough machines of enough kinds, 95% busy for 5 minutes in a row', () => {
  const s = rich(), garage = F.MILESTONES.find(m => m.id === 'flawless_garage');
  for (let y = 0; y < 6; y++) { dig(s, 0, y, E, y < 3 ? 'iron_ore' : 'sand'); put(s, 1, y, y < 3 ? 'smelter' : 'kiln', E); put(s, 2, y, 'seller', 3); }
  const sim = F.createSim(s);
  sim.run(400);
  const f = F.roomFlow(s, 0);
  assert(f.n === 6 && f.kinds === 2 && f.load >= 95, JSON.stringify(f));
  assert(!F.flowOK(s, 0) && !s.flow[0] && !s.mile.flawless_garage, 'busy, but two kinds are not a chain');
  const need = F.FLAWLESS.need[0]; F.FLAWLESS.need[0] = [6, 2];
  try {
    sim.run(250); assert(Math.abs(s.flow[0] - 250) < 1.5, 'the clock counts seconds: ' + s.flow[0]);
    assert(!F.discover(s).some(n => n.id === 'flawless_garage'), 'not before 5 minutes');
    assert(F.remove(s, 0, at(1, 0)).ok); sim.run(2); assert.strictEqual(s.flow[0], 0, 'and starts again when the room drops out');
    put(s, 1, 0, 'smelter', E); sim.run(330);
    assert(F.discover(s).some(n => n.id === 'flawless_garage')); assert.deepStrictEqual(garage.progress(s), [300, 300]);
  } finally { F.FLAWLESS.need[0] = need; }
  assert.strictEqual(F.FLAWLESS.need.length, F.BUYABLE, 'one rule per room you can buy, the hidden room aside');
  assert(!F.MILESTONES.some(m => m.id === 'flawless_hidden'));
});
test('Wall to wall counts built-on tiles of the rooms you can buy, partitions included', () => {
  const s = rich(), w = F.MILESTONES.find(m => m.id === 'walltowall');
  const [have0, need] = w.progress(s);
  assert.strictEqual(need, F.FLOOR_TILES); assert.strictEqual(have0, 0, 'the Garage has no partitions');
  put(s, 3, 3, 'belt', E); assert.strictEqual(w.progress(s)[0], 1);
  s.rooms[0] = s.rooms[0].map(c => c || { t: 'belt', d: 1, q: [] }); // every Garage tile
  assert.strictEqual(w.progress(s)[0], F.ROOMS[0].w * F.ROOMS[0].h);
  const t = rich(F.BUYABLE); t.rooms = t.rooms.map(cells => cells.map(c => c || { t: 'belt', d: 1, q: [] }));
  assert.deepStrictEqual(w.progress(t), [need, need], 'standing partitions count, walls and pillars are not floor');
});
test('a fully tuned kind of machine is mastered', () => {
  const s = rich(); s.tune.smelter = F.TUNE.max; assert(!F.mastered(s, 'smelter'));
  s.tune.smelter = F.TUNE.max + F.TUNE.fine; assert(F.mastered(s, 'smelter') && !F.mastered(s, 'kiln'));
});
test('the old Flawless becomes Flawless: Garage, and earlier runs remember the level a milestone was reached at', () => {
  const s = rich(); s.mile.flawless_garage = 1; s.mile.black = 1;
  const raw = JSON.parse(JSON.stringify(s)); delete raw.mile.flawless_garage; raw.mile.flawless = 1; delete raw.flow;
  raw.legacy = { goods: [], ideas: [], miles: ['flawless', 'black'], mile: { flawless: 2, black: 'x' }, runs: [] };
  const back = F.revive(raw);
  assert(back.mile.flawless_garage && !back.mile.flawless); assert.deepStrictEqual(back.flow, []);
  assert.deepStrictEqual(back.legacy.miles, ['flawless_garage', 'black']); assert.deepStrictEqual(back.legacy.mile, { flawless_garage: 2 });
  s.prestige = 3; s.pressures = null;
  const n = F.prestige(s, [], 0, true).state; assert(n.legacy.mile.black === 3 && n.legacy.mile.flawless_garage === 3);
  n.mile.black = 1; assert.strictEqual(F.prestige(n, [], 0, true).state.legacy.mile.black, 4, 'the latest run it was reached in');
  assert.strictEqual(F.revive(JSON.parse(JSON.stringify(n))).legacy.mile.black, 3, 'and it survives a save');
});
test('a starved room does not count as busy', () => {
  const s = rich();
  for (let y = 0; y < 8; y++) { put(s, 1, y, 'smelter', E); put(s, 2, y, 'seller', 0); }
  F.createSim(s).run(60);
  assert(F.roomLoad(s, 8) < 10, 'load ' + F.roomLoad(s, 8));
});
test('tuning opens after a machine kind has run a while, and each machine is tuned on its own', () => {
  const s = rich(); dig(s, 0, 0, E); put(s, 1, 0, 'smelter', E); put(s, 2, 0, 'seller', 0); put(s, 1, 2, 'smelter', E);
  const A = cell(s, 1, 0), B = cell(s, 1, 2);
  assert(!F.tuneOpen(s, 'smelter') && !F.tuneMachine(s, 0, at(1, 0)).ok);
  s.runs.smelter = F.TUNE.after;
  const cost = F.machineTuneCost(A), m = s.money;
  assert(F.tuneMachine(s, 0, at(1, 0)).ok); assert.strictEqual(s.money, m - cost);
  assert.strictEqual(F.levelOf(A), 1); assert.strictEqual(F.levelOf(B), 0, 'its neighbour is not tuned');
  assert.strictEqual(s.tune.smelter, 1, 'the kind remembers its best level');
  assert(F.machineTuneCost(A) > cost); assert.strictEqual(F.machineTuneCost(B), cost, 'each machine has its own price');
  near(F.craftRate(s, 'smelter', null, undefined, 1) / F.craftRate(s, 'smelter', null, undefined, 0), 1 + F.TUNE.step, 1e-9);
  assert.strictEqual(F.craftRate(s, 'press', null), 1 / F.MACHINES.press.t, 'other kinds are untouched');
  near(F.project(s).sold.iron_ingot, 0.5 * (1 + F.TUNE.step), 0.03);
  A.tn = F.TUNE.max; delete s.research.finetune; assert(!F.tuneMachine(s, 0, at(1, 0)).ok, 'ten levels at first');
  s.research.finetune = true; assert.strictEqual(F.tuneMax(s), F.TUNE.max + F.TUNE.fine); assert(F.tuneMachine(s, 0, at(1, 0)).ok, 'Fine tuning opens five more');
  A.tn = F.tuneMax(s); assert(!F.tuneMachine(s, 0, at(1, 0)).ok);
  assert.strictEqual(F.revive(JSON.parse(JSON.stringify(s))).rooms[0][at(1, 0)].tn, F.tuneMax(s), 'saves keep fine tuning');
  assert(!F.tuneMachine(s, 0, at(2, 0)).ok, 'only machines are tuned');
});
test('max tuning buys every remaining level at its usual price in one purchase', () => {
  const s = rich(), a = at(1, 0), b = at(1, 2);
  delete s.research.finetune;
  put(s, 1, 0, 'smelter', E); put(s, 1, 2, 'smelter', E);
  const A = cell(s, 1, 0), B = cell(s, 1, 2);
  assert(!F.tuneMachine(s, 0, a, 10).ok, 'tuning must be unlocked');
  s.runs.smelter = F.TUNE.after;
  assert(F.tuneMachine(s, 0, a).ok);
  assert(F.tuneMachine(s, 0, b).ok);
  assert(F.tuneMachine(s, 0, a).ok);
  assert(F.tuneMachine(s, 0, b).ok);
  assert(F.setTuneLevel(s, 0, a, 1).ok);
  const max = F.tuneMax(s), total = F.machineTuneCost(A, max), spent = s.spent.tuning;
  s.money = total - 1;
  assert(!F.tuneMachine(s, 0, a, max).ok);
  assert.strictEqual(F.levelOf(A), 2);
  assert.strictEqual(s.money, total - 1);
  assert.strictEqual(s.spent.tuning, spent);
  s.money = total;
  assert(!F.tuneMachine(s, 0, a, max + 1).ok);
  assert(F.tuneMachine(s, 0, a, max).ok);
  assert.strictEqual(s.money, 0);
  assert.strictEqual(s.spent.tuning - spent, total);
  assert.strictEqual(F.levelOf(B), 2);
  assert.strictEqual(F.activeTune(A), 1);
  assert.strictEqual(s.tune.smelter, max);
  s.money = total;
  while (F.levelOf(B) < max) assert(F.tuneMachine(s, 0, b).ok);
  assert.strictEqual(s.money, 0, 'same price as tuning one level at a time');
  s.research.finetune = true;
  const fine = F.tuneMax(s);
  s.money = F.machineTuneCost(B, fine);
  assert(F.tuneMachine(s, 0, b, fine).ok);
  assert.strictEqual(F.activeTune(B), 15);
  assert.strictEqual(s.money, 0);
});
test('two machines of one kind run at their own tuning levels', () => {
  const floor = tn => { const s = rich(); dig(s, 0, 0, E); put(s, 1, 0, 'smelter', E); put(s, 2, 0, 'seller', 0); if (tn) { cell(s, 1, 0).tn = tn; s.tune.smelter = tn; } return F.project(s).sold.iron_ingot; };
  near(floor(5) / floor(0), 1 + 5 * F.TUNE.step, 0.08);
  const s = rich(); put(s, 1, 0, 'smelter', E); put(s, 1, 2, 'smelter', E); cell(s, 1, 2).tn = 5;
  const rate = c => F.craftRate(s, 'smelter', null, undefined, F.activeTune(c));
  near(rate(cell(s, 1, 2)) / rate(cell(s, 1, 0)), 1 + 5 * F.TUNE.step, 1e-9);
});
test('saves from when a whole kind shared one level give each machine of it that level', () => {
  const s = rich(); put(s, 1, 0, 'smelter', E); put(s, 1, 2, 'smelter', E); put(s, 1, 4, 'press', E);
  const raw = JSON.parse(JSON.stringify(s)); delete raw.tuneOwn; raw.tune = { smelter: 6 }; raw.tuneActive = { smelter: 2 }; delete raw.research.activetune;
  const old = F.revive(raw), r = old.rooms[0];
  assert.deepStrictEqual([r[at(1, 0)].tn, r[at(1, 2)].tn, r[at(1, 0)].ta, r[at(1, 2)].ta], [6, 6, 2, 2]);
  assert(r[at(1, 4)].tn === undefined && r[at(1, 4)].ta === undefined, 'untuned kinds stay at 0');
  assert(F.feature(old, 'activetune'), 'prior users who slowed a machine keep the selector');
  assert.strictEqual(old.tuneActive, undefined); assert.strictEqual(old.tuneOwn, 1);
  const again = F.revive(JSON.parse(JSON.stringify(old)));
  assert.strictEqual(again.rooms[0][at(1, 0)].tn, 6, 'and a save made since is not migrated again');
  const bad = JSON.parse(JSON.stringify(old)); bad.rooms[0][at(1, 0)].ta = 6; bad.rooms[0][at(1, 2)].tn = 99;
  const fixed = F.revive(bad); assert(fixed.rooms[0][at(1, 0)].ta === undefined && fixed.rooms[0][at(1, 2)].tn === undefined, 'a level out of range is dropped');
});
test('active tuning can be lowered and restored without buying levels again, machine by machine', () => {
  const s = rich(); dig(s, 0, 0, E); put(s, 1, 0, 'smelter', E); put(s, 2, 0, 'seller', 0);
  s.runs.smelter = F.TUNE.after;
  const A = cell(s, 1, 0); A.tn = 6; s.tune.smelter = 6;
  delete s.research.activetune;
  delete s.research.timing;
  assert(!F.setTuneLevel(s, 0, at(1, 0), 1).ok);
  const research = F.RESEARCH.find(t => t.id === 'activetune');
  s.made.plate = 300; s.rp = research.cost;
  assert(!F.buyResearch(s, 'activetune').ok, 'Time and motion comes first');
  s.research.timing = true; s.made.plate = 299;
  assert(!F.buyResearch(s, 'activetune').ok, 'the plate clue is required');
  s.made.plate++; s.rp--;
  assert(!F.buyResearch(s, 'activetune').ok, 'the player must afford the idea');
  s.rp++;
  assert(F.buyResearch(s, 'activetune').ok);
  assert(F.feature(s, 'activetune'));
  const money = s.money, cost = F.machineTuneCost(A), other = F.craftRate(s, 'press', null);
  for (const level of [-1, 0, 0.5, 7]) assert(!F.setTuneLevel(s, 0, at(1, 0), level).ok);
  assert(F.setTuneLevel(s, 0, at(1, 0), 1).ok);
  const back = F.revive(JSON.parse(JSON.stringify(s))), B = back.rooms[0][at(1, 0)];
  assert.strictEqual(F.activeTune(B), 1); assert.strictEqual(F.levelOf(B), 6);
  assert.strictEqual(F.machineTuneCost(B), cost);
  assert.strictEqual(F.craftRate(back, 'press', null), other);
  assert.strictEqual(back.money, money);
  near(F.project(back).sold.iron_ingot, 0.56, 0.03);
  assert(F.setTuneLevel(back, 0, at(1, 0), 6).ok); assert(B.ta === undefined);
  near(F.project(back).sold.iron_ingot, 0.86, 0.03);
  assert.strictEqual(back.money, money);
  assert(F.setTuneLevel(back, 0, at(1, 0), 1).ok);
  assert(F.tuneMachine(back, 0, at(1, 0)).ok);
  assert.strictEqual(F.levelOf(B), 7); assert.strictEqual(back.tune.smelter, 7);
  assert.strictEqual(F.activeTune(B), 1, 'buying a level keeps a lower active setting');
  B.tn = F.TUNE.max + F.TUNE.fine; back.tune.smelter = B.tn;
  assert(F.mastered(back, 'smelter') && F.masteredAt(B));
});
test('research and milestone bonuses apply to sales, speed and research', () => {
  const s = rich();
  assert(flat(F.bonuses(s)));
  const v = F.saleValue(s, 'gear', 50, null), r = F.labValue(s, 'gear', 50, null);
  s.research.appraisal = true; s.mile.fine = 1; s.mile.scholar = 1; s.research.lube = true;
  near(F.saleValue(s, 'gear', 50, null) / v, 1.15, 1e-9);
  near(F.labValue(s, 'gear', 50, null) / r, 1.1, 1e-9);
  near(F.craftRate(s, 'press', null) * F.MACHINES.press.t, 1.1, 1e-9);
});
test('the ledger measures where the money and research come from', () => {
  const s = rich(); dig(s, 0, 0, E); put(s, 1, 0, 'smelter', E); put(s, 2, 0, 'seller', 0);
  dig(s, 0, 2, E, 'copper_ore'); put(s, 1, 2, 'lab', 0);
  const p = F.project(s);
  near(p.value.iron_ingot, p.money, 1e-9); near(p.rpBy.copper_ore, p.rp, 1e-9);
});
test('every building is unlocked somewhere, and each product has its own', () => {
  const gated = new Set(F.RESEARCH.flatMap(t => t.machines));
  for (const k of Object.keys(F.MACHINES)) if (k !== 'smelter') assert(gated.has(k), k + ' is never unlocked');
  const main = Object.entries(F.MACHINES).filter(([k, m]) => k !== 'blast' && k !== 'recycler' && !m.wash && !m.outs).map(([, m]) => m.out); // the Megaworks make goods others make
  assert.strictEqual(new Set(main).size, main.length);
  for (const [k, m] of Object.entries(F.MACHINES)) {
    assert((m.wash ? m.out === null : F.ITEMS[m.out]) && m.in.every(i => F.ITEMS[i]) && (!m.by || F.ITEMS[m.by]) && (!m.outs || (m.out in m.outs && Object.keys(m.outs).every(i => F.ITEMS[i]))), k); // a washer gives back its ore
    assert(F.GROUPS.some(g => g[0] === m.group), k);
    assert(F.BUILD[k].cost > 0 && F.BUILD[k].n, k);
  }
});
test('the best contracts can feed the pickiest machine', () => {
  const strictest = Math.max(...Object.values(F.MACHINES).map(m => m.min));
  assert(F.purityRange(F.newState(), F.MAX_GRADE)[0] >= strictest);
});
test('every recipe adds value', () => {
  for (const [k, m] of Object.entries(F.MACHINES)) {
    if (m.wash) continue; // gives back the ore it took, purer
    const cost = m.in.reduce((t, i) => t + F.ITEMS[i].v * (m.outs ? (i === 'catalyst' ? 1 - m.cat : m.q[i] || 1) : 1), 0);
    const worth = m.outs ? Object.entries(m.outs).reduce((t, [i, n]) => t + F.ITEMS[i].v * n, 0) : F.ITEMS[m.out].v;
    assert(worth > cost * 2, `${k}: ${worth} vs ${cost}`);
  }
});

/* ---------- Megaworks: the heat core and the 3×3s that take one good to a port ---------- */
// An Arc foundry at (2,1) facing East: ore purchasers and belts on its West edge, a belt and seller on each port out.
function arcLine(ores = ['iron_ore', 'copper_ore', 'coal']) {
  const s = rich(); put(s, 2, 1, 'arcfoundry', E);
  ores.forEach((o, k) => { dig(s, 0, 1 + k, E, o); put(s, 1, 1 + k, 'belt', E); });
  for (let k = 0; k < 3; k++) { put(s, 5, 1 + k, 'belt', E); put(s, 6, 1 + k, 'seller', 0); }
  put(s, 3, 4, 'belt', S); put(s, 3, 5, 'seller', 0);
  return s;
}
test('an Arc foundry takes one good to a port and gives each product, and its slag, from a port of its own', () => {
  const s = arcLine(), ports = F.footPorts(s.rooms[0], 0, at(2, 1)).filter(p => p.kind !== 'closed').map(p => [p.j % 7, (p.j / 7) | 0, p.side, p.kind, p.it].join());
  assert.deepStrictEqual(ports.sort(), ['2,1,3,in,iron_ore', '2,2,3,in,copper_ore', '2,3,3,in,coal', '4,1,1,out,iron_ingot', '4,2,1,out,copper_ingot', '4,3,1,out,steel', '3,3,2,out,slag'].sort());
  const sim = F.createSim(s); sim.run(600);
  const runs = s.runs.arcfoundry;
  assert(runs > 20, `it runs: ${runs}`);
  for (const [it, n] of Object.entries(F.MACHINES.arcfoundry.outs)) near(sim.sold[it], runs * n, n * 2, it);
  near(sim.sold.slag, runs, 2, 'slag every cycle, out of the bottom middle');
  const back = F.revive(JSON.parse(JSON.stringify(s)));
  assert(back && back.rooms[0][at(2, 1)].inv.iron_ore, 'a busy one saves and loads, with what it holds');
  assert(F.revive(JSON.parse(JSON.stringify(Object.assign({}, s, { rooms: [s.rooms[0].map(c => c && c.t === 'arcfoundry' ? Object.assign({}, c, { po: 'junk' }) : c)] })))).rooms[0][at(2, 1)].po.constructor === Object, 'bad port queues are emptied');
  // A mixed belt can't feed it: copper on the iron port is refused, so nothing runs.
  const mixed = arcLine(['copper_ore', 'iron_ore', 'coal']); F.createSim(mixed).run(120);
  assert(!mixed.runs.arcfoundry, 'goods on the wrong ports');
});
test('turning a Megaworks machine turns its ports, and retooling can\'t move them', () => {
  const s = rich(); put(s, 2, 2, 'arcfoundry', S);
  const ins = F.footPorts(s.rooms[0], 0, at(2, 2)).filter(p => p.kind === 'in');
  assert(ins.length === 3 && ins.every(p => p.side === N_), 'facing South, it takes from the North');
  assert(!F.setOut(s, 0, at(2, 2), at(2, 4), S).ok && !F.setIn(s, 0, at(2, 2), at(2, 2), N_).ok, 'fixed ports');
});
test('tapping a port moves it to the next good, and a good leaving its last port swaps with the one arriving', () => {
  const s = arcLine(), c = cell(s, 2, 1);
  assert(F.setPortGood(s, 0, at(2, 1), at(2, 1), Wd).ok);
  assert.deepStrictEqual(F.inGoods(c), ['copper_ore', 'iron_ore', 'coal'], 'iron and copper swap');
  assert(F.setPortGood(s, 0, at(2, 1), at(4, 3), E).ok);
  assert.deepStrictEqual(F.outGoods(c), ['steel', 'copper_ingot', 'iron_ingot'], 'and the products too');
  assert(!F.setPortGood(s, 0, at(2, 1), at(3, 3), S).ok, 'the slag port is fixed');
  const back = F.revive(JSON.parse(JSON.stringify(s)));
  assert.deepStrictEqual(F.inGoods(back.rooms[0][at(2, 1)]), ['copper_ore', 'iron_ore', 'coal'], 'kept in the save');
  // The Rocket yard is bigger than six tiles too: its usual edges, one good each, every good on at least one.
  const y = rich(); put(y, 2, 2, 'rocketyard', E); const rc = cell(y, 2, 2), g = F.inGoods(rc), yard = F.MACHINES.rocketyard.in;
  assert(yard.every(i => g.includes(i)) && g.length === F.inPorts(rc).length && F.inPorts(rc).length === 11);
  assert(F.portOk(rc, -2, g[0]) && !F.portOk(rc, -2, yard.find(i => i !== g[0])), 'no mixed belts');
  // A Scrap digester has four ports for two goods: a port can double up as long as each good keeps one.
  const t = rich(); put(t, 2, 2, 'digester', E); const d = cell(t, 2, 2);
  assert.deepStrictEqual(F.inGoods(d), ['slag', 'scrap', 'slag', 'scrap']);
  assert(F.setPortGood(t, 0, at(2, 2), at(2, 2), Wd).ok); assert.deepStrictEqual(F.inGoods(d), ['scrap', 'scrap', 'slag', 'scrap']);
  assert(F.setPortGood(t, 0, at(2, 2), at(2, 4), Wd).ok); assert.deepStrictEqual(F.inGoods(d), ['slag', 'scrap', 'scrap', 'scrap'], 'slag keeps a port');
});
test('the Megaworks beat the machines they replace, and the digester eats a lot of waste for a little ore', () => {
  const worth = o => Object.entries(o).reduce((t, [i, n]) => t + F.ITEMS[i].v * n, 0);
  const arc = F.MACHINES.arcfoundry; // the same ore through smelters, crucibles and converters: 12 iron, 6 copper, 4 coal
  const apart = worth({ iron_ingot: 12 - 2 * arc.q.coal, steel: arc.q.coal, copper_ingot: arc.q.copper_ore });
  assert(worth(arc.outs) > apart * 1.25, `the Arc foundry: ${worth(arc.outs)} vs ${apart}`);
  const re = F.MACHINES.reactor; // 6 wire and 3 glass etch 3 circuits; a chip fab would spend 2 of them on its chip
  const fab = worth({ circuit: re.q.wire / 2 - 2, chip: 1 });
  assert(worth(re.outs) > fab * 1.25, `the reactor: ${worth(re.outs)} vs ${fab}`);
  const dg = F.MACHINES.digester;
  assert(dg.q.slag + dg.q.scrap >= 15 && worth(dg.outs) < (dg.q.slag + dg.q.scrap), 'lots of waste in, a few ore out');
});
test('the catalytic reactor uses a catalyst a cycle and gives back nine in ten at its own port', () => {
  const s = rich(); put(s, 2, 1, 'reactor', E);
  for (let y = 1; y <= 3; y++) put(s, 1, y, 'belt', E);
  put(s, 2, 0, 'belt', S); // the catalyst in, top left
  put(s, 4, 0, 'belt', E); put(s, 5, 0, 'seller', 0); // and out, top right
  for (const y of [2, 3]) { put(s, 5, y, 'belt', E); put(s, 6, y, 'seller', 0); }
  const c = cell(s, 2, 1);
  assert.deepStrictEqual(F.inGoods(c), ['wire', 'glass', 'gold_ingot', 'catalyst']);
  const sim = F.createSim(s);
  for (let k = 0; k < 40; k++) { for (const [it, n] of Object.entries({ wire: 6, glass: 3, gold_ingot: 1, catalyst: 1 })) c.inv[it] = Array(n * 2).fill(100); sim.run(10); }
  const runs = s.runs.reactor;
  assert(runs > 30, `it runs: ${runs}`);
  near(sim.sold.catalyst, runs * 0.9, 2, 'catalysts back');
  near(sim.sold.circuit, runs * 3, 4); near(sim.sold.chip, runs, 2);
});
test('a burning heat core speeds machines two tiles round it, and slows sellers and labs there', () => {
  const s = rich(); delete s.research.heat2;
  put(s, 0, 0, 'heatcore', E); // covers (0,0) to (1,1); its reach runs to x 3, y 3
  dig(s, 2, 1, E); put(s, 3, 1, 'smelter', E); put(s, 4, 1, 'seller', 0); // in reach, its seller not
  dig(s, 2, 7, E); put(s, 3, 7, 'smelter', E); put(s, 4, 7, 'seller', 0); // out of reach
  dig(s, 2, 3, E, 'copper_ore'); put(s, 3, 3, 'seller', 0); dig(s, 2, 5, E, 'copper_ore'); put(s, 3, 5, 'seller', 0); // selling ore, in reach and not
  const cover = F.coverOf(s, 'heatcore')[0];
  assert(cover.get(at(3, 1)) && cover.get(at(3, 3)) && !cover.get(at(4, 1)) && !cover.get(at(3, 5)), 'two tiles from its footprint');
  assert(!F.place(s, 0, at(5, 2), { t: 'heatcore', d: E }).ok, 'one to a room');
  s.research.heat2 = true; put(s, 5, 2, 'heatcore', E); assert(!F.place(s, 0, at(4, 4), { t: 'heatcore', d: E }).ok, 'two after Twin cores');
  F.remove(s, 0, at(5, 2));
  const core = cell(s, 0, 0), sim = F.createSim(s), n = {}, v = {};
  let last = 0;
  sim.onSale = (r, j) => { const all = Object.values(sim.value).reduce((a, b) => a + b, 0); n[j] = (n[j] || 0) + 1; v[j] = (v[j] || 0) + all - last; last = all; };
  for (let k = 0; k < 60; k++) { core.fx = F.BURNERS.heatcore.hold; sim.run(10); }
  near(n[at(4, 1)] / n[at(4, 7)], F.HEAT.speed, 0.1, 'half as fast again');
  near((v[at(3, 3)] / n[at(3, 3)]) / (v[at(3, 5)] / n[at(3, 5)]), F.HEAT.sell, 0.01, 'its sellers pay less');
  assert(sim.smog >= 0 && core.burn > 0, 'it burns flux');
  near(sim.speedParts(0, at(3, 1)).find(p => p.k === 'heat').x, F.HEAT.speed, 1e-9); assert(!sim.speedParts(0, at(3, 7)).some(p => p.k === 'heat'), 'its speed card names the core');
  // Labs: the same coal studied in reach and out of it.
  const one = rp => { const t = rich(); if (rp) { put(t, 0, 0, 'heatcore', E); } dig(t, 1, 2, S, 'coal'); put(t, 1, 3, 'lab', 0); const m = F.createSim(t); for (let k = 0; k < 6; k++) { if (rp) cell(t, 0, 0).fx = 4; m.run(10); } return m.rp; };
  near(one(true) / one(false), F.HEAT.rp, 0.02, 'its labs study less');
});

/* ---------- waste depots ---------- */
test('a waste depot reaches the 5×5 round it and a sanitation depot the 10×10; staff and the charter move both, and heat cores', () => {
  const s = rich(); put(s, 3, 3, 'wastedepot', 0); put(s, 0, 5, 'sanitation', E);
  for (const [x, y] of [[1, 1], [5, 5], [2, 5]]) dig(s, x, y, N_);
  dig(s, 0, 3, N_); dig(s, 6, 3, N_); dig(s, 5, 8, N_);
  const has = (x, y, b) => (F.coverOf(s, F.DUMP_KINDS)[0].get(at(x, y)) || []).includes(at(b[0], b[1]));
  assert(has(1, 1, [3, 3]) && has(5, 5, [3, 3]) && has(2, 5, [3, 3]), 'two tiles round it');
  assert(!has(0, 3, [3, 3]) && !has(6, 3, [3, 3]), 'not three');
  assert(has(5, 8, [0, 5]) && has(1, 1, [0, 5]) && !has(6, 3, [0, 5]), 'four tiles round the 2×2 sanitation depot');
  assert.strictEqual(F.reachOf(s, 'sanitation'), 6);
  // A Sweeper next to the small one: a ring more for it, none for the big one out of their reach.
  hand(s, 'reach', 'wastedepot', 1); put(s, 4, 3, 'staff', 0, { sid: 99 });
  assert(has(6, 3, [3, 3]) && has(0, 3, [3, 3]), 'a Sweeper adds a ring');
  assert.strictEqual(F.wholeReach('reach', 0.3), 1); assert.strictEqual(F.wholeReach('reach', -1.6), -2); assert.strictEqual(F.wholeReach('speed', 0.3), 0.3);
  s.pressures = ['purity', 'charters']; s.charter = { now: [{ k: 'span', t: 'wastedepot', m: -0.2 }, { k: 'span', t: 'heatcore', m: 0.2 }], left: 1e9, term: 1e9, len: 3, offer: null, rolls: 0 };
  assert.strictEqual(F.reachOf(s, 'sanitation'), 5, 'the charter takes a ring off');
  assert.strictEqual(F.reachOf(s, 'heatcore'), 5, 'and gives heat cores one');
  for (const t of ['wastedepot', 'heatcore']) for (const m of [0.2, -0.2]) assert(!/^[a-z]+$/.test(F.clauseText({ k: 'span', t, m })), 'span has words');
  assert(!/^[a-z]+$/.test(F.clauseText({ k: 'heat', t: 'heatcore', m: 0.2 })), 'heat has words');
});
test('a waste depot takes the slag of the machines in its reach and dumps it, or with Retooling sends it down a belt', () => {
  const run = (depot, out) => {
    const s = rich(); dig(s, 2, 2, E, 'copper_ore'); put(s, 3, 2, 'crucible', E); put(s, 4, 2, 'seller', 0);
    if (depot) put(s, 3, 4, 'wastedepot', 0);
    if (out) { assert(F.setDump(s, 0, at(3, 4), at(3, 4), E).ok); put(s, 4, 4, 'seller', 0); }
    const sim = F.createSim(s); sim.run(300);
    return { s, sim };
  };
  const none = run(false), dumped = run(true), sent = run(true, true);
  assert(none.sim.sold.copper_ingot < 10 && cell(none.s, 3, 2).clogged, 'without one its waste side chokes it');
  assert(dumped.sim.sold.copper_ingot > 5 * none.sim.sold.copper_ingot, 'with one it runs on');
  assert(dumped.s.runs.wastedepot > 10 && !dumped.sim.sold.slag, 'the depot dumps the slag');
  assert(sent.sim.sold.slag > 10, 'retooled, it sends the slag on'); near(sent.sim.sold.copper_ingot, dumped.sim.sold.copper_ingot, 3);
  const c = cell(sent.s, 3, 4);
  assert(F.canTake(c, 3, 'scrap', 50, sent.s) && !F.canTake(c, 3, 'iron_ore', 50, sent.s) && !F.canTake(c, 1, 'slag', 50, sent.s), 'belts can bring it waste, not on its outlet');
  c.q = [{ i: 'slag', pu: 40, p: 1, f: 0, m: 0 }];
  const back = F.revive(JSON.parse(JSON.stringify(sent.s))).rooms[0][at(3, 4)];
  assert.strictEqual(back.oe, E); assert.strictEqual(back.q.length, 1, 'its outlet and its waste are kept');
  assert(F.turn(sent.s, 0, at(3, 4)).ok && cell(sent.s, 3, 4).oe === ((E + 1) & 3), 'turning it turns its outlet');
  assert(F.setDump(sent.s, 0, at(3, 4), at(3, 4), -1).ok && cell(sent.s, 3, 4).oe === undefined, 'and it can dump again');
  const t = rich(); delete t.research.retool; put(t, 3, 4, 'wastedepot', 0); assert(!F.setDump(t, 0, at(3, 4), at(3, 4), E).ok, 'not before Retooling');
});
test('a waste depot sending onto bare floor throws its waste to the next depot in line', () => {
  const run = far => { // in the Annex, so the far depot is out of the crucible's reach
    const s = rich(2), R = 1; dig(s, 0, 2, E, 'copper_ore', 0, R); put(s, 1, 2, 'crucible', E, {}, R); put(s, 2, 2, 'seller', 0, {}, R);
    put(s, 1, 3, 'wastedepot', 0, {}, R); assert(F.setDump(s, R, at(1, 3, R), at(1, 3, R), E).ok);
    put(s, 3, 3, 'belt', N_, {}, R); s.rooms[R][at(4, 3, R)] = { t: 'wall' }; // both passed over
    const x = far ? 7 : 6; put(s, x, 3, 'wastedepot', 0, {}, R); if (!far) { assert(F.setDump(s, R, at(x, 3, R), at(x, 3, R), E).ok); put(s, x + 1, 3, 'seller', 0, {}, R); }
    const sim = F.createSim(s); sim.run(300);
    return { s, sim, src: cell(s, 1, 3, R) };
  };
  const near5 = run(false), far6 = run(true);
  assert(near5.sim.sold.slag > 10, 'five tiles on, the second depot takes it and sends it to the seller');
  assert(!far6.sim.sold.slag && far6.src.q.length === F.DUMPS.wastedepot.hold, 'six tiles on is too far: it backs up');
});
test('a waste depot in reach eats the waste a sorter sends out of its front', () => {
  const s = rich(); put(s, 2, 2, 'sorter', E); assert(F.setSort(s, 0, at(2, 2), 'item', F.WASTE).ok);
  put(s, 2, 4, 'wastedepot', 0); // in reach, not touching
  cell(s, 2, 2).q = [goods('slag', 30), goods('scrap', 30), goods('plate', 90)];
  F.createSim(s).run(3);
  assert.strictEqual(cell(s, 2, 2).q.map(g => g.i).join(), 'plate', 'the plate waits for a side lane');
  assert.strictEqual(cell(s, 2, 4).q.length + (s.runs.wastedepot || 0), 2, 'both wastes went to the depot');
  // Fed faster than it dumps, with nothing in front: a smart sorter sends the rest aside, a plain one waits.
  for (const smart of [false, true]) {
    const t = rich(); put(t, 2, 2, 'sorter', E); assert(F.setSort(t, 0, at(2, 2), 'item', F.WASTE).ok);
    if (smart) assert(F.setSmart(t, 0, at(2, 2), true).ok);
    put(t, 2, 0, 'wastedepot', 0); line(t, [[2, 3, S], [2, 4, S]]); put(t, 2, 5, 'seller', 0);
    const sim = F.createSim(t), c = cell(t, 2, 2);
    for (let k = 0; k < 240; k++) { if (c.q.length < 3) c.q.push(goods('slag', 30)); sim.run(0.25); }
    assert(t.runs.wastedepot > 100, 'the depot eats what it can');
    assert(smart ? sim.sold.slag > 50 : !sim.sold.slag, smart ? 'smart: the rest goes aside' : 'plain: it waits');
  }
});
test('staff and the charter make a heat core stronger or weaker', () => {
  const s = rich(); put(s, 0, 0, 'heatcore', E);
  near(F.heatPower(s, F.computeMods(s), 0, at(0, 0)), F.HEAT.speed, 1e-9);
  hand(s, 'heat', 'heatcore', 0.4); put(s, 2, 0, 'staff', 0, { sid: 99 });
  near(F.heatPower(s, F.computeMods(s), 0, at(0, 0)), 1 + (F.HEAT.speed - 1) * 1.4, 1e-9, 'a Stoker in reach');
  s.pressures = ['purity', 'charters']; s.charter = { now: [{ k: 'heat', t: 'heatcore', m: -0.3 }], left: 1e9, term: 1e9, len: 3, offer: null, rolls: 0 };
  near(F.heatPower(s, F.computeMods(s), 0, at(0, 0)), 1 + (F.HEAT.speed - 1) * 1.1, 1e-9, 'and a charter against it');
});

/* ---------- purchaser boosters ---------- */
test('a dispatch office and a logistics hub both reach the 5×5 round them', () => {
  const s = rich(); put(s, 3, 3, 'booster', 0); put(s, 3, 7, 'booster2', 0);
  const cover = F.coverOf(s, F.BOOST_KINDS)[0], by = (x, y) => (cover.get(at(x, y)) || []).length;
  dig(s, 2, 2, N_); dig(s, 4, 4, N_); dig(s, 1, 3, N_); dig(s, 0, 3, N_); dig(s, 1, 7, N_); dig(s, 0, 7, N_);
  const c2 = F.coverOf(s, F.BOOST_KINDS)[0], has = (x, y, b) => (c2.get(at(x, y)) || []).includes(at(b[0], b[1]));
  assert(has(2, 2, [3, 3]) && has(4, 4, [3, 3]) && has(1, 3, [3, 3]), 'two tiles round an office');
  assert(!has(0, 3, [3, 3]), 'not three away');
  assert(has(1, 7, [3, 7]) && !has(0, 7, [3, 7]), 'two tiles round a hub, no further');
  assert.strictEqual(by(0, 0), 0);
});
test('boosters burn slag, scrap or flux, flux twice as long as a load, and add up on a purchaser', () => {
  const s = rich(); put(s, 3, 3, 'booster', 0);
  const b = cell(s, 3, 3);
  assert(['slag', 'scrap', 'flux'].every(g => F.fuelOk('booster', g)) && !F.fuelOk('booster2', 'coal'), 'waste or flux, nothing else');
  assert.strictEqual(F.fuelTime(s, b, 'slag') * 3, F.BURNERS.booster.every, 'three waste make a load');
  assert.strictEqual(F.fuelTime(s, b, 'flux'), 2 * F.BURNERS.booster.every, 'flux, made on purpose, two loads');
  // A purchaser into a seller, in reach of one office, of two, and of none.
  const one = n => {
    const t = rich(); dig(t, 2, 2, E); put(t, 3, 2, 'seller', 0);
    for (let k = 0; k < n; k++) put(t, 1 + k * 2, 3, 'booster', 0);
    const m = F.createSim(t);
    for (let k = 0; k < 30; k++) { for (let q = 0; q < n; q++) { const c = cell(t, 1 + q * 2, 3); c.fx = F.BURNERS.booster.hold; c.fq = Array(c.fx).fill('flux'); } m.run(10); }
    return m.sold.iron_ore;
  };
  const none = one(0), add = F.BOOSTERS.booster.add;
  near(one(1) / none, 1 + add, 0.05, 'one office');
  near(one(2) / none, 1 + 2 * add, 0.05, 'two add, not multiply');
});
test('booster tuning is by kind: steady up to the last level, and a hub\'s last level jumps', () => {
  const s = rich(); s.money = 1e15;
  assert.strictEqual(F.boostOf(s, 'booster'), F.BOOSTERS.booster.add);
  assert(F.kindTunable(s, 'booster') && F.buyTune(s, 'booster').ok, 'tunable as soon as it is open');
  near(F.boostOf(s, 'booster'), F.BOOSTERS.booster.add + (F.BOOSTERS.booster.top - F.BOOSTERS.booster.add) / F.TUNE.max, 1e-9);
  s.tune.booster2 = F.TUNE.max - 1; const before = F.boostOf(s, 'booster2'); assert(F.buyTune(s, 'booster2').ok);
  assert.strictEqual(F.boostOf(s, 'booster2'), F.BOOSTERS.booster2.peak); assert(F.boostOf(s, 'booster2') - before > 0.2, 'the last level is a big one');
  assert(!F.buyTune(s, 'booster2').ok, 'not past the top');
  delete s.research.dispatch; assert(!F.kindTunable(s, 'booster'), 'not before the research');
  put(s, 2, 2, 'booster2', 0); const c = cell(s, 2, 2); c.fx = 2; c.fq = ['slag', 'flux']; c.fi = 'scrap'; c.burn = 15;
  const back = F.revive(JSON.parse(JSON.stringify(s)));
  assert.deepStrictEqual(back.rooms[0][at(2, 2)].fq, ['slag', 'flux']); assert.strictEqual(back.rooms[0][at(2, 2)].burn, 15);
  assert.strictEqual(back.tune.booster2, F.TUNE.max, 'its tuning is kept');
});

/* ---------- deeper belts ---------- */
const jam = depth => { // a purchaser feeding two belts that end at a building that takes nothing: they jam
  const s = rich(); s.rep.depth = depth; dig(s, 0, 0, E); line(s, [[1, 0, E], [2, 0, E]]); put(s, 3, 0, 'crucible', E);
  F.createSim(s).run(60); return s;
};
test('deeper belts hold more goods a tile, packed closer, so a jam holds more before it backs up', () => {
  for (const depth of [0, 1, 2]) {
    const s = jam(depth), n = F.SLOTS + depth;
    assert.strictEqual(F.slotsOf(s), n); near(F.gapOf(s), 1 / n, 1e-12);
    for (const x of [1, 2]) {
      const q = cell(s, x, 0).q;
      assert.strictEqual(q.length, n, `depth ${depth}`);
      q.forEach((g, k) => near(g.p, 1 - k * F.gapOf(s), 1e-6, `depth ${depth} slot ${k}`));
    }
    assert(cell(s, 2, 0).clogged, 'it still reports the jam');
  }
});
test('deeper belts carry more a second: a full outlet moves exactly what the belt can', () => {
  const rates = [];
  for (const depth of [0, 1, 2]) {
    const s = rich(); s.rep.depth = depth; s.rep.buy = 11; // purchasers that supply more than any outlet can take
    dig(s, 0, 2, E); dig(s, 1, 0, S, 'copper_ore'); line(s, [[1, 1, S]]); put(s, 1, 2, 'split', E);
    dig(s, 1, 3, N_); line(s, [[2, 2, E]]); put(s, 3, 2, 'seller', 0);
    const sold = F.project(s).sold, got = sold.iron_ore + sold.copper_ore;
    near(F.beltRate(s), F.beltSpeed(s) * (F.SLOTS + depth), 1e-12);
    near(got, F.beltRate(s), 0.05, `the outlet runs full at depth ${depth}`); rates.push(got);
  }
  assert(rates[1] > rates[0] * 1.3 && rates[2] > rates[1] * 1.2, rates.join(', '));
});
test('deeper belts survive a save, and a queue longer than the belt allows is refused', () => {
  const s = jam(2), raw = JSON.parse(JSON.stringify(s)), back = F.revive(JSON.parse(JSON.stringify(raw)));
  assert(back); assert.strictEqual(back.rep.depth, 2); assert.strictEqual(cell(back, 2, 0).q.length, 5);
  raw.rep.depth = 0; assert.strictEqual(F.revive(raw), null, 'five goods on a three-good belt');
  const wild = JSON.parse(JSON.stringify(s)); wild.rep.depth = 9; assert.strictEqual(F.revive(wild).rep.depth, 2, 'capped at two levels');
  assert.strictEqual(F.slotsOf(F.newState()), F.SLOTS, 'a new factory holds three');
});
test('Deeper belts open with Clog sensing, in two levels', () => {
  const s = F.newState(), up = F.REPEAT.find(u => u.id === 'depth'); s.rp = 1e15;
  assert(!F.upOpen(s, 'depth') && !F.buyRepeat(s, 'depth').ok, 'not before Clog sensing');
  s.research.sensing = true; assert(F.upOpen(s, 'depth'));
  assert.strictEqual(F.repeatCost(s, up), 300000);
  assert(F.buyRepeat(s, 'depth').ok); assert.strictEqual(F.repeatCost(s, up), 30000000);
  assert(F.buyRepeat(s, 'depth').ok); assert(!F.buyRepeat(s, 'depth').ok, 'only two levels');
  assert.strictEqual(F.slotsOf(s), F.SLOTS + 2);
});

/* ---------- rooms ---------- */
test('rooms grow, and with every partition blasted every open tile in them can reach every other', () => {
  let last = 0;
  F.ROOMS.slice(0, F.PLOT0).forEach((def, r) => {
    assert(def.plan.every(row => row.length === def.w && /^[.#o=]+$/.test(row)), def.n);
    const cells = F.emptyRoom(r), floor = cells.filter(c => !c).length;
    assert.strictEqual(cells.length, def.w * def.h);
    assert(floor > last, `${def.n} should have more floor than the room before`); last = floor;
    // Some floor is sealed off until a partition is blasted (the Mill's east wing, the Launch site's pad), but never by walls alone.
    const go = cells.map((c, i) => !c || c.t === 'partition' ? i : -1).filter(i => i >= 0);
    const seen = new Set([go[0]]), todo = [go[0]];
    while (todo.length) { const i = todo.pop(); for (let d = 0; d < 4; d++) { const j = F.nb(r, i, d); if (j >= 0 && (!cells[j] || cells[j].t === 'partition') && !seen.has(j)) { seen.add(j); todo.push(j); } } }
    assert.strictEqual(seen.size, go.length, def.n + ' has an area that no partition opens onto');
  });
});
test('partitions are bonus floor: a room\'s price buys the rest, and every stretch is priced by its tiles', () => {
  F.ROOMS.slice(0, F.PLOT0).forEach((def, r) => {
    const s = F.newState(); s.rooms = F.ROOMS.map((_, k) => F.emptyRoom(k)); s.money = 1e18;
    let tiles = 0; const seen = new Set();
    s.rooms[r].forEach((c, i) => { if (c && c.t === 'partition' && !seen.has(i)) { const b = F.blastArea(s, r, i); b.tiles.forEach(j => seen.add(j)); tiles += b.tiles.length; assert.strictEqual(b.cost, Math.round(def.cost * F.BLAST * b.tiles.length)); } });
    assert.strictEqual(tiles, def.plan.join('').split('=').length - 1, def.n);
    assert(def.hidden || r < 2 || tiles > 0, def.n + ' should have something to blast');
  });
});
test('walls and pillars cannot be built on, moved or removed', () => {
  const s = rich(3), wall = at(11, 0, 2), pillar = at(8, 3, 1), m = s.money;
  for (const [r, i] of [[2, wall], [1, pillar]]) {
    assert(F.isFixed(s.rooms[r][i]));
    assert(!F.place(s, r, i, { t: 'belt', d: 1 }).ok); assert(!F.remove(s, r, i).ok); assert(!F.move(s, r, i, 0, 0).ok);
  }
  assert.strictEqual(s.money, m);
});
test('projection is fast enough for five full rooms', () => {
  const s = rich(5);
  s.rooms.forEach((cells, r) => {
    const { w, h } = F.ROOMS[r];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (cells[at(x, y, r)]) continue;
      if (x % 7 === 0) s.rooms[r][at(x, y, r)] = F.newCell('buyer', E, { ore: 'iron_ore' });
      else if (x % 7 === 6) put(s, x, y, 'seller', 0, {}, r);
      else if (x % 7 === 3) put(s, x, y, 'smelter', E, {}, r);
      else put(s, x, y, 'belt', E, {}, r);
    }
  });
  const t = Date.now(); F.project(s); const ms = Date.now() - t;
  const tiles = s.rooms.reduce((n, c) => n + c.filter(x => x && !F.isFixed(x)).length, 0);
  s.prestige = F.LEVELS.length; s.pressures = null; // every mechanic at once: smog, power, wear and rust readings on every tile
  const t2 = Date.now(); F.project(s); const all = Date.now() - t2;
  console.log(`   projection of ${tiles} busy tiles: ${ms} ms, ${all} ms with every prestige mechanic`); assert(ms < 4000 && all < 4000);
});

/* ---------- vents (a pressure) ---------- */
const venty = () => { const s = rich(); s.pressures = ['vents']; return s; };
const ventLine = (s, y) => { dig(s, 1, y, E); put(s, 2, y, 'belt', E); put(s, 3, y, 'smelter', E); put(s, 4, y, 'belt', E); put(s, 5, y, 'seller', Wd); };
test('a run with vents has them in every room where they fell, and the Garage\'s are always the same, under the starter line', () => {
  const t = F.prestige(F.newState(), ['vents'], 0, true).state, g = t.rooms[0];
  assert.deepStrictEqual(g.map((c, i) => F.isVent(c) ? i : -1).filter(i => i >= 0), [at(3, 2), at(5, 2)], 'the Garage\'s two, fixed');
  const mechs = F.LEVELS.map(L => L.mech).filter(m => m !== 'vents');
  for (let mask = 0; mask < 1 << mechs.length; mask++) { // whatever else is on, the demo lines leave them room
    const b = F.newState(); b.prestige = 7;
    const cells = F.prestige(b, ['vents', ...mechs.filter((_, k) => mask >> k & 1)], 0, true).state.rooms[0];
    assert(F.isVent(cells[at(3, 2)]) && F.isVent(cells[at(5, 2)]) && cells.filter(F.isVent).length === 2, `mix ${mask}`);
  }
  assert(F.isVent(g[at(3, 2)]) && g[at(1, 2)].t === 'pipe' && g[at(2, 2)].t === 'pipe' && g[at(1, 2)].paid === 0, 'under the starter line\'s smelter, piped free');
  g[at(1, 1)] = F.newCell('buyer', E, { ore: 'iron_ore' }); g[at(3, 1)] = F.newCell('smelter', E);
  const st = F.steamOf(t, 0);
  assert(st.on.get(at(3, 1)) >= 0 && F.steamAt(st, at(3, 1)) === 1 && F.steamAt(st, at(1, 1)) === 1 && !st.on.has(at(1, 1)), 'the starter line runs at full speed; purchasers need no steam');
  g[at(1, 1)] = g[at(3, 1)] = null;
  t.money = 1e15; t.earned = 1e15; while (t.rooms.length < 6) assert(F.buyRoom(t).ok);
  t.rooms.forEach((cells, r) => {
    const { w, h } = F.ROOMS[r], vents = cells.map((c, i) => F.isVent(c) ? i : -1).filter(i => i >= 0);
    assert.strictEqual(vents.length, F.ventsFor(r), F.ROOMS[r].n);
    for (const i of vents) {
      const x = i % w, y = (i / w) | 0;
      if (r > 0) assert(x >= 2 && y >= 2 && x <= w - 3 && y <= h - 3, 'two tiles from the edge'); // the Garage's are set by hand
      for (const j of vents) if (j !== i) assert(Math.max(Math.abs(j % w - x), Math.abs(((j / w) | 0) - y)) > 1, 'never touching');
    }
  });
  assert.deepStrictEqual([0, 4, 8].map(F.ventsFor), [2, 4, 12], 'one for every 45 tiles, at least two');
  assert(!F.remove(t, 0, at(3, 2)).ok && !F.place(t, 0, at(3, 2), { t: 'belt', d: E }).ok, 'fixed, like a pillar');
  const back = F.revive(JSON.parse(JSON.stringify(t)));
  assert.deepStrictEqual(back.rooms, t.rooms, 'a save keeps them');
  const off = JSON.parse(JSON.stringify(t)); off.pressures = ['purity'];
  assert(!F.revive(off).rooms.some(cells => cells.some(F.isVent)), 'a save without the pressure has none');
  const plain = F.prestige(F.newState(), ['purity'], 0, true).state;
  assert(!plain.rooms[0].some(F.isVent) && !F.unlocked(plain, 'pipe') && F.unlocked(t, 'pipe'), 'and no vents or pipes without it');
  assert.strictEqual(F.price(t, 'pipe', null, 2), 4 * F.BUILD.pipe.cost, 'pipes double in price each room on');
});
test('steam: pressure flows out from the vent, fading a little a tile, and the machines nearest take first', () => {
  near(F.steamSpeed(6, 6), 1, 1e-9); near(F.steamSpeed(6, 12), 0.5 + F.VENT.crawl / 2, 1e-9); near(F.steamSpeed(0, 1), F.VENT.crawl, 1e-9); near(F.steamSpeed(0, 0), 1, 1e-9);
  const s = venty(); ventLine(s, 3);
  s.rooms[0][at(3, 4)] = { t: 'vent' }; put(s, 1, 4, 'pipe', 0); put(s, 2, 4, 'pipe', 0);
  let st = F.steamOf(s, 0); const k = st.net[at(3, 4)], n = st.nets[k], g = F.VENT.steam, L = F.VENT.leak;
  assert(k >= 0 && st.net[at(1, 4)] === k && n.vents === 1 && n.pipes === 2 && n.header === 1);
  near(n.S, g, 1e-9, 'a lone vent: no header pipes to fade'); near(n.D, F.POWER.run.smelt, 1e-9); assert.strictEqual(n.f, 1);
  near(st.p[at(2, 4)], g - F.POWER.run.smelt - L, 1e-9, 'the smelter beside the vent takes first');
  near(st.p[at(1, 4)], g - F.POWER.run.smelt - 2 * L, 1e-9, 'a little less each tile');
  assert.deepStrictEqual(st.kids.get(at(2, 4)), [at(1, 4)]);
  const lone = venty(); lone.rooms[0][at(3, 6)] = { t: 'vent' }; put(lone, 3, 5, 'smelter', E); put(lone, 4, 6, 'condenser', 0);
  const ls = F.steamOf(lone, 0);
  assert.strictEqual(F.steamAt(ls, at(3, 5)), 1, 'a machine right beside a vent, no pipe, takes from its budget');
  near(ls.took.get(at(4, 6)), g - F.POWER.run.smelt, 1e-9, 'and leaves the rest of it');
  const off = venty(); ventLine(off, 3);
  assert.strictEqual(F.steamAt(F.steamOf(off, 0), at(3, 3)), F.VENT.crawl);
  F.createSim(s).run(900); F.createSim(off).run(900);
  near(off.made.iron_ingot / s.made.iron_ingot, F.VENT.crawl, 0.05, 'off a network, a tenth as much:');
  s.research.traps = true; s.research.superheat = true;
  near(F.steamOf(s, 0).p[at(1, 4)], g * 1.25 - F.POWER.run.smelt - 2 * L * 0.5, 1e-9, 'Steam traps halve fade, Superheating adds a quarter');
  assert(!F.place(s, 0, at(3, 4), { t: 'pipe', d: 0 }).ok);
});
test('steam: the end of a long line starves, never below the crawl; a purchaser draws none', () => {
  const s = venty(), cells = s.rooms[0], L = F.VENT.leak, w = F.POWER.run.smelt;
  cells[at(0, 6)] = { t: 'vent' }; for (let x = 1; x < 7; x++) put(s, x, 6, 'pipe', 0);
  for (const x of [1, 3, 5]) put(s, x, 5, 'smelter', E);
  put(s, 2, 5, 'buyer', E, { ore: 'iron_ore' });
  const keep = F.VENT.steam, with_ = g => { F.VENT.steam = g; try { return F.steamOf(s, 0); } finally { F.VENT.steam = keep; } };
  let st = with_(5);
  assert.strictEqual(F.steamAt(st, at(1, 5)), 1); assert.strictEqual(F.steamAt(st, at(3, 5)), 1);
  near(F.steamAt(st, at(5, 5)), (5 - 2 * w - 5 * L) / w, 1e-9, 'the last gets what is left');
  assert.strictEqual(F.steamAt(st, at(2, 5)), 1, 'the purchaser draws none and never slows');
  st = with_(2.5);
  assert.strictEqual(F.steamAt(st, at(1, 5)), 1); near(F.steamAt(st, at(3, 5)), (2.5 - w - 3 * L) / w, 1e-9);
  assert.strictEqual(F.steamAt(st, at(5, 5)), F.VENT.crawl, 'nothing reaches it: it crawls');
  near(st.nets[0].f, st.nets[0].got / st.nets[0].D, 1e-9); assert(!F.steamFull(st));
});
test('steam: branches share evenly, from the vent and at every fork', () => {
  const s = venty(), cells = s.rooms[0], g = F.VENT.steam, L = F.VENT.leak;
  cells[at(3, 6)] = { t: 'vent' }; for (const x of [1, 2, 4, 5]) put(s, x, 6, 'pipe', 0);
  let st = F.steamOf(s, 0);
  near(st.p[at(2, 6)], g / 2 - L, 1e-9); near(st.p[at(4, 6)], g / 2 - L, 1e-9); near(st.p[at(1, 6)], g / 2 - 2 * L, 1e-9);
  const t = venty(); t.rooms[0][at(0, 6)] = { t: 'vent' }; for (const x of [1, 2, 3]) put(t, x, 6, 'pipe', 0); put(t, 2, 5, 'pipe', 0); // a fork at (2, 6)
  st = F.steamOf(t, 0);
  near(st.p[at(2, 6)], g - 2 * L, 1e-9); near(st.p[at(3, 6)], (g - 2 * L) / 2 - L, 1e-9); near(st.p[at(2, 5)], (g - 2 * L) / 2 - L, 1e-9);
});
test('steam: vents joined by pipes pool into one header, less what its pipes fade', () => {
  const s = venty(), cells = s.rooms[0], g = F.VENT.steam, L = F.VENT.leak;
  cells[at(1, 6)] = { t: 'vent' }; cells[at(3, 6)] = { t: 'vent' }; put(s, 2, 6, 'pipe', 0); put(s, 4, 6, 'pipe', 0); put(s, 2, 7, 'pipe', 0);
  const st = F.steamOf(s, 0), n = st.nets[st.net[at(1, 6)]];
  assert.strictEqual(n.header, 3); near(n.S, 2 * g - L, 1e-9, 'two vents one apart: the two added, less one pipe\'s fade');
  near(st.p[at(2, 6)], n.S, 1e-9); near(st.p[at(4, 6)], n.S / 2 - L, 1e-9, 'two branches leave the header'); near(st.p[at(2, 7)], n.S / 2 - L, 1e-9);
});
test('a machine touching two lines takes from each in proportion to what they carry', () => {
  const s = venty(), cells = s.rooms[0], g = F.VENT.steam, L = F.VENT.leak, w = F.POWER.run.smelt;
  cells[at(1, 6)] = { t: 'vent' }; put(s, 2, 6, 'pipe', 0); // carries g - L
  cells[at(5, 6)] = { t: 'vent' }; put(s, 4, 6, 'pipe', 0); put(s, 6, 6, 'pipe', 0); // two branches: g / 2 - L each
  put(s, 3, 6, 'smelter', E);
  const st = F.steamOf(s, 0), a = st.net[at(1, 6)], b = st.net[at(5, 6)], A = g - L, B = g / 2 - L;
  assert.notStrictEqual(a, b);
  near(st.nets[a].D, w * A / (A + B), 1e-9); near(st.nets[b].D, w * B / (A + B), 1e-9);
  assert.strictEqual(st.on.get(at(3, 6)), a, 'its main is the one it takes most from'); near(st.got.get(at(3, 6)), w, 1e-9);
  near(st.p[at(2, 6)], A, 1e-9, 'pressure is what reaches a tile; the machine takes from it after');
});

test('a condenser takes whatever reaches its tile, and pays a share of what steam earns in machines', () => {
  const s = venty(), cells = s.rooms[0], g = F.VENT.steam, L = F.VENT.leak, w = F.POWER.run.smelt;
  cells[at(0, 6)] = { t: 'vent' }; for (let x = 1; x < 5; x++) put(s, x, 6, 'pipe', 0);
  put(s, 1, 5, 'smelter', E); put(s, 5, 6, 'condenser', 0); // 2×1 standing at the line's end
  let st = F.steamOf(s, 0); const k = st.net[at(0, 6)];
  assert.strictEqual(st.cond.get(at(5, 6)), k); assert.strictEqual(st.nets[k].conds, 1);
  near(st.took.get(at(5, 6)), g - w - 4 * L, 1e-9); near(F.condensed(st), g - w - 4 * L, 1e-9);
  assert.deepStrictEqual(F.footPorts(cells, 0, at(5, 6)).length, 0, 'it takes no goods');
  put(s, 2, 7, 'condenser', 0); // one mid-line takes all that reaches it: nothing goes on
  st = F.steamOf(s, 0);
  near(st.took.get(at(2, 7)), g - w - 2 * L, 1e-9); assert.strictEqual(st.took.get(at(5, 6)), 0); assert.strictEqual(st.p[at(4, 6)], 0);
  near(F.condenseValue(100, 2, 20), F.VENT.cond * 100 / 20, 1e-9, 'a share of income for each unit of steam in play');
  assert.strictEqual(F.condenseValue(0, 2, 20), 0); near(F.condenseValue(10, 0, 0), F.VENT.cond * 10, 1e-9);
  const off = venty(); off.rooms[0][at(3, 4)] = { t: 'vent' }; put(off, 0, 0, 'condenser', 0);
  assert.strictEqual(F.steamOf(off, 0).cond.get(at(0, 0)), -1, 'on no network, nothing');
  const run = venty(); ventLine(run, 3); run.rooms[0][at(3, 4)] = { t: 'vent' }; put(run, 4, 4, 'condenser', 0);
  const sim = F.createSim(run); sim.run(600);
  assert(sim.condensed > 0 && sim.steamValue > 0, 'it pays once the factory earns');
  assert(sim.condensed < sim.earned - sim.condensed, `less than the line it sits beside earns: ${sim.condensed} of ${sim.earned}`);
});
test('pipefitters cut what machines draw, a Leaky staffer makes pipes fade, and the charter moves vents and fade', () => {
  const s = venty(), cells = s.rooms[0], g = F.VENT.steam, L = F.VENT.leak;
  cells[at(3, 4)] = { t: 'vent' }; put(s, 2, 4, 'pipe', 0); put(s, 4, 4, 'smelter', E);
  const base = F.steamOf(s, 0), k = base.net[at(3, 4)];
  s.staff.push({ id: 99, name: 'T', rar: 0, perks: [{ k: 'steam', t: 'machine', m: 0.2 }], flaw: { k: 'leak', t: 'pipe', m: -1 }, reach: 2, paid: 0 }); // the 8 tiles round it
  put(s, 3, 5, 'staff', 0, { sid: 99 });
  const st = F.steamOf(s, 0, F.bonuses(s), F.computeMods(s));
  near(st.nets[k].D, base.nets[k].D * 0.8, 1e-9, 'draws a fifth less');
  near(g - st.nets[k].D - st.p[at(2, 4)], 2 * L, 1e-9, 'fades twice as much');
  cells[at(1, 4)] = { t: 'vent' }; // a header of two vents and the pipe between
  s.pressures = ['vents', 'charters']; s.charter = { now: [{ k: 'steam', t: 'vent', m: 0.2 }, { k: 'leak', t: 'pipe', m: -0.5 }], left: 1e9, term: 1e9, len: 3, offer: null, rolls: 0 };
  const ch = F.steamOf(s, 0).nets[k];
  near(ch.S, 2 * g * 1.2 - L * 1.5, 1e-9, 'vents give a fifth more, pipes fade half again');
  assert.strictEqual(F.clauseText({ k: 'steam', t: 'vent', m: 0.2 }), 'Steam from vents: 20% more');
  assert.strictEqual(F.clauseText({ k: 'leak', t: 'pipe', m: -0.5 }), 'Steam pipes leak 50% more');
});
test('the steam achievements: one main, short runs and a full head of steam', () => {
  const s = venty(), cells = s.rooms[0], mile = id => F.MILESTONES.find(m => m.id === id), done = id => { const [a, b] = mile(id).progress(s); return a >= b; };
  for (const [x, y] of [[2, 2], [4, 2], [2, 4]]) cells[at(x, y)] = { t: 'vent' };
  assert(!done('onemain'));
  put(s, 3, 2, 'pipe', 0); put(s, 2, 3, 'pipe', 0); assert(done('onemain'), 'three vents, one network');
  for (const [x, y] of [[1, 2], [5, 2], [1, 4], [3, 4], [2, 5], [1, 3]]) put(s, x, y, 'smelter', E);
  assert(done('shortruns'), 'six machines at full speed on two pipes');
  for (let k = 0; k < 6; k++) put(s, k, 7, 'smelter', E); // off the network: not at full speed
  assert(!done('shortruns'));
  s.puff = F.VENT.hold; assert(done('fullsteam'));
});

/* ---------- saves ---------- */
test('save round trip, junk rejected', () => {
  const s = rich(5); dig(s, 0, 0, E); put(s, 1, 0, 'sorter', E); put(s, 2, 0, 'cutter', E); put(s, 3, 0, 'lift', E, { to: 1 });
  F.createSim(s).run(30);
  const copy = () => JSON.parse(JSON.stringify(s));
  assert.deepStrictEqual(F.revive(copy()), s);
  assert.strictEqual(F.revive({ v: 2, rooms: [] }), null); assert.strictEqual(F.revive(null), null); assert.strictEqual(F.revive({ v: 9 }), null);
  const bad = fn => { const c = copy(); fn(c); assert.strictEqual(F.revive(c), null, fn.toString()); };
  bad(c => { c.rooms[0][0].g = 9; }); bad(c => { c.rooms[0][0].ore = 'nope'; }); bad(c => { c.rooms[0][1].min = 3; });
  bad(c => { c.rooms[0][3].at = 0; }); bad(c => { c.rooms[1].pop(); }); bad(c => { c.rooms[0][2].by = 2; });
  bad(c => { c.rooms[0][1].q = [{ i: 'nope', p: 0, f: 0, pu: 1 }]; }); bad(c => { c.money = 'lots'; });
  bad(c => { c.study = [1]; }); bad(c => { c.made.gear = -1; }); bad(c => { c.tune.smelter = 99; }); bad(c => { c.tune.nope = 1; });
  bad(c => { c.best = null; });
  const walls = copy(); walls.rooms[2][at(11, 0, 2)] = null;
  assert(F.isFixed(F.revive(walls).rooms[2][at(11, 0, 2)]), 'walls come back from the layout');
});
test('build info in a save is kept, never trusted, never a reason to refuse it', () => {
  const s = F.newState(); s.meta = { v: 'v2.3', commit: 'a1b2c3d', saved: 5, first: { v: 'v1.4', commit: '0000000' } };
  assert.deepStrictEqual(F.revive(JSON.parse(JSON.stringify(s))).meta, s.meta, 'first is kept');
  assert.strictEqual(F.revive(JSON.parse(JSON.stringify(F.newState()))).meta, undefined, 'a save without meta loads');
  for (const junk of [7, 'x', [], { v: 1 }, { v: 'v1', commit: {} }]) {
    const c = JSON.parse(JSON.stringify(F.newState())); c.meta = junk;
    assert.strictEqual(F.revive(c).meta, undefined, JSON.stringify(junk));
  }
});
test('a save from before discoveries keeps its unlocks without announcing them again', () => {
  const s = F.newState(); s.earned = 5000; s.research.shaping = true; s.made.plate = 30;
  dig(s, 0, 3, E); dig(s, 1, 3, E); dig(s, 2, 3, E);
  const raw = JSON.parse(JSON.stringify(s));
  for (const k of ['sales', 'study', 'runs', 'tune', 'mile', 'told', 'best']) delete raw[k];
  raw.v = 2;
  const back = F.revive(raw);
  assert(back && back.v === 5);
  assert(back.mile.black && back.mile.payroll && back.mile.supply, JSON.stringify(back.mile));
  assert(F.unlocked(back, 'lab') && F.feature(back, 'staff'));
  assert.deepStrictEqual(F.discover(back), [], 'already told');
});
test('saves from before the room redesign are refused, not half read', () => {
  const s = rich(3), raw = JSON.parse(JSON.stringify(s));
  assert(F.revive(JSON.parse(JSON.stringify(raw))), 'a current save loads');
  const old = JSON.parse(JSON.stringify(raw)); old.rooms[2] = new Array(12 * 15).fill(null); // the Mill used to be 12 x 15
  assert.strictEqual(F.revive(old), null, 'floors that no longer match their room');
  const first = JSON.parse(JSON.stringify(raw)); first.v = 1;
  assert.strictEqual(F.revive(first), null, 'version 1 saves are no longer converted');
  assert.strictEqual(F.revive({ v: 1, rooms: [] }), null);
});

/* ---------- art ---------- */
test('every item has a well formed 10 x 10 sprite', () => {
  const A = require('../src/art.js'), known = new Set('.omldwkysbr');
  for (const [k, item] of Object.entries(F.ITEMS)) {
    const rows = A.SHAPES[item.shape];
    assert(rows, `${k}: no sprite for shape ${item.shape}`);
    assert.strictEqual(rows.length, 10, item.shape);
    for (const row of rows) { assert.strictEqual(row.length, 10, `${item.shape}: "${row}"`); for (const ch of row) assert(known.has(ch), `${item.shape}: unknown pixel ${ch}`); }
    assert(/^#[0-9a-f]{6}$/i.test(item.c), `${k}: colour must be #rrggbb`);
  }
  for (const rows of [A.COIN, A.FLASK, A.UNKNOWN]) { assert.strictEqual(rows.length, 10); rows.forEach(r => assert.strictEqual(r.length, 10, r)); }
  for (const rows of Object.values(A.ICONS)) { assert.strictEqual(rows.length, 12); rows.forEach(r => assert.strictEqual(r.length, 12, r)); }
  A.PERSON.forEach(r => assert.strictEqual(r.length, 14, r));
  A.GEM.forEach(r => assert.strictEqual(r.length, 7, r));
});
test('plain goods: every good has a shape, pattern and dull colour, none the same as another', () => {
  const A = require('../src/art.js'), seen = new Set();
  assert.deepStrictEqual(Object.keys(A.PLAIN).sort(), Object.keys(F.ITEMS).sort(), 'a good with no plain look, or one for no good');
  for (const [k, [key, col]] of Object.entries(A.PLAIN)) {
    assert(/^plain:(square|circle|diamond|hexagon):\d:[ld]$/.test(key), `${k}: ${key}`);
    assert(/^#[0-9a-f]{6}$/i.test(col), `${k}: ${col}`);
    assert(!seen.has(key + col), `${k} looks like another good`); seen.add(key + col);
  }
  assert.deepStrictEqual(A.PLAIN.iron_ore.slice(0, 1), ['plain:square:0:d'], 'raw goods are squares');
  assert(A.PLAIN.rocket[0].startsWith('plain:hexagon'), 'the top products are hexagons');
});
test('plain buildings: every building has a short label of its own, in every look', () => {
  const A = require('../src/art.js'), W = require('../src/words.js');
  for (const k of W.SKINS) {
    W.use(k.id); A.useSkin(k.id);
    const labels = Object.keys(F.BUILD).map(t => A.labelOf(t));
    assert.strictEqual(new Set(labels).size, labels.length, `${k.id}: two buildings share a label`);
    for (const l of labels) { assert(l.length >= 1 && l.length <= 4, `${k.id}: "${l}"`); for (const ch of l) assert(A.FONT[ch], `${k.id}: no letter ${ch}`); }
  }
  W.use('industrial'); A.useSkin('industrial');
});
test('every building has its own look', () => {
  const A = require('../src/art.js'), looks = new Set();
  for (const k of Object.keys(F.MACHINES)) {
    assert(A.LOOK[k], k + ' has no drawing');
    looks.add(A.LOOK[k][2].toString() + A.LOOK[k][0]);
  }
  assert.strictEqual(looks.size, Object.keys(F.MACHINES).length);
});
test('every skin draws every good, machine and building, and the rest of its look', () => {
  const A = require('../src/art.js'); require('../src/art-agrarian.js'); require('../src/art-forestry.js'); require('../src/art-reef.js'); require('../src/art-stardust.js');
  const base = '.omldwkysbrg', hex = c => /^#[0-9a-f]{6}$/i.test(c), grid = (rows, w, h, what) => {
    assert.strictEqual(rows.length, h, what); rows.forEach(r => assert.strictEqual(r.length, w, `${what}: "${r}"`));
  };
  const parts = ['line', 'gold', 'glow', 'belt', 'deck', 'shapes', 'body', 'bigBody', 'hatch', 'looks', 'trim', 'buyer', 'seller', 'lift', 'split', 'sorter',
    'scrubber', 'generator', 'depot', 'solar', 'fixer', 'rebooter', 'trip', 'helpers', 'boom', 'partition', 'crate', 'person', 'coin', 'flask', 'spark', 'floors', 'wall', 'textures', 'haze'];
  for (const sk of FW.SKINS) {
    const H = A.skinArt(sk.id).helpers;
    assert(['walker', 'claw', 'drone'].every(k => typeof H[k] === 'function') && 'yesbBkrml'.split('').every(k => hex(H.ink[k])), `${sk.id}: a fixer's helpers and their colours`);
    const S = A.skinArt(sk.id);
    assert(S, `${sk.id} has art of its own`);
    for (const k of parts) assert(S[k] !== undefined && S[k] !== null, `${sk.id} gives ${k}`);
    grid(S.trip, 5, 7, `${sk.id}: its sign for a trip`);
    if (S.items) assert.deepStrictEqual(Object.keys(S.items).sort(), Object.keys(F.ITEMS).sort(), `${sk.id} draws exactly the game's goods`);
    for (const id of Object.keys(F.ITEMS)) {
      const [shape, col] = S.items ? S.items[id] : [F.ITEMS[id].shape, F.ITEMS[id].c], rows = S.shapes[shape] || A.SHAPES[shape];
      assert(rows, `${sk.id}: ${id} has no sprite (${shape})`);
      grid(rows, 10, 10, `${sk.id}: ${shape}`);
      const known = new Set(base + Object.keys(S.ink || {}).join(''));
      for (const row of rows) for (const ch of row) assert(known.has(ch), `${sk.id}: ${shape} has an unknown pixel ${ch}`);
      assert(hex(col), `${sk.id}: ${id}'s colour must be #rrggbb`);
    }
    const looks = new Set();
    for (const k of [...Object.keys(F.MACHINES), 'lab', 'center', 'bigsell', 'biglab', 'heatcore', 'condenser', ...F.BOOST_KINDS, ...F.DUMP_KINDS]) {
      const look = S.looks[k];
      assert(look && hex(look[0]) && hex(look[1]) && typeof look[2] === 'function', `${sk.id}: ${k} has a look`);
      if (F.MACHINES[k]) looks.add(look.slice(0, 2).join() + look[2].toString());
    }
    assert.strictEqual(looks.size, Object.keys(F.MACHINES).length, `${sk.id}: every machine looks different`);
    assert.strictEqual(S.floors.length, F.PLOT0, `${sk.id} has a floor for every room`);
    assert.strictEqual(S.trim.length, F.MAX_GRADE + 1, `${sk.id} trims every contract grade`);
    grid(S.person.rows, 14, 15, `${sk.id}: staff`); grid(S.coin, 10, 10, `${sk.id}: coin`); grid(S.flask, 10, 10, `${sk.id}: flask`); grid(S.spark, 7, 7, `${sk.id}: spark`);
    for (const c of [S.line, S.gold, S.glow, ...Object.values(S.belt), ...S.deck, S.person.mat, ...S.person.shirts]) assert(hex(c), `${sk.id}: ${c} must be #rrggbb`);
    assert(S.haze.length === 3 && S.haze.every(n => Number.isInteger(n) && n >= 0 && n < 256), `${sk.id}: haze is r, g, b`);
    assert.strictEqual(A.useSkin(sk.id), true, `${sk.id} can be put in use`);
  }
  assert.strictEqual(A.useSkin('steampunk'), false, 'an unknown skin draws as industrial');
  A.useSkin('industrial');
  // Every skin's art is in the built page, and a skin offered to players has art of its own.
  const build = fs.readFileSync(path.join(__dirname, '..', 'build.js'), 'utf8');
  for (const f of fs.readdirSync(path.join(__dirname, '..', 'src')).filter(f => /^art-.*\.js$/.test(f))) assert(build.includes(`'${f}'`), `build.js includes ${f}`);
  for (const sk of FW.SKINS) if (sk.ready) assert(A.skinArt(sk.id), `${sk.id} is offered to players and has art`);
});
test('goods follow the drawn belt from edge to edge', () => {
  const A = require('../src/art.js'), T = A.T;
  const edge = d => [T / 2 + F.DX[d] * T / 2, T / 2 + F.DY[d] * T / 2];
  for (let f = 0; f < 4; f++) for (let o = 0; o < 4; o++) {
    if (f === o) continue;
    for (const [p, side] of [[0, f], [1, o]]) A.pathPoint(f, o, p).forEach((v, k) => near(v, edge(side)[k], 1e-6, `${f}>${o} at ${p}`));
    for (let p = 0; p <= 1; p += .1) { const [x, y] = A.pathPoint(f, o, p); assert(A.measure(f, o, x, y)[0] < 1e-6, `${f}>${o} leaves the belt`); }
  }
});
/* ---------- routing and operating modes ---------- */
test('an item sorter sends one kind ahead and everything else aside', () => {
  const s = rich(); put(s, 2, 2, 'sorter', E);
  assert(F.setSort(s, 0, at(2, 2), 'item', 'wire').ok);
  line(s, [[3, 2, E], [4, 2, E], [2, 3, S], [2, 4, S]]);
  cell(s, 2, 2).q = [goods('wire', 30), goods('plate', 90)];
  const sim = F.createSim(s); sim.run(1); cell(s, 2, 2).q.push(goods('plate', 90)); sim.run(3);
  const ahead = [...cell(s, 3, 2).q, ...cell(s, 4, 2).q].map(g => g.i), aside = [...cell(s, 2, 3).q, ...cell(s, 2, 4).q].map(g => g.i);
  assert.deepStrictEqual(ahead, ['wire']); assert(aside.length && aside.every(i => i === 'plate'), aside);
  assert(F.setSort(s, 0, at(2, 2), 'item', F.WASTE).ok);
  assert(F.sortsAhead(cell(s, 2, 2), 'slag', 0) && F.sortsAhead(cell(s, 2, 2), 'scrap', 0) && !F.sortsAhead(cell(s, 2, 2), 'sand', 0));
  assert(F.setSort(s, 0, at(2, 2), 'purity').ok); assert.strictEqual(cell(s, 2, 2).mode, undefined);
});
test('sorters and splitter priority come with Smart routing; with purity, Assaying lets sorters split by purity', () => {
  const s = F.newState(); s.pressures = ['purity']; s.money = 1e6; s.research.logistics = true; s.research.copper = true; s.research.assaying = true;
  // Assaying alone brings no sorters, and Smart routing no longer waits for it.
  assert(!F.unlocked(s, 'sorter')); assert.deepStrictEqual(F.RESEARCH.find(t => t.id === 'routing').req, ['logistics', 'copper']);
  put(s, 3, 4, 'split', E); assert(!F.setPrio(s, 0, at(3, 4), 1).ok);
  s.research.routing = true; assert(F.setPrio(s, 0, at(3, 4), 1).ok);
  // A new sorter sorts by good unless purity was picked; either kind can be switched.
  put(s, 1, 4, 'sorter', E); assert.strictEqual(cell(s, 1, 4).mode, 'item'); assert.strictEqual(cell(s, 1, 4).item, F.WASTE);
  assert(F.setSort(s, 0, at(1, 4), 'item', 'wire').ok); assert(!F.setSort(s, 0, at(1, 4), 'item', 'unobtainium').ok);
  assert(F.setSort(s, 0, at(1, 4), 'purity').ok); assert.strictEqual(cell(s, 1, 4).mode, undefined);
  assert(F.setMin(s, 0, at(1, 4), 70).ok);
  s.pick.sort = 'purity'; put(s, 1, 6, 'sorter', E); assert.strictEqual(cell(s, 1, 6).mode, undefined); assert.strictEqual(cell(s, 1, 6).min, 70);
  // Without Assaying, purity can't be picked and a request for it gives a sorter by good.
  delete s.research.assaying; assert(!F.puritySort(s));
  assert(!F.setSort(s, 0, at(1, 4), 'purity').ok); assert(!F.setMin(s, 0, at(1, 4), 40).ok);
  put(s, 1, 8, 'sorter', E, { mode: 'purity' }); assert.strictEqual(cell(s, 1, 8).mode, 'item');
  // The pick survives a save; junk becomes 'item'.
  assert.strictEqual(F.revive(JSON.parse(JSON.stringify(s))).pick.sort, 'purity');
  const junk = JSON.parse(JSON.stringify(s)); junk.pick.sort = 'weird'; assert.strictEqual(F.revive(junk).pick.sort, 'item');
});
test('a blueprint keeps each sorter\'s kind, falling back to by good without Assaying', () => {
  const s = rich(); put(s, 0, 0, 'sorter', E, { mode: 'purity', min: 70 }); put(s, 1, 0, 'sorter', E); F.setSort(s, 0, at(1, 0), 'item', 'wire');
  const bp = F.capture(s, 0, { x0: 0, y0: 0, x1: 1, y1: 0 });
  assert(F.stamp(s, 0, 0, 2, bp).ok);
  assert.strictEqual(cell(s, 0, 2).mode, undefined); assert.strictEqual(cell(s, 0, 2).min, 70); assert.strictEqual(cell(s, 1, 2).item, 'wire');
  delete s.research.assaying; assert(F.stamp(s, 0, 0, 4, bp).ok);
  assert.strictEqual(cell(s, 0, 4).mode, 'item'); assert.strictEqual(cell(s, 0, 4).item, F.WASTE); assert.strictEqual(cell(s, 1, 4).item, 'wire');
});
test('a priority splitter fills its chosen side first and only spills the overflow', () => {
  const s = rich(); twin(s);
  assert(F.setPrio(s, 0, at(2, 4), N_).ok);
  const p = F.project(s);
  // One purchaser makes 1 ore a second; a smelter takes 0.5. The top one runs flat out, the bottom gets the rest.
  const sim = F.createSim(s); sim.run(120);
  const top = cell(s, 4, 3), bottom = cell(s, 4, 5);
  assert(F.load(top) > 0.95, 'top busy ' + F.load(top));
  near(p.sold.iron_ingot, 0.5 + 0.5 * F.load(bottom), 0.1);
  F.setPrio(s, 0, at(2, 4), null); assert.strictEqual(cell(s, 2, 4).prio, undefined);
});
test('a lift reports how many goods a second it carries', () => {
  const s = rich(2);
  dig(s, 0, 0, E); put(s, 1, 0, 'lift', E, { to: 1, at: at(9, 12, 1) }); put(s, 10, 12, 'seller', 0, {}, 1);
  F.createSim(s).run(60);
  near(cell(s, 1, 0).flow, 1, 0.1);
});
test('clean mode makes no byproduct and runs slower; overdrive runs faster, dirtier and doubles it', () => {
  const run = op => {
    const s = rich(); s.research.modes = true;
    dig(s, 0, 0, E, 'copper_ore', 2); put(s, 1, 0, 'crucible', E); put(s, 2, 0, 'seller', 0); put(s, 1, 1, 'seller', 0);
    assert(F.setOp(s, 0, at(1, 0), op).ok, op);
    const p = F.project(s);
    return { ingots: p.sold.copper_ingot || 0, slag: p.sold.slag || 0, pure: p.value.copper_ingot / (p.sold.copper_ingot * F.ITEMS.copper_ingot.v) };
  };
  const std = run('std'), clean = run('clean'), over = run('over');
  near(clean.ingots, std.ingots / 1.2, 0.03); assert.strictEqual(clean.slag, 0);
  near(over.ingots, std.ingots / 0.75, 0.03); near(over.slag, over.ingots, 0.03); near(std.slag, std.ingots / 2, 0.03);
  near(F.worth(0) + (std.pure - over.pure), F.worth(10), 0.02, 'ten points of purity');
});
test('operating modes need research, and a machine with a byproduct', () => {
  const s = rich(); s.pressures = []; delete s.research.modes; put(s, 1, 0, 'crucible', E); put(s, 1, 2, 'smelter', E);
  assert(!F.setOp(s, 0, at(1, 0), 'over').ok);
  s.research.modes = true;
  assert(F.setOp(s, 0, at(1, 0), 'clean').ok); assert(F.setOp(s, 0, at(1, 0), 'over').ok);
  assert(!F.setOp(s, 0, at(1, 2), 'clean').ok); assert(!F.setOp(s, 0, at(1, 2), 'over').ok, 'no byproduct, no modes');
  assert(F.setOp(s, 0, at(1, 0), 'std').ok);
  assert.strictEqual(cell(s, 1, 0).op, undefined);
  cell(s, 1, 2).op = 'over'; cell(s, 1, 0).op = 'bogus';
  const back = F.revive(JSON.parse(JSON.stringify(s)));
  assert.strictEqual(back.rooms[0][at(1, 2)].op, undefined); assert.strictEqual(back.rooms[0][at(1, 0)].op, undefined);
});
test('a machine with no byproduct has modes when a pressure makes them more than speed', () => {
  const fits = (pressures, t, op) => F.opFits(Object.assign(rich(), { pressures }), t, op);
  assert(!fits([], 'smelter', 'clean') && !fits([], 'smelter', 'over'), 'no pressures: only speed');
  assert(fits(['pollution'], 'smelter', 'clean') && fits(['pollution'], 'smelter', 'over'), 'smog');
  assert(!fits(['pollution'], 'recycler', 'clean') && !fits(['pollution'], 'recycler', 'over'), 'a green machine\'s smog ignores modes');
  for (const p of ['purity', 'wear']) assert(fits([p], 'smelter', 'over') && !fits([p], 'smelter', 'clean'), p + ': Overdrive only');
  assert(!fits(['power'], 'smelter', 'over'), 'power draw ignores modes');
  // A mode a run doesn't allow is dropped on load.
  const s = rich(); s.research.modes = true; s.pressures = ['pollution']; put(s, 1, 2, 'smelter', E);
  assert(F.setOp(s, 0, at(1, 2), 'clean').ok);
  assert.strictEqual(F.revive(JSON.parse(JSON.stringify(s))).rooms[0][at(1, 2)].op, 'clean');
  s.pressures = ['purity']; assert.strictEqual(F.revive(JSON.parse(JSON.stringify(s))).rooms[0][at(1, 2)].op, undefined);
});

/* ---------- big buildings ---------- */
const subOf = (s, x, y, ax, ay) => { const c = cell(s, x, y); return !!c && c.t === 'sub' && c.at === at(ax, ay); };
test('big buildings cover their footprint and turn about their top-left tile', () => {
  const xy = j => [j % 7, (j / 7) | 0];
  const outAt = (t, d) => xy(F.outTile(0, at(2, 2), { t, d }));
  assert.deepStrictEqual([1, 2, 3, 0].map(d => outAt('motorshop', d)), [[3, 2], [2, 3], [2, 2], [2, 2]]);
  assert.deepStrictEqual([1, 2, 3, 0].map(d => outAt('dronebay', d)), [[3, 3], [2, 3], [2, 2], [3, 2]]);
  assert.deepStrictEqual(F.footTiles(0, at(2, 2), 'motorshop', 2).map(xy), [[2, 2], [2, 3]]);
  assert.deepStrictEqual(F.footTiles(0, at(2, 2), 'motorshop', 1).map(xy), [[2, 2], [3, 2]]);
  assert.strictEqual(F.footTiles(0, at(6, 0), 'motorshop', 1), null, 'runs off the floor');
  for (const t of Object.keys(F.FOOT)) assert(!(F.MACHINES[t] || {}).by || F.PORTS[t].by, t + ': big buildings have no byproduct port, but a Megaworks one has a port of its own');
});
test('a big building takes its whole footprint, and goes as one from any part', () => {
  const s = rich(), m = s.money;
  put(s, 2, 2, 'dronebay', E);
  assert(subOf(s, 3, 2, 2, 2) && subOf(s, 2, 3, 2, 2) && subOf(s, 3, 3, 2, 2));
  assert(!F.place(s, 0, at(3, 3), { t: 'belt', d: E }).ok, 'its tiles are taken');
  assert(!F.place(s, 0, at(1, 2), { t: 'motorshop', d: E }).ok, 'no overlapping');
  assert(!F.place(s, 0, at(6, 5), { t: 'motorshop', d: E }).ok, 'no running off the floor');
  put(s, 0, 1, 'motorshop', E);
  const res = F.remove(s, 0, at(3, 3));
  assert(res.ok); assert.strictEqual(res.refund, F.BUILD.dronebay.cost);
  for (const [x, y] of [[2, 2], [3, 2], [2, 3], [3, 3]]) assert.strictEqual(cell(s, x, y), null);
  assert(cell(s, 0, 1).t === 'motorshop' && subOf(s, 1, 1, 0, 1));
  assert.strictEqual(s.money, m - F.BUILD.motorshop.cost);
});
test('goods go into a big building through any outside edge but its output', () => {
  const s = rich();
  put(s, 2, 2, 'motorshop', E); put(s, 4, 2, 'seller', 0); // output leaves (3,2) to the East
  const feeds = [[1, 2, E, 'motor', Wd], [2, 1, S, 'beam', N_], [3, 3, N_, 'gear', S]];
  for (const [x, y, d] of feeds) put(s, x, y, 'belt', d);
  wire(s, 2, 2);
  const sim = F.createSim(s);
  for (let n = 0; n < 600; n++) {
    for (const [x, y, , item, f] of feeds) if (!cell(s, x, y).q.length) cell(s, x, y).q.push(Object.assign(goods(item, 60), { f }));
    sim.step();
  }
  assert(sim.sold.engine >= 9, 'engines ' + sim.sold.engine);
  assert.strictEqual(F.portAt(s.rooms[0], 0, at(2, 2), at(3, 2), E), 'out');
  assert.strictEqual(F.portAt(s.rooms[0], 0, at(2, 2), at(2, 2), E), null, 'the seam inside');
  assert.strictEqual(F.portAt(s.rooms[0], 0, at(2, 2), at(3, 2), N_), 'in');
  assert.deepStrictEqual(F.outsAt(s.rooms[0], 0, at(3, 2)), [E]); assert.deepStrictEqual(F.outsAt(s.rooms[0], 0, at(2, 2)), []);
});
test('turning a big building skips facings it has no room for', () => {
  const s = rich();
  put(s, 5, 0, 'motorshop', E); put(s, 5, 1, 'belt', E);
  assert(F.turn(s, 0, at(6, 0)).ok);
  assert.strictEqual(cell(s, 5, 0).d, Wd, 'South would hit the belt, so West');
  assert(subOf(s, 6, 0, 5, 0));
  assert(F.turn(s, 0, at(5, 0)).ok);
  assert.strictEqual(cell(s, 5, 0).d, E, 'North would hit the belt too, so round to East');
  const t = rich(); put(t, 0, 0, 'motorshop', S); put(t, 1, 0, 'belt', E); put(t, 1, 1, 'belt', E);
  assert(F.turn(t, 0, at(0, 1)).ok); assert.strictEqual(cell(t, 0, 0).d, N_, 'West is blocked, so it turns right round');
});
test('a big building moves whole, even one tile over its old spot', () => {
  const s = rich(); put(s, 0, 0, 'dronebay', E);
  assert(F.move(s, 0, at(1, 1), 0, at(1, 0)).ok);
  assert.strictEqual(cell(s, 1, 0).t, 'dronebay'); assert.strictEqual(cell(s, 0, 0), null); assert.strictEqual(cell(s, 0, 1), null);
  assert(subOf(s, 2, 0, 1, 0) && subOf(s, 1, 1, 1, 0) && subOf(s, 2, 1, 1, 0));
  put(s, 5, 5, 'belt', E);
  assert(!F.move(s, 0, at(1, 0), 0, at(4, 4)).ok, 'the belt is in the way');
});
test('staff next to any part of a big building boost it once', () => {
  const s = rich(); put(s, 2, 2, 'dronebay', E);
  s.staff.push({ id: 99, name: 'Wren', title: 'Fitter', rar: 4, perks: [{ k: 'speed', t: 'assemble', m: 0.3 }], look: 1, paid: 0 });
  assert(F.place(s, 0, at(4, 3), { t: 'staff', sid: 99 }).ok);
  const mods = F.computeMods(s)[0];
  assert.strictEqual(mods[at(2, 2)].speed, 0.3); assert.strictEqual(mods[at(3, 3)], null);
});
test('a splitter beside a big building feeds it', () => {
  const s = rich(); dig(s, 0, 2, E); put(s, 1, 2, 'split', E); put(s, 2, 2, 'dronebay', E);
  assert.deepStrictEqual(outs(s, 1, 2), [E]);
});
test('saves lay big buildings out again, and pay back any that no longer fit', () => {
  const s = rich(); put(s, 2, 2, 'dronebay', E);
  const raw = JSON.parse(JSON.stringify(s));
  raw.rooms[0][at(3, 3)] = null;
  let back = F.revive(JSON.parse(JSON.stringify(raw)));
  assert(subOf(back, 3, 3, 2, 2), 'parts rebuilt');
  raw.rooms[0][at(3, 3)] = F.newCell('belt', E);
  back = F.revive(raw);
  assert.strictEqual(back.rooms[0][at(2, 2)], null); assert.strictEqual(back.rooms[0][at(3, 2)], null);
  assert.strictEqual(back.rooms[0][at(3, 3)].t, 'belt');
  assert.strictEqual(back.money, s.money + F.BUILD.dronebay.cost);
});

/* ---------- flux, reports and partitions ---------- */
// Keep belts topped up with goods, one kind per belt, for `ticks` steps.
function feed(s, sim, belts, ticks) {
  for (let n = 0; n < ticks; n++) {
    for (const [x, y, item, pu, f] of belts) if (!cell(s, x, y).q.length) cell(s, x, y).q.push(Object.assign(goods(item, pu), { f }));
    sim.step();
  }
}
test('a flux washer gives back the ore it took, 12 points purer, using one flux each', () => {
  const s = rich(); put(s, 2, 2, 'washer', E); line(s, [[3, 2, E], [4, 2, E], [5, 2, E]]);
  put(s, 2, 1, 'belt', S); put(s, 2, 3, 'belt', N_);
  const sim = F.createSim(s);
  feed(s, sim, [[2, 1, 'copper_ore', 40, N_], [2, 3, 'flux', 10, S]], 60);
  const out = [3, 4, 5].flatMap(x => cell(s, x, 2).q);
  assert(out.length >= 2, 'washed ' + out.length);
  assert(out.every(g => g.i === 'copper_ore' && g.pu === 52), JSON.stringify(out));
  assert.strictEqual(s.runs.washer, out.length + cell(s, 2, 2).out.length);
  assert(!F.takesIn(F.MACHINES.washer, 'plate') && F.takesIn(F.MACHINES.washer, 'gold_ore') && F.takesIn(F.MACHINES.washer, 'flux'));
});
test('a washer never pushes purity past 100, and saves keep which ore it holds', () => {
  const s = rich(); put(s, 2, 2, 'washer', E); put(s, 2, 1, 'belt', S); put(s, 2, 3, 'belt', N_);
  const sim = F.createSim(s);
  feed(s, sim, [[2, 1, 'iron_ore', 95, N_], [2, 3, 'flux', 10, S]], 40);
  const c = cell(s, 2, 2);
  assert(c.out.length && c.out.every(p => p === 100) && c.outIt.every(i => i === 'iron_ore'));
  const back = F.revive(JSON.parse(JSON.stringify(s))).rooms[0][at(2, 2)];
  assert.deepStrictEqual(back.outIt, c.outIt);
  c.outIt = ['plate']; assert.deepStrictEqual(F.revive(JSON.parse(JSON.stringify(s))).rooms[0][at(2, 2)].out, [], 'a bad record is dropped');
});
test('a flux mill turns slag and coal into flux', () => {
  const s = rich(); put(s, 2, 2, 'fluxmill', E); put(s, 3, 2, 'seller', 0); put(s, 2, 1, 'belt', S); put(s, 2, 3, 'belt', N_);
  const sim = F.createSim(s);
  feed(s, sim, [[2, 1, 'slag', 30, N_], [2, 3, 'coal', 30, S]], 100);
  assert(sim.sold.flux >= 4, 'flux ' + sim.sold.flux);
});
test('a research center takes only reports, from any side, at 2.5 times the research', () => {
  const s = rich(); put(s, 2, 2, 'center', 0); put(s, 1, 2, 'belt', E); put(s, 4, 3, 'belt', Wd);
  const sim = F.createSim(s);
  feed(s, sim, [[1, 2, 'assay_report', 50, Wd], [4, 3, 'plate', 50, E]], 50);
  const studied = s.study.assay_report;
  assert(studied >= 5 && !s.study.plate, JSON.stringify(s.study));
  near(sim.rp, studied * F.labValue(s, 'assay_report', 50, null, sim.B) * F.CENTER_RP, 1e-6);
  assert(cell(s, 4, 3).clogged, 'plates back up');
  assert(F.takesAt(s.rooms[0], 0, at(3, 3), S) && F.takesAt(s.rooms[0], 0, at(3, 3), E), 'every outside edge');
  assert.strictEqual(F.family('center'), 'lab', 'scientists boost it');
});
test('partitions block building until blasted open, and stay open in the save', () => {
  const s = rich(3), r = 2, tile = at(10, 4, r), door = at(9, 11, r); // the Mill's block above its east wing, and the wing's door
  assert.strictEqual(cell(s, 10, 4, r).t, 'partition'); assert(F.isFixed(cell(s, 10, 4, r)));
  assert(!F.place(s, r, tile, { t: 'belt', d: E }).ok);
  const b = F.blastArea(s, r, at(13, 7, r));
  assert.strictEqual(b.tiles.length, 16); assert.strictEqual(b.cost, Math.round(F.ROOMS[r].cost * F.BLAST * 16));
  const m = s.money, res = F.blast(s, r, tile);
  assert(res.ok); assert.strictEqual(s.money, m - b.cost);
  assert.strictEqual(cell(s, 13, 7, r), null); assert.strictEqual(cell(s, 9, 11, r).t, 'partition', 'the other one stays');
  put(s, 11, 5, 'belt', E, {}, r);
  const back = F.revive(JSON.parse(JSON.stringify(s)));
  assert.strictEqual(back.rooms[r][at(13, 7, r)], null); assert.strictEqual(back.rooms[r][at(11, 5, r)].t, 'belt');
  assert.strictEqual(back.rooms[r][door].t, 'partition');
  const poor = rich(3); poor.money = 10; assert(!F.blast(poor, r, tile).ok);
  assert.strictEqual(F.blastArea(rich(3), r, door).tiles.length, 2, 'the door is two tiles wide, one belt each way');
});

test('the hidden room opens by itself once every wall is down and every tile is built on', () => {
  const s = rich(F.BUYABLE), hide = F.ROOMS[F.BUYABLE]; s.earned = 1e18;
  assert(hide.hidden, 'it comes last'); assert(!F.roomShown(s) && !F.buyRoom(s).ok, 'it is never for sale');
  assert(hide.w * hide.h > Math.max(...F.ROOMS.slice(0, F.BUYABLE).map(d => d.w * d.h)), 'bigger than any other room');
  assert(!/[#o=]/.test(hide.plan.join('')), 'and bare');
  const fill = except => s.rooms.forEach((cells, r) => cells.forEach((c, i) => { if (!c && !(except && except[0] === r && except[1] === i)) cells[i] = F.newCell('belt', E); }));
  const blastAll = () => s.rooms.forEach((cells, r) => cells.forEach((c, i) => { if (c && c.t === 'partition') { s.money = 1e15; F.blast(s, r, i); } }));
  fill();
  assert(!F.hiddenReady(s) && !F.discover(s).some(n => n.k === 'room'), 'every free tile built on, but walls still stand');
  blastAll();
  assert(!F.hiddenReady(s), 'the floor under the walls has to be built on too');
  fill();
  const spare = s.rooms[1].findIndex(c => c && c.t === 'belt'); s.rooms[1][spare] = null; // one tile lies free again
  assert(!F.hiddenReady(s) && s.rooms.length === F.BUYABLE, 'one free tile keeps it shut');
  s.rooms[1][spare] = F.newCell('belt', E);
  assert(F.hiddenReady(s));
  assert.deepStrictEqual(F.discover(s).filter(n => n.k === 'room'), [{ k: 'room', id: 'hidden' }]);
  assert.strictEqual(s.rooms.length, F.BUYABLE + 1);
  const room = s.rooms[F.BUYABLE];
  assert(room.length === hide.w * hide.h && room.every(c => !c), 'it opens empty');
  assert.strictEqual(F.AIR[F.BUYABLE], room.length, 'its floor clears smog and brings power like any other');
  assert.deepStrictEqual(F.discover(s).filter(n => n.k === 'room'), [], 'it opens once');
  assert.deepStrictEqual(F.completion(s).parts.find(p => p[0] === 'Rooms'), ['Rooms', F.BUYABLE, F.BUYABLE], 'the secret never shows in the count');
  const back = F.revive(JSON.parse(JSON.stringify(s)));
  assert.strictEqual(back.rooms.length, F.BUYABLE + 1, 'and it stays in the save');
  put(back, 3, 3, 'belt', E, {}, F.BUYABLE); assert.strictEqual(cell(back, 3, 3, F.BUYABLE).t, 'belt', 'you can build in it');
});

/* ---------- areas and blueprints ---------- */
test('a copied line stamps elsewhere, paying current prices, and runs the same', () => {
  const s = rich(); dig(s, 0, 0, E); put(s, 1, 0, 'smelter', E); put(s, 2, 0, 'seller', 0);
  const one = F.project(s).money;
  const bp = F.capture(s, 0, { x0: 0, y0: 0, x1: 2, y1: 0 });
  assert.deepStrictEqual([bp.w, bp.h, bp.cells.length], [3, 1, 3]);
  const m = s.money, cost = F.stampCost(s, bp);
  assert.strictEqual(cost, F.price(s, 'buyer', 'iron_ore') + F.BUILD.smelter.cost + F.BUILD.seller.cost);
  const res = F.stamp(s, 0, 0, 4, bp);
  assert(res.ok, res.err); assert.strictEqual(s.money, m - cost);
  assert.deepStrictEqual([cell(s, 0, 4).t, cell(s, 1, 4).t, cell(s, 2, 4).t], ['buyer', 'smelter', 'seller']);
  near(F.project(s).money, 2 * one, 0.2);
});
test('stamping is all or nothing', () => {
  const s = rich(); dig(s, 0, 0, E); put(s, 1, 0, 'smelter', E);
  const bp = F.capture(s, 0, { x0: 0, y0: 0, x1: 1, y1: 0 });
  put(s, 6, 3, 'belt', E); const blocked = JSON.stringify(s);
  assert(!F.stamp(s, 0, 5, 3, bp).ok); assert.strictEqual(JSON.stringify(s), blocked, 'in the way');
  assert(!F.stamp(s, 0, 6, 5, bp).ok, 'off the floor');
  s.money = 1; assert(!F.stamp(s, 0, 0, 6, bp).ok, 'too poor');
  const t = F.newState(); t.money = 1e6;
  assert(!F.stamp(t, 0, 0, 6, { w: 1, h: 1, cells: [{ dx: 0, dy: 0, t: 'chipfab', d: E }] }).ok, 'nothing unlocked');
});
test('blueprint slots: 5 to start, 10 with Drafting, 20 with the late research, and back to 5 after a fresh start', () => {
  const s = F.newState(); assert.strictEqual(F.bpCap(s), 5);
  s.research.timing = true; s.research.drafting = true; assert.strictEqual(F.bpCap(s), 10);
  s.research.computing = true; s.research.archives = true; assert.strictEqual(F.bpCap(s), 20);
  while (s.rooms.length < F.PRESTIGE.gate) { s.money = 1e15; assert(F.buyRoom(s).ok); }
  const res = F.prestige(s, []); assert(res.ok, res.err); assert.strictEqual(F.bpCap(res.state), 5);
});
test('a blueprint from an earlier run builds what is unlocked and leaves the rest out', () => {
  const t = F.newState(); t.money = 1e6;
  const bp = { w: 4, h: 1, cells: [{ dx: 0, dy: 0, t: 'buyer', d: E, ore: 'iron_ore' }, { dx: 1, dy: 0, t: 'chipfab', d: E },
    { dx: 2, dy: 0, t: 'buyer', d: E, ore: 'copper_ore' }, { dx: 3, dy: 0, t: 'seller', d: E }] };
  assert.strictEqual(F.usableBp(t, bp).skip, 2);
  assert.strictEqual(F.stampCost(t, bp), F.price(t, 'buyer', 'iron_ore') + F.BUILD.seller.cost, 'locked parts cost nothing');
  put(t, 1, 6, 'belt', E); put(t, 2, 6, 'belt', E); // where the locked parts would go: no clash
  const res = F.stamp(t, 0, 0, 6, bp);
  assert(res.ok, res.err); assert.deepStrictEqual([res.n, res.skip], [2, 2]);
  assert.deepStrictEqual([cell(t, 0, 6).t, cell(t, 1, 6).t, cell(t, 2, 6).t, cell(t, 3, 6).t], ['buyer', 'belt', 'belt', 'seller']);
});
test('a blueprint keeps its settings, and big buildings stretch it to fit', () => {
  const s = rich(); put(s, 0, 0, 'sorter', E); F.setSort(s, 0, at(0, 0), 'item', 'wire'); put(s, 1, 0, 'split', E); F.setPrio(s, 0, at(1, 0), S);
  put(s, 2, 0, 'crucible', E); F.setOp(s, 0, at(2, 0), 'clean'); put(s, 3, 0, 'dronebay', E);
  const bp = F.capture(s, 0, { x0: 0, y0: 0, x1: 3, y1: 0 });
  assert.deepStrictEqual([bp.w, bp.h], [5, 2], 'the hangar reaches past the area');
  assert(F.stamp(s, 0, 0, 5, bp).ok);
  assert.strictEqual(cell(s, 0, 5).item, 'wire'); assert.strictEqual(cell(s, 1, 5).prio, S); assert.strictEqual(cell(s, 2, 5).op, 'clean');
  assert(subOf(s, 4, 6, 3, 5));
});
test('turning a blueprint four times, or mirroring it twice, gives it back', () => {
  const s = rich(); line(s, [[0, 0, E], [1, 0, S]]); put(s, 1, 1, 'sorter', S, { side: 1 }); put(s, 2, 0, 'motorshop', E); put(s, 0, 2, 'split', E); F.setPrio(s, 0, at(0, 2), N_);
  const bp = F.capture(s, 0, { x0: 0, y0: 0, x1: 3, y1: 2 }), norm = b => JSON.stringify(b.cells.slice().sort((p, q) => p.dy - q.dy || p.dx - q.dx));
  let b = bp; for (let k = 0; k < 4; k++) b = F.rotateBp(b);
  assert.strictEqual(norm(b), norm(bp)); assert.deepStrictEqual([b.w, b.h], [bp.w, bp.h]);
  assert.strictEqual(norm(F.mirrorBp(F.mirrorBp(bp))), norm(bp));
});
test('a turned blueprint builds the line turned, and a mirrored one runs the other way', () => {
  const s = rich(); dig(s, 0, 0, E); put(s, 1, 0, 'smelter', E); put(s, 2, 0, 'seller', 0); put(s, 3, 0, 'motorshop', E);
  const bp = F.capture(s, 0, { x0: 0, y0: 0, x1: 4, y1: 0 });
  const t = rich(), turned = F.rotateBp(bp);
  assert.deepStrictEqual([turned.w, turned.h], [1, 5]);
  assert(F.stamp(t, 0, 3, 2, turned).ok);
  assert.deepStrictEqual([cell(t, 3, 2).t, cell(t, 3, 2).d, cell(t, 3, 3).t, cell(t, 3, 3).d], ['buyer', S, 'smelter', S]);
  assert.strictEqual(cell(t, 3, 5).t, 'motorshop'); assert.strictEqual(cell(t, 3, 5).d, S); assert(subOf(t, 3, 6, 3, 5));
  near(F.project(t).sold.iron_ingot, 0.5, 0.05);
  const u = rich(), mirrored = F.mirrorBp(bp);
  assert(F.stamp(u, 0, 0, 0, mirrored).ok);
  assert.deepStrictEqual([cell(u, 4, 0).t, cell(u, 4, 0).d, cell(u, 3, 0).t, cell(u, 0, 0).t], ['buyer', Wd, 'smelter', 'motorshop']);
  near(F.project(u).sold.iron_ingot, 0.5, 0.05);
});
test('nudging an area moves everything in it, state and all, or nothing', () => {
  const s = rich(2); dig(s, 0, 0, E); put(s, 1, 0, 'crucible', E); put(s, 2, 0, 'dronebay', E);
  put(s, 0, 1, 'lift', E, { to: 1, at: at(0, 0, 1) });
  s.staff.push({ id: 7, name: 'Ivo', title: 'Fitter', rar: 0, perks: [{ k: 'speed', t: 'any', m: .1 }], look: 1, paid: 0 });
  F.place(s, 0, at(1, 1), { t: 'staff', sid: 7 });
  cell(s, 1, 0).inv.copper_ore = [44]; F.setOp(s, 0, at(1, 0), 'clean');
  const res = F.shift(s, 0, { x0: 0, y0: 0, x1: 2, y1: 1 }, S);
  assert(res.ok, res.err); assert.deepStrictEqual(res.area, { x0: 0, y0: 1, x1: 2, y1: 2 });
  assert.strictEqual(cell(s, 0, 0), null);
  assert.deepStrictEqual(cell(s, 1, 1).inv.copper_ore, [44]); assert.strictEqual(cell(s, 1, 1).op, 'clean');
  assert(subOf(s, 3, 1, 2, 1) && subOf(s, 2, 2, 2, 1) && subOf(s, 3, 2, 2, 1));
  assert.strictEqual(cell(s, 1, 2).t, 'staff'); assert.strictEqual(cell(s, 0, 2).t, 'lift');
  assert.strictEqual(s.rooms[1][at(0, 0, 1)].at, at(0, 2), 'the lift exit still knows where it is');
  assert(F.revive(JSON.parse(JSON.stringify(s))), 'still a valid factory');
  put(s, 4, 1, 'belt', E); const before = JSON.stringify(s);
  assert(!F.shift(s, 0, { x0: 0, y0: 1, x1: 3, y1: 2 }, E).ok); assert.strictEqual(JSON.stringify(s), before);
  assert(!F.shift(s, 0, { x0: 0, y0: 1, x1: 3, y1: 2 }, Wd).ok, 'off the floor');
});
test('stored blueprints are checked before use', () => {
  const ok = { w: 2, h: 1, cells: [{ dx: 0, dy: 0, t: 'belt', d: 1 }, { dx: 1, dy: 0, t: 'buyer', d: 1, ore: 'iron_ore' }] };
  assert.deepStrictEqual(F.cleanBp(JSON.parse(JSON.stringify(ok))), ok);
  for (const bad of [null, {}, { w: 1, h: 1, cells: [{ dx: 0, dy: 0, t: 'nuke', d: 1 }] }, { w: 1, h: 1, cells: [{ dx: 0, dy: 0, t: 'lift', d: 1 }] },
    { w: 1, h: 1, cells: [{ dx: 0, dy: 0, t: 'buyer', d: 1, ore: 'gold' }] }, { w: 1, h: 1, cells: [{ dx: -1, dy: 0, t: 'belt', d: 1 }] }]) assert.strictEqual(F.cleanBp(bad), null, JSON.stringify(bad));
});

test('raw goods and refuse fetch and teach a tenth: a bare ore line is barely worth it', () => {
  const s = F.newState(), full = (k, f) => F.ITEMS[k][f] * F.ITEMS[k].std * (f === 'v' ? 1 + F.bonuses(s).value : 1 + F.bonuses(s).rp);
  for (const k of Object.keys(F.BUY_COST)) {
    near(F.saleValue(s, k, 50), full(k, 'v') * F.RAW, 1e-9, k + ' sells for a tenth');
    near(F.labValue(s, k, 50), full(k, 'rp') * F.RAW, 1e-9, k + ' teaches a tenth');
  }
  near(F.saleValue(s, 'iron_ingot', 50), full('iron_ingot', 'v'), 1e-9, 'what a machine makes is untouched');
  assert.deepStrictEqual([F.ITEMS.slag.v, F.ITEMS.slag.rp, F.ITEMS.scrap.v, F.ITEMS.scrap.rp], [0.005, 0.002, 0.01, 0.003]);
  assert(F.saleValue(s, 'scrap', 50) < F.saleValue(s, 'iron_ore', 50), 'refuse stays below raw ore');
  for (const [t, m] of Object.entries(F.MACHINES)) if (m.out) { // inputs only got cheaper (the washer makes nothing to sell), so every recipe still at least doubles them
    const cost = m.in.reduce((x, k) => x + F.saleValue(s, k, 50) * (m.q && m.q[k] || 1), 0);
    assert(F.saleValue(s, m.out, 50) * F.makes(m) >= 2 * cost, t);
  }
});

test('plots open once a second room is owned, not only after the Hangar', () => {
  const s = rich(1); s.money = 1e15;
  assert(!F.plotsOpen(s) && F.nextPlot(s, 0) === -1 && !F.buyPlot(s, 0).ok, 'none with one room');
  assert(F.buyRoom(s).ok && F.plotsOpen(s));
  assert(F.nextPlot(s, 0) >= 0 && F.nextPlot(s, 1) >= 0 && F.nextPlot(s, 2) === -1, 'a plot of each size owned');
  assert(F.buyPlot(s, 0).ok && F.roomCount(s) === 2, 'a plot is not a room');
});
test('plots: open copies of owned rooms, 3 of each size, priced like the Hangar or dearer', () => {
  const hangar = F.PLOT.after, plot = (k, j = 0) => F.PLOT0 + k * F.PLOT.slots + j;
  const s = rich(hangar + 1); s.money = 1e15;
  // Garage I about $5B, Annex I about $10B; each one bought of a size doubles the next.
  assert.strictEqual(F.ROOMS[plot(0)].cost, 5e9); assert.strictEqual(F.ROOMS[plot(0, 1)].cost, 1e10); assert.strictEqual(F.ROOMS[plot(0, 2)].cost, 2e10);
  assert.strictEqual(F.ROOMS[plot(1)].cost, 1.1e10);
  for (let k = 0; k < F.BUYABLE; k++) {
    const def = F.ROOMS[plot(k)], base = F.ROOMS[k];
    assert(def.w === base.w && def.h === base.h && F.AIR[plot(k)] === base.w * base.h, `${def.n} is ${base.n}'s size, all open`);
    assert(def.cost > base.cost, `${def.n} costs more than the ${base.n} itself`);
  }
  assert.strictEqual(F.ROOMS[plot(0, 1)].n, F.ROOMS[0].n + ' II');
  assert.strictEqual(F.nextPlot(s, hangar + 1), -1, 'only sizes already owned');
  const m = s.money, r = F.buyPlot(s, 2).r;
  assert.strictEqual(r, plot(2)); assert.strictEqual(m - s.money, F.ROOMS[plot(2)].cost);
  assert(s.rooms.slice(hangar + 1, r).every(c => Array.isArray(c) && !c.length), 'rooms not owned yet hold their place');
  assert.strictEqual(F.roomCount(s), hangar + 1, 'a plot is not a room: counts, wages and the next room ignore it');
  assert(F.buyPlot(s, 2).ok && F.buyPlot(s, 2).ok && !F.buyPlot(s, 2).ok, 'three of a size');
  // The next real room drops into its place; a plot's lift goes to any room, a room's only next door.
  const sim = F.createSim(s); sim.step();
  s.earned = 1e18; assert.strictEqual(F.buyRoom(s).r, hangar + 1);
  assert(F.place(s, r, 0, { t: 'lift', d: E, to: 0, at: at(6, 8) }).ok, 'plot to the Garage');
  assert(!F.place(s, 0, at(5, 8), { t: 'lift', d: E, to: 2 }).ok, 'Garage to the Mill is not next door');
  assert(!F.place(s, r, 1, { t: 'lift', d: E, to: plot(3) }).ok, 'nor to a plot not owned');
  assert.strictEqual(F.chained(s), 0, 'a plot lift is no link in Full chain');
  for (let k = 0; k < 20; k++) sim.step(); // a room bought into a held place re-reads the floor
  // Renaming, and the save keeps it all.
  assert(F.renamePlot(s, r, '  Smeltery  ').ok && F.roomName(s, r) === 'Smeltery');
  assert(!F.renamePlot(s, plot(3), 'x').ok, 'only owned plots');
  const back = F.revive(JSON.parse(JSON.stringify(s)));
  assert(back && back.rooms[r].length && F.roomName(back, r) === 'Smeltery' && F.roomCount(back) === hangar + 2);
  assert(F.renamePlot(back, r, '').ok && F.roomName(back, r) === F.ROOMS[r].n, 'blank goes back to the default');
  const bad = JSON.parse(JSON.stringify(s)); bad.rooms[1] = [];
  assert.strictEqual(F.revive(bad), null, 'a gap among the rooms bought in order is no save');
});
test('owning all 3 plots of a size: an achievement that speeds that room and its plots by 5%, outside completion', () => {
  const hangar = F.PLOT.after, plot = (k, j = 0) => F.PLOT0 + k * F.PLOT.slots + j;
  const s = rich(hangar + 1); s.money = 1e15;
  const set = F.MILESTONES.find(m => m.id === 'plots_garage'), done = () => set.progress(s)[0] >= set.progress(s)[1];
  assert(set && F.mileShown(s, set) && !done());
  assert(F.buyPlot(s, 0).ok && F.buyPlot(s, 0).ok && !done(), 'two of three is not a set');
  assert(F.buyPlot(s, 0).ok && done());
  assert(F.discover(s).some(n => n.id === 'plots_garage') && s.mile.plots_garage);
  for (const r of [0, plot(0), plot(0, 2)]) near(F.setSpeed(s, r), F.PLOT_SET, 0);
  for (const r of [1, plot(1), F.BUYABLE]) near(F.setSpeed(s, r), 0, 0); // another size, and the hidden room
  // A smelter in the Garage runs 5% faster than the same one in the Annex.
  const run = r => { const t = rich(hangar + 1); t.mile.plots_garage = 1; t.rooms[r] = F.emptyRoom(r);
    for (const [x, ty, d] of [[0, 'buyer', E], [1, 'smelter', E], [2, 'seller', 0]]) assert(F.place(t, r, 3 * F.ROOMS[r].w + x, Object.assign({ t: ty, d }, ty === 'buyer' ? { ore: 'iron_ore' } : {})).ok);
    F.createSim(t).run(600); return t.made.iron_ingot || 0; };
  const garage = run(0), annex = run(1);
  assert(garage > annex * 1.03 && garage < annex * 1.07, `Garage ${garage}, Annex ${annex}`);
  assert(!F.completion(s).parts.some(([, , of]) => of === F.goals(s).length), 'plots are a side option: sets are not part of everything');
  // Its belts: 5% faster and one more good a tile, there only.
  near(F.beltSpeed(s, 0) / F.beltSpeed(s, 1), 1 + F.PLOT_SET, 1e-12); near(F.beltSpeed(s, plot(0, 1)), F.beltSpeed(s, 0), 1e-12);
  assert(F.slotsOf(s, 0) === F.SLOTS + 1 && F.slotsOf(s, plot(0)) === F.SLOTS + 1 && F.slotsOf(s, 1) === F.SLOTS && F.slotsOf(s) === F.SLOTS);
  const j = rich(); j.mile.plots_garage = 1;
  dig(j, 0, 0, E); line(j, [[1, 0, E], [2, 0, E]]); put(j, 3, 0, 'crucible', E); F.createSim(j).run(60); // a jam, as with Deeper belts
  const q = cell(j, 2, 0).q;
  assert.strictEqual(q.length, F.SLOTS + 1); q.forEach((g, k) => near(g.p, 1 - k / (F.SLOTS + 1), 1e-6));
  assert(F.revive(JSON.parse(JSON.stringify(j))), 'the save keeps a fuller belt');
  delete j.mile.plots_garage; assert.strictEqual(F.revive(JSON.parse(JSON.stringify(j))), null, 'but not without the set');
});
test('a machine\'s and a purchaser\'s speed parts multiply out to the speed they run at', () => {
  const s = rich(); s.rep.mach = 3; s.rep.buy = 2; s.rep.tick = 1; s.tune.smelter = 2; s.mile.clock = 1; s.mile.plots_garage = 1;
  dig(s, 0, 3, E); put(s, 1, 3, 'smelter', E); put(s, 2, 3, 'seller', 0);
  s.staff.push({ id: 9, name: 'Bo', title: 'Smelter', rar: 1, perks: [{ k: 'speed', t: 'smelt', m: 0.2 }], look: 1, paid: 0 });
  assert(F.place(s, 0, at(1, 4), { t: 'staff', d: 0, sid: 9 }).ok);
  const sim = F.createSim(s); sim.run(5);
  const prod = ps => ps.reduce((n, p) => n * p.x, 1), smelter = sim.speedParts(0, at(1, 3)), buyer = sim.speedParts(0, at(0, 3));
  const m = sim.mods[0][at(1, 3)];
  near(prod(smelter) / F.MACHINES.smelter.t, F.craftRate(s, 'smelter', m, sim.B, F.activeTune(cell(s, 1, 3))) * (1 + F.setSpeed(s, 0)), 1e-9);
  near(prod(buyer), F.buyRate(s, sim.mods[0][at(0, 3)]) * (1 + F.setSpeed(s, 0)), 1e-9);
  const k = ps => ps.map(p => p.k).join();
  assert.strictEqual(k(smelter), 'upgrade,upgrade,bonus,staff,set', k(smelter));
  assert(smelter.find(p => p.k === 'bonus').from.some(f => f.mile === 'clock') && smelter.find(p => p.k === 'staff').from[0].name === 'Bo');
});
/* ---------- wages and the bench ---------- */
const worker = (s, id, rar, m, paid) => { s.staff.push({ id, name: 'W' + id, title: 'Smelter', rar, perks: [{ k: 'speed', t: 'smelt', m }], look: 1, paid }); return s.staff[s.staff.length - 1]; };
// Every room bought, so wages are at their full rate; a few research ideas raise the seats, so leave those out.
const allRooms = s => { s.rooms = F.ROOMS.slice(0, F.BUYABLE).map((_, r) => F.emptyRoom(r)); return s; };
const noSeatResearch = s => { for (const [f] of F.SEAT_CAPS) for (const t of F.RESEARCH) if (t.feature === f) delete s.research[t.id]; return s; };
test('wages weigh perk strength, reach and flaws, and grow with the rooms owned', () => {
  const a = { paid: 2400, rar: 0, perks: [{ k: 'speed', t: 'smelt', m: 0.5 }] };
  near(F.wageWeight(a), 1, 1e-9);
  near(F.wageWeight(Object.assign({}, a, { paid: 4800 })), 1, 1e-9, 'the hire price no longer counts');
  near(F.wageWeight(Object.assign({}, a, { perks: [{ m: 0.5 }, { m: 0.5 }] })), 1.5, 1e-9);
  near(F.wageWeight(Object.assign({}, a, { rar: 4 })), 1.75, 1e-9, 'a Legendary from before rolled reach: their base, 5×5');
  near(F.wageWeight(Object.assign({}, a, { rar: 4, reach: 6 })), 2.25, 1e-9, 'a 9×9 Legendary');
  const s = F.newState();
  near(F.wageRate(s), F.WAGE.rate / 64, 1e-12, 'the Garage alone: a sixty-fourth');
  s.rooms = s.rooms.concat([1, 2, 3].map(r => F.emptyRoom(r))); near(F.wageRate(s), F.WAGE.rate / 4, 1e-12, 'four rooms: a quarter');
  allRooms(s); near(F.wageRate(s), F.WAGE.rate, 1e-12);
  near(F.wageOf(s, a), F.WAGE.rate, 1e-12); near(F.wageOf(s, a, true), F.WAGE.rate * F.WAGE.bench, 1e-12, 'half while benched');
});
test('a wage under 0.01% of sales is nothing at all', () => {
  const s = F.newState(), a = { rar: 0, perks: [{ k: 'speed', t: 'smelt', m: 0.15 }] }; // the Garage: a Common takes ~0.002%
  assert(F.wageWeight(a) * F.wageRate(s) > 0, 'it would be a sliver');
  assert.strictEqual(F.wageOf(s, a), 0); assert.strictEqual(F.wageOf(s, a, true), 0);
  s.staff.push(Object.assign({ id: 1 }, a)); assert.strictEqual(F.payroll(s), 0);
  allRooms(s); assert(F.wageOf(s, a) >= F.WAGE.min, 'paid once the factory is big');
});
test('staff take their share of every sale, after the levy, half while benched, and never more than the cap', () => {
  const s = allRooms(F.newState()); s.money = 0; s.rooms[0] = F.newState().rooms[0]; // the starter line, with every room owned
  const before = F.project(s);
  worker(s, 1, 0, 4.5, 150); // weight 5: 1% of sales
  assert(F.place(s, 0, at(6, 8), { t: 'staff', sid: 1 }).ok); // beside nothing it boosts
  near(F.payroll(s), 5 * F.WAGE.rate, 1e-12);
  const p = F.project(s), gross = p.money + p.wages + p.levy;
  near(gross, before.money, 1e-9, 'staff in a corner add nothing'); near(p.wages / gross, 0.01, 1e-9, 'and take 1% of sales');
  const sim = F.createSim(s); sim.run(60); assert(s.money > 0 && s.spent.wages > 0, 'paid from sales: no debt, even from nothing');
  assert(F.remove(s, 0, at(6, 8)).ok); near(F.payroll(s), 5 * F.WAGE.rate * F.WAGE.bench, 1e-12, 'benched: half');
  for (let k = 2; k < 200; k++) worker(s, k, 4, 9, 150);
  assert.strictEqual(F.payroll(s), F.WAGE.cap, 'together they never take more than the cap');
});
test('staff are never left unpaid: with no money at all, their perks still work', () => {
  const build = withStaff => {
    const s = rich(); dig(s, 0, 0, E); put(s, 1, 0, 'smelter', E); put(s, 2, 0, 'seller', 0); s.money = 0;
    if (withStaff) { worker(s, 1, 0, 1, 2400 * 100); F.place(s, 0, at(1, 1), { t: 'staff', sid: 1 }); }
    F.createSim(s).run(30); return s;
  };
  const a = build(true), b = build(false);
  assert(a.made.iron_ingot > b.made.iron_ingot * 1.5, `${a.made.iron_ingot} vs ${b.made.iron_ingot}`);
});
test('away pay is after wages', () => {
  const s = allRooms(F.newState()); s.rooms[0] = F.newState().rooms[0];
  worker(s, 1, 0, 4.5, 150); F.place(s, 0, at(6, 8), { t: 'staff', sid: 1 }); s.money = 0;
  const p = F.project(s), r = F.applyAway(s, 3600, p);
  assert(r.money > 0); near(s.spent.wages, p.wages * r.used * r.eff, 1e-6);
});
test('everyone on staff has a seat: three free, up to ten bought, and research brings 25, 50 and 100', () => {
  const s = noSeatResearch(rich()); s.money = 1e12;
  for (let k = 0; k < 3; k++) { s.wait = 0; assert(F.recruit(s).ok); assert(F.hire(s, 0).ok); }
  assert.strictEqual(F.seatsOf(s), 3); assert(F.seatsFull(s));
  s.wait = 0; assert(/seat/.test(F.recruit(s).err), 'no seat, no recruit');
  const a = s.staff[0]; assert(F.place(s, 0, at(6, 8), { t: 'staff', sid: a.id }).ok);
  assert(F.seatsFull(s), 'on the floor they keep their seat');
  assert(F.remove(s, 0, at(6, 8)).ok, 'and can always go back to the bench');
  const m = s.money; assert(F.buySeat(s).ok); assert.strictEqual(m - s.money, F.SEATS.base);
  assert(!F.seatsFull(s)); assert(F.recruit(s).ok); assert(F.hire(s, 0).ok);
  assert.strictEqual(F.seatCost(s), F.SEATS.base * F.SEATS.mult);
  while (F.canBuySeat(s)) assert(F.buySeat(s).ok);
  assert.strictEqual(F.seatsOf(s), 10); assert(/research/.test(F.buySeat(s).err), 'ten is as many as money buys');
  near(F.SEATS.base * Math.pow(F.SEATS.mult, F.SEATS.max - 1), 8.86e9, 1e8, 'the tenth costs about a Hangar');
  const caps = F.SEAT_CAPS.map(([f]) => F.RESEARCH.find(t => t.feature === f).id);
  s.research[caps[0]] = true; assert.strictEqual(F.seatsOf(s), 25);
  s.research[caps[1]] = true; assert.strictEqual(F.seatsOf(s), 50);
  s.research[caps[2]] = true; assert.strictEqual(F.seatsOf(s), 100);
  const t = noSeatResearch(rich()); t.research[caps[0]] = true; assert.strictEqual(F.seatsOf(t), 25, 'research brings the seats, bought or not');
  assert(!F.canBuySeat(t)); assert.strictEqual(F.completion(t).parts.find(x => x[0] === 'Seats')[1], F.SEATS.max, 'and counts as every seat bought');
});
test('a save with more staff than seats keeps everyone, and seats survive saving', () => {
  const s = noSeatResearch(rich()); for (let k = 0; k < 5; k++) s.staff.push(F.makeStaff(s, 0, Math.random));
  s.seats = 1; const back = F.revive(JSON.parse(JSON.stringify(s)));
  assert.strictEqual(back.staff.length, 5); assert.strictEqual(back.seats, 1); assert(F.seatsFull(back));
  s.seats = 9; assert.strictEqual(F.revive(JSON.parse(JSON.stringify(s))).seats, 0);
  assert(F.promote(back, 0).ok, 'promoting frees seats'); assert.strictEqual(back.staff.length, 3); assert(!F.seatsFull(back));
});

/* ---------- belt pieces ---------- */
test('a belt set to a piece takes goods from that one side only', () => {
  const run = from => {
    const s = rich(); line(s, [[1, 2, E], [2, 2, E], [3, 2, E], [4, 2, E], [2, 1, S]]);
    if (from !== undefined) assert(F.setBelt(s, 0, at(2, 2), E, from).ok);
    const sim = F.createSim(s);
    feed(s, sim, [[1, 2, 'plate', 50, Wd], [2, 1, 'wire', 50, N_]], 30);
    return [3, 4].flatMap(x => cell(s, x, 2).q).map(g => g.i);
  };
  const free = run(), straight = run(Wd), corner = run(N_);
  assert(free.includes('plate') && free.includes('wire'), 'merges when free: ' + free);
  assert(straight.length && straight.every(i => i === 'plate'), 'straight: ' + straight);
  assert(corner.length && corner.every(i => i === 'wire'), 'corner from the top: ' + corner);
});
test('belt pieces are checked, turn with the belt, and survive saves and blueprints', () => {
  const s = rich(); put(s, 2, 2, 'belt', E);
  assert(!F.setBelt(s, 0, at(2, 2), E, [E]).ok, 'in where it leaves');
  assert(!F.setBelt(s, 0, at(2, 2), 7).ok); assert(!F.setBelt(s, 0, at(2, 2), E, []).ok, 'no way in');
  assert(F.setBelt(s, 0, at(2, 2), N_, [Wd, S]).ok);
  assert(F.turn(s, 0, at(2, 2)).ok); assert.deepStrictEqual([cell(s, 2, 2).d, cell(s, 2, 2).ins], [E, [N_, Wd]]);
  assert(F.setBelt(s, 0, at(2, 2), S, null).ok); assert.strictEqual(cell(s, 2, 2).ins, undefined);
  F.setBelt(s, 0, at(2, 2), E, [Wd]);
  assert.deepStrictEqual(F.revive(JSON.parse(JSON.stringify(s))).rooms[0][at(2, 2)].ins, [Wd]);
  cell(s, 2, 2).ins = [E]; assert.strictEqual(F.revive(JSON.parse(JSON.stringify(s))).rooms[0][at(2, 2)].ins, undefined, 'nonsense dropped');
  const old = JSON.parse(JSON.stringify(s)); delete old.rooms[0][at(2, 2)].ins; old.rooms[0][at(2, 2)].from = N_;
  assert.deepStrictEqual(F.revive(old).rooms[0][at(2, 2)].ins, [N_], 'a piece from an older save keeps its one side');
  cell(s, 2, 2).ins = [Wd];
  const bp = F.capture(s, 0, { x0: 2, y0: 2, x1: 2, y1: 2 });
  assert.deepStrictEqual([F.rotateBp(bp).cells[0].d, F.rotateBp(bp).cells[0].ins], [S, [N_]]);
  assert.deepStrictEqual([F.mirrorBp(bp).cells[0].d, F.mirrorBp(bp).cells[0].ins], [Wd, [E]]);
  assert(F.stamp(s, 0, 4, 4, bp).ok); assert.deepStrictEqual(cell(s, 4, 4).ins, [Wd]);
});
test('a belt set as a three-way merge takes from exactly those sides', () => {
  const s = rich(); line(s, [[2, 2, E], [3, 2, E], [4, 2, E], [1, 2, E], [2, 1, S], [2, 3, N_]]);
  assert(F.setBelt(s, 0, at(2, 2), E, [N_, S, Wd]).ok);
  const sim = F.createSim(s);
  feed(s, sim, [[1, 2, 'plate', 50, Wd], [2, 1, 'wire', 50, N_], [2, 3, 'gear', 50, S]], 40);
  const got = new Set([3, 4].flatMap(x => cell(s, x, 2).q).map(g => g.i).concat(Object.keys(sim.sold)));
  assert(['plate', 'wire', 'gear'].every(i => got.has(i) || cell(s, 2, 2).q.some(g => g.i === i)), [...got].join());
  put(s, 5, 5, 'belt', E); assert(F.setBelt(s, 0, at(5, 5), E, [N_, S]).ok); // a two-way merge, closed behind
  assert(F.canTake(cell(s, 5, 5), N_, 'plate', 50) && F.canTake(cell(s, 5, 5), S, 'plate', 50) && !F.canTake(cell(s, 5, 5), Wd, 'plate', 50));
});
test('a splitter set by hand uses exactly its sides, and its neighbours respect them', () => {
  const s = rich(); dig(s, 0, 2, E); put(s, 1, 2, 'split', E); put(s, 2, 2, 'seller', 0); put(s, 1, 1, 'seller', 0); put(s, 1, 3, 'seller', 0);
  assert.deepStrictEqual(outs(s, 1, 2), [N_, E, S]);
  assert(F.setSplit(s, 0, at(1, 2), [Wd], [N_]).ok);
  assert.deepStrictEqual(outs(s, 1, 2), [N_]); assert.deepStrictEqual(ins(s, 1, 2), [Wd]);
  const sim = F.createSim(s), sales = {}; sim.onSale = (r, i) => { sales[i] = (sales[i] || 0) + 1; }; sim.run(30);
  assert(sales[at(1, 1)] > 10 && !sales[at(2, 2)] && !sales[at(1, 3)], JSON.stringify(sales));
  assert(!F.setSplit(s, 0, at(1, 2), [Wd], [Wd]).ok, 'a side can\'t be both'); assert(!F.setSplit(s, 0, at(1, 2), [], [N_]).ok);
  assert(!F.canTake(cell(s, 1, 2), N_, 'plate', 50), 'nothing in through an out side');
  const t = rich(); put(t, 2, 2, 'split', E); put(t, 3, 2, 'split', E); put(t, 4, 2, 'seller', 0); put(t, 3, 1, 'seller', 0);
  assert(F.setSplit(t, 0, at(2, 2), [N_], [E]).ok); // feeds the auto splitter to its east
  assert(ins(t, 3, 2).includes(Wd), 'the auto splitter takes what the manual one sends');
  assert(F.turn(t, 0, at(2, 2)).ok); assert.deepStrictEqual([cell(t, 2, 2).ins, cell(t, 2, 2).outs], [[E], [S]]);
  assert(F.setSplit(t, 0, at(2, 2), null, null).ok); assert.strictEqual(cell(t, 2, 2).ins, undefined);
  const bp = F.capture(s, 0, { x0: 1, y0: 2, x1: 1, y1: 2 });
  assert.deepStrictEqual([bp.cells[0].ins, bp.cells[0].outs], [[Wd], [N_]]);
});
test('turning a lift exit keeps it joined to its lift', () => {
  const s = rich(2); put(s, 1, 1, 'lift', E, { to: 1, at: at(3, 3, 1) });
  assert(F.turn(s, 1, at(3, 3, 1)).ok);
  assert.strictEqual(s.rooms[1][at(3, 3, 1)].from, 0);
  assert(F.revive(JSON.parse(JSON.stringify(s))), 'still a sound factory');
});

/* ---------- ratios ---------- */
// How many suppliers of `item` one machine of kind t needs, at base speed.
const GARAGE = ['smelter', 'blast', 'crucible', 'press', 'drawer', 'cutter'];
function supplyRatio(t, item) {
  const m = F.MACHINES[t], use = F.need(m, item) / m.t;
  if (F.BUY_COST[item]) return use;
  const k = Object.keys(F.MACHINES).find(k => F.MACHINES[k].out === item && k !== 'blast' && k !== 'recycler');
  return k ? use / (F.makes(F.MACHINES[k]) / F.MACHINES[k].t) : null;
}
// The fewest machines, suppliers and users together, that balance within 2%.
function fewest(x) { for (let b = 1; b <= 40; b++) { const a = Math.round(x * b); if (a && Math.abs(a / b - x) / x <= 0.02) return a + b; } return Infinity; }
test('the Garage keeps the clean ratios that teach the idea', () => {
  near(supplyRatio('smelter', 'iron_ore'), 1 / 2, 1e-9); near(supplyRatio('crucible', 'copper_ore'), 1 / 2, 1e-9);
  near(supplyRatio('press', 'iron_ingot'), 4 / 3, 1e-9); near(supplyRatio('drawer', 'copper_ingot'), 4 / 3, 1e-9);
  near(supplyRatio('cutter', 'plate'), 1, 1e-9);
});
test('past the Garage, no line balances without at least seven machines', () => {
  for (const [t, m] of Object.entries(F.MACHINES)) {
    if (GARAGE.includes(t) || !m.out) continue;
    for (const item of m.in) {
      const x = supplyRatio(t, item);
      if (x === null) continue; // waste that only comes as a byproduct
      assert(fewest(x) >= 7, `${t} on ${item}: ${x.toFixed(3)} balances with ${fewest(x)} machines`);
    }
  }
});
test('a recipe waits for the full amount of each input, and can make more than one', () => {
  const s = rich(); put(s, 1, 1, 'winder', E); // a gear and 2 wire make a motor
  const c = cell(s, 1, 1); c.inv = { gear: [50], wire: [50] };
  const sim = F.createSim(s); sim.run(10);
  assert.strictEqual(c.out.length, 0, 'one wire is not enough'); assert.strictEqual(c.p, null);
  c.inv.wire.push(50); sim.run(10);
  assert.deepStrictEqual(c.out, [50]); assert.deepStrictEqual(c.inv, { gear: [], wire: [] });
  const t = rich(); put(t, 1, 1, 'beammill', E, { side: 1 }); // 3 steel make 2 beams
  const b = cell(t, 1, 1); b.inv = { steel: [30, 60, 90] };
  F.createSim(t).run(10);
  assert.deepStrictEqual(b.out, [60, 60]); assert.strictEqual(t.made.beam, 2);
});
test('a machine takes goods behind a stray item, which can still be cleared from the router', () => {
  const s = rich(); line(s, [[0, 1, E], [1, 1, E]]); put(s, 2, 1, 'beammill', E, { side: 1 }); put(s, 3, 1, 'seller', Wd);
  put(s, 2, 2, 'seller', N_);
  cell(s, 1, 1).q.push(goods('iron_ingot', 50), Object.assign(goods('steel', 50), { p: 0.6 }));
  cell(s, 0, 1).q.push(goods('steel', 50), Object.assign(goods('steel', 50), { p: 0.6 }));
  const sim = F.createSim(s); sim.run(10);
  const mill = cell(s, 2, 1);
  assert(F.tally(s, 'make', 'beam') > 0, 'steel gets past the ingot');
  assert.deepStrictEqual(cell(s, 1, 1).q.map(g => g.i), ['iron_ingot']);
  assert.strictEqual(F.stall(s, mill), 'wrong'); assert(F.refusing(s, mill)); assert.strictEqual(mill.oddIt, 'iron_ingot');
  const res = F.clearGoods(s, 0, at(1, 1));
  assert(res.ok); assert.strictEqual(res.n, 1); assert.strictEqual(cell(s, 1, 1).q.length, 0);
  sim.run(10);
  assert(!F.refusing(s, mill), 'the warning goes once nothing is turned away');
  cell(s, 1, 1).q.push(goods('steel', 50)); sim.step();
  assert.strictEqual(mill.inv.steel.length, 1, 'new steel moves after the queue is cleared');
  const out = mill.out.length, emptied = F.clearGoods(s, 0, at(2, 1));
  assert(emptied.ok && emptied.n === 1, 'a machine can be cleared too: ' + JSON.stringify(emptied));
  assert.strictEqual(mill.inv.steel ? mill.inv.steel.length : 0, 0); assert.strictEqual(mill.out.length, out, 'finished goods stay');
});
test('an input buffer holds two cycles of each input', () => {
  const s = rich(); put(s, 1, 1, 'motorshop', E); // takes 3 gears a cycle
  const c = cell(s, 1, 1);
  c.inv = { gear: [50, 50, 50, 50, 50] };
  assert(F.canTake(c, Wd, 'gear', 50));
  c.inv.gear.push(50);
  assert(!F.canTake(c, Wd, 'gear', 50), 'six is full');
});

/* ---------- upgrades ---------- */
test('upgrade prices climb faster and faster, and the last levels belong to the end of the game', () => {
  const s = F.newState();
  for (const u of F.REPEAT) {
    const lv = [...Array(u.max).keys()].map(n => F.repeatCost(s, u, n));
    for (let n = 2; n < u.max; n++) assert(lv[n] / lv[n - 1] > lv[n - 1] / lv[n - 2], `${u.id}: step ${n} should be steeper than the one before`);
    const all = lv.reduce((a, b) => a + b, 0), drones = F.RESEARCH.find(r => r.id === 'drones').cost;
    assert(all > drones, `${u.id}: maxing it costs only ${all} RP, less than the Drones research`);
    assert(lv[u.max - 1] < 3e9, `${u.id}: the last level (${lv[u.max - 1]}) is out of reach`);
  }
});
test('Overclock speeds up purchasers, machines and belts together, once Precision tooling finds it', () => {
  const s = rich(); delete s.research.precision;
  assert(!F.upOpen(s, 'tick'));
  s.research.precision = true; assert(F.upOpen(s, 'tick'));
  const before = [F.buyRate(s), F.craftRate(s, 'smelter'), F.beltSpeed(s)];
  s.rep.tick = 2;
  [F.buyRate(s), F.craftRate(s, 'smelter'), F.beltSpeed(s)].forEach((x, k) => near(x, before[k] * 1.1, 1e-9));
  const t = F.newState(), slow = F.project(t).money; t.rep.tick = 6;
  near(F.project(t).money, slow * 1.3, 0.1, 'the starter line earns 30% more');
});
test('upgrade levels above the new caps come down on loading', () => {
  const s = F.newState(); s.rep.market = 25; s.rep.mach = 3;
  const back = F.revive(JSON.parse(JSON.stringify(s)));
  assert.strictEqual(back.rep.market, F.REPEAT.find(u => u.id === 'market').max); assert.strictEqual(back.rep.mach, 3); assert.strictEqual(back.rep.tick, 0);
});

/* ---------- mixed belts ---------- */
test('a steel converter takes a mixed belt from behind, and once set to spill, spare goods pass out of its side instead of jamming', () => {
  const s = rich(); line(s, [[1, 2, E]]); put(s, 2, 2, 'converter', E, { side: 1 }); put(s, 3, 2, 'seller', 0); put(s, 2, 3, 'seller', 0);
  assert(F.setSpill(s, 0, at(2, 2), true).ok);
  assert.deepStrictEqual([0, 1, 2, 3].map(d => F.takesFrom(cell(s, 2, 2), d)), [false, false, false, true], 'only from behind');
  assert.strictEqual(F.byDir(cell(s, 2, 2)), S, 'slag out of the flippable side');
  const sim = F.createSim(s), pattern = ['coal', 'coal', 'iron_ingot', 'coal', 'iron_ingot']; // far too much coal
  let n = 0;
  for (let t = 0; t < 900; t++) {
    if (!cell(s, 1, 2).q.length) cell(s, 1, 2).q.push(goods(pattern[n++ % pattern.length], 50));
    sim.step();
  }
  assert(sim.sold.steel >= 8, 'kept making steel: ' + JSON.stringify(sim.sold));
  assert(sim.sold.coal >= 10, 'spare coal went out of the side: ' + JSON.stringify(sim.sold));
  const c = cell(s, 2, 2); assert(c.inv.coal.length <= F.MIX_HOLD && c.pass.length <= 2);
  const back = F.revive(JSON.parse(JSON.stringify(s))).rooms[0][at(2, 2)];
  assert.deepStrictEqual(back.pass, c.pass); assert.deepStrictEqual(back.inv, c.inv); assert.strictEqual(back.spill, true);
});
test('an idle mixed machine takes a missing ingredient from the queue directly feeding it', () => {
  for (const router of ['belt', 'split', 'sorter', 'bridge', 'exit']) {
    const r = router === 'exit' ? 1 : 0;
    const s = rich(r + 1);
    if (r) put(s, 0, 0, 'lift', E, { to: r, at: at(1, 2, r) });
    else put(s, 1, 2, router, E, router === 'sorter' ? { mode: 'purity', min: F.THRESHOLDS[0] } : {});
    put(s, 2, 2, 'converter', E, {}, r);
    put(s, 3, 2, 'seller', Wd, {}, r);
    const upstream = cell(s, 1, 2, r), c = cell(s, 2, 2, r);
    const q = router === 'bridge' ? upstream.lanes[1] : upstream.q;
    const first = goods('coal', 80), middle = { ...goods('iron_ingot', 80), p: 0.6 }, last = { ...goods('coal', 50), p: 0.25 };
    q.push(first, middle, last);
    c.inv = { coal: Array(F.MIX_HOLD).fill(80), iron_ingot: [80] };
    const sim = F.createSim(s);
    sim.step();
    assert.deepStrictEqual(c.inv.iron_ingot, [80, 80], router);
    assert.deepStrictEqual(q, [first, last], router + ': the other goods keep their order');
    assert(!F.jamAt(s, c), router);
    sim.run(5);
    assert.strictEqual(sim.sold.steel, 1, router);
  }
});
test('a machine with multiple intake sides can pull a missing ingredient from one of them', () => {
  const s = rich();
  put(s, 1, 2, 'belt', E); put(s, 2, 2, 'chipfab', N_);
  const c = cell(s, 2, 2), q = cell(s, 1, 2).q;
  assert(!F.isMixed(c));
  c.inv = { circuit: Array(F.holdOf(c, 'circuit')).fill(90) };
  q.push(goods('circuit', 90), { ...goods('gold_ingot', 90), p: 0.55 });
  F.createSim(s).step();
  assert.deepStrictEqual(c.inv.gold_ingot, [90]);
  assert.deepStrictEqual(q.map(g => g.i), ['circuit']);
});
test('a washer can take ore from behind excess flux in the adjacent queue', () => {
  const s = rich();
  put(s, 1, 2, 'belt', E); put(s, 2, 2, 'washer', N_);
  const c = cell(s, 2, 2), q = cell(s, 1, 2).q;
  c.inv = { flux: Array(F.holdOf(c, 'flux')).fill(60) };
  q.push(goods('flux', 60), { ...goods('copper_ore', 50), p: 0.55 });
  const sim = F.createSim(s);
  sim.step();
  assert.deepStrictEqual(c.inv.copper_ore, [50]);
  assert.deepStrictEqual(q.map(g => g.i), ['flux']);
  sim.step();
  assert.strictEqual(c.curIt, 'copper_ore');
});
test('a splitter tries its other outlets for the front good before bypassing it', () => {
  const s = rich();
  put(s, 1, 2, 'split', E); put(s, 2, 2, 'converter', E); put(s, 1, 3, 'seller', N_);
  const split = cell(s, 1, 2), c = cell(s, 2, 2);
  split.prio = E;
  c.inv = { coal: Array(F.MIX_HOLD).fill(80), iron_ingot: [80] };
  split.q.push(goods('coal', 80), { ...goods('iron_ingot', 80), p: 0.5 });
  const sim = F.createSim(s);
  sim.step();
  assert.strictEqual(sim.sold.coal, 1);
  assert.strictEqual(split.q[0].i, 'iron_ingot');
  assert.deepStrictEqual(c.inv.iron_ingot, [80]);
});
test('Cache research opens in the Mill and Hangar, with shared price scaling confined to each room', () => {
  const s = rich(2); delete s.research.buffers; delete s.research.bulkstorage;
  s.money = 1e12; s.rp = 1e9; s.study.motor = 25; s.study.titanium = 30;
  assert(!F.buyResearch(s, 'buffers').ok);
  assert(F.buyRoom(s).ok); assert(F.buyResearch(s, 'buffers').ok);
  assert(!F.buyResearch(s, 'bulkstorage').ok);
  assert(F.buyRoom(s).ok); assert(F.buyRoom(s).ok); assert(F.buyResearch(s, 'bulkstorage').ok);
  const small = F.price(s, 'cache', null, 0), large = F.price(s, 'bigcache', null, 0);
  put(s, 1, 1, 'cache', E);
  assert.strictEqual(F.price(s, 'bigcache', null, 0), large * 1.25);
  put(s, 4, 1, 'bigcache', E);
  assert.strictEqual(F.price(s, 'cache', null, 0), small * 1.25 ** 2);
  assert.strictEqual(F.price(s, 'cache', null, 1), small);
  const bp = F.capture(s, 0, { x0: 1, y0: 1, x1: 5, y1: 2 });
  const before = s.money, cost = F.stampCost(s, bp, 1);
  assert(F.stamp(s, 1, 1, 1, bp).ok);
  assert.strictEqual(cost, small + large * 1.25);
  assert.strictEqual(before - s.money, cost);
});
test('each Cache takes multiple input edges, saves its full inventory, and can empty it in one action', () => {
  for (const t of ['cache', 'bigcache']) {
    const s = rich(), qty = F.CACHE[t], a = at(2, 2);
    s.prestige = 1; s.pressures.push('rust');
    put(s, 2, 2, t, E);
    put(s, 1, 2, 'belt', E);
    put(s, 3, 1, 'belt', S);
    const c = cell(s, 2, 2), west = cell(s, 1, 2).q, north = cell(s, 3, 1).q;
    c.q.push(...Array.from({ length: qty - 2 }, () => goods('coal', 50)));
    west.push(goods('iron_ingot', 77));
    north.push({ ...goods('steel', 88), f: N_, w: 3, l: 2 });
    const sim = F.createSim(s);
    sim.step();
    assert.strictEqual(c.q.length, qty);
    assert(c.q.some(g => g.i === 'steel' && g.pu === 88 && g.w === 3 && g.l === 2));
    assert(c.q.some(g => g.i === 'iron_ingot' && g.pu === 77));
    west.push(goods('coal', 50)); sim.step(); assert.strictEqual(west.length, 1);
    assert(F.setOut(s, 0, a, at(3, 2), N_).ok);
    assert(F.setIn(s, 0, a, a, Wd).ok);
    assert(F.turn(s, 0, a).ok);
    const r = F.revive(JSON.parse(JSON.stringify(s))), saved = cell(r, 2, 2);
    assert.deepStrictEqual(saved.q, c.q);
    assert.deepStrictEqual(F.footPorts(r.rooms[0], 0, a), F.footPorts(s.rooms[0], 0, a));
    assert.strictEqual(F.clearGoods(r, 0, a).n, qty);
    assert.deepStrictEqual(saved.q, []);
  }
});
test('Cache outputs preserve arrival order at belt speed and let adjacent machines choose ingredients', () => {
  const s = rich(); put(s, 2, 2, 'cache', E); put(s, 4, 2, 'belt', E); put(s, 5, 2, 'seller', Wd);
  const c = cell(s, 2, 2), arrivals = ['coal', 'steel', 'iron_ingot', 'coal'];
  c.q.push(...arrivals.map((it, j) => goods(it, 65 + j)));
  const seen = [], sim = F.createSim(s);
  for (let i = 0; i < 100; i++) {
    const n = c.q.length;
    sim.step();
    if (c.q.length < n) seen.push([i, cell(s, 4, 2).q.at(-1).i]);
  }
  assert.deepStrictEqual(seen.map(x => x[1]), arrivals);
  assert(seen.at(-1)[0] - seen[0][0] >= Math.floor((arrivals.length - 1) / (F.beltRate(s) * 0.1)));
  assert(F.remove(s, 0, at(4, 2)).ok);
  put(s, 4, 2, 'converter', E);
  const machine = cell(s, 4, 2);
  machine.inv = { coal: [50, 50], iron_ingot: [50] };
  c.q.push(...['steel', 'coal', 'iron_ingot', 'coal'].map(it => goods(it, 80)));
  sim.step();
  assert.deepStrictEqual(machine.inv.iron_ingot, [50, 80]);
  assert.deepStrictEqual(c.q.map(g => g.i), ['steel', 'coal', 'coal']);
});
test('a missing ingredient still needs the right outlet and purity', () => {
  for (const caseName of ['sorter outlet', 'purity']) {
    const sorter = caseName === 'sorter outlet', s = rich();
    put(s, 1, 2, sorter ? 'sorter' : 'belt', E, sorter ? { mode: 'item', item: 'coal' } : {});
    put(s, 2, 2, sorter ? 'converter' : 'chipfab', E);
    if (!sorter) assert(F.setSides(s, 0, at(2, 2), ['closed', 'out', 'waste', 'in']).ok);
    const c = cell(s, 2, 2), q = cell(s, 1, 2).q;
    const full = sorter ? 'coal' : 'circuit', missing = sorter ? 'iron_ingot' : 'gold_ingot';
    c.inv = { [full]: Array(F.MIX_HOLD).fill(90) };
    const g = { ...goods(missing, sorter ? 90 : 30), p: 0.55 };
    q.push(goods(full, 90), g);
    F.createSim(s).step();
    assert(!c.inv[missing], caseName);
    assert.strictEqual(q[1], g, caseName);
    assert(F.jamAt(s, c), caseName);
  }
});
test('a mixed machine still jams when the missing ingredient is farther upstream', () => {
  const s = rich(); line(s, [[0, 2, E], [1, 2, E]]); put(s, 2, 2, 'converter', E, { side: 1 }); put(s, 3, 2, 'seller', 0); put(s, 2, 3, 'seller', 0);
  const c = cell(s, 2, 2);
  assert.strictEqual(F.holdOf(c, 'coal'), F.MIX_HOLD); assert.strictEqual(F.holdOf({ t: 'motorshop' }, 'gear'), 6, 'other machines still hold two cycles');
  c.inv = { coal: Array(F.MIX_HOLD - 1).fill(50) };
  assert(F.canTake(c, Wd, 'coal', 50)); c.inv.coal.push(50);
  assert(!F.canTake(c, Wd, 'coal', 50), 'full of coal, and not set to spill');
  const sim = F.createSim(s), belt = cell(s, 1, 2), feeder = cell(s, 0, 2);
  for (let n = 0; n < F.SLOTS; n++) belt.q.push({ ...goods('coal', 50), p: 1 - n / F.SLOTS });
  feeder.q.push(goods('iron_ingot', 50));
  sim.run(10);
  assert.strictEqual(F.stall(s, c), 'jammed'); assert.strictEqual(c.fullIt, 'coal'); assert.strictEqual(belt.q.length, F.SLOTS);
  const res = F.clearGoods(s, 0, at(2, 2));
  assert(res.ok && res.n === F.MIX_HOLD, JSON.stringify(res));
  feeder.q.push({ ...goods('iron_ingot', 50), p: 0.5 });
  sim.run(10);
  assert(sim.sold.steel >= 1 && F.stall(s, c) !== 'jammed', JSON.stringify(sim.sold));
  // A full store while it is still short of nothing is ordinary back-pressure, not a jam.
  c.inv = { coal: Array(F.MIX_HOLD).fill(50), iron_ingot: [50, 50] }; c.p = null; delete c.full;
  assert(!F.canTake(c, Wd, 'coal', 50)); sim.step(); assert.notStrictEqual(F.stall(s, c), 'jammed');
});
test('spilling is a choice Smart routing unlocks for machines with multiple ingredients, and blueprints carry it', () => {
  const s = rich(); delete s.research.routing;
  put(s, 2, 2, 'converter', E, { side: 1 }); put(s, 4, 4, 'smelter', E);
  assert(!F.setSpill(s, 0, at(2, 2), true).ok, 'needs the research');
  assert(F.setSpill(s, 0, at(2, 2), false).ok, 'turning it off is always fine');
  s.research.routing = true;
  assert(!F.setSpill(s, 0, at(4, 4), true).ok, 'a smelter has one input, nothing to mix');
  assert(F.setSpill(s, 0, at(2, 2), true).ok); assert.strictEqual(cell(s, 2, 2).spill, true);
  assert.notStrictEqual(F.layoutSig(cell(s, 2, 2)), F.layoutSig(Object.assign({}, cell(s, 2, 2), { spill: undefined })), 'a setting, so undo sees it');
  const bp = F.cleanBp(F.capture(s, 0, { x0: 2, y0: 2, x1: 2, y1: 2 }));
  assert.strictEqual(bp.cells[0].spill, true);
  const t = rich(); delete t.research.routing; assert(F.stamp(t, 0, 2, 2, bp).ok);
  assert.strictEqual(cell(t, 2, 2).spill, undefined, 'not without the research');
  t.research.routing = true; F.remove(t, 0, at(2, 2)); assert(F.stamp(t, 0, 2, 2, bp).ok); assert.strictEqual(cell(t, 2, 2).spill, true);
  const odd = JSON.parse(JSON.stringify(s)); odd.rooms[0][at(4, 4)].spill = true; odd.rooms[0][at(2, 2)].spill = 'yes';
  const back = F.revive(odd).rooms[0];
  assert.strictEqual(back[at(4, 4)].spill, undefined); assert.strictEqual(back[at(2, 2)].spill, undefined);
});

/* ---------- jams and fixers ---------- */
// The converter and adjacent belt are full of coal, with an ingot waiting one tile farther back.
function jamConverter(s, x = 2, y = 2) {
  put(s, x - 1, y, 'belt', E); put(s, x, y, 'converter', E, { side: 1 }); put(s, x + 1, y, 'seller', 0); put(s, x, y + 1, 'seller', 0);
  put(s, x - 2, y, 'belt', E);
  const c = cell(s, x, y), belt = cell(s, x - 1, y);
  c.inv = { coal: Array(F.MIX_HOLD).fill(50), iron_ingot: [50] };
  for (let n = 0; n < F.SLOTS; n++) belt.q.push({ ...goods('coal', 50), p: 1 - n / F.SLOTS });
  cell(s, x - 2, y).q.push(goods('iron_ingot', 50));
  return c;
}
test('a jam is a machine that cannot recover by itself; clearing a room frees them all for nothing', () => {
  const s = rich(); const c = jamConverter(s);
  // A stray ingot at the head of a beam mill's line is the other kind.
  line(s, [[1, 5, E]]); put(s, 2, 5, 'beammill', E, { side: 1 }); put(s, 3, 5, 'seller', Wd); put(s, 2, 6, 'seller', N_);
  const mill = cell(s, 2, 5); mill.inv = { steel: [50] };
  line(s, [[0, 5, E]]);
  cell(s, 1, 5).q.push(...[1, 0.66, 0.33].map(p => ({ ...goods('iron_ingot', 50), p })));
  cell(s, 0, 5).q.push(goods('steel', 50));
  // An ordinary back-up is not: a smelter whose output has nowhere to go.
  put(s, 5, 1, 'smelter', E); cell(s, 5, 1).out = [50, 50];
  const sim = F.createSim(s); sim.run(5);
  assert(F.jamAt(s, c) && F.jamAt(s, mill) && !F.jamAt(s, cell(s, 5, 1)));
  assert.deepStrictEqual(F.jamsIn(s, 0).sort((a, b) => a - b), [at(2, 2), at(2, 5)]);
  const money = s.money, res = F.clearJams(s, 0);
  assert(res.ok && res.n === 2, JSON.stringify(res)); assert.strictEqual(s.money, money, 'by hand it is free');
  assert.deepStrictEqual(c.inv, {}, 'every good in the jammed converter goes'); assert.deepStrictEqual(mill.inv, {});
  assert.strictEqual(cell(s, 1, 5).q.length, 2, 'only the front stray ingot was cleared');
  assert.strictEqual(cell(s, 0, 5).q[0].i, 'steel', 'the steel upstream stays');
  assert.strictEqual(res.goods, F.MIX_HOLD + 1 + 1 + 1);
  sim.run(5);
  assert(!F.jamAt(s, c));
  assert(F.jamAt(s, mill), 'the remaining stray goods still block the upstream steel');
  assert.strictEqual(F.clearGoods(s, 0, at(1, 5)).n, 2);
  sim.run(5);
  assert.strictEqual(F.jamsIn(s, 0).length, 0);
});
test('Troubleshooting is found by having machines jammed for 10 seconds; away, at a sixtieth of the time', () => {
  const s = rich(); delete s.research.fixing; s.jammed = {};
  const idea = () => F.ideaState(s, F.RESEARCH.find(t => t.id === 'fixing'));
  assert.strictEqual(idea(), 'clue');
  jamConverter(s); const sim = F.createSim(s); sim.run(6);
  assert(F.tally(s, 'jam', '*') > 5 && F.tally(s, 'jam', '*') < 7); assert.strictEqual(idea(), 'clue');
  sim.run(5); assert.notStrictEqual(idea(), 'clue', 'ten seconds jammed meets the clue');
  const t = rich(); t.jammed = {}; jamConverter(t);
  const p = F.project(t); near(p.tallies.jammed.converter, 1, 0.01, 'a jammed machine counts a second a second');
  F.applyAway(t, 600, p); near(F.tally(t, 'jam', '*'), 10, 0.2, 'ten minutes away jammed count as ten seconds');
});
test('a fixer walks to the nearest jam in its reach, frees it, takes a tenth of what it threw away, and comes back', () => {
  const s = rich(); delete s.research.fixarm; delete s.research.fixdrone;
  const c = jamConverter(s, 2, 2); put(s, 6, 2, 'fixer', 0); // 4 tiles away: just in reach
  const far = jamConverter(s, 2, 7); // 5 down, out of reach
  const f = cell(s, 6, 2), st = F.fixerStat(s, null, 0, at(6, 2));
  assert.deepStrictEqual([st.tier, st.reach, st.every], [0, 4, 5]);
  const thrown = c.inv.coal.length + c.inv.iron_ingot.length, value = F.saleValue(s, 'coal', 50) * F.MIX_HOLD + F.saleValue(s, 'iron_ingot', 50);
  const sim = F.createSim(s); sim.run(4.9);
  assert(!f.job, 'it looks every 5 seconds'); sim.run(0.2);
  assert(f.job && f.job.at === at(2, 2) && f.job.ph === 0, JSON.stringify(f.job));
  const money = s.money; sim.run(4 / 3 + 1.5 + 0.1); // walk 4 tiles at 3 a second, work 1.5 s
  assert(!F.jamAt(s, c), 'freed'); assert.strictEqual(f.job.ph, 2, 'on the way back');
  near(s.spent.fixes, value * F.FIXER.fee, 1e-6); assert(thrown > 0); assert.strictEqual(s.runs.fixer, 1);
  assert(s.money < money);
  sim.run(1.5); assert(!f.job, 'home again');
  sim.run(20); assert(F.jamAt(s, far), 'the one out of reach waits');
});
test('two fixers never go to the same jam, and a jam cleared before they arrive costs nothing', () => {
  const s = rich(); delete s.research.fixarm; delete s.research.fixdrone;
  const c = jamConverter(s, 3, 3); put(s, 3, 6, 'fixer', 0); put(s, 6, 3, 'fixer', 0);
  const sim = F.createSim(s); sim.run(5.1);
  assert.strictEqual([cell(s, 3, 6), cell(s, 6, 3)].filter(f => f.job).length, 1);
  F.clearJams(s, 0); sim.run(5);
  assert(!s.spent.fixes && !s.runs.fixer, 'nothing left to fix, nothing paid');
  assert(!F.jamAt(s, c));
});
test('research brings arms and then drones that reach further and look more often; Troubleshooters help, Butterfingers hinder', () => {
  const s = rich(); delete s.research.fixarm; delete s.research.fixdrone; put(s, 5, 5, 'fixer', 0);
  const stat = () => F.fixerStat(s, F.computeMods(s), 0, at(5, 5));
  assert.deepStrictEqual([stat().reach, stat().every], [4, 5]);
  s.research.fixarm = true; assert.deepStrictEqual([stat().tier, stat().reach, stat().every], [1, 6, 3]);
  s.research.fixdrone = true; assert.deepStrictEqual([stat().tier, stat().reach, stat().every], [2, 8, 2]);
  hand(s, 'fix', 'fixer', 0.5); put(s, 5, 4, 'staff', 0, { sid: 99 });
  assert.deepStrictEqual([stat().reach, stat().every], [10, 2 / 1.5]);
  s.staff[0].perks = []; s.staff[0].flaw = { k: 'fix', t: 'fixer', m: -0.3 };
  assert.deepStrictEqual([stat().reach, stat().every], [7, 2 / 0.7]);
  // Their perk only rolls once Troubleshooting is known, this run or an earlier one.
  const t = rich(); delete t.research.fixing; t.legacy.ideas = [];
  assert(!F.inPlay(t, 'fixer')); t.legacy.ideas.push('fixing'); assert(F.inPlay(t, 'fixer'));
});
test('a fixer on its way keeps its trip in the save', () => {
  const s = rich(); delete s.research.fixarm; delete s.research.fixdrone; jamConverter(s, 2, 2); put(s, 6, 2, 'fixer', 0);
  const sim = F.createSim(s); sim.run(5.5);
  const job = cell(s, 6, 2).job; assert(job);
  assert.deepStrictEqual(F.revive(JSON.parse(JSON.stringify(s))).rooms[0][at(6, 2)].job, job);
  const odd = JSON.parse(JSON.stringify(s)); odd.rooms[0][at(6, 2)].job = { at: -4, ph: 7 };
  assert.strictEqual(F.revive(odd).rooms[0][at(6, 2)].job, undefined);
});

/* ---------- open sides and retooling ---------- */
const fresh = () => { const s = F.newState(); s.money = 1e7; s.research.logistics = true; s.mile.black = 1; return s; }; // labs come with the first milestone
const learn = (s, ...ids) => { for (const id of ids) { s.research[id] = true; } F.refreshIntakes(s); };
test('a seller starts with one open side, and Turn moves it', () => {
  const s = fresh(); put(s, 3, 4, 'seller', Wd);
  const c = cell(s, 3, 4);
  assert.deepStrictEqual(c.ins, [Wd]);
  assert(F.canTake(c, Wd, 'plate', 50) && !F.canTake(c, N_, 'plate', 50) && !F.canTake(c, E, 'plate', 50));
  assert(F.turn(s, 0, at(3, 4)).ok); assert.deepStrictEqual(c.ins, [N_]);
  near(F.project(F.newState()).money, 2, 0.15, 'the starter seller faces its belt');
});
test('research opens more sides: two opposite, then any two, any three, then all four', () => {
  const s = fresh(); put(s, 3, 4, 'lab', Wd); const c = cell(s, 3, 4);
  assert(!F.setIntake(s, 0, at(3, 4), [N_, E]).ok, 'no choosing yet');
  learn(s, 'dock1'); assert.deepStrictEqual(c.ins, [E, Wd], 'opposite sides');
  put(s, 5, 5, 'seller', N_); assert.deepStrictEqual(cell(s, 5, 5).ins, [N_, S], 'new ones too');
  learn(s, 'dock2');
  assert(F.setIntake(s, 0, at(3, 4), [N_, E]).ok); assert.deepStrictEqual(c.ins, [N_, E]);
  assert(!F.setIntake(s, 0, at(3, 4), [N_, E, S]).ok, 'only two');
  learn(s, 'dock3'); assert(F.setIntake(s, 0, at(3, 4), [N_, E, S]).ok);
  assert(!F.setIntake(s, 0, at(3, 4), [0, 1, 2, 3]).ok, 'only three');
  learn(s, 'dock4'); assert.deepStrictEqual(c.ins, [0, 1, 2, 3]);
});
test('a belt drawn up to a seller can turn it to face the belt', () => {
  const s = fresh(); put(s, 3, 4, 'seller', N_);
  assert(F.faceIntake(s, 0, at(3, 4), Wd).ok); assert.deepStrictEqual(cell(s, 3, 4).ins, [Wd]);
});
test('a Wholesale dock takes goods along its two long sides and pays 15% more', () => {
  const s = rich(); delete s.research.dock4; put(s, 2, 2, 'bigsell', E); // covers (2,2) and (3,2)
  const cells = s.rooms[0];
  assert(F.takesAt(cells, 0, at(2, 2), N_) && F.takesAt(cells, 0, at(3, 2), S) && !F.takesAt(cells, 0, at(2, 2), Wd) && !F.takesAt(cells, 0, at(3, 2), E));
  const sell = t => { const x = rich(); line(x, [[2, 1, S]]); put(x, 2, 2, t, t === 'bigsell' ? E : N_); const sim = F.createSim(x); feed(x, sim, [[2, 1, 'plate', 50, N_]], 100); return sim.earned / sim.sold.plate; };
  near(sell('bigsell') / sell('seller'), F.BULK, 1e-9);
  assert.strictEqual(F.family('bigsell'), 'seller'); assert.strictEqual(F.family('biglab'), 'lab');
  const t = rich(); line(t, [[2, 1, S]]); put(t, 2, 2, 'biglab', E); const sim = F.createSim(t); feed(t, sim, [[2, 1, 'plate', 50, N_]], 50);
  near(sim.rp, t.study.plate * F.labValue(t, 'plate', 50, null, sim.B) * F.BULK, 1e-6);
});
test('Open ground opens every side of wide sellers and labs, those already built and new ones', () => {
  const s = rich(); delete s.research.dock4; put(s, 2, 2, 'biglab', E); put(s, 2, 5, 'bigsell', E);
  assert(!F.takesAt(s.rooms[0], 0, at(2, 2), Wd) && !F.takesAt(s.rooms[0], 0, at(3, 2), E));
  learn(s, 'dock4'); put(s, 5, 8, 'biglab', E);
  for (const [x, y] of [[2, 2], [2, 5], [5, 8]]) assert(F.takesAt(s.rooms[0], 0, at(x, y), Wd) && F.takesAt(s.rooms[0], 0, at(x + 1, y), E), 'both ends open');
  assert(F.takesAt(s.rooms[0], 0, at(2, 2), N_) && F.takesAt(s.rooms[0], 0, at(2, 2), S));
});
test('Retooling I picks the in, out and waste sides, keeping the number of inputs, paid once per machine', () => {
  const s = rich(); delete s.research.retool; delete s.research.retool2; put(s, 2, 2, 'etcher', E); // two inputs, from the sides
  const c = cell(s, 2, 2), tf = () => [0, 1, 2, 3].map(d => F.takesFrom(c, d));
  assert.deepStrictEqual(F.sidesOf(c), ['in', 'out', 'in', 'closed']);
  assert(!F.setSides(s, 0, at(2, 2), ['in', 'out', 'closed', 'in']).ok, 'needs Retooling');
  s.research.retool = true;
  const m = s.money;
  assert(F.setSides(s, 0, at(2, 2), ['in', 'out', 'closed', 'in']).ok); // north and west: behind and left
  assert.strictEqual(m - s.money, F.BUILD.etcher.cost);
  assert.deepStrictEqual(tf(), [true, false, false, true]); assert.deepStrictEqual(c.inRel, [2, 3]);
  assert(F.setSides(s, 0, at(2, 2), ['in', 'closed', 'in', 'out']).ok, 'the output can move: the machine turns');
  assert.strictEqual(c.d, Wd); assert.deepStrictEqual(tf(), [true, false, true, false]);
  assert.strictEqual(m - s.money, F.BUILD.etcher.cost, 'free after the first time');
  assert(F.turn(s, 0, at(2, 2)).ok); assert.deepStrictEqual(F.sidesOf(c), ['out', 'in', 'closed', 'in'], 'turning rotates the whole arrangement');
  assert(!F.setSides(s, 0, at(2, 2), ['out', 'in', 'closed', 'closed']).ok, 'the same number of inputs');
  assert(!F.setSides(s, 0, at(2, 2), ['out', 'in', 'out', 'in']).ok, 'one output');
  assert(!F.setSides(s, 0, at(2, 2), ['out', 'in', 'waste', 'in']).ok, 'no waste to send');
  // Each further etcher retooled anywhere in the factory costs one more etcher; selling one brings the price back down.
  put(s, 0, 2, 'etcher', E); const m2 = s.money;
  assert(F.setSides(s, 0, at(0, 2), ['in', 'out', 'closed', 'in']).ok); assert.strictEqual(m2 - s.money, 2 * F.BUILD.etcher.cost);
  assert.strictEqual(F.retoolCost(s, 'etcher'), 3 * F.BUILD.etcher.cost);
  const bp = F.capture(s, 0, { x0: 0, y0: 2, x1: 2, y1: 2 });
  assert.strictEqual(F.stampCost(s, bp), 2 * F.BUILD.etcher.cost + 3 * F.BUILD.etcher.cost + 4 * F.BUILD.etcher.cost, 'a blueprint climbs the same ladder');
  assert(F.remove(s, 0, at(0, 2)).ok); assert.strictEqual(F.retoolCost(s, 'etcher'), 2 * F.BUILD.etcher.cost);
  put(s, 4, 4, 'fuelplant', E); assert(F.setSides(s, 0, at(4, 4), ['out', 'in', 'in', 'in']).ok, 'three inputs: the output moves, the inputs fill the rest');
  assert.strictEqual(cell(s, 4, 4).d, N_);
  put(s, 4, 6, 'motorshop', E); assert(!F.setSides(s, 0, at(4, 6), ['in', 'out', 'in', 'in']).ok, 'not big buildings');
});
test('a retooled machine keeps its byproduct on a free side', () => {
  const s = rich(); put(s, 2, 2, 'converter', E, { side: 1 }); // one input from behind, slag out of the south
  assert(!F.setSides(s, 0, at(2, 2), ['closed', 'out', 'in', 'closed']).ok, 'the slag needs a side');
  assert(F.setSides(s, 0, at(2, 2), ['waste', 'out', 'in', 'closed']).ok); // take goods in from the south instead
  const c = cell(s, 2, 2);
  assert(F.takesFrom(c, S) && !F.takesFrom(c, Wd)); assert.strictEqual(F.byDir(c), N_);
  assert(F.flip(s, 0, at(2, 2)).ok); assert.strictEqual(F.byDir(c), Wd, 'flipping moves it to the other free side');
  put(s, 0, 6, 'chipfab', E); assert(F.setSides(s, 0, at(0, 6), ['waste', 'out', 'in', 'in']).ok); // two inputs and a byproduct
  assert.strictEqual(F.byDir(cell(s, 0, 6)), N_);
  const old = JSON.parse(JSON.stringify(s)); old.rooms[0][at(0, 6)].inRel = [1, 2]; delete old.rooms[0][at(0, 6)].bySide; // a save from before Retooling I
  const back = F.revive(old).rooms[0];
  assert.strictEqual(back[at(2, 2)].inRel.length, 1); assert.strictEqual(F.byDir(back[at(0, 6)]), N_, 'the byproduct takes the side left over, as before');
});
test('Retooling picks a sorter\'s in, ahead and aside sides, and blueprints, saves and Turn keep them', () => {
  const s = rich(); delete s.research.retool; delete s.research.retool2; put(s, 2, 2, 'sorter', E, { side: 1 }); // in from behind (west), ahead east, aside south
  const c = cell(s, 2, 2), tf = () => [0, 1, 2, 3].map(d => F.takesFrom(c, d));
  assert.deepStrictEqual(F.sidesOf(c), ['closed', 'out', 'waste', 'in']);
  assert(!F.setSides(s, 0, at(2, 2), ['waste', 'out', 'in', 'closed']).ok, 'needs Retooling');
  s.research.retool = true; const m = s.money;
  assert(!F.setSides(s, 0, at(2, 2), ['closed', 'out', 'in', 'closed']).ok, 'the aside lane needs a side');
  assert(F.setSides(s, 0, at(2, 2), ['waste', 'out', 'in', 'closed']).ok); // goods come in from the south, the rest leave north
  assert.strictEqual(m - s.money, F.BUILD.sorter.cost); assert.deepStrictEqual(tf(), [false, false, true, false]);
  assert.deepStrictEqual(F.outDirs(c), [E, N_]);
  assert(F.setSides(s, 0, at(2, 2), ['in', 'closed', 'waste', 'out']).ok, 'the output can move: the sorter turns');
  assert.strictEqual(c.d, Wd); assert.strictEqual(m - s.money, F.BUILD.sorter.cost, 'free after the first time');
  assert(F.turn(s, 0, at(2, 2)).ok); assert.deepStrictEqual(F.sidesOf(c), ['out', 'in', 'closed', 'waste'], 'turning rotates the whole arrangement');
  assert(F.flip(s, 0, at(2, 2)).ok); assert.deepStrictEqual(F.sidesOf(c), ['out', 'in', 'waste', 'closed'], 'flipping takes the other free side');
  assert(!F.setSides(s, 0, at(2, 2), ['out', 'in', 'in', 'waste']).ok, 'one input side without Retooling II');
  // A good arrives from the new side and goes ahead or aside as before.
  const t = rich(); put(t, 2, 2, 'sorter', E, { mode: 'item', item: 'iron_ore', side: 1 }); F.setSides(t, 0, at(2, 2), ['waste', 'out', 'in', 'closed']);
  assert(F.sortsAhead(cell(t, 2, 2), 'iron_ore', 100) && !F.sortsAhead(cell(t, 2, 2), 'coal', 100));
  const bp = F.capture(s, 0, { x0: 2, y0: 2, x1: 2, y1: 2 });
  assert.strictEqual(F.stampCost(s, bp), 3 * F.BUILD.sorter.cost, 'the build and the second retooling of its kind');
  assert(F.stamp(s, 0, 4, 4, bp).ok); assert.deepStrictEqual(F.sidesOf(cell(s, 4, 4)), F.sidesOf(c)); assert(cell(s, 4, 4).retooled);
  assert.deepStrictEqual(F.sidesOf(F.revive(JSON.parse(JSON.stringify(s))).rooms[0][at(2, 2)]), F.sidesOf(c), 'survives a save');
});
test('every legal arrangement routes as its sides say, keeps waste off the inputs, and survives a save', () => {
  const ROLES = ['in', 'out', 'waste', 'closed'], all = [];
  for (let n = 0; n < 256; n++) all.push([0, 1, 2, 3].map(k => ROLES[(n >> (2 * k)) & 3]));
  const counts = {};
  for (const two of [false, true]) for (const t of ['press', 'converter', 'etcher', 'chipfab', 'washer', 'fuelplant']) {
    const s = rich(); if (!two) delete s.research.retool2; put(s, 2, 2, t, E);
    let n = 0;
    for (const roles of all) {
      const res = F.setSides(s, 0, at(2, 2), roles), c = cell(s, 2, 2);
      assert.strictEqual(res.ok, !F.sidesErr(s, c, roles), `${t} ${roles}`);
      if (!res.ok) continue;
      n++;
      assert.deepStrictEqual(F.sidesOf(c), roles, `${t} ${roles}`);
      assert.deepStrictEqual(F.outDirs(c)[0], roles.indexOf('out'));
      if (F.MACHINES[t].by) assert(!F.takesFrom(c, F.byDir(c)) && F.byDir(c) === roles.indexOf('waste'), `${t} ${roles}: waste on its own side`);
      assert.strictEqual(F.isMixed(c), !!F.MACHINES[t].mixed || (F.portsOf(t) > 1 && roles.filter(x => x === 'in').length === 1));
      assert.deepStrictEqual(F.sidesOf(F.revive(JSON.parse(JSON.stringify(s))).rooms[0][at(2, 2)]), roles, `${t} ${roles} after a save`);
    }
    counts[(two ? 'II ' : 'I ') + t] = n;
  }
  // 4 outputs × the ways to place its inputs (and waste) on the other three sides.
  assert.deepStrictEqual(counts, { 'I press': 12, 'I converter': 24, 'I etcher': 12, 'I chipfab': 12, 'I washer': 12, 'I fuelplant': 4,
    'II press': 28, 'II converter': 36, 'II etcher': 64, 'II chipfab': 36, 'II washer': 64, 'II fuelplant': 64 }); // a spare outlet fits with one or two inputs
});
test('Retooling II: one input side makes a machine mixed; it takes both goods, then backs up when one runs rich', () => {
  const s = rich(); delete s.research.retool2;
  line(s, [[1, 2, E]]); put(s, 2, 2, 'etcher', E); put(s, 3, 2, 'seller', E);
  const single = ['closed', 'out', 'closed', 'in'];
  assert(!F.setSides(s, 0, at(2, 2), single).ok, 'needs Retooling II');
  s.research.retool2 = true;
  assert(F.setSides(s, 0, at(2, 2), single).ok);
  const c = cell(s, 2, 2), belt = cell(s, 1, 2);
  assert(F.isMixed(c) && Array.isArray(c.pass)); assert.strictEqual(F.holdOf(c, 'glass'), F.MIX_HOLD);
  const sim = F.createSim(s), mix = ['wire', 'wire', 'glass'];
  for (let t = 0, n = 0; t < 600; t++) { if (!belt.q.length) belt.q.push(goods(mix[n++ % 3], 60)); sim.step(); }
  assert(sim.sold.circuit >= 5, 'both goods arrive on one belt: ' + JSON.stringify(sim.sold));
  for (let t = 0; t < 600; t++) { if (!belt.q.length) belt.q.push(goods('glass', 60)); sim.step(); } // only glass now
  assert.strictEqual(c.inv.glass.length, F.MIX_HOLD); assert(belt.q.length > 0 && !F.canTake(c, Wd, 'glass', 60), 'full of glass: the belt waits');
  // Spill needs Smart routing and a side to spill from; it has no waste, so the player gives it one.
  assert(!F.setSpill(s, 0, at(2, 2), true).ok);
  assert(F.setSides(s, 0, at(2, 2), ['waste', 'out', 'closed', 'in']).ok); assert(F.setSpill(s, 0, at(2, 2), true).ok);
  assert.strictEqual(F.byDir(c), N_); put(s, 2, 1, 'seller', S);
  for (let t = 0; t < 300; t++) { if (!belt.q.length) belt.q.push(goods('glass', 60)); sim.step(); }
  assert(sim.sold.glass >= 5, 'spare glass spills out of the waste side: ' + JSON.stringify(sim.sold));
  assert(F.setSides(s, 0, at(2, 2), ['in', 'out', 'closed', 'in']).ok); assert(!F.isMixed(c) && !c.spill && !c.pass, 'two input sides: an ordinary machine again');
});
test('a Tree Pit spills a full ingredient through its spare outlet with both inputs connected', () => {
  const s = rich(), i = at(2, 2), roles = ['in', 'out', 'in', 'waste'];
  s.skin = 'forestry';
  put(s, 2, 2, 'bench', E);
  assert(!F.setSpill(s, 0, i, true).ok, 'requires an outlet');
  assert(F.setSides(s, 0, i, roles).ok);
  assert(F.setSpill(s, 0, i, true).ok);
  const c = cell(s, 2, 2);
  assert(!F.isMixed(c));
  const copy = F.revive(JSON.parse(JSON.stringify(s)));
  assert.deepStrictEqual(F.sidesOf(copy.rooms[0][i]), roles);
  assert.strictEqual(copy.rooms[0][i].spill, true);
  const bp = F.cleanBp(F.capture(s, 0, { x0: 2, y0: 2, x1: 2, y1: 2 }));
  assert(F.stamp(s, 0, 5, 5, bp).ok);
  assert.deepStrictEqual(F.sidesOf(cell(s, 5, 5)), roles);
  assert.strictEqual(cell(s, 5, 5).spill, true);

  line(s, [[2, 1, S], [2, 3, N_]]);
  put(s, 3, 2, 'seller', Wd); put(s, 1, 2, 'seller', E);
  const north = cell(s, 2, 1), south = cell(s, 2, 3), sim = F.createSim(s);
  for (let tick = 0; tick < 650; tick++) {
    if (!north.q.length) north.q.push(goods('lens', 70));
    if (tick % 120 === 0 && !south.q.length) south.q.push(goods('chip', 70));
    sim.step();
  }
  assert(sim.sold.sensor > 0, 'finished goods leave the main output');
  assert(sim.sold.lens > 0, 'surplus lenses leave the spare outlet');
  assert(!sim.sold.chip, 'the slower ingredient is kept for production');

  assert(F.setSpill(s, 0, i, false).ok);
  for (let tick = 0; tick < 10; tick++) sim.step();
  const sold = sim.sold.lens;
  for (let tick = 0; tick < 20; tick++) sim.step();
  assert.strictEqual(sim.sold.lens, sold, 'back up stops admitting surplus');
  assert.deepStrictEqual(F.outDirs(c), [E]);
  assert(F.setSpill(s, 0, i, true).ok);
  assert(F.setSides(s, 0, i, ['in', 'out', 'in', 'in']).ok);
  assert(!c.spill && !c.pass, 'the third input takes the spare outlet');
  assert(!F.setSpill(s, 0, i, true).ok, 'all four sides are occupied');
  assert.deepStrictEqual(F.outDirs(c), [E]);
});
test('Retooling II moves a big machine\'s output to any outside edge, and blueprints carry it', () => {
  const s = rich(); delete s.research.retool2; put(s, 2, 2, 'motorshop', E); // covers (2,2) and (3,2); out east of (3,2)
  const cells = s.rooms[0], c = cell(s, 2, 2);
  assert(!F.setOut(s, 0, at(2, 2), at(2, 2), Wd).ok, 'needs Retooling II');
  s.research.retool2 = true;
  assert(!F.setOut(s, 0, at(2, 2), at(2, 2), E).ok, 'an edge inside it');
  const m = s.money;
  assert(F.setOut(s, 0, at(3, 2), at(2, 2), Wd).ok); assert.strictEqual(m - s.money, F.BUILD.motorshop.cost);
  assert.strictEqual(F.portAt(cells, 0, at(2, 2), at(2, 2), Wd), 'out'); assert.strictEqual(F.portAt(cells, 0, at(2, 2), at(3, 2), E), 'in');
  assert.deepStrictEqual(F.footPorts(cells, 0, at(2, 2)).filter(p => p.kind === 'out'), [{ j: at(2, 2), side: Wd, kind: 'out' }]);
  put(s, 1, 2, 'seller', E); c.out = [60, 60];
  const sim = F.createSim(s); sim.run(2);
  assert.strictEqual(sim.sold.engine, 2, 'engines leave by the west edge');
  const bp = F.capture(s, 0, { x0: 2, y0: 2, x1: 3, y1: 2 });
  assert.strictEqual(F.stampCost(s, bp), F.BUILD.motorshop.cost * (1 + 2), 'the build and the second retooling of its kind');
  assert.deepStrictEqual(F.mirrorBp(bp).cells[0].outAt, [0, 0, Wd]);
  assert(F.stamp(s, 0, 2, 5, F.rotateBp(bp)).ok); // facing south, covering (2,5) and (2,6): the back is north
  assert.strictEqual(F.portAt(cells, 0, at(2, 5), at(2, 5), N_), 'out');
  const back = F.revive(JSON.parse(JSON.stringify(s))).rooms[0];
  assert.deepStrictEqual(back[at(2, 2)].outAt, c.outAt);
});
test('Retooling III closes a big machine\'s input edges to one a good; Retooling IV to one belt for everything', () => {
  const s = rich(); delete s.research.retool3; delete s.research.retool4; put(s, 2, 2, 'motorshop', E); // covers (2,2), (3,2); out east of (3,2); takes motors, beams and gears
  const cells = s.rooms[0], c = cell(s, 2, 2), m = s.money;
  assert(!F.setIn(s, 0, at(2, 2), at(2, 2), Wd).ok, 'needs Retooling III');
  s.research.retool3 = true;
  assert(!F.setIn(s, 0, at(3, 2), at(3, 2), E).ok, 'the output is not an input');
  assert(!F.setIn(s, 0, at(2, 2), at(3, 2), Wd).ok, 'an edge inside it');
  assert(F.setIn(s, 0, at(3, 2), at(2, 2), Wd).ok); // any tile of it will do; the first tap closes that edge
  assert.strictEqual(m - s.money, F.BUILD.motorshop.cost);
  assert.strictEqual(F.portAt(cells, 0, at(2, 2), at(2, 2), Wd), 'closed'); assert.strictEqual(F.portAt(cells, 0, at(2, 2), at(3, 2), N_), 'in');
  assert(F.setIn(s, 0, at(2, 2), at(2, 2), N_).ok); assert.strictEqual(c.inAt.length, 3);
  assert(!F.isMixed(c), 'three edges for three goods');
  assert(!F.setIn(s, 0, at(2, 2), at(3, 2), N_).ok, 'no fewer edges than the recipe has goods'); assert.strictEqual(s.money, m - F.BUILD.motorshop.cost, 'paid once');
  assert(F.setIn(s, 0, at(2, 2), at(2, 2), N_).ok && F.setIn(s, 0, at(2, 2), at(2, 2), Wd).ok);
  assert(!c.inAt && !F.isMixed(c) && !c.pass, 'every edge open again');
  // Retooling IV: down to one edge, a single track.
  s.research.retool4 = true;
  for (const [x, side] of [[2, N_], [2, S], [3, N_], [3, S]]) assert(F.setIn(s, 0, at(2, 2), at(x, 2), side).ok);
  assert.deepStrictEqual(c.inAt.length, 1); assert.strictEqual(F.portAt(cells, 0, at(2, 2), at(2, 2), Wd), 'in');
  assert(F.isMixed(c) && Array.isArray(c.pass), 'one edge: single track');
  assert(!F.setIn(s, 0, at(2, 2), at(2, 2), Wd).ok, 'it keeps one edge');
  // Single track: one belt carries everything in; the other edges turn goods away.
  put(s, 4, 2, 'seller', E); line(s, [[1, 2, E]]); c.out = [60, 60];
  assert(!F.takesAt(cells, 0, at(3, 2), N_) && F.takesAt(cells, 0, at(2, 2), Wd));
  const belt = cell(s, 1, 2), sim = F.createSim(s), mix = ['motor', 'beam', 'beam', 'gear', 'gear', 'gear'];
  for (let t = 0, n = 0; t < 900; t++) { if (belt.q.length < 2) belt.q.push(goods(mix[n++ % 6], 60)); sim.step(); }
  assert(sim.sold.engine >= 1, 'engines are built from one mixed belt: ' + JSON.stringify(sim.sold));
  // It travels with blueprints (mirrored, with the retooling paid for) and saves, and moving the output onto an input edge closes it.
  const bp = F.capture(s, 0, { x0: 2, y0: 2, x1: 3, y1: 2 });
  assert.strictEqual(F.stampCost(s, bp), F.BUILD.motorshop.cost * (1 + 2), 'the build and the second retooling of its kind');
  assert.deepStrictEqual(F.mirrorBp(bp).cells[0].inAt, [[0, 0, Wd]]);
  assert(F.stamp(s, 0, 2, 5, F.rotateBp(bp)).ok); assert.strictEqual(F.portAt(cells, 0, at(2, 5), at(2, 5), N_), 'in', 'facing south, its west edge is now north');
  const t = rich(); delete t.research.retool4; assert(F.stamp(t, 0, 2, 2, bp).ok); assert.strictEqual(cell(t, 2, 2).inAt, undefined, 'one edge needs Retooling IV in this run');
  assert.deepStrictEqual(F.revive(JSON.parse(JSON.stringify(s))).rooms[0][at(2, 2)].inAt, c.inAt);
  const old = JSON.parse(JSON.stringify(s)); delete old.research.retool4; // narrowed under the old Retooling III, which allowed one edge
  assert(F.revive(old).research.retool4, 'a factory already on one edge keeps it');
  for (const x of old.rooms[0]) if (x) delete x.inAt; assert(!F.revive(old).research.retool4);
  assert(F.setOut(s, 0, at(2, 2), at(2, 2), Wd).ok); assert(!c.inAt && F.portAt(cells, 0, at(2, 2), at(2, 2), Wd) === 'out');
});
test('blueprints carry open sides and retooling, and stamping pays for the retooling', () => {
  const s = rich(); put(s, 0, 0, 'etcher', E); F.setSides(s, 0, at(0, 0), ['in', 'out', 'closed', 'in']);
  put(s, 2, 0, 'chipfab', E); F.setSides(s, 0, at(2, 0), ['in', 'out', 'waste', 'closed']); // one input side, north; waste south
  const bp = F.capture(s, 0, { x0: 0, y0: 0, x1: 0, y1: 0 });
  assert.strictEqual(F.stampCost(s, bp), F.BUILD.etcher.cost * (1 + 2), 'the build and the second retooling of its kind');
  assert.deepStrictEqual(F.mirrorBp(bp).cells[0].inRel, [1, 2], 'left and right swap');
  assert.deepStrictEqual(F.rotateBp(bp).cells[0].inRel, [2, 3], 'turning keeps it relative');
  assert(F.stamp(s, 0, 4, 4, bp).ok); assert.deepStrictEqual(cell(s, 4, 4).inRel, [2, 3]); assert(cell(s, 4, 4).retooled);
  const fab = F.capture(s, 0, { x0: 2, y0: 0, x1: 2, y1: 0 });
  assert(F.stamp(s, 0, 6, 4, F.mirrorBp(fab)).ok); assert.deepStrictEqual(F.sidesOf(cell(s, 6, 4)), ['in', 'closed', 'waste', 'out'], 'mirrored left to right');
  const t = rich(); delete t.research.retool2; assert(F.stamp(t, 0, 2, 2, fab).ok);
  assert.strictEqual(cell(t, 2, 2).inRel, undefined, 'one input side needs Retooling II: placed as built');
});

/* ---------- smarter splitters ---------- */
// A purchaser into a splitter: north a dead-end line of three belts, east a seller. How many goods end up stranded?
function deadEnd(research) {
  const s = rich(); delete s.research.sensing; delete s.research.balance;
  for (const id of research) s.research[id] = true;
  dig(s, 0, 4, E); put(s, 1, 4, 'split', E); if (research.length) cell(s, 1, 4).smart = true; line(s, [[1, 3, N_], [1, 2, N_], [1, 1, N_]]); put(s, 2, 4, 'seller', 0);
  const sim = F.createSim(s); sim.run(40);
  return { stranded: [1, 2, 3].reduce((n, y) => n + cell(s, 1, y).q.length, 0), sold: sim.sold.iron_ore || 0 };
}
test('with Clog sensing, a splitter stops feeding a line that has backed up', () => {
  const plain = deadEnd([]), sensing = deadEnd(['sensing']);
  assert.strictEqual(plain.stranded, 9, 'a plain splitter fills the dead end');
  assert(sensing.stranded < plain.stranded && sensing.sold > plain.sold, JSON.stringify({ plain, sensing }));
  assert.strictEqual(F.routeLevel(rich()), 2);
});
test('with Load balancing, each good goes down the line with the most room, and ties take turns', () => {
  const build = research => {
    const s = rich(); delete s.research.sensing; delete s.research.balance; for (const id of research) s.research[id] = true;
    line(s, [[1, 2, E]]); put(s, 2, 2, 'split', E); if (research.length) cell(s, 2, 2).smart = true; line(s, [[2, 1, N_], [2, 0, N_], [2, 3, S], [2, 4, S]]);
    cell(s, 2, 1).q = [Object.assign(goods('plate', 50), { p: 0.9, f: S }), Object.assign(goods('plate', 50), { p: 0.5, f: S })]; // the north line is part full
    cell(s, 2, 2).rr = N_; cell(s, 2, 2).q = [goods('wire', 50)];
    F.createSim(s).step();
    return [cell(s, 2, 1).q.some(g => g.i === 'wire'), cell(s, 2, 3).q.some(g => g.i === 'wire')];
  };
  assert.deepStrictEqual(build([]), [true, false], 'a plain splitter takes its turn north');
  assert.deepStrictEqual(build(['sensing', 'balance']), [false, true], 'balancing picks the emptier south line');
  const s = rich(), ahead = d => F.branchAhead(s, 0, at(1, 2), d);
  put(s, 1, 2, 'split', E); put(s, 2, 2, 'seller', 0); put(s, 0, 2, 'lab', 0);
  assert.strictEqual(ahead(E).room, ahead(Wd).room, 'sellers and labs never fill, so they tie');
});
test('Load balancing counts room for the good being routed; splitters start plain and smart routing is opt-in', () => {
  const s = rich(); put(s, 1, 2, 'split', E); put(s, 2, 2, 'etcher', N_);
  cell(s, 2, 2).inv = { glass: Array(F.holdOf(cell(s, 2, 2), 'glass')).fill(50) };
  const room = it => F.branchAhead(s, 0, at(1, 2), E, 6, null, it).room;
  assert.strictEqual(room('glass'), 0, 'no room for more glass'); assert.strictEqual(room('wire'), F.holdOf(cell(s, 2, 2), 'wire'));
  // The balancing layout above: a new splitter takes its turn north (plain), and picks the emptier south line once set to smart.
  line(s, [[3, 5, E]]); put(s, 4, 5, 'split', E); line(s, [[4, 4, N_], [4, 3, N_], [4, 6, S], [4, 7, S]]);
  cell(s, 4, 4).q = [Object.assign(goods('plate', 50), { p: 0.9, f: S }), Object.assign(goods('plate', 50), { p: 0.5, f: S })];
  cell(s, 4, 5).rr = N_; cell(s, 4, 5).q = [goods('wire', 50)];
  assert(!cell(s, 4, 5).smart, 'plain to begin with');
  assert.strictEqual(F.revive(JSON.parse(JSON.stringify(s))).rooms[0][at(4, 5)].smart, undefined, 'and stays so through a save');
  const turn = F.revive(JSON.parse(JSON.stringify(s))); F.createSim(turn).step();
  assert(turn.rooms[0][at(4, 4)].q.some(g => g.i === 'wire') && !turn.rooms[0][at(4, 6)].q.some(g => g.i === 'wire'), 'plain takes its turn north');
  assert(F.setSmart(s, 0, at(4, 5), true).ok);
  F.createSim(s).step();
  assert(!cell(s, 4, 4).q.some(g => g.i === 'wire') && cell(s, 4, 6).q.some(g => g.i === 'wire'), 'smart picks the emptier south line');
  assert.strictEqual(F.revive(JSON.parse(JSON.stringify(s))).rooms[0][at(4, 5)].smart, true, 'saves keep it');
  const old = JSON.parse(JSON.stringify(s)); delete old.smartOpt; old.rooms[0][at(1, 2)].plain = true; delete old.rooms[0][at(4, 5)].smart;
  const kept = F.revive(old); assert(kept.rooms[0][at(4, 5)].smart === true && kept.rooms[0][at(1, 2)].smart === undefined && kept.rooms[0][at(1, 2)].plain === undefined, 'a save from before keeps every splitter smart, bar those set plain');
  const poor = rich(); delete poor.research.sensing; delete poor.research.balance; put(poor, 1, 1, 'split', E);
  assert(!F.setSmart(poor, 0, at(1, 1), true).ok, 'only once splitters can be smart');
});
test('Load balancing feeds a machine first and sends sellers and labs what it cannot use', () => {
  const s = rich(); dig(s, 0, 2, E); put(s, 1, 2, 'split', E); cell(s, 1, 2).smart = true; put(s, 2, 2, 'seller', 0);
  line(s, [[1, 3, S], [1, 4, S]]); put(s, 1, 5, 'smelter', S); put(s, 1, 6, 'seller', 0);
  const sim = F.createSim(s); let busy = 0;
  for (let t = 0; t < 1200; t++) { sim.step(); if (cell(s, 1, 5).p !== null) busy++; }
  assert(busy > 900 && sim.sold.iron_ore > 0, JSON.stringify({ busy, sold: sim.sold }));
});
test('a machine with two input sides but only one fed jams like a mixed one', () => {
  const s = rich(); put(s, 2, 1, 'belt', S); put(s, 2, 2, 'etcher', E); put(s, 3, 2, 'seller', 0);
  const c = cell(s, 2, 2), belt = cell(s, 2, 1);
  assert(!F.isMixed(c));
  c.inv = { glass: Array(F.holdOf(c, 'glass')).fill(50) };
  for (let n = 0; n < F.SLOTS; n++) belt.q.push({ ...goods('glass', 50), f: N_, p: 1 - n / F.SLOTS });
  const sim = F.createSim(s); sim.run(2);
  assert.strictEqual(F.stall(s, c), 'jammed'); assert.strictEqual(c.fullIt, 'glass');
  delete c.full; put(s, 2, 3, 'belt', N_); sim.run(2);
  assert.notStrictEqual(F.stall(s, c), 'jammed', 'its other side is fed, so the wire can still come that way');
});

/* ---------- undo ---------- */
// Do an edit the way the interface does: remember the floor and the money, edit, and note what changed.
function edit(s, fn) {
  const before = JSON.parse(JSON.stringify(s.rooms)), m = s.money;
  fn();
  return { tiles: F.editDiff(before, s), spent: m - s.money };
}
test('undoing a delete puts the building back with what it held, and takes the refund back', () => {
  const s = rich(); put(s, 2, 2, 'crucible', E); cell(s, 2, 2).inv.copper_ore = [70]; F.setOp(s, 0, at(2, 2), 'clean');
  const m = s.money, e = edit(s, () => F.remove(s, 0, at(2, 2)));
  assert.strictEqual(e.tiles.length, 1); assert(e.spent < 0);
  assert(F.undoEdit(s, e).ok);
  assert.strictEqual(cell(s, 2, 2).t, 'crucible'); assert.deepStrictEqual(cell(s, 2, 2).inv.copper_ore, [70]); assert.strictEqual(cell(s, 2, 2).op, 'clean');
  assert.strictEqual(s.money, m);
});
test('undoing a purchase removes it and refunds exactly what it cost', () => {
  const s = rich(); dig(s, 0, 0, E); dig(s, 0, 1, E); const m = s.money;
  const e = edit(s, () => dig(s, 0, 2, E)); // the third purchaser costs more than the first
  assert(F.undoEdit(s, e).ok); assert.strictEqual(cell(s, 0, 2), null); assert.strictEqual(s.money, m);
});
test('undo brings back a whole big building, and both ends of a lift', () => {
  const s = rich(2); put(s, 2, 2, 'dronebay', E); put(s, 0, 0, 'lift', E, { to: 1, at: at(3, 3, 1) });
  const e = edit(s, () => { F.remove(s, 0, at(3, 3)); F.remove(s, 0, at(0, 0)); });
  assert(F.undoEdit(s, e).ok);
  assert(cell(s, 2, 2).t === 'dronebay' && subOf(s, 3, 3, 2, 2)); assert.strictEqual(s.rooms[1][at(3, 3, 1)].t, 'exit');
  assert(F.revive(JSON.parse(JSON.stringify(s))), 'still a sound factory');
});
test('goods moving on a tile are not a change, but a new building there blocks the undo', () => {
  const s = rich(); put(s, 2, 2, 'belt', E);
  const a = JSON.parse(JSON.stringify(cell(s, 2, 2))); cell(s, 2, 2).q.push(goods('plate', 50));
  assert.strictEqual(F.layoutSig(a), F.layoutSig(cell(s, 2, 2)));
  const e = edit(s, () => F.remove(s, 0, at(2, 2)));
  put(s, 2, 2, 'seller', 0);
  assert(!F.undoEdit(s, e).ok); assert.strictEqual(cell(s, 2, 2).t, 'seller');
});
test('an undo that cannot be paid for waits, and staff are never in two places', () => {
  const s = rich(); put(s, 2, 2, 'compute', E);
  const e = edit(s, () => F.remove(s, 0, at(2, 2)));
  s.money = 10; assert(!F.undoEdit(s, e).ok); s.money = 1e6; assert(F.undoEdit(s, e).ok);
  s.staff.push({ id: 5, name: 'Opal', title: 'Fitter', rar: 0, perks: [{ k: 'speed', t: 'any', m: .1 }], look: 1, paid: 0 });
  const p = edit(s, () => F.place(s, 0, at(5, 5), { t: 'staff', sid: 5 }));
  const q = edit(s, () => F.move(s, 0, at(5, 5), 0, at(6, 6)));
  assert(F.undoEdit(s, q).ok); assert.strictEqual(cell(s, 5, 5).t, 'staff'); assert.strictEqual(cell(s, 6, 6), null);
  assert(F.undoEdit(s, p).ok); assert.strictEqual(cell(s, 5, 5), null); assert.strictEqual(F.staffPos(s, 5), null, 'back on the bench');
});
test('every undo banks a redo that puts the edit back, money and all', () => {
  const s = rich(); put(s, 2, 2, 'crucible', E); cell(s, 2, 2).inv.copper_ore = [60];
  const m0 = s.money, e = edit(s, () => F.remove(s, 0, at(2, 2))), m1 = s.money;
  const redo = F.invertEdit(s, e);
  assert(F.undoEdit(s, e).ok); assert.strictEqual(cell(s, 2, 2).t, 'crucible'); assert.strictEqual(s.money, m0);
  const again = F.invertEdit(s, redo);
  assert(F.undoEdit(s, redo).ok); assert.strictEqual(cell(s, 2, 2), null); assert.strictEqual(s.money, m1, 'the refund comes back too');
  const r2 = F.invertEdit(s, again); // always taken just before the edit it reverses
  assert(F.undoEdit(s, again).ok); assert.deepStrictEqual(cell(s, 2, 2).inv.copper_ore, [60], 'and it can be undone again');
  put(s, 4, 4, 'belt', E); // something new elsewhere doesn't spoil it
  assert(F.undoEdit(s, r2).ok); assert.strictEqual(cell(s, 2, 2), null);
  put(s, 2, 2, 'seller', 0); const r3 = { tiles: [{ r: 0, i: at(2, 2), before: null, after: F.layoutSig(F.newCell('crucible', E)) }], spent: 0 };
  assert(!F.undoEdit(s, r3).ok, 'refused once the spot is taken');
});
test('you can undo 5 edits, 10 with Second thoughts and 15 with Hindsight', () => {
  const s = F.newState(); assert.strictEqual(F.undoCap(s), 5);
  s.research.undo2 = true; assert.strictEqual(F.undoCap(s), 10);
  s.research.undo3 = true; assert.strictEqual(F.undoCap(s), 15);
});

/* ---------- stalls and warp ---------- */
test('a machine with nothing coming in is starved, and stops being once supplied', () => {
  const s = rich(); put(s, 1, 0, 'smelter', E);
  const sim = F.createSim(s); sim.run(3);
  assert.strictEqual(F.stall(s, cell(s, 1, 0)), null, 'not flagged at once');
  sim.run(4);
  assert.strictEqual(F.stall(s, cell(s, 1, 0)), 'starved');
  dig(s, 0, 0, E); put(s, 2, 0, 'seller', E); sim.refresh(); sim.run(8);
  assert.strictEqual(F.stall(s, cell(s, 1, 0)), null);
});
test('a full output is blocked, a full byproduct port is choked, an impure feed is flagged', () => {
  const s = rich();
  dig(s, 0, 0, E); put(s, 1, 0, 'smelter', E); // nowhere for ingots to go
  dig(s, 0, 2, E, 'copper_ore'); put(s, 1, 2, 'crucible', E); put(s, 2, 2, 'seller', E); // slag port left open
  const sim = F.createSim(s); sim.run(40);
  assert.strictEqual(F.stall(s, cell(s, 1, 0)), 'blocked');
  assert.strictEqual(F.stall(s, cell(s, 1, 2)), 'choked');
  assert.strictEqual(F.stall(s, cell(s, 0, 0)), 'blocked', 'the purchaser behind it backs up too');
  const t = rich(); put(t, 1, 0, 'belt', S); put(t, 1, 1, 'etcher', E);
  cell(t, 1, 0).q = [goods('wire', 20)]; cell(t, 1, 0).q[0].f = N_;
  F.createSim(t).run(1);
  assert.strictEqual(F.stall(t, cell(t, 1, 1)), 'impure');
  assert.strictEqual(F.stall(t, cell(t, 1, 0)), null, 'belts have no badge');
});
test('away time pays once: banking it as warp gives the same hours and no money', () => {
  const s = F.newState(), p = F.project(s), cash = F.awayGain(s, 2 * 3600, p);
  const money = s.money, banked = F.bankAway(s, 2 * 3600);
  assert.strictEqual(s.money, money);
  near(banked.warp, cash.used * cash.eff, 1e-9); near(s.warp, 3600, 1e-9);
  assert(cash.money > 0);
});
test('warp is capped, and each Night shift raises the cap', () => {
  const s = F.newState(); s.away.eff = 4; // full rate
  F.bankAway(s, 100 * 3600);
  assert.strictEqual(s.warp, 4 * 3600);
  s.away.cap = 1; F.bankAway(s, 100 * 3600);
  assert.strictEqual(s.warp, 8 * 3600);
});
test('owed away time waits for a choice, then pays one way only', () => {
  const s = F.newState(); s.owed = 3600;
  const back = F.revive(JSON.parse(JSON.stringify(s)));
  assert.strictEqual(back.owed, 3600, 'survives a save');
  F.collectOwed(s, true);
  assert.strictEqual(s.owed, 0); near(s.warp, 1800, 1e-9);
  const t = F.newState(); t.owed = 3600; const m = t.money;
  F.collectOwed(t, false);
  assert.strictEqual(t.owed, 0); assert.strictEqual(t.warp, 0); assert(t.money > m);
});
const flatRate = { money: 2, wages: 0, rp: 0.5, tallies: Object.fromEntries(['made', 'sales', 'study', 'jammed', 'runs'].map(k => [k, {}])), best: 0 };
test('banked warp is spent as a skip ahead, paid at the rate of the day it is spent', () => {
  const s = F.newState(); s.warp = 7200; s.money = 0; s.rp = 0;
  const r = F.skipAhead(s, 3600, flatRate);
  assert(r.ok); assert.strictEqual(s.warp, 3600); near(r.money, 7200, 1e-9); near(s.money, 7200, 1e-9); near(s.rp, 1800, 1e-9);
  const rich = F.skipAhead(s, 1e9, Object.assign({}, flatRate, { money: 10 })); // more than is banked takes what there is, at the new rate
  assert.strictEqual(s.warp, 0); near(rich.seconds, 3600, 1e-9); near(rich.money, 36000, 1e-9);
  assert(!F.skipAhead(s, 60, flatRate).ok, 'an empty bank refuses');
});
test('a pending warp locks further skips, survives reload and pays once, including sales', () => {
  const s = F.newState();
  s.warp = 900;
  s.earnings = { warp: true, seconds: 900 };
  const measure = F.earningsProjector(s, true, 900);
  assert.strictEqual(measure(100), null);
  assert(measure.progress() > 0 && measure.progress() < 1);
  assert(!F.skipAhead(s, 60, flatRate).ok);
  s.earnings.result = measure(Infinity);
  assert.strictEqual(measure.progress(), 1);
  s.warp += 60;
  const back = F.revive(JSON.parse(JSON.stringify(s)));
  assert(!F.skipAhead(back, 60, flatRate).ok);
  assert(!F.claimEarnings(back, true).ok);
  const money = back.money;
  assert(F.claimEarnings(back).ok);
  near(back.money, money + s.earnings.result.gain.money, 1e-6);
  assert(back.sales.iron_ingot > 0);
  assert.strictEqual(back.warp, 60);
  assert(!F.claimEarnings(back).ok);
});
test('an offline offer leaves a later absence available for a separate claim', () => {
  const s = F.newState();
  s.owed = 3600;
  s.earnings = { warp: false, seconds: s.owed, result: F.earningsProjector(s)(Infinity) };
  s.owed += 600;
  const back = F.revive(JSON.parse(JSON.stringify(s)));
  assert(F.claimEarnings(back, true).ok);
  assert.strictEqual(back.owed, 600);
  assert.strictEqual(back.warp, 1800);
  assert.strictEqual(back.awayTime, 3600);
});
test('a save keeps its warp, and bad warp values are cleared', () => {
  const round = (warp, owed) => { const s = F.newState(); Object.assign(s, { warp, owed }); return F.revive(JSON.parse(JSON.stringify(s))); };
  assert.strictEqual(round(100, 5).warp, 100);
  assert.strictEqual(round(-5, 0).warp, 0);
  assert.strictEqual(round('lots', 'x').warp, 0);
  assert.strictEqual(round(1e9, 0).warp, F.warpHold(F.newState())); // the cap, or the 8 h Overtime may bank
  const old = F.newState(); delete old.warp; delete old.owed;
  const back = F.revive(JSON.parse(JSON.stringify(old)));
  assert.strictEqual(back.warp, 0); assert.strictEqual(back.owed, 0);
});

/* ---------- the long game ---------- */
test('refuse is next to worthless to buyers and labs alike', () => {
  for (const k of F.WASTE_ITEMS) {
    assert(F.ITEMS[k].v <= 0.03 * F.ITEMS.copper_ingot.v, `${k} sells for ${F.ITEMS[k].v}`);
    assert(F.ITEMS[k].rp <= 0.1 * F.ITEMS.iron_ore.rp, `${k} teaches ${F.ITEMS[k].rp}`);
  }
  const s = rich(); put(s, 1, 1, 'crusher', E); put(s, 1, 2, 'recycler', E);
  for (const [t, out] of [['crusher', 'sand'], ['recycler', 'iron_ingot']]) assert(F.ITEMS[out].v > 10 * F.ITEMS[F.MACHINES[t].in[0]].v, t + ' makes it worth something');
});
test('a big machine waits for every input edge to be fed; Retooling III and IV close the ones you do not want', () => {
  const s = rich(); put(s, 2, 2, 'motorshop', E); put(s, 1, 2, 'belt', E); // 5 input edges, one with a belt
  const c = cell(s, 2, 2), sim = F.createSim(s), room = () => s.rooms[0];
  c.inv = { motor: [60], beam: [60, 60], gear: [60, 60, 60] };
  assert.strictEqual(F.unfedEdges(room(), 0, at(2, 2)), 4);
  sim.run(10); assert(!s.made.engine, 'stocked but four edges bare');
  for (const [x, side] of [[2, N_], [2, S], [3, N_], [3, S]]) assert(F.setIn(s, 0, at(2, 2), at(x, 2), side).ok); // Retooling IV: only the west edge, which has the belt
  assert.strictEqual(F.unfedEdges(room(), 0, at(2, 2)), 0);
  sim.run(10); assert.strictEqual(s.made.engine, 1);
  const t = rich(); put(t, 2, 2, 'motorshop', E); wire(t, 2, 2); // a wall edge can't be fed, so it doesn't count
  t.rooms[0][at(2, 1)] = { t: 'pillar' };
  assert.strictEqual(F.unfedEdges(t.rooms[0], 0, at(2, 2)), 0, 'every edge with room for a belt has one');
});
test('a rocket yard takes its four inputs along any edge and launches a rocket', () => {
  const s = rich(); put(s, 2, 2, 'rocketyard', E); // 3 x 3, from (2,2) to (4,4)
  wire(s, 2, 2);
  assert(subOf(s, 4, 4, 2, 2) && subOf(s, 3, 2, 2, 2));
  const c = cell(s, 2, 2);
  for (const [k, n] of [['frame', 4], ['thruster', 3], ['avionics', 1]]) c.inv[k] = new Array(n).fill(95);
  assert(F.canTake(c, -1, 'satellite', 95), 'a satellite goes in');
  assert(!F.canTake(c, -1, 'satellite', 80), 'but only a Pristine one');
  c.inv.satellite = [95];
  const sim = F.createSim(s); sim.run(40);
  assert.strictEqual(s.made.rocket, 1); assert.deepStrictEqual(c.out, [95]);
});
test('a fuel blender takes coal, lithium and flux from its back and both sides', () => {
  const s = rich(); put(s, 2, 2, 'fuelplant', E);
  const c = cell(s, 2, 2);
  assert.deepStrictEqual([0, 1, 2, 3].map(d => F.takesFrom(c, d)), [true, false, true, true]);
  c.inv = { coal: [50, 50], lithium: [50], flux: [50] };
  F.createSim(s).run(10);
  assert.deepStrictEqual(c.out, [50]); assert.strictEqual(s.made.fuel, 1);
});
test('a titanium furnace takes two ore and a coal, and leaves slag', () => {
  const s = rich(); put(s, 2, 2, 'tifurnace', E);
  const c = cell(s, 2, 2); c.inv = { titanium_ore: [60, 60, 60, 60], coal: [60, 60] };
  F.createSim(s).run(12);
  assert.strictEqual(s.made.titanium, 2); assert.strictEqual(s.made.slag, 1);
});
test('completion counts everything there is to get', () => {
  const s = F.newState(), c = F.completion(s);
  assert(c.share > 0 && c.share < 0.1, 'a new factory has a little: ' + c.share);
  const names = c.parts.map(p => p[0]);
  for (const n of ['Research', 'Achievements', 'Goods found', 'Rooms', 'Upgrades', 'Tuning']) assert(names.includes(n), n);
  for (const t of F.RESEARCH) s.research[t.id] = true;
  for (const m of F.MILESTONES) s.mile[m.id] = 1;
  for (const u of F.REPEAT) s.rep[u.id] = u.max;
  for (const k in F.MACHINES) s.tune[k] = F.tuneMax(s);
  for (const k in F.ITEMS) s.made[k] = 1;
  while (s.rooms.length < F.BUYABLE) { s.money = 1e15; assert(F.buyRoom(s).ok); }
  s.rooms.forEach((cells, r) => cells.forEach((x, i) => { if (x && x.t === 'partition') { s.money = 1e15; F.blast(s, r, i); } }));
  Object.assign(s.away, { cap: 4, eff: 4 }); s.seats = F.SEATS.max;
  near(F.completion(s).share, 1, 1e-9);
});
test('buildings from the last release refund what they cost then, new ones today\'s price', () => {
  const s = rich(); s.money = 1e6; put(s, 1, 1, 'winder', E); dig(s, 0, 3, E, 'coal'); dig(s, 1, 3, E, 'coal'); cell(s, 1, 3).g = 2;
  const raw = JSON.parse(JSON.stringify(s)); raw.v = 4;
  const back = F.revive(raw);
  assert.strictEqual(F.refundOf(back, back.rooms[0][at(1, 1)]), 800, 'the motor winder cost $800 then');
  assert.strictEqual(F.refundOf(back, back.rooms[0][at(1, 3)]), Math.round(60 * 1.15) + 60 * (6 + 20), 'a coal purchaser and its two upgrades, at the old prices');
  put(back, 3, 3, 'winder', E); assert.strictEqual(F.refundOf(back, back.rooms[0][at(3, 3)]), F.BUILD.winder.cost);
  const m = back.money; assert(F.remove(back, 0, at(1, 1)).ok); assert.strictEqual(back.money - m, 800);
  assert.strictEqual(F.revive(JSON.parse(JSON.stringify(back))).rooms[0][at(3, 3)].paid, undefined, 'a save of this version keeps today\'s prices');
});
test('a new run starts the tutorial; saves keep their place in it, and older factories skip it', () => {
  const s = F.newState();
  assert.strictEqual(s.tut, 0);
  s.tut = 2; assert.strictEqual(F.revive(JSON.parse(JSON.stringify(s))).tut, 2);
  const old = JSON.parse(JSON.stringify(F.newState())); delete old.tut; old.v = 4;
  assert(F.revive(old).tut >= 5, 'a factory from before the tutorial knows the ropes');
  const bad = JSON.parse(JSON.stringify(F.newState())); bad.tut = 'x';
  assert(F.revive(bad).tut >= 5);
});
test('skipping ahead pays and counts about what running the floor would', () => {
  const build = () => { const s = rich(); dig(s, 0, 0, E); put(s, 1, 0, 'smelter', E); put(s, 2, 0, 'seller', 0); dig(s, 0, 2, E, 'copper_ore'); put(s, 1, 2, 'lab', 0); s.money = 0; return s; };
  const ran = build(), sim = F.createSim(ran); sim.run(150); // warmed up, as the measurement is
  const m0 = ran.money, rp0 = ran.rp, made0 = ran.made.iron_ingot, sold0 = ran.sales.iron_ingot, study0 = ran.study.copper_ore;
  sim.run(600);
  const skip = build(); F.createSim(skip).run(150);
  const a = { money: skip.money, rp: skip.rp, made: skip.made.iron_ingot, sold: skip.sales.iron_ingot, study: skip.study.copper_ore };
  const r = F.fastForward(skip, 600);
  near(r.money, ran.money - m0, 0.05 * (ran.money - m0), 'money');
  near(skip.rp - a.rp, ran.rp - rp0, 0.05 * (ran.rp - rp0), 'research');
  near(skip.made.iron_ingot - a.made, ran.made.iron_ingot - made0, 10, 'ingots made');
  near(skip.sales.iron_ingot - a.sold, ran.sales.iron_ingot - sold0, 10, 'ingots sold');
  near(skip.study.copper_ore - a.study, ran.study.copper_ore - study0, 15, 'ore studied');
  assert(F.revive(JSON.parse(JSON.stringify(skip))), 'still a sound save');
});

/* ---------- hiring, totals and history ---------- */
const staffer = (s, id) => s.staff.push({ id, name: 'S' + id, title: 'Smelter', rar: 0, perks: [{ k: 'speed', t: 'smelt', m: 0.1 }], look: 1, paid: 100 });
test('each recruit makes the next wait: a minute times the staff to the power 1.5', () => {
  const s = rich(); s.money = 1e12;
  assert.strictEqual(F.hireWait(s), 60);
  assert(F.recruit(s).ok); assert.strictEqual(s.wait, 60); F.hire(s, 0);
  assert(!F.recruit(s).ok, 'not before the wait is up');
  const sim = F.createSim(s); sim.run(59); assert(!F.recruit(s).ok); sim.run(1.1); assert(F.recruit(s).ok, 'it counts down in game time');
  assert.strictEqual(s.wait, 60, 'one on staff: still a minute'); F.hire(s, 0);
  F.place(s, 0, at(6, 8), { t: 'staff', sid: s.staff[0].id }); // on the floor counts as much as the bench
  near(F.hireWait(s), 60 * Math.pow(2, 1.5), 1e-9);
  for (let k = 0; k < 2; k++) staffer(s, 100 + k);
  assert.strictEqual(F.hireWait(s), 480, 'four on staff: eight minutes');
  for (let k = 0; k < 96; k++) staffer(s, 200 + k);
  assert.strictEqual(F.hireWait(s), 60000, 'a hundred: about seventeen hours');
  s.staff = s.staff.slice(0, 6); s.wait = 0; s.seats = 3; assert(F.recruit(s).ok); const due = s.wait;
  F.dismiss(s, 100); assert.strictEqual(s.wait, due, 'letting someone go doesn\'t shorten it');
  s.owed = 300; F.collectOwed(s, true); near(s.wait, due - 300, 1e-6, 'time away counts');
  assert.strictEqual(F.revive(JSON.parse(JSON.stringify(s))).wait, s.wait);
});
test('applicant rarity shifts right as the factory earns more', () => {
  const at$ = earned => F.oddsOf({ earned }).map(x => +(x * 100).toFixed(4));
  for (const e of [0, 500, 2000]) assert.deepStrictEqual(at$(e), [90, 9, 1, 0, 0]);
  assert.deepStrictEqual(at$(2e6), [62, 31, 6, 0.9, 0.1]);
  assert.deepStrictEqual(at$(1e10), [20, 35, 32, 11, 2]);
  assert.deepStrictEqual(at$(1e12), [0, 5, 30, 55, 10]);
  let last = 0;
  for (const e of [2000, 1e5, 1e7, 1e9, 1e11, 1e12, 1e15]) {
    const odds = F.oddsOf({ earned: e });
    near(odds.reduce((a, b) => a + b, 0), 1, 1e-9);
    assert(odds[4] >= last); last = odds[4];
  }
  const s = rich(), rng = seeded(80), counts = new Array(5).fill(0);
  s.earned = 0; s.money = 1e80; delete s.research.talentnetwork;
  for (let k = 0; k < 500; k++) {
    s.wait = 0; assert(F.recruit(s, rng).ok);
    for (const a of s.applicants) counts[a.rar]++;
    F.decline(s);
  }
  assert(counts[2] > 0 && counts[2] < 30 && counts[3] === 0 && counts[4] === 0);
});
test('buying every paid seat opens Talent network and shifts five points of applicants one tier up', () => {
  const s = F.newState();
  s.earned = 1e12;
  s.rp = 1e7; s.money = 1e12;
  assert(!F.buyResearch(s, 'talentnetwork').ok);
  s.seats = F.SEATS.max - 1;
  assert(!F.buyResearch(s, 'talentnetwork').ok);
  assert(F.buySeat(s).ok);
  const base = F.oddsOf(s);
  assert(F.buyResearch(s, 'talentnetwork').ok);
  const improved = F.oddsOf(s);
  near(improved.reduce((a, b) => a + b, 0), 1, 1e-9);
  near(improved[4], 0.1 + 0.05 * 0.55 / 0.9, 1e-9);
  near(improved.reduce((a, b, i) => a + b * i, 0) - base.reduce((a, b, i) => a + b * i, 0), 0.05, 1e-9);
  const larger = F.newState(); larger.research.personnel = true; larger.rp = 1e7;
  assert(F.buyResearch(larger, 'talentnetwork').ok, 'players who already researched higher capacity also qualify');
});
test('the ledger counts what was spent, by kind, and refunds come off', () => {
  const s = rich(); s.money = 1e9; s.spent = {};
  put(s, 0, 0, 'smelter', E); put(s, 1, 0, 'press', E);
  assert.strictEqual(s.spent.build, F.BUILD.smelter.cost + F.BUILD.press.cost);
  F.remove(s, 0, at(1, 0)); assert.strictEqual(s.spent.build, F.BUILD.smelter.cost, 'the refund comes off');
  s.runs.smelter = 100; F.tuneMachine(s, 0, at(0, 0)); assert(s.spent.tuning > 0);
  F.buyRoom(s); assert.strictEqual(s.spent.rooms, F.ROOMS[1].cost);
  dig(s, 3, 3, E); F.upgradeBuyer(s, 0, at(3, 3)); assert(s.spent.contracts > 0);
  s.mile.elbow = 1; F.buyAway(s, 'cap'); assert(s.spent.night > 0);
  s.wait = 0; F.recruit(s); assert(s.spent.staff > 0);
  staffer(s, 7); F.place(s, 0, at(6, 8), { t: 'staff', sid: 7 }); s.staff[s.staff.length - 1].paid = 2400 * 10;
  const sim = F.createSim(s); sim.run(10); near(s.spent.wages || 0, sim.wages, 1e-6, 'wages as they are paid (out of sales: none here)');
  const t = F.newState(); t.rp = 1e9; t.study.iron_ingot = 10;
  assert(F.buyResearch(t, 'shaping').ok); assert.strictEqual(t.rpSpent, F.RESEARCH[0].cost);
});
test('away pay counts its sales as earned and its wages as spent', () => {
  const s = F.newState(), p = { money: 8, wages: 2, rp: 1 };
  s.money = 0; s.earned = 0;
  const net = F.credit(s, 100, p);
  assert.strictEqual(net, 800); assert.strictEqual(s.earned, 1000); assert.strictEqual(s.spent.wages, 200); assert.strictEqual(s.rpEarned, 100);
  const t = F.newState(); t.money = 50; F.credit(t, 100, { money: -5, wages: 10, rp: 0 });
  assert.strictEqual(t.money, 0, 'wages never take money below nothing'); assert.strictEqual(t.spent.wages, 550);
});
test('the income history keeps at most 120 points, averaging as it thins out', () => {
  const s = F.newState(); s.earned = 0;
  let now = 1e6;
  for (let k = 0; k < 2000; k++) { s.earned += 10 * 60; now += 60; F.record(s, now); } // $10 a second, recorded each minute
  const h = s.hist.pts;
  assert(h.length <= F.HIST.max && h.length > F.HIST.max / 2, 'points: ' + h.length);
  for (let k = 1; k < h.length; k++) near((h[k][1] - h[k - 1][1]) / (h[k][0] - h[k - 1][0]), 10, 1e-9, 'the rate survives thinning');
  near(h[h.length - 1][0] - h[0][0], 2000 * 60 - 300, s.hist.every, 'it still covers the whole time');
  const u = F.newState(); F.record(u, 1000); u.earned = 3600; F.fastForward(u, 3600, { money: 1, wages: 0, rp: 0, tallies: { made: {}, sales: {}, study: {}, runs: {} }, best: 0 });
  assert(F.record(u, 1000 + 1), 'skipping ahead moves the history on');
  assert.strictEqual(u.hist.pts[1][0], 1000 + 3600 + 1);
  const back = F.revive(JSON.parse(JSON.stringify(s))); assert.deepStrictEqual(back.hist, s.hist);
  const old = JSON.parse(JSON.stringify(F.newState())); for (const k of ['hist', 'spent', 'rpEarned', 'wait']) delete old[k]; old.rp = 42;
  const o = F.revive(old); assert.deepStrictEqual(o.hist.pts, []); assert.deepStrictEqual(o.spent, {}); assert.strictEqual(o.rpEarned, 42); assert.strictEqual(o.wait, 0);
});
test('power and smog shares are averaged over each stretch of the history, and missing where off or from before', () => {
  const s = F.newState(); s.prestige = 3; s.pressures = ['pollution', 'power']; s.rooms[0] = F.emptyRoom(0); // nothing running
  const sim = F.createSim(s); F.record(s, 0);
  assert.deepStrictEqual(s.hist.pts[0].slice(3, 5), [null, null], 'nothing measured yet');
  s.pw.use = 1e4; s.smog = 1e4; sim.run(300); // a brownout and a smog cloud that clear long before the point is taken
  assert(F.record(s, 300)); const pt = s.hist.pts[1];
  assert(s.pw.use < 1 && s.smog < 1, 'both have settled by the time the point is taken');
  assert(pt[3] > 0.1 && pt[4] > 0.1, 'yet the stretch shows them: ' + pt.slice(3));
  assert.deepStrictEqual(s.hist.sum, [0, 0, 0], 'the sums start again');
  F.credit(s, 100, { money: 0, wages: 0, rp: 0, shares: [2, 0.5] }); F.record(s, 600); // time away counts at the measured shares
  near(s.hist.pts[2][3], 2, 1e-9); near(s.hist.pts[2][4], 0.5, 1e-9);
  const b = F.newState(); F.createSim(b).run(400); F.record(b, 0); F.record(b, 400);
  assert.deepStrictEqual(b.hist.pts[1].slice(3, 5), [null, null], 'off without power or pollution');
  // Thinning joins a dropped stretch's shares into the next one's, by length.
  const t = F.newState(); t.prestige = 3; t.pressures = ['power'];
  for (let k = 0; k <= F.HIST.max; k++) { t.hist.sum = [300, k % 2 ? 300 : 0, 0]; F.record(t, k * 300); }
  assert.strictEqual(t.hist.every, 600); for (const p of t.hist.pts.slice(1)) near(p[3], 0.5, 1e-9, 'half the time at 100%');
  // Points from before the shares load, and so do points with them.
  const old = JSON.parse(JSON.stringify(s)); old.hist.pts.unshift([-300, 0, 0]); delete old.hist.sum;
  const o = F.revive(old); assert.strictEqual(o.hist.pts.length, 4); assert.deepStrictEqual(o.hist.sum, [0, 0, 0]);
  old.hist.pts[1][3] = 'x'; assert.deepStrictEqual(F.revive(old).hist.pts, [], 'a broken point is not kept');
});
test('buildings placed are counted by kind (no belts, staff, big buildings\' extra tiles or a lift\'s far end) and kept in each history point', () => {
  const s = F.newState(); s.rooms[0] = F.emptyRoom(0); const cells = s.rooms[0];
  cells[0] = { t: 'buyer', d: 0, ore: 'iron_ore' }; cells[1] = { t: 'belt', d: 0 }; cells[2] = { t: 'seller', d: 0 }; cells[3] = { t: 'seller', d: 0 }; cells[4] = { t: 'sub', at: 3 };
  assert.deepStrictEqual(F.placed(s), { buyer: 1, seller: 2 });
  s.rooms[0][0].u = 0.5; s.rooms[0][0].w = 1; F.record(s, 0); assert.strictEqual(s.hist.pts[0][5], 3); near(s.hist.pts[0][6], 0.5, 1e-9, 'the buyer is half busy');
  const old = JSON.parse(JSON.stringify(F.newState())); old.hist.pts = [[0, 0, 0, null, null, 3, 0.4], [300, 0, 0, null, null, 3], [600, 0, 0, null, null]];
  assert.strictEqual(F.revive(old).hist.pts.length, 3, 'points from before the load, and from before the count, load');
});
/* ---------- prestige ---------- */
const SMOGGY = F.LEVELS.findIndex(L => L.mech === 'pollution') + 1; // the first level with pollution
const hangar = s => { while (s.rooms.length < F.PRESTIGE.gate) { s.money = 1e15; assert(F.buyRoom(s).ok); } };
test('every graph is the run\'s own: a fresh start begins a new history, and the run left behind keeps its goods', () => {
  const s = F.newState(); s.born = 1e9; hangar(s);
  s.skew = 3 * 86400; // the dev build skipped ahead
  for (let k = 0; k < 200; k++) { s.earned += 5; F.record(s, 1e6 + k * 300); }
  s.sales = { iron_ingot: 7, gear: 3 }; s.study = { gear: 2 };
  const n = F.prestige(s, [], 2e12).state;
  assert.deepStrictEqual(n.hist, { every: F.HIST.every, pts: [], sum: [0, 0, 0] });
  assert.strictEqual(n.skew, 0); assert.strictEqual(n.born, 2e12);
  F.record(n, 2e9); assert.deepStrictEqual(n.hist.pts[0].slice(0, 3), [2e9, 0, 0], 'the first point is the new run\'s');
  const run = n.legacy.runs[0]; assert.strictEqual(run.sold, 10); assert.strictEqual(run.studied, 2);
  // Runs from before goods were counted load without counts; broken counts are dropped.
  const old = JSON.parse(JSON.stringify(n)); delete old.legacy.runs[0].sold; old.legacy.runs[0].studied = -1;
  const r = F.revive(old).legacy.runs[0]; assert(!('sold' in r) && !('studied' in r) && r.earned === 1000);
  old.legacy.goodsFrom = 'v2.35'; const g = F.revive(old); assert.strictEqual(g.legacy.goodsFrom, 'v2.35');
  hangar(g); assert.strictEqual(F.prestige(g, [], 0, true).state.legacy.goodsFrom, 'v2.35', 'and it carries on');
});
test('prestige opens with the Hangar and starts over one level up with a chosen pressure, keeping names, a record, every staffer and the seats', () => {
  const s = rich(); s.pressures = null; s.earned = 5e9; s.research.shaping = true; s.made.plate = 10; s.mile.black = 1; s.seats = 2;
  for (let k = 0; k < 3; k++) s.staff.push(F.makeStaff(s, 4, Math.random));
  s.staff.forEach(a => { a.paid = 1e6; });
  assert(!F.canPrestige(s) && !F.canStartOver(s)); assert(!F.prestige(s, []).ok, 'not before the Hangar at prestige 0');
  hangar(s);
  const info = F.prestigeInfo(s);
  assert(info.ready && info.counts && info.next === 1 && info.cap === 1 && info.staff === 3);
  assert.deepStrictEqual(info.pick, ['purity'], 'purity is offered first, the route the game was tuned for');
  assert(info.goods > 0 && info.ideas > 0 && info.goals > 0, 'a few things are still to find');
  assert(!F.prestige(s, ['purity', 'rust']).ok, 'only one pressure at prestige 1');
  assert(!F.prestige(s, ['lava']).ok, 'no unknown pressures');
  const res = F.prestige(s, ['power'], 1234);
  assert(res.ok);
  const n = res.state;
  assert.strictEqual(n.prestige, 1); assert.deepStrictEqual(n.pressures, ['power']); assert.strictEqual(n.rooms.length, 1);
  assert(F.mech(n, 'power') && !F.pure(n), 'power without purity');
  assert.strictEqual(n.money, F.newState().money + 10000); assert.strictEqual(n.rp, 2000, 'with seed money and RP');
  assert.strictEqual(n.earned, 0); assert.strictEqual(n.rpEarned, 0, 'which count as neither earned nor studied');
  assert.deepStrictEqual(n.research, {}); assert.deepStrictEqual(n.mile, {});
  assert.deepStrictEqual(n.staff.map(a => a.name), s.staff.map(a => a.name), 'everyone comes along'); assert.strictEqual(n.seats, 2, 'and the seats bought');
  assert(n.staff.every(a => a.paid === F.recruitCost(n)), 'kept staff start on a beginner\'s wage');
  assert(n.staff.every(a => !F.staffPos(n, a.id)), 'on the bench');
  assert(F.known(n, 'plate') && !F.seen(n, 'plate'), 'the name is known, the good is not yet found this run');
  assert(F.knownIdea(n, 'shaping') && n.legacy.miles.includes('black'));
  assert.strictEqual(n.legacy.runs.length, 1); assert.strictEqual(n.legacy.runs[0].earned, 5e9);
  assert(n.legacy.runs[0].counted); assert.deepStrictEqual(n.legacy.runs[0].pressures, []);
});
test('from prestige 1 a run can be given up at any time; only the Hangar with a full set of pressures moves up', () => {
  const s = F.newState(); s.prestige = 2; s.pressures = ['power']; s.staff.push(F.makeStaff(s, 4, seeded(5)));
  assert(F.canStartOver(s) && !F.counts(s), 'giving up is open without the Hangar');
  let info = F.prestigeInfo(s);
  assert(!info.counts && info.next === 2 && info.cap === 2); assert.deepStrictEqual(info.pick, ['power'], 'no extra pick when staying');
  hangar(s); assert(!F.counts(s), 'one of two on does not count, even with the Hangar');
  const g = F.prestige(s, ['rust'], 5).state;
  assert.strictEqual(g.prestige, 2, 'giving up keeps the level'); assert.deepStrictEqual(g.pressures, ['rust']);
  assert.deepStrictEqual(g.seed, F.seedOf(2), 'and brings the level\'s seed again'); near(F.clock(g), F.speedOf(2), 1e-9, 'and its speed');
  assert(!g.legacy.runs[0].counted && g.legacy.runs[0].level === 2); assert.deepStrictEqual(g.legacy.runs[0].pressures, ['power']);
  assert.strictEqual(g.staff.length, 1);
  assert(!F.prestige(g, ['rust', 'power', 'wear']).ok, 'no more than two at prestige 2');
  const h = F.prestige(g, ['power', 'rust']).state; h.rooms = s.rooms; // the Hangar, with both on
  info = F.prestigeInfo(h); assert(info.counts && info.next === 3 && info.cap === 3);
  assert.deepStrictEqual(info.pick, ['purity', 'power', 'rust'], 'moving up adds the first pressure not yet on');
  const up = F.prestige(h, ['wear', 'rust'], 9).state;
  assert.strictEqual(up.prestige, 3); assert.deepStrictEqual(up.pressures, ['wear', 'rust']); assert(up.legacy.runs[2].counted);
  // From the last pressure's level on, all of them are needed.
  const top = F.newState(); top.prestige = 7; top.pressures = F.LEVELS.map(L => L.mech).slice(1); top.rooms = s.rooms;
  assert.strictEqual(F.full(7), F.LEVELS.length); assert(!F.counts(top)); top.pressures.push('purity'); assert(F.counts(top));
});
test('a sandbox clears and refunds every building, opens any pressures, earns no milestones and never counts', () => {
  assert(!F.sandbox(F.newState(), ['purity']).ok, 'not before starting over is open');
  const s = F.newState(); s.prestige = 2; s.pressures = ['pollution', 'rust']; hangar(s); s.smog = 3;
  s.staff.push(F.makeStaff(s, 4, seeded(5)));
  assert(F.counts(s) && F.place(s, 0, at(5, 5), { t: 'seller', d: E }).ok);
  const money = s.money, paid = s.rooms.reduce((t, cells) => t + cells.reduce((n, c) => n + (c && !F.isFixed(c) && c.t !== 'sub' && c.t !== 'exit' && !c.free ? F.refundOf(s, c) : 0), 0), 0);
  const res = F.sandbox(s, ['purity', 'power', 'wear', 'rust', 'pollution']);
  assert(res.ok); assert.strictEqual(res.refund, paid); assert.strictEqual(s.money, money + paid);
  assert.deepStrictEqual(s.pressures, ['purity', 'pollution', 'power', 'wear', 'rust'], 'more than the level allows');
  assert(s.sandbox && !F.counts(s), 'a sandbox never counts'); assert.strictEqual(s.smog, 0);
  assert(s.rooms.every(cells => cells.every(c => !c || F.isFixed(c) || c.paid === 0)), 'only free pieces (demo lines, coal) are left');
  assert.strictEqual(s.rooms.length, 5, 'rooms stay'); assert.strictEqual(s.staff.length, 1, 'staff stay');
  s.earned = 1e12; assert(!F.discover(s).some(n => n.k === 'mile'), 'no milestones in a sandbox');
  assert(F.revive(JSON.parse(JSON.stringify(s))).sandbox, 'kept in the save');
  // Starting over from a sandbox stays at the level and remembers the buildings unlocked, for Build to show greyed.
  s.research.shaping = true;
  const n = F.prestige(s, ['pollution', 'rust'], 1).state;
  assert(!n.legacy.runs[0].counted && n.prestige === 2 && !n.sandbox);
  assert(n.legacy.builds.includes('press') && !F.unlocked(n, 'press'));
  assert.deepStrictEqual(F.revive(JSON.parse(JSON.stringify(n))).legacy.builds, n.legacy.builds);
  hangar(n); assert(F.discover(n).some(x => x.k === 'menu'), 'the Hangar announces Prestige and Sandbox');
});
test('a save from before pressures keeps exactly the mechanics it had', () => {
  const from = (prestige, always) => { const o = JSON.parse(JSON.stringify(F.newState())); delete o.pressures; o.prestige = prestige; if (always) o.always = always; if (prestige === undefined) delete o.prestige; return F.revive(o); };
  assert.deepStrictEqual(from(0).pressures, []); assert.deepStrictEqual(from(3).pressures, ['purity', 'pollution', 'power']);
  assert.deepStrictEqual(from(9).pressures, F.LEVELS.map(L => L.mech));
  assert.deepStrictEqual(from(undefined).pressures, ['purity'], 'from before purity moved: it keeps purity');
  assert.deepStrictEqual(from(0, ['purity']).pressures, ['purity']);
  const r = from(2); assert(!('always' in r));
  const back = F.revive(JSON.parse(JSON.stringify(Object.assign(F.newState(), { prestige: 4, pressures: ['rust'] }))));
  assert.deepStrictEqual(back.pressures, ['rust'], 'a chosen set survives a save');
  const old = F.newState(); old.prestige = 3; old.legacy.runs = [{ level: 2, earned: 1, rp: 1, born: 0, end: 1, share: 0 }];
  assert.deepStrictEqual(F.revive(JSON.parse(JSON.stringify(old))).legacy.runs[0].pressures, ['purity', 'pollution'], 'old runs had their level\'s');
});
test('without purity (prestige 0) every purity system is gone, and it all comes back at prestige 1', () => {
  const s = F.newState(); s.money = 1e9;
  for (const t of F.RESEARCH) if (!t.bonus) s.research[t.id] = true; // even Assaying marked done counts for nothing here
  for (const m of F.MILESTONES) if (!m.gives.bonus && m.gives.set === undefined) s.mile[m.id] = 1;
  assert(!F.pure(s));
  // Goods: bought at par, worth their value times their stage's markup; no minimums, no contracts.
  const sim = F.createSim(s); sim.run(20);
  const sold = []; for (const c of s.rooms[0]) if (c && c.q) sold.push(...c.q.map(g => g.pu));
  assert(sold.length && sold.every(pu => pu === F.PAR), 'everything at par');
  near(F.saleValue(s, 'iron_ingot', 99, null), F.ITEMS.iron_ingot.v, 1e-9, 'an ingot sells for its value, whatever its purity');
  near(F.saleValue(s, 'robot', 10, null), F.ITEMS.robot.v * F.ITEMS.robot.std, 1e-6, 'a late good carries its markup');
  assert(F.ITEMS.iron_ore.std === 1 && F.ITEMS.rocket.std > 2.5 && F.ITEMS.chip.std > F.ITEMS.gear.std);
  assert(!F.upgradeBuyer(s, 0, at(1, 1)).ok, 'no contracts');
  assert.strictEqual(F.minPu(s, 'rocketyard'), 0);
  put(s, 3, 4, 'satbay', E); assert(F.canTake(cell(s, 3, 4), -1, 'computer', 1, s), 'any purity goes in');
  // Research and buildings: no Assaying, Better suppliers or washer; sorters come with Smart routing and sort by good.
  for (const id of ['assaying']) assert.strictEqual(F.ideaState(s, F.RESEARCH.find(t => t.id === id)), 'hidden');
  assert.deepStrictEqual(F.reqs(s, F.RESEARCH.find(t => t.id === 'routing')), ['logistics', 'copper'], 'a missing prerequisite is replaced by its own');
  assert(!F.unlocked(s, 'washer') && F.unlocked(s, 'sorter') && !F.upOpen(s, 'assay'));
  assert(F.REPEAT.every(u => u.id !== 'assay' || !F.live(s, u)) && F.upMax(s) === F.upMax() - F.REPEAT.find(u => u.id === 'assay').max);
  put(s, 5, 7, 'sorter', E); assert.strictEqual(cell(s, 5, 7).mode, 'item'); assert.strictEqual(cell(s, 5, 7).item, F.WASTE);
  assert(!F.setSort(s, 0, at(5, 7), 'purity').ok && !F.setMin(s, 0, at(5, 7), 55).ok);
  assert(F.goals(s).every(m => m.mech !== 'purity') && F.kindsOf(s).length === Object.keys(F.MACHINES).length - 1);
  // Staff: no Assayers.
  for (let k = 0; k < 300; k++) assert(F.makeStaff(s, 4, Math.random).perks.every(p => p.k !== 'purity'));
  // Overdrive costs no purity.
  s.research.modes = true; put(s, 6, 0, 'crucible', S); assert(F.setOp(s, 0, at(6, 0), 'over').ok);
  const c = cell(s, 6, 0); c.inv = { copper_ore: [35, 35] }; F.createSim(s).step(); assert.strictEqual(c.cur, F.PAR);
  // Prestige 1 brings it all back.
  const t = F.newState(); t.prestige = F.LEVELS.findIndex(L => L.mech === 'purity') + 1; t.pressures = null;
  assert(F.pure(t) && F.minPu(t, 'rocketyard') === 85 && F.live(t, F.RESEARCH.find(x => x.id === 'assaying')) && F.goals(t).some(m => m.id === 'pristine'));
  near(F.saleValue(t, 'iron_ingot', 100, null), F.ITEMS.iron_ingot.v * F.worth(100), 1e-9);
  // A factory saved before purity moved keeps it.
  const old = JSON.parse(JSON.stringify(F.newState())); delete old.prestige; delete old.always;
  assert(F.pure(F.revive(old))); assert(!F.pure(F.revive(JSON.parse(JSON.stringify(F.newState())))), 'a new one doesn\'t');
});
test('each prestige level runs the whole floor 20% of a first run faster, up to 3x, so ratios hold and away pay follows', () => {
  const a = F.newState(), b = F.newState(); b.prestige = 1; b.pressures = null;
  near(F.craftRate(b, 'smelter', null) / F.craftRate(a, 'smelter', null), 1.2, 1e-9);
  near(F.buyRate(b, null) / F.buyRate(a, null), 1.2, 1e-9);
  near(F.beltSpeed(b) / F.beltSpeed(a), 1.2, 1e-9);
  b.prestige = 5; b.pressures = null; near(F.clock(b), 2, 1e-9); b.prestige = 10; b.pressures = null; near(F.clock(b), 3, 1e-9);
  b.prestige = 50; b.pressures = null; near(F.clock(b), 3, 1e-9, 'no faster past prestige 10'); b.prestige = 1; b.pressures = null;
  const pa = F.project(a), pb = F.project(b);
  near(pb.money / pa.money, 1.2, 0.05, 'the starter line earns about 20% more');
  assert.strictEqual(pb.levy, 0, 'one small line is well within what the air clears');
  near(F.awayGain(b, 3600, pb).money / F.awayGain(a, 3600, pa).money, 1.2, 0.05, 'and so does time away');
});
test('at the speed cap the fastest belt still moves less than a tile a step, and the whole clock stops at 15x', () => {
  const s = F.newState(); s.prestige = 10; s.pressures = null;
  for (const u of F.REPEAT) s.rep[u.id] = u.max; // every belt upgrade and full Overclock
  const perStep = F.beltSpeed(s) * F.DT;
  assert(perStep < 1, `a belt crosses ${perStep.toFixed(2)} tiles a step`);
  assert(F.clock(s) * 4 > F.FAST.cap, 'warp at 4x would pass the cap here');
  near(F.clock(s) * F.topSpeed(s, 4), F.FAST.cap, 1e-9, 'so the button is trimmed to it');
  const t = F.newState(); t.prestige = 9; t.pressures = null; assert.strictEqual(F.topSpeed(t, 4), 4, 'below the top the cap doesn\'t bite');
});
test('2x is free until the Foundry: from $250K earned at prestige 0, from the start after, and never for warp', () => {
  const s = F.newState();
  assert(!F.freeFast(s)); assert.strictEqual(F.freeSpeed(s), 1, 'no free 2x yet');
  s.earned = 250000; assert(F.freeFast(s)); assert.strictEqual(F.freeSpeed(s), 2);
  const p = F.newState(); p.prestige = 1; p.pressures = null; assert(F.freeFast(p), 'from minute one after a prestige');
  while (p.rooms.length < 4) { p.money = 1e15; assert(F.buyRoom(p).ok); }
  p.warp = 1e5; assert(!F.freeFast(p), 'the Foundry ends it'); assert.strictEqual(F.freeSpeed(p), 1, 'and banked warp does not bring it back');
});
test('seed money and RP double each level to prestige 5, then stay, and survive a save', () => {
  assert.deepStrictEqual(F.seedOf(0), { money: 0, rp: 0 });
  assert.deepStrictEqual([1, 2, 3, 4, 5, 6, 20].map(n => F.seedOf(n).money), [1e4, 2e4, 4e4, 8e4, 16e4, 16e4, 16e4]);
  assert.deepStrictEqual([1, 5, 9].map(n => F.seedOf(n).rp), [2000, 32000, 32000]);
  const s = F.newState(); s.prestige = 4; s.pressures = null; s.rooms = F.ROOMS.slice(0, F.PRESTIGE.gate).map((_, k) => F.emptyRoom(k));
  const n = F.prestige(s, []).state;
  assert.deepStrictEqual(n.seed, { money: 16e4, rp: 32000 }); assert.strictEqual(n.money, F.newState().money + 16e4);
  assert.deepStrictEqual(F.revive(JSON.parse(JSON.stringify(n))).seed, n.seed);
  assert.deepStrictEqual(F.revive(JSON.parse(JSON.stringify(F.newState()))).seed, { money: 0, rp: 0 });
});
test('pollution exists only from its prestige level: its research, milestones and scrubbers', () => {
  const s = rich(); s.research.scrubbing = true;
  const ids = F.RESEARCH.filter(t => t.mech).map(t => t.id);
  assert(F.LEVELS.every(L => L.mech && L.n && L.tease && L.d), 'every level has a name, a teaser and an explanation');
  assert(ids.includes('scrubbing') && F.MILESTONES.some(m => m.mech === 'pollution'));
  assert(F.ideas(s).every(t => t.mech !== 'pollution') && F.goals(s).every(m => m.mech !== 'pollution'));
  assert(!F.unlocked(s, 'scrubber')); assert(!F.place(s, 0, at(3, 3), { t: 'scrubber', d: 0 }).ok);
  assert.strictEqual(F.ideaState(s, F.RESEARCH.find(t => t.id === 'catalysts')), 'hidden');
  F.createSim(s).run(30); assert.strictEqual(s.smog, 0, 'prestige 0 has no smog');
  s.prestige = SMOGGY; s.pressures = null;
  const here = x => !x.mech || F.LEVELS.slice(0, SMOGGY).some(L => L.mech === x.mech); // this level's mechanics and those before
  assert(F.unlocked(s, 'scrubber')); assert(F.ideas(s).length === F.RESEARCH.filter(here).length && F.goals(s).length === F.MILESTONES.filter(here).length);
  const parts = Object.fromEntries(F.completion(s).parts.map(([n, , of]) => [n, of]));
  assert.strictEqual(parts.Research, F.ideas(s).length); assert.strictEqual(parts.Achievements, F.goals(s).filter(m => m.gives.set === undefined).length); // prestige 1 and up: every look is open; full sets of plots are a side option
  s.prestige = F.LEVELS.length; s.pressures = null; assert(F.ideas(s).length === F.RESEARCH.length && F.goals(s).length === F.MILESTONES.length, 'the top level has everything');
});
test('the levy is a straight line: each 10% of smog over what the air clears takes 5% of sales, up to 90%', () => {
  near(F.levyOf(50, 100), 0, 1e-12); near(F.levyOf(100, 100), 0, 1e-12); near(F.levyOf(110, 100), 0.05, 1e-12);
  near(F.levyOf(200, 100), 0.5, 1e-12); near(F.levyOf(1e6, 100), 0.9, 1e-12);
  const s = F.newState(); near(F.clearing(s), F.AIR[0] * F.SMOG.air, 1e-9);
  hangar(s); assert(F.clearing(s) > F.AIR.slice(0, 5).reduce((a, b) => a + b, 0) * F.SMOG.air - 1e-9);
  const out = F.newState(); out.rooms = F.ROOMS.slice(0, 6).map((_, r) => F.emptyRoom(r));
  near(F.clearing(out) - F.clearing(Object.assign(F.newState(), { rooms: out.rooms.slice(0, 5) })), F.AIR[5] * F.SMOG.air * F.SMOG.outdoor, 1e-9, 'the Yard is open air');
});
test('smog takes its share of every sale, counted as spending, and never more than sales bring in', () => {
  const s = F.newState(); s.prestige = SMOGGY; s.pressures = null;
  const sim = F.createSim(s); sim.run(60); // the starter line, running
  const before = { money: s.money, earned: s.earned };
  for (let k = 0; k < 400; k++) { s.smog = 2 * F.clearing(s); sim.step(); } // held at twice what the air clears
  const got = s.money - before.money, gross = s.earned - before.earned;
  assert(gross > 0, 'something sold'); near(got / gross, 0.5, 1e-6, 'half the sales go on the levy');
  near(s.spent.levy, gross - got, 1e-9);
  // Measured on a copy, the levy shows in the money rate, so away pay is after the levy too.
  const t = F.newState(); t.prestige = SMOGGY; t.pressures = null; t.rooms[0][at(4, 1)] = null; t.rooms[0][at(3, 1)] = null; // a purchaser selling raw ore
  t.rooms[0][at(4, 1)] = F.newCell('belt', 1); t.rooms[0][at(3, 1)] = F.newCell('belt', 1);
  const p = F.project(t);
  near(p.money + p.levy, p.value.iron_ore, 1e-9);
  const m0 = t.money; F.credit(t, 100, { money: -5, wages: 10, levy: 5, rp: 0 }); assert(t.money >= 0 && t.money <= m0 + 1e-9);
});
test('working buildings make smog a second, whatever their speed; Clean halves it and Overdrive doubles it', () => {
  const smog = (op, tune) => {
    const s = rich(); s.prestige = SMOGGY; s.pressures = null; s.research.modes = true; if (tune) s.tune.crucible = 10;
    put(s, 1, 0, 'crucible', E); // nothing to sell to, so only the crucible makes smog
    if (op) assert(F.setOp(s, 0, at(1, 0), op).ok);
    const c = cell(s, 1, 0); c.inv = { copper_ore: new Array(8).fill(60) };
    const sim = F.createSim(s);
    let made = 0;
    for (let k = 0; k < 10; k++) { sim.step(); made += sim.smog; }
    return { made };
  };
  const std = smog(), fast = smog(null, true), clean = smog('clean'), over = smog('over');
  near(std.made, F.SMOG.run.smelt * F.DT * 10, 1e-9, 'one smog a second while smelting');
  near(fast.made, std.made, 1e-9, 'tuning makes no more smog a second');
  near(clean.made, std.made * 0.5, 1e-9); near(over.made, std.made * 2, 1e-9);
});
test('dumped slag and scrap are dirty, sold goods a little, and crushers take smog out', () => {
  const dump = (it, t) => {
    const s = rich(); s.prestige = SMOGGY; s.pressures = null;
    put(s, 0, 0, 'belt', E); put(s, 1, 0, t, 0); cell(s, 1, 0).ins = [3];
    cell(s, 0, 0).q = [goods(it, 30)];
    const sim = F.createSim(s); sim.step();
    assert.strictEqual(cell(s, 0, 0).q.length, 0, it + ' was taken');
    return sim.smog;
  };
  near(dump('slag', 'seller'), F.SMOG.dump, 1e-9); near(dump('scrap', 'lab'), F.SMOG.dump, 1e-9, 'studying refuse is dumping it too');
  near(dump('iron_ingot', 'seller'), F.SMOG.sale, 1e-9); near(dump('iron_ingot', 'lab'), 0, 1e-9);
  const s = rich(); s.prestige = SMOGGY; s.pressures = null; put(s, 1, 2, 'crusher', E); cell(s, 1, 2).inv = { slag: [30, 30, 30] };
  const sim = F.createSim(s); sim.step();
  near(sim.smog, F.SMOG.green.crusher * F.DT, 1e-9, 'a crusher at work takes smog out');
});
test('a tier-2 scrubber with flux halves the smog of the buildings in its 7×7 square, and burns one flux every 8 seconds', () => {
  const run = flux => {
    const s = rich(); s.prestige = SMOGGY; s.pressures = null; s.research.scrubbing = true;
    put(s, 1, 1, 'smelter', E); put(s, 2, 2, 'scrubber', 0); put(s, 5, 6, 'smelter', E);
    if (flux) Object.assign(cell(s, 2, 2), { fx: 2, burn: 5 }); // already burning
    for (const [x, y] of [[1, 1], [5, 6]]) cell(s, x, y).inv = { iron_ore: new Array(8).fill(40) };
    const sim = F.createSim(s);
    let made = 0;
    for (let k = 0; k < 10; k++) { sim.step(); made += sim.smog; }
    return { made, s, sc: cell(s, 2, 2) };
  };
  const off = run(false), on = run(true);
  near(off.made, 2 * F.SMOG.run.smelt * F.DT * 10, 1e-9, 'two smelters at a smog a second each');
  near(on.made, off.made * 0.75, 1e-9, 'the one in reach makes half');
  assert.strictEqual(on.sc.fx, 2); near(on.sc.burn, 4, 1e-9);
  assert(F.canTake(on.sc, 0, 'flux', 50) && !F.canTake(on.sc, 0, 'slag', 50));
  on.sc.fx = F.SCRUB.hold; assert(!F.canTake(on.sc, 0, 'flux', 50), 'it holds four');
  on.sc.burn = 0; const sim = F.createSim(on.s); sim.run(F.SCRUB.every * 3.5);
  assert.strictEqual(on.sc.fx, 0, 'four flux in 28 s'); assert(F.scrubbing(on.sc)); sim.run(F.SCRUB.every); assert(!F.scrubbing(on.sc), 'out of flux');
});
/* ---------- scrubber tiers (work package 23) ---------- */
// A run with pollution and everything researched, the floor empty; `on` more pressures (charters).
const smoggy = (on = []) => { const s = rich(); s.prestige = SMOGGY; s.pressures = ['pollution', ...on]; s.rooms[0] = F.emptyRoom(0); return s; };
const burn = c => Object.assign(c, { fx: F.BURNERS[c.t].hold, burn: F.BURNERS[c.t].every });
test('scrubbers reach squares of 5×5, 7×7 and 9×9 by tier, and tier 1 is there from the start of a run with pollution', () => {
  const s = smoggy(), mid = at(5, 6, 1);
  assert.deepStrictEqual(F.SCRUB_KINDS.map(t => F.reachCells(1, mid, F.reachOf(s, t)).length), [24, 48, 80]);
  const fresh = F.newState(); fresh.prestige = SMOGGY; fresh.pressures = ['pollution'];
  assert(F.unlocked(fresh, 'scrub1') && !F.unlocked(fresh, 'scrubber') && !F.unlocked(fresh, 'scrub3'), 'only tier 1 without research');
  fresh.pressures = []; assert(!F.unlocked(fresh, 'scrub1'), 'no scrubbers without pollution');
  assert.strictEqual(F.BURNERS.scrub1.fuel, 'coal'); assert.strictEqual(F.BURNERS.scrub3.fuel, 'flux');
  const t = smoggy(); t.research.scrubbing3 = false; assert(!F.unlocked(t, 'scrub3')); t.research.scrubbing3 = true; assert(F.unlocked(t, 'scrub3'));
});
// Smog a smelter next to a burning scrubber of kind t makes over 10 ticks, tuned n.
function scrubbed(t, n = 0) {
  const s = smoggy(); s.tune[t] = n;
  put(s, 1, 1, 'smelter', E); put(s, 1, 2, t, 0); burn(cell(s, 1, 2));
  const sim = F.createSim(s); let made = 0;
  for (let k = 0; k < 10; k++) { cell(s, 1, 1).inv = { iron_ore: new Array(8).fill(40) }; sim.step(); made += sim.smog; }
  return { made, s };
}
test('balance rule: a fully tuned tier scrubs a little more than the next tier untuned, which reaches farther', () => {
  const raw = F.SMOG.run.smelt * F.DT * 10;
  for (const [lo, hi] of [['scrub1', 'scrubber'], ['scrubber', 'scrub3']]) {
    const tuned = raw - scrubbed(lo, F.TUNE.max).made, next = raw - scrubbed(hi, 0).made; // smog taken out
    assert(tuned > next * 1.03 && tuned < next * 1.08, `${lo} fully tuned takes ${tuned}, ${hi} untuned ${next}: marginally more`);
    assert(F.reachOf(smoggy(), hi) > F.reachOf(smoggy(), lo), `${hi} reaches farther`);
    assert(F.SCRUBBERS[lo].cut < F.SCRUBBERS[hi].cut, 'each tier untuned is stronger than the one below');
  }
  near(scrubbed('scrubber').made, raw * 0.5, 1e-9, 'tier 2 untuned halves, as the one scrubber did');
  near(scrubbed('scrub1').made, raw * 0.7, 1e-9, 'tier 1 takes 30%');
  near(scrubbed('scrub3').made, raw * 0.35, 1e-9, 'tier 3 takes 65%');
  assert(scrubbed('scrub1').s.scrubbed.scrub1 > 0, 'what it took out is counted');
});
test('where several scrubbers reach a building, only the strongest counts', () => {
  const s = smoggy(); put(s, 2, 2, 'smelter', E); put(s, 2, 3, 'scrub1', 0); put(s, 3, 3, 'scrubber', 0); put(s, 1, 3, 'scrub3', 0);
  burn(cell(s, 2, 3)); burn(cell(s, 3, 3));
  const sim = F.createSim(s), raw = F.SMOG.run.smelt * F.DT;
  cell(s, 2, 2).inv = { iron_ore: new Array(8).fill(40) }; sim.step(); near(sim.smog, raw * 0.5, 1e-9, 'tier 2 beats tier 1; an unfed tier 3 counts for nothing');
  burn(cell(s, 1, 3)); cell(s, 2, 2).inv = { iron_ore: new Array(8).fill(40) }; sim.step(); near(sim.smog, raw * 0.35, 1e-9, 'tier 3 once it burns');
});
test('Scrubber tuning: found by scrubbing, then each tier tunes like a machine kind, to TUNE.max', () => {
  const s = smoggy(); s.research.scrubtune = false;
  const idea = F.RESEARCH.find(t => t.id === 'scrubtune');
  assert.deepStrictEqual(idea.clue, [['scrub', '*', 5000]]); assert.strictEqual(F.ideaState(s, idea), 'clue');
  s.scrubbed.scrub1 = 5000; assert.strictEqual(F.ideaState(s, idea), 'open');
  assert(!F.buyTune(s, 'scrub1').ok, 'not before the research');
  s.research.scrubtune = true; const before = F.scrubCut(s, 'scrub1'), m0 = s.money;
  assert(F.buyTune(s, 'scrub1').ok); assert(F.scrubCut(s, 'scrub1') > before); near(m0 - s.money, F.BUILD.scrub1.cost * F.TUNE.scrub, 1e-9);
  s.tune.scrub1 = F.TUNE.max; assert(!F.buyTune(s, 'scrub1').ok, 'fully tuned at TUNE.max, fine tuning or not');
  assert.strictEqual(F.maxTune(s), 0, 'scrubber tuning is not machine tuning (Perfectionist)');
  const t = smoggy(['purity']); t.pressures = ['purity']; t.research.scrubtune = true; assert(!F.buyTune(t, 'scrub1').ok, 'nothing to tune without pollution');
});
test('a run with pollution starts with one free coal purchaser, kept until Alloys', () => {
  const s = F.newState(); s.prestige = 6; s.mile.hangar = 1; s.rooms = F.ROOMS.slice(0, F.PRESTIGE.gate).map((_, r) => F.emptyRoom(r));
  const run = p => { const x = F.prestige(s, p, 0, true); assert(x.ok, x.err); return x.state; };
  const coal = t => t.rooms[0].map((c, i) => [c, i]).filter(([c]) => c && c.t === 'buyer' && c.ore === 'coal');
  assert.strictEqual(coal(run(['purity'])).length, 0, 'none without pollution');
  const t = run(['pollution']), [[c, i]] = coal(t), W = F.ROOMS[0].w;
  assert.strictEqual(c.free, 1); assert.strictEqual(F.refundOf(t, c), 0);
  for (const d of [0, 1, 2, 3]) { const x = i % W + F.DX[d], y = (i / W | 0) + F.DY[d], n = t.rooms[0][y * W + x]; assert(!n || F.isFixed(n), 'nothing beside it to feed'); }
  assert(!F.remove(t, 0, i).ok, 'it can’t be sold yet');
  const to = t.rooms[0].findIndex(x => !x); assert(F.move(t, 0, i, 0, to).ok, 'but it moves');
  t.research.alloys = true; assert(F.remove(t, 0, to).ok, 'with coal purchasers open it goes like any other');
  assert.strictEqual(F.revive(JSON.parse(JSON.stringify(run(['pollution'])))).rooms[0].filter(x => x && x.free).length, 1, 'it survives a save');
});
test('charter clauses on scrubbers come only with pollution: reach a ring, strength and fuel', () => {
  const kinds = s => F.CLAUSES.filter(([k, , list]) => ['scrub', 'reach', 'fuel'].includes(k) && list(s).length).length;
  const s = smoggy(['charters']); assert.strictEqual(kinds(s), 3);
  const t = rich(); t.prestige = 6; t.pressures = ['charters']; assert.strictEqual(kinds(t), 0);
  const deal = now => { s.charter = { now, left: 1e9, term: 1e9, len: 3, offer: null, rolls: 0 }; };
  deal([{ k: 'reach', t: 'scrubber', m: 0.1 }]); assert.deepStrictEqual(F.SCRUB_KINDS.map(k => F.reachOf(s, k)), [5, 6, 7]);
  deal([{ k: 'reach', t: 'scrubber', m: -0.3 }]); assert.deepStrictEqual(F.SCRUB_KINDS.map(k => F.reachOf(s, k)), [2, 4, 5], 'tier 1 down to the 3×3, never less');
  deal([{ k: 'scrub', t: 'scrubber', m: 0.2 }]); near(F.scrubCut(s, 'scrubber'), 0.6, 1e-9);
  deal([{ k: 'fuel', t: 'scrubber', m: 0.25 }]); near(F.burnTime(s, 'scrub1'), 10, 1e-9); near(F.burnTime(s, 'generator'), F.BURNERS.generator.every, 1e-9, 'other burners as they were');
  for (const k of ['scrub', 'reach', 'fuel']) for (const m of [0.2, -0.2]) assert(!/^[a-z]+$/.test(F.clauseText({ k, t: 'scrubber', m })), 'each has words');
});
test('a save from before scrubber tiers: its scrubbers are tier 2 and it has scrubbed nothing yet', () => {
  const s = smoggy(); s.research.scrubbing = true; put(s, 2, 2, 'scrubber', 0);
  const raw = JSON.parse(JSON.stringify(s)); delete raw.scrubbed;
  const back = F.revive(raw); assert(back);
  assert.strictEqual(cell(back, 2, 2).t, 'scrubber'); assert.strictEqual(F.SCRUBBERS.scrubber.tier, 2); assert.deepStrictEqual(back.scrubbed, {});
  back.tune.scrub3 = 4; assert(F.revive(JSON.parse(JSON.stringify(back))), 'scrubber tuning loads');
});
test('each building keeps its own smog reading for the overlay, and readings and flux are not floor edits', () => {
  const s = rich(); s.prestige = SMOGGY; s.pressures = null; s.research.scrubbing = true;
  put(s, 1, 1, 'smelter', E); put(s, 2, 1, 'seller', Wd); put(s, 2, 2, 'scrubber', 0);
  put(s, 5, 6, 'smelter', E); put(s, 6, 6, 'seller', Wd); put(s, 5, 8, 'crusher', E); put(s, 6, 8, 'seller', Wd);
  const sc = cell(s, 2, 2), sigs = () => [[1, 1], [2, 2], [5, 6]].map(([x, y]) => F.layoutSig(cell(s, x, y))), before = sigs();
  const sim = F.createSim(s);
  for (let k = 0; k < 1500; k++) {
    for (const [x, y] of [[1, 1], [5, 6]]) cell(s, x, y).inv = { iron_ore: [40, 40] };
    cell(s, 5, 8).inv = { slag: [30, 30] }; sc.fx = F.SCRUB.hold;
    sim.step();
  }
  near(cell(s, 5, 6).sm, F.SMOG.run.smelt, 0.02, 'a smelter at work');
  near(cell(s, 1, 1).sm, F.SMOG.run.smelt * (1 - F.SCRUBBERS.scrubber.cut), 0.02, 'a scrubbed smelter');
  near(cell(s, 5, 8).sm, F.SMOG.green.crusher, 0.02, 'a crusher takes smog out');
  assert(cell(s, 6, 6).sm > 0 && cell(s, 6, 6).sm < 0.2, 'a seller makes a little: ' + cell(s, 6, 6).sm);
  assert.deepStrictEqual(sigs(), before, 'undo still sees the same floor');
  const t = F.newState(); F.createSim(t).run(30);
  assert(t.rooms[0].every(c => !c || c.sm === undefined), 'no readings without pollution');
});
test('the dev build can put a factory at any prestige level as it stands, or start a fresh one there', () => {
  const s = rich(); s.pressures = ['purity']; s.prestige = 0; s.pressures = null; s.legacy.goods = ['plate']; s.smog = 5;
  put(s, 3, 3, 'smelter', E);
  assert(F.setLevel(s, SMOGGY).ok); assert(F.mech(s, 'pollution') && F.pure(s) && F.clock(s) > 1.2);
  assert(F.setLevel(s, 0).ok); assert(!F.pure(s) && !F.mech(s, 'pollution'), 'the level alone decides');
  assert.strictEqual(s.smog, 0); assert.strictEqual(cell(s, 3, 3).t, 'smelter', 'the floor stays');
  assert(F.setLevel(s, 1).ok && F.pure(s) && !F.mech(s, 'pollution'));
  assert(!F.setLevel(s, -1).ok);
  const res = F.setLevel(s, 3, true, 99);
  assert(res.ok && res.state !== s && res.state.prestige === 3 && res.state.rooms.length === 1 && res.state.money === F.newState().money + 40000);
  assert.deepStrictEqual(res.state.legacy.goods, ['plate']); assert(F.mech(res.state, 'pollution') && F.pure(res.state));
  F.createSim(res.state).run(5);
});
/* ---------- power ---------- */
const POWERED = F.LEVELS.findIndex(L => L.mech === 'power') + 1; // the first level with power
test('power exists only from its level: below it nothing draws and nothing browns out', () => {
  const s = rich(); s.prestige = POWERED - 1; s.pressures = null; s.research.solar = s.research.coalpower = true;
  assert(!F.unlocked(s, 'generator') && !F.unlocked(s, 'solar'));
  F.createSim(s).run(20); assert.deepStrictEqual(s.pw, { use: 0, gen: 0, ot: 0 }); assert.strictEqual(F.voltage(s), 1);
  s.prestige = POWERED; s.pressures = null; assert(F.unlocked(s, 'generator') && F.unlocked(s, 'solar') && F.mech(s, 'pollution'), 'power comes with every earlier mechanic');
});
test('working buildings draw power; past what the mains and plants give, everything slows in proportion', () => {
  const s = rich(); s.prestige = POWERED; s.pressures = null;
  near(F.mains(s), F.AIR[0] * F.POWER.mains, 1e-9, 'the Garage\'s mains');
  put(s, 1, 1, 'smelter', E); cell(s, 1, 1).inv = { iron_ore: [40, 40, 40, 40] };
  const sim = F.createSim(s);
  for (let k = 0; k < 600; k++) { cell(s, 1, 1).inv.iron_ore = [40, 40, 40, 40]; cell(s, 1, 1).out = []; sim.step(); }
  near(s.pw.use, F.POWER.run.smelt, 0.01, 'a smelter draws 2 kW while it runs'); near(cell(s, 1, 1).pk, F.POWER.run.smelt, 0.01, 'and reads it');
  assert.strictEqual(F.voltage(s), 1);
  s.pw.use = 2 * F.supplied(s); near(F.voltage(s), 0.5, 1e-9, 'twice the demand: half speed');
  const c = cell(s, 1, 1); c.p = 0; const before = c.p; sim.volt = 0.5;
  const rate = F.craftRate(s, 'smelter', null); sim.step();
  assert(c.p - before < rate * F.DT * 0.6, 'the smelter slowed: ' + (c.p - before) / (rate * F.DT));
});
test('a coal generator burns a coal every 4 seconds for its kW, and makes smog; a solar panel gives 2 kW always', () => {
  const s = rich(); s.prestige = POWERED; s.pressures = null; s.research.solar = s.research.coalpower = true;
  put(s, 1, 1, 'generator', 0); put(s, 4, 4, 'solar', 0);
  const g = cell(s, 1, 1); g.fx = 2;
  assert(F.canTake(g, 3, 'coal', 50) && !F.canTake(g, 3, 'iron_ore', 50));
  const sim = F.createSim(s);
  let smog = 0; for (let k = 0; k < 300; k++) { sim.step(); smog += sim.smog; } // 30 s: two coal, 8 s of burning
  assert.strictEqual(g.fx, 0); assert(!F.burning(g), 'out of coal'); assert.strictEqual(s.runs.generator, 2);
  near(smog, 8 * F.PLANTS.generator.smog, 0.2, 'smog only while it burns');
  near(cell(s, 4, 4).pk, -F.POWER.solar, 0.01, 'the panel reads as making 2 kW');
  for (let k = 0; k < 300; k++) { g.fx = 4; sim.step(); } // kept fed
  near(s.pw.gen, F.PLANTS.generator.kw + F.POWER.solar, 0.05, 'generator and panel together');
  s.research.grid = true; s.research.drives = true; sim.B = F.bonuses(s);
  assert(F.bonuses(s).gen === 0.25 && F.bonuses(s).power === 0.2);
  assert(F.layoutSig(g) === F.layoutSig(Object.assign({}, g, { fx: 0, burn: 0, pk: 3 })), 'fuel and readings are not floor edits');
});
test('plant tiers: tier 1 from minute one with power on, tiers 2 and 3 by research, and a bundle bonus by side neighbours', () => {
  const s = rich(); s.prestige = POWERED; s.pressures = ['power']; s.rooms[0] = F.emptyRoom(0); s.research = {};
  assert(F.unlocked(s, 'gen1') && !F.unlocked(s, 'generator') && !F.unlocked(s, 'gen3'), 'tier 1 at minute one');
  s.research.coalpower = s.research.fuelcells = s.research.solar = true; assert(F.unlocked(s, 'generator') && F.unlocked(s, 'gen3'));
  const t = rich(); t.prestige = POWERED; t.pressures = ['purity']; assert(!F.unlocked(t, 'gen1'), 'no plants without power');
  // A plus: tier 3 in the middle, tier 1 left, tier 2 right, a panel above; one plant below, out of fuel, still counts.
  put(s, 5, 5, 'gen3', 0); put(s, 4, 5, 'gen1', 0); put(s, 6, 5, 'generator', 0); put(s, 5, 4, 'solar', 0); put(s, 5, 6, 'gen1', 0);
  put(s, 1, 1, 'generator', 0); // alone
  assert.strictEqual(F.bundleOf(s, 0, at(5, 5)), 4); assert.strictEqual(F.bundleOf(s, 0, at(4, 5)), 1); assert.strictEqual(F.bundleOf(s, 0, at(1, 1)), 0);
  put(s, 4, 4, 'gen1', 0); // it touches the panel and the tier 1 below it
  assert.strictEqual(F.bundleOf(s, 0, at(5, 5)), 4, 'diagonals don\'t count');
  near(F.plantKw(s, 'gen3', 4), F.PLANTS.gen3.kw * 1.6, 1e-9, 'tier 3: +15% a side');
  near(F.plantKw(s, 'generator', 1), F.PLANTS.generator.kw * 1.1, 1e-9, 'tier 2: +10%');
  near(F.plantKw(s, 'gen1', 2), F.PLANTS.gen1.kw * 1.1, 1e-9, 'tier 1: +5%');
  for (const [x, y] of [[5, 5], [6, 5], [1, 1], [4, 4]]) Object.assign(cell(s, x, y), { fx: 4, burn: 1 });
  const sim = F.createSim(s);
  for (let k = 0; k < 900; k++) { for (const [x, y] of [[5, 5], [6, 5], [1, 1], [4, 4]]) cell(s, x, y).fx = 4; sim.step(); }
  near(-cell(s, 5, 5).pk, F.PLANTS.gen3.kw * 1.6, 0.05, 'reads its bundle'); near(-cell(s, 1, 1).pk, F.PLANTS.generator.kw, 0.05, 'a lone plant gets none');
  near(s.pw.gen, F.PLANTS.gen3.kw * 1.6 + F.PLANTS.generator.kw * 1.1 + F.PLANTS.generator.kw + F.PLANTS.gen1.kw * 1.1 + F.POWER.solar, 0.1, 'everything together');
  cell(s, 5, 5).fx = 0; assert(F.canTake(cell(s, 5, 5), 1, 'cell', 50) && !F.canTake(cell(s, 5, 5), 1, 'coal', 50), 'tier 3 burns battery cells');
  assert(!F.drawOf('gen1') && !F.drawOf('gen3'), 'plants draw nothing');
});
test('plants make smog only with pollution on too, lower tiers more for their power', () => {
  const kws = F.PLANT_KINDS.map(t => F.PLANTS[t].smog / F.PLANTS[t].kw);
  assert(kws[0] > kws[1] && kws[1] > kws[2] && kws[2] > 0, 'dirtier per kW the lower the tier; tier 3 a little');
  const smogOf = on => {
    const s = rich(); s.prestige = 6; s.pressures = on; s.rooms[0] = F.emptyRoom(0); put(s, 3, 3, 'gen1', 0);
    const sim = F.createSim(s); let n = 0; for (let k = 0; k < 100; k++) { cell(s, 3, 3).fx = 4; sim.step(); n += sim.smog || 0; } return n;
  };
  near(smogOf(['power', 'pollution']), 10 * F.PLANTS.gen1.smog, 0.3, 'both on: smog'); assert.strictEqual(smogOf(['power']), 0, 'power alone: none');
});
test('the bundle charter clause comes only with power, and a run with power starts with the free coal purchaser', () => {
  const s = rich(); s.prestige = 6; s.pressures = ['power', 'charters']; s.rooms[0] = F.emptyRoom(0);
  const has = x => F.CLAUSES.some(([k, , list]) => k === 'bond' && list(x).length);
  const t = rich(); t.prestige = 6; t.pressures = ['charters']; assert(has(s) && !has(t));
  s.charter = { now: [{ k: 'bond', t: 'plant', m: 0.5 }], left: 1e9, term: 1e9, len: 3, offer: null, rolls: 0 };
  near(F.bondOf(s, 'gen3'), 0.225, 1e-9); assert(!/^[a-z]+$/.test(F.clauseText({ k: 'bond', t: 'plant', m: 0.2 })));
  s.charter.now = [{ k: 'bond', t: 'plant', m: -2 }]; assert.strictEqual(F.bondOf(s, 'gen3'), 0, 'never below none');
  const p = F.newState(); p.prestige = 6; p.mile.hangar = 1; p.rooms = F.ROOMS.slice(0, F.PRESTIGE.gate).map((_, r) => F.emptyRoom(r));
  const coal = x => x.rooms[0].filter(c => c && c.t === 'buyer' && c.ore === 'coal' && c.free === 1).length;
  for (const on of [['power'], ['power', 'pollution']]) { const x = F.prestige(p, on, 0, true); assert(x.ok, x.err); assert.strictEqual(coal(x.state), 1, on + ': one in all'); }
  // A power run saved before plant tiers has none: it gets one when loaded, once.
  const old = rich(); old.prestige = 6; old.pressures = ['power']; old.rooms[0] = F.emptyRoom(0); put(old, 2, 2, 'generator', 0); old.research = {}; // before Alloys
  const back = F.revive(JSON.parse(JSON.stringify(old))); assert.strictEqual(coal(back), 1); assert.strictEqual(cell(back, 2, 2).t, 'generator', 'its plants are tier 2');
  assert.strictEqual(coal(F.revive(JSON.parse(JSON.stringify(back)))), 1, 'and only one');
});
/* ---------- trips ---------- */
const busySmelter = (s, x, y) => { const c = cell(s, x, y); c.inv = { iron_ore: [40, 40, 40, 40] }; c.out = []; };
test('nothing trips at or under capacity; overloaded, trips come at the rate of the overload and shed load', () => {
  const s = rich(); s.prestige = POWERED; s.pressures = null;
  put(s, 1, 1, 'smelter', E); // 2 kW, well under the Garage's mains
  const sim = F.createSim(s);
  for (let k = 0; k < 6000; k++) { busySmelter(s, 1, 1); sim.step(); }
  assert.strictEqual(F.voltage(s), 1); assert.deepStrictEqual(s.tripped, {}, 'no trips in 10 minutes under capacity');
  const count = over => { // hold the reading at `over` and count what trips in 2,000 s
    const t = rich(); t.prestige = POWERED; t.pressures = null; put(t, 1, 1, 'smelter', E);
    const sim = F.createSim(t), c = cell(t, 1, 1);
    for (let k = 0; k < 20000; k++) { busySmelter(t, 1, 1); delete c.trip; t.pw.use = F.supplied(t) * (1 + over); sim.step(); }
    return t.tripped.smelter || 0;
  };
  const few = count(0.1), many = count(0.5), all = count(1.5);
  assert(few >= 8 && few <= 35, `10% over: about 20 trips in 2,000 s, got ${few}`);
  assert(many >= 75 && many <= 125, `50% over: about 100, got ${many}`);
  assert.strictEqual(all, 200, 'double or more: one every 10 s');
  near(F.overload(0.5), 1, 1e-9); near(F.overload(0.8), 0.25, 1e-9); assert.strictEqual(F.overload(1), 0);
  // Left alone, trips take load off until the grid fits.
  const g = rich(); g.prestige = POWERED; g.pressures = null;
  for (let y = 0; y < 5; y++) put(g, 1, y * 2, 'smelter', E); for (let y = 0; y < 5; y++) put(g, 4, y * 2, 'smelter', E);
  const gs = F.createSim(g);
  for (let k = 0; k < 6000; k++) { for (let y = 0; y < 5; y++) { busySmelter(g, 1, y * 2); busySmelter(g, 4, y * 2); } gs.step(); }
  assert(Object.keys(g.tripped).length > 0, 'ten smelters on the mains trip'); assert(g.lost.trip > 0);
  const down = F.tripsIn(g, 0).length; assert(down > 0 && down < 10, `some stay up: ${down} tripped`);
});
test('a tripped machine stops, draws nothing and restarts after 3 minutes; Reboot restarts it at once, paused too', () => {
  const s = rich(); s.prestige = POWERED; s.pressures = null; put(s, 1, 1, 'smelter', E);
  const c = cell(s, 1, 1), sim = F.createSim(s);
  for (let k = 0; k < 100; k++) { busySmelter(s, 1, 1); sim.step(); }
  c.trip = F.TRIP.time; const runs = s.runs.smelter || 0;
  assert.strictEqual(F.stall(s, c), 'tripped');
  for (let k = 0; k < 300; k++) { busySmelter(s, 1, 1); sim.step(); }
  assert.strictEqual(s.runs.smelter || 0, runs, 'no work while tripped'); near(c.pk, 0, 0.01, 'and no draw'); near(s.pw.use, 0, 0.01);
  for (let k = 0; k < 1500; k++) { busySmelter(s, 1, 1); sim.step(); }
  assert(c.trip === undefined, 'back by itself after 180 s');
  for (let k = 0; k < 100; k++) { busySmelter(s, 1, 1); sim.step(); }
  assert(s.runs.smelter > runs, 'and working');
  near(s.lost.trip, 180, 0.2, 'three machine-minutes lost');
  c.trip = 50; assert(F.reboot(s, 0, at(1, 1)).ok); assert.strictEqual(c.trip, undefined, 'no sim step needed');
  assert(!F.reboot(s, 0, at(1, 1)).ok, 'nothing to reboot');
  c.trip = 50; assert.strictEqual(F.layoutSig(c), F.layoutSig(Object.assign({}, c, { trip: undefined })), 'a trip is not a floor edit');
  assert.strictEqual(F.revive(JSON.parse(JSON.stringify(s))).rooms[0][at(1, 1)].trip, 50, 'kept in the save');
  const odd = JSON.parse(JSON.stringify(s)); odd.rooms[0][at(1, 1)].trip = -3; assert.strictEqual(F.revive(odd).rooms[0][at(1, 1)].trip, undefined);
  const old = JSON.parse(JSON.stringify(s)); delete old.tripped; delete old.lost.trip; delete old.pw.ot;
  const back = F.revive(old); assert(back && back.lost.trip === 0 && !Object.keys(back.tripped).length, 'a save from before trips loads');
});
test('a rebooter walks out to the nearest trip in its fixer\'s reach and reboots it, for nothing; Breakers are found by trips', () => {
  const s = rich(); s.prestige = POWERED; s.pressures = null; delete s.research.fixarm; delete s.research.fixdrone;
  put(s, 2, 2, 'smelter', E); put(s, 2, 7, 'smelter', E); put(s, 6, 2, 'rebooter', 0);
  const near1 = cell(s, 2, 2), far = cell(s, 2, 7), b = cell(s, 6, 2);
  near1.trip = far.trip = F.TRIP.time; const money = s.money;
  const sim = F.createSim(s); sim.run(5.1);
  assert(b.job && b.job.at === at(2, 2), 'it looks every 5 seconds, like a fixer: ' + JSON.stringify(b.job));
  sim.run(4 / 3 + 1.5 + 0.1);
  assert.strictEqual(near1.trip, undefined, 'rebooted'); assert(far.trip > 0, 'out of reach, it waits');
  assert.strictEqual(s.money, money, 'no fee'); assert.strictEqual(s.runs.rebooter, 1); assert(!s.runs.fixer);
  hand(s, 'fix', 'fixer', 0.5); put(s, 6, 3, 'staff', 0, { sid: 99 });
  assert.strictEqual(F.fixerStat(s, F.computeMods(s), 0, at(6, 2)).reach, 6, 'a Troubleshooter works on it too');
  const t = rich(); t.prestige = POWERED; t.pressures = null; delete t.research.breakers;
  assert.strictEqual(F.ideaState(t, F.RESEARCH.find(x => x.id === 'breakers')), 'clue');
  t.tripped.smelter = 3; assert.strictEqual(F.ideaState(t, F.RESEARCH.find(x => x.id === 'breakers')), 'open');
  assert(!F.unlocked(Object.assign(rich(), { prestige: POWERED - 1, pressures: null }), 'rebooter'), 'power levels only');
});
/* ---------- wear ---------- */
const WORN = F.LEVELS.findIndex(L => L.mech === 'wear') + 1; // the first level with wear
test('machines wear while they run, to 30% slower in about five minutes; idle ones don\'t', () => {
  const s = rich(); s.prestige = WORN; s.pressures = null; s.research.modes = true;
  put(s, 1, 1, 'smelter', E); put(s, 1, 3, 'crucible', E); put(s, 1, 5, 'smelter', E); assert(F.setOp(s, 0, at(1, 3), 'over').ok);
  const sim = F.createSim(s), feed = () => { for (const [y, ore] of [[1, 'iron_ore'], [3, 'copper_ore']]) { cell(s, 1, y).inv = { [ore]: [40, 40] }; cell(s, 1, y).out = []; cell(s, 1, y).by = []; } };
  for (let k = 0; k < 1500; k++) { feed(); sim.step(); } // 150 s of work
  near(cell(s, 1, 1).wr, 0.5, 0.01, 'half worn after 150 s'); near(cell(s, 1, 3).wr, 1, 1e-9, 'Overdrive wears twice as fast');
  assert.strictEqual(F.wearOf(cell(s, 1, 5)), 0, 'an idle machine doesn\'t wear');
  near(F.wornSpeed(s, cell(s, 1, 3)), 1 - F.WEAR.loss, 1e-9);
  s.research.hardened = true; near(F.wornSpeed(s, cell(s, 1, 3)), 1 - F.WEAR.loss * 0.7, 1e-9, 'Hardened parts: worn machines lose less');
  const below = rich(); below.prestige = WORN - 1; below.pressures = null; put(below, 1, 1, 'smelter', E);
  const sim2 = F.createSim(below); for (let k = 0; k < 300; k++) { cell(below, 1, 1).inv = { iron_ore: [40, 40] }; cell(below, 1, 1).out = []; sim2.step(); }
  assert.strictEqual(F.wearOf(cell(below, 1, 1)), 0, 'no wear below its level');
  // Later machines wear faster: three classes, each three times as fast as the one before.
  assert.deepStrictEqual(['smelter', 'cutter', 'grinder', 'beammill', 'roller', 'rocketyard'].map(F.wearClass), [1, 1, 2, 2, 3, 3]);
  near(F.wearRate('roller') / F.wearRate('smelter'), 9, 1e-9); near(F.wearRate('smelter', 'over') * F.WEAR.rise, 2, 1e-9);
});
test('a maintenance depot is there from the start and burns any Shape good; goods further along repair faster', () => {
  const s = rich(); s.prestige = WORN; s.pressures = null; delete s.research.crews;
  assert(F.unlocked(s, 'depot') && F.BUILD.depot.cost === 1000, 'no research, $1,000');
  const plain = rich(); plain.prestige = WORN; plain.pressures = ['rust']; assert(!F.unlocked(plain, 'depot'), 'only with wear on');
  put(s, 1, 1, 'smelter', E); put(s, 2, 2, 'depot', 0); put(s, 5, 5, 'smelter', E);
  const d = cell(s, 2, 2);
  for (const g of ['plate', 'wire', 'gear', 'lens', 'beam', 'foil']) assert(F.canTake(d, 0, g, 50), g);
  for (const g of ['iron_ingot', 'motor', 'coal']) assert(!F.canTake(d, 0, g, 50), g);
  cell(s, 1, 1).wr = 1; cell(s, 5, 5).wr = 0;
  const sim = F.createSim(s);
  for (let k = 0; k < 1500; k++) { d.fx = 2; d.fq = ['plate', 'plate']; for (const [x, y] of [[1, 1], [5, 5]]) { cell(s, x, y).inv = { iron_ore: [40, 40] }; cell(s, x, y).out = []; } sim.step(); }
  near(cell(s, 1, 1).wr, F.wearHold('smelter', 1), 0.002, 'back from fully worn to where plates hold it'); near(F.wearHold('smelter', 1), 0.05, 1e-9, '5% when the tier matches the class');
  near(cell(s, 5, 5).wr, 150 / F.WEAR.rise, 0.01, 'out of reach, it wears');
  assert.strictEqual(d.fi, 'plate'); assert(s.runs.depot >= 14, 'a good every 10 s');
  // One tier short holds a machine at three times the wear, two short at nine times; a tier over, at a third.
  near(F.wearHold('grinder', 1), 0.15, 1e-9); near(F.wearHold('rocketyard', 1), 0.45, 1e-9); near(F.wearHold('rocketyard', 3), 0.05, 1e-9);
  near(F.wearHold('smelter', 2), 0.05 / 3, 1e-9); assert.strictEqual(F.wearHold('smelter', 0), 1, 'no depot: fully worn in time');
  assert.strictEqual(F.reachOf(s, 'depot'), 3, '12 tiles'); s.research.crews = true; assert.strictEqual(F.reachOf(s, 'depot'), 4, 'Field crews reach 24 tiles');
  assert(F.layoutSig(cell(s, 1, 1)) === F.layoutSig(Object.assign({}, cell(s, 1, 1), { wr: 0.7 })), 'wear is not a floor edit');
  assert(F.layoutSig(d) === F.layoutSig(Object.assign({}, d, { fq: ['beam'], fi: 'foil' })), 'nor is fuel');
  d.fx = 2; d.fq = ['beam', 'lens']; d.fi = 'foil';
  const back = F.revive(JSON.parse(JSON.stringify(Object.assign(s, { lastSeen: 0 }))));
  assert.strictEqual(back.rooms[0][at(5, 5)].wr, cell(s, 5, 5).wr, 'wear is saved');
  assert.deepStrictEqual([back.rooms[0][at(2, 2)].fq, back.rooms[0][at(2, 2)].fi], [['beam', 'lens'], 'foil'], 'and the fuel');
  const old = JSON.parse(JSON.stringify(s)); Object.assign(old.rooms[0][at(2, 2)], { fx: 3 }); delete old.rooms[0][at(2, 2)].fq; delete old.rooms[0][at(2, 2)].fi;
  const was = F.revive(old).rooms[0][at(2, 2)]; assert.deepStrictEqual([was.fq, was.fi], [['gear', 'gear', 'gear'], 'gear'], 'an old depot held gears');
});
test('wear is never circular: every machine has a Shape good of its tier or better made by another, earlier machine', () => {
  const shaped = Object.keys(F.MACHINES).filter(t => F.MACHINES[t].group === 'parts').map(t => F.MACHINES[t].out).sort();
  assert.deepStrictEqual(Object.keys(F.REPAIR).sort(), shaped, 'a depot burns exactly what the Shape menu makes');
  const maker = g => Object.keys(F.MACHINES).find(t => F.MACHINES[t].out === g);
  for (const t of Object.keys(F.MACHINES)) {
    const c = F.wearClass(t), ok = Object.keys(F.REPAIR).filter(g => F.REPAIR[g] >= c && maker(g) !== t && (c === 1 || F.wearClass(maker(g)) < c));
    assert(ok.length, t + ' can be kept in repair without its own goods');
  }
});
/* ---------- rust ---------- */
const RUSTY = F.LEVELS.findIndex(L => L.mech === 'rust') + 1; // the first level with rust
/* Goods of purity 60, put on a first belt, ride `n` more belt tiles east along row 0 into a seller; returns what the
   seller saw. (A good counts the tiles it moves onto, so the one it was put on doesn't count.) */
function ride(level, n, extra = () => {}) {
  const s = rich(2); s.prestige = level; s.pressures = null; delete s.research.coating; delete s.research.sealed; extra(s); // the Annex is 11 wide
  for (let x = 0; x <= n; x++) put(s, x, 0, 'belt', E, {}, 1);
  put(s, n + 1, 0, 'seller', Wd, {}, 1); cell(s, n + 1, 0, 1).ins = [3];
  const sim = F.createSim(s);
  for (let k = 0; k < 400; k++) { if (!cell(s, 0, 0, 1).q.length) cell(s, 0, 0, 1).q = [{ i: 'iron_ingot', pu: 60, p: 0, f: Wd, m: -1 }]; sim.step(); }
  return { s, seller: cell(s, n + 1, 0, 1), best: s.best };
}
test('goods lose a point of purity for every 2 belt tiles they ride, the same every time', () => {
  const r = ride(RUSTY, 6);
  near(r.seller.rl, 3, 1e-6, 'six tiles: three points'); assert.strictEqual(r.best, 57);
  assert.strictEqual(ride(RUSTY, 1).best, 60, 'one tile: none yet');
  assert.strictEqual(ride(RUSTY, 4, s => { s.research.coating = true; }).best, 59, 'Coated belts: a point every 4 tiles');
  assert.strictEqual(ride(RUSTY - 1, 6).best, 60, 'no rust below its level');
  assert(ride(RUSTY, 1).s.runs.fresh > 0 && !ride(RUSTY, 6).s.runs.fresh, 'goods that lost nothing count for Spotless');
});
test('rust counts belts, splitters, sorters, bridges and lifts (not a lift\'s exit), and its count is saved', () => {
  const s = rich(2); s.prestige = RUSTY; s.pressures = null; delete s.research.coating; delete s.research.sealed;
  put(s, 0, 0, 'belt', E); put(s, 1, 0, 'bridge', E); put(s, 2, 0, 'belt', E); put(s, 3, 0, 'lift', E, { to: 1, at: at(5, 5, 1) });
  put(s, 6, 5, 'seller', Wd, {}, 1); s.rooms[1][at(6, 5, 1)].ins = [3];
  const sim = F.createSim(s);
  for (let k = 0; k < 400; k++) { if (!cell(s, 0, 0).q.length) cell(s, 0, 0).q = [{ i: 'iron_ingot', pu: 60, p: 0, f: Wd, m: -1 }]; sim.step(); }
  near(s.rooms[1][at(6, 5, 1)].rl, 1, 1e-9, 'bridge, belt and lift are three tiles: a point, the third tile toward the next; the exit counts for nothing');
  cell(s, 0, 0).q = [{ i: 'plate', pu: 50, p: 0.2, f: Wd, m: 0, w: 2, l: 4 }];
  const back = F.revive(JSON.parse(JSON.stringify(s)));
  assert.deepStrictEqual([back.rooms[0][at(0, 0)].q[0].w, back.rooms[0][at(0, 0)].q[0].l], [2, 4]);
});
test('the Ledger\'s conditions: purity sold, what rust costs at the sellers, the voltage, wear and burners out of fuel', () => {
  const s = rich(2); s.prestige = F.LEVELS.length; s.pressures = null; delete s.research.coating; delete s.research.sealed;
  dig(s, 0, 0, E, 'iron_ore', 3, 1);
  for (let x = 1; x < 9; x++) put(s, x, 0, 'belt', E, {}, 1);
  put(s, 9, 0, 'seller', Wd, {}, 1); cell(s, 9, 0, 1).ins = [3];
  put(s, 5, 5, 'generator', 0, {}, 1);
  s.pw.use = 3 * F.supplied(s); // a floor drawing three times what it has
  const p = F.project(s);
  assert(p.pu > 40, 'the purity of what was sold: ' + p.pu);
  assert(p.rustLoss > 0, 'rust on the way cost money');
  assert(p.cond.rust === 4 && p.cond.out.generator === 1 && p.cond.machines === 0, 'eight belt tiles: four points');
  const t = rich(); t.prestige = F.LEVELS.length; t.pressures = null; put(t, 1, 1, 'smelter', E);
  const sim = F.createSim(t);
  for (let k = 0; k < 50; k++) { t.pw.use = 2 * F.supplied(t); cell(t, 1, 1).inv = { iron_ore: [40, 40] }; sim.step(); }
  near(t.lost.brown, 50 * F.DT * 0.5, 0.01, 'half the output lost for five seconds');
  const c = F.conditions(t); assert(c.machines === 1 && c.wear > 0 && c.keep < 1);
  const u = F.newState(); u.money = 0; F.credit(u, 100, { money: 1, wages: 0, levy: 0, rp: 0, rustLoss: 0.5, volt: 0.8 });
  near(u.lost.rust, 50, 1e-9); near(u.lost.brown, 20, 1e-9, 'time away counts them too');
});
test('prestige, smog, scrubbers and what earlier runs found survive a save', () => {
  const s = rich(); s.prestige = 2; s.pressures = null; s.smog = 12.5; s.research.scrubbing = true;
  put(s, 2, 2, 'scrubber', 0); Object.assign(cell(s, 2, 2), { fx: 3, burn: 4 });
  s.legacy = { goods: ['plate', 'nonsense'], ideas: ['shaping'], miles: ['black'], runs: [{ level: 0, earned: 1, rp: 2, born: 3, end: 4, share: 0.5 }, { level: 'x' }] };
  const back = F.revive(JSON.parse(JSON.stringify(s)));
  assert.strictEqual(back.prestige, 2); assert.strictEqual(back.smog, 12.5);
  assert.deepStrictEqual(back.legacy.goods, ['plate']); assert.strictEqual(back.legacy.runs.length, 1);
  assert.strictEqual(back.rooms[0][at(2, 2)].fx, 3);
  const old = JSON.parse(JSON.stringify(F.newState())); delete old.prestige; delete old.legacy; delete old.smog;
  const o = F.revive(old); assert.strictEqual(o.prestige, 0); assert.deepStrictEqual(o.legacy.runs, []); assert.strictEqual(o.smog, 0);
});
/* ---------- staff perks for each mechanic, and flaws ---------- */
const TOP = F.LEVELS.length;
// A member of staff with the given rarity, perks and flaw, placed at x, y.
const crew = (s, x, y, rar, perks, flaw, r = 0) => {
  const a = { id: 900 + s.staff.length, name: 'C' + s.staff.length, title: 'T', rar, perks, look: 1, paid: 0 };
  if (flaw) a.flaw = flaw;
  s.staff.push(a); put(s, x, y, 'staff', 0, { sid: a.id }, r);
  return a;
};
test('reach rolls with rarity, up to a 9×9 square for a Legendary; old staff keep their rarity\'s base', () => {
  const tiles = n => F.reachCells(7, 10 * F.ROOMS[7].w + 10, n).length; // the middle of the hidden room: nothing cut off
  assert.deepStrictEqual([1, 2, 3, 4, 5, 6].map(tiles), [4, 8, 12, 24, 48, 80]);
  assert.strictEqual(F.reachCells(0, 0, 6).length, 24, 'a corner of the Garage cuts a 9×9 down');
  const s = rich(), rng = seeded(11), want = [[[1, .9], [2, .1]], [[1, .4], [2, .35], [3, .25]], [[1, .15], [2, .55], [3, .25], [4, .05]],
    [[2, .15], [3, .45], [4, .35], [5, .05]], [[3, .15], [4, .5], [5, .3], [6, .05]]];
  want.forEach((odds, rar) => {
    const n = {}; for (let k = 0; k < 3000; k++) { const r = F.makeStaff(s, rar, rng).reach; n[r] = (n[r] || 0) + 1; }
    assert.deepStrictEqual(Object.keys(n).map(Number).sort(), odds.map(o => o[0]), F.RARITY[rar].n);
    for (const [r, p] of odds) near(n[r] / 3000, p, 0.03, `${F.RARITY[rar].n} reach ${r}`);
  });
  const old = { id: 1, name: 'Ada', title: 'Smelter', rar: 4, perks: [{ k: 'speed', t: 'smelt', m: 0.4 }], look: 1, paid: 0 };
  s.staff.push(old); put(s, 3, 4, 'staff', 0, { sid: 1 });
  assert.strictEqual(F.staffReach(old), 4);
  const back = F.revive(JSON.parse(JSON.stringify(s)));
  assert.strictEqual(F.staffReach(back.staff.find(a => a.id === 1)), 4, 'a save from before: a Legendary reaches 5×5');
  const bad = JSON.parse(JSON.stringify(s)); bad.staff[bad.staff.length - 1].reach = 9; assert.strictEqual(F.revive(bad), null, 'no reach past 9×9');
  let seen = new Set(); for (let k = 0; k < 40; k++) { for (let j = 0; j < 3; j++) s.staff.push(Object.assign(F.makeStaff(s, 3, rng), { id: 1000 + k * 3 + j })); seen.add(F.promote(s, 3, rng).staff.reach); }
  assert(seen.size > 1 && [...seen].every(r => r >= 3), 'promotion rolls reach afresh, at the new rarity\'s odds');
});
test('flaws come from prestige 1: most applicants have one, fewer the rarer, never a Legendary', () => {
  const s = rich(), rng = seeded(7); // purity kept from before prestige, at level 0: no flaws
  for (let rar = 0; rar < F.RARITY.length; rar++) for (let k = 0; k < 50; k++) assert(!F.makeStaff(s, rar, rng).flaw, 'none at prestige 0');
  s.prestige = 1; s.pressures = null;
  F.FLAW.odds.forEach((p, rar) => {
    let n = 0; for (let k = 0; k < 2000; k++) if (F.makeStaff(s, rar, rng).flaw) n++;
    near(n / 2000, p, 0.04, F.RARITY[rar].n);
  });
  assert.strictEqual(F.FLAW.odds[F.RARITY.length - 1], 0, 'no Legendary has a flaw');
  for (let k = 0; k < 3; k++) s.staff.push(Object.assign(F.makeStaff(s, 3, rng), { flaw: { k: 'wage', t: 'self', m: 0.5 } }));
  const r = F.promote(s, 3); assert(r.ok && r.staff.rar === 4 && !r.staff.flaw, 'promotion rolls afresh: a Legendary comes clean');
});
test('flawed staff are better at their job, and a flaw never works against their own perks', () => {
  const s = rich(); s.prestige = TOP; s.pressures = null; const rng = seeded(3), clean = [], flawed = [];
  for (let k = 0; k < 4000; k++) {
    const a = F.makeStaff(s, 1, rng), p = a.perks[0];
    (a.flaw ? flawed : clean).push(p.m / F.PERKS.find(x => x[0] === p.k && x[1] === p.t)[2]);
    if (a.flaw) {
      assert(!a.perks.some(q => F.clash(q, a.flaw)), JSON.stringify(a));
      assert(a.flaw.k === 'wage' ? a.flaw.m === 0.5 : a.flaw.m < 0, 'a flaw takes away');
      assert(F.flawOf(a.flaw), 'every flaw has a name');
    }
  }
  const avg = l => l.reduce((t, x) => t + x, 0) / l.length;
  near(avg(flawed) / avg(clean), F.FLAW.boost, 0.05, 'perks roll stronger');
  assert(F.clash({ k: 'speed', t: 'smelt' }, { k: 'speed', t: 'smelt' }) && F.clash({ k: 'speed', t: 'any' }, { k: 'speed', t: 'assemble' }));
  assert(F.clash({ k: 'smog', t: 'all' }, { k: 'smog', t: 'all' }) && F.clash({ k: 'wear', t: 'room' }, { k: 'wear', t: 'machine' }));
  assert(!F.clash({ k: 'speed', t: 'smelt' }, { k: 'smog', t: 'all' }) && !F.clash({ k: 'purity', t: 'buyer' }, { k: 'value', t: 'seller' }));
});
test('staff perk counts roll within rarity, and wider or more versatile applicants have smaller bonuses', () => {
  const s = F.newState();
  const hire = (count, reach) => {
    const rolls = [count, reach, 0, 0.5, 0, 0.5];
    return F.makeStaff(s, 1, () => rolls.shift() ?? 0.5);
  };
  const narrow = hire(0, 0), wide = hire(0, .99), versatile = hire(.99, 0);
  assert.strictEqual(narrow.reach, 1); assert.strictEqual(wide.reach, 3);
  assert.strictEqual(narrow.perks.length, 1); assert.strictEqual(versatile.perks.length, 2);
  assert.strictEqual(narrow.perks[0].m, .2);
  near(wide.perks[0].m, .12, .005);
  assert(versatile.perks[0].m < narrow.perks[0].m);
  const rng = seeded(3), before = new Set(), after = new Set();
  for (let k = 0; k < 500; k++) for (const p of F.makeStaff(s, 2, rng).perks) before.add(p.t);
  assert(!before.has('parts') && !before.has('combine') && !before.has('assemble') && !before.has('lab'));
  s.research.shaping = true; s.mile.black = 1;
  for (let k = 0; k < 500; k++) for (const p of F.makeStaff(s, 2, rng).perks) after.add(p.t);
  assert(after.has('parts') && after.has('lab'));
});
test('only the strongest supervisor speeds purchasers and machines in their named room', () => {
  const s = rich(2);
  const weak = crew(s, 0, 0, 3, [{ k: 'speed', t: 'room', room: 0, m: .05 }]);
  const strong = crew(s, 1, 0, 4, [{ k: 'speed', t: 'room', room: 0, m: .10 }]);
  crew(s, 1, 0, 4, [{ k: 'speed', t: 'room', room: 0, m: .11 }], undefined, 1);
  put(s, 6, 8, 'smelter', E); put(s, 5, 8, 'buyer', E);
  put(s, 5, 8, 'buyer', E, {}, 1);
  const back = F.revive(JSON.parse(JSON.stringify(s)));
  assert.deepStrictEqual(back.staff[0].perks, weak.perks);
  const mods = F.computeMods(back);
  near(mods[0][at(5, 8)].speed, .10, 1e-9);
  near(mods[0][at(6, 8)].speed, .10, 1e-9);
  assert.strictEqual(mods[0][at(6, 8)].by[0].name, strong.name);
  assert.strictEqual(mods[1][at(5, 8, 1)], null);
});
test('mechanic perks come only with their mechanic, and whole-room perks only to Epic and Legendary staff', () => {
  const kinds = (level, rar) => {
    const s = rich(); s.prestige = level; s.pressures = null; const rng = seeded(11), out = new Set();
    for (let k = 0; k < 1500; k++) for (const p of F.makeStaff(s, rar, rng).perks) out.add(p.k + ':' + p.t);
    return out;
  };
  const base = kinds(0, 4);
  for (const k of ['purity', 'refine', 'grade', 'smog', 'power', 'wear', 'rust', 'air', 'mains']) assert(![...base].some(x => x.startsWith(k + ':')), k + ' at prestige 0');
  const rare = kinds(TOP, 2), legend = kinds(TOP, 4), smoggy = kinds(SMOGGY, 4);
  for (const k of ['refine:machine', 'grade:machine', 'smog:all', 'power:all', 'wear:machine', 'rust:belt']) assert(rare.has(k), k);
  assert(![...rare].some(x => x.endsWith(':room')), 'no whole-room perks below Epic');
  for (const k of ['air:room', 'mains:room', 'wear:room', 'rust:room']) assert(legend.has(k), k);
  assert(smoggy.has('air:room') && !smoggy.has('mains:room') && smoggy.has('smog:all') && !smoggy.has('power:all'), 'only what is in play');
});
test('a flaw works like a perk turned around, on the tiles in reach, within limits; wages pay for it', () => {
  const s = rich(); s.prestige = 1; s.pressures = null;
  put(s, 1, 1, 'seller', 0); dig(s, 2, 0, E); put(s, 6, 6, 'seller', 0);
  const a = crew(s, 2, 1, 0, [{ k: 'purity', t: 'buyer', m: 0.2 }], { k: 'value', t: 'seller', m: -0.15 }); // an Assayer and Pushover
  let m = F.computeMods(s)[0];
  assert.strictEqual(m[at(1, 1)].value, -0.15); assert.strictEqual(m[at(2, 0)].purity, 0.2); assert.strictEqual(m[at(6, 6)], null);
  assert(m[at(1, 1)].by[0].flaw && !m[at(2, 0)].by[0].flaw);
  near(F.saleValue(s, 'iron_ingot', 50, m[at(1, 1)]), F.saleValue(s, 'iron_ingot', 50, null) * 0.85, 1e-9);
  for (const [x, y] of [[0, 1], [1, 0], [1, 2]]) crew(s, x, y, 0, [{ k: 'rp', t: 'lab', m: 0.1 }], { k: 'value', t: 'seller', m: -0.3 });
  m = F.computeMods(s)[0]; assert.strictEqual(m[at(1, 1)].value, F.FLOOR.value, 'flaws stack only so far');
  const w = { paid: 2400, rar: 0, perks: [{ k: 'speed', t: 'smelt', m: 0.5 }] };
  near(F.wageWeight(w), 1, 1e-9);
  near(F.wageWeight(Object.assign({}, w, { flaw: { k: 'value', t: 'seller', m: -0.1 } })), 1 - F.FLAW.cut * F.RARITY[0].m, 1e-9, 'a flaw comes off the wage');
  near(F.wageWeight(Object.assign({}, w, { flaw: { k: 'wage', t: 'self', m: 0.5 } })), 1.5, 1e-9, 'Pricey: paid half as much again');
  near(F.wageWeight({ paid: 2400, rar: 0, perks: [{ k: 'rust', t: 'belt', m: 0.9 }] }), 0.8, 1e-9, 'a Greaser is paid for a third of their big figure');
  assert(a.flaw);
});
test('Refiners make goods purer, Sloppy staff less pure, and Graders let machines take goods under their minimum', () => {
  const made = (perks, flaw) => {
    const s = rich(); s.prestige = 1; s.pressures = null; put(s, 1, 1, 'converter', E);
    if (perks) crew(s, 1, 2, 0, perks, flaw);
    cell(s, 1, 1).inv = { iron_ingot: [80, 80, 80, 80], coal: [40, 40] };
    F.createSim(s).run(10);
    return cell(s, 1, 1).out;
  };
  assert.deepStrictEqual(made(), [67, 67]);
  assert.deepStrictEqual(made([{ k: 'refine', t: 'machine', m: 0.2 }]), [77, 77], 'ten points purer');
  assert.deepStrictEqual(made([{ k: 'rp', t: 'lab', m: 0.2 }], { k: 'refine', t: 'machine', m: -0.1 }), [62, 62], 'five points less');
  const s = rich(); s.prestige = 1; s.pressures = null; put(s, 1, 0, 'belt', S); put(s, 1, 1, 'etcher', E);
  crew(s, 0, 1, 0, [{ k: 'grade', t: 'machine', m: 0.4 }]);
  cell(s, 1, 0).q = [goods('wire', 20)]; cell(s, 1, 0).q[0].f = N_;
  F.createSim(s).run(6);
  assert.deepStrictEqual(cell(s, 1, 1).inv.wire, [20], 'twenty points of slack: a 20% wire goes in');
});
test('Stewards and Smokers change what a building makes in smog; Electricians and Wasteful staff what it draws', () => {
  const run = (perks, flaw) => {
    const s = rich(); s.prestige = TOP; s.pressures = null; put(s, 1, 0, 'crucible', E);
    if (perks) crew(s, 1, 1, 0, perks, flaw);
    const sim = F.createSim(s); let smog = 0;
    for (let k = 0; k < 600; k++) { const c = cell(s, 1, 0); c.inv = { copper_ore: new Array(8).fill(60) }; c.out = []; c.by = []; c.wr = 0; sim.step(); smog += sim.smog; }
    return { smog, kw: cell(s, 1, 0).pk };
  };
  const base = run(), steward = run([{ k: 'smog', t: 'all', m: 0.3 }]), smoker = run([{ k: 'rp', t: 'lab', m: 0.1 }], { k: 'smog', t: 'all', m: -0.3 });
  near(steward.smog / base.smog, 0.7, 1e-6); near(smoker.smog / base.smog, 1.3, 1e-6);
  const sparky = run([{ k: 'power', t: 'all', m: 0.25 }]), waste = run([{ k: 'rp', t: 'lab', m: 0.1 }], { k: 'power', t: 'all', m: -0.25 });
  near(sparky.kw / base.kw, 0.75, 0.01); near(waste.kw / base.kw, 1.25, 0.01);
});
test('Mechanics lessen what wear costs, Heavy-handed staff add to it, and the strongest Crew boss covers the whole room', () => {
  const s = rich(); s.prestige = TOP; s.pressures = null; put(s, 1, 1, 'smelter', E); put(s, 5, 7, 'smelter', E);
  cell(s, 1, 1).wr = 1; cell(s, 5, 7).wr = 1;
  const keep = (x, y) => F.wornSpeed(s, cell(s, x, y), F.bonuses(s), F.staffStat(F.computeMods(s), 0, at(x, y), 'wear'));
  near(keep(1, 1), 1 - F.WEAR.loss, 1e-9);
  crew(s, 1, 2, 0, [{ k: 'wear', t: 'machine', m: 0.5 }]);
  near(keep(1, 1), 1 - F.WEAR.loss * 0.5, 1e-9, 'half the loss'); near(keep(5, 7), 1 - F.WEAR.loss, 1e-9, 'out of reach');
  crew(s, 3, 4, 3, [{ k: 'wear', t: 'room', m: 0.3 }]); crew(s, 4, 3, 4, [{ k: 'wear', t: 'room', m: 0.2 }]);
  near(keep(5, 7), 1 - F.WEAR.loss * 0.7, 1e-9, 'the whole room, strongest only'); near(keep(1, 1), 1 - F.WEAR.loss * 0.2, 1e-9, 'with a Mechanic too');
  crew(s, 6, 7, 0, [{ k: 'rp', t: 'lab', m: 0.1 }], { k: 'wear', t: 'machine', m: -0.5 });
  near(keep(5, 7), 1 - F.WEAR.loss * 1.2, 1e-9, 'Heavy-handed staff add to it, past what the room takes off');
  const c = F.conditions(s); near(c.keep, (keep(1, 1) + keep(5, 7)) / 2, 1e-9, 'the Ledger counts staff');
});
test('Greasers and Line bosses slow rust on belts; Careless staff speed it up', () => {
  assert.strictEqual(ride(RUSTY, 6).best, 57);
  assert.strictEqual(ride(RUSTY, 6, s => crew(s, 1, 1, 0, [{ k: 'rust', t: 'belt', m: 1 }], null, 1)).best, 58, 'one tile free: five tiles, two points');
  assert.strictEqual(ride(RUSTY, 6, s => crew(s, 8, 2, 3, [{ k: 'rust', t: 'room', m: 0.5 }], null, 1)).best, 59, 'half rate all room: three tiles, a point');
  assert.strictEqual(ride(RUSTY, 5).best, 58);
  assert.strictEqual(ride(RUSTY, 5, s => { for (const x of [1, 2]) crew(s, x, 1, 0, [{ k: 'rp', t: 'lab', m: 0.1 }], { k: 'rust', t: 'belt', m: -1 }, 1); }).best, 57, 'two tiles count double: seven tiles, three points');
});
test('an Air warden clears more smog in their room and a Grid boss gives more mains; the strongest counts', () => {
  const s = rich(2); s.prestige = TOP; s.pressures = null; const air = F.clearing(s), kw = F.mains(s);
  crew(s, 5, 5, 3, [{ k: 'air', t: 'room', m: 0.3 }, { k: 'mains', t: 'room', m: 0.4 }]);
  near(F.clearing(s) - air, F.AIR[0] * F.SMOG.air * 0.3, 1e-9); near(F.mains(s) - kw, F.AIR[0] * F.POWER.mains * 0.4, 1e-9);
  crew(s, 6, 6, 3, [{ k: 'air', t: 'room', m: 0.2 }]); near(F.clearing(s) - air, F.AIR[0] * F.SMOG.air * 0.3, 1e-9, 'one per room');
  crew(s, 2, 2, 4, [{ k: 'air', t: 'room', m: 0.2 }], null, 1);
  near(F.clearing(s) - air, (F.AIR[0] * 0.3 + F.AIR[1] * 0.2) * F.SMOG.air, 1e-9, 'each room its own');
  near(F.clearing(s, undefined, null), air, 1e-9);
  s.smog = 1.5 * air; const sim = F.createSim(s); sim.step();
  near(sim.share, F.levyOf(s.smog, F.clearing(s)), 0.01, 'the levy counts the wardens');
});
// Does this member of staff fit the level: every perk and flaw in play, whole-room perks only for Epic and up,
// no flaw below prestige 1, and none working against their own perks?
function fits(s, a) {
  const on = e => !!e && (!e[4] || F.inPlay(s, e[4]));
  for (const p of a.perks) {
    const e = F.PERKS.find(x => x[0] === p.k && x[1] === p.t);
    if (!on(e) || (p.t === 'room' && a.rar < F.ROOM_RAR)) return `${a.name}: ${p.k}/${p.t} at prestige ${F.level(s)}`;
  }
  if (!a.flaw) return '';
  if (F.level(s) < F.FLAW.from) return `${a.name}: a flaw at prestige ${F.level(s)}`;
  if (!on(F.flawOf(a.flaw)) || a.perks.some(p => F.clash(p, a.flaw))) return `${a.name}: ${F.flawTitle(a.flaw)} at prestige ${F.level(s)}`;
  return '';
}
test('new staff only ever have perks and flaws that are in play at their level', () => {
  for (let L = 0; L <= TOP + 1; L++) {
    const s = rich(); s.prestige = L; s.pressures = null; const rng = seeded(L + 2), flaws = new Set();
    for (let k = 0; k < 600; k++) for (let rar = 0; rar < F.RARITY.length; rar++) {
      const a = F.makeStaff(s, rar, rng), bad = fits(s, a);
      assert(!bad, bad);
      if (a.flaw) flaws.add(F.flawTitle(a.flaw));
    }
    if (L === 1) assert.deepStrictEqual([...flaws].sort(), ['Butterfingers', 'Chatterbox', 'Damper', 'Draughty', 'Litterer', 'Pricey', 'Pushover', 'Sloppy', 'Slowcoach'], 'prestige 1: only purity\'s flaws, the general ones, those of the depots and heat cores it has, and (with Troubleshooting known) Butterfingers');
  }
});
test('perks and flaws of pressures that are off go dormant: no effect, no wage, and back with the pressure', () => {
  const s = rich(); s.prestige = TOP; s.pressures = null; const rng = seeded(9);
  for (let k = 0; k < 40; k++) s.staff.push(F.makeStaff(s, k % F.RARITY.length, rng));
  const smoky = { id: 500, name: 'Smoky', title: 'Steward', rar: 3, look: 1, paid: 9, perks: [{ k: 'smog', t: 'all', m: 0.6 }, { k: 'speed', t: 'smelt', m: 0.4 }], flaw: { k: 'power', t: 'all', m: -0.3 } };
  s.staff.push(smoky);
  const before = JSON.parse(JSON.stringify(s.staff));
  F.setLevel(s, 1);
  assert.deepStrictEqual(s.staff, before, 'nobody is rolled again');
  assert(F.dormant(s, smoky.perks[0]) && !F.dormant(s, smoky.perks[1]) && F.dormant(s, smoky.flaw));
  assert(F.wageWeight(smoky, s) < F.wageWeight(smoky, Object.assign({}, s, { pressures: ['purity', 'pollution'] })), 'a dormant perk costs no wage');
  // On the floor: the dormant perk and flaw do nothing, the live perk works.
  s.rooms = [F.emptyRoom(0)]; put(s, 3, 3, 'smelter', E); s.rooms[0][at(3, 2)] = { t: 'staff', sid: 500, d: 0 };
  let m = F.computeMods(s)[0][at(3, 3)];
  assert(m.speed > 0 && m.smog === 0 && m.power === 0, 'only the speed perk counts');
  // A run that starts over with pollution on has the perk working again, as strong as it was.
  hangar(s); s.rooms[0][at(3, 2)] = null;
  const n = F.prestige(s, ['pollution']).state, back = n.staff.find(a => a.id === 500);
  assert.deepStrictEqual(back.perks, smoky.perks); assert(!F.dormant(n, back.perks[0]));
  n.rooms = [F.emptyRoom(0)]; put(n, 3, 3, 'smelter', E); n.rooms[0][at(3, 2)] = { t: 'staff', sid: 500, d: 0 }; // clear the pollution demo line
  m = F.computeMods(n)[0][at(3, 3)]; assert(m.smog > 0 && m.power === 0, 'smog perk back; power flaw still dormant');
  // Below prestige 1 the flaw goes, with the strength it gave (the dev build's level switch).
  F.setLevel(s, 0);
  assert(s.staff.every(a => !a.flaw), 'the base game: no flaws');
  near(smoky.perks[1].m, Math.round(0.4 / F.FLAW.boost * 100) / 100, 1e-9, 'and without the flaw, without its extra strength');
  // Old saves: a whole-room perk below Epic, or an unknown one, is still rolled again as it loads.
  const t = rich(); t.prestige = 1; t.pressures = null;
  t.staff.push({ id: 502, name: 'Fern', title: 'Smelter', rar: 0, look: 1, paid: 0, perks: [{ k: 'air', t: 'room', m: 0.2 }], flaw: { k: 'smog', t: 'all', m: -0.2 } });
  const loaded = F.revive(JSON.parse(JSON.stringify(t))).staff[0];
  assert(loaded.perks[0].t !== 'room'); assert.deepStrictEqual(loaded.flaw, { k: 'smog', t: 'all', m: -0.2 }, 'a dormant flaw is kept');
});
test('flaws and whole-room perks are saved, and a bad flaw makes a bad save', () => {
  const s = rich(); s.prestige = 1; s.pressures = null; const a = F.makeStaff(s, 0, () => 0.01); s.staff.push(a);
  assert(a.flaw);
  const back = F.revive(JSON.parse(JSON.stringify(s)));
  assert.deepStrictEqual(back.staff[0].flaw, a.flaw);
  a.flaw = { k: 'bogus', t: 'seller', m: -1 }; assert.strictEqual(F.revive(JSON.parse(JSON.stringify(s))), null);
  a.flaw = { k: 'value', t: 'seller', m: 'lots' }; assert.strictEqual(F.revive(JSON.parse(JSON.stringify(s))), null);
});
/* ---------- skins: the master dictionary (src/words.js) ---------- */
const SKIN_N = FW.SKINS.length;
// Runs fn with a skin in use, and always goes back to industrial, the skin every other test reads.
const inSkin = (id, fn) => { FW.use(id); try { return fn(); } finally { FW.use('industrial'); } };
// Every table of names, the ids the game has for it, and how many fields each entry gives.
const TABLES = () => ({
  item: [Object.keys(F.ITEMS), 1],
  machine: [Object.keys(F.MACHINES), 1],
  build: [Object.keys(F.BUILD).filter(k => !F.isMachine(k)).concat('exit'), 1], // a lift's exit is part of the lift
  room: [F.ROOMS.slice(0, F.PLOT0).map(def => def.id), 1], // plots borrow their room's name
  research: [F.RESEARCH.map(t => t.id), 1],
  upgrade: [F.REPEAT.map(u => u.id), 2],
  away: [F.AWAY.map(u => u.id), 2],
  milestone: [F.MILESTONES.map(m => m.id), 2],
  level: [F.LEVELS.map(L => L.mech), 5],
  rarity: [F.RARITY.map((_, k) => String(k)), 1],
  tier: [F.TIERS.map((_, k) => String(k)), 1],
  op: [Object.keys(F.OPS), 1],
  group: [F.GROUPS.map(g => g[0]), 3],
  perk: [[...new Set(F.PERKS.map(p => p[0] + ':' + p[1]))], 1],
  flaw: [[...new Set(F.FLAWS.map(f => f[0] + ':' + f[1]))], 1],
  spent: [Object.keys(F.SPENT), 1],
  part: [['research', 'miles', 'goods', 'rooms', 'walls', 'ups', 'tuning', 'night', 'seats'], 1],
});
test('every id has a name in every skin, and every name in the dictionary belongs to something', () => {
  for (const [table, [ids, fields]] of Object.entries(TABLES())) {
    const dict = FW.DICT[table];
    assert.deepStrictEqual(Object.keys(dict).sort(), ids.slice().sort(), `${table}: the dictionary and the game list the same ids`);
    for (const id of ids) {
      const e = dict[id];
      assert.strictEqual(e.length, SKIN_N, `${table}:${id} has a value for each of the ${SKIN_N} skins`);
      for (const v of e) {
        const parts = fields === 1 ? [v] : v;
        assert(Array.isArray(parts) && parts.length === fields, `${table}:${id} gives ${fields} field(s) in every skin`);
        for (const x of parts) assert(typeof x === 'string' && x.trim() && x.split('|').every(y => y.trim()), `${table}:${id}: no empty names`);
      }
    }
  }
  for (const t of ['tab', 'menu', 'tool', 'clue', 'term', 'tutorial']) for (const [id, e] of Object.entries(FW.DICT[t]))
    assert(e.length === SKIN_N && e.every(v => [].concat(v).every(x => typeof x === 'string' && x.trim())), `${t}:${id} has every skin`);
  assert.strictEqual(FW.DICT.money.length, SKIN_N); assert.strictEqual(FW.DICT.rp.length, SKIN_N);
  // Staff names: the same number in every skin, so each industrial name has one in each skin.
  for (const list of FW.DICT.names) assert(list.length === FW.DICT.names[0].length && new Set(list).size === list.length, 'staff names line up and repeat nothing');
});
test('toolbar and tab labels fit their buttons in every skin', () => {
  for (const t of ['tool', 'menu']) for (const [id, e] of Object.entries(FW.DICT[t])) for (const v of e) assert(v.length <= 7, `${t}:${id} "${v}" is too long for a toolbar button`);
  for (const [id, e] of Object.entries(FW.DICT.tab)) for (const v of e) assert(v.length <= 9, `tab:${id} "${v}" is too long for a tab`);
});
test('within a skin no two things share a name', () => {
  const groups = { goods: ['item'], buildings: ['machine', 'build'], rooms: ['room'], research: ['research'], milestones: ['milestone'],
    upgrades: ['upgrade', 'away'], titles: ['perk'], rarities: ['rarity'], tiers: ['tier'], modes: ['op'], mechanics: ['level'] };
  for (let k = 0; k < SKIN_N; k++) for (const [what, tables] of Object.entries(groups)) {
    const seen = new Map();
    for (const t of tables) for (const id of Object.keys(FW.DICT[t])) {
      const n = FW.word(t, id, 0, k).toLowerCase();
      assert(!seen.has(n), `${FW.SKINS[k].id}: "${n}" names both ${seen.get(n)} and ${t}:${id} (${what})`);
      seen.set(n, `${t}:${id}`);
    }
  }
});
test('every token in the code is a word the dictionary has, in every skin', () => {
  const src = ['engine.js', 'ui.js'].map(f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8')).join('\n');
  const tokens = new Set((src.match(/(?<!\$)\{[A-Za-z]\w*(?::[\w*]+)?(?:\/[sla]+)?\}/g) || []));
  assert(tokens.size > 60, 'the interface speaks through the dictionary: ' + tokens.size + ' tokens');
  for (const tok of tokens) for (const sk of FW.SKINS) inSkin(sk.id, () => assert.notStrictEqual(FW.tr(tok), tok, `${tok} is filled in for ${sk.id}`));
  // And every word in `term` is used somewhere, so the dictionary carries nothing dead.
  for (const t of Object.keys(FW.DICT.term)) assert(new RegExp(`\\{${t}[/}]|\\{${t[0].toUpperCase() + t.slice(1)}[/}]`).test(src), `the term "${t}" is used`);
});
test('tokens: capitals, plurals, articles and names, in each skin', () => {
  assert.strictEqual(FW.tr('{Build:split/la} and {belt/s}'), 'A splitter and belts');
  assert.strictEqual(FW.tr('{purchaser/a}, {Machine/s}, {item:lens/sl}'), 'a purchaser, Machines, lenses');
  assert.strictEqual(FW.tr('{nonsense} stays'), '{nonsense} stays', 'an unknown token is left for the tests to catch');
  inSkin('reef', () => assert.strictEqual(FW.tr('{Build:split/la} and {belt/s}, {item:computer/s}'), 'A tee and flumes, Gene banks'));
  inSkin('agrarian', () => assert.strictEqual(FW.tr('{purchaser/a} and {build:lab/sl}'), 'a produce crate and tasting tables'));
  // Names the engine shows read from the dictionary at the moment they are shown.
  inSkin('agrarian', () => {
    assert.strictEqual(F.ITEMS.rocket.n, 'Harvest feast'); assert.strictEqual(F.MACHINES.smelter.n, 'Grist mill'); assert.strictEqual(F.BUILD.smelter.n, 'Grist mill');
    assert.strictEqual(F.ROOMS[3].n, 'Walled garden'); assert.strictEqual(F.LEVELS[0].n, 'Freshness'); assert.strictEqual(F.RARITY[4].n, 'Squire');
    assert.strictEqual(F.GROUPS[2][1], 'Mix'); assert.strictEqual(F.OPS.over.n, 'Rush');
  });
  assert.strictEqual(F.ITEMS.rocket.n, 'Rocket', 'and back');
});
test('refusals come in the skin in use, money and all', () => {
  const s = F.newState(); s.money = 0;
  assert.strictEqual(F.buyRoom(s).err, 'Need $' + F.ROOMS[1].cost);
  inSkin('agrarian', () => assert.strictEqual(F.buyRoom(s).err, `Need £${F.ROOMS[1].cost}`));
  inSkin('reef', () => assert.strictEqual(F.reroll(F.newState()).err, 'Needs Recruitment', 'research named in the reef skin'));
});
test('an educational skin has a true one-line fact for every good, and notes only where the game bends the truth', () => {
  for (const sk of FW.SKINS) {
    const facts = FW.FACTS[sk.id];
    if (!sk.edu) { assert(!facts, `${sk.id} has no facts`); continue; }
    assert.deepStrictEqual(Object.keys(facts.item).sort(), Object.keys(F.ITEMS).sort(), `${sk.id}: a fact for every good`);
    for (const [id, [fact, note]] of Object.entries(facts.item)) {
      assert(/^[^\n]{20,}[.!]$/.test(fact), `${sk.id}: ${id}'s fact is one full line`);
      if (note !== undefined) assert(/^[^\n]{10,}[.!]$/.test(note), `${sk.id}: ${id}'s note is one full line`);
    }
    for (const [t, f] of Object.entries(facts.machine)) assert(F.MACHINES[t] && f[0] === null && /^Game licence: /.test(f[1]), `${sk.id}: ${t} is a machine with a note`);
    inSkin(sk.id, () => assert.strictEqual(FW.fact('item', 'iron_ore'), facts.item.iron_ore, 'fact() reads the skin in use'));
  }
  assert.strictEqual(FW.fact('item', 'iron_ore'), null, 'industrial has none');
});
test('the skin is kept in the save, carries across prestige, and changes nothing else', () => {
  const s = rich(5);
  assert.strictEqual(s.skin, 'industrial', 'a new factory starts industrial');
  assert(!F.skinsOpen(s), 'skins are closed before the first prestige');
  s.skin = 'reef';
  const back = F.revive(JSON.parse(JSON.stringify(s)));
  assert.strictEqual(back.skin, 'reef');
  const plain = JSON.parse(JSON.stringify(s)); delete plain.skin;
  assert.strictEqual(F.revive(plain).skin, 'industrial', 'a save from before skins is industrial');
  assert.strictEqual(F.revive(Object.assign(JSON.parse(JSON.stringify(s)), { skin: 'steampunk' })).skin, 'industrial', 'an unknown skin falls back');
  // The same save in two skins is the same factory: only the field that names the skin differs.
  const a = F.revive(JSON.parse(JSON.stringify(s))), b = inSkin('stardust', () => F.revive(JSON.parse(JSON.stringify(s))));
  assert.deepStrictEqual(a, b, 'loading in another skin changes nothing');
  const next = F.prestige(s, [], 0, true).state;
  assert.strictEqual(next.skin, 'reef', 'the look carries over a fresh start');
  assert(F.skinsOpen(next), 'and every skin opens with the first prestige');
  assert(F.skinsOpen(Object.assign(F.newState(), { prestige: 1, pressures: null })), 'a factory at prestige 1 has skins');
});
test('a new factory picks Foundry Floor, Harvest Home, Greenwood, Living Reef or Stardust; the rest open at prestige 1', () => {
  assert.deepStrictEqual(FW.SKINS.filter(k => k.first).map(k => k.id), ['industrial', 'agrarian', 'forestry', 'reef', 'stardust'], 'the five first skins');
  const s = F.newState();
  assert(!s.chosen, 'a new factory has not picked yet');
  assert(['agrarian', 'industrial', 'forestry', 'reef'].every(id => F.skinOpen(s, id)), 'every first skin is on offer');
  assert(FW.SKINS.every(k => k.first), 'every look in play is a first look: the others are archived');
  notFirst(() => { assert(!F.skinOpen(s, 'stardust'), 'a look that isn\'t a first look is not on offer'); assert.strictEqual(F.chooseSkin(s, 'stardust').err, 'That look opens at prestige 1'); });
  assert.strictEqual(F.chooseSkin(s, 'steampunk').err, 'No such look');
  assert(F.chooseSkin(s, 'agrarian').ok && s.skin === 'agrarian' && !s.chosen, 'trying one on does not settle it');
  assert(F.chooseSkin(s, 'industrial').ok, 'so the other can still be tried');
  assert(F.chooseSkin(s, 'agrarian', true).ok && s.chosen, 'Start settles it');
  assert(F.chooseSkin(s, 'forestry').err.startsWith('Buying a look costs'), 'after that another first skin costs money');
  assert(F.chooseSkin(s, 'industrial').ok && F.chooseSkin(s, 'agrarian').ok, 'but Foundry Floor and the pick are owned');
  assert(F.chooseSkin(s, 'agrarian').ok, 'the skin in use stays open');
  assert(F.revive(JSON.parse(JSON.stringify(s))).chosen, 'the pick is saved');
  const unpicked = F.revive(JSON.parse(JSON.stringify(F.newState())));
  assert(unpicked && !unpicked.chosen, 'a new factory saved before picking still asks');
  const old = JSON.parse(JSON.stringify(rich(5))); delete old.chosen;
  assert(F.revive(old).chosen, 'a factory from before the pick never asks');
  const next = F.prestige(s, [], 0, true).state;
  assert(next.chosen && next.skin === 'agrarian', 'a fresh start keeps the pick and does not ask again');
  next.money = 1e9;
  assert(notFirst(() => ['stardust', 'reef', 'industrial'].every(id => F.chooseSkin(next, id).ok)), 'and every skin opens with it');
  assert(F.setLevel(s, 2, true).state.chosen, 'nor does a fresh factory from the dev tools');
});
test('a look is bought once ($50K, then ×10 a time up to $50M, per run) and owned for good; Foundry Floor is always free', () => {
  const s = F.newState();
  assert(F.chooseSkin(s, 'agrarian').ok && F.chooseSkin(s, 'agrarian', true).ok && s.money === 120 && !s.skinBuys, 'the new-game pick is free');
  assert(F.chooseSkin(s, 'industrial').ok && F.chooseSkin(s, 'agrarian').ok && s.money === 120 && !s.skinBuys, 'Foundry Floor and the pick switch for free');
  assert.strictEqual(F.chooseSkin(s, 'forestry').err, 'Buying a look costs ' + FW.cash(5e4), 'refused without the money');
  assert(s.skin === 'agrarian' && s.money === 120 && !s.legacy.skinWarned, 'and nothing changes');
  s.money = 1e9;
  notFirst(() => assert.strictEqual(F.chooseSkin(s, 'stardust').err, 'That look opens at prestige 1', 'at prestige 0 only the first looks'));
  const paid = [];
  for (const id of ['forestry', 'reef', 'industrial', 'forestry', 'agrarian', 'stardust']) {
    const before = s.money; assert(F.chooseSkin(s, id).ok && s.skin === id); paid.push(before - s.money);
  }
  assert.deepStrictEqual(paid, [5e4, 5e5, 0, 0, 0, 5e6], 'the price ladder, and owned looks free');
  assert.strictEqual(s.spent.look, 5e4 + 5e5 + 5e6, 'spent as its own kind in the ledger');
  assert(F.SPENT.look, 'which has a name');
  assert(s.legacy.skinWarned, 'the first purchase is remembered');
  const r = F.revive(JSON.parse(JSON.stringify(s)));
  assert(r.skinBuys === 3 && r.legacy.skinWarned && ['agrarian', 'forestry', 'reef', 'stardust'].every(id => r.legacy.looks.includes(id)), 'all three are saved');
  const old = JSON.parse(JSON.stringify(rich(5))); delete old.skinBuys; delete old.legacy.skinWarned; delete old.legacy.looks;
  old.skin = 'reef'; old.legacy.runs = [{ level: 0, earned: 1, rp: 1, born: 0, end: 1, share: 0, skin: 'forestry' }];
  const o = F.revive(old); assert(o.skinBuys === 0 && o.legacy.skinWarned === false, 'an old save loads with neither');
  assert.deepStrictEqual(o.legacy.looks.sort(), ['forestry', 'reef'], 'and owns the looks it has played in');
  const next = F.prestige(s, [], 0, true).state;
  assert(next.skinBuys === 0 && F.skinCost(next) === 5e4, 'the ladder starts again each run');
  assert(next.legacy.skinWarned, 'the confirm is asked once ever');
  { const m = next.money; assert(F.chooseSkin(next, 'reef').ok && next.money === m, 'owned looks stay owned after a fresh start'); }
  next.money = 1e9;
  assert(FW.SKINS.every(k => F.skinOpen(next, k.id)), 'at prestige 1 every look can be bought');
  assert(FW.SKINS.every(k => F.chooseSkin(next, k.id).ok) && next.money === 1e9, 'every look is owned by now: switching costs nothing');
});
test('staff keep industrial names and titles in the save, whatever the skin, and show the skin\'s', () => {
  const s = rich(); s.prestige = 3; s.pressures = null;
  const made = inSkin('reef', () => Array.from({ length: 40 }, (_, k) => F.makeStaff(s, k % 5, seeded(k + 1))));
  for (const a of made) {
    assert(FW.DICT.names[0].includes(a.name), `${a.name} is an industrial name`);
    assert.strictEqual(a.title, FW.canon('perk', a.perks[0].k + ':' + a.perks[0].t), 'the title kept is industrial');
  }
  const a = made[0], k = FW.DICT.names[0].indexOf(a.name);
  inSkin('forestry', () => {
    assert.strictEqual(FW.staffName(a.name), FW.DICT.names[2][k], 'shown by the same place in the forestry list');
    assert.strictEqual(F.staffTitle(a), FW.DICT.perk[a.perks[0].k + ':' + a.perks[0].t][2].split('|')[0]);
  });
  assert.strictEqual(FW.staffName('Somebody'), 'Somebody', 'a name no list has shows as it is');
});
test('prestige levels are balanced: purity speeds a strong player up, each later mechanic takes its level\'s gains back', () => {
  const { pace } = require('../tools/pacing.js');
  const DAY = 86400, at = (r, id) => { const e = r.events.find(x => x.id === id); return e ? e.t : Infinity; };
  const runs = [0, ...F.LEVELS.map((_, k) => k + 1)].map(L => pace({ prestige: L, until: 'Hangar' })), t = runs.map(r => at(r, 'Hangar'));
  console.log(`   the Hangar at ${t.map(x => (x / DAY).toFixed(1)).join(', ')} days at prestige 0 to ${F.LEVELS.length}`);
  F.LEVELS.forEach((L, k) => {
    const ratio = t[k + 1] / t[k];
    if (L.mech === 'purity') assert(ratio > 0.6 && ratio < 1, `purity, speed and a kept star make prestige ${k + 1} quicker, not trivial: ${ratio.toFixed(2)}`);
    // 1.5: Hangar times snap to sessions, so one level landing a session sooner (prestige 2 with crates) reads as a big step.
    else assert(ratio > 0.85 && ratio < 1.5, `${L.n} costs about what prestige ${k + 1}'s speed and star give: ${ratio.toFixed(2)}`);
  });
  // Each pressure alone at prestige 1 is quicker than a first run, but not trivial (all five at prestige 5 is runs[5]).
  const alone = F.LEVELS.map(L => at(pace({ prestige: 1, pressures: [L.mech], until: 'Hangar' }), 'Hangar') / t[0]);
  console.log(`   each pressure alone at prestige 1: the Hangar at ${alone.map(x => x.toFixed(2)).join(', ')} of a first run's time`);
  // <= 1: times snap to sessions, and vents alone can miss one by minutes and land in the first run's session.
  alone.forEach((x, k) => assert(x > 0.6 && x <= 1, `${F.LEVELS[k].n} alone at prestige 1: ${x.toFixed(2)}`));
  const two = runs[SMOGGY];
  assert(at(two, 'scrubbing') > at(two, 'Annex') && at(two, 'scrubbing') < at(two, 'Foundry'), 'scrubbers come in the mid game');
  // At the gate there is still plenty left to find, so playing on is a real choice.
  const left = F.prestigeInfo(runs[0].s);
  assert(left.ready && left.goods >= 8 && left.ideas >= 8, `still to find at the Hangar: ${left.goods} goods, ${left.ideas} ideas`);
});
test('a strong player still has away upgrades left at the Mill', () => {
  const { pace } = require('../tools/pacing.js');
  const mill = pace({ until: 'Mill' });
  assert(mill.events.some(e => e.id === 'Mill'));
  for (const u of F.AWAY) assert(mill.s.away[u.id] < u.max, u.n + ' is not maxed at the Mill');
});
test('a strong player takes about a month and a half to get everything, each room longer than the last', () => {
  const { pace } = require('../tools/pacing.js');
  const r = pace(), at = id => { const e = r.events.find(x => x.id === id); return e ? e.t : Infinity; }, DAY = 86400;
  const rooms = F.ROOMS.slice(1, F.BUYABLE).map(def => at(def.n));
  console.log('   rooms at ' + rooms.map(t => (t / DAY).toFixed(1)).join(', ') + ' days; everything at ' + (at('all') / DAY).toFixed(1) + ' days');
  assert(rooms[0] < 3600, 'the Annex comes within the first hour');
  for (let k = 2; k < rooms.length; k++) assert(rooms[k] - rooms[k - 1] > rooms[k - 1] - rooms[k - 2], `waiting for the ${F.ROOMS[k + 1].n} should take longer than for the ${F.ROOMS[k].n}`);
  assert(at('rocketry') > 14 * DAY, 'rockets are a late-game good');
  // The Megaworks come after the last room and add a few days; the model doesn't count what heat cores and the 3×3s give back.
  assert(at('all') > 24 * DAY && at('all') < 45 * DAY, 'everything in about a month and a half, not ' + (at('all') / DAY).toFixed(1) + ' days');
});
test('each pressure\'s demo line runs and earns, alone and with every pressure on', () => {
  const ALL = F.LEVELS.map(L => L.mech);
  for (const m of ALL.filter(k => F.DEMOS[k])) for (const on of [[m], ALL]) {
    const s = unheld(F.newState()); s.pressures = on; s.legacy.demos = Object.fromEntries(ALL.filter(k => k !== m).map(k => [k, 1])); // only this one is new
    const placed = F.demo(s); F.ventStart(s); // as a fresh run does: with vents on, the first vent and its pipes, under the starter line
    assert.deepStrictEqual(Object.keys(placed), [m]);
    for (let x = 1; x <= 5; x++) s.rooms[0][at(x, 1)] = null; // without the starter line, every sale is the demo's
    const sim = F.createSim(s); sim.run(300);
    assert(sim.earned > 150, `${m} (${on.length} on) earns: ${sim.earned}`);
    assert.strictEqual(s.tips[m], 0, 'its topic starts');
    for (const e of F.DEMOS[m].cells) { const c = s.rooms[0][at(placed[m][0] + e.dx, placed[m][1] + e.dy)]; assert(c && c.t === e.t && c.paid === 0, `${m}: ${e.t} laid free`); }
  }
  // Charters has nothing to lay on the floor (it lives in the Journal): its topic starts, and no line is laid.
  const ch = F.newState(); ch.pressures = ['charters']; ch.legacy.demos = {};
  assert.deepStrictEqual(F.demo(ch), {}); assert.strictEqual(ch.tips.charters, 0); assert(ch.legacy.demos.charters);
  // What each one starts with: a better contract, a forced trip, wear and gears in the depot, scrap value nothing.
  const s = F.newState(); s.pressures = ALL; s.legacy.demos = {};
  const p = F.demo(s), c = (m, dx, dy) => s.rooms[0][at(p[m][0] + dx, p[m][1] + dy)];
  assert.strictEqual(c('purity', 0, 0).g, 1);
  assert(F.tripped(c('power', 2, 0)), 'the power demo\'s smelter starts tripped');
  assert(F.reboot(s, 0, at(p.power[0] + 2, p.power[1])).ok, 'and Reboot starts it');
  assert.strictEqual(c('wear', 2, 0).wr, 0.6); assert(c('wear', 2, 1).fx > 0);
  const before = s.money; assert(F.remove(s, 0, at(p.purity[0], p.purity[1])).ok); assert.strictEqual(s.money, before, 'removing a demo building refunds nothing');
});
test('demos come once per pressure, several new ones stack in the Garage, and the rest wait', () => {
  const s = F.newState(); s.legacy.demos = {}; s.pressures = ['pollution', 'wear', 'rust'];
  const p = F.demo(s);
  assert.deepStrictEqual(Object.keys(p).sort(), ['pollution', 'rust', 'wear'], 'three new at once all fit');
  const tiles = new Set();
  for (const m in p) for (const e of F.DEMOS[m].cells) { const i = at(p[m][0] + e.dx, p[m][1] + e.dy); assert(!tiles.has(i), 'no overlap'); tiles.add(i); assert(p[m][1] + e.dy >= 3, 'clear of the starter line'); }
  const two = F.newState(); two.legacy.demos = {}; two.pressures = ['purity', 'power'];
  const q = F.demo(two); assert.deepStrictEqual(Object.keys(q), ['purity', 'power']); assert(q.power[1] - q.purity[1] >= 2, 'a row apart when there is room');
  const all = F.newState(); all.legacy.demos = {}; all.pressures = F.LEVELS.map(L => L.mech);
  const r = F.demo(all); assert(!r.rust && !all.legacy.demos.rust, 'one that doesn\'t fit waits for a later run');
  // Through real fresh starts: prestige 1 lays purity, prestige 2 only pollution, and the next run at 2 nothing.
  let t = F.newState();
  t = F.prestige(t, ['purity'], 0, true).state; assert.deepStrictEqual(Object.keys(t.demoAt), ['purity']);
  t = F.prestige(t, ['purity', 'pollution'], 0, true).state; assert.deepStrictEqual(Object.keys(t.demoAt), ['pollution']);
  t = F.setLevel(t, 2, true, 0).state; assert.deepStrictEqual(t.demoAt, {}, 'never again'); assert.strictEqual(t.rooms[0].filter(Boolean).length, 5);
  const back = F.revive(JSON.parse(JSON.stringify(t))); assert.deepStrictEqual(back.legacy.demos, { purity: 1, pollution: 1 });
  // A factory from before demos has had the pressures below its level and those it plays under.
  const old = JSON.parse(JSON.stringify(F.newState())); old.prestige = 3; delete old.legacy.demos;
  assert.deepStrictEqual(Object.keys(F.revive(old).legacy.demos), ['purity', 'pollution', 'power']);
});
test('labs and staff topics start once as they open, with one reminder each if left unused', () => {
  const s = F.newState();
  assert.deepStrictEqual(F.nudges(s), []); assert.strictEqual(s.tips.labs, undefined);
  s.mile.black = 1; F.nudges(s); assert.strictEqual(s.tips.labs, 0, 'labs open: the topic starts');
  s.tick += F.NUDGE / F.DT - 1; assert.deepStrictEqual(F.nudges(s), []);
  s.tick += 1; assert.deepStrictEqual(F.nudges(s), ['labs']); s.tick += 1e5; assert.deepStrictEqual(F.nudges(s), [], 'once');
  s.mile.payroll = 1; F.nudges(s); s.hires = 1; s.tick += 1e5; assert.deepStrictEqual(F.nudges(s), [], 'no reminder after a hire');
  // Read to the end, a topic stays read in later runs; half-read, it starts again when its thing next opens.
  s.tips.labs = F.TIP_DONE; s.tips.staff = 1;
  const next = F.prestige(s, ['purity'], 0, true).state;
  assert.strictEqual(next.tips.labs, F.TIP_DONE); assert.strictEqual(next.tips.staff, undefined); assert.strictEqual(next.tips.purity, 0);
  next.mile.black = 1; F.nudges(next); assert.strictEqual(next.tips.labs, F.TIP_DONE, 'not shown twice');
  // Show the tutorial again: every topic whose thing is open now starts over.
  F.replayTips(next); assert.deepStrictEqual(next.tips, { labs: 0, purity: 0 });
  assert.deepStrictEqual(F.revive(JSON.parse(JSON.stringify(next))).tips, { labs: 0, purity: 0 });
  // A factory from before topics has seen what is open.
  const old = JSON.parse(JSON.stringify(next)); delete old.tips;
  assert.deepStrictEqual(F.revive(old).tips, { labs: F.TIP_DONE, purity: F.TIP_DONE });
});

/* ---------- charters ---------- */
const chartered = (rooms = 1) => { const s = rich(rooms); s.prestige = 6; s.pressures = ['charters']; s.charter = null; return s; };
test('a run with Charters on starts held: no charter, three on offer, and the floor waiting for a first pick', () => {
  const off = F.newState(); assert.strictEqual(F.charterOf(off), null); assert.strictEqual(F.charterNow(off).length, 0); assert(!F.held(off)); assert.strictEqual(F.charterPhase(off), null);
  const s = chartered(), c = F.charterOf(s);
  assert.strictEqual(c.now, null); assert.strictEqual(c.offer.length, 3); assert.strictEqual(c.len, 3);
  assert(F.held(s)); assert.strictEqual(F.charterPhase(s), 'held');
  for (const list of c.offer) {
    assert.strictEqual(list.length, 2, 'two clauses in the Garage');
    assert.strictEqual(list.filter(x => x.m > 0).length, 1); assert.strictEqual(list.filter(x => x.m < 0).length, 1);
  }
  // Held, nothing runs, the clock doesn't start, and time away pays nothing.
  dig(s, 0, 0, E); put(s, 1, 0, 'smelter', E); put(s, 2, 0, 'seller', 0);
  const left = c.left, tick = s.tick; F.createSim(s).run(120);
  assert.strictEqual(s.earned, 0); assert.strictEqual(s.tick, tick); assert.strictEqual(c.left, left);
  const away = F.awayGain(s, 3600, { money: 5, wages: 0, rp: 2, fees: 0, tallies: {} });
  assert.strictEqual(away.money, 0); assert.strictEqual(away.rp, 0);
  s.owed = 3600; F.collectOwed(s, false, { money: 5, wages: 0, rp: 2, fees: 0, tallies: {} }); assert(F.held(s), 'still waiting after time away');
  const back = F.revive(JSON.parse(JSON.stringify(s)));
  assert.deepStrictEqual(back.charter, s.charter, 'saves keep the offer: reloading never rerolls');
  const bad = JSON.parse(JSON.stringify(s)); bad.charter = { now: 'x', left: -1 };
  assert.strictEqual(F.revive(bad).charter, null, 'a broken one is dropped and made anew');
  const long = JSON.parse(JSON.stringify(s)); long.charter.len = 9; assert.strictEqual(F.revive(long).charter, null, 'no length past 6 hours');
  const older = JSON.parse(JSON.stringify(s)); delete older.charter.term; delete older.charter.len;
  const o = F.revive(older).charter; assert(o.term === F.CHARTER.term && o.len === 3, 'a save from before lengths gets the default');
  assert(F.pickCharter(s, 0).ok); assert(!F.held(s)); F.createSim(s).run(120); assert(s.earned > 0, 'the first pick starts the floor');
});
test('charters grow with the rooms: 2 more clauses a room up to 10, at least one demerit, no repeats, only what is open', () => {
  const rng = seeded(11);
  for (let rooms = 1; rooms <= 8; rooms++) {
    const s = chartered(rooms); s.pressures = F.LEVELS.map(L => L.mech); s.made.gear = 1; s.made.iron_ingot = 1;
    for (let k = 0; k < 3; k++) s.staff.push(F.makeStaff(s, k, rng));
    for (let n = 0; n < 40; n++) {
      const list = F.rollCharter(s, rng), keys = list.map(c => c.k + '|' + c.t);
      assert.strictEqual(list.length, Math.min(10, 2 * rooms), `${rooms} rooms`);
      assert(list.some(c => c.m < 0) && list.some(c => c.m > 0), 'boons and at least one demerit');
      assert.strictEqual(new Set(keys).size, keys.length, 'no two clauses on the same thing');
      for (const c of list) {
        if (c.t.startsWith('room:')) assert(+c.t.slice(5) < s.rooms.length && s.rooms.length > 1, 'only rooms owned');
        if (c.t.startsWith('ore:')) assert(F.oreList(s).includes(c.t.slice(4)), 'only ores open');
        if (c.k === 'cost' && c.t === 'build') assert(c.m < 0, 'building prices only ever rise');
        if (c.m < 0 && ['speed', 'value', 'rp'].includes(c.k)) assert(c.m >= -F.CHARTER.cap);
        assert(typeof F.clauseText(c) === 'string' && !/\{|undefined|NaN/.test(F.clauseText(c)), F.clauseText(c));
      }
    }
  }
  const plain = chartered(5); plain.pressures = ['charters'];
  for (let n = 0; n < 200; n++) for (const c of F.rollCharter(plain, rng)) assert(!['purity', 'smog', 'air', 'power', 'gen', 'wear', 'rust'].includes(c.k), 'no clause on a pressure that is off');
  // Early charters lean to demerits; by the Hangar they even out.
  const lean = rooms => { const s = chartered(rooms); let good = 0, bad = 0; for (let n = 0; n < 300; n++) for (const c of F.rollCharter(s, rng)) if (c.m > 0) good += c.m; else bad -= c.m; return bad / good; };
  const early = lean(1), late = lean(5);
  assert(early > 1.5, `the Garage's demerits weigh more: ${early.toFixed(2)}`); assert(late > 0.8 && late < 1.25, `even at the Hangar: ${late.toFixed(2)}`);
});
test('picking, the term, the lapse, and the penalty: the old charter ends, half speed and half worth', () => {
  const s = chartered(); let c = F.charterOf(s); s.made.gear = 1;
  put(s, 1, 0, 'smelter', E);
  const pick = [{ k: 'speed', t: 'smelter', m: 0.5 }, { k: 'value', t: 'good:gear', m: -0.7 }, { k: 'cost', t: 'research', m: 0.2 }];
  c.offer[0] = pick; assert(F.pickCharter(s, 0).ok);
  assert.strictEqual(c.term, F.CHARTER.term); assert.strictEqual(c.left, F.CHARTER.term + F.CHARTER.grace); assert.strictEqual(c.offer, null); assert.strictEqual(F.charterNow(s), pick);
  assert.strictEqual(F.charterPhase(s), 'term');
  assert(!F.pickCharter(s, 1).ok, 'nothing on offer during the term');
  F.fastForward(s, F.CHARTER.term + 1, { money: 0, wages: 0, rp: 0, tallies: Object.fromEntries(['made', 'sales', 'study', 'jammed'].map(k => [k, {}])), best: 0 });
  c = F.charterOf(s);
  assert.strictEqual(F.charterPhase(s), 'lapsed'); assert(!F.penalized(s));
  assert(c.offer && c.offer.length === 3, 'a new offer opens when the term is up'); assert.strictEqual(F.charterNow(s), pick, 'the old charter holds while the pick is due');
  const big = F.RESEARCH.find(t => t.cost > 1e5), v = F.saleValue(s, 'gear', 50, null), k = F.clock(s), idea = F.ideaCost(s, big);
  near(F.computeMods(s)[0][at(1, 0)].speed, 0.5, 1e-9);
  F.charterPass(s, F.CHARTER.grace);
  assert.strictEqual(F.charterPhase(s), 'penalty'); assert(F.penalized(s));
  assert.strictEqual(F.charterNow(s).length, 0, 'at the penalty the old charter ends');
  assert(!F.computeMods(s)[0][at(1, 0)], 'its clauses leave the buildings');
  near(F.clock(s) / k, 0.5, 1e-9, 'half speed');
  near(F.saleValue(s, 'gear', 50, null) / v, 0.5 / 0.3, 1e-9, 'half worth, without the 70% demerit');
  near(F.ideaCost(s, big) / idea, 1 / 0.8, 1e-4, 'research back to its price');
  assert(F.pickCharter(s, 2).ok); assert.strictEqual(F.charterPhase(s), 'term'); assert(!F.penalized(s)); near(F.clock(s), k, 1e-9, 'picking ends it');
});
test('with research the next charter runs 2 to 6 hours; the penalty still comes 3 hours after it lapses', () => {
  const s = chartered(); const c = F.charterOf(s); delete s.research.terms;
  assert(!F.setCharterLen(s, 5).ok, 'not before the research');
  s.research.terms = true;
  for (const h of [1, 7, 2.5, '4']) assert(!F.setCharterLen(s, h).ok, 'not ' + h);
  assert(F.setCharterLen(s, 5).ok); assert(F.pickCharter(s, 0).ok);
  assert.strictEqual(c.term, 5 * 3600); assert.strictEqual(c.left, 5 * 3600 + F.CHARTER.grace);
  assert(F.setCharterLen(s, 2).ok); assert.strictEqual(c.term, 5 * 3600, 'the charter in force keeps its length');
  F.charterPass(s, 5 * 3600); assert.strictEqual(F.charterPhase(s), 'lapsed');
  F.charterPass(s, F.CHARTER.grace - 1); assert.strictEqual(F.charterPhase(s), 'lapsed'); F.charterPass(s, 1); assert.strictEqual(F.charterPhase(s), 'penalty');
  assert(F.pickCharter(s, 0).ok); assert.strictEqual(c.term, 2 * 3600);
  const plain = rich(); assert(!F.setCharterLen(plain, 4).ok); assert(!F.ideas(plain).some(t => t.id === 'terms'), 'the research exists only with Charters on');
});
test('one reroll of each offer, more with research', () => {
  const s = chartered(); F.charterOf(s); delete s.research.negotiation; delete s.research.lobbying;
  const first = JSON.stringify(s.charter.offer);
  assert(F.rerollCharter(s).ok); assert.notStrictEqual(JSON.stringify(s.charter.offer), first);
  assert(!F.rerollCharter(s).ok, 'one only');
  s.research.negotiation = true; assert.strictEqual(F.rerollsOf(s), 2); assert(F.rerollCharter(s).ok);
  s.research.lobbying = true; assert.strictEqual(F.rerollsOf(s), 3);
  const plain = rich(); plain.research.negotiation = true; assert.strictEqual(F.rerollsOf(plain), 1, 'the techs exist only with Charters on');
});
test('clauses reach buildings, goods, prices, wages and staff, and show in Inspect', () => {
  const s = chartered(3), c = F.charterOf(s); s.made.gear = 1;
  dig(s, 0, 0, E); put(s, 1, 0, 'smelter', E); put(s, 2, 0, 'seller', 0); put(s, 3, 0, 'press', E);
  const base = { craft: F.craftRate(s, 'smelter', null), gear: F.saleValue(s, 'gear', 50, null), plate: F.saleValue(s, 'plate', 50, null), price: F.price(s, 'press'),
    room: F.roomCost(s, 3), idea: F.ideaCost(s, F.RESEARCH[0]) };
  c.offer[0] = [{ k: 'speed', t: 'smelter', m: 0.5 }, { k: 'speed', t: 'room:0', m: -0.2 }, { k: 'value', t: 'good:gear', m: 0.3 }, { k: 'cost', t: 'build', m: -0.25 },
    { k: 'cost', t: 'room', m: 0.1 }, { k: 'cost', t: 'research', m: -0.5 }, { k: 'belt', t: 'belt', m: 0.2 }];
  assert(F.pickCharter(s, 0).ok);
  const mods = F.computeMods(s), sm = mods[0][at(1, 0)], pr = mods[0][at(3, 0)], buyer = mods[0][at(0, 0)];
  near(sm.speed, 0.3, 1e-9, 'smelters +50%, everything in the Garage −20%'); near(pr.speed, -0.2, 1e-9); near(buyer.speed, -0.2, 1e-9);
  assert(sm.by.every(b => b.charter), 'Inspect lists them as the charter\'s');
  near(F.saleValue(s, 'gear', 50, null) / base.gear, 1.3, 1e-9); near(F.saleValue(s, 'plate', 50, null), base.plate, 1e-9, 'other goods as they were');
  near(F.price(s, 'press') / base.price, 1.25, 0.01); near(F.roomCost(s, 3) / base.room, 0.9, 0.01); near(F.ideaCost(s, F.RESEARCH[0]) / base.idea, 1.5, 0.05);
  const p = F.project(s); assert(p.money > 0, 'the floor runs under it');
  // Staff: a job's perks stronger, flaws as they were.
  const a = F.makeStaff(s, 2, seeded(3)); s.staff.push(a); s.charter.now = [{ k: 'staff', t: 'job:' + a.perks[0].k + ':' + a.perks[0].t, m: 2 }];
  near(F.staffBoost(s, a), 3, 1e-9);
  s.charter.now = [{ k: 'staff', t: 'rar:' + ((a.rar + 1) % 5), m: 2 }]; near(F.staffBoost(s, a), 1, 1e-9, 'another rarity: no change');
  s.charter.now = [{ k: 'wage', t: 'staff', m: -0.5 }]; const w = F.wageWeight(a, s) * F.wageRate(s) * 1.5; if (w >= F.WAGE.min) near(F.wageOf(s, a), w, 1e-12);
});
test('time away counts toward the charter, and past the penalty pays at the rate measured under it', () => {
  const s = chartered(); F.charterOf(s); s.charter.offer[0] = [{ k: 'speed', t: 'any', m: 0.3 }]; assert(F.pickCharter(s, 0).ok);
  dig(s, 0, 0, E); put(s, 1, 0, 'smelter', E); put(s, 2, 0, 'seller', 0);
  s.charter.left = 3600;
  assert.deepStrictEqual(F.charterAway(s, 3 * 3600), [3600, 7200], 'an hour as now, two under the penalty');
  assert.deepStrictEqual(F.charterAway(s, 1800), [1800, 0]);
  const p = F.project(s), r = F.awayGain(s, 3 * 3600, p);
  assert(r.q.money > 0 && r.q.money < p.money, `the penalty's rate is lower: ${r.q.money} of ${p.money}`);
  near(r.money, (p.money * 3600 + r.q.money * 7200) * r.eff, 1e-6);
  s.owed = 3 * 3600; const before = s.money; F.collectOwed(s, false, p);
  near(s.money - before, r.money, 1e-6, 'what the card says is what is paid');
  assert.strictEqual(F.charterPhase(s), 'penalty', 'the clock ran while away');
  near(F.awayGain(s, 3600, p).money, p.money * 3600 * r.eff, 1e-6, 'already under it, the measured rate shows it');
});
/* ---------- achievements (2026-12-03) ---------- */
const mileOf = id => F.MILESTONES.find(m => m.id === id);
test('the first lift earns Thinking with portals, and the lift sale takes a cent off, refunded as paid, while its setting is on', () => {
  const s = rich(2); delete s.mile.portals; s.sale = true;
  const full = 0.02 * F.ROOMS[1].cost;
  assert(!F.onSale(s) && F.price(s, 'lift', null, 0, 1) === full, 'no sale before it is earned, even with the setting on');
  assert(F.mileShown(s, mileOf('portals')) && !F.discover(s).some(n => n.id === 'portals'));
  let m = s.money; put(s, 0, 0, 'lift', E, { to: 1 }); assert.strictEqual(m - s.money, full);
  assert(F.discover(s).some(n => n.id === 'portals') && F.onSale(s));
  near(F.price(s, 'lift', null, 0, 1), full - 0.01, 1e-9, '$1,999.99 for the Annex lift');
  assert.strictEqual(F.price(s, 'split', null, 0), F.BUILD.split.cost, 'only lifts are on sale');
  m = s.money; put(s, 0, 2, 'lift', E, { to: 1 }); near(m - s.money, full - 0.01, 1e-6);
  m = s.money; assert(F.remove(s, 0, at(0, 2)).ok); near(s.money - m, full - 0.01, 1e-6, 'the refund is what was paid');
  s.sale = false; assert(!F.onSale(s) && F.price(s, 'lift', null, 0, 1) === full, 'the setting turns it off');
  assert.strictEqual(F.revive(JSON.parse(JSON.stringify(s))).sale, false, 'and the save keeps it');
  assert.strictEqual(F.revive(JSON.parse(JSON.stringify(F.newState()))).sale, true, 'on by default');
});
test('each room after the Annex has its achievement, +2% speed, shown once the room before it is owned', () => {
  const s = rich(2), mill = mileOf('room_mill');
  assert(!F.MILESTONES.some(m => m.id === 'room_annex' || m.id === 'room_garage' || m.id === 'room_hidden'));
  assert.strictEqual(F.MILESTONES.filter(m => m.id.startsWith('room_')).length, F.BUYABLE - 2);
  assert(F.mileShown(s, mill) && !F.mileShown(s, mileOf('room_foundry')));
  const b = F.bonuses(s).speed; assert(F.buyRoom(s).ok);
  assert(F.discover(s).some(n => n.id === 'room_mill')); near(F.bonuses(s).speed - b, 0.02, 1e-9);
});
test('Full chain wants every room owned and each next-door pair joined by a lift', () => {
  const s = rich(F.BUYABLE), fc = mileOf('fullchain'); s.money = 1e15; // the far lifts cost billions
  const free = r => s.rooms[r].findIndex(c => !c), lift = (r, to) => assert(F.place(s, r, free(r), { t: 'lift', d: E, to, at: free(to) }).ok, `lift ${r} to ${to}`);
  assert.deepStrictEqual(fc.progress(s), [0, F.BUYABLE - 1]);
  for (let r = 0; r < F.BUYABLE - 2; r++) lift(r, r + 1);
  assert.deepStrictEqual(fc.progress(s), [F.BUYABLE - 2, F.BUYABLE - 1], 'one pair still apart');
  lift(1, 0); assert.strictEqual(fc.progress(s)[0], F.BUYABLE - 2, 'a second lift on a joined pair adds nothing');
  lift(F.BUYABLE - 1, F.BUYABLE - 2); assert.deepStrictEqual(fc.progress(s), [F.BUYABLE - 1, F.BUYABLE - 1], 'joined either way');
  s.mile.estate = 1; assert(F.discover(s).some(n => n.id === 'fullchain')); near(fc.gives.bonus.value, 0.02, 0);
});
test('a look achievement for each look: own the Foundry while using it; nothing but the honour, and no locked look named', () => {
  assert.deepStrictEqual(F.MILESTONES.filter(m => m.id.startsWith('look_')).map(m => m.id.slice(5)), FW.SKINS.map(k => k.id));
  const s = rich(3); s.prestige = 0; s.legacy.runs = []; s.skin = 'agrarian';
  for (const k of FW.SKINS) delete s.mile['look_' + k.id]; s.money = 1e15;
  assert(!F.MILESTONES.some(m => m.id.startsWith('look_') && F.mileShown(s, m)), 'not before the Foundry');
  assert(F.buyRoom(s).ok);
  const shown = F.MILESTONES.filter(m => m.id.startsWith('look_') && F.mileShown(s, m)).map(m => m.id.slice(5));
  assert.deepStrictEqual(shown, FW.SKINS.filter(k => k.first).map(k => k.id), 'prestige 0: only the starting looks');
  const news = F.discover(s).map(n => n.id);
  assert(news.includes('look_agrarian') && !news.includes('look_industrial'));
  assert.deepStrictEqual(mileOf('look_agrarian').gives, {});
  s.prestige = 1; assert(F.mileShown(s, mileOf('look_stardust')), 'every look from prestige 1');
});
test('Red Lining: 95-100% of the power supplied for 10 minutes running, reset by a trip or a drop; it adds 10% to the mains', () => {
  const s = rich(3); s.prestige = POWERED; s.pressures = null; put(s, 1, 1, 'smelter', E);
  const red = mileOf('redline'), sim = F.createSim(s), hold = share => { for (let k = 0; k < 10; k++) { busySmelter(s, 1, 1); s.pw.use = F.supplied(s) * share; sim.step(); } }; // a second at a share
  assert(F.mileShown(s, red));
  for (let k = 0; k < 300; k++) hold(0.97);
  assert(Math.abs(s.red - 300) < 1.5, 'counts seconds: ' + s.red);
  hold(0.9); assert.strictEqual(s.red, 0, 'under 95% starts again');
  for (let k = 0; k < 100; k++) hold(1); assert(s.red > 90);
  F.tripOne(s); assert.strictEqual(s.red, 0, 'a trip starts again');
  hold(1.05); assert.strictEqual(s.red, 0, 'and so does overload');
  for (let k = 0; k < 600; k++) hold(0.96);
  const before = F.mains(s);
  assert(F.discover(s).some(n => n.id === 'redline')); near(F.mains(s) / before, 1.1, 1e-9);
  const back = F.revive(JSON.parse(JSON.stringify(s))); assert(back.red >= 600, 'the timer is in the save');
  const off = rich(3); F.createSim(off).run(30); assert.strictEqual(off.red, 0, 'no power, no timer'); assert(!F.goals(off).includes(red));
});
test('the pin catalogue covers every achievement, including each room and look in the build', () => {
  const A = require('../src/art.js');
  require('../src/art-pins.js');
  assert.deepStrictEqual(Object.keys(A.PINS).sort(), F.MILESTONES.map(m => m.id).sort());
});
test('Hangar finishes stamp the outgoing pressure count and look regardless of the next run', () => {
  const start = F.newState(); start.skin = 'forestry'; hangar(start);
  const first = F.prestige(start, ['power']).state;
  assert.deepStrictEqual(F.prestigePins(first), [[0, 'forestry']], 'generic P');
  F.setLevel(first, 5); first.pressures = ['rust', 'wear', 'power']; first.skin = 'reef'; hangar(first);
  const again = F.prestige(first, ['power','pollution','purity']).state;
  assert.strictEqual(again.prestige, 5);
  assert.strictEqual(again.legacy.runs.at(-1).counted, false, 'three pressures under a five-pressure cap');
  assert.deepStrictEqual(F.prestigePins(again), [[0, 'forestry'], [3, 'reef']]);
  again.skin = 'stardust'; hangar(again);
  const fewer = F.prestige(again, []).state;
  fewer.skin = 'agrarian';
  const abandoned = F.prestige(fewer, ['power']).state;
  assert.deepStrictEqual(F.prestigePins(F.revive(JSON.parse(JSON.stringify(abandoned)))), [[0, 'forestry'], [3, 'stardust']]);
  assert.strictEqual(abandoned.legacy.runs[1].skin, 'reef', 'earlier run history keeps its original look');
});
test('old counted runs use the loaded look once, and an old abandoned run awards no pin', () => {
  const s = F.newState(); s.skin = 'forestry';
  const oldRun = {level: 2, earned: 12, rp: 0, born: 0, end: 4, share: 0.1};
  s.legacy.runs = [oldRun, {...oldRun, level: 4, counted: false}];
  const back = F.revive(s); back.skin = 'agrarian';
  assert.deepStrictEqual(F.prestigePins(F.revive(JSON.parse(JSON.stringify(back)))), [[2, 'forestry']]);
});

/* ---------- Chinese (src/zh.js) ---------- */
require('../src/zh.js');
test('Chinese names everything Foundry Floor and Harvest Home name, with the same fields', () => {
  assert.deepStrictEqual(Object.keys(FW.ZH.looks), ['industrial', 'agrarian']);
  for (const [id, Z] of Object.entries(FW.ZH.looks)) {
    const col = FW.SKINS.findIndex(k => k.id === id);
    for (const [t, v] of Object.entries(FW.DICT)) {
      if (Array.isArray(v)) continue;
      for (const [k, e] of Object.entries(v)) {
        const z = Z[t] && Z[t][k];
        assert(z, `no Chinese for ${id} ${t}.${k}`);
        assert.strictEqual([].concat(z).length, [].concat(e[col]).length, `${id} ${t}.${k}: fields`);
      }
    }
    for (const t in Z) for (const k in Z[t]) assert(FW.DICT[t] && FW.DICT[t][k], `Chinese for nothing: ${id} ${t}.${k}`);
    assert(FW.ZH.rp[id], `${id}: research points`);
  }
  assert.strictEqual(FW.ZH.looks.industrial, FW.ZH.dict);
  assert.strictEqual(FW.ZH.names.length, FW.DICT.names[0].length);
});
test('every Chinese line keeps its holes and tokens fill in', () => {
  for (const [en, zh] of Object.entries(FW.ZH.TEXT)) {
    const holes = s => (s.match(/\{\d\}/g) || []).sort().join();
    assert.strictEqual(holes(zh), holes(en), en);
    for (const [, a, key] of zh.matchAll(FW.TOKEN)) assert(FW.resolve(a, key), `${en}: unknown token in ${zh}`);
  }
});
test('Chinese shows Foundry Floor or Harvest Home, any other look as the first, and puts the chosen one back', () => {
  FW.use('reef');
  assert.strictEqual(FW.setLang('zh'), 'zh');
  assert.strictEqual(FW.skin(), 'industrial');
  FW.use('reef'); assert.strictEqual(FW.skin(), 'industrial'); // a look Chinese doesn't name shows as the first
  assert(!FW.speaks('reef') && FW.speaks('agrarian'));
  FW.use('agrarian'); assert.strictEqual(FW.skin(), 'agrarian');
  assert.strictEqual(F.ITEMS.iron_ore.n, '小麦');
  assert.strictEqual(FW.tr('{Belt/s} only'), '只有车道');
  assert.strictEqual(F.ITEMS.slag.n, '草屑');
  assert.strictEqual(FW.word('upgrade', 'scouts', 1), '库存重抽次数 +1', 'what reads the same in English takes the first look\'s Chinese');
  assert.strictEqual(FW.rpUnit(), '年鉴笔记');
  const hired = F.makeStaff(F.newState(), 0, seeded(7));
  assert(FW.DICT.names[0].includes(hired.name) && hired.title === FW.canon('perk', hired.perks[0].k + ':' + hired.perks[0].t) && /^[A-Za-z ]+$/.test(hired.title), 'a hire in Chinese still saves English');
  assert.strictEqual(FW.english('machine', 'smelter'), 'Grist mill', 'the pixel font gets the look\'s English');
  FW.use('industrial');
  assert.strictEqual(F.ITEMS.iron_ore.n, '铁矿石');
  assert.strictEqual(FW.tr('{Belt/s} only'), '只有传送带');
  assert.strictEqual(FW.tr('Undo (3 of 15)'), '撤销（3/15）'); // a pattern, its holes filled
  assert.strictEqual(FW.tr('Clear goods\nNothing to clear'), '清空货物\n没有可清空的东西'); // line by line
  assert.strictEqual(FW.tr('Not a phrase anyone wrote'), 'Not a phrase anyone wrote'); // unlisted text stays English
  assert.strictEqual(FW.setLang('en'), 'en'); FW.use('reef');
  assert.strictEqual(FW.skin(), 'reef');
  assert.strictEqual(FW.tr('{Belt/s} only'), FW.upperFirst(FW.plural('term', 'belt')) + ' only');
  FW.use('industrial');
});
console.log(passed, 'tests passed');
