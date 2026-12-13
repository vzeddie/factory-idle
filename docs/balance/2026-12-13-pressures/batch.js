// node batch.js out.json '[{name, opts}]' : runs configs in parallel (8 at a time)
const { execFile } = require('child_process'); const fs = require('fs');
const [out, list] = [process.argv[2], JSON.parse(fs.readFileSync(process.argv[3]))];
const res = {}; let i = 0, live = 0;
const next = () => { if (i >= list.length) { if (!live) fs.writeFileSync(out, JSON.stringify(res)); return; }
  const c = list[i++]; live++;
  execFile('node', [__dirname + '/run.js', JSON.stringify(c.opts)], { maxBuffer: 1e8 }, (e, so, se) => { live--; res[c.name] = e ? { err: String(se || e) } : JSON.parse(so); console.error('done', c.name); next(); }); };
for (let k = 0; k < 8; k++) next();
