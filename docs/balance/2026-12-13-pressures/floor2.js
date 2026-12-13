const F = require(__dirname + '/../../../src/engine.js');
const raw = JSON.parse(require('fs').readFileSync(process.env.SAVE));
const RES = { pollution: ['scrubbing', 'catalysts', 'scrubtune', 'scrubbing3', 'stacks'], power: ['solar', 'coalpower', 'breakers', 'drives', 'grid', 'fuelcells'], wear: ['hardened', 'crews'], rust: ['coating', 'sealed'], purity: ['assaying'], charters: ['terms', 'negotiation', 'lobbying'] };
const load = (p, res) => { const s = F.revive(JSON.parse(JSON.stringify(raw))); s.prestige = 1; s.pressures = p ? [p] : []; if (res) for (const id of RES[p]) s.research[id] = true; return s; };
const meas = (s, p) => F.project(s, p === 'wear' ? 1500 : 150, 300);
const base = meas(load(null));
const row = (name, q, extra = '') => console.log(`${name.padEnd(34)} $${q.money.toFixed(0).padStart(6)}/s x${(q.money / base.money).toFixed(2)}  RP ${q.rp.toFixed(0)}/s x${(q.rp / base.rp).toFixed(2)}  ${extra}`);
row('P1 base (no pressures)', base);
// purity: raw, then every purchaser's contract bought up to each grade
for (const g of [0, 1, 2, 3, 4, 5].filter(g => g <= F.MAX_GRADE)) {
  const s = load('purity', true); let cost = 0;
  s.rooms.forEach(cells => cells.forEach(c => { if (c && c.t === 'buyer') { for (let k = c.g; k < g; k++) cost += F.upgradeCost(c.ore, k); c.g = Math.max(c.g, g); } }));
  const q = meas(s, 'purity'); row(`purity, contracts grade ${g}`, q, `avg purity ${q.pu == null ? '-' : q.pu.toFixed(0)}, contracts cost $${(cost / 1e6).toFixed(1)}M`);
}
// power: research, then solar panels on every empty tile
{ let s = load('power'); let q = meas(s, 'power'); row('power raw', q, `volt ${q.volt.toFixed(2)} use ${q.cond.use.toFixed(0)} mains ${q.cond.mains.toFixed(0)}`);
  s = load('power', true); q = meas(s, 'power'); row('power + research (drives, grid)', q, `volt ${q.volt.toFixed(2)} use ${q.cond.use.toFixed(0)} mains ${q.cond.mains.toFixed(0)}`);
  let n = 0; s.rooms.forEach((cells, r) => cells.forEach((c, i) => { if (!c && F.place(s, r, i, { t: 'solar', d: 0 }).ok) n++; }));
  q = meas(s, 'power'); row(`power + research + ${n} solar panels`, q, `volt ${q.volt.toFixed(2)} use ${q.cond.use.toFixed(0)} mains ${q.cond.mains.toFixed(0)} gen ${q.cond.gen.toFixed(0)}`); }
// wear
{ let q = meas(load('wear'), 'wear'); row('wear raw (no depots)', q, `keep ${q.cond.keep.toFixed(2)}`);
  q = meas(load('wear', true), 'wear'); row('wear + Hardened parts', q, `keep ${q.cond.keep.toFixed(2)}`); }
// rust
{ let q = meas(load('rust'), 'rust'); row('rust raw', q, `rust ${q.cond.rust.toFixed(2)} pts/stage, loss $${q.rustLoss.toFixed(0)}/s`);
  let s = load('rust'); s.research.coating = true; q = meas(s, 'rust'); row('rust + Coated belts', q, `rust ${q.cond.rust.toFixed(2)}, loss $${q.rustLoss.toFixed(0)}/s`);
  q = meas(load('rust', true), 'rust'); row('rust + Coated + Sealed', q, `rust ${q.cond.rust.toFixed(2)}, loss $${q.rustLoss.toFixed(0)}/s`); }
// pollution: measured smog, then the levy at each scrub level (every building covered)
{ const s = load('pollution', true), q = meas(s, 'pollution');
  row('pollution + research, no scrubbers', q, `smog ${q.smog.toFixed(1)} clear ${q.clear.toFixed(1)} levy ${(F.levyOf(q.smog, q.clear) * 100).toFixed(0)}%`);
  const gross = base.money + base.wages;
  for (const [k, cut] of [['scrub1 untuned', 0.3], ['scrub1 tuned', 0.525], ['scrubber untuned', 0.5], ['scrubber tuned', 0.68], ['scrub3 untuned', 0.65], ['scrub3 tuned', 0.8]]) {
    const L = F.levyOf(q.smog * (1 - cut), q.clear); console.log(`  every building under ${k.padEnd(17)} levy ${(L * 100).toFixed(0).padStart(2)}% -> about x${(1 - L).toFixed(2)} of base, before the floor scrubbers take`); } }
// charters: the first offer of three, each measured
{ for (const lens of [false, true]) { const s = load('charters', lens); const c = F.charterOf(s); const out = [];
  c.offer.forEach((o, k) => { const t = JSON.parse(JSON.stringify(s)); F.pickCharter(t, k); const q = meas(t, 'charters'); out.push(`x${(q.money / base.money).toFixed(2)} [${o.map(x => `${x.k}${x.t ? ':' + x.t : ''} ${x.m > 0 ? '+' : ''}${Math.round(x.m * 100)}%`).join(', ')}]`); });
  console.log(`charters offer${lens ? ' (all charter research)' : ''}:\n   ` + out.join('\n   ')); } }
