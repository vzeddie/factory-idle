const F = require(__dirname + '/../../../src/engine.js');
const raw = JSON.parse(require('fs').readFileSync(process.env.SAVE));
const load = p => { const s = F.revive(JSON.parse(JSON.stringify(raw))); s.prestige = 1; s.pressures = p; return s; };
const base = F.project(load([]), 150, 300).money;
const best = [], all = [];
for (let seed = 1; seed <= 8; seed++) {
  const s = load(['charters']); s.rng = seed * 7919; const c = F.charterOf(s);
  const xs = c.offer.map((o, k) => { const t = JSON.parse(JSON.stringify(s)); F.pickCharter(t, k); return F.project(t, 150, 300).money / base; });
  all.push(...xs); best.push(Math.max(...xs)); console.log('offer', seed, xs.map(x => x.toFixed(2)).join(' '));
}
const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
console.log(`any charter avg x${avg(all).toFixed(2)} (min ${Math.min(...all).toFixed(2)}, max ${Math.max(...all).toFixed(2)}); best of 3 avg x${avg(best).toFixed(2)}`);
// penalty: lapsed charter
{ const s = load(['charters']); const c = F.charterOf(s); F.pickCharter(s, 0); s.charter.left = -1; console.log('lapsed/penalised:', (F.project(s, 150, 300).money / base).toFixed(2)); }
