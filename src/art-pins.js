/* Enamel pins. Compose a die on a transparent 48-pixel grid and finish it with the same
   double-size outlines as the game sprites. Goods and theme stamps use the look's real art. */
(function(root) {
'use strict';
const A = root.FFArt || require('./art.js'), F = A.kit.F;
const { rows, cached, mix } = A.kit;

// A die, its central emblem, and the embellishment step within that particular series.
const PINS = {
  black: ['purse', 'coin'], payroll: ['purse', 'crew', 1], trader: ['purse', 'scales', 2],
  tycoon: ['purse', 'gold_ingot', 3], magnate: ['purse', 'crown', 4],
  industry: ['purse', 'gear', 5], mogul: ['purse', 'crown', 6],
  supply: ['crate', 'iron_ore'], line: ['wheel', 'copper_ingot'], mass: ['wheel', 'steel', 4],
  curious: ['flask', 'spark'], scholar: ['book', 'quill'], professor: ['book', 'cap', 2],
  peer: ['book', 'assay_report', 1], polymath: ['book', 'stars', 5],
  maxed: ['wheel', 'chevrons', 5], thinktank: ['flask', 'chip', 4], archivist: ['book', 'dossier', 4],
  elbow: ['key', 'plan', 0], portals: ['portals'], fullchain: ['chain'], redline: ['meter'],
  fine: ['jewel', 'facet'], pristine: ['jewel', 'spark', 2], perfect: ['jewel', 'stars', 5],
  topgrade: ['scroll', 'crown', 3], clock: ['clock', 'hands'], symphony: ['clock', 'notes', 4],
  tinker: ['spanner', 'screw'], perfectionist: ['spanner', 'gear', 2],
  clockmaker: ['clock', 'gear', 3], virtuoso: ['spanner', 'notes', 4], grandmaster: ['spanner', 'crown', 6],
  star: ['star', 'crew'], dreamteam: ['star', 'trio', 3],
  waste: ['cycle', 'scrap'], zerowaste: ['cycle', 'gear', 4], washed: ['drop', 'iron_ore'],
  sweep: ['drop', 'broom', 4], automaton: ['wheel', 'robot', 1], workforce: ['wheel', 'robot', 5],
  liftoff: ['orbit', 'satellite'], constellation: ['orbit', 'satellite', 4],
  swarm: ['wing', 'drone', 3], titanic: ['crate', 'titanium', 4],
  escape: ['comet', 'rocket'], program: ['comet', 'rocket', 2], armada: ['comet', 'rocket', 6],
  estate: ['map', 'keys', 4], openplan: ['map', 'burst', 2], walltowall: ['map', 'tiles', 5],
  nightowl: ['moon', 'owl'], collector: ['crate', 'lens', 5],
  blueskies: ['wing', 'cloud'], freshair: ['drop', 'flux', 2], netzero: ['cycle', 'leaf', 5],
  lightson: ['bulb', 'bolt'], sunny: ['sun', 'tiles', 2], surplus: ['bulb', 'cell', 4],
  spotless: ['jewel', 'drop', 3], tightship: ['wing', 'anchor', 3],
  wellkept: ['spanner', 'drop', 1], crewchief: ['helm', 'gear', 2], overhaul: ['helm', 'spanner', 5],
  fullsteam: ['helm', 'cloud', 4], shortruns: ['drop', 'chevrons', 2], onemain: ['wheel', 'drop', 3],
  look_industrial: ['helm', 'flame', 1],
  crates_20: ['crate', 'spark', 1], crates_100: ['crate', 'coin', 2], crates_400: ['crate', 'stars', 3], crates_1000: ['crate', 'crown', 6], golden: ['crate', 'gold_ingot', 6],
};
/*@@LOOKS@@*/
Object.assign(PINS, {
  look_agrarian: ['sun', 'wheat', 2], look_forestry: ['leaf'], look_reef: ['drop', 'coral', 2],
  look_stardust: ['orbit', 'stars', 3],
});
/*@@LOOKS@@*/
const roomMarks = ['gear', 'plan', 'wheel', 'flame', 'plane', 'leaf', 'spanner', 'rocket'];
for (const [i, room] of F.ROOMS.slice(0, F.BUYABLE).entries()) {
  if (i > 1) PINS['room_' + room.id] = ['key', roomMarks[i], i - 1];
  PINS['flawless_' + room.id] = ['rosette', roomMarks[i], i];
  PINS['plots_' + room.id] = ['map', roomMarks[i], i]; // a full set of its plots
}

// Silhouettes stamped into enamel. A one-pixel metal line separates each small inlay from its field.
const marks = {
  spark: ['...x...', '...x...', '..xxx..', 'xxxxxxx', '..xxx..', '...x...', '...x...'],
  stars: ['..x....x.', '.xxx..xxx', 'xxxxx..x.', '.xxx.....', '..x...x..', '.....xxx.', '......x..'],
  coin: ['..xxx..', '.x.x.x.', 'x.xxx.x', 'x.x...x', 'x..xx.x', 'x...x.x', '.xxx.x.', '..xxx..'],
  crew: ['..xxx..', '.xxxxx.', '..xxx..', '...x...', '.xx.xx.', 'xxxxxxx', 'xx.x.xx'],
  trio: ['...xx...', 'xx.xx.xx', 'xx....xx', '...xx...', '..xxxx..', 'xx.xx.xx', 'xxxxxxxx'],
  scales: ['...x...', 'xxxxxxx', '.x.x.x.', 'x.xx..x', 'xxx.xxx', '...x...', '.xxxxx.'],
  crown: ['x..x..x', 'xx.x.xx', 'xxxxxxx', '.xxxxx.', '.xxxxx.'],
  chevrons: ['...x...', '..xxx..', '.xx.xx.', 'xx...xx', '...x...', '..xxx..', '.xx.xx.', 'xx...xx'],
  quill: ['.....xx', '....xxx', '...xxx.', '..xxxx.', '.xxx...', '.xx....', 'x......'],
  cap: ['...xx...', '.xxxxxx.', 'xxxxxxxx', '..xxxx.x', '..xxxx.x', '...xx..x'],
  facet: ['..xxxx..', '.x.xx.x.', 'xxxxxxxx', '.x.xx.x.', '..xxxx..', '...xx...'],
  hands: ['...x...', '...x...', '...x..x', '...xxx.', '..xx...', '.......'],
  notes: ['..xxxxx', '..x...x', '..x...x', '..x...x', '.xx..xx', 'xxx.xxx', '.x...x.'],
  screw: ['..xxx..', '.xxx.x.', 'xxx.xxx', 'xx.xxxx', 'x.xxxxx', '.xxxxx.', '..xxx..'],
  broom: ['.....xx', '....xx.', '...xx..', '..xxx..', '.xxxxx.', 'xxxxxxx', 'x.x.x.x'],
  keys: ['.xx..xx', 'x..xx.x', '.xxxxx.', '..x..x.', '..xx.xx', '..x..x.', '..xx.xx'],
  burst: ['x..x..x', '.x.x.x.', '..xxx..', 'xxxxxxx', '..xxx..', '.x.x.x.', 'x..x..x'],
  tiles: ['xxx.xxx', 'xxx.xxx', 'xxx.xxx', '.......', 'xxx.xxx', 'xxx.xxx', 'xxx.xxx'],
  owl: ['x.....x', 'xx...xx', 'xxxxxxx', 'x.x.x.x', 'xx.x.xx', '.xxxxx.', '..x.x..'],
  cloud: ['...xx..', '..xxxx.', '.xxxxxx', 'xxxxxxx', '.xxxxx.'],
  leaf: ['.....xx', '...xxxx', '..xx.xx', '.xx.xxx', '.x.xxx.', 'xxxxx..', 'x......'],
  bolt: ['...xxxx', '..xxxx.', '.xxxx..', 'xxxxxxx', '...xxx.', '..xxx..', '.xx....'],
  drop: ['...x...', '..xxx..', '..xxx..', '.xxxxx.', 'xxx.xxx', 'xxx.xxx', '.xxxxx.'],
  anchor: ['..xxx..', '..x.x..', '...x...', '.xxxxx.', '...x...', 'x..x..x', 'xxxxxxx', '..xxx..'],
  spanner: ['.x...x.', 'xx...xx', 'xxxxxxx', '.xxxxx.', '...xx..', '...xx..', '...xx..', '...xx..'],
  flame: ['....x..', '...xx..', '.x.xxx.', '.xxxxx.', 'xxxxxxx', 'xx.x.xx', '.xx.xx.'],
  wand: ['.....x..', '....xxx.', '...xxxxx', '....xxx.', '...x.x..', '..x.....', '.x......', 'x.......'],
  wheat: ['...x...', '.x.x.x.', '.xxxxx.', '...x...', 'xx.x.xx', '.xxxxx.', '...x...', '...x...'],
  coral: ['..x..x.', 'x.x..xx', 'xxx..x.', '..x.xx.', '..xxx.x', '.x.x.xx', '.xxxxx.', '...xx..'],
  plane: ['.....xx', '....xxx', '.x.xxx.', '.xxxxx.', 'xxxxxxx', '..xx...', '.xxx...'],
  wheel: ['..xxx..', '.x.x.x.', 'x.xxx.x', 'xxxxxxx', 'x.xxx.x', '.x.x.x.', '..xxx..'],
  plan: ['xxxx...', 'x..x...', 'x..xxxx', 'x.....x', 'xxxxxxx'],
};
// The outline follows the subject: a stoppered flask, an open book, a clipped shipping case,
// a moon with a crescent bite. Points are in art pixels, clockwise around each die.
const dies = {
  purse: [[12, 7], [18, 9], [24, 5], [30, 9], [36, 7], [32, 16], [33, 21], [40, 28], [41, 35], [36, 41], [13, 41], [7, 36], [8, 29], [15, 19], [15, 16]],
  crate: [[6, 14], [29, 6], [42, 12], [42, 34], [19, 43], [6, 35]],
  flask: [[18, 4], [30, 4], [30, 9], [28, 10], [28, 17], [40, 34], [39, 40], [34, 42], [12, 42], [8, 39], [8, 34], [20, 17], [20, 10], [18, 9]],
  book: [[4, 10], [13, 8], [23, 12], [33, 8], [42, 9], [43, 35], [34, 35], [24, 40], [13, 36], [5, 37]],
  jewel: [[4, 19], [14, 8], [33, 8], [43, 19], [24, 42]],
  scroll: [[9, 8], [34, 7], [39, 10], [38, 16], [35, 16], [33, 32], [39, 32], [39, 37], [36, 40], [10, 41], [6, 38], [7, 32], [11, 31], [13, 15], [8, 15]],
  spanner: [[9, 5], [16, 12], [21, 11], [23, 7], [18, 2], [25, 4], [31, 10], [31, 18], [27, 22], [40, 35], [41, 39], [36, 43], [32, 42], [18, 27], [12, 28], [6, 23], [4, 15]],
  drop: [[23, 3], [26, 10], [34, 19], [40, 27], [39, 34], [34, 40], [25, 43], [16, 41], [9, 36], [7, 29], [11, 21], [18, 13]],
  wing: [[3, 9], [13, 13], [19, 13], [25, 17], [31, 13], [44, 9], [41, 19], [37, 24], [39, 24], [35, 30], [30, 34], [24, 40], [16, 34], [9, 30], [6, 24], [10, 25], [5, 18]],
  comet: [[5, 6], [19, 13], [18, 5], [30, 14], [32, 8], [39, 19], [42, 29], [39, 37], [30, 42], [21, 41], [13, 35], [8, 24], [14, 27], [7, 18], [14, 20]],
  map: [[4, 11], [16, 7], [27, 12], [41, 6], [43, 35], [29, 42], [16, 37], [6, 41]],
  moon: [[32, 5], [24, 13], [22, 21], [27, 27], [34, 30], [42, 28], [37, 37], [29, 42], [18, 42], [10, 36], [6, 28], [6, 19], [12, 11], [22, 6]],
  bulb: [[16, 6], [28, 5], [36, 10], [40, 18], [38, 26], [31, 32], [30, 39], [26, 43], [20, 42], [17, 38], [16, 32], [10, 25], [8, 17], [11, 10]],
  helm: [[7, 25], [9, 17], [14, 12], [19, 10], [19, 6], [28, 5], [29, 10], [35, 13], [39, 19], [41, 28], [44, 31], [41, 35], [7, 37], [4, 33], [4, 29]],
};
const colors = {
  purse: 'g', crate: 'r', wheel: 'n', flask: 'b', book: 'v', jewel: 'I', scroll: 'r',
  clock: 'v', spanner: 'b', star: 'r', cycle: 'g', drop: 'b', orbit: 'v', wing: 'n',
  comet: 'r', map: 'g', moon: 'v', bulb: 'b', sun: 'r', helm: 'n', rosette: 'r',
};
const P = {
  o: '#241e22', d: '#89512d', m: '#d39655', l: '#f8d799', w: '#fff0c5',
  D: '#865722', M: '#e1ad49', L: '#ffe89c', W: '#fff6cf',
  s: '#637582', S: '#aebfc4', h: '#eff8f2',
  n: '#183e48', b: '#28727b', t: '#59aaa9', a: '#b2e8d5',
  v: '#443659', u: '#80689e', p: '#d3bbeb',
  r: '#8f3936', R: '#e56044', f: '#ffa36d', e: '#f9e5bb',
  g: '#184a40', G: '#428467', y: '#a1cf76',
  i: '#245475', I: '#5fb3d0', j: '#b3e8ed', k: '#efffff'
};
function compose(g, design, skin) {
  const [form, emblem, rank = 0] = design;
  const goods = [];
  const side = 48, grid = Array.from({ length: side }, () => Array(side).fill('.'));
  function dot(x, y, c) { if (x >= 0 && y >= 0 && x < side && y < side) grid[y][x] = c; }
  function line(x, y, X, Y, c, th = 1) {
    const n = Math.max(Math.abs(X - x), Math.abs(Y - y), 1);
    for (let k = 0; k <= n; k++) {
      const a = Math.round(x + (X - x) * k / n), b = Math.round(y + (Y - y) * k / n);
      for (let j = 0; j < th; j++) for (let i = 0; i < th; i++) dot(a + i, b + j, c);
    }
  }
  function poly(points, fill, edge = 'o') {
    const pts = points.map(([x, y]) => [Math.round(x), Math.round(y)]);
    // Fill only the scanline spans between crossings, leaving any cut-outs clear.
    const ys = pts.map(point => point[1]), bottom = Math.max(...ys);
    for (let y = Math.min(...ys); y <= bottom; y++) {
      const crossings = [];
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[j];
        if ((ay > y) !== (by > y)) crossings.push(ax + (y - ay) * (bx - ax) / (by - ay));
      }
      crossings.sort((a, b) => a - b);
      for (let i = 0; i < crossings.length; i += 2) {
        for (let x = Math.ceil(crossings[i]); x < crossings[i + 1]; x++) dot(x, y, fill);
      }
    }
    for (let i = 0; i < pts.length; i++) line(...pts[i], ...pts[(i + 1) % pts.length], edge);
  }
  function oval(x, y, rx, ry, fill, edge) {
    for (let b = -ry; b <= ry; b++) for (let a = -rx; a <= rx; a++) {
      if ((a / rx) ** 2 + (b / ry) ** 2 <= 1) dot(x + a, y + b, edge && (a / (rx - 1)) ** 2 + (b / (ry - 1)) ** 2 > 1 ? edge : fill);
    }
  }
  function shine(x, y, c = 'W') { line(x - 2, y, x + 2, y, c); line(x, y - 2, x, y + 2, c); }
  function ring(x, y, rx, ry, metal, field) {
    oval(x, y, rx, ry, metal[0], 'o'); oval(x, y - 1, rx - 2, ry - 2, metal[2], metal[1]);
    oval(x, y, rx - 3, ry - 3, field, metal[0]);
  }
  const bronze = ['d', 'm', 'l'], silver = ['s', 'S', 'h'], gold = ['D', 'M', 'L'];
  function key(stage) {
    const metal = stage === 0 ? bronze : stage < 3 ? silver : gold, [shadow, mid, hi] = metal;
    // A common ward and bow unite the room keys. Each bow bears its own mark.
    const shaft = [[18, 22], [21, 19], [40, 36], [40, 39], [38, 41], [36, 40], [34, 43], [32, 41], [33, 38], [31, 37], [29, 39], [27, 37], [29, 34], [17, 24]];
    poly(shaft, mid); line(23, 23, 38, 36, hi); line(20, 25, 29, 33, shadow);
    if (stage >= 3) {
      poly([[4, 23], [2, 14], [6, 16], [5, 11], [13, 16], [20, 20], [16, 26], [9, 25]], mid);
      poly([[22, 15], [28, 8], [37, 4], [35, 10], [40, 8], [34, 16], [28, 21], [22, 22]], mid);
      line(27, 16, 35, 8, hi); line(29, 18, 35, 13, shadow);
    }
    if (stage === 1) {
      const teeth = Array.from({ length: 40 }, (_, i) => { const a = i * Math.PI / 20, r = i % 4 < 2 ? 13 : 11; return [16 + r * Math.cos(a), 17 + r * Math.sin(a)]; });
      poly(teeth, mid);
    }
    ring(16, 17, stage === 0 ? 10 : 12, stage === 0 ? 10 : 12, metal, ['g', 'n', 'r', 'v', 'g', 'b', 'r'][stage]);
    if (stage === 0) {
      poly([[11, 21], [11, 13], [17, 13], [17, 16], [21, 16], [21, 21]], 't', 'a');
      line(12, 20, 19, 20, 'g'); dot(17, 19, 'g');
    } else if (stage === 1) {
      oval(16, 17, 7, 7, 's', 'h'); oval(16, 17, 5, 5, 'n');
      for (const [x, y] of [[16, 11], [21, 14], [21, 20], [16, 23], [11, 20], [11, 14]]) line(16, 17, x, y, 'S');
      oval(16, 17, 2, 2, 'L', 'M');
    } else if (stage === 3) {
      poly([[9, 19], [14, 16], [18, 10], [20, 10], [18, 16], [23, 18], [22, 20], [17, 19], [14, 23], [13, 22], [14, 19]], 'L', 'M');
      shine(8, 10); dot(24, 23, 'L');
    }
    if (stage === 2 || stage >= 4) stamp(emblem, 16, 17, 1, hi);
    if (stage >= 4) {
      for (let k = 3; k < stage; k++) oval(26 + (k - 3) * 4, 28 + (k - 3) * 4, 2, 2, 'j', 'D');
      if (stage === 6) shine(32, 12);
    }
    line(9, 10, 13, 8, hi);
  }
  function portal(x, y, outer, inner) {
    const skew = [[x - 6, y - 6], [x - 1, y - 12], [x + 5, y - 10], [x + 7, y - 3], [x + 5, y + 7], [x, y + 12], [x - 5, y + 9], [x - 7, y + 3]];
    poly(skew, outer); poly(skew.map(([a, b]) => [x + (a - x) * 0.68, y + (b - y) * 0.78]), inner, 'o');
    line(x - 4, y - 6, x - 1, y - 9, 'h'); line(x + 3, y + 6, x, y + 9, outer);
  }
  function chainLink(x, y) {
    const shape = [[x - 10, y + 2], [x - 3, y - 5], [x + 5, y - 5], [x + 7, y - 3], [x + 7, y + 1], [x + 1, y + 7], [x - 7, y + 7], [x - 10, y + 5]];
    poly(shape, 'M'); line(x - 8, y + 2, x - 2, y - 4, 'L'); line(x - 7, y + 5, x, y + 5, 'D');
    poly([[x - 5, y + 2], [x - 2, y - 1], [x + 2, y - 1], [x, y + 2]], 'n', 'o');
  }
  function leaves(x, y, mirror, c1, c2) {
    // A curved metal stem ties the leaves to the central casting.
    line(x, y - 12, x, y, c1, 2);
    line(x, y, x + mirror * 8, y + 4, c1, 2);
    for (let i = 0; i < 4; i++) {
      const a = x + mirror * (i < 2 ? i : 3 - i), b = y - i * 4;
      poly([[a, b + 4], [a - 4 * mirror, b + 1], [a - 5 * mirror, b - 3], [a - 2 * mirror, b - 2], [a, b]], c1);
      line(a - 3 * mirror, b - 1, a, b + 2, c2);
    }
  }
  function prestige(n) {
    const metal = [silver, bronze, silver, gold, ['i', 'I', 'j'], ['i', 'j', 'k'], gold, ['i', 'j', 'k']][n] || gold, [lo, mid, hi] = metal; // 7: Vents
    const crest = [[10, 11], [18, 10], [23, 5], [28, 10], [36, 11], [36, 24], [33, 31], [23, 39], [13, 31], [10, 24]];
    if (n === 3 || n >= 5) {
      leaves(9, 33, 1, mid, hi); leaves(37, 33, -1, mid, hi);
      poly([[11, 31], [19, 34], [25, 38], [19, 41], [12, 38], [7, 38]], lo);
      poly([[35, 31], [26, 34], [21, 38], [27, 41], [34, 38], [39, 38]], mid);
    }
    poly(crest, mid); line(11, 12, 18, 11, hi); line(18, 11, 23, 6, hi); line(12, 26, 15, 31, lo);
    const inner = crest.map(([x, y]) => [23 + (x - 23) * 0.76, 21 + (y - 21) * 0.79]);
    poly(inner, ['n', 'g', 'v', 'r', 'I', 'I', 'I', 'r'][n] || 'I', lo);
    if (n >= 4) {
      poly([[15, 14], [22, 12], [18, 21], [14, 25]], 'j', 'I');
      poly([[22, 12], [29, 14], [32, 24], [25, 21]], 'k', 'j');
      poly([[15, 25], [20, 27], [23, 34], [18, 30]], 'i', 'I');
      poly([[26, 23], [32, 25], [24, 34]], 'j', 'I'); shine(22, 9);
    }
    ring(35, 33, 7, 7, metal, n === 6 ? 'n' : n === 7 ? 'v' : 'e');
  }
  if (form === 'key') key(rank);
  if (form === 'portals') {
    portal(13, 24, 't', 'n'); portal(34, 22, 'f', 'r');
    poly([[13, 26], [16, 21], [20, 19], [28, 19], [28, 16], [34, 21], [28, 26], [28, 23], [21, 23], [17, 26]], 'l');
    line(17, 22, 22, 20, 'W'); shine(8, 13); shine(39, 30, 'f');
  }
  if (form === 'chain') {
    poly([[3, 29], [8, 23], [12, 23], [16, 30], [12, 38], [6, 39], [3, 35]], 'b');
    poly([[32, 12], [36, 6], [42, 7], [45, 13], [41, 21], [34, 21]], 'b');
    chainLink(14, 28); chainLink(31, 18);
    poly([[17, 27], [16, 24], [26, 17], [29, 17], [30, 20], [20, 28]], 'S');
    line(18, 24, 26, 18, 'h'); shine(36, 13);
  }
  if (form === 'meter') {
    const points = [[3, 31], [4, 22], [9, 15], [18, 10], [29, 10], [38, 15], [43, 23], [44, 31], [40, 35], [8, 35]];
    poly(points, 'S'); poly(points.map(([x, y]) => [24 + (x - 24) * 0.86, 27 + (y - 27) * 0.8]), 'n');
    for (let deg = 190; deg <= 350; deg += 10) {
      const a = deg * Math.PI / 180, X = r => Math.round(24 + r * Math.cos(a)), Y = r => Math.round(30 + r * Math.sin(a));
      line(X(14), Y(14), X(17), Y(17), deg >= 300 ? 'R' : 'a', deg >= 300 ? 2 : 1);
    }
    poly([[20, 30], [22, 26], [36, 18], [26, 30]], 'R'); line(24, 27, 34, 20, 'f');
    oval(23, 29, 4, 4, 'M', 'o'); dot(22, 28, 'W'); line(8, 33, 15, 33, 'h');
  }
  if (form === 'leaf') {
    poly([[5, 31], [4, 23], [12, 14], [20, 9], [39, 6], [43, 6], [40, 22], [35, 31], [25, 37], [14, 38], [10, 41], [6, 40], [9, 35]], 'M');
    poly([[8, 29], [7, 24], [15, 16], [23, 12], [39, 9], [37, 22], [32, 29], [23, 34], [14, 35]], 'G', 'g');
    poly([[11, 33], [37, 11], [34, 23], [29, 29], [21, 32]], 'g', 'g');
    line(10, 24, 16, 17, 'y'); line(16, 17, 24, 13, 'y'); line(25, 12, 33, 10, 'L');
    line(10, 36, 37, 12, 'L'); line(13, 29, 14, 21, 'y'); line(20, 24, 20, 16, 'y');
    line(21, 26, 30, 26, 'g'); line(27, 19, 34, 19, 'y'); shine(36, 12, 'W');
  }
  // Pixel-stamped symbols and themed goods share the same die. Both stay inside its outline.
  function stamp(mark, x, y, scale, ink = 'L') {
    if (F.ITEMS[mark]) {
      goods.push([mark, x, y, scale === 1 ? 12 : 20]);
      return;
    }
    const pixels = marks[mark], left = Math.round(x - pixels[0].length * scale / 2);
    const top = Math.round(y - pixels.length * scale / 2);
    for (const shadow of [1, 0]) {
      pixels.forEach((row, j) => [...row].forEach((c, i) => {
        if (c !== 'x') return;
        for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) {
          dot(left + i * scale + dx + shadow, top + j * scale + dy + shadow, shadow ? 'o' : ink);
        }
      }));
    }
  }
  function radial(teeth, outer, inner, cx = 24, cy = 23) {
    return Array.from({ length: teeth * 2 }, (_, i) => {
      const angle = (i / teeth - 0.5) * Math.PI, radius = i % 2 ? inner : outer;
      return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
    });
  }
  function cast(points, metal, enamel) {
    const [shade, face, rim] = metal;
    poly(points, face);
    const inset = points.map(([x, y]) => [24 + (x - 24) * 0.83, 24 + (y - 24) * 0.83]);
    poly(inset, enamel, shade);
    for (let i = 0; i < points.length; i++) {
      const [x, y] = points[i], [endX, endY] = points[(i + 1) % points.length];
      if (x + y + endX + endY < 82) line(Math.round(x) + 1, Math.round(y) + 1, Math.round(endX), Math.round(endY) + 1, rim);
    }
  }
  function body() {
    const metal = rank < 1 ? bronze : rank < 3 ? silver : gold, field = colors[form];
    if (rank >= 3 && form !== 'moon') {
      leaves(8, 34, 1, metal[1], metal[2]); leaves(39, 34, -1, metal[1], metal[2]);
    }
    if (form === 'rosette' || form === 'star') {
      poly([[12, 27], [22, 28], [19, 43], [14, 39], [9, 42]], 'r');
      poly([[25, 28], [33, 26], [39, 41], [33, 39], [29, 44]], 'R');
    }
    if (dies[form]) cast(dies[form], metal, field);
    else if (form === 'orbit') {
      ring(24, 22, 15, 15, metal, field);
      poly([[3, 30], [12, 24], [19, 21], [13, 26], [8, 29], [15, 29], [32, 23], [40, 17], [36, 17], [43, 13], [45, 16], [40, 22], [24, 29], [8, 34], [3, 33]], metal[1]);
      line(8, 31, 16, 29, metal[2]); shine(35, 9);
    } else if (form === 'clock') {
      ring(24, 24, 18, 18, metal, field);
      for (let i = 0; i < 12; i++) {
        const a = Math.PI * i / 6; dot(24 + Math.round(13 * Math.sin(a)), 24 + Math.round(13 * Math.cos(a)), metal[2]);
      }
      line(20, 5, 27, 5, metal[1], 2); line(22, 3, 25, 3, metal[2], 2);
    } else if (form === 'cycle') {
      ring(24, 24, 16, 16, metal, field);
      for (const angle of [0, 2 * Math.PI / 3, 4 * Math.PI / 3]) {
        const arrow = [[-5, -16], [4, -16], [4, -20], [11, -14], [4, -8], [4, -11], [-5, -11]];
        poly(arrow.map(([x, y]) => [24 + x * Math.cos(angle) - y * Math.sin(angle), 24 + y * Math.cos(angle) + x * Math.sin(angle)]), 'G');
      }
    } else {
      const teeth = { wheel: 12, star: 5, sun: 12, rosette: 10 }[form];
      cast(radial(teeth, 20, form === 'star' ? 12 : 16), metal, field);
      if (form !== 'star') ring(24, 23, 13, 13, metal, field);
    }
    if (form === 'purse') { line(16, 16, 31, 16, 'M', 2); line(17, 16, 28, 16, 'L'); }
    if (form === 'flask') { line(19, 6, 29, 6, 'h', 2); line(12, 32, 15, 27, 'a'); }
    if (form === 'bulb') { line(18, 35, 30, 34, 'S', 2); line(20, 39, 28, 38, 's'); }
    if (form === 'book' || form === 'map') { line(8, 14, 9, 31, 'l'); line(33, 32, 38, 30, 'l'); }
    if (form === 'comet' && rank >= 2) { shine(8, 13); shine(33, 6, 'f'); }
    if (rank >= 4) {
      for (let i = 0; i < rank - 3; i++) oval(21 + i * 3, 35, 1, 2, 'j', 'I');
      shine(35, 12);
    }
    const centres = { moon: [16, 29], spanner: [19, 18], purse: [24, 28], flask: [24, 29], comet: [27, 28], helm: [24, 23] };
    const [cx, cy] = centres[form] || [24, 23];
    stamp(emblem, cx, cy, 2, form === 'jewel' ? 'k' : metal[2]);
  }
  if (form === 'prestige') prestige(rank);
  else if (colors[form]) body();
  const art = A.double(grid.map(row => row.join('')));
  const palette = Object.assign({}, P);
  // Tint the enamel with the look, leaving metal, gem facets and specular highlights intact.
  for (const key of 'nbtvurGg') palette[key] = mix(P[key], skin.deck[1], 0.23);
  rows(g, art, palette);
  for (const [item, x, y, size] of goods) A.pinItem(g, skin, item, x * 2, y * 2, size * 2);
  if (form === 'prestige') {
    const name = rank ? 'P' + rank : 'P', x = rank ? 32 : 39;
    A.kit.text(g, name, x + 1, 36, rank >= 4 ? P.j : P.o, 4);
    A.kit.text(g, name, x, 34, rank >= 4 ? P.i : P.W, 4);
    A.pinItem(g, skin, 'copper_ore', 71, 66, 20);
  }
}
function pin(id, look, outline = false) {
  const prestige = typeof id === 'number';
  const design = prestige ? ['prestige', null, id] : PINS[id];
  const skinId = !prestige && id.startsWith('look_') ? id.slice(5) : look;
  const skin = A.skinArt(skinId) || A.INDUSTRIAL;
  const key = id + ':' + (skin === A.INDUSTRIAL ? 'industrial' : skinId);
  const face = cached('pin-face:' + key, 96, 96, g => compose(g, design, skin));
  return cached('pin:' + key + ':' + outline, 96, 96, g => {
    // Trace the union of the enamel, trim and corner stamp. Three art pixels keep
    // a continuous black edge at Journal size (48px), even across stepped diagonals.
    for (const [dx, dy] of [[-3, 0], [-2, -2], [0, -3], [2, -2], [3, 0], [2, 2], [0, 3], [-2, 2]]) {
      g.drawImage(face, dx, dy);
    }
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#000';
    g.fillRect(0, 0, 96, 96);
    g.globalCompositeOperation = outline ? 'destination-out' : 'source-over';
    g.drawImage(face, 0, 0);
    g.globalCompositeOperation = 'source-over';
  });
}
Object.assign(A, { PINS, pin });
})(typeof globalThis !== 'undefined' ? globalThis : this);
