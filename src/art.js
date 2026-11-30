/* Foundry Floor pixel art. Everything is drawn in art pixels, 24 to a tile, and scaled up by the page.
   Nothing touches the DOM until something is drawn, so Node can check the sprite data. */
(function (root) {
'use strict';
const F = root.FF || require('./engine.js');
const { W, H, ITEMS, DX, DY, RARITY, opp } = F;
const T = 24, MID = T / 2, LINE = '#241410', GOLD = '#ffd23f';
const SURFACE = '#4b465c', CHEVRON = '#817a99', RAIL = '#a7b0c2', RAIL_HI = '#dde3ee';

/* ---------- sprites: one character per art pixel, "." is clear ---------- */
const SHAPES = {
  ore: ['..........', '...oooo...', '..ollmmo..', '.ollmmmmo.', '.olmmmmmdo', 'ommmmddmdo', 'ommmddmmdo', 'ommmmmmddo', '.oddmmdddo', '..oooooo..'],
  ingot: ['..........', '..........', '...oooooo.', '..ollllllo', '.olllllloo', 'ommmmmmodo', 'ommmmmmodo', 'ommmmmmoo.', 'oooooooo..', '..........'],
  pane: ['..........', '.oooooooo.', '.omwwmmmo.', '.owwmmmmo.', '.owmmmmwo.', '.ommmmwwo.', '.ommmwwdo.', '.ommmmddo.', '.oooooooo.', '..........'],
  plate: ['..........', 'oooooooooo', 'ollllllllo', 'olkmmmmkdo', 'olmmmmmmdo', 'olmmmmmmdo', 'olkmmmmkdo', 'oddddddddo', 'oooooooooo', '..........'],
  coil: ['...oooo...', '.oollmmoo.', '.olmmmmmo.', 'olmoooommo', 'olmo..ommo', 'ommo..ommo', 'ommmoooodo', '.ommmmmdo.', '.oommddoo.', '...oooo...'],
  gear: ['....oo....', '.o.olmo.o.', 'omoollmomo', '.ommmmmmo.', 'oolmkkmmoo', 'ommmkkmmdo', '.ommmmmdo.', 'omoomddomo', '.o.omdo.o.', '....oo....'],
  lens: ['...oooo...', '..ommmmo..', '.omwwmmmo.', 'omwwmmmmmo', 'omwmmmmmmo', 'ommmmmmmdo', 'ommmmmmddo', '.ommmmddo.', '..ommddo..', '...oooo...'],
  foil: ['..........', '..........', '...ooooooo', '...olwlmdo', '..olwlmdo.', '..olwlmdo.', '.olwlmdo..', '.olwlmdo..', 'ooooooo...', '..........'],
  beam: ['..........', 'oooooooooo', 'ollllllllo', 'odddmmdddo', 'oooommoooo', '...omdo...', 'oooommoooo', 'ollmmmmmmo', 'oooooooooo', '..........'],
  motor: ['..........', '.ooooooo..', '.olllllo..', '.omdmdmooo', '.omdmdmsso', '.omdmdmsso', '.omdmdmooo', '.odddddo..', '.ooooooo..', '..........'],
  board: ['..........', 'oooooooooo', 'ommmmmmmmo', 'omyyymkkmo', 'ommmymkkmo', 'omkkyyymmo', 'omkkmmmymo', 'omsmsmmymo', 'oooooooooo', '..........'],
  chip: ['..y.yy.y..', '.oooooooo.', 'yommmmmmoy', '.omwwmmmo.', 'yomwmmmmoy', '.ommmmmmo.', 'yommmmmmoy', '.ommmmmmo.', '.oooooooo.', '..y.yy.y..'],
  cell: ['...oooo...', '...osso...', '.oooooooo.', '.olmmmmdo.', '.olmmymdo.', '.olmyymdo.', '.olyymmdo.', '.olmymmdo.', '.olmmmmdo.', '.oooooooo.'],
  engine: ['..........', '.ooo..ooo.', '.osooooso.', '.osllllso.', 'ooommmmooo', 'osmmkkmmso', 'ooommmmooo', '.oddddddo.', '.oooooooo.', '..........'],
  sensor: ['...oooo...', '.oossssoo.', '.ossmmsso.', 'ossmmmmsso', 'osmmwkmmso', 'osmmkkmmso', 'ossmmmmsso', '.ossmmsso.', '.oossssoo.', '...oooo...'],
  screen: ['..........', 'oooooooooo', 'osssssssso', 'oskmmkkkso', 'oskkkkkkso', 'oskmmmmkso', 'oooooooooo', '...osso...', '..oooooo..', '..........'],
  drone: ['ssss..ssss', '.oo....oo.', '.oo....oo.', '..oooooo..', '..ommmmo..', '..omkkmo..', '..oooooo..', '.oo....oo.', '.oo....oo.', 'ssss..ssss'],
  robot: ['....yy....', '....oo....', '.oooooooo.', '.ommmmmmo.', '.ombmmbmo.', '.ommmmmmo.', '.omkkkkmo.', '.oddddddo.', '.oooooooo.', '..oo..oo..'],
  sat: ['..........', '....yy....', '....oo....', 'oooommoooo', 'obbomlobbo', 'obbommobbo', 'obbomdobbo', 'oooommoooo', '....ss....', '..........'],
};
const COIN = ['...oooo...', '.ooykyyoo.', '.oykkkkyo.', 'oykykyyyyo', 'oyykkkyyyo', 'oyyykykyyo', 'oykkkkyyyo', '.oyykyyyo.', '.ooyyyyoo.', '...oooo...'];
const FLASK = ['...oooo...', '....ww....', '...owwo...', '...owwo...', '..owwwwo..', '..obbbbo..', '.obbwbbbo.', 'obbbbbbbbo', 'obbbbbwbbo', 'oooooooooo'];
const ICONS = {
  select: ['..o.........', '..oo........', '..owo.......', '..owwo......', '..owwwo.....', '..owwwwo....', '..owwwwwo...', '..owwwwwwo..', '..owwwoooo..', '..owoowo....', '..oo..owo...', '......ooo...'],
  erase: ['.oo......oo.', 'orro....orro', 'orrro..orrro', '.orrroorrro.', '..orrrrrro..', '...orrrro...', '...orrrro...', '..orrrrrro..', '.orrroorrro.', 'orrro..orrro', 'orro....orro', '.oo......oo.'],
  move: ['.....oo.....', '....owwo....', '...owwwwo...', '..o.owwo.o..', '.owoowwoowo.', 'owwwwwwwwwwo', 'owwwwwwwwwwo', '.owoowwoowo.', '..o.owwo.o..', '...owwwwo...', '....owwo....', '.....oo.....'],
};
const PERSON = ['....oooooo....', '...ohwwhhho...', '..ohwhhhhhho..', '..ohhhhhhhho..', '.oHHHHHHHHHHo.', '.oooooooooooo.', '..osssssssso..', '..osesssseso..', '..osssssssso..', '...ossmmsso...', '....oooooo....', '..oottttttoo..', '.ottTttttTtto.', '.ostTttttTtso.', '.oooTTTTTTooo.'];
const FONT = {
  0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'],
  3: ['111', '001', '111', '001', '111'], 4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'],
  6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '001', '010', '010'], 8: ['111', '101', '111', '101', '111'],
  9: ['111', '101', '111', '001', '111'], '%': ['101', '001', '010', '100', '101'],
  '^': ['00100', '01110', '11111', '01110', '01110'], v: ['01110', '01110', '11111', '01110', '00100'],
};
const SKIN = ['#f3c9a5', '#d9a278', '#b07850', '#845636', '#e8b48c', '#6a432b'];
const SHIRT = ['#5b86b5', '#b5645b', '#6f9d6a', '#8b73b0', '#c09348', '#5e9aa0'];

/* ---------- helpers ---------- */
const px = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function mix(a, b, t) {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
  return '#' + [16, 8, 0].map(s => { const p = (x >> s) & 255; return Math.round(p + (((y >> s) & 255) - p) * t).toString(16).padStart(2, '0'); }).join('');
}
const light = (c, t) => mix(c, '#ffffff', t === undefined ? .4 : t);
const dark = (c, t) => mix(c, '#000000', t === undefined ? .35 : t);
function surface(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const cache = new Map();
function cached(key, w, h, paint) {
  let c = cache.get(key);
  if (!c) { c = surface(w, h); paint(c.getContext('2d')); cache.set(key, c); }
  return c;
}
function rows(g, art, pal, x, y, k) {
  x = x || 0; y = y || 0; k = k || 1;
  art.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const col = pal[row[i]]; if (col) px(g, x + i * k, y + j * k, k, k, col); } });
}
const basePalette = { o: LINE, w: '#ffffff', k: '#1b1b22', y: GOLD, s: '#cfd6de', b: '#4fb4ff', r: '#ef5a43' };
function item(g, id, x, y) { // centred on (x, y)
  const it = ITEMS[id];
  g.drawImage(cached('item:' + id, 10, 10, c => rows(c, SHAPES[it.shape], Object.assign({}, basePalette, { m: it.c, l: light(it.c), d: dark(it.c) }))), Math.round(x) - 5, Math.round(y) - 5);
}
const textWidth = (str, k) => [...str].reduce((n, ch) => n + (FONT[ch][0].length + 1) * k, -k);
function text(g, str, x, y, color, k) {
  for (const ch of str) { rows(g, FONT[ch], { 1: color }, x, y, k); x += (FONT[ch][0].length + 1) * k; }
}

/* ---------- belts ---------- */
const sidePoint = d => [MID + DX[d] * MID, MID + DY[d] * MID];
const corner = (a, b) => [a === 1 || b === 1 ? T : 0, a === 2 || b === 2 ? T : 0];
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function bend(f, o) { // the quarter circle that joins two neighbouring sides
  const c = corner(f, o), a = sidePoint(f), b = sidePoint(o);
  const start = Math.atan2(a[1] - c[1], a[0] - c[0]);
  return { c, start, turn: wrap(Math.atan2(b[1] - c[1], b[0] - c[0]) - start) };
}
/* Where something p (0..1) of the way from side f to side o sits. o = null stops at the centre. */
function pathPoint(f, o, p) {
  const a = sidePoint(f), m = [MID, MID];
  if (o === null) return lerp(a, m, p);
  if (o === opp(f)) return lerp(a, sidePoint(o), p);
  if (o === f) return p < .5 ? lerp(a, m, p * 2) : lerp(m, a, p * 2 - 1);
  const q = bend(f, o), t = q.start + q.turn * p;
  return [q.c[0] + MID * Math.cos(t), q.c[1] + MID * Math.sin(t)];
}
/* For one pixel: distance from the track's centre line, and distance along it (0..24). */
function measure(f, o, x, y) {
  if (o === opp(f)) {
    const a = sidePoint(f), ex = x - a[0], ey = y - a[1];
    return [Math.abs(ex * DY[f] - ey * DX[f]), -(ex * DX[f] + ey * DY[f])];
  }
  const q = bend(f, o), t = wrap(Math.atan2(y - q.c[1], x - q.c[0]) - q.start) / q.turn;
  return [Math.abs(Math.hypot(x - q.c[0], y - q.c[1]) - MID), Math.max(0, Math.min(1, t)) * T];
}
function track(ins, outs, frame) {
  return cached(`track:${ins.join('')}:${outs.join('')}:${frame}`, T, T, g => {
    const segs = [];
    for (const f of ins) for (const o of outs) if (f !== o) segs.push([f, o]);
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      let v = 99, u = 0;
      for (const [f, o] of segs) { const m = measure(f, o, x + .5, y + .5); if (m[0] < v) { v = m[0]; u = m[1]; } }
      let col = null;
      if (v < 5) col = v < 4 && ((u + v - frame) % 8 + 8) % 8 < 1.6 ? CHEVRON : SURFACE;
      else if (v < 6.6) col = v < 5.6 ? RAIL_HI : RAIL;
      else if (v < 7.6) col = LINE;
      if (col) px(g, x, y, 1, 1, col);
    }
  });
}
function bridge(g, vFrom, hFrom, frame) {
  g.drawImage(track([vFrom], [opp(vFrom)], frame), 0, 0);
  px(g, 0, 3, T, 19, 'rgba(20,8,4,.4)');
  g.drawImage(track([hFrom], [opp(hFrom)], frame), 0, 0);
  for (const y of [2, 19]) {
    px(g, 1, y, 22, 4, LINE); px(g, 2, y + 1, 20, 1, '#ffe58a'); px(g, 2, y + 2, 20, 1, '#d99b16');
    for (const x of [1, 11, 20]) { px(g, x, y - 1, 3, 5, LINE); px(g, x + 1, y, 1, 3, GOLD); }
  }
}

/* ---------- machines ---------- */
/* A rectangle described against the top edge, turned to face the given side. */
function sideRect(g, side, x, y, w, h, c) {
  if (side === 0) px(g, x, y, w, h, c);
  else if (side === 1) px(g, T - y - h, x, h, w, c);
  else if (side === 2) px(g, T - x - w, T - y - h, w, h, c);
  else px(g, y, T - x - w, h, w, c);
}
function arrow(g, side, inward, color) {
  const widths = inward ? [6, 4, 2] : [2, 4, 6];
  widths.forEach((w, y) => sideRect(g, side, MID - w / 2 - 1, y, w + 2, 1, LINE));
  const last = inward ? 2 : 6;
  sideRect(g, side, MID - last / 2, 3, last, 1, LINE);
  widths.forEach((w, y) => sideRect(g, side, MID - w / 2, y, w, 1, color));
}
function body(g, c) {
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)'); px(g, 23, 3, 1, 20, 'rgba(0,0,0,.3)');
  px(g, 2, 1, 20, 22, LINE); px(g, 1, 2, 22, 20, LINE);
  px(g, 2, 2, 20, 20, c);
  px(g, 2, 2, 20, 1, light(c, .45)); px(g, 2, 3, 1, 15, light(c, .25));
  px(g, 21, 3, 1, 15, dark(c, .22)); px(g, 2, 18, 20, 1, dark(c, .15)); px(g, 2, 19, 20, 3, dark(c, .35));
}
function hatch(g, c) { px(g, 5, 4, 14, 14, LINE); px(g, 6, 5, 12, 12, c); px(g, 6, 5, 12, 1, dark(c, .3)); }
const COLORS = { drill: '#a4714a', furnace: '#c2503c', shaper: '#4779bd', mixer: '#8a58b0', assembler: '#2f9a7f', seller: '#e0a21c', lab: '#2f9cb8' };
const DETAIL = {
  furnace(g, time, on) {
    for (const y of [8, 13]) { px(g, 2, y, 3, 1, '#8c3427'); px(g, 19, y, 3, 1, '#8c3427'); }
    px(g, 3, 9, 1, 4, '#8c3427'); px(g, 20, 9, 1, 4, '#8c3427');
    px(g, 1, 0, 5, 7, LINE); px(g, 2, 1, 3, 5, '#6d5a55'); px(g, 2, 1, 3, 1, '#a8948c');
    const f = Math.floor(time * 7) % 3;
    if (on) {
      px(g, 5 + f, f === 2 ? 0 : 1, 2, 2, 'rgba(250,244,236,.85)');
      for (const x of [2, 19]) { px(g, x, 15, 3, 3, '#ff7a1a'); px(g, x + (f % 2), 13 + (f === 1), 2, 3, GOLD); }
    } else for (const x of [3, 20]) px(g, x, 16, 1, 1, '#ff7a1a');
  },
  shaper(g, time, on) {
    const s = on ? [0, 1, 2, 1][Math.floor(time * 9) % 4] : 0;
    for (const x of [2, 19]) {
      px(g, x + 1, 2, 1, 2 + s, '#aab6c8'); px(g, x, 4 + s, 3, 2, '#e6ecf4'); px(g, x, 6 + s, 3, 1, LINE);
      for (let y = 13; y < 17; y++) for (let k = 0; k < 3; k++) px(g, x + k, y, 1, 1, (x + k + y) % 4 < 2 ? GOLD : '#2a2226');
    }
  },
  mixer(g, time, on) {
    for (const [x, y] of [[5, 4], [18, 4], [5, 17], [18, 17]]) px(g, x, y, 1, 1, COLORS.mixer);
    for (const x of [2, 19]) { px(g, x, 3, 3, 2, '#d9c2ee'); px(g, x + 1, 5, 1, 2, '#d9c2ee'); }
    for (let k = 0; k < 4; k++) {
      const y = on ? 16 - (Math.floor(time * 9) + k * 3) % 8 : 12 + k;
      if (on || k % 3 === 0) px(g, (k < 2 ? 2 : 20) + (k % 2 ? 1 : 0), y, on ? 2 - (k % 2) : 1, on ? 2 - (k % 2) : 1, '#f2ddff');
    }
  },
  assembler(g, time, on) {
    const led = ['#7dff8a', GOLD, '#ff6b5a'];
    [[2, 3], [19, 3], [2, 14], [19, 14]].forEach(([x, y], k) => {
      px(g, x, y, 3, 3, LINE); px(g, x + 1, y + 1, 1, 1, on ? led[(Math.floor(time * 5) + k) % 3] : '#5d8f80');
    });
    const s = on ? Math.floor(time * 6) % 3 : 0;
    px(g, 2, 7 + s, 3, 1, '#e6ecf4'); px(g, 19, 12 - s, 3, 1, '#e6ecf4');
  },
  drill(g, time, on) {
    for (let k = 0; k < 3; k++) for (const [x, y] of [[2 + k, 3 + k], [21 - k, 3 + k], [2 + k, 16 - k], [21 - k, 16 - k]]) px(g, x, y, 1, 1, '#e2cba8');
  },
  lab(g, time) {
    for (const x of [3, 20]) { px(g, x, 4, 1, 5, '#d8f7ff'); px(g, x, 7, 1, 2, x < 12 ? '#7dff8a' : '#ff9ad0'); }
    if (Math.floor(time * 3) % 2) px(g, 20, 13, 1, 1, '#ffffff'); else px(g, 3, 15, 1, 1, '#ffffff');
  },
};
function drillBit(g, time, on) { // four teeth chasing each other around the shaft
  const at = on ? Math.floor(time * 28) : 0;
  for (let k = 0; k < 4; k++) {
    const s = (at + k * 13) % 52, side = Math.floor(s / 13), t = s % 13;
    const [x, y] = side === 0 ? [4 + t, 3] : side === 1 ? [18, 3 + t] : side === 2 ? [18 - t, 17] : [4, 17 - t];
    px(g, x, y, 2, 2, '#f4f7fb'); px(g, x + 1, y + 1, 1, 1, '#9aa7b8');
  }
}
function crate(g) {
  px(g, 3, 23, 20, 1, 'rgba(0,0,0,.3)');
  px(g, 1, 1, 22, 22, LINE); px(g, 2, 2, 20, 20, '#b9804a');
  px(g, 2, 2, 20, 2, '#e0aa6c'); px(g, 2, 20, 20, 2, '#80512a');
  px(g, 5, 5, 14, 14, '#80512a'); px(g, 6, 6, 12, 12, '#c99258');
  for (let k = 0; k < 12; k++) { px(g, 6 + k, 6 + k, 1, 1, '#80512a'); px(g, 17 - k, 6 + k, 1, 1, '#80512a'); }
  for (let k = 0; k < 11; k++) { px(g, 7 + k, 6 + k, 1, 1, '#e0aa6c'); px(g, 16 - k, 6 + k, 1, 1, '#a06a38'); }
  for (const [x, y] of [[3, 3], [19, 3], [3, 19], [19, 19]]) px(g, x, y, 2, 2, '#4a3a34');
}
function person(g, a, x, y, time) {
  const look = a.look | 0, hat = RARITY[a.rar].c, skin = SKIN[(look >> 3) % 6], shirt = SHIRT[look % 6];
  const blink = time !== undefined && (time + (look % 97) / 10) % 4 < .15;
  rows(g, PERSON, { o: LINE, h: hat, H: dark(hat, .3), w: light(hat, .65), s: skin, e: blink ? dark(skin, .2) : '#1b1210', m: dark(skin, .35), t: shirt, T: dark(shirt, .3) }, x, y);
}
function mat(g, rar) {
  const ring = RARITY[rar].c;
  for (let y = 1; y < 23; y++) {
    const cut = Math.max(0, 4 - Math.min(y - 1, 22 - y));
    px(g, 1 + cut, y, 22 - cut * 2, 1, LINE);
    if (y > 1 && y < 22) px(g, 2 + cut, y, 20 - cut * 2, 1, ring);
    if (y > 3 && y < 20) px(g, 4 + cut, y, 16 - cut * 2, 1, '#4a342a');
  }
}
function portrait(g, a, time) { mat(g, a.rar); person(g, a, 5, 4, time); }

/* One fixture with its top left at (0,0). Belts underneath are drawn by the caller. */
function tile(g, c, o) {
  o = o || {};
  const time = o.time || 0, on = !!o.working;
  if (c.t === 'pillar') return crate(g);
  if (c.t === 'staff') { if (o.staff) portrait(g, o.staff, time); return; }
  if (c.t === 'split') {
    px(g, 6, 6, 12, 12, LINE); px(g, 7, 7, 10, 10, '#8aa2b4'); px(g, 7, 7, 10, 1, '#c5d5e0'); px(g, 7, 15, 10, 2, '#566c7e');
    for (const k of [c.d, (c.d + 1) & 3, (c.d + 3) & 3]) { sideRect(g, k, 11, 7, 2, 1, GOLD); sideRect(g, k, 10, 8, 4, 1, GOLD); }
    sideRect(g, opp(c.d), 10, 7, 4, 1, '#ffffff'); sideRect(g, opp(c.d), 11, 8, 2, 1, '#ffffff');
    px(g, 11, 11, 2, 2, LINE);
    return;
  }
  if (c.t === 'lift' || c.t === 'exit') {
    const up = c.t === 'lift', base = up ? '#e58a25' : '#5f9a3e', label = String((up ? c.to : c.from) + 1);
    body(g, base);
    const mark = up ? '^' : 'v';
    for (const [dx, col] of [[1, LINE], [0, '#fff6dc']]) { text(g, mark, 3 + dx, 6 + dx, col, 2); text(g, label, 15 + dx, 6 + dx, col, 2); }
    if (!up) arrow(g, c.d, false, GOLD);
    return;
  }
  body(g, COLORS[c.t]);
  if (c.t === 'seller') {
    for (let x = 2; x < 22; x++) {
      const col = ((x - 2) >> 2) % 2 ? '#fff1cc' : '#d8432e';
      px(g, x, 2, 1, 4, col); if ((x - 2) % 4 === 1 || (x - 2) % 4 === 2) px(g, x, 6, 1, 1, col);
    }
    px(g, 2, 7, 20, 1, 'rgba(0,0,0,.18)');
    rows(g, COIN, basePalette, 7, 8);
    if (Math.floor(time * 2) % 4 === 0) px(g, 9, 10, 1, 2, '#ffffff');
    return;
  }
  if (DETAIL[c.t]) DETAIL[c.t](g, time, on);
  if (c.t === 'lab') { hatch(g, '#17586b'); rows(g, FLASK, Object.assign({}, basePalette, { b: '#63ecc9' }), 7, 6); return; }
  hatch(g, c.t === 'drill' ? '#4a3226' : '#3d2b30');
  if (c.t === 'drill') drillBit(g, time, on);
  item(g, c.t === 'drill' ? c.ore : c.r, 12, 11);
  if (c.t !== 'drill') {
    if (c.p !== null && c.p !== undefined) {
      px(g, 5, 19, 14, 3, LINE); px(g, 6, 20, 12, 1, '#5a463c'); px(g, 6, 20, Math.round(12 * Math.min(1, c.p)), 1, '#8dff96');
    }
    for (const k of c.t === 'assembler' ? [1, 2, 3] : c.t === 'mixer' ? [1, 3] : [2]) arrow(g, (c.d + k) & 3, true, '#ffffff');
  }
  arrow(g, c.d, false, GOLD);
}

/* ---------- overlays ---------- */
function boost(g) {
  px(g, 18, 0, 5, 7, LINE); px(g, 17, 1, 7, 5, LINE);
  px(g, 20, 1, 1, 5, '#8dff96'); px(g, 18, 3, 5, 1, '#8dff96'); px(g, 19, 2, 3, 3, '#8dff96');
}
function loadBadge(g, share, color) {
  px(g, 0, 0, T, 2, color); px(g, 0, T - 2, T, 2, color); px(g, 0, 0, 2, T, color); px(g, T - 2, 0, 2, T, color);
  const str = Math.round(share * 100) + '%', w = textWidth(str, 1), x = Math.floor((T - w) / 2);
  px(g, x - 2, 8, w + 4, 9, LINE); text(g, str, x, 10, color, 1);
}
function brackets(g, color) {
  for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const x = sx ? T - 8 : 0, y = sy ? T - 3 : 0, x2 = sx ? T - 3 : 0, y2 = sy ? T - 8 : 0;
    px(g, x, y, 8, 3, LINE); px(g, x2, y2, 3, 8, LINE);
    px(g, x + (sx ? 0 : 1), y + 1, 7, 1, color); px(g, x2 + 1, y2 + (sy ? 0 : 1), 1, 7, color);
  }
}
const SPARK = ['..ooo..', '.oyyyo.', 'oywyyyo', 'oywyyyo', 'oyyyyyo', '.oyyyo.', '..ooo..'];
function coin(g, x, y) { rows(g, SPARK, basePalette, x, y); }
function glyph(g, id) { rows(g, ICONS[id], basePalette); } // 12 x 12

/* ---------- floors ---------- */
function random(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const FLOORS = [
  (g, w, h, r) => { // Garage: poured concrete
    px(g, 0, 0, w, h, '#939ca4');
    for (let k = 0; k < 2600; k++) px(g, (r() * w) | 0, (r() * h) | 0, 1 + (r() < .2), 1, ['#848d96', '#a3acb3', '#8a939b', '#9ba4ab'][(r() * 4) | 0]);
    for (let k = 0; k < 9; k++) { let x = (r() * w) | 0, y = (r() * h) | 0; for (let s = 0; s < 14; s++) { px(g, x, y, 1, 1, '#6f7881'); x += 1; y += (r() * 3 | 0) - 1; } }
  },
  (g, w, h, r) => { // Annex: sage tiles
    for (let y = 0; y < h; y += 12) for (let x = 0; x < w; x += 12) {
      const c = (x + y) % 24 ? '#8fb48c' : '#7fa47f';
      px(g, x, y, 12, 12, c); px(g, x, y, 12, 1, light(c, .22)); px(g, x, y, 1, 12, light(c, .22)); px(g, x + 11, y + 1, 1, 11, dark(c, .14));
      if (r() < .3) px(g, x + 3 + (r() * 6 | 0), y + 3 + (r() * 6 | 0), 2, 1, dark(c, .1));
    }
  },
  (g, w, h, r) => { // Mill: floorboards
    for (let y = 0; y < h; y += 6) {
      let x = -((r() * 30) | 0);
      while (x < w) {
        const len = 26 + ((r() * 30) | 0), c = ['#bd8a55', '#b27f4c', '#c4935c', '#a97745'][(r() * 4) | 0];
        px(g, x, y, len, 6, c); px(g, x, y + 5, len, 1, '#7d5330'); px(g, x + len - 1, y, 1, 6, '#7d5330');
        px(g, x + 4, y + 2, 3 + (r() * 9 | 0), 1, dark(c, .1)); px(g, x + 2, y + 2, 1, 1, '#5d3c22');
        x += len;
      }
    }
  },
  (g, w, h, r) => { // Foundry: brick pavers
    for (let y = 0; y < h; y += 8) for (let x = -(y % 16 ? 8 : 0); x < w; x += 16) {
      const c = ['#ac7062', '#a0665a', '#b57a68', '#955d53'][(r() * 4) | 0];
      px(g, x, y, 16, 8, '#6e463f'); px(g, x, y, 15, 7, c); px(g, x, y, 15, 1, light(c, .16));
      if (r() < .4) px(g, x + 2 + (r() * 10 | 0), y + 3, 2, 1, dark(c, .18));
    }
  },
  (g, w, h) => { // Hangar: tread plate
    px(g, 0, 0, w, h, '#8199bb');
    for (let y = 1; y < h; y += 8) for (let x = 1; x < w; x += 8) {
      const flip = ((x + y - 2) / 8) % 2;
      for (let k = 0; k < 4; k++) { const a = x + 1 + k, b = y + 1 + (flip ? 3 - k : k); px(g, a, b, 2, 1, '#a6bcda'); px(g, a, b + 1, 2, 1, '#667da0'); }
    }
    for (let y = 0; y < h; y += T) for (let x = 0; x < w; x += T) for (const [a, b] of [[2, 2], [T - 4, 2], [2, T - 4], [T - 4, T - 4]]) px(g, x + a, y + b, 2, 2, '#4f6385');
  },
];
function floor(room) {
  const w = W * T, h = H * T;
  return cached('floor:' + room, w, h, g => {
    FLOORS[room % FLOORS.length](g, w, h, random(41 + room * 97));
    for (let x = 0; x < w; x += T) { px(g, x + T - 1, 0, 1, h, 'rgba(30,14,8,.2)'); px(g, x, 0, 1, h, 'rgba(255,255,255,.09)'); }
    for (let y = 0; y < h; y += T) { px(g, 0, y + T - 1, w, 1, 'rgba(30,14,8,.2)'); px(g, 0, y, w, 1, 'rgba(255,255,255,.09)'); }
  });
}

/* ---------- page textures (CSS backgrounds) ---------- */
function textures() {
  const url = (w, h, paint) => {
    const k = 3, c = surface(w * k, h * k), g = c.getContext('2d');
    g.scale(k, k); paint(g, random(w * 31 + h));
    return `url(${c.toDataURL()})`;
  };
  const planks = (base, seam) => (g, r) => {
    for (let y = 0; y < 32; y += 8) {
      const c = mix(base, r() < .5 ? '#000000' : '#ffffff', r() * .07), joint = (r() * 60) | 0;
      px(g, 0, y, 64, 8, c); px(g, 0, y, 64, 1, light(c, .18)); px(g, 0, y + 7, 64, 1, seam);
      for (let k = 0; k < 5; k++) px(g, (r() * 52) | 0, y + 2 + ((r() * 4) | 0), 3 + ((r() * 9) | 0), 1, dark(c, .13));
      px(g, joint, y, 1, 7, seam); px(g, (joint + 2) % 64, y + 3, 1, 1, seam);
    }
  };
  return {
    brick: url(32, 16, (g, r) => {
      px(g, 0, 0, 32, 16, '#3d2019');
      const shade = [0, 1, 2, 3].map(() => ['#7a3f31', '#6f392d', '#844636'][(r() * 3) | 0]);
      [[0, 0, 0], [16, 0, 1], [-8, 8, 2], [8, 8, 3], [24, 8, 2]].forEach(([x, y, n]) => {
        px(g, x, y, 15, 7, shade[n]); px(g, x, y, 15, 1, light(shade[n], .12)); px(g, x, y + 6, 15, 1, dark(shade[n], .18));
      });
    }),
    wood: url(64, 32, planks('#ad6f3a', '#6c4020')),
    board: url(64, 32, planks('#6a4025', '#3a2012')),
    paper: url(32, 32, (g, r) => {
      px(g, 0, 0, 32, 32, '#fbeac0');
      for (let k = 0; k < 70; k++) px(g, (r() * 31) | 0, (r() * 31) | 0, 1 + (r() < .3), 1, r() < .5 ? '#f1dba8' : '#fff4d6');
    }),
  };
}

const API = { T, SHAPES, ICONS, COIN, FLASK, PERSON, FONT, item, track, bridge, pathPoint, measure, tile, portrait, glyph, boost, loadBadge, brackets, coin, floor, textures };
root.FFArt = API;
if (typeof module !== 'undefined') module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
