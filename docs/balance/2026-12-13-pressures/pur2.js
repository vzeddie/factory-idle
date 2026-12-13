const F = require(__dirname + '/../../../src/engine.js');
const raw = JSON.parse(require('fs').readFileSync(process.env.SAVE));
const flush = s => s.rooms.forEach(cells => cells.forEach(c => { if (!c) return; for (const k of ['q', 'out', 'by', 'outIt']) if (Array.isArray(c[k])) c[k] = []; if (c.inv) for (const k in c.inv) c.inv[k] = []; c.jam = 0; c.clogged = false; }));
const base = (() => { const s = F.revive(JSON.parse(JSON.stringify(raw))); s.prestige = 1; s.pressures = []; flush(s); return F.project(s, 300, 300); })();
console.log(`P1 base flushed $${base.money.toFixed(0)}/s RP ${base.rp.toFixed(0)}`);
for (const g of [0, 2, 3, 4, 5]) {
  const s = F.revive(JSON.parse(JSON.stringify(raw))); s.prestige = 1; s.pressures = ['purity']; s.research.assaying = true; flush(s); let cost = 0;
  s.rooms.forEach(cells => cells.forEach(c => { if (c && c.t === 'buyer') { for (let k = c.g; k < g; k++) cost += F.upgradeCost(c.ore, k); c.g = g; } }));
  const q = F.project(s, 300, 300);
  const st = {}; JSON.parse(JSON.stringify(s)); 
  console.log(`grade ${g}: $${q.money.toFixed(0)}/s x${(q.money / base.money).toFixed(2)} RP ${q.rp.toFixed(0)} x${(q.rp/base.rp).toFixed(2)} avg sold purity ${q.pu.toFixed(0)}, contracts $${(cost / 1e6).toFixed(1)}M; top: ${Object.entries(q.value).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([k,v])=>k+' '+Math.round(v)).join(', ')}`);
}
