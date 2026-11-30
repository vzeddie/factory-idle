/* Foundry Floor interface: canvas drawing, touch input, panels and saving. */
(function () {
'use strict';
const F = window.FF, { W, H, N, DT, ITEMS, RECIPES, ROOMS, RARITY, opp, nb } = F;
const VERSION = '@@VERSION@@';
const $ = id => document.getElementById(id);
const LOCAL = 'foundry-floor-save';
const DIRS = ['Up', 'Right', 'Down', 'Left'];
let S = null, sim = null;
const ui = {
  room: 0, tool: 'select', dir: -1, sel: null, loads: false, moveFrom: null, staffId: null, liftTo: null,
  panel: null, rtab: 'tree', proj: null, stroke: null, erasing: false, down: null, arm: null,
};

/* ================= formatting and DOM ================= */
const SUFFIX = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi'];
function fmt(n) {
  if (n < 1000) return String(Math.floor(n + 1e-6));
  let k = 0; while (n >= 999.5 && k < SUFFIX.length - 1) { n /= 1000; k++; }
  return (n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2)) + SUFFIX[k];
}
const money = n => '$' + fmt(n);
const per = n => n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : fmt(n);
const pct = n => Math.round(n * 100) + '%';
function el(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const k in props || {}) {
    const v = props[k];
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid !== null && kid !== undefined && kid !== false) e.append(kid.nodeType ? kid : String(kid));
  return e;
}
const btn = (label, onclick, props) => el('button', Object.assign({ type: 'button', onclick }, props), label);
let toastTimer;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}
const buzz = () => { try { navigator.vibrate && navigator.vibrate(8); } catch (e) { /* optional */ } };

/* ================= drawing ================= */
const MACHINE = {
  drill: '#8d6a45', furnace: '#b4483a', shaper: '#3f6fa8', mixer: '#7d529f', assembler: '#2f8a74',
  seller: '#c99414', lab: '#2c8fa8', split: '#4e6a72',
};
function path(g, pts) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); }
function dot(g, x, y, r, c) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); }
function box(g, x, y, w, h, r, c) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fillStyle = c; g.fill();
}
function drawItem(g, id, x, y, r) {
  const it = ITEMS[id], c = it.c;
  g.save(); g.translate(x, y); g.fillStyle = c; g.strokeStyle = 'rgba(5,10,12,.8)'; g.lineWidth = Math.max(1, r * 0.16); g.lineJoin = 'round';
  const poly = pts => { path(g, pts.map(([a, b]) => [a * r, b * r])); g.fill(); g.stroke(); };
  const rect = (a, b, w, h, f) => { g.fillStyle = f || c; g.fillRect(a * r, b * r, w * r, h * r); g.strokeRect(a * r, b * r, w * r, h * r); };
  const circ = (a, b, rr, f) => { dot(g, a * r, b * r, rr * r, f || c); g.stroke(); };
  switch (it.shape) {
    case 'ore': poly([[-.9, .2], [-.5, -.65], [.15, -.9], [.85, -.3], [.75, .55], [-.1, .85]]); dot(g, -.2 * r, -.25 * r, .18 * r, 'rgba(255,255,255,.4)'); break;
    case 'ingot': poly([[-1, .55], [-.6, -.5], [.6, -.5], [1, .55]]); break;
    case 'pane': poly([[0, -1], [.75, 0], [0, 1], [-.75, 0]]); break;
    case 'plate': rect(-.75, -.75, 1.5, 1.5); dot(g, -.4 * r, -.4 * r, .13 * r, '#33444a'); dot(g, .4 * r, .4 * r, .13 * r, '#33444a'); break;
    case 'coil': circ(0, 0, .85); circ(0, 0, .35, '#172a2e'); break;
    case 'gear': {
      const p = []; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, d = (k % 4 < 2) ? 1 : .7; p.push([Math.cos(a) * d, Math.sin(a) * d]); }
      poly(p); circ(0, 0, .28, '#172a2e'); break;
    }
    case 'lens': circ(0, 0, .8); dot(g, -.25 * r, -.3 * r, .25 * r, '#fff'); break;
    case 'foil': poly([[-.5, -.7], [1, -.7], [.5, .7], [-1, .7]]); break;
    case 'beam': poly([[-.9, -.8], [.9, -.8], [.9, -.4], [.25, -.4], [.25, .4], [.9, .4], [.9, .8], [-.9, .8], [-.9, .4], [-.25, .4], [-.25, -.4], [-.9, -.4]]); break;
    case 'motor': rect(.4, -.18, .6, .36, '#cfd8db'); rect(-.85, -.65, 1.3, 1.3); dot(g, -.2 * r, 0, .25 * r, '#173f33'); break;
    case 'board': rect(-.85, -.7, 1.7, 1.4); g.strokeStyle = '#e8f7b0'; g.beginPath(); g.moveTo(-.55 * r, .35 * r); g.lineTo(-.1 * r, .35 * r); g.lineTo(.2 * r, -.3 * r); g.lineTo(.6 * r, -.3 * r); g.stroke(); break;
    case 'chip': for (let k = -1; k <= 1; k++) { rect(-1, k * .42 - .1, 2, .2, '#e8c547'); } rect(-.6, -.75, 1.2, 1.5); dot(g, -.25 * r, -.35 * r, .13 * r, '#eaf2ee'); break;
    case 'cell': rect(-.2, -1, .4, .3, '#cfd8db'); rect(-.55, -.7, 1.1, 1.65); rect(-.55, .15, 1.1, .35, '#4a3b78'); break;
    case 'engine': poly([[-.5, -.85], [.5, -.85], [1, 0], [.5, .85], [-.5, .85], [-1, 0]]); circ(0, 0, .35, '#40201b'); break;
    case 'sensor': circ(0, 0, .9, '#dfe9f2'); circ(0, 0, .5); dot(g, 0, 0, .2 * r, '#08121c'); break;
    case 'screen': rect(-.9, -.75, 1.8, 1.2, '#cfd8db'); rect(-.7, -.55, 1.4, .8); rect(-.4, .55, .8, .3, '#cfd8db'); break;
    case 'drone': g.beginPath(); g.moveTo(-.65 * r, -.65 * r); g.lineTo(.65 * r, .65 * r); g.moveTo(.65 * r, -.65 * r); g.lineTo(-.65 * r, .65 * r); g.strokeStyle = c; g.stroke(); g.strokeStyle = '#0a1214'; [[-.65, -.65], [.65, -.65], [-.65, .65], [.65, .65]].forEach(([a, b]) => circ(a, b, .32)); circ(0, 0, .34); break;
    case 'robot': rect(-.1, -1, .2, .35, '#f2c230'); rect(-.8, -.65, 1.6, 1.4); dot(g, -.35 * r, -.1 * r, .2 * r, '#1c5c6e'); dot(g, .35 * r, -.1 * r, .2 * r, '#1c5c6e'); rect(-.4, .3, .8, .2, '#394a50'); break;
    case 'sat': rect(-1, -.35, .6, .7, '#5f8fd8'); rect(.4, -.35, .6, .7, '#5f8fd8'); rect(-.35, -.5, .7, 1); break;
  }
  g.restore();
}
const SKIN = ['#f3c9a5', '#d9a278', '#b07850', '#845636', '#e8b48c', '#6a432b'];
const SHIRT = ['#5b86b5', '#b5645b', '#6f9d6a', '#8b73b0', '#c09348', '#5e9aa0'];
function drawStaff(g, a, x, y, s) {
  const look = a.look | 0;
  g.save(); g.translate(x, y);
  box(g, s * .2, s * .68, s * .6, s * .26, s * .1, SHIRT[look % 6]);
  box(g, s * .31, s * .34, s * .38, s * .38, s * .12, SKIN[(look >> 3) % 6]);
  dot(g, s * .42, s * .52, s * .035, '#17120e'); dot(g, s * .58, s * .52, s * .035, '#17120e');
  const hat = RARITY[a.rar].c;
  g.beginPath(); g.arc(s * .5, s * .38, s * .24, Math.PI, 0); g.fillStyle = hat; g.fill();
  box(g, s * .2, s * .35, s * .6, s * .08, s * .03, hat);
  g.restore();
}

/* Does tile i send items toward direction d? A bridge passes on whatever enters from the opposite side. */
function feeds(cells, i, d) {
  const c = i >= 0 && cells[i];
  if (!c) return false;
  if (c.t === 'bridge') return feeds(cells, nb(i, opp(d)), d);
  if (c.t === 'split') return d !== opp(c.d);
  return (c.t === 'belt' || c.t === 'exit' || c.t === 'drill' || F.isProc(c.t)) && c.d === d;
}
const edge = (d, s) => [s / 2 + F.DX[d] * s / 2, s / 2 + F.DY[d] * s / 2];
function bez(a, b, s, t) {
  const m = s / 2, u = 1 - t;
  return [u * u * a[0] + 2 * u * t * m + t * t * b[0], u * u * a[1] + 2 * u * t * m + t * t * b[1]];
}
function incomingSides(cells, i) {
  const out = [];
  for (let k = 0; k < 4; k++) {
    const j = nb(i, k);
    if (k !== cells[i].d && feeds(cells, j, opp(k))) out.push(k);
  }
  return out;
}
function drawTrack(g, s, from, to, scroll) {
  const a = edge(from, s), b = edge(to, s);
  g.lineCap = 'butt';
  for (const [w, c] of [[.66, '#0a1416'], [.52, '#3a5158']]) {
    g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(s / 2, s / 2, b[0], b[1]);
    g.lineWidth = s * w; g.strokeStyle = c; g.stroke();
  }
  g.strokeStyle = '#79979d'; g.lineWidth = Math.max(1, s * .05); g.lineCap = 'round';
  for (let k = 0; k < 2; k++) {
    const t = (scroll + k * .5) % 1, p = bez(a, b, s, t), q = bez(a, b, s, Math.min(1, t + .04)), o = bez(a, b, s, Math.max(0, t - .04));
    const ang = Math.atan2(q[1] - o[1], q[0] - o[0]), L = s * .13;
    g.beginPath();
    g.moveTo(p[0] - Math.cos(ang - .7) * L, p[1] - Math.sin(ang - .7) * L); g.lineTo(p[0], p[1]);
    g.lineTo(p[0] - Math.cos(ang + .7) * L, p[1] - Math.sin(ang + .7) * L); g.stroke();
  }
}
function tri(g, s, side, inward, color, size) {
  g.save(); g.translate(s / 2, s / 2); g.rotate(side * Math.PI / 2);
  const y = -s * .46, h = s * size;
  path(g, inward ? [[-h, y], [h, y], [0, y + h * 1.1]] : [[-h, y + h * .6], [h, y + h * .6], [0, y - h * .55]]);
  g.fillStyle = color; g.fill(); g.strokeStyle = '#0a1416'; g.lineWidth = 1; g.stroke(); g.restore();
}
function typeMark(g, t, x, y, r) {
  g.fillStyle = g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = r * .35;
  if (t === 'furnace') { path(g, [[x, y - r], [x + r * .75, y + r * .2], [x + r * .35, y + r], [x - r * .35, y + r], [x - r * .75, y + r * .2], [x - r * .15, y - r * .1]]); g.fill(); }
  else if (t === 'shaper') { path(g, [[x - r, y - r * .8], [x + r, y - r * .8], [x + r * .35, y], [x - r * .35, y]]); g.fill(); g.fillRect(x - r, y + r * .35, r * 2, r * .5); }
  else if (t === 'mixer') { g.beginPath(); g.arc(x - r * .4, y, r * .6, 0, 7); g.stroke(); g.beginPath(); g.arc(x + r * .4, y, r * .6, 0, 7); g.stroke(); }
  else if (t === 'assembler') { for (const [a, b] of [[-1, -1], [.15, -1], [-1, .15], [.15, .15]]) g.fillRect(x + a * r, y + b * r, r * .85, r * .85); }
}
/* Draws one tile's machine or fixture with its origin at (0,0). */
function drawTile(g, c, s, time, working) {
  const mid = s / 2;
  if (c.t === 'pillar') {
    box(g, s * .05, s * .05, s * .9, s * .9, s * .08, '#51636a');
    g.save(); g.beginPath(); g.rect(s * .16, s * .16, s * .68, s * .68); g.clip();
    g.fillStyle = '#f2c230'; g.fillRect(0, 0, s, s); g.strokeStyle = '#222b2e'; g.lineWidth = s * .12;
    for (let k = -s; k < s * 2; k += s * .26) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + s, s); g.stroke(); }
    g.restore(); box(g, s * .26, s * .26, s * .48, s * .48, s * .05, '#51636a'); return;
  }
  if (c.t === 'staff') {
    const a = S.staff.find(x => x.id === c.sid) || c.staff;
    if (!a) return;
    box(g, s * .06, s * .06, s * .88, s * .88, s * .44, '#0d191c');
    g.strokeStyle = RARITY[a.rar].c; g.lineWidth = s * .06; g.beginPath(); g.arc(mid, mid, s * .41, 0, 7); g.stroke();
    drawStaff(g, a, s * .1, s * .06, s * .8); return;
  }
  if (c.t === 'lift' || c.t === 'exit') {
    box(g, s * .1, s * .1, s * .8, s * .8, s * .4, c.t === 'lift' ? '#d98a2b' : '#5a7f3d');
    g.fillStyle = '#fff'; g.font = `800 ${s * .38}px ${'Big Shoulders'}, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText((c.t === 'lift' ? '↑' + (c.to + 1) : '↓' + (c.from + 1)), mid, mid + s * .02);
    if (c.t === 'exit') tri(g, s, c.d, false, '#f2c230', .14);
    return;
  }
  const col = MACHINE[c.t];
  if (c.t === 'split') {
    box(g, s * .24, s * .24, s * .52, s * .52, s * .14, col);
    tri(g, s, c.d, false, '#f2c230', .12); tri(g, s, (c.d + 1) & 3, false, '#f2c230', .08); tri(g, s, (c.d + 3) & 3, false, '#f2c230', .08);
    tri(g, s, opp(c.d), true, '#fff', .1); return;
  }
  box(g, s * .07, s * .09, s * .86, s * .86, s * .18, 'rgba(0,0,0,.45)');
  box(g, s * .07, s * .05, s * .86, s * .86, s * .18, col);
  if (c.t === 'seller') {
    g.fillStyle = '#fff8dd'; g.font = `800 ${s * .62}px 'Big Shoulders', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', mid, mid + s * .02); return;
  }
  if (c.t === 'lab') {
    path(g, [[s * .42, s * .22], [s * .58, s * .22], [s * .58, s * .42], [s * .76, s * .72], [s * .24, s * .72], [s * .42, s * .42]]); g.fillStyle = '#e9fbff'; g.fill();
    path(g, [[s * .36, s * .54], [s * .64, s * .54], [s * .74, s * .7], [s * .26, s * .7]]); g.fillStyle = '#4fd0e8'; g.fill(); return;
  }
  dot(g, s * .54, s * .52, s * .27, 'rgba(6,14,16,.55)');
  if (c.t === 'drill') {
    g.save(); g.translate(s * .54, s * .52); g.rotate(working ? time * 4 : 0); g.strokeStyle = '#e9dcc4'; g.lineWidth = s * .05;
    for (let k = 0; k < 3; k++) { g.rotate(Math.PI * 2 / 3); g.beginPath(); g.arc(0, 0, s * .27, 0, 1.1); g.stroke(); }
    g.restore(); drawItem(g, c.ore, s * .54, s * .52, s * .16);
  } else {
    drawItem(g, c.r, s * .54, s * .52, s * .19);
    typeMark(g, c.t, s * .25, s * .23, s * .09);
    if (c.p !== null && c.p !== undefined) { g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(s * .2, s * .8, s * .6, s * .055); g.fillStyle = '#fff'; g.fillRect(s * .2, s * .8, s * .6 * Math.min(1, c.p), s * .055); }
    const ins = c.t === 'assembler' ? [1, 2, 3] : c.t === 'mixer' ? [1, 3] : [2];
    for (const k of ins) tri(g, s, (c.d + k) & 3, true, '#fff', .1);
  }
  tri(g, s, c.d, false, '#f2c230', .15);
}

const cv = $('floor'), g = cv.getContext('2d');
let tile = 48, dpr = 1;
function resize() {
  const r = $('stage').getBoundingClientRect();
  tile = Math.max(24, Math.floor(Math.min(r.width / W, r.height / H)));
  dpr = Math.min(3, window.devicePixelRatio || 1);
  cv.style.width = tile * W + 'px'; cv.style.height = tile * H + 'px';
  cv.width = Math.round(tile * W * dpr); cv.height = Math.round(tile * H * dpr);
}
function highlightReach(i, reach, color) {
  g.fillStyle = color;
  for (const j of F.reachCells(i, reach)) g.fillRect((j % W) * tile + 2, ((j / W) | 0) * tile + 2, tile - 4, tile - 4);
}
function draw(alpha, time) {
  const cells = S.rooms[ui.room], s = tile, step = F.beltSpeed(S) * DT;
  const at = (i, fn) => { g.save(); g.translate((i % W) * s, ((i / W) | 0) * s); fn(); g.restore(); };
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#1b3035'; g.fillRect(0, 0, W * s, H * s);
  for (let i = 0; i < N; i++) at(i, () => { g.fillStyle = ((i % W) + ((i / W) | 0)) % 2 ? '#1d343a' : '#203940'; g.fillRect(.5, .5, s - 1, s - 1); });
  const scroll = (time * F.beltSpeed(S) * .9) % 1;
  for (let i = 0; i < N; i++) {
    const c = cells[i];
    if (!c) continue;
    if (c.t === 'belt') at(i, () => {
      let ins = incomingSides(cells, i);
      if (!ins.length) ins = [c.item && c.item.f !== c.d ? c.item.f : opp(c.d)];
      for (const f of ins) drawTrack(g, s, f, c.d, scroll);
    });
    else if (c.t === 'bridge') at(i, () => {
      drawTrack(g, s, 0, 2, scroll);
      g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, s * .13, s, s * .78);
      drawTrack(g, s, 3, 1, scroll);
      g.fillStyle = '#f2c230'; g.fillRect(s * .12, s * .13, s * .76, s * .05); g.fillRect(s * .12, s * .82, s * .76, s * .05);
    });
    else if (c.t === 'split') at(i, () => {
      drawTrack(g, s, opp(c.d), c.d, scroll);
      for (const d of [(c.d + 1) & 3, (c.d + 3) & 3]) drawTrack(g, s, opp(c.d), d, scroll);
      drawTile(g, c, s, time);
    });
    else at(i, () => drawTile(g, c, s, time, c.out < 2));
  }
  // Items ride above the fixtures so a waiting item is always visible.
  for (let i = 0; i < N; i++) {
    const c = cells[i];
    if (!c) continue;
    const put = (q, out) => {
      const p = q.p >= 1 ? 1 : Math.min(1, q.p + alpha * step);
      at(i, () => {
        const xy = out === null ? bez(edge(q.f, s), [s / 2, s / 2], s, p) : bez(edge(q.f, s), edge(out, s), s, p);
        drawItem(g, q.i, xy[0], xy[1], s * .17);
      });
    };
    if ((c.t === 'belt' || c.t === 'exit') && c.item) put(c.item, c.d);
    else if (c.t === 'split' && c.item) put(c.item, [c.d, (c.d + 1) & 3, (c.d + 3) & 3][c.rr]);
    else if (c.t === 'lift' && c.item) put(c.item, null);
    else if (c.t === 'bridge') c.lanes.forEach(q => q && put(q, opp(q.f)));
  }
  const mods = sim.mods[ui.room];
  for (let i = 0; i < N; i++) {
    const c = cells[i];
    if (!c) continue;
    if (mods[i]) at(i, () => { dot(g, s * .86, s * .14, s * .09, '#0a1416'); dot(g, s * .86, s * .14, s * .06, '#82db90'); });
    if (ui.loads && (c.t === 'drill' || F.isProc(c.t))) at(i, () => {
      const blocked = c.t === 'drill' ? c.out >= 2 : c.p === null && c.out.length >= 2;
      const col = c.u >= .85 ? '#82db90' : blocked ? '#f08268' : '#f2c230';
      g.strokeStyle = col; g.lineWidth = 3; g.strokeRect(3, 3, s - 6, s - 6);
      box(g, s * .16, s * .34, s * .68, s * .34, s * .08, 'rgba(5,12,14,.88)');
      g.fillStyle = col; g.font = `800 ${s * .28}px 'Big Shoulders', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(pct(c.u), s / 2, s * .52);
    });
  }
  const sel = ui.sel && ui.sel.r === ui.room ? ui.sel.i : null;
  if (sel !== null && cells[sel] && cells[sel].t === 'staff') {
    const a = S.staff.find(x => x.id === cells[sel].sid);
    if (a) highlightReach(sel, RARITY[a.rar].reach, 'rgba(130,219,144,.25)');
  }
  const ring = (i, col) => at(i, () => { g.strokeStyle = col; g.lineWidth = 3; g.strokeRect(1.5, 1.5, s - 3, s - 3); });
  if (sel !== null) ring(sel, '#fff');
  if (ui.moveFrom && ui.moveFrom.r === ui.room) ring(ui.moveFrom.i, '#f2c230');
}

/* ================= edits ================= */
let projTimer = null;
function scheduleProject(delay) {
  clearTimeout(projTimer);
  projTimer = setTimeout(() => {
    if (ui.stroke || ui.erasing) return scheduleProject(400);
    const prev = ui.proj; ui.proj = F.project(S);
    const d = prev ? ui.proj.money - prev.money : 0, e = $('delta');
    if (prev && Math.abs(d) > Math.max(0.05, prev.money * 0.005)) {
      e.textContent = (d > 0 ? '▲ ' : '▼ ') + per(Math.abs(d)); e.className = d > 0 ? 'up' : 'down';
      clearTimeout(e.timer); e.timer = setTimeout(() => { e.textContent = ''; }, 6000);
    }
    hud();
  }, delay === undefined ? 600 : delay);
}
let dirty = false;
function changed() {
  sim.refresh(); dirty = true; scheduleProject();
  renderRooms(); renderTools(); renderContext(); renderInspector(); hud();
}
function result(res) { if (!res.ok) toast(res.err); return res.ok; }

function validPort(t, d, side) {
  if (t === 'furnace' || t === 'shaper' || t === 'split') return side === opp(d);
  if (t === 'mixer') return side !== d && side !== opp(d);
  if (t === 'assembler') return side !== d;
  return true;
}
/* Guess the facing that connects best to what is already next to the tile. */
function autoDir(r, i, t) {
  const cells = S.rooms[r], ins = [];
  for (let k = 0; k < 4; k++) { if (feeds(cells, nb(i, k), opp(k))) ins.push(k); }
  let best = 1, top = -1e9;
  for (const d of [1, 2, 3, 0]) {
    let score = 0;
    for (const k of ins) {
      if (F.isProc(t) || t === 'split') score += validPort(t, d, k) ? 4 : -1;
      else if (t === 'belt') score += k === d ? -5 : (k === opp(d) ? 1.5 : 1);
    }
    if (ins.includes(d)) score -= 3;
    const j = nb(i, d);
    if (j < 0) score -= 3;
    else {
      const n = cells[j];
      if (!n) score += .5;
      else if (n.t === 'seller' || n.t === 'lab' || n.t === 'lift') score += 3;
      else if (n.t === 'belt' && !feeds(cells, j, opp(d))) score += 2.5;
      else if ((F.isProc(n.t) || n.t === 'split') && validPort(n.t, n.d, opp(d))) score += 3;
      else if (n.t === 'bridge') score += 1;
      else score -= 1;
    }
    if (score > top) { top = score; best = d; }
  }
  return best;
}
function buildSpec(r, i, t) {
  return { t, d: ui.dir < 0 ? autoDir(r, i, t) : ui.dir, ore: S.pick.drill, r: S.pick[t], to: ui.liftTo };
}

/* ---- belt drawing by dragging ---- */
function dirTo(a, b) { for (let d = 0; d < 4; d++) if (nb(a, d) === b) return d; return -1; }
function strokeStart(i) {
  const r = ui.room, c = S.rooms[r][i];
  if (c && c.t === 'pillar') return;
  const st = { r, path: [{ i, existed: !!c }], hist: [], done: false, fresh: false };
  if (!c) {
    if (!result(F.place(S, r, i, { t: 'belt', d: ui.dir < 0 ? autoDir(r, i, 'belt') : ui.dir }))) return;
    st.fresh = true; sim.refresh();
  }
  ui.stroke = st;
}
function strokeStep(n) {
  const st = ui.stroke, r = st.r, cells = S.rooms[r], last = st.path[st.path.length - 1], a = last.i;
  if (n === a) return;
  if (st.path.length > 1 && n === st.path[st.path.length - 2].i) { // dragging back undoes the step
    const h = st.hist.pop();
    for (const [j, cell] of h.cells) cells[j] = cell;
    S.money += h.spent; st.path.pop(); st.done = false; sim.refresh(); return;
  }
  if (st.done) return;
  const dir = dirTo(a, n);
  if (dir < 0) return;
  const copy = j => cells[j] ? JSON.parse(JSON.stringify(cells[j])) : null;
  const h = { cells: [[a, copy(a)], [n, copy(n)]], spent: 0 }, before = S.money;
  const src = cells[a];
  const fail = msg => { for (const [j, cell] of h.cells) cells[j] = cell; S.money = before; st.done = true; toast(msg); };
  if (src && src.t === 'belt') {
    const prev = st.path.length > 1 ? dirTo(st.path[st.path.length - 2].i, a) : -1;
    if (last.existed && prev === dir && (src.d & 1) !== (dir & 1)) { // straight over another line
      if (!F.unlocked(S, 'bridge')) return fail('Research Logistics to cross belts');
      const item = src.item;
      F.remove(S, r, a);
      const res = F.place(S, r, a, { t: 'bridge', d: 0 });
      if (!res.ok) return fail(res.err);
      if (item) cells[a].lanes[item.f & 1] = item;
    } else src.d = dir;
  } else if (src && src.t === 'exit') src.d = dir;
  else if (src && st.path.length === 1 && (src.t === 'drill' || F.isProc(src.t))) src.d = dir;
  const dst = cells[n];
  if (!dst) {
    const res = F.place(S, r, n, { t: 'belt', d: dir });
    if (!res.ok) return fail(res.err);
  } else if (dst.t !== 'belt' && dst.t !== 'bridge') st.done = true;
  h.spent = before - S.money;
  st.hist.push(h); st.path.push({ i: n, existed: !!h.cells[1][1] }); sim.refresh(); buzz();
}
function strokeEnd() {
  const st = ui.stroke; ui.stroke = null;
  if (!st) return;
  const cells = S.rooms[st.r], last = st.path[st.path.length - 1], c = cells[last.i];
  if (st.path.length === 1 && !st.fresh) {
    if (c && (c.t === 'belt' || c.t === 'exit')) c.d = (c.d + 1) & 3;
    else if (c) { select(st.r, last.i); return; }
  } else if (st.path.length > 1 && !last.existed && c && c.t === 'belt') {
    // A new line that stops beside a single destination turns into it.
    const j = nb(last.i, c.d);
    if (j < 0 || !cells[j]) {
      const from = st.path[st.path.length - 2].i;
      const sinks = [0, 1, 2, 3].filter(d => {
        const k = nb(last.i, d), t = k >= 0 && k !== from && cells[k];
        return t && (t.t === 'seller' || t.t === 'lab' || t.t === 'lift' || ((F.isProc(t.t) || t.t === 'split') && validPort(t.t, t.d, opp(d))));
      });
      if (sinks.length === 1) c.d = sinks[0];
    }
  }
  changed();
}
function eraseAt(i) {
  const c = S.rooms[ui.room][i];
  if (!c || c.t === 'pillar') return;
  F.remove(S, ui.room, i); buzz();
  if (ui.sel && ui.sel.i === i) ui.sel = null;
  changed();
}
function select(r, i) {
  const c = S.rooms[r][i];
  ui.sel = c && c.t !== 'pillar' ? { r, i } : null;
  renderInspector();
}
function tap(i) {
  const r = ui.room, c = S.rooms[r][i];
  if (ui.tool === 'select') return select(r, i);
  if (ui.tool === 'move') {
    if (!ui.moveFrom) { if (c && c.t !== 'pillar') ui.moveFrom = { r, i }; renderContext(); return; }
    const m = ui.moveFrom;
    if (m.r === r && m.i === i) ui.moveFrom = null;
    else if (result(F.move(S, m.r, m.i, r, i))) ui.moveFrom = null;
    return changed();
  }
  if (ui.tool === 'staff') {
    if (c) return toast('Pick an empty tile');
    if (result(F.place(S, r, i, { t: 'staff', sid: ui.staffId }))) { setTool('select'); ui.sel = { r, i }; changed(); }
    return;
  }
  if (c) return select(r, i);
  if (result(F.place(S, r, i, buildSpec(r, i, ui.tool)))) { buzz(); changed(); }
}
function cellAt(e, strict) {
  const b = cv.getBoundingClientRect(), fx = (e.clientX - b.left) / b.width * W, fy = (e.clientY - b.top) / b.height * H;
  const x = Math.floor(fx), y = Math.floor(fy);
  if (x < 0 || y < 0 || x >= W || y >= H) return -1;
  // While dragging, ignore the corners so diagonal jitter doesn't add bends.
  if (strict && Math.hypot(fx - x - .5, fy - y - .5) > .48) return -1;
  return y * W + x;
}
cv.addEventListener('pointerdown', e => {
  if (!e.isPrimary || !S) return;
  e.preventDefault();
  try { cv.setPointerCapture(e.pointerId); } catch (err) { /* synthetic events */ }
  const i = cellAt(e);
  if (i < 0) return;
  if (ui.tool === 'belt') { ui.sel = null; renderInspector(); strokeStart(i); }
  else if (ui.tool === 'erase') { ui.erasing = true; eraseAt(i); }
  else ui.down = i;
});
cv.addEventListener('pointermove', e => {
  if (!e.isPrimary) return;
  if (ui.erasing) { const i = cellAt(e, true); if (i >= 0) eraseAt(i); return; }
  if (!ui.stroke || ui.stroke.r !== ui.room) return;
  const n = cellAt(e, true);
  if (n < 0) return;
  // Fill gaps from fast swipes one orthogonal step at a time.
  for (let guard = 0; guard < 20 && ui.stroke; guard++) {
    const a = ui.stroke.path[ui.stroke.path.length - 1].i;
    if (a === n) break;
    const dx = (n % W) - (a % W), dy = ((n / W) | 0) - ((a / W) | 0);
    const next = Math.abs(dx) >= Math.abs(dy) ? a + Math.sign(dx) : a + Math.sign(dy) * W;
    const len = ui.stroke.path.length;
    strokeStep(next);
    if (ui.stroke.path.length === len) break;
  }
});
const release = e => {
  if (!e.isPrimary) return;
  if (ui.stroke) strokeEnd();
  else if (ui.down !== null && e.type === 'pointerup' && cellAt(e) === ui.down) tap(ui.down);
  ui.erasing = false; ui.down = null;
};
cv.addEventListener('pointerup', release);
cv.addEventListener('pointercancel', release);
cv.addEventListener('contextmenu', e => e.preventDefault());
// No browser gestures on the floor: a quick drag must not swallow the next toolbar tap.
for (const type of ['touchstart', 'touchend']) cv.addEventListener(type, e => e.preventDefault(), { passive: false });

/* ================= HUD, rooms, tools ================= */
function hud() {
  if (!S) return;
  $('money').textContent = money(S.money);
  $('rp').textContent = fmt(S.rp) + ' RP';
  $('rate').textContent = ui.proj ? '$' + per(ui.proj.money) + ' /s' : 'measuring';
  $('rprate').textContent = ui.proj ? per(ui.proj.rp) + ' /s' : '';
  for (const b of $('tools').children) if (b.dataset.cost) b.classList.toggle('poor', S.money < +b.dataset.cost);
  const next = ROOMS[S.rooms.length], nb_ = $('rooms').querySelector('.buy');
  if (next && nb_) nb_.classList.toggle('can', S.money >= next.cost);
  const ready = F.RESEARCH.some(t => !S.research[t.id] && t.req.every(q => S.research[q]) && S.rp >= t.cost);
  const tab = $('tabs').querySelector('[data-tab="research"]');
  if (tab) tab.classList.toggle('ping', ready);
}
function armed(key) { // two-tap confirmation for anything that can't be undone
  if (ui.arm === key) { ui.arm = null; return true; }
  ui.arm = key; setTimeout(() => { if (ui.arm === key) { ui.arm = null; renderRooms(); renderPanel(); } }, 3000);
  return false;
}
function renderRooms() {
  const kids = S.rooms.map((_, k) => btn(ROOMS[k].n, () => { ui.room = k; ui.sel = null; ui.stroke = null; if (ui.tool === 'lift') ui.liftTo = null; renderRooms(); renderContext(); renderInspector(); }, { 'aria-pressed': String(k === ui.room) }));
  const next = ROOMS[S.rooms.length];
  if (next) kids.push(btn(ui.arm === 'room' ? 'Tap again to buy' : `+ ${next.n} ${money(next.cost)}`, () => {
    if (S.money < next.cost) return toast(`${next.n} costs ${money(next.cost)}`);
    if (!armed('room')) return renderRooms();
    if (result(F.buyRoom(S))) { ui.room = S.rooms.length - 1; ui.sel = null; changed(); }
  }, { class: 'buy' }));
  $('rooms').replaceChildren(...kids);
}
const TOOLS = [['select', 'Inspect'], ['belt', 'Belt'], ['erase', 'Erase'], ['move', 'Move'], ['drill', 'Drill'], ['furnace', 'Furnace'], ['seller', 'Seller'], ['lab', 'Lab'], ['shaper', 'Shaper'], ['split', 'Splitter'], ['bridge', 'Bridge'], ['mixer', 'Mixer'], ['assembler', 'Assembler'], ['lift', 'Lift']];
function icon(id, size, paint) {
  const c = el('canvas', { width: size * 2, height: size * 2, 'aria-hidden': 'true' });
  c.style.width = c.style.height = size + 'px';
  const x = c.getContext('2d'); x.scale(2, 2); paint(x, size);
  return c;
}
const itemIcon = (id, size) => icon(id, size || 24, (x, s) => drawItem(x, id, s / 2, s / 2, s * .4));
function toolArt(x, s, id) {
  x.strokeStyle = '#edf4f0'; x.lineWidth = 2.5; x.lineCap = x.lineJoin = 'round';
  const line = pts => { x.beginPath(); pts.forEach(([a, b], k) => k ? x.lineTo(a * s, b * s) : x.moveTo(a * s, b * s)); x.stroke(); };
  if (id === 'select') { path(x, [[.28, .15], [.76, .55], [.52, .58], [.64, .83], [.52, .88], [.41, .63], [.26, .78]].map(([a, b]) => [a * s, b * s])); x.fillStyle = '#edf4f0'; x.fill(); }
  else if (id === 'erase') { x.strokeStyle = '#f08268'; x.lineWidth = 4; line([[.25, .25], [.75, .75]]); line([[.75, .25], [.25, .75]]); }
  else if (id === 'move') { line([[.5, .12], [.5, .88]]); line([[.12, .5], [.88, .5]]); line([[.38, .24], [.5, .12], [.62, .24]]); line([[.38, .76], [.5, .88], [.62, .76]]); line([[.24, .38], [.12, .5], [.24, .62]]); line([[.76, .38], [.88, .5], [.76, .62]]); }
  else if (id === 'belt') drawTrack(x, s, 3, 1, .2);
  else if (id === 'bridge') { drawTrack(x, s, 0, 2, .2); drawTrack(x, s, 3, 1, .2); x.fillStyle = '#f2c230'; x.fillRect(s * .1, s * .15, s * .8, 2); x.fillRect(s * .1, s * .82, s * .8, 2); }
  else if (id === 'lift') drawTile(x, { t: 'lift', to: 1, d: 0 }, s);
  else {
    const c = F.newCell(id, 1, id === 'drill' ? { ore: S.pick.drill } : F.isProc(id) ? { r: S.pick[id] } : {});
    if (id === 'split') { drawTrack(x, s, 3, 1, .2); drawTrack(x, s, 3, 0, .2); drawTrack(x, s, 3, 2, .2); }
    drawTile(x, c, s, 0, false);
  }
}
function setTool(t) {
  ui.tool = t; ui.moveFrom = null; ui.sel = null; ui.dir = -1;
  if (t !== 'staff') ui.staffId = null;
  renderTools(); renderContext(); renderInspector();
}
let toolSig = '';
function renderTools() {
  const list = TOOLS.filter(([id]) => ['select', 'erase', 'move'].includes(id) || F.unlocked(S, id));
  const sig = ui.tool + JSON.stringify(S.pick) + list.map(([id]) => id + (F.BUILD[id] ? F.price(S, id, S.pick.drill) : '')).join();
  if (sig === toolSig) return;
  toolSig = sig;
  $('tools').replaceChildren(...list.map(([id, name]) => {
    const cost = F.BUILD[id] ? F.price(S, id, S.pick.drill) : null;
    const b = btn([icon(id, 34, (x, s) => toolArt(x, s, id)), el('span', {}, name), cost !== null && el('small', {}, money(cost))], () => setTool(id), { class: 'tool', 'aria-pressed': String(ui.tool === id) });
    if (cost !== null) b.dataset.cost = cost;
    return b;
  }));
  hud();
}
function recipeText(id) {
  const r = RECIPES[id];
  return r.in.map(k => ITEMS[k].n).join(' + ');
}
function choiceChips(c, onPick) { // recipe or ore chips for a machine type
  if (c.t === 'drill') return F.oreList(S).map(o => btn([itemIcon(o), el('span', {}, ITEMS[o].n, el('small', {}, money(F.price(S, 'drill', o)) + ' per drill'))], () => onPick(o), { class: 'chip', 'aria-pressed': String(c.ore === o) }));
  return F.recipeList(S, c.t).map(k => btn([itemIcon(k), el('span', {}, ITEMS[k].n, el('small', {}, recipeText(k)))], () => onPick(k), { class: 'chip', 'aria-pressed': String(c.r === k) }));
}
function renderContext() {
  const t = ui.tool, kids = [], p = text => el('p', {}, text);
  const facing = () => btn(['Facing: ' + (ui.dir < 0 ? 'Auto' : DIRS[ui.dir])], () => { ui.dir = ui.dir === 3 ? -1 : ui.dir + 1; renderContext(); }, { class: 'chip plain' });
  if (t === 'select') kids.push(p(S.earned < 150 ? 'Your first line is earning. Pick Belt and drag to build another, or tap a machine to inspect it.' : 'Tap anything on the floor to inspect it.'));
  else if (t === 'belt') kids.push(p('Drag to lay belt. Start on a machine to aim its output. Drag back to undo. Tap a belt to turn it.'));
  else if (t === 'erase') kids.push(p('Tap or drag to remove. Everything refunds in full.'));
  else if (t === 'move') kids.push(p(ui.moveFrom ? 'Now tap an empty tile. You can switch rooms first.' : 'Tap the thing you want to move.'));
  else if (t === 'staff') {
    const a = S.staff.find(x => x.id === ui.staffId);
    kids.push(btn('Cancel', () => setTool('select'), { class: 'chip plain' }), p(a ? `Tap an empty tile for ${a.name}. ${reachText(a.rar)}.` : ''));
  } else if (t === 'drill' || F.isProc(t)) {
    kids.push(facing(), ...choiceChips({ t, ore: S.pick.drill, r: S.pick[t] }, k => { S.pick[t] = k; renderTools(); renderContext(); }));
  } else if (t === 'lift') {
    const others = S.rooms.map((_, k) => k).filter(k => k !== ui.room);
    if (!others.includes(ui.liftTo)) ui.liftTo = others[0];
    kids.push(facing(), ...others.map(k => btn('To ' + ROOMS[k].n, () => { ui.liftTo = k; renderContext(); }, { class: 'chip plain', 'aria-pressed': String(ui.liftTo === k) })), p('Items come out on the same tile.'));
  } else {
    if (t === 'split') kids.push(facing());
    kids.push(p({ seller: 'Sells whatever arrives, from any side.', lab: 'Turns goods into research points. Better goods give more.', split: 'Takes from the back and shares between the front and sides.', bridge: 'Two belts cross without mixing.' }[t]));
  }
  const keep = $('context').scrollLeft;
  $('context').replaceChildren(...kids); $('context').scrollLeft = keep;
}

/* ================= inspector ================= */
const BOOST_NAME = { speed: 'speed', yield: 'bonus output', value: 'sale value', rp: 'research' };
const TARGET_NAME = { drill: 'drills', furnace: 'furnaces', shaper: 'shapers', mixer: 'mixers', assembler: 'assemblers', any: 'drills and machines', seller: 'sellers', lab: 'labs' };
const perkText = p => `+${pct(p.m)} ${BOOST_NAME[p.k]} for ${TARGET_NAME[p.t]}`;
const reachText = rar => ['', 'Boosts the 4 tiles beside them', 'Boosts the 8 tiles around them', 'Boosts 12 tiles, up to 2 steps away'][RARITY[rar].reach];
function status(c) {
  if (c.t === 'drill') return c.out >= 2 ? ['Blocked: nothing is taking its output', 'bad'] : ['Digging', 'good'];
  if (F.isProc(c.t)) {
    if (c.p !== null) return ['Working', 'good'];
    if (c.out.length >= 2) return ['Blocked: output has nowhere to go', 'bad'];
    return ['Waiting for ' + RECIPES[c.r].in.filter(k => !c.inv[k]).map(k => ITEMS[k].n.toLowerCase()).join(' and '), 'accent'];
  }
  const q = c.t === 'bridge' ? c.lanes.find(Boolean) || null : c.item;
  if (q !== undefined) return [q ? 'Carrying ' + ITEMS[q.i].n.toLowerCase() : 'Empty', 'dim'];
  return ['', 'dim'];
}
function renderInspector() {
  const box_ = $('inspector');
  const c = ui.sel && S.rooms[ui.sel.r] && S.rooms[ui.sel.r][ui.sel.i];
  if (!c || c.t === 'pillar') { ui.sel = null; box_.hidden = true; return; }
  const { r, i } = ui.sel, mod = sim.mods[r][i], kids = [], actions = [];
  const staff = c.t === 'staff' && S.staff.find(a => a.id === c.sid);
  const title = staff ? `${staff.name}, ${staff.title}` : c.t === 'exit' ? 'Lift exit' : F.BUILD[c.t].n;
  const head = el('div', { class: 'grow' }, el('h3', {}, title), !staff && el('p', { id: 'i-status', class: 'tag' }));
  kids.push(el('div', { class: 'row top' }, head, btn('Close', () => { ui.sel = null; renderInspector(); })));
  if (staff) {
    kids.push(el('p', { class: 'tag', style: `color:${RARITY[staff.rar].c}` }, RARITY[staff.rar].n + '. ' + reachText(staff.rar)));
    kids.push(...staff.perks.map(p => el('p', { class: 'dim' }, perkText(p))));
  } else {
    if (c.t === 'drill' || F.isProc(c.t)) {
      const rate = c.t === 'drill' ? F.drillRate(S, mod) : F.craftRate(S, c, mod);
      const need = c.t === 'drill' ? `Max ${per(rate)} /s.` : `Max ${per(rate)} /s, using that much of each input.`;
      kids.push(el('p', { class: 'dim' }, need + ' ', el('span', { id: 'i-load' })));
      kids.push(el('div', { class: 'row scroll' }, ...choiceChips(c, k => { if (result(c.t === 'drill' ? F.setOre(S, r, i, k) : F.setRecipe(S, r, i, k))) changed(); })));
    }
    if (c.t === 'seller') kids.push(el('p', { class: 'dim' }, 'Sells whatever arrives, from any side.'));
    if (c.t === 'lab') kids.push(el('p', { class: 'dim' }, 'Turns anything that arrives into research points.'));
    if (c.t === 'lift') kids.push(el('p', { class: 'dim' }, `Sends to the same tile in ${ROOMS[c.to].n}.`));
    if (c.t === 'exit') kids.push(el('p', { class: 'dim' }, `Receives from ${ROOMS[c.from].n}.`));
    if (mod) kids.push(el('p', { class: 'dim' }, 'Staff: ' + mod.by.map(b => `+${pct(b.m)} ${BOOST_NAME[b.k]} (${b.name})`).join(', ')));
    if (['belt', 'drill', 'split', 'exit'].includes(c.t) || F.isProc(c.t)) actions.push(btn('Turn', () => { c.d = (c.d + 1) & 3; changed(); }, { class: 'primary' }));
  }
  if (c.t !== 'lift' && c.t !== 'exit') actions.push(btn('Move', () => { const from = { r, i }; setTool('move'); ui.moveFrom = from; renderContext(); }));
  actions.push(staff ? btn('Send to bench', () => { F.remove(S, r, i); ui.sel = null; changed(); })
    : btn(`Remove, +${money(F.refundOf(S, c))}`, () => { F.remove(S, r, i); ui.sel = null; changed(); }, { class: 'danger' }));
  kids.splice(1, 0, el('div', { class: 'row' }, ...actions));
  const scroll = box_.querySelector('.row.scroll'), left = scroll ? scroll.scrollLeft : 0;
  box_.replaceChildren(...kids); box_.hidden = false;
  const after = box_.querySelector('.row.scroll'); if (after) after.scrollLeft = left;
  liveInspector();
}
function liveInspector() {
  const c = ui.sel && S.rooms[ui.sel.r][ui.sel.i], e = $('i-status');
  if (!c || !e) return;
  const [text, tone] = status(c);
  e.textContent = text; e.style.color = `var(--${tone})`;
  if ($('i-load')) $('i-load').textContent = 'Busy ' + pct(c.u) + ' lately.';
}

/* ================= panels ================= */
const TABS = [['floor', 'Floor'], ['research', 'Research'], ['staff', 'Staff'], ['menu', 'Menu']];
function openPanel(id) {
  ui.panel = id === 'floor' ? null : id; ui.sel = null; ui.stroke = null; ui.arm = null;
  renderInspector(); renderPanel(); $('pbody').scrollTop = 0; renderTabs();
}
function renderTabs() {
  $('tabs').replaceChildren(...TABS.map(([id, name]) => btn(name, () => openPanel(id), { 'data-tab': id, 'aria-pressed': String((ui.panel || 'floor') === id) })));
  hud();
}
function unlockNames(t) {
  return [...t.machines.map(m => F.BUILD[m].n), ...t.ores.map(o => ITEMS[o].n + ' drill'), ...t.recipes.map(k => ITEMS[k].n)].join(', ');
}
function researchBody() {
  if (ui.rtab === 'recipes') {
    const unlockedSet = new Set(['furnace', 'shaper', 'mixer', 'assembler'].flatMap(m => F.recipeList(S, m)));
    return [el('p', { class: 'dim' }, 'Values include your contract upgrades. Per second assumes one machine running at base staff.'),
      ...Object.keys(RECIPES).map(k => {
        const rc = RECIPES[k], it = ITEMS[k], value = it.v * (1 + .1 * S.rep.market), rate = F.craftRate(S, { r: k }, null);
        const research = it.rp * (1 + .15 * S.rep.labs);
        return el('div', { class: 'card' + (unlockedSet.has(k) ? '' : ' locked') },
          el('div', { class: 'row' }, itemIcon(k, 32), el('div', { class: 'grow' }, el('h3', {}, it.n), el('p', { class: 'dim' }, `${F.BUILD[rc.m].n}: ${recipeText(k)}`)), el('b', {}, money(value))),
          el('p', { class: 'dim' }, `${per(rate)} /s per machine, $${per(rate * value)} /s sold, or ${per(rate * research)} RP /s in labs` + (unlockedSet.has(k) ? '' : '. Locked')));
      })];
  }
  if (ui.rtab === 'upgrades') {
    return [el('p', { class: 'dim' }, 'Paid with research points. Each level costs more.'), ...F.REPEAT.map(u => {
      const lvl = S.rep[u.id], max = lvl >= u.max, cost = F.repeatCost(S, u);
      return el('div', { class: 'card' }, el('div', { class: 'row' },
        el('div', { class: 'grow' }, el('h3', {}, u.n), el('p', { class: 'dim' }, `${u.d}. Level ${lvl} of ${u.max}`)),
        btn(max ? 'Maxed' : fmt(cost) + ' RP', () => { if (result(F.buyRepeat(S, u.id))) { changed(); renderPanel(); } }, { class: 'primary', disabled: max || S.rp < cost })));
    })];
  }
  const open = [], later = [], done = [];
  for (const t of F.RESEARCH) (S.research[t.id] ? done : t.req.every(q => S.research[q]) ? open : later).push(t);
  open.sort((a, b) => a.cost - b.cost);
  const card = (t, can) => el('div', { class: 'card' + (can ? '' : ' locked') },
    el('div', { class: 'row' }, el('div', { class: 'grow' }, el('h3', {}, t.n), el('p', { class: 'dim' }, 'Unlocks ' + unlockNames(t))),
      can ? btn(fmt(t.cost) + ' RP', () => { if (result(F.buyResearch(S, t.id))) { toast(t.n + ' researched'); changed(); renderPanel(); } }, { class: 'primary', disabled: S.rp < t.cost }) : el('span', { class: 'tag' }, fmt(t.cost) + ' RP')),
    can ? el('div', { class: 'meter rp' }, el('i', { 'data-need': t.cost, style: `width:${pct(Math.min(1, S.rp / t.cost))}` }))
      : el('p', { class: 'dim' }, 'Needs ' + t.req.filter(q => !S.research[q]).map(q => F.RESEARCH.find(x => x.id === q).n).join(', ')));
  return [el('p', { class: 'dim' }, 'Feed goods into a Lab to earn research points.'),
    ...open.map(t => card(t, true)), later.length && el('h3', {}, 'Later'), ...later.map(t => card(t, false)),
    done.length && el('h3', {}, 'Done'), done.length && el('p', { class: 'dim' }, done.map(t => t.n).join(', '))];
}
function staffCard(a, ...actions) {
  return el('div', { class: 'card' },
    el('div', { class: 'row' }, icon('staff', 48, (x, s) => drawStaff(x, a, 0, 0, s)),
      el('div', { class: 'grow' }, el('h3', {}, `${a.name}, ${a.title}`), el('p', { class: 'tag', style: `color:${RARITY[a.rar].c}` }, RARITY[a.rar].n), el('p', { class: 'dim' }, reachText(a.rar)))),
    ...a.perks.map(p => el('p', {}, perkText(p))),
    el('div', { class: 'row' }, ...actions));
}
function staffBody() {
  const out = [], cost = F.recruitCost(S), refresh = () => { changed(); renderPanel(); };
  if (S.applicants) {
    out.push(el('h3', {}, 'Hire one of these'), ...S.applicants.map((a, k) => staffCard(a, btn('Hire ' + a.name, () => { if (result(F.hire(S, k))) refresh(); }, { class: 'primary' }))));
  } else {
    const until = F.PITY - (S.hires % F.PITY);
    out.push(el('div', { class: 'card' }, el('p', {}, 'Pay the agency and pick one of three applicants.'),
      btn('Recruit for ' + money(cost), () => { if (result(F.recruit(S))) refresh(); }, { class: 'primary', disabled: S.money < cost }),
      el('p', { class: 'dim' }, `A Rare or better is guaranteed within ${until} recruit${until > 1 ? 's' : ''}. Odds per applicant: ` + RARITY.map(r => `${r.n} ${r.w}%`).join(', ') + '.')));
  }
  for (let rar = 0; rar < RARITY.length - 1; rar++) {
    if (F.benched(S, rar).length < 3) continue;
    out.push(btn(ui.arm === 'promo' + rar ? 'Tap again: three leave, one arrives' : `Promote 3 benched ${RARITY[rar].n} into 1 ${RARITY[rar + 1].n}`, () => {
      if (!armed('promo' + rar)) return renderPanel();
      const res = F.promote(S, rar);
      if (result(res)) { toast(`${res.staff.name} joined as ${RARITY[res.staff.rar].n}`); refresh(); }
    }));
  }
  if (S.staff.length) out.push(el('h3', {}, 'Your staff'));
  for (const a of S.staff.slice().sort((x, y) => y.rar - x.rar || x.id - y.id)) {
    const pos = F.staffPos(S, a.id);
    const put = btn(pos ? 'Move' : 'Place on floor', () => { openPanel('floor'); setTool('staff'); ui.staffId = a.id; renderContext(); }, { class: 'primary' });
    const second = pos ? btn('Send to bench', () => { F.remove(S, pos.r, pos.i); refresh(); })
      : btn(ui.arm === 'fire' + a.id ? 'Tap again to dismiss' : `Dismiss, +${money(a.paid * .25)}`, () => { if (!armed('fire' + a.id)) return renderPanel(); if (result(F.dismiss(S, a.id))) refresh(); }, { class: 'danger' });
    out.push(staffCard(a, put, second, el('span', { class: 'dim' }, pos ? 'In ' + ROOMS[pos.r].n : 'On the bench')));
  }
  return out;
}
const encode = () => 'FF1:' + btoa(unescape(encodeURIComponent(JSON.stringify(S))));
function decode(code) {
  const m = code.trim().match(/^FF1:([A-Za-z0-9+/=]+)$/);
  if (!m) return null;
  try { return F.revive(JSON.parse(decodeURIComponent(escape(atob(m[1]))))); } catch (e) { return null; }
}
function menuBody() {
  const out = [];
  out.push(el('div', { class: 'card' }, el('h3', {}, 'How it works'),
    el('p', {}, 'Drills dig ore. Belts carry it. Machines take items through the white notches and push results out of the yellow arrow. Sellers pay you and labs earn research.'),
    el('p', {}, 'Furnaces and shapers take from the back. Mixers need their two sides. Assemblers use both sides and the back.'),
    el('p', {}, 'Turn on Loads to see how busy each machine is: green is near full, yellow is waiting, red is blocked. The $ /s figure is measured on a copy of your factory after each change.')));
  out.push(el('h3', {}, 'While you’re away'), el('p', { class: 'dim' }, `The factory earns at ${pct(F.awayRate(S))} of its measured rate for up to ${F.awayHours(S)} hours. Gaps under 5 minutes count in full.`));
  for (const u of F.AWAY) {
    const lvl = S.away[u.id], max = lvl >= u.max, cost = F.awayCost(S, u);
    out.push(el('div', { class: 'card' }, el('div', { class: 'row' }, el('div', { class: 'grow' }, el('h3', {}, u.n), el('p', { class: 'dim' }, `${u.d}. Level ${lvl} of ${u.max}`)),
      btn(max ? 'Maxed' : money(cost), () => { if (result(F.buyAway(S, u.id))) { changed(); renderPanel(); } }, { class: 'primary', disabled: max || S.money < cost }))));
  }
  const area = el('textarea', { id: 'savecode', 'aria-label': 'Save code', placeholder: 'Paste a save code here to load it' });
  out.push(el('h3', {}, 'Your save'), el('p', { class: 'dim', id: 'savewhere' }, saveWhere()), area, el('div', { class: 'row' },
    btn('Copy save code', () => {
      area.value = encode(); area.select();
      (navigator.clipboard ? navigator.clipboard.writeText(area.value) : Promise.reject()).then(() => toast('Save code copied'), () => toast('Select the code and copy it'));
    }),
    btn('Load code', () => {
      const next = decode(area.value);
      if (!next) return toast('That isn’t a valid save code');
      if (!armed('load')) return toast('Tap Load code again to replace this factory');
      next.lastSeen = Date.now(); adopt(next, false); persist(true); openPanel('floor');
    })),
    btn(ui.arm === 'reset' ? 'Tap again to erase everything' : 'Start over', () => {
      if (!armed('reset')) return renderPanel();
      const next = F.newState(); next.lastSeen = Date.now(); adopt(next, false); persist(true); openPanel('floor');
    }, { class: 'danger' }),
    el('p', { class: 'dim' }, 'Foundry Floor ' + VERSION));
  return out;
}
let panelSig = '';
function panelSignature() {
  if (ui.panel === 'research') return ui.rtab + F.RESEARCH.map(t => +(S.rp >= t.cost)).join('') + F.REPEAT.map(u => +(S.rp >= F.repeatCost(S, u))).join('') + Object.keys(S.research).length;
  if (ui.panel === 'staff') return +(S.money >= F.recruitCost(S)) + '';
  if (ui.panel === 'menu') return F.AWAY.map(u => +(S.money >= F.awayCost(S, u))).join('');
  return '';
}
function renderPanel() {
  const p = $('panel');
  p.hidden = !ui.panel;
  if (!ui.panel) return;
  $('ptitle').textContent = TABS.find(t => t[0] === ui.panel)[1];
  $('ptabs').replaceChildren(...(ui.panel === 'research' ? [['tree', 'Tree'], ['upgrades', 'Upgrades'], ['recipes', 'Recipes']].map(([id, n]) => btn(n, () => { ui.rtab = id; renderPanel(); $('pbody').scrollTop = 0; }, { 'aria-pressed': String(ui.rtab === id) })) : []));
  const body = $('pbody'), top = body.scrollTop, code = $('savecode') ? $('savecode').value : '';
  body.replaceChildren(...(ui.panel === 'research' ? researchBody() : ui.panel === 'staff' ? staffBody() : menuBody()).filter(Boolean));
  if ($('savecode')) $('savecode').value = code;
  body.scrollTop = top; panelSig = panelSignature();
}

/* ================= saving and time away ================= */
const cloud = { doc: null, ready: false, busy: false, wrote: 0 };
// Only a session someone is actually using writes to the account, so a forgotten tab can't overwrite newer play.
let touched = 0;
for (const type of ['pointerdown', 'keydown']) document.addEventListener(type, () => { touched = Date.now(); }, true);
const saveWhere = () => cloud.ready ? 'Saved to your Claude account and this device. Copy a code to keep a backup.' : 'Saved in this browser only. Copy a code to back it up or move it to another device.';
const parse = text => { try { return F.revive(JSON.parse(text)); } catch (e) { return null; } };
function readLocal() { try { const t = localStorage.getItem(LOCAL); return t ? parse(t) : null; } catch (e) { return null; } }
function persist(force) {
  if (!S) return;
  const text = JSON.stringify(S);
  try { localStorage.setItem(LOCAL, text); } catch (e) { /* storage may be blocked */ }
  if (cloud.ready && !cloud.busy && Date.now() - touched < 180000 && (force || Date.now() - cloud.wrote > 60000)) {
    cloud.busy = true; cloud.wrote = Date.now();
    cloud.doc.set({ save: text, at: S.lastSeen }).catch(() => { /* retried on the next interval */ }).finally(() => { cloud.busy = false; });
  }
}
async function readCloud() {
  const snap = await cloud.doc.get();
  return snap.exists ? parse(snap.data().save) : null;
}
async function connectCloud() {
  if (!window.claude || !window.claude.use) return null;
  const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
  const uid = db && user ? await user.id() : null;
  if (!uid) return null;
  cloud.doc = db.doc('data/users/' + uid + '/save');
  const remote = await readCloud();
  cloud.ready = true; // only write after a successful read, so a blank session can't clobber a save
  return remote;
}
function adopt(next, withAway) {
  S = next; sim = F.createSim(S); ui.proj = null; toolSig = '';
  Object.assign(ui, { room: 0, sel: null, tool: 'select', moveFrom: null, stroke: null, staffId: null });
  if (withAway) catchUp(); else S.lastSeen = Date.now();
  renderRooms(); renderTools(); renderContext(); renderInspector(); renderTabs(); renderPanel(); scheduleProject(50);
}
const span = sec => sec >= 3600 ? `${Math.floor(sec / 3600)}h ${Math.floor(sec % 3600 / 60)}m` : `${Math.floor(sec / 60)}m`;
function catchUp() {
  const now = Date.now(), gap = S.lastSeen ? (now - S.lastSeen) / 1000 : 0;
  S.lastSeen = now;
  if (gap <= 0.5) return;
  if (gap <= 300) { sim.run(gap); return; }
  const r = F.applyAway(S, gap);
  if (r.money < 1 && r.rp < 1) return;
  const m = $('modal');
  m.replaceChildren(el('div', { class: 'card', role: 'dialog', 'aria-label': 'While you were away' },
    el('h2', {}, 'While you were away'), el('p', { class: 'dim' }, `${span(r.seconds)} gone. Counted ${span(r.used)} at ${pct(r.eff)} rate.`),
    el('p', { class: 'big' }, '+' + money(r.money)), el('p', { style: 'color:var(--rp)' }, `+${fmt(r.rp)} research points`),
    btn('Back to the floor', () => { m.hidden = true; }, { class: 'primary' })));
  m.hidden = false;
}

/* ================= loop and boot ================= */
let last = 0, acc = 0, slow = 0, saveAt = 0, syncing = false;
function frame(now) {
  requestAnimationFrame(frame);
  if (!S || syncing) { last = now; return; }
  const dt = Math.max(0, (now - last) / 1000); last = now;
  if (Date.now() - S.lastSeen > 2000) { catchUp(); acc = 0; }
  else {
    acc = Math.min(acc + dt, 2);
    while (acc >= DT) { sim.step(); acc -= DT; }
    S.lastSeen = Date.now();
  }
  draw(acc / DT, now / 1000);
  if (now - slow > 250) {
    slow = now; hud(); liveInspector();
    if (ui.panel && panelSignature() !== panelSig) renderPanel();
    if (ui.panel === 'research') for (const bar of $('pbody').querySelectorAll('[data-need]')) bar.style.width = pct(Math.min(1, S.rp / +bar.dataset.need));
  }
  if (now - saveAt > 5000) { saveAt = now; persist(false); }
}
let hiddenAt = 0;
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) { hiddenAt = S ? S.lastSeen : 0; ui.stroke = null; ui.erasing = false; persist(true); return; }
  if (!cloud.ready) return;
  syncing = true; // check whether another device played while this one was in the background
  try {
    const remote = await Promise.race([readCloud(), new Promise(res => setTimeout(() => res(null), 3000))]);
    if (remote && remote.lastSeen > hiddenAt + 5000) adopt(remote, true);
  } catch (e) { /* keep playing from this device's copy */ }
  syncing = false;
});
window.addEventListener('pagehide', () => persist(true));
$('loads').addEventListener('click', () => { ui.loads = !ui.loads; $('loads').setAttribute('aria-pressed', String(ui.loads)); });
new ResizeObserver(() => resize()).observe($('stage'));

async function start(hot) {
  resize();
  const local = (hot && hot.v && F.revive(hot)) || readLocal();
  let settled = false;
  const pending = connectCloud().catch(() => null).finally(() => { settled = true; });
  const remote = await Promise.race([pending, new Promise(res => setTimeout(() => res(null), 2500))]);
  const booted = local ? local.lastSeen : 0; // read before catching up moves it to now
  adopt(remote && (!local || remote.lastSeen > local.lastSeen) ? remote : local || F.newState(), true);
  persist(false);
  requestAnimationFrame(t => { last = t; requestAnimationFrame(frame); });
  // A slow account read still wins if it is newer than the copy this session started from.
  if (!settled) pending.then(late => { if (late && late.lastSeen > booted + 5000) adopt(late, true); });
  if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => S);
}
window.FoundryDebug = { get state() { return S; }, ui, project: () => F.project(S) };
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(start);
else start((window.claude && window.claude.hot && window.claude.hot.data) || {});
})();
