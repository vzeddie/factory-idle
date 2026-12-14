#!/usr/bin/env node
/* Opens the dev build in each skin with a late-game factory and walks every screen it can reach: the build menus and
   their tips, every building's inspector, each panel and sub-tab, the prestige dialog, the tutorial and the card for a
   new level. It reports any industrial word that shows in another skin, any token left unfilled, and any page error.
   With --dump DIR it also saves screenshots at each text size, of a room with plain goods, and of the Modals interface and the Journal’s pins. Then it opens the bare dev build on a save from another look: no errors, no Look menu, and that look unnamed.

     node build.js && node tools/skin-check.js [--dump DIR]

   Needs Playwright (require('playwright')) with Chromium. --dump writes what each skin showed to DIR/<skin>.txt. Some
   industrial words are also plain English ("room for another", "no new mechanic"): ALLOW lists those uses. */
const path = require('path');
const fs = require('fs');
const F = require('../src/engine.js');
const W = require('../src/words.js');

const HTML = path.join(__dirname, '..', 'dist', 'factory-idle-dev.html');
const dumpAt = process.argv.indexOf('--dump'), DUMP = dumpAt > 0 ? process.argv[dumpAt + 1] : null;
// Industrial words that some lines use in their everyday sense, and lines that name the skins themselves.
const ALLOW = [/most room/, /has room for another/, /\bnew mechanic\b/, /\bthe mechanics\b/, /In the inspector/, /give off/, /\bworks\b/i,
  /\bores\b/i, /\bmakes?\b/i, /\bshaping\b/];
// Every skin's own name and description shows in the Look menu whatever the skin, so they never count.
// Nor do the look achievements' names (The Foundry, The Farmer…), the same in every look.
const LOOK_MILES = W.SKINS.map(k => W.DICT.milestone['look_' + k.id][0][0]);
const ownLine = l => W.SKINS.some(k => l.includes(k.n) || l.includes(k.d)) || LOOK_MILES.some(n => l.includes(n));

/* A factory at the top prestige level with everything researched, five rooms, staff on the floor and applicants
   waiting, and one of nearly every building, run for a while so the meters have readings. */
function lateGame() {
  const s = F.newState();
  Object.assign(s, { prestige: F.LEVELS.length, pressures: null, tut: 99, lastSeen: 0, money: 1e15, seats: 7, chosen: true, seed: F.seedOf(F.LEVELS.length) });
  for (const t of F.RESEARCH) s.research[t.id] = true;
  for (const m of F.MILESTONES.slice(0, 30)) s.mile[m.id] = 1;
  while (s.rooms.length < 5 && F.buyRoom(s).ok);
  F.buyPlot(s, 0); F.buyPlot(s, 1); F.renamePlot(s, F.PLOT0 + F.PLOT.slots, '★ 2'); // plots, one renamed (no letters: a player's name is never a leak)
  for (const cells of s.rooms) cells.forEach((c, i) => { if (F.isVent(c)) cells[i] = null; }); // the rooms' vents make way for the fixture (see below)
  for (let level = 0; level <= F.LEVELS.length; level++) s.legacy.runs.push({
    level, earned: 1e12, rp: 1e9, born: 0, end: 1, share: 0.5, pressures: F.LEVELS.slice(0, level).map(p => p.mech),
    counted: true, skin: W.SKINS[level === 3 ? 4 : level % W.SKINS.length].id,
  });
  // Earlier runs reached more than this one, so the journal shows greyed milestones from them too.
  s.legacy.miles = F.MILESTONES.slice(0, 45).map(m => m.id); s.legacy.mile = Object.fromEntries(s.legacy.miles.map(id => [id, F.LEVELS.length - 1]));
  for (const def of F.ROOMS) delete s.mile['flawless_' + def.id]; // in sight, with how each room stands now
  s.tune.crucible = F.TUNE.max + F.TUNE.fine; // a mastered kind, with its mark on the floor
  let n = 7; const rng = () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
  for (let k = 0; k < 10; k++) s.staff.push(Object.assign(F.makeStaff(s, k % 5, rng), { paid: 100 }));
  s.applicants = [0, 2, 4].map(r => F.makeStaff(s, r, rng));
  const at = (r, x, y) => y * F.ROOMS[r].w + x, put = (r, x, y, t, d, extra = {}) => F.place(s, r, at(r, x, y), Object.assign({ t, d }, extra));
  ['crusher', 'recycler', 'converter', 'washer', 'fluxmill', 'press', 'kiln', 'etcher', 'scrub1', 'scrubber', 'scrub3', 'gen1', 'generator', 'gen3', 'depot', 'solar', 'sorter', 'split', 'bridge', 'lab', 'seller', 'rebooter']
    .forEach((t, k) => put(1, (k % 5) * 2, Math.floor(k / 5) * 2, t, 1));
  put(1, 0, 8, 'buyer', 1, { ore: 'copper_ore' }); put(1, 1, 8, 'belt', 1); put(1, 2, 8, 'crucible', 1); put(1, 3, 8, 'belt', 1); put(1, 4, 8, 'seller', 3);
  put(1, 6, 8, 'bigsell', 1); put(1, 0, 10, 'biglab', 1); put(1, 4, 10, 'center', 1); put(1, 9, 10, 'lift', 1, { to: 2, at: at(2, 1, 1) });
  // The Megaworks: three 3×3s with their ports, and a heat core next to one of them.
  for (const [t, x, y] of [['arcfoundry', 3, 0], ['reactor', 0, 4], ['digester', 4, 4], ['heatcore', 3, 7]]) if (!put(2, x, y, t, 1).ok) throw new Error('fixture: ' + t);
  // Vents: the Garage's two joined into a header under its starter line, a condenser at the east end, and a smelter on no network.
  if (!F.ventStart(s) || !put(0, 4, 2, 'pipe', 0).ok || !put(0, 1, 5, 'smelter', 1).ok || !put(0, 6, 2, 'condenser', 0).ok) throw new Error('fixture: vents');
  // Boosters: an office beside the Annex's copper purchaser, and a hub.
  if (!put(1, 1, 9, 'booster', 0).ok || !put(1, 9, 6, 'booster2', 0).ok) throw new Error('fixture: boosters');
  // Waste depots: one taking the Annex crucible's slag, and a sanitation depot in the Mill sending its waste out of an edge.
  if (!put(1, 3, 9, 'wastedepot', 1).ok) throw new Error('fixture: waste depot');
  const sani = s.rooms[3].findIndex((c, i) => !c && put(3, i % F.ROOMS[3].w, (i / F.ROOMS[3].w) | 0, 'sanitation', 1).ok); // the Foundry's first clear 2×2
  if (sani < 0 || !F.setDump(s, 3, sani, sani + 1, 0).ok) throw new Error('fixture: sanitation depot');
  put(0, 5, 5, 'staff', 0, { sid: s.staff[4].id }); put(0, 5, 7, 'staff', 0, { sid: s.staff[1].id });
  // A charter in force with a clause of every kind, half boons and half demerits, and the next offer open.
  F.charterOf(s); F.pickCharter(s, 0);
  s.charter.now = F.CLAUSES.map(([k, , list], j) => ({ k, t: list(s)[0], m: j % 2 || k === 'cost' ? -0.2 : 0.2 })).filter(c => c.t);
  s.charter.left = F.CHARTER.grace - 60; F.charterOf(s);
  F.createSim(s).run(120);
  Object.assign(s.rooms[2][at(2, 3, 7)], { fx: F.BURNERS.heatcore.hold, burn: 5 }); // burning, so its marks show
  Object.assign(s.rooms[1][at(1, 1, 9)], { fx: 3, fq: ['slag', 'scrap', 'flux'], fi: 'flux', burn: 12 }); s.tune.booster2 = 4; // and the office, with its boosted purchaser
  s.rooms[1][0].trip = 100; s.tripped.crusher = 3; s.lost.trip = 600; // a tripped machine, for its mark, Reboot and the Ledger's line
  s.hist.pts = [[1000, 10, 1], [1300, 5000, 300, 0.6, 0.4], [1600, 20000, 800, 1.3, 0.9], [1900, 90000, 2000, 0.95, 1.2]]; // an old point without shares, then points with
  s.money = 1e15; s.rp = 1e12;
  return s;
}

/* Everything the page shows on every screen it can reach, one line of text (or aria-label/title) each. */
async function walk(browser, save, lang = 'en') {
  const page = await browser.newPage({ viewport: { width: 420, height: 860 } });
  const errors = [], seen = new Set(), lines = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(([text, lang]) => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('foundry-floor-dev-save', text); localStorage.setItem('foundry-floor-dev-save-modals', '0');
      localStorage.setItem('foundry-floor-dev-save-lang', lang); sessionStorage.setItem('seeded', '1');
    }
  }, [JSON.stringify(save), lang]);
  await page.goto('file://' + HTML);
  await page.waitForTimeout(1200);
  // Exercise even the secret or pressure-specific achievements that the fixture cannot show together.
  errors.push(...await page.evaluate(() => {
    const A = window.FFArt, look = window.FW.skin(), seen = new Set(), issues = [];
    const ids = window.FF.MILESTONES.map(m => m.id).concat(Array.from({ length: window.FF.LEVELS.length + 1 }, (_, i) => i));
    const pixels = c => c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    for (const id of ids) {
      const pin = A.pin(id, look), paint = pixels(pin), rim = pixels(A.pin(id, look, true));
      let filled = 0, border = 0, badEdge = false;
      for (let i = 0; i < paint.length; i += 4) {
        if (paint[i + 3]) filled++;
        if (rim[i + 3]) {
          border++;
          if (paint[i] || paint[i + 1] || paint[i + 2] || !paint[i + 3]) badEdge = true;
        }
      }
      if (badEdge || !border || border >= filled || paint[3] || paint[paint.length - 1]) issues.push(id + ': pin outline or transparency');
      const image = pin.toDataURL();
      if (seen.has(image)) issues.push(id + ': duplicate pin');
      seen.add(image);
    }
    return issues;
  }));
  const grab = async (sel = 'body') => {
    const got = await page.evaluate(sel => {
      const root = document.querySelector(sel), out = [];
      const visit = e => {
        if (e.nodeType === 3) { const t = e.textContent.trim(); if (t) out.push(t); return; }
        if (e.nodeType !== 1 || e.hidden || getComputedStyle(e).display === 'none') return;
        for (const a of ['aria-label', 'title', 'placeholder']) if (e.getAttribute(a)) out.push(`[${a}] ${e.getAttribute(a)}`);
        e.childNodes.forEach(visit);
      };
      if (root) visit(root);
      return out;
    }, sel);
    for (const t of got) if (!seen.has(t)) { seen.add(t); lines.push(t); }
  };
  const wait = ms => page.waitForTimeout(ms);
  const press = async h => { if (h) { await h.evaluate(x => x.click()).catch(() => {}); await wait(100); } return !!h; };
  const nth = async (sel, k) => (await page.$$(sel))[k];
  const count = sel => page.$$eval(sel, x => x.length).catch(() => 0);
  const hideTip = () => page.evaluate(() => { const t = document.getElementById('tip'); t.hidden = true; t.dataset.text = ''; });
  const tips = async within => { for (let k = 0, n = await count(within + ' .tip-i'); k < n; k++) { await press(await nth(within + ' .tip-i', k)); await grab('#tip'); await hideTip(); } };

  await press(await page.$('#pause')); await wait(1500); await grab();
  for (const id of ['#smog', '#pow']) { await press(await page.$(id)); await grab('#tip'); await hideTip(); }
  for (let k = 0; k < 6; k++) { await press(await page.$('#loads')); await grab('#hud'); }
  for (let k = 0, n = await count('#tools button'); k < n; k++) {
    await press(await nth('#tools button', k));
    await grab('#sheet'); await grab('#context'); await tips('#sheet'); await tips('#context');
    for (let j = 0, m = await count('#sheet .pick'); j < m; j++) {
      if (!await press(await nth('#sheet .pick', j))) continue;
      await grab('#context'); await tips('#context'); await press(await nth('#tools button', k));
    }
  }
  await press(await page.$('#tools button[data-tool="select"]'));
  // Room r, from the rooms dropdown's picker (whose words are read too).
  const goRoom = async r => {
    await press(await page.$('#rooms .roompick')); await grab('#modal');
    return press(await page.$(`#modal button[data-room="${r}"]`));
  };
  // The Journal's Rooms: a room's mods, a preview, and a buy's first tap, which arms it.
  await press(await page.$('#tabs button[data-tab="journal"]')); await press(await page.$('#ptabs button[data-tab="rooms"]'));
  if (await press(await page.$('#panel .rooms-table button.primary:not([disabled])'))) await grab('#modal');
  await press(await page.$('#panel button:has-text("Preview")')); await grab('#modal');
  await page.evaluate(() => { document.getElementById('modal').hidden = true; });
  await press(await page.$('#panel .row button.buy')); await grab('#panel');
  await press(await page.$('#tabs button[data-tab="floor"]'));
  for (const r of await page.evaluate(() => window.FoundryDebug.state.rooms.flatMap((c, r) => c.length ? [r] : []))) { // [] holds the place of a room not owned
    await goRoom(r);
    const tiles = await page.evaluate(r => window.FoundryDebug.state.rooms[r].map((c, i) => c && !['wall', 'pillar', 'partition', 'sub'].includes(c.t) ? i : -1).filter(i => i >= 0), r);
    for (const i of tiles) {
      const pt = await page.evaluate(([r, i]) => { const w = window.FF.ROOMS[r].w; return window.FoundryDebug.point(i % w, Math.floor(i / w)); }, [r, i]);
      await page.mouse.click(pt.x, pt.y); await wait(100); await grab('#inspector'); await tips('#inspector');
    }
  }
  for (const id of await page.$$eval('#tabs button', x => x.map(b => b.dataset.tab))) {
    await press(await page.$(`#tabs button[data-tab="${id}"]`)); await wait(200); await grab('#panel'); await tips('#panel');
    for (let k = 0, n = await count('#ptabs button'); k < n; k++) { await press(await nth('#ptabs button', k)); await wait(200); await grab('#panel'); await tips('#panel'); }
    if (id === 'journal' && DUMP) {
      await press(await nth('#ptabs button', 0));
      fs.mkdirSync(DUMP, { recursive: true });
      await page.locator('.card.prestige').screenshot({ path: path.join(DUMP, save.skin + '-prestige-pins.png') });
      await page.locator('.achievement.done').first().evaluate(card => card.scrollIntoView({ block: 'start' }));
      await page.locator('#panel').screenshot({ path: path.join(DUMP, save.skin + '-achievement-pins.png') });
    }
    if (id === 'journal' && (await press(await nth('#ptabs button', 0)), await press(await page.$('#panel button.primary:has-text("Start over")')))) {
      await grab('#modal'); await tips('#modal'); await press(await page.$('#modal .pressures button')); await grab('#modal');
      if (await press(await page.$('#modal button.primary'))) await grab('#modal');
      await page.evaluate(() => { document.getElementById('modal').hidden = true; });
    }
  }
  // The charter's other phases: the penalty, then a run's first pick, which holds the floor (and the pause button).
  for (const phase of ['penalty', 'held']) {
    await page.evaluate(ph => { const c = window.FoundryDebug.state.charter; c.left = 0; if (ph === 'held') c.now = null; }, phase);
    await press(await page.$('#tabs button[data-tab="journal"]'));
    for (const tab of ['charters', 'ledger']) { await press(await page.$(`#ptabs button[data-tab="${tab}"]`)); await wait(400); await grab('#panel'); }
    for (let k = 1; k < 4; k++) { await press((await page.$$('#panel .card .chip'))[k]); await wait(100); await grab('#panel'); } // the Ledger's other graphs
    await press(await page.$('#pause')); await grab('#toast'); await grab('#hud');
  }
  await press(await page.$('#tabs button[data-tab="menu"]'));
  if (await press(await page.$('#panel button:has-text("Look:"), #panel button:has-text("外观：")'))) { await grab('#panel'); await press(await page.$('#panel button:has-text("‹")')); }
  // Settings help, and with --dump a screenshot at each text size and of a room with plain goods.
  const shot = async name => { if (DUMP) { fs.mkdirSync(DUMP, { recursive: true }); await page.screenshot({ path: path.join(DUMP, `${save.skin}-${name}.png`) }); } };
  const settingChoice = async (key, value) => {
    const field = await page.$(`#panel select[data-setting-control="${key}"]`);
    if (!field) return false;
    await field.selectOption(value);
    return true;
  };
  await grab('#panel');
  for (const info of await page.$$('#panel .setting-info')) {
    await press(info); await grab('#settings-help'); await press(await page.$('#settings-help button'));
  }
  for (const size of ['small', 'large', 'xlarge', 'normal']) { await settingChoice('text', size); await wait(200); await shot('text-' + size); }
  await press(await page.$('#panel [data-setting-control="plain"]')); await press(await page.$('#pclose'));
  await goRoom(1); await wait(300); await shot('plain');
  await press(await page.$('#tabs button[data-tab="menu"]')); await press(await page.$('#panel [data-setting-control="plain"]'));
  // The Modals interface: its five tools, the Build window, a building held down, and a machine inspected over the
  // floor with its large side picker. Then back to Compact.
  if (await settingChoice('modals', 'true')) {
    await press(await page.$('#pclose')); await goRoom(1);
    await press(await page.$('#tools button[data-tool="build"]')); await grab('#tools'); await grab('#sheet'); await shot('modals-build');
    const held = await page.$('#sheet .pick:has(.recipe) .tip-i');
    if (held) { await press(held); await grab('#modal'); await shot('modals-hold'); await press(await page.$('#modal button:has-text("Close")')); }
    await press(await page.$('#sheet .mhead .close'));
    const pt = await page.evaluate(() => window.FoundryDebug.point(0, 0)); // the crusher
    await page.mouse.click(pt.x, pt.y); await wait(150); await grab('#inspector'); await shot('modals-inspect');
    await press(await page.$('#inspector button:has-text("Close")'));
    await press(await page.$('#tabs button[data-tab="menu"]'));
    await settingChoice('modals', 'false');
  }
  await press(await page.$('#tabs button[data-tab="journal"]'));
  await press(await page.$('#ptabs button[data-tab="blueprints"]')); await grab('#panel');
  await press(await page.$('#tabs button[data-tab="menu"]'));
  if (await press(await page.$('#panel button:has-text("Show the tutorial again")')))
    for (let k = 0; k < 40; k++) { await grab('#coach'); if (!await press(await page.$('#coach button.primary'))) break; }
  await press(await page.$('#tabs button[data-tab="menu"]'));
  await press(await page.$('#panel button.danger:has-text("Prestige now")')); // the start-over menu, then the new run's welcome
  await grab('#modal'); await press(await page.$('#modal button.primary')); await grab('#modal');
  await press(await page.$('#modal button.danger')); await grab('#modal');
  const missed = await page.evaluate(() => window.FW.ZH ? [...window.FW.ZH.missed] : []);
  await page.close();
  return { lines, errors, missed };
}

/* A new player at prestige 0, in the release build: the new-game picker and the Look sub-panel may count the looks
   that open later but never name them. Returns what gave one away. */
async function lockedNames(browser) {
  const page = await browser.newPage({ viewport: { width: 360, height: 740 } });
  const errors = [], shown = [];
  page.on('pageerror', e => errors.push('page error: ' + e.message));
  await page.goto('file://' + path.join(__dirname, '..', 'dist', 'factory-idle.html'));
  await page.waitForTimeout(800);
  const text = sel => page.evaluate(sel => { const e = document.querySelector(sel); return e ? e.innerText : ''; }, sel);
  const click = sel => page.evaluate(sel => { const e = document.querySelector(sel); if (e) e.click(); return !!e; }, sel);
  shown.push(await text('#modal'));
  await page.click('#modal button.primary');
  await click('#tabs button[data-tab="menu"]'); await page.waitForTimeout(200);
  shown.push(await text('#panel'));
  if (!await page.$('#panel button:has-text("Look:")')) errors.push('no Look row in the Menu');
  else { await page.click('#panel button:has-text("Look:")'); await page.waitForTimeout(200); shown.push(await text('#panel')); }
  await page.close();
  const all = shown.join('\n');
  const later = W.SKINS.some(k => !k.first && k.ready); // every look in play may be a first look: then there is no such line
  if (later !== /\?\?\? · \d+ more looks? opens? later/.test(all)) errors.push(later ? 'no "??? · N more looks open later" line' : 'a "??? · N more looks open later" line with none to open');
  return errors.concat(W.SKINS.filter(k => !k.first && all.includes(k.n)).map(k => `${k.n} is named at prestige 0`));
}

/* The bare dev build, opened on a save made in another look: no page errors, no Look row in the Menu, and the
   other look's name nowhere. Returns what went wrong. */
async function bare(browser, save) {
  const page = await browser.newPage({ viewport: { width: 360, height: 740 } }), errors = [];
  page.on('pageerror', e => errors.push('page error: ' + e.message));
  await page.addInitScript(text => localStorage.setItem('foundry-floor-dev-save', text), JSON.stringify(Object.assign({}, save, { skin: W.SKINS[1].id })));
  await page.goto('file://' + HTML.replace('-dev.html', '-bare-dev.html'));
  await page.waitForTimeout(800);
  const sameArt = await page.evaluate(look => {
    const A = window.FFArt, first = window.FW.skin();
    return A.pin(3, look).toDataURL() === A.pin(3, first).toDataURL();
  }, W.SKINS[1].id);
  if (!sameArt) errors.push('a saved prestige stamp did not use the bare build’s first look');
  await page.evaluate(() => document.querySelector('#tabs button[data-tab="menu"]').click()); await page.waitForTimeout(200);
  if (await page.$('#panel button:has-text("Look:")')) errors.push('a Look row in the Menu');
  const text = await page.evaluate(() => document.body.innerText);
  if (text.includes(W.SKINS[1].n)) errors.push(`${W.SKINS[1].n} is named`);
  await page.close();
  return errors;
}

/* Industrial names and words that a skin calls something else, unless the skin uses the same word itself. */
function bannedFor(k) {
  const D = W.DICT, own = [], banned = new Map();
  const forms = v => { const [a, b] = v.split('|'); return [a, b || W.pluralOf(a)]; };
  const first = (e, col) => [].concat(e[col])[0];
  for (const table of ['item', 'machine', 'build', 'room', 'research', 'rarity', 'tier', 'op', 'perk', 'flaw', 'term', 'milestone', 'upgrade', 'away', 'level'])
    for (const key of Object.keys(D[table])) {
      if (table === 'milestone' && key.startsWith('look_')) continue; // see ownLine
      const e = D[table][key], ind = first(e, 0), mine = first(e, k);
      own.push(...forms(mine));
      if (ind !== mine) for (const f of forms(ind)) banned.set(f, `${table}:${key}`);
    }
  D.names[0].forEach((n, i) => { own.push(D.names[k][i]); if (n !== D.names[k][i]) banned.set(n, 'a staff name'); });
  const mineText = own.join('\n').toLowerCase(), esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return [...banned].filter(([p]) => p.length >= 3).map(([p, from]) => [new RegExp(`(^|[^A-Za-z])${esc(p)}(?![A-Za-z])`, 'i'), p, from])
    .filter(([re]) => !re.test(mineText));
}

(async () => {
  if (!fs.existsSync(HTML)) { console.error('Build first: node build.js'); process.exit(2); }
  const { chromium } = require('playwright');
  const browser = await chromium.launch(), save = lateGame();
  let bad = 0;
  for (let k = 0; k < W.SKINS.length; k++) {
    const id = W.SKINS[k].id, { lines, errors } = await walk(browser, Object.assign({}, save, { skin: id }));
    if (DUMP) { fs.mkdirSync(DUMP, { recursive: true }); fs.writeFileSync(path.join(DUMP, id + '.txt'), lines.join('\n') + '\n'); }
    const found = [];
    for (const e of errors) found.push('page error: ' + e);
    for (const l of lines) if (/\{[A-Za-z]/.test(l)) found.push('unfilled token: ' + l);
    if (k > 0) for (const [re, p, from] of bannedFor(k)) for (const l of lines) if (re.test(l) && !ALLOW.some(a => a.test(l)) && !ownLine(l)) found.push(`"${p}" (${from}): ${l.slice(0, 140)}`);
    console.log(`${id}: ${lines.length} lines of text, ${found.length ? found.length + ' problems' : 'clean'}`);
    for (const f of [...new Set(found)]) console.log('  ' + f);
    bad += found.length;
  }
  // Chinese, in each look it names (and a save in a look it doesn't, which shows as the first): every line in Chinese
  // but for names kept in English (the game's and the looks') and units.
  for (const id of [W.SKINS[2].id, ...Object.keys(require('../src/zh.js').looks).slice(1)]) {
    const { lines, errors, missed } = await walk(browser, Object.assign({}, save, { skin: id }), 'zh');
    if (DUMP) { fs.writeFileSync(path.join(DUMP, `zh-${id}.txt`), lines.join('\n') + '\n'); fs.writeFileSync(path.join(DUMP, `zh-${id}-missed.txt`), missed.join('\n') + '\n'); }
    const KEEP = /Language · 语言|\bEnglish\b|\bII+\b|\bAI\b|Anthropic|Claude Code|OpenAI|ChatGPT Codex|Jersey 15|SIL Open Font License|HTML|KiB|(?<=\d)(K|M|B|T|Qa|Qi)\b|\b(kW|fps|dev|v\d[\w.-]*|QR|ID|OK)\b/g;
    const LOOKS = new RegExp(W.SKINS.map(k => k.n).join('|'), 'g'); // the looks' names stay English
    const found = errors.map(e => 'page error: ' + e)
      .concat(lines.filter(l => /\{[A-Za-z]/.test(l)).map(l => 'unfilled token: ' + l))
      .concat(lines.filter(l => /[A-Za-z]{2,}/.test(l.replace(/^\[[a-z-]+\] /, '').replace(LOOKS, '').replace(KEEP, ''))).map(l => 'English: ' + l.slice(0, 140)));
    console.log(`zh (${id}): ${lines.length} lines of text, ${found.length ? found.length + ' problems' : 'clean'}`);
    for (const f of [...new Set(found)]) console.log('  ' + f);
    bad += found.length;
  }
  const locked = await lockedNames(browser);
  console.log(`prestige 0: ${locked.length ? locked.length + ' problems' : 'no locked look named'}`);
  for (const f of locked) console.log('  ' + f);
  bad += locked.length;
  const bareErrors = await bare(browser, save);
  console.log(`bare: ${bareErrors.length ? bareErrors.length + ' problems' : 'clean'}`);
  for (const f of bareErrors) console.log('  ' + f);
  bad += bareErrors.length;
  await browser.close();
  process.exit(bad ? 1 : 0);
})();
