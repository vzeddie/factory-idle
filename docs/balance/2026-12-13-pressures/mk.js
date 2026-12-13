const fs = require('fs');
let t = fs.readFileSync(__dirname + '/../../../tools/pacing.js', 'utf8');
const rep = (a, b) => { if (!t.includes(a)) throw new Error('missing: ' + a); t = t.split(a).join(b); };
rep("require('../src/", "require(__dirname + '/../../../src/");
rep("const P = Object.assign({}, PLAYER, o.player);", "const P = Object.assign({}, PLAYER, o.player); const K = Object.assign({ scrubUse: 0.6, bundle: 3, depotFloor: 2, depotEvery: 8, power: 'best', wear: 'best', scrub: 'best', recycle: true }, o.knobs);");
rep("const smoggy = () => F.mech(s, 'pollution'), SCRUB_USE = 0.6;", "const smoggy = () => F.mech(s, 'pollution'), SCRUB_USE = K.scrubUse;");
rep("SOLAR_FLOOR = 1.2, TRIP_KEEP = 0.93, BUNDLE = 3;", "SOLAR_FLOOR = 1.2, TRIP_KEEP = 0.93, BUNDLE = K.bundle;");
rep("const DEPOT_FLOOR = 2;", "const DEPOT_FLOOR = K.depotFloor;");
rep("held / (1 + DEPOT_FLOOR / (F.feature(s, 'crews') ? 12 : 8))", "held / (1 + DEPOT_FLOOR / (F.feature(s, 'crews') ? K.depotEvery * 1.5 : K.depotEvery))");
rep("return kept > worn ? { wf: kept, kept: true } : { wf: worn, kept: false };", "if (K.wear === 'none' || !kept) return { wf: worn, kept: false }; if (K.wear === 'depot') return { wf: kept, kept: true }; return kept > worn ? { wf: kept, kept: true } : { wf: worn, kept: false };");
rep("return plants.reduce((a, b) => b.pf * b.volt > a.pf * a.volt ? b : a);", "const pick = K.power === 'brown' ? [brown] : K.power === 'solar' ? plants.filter(p => p.solar || p === brown) : K.power === 'plant' ? plants.filter(p => p.plant || p === brown) : plants; return pick.reduce((a, b) => b.pf * b.volt > a.pf * a.volt ? b : a);");
rep("return F.SCRUB_KINDS.filter(k => F.unlocked(s, k)).map(at)", "return F.SCRUB_KINDS.filter(k => F.unlocked(s, k) && (K.scrub === 'best' || K.scrub === k)).map(at)");
rep("recycle = F.unlocked(s, 'crusher');", "recycle = K.recycle && F.unlocked(s, 'crusher');");
// expose air() for reporting
rep("return { events, s, active, now, rates: rates(), lab,", "return { air, grid, wear, events, s, active, now, rates: rates(), lab,");
fs.writeFileSync(__dirname + '/pace2.js', t);
