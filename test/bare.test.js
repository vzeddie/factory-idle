/* The bare build (node build.js makes factory-idle-bare.html): the whole game in the first look only. Builds into a
   temporary folder and checks the page itself, not the source. */
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const { execFileSync } = require('child_process');
const F = require('../src/engine.js');
const FW = require('../src/words.js');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bare-'));
execFileSync(process.execPath, [path.join(__dirname, '..', 'build.js'), '--out', dir]);
const file = n => fs.readFileSync(path.join(dir, n), 'utf8');
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

for (const name of ['factory-idle.html', 'factory-idle-dev.html', 'factory-idle-bare.html', 'factory-idle-bare-dev.html']) {
  test(`${name}: the page knows its commit, date and build kind`, () => {
    const html = file(name), kind = name.replace(/^factory-idle-?|\.html$/g, '').replace(/-/g, ' ').replace(/^$/, 'release');
    assert(/commit: '([0-9a-f]{7}(-dirty)?|unknown)', date: '(\d{4}-\d\d-\d\d|unknown)', kind: '([a-z ]+)'/.test(html));
    assert(html.includes(`kind: '${kind}'`), kind);
  });
}
for (const name of ['factory-idle-bare.html', 'factory-idle-bare-dev.html']) {
  const html = file(name), full = file(name.replace('-bare', ''));
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  // The page's scripts in order: words, engine, art, interface. The first three need no page to run.
  const page = vm.createContext({ console });
  for (const code of scripts.slice(0, 3)) vm.runInContext(code, page);
  const { FW: W, FF: E, FFArt: A } = page;

  test(`${name}: every script parses, and there is one look, the first`, () => {
    assert.strictEqual(scripts.length, 4);
    scripts.forEach(code => new vm.Script(code));
    assert.strictEqual(W.SKINS.length, 1);
    assert.deepStrictEqual(Object.keys(A.PINS).sort(), Array.from(E.MILESTONES, m => m.id).sort());
    assert.strictEqual(W.SKINS[0].id, FW.SKINS[0].id);
    assert.strictEqual(W.word('item', 'iron_ore'), FW.word('item', 'iron_ore'));
    assert.strictEqual(A.useSkin(FW.SKINS[1].id), false, 'no other look has art');
  });

  test(`${name}: no other look's name, id, words or facts in the page`, () => {
    for (const k of FW.SKINS.slice(1)) {
      assert(!html.includes(k.n), `${k.n} is in the page`);
      assert(!new RegExp(`\\b${k.id}\\b`).test(html), `${k.id} is in the page`);
      for (const f of Object.values(FW.FACTS[k.id] || {})) for (const [fact] of Object.values(f)) if (fact) assert(!html.includes(fact), `a ${k.id} fact is in the page`);
    }
    // Every machine and good named differently in another look: that name is nowhere in the page.
    const mine = new Set(Object.values(FW.DICT).flatMap(t => Object.values(t).map(e => JSON.stringify(e[0]))).join(' ').match(/[A-Za-z][A-Za-z -]+/g));
    for (let k = 1; k < FW.SKINS.length; k++)
      for (const t of ['item', 'machine', 'room'])
        for (const e of Object.values(FW.DICT[t])) {
          const n = e[k].split('|')[0];
          if (n.length >= 6 && ![...mine].some(m => m.includes(n))) assert(!new RegExp(`(^|[^A-Za-z])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z])`).test(html), `${FW.SKINS[k].id} ${t} "${n}" is in the page`);
        }
  });

  test(`${name}: a save from another look plays here, keeps its look, and shows it again in the full build`, () => {
    const s = F.newState(); s.skin = FW.SKINS[1].id; s.chosen = true;
    s.legacy.runs = [{level: 1, pressures: ['power'], earned: 0, rp: 0, born: 0, end: 1, share: 0, counted: true, skin: s.skin}];
    s.legacy.miles = ['look_' + s.skin]; s.legacy.mile = {['look_' + s.skin]: 1};
    const here = E.revive(JSON.parse(JSON.stringify(s)));
    const back = F.revive(JSON.parse(JSON.stringify(here)));
    assert.deepStrictEqual(F.prestigePins(back), [[1, s.skin]]);
    assert.deepStrictEqual(back.legacy.miles, s.legacy.miles);
    assert.deepStrictEqual(back.legacy.mile, s.legacy.mile);
    assert.strictEqual(here.skin, FW.SKINS[1].id, 'the bare build keeps the look field');
    assert.strictEqual(W.use(here.skin), FW.SKINS[0].id, 'and shows the first look');
    E.createSim(here).run(300); // five simulated minutes
    assert.strictEqual(here.skin, FW.SKINS[1].id);
    assert.strictEqual(F.revive(JSON.parse(JSON.stringify(here))).skin, FW.SKINS[1].id, 'back in the full build');
    assert.strictEqual(F.revive(Object.assign(JSON.parse(JSON.stringify(s)), { skin: 'nope' })).skin, FW.SKINS[0].id, 'the full build still drops an unknown look');
  });

  test(`${name}: at least 20% smaller than the full build`, () => { // 30% with eight looks; five since three were archived
    assert(html.length < full.length * 0.8, `${html.length} vs ${full.length}`);
  });
}
fs.rmSync(dir, { recursive: true });
console.log(passed, 'tests passed');
