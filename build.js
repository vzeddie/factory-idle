#!/usr/bin/env node
/* Compiles src/ into self-contained HTML files: the game, and a dev build that plays at up to 10x and can skip
   ahead, with its own save; and the same pair "bare", with only the first look (SKINS[0]): its names, art and colours.
   Usage: node build.js [version] [--out DIR] [--notes FILE] */
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2), outAt = args.indexOf('--out');
const outDir = outAt >= 0 ? path.resolve(args.splice(outAt, 2)[1]) : path.join(__dirname, 'dist');
const notesAt = args.indexOf('--notes');
const notes = notesAt < 0 ? [] : JSON.parse(fs.readFileSync(args.splice(notesAt, 2)[1], 'utf8'));
const syncEndpoint = process.env.SAVE_SYNC_URL;
const syncUrl = syncEndpoint && syncEndpoint !== 'off' ? new URL(syncEndpoint) : null;
if (syncUrl && ((syncUrl.protocol !== 'https:' && !(syncUrl.protocol === 'http:' && syncUrl.hostname === '127.0.0.1')) ||
  syncUrl.href !== syncUrl.origin + '/')) throw new Error('SAVE_SYNC_URL must be an HTTPS origin or a loopback development origin');
const version = args[0] || process.env.VERSION || 'dev';
if (!/^(dev|v\d+\.\d+(\.\d+)?)$/.test(version)) throw new Error(`Bad version "${version}": expected vX.Y.Z`); // vX.Y: an old tag rebuilt
// Which commit and day this is, for the About screen and the saves. Rebuilding one commit gives the same file.
const git = (...a) => { try { return require('child_process').execFileSync('git', a, { cwd: __dirname, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { return ''; } };
const commit = (process.env.GITHUB_SHA || '').slice(0, 7) || git('rev-parse', '--short=7', 'HEAD') || 'unknown';
const dirty = !process.env.GITHUB_SHA && commit !== 'unknown' && git('status', '--porcelain', '--', 'src') !== '';
const date = git('log', '-1', '--format=%cs') || 'unknown';
const read = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');

const font = (family, weight, file) => `@font-face{font-family:'${family}';font-weight:${weight};font-display:swap;` +
  `src:url(data:font/woff2;base64,${fs.readFileSync(path.join(__dirname, 'src', 'fonts', file)).toString('base64')}) format('woff2')}`;
const fonts = [
  font('Jersey 15', 400, 'jersey-15-latin-400-normal.woff2'),
].join('\n');
const notice = '/* Embedded font: Jersey 15, Copyright 2023 The Soft Type Project Authors, SIL Open Font License 1.1 (see src/fonts). */';

// split/join, not replace(): "$" in the inserted code must stay literal.
const fill = (text, marker, value) => {
  const parts = text.split(marker);
  if (parts.length !== 2) throw new Error(`Expected exactly one ${marker}`);
  return parts.join(value);
};
const script = (f, code = read(f)) => {
  if (/<\/script/i.test(code)) throw new Error(`${f} contains </script`);
  return code;
};

/* The text between a pair of /*@@LOOKS@@*\/ marker lines is kept as it is in the full build and handed to `bare` in the
   bare one; the marker lines themselves never reach a build. */
const looks = (f, isBare, bare) => {
  const parts = read(f).split(/^\/\*@@LOOKS@@\*\/.*\n/m);
  if (parts.length !== 3) throw new Error(`Expected one pair of /*@@LOOKS@@*/ lines in ${f}`);
  return parts[0] + (isBare ? bare() : parts[1]) + parts[2];
};
/* The dictionary cut to the first look: every entry, whatever its fields, holds one column per look in SKINS order,
   so column 0 is the first look's. Anything not in that shape stops the build. */
function firstLook() {
  const W = require('./src/words.js'), n = W.SKINS.length;
  const col = (e, where) => {
    const ok = Array.isArray(e) && e.length === n && e.every(v => typeof v === 'string' || (Array.isArray(v) && Array.isArray(e[0]) && v.length === e[0].length));
    if (!ok) throw new Error(`words.js ${where}: expected ${n} columns, one per look, each a string or the same-sized array`);
    return e.slice(0, 1);
  };
  const DICT = {};
  for (const [t, v] of Object.entries(W.DICT))
    DICT[t] = Array.isArray(v) ? col(v, t) : Object.fromEntries(Object.entries(v).map(([k, e]) => [k, col(e, `${t}.${k}`)]));
  for (const k of W.SKINS.slice(1)) delete DICT.milestone['look_' + k.id]; // each look's own achievement names its look
  const id = W.SKINS[0].id, FACTS = W.FACTS[id] ? { [id]: W.FACTS[id] } : {};
  return `const SKINS = ${JSON.stringify(W.SKINS.slice(0, 1))};\nconst DICT = ${JSON.stringify(DICT)};\nconst FACTS = ${JSON.stringify(FACTS)};\n`;
}
// The shared art and the first look's, then each other look's art, which registers itself with it.
const ART = ['art.js', 'art-scifi.js', 'art-fantasy.js', 'art-agrarian.js', 'art-forestry.js', 'art-reef.js', 'art-encore.js', 'art-stardust.js'];

function page(dev, bare) {
  let html = read('index.html');
  html = fill(html, '/*@@CSS@@*/', `${notice}\n${fonts}\n${looks('style.css', bare, () => '')}`);
  html = fill(html, '/*@@WORDS@@*/', script('words.js', looks('words.js', bare, firstLook)) + '\n' + script('zh.js', looks('zh.js', bare, () => '')));
  html = fill(html, '/*@@ENGINE@@*/', script('engine.js'));
  const art = (bare ? ART.slice(0, 1) : ART).map(f => script(f));
  art.push(script('art-pins.js', looks('art-pins.js', bare, () => '')));
  if (syncUrl && !dev) art.push(script('vendor/qrcode-generator.js', '/*\n' + read('vendor/qrcode-generator.LICENSE') + '*/\n' + read('vendor/qrcode-generator.js')));
  html = fill(html, '/*@@ART@@*/', art.join('\n'));
  const kind = [bare && 'bare', dev && 'dev'].filter(Boolean).join(' ') || 'release';
  let ui = fill(fill(script('ui.js'), '@@VERSION@@', version), '@@DEV@@', dev ? 'on' : 'off');
  for (const [k, v] of [['COMMIT', commit + (dirty ? '-dirty' : '')], ['DATE', date], ['KIND', kind]]) ui = fill(ui, `@@${k}@@`, v);
  const sync = syncUrl && !dev
    ? fill(script('device-sync.js'), '/*@@SAVE_SYNC_URL@@*/ null', JSON.stringify(syncUrl.origin))
    : 'const deviceSync = { mark() {}, menu: () => [], pairing: () => false, pull() {}, push() {}, start() {} };';
  ui = fill(ui, '/*@@DEVICE_SYNC@@*/', sync);
  // Keep release text inert inside the inline script, even when it contains HTML.
  ui = fill(ui, '/*@@RELEASE_NOTES@@*/ []', JSON.stringify(notes).replaceAll('<', '\\u003c'));
  html = fill(html, '/*@@UI@@*/', ui);
  return html;
}

const name = version === 'dev' ? 'factory-idle' : `factory-idle-${version}`;
for (const bare of [false, true]) for (const dev of [false, true]) {
  const out = path.join(outDir, `${name}${bare ? '-bare' : ''}${dev ? '-dev' : ''}.html`), html = page(dev, bare);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  console.log(`${path.relative(process.cwd(), out)} (${(html.length / 1024).toFixed(0)} KB)`);
}
