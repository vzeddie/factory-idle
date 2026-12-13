const fs = require('fs'); const res = JSON.parse(fs.readFileSync(process.argv[2])); const base = process.argv[3] || 'P1 none';
const f = (n, d = 1) => n == null ? '—' : n.toFixed(d), $ = n => n == null ? '—' : n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(0) + 'k' : n.toFixed(0);
const rows = Object.entries(res);
console.log('| run | Annex | Mill | Foundry | Hangar (played h) | Yard | Works | Launch | Everything | % at d60 | h played |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|');
for (const [n, m] of rows) { if (m.err) { console.log(n, m.err.slice(0, 300)); continue; }
  const r = m.rooms; console.log(`| ${n} | ${f(r[0]*24,1)}h | ${f(r[1]*24,1)}h | ${f(r[2])}d | ${f(r[3])}d (${f(m.hangarPlayed,0)}) | ${f(r[4])} | ${f(r[5])} | ${f(r[6])} | ${f(m.end)} | ${(m.final.share*100).toFixed(0)}% | ${f(m.played,0)} |`); }
console.log('\n| run | $/s d1 | d3 | d5 | d10 | d20 | d30 | x base d20 | RP/s d5 | d10 | d20 | research d5/d10/d20 | miles d10/d20 | earned d20 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
const b = res[base];
for (const [n, m] of rows) { if (m.err) continue; const S = d => m.snaps[d - 1] || {};
  console.log(`| ${n} | ${[1,3,5,10,20,30].map(d => $(S(d).money)).join(' | ')} | ${f(S(20).money / b.snaps[19].money, 2)} | ${[5,10,20].map(d=>$(S(d).rp)).join(' | ')} | ${[5,10,20].map(d=>`${S(d).research}/${S(d).ideas}`).join(' ')} | ${[10,20].map(d=>`${S(d).miles}/${S(d).goals}`).join(' ')} | $${(S(20).earned/1e12).toFixed(2)}T |`); }
console.log('\n| run | levy d5/d10/d20 | volt d5/d10/d20 | floor kept (pf) d20 | wear kept d20 | scrub d20 |');
console.log('|---|---|---|---|---|---|');
for (const [n, m] of rows) { if (m.err) continue; const S = d => m.snaps[d - 1] || {};
  console.log(`| ${n} | ${[5,10,20].map(d => f(100*S(d).levy/S(d).gross,0)+'%').join(' ')} | ${[5,10,20].map(d => f(S(d).volt,2)).join(' ')} | ${f(S(20).pf,2)} | ${f(S(20).wf,2)}${S(20).kept?' depots':''} | ${S(20).scrub||'-'} |`); }
