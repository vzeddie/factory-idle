const F = require(__dirname + '/../../../src/engine.js');
const { pace } = require('./pace2.js');
const D = 86400, H = 3600;
function metrics(o) {
  const snaps = {}; let act = 0, last = 0, hangarPlayed = null;
  const r = pace(Object.assign({ days: 60 }, o, { trace: x => {
    if (x.t - last <= 60) act += x.t - last; last = x.t;
    const d = Math.floor((x.t - 1) / D);
    const s = x.s, rr = x.r;
    snaps[d] = { money: rr.money - rr.wages, gross: rr.money + rr.levy, levy: rr.levy, rp: rr.rp, volt: rr.volt, pf: rr.pf, wf: rr.wf, kept: rr.kept, scrub: rr.scrub, solar: rr.solar, smog: rr.smog, clear: rr.clear, kw: rr.kw,
      research: F.ideas(s).filter(t => s.research[t.id]).length, ideas: F.ideas(s).length, miles: Object.keys(s.mile).length, goals: F.goals(s).length,
      share: F.completion(s).share, earned: s.earned, rpEarned: s.rpEarned || 0, rooms: x.rooms, played: act };
    if (hangarPlayed === null && x.rooms >= 5) hangarPlayed = act;
  } }));
  const ev = id => { const e = r.events.find(e => e.id === id); return e ? e.t / D : null; };
  const rooms = F.ROOMS.slice(1, 8).map(R => ev(R.n));
  const end = ev('all');
  return { o, rooms, hangar: ev('Hangar'), end, hangarPlayed: hangarPlayed / H, played: r.active / H, snaps, final: F.completion(r.s), spending: r.spending, s: r.s };
}
module.exports = { metrics };
if (require.main === module) {
  const o = JSON.parse(process.argv[2]);
  const m = metrics(o); delete m.s;
  process.stdout.write(JSON.stringify(m));
}
