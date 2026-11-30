/* Foundry Floor interface: canvas drawing, touch input, panels and saving. */
(function () {
'use strict';
const F = window.FF, A = window.FFArt, { W, H, N, DT, ITEMS, RECIPES, ROOMS, RARITY, opp, nb } = F;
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
const T = A.T;
/* Does tile i send items toward direction d? A bridge passes on whatever enters from the opposite side. */
function feeds(cells, i, d) {
  const c = i >= 0 && cells[i];
  if (!c) return false;
  if (c.t === 'bridge') return feeds(cells, nb(i, opp(d)), d);
  if (c.t === 'split') return d !== opp(c.d);
  if (c.t === 'blast' && F.byDir(c) === d) return true;
  return (c.t === 'belt' || c.t === 'exit' || c.t === 'drill' || F.isProc(c.t)) && c.d === d;
}
function incomingSides(cells, i) {
  const out = [];
  for (let k = 0; k < 4; k++) {
    const j = nb(i, k);
    if (k !== cells[i].d && feeds(cells, j, opp(k))) out.push(k);
  }
  return out;
}
// Which end of a bridge lane the goods come in from, so its chevrons point the right way.
const laneFrom = (cells, i, a, b) => !feeds(cells, nb(i, a), opp(a)) && feeds(cells, nb(i, b), opp(b)) ? b : a;

const cv = $('floor'), g = cv.getContext('2d');
const scene = document.createElement('canvas'); // the floor at art size, scaled onto the visible canvas
scene.width = W * T; scene.height = H * T;
const sg = scene.getContext('2d');
let coins = [];
function resize() {
  const r = $('stage').getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1);
  const size = Math.max(24, Math.floor(Math.min((r.width - 20) / W, (r.height - 20) / H))); // 20px leaves room for the frame
  // Draw at a whole multiple of the art size and let the browser shrink it slightly: even pixels on any screen.
  const k = Math.max(1, Math.ceil(size * dpr / T));
  cv.style.width = size * W + 'px'; cv.style.height = size * H + 'px';
  cv.width = W * T * k; cv.height = H * T * k;
}
function sold(r, i) {
  const now = performance.now() / 1000;
  if (r !== ui.room || coins.some(c => c.i === i && now - c.born < .5)) return;
  coins.push({ r, i, born: now });
  if (coins.length > 20) coins.shift();
}
function draw(alpha, time) {
  const cells = S.rooms[ui.room], step = F.beltSpeed(S) * DT;
  const frame = Math.floor(time * F.beltSpeed(S) * T) % 8;
  const at = (i, fn) => { sg.save(); sg.translate((i % W) * T, ((i / W) | 0) * T); fn(); sg.restore(); };
  sg.drawImage(A.floor(ui.room), 0, 0);
  for (let i = 0; i < N; i++) {
    const c = cells[i];
    if (!c) continue;
    at(i, () => {
      if (c.t === 'belt') {
        let ins = incomingSides(cells, i);
        if (!ins.length) ins = [c.q.length && c.q[0].f !== c.d ? c.q[0].f : opp(c.d)];
        sg.drawImage(A.track(ins, [c.d], frame, c.clogged), 0, 0);
      } else if (c.t === 'bridge') A.bridge(sg, laneFrom(cells, i, 0, 2), laneFrom(cells, i, 3, 1), frame);
      else {
        if (c.t === 'split') sg.drawImage(A.track([opp(c.d)], [c.d, (c.d + 1) & 3, (c.d + 3) & 3], frame, c.clogged), 0, 0);
        A.tile(sg, c, {
          ports: false, time: time + i * .13, working: c.t === 'drill' ? c.out < 2 : F.isProc(c.t) && c.p !== null,
          staff: c.t === 'staff' && (S.staff.find(a => a.id === c.sid) || c.staff),
        });
      }
    });
  }
  // Goods ride above the fixtures; a queue is drawn from its tail so the front sits on top.
  for (let i = 0; i < N; i++) {
    const c = cells[i];
    if (!c) continue;
    const queue = (q, outOf, hold) => {
      let cap = 1;
      const drawn = q.map(it => { // glide between ticks without overtaking the one ahead
        const p = Math.max(0, Math.min(it.p + alpha * step, cap)); cap = p - F.GAP; return p;
      });
      const packed = q.length && q[0].p >= 1;
      for (let k = q.length - 1; k >= 0; k--) {
        const xy = A.pathPoint(q[k].f, outOf(q[k], k), Math.min(drawn[k], hold && k ? hold : 1));
        // Stopped goods sit slightly crooked, so a jam reads as a pile rather than a neat row.
        const dx = packed ? (i * 2 + k) % 3 - 1 : 0, dy = packed ? (i + k * 2) % 3 - 1 : 0;
        A.item(sg, q[k].i, (i % W) * T + xy[0] + dx, ((i / W) | 0) * T + xy[1] + dy);
      }
    };
    if (c.t === 'belt' || c.t === 'exit') queue(c.q, () => c.d);
    else if (c.t === 'split') queue(c.q, () => [c.d, (c.d + 1) & 3, (c.d + 3) & 3][c.rr], .5);
    else if (c.t === 'lift') queue(c.q, () => null);
    else if (c.t === 'bridge') c.lanes.forEach(q => queue(q, it => opp(it.f)));
  }
  const mods = sim.mods[ui.room];
  for (let i = 0; i < N; i++) {
    const c = cells[i];
    if (!c) continue;
    const maker = c.t === 'drill' || F.isProc(c.t), why = maker && c.clogged ? c.why : null;
    at(i, () => {
      A.ports(sg, c, { time, stuck: why, fed: c.t === 'seller' || c.t === 'lab' || c.t === 'lift' ? [0, 1, 2, 3].filter(d => feeds(cells, nb(i, d), opp(d))) : null });
      if (mods[i]) A.boost(sg);
      if (why) A.warn(sg, time);
      if (ui.loads && maker) A.loadBadge(sg, F.load(c), F.load(c) >= .85 ? '#8dff96' : why ? '#ff8066' : '#ffd23f');
    });
  }
  const sel = ui.sel && ui.sel.r === ui.room ? ui.sel.i : null;
  if (sel !== null && cells[sel] && cells[sel].t === 'staff') {
    const a = S.staff.find(x => x.id === cells[sel].sid);
    if (a) for (const j of F.reachCells(sel, RARITY[a.rar].reach)) at(j, () => {
      sg.fillStyle = 'rgba(120,255,140,.28)'; sg.fillRect(1, 1, T - 2, T - 2);
      sg.fillStyle = '#d9ffd9'; for (const [x, y] of [[2, 2], [T - 4, 2], [2, T - 4], [T - 4, T - 4]]) sg.fillRect(x, y, 2, 2);
    });
  }
  if (sel !== null) at(sel, () => A.brackets(sg, '#ffffff'));
  if (ui.moveFrom && ui.moveFrom.r === ui.room) at(ui.moveFrom.i, () => A.brackets(sg, '#ffd23f'));
  coins = coins.filter(c => c.r === ui.room && time - c.born < .7);
  for (const c of coins) {
    const age = Math.max(0, time - c.born);
    sg.globalAlpha = Math.max(0, Math.min(1, 1.4 - age * 2));
    A.coin(sg, (c.i % W) * T + 9, Math.round(((c.i / W) | 0) * T + 5 - age * 16));
    sg.globalAlpha = 1;
  }
  g.imageSmoothingEnabled = false;
  g.drawImage(scene, 0, 0, cv.width, cv.height);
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
  if (t === 'furnace' || t === 'blast' || t === 'shaper' || t === 'split') return side === opp(d);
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
/* Put a turbo smelter's coal port on whichever side has somewhere better to send it. */
function autoSide(r, i, d) {
  const cells = S.rooms[r];
  const score = side => {
    const k = (d + side) & 3, j = nb(i, k), n = j >= 0 && cells[j];
    if (j < 0) return -3;
    if (!n) return 1;
    if (feeds(cells, j, opp(k))) return -2;
    return ['belt', 'seller', 'lab', 'lift', 'bridge'].includes(n.t) || (F.isProc(n.t) && validPort(n.t, n.d, opp(k))) ? 3 : -1;
  };
  return score(3) > score(1) ? 3 : 1;
}
function buildSpec(r, i, t) {
  const d = ui.dir < 0 ? autoDir(r, i, t) : ui.dir;
  return { t, d, side: t === 'blast' ? autoSide(r, i, d) : undefined, ore: S.pick.drill, r: S.pick[t], to: ui.liftTo };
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
      const goods = src.q.filter(g => g.f === src.q[0].f);
      F.remove(S, r, a);
      const res = F.place(S, r, a, { t: 'bridge', d: 0 });
      if (!res.ok) return fail(res.err);
      if (goods.length) cells[a].lanes[goods[0].f & 1] = goods;
    } else src.d = dir;
  } else if (src && src.t === 'exit') src.d = dir;
  else if (src && st.path.length === 1 && (src.t === 'drill' || F.isProc(src.t))) {
    // Once a turbo smelter's product has a belt, dragging out of another side places its coal port.
    const turn = (dir - src.d + 4) & 3;
    if (src.t === 'blast' && (turn & 1) && nb(a, src.d) >= 0 && cells[nb(a, src.d)]) src.side = turn;
    else src.d = dir;
  }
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
  const eff = F.efficiency(S.rooms[ui.room]), jams = S.rooms[ui.room].filter(c => c && (c.t === 'drill' || F.isProc(c.t)) && c.clogged).length;
  $('eff').textContent = eff === null ? '' : pct(eff);
  $('loads').classList.toggle('jam', jams > 0);
  $('loads').setAttribute('aria-label', `Show loads. Room efficiency ${eff === null ? 'unknown' : pct(eff)}, ${jams} blocked`);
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
const TOOLS = [['select', 'Inspect'], ['belt', 'Belt'], ['erase', 'Erase'], ['move', 'Move'], ['drill', 'Drill'], ['furnace', 'Smelter'], ['blast', 'Turbo'], ['seller', 'Seller'], ['lab', 'Lab'], ['shaper', 'Shaper'], ['split', 'Splitter'], ['bridge', 'Bridge'], ['mixer', 'Mixer'], ['assembler', 'Assembler'], ['lift', 'Lift']];
// A small canvas holding `art` x `art` art pixels, shown at `size` CSS pixels.
function icon(size, paint, art = T) {
  const k = Math.max(1, Math.ceil(size * Math.min(3, window.devicePixelRatio || 1) / art));
  const c = el('canvas', { width: art * k, height: art * k, 'aria-hidden': 'true' });
  c.style.width = c.style.height = size + 'px';
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.scale(k, k); paint(x);
  return c;
}
const itemIcon = (id, size) => icon(size || 24, x => A.item(x, id, 6, 6), 12);
function toolIcon(id) {
  if (A.ICONS[id]) return icon(36, x => { x.translate(2, 2); A.glyph(x, id); }, 16);
  return icon(36, x => {
    if (id === 'belt') x.drawImage(A.track([3], [1], 0), 0, 0);
    else if (id === 'bridge') A.bridge(x, 0, 3, 0);
    else if (id === 'lift') A.tile(x, { t: 'lift', to: 1, d: 0 });
    else {
      if (id === 'split') x.drawImage(A.track([3], [1, 0, 2], 0), 0, 0);
      A.tile(x, F.newCell(id, 1, id === 'drill' ? { ore: S.pick.drill } : F.isProc(id) ? { r: S.pick[id] } : {}));
    }
  });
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
    const b = btn([toolIcon(id), el('span', {}, name), cost !== null && el('small', {}, money(cost))], () => setTool(id), { class: 'tool', 'aria-pressed': String(ui.tool === id) });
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
  if (t === 'select') kids.push(p(S.earned < 150 ? 'This drill outruns its smelter, so the belt backs up. A splitter (Logistics research) can feed a second.' : 'Tap anything on the floor to inspect it.'));
  else if (t === 'belt') kids.push(p('Drag to lay belt. Start on a machine to aim its yellow output. Drag back to undo. Tap a belt to turn it.'));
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
const RARITY_INK = ['#56626b', '#256f2a', '#1c5aa6', '#7430a8', '#9a5000']; // readable on parchment
const BOOST_NAME = { speed: 'speed', yield: 'bonus output', value: 'sale value', rp: 'research' };
const TARGET_NAME = { drill: 'drills', furnace: 'smelters', shaper: 'shapers', mixer: 'mixers', assembler: 'assemblers', any: 'drills and machines', seller: 'sellers', lab: 'labs' };
const perkText = p => `+${pct(p.m)} ${BOOST_NAME[p.k]} for ${TARGET_NAME[p.t]}`;
const reachText = rar => ['', 'Boosts the 4 tiles beside them', 'Boosts the 8 tiles around them', 'Boosts 12 tiles, up to 2 steps away'][RARITY[rar].reach];
function status(c) {
  const why = (c.t === 'drill' || F.isProc(c.t)) && c.clogged ? c.why : null;
  if (why) return [why === 'coal' ? 'Blocked: its coal has nowhere to go' : 'Blocked: output is backed up', 'bad'];
  if (c.t === 'drill') return ['Digging', 'good'];
  if (F.isProc(c.t)) {
    if (c.p !== null) return ['Working', 'good'];
    return ['Waiting for ' + RECIPES[c.r].in.filter(k => !c.inv[k]).map(k => ITEMS[k].n.toLowerCase()).join(' and '), 'accent'];
  }
  const q = c.t === 'bridge' ? c.lanes.flat() : c.q;
  if (!q) return ['', 'dim'];
  if (c.clogged) return ['Backed up: more is arriving than leaves', 'bad'];
  return [q.length ? 'Carrying ' + [...new Set(q.map(g => ITEMS[g.i].n.toLowerCase()))].join(' and ') : 'Empty', 'dim'];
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
    kids.push(el('p', { class: 'tag', style: `color:${RARITY_INK[staff.rar]}` }, RARITY[staff.rar].n + '. ' + reachText(staff.rar)));
    kids.push(...staff.perks.map(p => el('p', { class: 'dim' }, perkText(p))));
  } else {
    if (c.t === 'drill' || F.isProc(c.t)) {
      const rate = c.t === 'drill' ? F.drillRate(S, mod) : F.craftRate(S, c, mod);
      const need = c.t === 'drill' ? `Max ${per(rate)} /s.` : c.t === 'blast' ? `Max ${per(rate)} /s, plus as much coal from the black port.` : `Max ${per(rate)} /s, using that much of each input.`;
      kids.push(el('p', { class: 'dim' }, need + ' ', el('span', { id: 'i-load' })));
      kids.push(el('div', { class: 'row scroll' }, ...choiceChips(c, k => { if (result(c.t === 'drill' ? F.setOre(S, r, i, k) : F.setRecipe(S, r, i, k))) changed(); })));
    }
    if (c.t === 'belt' || c.t === 'split' || c.t === 'bridge') kids.push(el('p', { class: 'dim' }, `Carries up to ${per(F.beltRate(S))} goods /s.`));
    if (c.t === 'seller') kids.push(el('p', { class: 'dim' }, 'Sells whatever arrives, from any side.'));
    if (c.t === 'lab') kids.push(el('p', { class: 'dim' }, 'Turns anything that arrives into research points.'));
    if (c.t === 'lift') kids.push(el('p', { class: 'dim' }, `Sends to the same tile in ${ROOMS[c.to].n}.`));
    if (c.t === 'exit') kids.push(el('p', { class: 'dim' }, `Receives from ${ROOMS[c.from].n}.`));
    if (mod) kids.push(el('p', { class: 'dim' }, 'Staff: ' + mod.by.map(b => `+${pct(b.m)} ${BOOST_NAME[b.k]} (${b.name})`).join(', ')));
    if (['belt', 'drill', 'split', 'exit'].includes(c.t) || F.isProc(c.t)) actions.push(btn('Turn', () => { c.d = (c.d + 1) & 3; changed(); }, { class: 'primary' }));
    if (c.t === 'blast') actions.push(btn('Flip coal', () => { if (result(F.flip(S, r, i))) changed(); }));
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
  if ($('i-load')) $('i-load').textContent = 'Busy ' + pct(F.load(c)) + ' lately.';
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
    return [el('p', { class: 'dim' }, `Values include your contract upgrades. Per second assumes one machine without staff. A turbo smelter runs smelter recipes ${F.TURBO}x faster and makes coal.`),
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
    el('div', { class: 'row' }, icon(48, x => A.portrait(x, a)),
      el('div', { class: 'grow' }, el('h3', {}, `${a.name}, ${a.title}`), el('p', { class: 'tag', style: `color:${RARITY_INK[a.rar]}` }, RARITY[a.rar].n), el('p', { class: 'dim' }, reachText(a.rar)))),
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
    el('p', {}, 'Drills dig ore. Belts carry it. Green arrows are inputs and yellow arrows are outputs. Sellers pay you and labs earn research.'),
    el('p', {}, 'Smelters and shapers take from the back. Mixers need their two sides. Assemblers use both sides and the back.'),
    el('p', {}, `A turbo smelter is ${F.TURBO}x faster, but every melt drops coal at its black arrow. If the coal can’t leave, it stops.`),
    el('p', {}, `A belt carries ${per(F.beltRate(S))} goods a second. Send it more than the far end takes and goods pile up, the belt turns red and the machines behind it stop.`),
    el('p', {}, 'The percentage at the top is how busy this room is. Tap it to see each machine: green is near full, yellow is waiting, red is blocked. The $ /s figure is measured on a copy of your factory after each change.')));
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
  S = next; sim = F.createSim(S); sim.onSale = sold; coins = []; ui.proj = null; toolSig = '';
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
  for (const [k, v] of Object.entries(A.textures())) document.documentElement.style.setProperty('--tx-' + k, v);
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
