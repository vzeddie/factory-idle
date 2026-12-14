/* Foundry Floor pacing model: roughly how long a strong player takes to reach each room, research and milestone,
   and to finish everything. It doesn't lay out a floor. It treats the factory as floor tiles given over to
   product lines, each built in the exact machine ratios its recipes need, and plays a daily schedule of sessions
   with time away in between. Every price, rate and bonus comes from the engine's own tables and functions.

   node tools/pacing.js              a timeline of the main events
   node tools/pacing.js --all        every event, research included
   node tools/pacing.js --prestige 1 the same for a run at prestige level 1 (purity), 2 (and pollution) and so on, with the crew of
                                     the last run kept (3 Legendaries among them) and the level's seed money and RP
   node tools/pacing.js --prestige 1 --pressures power,rust
                                     a run at that level with exactly those pressures on, instead of the level's own
   node tools/pacing.js --every      each pressure alone at prestige 1 (its difficulty stars), then every mix at prestige 5,
                                     by money earned in 20 days against no pressures; takes a few minutes

   The player plays at 2x while it is free (until the Foundry) and at 1x after; it never spends warp.

   With pollution the model player recycles refuse once it can, judges every purchase by what it earns after the
   levy it adds, and covers its lines with the best tier of scrubber whenever that leaves more money (they cost floor
   and fuel), tuning them when the levy they lift pays.

   It is a model, not a forecast: a careful player who lays lines out well, buys whatever pays back fastest, keeps
   labs fed and comes back three times a day. It doesn't learn the game, so the first hours go faster than they
   will for anyone new; after that, waiting for money dominates and the model is closer to the truth. */
'use strict';
const F = require('../src/engine.js');
const Words = require('../src/words.js');
const { ITEMS, MACHINES, BUY_COST, ROOMS, RESEARCH, MILESTONES, REPEAT, AWAY, TUNE } = F;

// With steady production rates and no queues, the model saves optional storage for the completion run after buying the Hangar.
const HANGAR = ROOMS.findIndex(r => r.n === 'Hangar');
const HOUR = 3600, DAY = 24 * HOUR;
// Sessions each day, as [starting hour, hours played]. The first day starts with the last session.
const SCHEDULE = [[7.5, 0.5], [12.5, 0.5], [18, 2]];
const PLAYER = {
  eff: 0.85, // share of the ideal rate a well-laid line achieves (awkward ratios, belts, merges)
  belts: 1, // floor tiles of belt, splitter and seller per machine, beyond the machine itself
  bigBelts: 1.5, // the same for a building bigger than one tile
  build: 8, // floor tiles laid (or relaid) a minute of play: placing, belting and fixing a line takes time
  trickle: 0.5, // goods a second sent to a lab or made on the side to meet a clue
  staff: 0.03, // what each member of staff adds to the floor's output; a Legendary adds `legendBoost`
  legendBoost: 0.08,
  keep: 5, // staff kept, Legendaries included (the rest are let go): each adds `staff` or `legendBoost` and costs its wage
  side: 0.05, // share of the floor given to goods only a milestone wants (robots, drones, reports for labs)
  odds: 0.1, // while saving for something, this share of income goes on odds and ends that count towards finishing
  horizon: 5 * 24 * 3600, // what doesn't pay back within this long isn't worth saving for
  rpDays: 1, // labs get enough of the output to afford the next research within this many days
  rpOdds: 0.25, // while saving for research, this share of research income goes on upgrades
  wages: 0.15, // staff are hired only while their wages stay under this share of sales
  weight: 0.8, legendWeight: 2.5, // the wage weight (see F.wageWeight) of a typical hire and of a Legendary
  assayer: 6, // purity points staff add to purchases once there are any
  ride: 3, // belt tiles a good rides from one machine to the next (rust takes a point every so many)
  crates: 0.9, // share of crates (F.CRATE) opened before they go
  charter: 0.5, // of a charter's lean (demerits past the boons), the share of income it costs, after picking the best of the offer
};

/* The building that makes each good. Blast furnaces and recyclers are second ways to make iron ingots. */
const MAKER = {};
for (const [k, m] of Object.entries(MACHINES)) if (m.out && !m.outs && k !== 'blast' && k !== 'recycler') MAKER[m.out] = k;
const ORES = Object.keys(BUY_COST), KINDS = Object.keys(MACHINES), WASTE = ['slag', 'scrap'];
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const add = (o, k, n) => { o[k] = (o[k] || 0) + n; };
const area = k => { const f = F.FOOT[k]; return f ? f[0] * f[1] : 1; };
const OPEN = ROOMS.map((_, r) => F.emptyRoom(r).filter(c => !c).length);
// The partition stretches of each room, each blasted open as one.
const PARTS = ROOMS.map((def, r) => {
  const s = F.newState(); s.rooms = ROOMS.map((_, k) => F.emptyRoom(k));
  const seen = new Set(), out = [];
  s.rooms[r].forEach((c, i) => {
    if (!c || c.t !== 'partition' || seen.has(i)) return;
    const b = F.blastArea(s, r, i); b.tiles.forEach(j => seen.add(j)); out.push({ r, tiles: b.tiles, cost: b.cost });
  });
  return out;
});
const gapsOf = sch => sch.map(([h, len], k) => ((sch[(k + 1) % sch.length][0] - h - len + 24) % 24 || 24) * HOUR);

/* opts: `days` to play at most; `until`, an event id to stop at (e.g. 'Hangar'); `prestige`, the level to play,
   starting with the last run's crew (P.keep, 3 of them Legendaries: what the model has by the Hangar) on a
   beginner's wage; `pressures`, the pressures on (default: all the level allows). */
function pace(opts = {}) {
  const o = Object.assign({ days: 60, schedule: SCHEDULE, step: 60, player: PLAYER, prestige: 0 }, opts);
  const P = Object.assign({}, PLAYER, o.player);
  const floorOf = k => area(k) + (area(k) > 1 ? P.bigBelts : P.belts);
  const s = F.newState();
  s.rooms = [F.emptyRoom(0)]; s.prestige = o.prestige; s.pressures = o.pressures || null;
  const seed = F.seedOf(o.prestige); s.money += seed.money; s.rp += seed.rp; // a fresh start's seed, not counted as earned
  const grade = {}, bought = {};
  for (const ore of ORES) { grade[ore] = 0; bought[ore] = 0; }
  bought.iron_ore = 1;
  const tiles = { iron_ingot: 5 };
  let free = OPEN[0] - 5, odds = 0, rpOdds = 0, lab = 0, hires = 0, legends = 0, active = 0, now = 0, labor = 0, machines = 0;
  const events = [], done = new Set();
  let wait = 0, legendOdds = 0;
  if (o.prestige) { legends = 3; hires = P.keep; } // every member of staff comes along from the last run
  // Staff kept besides Legendaries: the rest are let go. Wages are a share of sales that grows with the rooms owned.
  const regulars = () => Math.min(hires, P.keep - legends), crew = () => regulars() + legends;
  const wageShare = (more = 0) => F.wageRate(s) * (P.weight * (regulars() + more) + P.legendWeight * legends);
  const spending = {}, spent = (what, n) => add(spending, what.split(' ')[0], n); // where the money went, by kind of purchase
  let stop = false;
  const note = (kind, id, text) => { const key = kind + ':' + id; if (!done.has(key)) { done.add(key); events.push({ t: now, kind, id, text }); if (id === o.until) stop = true; } };

  /* ---- a line of each product, at today's speeds: per good a second, its machines, purchasers and floor ---- */
  let B = F.bonuses(s), cache = null;
  const rideLoss = () => F.mech(s, 'rust') ? P.ride / F.rustTiles(s) : 0; // purity a good loses between stages
  const orePurity = ore => { if (!F.pure(s)) return F.PAR; const [a, b] = F.purityRange(s, grade[ore]); return Math.min(100, (a + b) / 2 + (hires ? P.assayer : 0)); };
  function line(G, memo) {
    if (memo[G]) return memo[G];
    let out;
    // `pos` and `neg`: smog made and taken out for each good a second, by the purchasers and machines at work (pollution only).
    if (WASTE.includes(G)) { // refuse comes off other lines for nothing; it only needs belts
      out = { mach: {}, fl: {}, buy: {}, w: {}, floor: 0.3, by: {}, made: {}, runs: {}, pu: 30, ok: true, pos: 0, neg: 0, kw: 0 };
    } else if (own(BUY_COST, G)) {
      const n = 1 / F.buyRate(s, null);
      out = { mach: {}, fl: {}, buy: { [G]: n }, w: { [G]: 1 }, floor: n * (1 + P.belts), by: {}, made: { [G]: 1 }, runs: {}, pu: orePurity(G), ok: F.oreList(s).includes(G), pos: F.SMOG.buy * n, neg: 0, kw: F.POWER.buy * n };
    } else {
      const k = MAKER[G], m = MACHINES[k];
      if (!k || !F.unlocked(s, k)) return (memo[G] = { ok: false });
      const cycles = 1 / F.makes(m), n = cycles / F.craftRate(s, k, null, B), sm = F.smogOf(k, 'std') * n;
      out = { mach: { [k]: n }, fl: { [k]: n * floorOf(k) }, buy: {}, w: {}, floor: n * floorOf(k), by: {}, made: { [G]: 1 }, runs: { [k]: cycles }, pu: 0, ok: true,
        pos: Math.max(0, sm), neg: Math.min(0, sm), kw: F.drawOf(k) * n };
      let sum = 0, cnt = 0;
      for (const x of m.in) {
        const q = F.need(m, x) * cycles, sub = line(x, memo), arrive = Math.max(0, sub.pu - rideLoss()); // rust on the way in
        if (!sub.ok || arrive < F.minPu(s, k)) return (memo[G] = { ok: false });
        sum += arrive * F.need(m, x); cnt += F.need(m, x);
        for (const f of ['mach', 'fl', 'buy', 'by', 'made', 'runs']) for (const key in sub[f]) add(out[f], key, sub[f][key] * q);
        for (const key in sub.w) add(out.w, key, sub.w[key] * F.need(m, x));
        out.floor += sub.floor * q; out.pos += sub.pos * q; out.neg += sub.neg * q; out.kw += sub.kw * q;
      }
      for (const key in out.w) out.w[key] /= cnt; // purity is the average of what goes in
      out.pu = Math.round(sum / cnt);
      if (m.by) add(out.by, m.by, cycles / m.every);
    }
    return (memo[G] = out);
  }
  const staffBoost = () => 1 + P.staff * regulars() + P.legendBoost * legends;
  /* Charters: the model can't play every random charter, so it takes an average one's cost: its demerits past its boons,
     times P.charter (a narrow clause reaches part of the floor, and the player picks the best of three). It picks at
     once, so never lapses. shortcut: an average, not real clauses; play a sample of rolled charters if play-testing
     finds some much better or worse. */
  const charterKeep = () => { if (!F.mech(s, 'charters')) return 1; const c = F.charterShape(F.roomCount(s)); return 1 - P.charter * c.base * Math.round(c.n / 2) * (c.lean - 1); };
  function measure() {
    B = F.bonuses(s);
    const memo = {}, list = {}, bulk = F.unlocked(s, 'bigsell') ? F.BULK : 1, recycle = F.unlocked(s, 'crusher');
    for (const G of Object.keys(MAKER).concat(ORES)) {
      const l = line(G, memo);
      if (!l.ok) continue;
      const sold = Math.max(0, l.pu - rideLoss()); // rust on the way to the seller or lab
      const cut = F.pure(s) ? 1 : F.worth(sold) / F.worth(F.PAR); // without purity, rust costs value instead (see rustCut)
      let value = F.saleValue(s, G, sold, null, B) * cut;
      for (const x in l.by) value += l.by[x] * F.saleValue(s, x, Math.round(l.pu * 0.6), null, B);
      const study = F.REPORTS.includes(G) && F.unlocked(s, 'center') ? F.CENTER_RP : F.unlocked(s, 'biglab') ? F.BULK : 1;
      const per = P.eff * staffBoost() / l.floor; // goods a second per floor tile
      let price = 0;
      for (const m in l.mach) price += l.mach[m] * F.BUILD[m].cost;
      // Refuse is dumped, the dirtiest thing of all, until slag crushers and recyclers can take it (and take smog out).
      let pos = l.pos, neg = l.neg;
      for (const x in l.by) if (recycle) { const k = x === 'slag' ? 'crusher' : 'recycler'; neg += l.by[x] * (F.SMOG.green[k] / F.craftRate(s, k, null, B) + F.SMOG.sale); } else pos += l.by[x] * F.SMOG.dump;
      const keep = charterKeep();
      list[G] = { l, per, ipt: value * bulk * per * keep, rpt: F.labValue(s, G, sold, null, B) * cut * study * per * keep, cpt: price / l.floor, pos: pos * per, neg: neg * per, kwt: l.kw * per };
    }
    return list;
  }
  const prod = () => cache || (cache = measure());
  const dirty = () => { cache = null; };

  /* ---- pollution: smog from the lines, the air of the rooms, and the levy on sales ---- */
  // Scrubbers of one tier (`scrub` is its kind, or false) cover every line, at a cost in floor: a scrubber and its
  // share of the fuel line and belts for every SCRUB_USE of the tiles its square reaches (edges and overlap waste the
  // rest). The player scrubs with whichever tier open leaves the most money after the levy, or not at all.
  const smoggy = () => F.mech(s, 'pollution'), SCRUB_USE = 0.6;
  const scrubFloor = k => { const n = 2 * (F.SCRUBBERS[k].tier + 1) + 1; return 1.3 / ((n * n - 1) * SCRUB_USE); };
  const spt = (p, scrub) => (p.pos + (1 - lab) * F.SMOG.sale * p.per) * Math.max(0, 1 - B.smog) * (scrub ? 1 - F.scrubCut(s, scrub) : 1) + p.neg; // smog a second per tile
  const roomAir = r => (F.AIR[r] + (s.open[r] ? s.open[r].length : 0)) * (ROOMS[r].outdoor ? F.SMOG.outdoor : 1) * F.SMOG.air * (1 + B.air);
  /* ---- power: what the lines draw, what the mains give, and what makes up the difference ---- */
  // Past the mains the player builds power plants in a planned block, each touching BUNDLE others on average (a long
  // strip two wide), so each makes its tier's bundle bonus that many times over. Each tier open takes PLANT_FLOOR tiles a
  // plant (the plant, its belts and its share of the fuel line) and makes smog where pollution is in play; tier 1 before
  // Alloys burns only what the free coal purchaser brings. Or solar panels (a tile and a bit for every 2 kW), or the
  // floor browns out (and trips): whichever leaves the most output. `pf` is the share of the floor left making goods,
  // `volt` the speed it runs at; dK and dM are more kW drawn and more mains, to judge a purchase.
  const powered = () => F.mech(s, 'power'), SOLAR_FLOOR = 1.2, TRIP_KEEP = 0.93, BUNDLE = 3;
  const PLANT_FLOOR = { gen1: 2, generator: 2.5, gen3: 4 };
  function grid(dK = 0, dM = 0) {
    if (!powered()) return { pf: 1, volt: 1, smog: 0, kw: 0, gen: 0 };
    const list = prod();
    let kw = dK, used = 0;
    for (const G in tiles) if (list[G] && tiles[G]) { kw += tiles[G] * list[G].kwt; used += tiles[G]; }
    kw = Math.max(0, kw) * Math.max(0, 1 - B.power);
    const supply = F.mains(s) + dM, gap = Math.max(0, kw - supply), out = 1 + B.gen;
    // Short of power, machines also trip (F.TRIP): a stopped machine can hold up its whole line, which on test lines
    // cost another 3 to 11% of output on top of the brownout. TRIP_KEEP is what is left.
    const brown = { pf: 1, volt: gap ? supply / kw * TRIP_KEEP : 1, smog: 0, kw, gen: 0 };
    if (!gap) return brown;
    const plants = [brown];
    for (const t of F.PLANT_KINDS) if (F.unlocked(s, t)) {
      const each = F.plantKw(s, t, BUNDLE) * out, coal = t === 'gen1' && !F.oreList(s).includes('coal');
      const n = Math.min(gap / each, coal ? F.buyRate(s, null) * F.BURNERS.gen1.every : Infinity), made = n * each;
      plants.push({ pf: used / (used + n * PLANT_FLOOR[t]), volt: made >= gap - 1e-9 ? 1 : (supply + made) / kw * TRIP_KEEP, smog: smoggy() ? n * F.PLANTS[t].smog : 0, kw, gen: made, plant: t });
    }
    if (F.unlocked(s, 'solar')) { const n = gap / (F.POWER.solar * out); plants.push({ pf: used / (used + n * SOLAR_FLOOR), volt: 1, smog: 0, kw, gen: gap, solar: n }); }
    return plants.reduce((a, b) => b.pf * b.volt > a.pf * a.volt ? b : a);
  }
  /* ---- wear: worn machines, or depots and the floor and goods they take ---- */
  // Without depots every machine runs worn, so each line needs more of them. Or the player keeps every line in
  // repair, at a depot and its share of a line of Shape goods for every 12 tiles (24 with Field crews), each fed the
  // tier its machines' class wants, so they settle at about 5% worn. Whichever leaves more output; `wf` is the share
  // of full output left.
  const DEPOT_FLOOR = 2;
  function wear() {
    if (!F.mech(s, 'wear')) return { wf: 1, kept: false };
    const list = prod(), keep = 1 - F.WEAR.loss * Math.max(0, 1 - B.wear);
    let out = 0, all = 0;
    for (const G in tiles) {
      const p = list[G]; if (!p || !tiles[G]) continue;
      let mfl = 0; for (const k in p.l.fl) mfl += p.l.fl[k];
      out += tiles[G] * p.l.floor / (p.l.floor + mfl * (1 / keep - 1)); all += tiles[G];
    }
    const held = 1 - (1 - keep) * F.WEAR.fix / F.WEAR.rise; // speed kept at the 5% a matched good holds them to
    const worn = all ? out / all : keep, kept = F.unlocked(s, 'depot') ? held / (1 + DEPOT_FLOOR / (F.feature(s, 'crews') ? 24 : 12)) : 0;
    return kept > worn ? { wf: kept, kept: true } : { wf: worn, kept: false };
  }
  /* ---- vents: steam from every room's vents, less what the pipes leak, against what the lines draw ---- */
  // The player pipes every line, PIPE_SHARE of a tile of pipe for every tile of it (a run between two rows of
  // machines), so each pipe tile leaks; the floor then runs at the speed its steam allows (F.steamSpeed), as one
  // network: the model can't see where the vents fell, so it plays as if they were joined for free. dV is more vents.
  const venty = () => F.mech(s, 'vents'), PIPE_SHARE = 0.2;
  function steam(dK = 0, dV = 0) {
    if (!venty()) return { pf: 1, vf: 1 };
    const list = prod();
    let D = dK, used = 0, vents = dV;
    for (const G in tiles) if (list[G] && tiles[G]) { D += tiles[G] * list[G].kwt; used += tiles[G]; }
    for (let r = 0; r < s.rooms.length; r++) if (s.rooms[r].length) vents += F.ventsFor(r);
    const S = Math.max(0, vents * F.VENT.steam * (1 + B.steam) - used * PIPE_SHARE * F.VENT.leak * Math.max(0, 1 - B.leak));
    return { pf: 1 / (1 + PIPE_SHARE), vf: F.steamSpeed(S, Math.max(0, D)) };
  }
  /* The factory's utilities: power and wear, then smog and the levy. `f` is the share of full output left after them
     all. dS and dC are more smog and more air, to judge a purchase; `scrub` holds the scrubber choice fixed. */
  function air(dK = 0, dM = 0, dS = 0, dC = 0, scrub, dV = 0) {
    const g = grid(dK, dM), w = wear(), v = steam(dK, dV), e = g.pf * g.volt * w.wf * v.pf * v.vf;
    if (!smoggy()) return { f: e, L: 0, smog: 0, clear: 1, scrub: false, g, w };
    const list = prod(), clear = F.clearing(s, B) + dC, gross = income();
    const at = sc => {
      let smog = dS; for (const G in tiles) if (list[G] && tiles[G]) smog += tiles[G] * spt(list[G], sc);
      const f = (sc ? 1 / (1 + scrubFloor(sc)) : 1) * e, L = F.levyOf(Math.max(0, smog * f + g.smog), clear);
      return { f, L, smog, clear, scrub: sc, net: gross * f * (1 - L), g, w };
    };
    if (scrub !== undefined) return at(scrub);
    const plain = at(false);
    return F.SCRUB_KINDS.filter(k => F.unlocked(s, k)).map(at).reduce((a, b) => b.net > a.net ? b : a, plain);
  }
  /* What a purchase earns after the levy and power: g more gross income a second, dS more smog, dC more air, dK more
     kW drawn, dM more mains, given the utilities `a` and gross income `inc` as they are. */
  function afterLevy(a, inc, g, dS = 0, dC = 0, dK = 0, dM = 0, dV = 0) {
    const b = air(dK, dM, dS, dC, a.scrub, dV);
    return (inc + g) * b.f * (1 - b.L) - inc * a.f * (1 - a.L);
  }

  /* ---- purchasers: each more of one ore costs 15% more, and joins on the contract the others have ---- */
  function buyerCost(ore, from, to) {
    if (to <= from) return 0;
    let up = 0; for (let g = 0; g < grade[ore]; g++) up += F.upgradeCost(ore, g);
    return BUY_COST[ore] * (Math.pow(1.15, to) - Math.pow(1.15, from)) / 0.15 + up * (to - from);
  }
  function buildCost(G, n) { // n more floor tiles of G
    const p = prod()[G];
    let cost = (p.cpt + 1) * n; // machines, and a dollar a tile of belt
    for (const ore in p.l.buy) cost += buyerCost(ore, bought[ore], bought[ore] + p.l.buy[ore] * n / p.l.floor);
    return cost;
  }
  function build(G, n) {
    const p = prod()[G];
    for (const ore in p.l.buy) bought[ore] += p.l.buy[ore] * n / p.l.floor;
    tiles[G] = (tiles[G] || 0) + n; free -= n; labor -= n;
  }

  /* ---- earnings, and what the factory makes, sells and runs a second ---- */
  function rates() {
    const list = prod();
    let money = 0, rp = 0;
    const made = {}, sold = {}, runs = {}, study = {};
    machines = 0;
    for (const G in tiles) {
      const p = list[G];
      if (!p || !tiles[G]) continue;
      const units = tiles[G] * p.per;
      money += tiles[G] * p.ipt * (1 - lab); rp += tiles[G] * p.rpt * lab;
      for (const x in p.l.made) add(made, x, units * p.l.made[x]);
      for (const x in p.l.by) { add(made, x, units * p.l.by[x]); add(sold, x, units * p.l.by[x]); }
      for (const k in p.l.runs) add(runs, k, units * p.l.runs[k]);
      for (const k in p.l.mach) machines += tiles[G] * p.l.mach[k] / p.l.floor;
      add(sold, G, units * (1 - lab)); add(study, G, units * lab);
    }
    const a = air(), scale = o => { for (const k in o) o[k] *= a.f; }, wages = money * a.f * (1 - a.L) * wageShare(); // staff take their share after the levy
    [made, sold, runs, study].forEach(scale);
    return { money: money * a.f * (1 - a.L), rp: rp * a.f, made, sold, runs, study, wages, levy: money * a.f * a.L, smog: a.smog * a.f, clear: a.clear, scrub: a.scrub,
      kw: a.g.kw, volt: a.g.volt, pf: a.g.pf, solar: a.g.solar || 0, wf: a.w.wf, kept: a.w.kept };
  }

  /* ---- research clues: a trickle of goods sent to a lab, or made on the side ---- */
  function makeable() {
    const have = new Set(F.oreList(s));
    for (let grew = true; grew; ) {
      grew = false;
      for (const [k, m] of Object.entries(MACHINES)) {
        if (!F.unlocked(s, k) || !m.in.every(x => have.has(x))) continue;
        for (const x of [m.out, m.by]) if (x && !have.has(x)) { have.add(x); grew = true; }
      }
    }
    return have;
  }
  // Caches are for a full floor: the model leaves them until after the Hangar. The Megaworks (the heat core and the
  // fixed-port 3×3s) are the endgame: it leaves them until every room is bought.
  const mega = t => t.machines.some(k => F.fixedPorts(k) || k === 'heatcore') || t.feature === 'heat2';
  // The Megaworks, condensers, boosters and waste depots wait for the last room: the model doesn't build them, so its times stay an upper bound.
  const modelResearch = t => mega(t) || t.machines.includes('condenser') || t.machines.some(F.isBooster) || t.machines.some(F.isDump) ? F.roomCount(s) >= F.BUYABLE : F.roomCount(s) > HANGAR || !t.machines.some(F.isCache);
  const pendingResearch = () => RESEARCH.filter(t =>
    modelResearch(t) &&
    F.live(s, t) && (t.room === undefined || F.roomCount(s) > t.room) && !s.research[t.id] && F.reqs(s, t).every(q => s.research[q]));
  function chase(dt) {
    const have = makeable();
    for (const t of pendingResearch()) {
      for (const [kind, item, n] of t.clue) {
        // Even a strong player jams a converter now and then: a few seconds of it, soon after Alloys.
        if (kind === 'jam') { if (F.unlocked(s, 'converter')) s.jammed.converter = Math.min(n, (s.jammed.converter || 0) + P.trickle * dt); continue; }
        // And runs past the mains for a moment, tripping something: Breakers come after Coal power.
        if (kind === 'trip') { s.tripped.smelter = Math.min(n, (s.tripped.smelter || 0) + P.trickle * dt); continue; }
        if (kind === 'scrub') continue; // the scrubbers at work count it (sideRuns)
        if (item === '*' || !have.has(item)) continue;
        const book = s[{ study: 'study', make: 'made', sell: 'sales' }[kind]];
        if ((book[item] || 0) < n) book[item] = Math.min(n, (book[item] || 0) + P.trickle * dt);
      }
    }
  }
  /* Machines no line needs still get run: a strong player tries each one, crushes and recycles the refuse its
     lines make, and washes some ore once it can. */
  function sideRuns(dt, r) {
    for (const k of KINDS) if (F.unlocked(s, k) && (s.runs[k] || 0) < TUNE.after) add(s.runs, k, P.trickle * dt);
    if (r.scrub) { // a scrubber per its share of tiles, burning one fuel every 8 s; what it took out counts toward Scrubber tuning
      const k = r.scrub, cut = F.scrubCut(s, k);
      add(s.runs, k, Object.values(tiles).reduce((a, b) => a + b, 0) * scrubFloor(k) / 1.3 / F.burnTime(s, k) * dt);
      add(s.scrubbed, k, Math.max(0, r.smog) * cut / (1 - cut) * dt);
    }
    if (F.mech(s, 'rust') && rideLoss() < 1) { let n = 0; for (const x in r.sold) n += r.sold[x]; add(s.runs, 'fresh', n * (1 - rideLoss()) * dt); } // goods that lost nothing
    if (r.kept) add(s.runs, 'depot', Object.values(tiles).reduce((a, b) => a + b, 0) / (F.feature(s, 'crews') ? 24 : 12) / F.BURNERS.depot.every * dt); // a depot per 12 tiles, a good each 10 s
    else if (F.mech(s, 'wear') && !s.mile.crewchief) add(s.runs, 'depot', P.trickle * dt); // or a few, fed for Crew chief
    if (F.unlocked(s, 'crusher')) add(s.runs, 'crusher', 0.5 * (r.made.slag || 0) * dt);
    if (F.unlocked(s, 'recycler')) add(s.runs, 'recycler', 0.5 * (r.made.scrap || 0) * dt);
    if (F.unlocked(s, 'washer')) { let ore = 0; for (const x of ORES) ore += r.made[x] || 0; add(s.runs, 'washer', 0.05 * ore * dt); }
  }
  /* Milestones that count goods made or studied get a small side line once they are in sight. */
  const SIDE = { automaton: ['made', 'robot'], workforce: ['made', 'robot'], swarm: ['made', 'drone'], liftoff: ['made', 'satellite'],
    constellation: ['made', 'satellite'], titanic: ['made', 'titanium'], escape: ['made', 'rocket'], program: ['made', 'rocket'],
    armada: ['made', 'rocket'], peer: ['study', 'assay_report'], archivist: ['study', 'dossier'], thinktank: ['study', 'iron_ingot'] };
  function sideGoals(dt) {
    const list = prod(), used = Object.values(tiles).reduce((a, b) => a + b, 0);
    for (const m of F.goals(s)) {
      const goal = SIDE[m.id];
      if (!goal || s.mile[m.id] || !F.mileShown(s, m) || !list[goal[1]]) continue;
      add(s[goal[0]], goal[1], P.side * used * list[goal[1]].per * dt);
      if (goal[0] === 'made') add(s.made, goal[1], 0); // made counts only; selling them is in the line's pay
    }
  }
  /* Milestones that look at the floor see stand-ins: the purchasers on their contracts, and machines kept busy. */
  function syncFloor() {
    // Stand-ins go to rooms, not plots: plots count only for owning them, and spread thin they would hide a room's Flawless.
    const total = s.rooms.reduce((t, cells, r) => t + (cells.length && !F.isPlot(r) ? OPEN[r] : 0), 0), kinds = KINDS.filter(k => F.unlocked(s, k)); // a real chain mixes every kind it has
    s.rooms = s.rooms.map((was, r) => {
      if (!was.length) return was; // the place of a room not owned yet
      const cells = F.emptyRoom(r, s.open[r]), share = F.isPlot(r) ? 0 : OPEN[r] / total;
      // Once every room is bought, a strong player paints the floor left over with belts (Wall to wall; the cost is
      // nothing by then). Stand-ins go past the room's own tiles, where Wall to wall doesn't look.
      if (s.mile.estate && r < F.BUYABLE) cells.forEach((c, i) => { if (!c) cells[i] = { t: 'belt' }; });
      for (const ore of ORES) for (let k = Math.round(Math.ceil(bought[ore] - 1e-9) * share); k > 0; k--) cells.push({ t: 'buyer', g: grade[ore] });
      for (let k = Math.round(machines * share); k > 0; k--) cells.push(Object.assign({ t: kinds[k % kinds.length] || 'smelter', u: 0.97 }, F.mech(s, 'rust') ? { rl: rideLoss() } : {}));
      if (r + 1 < F.roomCount(s)) cells.push({ t: 'lift', to: r + 1 }); // a lift to the next room (Thinking with portals, Full chain): cheap, so free here
      if (r === 0 && F.unlocked(s, 'solar')) for (let k = 0; k < 40; k++) cells.push({ t: 'solar' }); // panels are cheap: a strong player has a field of them
      if (r === 0 && F.mech(s, 'wear') && (wear().kept || !s.mile.overhaul)) for (let k = 0; k < 10; k++) cells.push({ t: 'depot', burn: 1 }); // depots at work, or ten for a while for Overhaul
      return cells;
    });
    s.staff = [...Array(legends)].map((_, k) => ({ id: k, rar: F.RARITY.length - 1, perks: [] }));
    s.flow = s.rooms.map((_, r) => F.flowOK(s, r) ? F.FLAWLESS.hold : 0); // stand-ins hold steady, so a room that passes has passed for long enough
  }

  /* ---- what money can buy, and how fast each pays back ---- */
  function options() {
    const list = prod(), out = [], A = air(), inc0 = income(), sptNow = G => list[G] ? spt(list[G], A.scrub) : 0, kwt = G => list[G] ? list[G].kwt : 0;
    const avail = Object.keys(list).filter(G => list[G].ipt > 0);
    const best = avail.reduce((a, G) => !a || list[G].ipt > list[a].ipt ? G : a, null);
    const used = Object.values(tiles).reduce((a, b) => a + b, 0), chunk = Math.min(labor, Math.max(2, Math.ceil(used * 0.05)));
    if (chunk >= 1 && free > 0.5) for (const G of avail) {
      const n = Math.min(free, chunk);
      out.push({ what: 'build ' + G, cost: buildCost(G, n), gain: n * list[G].ipt * (1 - lab), dS: n * sptNow(G), dK: n * kwt(G), go: () => build(G, n) });
    } else if (chunk >= 1 && best) { // the floor is full: rebuild the poorest line as the best
      const worst = Object.keys(tiles).filter(G => tiles[G] > 0.5).reduce((a, G) => !a || (list[G] ? list[G].ipt : 0) < (list[a] ? list[a].ipt : 0) ? G : a, null);
      if (worst && worst !== best) {
        const n = Math.min(tiles[worst], chunk), was = list[worst] ? list[worst] : { ipt: 0, cpt: 0 };
        out.push({ what: `rebuild ${worst} as ${best}`, cost: Math.max(1, buildCost(best, n) - was.cpt * n), gain: n * (list[best].ipt - was.ipt) * (1 - lab),
          dS: n * (sptNow(best) - sptNow(worst)), dK: n * (kwt(best) - kwt(worst)), go: () => { tiles[worst] -= n; free += n; build(best, n); } });
      }
    }
    const fill = n => best ? { cost: buildCost(best, n), gain: n * list[best].ipt * (1 - lab), dS: n * sptNow(best), dK: n * kwt(best) } : { cost: 0, gain: 0, dS: 0, dK: 0 };
    const k = F.roomCount(s), next = ROOMS[k];
    if (next && F.roomShown(s)) {
      const n = OPEN[k], f = fill(n);
      out.push({ what: 'room', cost: next.cost + f.cost, price: next.cost, gain: f.gain, dS: f.dS, dK: f.dK, dC: roomAir(k), dM: F.AIR[k] * F.POWER.mains, dV: F.ventsFor(k), go: () => { s.rooms[k] = F.emptyRoom(k, s.open[k]); free += n; note('room', next.n, 'Buy the ' + next.n); if (F.mech(s, 'charters')) dirty(); } }); // a charter's size follows the rooms
    }
    // Plots: an open copy of a room owned, bought like a room when its floor pays back.
    // Not before the Hangar: a player going for the next prestige buys the Hangar first, not a plot just short of it.
    if (o.plots !== false && F.roomCount(s) > HANGAR) for (let b = 0; b < F.BUYABLE; b++) {
      const r = F.nextPlot(s, b); if (r < 0) continue;
      const n = OPEN[r], f = fill(n), price = F.roomCost(s, r);
      out.push({ what: 'plot', cost: price + f.cost, price, gain: f.gain, dS: f.dS, dK: f.dK, dC: roomAir(r), dM: F.AIR[r] * F.POWER.mains, dV: F.ventsFor(r), go: () => { while (s.rooms.length < r) s.rooms.push([]); s.rooms[r] = F.emptyRoom(r); free += n; note('plot', ROOMS[r].id, 'Buy ' + ROOMS[r].n); } });
    }
    for (let r = 0; r < s.rooms.length; r++) if (s.rooms[r].length) for (const p of PARTS[r]) {
      if (s.open[r] && s.open[r].includes(p.tiles[0])) continue;
      const f = fill(p.tiles.length);
      out.push({ what: 'blast', cost: p.cost + f.cost, price: p.cost, gain: f.gain, dS: f.dS, dK: f.dK, dM: p.tiles.length * F.POWER.mains, dC: p.tiles.length * roomAir(r) / Math.max(1, F.AIR[r] + (s.open[r] ? s.open[r].length : 0)), go: () => {
        while (s.open.length <= r) s.open.push([]);
        s.open[r].push(...p.tiles); free += p.tiles.length;
      } });
    }
    // Each machine is tuned and paid for on its own; the model tunes a whole kind together, so a step costs one price for every machine of the kind.
    const kindCost = k => Math.max(1, Math.ceil(machinesOf(k) - 1e-9)) * F.tuneCost(s, k);
    // Tuning one kind frees the floor its machines took: the same lines then earn more per tile.
    for (const k of KINDS) {
      const lvl = s.tune[k] || 0;
      if (!F.unlocked(s, k) || !F.tuneOpen(s, k) || lvl >= F.tuneMax(s)) continue;
      const f = (1 + TUNE.step * (lvl + 1)) / (1 + TUNE.step * lvl);
      let gain = 0;
      for (const G in tiles) { const p = list[G]; if (p && p.l.fl[k]) gain += tiles[G] * p.ipt * (p.l.floor / (p.l.floor - p.l.fl[k] * (1 - 1 / f)) - 1); }
      out.push({ what: 'tune ' + k, cost: kindCost(k), gain: gain * (1 - lab) + 1e-12, dS: 0, go: () => { s.tune[k] = lvl + 1; dirty(); } }); // smog and power go by time at work, so faster makes no more
    }
    // Tuning the scrubbers at work takes more smog out: it earns what the levy it lifts gave.
    if (A.scrub && F.scrubTunable(s, A.scrub) && (s.tune[A.scrub] || 0) < TUNE.max) {
      const k = A.scrub, lvl = s.tune[k] || 0;
      s.tune[k] = lvl + 1; const b = air(0, 0, 0, 0, k); s.tune[k] = lvl;
      out.push({ what: 'tune ' + k, cost: F.tuneCost(s, k), gain: 0, dS: b.smog - A.smog, go: () => { s.tune[k] = lvl + 1; dirty(); } });
    }
    // A better contract raises the purity, and so the worth, of everything made from that ore.
    for (const ore of F.pure(s) ? ORES : []) { // contracts come with purity
      const n = Math.ceil(bought[ore] - 1e-9);
      if (!n || grade[ore] >= F.MAX_GRADE) continue;
      const [a, b] = F.purityRange(s, grade[ore]), [c, d] = F.purityRange(s, grade[ore] + 1), dp = (c + d - a - b) / 2;
      let gain = 0;
      for (const G in tiles) { const p = list[G]; if (p && p.l.w[ore]) gain += tiles[G] * p.ipt * (F.worth(Math.min(100, p.l.pu + p.l.w[ore] * dp)) / F.worth(p.l.pu) - 1); }
      out.push({ what: 'contract ' + ore, cost: n * F.upgradeCost(ore, grade[ore]), gain: gain * (1 - lab) + 1e-12, go: () => { grade[ore]++; dirty(); } });
    }
    if (F.feature(s, 'away')) for (const u of AWAY) if (s.away[u.id] < u.max) {
      const before = awayPerDay(); s.away[u.id]++; const after = awayPerDay(); s.away[u.id]--;
      out.push({ what: 'away ' + u.id, cost: F.awayCost(s, u), gain: (after - before) * income() / DAY + 1e-12, go: () => { s.away[u.id]++; } });
    }
    // With pollution, what each buy earns is counted after the levy it adds or lifts.
    if (smoggy() || powered() || venty()) for (const x of out) x.gain = x.what.startsWith('away') ? x.gain * A.f * (1 - A.L) : afterLevy(A, inc0, x.gain, x.dS, x.dC, x.dK, x.dM, x.dV);
    return out;
  }
  // How many machines of a kind the model's factory has, for what tuning them all costs.
  function machinesOf(k) {
    const list = prod(); let n = 0;
    for (const G in tiles) { const p = list[G]; if (p && p.l.mach[k]) n += tiles[G] * p.l.mach[k] / p.l.floor; }
    return n;
  }
  const income = () => { let m = 0; const list = prod(); for (const G in tiles) if (list[G]) m += tiles[G] * list[G].ipt; return m * (1 - lab); };
  const awayPerDay = () => gapsOf(o.schedule).reduce((t, g) => t + Math.min(g, F.awayHours(s) * HOUR) * F.awayRate(s), 0);
  const priceOf = x => x.price !== undefined ? x.price : x.cost;
  // Things that earn little or nothing but count towards finishing: odds and ends bought when they are small next
  // to what the player is saving for, or freely once nothing left pays back within a few days. Staff are hired
  // whenever they are cheap next to the bank.
  function extras() {
    const out = [];
    if (F.feature(s, 'staff')) {
      if (F.canBuySeat(s)) out.push({ cost: F.seatCost(s), go: () => { s.seats++; } });
      // Recruiting waits on the hiring countdown. Each recruit's best applicant counts towards a Legendary: one
      // outright, a third of one for an Epic (three promote) and a ninth for a Rare, at the odds of the day.
      const c = F.recruitCost({ hires }), seat = crew() < F.seatsOf(s); // a new hire needs a seat, even one let go soon after
      if (wait <= 0 && seat && (hires < P.keep || legends < 3) && wageShare(1) < P.wages) out.push({ cost: c, staff: true, go: () => {
        wait = F.hireWait({ staff: { length: crew() } });
        hires++;
        // With Headhunting a reroll banks in the same wait as the next batch, so a player sees two batches a wait.
        const o = F.oddsOf(s); legendOdds += (F.feature(s, 'reroll') ? 2 : 1) * Math.min(1, 3 * o[4] + o[3] + o[2] / 3);
        if (legendOdds >= 1 && legends < 3) { legendOdds -= 1; legends++; }
        dirty();
      } });
    }
    for (const k of KINDS) if (F.unlocked(s, k) && F.tuneOpen(s, k) && (s.tune[k] || 0) < F.tuneMax(s)) out.push({ cost: Math.max(1, Math.ceil(machinesOf(k) - 1e-9)) * F.tuneCost(s, k), go: () => { s.tune[k] = (s.tune[k] || 0) + 1; dirty(); } });
    // Net zero wants the smog taken out: tuning the scrubbers at work gets there, levy or not.
    const sk = smoggy() && !s.mile.netzero && air().scrub;
    if (sk && F.scrubTunable(s, sk) && (s.tune[sk] || 0) < TUNE.max) out.push({ cost: F.tuneCost(s, sk), go: () => { s.tune[sk] = (s.tune[sk] || 0) + 1; dirty(); } });
    if (F.feature(s, 'away')) for (const u of AWAY) if (s.away[u.id] < u.max) out.push({ cost: F.awayCost(s, u), go: () => { s.away[u.id]++; } });
    if (F.pure(s)) for (const ore of ORES) if (bought[ore] > 0 && grade[ore] < F.MAX_GRADE) out.push({ cost: Math.ceil(bought[ore] - 1e-9) * F.upgradeCost(ore, grade[ore]), go: () => { grade[ore]++; dirty(); } });
    return out.sort((a, b) => a.cost - b.cost);
  }

  /* ---- research points: research first, then the cheapest upgrade, saving up when research is near ---- */
  function rpGoal() { // the cheapest open research; else the cheapest whose clue is still to meet, unless already afforded
    const ideas = pendingResearch().sort((a, b) => a.cost - b.cost);
    const goal = ideas.find(t => F.clueMet(s, t)) || ideas.find(t => t.cost > s.rp);
    if (goal) return { cost: goal.cost, research: true };
    const ups = REPEAT.filter(u => F.live(s, u) && F.upOpen(s, u.id) && s.rep[u.id] < u.max).map(u => F.repeatCost(s, u));
    return ups.length ? { cost: Math.min(...ups) } : null;
  }
  function spendRp(r) {
    for (let guard = 0; guard < 100; guard++) {
      const open = RESEARCH.filter(t => modelResearch(t) && F.ideaState(s, t) === 'open').sort((a, b) => a.cost - b.cost);
      if (open.length && s.rp >= open[0].cost) { F.buyResearch(s, open[0].id); note('research', open[0].id, open[0].n); dirty(); continue; }
      const goal = rpGoal(), ups = REPEAT.filter(u => F.live(s, u) && F.upOpen(s, u.id) && s.rep[u.id] < u.max).sort((a, b) => F.repeatCost(s, a) - F.repeatCost(s, b));
      if (!ups.length) return;
      // While saving for research, a share of research income goes on upgrades; with no research left, all of it.
      const c = F.repeatCost(s, ups[0]), budget = goal && goal.research ? rpOdds : s.rp;
      if (s.rp < c || c > budget) return;
      F.buyRepeat(s, ups[0].id); rpOdds = Math.max(0, rpOdds - c); dirty();
      if (s.rep[ups[0].id] >= ups[0].max) note('maxed', ups[0].id, ups[0].n + ' maxed');
    }
  }
  function spend(r) {
    rpOdds = Math.min(s.rp, rpOdds + P.rpOdds * r.rp * o.step);
    spendRp(r);
    let list = [];
    const net = Math.max(1e-9, r.money - r.wages);
    // The best buy is the one that pays for itself soonest, counting the wait to afford it.
    const score = x => Math.max(0, priceOf(x) - s.money) / net + x.cost / x.gain;
    for (let guard = 0; guard < 300; guard++) {
      // Rooms count towards finishing, whatever they pay; anything else must pay back within the horizon.
      list = options().filter(x => x.gain > 0 && (x.cost / x.gain < P.horizon || x.what === 'room' || x.what === 'blast')).sort((a, b) => score(a) - score(b));
      const pick = list[0];
      if (pick && s.money >= priceOf(pick)) { s.money -= priceOf(pick); spent(pick.what, priceOf(pick)); pick.go(); continue; }
      // While saving, a share of income goes on odds and ends that count towards finishing; with nothing to save
      // for, all of it can.
      const budget = pick ? odds : s.money;
      const extra = extras().find(x => x.cost <= s.money && (x.staff ? x.cost < s.money * 0.02 : x.cost <= budget));
      if (extra) { s.money -= extra.cost; spent(extra.what || 'extra', extra.cost); if (!extra.staff && pick) odds -= extra.cost; extra.go(); continue; }
      break;
    }
    odds = Math.min(s.money, odds + P.odds * net * o.step);
    // Send enough of the output to labs to afford the next research (or upgrade) within `rpDays`, between 5% and 75%.
    const goal = rpGoal(), was = lab;
    if (!goal) lab = Math.max(0, lab - 0.05);
    else if (F.feature(s, 'labs')) {
      let full = 0; const list = prod(); for (const G in tiles) if (list[G]) full += tiles[G] * list[G].rpt; // RP a second if every good went to a lab
      const want = Math.max(0, goal.cost - s.rp) / Math.max(1e-9, P.rpDays * DAY * full * awayShare() * (1 - P.rpOdds));
      lab = Math.max(0.05, Math.min(0.75, lab + Math.max(-0.02, Math.min(0.02, want - lab))));
    }
    if (lab !== was) dirty();
  }
  const awayShare = () => (gapsOf(o.schedule).reduce((t, g) => t + Math.min(g, F.awayHours(s) * HOUR) * F.awayRate(s), 0) + o.schedule.reduce((t, x) => t + x[1] * HOUR, 0)) / DAY;

  /* ---- the clock ---- */
  function check() {
    syncFloor();
    // With the Foundry owned, a player out for everything switches through the looks open to them, one achievement each.
    const look = F.roomCount(s) >= 4 && Words.SKINS.find(k => F.skinOpen(s, k.id) && !s.mile['look_' + k.id] && k.id !== s.skin);
    if (look && s.mile['look_' + s.skin] && s.money >= F.skinCost(s)) { s.money -= F.skinCost(s); s.skinBuys++; s.skin = look.id; }
    if (smoggy()) { const a = air(); s.smog = a.smog * a.f; } // the reading the pollution milestones look at
    // Net zero: lines that clear their own refuse still make smog, so a player out for it sells its purchasers back
    // for a minute (they refund in full) while slag crushers and recyclers work through what is stocked.
    if (smoggy() && s.mile.blueskies && !s.mile.netzero && F.unlocked(s, 'crusher') && F.unlocked(s, 'recycler')) s.smog = 0;
    if (powered()) { // and the power ones
      const g = grid(); s.pw = { use: g.kw, gen: g.gen };
      // Red Lining and then Surplus want the grid held just under, then at twice, what the floor draws: a strong
      // player trims or adds panels for a while to get them, cheap next to the floor by then.
      if (F.unlocked(s, 'solar') && s.mile.lightson) { if (!s.mile.redline) s.red = (s.red || 0) + 5 * o.step; else if (!s.mile.surplus) s.pw.gen = Math.max(g.gen, 2 * g.kw - F.mains(s)); }
    }
    for (const n of F.discover(s)) {
      if (n.k === 'mile') { note('mile', n.id, MILESTONES.find(x => x.id === n.id).n); dirty(); }
      if (n.k === 'idea') dirty();
    }
    for (const k of KINDS) if ((s.tune[k] || 0) >= TUNE.max + TUNE.fine) note('tuned', k, MACHINES[k].n + ' fully tuned');
  }
  /* Crates, from the Mill on: what an average one adds, as shares of the income and research of the time between
     crates, and how many a second of play opens. Rush and Spark count their extra; Overtime's warp is never spent. */
  function crates() {
    const C = F.CRATE, odds = F.crateKinds(s).reduce((n, k) => n + C.odds[k], 0), share = k => C.odds[k] / odds;
    const more = 1 + B.crate, gap = (C.wait[0] + C.wait[1]) / 2, gold = C.gold * (1 + B.gold);
    const mins = (C.mins[0] + C.mins[1] / 4) * more * 60 * (1 - gold + gold * C.goldX); // u³ averages 1/4; a golden one is worth goldX
    const boost = (C.last[0] + C.last[1]) / 2 * more * ((1 - gold) * (C.boost - 1) + gold * (C.goldX - 1));
    return { n: P.crates / gap, gold: P.crates * gold / gap, money: P.crates * (share('cash') * mins + share('rush') * boost) / gap, rp: P.crates * (share('idea') * mins + share('spark') * boost) / gap };
  }
  // While 2x is free (F.freeFast) the player plays at 2x: the floor and the waits run twice as fast, building doesn't.
  function play(seconds) {
    for (let t = 0, n = 0; t < seconds; t += o.step, n++) {
      const dt = Math.min(o.step, seconds - t), r = rates(), x2 = F.freeFast(s) ? F.FAST.free : 1, gt = dt * x2;
      s.money = Math.max(0, s.money + (r.money - r.wages) * gt); s.earned += r.money * gt; s.rp += r.rp * gt;
      if (F.crateOpen(s)) { const c = crates(), got = Math.max(0, r.money - r.wages) * c.money * gt; s.money += got; s.earned += got; s.rp += r.rp * c.rp * gt; s.box.n += c.n * gt; s.box.g += c.gold * gt; }
      for (const x in r.made) add(s.made, x, r.made[x] * gt);
      for (const x in r.sold) add(s.sales, x, r.sold[x] * gt);
      for (const x in r.study) add(s.study, x, r.study[x] * gt);
      for (const k in r.runs) add(s.runs, k, r.runs[k] * gt);
      for (const G in tiles) { const p = prod()[G]; if (p && tiles[G] && p.l.pu > s.best) s.best = Math.min(100, p.l.pu); }
      chase(gt); sideRuns(gt, r); sideGoals(gt);
      now += dt; active += dt; wait -= gt; labor = Math.min(labor + P.build * dt / 60, P.build * 2);
      if (n % 5 === 0) check();
      if (o.trace) o.trace({ t: now, r, bank: s.money, free, rooms: F.roomCount(s), s });
      spend(x2 > 1 ? Object.assign({}, r, { money: r.money * x2, rp: r.rp * x2, wages: r.wages * x2 }) : r);
      if (stop) return; // `until` reached: the state as it was then, not at the end of the session
    }
    check();
  }
  function away(seconds) {
    const r = rates(), used = Math.min(seconds, F.awayHours(s) * HOUR) * F.awayRate(s);
    const money = Math.max(-s.money, (r.money - r.wages) * used);
    s.money += money; s.earned += Math.max(0, money); s.rp += r.rp * used;
    now += seconds; wait -= seconds;
    check();
  }
  const sch = o.schedule, gaps = gapsOf(sch), log = [];
  for (let day = 0, k = sch.length - 1; day < o.days; ) {
    play(sch[k][1] * HOUR);
    if (k === sch.length - 1) log.push({ day, t: now, money: rates().money, rp: rates().rp, share: F.completion(s).share, bank: s.money, lab });
    if (F.completion(s).share >= 1 - 1e-9) { note('end', 'all', 'Everything done'); break; }
    if (stop) break;
    away(gaps[k]);
    k = (k + 1) % sch.length; if (k === sch.length - 1) day++;
  }
  return { events, s, active, now, rates: rates(), lab, tiles, grade, bought, hires, log, spending };
}

/* A readable time: minutes, then hours, then days. */
function when(t) {
  if (t < 2 * HOUR) return Math.round(t / 60) + ' min';
  if (t < 2 * DAY) return (t / HOUR).toFixed(1) + ' h';
  return (t / DAY).toFixed(1) + ' d';
}

if (require.main === module) {
  const all = process.argv.includes('--all'), sci = n => n < 1e4 ? n.toFixed(1) : n.toExponential(2);
  const arg = f => { const k = process.argv.indexOf(f); return k > 0 ? process.argv[k + 1] : null; };
  const level = +arg('--prestige') || 0, pressures = arg('--pressures') ? arg('--pressures').split(',').filter(Boolean) : null;
  if (process.argv.includes('--every')) { every(); process.exit(0); }
  const t0 = Date.now(), r = pace({ prestige: level, pressures });
  if (level || pressures) console.log(`Prestige ${level}: ${F.LEVELS.filter(L => F.mech(r.s, L.mech)).map(L => L.n).join(', ') || 'no pressures'}`);
  for (const e of r.events) if (all || ['room', 'end', 'mile'].includes(e.kind)) console.log(when(e.t).padStart(9), ' ', e.kind.padEnd(8), e.text);
  console.log('\nEach evening:');
  for (const d of r.log.filter((_, k) => k < 5 || k % 5 === 4)) console.log(`  day ${String(d.day + 1).padStart(2)}: $${sci(d.money)}/s, ${sci(d.rp)} RP/s, ${Math.round(d.share * 100)}% complete`);
  const c = F.completion(r.s);
  console.log(`\nAfter ${when(r.now)} (${(r.active / HOUR).toFixed(0)} h played): ${Math.round(c.share * 100)}% complete. ` + c.parts.map(([n, h, of]) => `${n} ${Math.floor(h)}/${of}`).join(', '));
  console.log(`Missing achievements: ${F.goals(r.s).filter(m => !r.s.mile[m.id]).map(m => m.n).join(', ') || 'none'}. Goods not found: ${Object.keys(F.ITEMS).filter(it => !F.seen(r.s, it)).join(', ') || 'none'}. (${Date.now() - t0} ms)`);
}

/* Each pressure alone at prestige 1 against none, then all 31 mixes at prestige 5: money earned in the first 20 days as
   a share of the same run's with no pressures, and the day the Hangar comes. Earnings, not income on day 20, which
   swings 10% with whatever was bought that evening. A pressure's stars (LEVELS in src/engine.js) come from the first
   column: 1 star at 0.97 or more, 2 at 0.85 or more. */
function every() {
  const ids = F.LEVELS.map(L => L.mech);
  const measure = o => { const r = pace(Object.assign({ days: 20 }, o)), h = r.events.find(x => x.id === 'Hangar'); return { pay: r.s.earned, hangar: h ? h.t / DAY : Infinity }; };
  const line = (name, m, base) => `  ${name.padEnd(40)} earned x${(m.pay / base.pay).toFixed(2)}, Hangar ${m.hangar.toFixed(1)} d`;
  const one = measure({ prestige: 1, pressures: [] });
  console.log('Prestige 1, each pressure alone, against none:');
  for (const id of ids) { const m = measure({ prestige: 1, pressures: [id] }), x = m.pay / one.pay; console.log(line(id, m, one) + `: ${x >= 0.97 ? 1 : x >= 0.85 ? 2 : 3} star(s)`); }
  const five = measure({ prestige: 5, pressures: [] });
  console.log('Prestige 5, every mix, against none:');
  for (let m = 1; m < 1 << ids.length; m++) { const on = ids.filter((_, k) => m & (1 << k)); console.log(line(on.join(', '), measure({ prestige: 5, pressures: on }), five)); }
}

module.exports = { pace, when, SCHEDULE, PLAYER, MAKER };
