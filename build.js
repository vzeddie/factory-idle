#!/usr/bin/env node
/* Compiles src/ into one self-contained HTML file. Usage: node build.js [version] */
const fs = require('fs');
const path = require('path');

const version = process.argv[2] || process.env.VERSION || 'dev';
if (!/^(dev|v\d+\.\d+)$/.test(version)) throw new Error(`Bad version "${version}": expected vX.Y`);
const read = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');

const font = (family, weight, file) => `@font-face{font-family:'${family}';font-weight:${weight};font-display:swap;` +
  `src:url(data:font/woff2;base64,${fs.readFileSync(path.join(__dirname, 'src', 'fonts', file)).toString('base64')}) format('woff2')}`;
const fonts = [
  font('Big Shoulders', 800, 'big-shoulders-display-latin-800-normal.woff2'),
  font('Barlow', 500, 'barlow-latin-500-normal.woff2'),
  font('Barlow', 600, 'barlow-latin-600-normal.woff2'),
].join('\n');
const notice = '/* Embedded fonts: Barlow and Big Shoulders Display, SIL Open Font License 1.1 (see src/fonts). */';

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

let html = read('index.html');
html = fill(html, '/*@@CSS@@*/', `${notice}\n${fonts}\n${read('style.css')}`);
html = fill(html, '/*@@ENGINE@@*/', script('engine.js'));
html = fill(html, '/*@@UI@@*/', fill(script('ui.js'), '@@VERSION@@', version));

const out = path.join(__dirname, 'dist', version === 'dev' ? 'factory-idle.html' : `factory-idle-${version}.html`);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log(`${path.relative(__dirname, out)} (${(html.length / 1024).toFixed(0)} KB)`);
