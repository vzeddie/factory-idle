#!/usr/bin/env node
/* Compiles src/ into self-contained HTML files: the game, and a dev build that plays at up to 10x and can skip
   ahead, with its own save. Usage: node build.js [version] */
const fs = require('fs');
const path = require('path');

const version = process.argv[2] || process.env.VERSION || 'dev';
if (!/^(dev|v\d+\.\d+)$/.test(version)) throw new Error(`Bad version "${version}": expected vX.Y`);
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
const script = f => {
  const code = read(f);
  if (/<\/script/i.test(code)) throw new Error(`${f} contains </script`);
  return code;
};

function page(dev) {
  let html = read('index.html');
  html = fill(html, '/*@@CSS@@*/', `${notice}\n${fonts}\n${read('style.css')}`);
  html = fill(html, '/*@@WORDS@@*/', script('words.js'));
  html = fill(html, '/*@@ENGINE@@*/', script('engine.js'));
  // The shared art and the industrial skin, then each other skin's art, which registers itself with it.
  html = fill(html, '/*@@ART@@*/', ['art.js', 'art-scifi.js', 'art-fantasy.js', 'art-agrarian.js', 'art-forestry.js', 'art-reef.js', 'art-encore.js', 'art-stardust.js'].map(script).join('\n'));
  html = fill(html, '/*@@UI@@*/', fill(fill(script('ui.js'), '@@VERSION@@', version), '@@DEV@@', dev ? 'on' : 'off'));
  return html;
}

const name = version === 'dev' ? 'factory-idle' : `factory-idle-${version}`;
for (const dev of [false, true]) {
  const out = path.join(__dirname, 'dist', `${name}${dev ? '-dev' : ''}.html`), html = page(dev);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  console.log(`${path.relative(__dirname, out)} (${(html.length / 1024).toFixed(0)} KB)`);
}
