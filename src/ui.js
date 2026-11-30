/* Foundry Floor interface: canvas drawing, touch input, panels and saving. */
(function () {
'use strict';
const F = window.FF, A = window.FFArt, { DT, ITEMS, MACHINES, ROOMS, RARITY, TIERS, opp } = F;
const VERSION = '@@VERSION@@';
const $ = id => document.getElementById(id);
const LOCAL = 'foundry-floor-save';
const DIRS = ['Up', 'Right', 'Down', 'Left'];
let S = null, sim = null;
const ui = {
  room: 0, tool: 'select', dir: -1, sel: null, loads: false, moveFrom: null, staffId: null, liftTo: null, lift: null,
  menu: null, panel: null, rtab: 'tree', proj: null, stroke: null, erasing: false, arm: null,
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
const range = r => `${r[0]}–${r[1]}%`;
function el(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const k in props || {}) {
    const v = props[k];
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(2)) if (kid !== null && kid !== undefined && kid !== false && kid !== 0) e.append(kid.nodeType ? kid : String(kid));
  return e;
}
const btn = (label, onclick, props) => el('button', Object.assign({ type: 'button', onclick }, props), label);
let toastTimer;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}
const buzz = () => { try { navigator.vibrate && navigator.vibrate(8); } catch (e) { /* optional */ } };

/* ================= wiring on the floor ================= */
const T = A.T;
/* Does tile i send goods toward direction d? A bridge passes on whatever enters from the opposite side. */
function feeds(r, i, d) {
  const c = i >= 0 && S.rooms[r][i];
  if (!c) return false;
  if (c.t === 'bridge') return feeds(r, F.nb(r, i, opp(d)), d);
  return (c.t === 'split' ? F.splitLinks(S.rooms[r], r, i).outs : F.outDirs(c)).includes(d);
}
const fedSides = (r, i) => [0, 1, 2, 3].filter(k => feeds(r, F.nb(r, i, k), opp(k)));
// Which end of a bridge lane the goods come in from, so its chevrons point the right way.
const laneFrom = (r, i, a, b) => !feeds(r, F.nb(r, i, a), opp(a)) && feeds(r, F.nb(r, i, b), opp(b)) ? b : a;

/* ================= camera ================= */
const stageEl = $('stage'), cv = $('floor'), g = cv.getContext('2d');
const scene = document.createElement('canvas'), sg = scene.getContext('2d'); // the room at art size
const PAD = 12, MAX_TILE = 72; // css pixels: margin round a whole room, and the closest zoom
const MAX_SCALE = 4; // most canvas pixels per art pixel; beyond this the browser scales it up
let stage = { w: 300, h: 300, dpr: 1 }, views = [];
function resize() {
  const r = stageEl.getBoundingClientRect();
  if (r.width && r.height) stage = { w: r.width, h: r.height, dpr: Math.min(3, window.devicePixelRatio || 1) };
}
/* Where the room sits on screen. Zoom 1 shows all of it. */
function camera() {
  const r = ui.room, W = ROOMS[r].w * T, H = ROOMS[r].h * T;
  const fit = Math.max(.1, Math.min((stage.w - PAD * 2) / W, (stage.h - PAD * 2) / H)); // css pixels per art pixel
  const v = views[r] || (views[r] = { z: 1, x: W / 2, y: H / 2 });
  v.z = Math.max(1, Math.min(Math.max(1, MAX_TILE / T / fit), v.z));
  const k = fit * v.z;
  // Centred along any axis where the room fits; otherwise it can be dragged as far as its edges.
  const hold = (at, view, size) => { const half = (view / 2 - PAD) / k; return size <= half * 2 + .5 ? size / 2 : Math.max(half, Math.min(size - half, at)); };
  v.x = hold(v.x, stage.w, W); v.y = hold(v.y, stage.h, H);
  return { v, fit, k, ox: stage.w / 2 - v.x * k, oy: stage.h / 2 - v.y * k, W, H };
}
// Where an event or a pinch is, measured from the corner of the stage.
const onStage = (x, y) => { const b = stageEl.getBoundingClientRect(); return [x - b.left, y - b.top]; };
function artAt(e) {
  const c = camera(), [x, y] = onStage(e.clientX, e.clientY);
  return [(x - c.ox) / c.k, (y - c.oy) / c.k];
}
function cellAt(e, strict) {
  const def = ROOMS[ui.room], at = artAt(e), fx = at[0] / T, fy = at[1] / T, x = Math.floor(fx), y = Math.floor(fy);
  if (x < 0 || y < 0 || x >= def.w || y >= def.h) return -1;
  // While dragging, ignore the corners so diagonal jitter doesn't add bends.
  if (strict && Math.hypot(fx - x - .5, fy - y - .5) > .48) return -1;
  return y * def.w + x;
}
let placed = '';
function present() {
  // The canvas holds the room at a whole multiple of the art, and the browser fits it to the camera.
  const c = camera(), d = stage.dpr, K = c.k * d, n = Math.max(1, Math.min(MAX_SCALE, Math.ceil(K - .05)));
  if (cv.width !== c.W * n || cv.height !== c.H * n) { cv.width = c.W * n; cv.height = c.H * n; }
  const box = [Math.round(c.ox * d) / d, Math.round(c.oy * d) / d, c.W * c.k, c.H * c.k, K > n + .01 ? 'pixelated' : 'auto'];
  if (String(box) !== placed) {
    placed = String(box);
    Object.assign(cv.style, { left: box[0] + 'px', top: box[1] + 'px', width: box[2] + 'px', height: box[3] + 'px', imageRendering: box[4] });
  }
  g.imageSmoothingEnabled = false;
  g.drawImage(scene, 0, 0, cv.width, cv.height);
}

/* ================= drawing ================= */
// The half of a belt picture nearest side k.
function stub(k, art) {
  const h = T / 2, [x, y, w, tall] = [[0, 0, T, h], [h, 0, h, T], [0, h, T, h], [0, 0, h, T]][k];
  sg.drawImage(art, x, y, w, tall, x, y, w, tall);
}
let coins = [];
function sold(r, i) {
  const now = performance.now() / 1000;
  if (r !== ui.room || coins.some(c => c.i === i && now - c.born < .5)) return;
  coins.push({ r, i, born: now });
  if (coins.length > 20) coins.shift();
}
const rejecting = c => F.isMachine(c.t) && c.rej !== undefined && S.tick - c.rej >= 0 && S.tick - c.rej < 6;
function draw(alpha, time) {
  const r = ui.room, def = ROOMS[r], cells = S.rooms[r], step = F.beltSpeed(S) * DT;
  const frame = Math.floor(time * F.beltSpeed(S) * T) % 8;
  const px = i => (i % def.w) * T, py = i => ((i / def.w) | 0) * T;
  const at = (i, fn) => { sg.save(); sg.translate(px(i), py(i)); fn(); sg.restore(); };
  if (scene.width !== def.w * T || scene.height !== def.h * T) { scene.width = def.w * T; scene.height = def.h * T; }
  sg.drawImage(A.floor(r), 0, 0);
  cells.forEach((c, i) => {
    if (!c || c.t === 'wall') return;
    at(i, () => {
      if (c.t === 'belt') {
        let ins = fedSides(r, i).filter(k => k !== c.d);
        if (!ins.length) ins = [c.q.length && c.q[0].f !== c.d ? c.q[0].f : opp(c.d)];
        sg.drawImage(A.track(ins, [c.d], frame, c.clogged), 0, 0);
      } else if (c.t === 'bridge') A.bridge(sg, laneFrom(r, i, 0, 2), laneFrom(r, i, 3, 1), frame);
      else {
        const links = c.t === 'split' ? F.splitLinks(cells, r, i) : null;
        if (c.t === 'sorter') sg.drawImage(A.track([opp(c.d)], F.outDirs(c), frame, c.clogged), 0, 0);
        if (links) { // a stub of belt toward each connected side, running the way the goods go
          for (const k of links.ins) stub(k, A.track([k], [opp(k)], frame, c.clogged));
          for (const k of links.outs) stub(k, A.track([opp(k)], [k], frame, c.clogged));
        }
        A.tile(sg, c, {
          ports: false, time: time + i * .13, working: c.t === 'buyer' ? c.out.length < 2 : F.isMachine(c.t) && c.p !== null,
          staff: c.t === 'staff' && S.staff.find(a => a.id === c.sid),
        });
      }
    });
  });
  // Goods ride above the fixtures; a queue is drawn from its tail so the front sits on top.
  cells.forEach((c, i) => {
    if (!c) return;
    const queue = (q, outOf, hold) => {
      let cap = 1;
      const drawn = q.map(it => { // glide between ticks without overtaking the one ahead
        const p = Math.max(0, Math.min(it.p + alpha * step, cap)); cap = p - F.GAP; return p;
      });
      const packed = q.length && q[0].p >= 1;
      for (let k = q.length - 1; k >= 0; k--) {
        const xy = A.pathPoint(q[k].f, outOf(q[k]), Math.min(drawn[k], hold && k ? hold : 1));
        // Stopped goods sit slightly crooked, so a jam reads as a pile rather than a neat row.
        const dx = packed ? (i * 2 + k) % 3 - 1 : 0, dy = packed ? (i + k * 2) % 3 - 1 : 0;
        A.item(sg, q[k].i, px(i) + xy[0] + dx, py(i) + xy[1] + dy, q[k].pu);
      }
    };
    if (c.t === 'belt' || c.t === 'exit') queue(c.q, () => c.d);
    else if (c.t === 'split') {
      const outs = F.splitLinks(cells, r, i).outs, next = [0, 1, 2, 3].map(a => (c.rr + a) & 3).find(d => outs.includes(d));
      queue(c.q, () => next === undefined ? null : next, .5);
    }
    else if (c.t === 'sorter') queue(c.q, it => it.pu >= c.min ? c.d : F.sideDir(c), .5);
    else if (c.t === 'lift') queue(c.q, () => null);
    else if (c.t === 'bridge') c.lanes.forEach(q => queue(q, it => opp(it.f)));
  });
  const mods = sim.mods[r];
  cells.forEach((c, i) => {
    if (!c || F.isFixed(c)) return;
    const maker = F.isMaker(c.t), why = maker && c.clogged ? c.why : null;
    at(i, () => {
      A.ports(sg, c, { time, stuck: why, fed: c.t === 'seller' || c.t === 'lab' || c.t === 'lift' ? fedSides(r, i) : null, ...(c.t === 'split' ? F.splitLinks(cells, r, i) : null) });
      if (mods[i]) A.boost(sg);
      if (why) A.warn(sg, time);
      if (rejecting(c)) A.reject(sg, MACHINES[c.t].min, time);
      if (ui.loads && maker) A.loadBadge(sg, F.load(c), F.load(c) >= .85 ? '#8dff96' : why ? '#ff8066' : '#ffd23f');
    });
  });
  const sel = ui.sel && ui.sel.r === r ? ui.sel.i : null;
  if (sel !== null && cells[sel] && cells[sel].t === 'staff') {
    const a = S.staff.find(x => x.id === cells[sel].sid);
    if (a) for (const j of F.reachCells(r, sel, RARITY[a.rar].reach)) if (!F.isFixed(cells[j])) at(j, () => {
      sg.fillStyle = 'rgba(120,255,140,.28)'; sg.fillRect(1, 1, T - 2, T - 2);
      sg.fillStyle = '#d9ffd9'; for (const [x, y] of [[2, 2], [T - 4, 2], [2, T - 4], [T - 4, T - 4]]) sg.fillRect(x, y, 2, 2);
    });
  }
  if (sel !== null) at(sel, () => A.brackets(sg, '#ffffff'));
  for (const mark of [ui.moveFrom, ui.lift]) if (mark && mark.r === r) at(mark.i, () => A.brackets(sg, '#ffd23f'));
  coins = coins.filter(c => c.r === r && time - c.born < .7);
  for (const c of coins) {
    const age = Math.max(0, time - c.born);
    sg.globalAlpha = Math.max(0, Math.min(1, 1.4 - age * 2));
    A.coin(sg, px(c.i) + 9, Math.round(py(c.i) + 5 - age * 16));
    sg.globalAlpha = 1;
  }
  present();
}

/* ================= edits ================= */
let projTimer = null, projJob = null;
function scheduleProject(delay) {
  clearTimeout(projTimer); projJob = null;
  projTimer = setTimeout(() => {
    if (ui.stroke || ui.erasing) return scheduleProject(400);
    projJob = F.projector(S);
  }, delay === undefined ? 600 : delay);
}
function workProject() { // a few milliseconds of measuring per frame, so big factories stay smooth
  if (!projJob) return;
  const start = performance.now();
  let res = null;
  do res = projJob(5); while (!res && performance.now() - start < 4);
  if (!res) return;
  projJob = null;
  const prev = ui.proj; ui.proj = res;
  const d = prev ? res.money - prev.money : 0, e = $('delta');
  if (prev && Math.abs(d) > Math.max(0.05, prev.money * 0.005)) {
    e.textContent = (d > 0 ? '▲ ' : '▼ ') + per(Math.abs(d)); e.className = d > 0 ? 'up' : 'down';
    clearTimeout(e.timer); e.timer = setTimeout(() => { e.textContent = ''; }, 6000);
  }
  hud();
}
function changed() {
  sim.refresh(); scheduleProject();
  renderRooms(); renderTools(); renderSheet(); renderContext(); renderInspector(); hud();
}
function result(res) { if (!res.ok) toast(res.err); return res.ok; }

const takes = (c, side) => (F.isMachine(c.t) || c.t === 'split' || c.t === 'sorter') && F.takesFrom(c, side);
const anySide = t => t === 'seller' || t === 'lab' || t === 'lift';
/* Guess the facing that connects best to what is already next to the tile. */
function autoDir(r, i, t) {
  const cells = S.rooms[r], ins = fedSides(r, i);
  // A splitter that has a supply will feed whatever is built beside it. A purchaser only ever supplies.
  if (t !== 'split' && t !== 'buyer') for (let k = 0; k < 4; k++) {
    const j = F.nb(r, i, k);
    if (!ins.includes(k) && j >= 0 && cells[j] && cells[j].t === 'split' && F.splitLinks(cells, r, j).ins.length) ins.push(k);
  }
  let best = 1, top = -1e9;
  for (const d of [1, 2, 3, 0]) {
    let score = 0;
    for (const k of ins) {
      if (F.isMachine(t) || t === 'split' || t === 'sorter') score += F.takesFrom({ t, d }, k) ? 4 : -1;
      else if (t === 'belt') score += k === d ? -5 : (k === opp(d) ? 1.5 : 1);
    }
    if (ins.includes(d)) score -= 3;
    const j = F.nb(r, i, d), n = j >= 0 ? cells[j] : null;
    if (j < 0 || F.isFixed(n)) score -= 3;
    else if (!n) score += .5;
    else if (anySide(n.t)) score += 3;
    else if (n.t === 'belt' && !feeds(r, j, opp(d))) score += 2.5;
    else if (takes(n, opp(d))) score += 3;
    else if (n.t === 'bridge') score += 1;
    else score -= 1;
    if (score > top) { top = score; best = d; }
  }
  return best;
}
/* Put a byproduct or reject port on whichever side has somewhere better to send it. */
function autoSide(r, i, d) {
  const cells = S.rooms[r];
  const score = side => {
    const k = (d + side) & 3, j = F.nb(r, i, k), n = j >= 0 ? cells[j] : null;
    if (j < 0 || F.isFixed(n)) return -3;
    if (!n) return 1;
    if (feeds(r, j, opp(k))) return -2;
    return anySide(n.t) || n.t === 'belt' || n.t === 'bridge' || takes(n, opp(k)) ? 3 : -1;
  };
  return score(3) > score(1) ? 3 : 1;
}
function buildSpec(r, i, t) {
  const d = ui.dir < 0 ? autoDir(r, i, t) : ui.dir;
  return { t, d, side: F.hasSide(t) ? autoSide(r, i, d) : undefined, ore: S.pick.buyer, min: S.pick.sorter };
}

/* ---- belt drawing by dragging ---- */
const dirTo = (r, a, b) => [0, 1, 2, 3].find(d => F.nb(r, a, d) === b);
function strokeStart(i) {
  const r = ui.room, c = S.rooms[r][i];
  if (F.isFixed(c)) return;
  const st = { r, path: [{ i, existed: !!c }], hist: [], done: false, fresh: false, began: performance.now() };
  if (!c) {
    if (!result(F.place(S, r, i, { t: 'belt', d: ui.dir < 0 ? autoDir(r, i, 'belt') : ui.dir }))) return;
    st.fresh = true; sim.refresh();
  }
  ui.stroke = st;
}
function undoStep(st) {
  const h = st.hist.pop();
  for (const [j, cell] of h.cells) S.rooms[st.r][j] = cell;
  S.money += h.spent; st.path.pop(); st.done = false; sim.refresh();
}
function strokeStep(n) {
  const st = ui.stroke, r = st.r, cells = S.rooms[r], last = st.path[st.path.length - 1], a = last.i;
  if (n === a) return;
  if (st.path.length > 1 && n === st.path[st.path.length - 2].i) return undoStep(st); // dragging back undoes
  const dir = dirTo(r, a, n);
  if (st.done || dir === undefined || F.isFixed(cells[n])) return;
  const copy = j => cells[j] ? JSON.parse(JSON.stringify(cells[j])) : null;
  const h = { cells: [[a, copy(a)], [n, copy(n)]], spent: 0 }, before = S.money;
  const src = cells[a];
  const fail = msg => { for (const [j, cell] of h.cells) cells[j] = cell; S.money = before; st.done = true; toast(msg); };
  if (src && src.t === 'belt') {
    const prev = st.path.length > 1 ? dirTo(r, st.path[st.path.length - 2].i, a) : -1;
    if (last.existed && prev === dir && (src.d & 1) !== (dir & 1)) { // straight over another line
      if (!F.unlocked(S, 'bridge')) return fail('Belts can’t cross');
      const goods = src.q.filter(x => x.f === src.q[0].f);
      F.remove(S, r, a);
      const res = F.place(S, r, a, { t: 'bridge', d: 0 });
      if (!res.ok) return fail(res.err);
      if (goods.length) cells[a].lanes[goods[0].f & 1] = goods;
    } else src.d = dir;
  } else if (src && src.t === 'exit') src.d = dir;
  else if (src && st.path.length === 1 && (F.isMaker(src.t) || src.t === 'sorter')) {
    // Once the main output leads somewhere, dragging out of another side aims the second one.
    const turn = (dir - src.d + 4) & 3, front = F.nb(r, a, src.d), served = front >= 0 && cells[front] && !F.isFixed(cells[front]);
    if (served && F.hasSide(src.t) && (turn & 1)) src.side = turn;
    else if (!(served && F.byDir(src) === dir)) src.d = dir;
  }
  const dst = cells[n];
  if (!dst) {
    const res = F.place(S, r, n, { t: 'belt', d: dir });
    if (!res.ok) return fail(res.err);
  } else if (dst.t !== 'belt' && dst.t !== 'bridge') st.done = true;
  h.spent = before - S.money;
  st.hist.push(h); st.path.push({ i: n, existed: !!h.cells[1][1] }); sim.refresh(); buzz();
}
function strokeTo(n) { // fill gaps from fast swipes one orthogonal step at a time
  for (let guard = 0; guard < 30 && ui.stroke; guard++) {
    const w = ROOMS[ui.stroke.r].w, a = ui.stroke.path[ui.stroke.path.length - 1].i;
    if (a === n) break;
    const dx = (n % w) - (a % w), dy = ((n / w) | 0) - ((a / w) | 0);
    const next = Math.abs(dx) >= Math.abs(dy) ? a + Math.sign(dx) : a + Math.sign(dy) * w;
    const len = ui.stroke.path.length;
    strokeStep(next);
    if (ui.stroke.path.length === len) break;
  }
}
function strokeCancel() { // a second finger arrived: this was the start of a pinch, not a belt
  const st = ui.stroke; ui.stroke = null;
  if (!st) return;
  while (st.hist.length) undoStep(st);
  if (st.fresh) F.remove(S, st.r, st.path[0].i);
  changed();
}
function strokeEnd() {
  const st = ui.stroke; ui.stroke = null;
  if (!st) return;
  const r = st.r, cells = S.rooms[r], last = st.path[st.path.length - 1], c = cells[last.i];
  if (st.path.length === 1 && !st.fresh) {
    if (c && (c.t === 'belt' || c.t === 'exit')) c.d = (c.d + 1) & 3;
    else if (c) { select(r, last.i); return; }
  } else if (st.path.length > 1 && !last.existed && c && c.t === 'belt') {
    // A new line that stops beside a single destination turns into it.
    const j = F.nb(r, last.i, c.d);
    if (j < 0 || !cells[j] || F.isFixed(cells[j])) {
      const from = st.path[st.path.length - 2].i;
      const sinks = [0, 1, 2, 3].filter(d => {
        const k = F.nb(r, last.i, d), t = k >= 0 && k !== from && cells[k];
        return t && (anySide(t.t) || takes(t, opp(d)));
      });
      if (sinks.length === 1) c.d = sinks[0];
    }
  }
  changed();
}
function eraseAt(i) {
  const c = S.rooms[ui.room][i];
  if (!c || F.isFixed(c)) return;
  F.remove(S, ui.room, i); buzz();
  ui.sel = null;
  changed();
}
function select(r, i) {
  const c = S.rooms[r][i];
  ui.sel = c && !F.isFixed(c) ? { r, i } : null;
  renderInspector();
}
function tap(i) {
  const r = ui.room, c = S.rooms[r][i];
  if (ui.lift) { // the second tap of a lift: where it comes out
    if (c) return toast('That tile is taken');
    const from = ui.lift, res = F.place(S, from.r, from.i, { t: 'lift', d: 1, to: r, at: i });
    if (!result(res)) return;
    S.rooms[r][i].d = autoDir(r, i, 'belt'); ui.lift = null; buzz(); return changed();
  }
  if (ui.tool === 'select') return select(r, i);
  if (ui.tool === 'move') {
    if (!ui.moveFrom) { if (c && !F.isFixed(c)) ui.moveFrom = { r, i }; renderContext(); return; }
    const m = ui.moveFrom;
    if (m.r === r && m.i === i) ui.moveFrom = null;
    else if (result(F.move(S, m.r, m.i, r, i))) ui.moveFrom = null;
    return changed();
  }
  if (F.isFixed(c)) return;
  if (ui.tool === 'staff') {
    if (c) return toast('That tile is taken');
    if (result(F.place(S, r, i, { t: 'staff', sid: ui.staffId }))) { setTool('select'); ui.sel = { r, i }; changed(); }
    return;
  }
  if (c) return select(r, i);
  if (ui.tool === 'lift') {
    if (S.money < F.BUILD.lift.cost) return toast('Need ' + money(F.BUILD.lift.cost));
    ui.lift = { r, i, to: ui.liftTo }; ui.room = ui.liftTo; buzz();
    renderRooms(); renderContext(); return;
  }
  if (result(F.place(S, r, i, buildSpec(r, i, ui.tool)))) { buzz(); changed(); }
}

/* ---- touch: one finger builds or drags the view, two fingers pinch ---- */
const pointers = new Map();
let gesture = null;
const DRAG = 9;
const pinchPoints = () => {
  const [a, b] = [...pointers.values()], [x, y] = onStage((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
  return { d: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)), x, y };
};
/* Zoom to `z` keeping the art point (ax, ay) under screen point (x, y). */
function zoomTo(z, x, y, ax, ay) {
  const c = camera();
  c.v.z = z; const k = c.fit * camera().v.z;
  c.v.x = ax - (x - stage.w / 2) / k; c.v.y = ay - (y - stage.h / 2) / k;
  camera();
}
function startPinch() {
  if (ui.stroke) { if (performance.now() - ui.stroke.began < 400) strokeCancel(); else strokeEnd(); }
  ui.erasing = false;
  const p = pinchPoints(), c = camera();
  gesture = { mode: 'pinch', d: p.d, z: c.v.z, ax: (p.x - c.ox) / c.k, ay: (p.y - c.oy) / c.k };
}
// The whole stage listens, so a pinch can start on the wall around a room.
stageEl.addEventListener('pointerdown', e => {
  if (!S) return;
  e.preventDefault();
  try { stageEl.setPointerCapture(e.pointerId); } catch (err) { /* synthetic events */ }
  if (e.isPrimary) pointers.clear(); // a fresh touch: forget anything that never reported lifting
  pointers.set(e.pointerId, e);
  if (ui.menu) { ui.menu = null; renderSheet(); renderTools(); }
  if (pointers.size === 1) gesture = { mode: 'pending', id: e.pointerId, x: e.clientX, y: e.clientY, cell: cellAt(e) };
  else if (pointers.size === 2) startPinch();
});
stageEl.addEventListener('pointermove', e => {
  if (!pointers.has(e.pointerId) || !gesture) return;
  pointers.set(e.pointerId, e);
  if (gesture.mode === 'pinch') {
    if (pointers.size >= 2) { const p = pinchPoints(); zoomTo(gesture.z * p.d / gesture.d, p.x, p.y, gesture.ax, gesture.ay); }
    return;
  }
  if (e.pointerId !== gesture.id) return;
  if (gesture.mode === 'pending') {
    if (Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) < DRAG) return;
    const building = !ui.lift && (ui.tool === 'belt' || ui.tool === 'erase');
    gesture.mode = building && gesture.cell >= 0 ? 'draw' : 'pan';
    if (gesture.mode === 'draw') {
      if (ui.tool === 'belt') { ui.sel = null; renderInspector(); strokeStart(gesture.cell); }
      else { ui.erasing = true; eraseAt(gesture.cell); }
    }
  }
  if (gesture.mode === 'pan') {
    const c = camera();
    c.v.x -= (e.clientX - gesture.x) / c.k; c.v.y -= (e.clientY - gesture.y) / c.k;
    gesture.x = e.clientX; gesture.y = e.clientY;
    camera();
  } else if (gesture.mode === 'draw') {
    const n = cellAt(e, true);
    if (n < 0) return;
    if (ui.erasing) eraseAt(n);
    else if (ui.stroke && ui.stroke.r === ui.room) strokeTo(n);
  }
});
const release = e => {
  if (!pointers.delete(e.pointerId) || !gesture) return;
  if (gesture.mode === 'pinch') { if (!pointers.size) gesture = null; return; }
  if (e.pointerId !== gesture.id) return;
  const done = gesture; gesture = null;
  if (done.mode === 'draw') { strokeEnd(); ui.erasing = false; return; }
  if (done.mode !== 'pending' || e.type !== 'pointerup' || done.cell < 0 || cellAt(e) !== done.cell) return;
  if (!ui.lift && ui.tool === 'belt') { ui.sel = null; renderInspector(); strokeStart(done.cell); strokeEnd(); }
  else if (!ui.lift && ui.tool === 'erase') eraseAt(done.cell);
  else tap(done.cell);
};
stageEl.addEventListener('pointerup', release);
stageEl.addEventListener('pointercancel', release);
stageEl.addEventListener('contextmenu', e => e.preventDefault());
stageEl.addEventListener('wheel', e => {
  e.preventDefault();
  const [x, y] = onStage(e.clientX, e.clientY), c = camera();
  zoomTo(c.v.z * Math.exp(-e.deltaY * .0015), x, y, (x - c.ox) / c.k, (y - c.oy) / c.k);
}, { passive: false });
// No browser gestures on the floor: a quick drag must not swallow the next toolbar tap.
for (const type of ['touchstart', 'touchend']) stageEl.addEventListener(type, e => e.preventDefault(), { passive: false });

/* ================= HUD and rooms ================= */
function hud() {
  if (!S) return;
  $('money').textContent = money(S.money);
  $('rp').textContent = fmt(S.rp) + ' RP';
  $('rate').textContent = ui.proj ? '$' + per(ui.proj.money) + ' /s' : '…';
  $('rprate').textContent = ui.proj ? per(ui.proj.rp) + ' /s' : '';
  const cells = S.rooms[ui.room], eff = F.efficiency(cells), jams = cells.filter(c => c && F.isMaker(c.t) && c.clogged).length;
  $('eff').textContent = eff === null ? '' : pct(eff);
  $('loads').classList.toggle('jam', jams > 0);
  $('loads').setAttribute('aria-label', `Show loads. Room efficiency ${eff === null ? 'unknown' : pct(eff)}, ${jams} blocked`);
  for (const b of document.querySelectorAll('[data-cost]')) b.classList.toggle('poor', S.money < +b.dataset.cost);
  const next = ROOMS[S.rooms.length], buy = $('rooms').querySelector('.buy');
  if (next && buy) buy.classList.toggle('can', S.money >= next.cost);
  const ready = F.RESEARCH.some(t => !S.research[t.id] && t.req.every(q => S.research[q]) && S.rp >= t.cost);
  const tab = $('tabs').querySelector('[data-tab="research"]');
  if (tab) tab.classList.toggle('ping', ready);
}
function armed(key) { // two-tap confirmation for anything that can't be undone
  if (ui.arm === key) { ui.arm = null; return true; }
  ui.arm = key; setTimeout(() => { if (ui.arm === key) { ui.arm = null; renderRooms(); renderPanel(); } }, 3000);
  return false;
}
function goRoom(k) {
  ui.room = k; ui.sel = null; ui.stroke = null; ui.lift = null;
  renderRooms(); renderContext(); renderInspector(); hud();
}
function renderRooms() {
  const kids = S.rooms.map((_, k) => btn(ROOMS[k].n, () => goRoom(k), { 'aria-pressed': String(k === ui.room) }));
  const next = ROOMS[S.rooms.length];
  if (next) kids.push(btn(ui.arm === 'room' ? 'Tap again to buy' : `+ ${next.n} ${money(next.cost)}`, () => {
    if (S.money < next.cost) return toast(`${next.n} costs ${money(next.cost)}`);
    if (!armed('room')) return renderRooms();
    if (result(F.buyRoom(S))) { goRoom(S.rooms.length - 1); changed(); }
  }, { class: 'buy' }));
  $('rooms').replaceChildren(...kids);
}

/* ================= icons ================= */
// A small canvas holding `art` x `art` art pixels, shown at `size` CSS pixels.
function icon(size, paint, art = T) {
  const k = Math.max(1, Math.ceil(size * Math.min(3, window.devicePixelRatio || 1) / art));
  const c = el('canvas', { width: art * k, height: art * k, 'aria-hidden': 'true' });
  c.style.width = c.style.height = size + 'px';
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.scale(k, k); paint(x);
  return c;
}
const itemIcon = (id, size, pu) => icon(size || 24, x => A.item(x, id, 6, 6, pu), 12);
const gemIcon = (min, size) => icon(size || 14, x => A.gem(x, 0, 0, F.tierOf(min)), 7);
/* The picture of something you can build. */
function buildIcon(t, size, ore) {
  if (A.ICONS[t]) return icon(size, x => { x.translate(2, 2); A.glyph(x, t); }, 16);
  return icon(size, x => {
    if (t === 'belt') x.drawImage(A.track([3], [1], 0), 0, 0);
    else if (t === 'bridge') A.bridge(x, 0, 3, 0);
    else if (t === 'lift') A.tile(x, { t: 'lift', to: 1, d: 0 });
    else {
      const c = F.newCell(t, 1, t === 'buyer' ? { ore: ore || S.pick.buyer } : t === 'sorter' ? { min: S.pick.sorter } : {});
      if (t === 'split') x.drawImage(A.track([3], [0, 1, 2], 0), 0, 0);
      if (t === 'sorter') x.drawImage(A.track([3], F.outDirs(c), 0), 0, 0);
      A.tile(x, c);
    }
  });
}
const minTag = min => el('span', { class: 'min' }, gemIcon(min), min + '%+');
/* Inputs, an arrow, the product, then any byproduct and purity requirement. */
function recipe(t, size) {
  const m = MACHINES[t], name = k => ITEMS[k].n;
  const label = `${m.in.map(name).join(' and ')} makes ${name(m.out)}${m.by ? ' and ' + name(m.by) : ''}${m.min ? `, inputs ${m.min}% or purer` : ''}`;
  return el('span', { class: 'recipe', role: 'img', 'aria-label': label },
    m.in.map(k => itemIcon(k, size)), el('i', {}, '→'), itemIcon(m.out, size),
    m.by && [el('i', { class: 'by' }, '+'), itemIcon(m.by, size)], m.min ? minTag(m.min) : null);
}
/* The five purity tiers with a contract's range marked on them. */
function purityBar(r) {
  const segs = TIERS.map((t, k) => el('i', { style: `left:${t.min}%;width:${(TIERS[k + 1] ? TIERS[k + 1].min : 100) - t.min}%;background:${t.c}` }));
  return el('span', { class: 'purity', role: 'img', 'aria-label': 'Purity ' + range(r) }, segs, el('b', { style: `left:${r[0]}%;width:${Math.max(2, r[1] - r[0])}%` }));
}

/* ================= toolbar and build menus ================= */
const PINNED = [['select', 'Inspect'], ['move', 'Move'], ['erase', 'Delete'], ['belt', 'Belt']];
const MENUS = [
  { id: 'ores', n: 'Ores', show: 'buyer', list: () => ['buyer'] },
  { id: 'make', n: 'Make', show: 'smelter', list: () => Object.keys(MACHINES) },
  { id: 'route', n: 'Route', show: 'split', list: () => ['split', 'sorter', 'bridge', 'lift'] },
  { id: 'sell', n: 'Sell', show: 'seller', list: () => ['seller', 'lab'] },
];
const menuOf = t => (MENUS.find(m => m.list().includes(t)) || {}).id;
function setTool(t) {
  ui.tool = t; ui.moveFrom = null; ui.sel = null; ui.lift = null; ui.dir = -1; ui.menu = null;
  if (t !== 'staff') ui.staffId = null;
  renderTools(); renderSheet(); renderContext(); renderInspector(); hud();
}
let toolSig = '';
function renderTools() {
  const menus = MENUS.filter(m => m.list().some(t => F.unlocked(S, t)));
  const sig = [ui.tool, ui.menu, S.pick.buyer, S.pick.sorter, menus.map(m => m.id)].join();
  if (sig === toolSig) return;
  toolSig = sig;
  const tool = (iconEl, name, onclick, pressed, id) => btn([iconEl, el('span', {}, name)], onclick, { class: 'tool', 'aria-pressed': String(pressed), 'data-tool': id });
  $('tools').replaceChildren(
    ...PINNED.map(([id, name]) => tool(buildIcon(id, 28), name, () => setTool(id), ui.tool === id && !ui.menu, id)),
    el('span', { class: 'sep' }),
    ...menus.map(m => {
      const mine = menuOf(ui.tool) === m.id;
      return tool(buildIcon(mine ? ui.tool : m.show, 28), m.n, () => { ui.menu = ui.menu === m.id ? null : m.id; ui.sel = null; renderInspector(); renderTools(); renderSheet(); hud(); }, ui.menu ? ui.menu === m.id : mine, m.id);
    }));
}
function pickCard(t, name, cost, pressed, onclick, ore, extra) {
  return btn([buildIcon(t, 40, ore), el('span', { class: 'name' }, name), el('small', {}, money(cost)), extra], onclick, { class: 'pick', 'aria-pressed': String(pressed), 'data-cost': cost, 'data-pick': ore || t });
}
function renderSheet() {
  const box = $('sheet'), menu = MENUS.find(m => m.id === ui.menu);
  box.hidden = !menu;
  if (!menu) return;
  const grid = cards => el('div', { class: 'grid' }, cards);
  const card = t => pickCard(t, F.BUILD[t].n, F.BUILD[t].cost, ui.tool === t, () => setTool(t), null, F.isMachine(t) ? recipe(t, 18) : null);
  const kids = [];
  if (menu.id === 'ores') kids.push(grid(F.oreList(S).map(o => pickCard('buyer', ITEMS[o].n, F.price(S, 'buyer', o), ui.tool === 'buyer' && S.pick.buyer === o, () => { S.pick.buyer = o; setTool('buyer'); }, o))));
  else if (menu.id === 'make') {
    for (const [group, title] of F.GROUPS) {
      const list = Object.keys(MACHINES).filter(t => MACHINES[t].group === group && F.unlocked(S, t));
      if (list.length) kids.push(el('h3', {}, title), grid(list.map(card)));
    }
  } else kids.push(grid(menu.list().filter(t => F.unlocked(S, t)).map(card)));
  const top = box.scrollTop;
  box.replaceChildren(...kids); box.scrollTop = top;
}
function renderContext() {
  const t = ui.tool, kids = [];
  const chip = (content, onclick, props) => btn(content, onclick, Object.assign({ class: 'chip' }, props));
  const info = (...content) => el('div', { class: 'info' }, content);
  const facing = () => chip('↻ ' + (ui.dir < 0 ? 'Auto' : DIRS[ui.dir]), () => { ui.dir = ui.dir === 3 ? -1 : ui.dir + 1; renderContext(); }, { 'aria-label': 'Facing ' + (ui.dir < 0 ? 'automatic' : DIRS[ui.dir]) });
  if (ui.lift) kids.push(chip([buildIcon('lift', 24), `Exit in ${ROOMS[ui.lift.to].n}  ✕`], () => { const back = ui.lift.r; ui.lift = null; goRoom(back); }));
  else if (t === 'move' && ui.moveFrom) {
    const c = S.rooms[ui.moveFrom.r][ui.moveFrom.i];
    const name = !c ? '' : c.t === 'staff' ? (S.staff.find(a => a.id === c.sid) || {}).name : c.t === 'exit' ? 'Lift exit' : F.BUILD[c.t].n;
    kids.push(chip(`Moving ${name}  ✕`, () => { ui.moveFrom = null; renderContext(); }));
  } else if (t === 'staff') {
    const a = S.staff.find(x => x.id === ui.staffId);
    if (a) kids.push(chip([icon(24, x => A.portrait(x, a)), `${a.name}  ✕`], () => setTool('select')));
  } else if (t === 'buyer') {
    const o = S.pick.buyer, r = F.purityRange(S, 0);
    kids.push(facing(), info(el('span', {}, `${ITEMS[o].n} ${money(F.price(S, 'buyer', o))}`), purityBar(r), el('span', {}, range(r))));
  } else if (F.isMachine(t)) kids.push(facing(), info(recipe(t, 24), el('span', {}, money(F.BUILD[t].cost))));
  else if (t === 'sorter') {
    kids.push(facing(), ...F.THRESHOLDS.map(m => chip(minTag(m), () => { S.pick.sorter = m; renderTools(); renderContext(); }, { 'aria-pressed': String(S.pick.sorter === m) })), info(el('span', {}, money(F.BUILD.sorter.cost))));
  } else if (t === 'lift') {
    const others = S.rooms.map((_, k) => k).filter(k => k !== ui.room);
    if (!others.includes(ui.liftTo)) ui.liftTo = others[0];
    kids.push(...others.map(k => chip('To ' + ROOMS[k].n, () => { ui.liftTo = k; renderContext(); }, { 'aria-pressed': String(ui.liftTo === k) })), info(el('span', {}, money(F.BUILD.lift.cost))));
  } else if (F.BUILD[t] && t !== 'belt') kids.push(info(el('span', {}, `${F.BUILD[t].n} ${money(F.BUILD[t].cost)}`)));
  const keep = $('context').scrollLeft;
  $('context').replaceChildren(...kids.filter(Boolean)); $('context').scrollLeft = keep;
}

/* ================= inspector ================= */
const RARITY_INK = ['#56626b', '#256f2a', '#1c5aa6', '#7430a8', '#9a5000']; // readable on parchment
const BOOST_NAME = { speed: 'speed', yield: 'bonus output', value: 'sale value', rp: 'research', purity: 'purity' };
const TARGET_NAME = { buyer: 'purchasers', smelt: 'smelting', parts: 'shaping', combine: 'combining', assemble: 'assembly', any: 'purchasers and machines', seller: 'sellers', lab: 'labs' };
const amount = p => p.k === 'purity' ? `+${Math.round(p.m * F.PURITY_POINTS)}%` : `+${pct(p.m)}`;
const perkText = p => `${amount(p)} ${BOOST_NAME[p.k]} for ${TARGET_NAME[p.t]}`;
const reachText = rar => ['', 'Reaches 4 tiles', 'Reaches 8 tiles', 'Reaches 12 tiles'][RARITY[rar].reach];
const lower = k => ITEMS[k].n.toLowerCase();
function status(c) {
  if (rejecting(c)) return [`Rejecting ${c.rejPu}% ${lower(c.rejIt)}: needs ${MACHINES[c.t].min}%+`, 'bad'];
  const why = F.isMaker(c.t) && c.clogged ? c.why : null;
  if (why) return [why === 'by' ? `Blocked: ${lower(MACHINES[c.t].by)} has nowhere to go` : 'Blocked: output is backed up', 'bad'];
  if (c.t === 'buyer') return ['Buying', 'good'];
  if (F.isMachine(c.t)) {
    if (c.p !== null) return ['Working', 'good'];
    const short = MACHINES[c.t].in.filter(k => !(c.inv[k] && c.inv[k].length));
    return short.length ? ['Waiting for ' + short.map(lower).join(' and '), 'accent'] : ['Waiting', 'accent'];
  }
  const q = c.t === 'bridge' ? c.lanes.flat() : c.q;
  if (!q) return ['', 'dim'];
  if (c.clogged) return ['Backed up', 'bad'];
  return [q.length ? 'Carrying' : 'Empty', 'dim'];
}
/* The goods a tile is holding, as [item, purity] pairs. */
function holding(c) {
  if (F.isMachine(c.t)) return MACHINES[c.t].in.flatMap(k => (c.inv[k] || []).map(pu => [k, pu]));
  if (c.t === 'buyer') return c.out.map(pu => [c.ore, pu]);
  const q = c.t === 'bridge' ? c.lanes.flat() : c.q;
  return q ? q.map(x => [x.i, x.pu]) : [];
}
function renderInspector() {
  const box = $('inspector');
  const c = ui.sel && S.rooms[ui.sel.r] && S.rooms[ui.sel.r][ui.sel.i];
  if (!c || F.isFixed(c)) { ui.sel = null; box.hidden = true; return; }
  const { r, i } = ui.sel, mod = sim.mods[r][i], kids = [], actions = [], line = (...content) => el('div', { class: 'row line' }, content);
  const staff = c.t === 'staff' && S.staff.find(a => a.id === c.sid);
  const title = staff ? `${staff.name}, ${staff.title}` : c.t === 'exit' ? 'Lift exit' : c.t === 'buyer' ? ITEMS[c.ore].n + ' purchaser' : F.BUILD[c.t].n;
  const sub = staff ? el('p', { class: 'tag', style: `color:${RARITY_INK[staff.rar]}` }, `${RARITY[staff.rar].n}. ${reachText(staff.rar)}`)
    : el('p', { class: 'state' }, el('span', { id: 'i-status', class: 'tag' }), el('span', { id: 'i-goods', class: 'goods' }));
  kids.push(el('div', { class: 'row top' }, el('div', { class: 'grow' }, el('h3', {}, title), sub), btn('Close', () => { ui.sel = null; renderInspector(); })));
  const boost = mod ? mod.by.map(b => `${amount(b)} ${BOOST_NAME[b.k]} (${b.name})`).join(', ') : '';
  const rate = n => line(el('span', {}, `${per(n)} /s · `), el('span', { id: 'i-load' }), boost && el('span', { class: 'dim' }, boost));
  if (staff) kids.push(el('div', { class: 'perks' }, staff.perks.map(p => el('p', { class: 'dim' }, perkText(p)))));
  else {
    if (c.t === 'buyer') {
      const now = F.purityRange(S, c.g);
      kids.push(line(purityBar(now), el('span', {}, `${range(now)} · grade ${c.g + 1} of ${F.MAX_GRADE + 1}`)));
      kids.push(rate(F.buyRate(S, mod)));
      if (c.g < F.MAX_GRADE) {
        const cost = F.upgradeCost(c.ore, c.g);
        actions.push(btn(`▲ ${range(F.purityRange(S, c.g + 1))} ${money(cost)}`, () => { if (result(F.upgradeBuyer(S, r, i))) changed(); }, { class: 'primary', 'data-cost': cost, 'data-act': 'upgrade' }));
      }
    }
    if (F.isMachine(c.t)) {
      kids.push(line(recipe(c.t, 24)));
      kids.push(rate(F.craftRate(S, c.t, mod)));
    }
    if (c.t === 'sorter') kids.push(line(F.THRESHOLDS.map(m => btn(minTag(m), () => { if (result(F.setMin(S, r, i, m))) changed(); }, { class: 'chip', 'aria-pressed': String(c.min === m) }))));
    if (c.t === 'belt' || c.t === 'split' || c.t === 'bridge') kids.push(line(el('span', {}, `Up to ${per(F.beltRate(S))} /s`)));
    if (c.t === 'lift') actions.push(btn('Go to ' + ROOMS[c.to].n, () => { goRoom(c.to); select(c.to, c.at); }, { class: 'primary' }));
    if (c.t === 'exit') actions.push(btn('Go to ' + ROOMS[c.from].n, () => { goRoom(c.from); select(c.from, c.at); }));
    if (boost && !F.isMaker(c.t)) kids.push(line(el('span', { class: 'dim' }, boost)));
    if (c.t === 'belt' || c.t === 'sorter' || c.t === 'exit' || F.isMaker(c.t)) actions.unshift(btn('Turn', () => { c.d = (c.d + 1) & 3; changed(); }));
    if (F.hasSide(c.t)) actions.push(btn('Flip side', () => { if (result(F.flip(S, r, i))) changed(); }));
  }
  actions.push(btn('Move', () => { const from = { r, i }; setTool('move'); ui.moveFrom = from; renderContext(); }));
  actions.push(staff ? btn('Send to bench', () => { F.remove(S, r, i); ui.sel = null; changed(); })
    : btn(`Delete +${money(F.refundOf(S, c))}`, () => { F.remove(S, r, i); ui.sel = null; changed(); }, { class: 'danger' }));
  kids.splice(1, 0, el('div', { class: 'row actions' }, actions));
  const scroll = box.querySelector('.actions'), left = scroll ? scroll.scrollLeft : 0, top = box.scrollTop;
  box.replaceChildren(...kids); box.hidden = false; box.scrollTop = top;
  box.querySelector('.actions').scrollLeft = left;
  goodsSig = '';
  liveInspector();
}
let goodsSig = '';
function liveInspector() {
  const c = ui.sel && S.rooms[ui.sel.r][ui.sel.i], e = $('i-status');
  if (!c || !e) return;
  const [text, tone] = status(c);
  e.textContent = text; e.style.color = `var(--${tone})`;
  if ($('i-load')) $('i-load').textContent = 'busy ' + pct(F.load(c));
  const box = $('i-goods');
  if (!box) return;
  const held = holding(c), sig = JSON.stringify(held);
  if (sig === goodsSig) return;
  goodsSig = sig;
  box.replaceChildren(...held.map(([k, pu]) => el('span', {}, itemIcon(k, 20, pu), pu + '%')));
}

/* ================= panels ================= */
const TABS = [['floor', 'Floor'], ['research', 'Research'], ['staff', 'Staff'], ['menu', 'Menu']];
function openPanel(id) {
  ui.panel = id === 'floor' ? null : id; ui.sel = null; ui.stroke = null; ui.arm = null; ui.menu = null;
  renderInspector(); renderSheet(); renderTools(); renderPanel(); $('pbody').scrollTop = 0; renderTabs();
}
function renderTabs() {
  $('tabs').replaceChildren(...TABS.map(([id, name]) => btn(name, () => openPanel(id), { 'data-tab': id, 'aria-pressed': String((ui.panel || 'floor') === id) })));
  hud();
}
const unlocks = t => el('div', { class: 'unlocks' },
  t.ores.map(o => el('span', {}, buildIcon('buyer', 28, o), ITEMS[o].n)),
  t.machines.map(m => el('span', {}, buildIcon(m, 28), F.BUILD[m].n)));
function researchBody() {
  if (ui.rtab === 'recipes') {
    // Only what has been unlocked shows up here.
    return Object.keys(MACHINES).filter(t => F.unlocked(S, t)).map(t => {
      const m = MACHINES[t], value = F.saleValue(S, m.out, 35 + 2 * S.rep.assay, null), rate = F.craftRate(S, t, null);
      return el('div', { class: 'card' },
        el('div', { class: 'row' }, buildIcon(t, 32), el('div', { class: 'grow' }, el('h3', {}, m.n), el('p', { class: 'dim' }, `${per(rate)} /s · ${money(value)} each at ${35 + 2 * S.rep.assay}%`))),
        recipe(t, 24));
    });
  }
  if (ui.rtab === 'upgrades') {
    return F.REPEAT.map(u => {
      const lvl = S.rep[u.id], max = lvl >= u.max, cost = F.repeatCost(S, u);
      return el('div', { class: 'card' }, el('div', { class: 'row' },
        el('div', { class: 'grow' }, el('h3', {}, u.n), el('p', { class: 'dim' }, `${u.d} · ${lvl}/${u.max}`)),
        btn(max ? 'Maxed' : fmt(cost) + ' RP', () => { if (result(F.buyRepeat(S, u.id))) { changed(); renderPanel(); } }, { class: 'primary', disabled: max || S.rp < cost })));
    });
  }
  const open = [], later = [], done = [];
  for (const t of F.RESEARCH) (S.research[t.id] ? done : t.req.every(q => S.research[q]) ? open : later).push(t);
  open.sort((a, b) => a.cost - b.cost);
  const card = (t, can) => el('div', { class: 'card' + (can ? '' : ' locked') },
    el('div', { class: 'row' }, el('h3', { class: 'grow' }, t.n),
      can ? btn(fmt(t.cost) + ' RP', () => { if (result(F.buyResearch(S, t.id))) { toast(t.n + ' researched'); changed(); renderPanel(); } }, { class: 'primary', disabled: S.rp < t.cost }) : el('span', { class: 'tag' }, fmt(t.cost) + ' RP')),
    unlocks(t),
    can ? el('div', { class: 'meter rp' }, el('i', { 'data-need': t.cost, style: `width:${pct(Math.min(1, S.rp / t.cost))}` }))
      : el('p', { class: 'dim' }, 'Needs ' + t.req.filter(q => !S.research[q]).map(q => F.RESEARCH.find(x => x.id === q).n).join(', ')));
  return [...open.map(t => card(t, true)), later.length && el('h3', {}, 'Later'), ...later.map(t => card(t, false)),
    done.length && el('h3', {}, 'Done'), done.length && el('p', { class: 'dim' }, done.map(t => t.n).join(', '))];
}
function staffCard(a, ...actions) {
  return el('div', { class: 'card' },
    el('div', { class: 'row' }, icon(48, x => A.portrait(x, a)),
      el('div', { class: 'grow' }, el('h3', {}, `${a.name}, ${a.title}`), el('p', { class: 'tag', style: `color:${RARITY_INK[a.rar]}` }, RARITY[a.rar].n), el('p', { class: 'dim' }, reachText(a.rar)))),
    a.perks.map(p => el('p', {}, perkText(p))),
    el('div', { class: 'row' }, actions));
}
function staffBody() {
  const out = [], cost = F.recruitCost(S), refresh = () => { changed(); renderPanel(); };
  if (S.applicants) {
    out.push(el('h3', {}, 'Hire one'), ...S.applicants.map((a, k) => staffCard(a, btn('Hire ' + a.name, () => { if (result(F.hire(S, k))) refresh(); }, { class: 'primary' }))));
  } else {
    const until = F.PITY - (S.hires % F.PITY);
    out.push(el('div', { class: 'card' },
      btn('Recruit for ' + money(cost), () => { if (result(F.recruit(S))) refresh(); }, { class: 'primary', disabled: S.money < cost }),
      el('p', { class: 'dim' }, `3 applicants, hire 1. Rare+ guaranteed within ${until}.`),
      el('p', { class: 'dim' }, RARITY.map(r => `${r.n} ${r.w}%`).join(' · '))));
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
    out.push(staffCard(a, put, second, el('span', { class: 'dim' }, pos ? 'In ' + ROOMS[pos.r].n : 'Benched')));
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
  out.push(el('h3', {}, 'While you’re away'), el('p', { class: 'dim' }, `${pct(F.awayRate(S))} rate, up to ${F.awayHours(S)} hours`));
  for (const u of F.AWAY) {
    const lvl = S.away[u.id], max = lvl >= u.max, cost = F.awayCost(S, u);
    out.push(el('div', { class: 'card' }, el('div', { class: 'row' }, el('div', { class: 'grow' }, el('h3', {}, u.n), el('p', { class: 'dim' }, `${u.d} · ${lvl}/${u.max}`)),
      btn(max ? 'Maxed' : money(cost), () => { if (result(F.buyAway(S, u.id))) { changed(); renderPanel(); } }, { class: 'primary', disabled: max || S.money < cost }))));
  }
  const area = el('textarea', { id: 'savecode', 'aria-label': 'Save code', placeholder: 'Save code' });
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
    }),
    btn(ui.arm === 'reset' ? 'Tap again to erase everything' : 'Start over', () => {
      if (!armed('reset')) return renderPanel();
      const next = fresh(); next.lastSeen = Date.now(); adopt(next, false); persist(true); openPanel('floor');
    }, { class: 'danger' })),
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
const cloud = { doc: null, ready: false, busy: false, wrote: 0, unreadable: false };
// Only a session someone is actually using writes to the account, so a forgotten tab can't overwrite newer play.
let touched = 0;
for (const type of ['pointerdown', 'keydown']) document.addEventListener(type, () => { touched = Date.now(); }, true);
const saveWhere = () => cloud.ready ? 'Saved to your Claude account and this device'
  : cloud.unreadable ? 'The account save could not be read and is being left alone. Saving on this device.' : 'Saved on this device only';
const fresh = () => { const s = F.newState(); s.rng = (Math.random() * 1e9) | 0; return s; };
const keep = (name, text) => { try { localStorage.setItem(`${LOCAL}-${name}`, text); } catch (e) { /* storage may be blocked */ } };
function parse(text) {
  try {
    const raw = JSON.parse(text);
    if (raw && raw.v === 1) keep('v1', text); // the pre-conversion factory stays recoverable
    return F.revive(raw);
  } catch (e) { return null; }
}
function readLocal() {
  try {
    const t = localStorage.getItem(LOCAL), s = t ? parse(t) : null;
    if (t && !s) keep('unreadable', t);
    return s;
  } catch (e) { return null; }
}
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
  if (!snap.exists) return null;
  const s = parse(snap.data().save);
  if (!s) throw new Error('unreadable save');
  return s;
}
async function connectCloud() {
  if (!window.claude || !window.claude.use) return null;
  const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
  const uid = db && user ? await user.id() : null;
  if (!uid) return null;
  cloud.doc = db.doc('data/users/' + uid + '/save');
  let remote;
  try { remote = await readCloud(); } catch (e) { cloud.unreadable = e.message === 'unreadable save'; throw e; }
  cloud.ready = true; // only write after a successful read, so a blank session can't clobber a save
  return remote;
}
function adopt(next, withAway) {
  S = next; sim = F.createSim(S); sim.onSale = sold; coins = []; views = []; ui.proj = null; toolSig = ''; gesture = null;
  Object.assign(ui, { room: 0, sel: null, tool: 'select', moveFrom: null, stroke: null, staffId: null, lift: null, menu: null, erasing: false });
  if (withAway) catchUp(); else S.lastSeen = Date.now();
  renderRooms(); renderTools(); renderSheet(); renderContext(); renderInspector(); renderTabs(); renderPanel(); scheduleProject(50);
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
  workProject();
  if (now - slow > 250) {
    slow = now; hud(); liveInspector();
    if (ui.panel && panelSignature() !== panelSig) renderPanel();
    if (ui.panel === 'research') for (const bar of $('pbody').querySelectorAll('[data-need]')) bar.style.width = pct(Math.min(1, S.rp / +bar.dataset.need));
  }
  if (now - saveAt > 5000) { saveAt = now; persist(false); }
}
let hiddenAt = 0;
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) { hiddenAt = S ? S.lastSeen : 0; ui.stroke = null; ui.erasing = false; gesture = null; pointers.clear(); persist(true); return; }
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
new ResizeObserver(() => resize()).observe(stageEl);

async function start(hot) {
  for (const [k, v] of Object.entries(A.textures())) document.documentElement.style.setProperty('--tx-' + k, v);
  resize();
  const local = (hot && hot.v && F.revive(hot)) || readLocal();
  let settled = false;
  const pending = connectCloud().catch(() => null).finally(() => { settled = true; });
  const remote = await Promise.race([pending, new Promise(res => setTimeout(() => res(null), 2500))]);
  const booted = local ? local.lastSeen : 0; // read before catching up moves it to now
  adopt(remote && (!local || remote.lastSeen > local.lastSeen) ? remote : local || fresh(), true);
  persist(false);
  requestAnimationFrame(t => { last = t; requestAnimationFrame(frame); });
  // A slow account read still wins if it is newer than the copy this session started from.
  if (!settled) pending.then(late => { if (late && late.lastSeen > booted + 5000) adopt(late, true); });
  if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => S);
}
window.FoundryDebug = {
  get state() { return S; }, ui, camera, project: () => F.project(S),
  // Screen position of the middle of tile (x, y) in the room on show.
  point(x, y) { const b = stageEl.getBoundingClientRect(), c = camera(); return { x: b.left + c.ox + (x + .5) * T * c.k, y: b.top + c.oy + (y + .5) * T * c.k }; },
};
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(start);
else start((window.claude && window.claude.hot && window.claude.hot.data) || {});
})();
