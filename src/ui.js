/* Foundry Floor interface: canvas drawing, touch input, panels and saving. */
(function () {
'use strict';
const F = window.FF, A = window.FFArt, FW = window.FW, { DT, ITEMS, MACHINES, ROOMS, RARITY, TIERS, opp } = F;
// Every word on screen goes through tr, which fills in the skin's words (see words.js): el, toast and tips call it.
const tr = FW.tr;
const VERSION = '@@VERSION@@';
const BUILD = { commit: '@@COMMIT@@', date: '@@DATE@@', kind: '@@KIND@@' }; // which build this is, for About and for saves
const RELEASE_NOTES = /*@@RELEASE_NOTES@@*/ [];
const REPO = 'https://github.com/vzeddie/factory-idle';
// The dev build (factory-idle-dev.html) plays at up to 10x for free and can skip ahead, to reach and test the late
// game quickly. It keeps its own save on the device and never touches the account's.
const DEV = '@@DEV@@' === 'on';
const $ = id => document.getElementById(id);
const LOCAL = DEV ? 'foundry-floor-dev-save' : 'foundry-floor-save';
const DIRS = ['Up', 'Right', 'Down', 'Left'];
let S = null, sim = null;
const stored = (k, d) => { try { return localStorage.getItem(LOCAL + '-' + k) || d; } catch (e) { return d; } }; // a per-device setting, or `d`
const ui = {
  room: 0, tool: 'select', dir: -1, sel: null, overlay: null, types: new Set(), typeOn: null, netOn: null, moveFrom: null, staffId: null, lift: null,
  menu: null, panel: null, rtab: 'tree', jtab: 'goals', proj: null, projN: 0, stroke: null, erasing: false, arm: null,
  fresh: new Set(), jping: false, // ideas not yet looked at, a milestone not yet looked at
  speed: 1, // 0.5, 1 or 2 (2x is free until the Foundry)
  paused: false, // only while the game is open: going to the background resumes it
  anim: 0, // the floor's own clock, in seconds: it stands still while paused and keeps pace with the game speed
  undo: [], redo: [], pre: null, // edits that can be undone, undos that can be redone, and the floor as the current touch began
  area: null, stamp: null, piece: null, // piece: the belt [in, out] a tap lays, or null for automatic // a selected rectangle { r, x0, y0, x1, y1 }, and a blueprint being placed { bp, x, y }
  eraseFilter: stored('erase', 'all'),
  heldMeters: stored('held') === '1', // a setting for this device, off until turned on
  // Arrows on buildings, and warnings on the floor (clogs, jams, starving, rejects, staff marks, locks): per-device,
  // on until the Loads menu's Clean turns them off (Basic turns them on).
  ports: stored('ports') !== '0',
  warn: stored('warn') !== '0',
  look: false, // the Menu's Look sub-panel is open
  menuLeft: stored('menuleft') === '1', // wide screens: the menu column on the left
  // Accessibility, for this device: text size, goods (and buildings) drawn plain, and calm animations.
  text: stored('text', 'normal'),
  plain: stored('plain') === '1',
  calm: stored('calm') === '1',
  fps: stored('fps', 'auto'), // the floor's frame rate: 'auto' (60, or 30 on a device that can't keep up), '60' or '30'
  hints: stored('hints') !== '0', // the (i) tips in Inspect and Build: on until turned off
  crates: stored('crates') !== '0', // crates float up while playing, from the Mill on (see CRATE): on until turned off
  ghosts: stored('ghosts') !== '0', // Build shows, greyed, buildings unlocked in earlier runs but not yet in this one
  // The interface, for this device: Modals (five big tools; Build and Inspect open over the floor, larger; the default)
  // or Compact (the build bar and panels).
  modals: stored('modals', '1') === '1',
  // The language, for this device: English, or Chinese (which shows the first look only); a Chinese browser starts in Chinese.
  lang: FW.setLang(stored('lang', /^zh/i.test(navigator.language || '') ? 'zh' : 'en')),
  belt: 0, // how far the belts' chevrons have moved, in tiles: like anim, but at the belts' (capped) speed
  thin: 1, // calm animations at speed: goods on belts drawn one in this many
};
const TEXT = { small: 0.85, normal: 1, large: 1.2, xlarge: 1.4 };
const TEXT_ATTRS = new Set(['aria-label', 'title', 'placeholder']);
// The wide layout in style.css (floor on one side, menus on the other) uses this same query.
const WIDE = matchMedia('(min-width: 900px) and (orientation: landscape)');
A.showStash(ui.heldMeters); A.showPlain(ui.plain);
document.documentElement.style.setProperty('--text', TEXT[ui.text] || 1); document.documentElement.dataset.text = ui.text;
$('app').dataset.side = ui.menuLeft ? 'left' : 'right';
$('app').dataset.ui = ui.modals ? 'modals' : 'compact';
/* The page's own words (index.html), kept in English so a change of language can put them back. */
const STATIC = [];
for (const e of [$('app'), ...$('app').querySelectorAll('*')]) {
  for (const a of TEXT_ATTRS) if (e.hasAttribute(a)) STATIC.push([e, a, e.getAttribute(a)]);
  for (const t of e.childNodes) if (t.nodeType === 3 && t.textContent.trim()) STATIC.push([t, null, t.textContent]);
}
function staticWords() {
  document.documentElement.lang = ui.lang === 'zh' ? 'zh-Hans' : 'en';
  for (const [e, a, text] of STATIC) if (a) e.setAttribute(a, tr(text)); else e.textContent = tr(text);
}
WIDE.addEventListener('change', () => { if (!S) return; renderSheet(); if (ui.panel === 'menu') renderPanel(); });

/* ================= formatting and DOM ================= */
const SUFFIX = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi'];
function fmt(n) {
  if (n < 1000) return String(Math.floor(n + 1e-6));
  let k = 0; while (n >= 999.5 && k < SUFFIX.length - 1) { n /= 1000; k++; }
  return (n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2)) + SUFFIX[k];
}
const money = n => FW.cash(fmt(n));
const priceText = n => n % 1 ? FW.cash(n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })) : money(n); // the lift sale's cent shows
const saleTag = t => t === 'lift' && F.onSale(S) && el('span', { class: 'sale' }, 'On Sale!');
const cash = text => FW.cash(text); // a figure already formatted, as the skin shows money
const rp = text => text + ' ' + FW.rpUnit(); // research points, as the skin calls them
const who = a => FW.staffName(a.name); // a save keeps the industrial name: show the skin's
const gerund = (g, verb) => F.GROUPS.find(x => x[0] === g)[verb ? 3 : 2]; // a kind of machine's work: smelting, assembly (or assembling)
const title = (key, many) => many ? FW.plural('perk', key) : FW.word('perk', key); // a job title, by stat:target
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
    else e.setAttribute(k, v === true ? '' : TEXT_ATTRS.has(k) ? tr(String(v)) : v);
  }
  for (const kid of kids.flat(2)) if (kid !== null && kid !== undefined && kid !== false && kid !== 0) e.append(kid.nodeType ? kid : tr(String(kid)));
  return e;
}
const btn = (label, onclick, props) => el('button', Object.assign({ type: 'button', onclick }, props), label);
let toastTimer;
function toast(msg, ms = 2200) {
  const t = $('toast'); t.textContent = tr(msg); t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}
const buzz = () => { try { navigator.vibrate && navigator.vibrate(8); } catch (e) { /* optional */ } };

/* ================= wiring on the floor ================= */
const T = A.T;
/* Does tile i send goods toward direction d? A bridge passes on whatever enters from the opposite side. */
function feeds(r, i, d) {
  const c = i >= 0 && S.rooms[r][i];
  if (!c) return false;
  if (c.t === 'bridge') return feeds(r, F.nb(r, i, opp(d)), d);
  return (c.t === 'split' ? F.splitLinks(S.rooms[r], r, i).outs : F.outsAt(S.rooms[r], r, i)).includes(d);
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
let coins = [], inspectorFloor = null;
// Goods keep their object from belt to belt, so a number given at first sight picks the same goods tile after tile.
const serials = new WeakMap();
let serialN = 0;
const serial = it => { if (!serials.has(it)) serials.set(it, serialN++); return serials.get(it); };
function sold(r, i) {
  const now = ui.anim;
  if (r !== ui.room || coins.some(c => c.i === i && now - c.born < .5)) return;
  coins.push({ r, i, born: now });
  if (coins.length > 20) coins.shift();
}
const rejecting = c => F.isMachine(c.t) && c.rej !== undefined && S.tick - c.rej >= 0 && S.tick - c.rej < 6;
const refusing = c => F.refusing(S, c);
const jammed = c => F.jammed(S, c);
// How a belt, splitter or sorter is drawn: 0 running freely, 1 queuing (yellow), 2 stopped (red).
const jamOf = c => c?.stopped ? 2 : c?.clogged ? 1 : 0;
function draw(alpha, time) {
  const r = ui.room, def = ROOMS[r], cells = S.rooms[r], step = F.beltSpeed(S, r) * DT, gap = F.gapOf(S, r);
  const frame = Math.floor(ui.belt * T) % 8;
  const px = i => (i % def.w) * T, py = i => ((i / def.w) | 0) * T;
  const at = (i, fn) => { sg.save(); sg.translate(px(i), py(i)); fn(); sg.restore(); };
  if (scene.width !== def.w * T || scene.height !== def.h * T) { scene.width = def.w * T; scene.height = def.h * T; }
  sg.drawImage(A.floor(r), 0, 0);
  cells.forEach((c, i) => {
    if (!c || c.t === 'wall') return;
    at(i, () => {
      if (c.t === 'belt') {
        let ins = c.ins ? c.ins.slice() : fedSides(r, i).filter(k => k !== c.d);
        if (!ins.length) ins = [c.q.length && c.q[0].f !== c.d ? c.q[0].f : opp(c.d)];
        sg.drawImage(A.track(ins, [c.d], frame, jamOf(c)), 0, 0);
      } else if (c.t === 'bridge') {
        const vertical = c.lanes[0][0]?.f ?? laneFrom(r, i, 0, 2);
        const horizontal = c.lanes[1][0]?.f ?? laneFrom(r, i, 3, 1);
        A.bridge(sg, vertical, horizontal, frame, jamOf(c.laneTraffic?.[0]), jamOf(c.laneTraffic?.[1]));
      } else {
        const links = c.t === 'split' ? F.splitLinks(cells, r, i) : null;
        if (c.t === 'sorter') sg.drawImage(A.track([0, 1, 2, 3].filter(k => F.takesFrom(c, k)), F.outDirs(c), frame, jamOf(c)), 0, 0);
        if (links) { // a stub of belt toward each connected side, running the way the goods go
          for (const k of links.ins) stub(k, A.track([k], [opp(k)], frame, jamOf(c)));
          for (const k of links.outs) stub(k, A.track([opp(k)], [k], frame, jamOf(c)));
        }
        A.tile(sg, c, {
          ports: false, time: time + i * .13, working: c.trip ? false : c.t === 'buyer' ? c.out.length < 2 : F.BURNERS[c.t] ? F.burning(c) : F.isDump(c.t) ? c.q.length > 0 : c.t === 'fixer' || c.t === 'rebooter' ? !!c.job : c.t === 'solar' || (F.isMachine(c.t) && c.p !== null),
          staff: c.t === 'staff' && S.staff.find(a => a.id === c.sid),
          joins: c.t === 'pipe' ? [0, 1, 2, 3].reduce((m, d) => { const n = cells[F.nb(r, i, d)]; return n && (n.t === 'pipe' || n.t === 'vent') && F.nb(r, i, d) >= 0 ? m | (1 << d) : m; }, 0) : 0,
        });
        sg.globalAlpha = 1;
      }
    });
  });
  // Goods ride above the fixtures; a queue is drawn from its tail so the front sits on top.
  cells.forEach((c, i) => {
    if (!c) return;
    const queue = (q, outOf, hold) => {
      let cap = 1;
      const drawn = q.map(it => { // glide between ticks without overtaking the one ahead
        const p = Math.max(0, Math.min(it.p + alpha * step, cap)); cap = p - gap; return p;
      });
      const packed = q.length && q[0].p >= 1;
      for (let k = q.length - 1; k >= 0; k--) {
        if (ui.thin > 1 && serial(q[k]) % ui.thin) continue; // calm animations: one good in `thin` stands for the rest
        const xy = A.pathPoint(q[k].f, outOf(q[k]), Math.min(drawn[k], hold && k ? hold : 1));
        // Stopped goods sit slightly crooked, so a jam reads as a pile rather than a neat row.
        const dx = packed ? (i * 2 + k) % 3 - 1 : 0, dy = packed ? (i + k * 2) % 3 - 1 : 0;
        A.item(sg, q[k].i, px(i) + xy[0] + dx, py(i) + xy[1] + dy, q[k].pu);
      }
    };
    if (c.t === 'belt' || c.t === 'exit') queue(c.q, () => c.d);
    else if (c.t === 'split') {
      const aim = c.q.length ? F.splitAim(S, r, i, sim.mods) : undefined; // where the engine will really send it, full lines skipped
      queue(c.q, () => aim === undefined ? null : aim, .5);
    }
    else if (c.t === 'sorter') queue(c.q, it => F.sortDir(c, it), .5);
    else if (c.t === 'lift') queue(c.q, () => null);
    else if (c.t === 'bridge') c.lanes.forEach(q => queue(q, it => opp(it.f)));
  });
  const mods = sim.mods[r], ov = overlay(), steamy = sim.steam && sim.steam[r];
  const flash = Math.floor(time * 3) % 2 === 0;
  if (ov && ov.tint) ov.tint(cells, r, (j, color) => at(j, () => { sg.fillStyle = color; sg.fillRect(1, 1, T - 2, T - 2); }));
  cells.forEach((c, i) => {
    if (!c || F.isFixed(c) || c.t === 'sub') return;
    const maker = F.isMaker(c.t), why = ui.warn && maker && c.clogged ? c.why : null, big = F.isBig(c.t);
    const byEdge = big && F.fixedPorts(c.t) && F.PORTS[c.t].by;
    if (big && ui.ports) for (const p of F.footPorts(cells, r, i)) {
      // A big lab takes from every side, so like a small one it only shows the sides something arrives on.
      if (c.t === 'center' && !feeds(r, F.nb(r, p.j, p.side), opp(p.side))) continue;
      if (p.kind === 'closed') continue; // Retooling III closed it
      const blue = p.kind === 'out' && byEdge && sweptBy(r, i) && F.edgeTile(r, i, c, byEdge) === p.j && F.edgeSide(c, byEdge) === p.side; // its waste port, swept
      at(p.j, () => { A.port(sg, p.side, blue ? 'swept' : p.kind === 'out' && why === 'out' && flash ? 'stuck' : p.kind, p.kind === 'in'); if (p.it) A.portGood(sg, p.side, p.it); }); // and its good, on one that takes one
    }
    at(i, () => {
      if (!big && ui.ports) A.ports(sg, c, { time, stuck: why, swept: !!sweptBy(r, i), fed: c.t === 'seller' || c.t === 'lab' || c.t === 'lift' || F.BURNERS[c.t] || F.isDump(c.t) ? fedSides(r, i) : null, ...(c.t === 'split' ? F.splitLinks(cells, r, i) : null) });
      if (ui.ports) A.plainLabel(sg, c); // over the arrows
      if (c.op) A.mode(sg, c.op);
      if (F.isMachine(c.t) && F.masteredAt(c)) A.mastery(sg);
      if (ui.warn) {
        if (F.BURNERS[c.t] && !F.burning(c)) A.starve(sg); // waiting for fuel
        if (c.t === 'buyer' && boostOn(r, i)) A.boost(sg); // a booster in reach, burning: the staffer's mark
        else if (mods[i]) { if (mods[i].by.some(b => !b.flaw && !b.charter)) A.boost(sg); if (mods[i].by.some(b => b.flaw && !b.charter)) A.flawMark(sg); } // a charter's reach is everywhere: no marks
        if (sim.heat && F.heated(cells, sim.heat[r], i)) { if (F.isMachine(c.t)) A.flame(sg); else if (HOT_DULLS.has(c.t)) A.shimmer(sg); } // a heat core's boost, and the labs and sellers its heat dulls
        if (steamy && F.steamDraw(c.t)) { const f = F.steamAt(steamy, i); if (f < 1) A.lowSteam(sg, f <= F.VENT.crawl + 1e-9); } // short of steam
        if ((c.t === 'belt' && c.ins) || (c.t === 'split' && c.ins && c.outs)) A.lock(sg); // set by hand
        if (c.trip) A.tripped(sg, c.trip, time); // stopped by an overloaded grid, with the time left
        else if (why) A.warn(sg, time, why === 'by');
        else if ((c.starved || (big && c.p === null && F.unfedEdges(cells, r, i))) && !c.trip && !rejecting(c) && !refusing(c) && !jammed(c)) A.starve(sg);
        if (refusing(c)) A.wrong(sg, c.oddIt, time);
        else if (jammed(c)) A.wrong(sg, c.fullIt, time);
        else if (rejecting(c)) A.reject(sg, MACHINES[c.t].min, time);
      }
      const fig = ov && ov.badge(c, r, i);
      if (fig) A.badge(sg, fig[0], fig[1]);
    });
  });
  if (ov && ov.over) ov.over(cells, r, (j, f) => at(j, () => f(sg)));
  const sel = ui.sel && ui.sel.r === r ? ui.sel.i : null;
  if (sel !== null && cells[sel] && cells[sel].t === 'staff') {
    const a = S.staff.find(x => x.id === cells[sel].sid);
    const flaw = a && a.flaw && a.flaw.k !== 'wage' ? a.flaw : null; // buildings its flaw reaches show red
    if (a) for (const j of F.reachCells(r, sel, F.staffReach(a))) if (!F.isFixed(cells[j])) {
      const b = cells[F.anchorOf(cells, j)], hit = flaw && b && F.hits(flaw.t, b.t);
      at(j, () => {
        sg.fillStyle = hit ? 'rgba(255,96,72,.34)' : 'rgba(120,255,140,.28)'; sg.fillRect(1, 1, T - 2, T - 2);
        sg.fillStyle = hit ? '#ffd9d2' : '#d9ffd9'; for (const [x, y] of [[2, 2], [T - 4, 2], [2, T - 4], [T - 4, T - 4]]) sg.fillRect(x, y, 2, 2);
      });
    }
  }
  if (sel !== null && cells[sel] && (F.BURNERS[cells[sel].t] || F.isDump(cells[sel].t)) && F.reachOf(S, cells[sel].t)) for (const j of burnerReach(r, sel, cells[sel])) if (!F.isFixed(cells[j])) at(j, () => {
    const hot = cells[sel].t === 'heatcore', dump = F.isDump(cells[sel].t); // a heat core's reach is orange, a waste depot's blue
    sg.fillStyle = hot ? 'rgba(255,140,60,.28)' : dump ? 'rgba(70,140,255,.24)' : 'rgba(120,210,255,.26)'; sg.fillRect(1, 1, T - 2, T - 2);
    sg.fillStyle = hot ? '#ffe2c8' : dump ? '#cfe2ff' : '#d9f4ff'; for (const [x, y] of [[2, 2], [T - 4, 2], [2, T - 4], [T - 4, T - 4]]) sg.fillRect(x, y, 2, 2);
  });
  if (sel !== null && cells[sel] && F.isDump(cells[sel].t)) cells.forEach((c, j) => { // the machines whose waste it takes, framed in blue
    if (!(sweptBy(r, j) || []).includes(sel)) return;
    const [fw, fh] = F.footSize(c.t, c.d);
    at(j, () => { sg.strokeStyle = '#3a8fe8'; sg.lineWidth = 2; sg.strokeRect(1, 1, fw * T - 2, fh * T - 2); });
  });
  const net = sel !== null && steamy && cells[sel] ? (cells[sel].t === 'pipe' ? steamy.net[sel] : steamy.on.get(sel)) : -1;
  if (net >= 0) { // the selected pipe's or building's steam network: its pipes and vents, and what draws on it
    for (let j = 0; j < cells.length; j++) if (steamy.net[j] === net) at(j, () => { sg.fillStyle = 'rgba(200,230,255,.3)'; sg.fillRect(1, 1, T - 2, T - 2); });
    for (const [j, k] of steamy.on) if (k === net && j !== sel) at(j, () => { sg.fillStyle = 'rgba(200,230,255,.14)'; sg.fillRect(1, 1, T - 2, T - 2); });
  }
  if (sel !== null && cells[sel] && (cells[sel].t === 'fixer' || cells[sel].t === 'rebooter')) { // a fixer's (or rebooter's) reach: a square
    const reach = F.fixerStat(S, sim.mods, r, sel).reach, x0 = sel % def.w, y0 = (sel / def.w) | 0;
    for (let j = 0; j < cells.length; j++) {
      const x = j % def.w, y = (j / def.w) | 0;
      if (j === sel || Math.max(Math.abs(x - x0), Math.abs(y - y0)) > reach || F.isFixed(cells[j])) continue;
      at(j, () => { sg.fillStyle = 'rgba(255,210,63,.2)'; sg.fillRect(1, 1, T - 2, T - 2); });
    }
  }
  // Smog over what the air clears hangs over the floor as a brown haze, thicker as the levy grows.
  const haze = F.levy(S);
  if (haze > 0) { sg.fillStyle = `rgba(${A.haze().join(',')},${Math.min(0.38, 0.14 + haze * 0.35).toFixed(3)})`; sg.fillRect(0, 0, scene.width, scene.height); }
  const frameOf = (i, color) => { const c = cells[i], [w, h] = c && F.isBig(c.t) ? F.footSize(c.t, c.d) : [1, 1]; at(i, () => A.brackets(sg, color, w * T, h * T)); };
  if (sel !== null) frameOf(sel, '#ffffff');
  const coached = r === 0 ? coachTile(cells) : -1;
  if (coached >= 0) frameOf(coached, Math.floor(time * 2) % 2 ? '#ffd23f' : '#ffffff');
  for (const mark of [ui.moveFrom, ui.lift]) if (mark && mark.r === r) frameOf(mark.i, '#ffd23f');
  if (ui.area && ui.area.r === r && ui.tool === 'move') { // the selected area: a tint and a dashed gold edge
    const a = ui.area, X = a.x0 * T, Y = a.y0 * T, Wd = (a.x1 - a.x0 + 1) * T, Ht = (a.y1 - a.y0 + 1) * T;
    sg.fillStyle = 'rgba(255,210,63,.16)'; sg.fillRect(X, Y, Wd, Ht);
    sg.fillStyle = '#ffd23f';
    for (let k = 0; k < Wd; k += 6) { sg.fillRect(X + k, Y, 3, 2); sg.fillRect(X + k, Y + Ht - 2, 3, 2); }
    for (let k = 0; k < Ht; k += 6) { sg.fillRect(X, Y + k, 2, 3); sg.fillRect(X + Wd - 2, Y + k, 2, 3); }
  }
  if (ui.stamp && ui.stamp.x !== undefined && ui.tool === 'move') { // a ghost of the blueprint, red where it won't fit
    const st = ui.stamp;
    drawBp(sg, st.bp, st.x, st.y, .6);
    for (const e of st.bp.cells) {
      if (F.bpLocked(S, e)) continue; // needs no room: it won't be built
      for (const [tx, ty] of F.bpTiles(e)) {
        const X = st.x + tx, Y = st.y + ty, inside = X >= 0 && Y >= 0 && X < def.w && Y < def.h;
        if (!inside || cells[Y * def.w + X]) { sg.fillStyle = 'rgba(255,60,40,.45)'; sg.fillRect(X * T, Y * T, T, T); }
      }
    }
  }
  drawHelpers(r, time);
  coins = coins.filter(c => c.r === r && time - c.born < .7);
  for (const c of coins) {
    const age = Math.max(0, time - c.born);
    sg.globalAlpha = Math.max(0, Math.min(1, 1.4 - age * 2));
    A.coin(sg, px(c.i) + 9, Math.round(py(c.i) + 5 - age * 16));
    sg.globalAlpha = 1;
  }
  if (inspectorFloor && inspectorFloor.r === r && inspectorFloor.i === sel) drawInspectorFloor(inspectorFloor);
  present();
}

/* Each fixer's (and rebooter's) helper, where it is on its round (see F.FIXER): home by the shed, on the way, at work on
   a jammed (tripped) machine, or bringing what it took away back. A claw draws the arm it hangs from; a drone flies an arc. */
function drawHelpers(r, time) {
  const def = ROOMS[r], cells = S.rooms[r];
  cells.forEach((c, i) => {
    if (!c || (c.t !== 'fixer' && c.t !== 'rebooter')) return;
    const st = F.fixerStat(S, sim.mods, r, i), tier = st.tier, job = c.job;
    const hx = (i % def.w) * T + T / 2, hy = ((i / def.w) | 0) * T + T / 2;
    let x = hx, y = hy, f = 0, o = { dir: 1 };
    const home = [[hx + 7, hy + 10], [hx + 5, hy - 2], [hx, hy - 6]][tier]; // by the door, folded over the roof, on the roof
    if (job && cells[job.at]) {
      const t = cells[job.at], [fw, fh] = F.isBig(t.t) ? F.footSize(t.t, t.d) : [1, 1];
      const tx = (job.at % def.w) * T + fw * T / 2, ty = ((job.at / def.w) | 0) * T + fh * T / 2 + [9, -1, -4][tier];
      const trip = Math.max(1e-6, job.d / st.speed);
      f = job.ph === 0 ? 1 - job.t / trip : job.ph === 1 ? 1 : job.t / trip;
      f = Math.max(0, Math.min(1, f));
      x = home[0] + (tx - home[0]) * f; y = home[1] + (ty - home[1]) * f;
      if (tier === 2) y -= Math.sin(Math.PI * f) * 10; // a drone flies an arc
      o = { dir: (tx >= home[0]) === (job.ph < 2) ? 1 : -1, moving: job.ph !== 1, work: job.ph === 1, carry: job.ph === 2 ? job.it : null };
    } else [x, y] = home;
    if (tier === 1) A.boom(sg, hx, hy - 7, x, y - 5);
    A.helper(sg, tier, x, y, time, o);
  });
}

/* ================= edits ================= */
let projTimer = null, projJob = null;
function scheduleProject(delay) {
  if (earningsJob) earningsJob.edited = true;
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
  do res = projJob(1); while (!res && performance.now() - start < 4); // one tick at a time: in a big factory five overshot the 4 ms
  if (!res) return;
  projJob = null;
  showProjection(res);
}
function showProjection(res) {
  const prev = ui.proj; ui.proj = res; ui.projN++;
  const d = prev ? res.money - prev.money : 0, e = $('delta');
  if (prev && Math.abs(d) > Math.max(0.05, prev.money * 0.005)) {
    e.textContent = (d > 0 ? '▲ ' : '▼ ') + per(Math.abs(d)); e.className = d > 0 ? 'up' : 'down';
    clearTimeout(e.timer); e.timer = setTimeout(() => { e.textContent = ''; }, 6000);
  }
  hud();
}
function changed() {
  deviceSync.mark();
  sim.refresh(); scheduleProject();
  renderRooms(); renderTools(); renderSheet(); renderContext(); renderInspector(); hud();
}
function result(res) { if (!res.ok) toast(res.err); return res.ok; }

// Does tile j (any part of any building) take goods arriving from `side`? Splitters count as taking from anywhere.
const takes = (r, j, side) => { const c = S.rooms[r][j]; return !!c && (c.t === 'split' || F.takesAt(S.rooms[r], r, j, side)); };
const anySide = t => t === 'lift' || t === 'center' || !!F.BURNERS[t]; // sellers and labs only take goods through their open sides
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
    else if (takes(r, j, opp(d))) score += 3;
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
    return anySide(n.t) || n.t === 'belt' || n.t === 'bridge' || takes(r, j, opp(k)) ? 3 : -1;
  };
  return score(3) > score(1) ? 3 : 1;
}
function buildSpec(r, i, t) {
  if (F.isDoor(t)) { // open side toward a belt that already arrives here, or toward the nearest belt
    const cells = S.rooms[r], fed = fedSides(r, i), near = [3, 0, 1, 2].find(k => { const j = F.nb(r, i, k); return j >= 0 && cells[j] && cells[j].t === 'belt'; });
    return { t, d: ui.dir >= 0 ? ui.dir : fed.length ? fed[0] : near !== undefined ? near : 3 };
  }
  if (F.isBig(t)) { // the tapped tile is the top-left; prefer a facing that fits with its output onto open floor
    const cells = S.rooms[r], order = ui.dir < 0 ? [1, 2, 3, 0] : [ui.dir];
    const score = d => {
      if (!F.fits(cells, r, i, t, d)) return 0;
      const j = F.nb(r, F.outTile(r, i, { t, d }), d);
      return j >= 0 && !F.isFixed(cells[j]) && !F.fits(cells, r, i, t, d).includes(j) ? 2 : 1;
    };
    return { t, d: order.reduce((best, d) => score(d) > score(best) ? d : best, order[0]) };
  }
  const d = ui.dir < 0 ? autoDir(r, i, t) : ui.dir;
  return { t, d, side: F.hasSide(t) ? autoSide(r, i, d) : undefined, ore: S.pick.buyer, min: S.pick.sorter, mode: S.pick.sort };
}

/* ---- belt drawing by dragging ---- */
const dirTo = (r, a, b) => [0, 1, 2, 3].find(d => F.nb(r, a, d) === b);
/* With a piece picked, a tap lays exactly that piece, or reshapes the belt already there. */
function placePiece(i) {
  const r = ui.room, c = S.rooms[r][i], p = ui.piece;
  if (F.isFixed(c)) return;
  if (c && c.t !== 'belt') return select(r, i);
  if (!pieceOk(p, 'belt')) return toast(PIECE_HINT.belt);
  if (!c && !result(F.place(S, r, i, { t: 'belt', d: p.outs[0] }))) return;
  if (result(F.setBelt(S, r, i, p.outs[0], p.ins))) { ui.sel = null; renderInspector(); buzz(); changed(); }
}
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
      if (!F.unlocked(S, 'bridge')) return fail('{Belt/s} can’t cross');
      const goods = src.q.filter(x => x.f === src.q[0].f);
      F.remove(S, r, a);
      const res = F.place(S, r, a, { t: 'bridge', d: 0 });
      if (!res.ok) return fail(res.err);
      if (goods.length) cells[a].lanes[goods[0].f & 1] = goods;
    } else { src.d = dir; delete src.ins; }
  } else if (src && src.t === 'exit') src.d = dir;
  else if (src && st.path.length === 1 && (F.isMaker(src.t) || src.t === 'sorter') && !F.isBig(src.t)) {
    // Once the main output leads somewhere, dragging out of another side aims the second one.
    const turn = (dir - src.d + 4) & 3, front = F.nb(r, a, src.d), served = front >= 0 && cells[front] && !F.isFixed(cells[front]);
    if (served && F.hasSide(src.t) && (turn & 1) && !(src.inRel && src.inRel.includes(turn))) src.side = turn;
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
    if (c && (c.t === 'belt' || c.t === 'exit')) F.turn(S, r, last.i);
    else if (c) { select(r, last.i); return; }
  } else if (st.path.length > 1 && !last.existed && c && c.t === 'belt') {
    // A new line that stops beside a single destination turns into it.
    const j = F.nb(r, last.i, c.d);
    if (j < 0 || !cells[j] || F.isFixed(cells[j])) {
      const from = st.path[st.path.length - 2].i;
      const sinks = [0, 1, 2, 3].filter(d => {
        const k = F.nb(r, last.i, d), t = k >= 0 && k !== from && cells[k];
        return t && (anySide(t.t) || F.isDoor(t.t) || takes(r, k, opp(d)));
      });
      if (sinks.length === 1) c.d = sinks[0];
    }
  }
  // A line drawn up to a seller or lab turns its open side to meet the line, unless another belt already feeds it.
  if (st.path.length > 1) {
    const tipI = c && F.isDoor(c.t) ? st.path[st.path.length - 2].i : last.i, tip = cells[tipI];
    const k = tip && tip.t === 'belt' ? F.nb(r, tipI, tip.d) : -1, door = k >= 0 && cells[k];
    if (door && F.isDoor(door.t) && !door.ins.includes(opp(tip.d)) && !door.ins.some(side => feeds(r, F.nb(r, k, side), opp(side)))) F.faceIntake(S, r, k, opp(tip.d));
  }
  changed();
}
const BELTWORK = new Set(['belt', 'bridge', 'split', 'sorter']); // what the "Belts" eraser takes; the rest are buildings
const erasable = c => ui.eraseFilter === 'all' || (ui.eraseFilter === 'belts') === BELTWORK.has(c.t);
function eraseAt(i) {
  const c = S.rooms[ui.room][F.anchorOf(S.rooms[ui.room], i)];
  if (!c || F.isFixed(c) || !erasable(c)) return;
  if (!result(F.remove(S, ui.room, i))) return;
  buzz();
  ui.sel = null;
  changed();
}
/* Dragging with the pipe tool lays a pipe on every free tile it crosses (Vents). */
function pipeAt(i) {
  if (S.rooms[ui.room][i]) return;
  if (result(F.place(S, ui.room, i, { t: 'pipe', d: 0 }))) { buzz(); changed(); }
}
/* Partitions open with two taps: the first says how much floor it frees and for how much. */
function blastTap(r, i) {
  const b = F.blastArea(S, r, i);
  if (!b) return;
  const key = 'blast:' + r + ':' + Math.min(...b.tiles);
  if (!armed(key)) { buzz(); return toast(`{Blast} open ${b.tiles.length} tiles of {wall} for ${money(b.cost)}? Tap it again.`); }
  if (result(F.blast(S, r, i))) { buzz(); toast(`{Blasted} open ${b.tiles.length} tiles`); changed(); }
}
function select(r, i) {
  ui.draft = null;
  i = F.anchorOf(S.rooms[r], i);
  const c = S.rooms[r][i];
  // Modals: a staffer's first tap shows their reach on the floor; tapping them again opens their window.
  const again = ui.modals && c && c.t === 'staff' && ui.sel && ui.sel.r === r && ui.sel.i === i;
  ui.sel = c && !F.isFixed(c) ? { r, i, open: again } : null;
  renderInspector();
}
const liftDestinations = r => S.rooms.flatMap((cells, k) => F.nextDoor(r, k) && cells.some(c => !c) ? [k] : []); // a plot reaches any room
const roomName = k => F.roomName(S, k);
function startLift(r, i) {
  const rooms = liftDestinations(r), picker = $('lift-picker');
  if (!rooms.length) return toast('No free tiles in adjacent {room/s}');
  const choose = (to, tell = toast) => {
    const cost = F.price(S, 'lift', null, r, to);
    if (S.money < cost) return tell('Need ' + priceText(cost));
    if (picker.open) picker.close();
    goRoom(to, { r, i, to }); buzz();
  };
  if (rooms.length === 1) return choose(rooms[0]);

  const note = el('p', { class: 'note', role: 'status' });
  const choices = rooms.map(to => {
    const cost = F.price(S, 'lift', null, r, to);
    return btn([F.isPlot(to) ? `To ${roomName(to)}` : `To ${to + 1}: ${roomName(to)}`, el('small', {}, priceText(cost))],
      () => choose(to, msg => { note.textContent = tr(msg); }), { class: 'grow', 'data-cost': cost });
  });
  picker.replaceChildren(el('div', { class: 'card' },
    el('h2', { id: 'lift-picker-title' }, '{Build:lift} destination'),
    el('div', { class: 'row' }, choices), note, btn('Cancel', () => picker.close())));
  picker.onclick = e => { if (e.target === picker) picker.close(); };
  hideTip(); picker.showModal(); hud();
}
function tap(i) {
  const r = ui.room, c = S.rooms[r][i];
  if (ui.lift) { // the second tap of a lift: where it comes out
    if (c) return toast('That tile is taken');
    const from = ui.lift, res = F.place(S, from.r, from.i, { t: 'lift', d: 1, to: r, at: i });
    if (!result(res)) return;
    S.rooms[r][i].d = autoDir(r, i, 'belt'); ui.lift = null; buzz(); return changed();
  }
  if (c && c.t === 'partition') return blastTap(r, i);
  if (ui.tool === 'select') return select(r, i);
  if (ui.tool === 'move' && ui.stamp) { // where the blueprint's top-left corner goes
    const W = ROOMS[r].w; ui.stamp.x = i % W; ui.stamp.y = (i / W) | 0; renderContext(); return;
  }
  if (ui.tool === 'move' && ui.area) { ui.area = null; renderContext(); return; }
  if (ui.tool === 'move') {
    if (!ui.moveFrom) { if (c && !F.isFixed(c)) ui.moveFrom = { r, i: F.anchorOf(S.rooms[r], i) }; renderContext(); return; }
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
  if (ui.tool === 'lift') return startLift(r, i);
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
    const building = !ui.lift && (ui.tool === 'belt' || ui.tool === 'erase' || ui.tool === 'pipe');
    gesture.mode = building && gesture.cell >= 0 ? 'draw' : 'pan';
    // With the Move tool, a drag marks out an area (unless a blueprint is being placed: then it looks around).
    if (!ui.lift && ui.tool === 'move' && !ui.stamp && gesture.cell >= 0) {
      gesture.mode = 'area'; ui.moveFrom = null; ui.sel = null; renderInspector();
      ui.area = areaOf(gesture.cell, gesture.cell); renderContext();
    }
    if (gesture.mode === 'draw') {
      if (ui.tool === 'belt') { ui.sel = null; renderInspector(); strokeStart(gesture.cell); }
      else if (ui.tool === 'pipe') { ui.piping = true; pipeAt(gesture.cell); }
      else { ui.erasing = true; eraseAt(gesture.cell); }
    }
  }
  if (gesture.mode === 'pan') {
    const c = camera();
    c.v.x -= (e.clientX - gesture.x) / c.k; c.v.y -= (e.clientY - gesture.y) / c.k;
    gesture.x = e.clientX; gesture.y = e.clientY;
    camera();
  } else if (gesture.mode === 'area') {
    const n = cellAt(e);
    if (n >= 0) { const next = areaOf(gesture.cell, n); if (JSON.stringify(next) !== JSON.stringify(ui.area)) { ui.area = next; renderContext(); } }
  } else if (gesture.mode === 'draw') {
    const n = cellAt(e, true);
    if (n < 0) return;
    if (ui.erasing) eraseAt(n);
    else if (ui.piping) pipeAt(n);
    else if (ui.stroke && ui.stroke.r === ui.room) strokeTo(n);
  }
});
const release = e => {
  if (!pointers.delete(e.pointerId) || !gesture) return;
  if (gesture.mode === 'pinch') { if (!pointers.size) gesture = null; return; }
  if (e.pointerId !== gesture.id) return;
  const done = gesture; gesture = null;
  if (done.mode === 'draw') { strokeEnd(); ui.erasing = false; ui.piping = false; return; }
  if (done.mode === 'area') { buzz(); renderContext(); return; }
  if (done.mode !== 'pending' || e.type !== 'pointerup' || done.cell < 0 || cellAt(e) !== done.cell) return;
  if (!ui.lift && ui.tool === 'belt' && ui.piece) placePiece(done.cell);
  else if (!ui.lift && ui.tool === 'belt') { ui.sel = null; renderInspector(); strokeStart(done.cell); strokeEnd(); }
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
  $('rp').textContent = rp(fmt(S.rp));
  $('rate').textContent = ui.proj ? cash(per(ui.proj.money)) + ' /s' : '…';
  $('rprate').textContent = ui.proj ? per(ui.proj.rp) + ' /s' : '';
  const cells = S.rooms[ui.room], jams = cells.filter(c => c && F.isMaker(c.t) && c.clogged).length;
  const ov = overlay(), cyc = ov && !ov.own ? ov : null, face = cyc || OVERLAYS[0], head = face.head(cells); // Steam has a button of its own
  $('eff').textContent = head; $('ovl').textContent = tr(face.n);
  if ($('overlay-picker').open) for (const [o, live] of pickerHeads) live.textContent = o.head(cells) || '–';
  $('loads').classList.toggle('jam', face.id === 'loads' && jams > 0);
  $('loads').setAttribute('aria-pressed', String(!!cyc));
  $('loads').setAttribute('aria-label', tr(`${cyc ? 'Showing ' + tr(cyc.n).toLowerCase() : 'Show loads'}. ${tr(face.say(head))}, ${jams} blocked. Tap to choose what to show.`));
  const sv = OVERLAYS.find(o => o.id === 'steam'), steamOn = !!ov && ov.id === 'steam', sh = sv.show() ? sv.head(cells) : ''; // Steam has a button of its own
  $('steamv').hidden = !sv.show(); $('steamh').textContent = sh; $('steamn').textContent = tr(sv.n); $('steamv').setAttribute('aria-pressed', String(steamOn));
  $('steamv').setAttribute('aria-label', tr(`${steamOn ? 'Showing {steam}' : 'Show {steam}'}. ${tr(sv.say(sh))}.`));
  const lg = $('legend'), items = ov && ov.legend ? ov.legend(cells) : null, sig = items ? JSON.stringify(items) : '';
  if (lg.dataset.sig !== sig) {
    lg.dataset.sig = sig; lg.hidden = !items;
    // Each is a switch (a tap on the legend must not reach the floor under it); the touch handlers there swallow clicks, so a tap acts on pointerdown and a keyboard press on click.
    lg.replaceChildren(...(items || []).map(([ink, n, name, count, on, flip]) => {
      const b = el('button', { type: 'button', class: on === false ? 'off' : '', 'aria-pressed': String(on !== false) }, el('i', { style: `background:${ink}` }, n), `${name} ${count}`);
      b.addEventListener('pointerdown', e => { e.stopPropagation(); flip(); });
      b.addEventListener('click', e => { if (e.detail === 0) flip(); });
      return b;
    }));
  }
  for (const b of document.querySelectorAll('[data-cost]')) {
    const poor = S.money < +b.dataset.cost;
    b.classList.toggle('poor', poor);
    if (b.dataset.act === 'tune-max') b.disabled = poor;
  }
  for (const b of document.querySelectorAll('[data-rp]')) b.classList.toggle('poor', S.rp < +b.dataset.rp);
  const stopped = ui.paused || F.held(S); // a run with Charters on waits for its first pick
  $('pausebar').hidden = !stopped; $('app').classList.toggle('paused', stopped);
  $('undo').disabled = !ui.undo.length; $('undon').textContent = ui.undo.length || '';
  $('redo').disabled = !ui.redo.length; $('redon').textContent = ui.redo.length || '';
  // Jams: a count on the paused row's button for this room, and a red mark on every room that has one.
  const here = F.jamsIn(S, ui.room).length;
  $('unjam').disabled = !here; $('unjamn').textContent = here || ''; $('unjam').setAttribute('aria-label', tr(`Clear jams in this {room} (${here})`));
  const sale = F.roomShown(S) ? F.roomCount(S) : 0; // rooms are bought in the Journal: say so as each goes on sale
  if (sale > ui.saleTold) { ui.saleTold = sale; if (ui.panel !== 'journal') ui.jping = true; toast(`The ${ROOMS[sale].n} is for sale: see {Room/s} in the {tab:journal}`); }
  const fold = $('rooms').querySelector('.roompick'); // the rooms dropdown: marked if any room has a jam
  if (fold) fold.classList.toggle('jammed', ui.warn && S.rooms.some((_, k) => F.jamsIn(S, k).length > 0));
  $('redo').setAttribute('aria-label', tr(`Redo (${ui.redo.length})`));
  $('undo').setAttribute('aria-label', tr(`Undo (${ui.undo.length} of ${F.undoCap(S)})`));
  smogMeter(); powerMeter();
  if (F.canPrestige(S) && !S.told.prestige) { // the first time the Hangar is owned in a run
    S.told.prestige = 1;
    if (F.counts(S)) { ui.jping = true; toast(`This run counts: starting over (in the {tab:journal}) takes you to prestige ${F.level(S) + 1}, faster, with one more {pressure} to choose.`); }
  }
  $('rpstat').hidden = !researching();
  // The boost at work: a golden one's x7 runs over a normal one's x3, whose time waits underneath.
  const bx = $('boosts'), on = [['rush', 'Rush'], ['spark', 'Spark']].filter(([k]) => F.crateBoost(S.box, k) > 1);
  bx.hidden = !on.length;
  if (on.length) bx.replaceChildren(...on.map(([k, n]) => el('span', {}, `${tr(n)} ×${F.crateBoost(S.box, k)} ${clockText(S.box[S.box['g' + k] > 0 ? 'g' + k : k])}`)));
  const sp = +F.topSpeed(S, ui.speed).toFixed(1), free = F.freeFast(S); // what it really runs at, under the cap
  $('speedx').textContent = (sp === 0.5 ? '½' : sp) + '×';
  $('warpleft').textContent = DEV ? 'dev' : tr(free ? 'free' : 'speed');
  $('speed').setAttribute('aria-label', tr(`Game speed ${sp} times${free ? '. 2 times is free' : ''}`));
  renderEarnings();
  const wb = $('warpbtn');
  wb.disabled = !!S.earnings;
  wb.hidden = S.warp < 1; // the banked warp, to spend as a skip ahead
  if (!wb.hidden) wb.replaceChildren(el('b', {}, '»'), warpText(S.warp)), wb.setAttribute('aria-label', tr(`${warpText(S.warp)} of {warp} banked: skip ahead`));
  if (free && !S.told.fast && !DEV) { S.told.fast = 1; toast(`2× speed is free until you buy the ${ROOMS[F.FAST.rooms - 1].n}: tap the speed button`); }
  $('pausex').textContent = stopped ? '▶' : '⏸';
  $('warnoff').hidden = ui.warn;
  $('pause').setAttribute('aria-pressed', String(stopped));
  $('pause').setAttribute('aria-label', tr(stopped ? 'Resume' : 'Pause'));
  const ready = F.ideas(S).some(t => F.ideaState(S, t) === 'open' && S.rp >= F.ideaCost(S, t));
  const tab = $('tabs').querySelector('[data-tab="research"]');
  if (tab) tab.classList.toggle('ping', ready);
  const log = $('tabs').querySelector('[data-tab="journal"]');
  if (log) { log.classList.toggle('ping', ui.jping); charterFlags(log); }
  const sub = $('ptabs').querySelector('[data-tab="charters"]');
  if (sub) charterFlags(sub);
}
/* Smog as a share of what the air of the rooms clears, and the levy it takes, on the meter in the rooms bar. */
function smogMeter() {
  const m = $('smog');
  if (!m) return;
  const clear = F.clearing(S, sim.B, roomNow()), share = Math.max(0, S.smog) / clear, L = F.levyOf(Math.max(0, S.smog), clear);
  $('smogx').textContent = pct(share); $('smogl').textContent = tr(L > 0 ? ' {smog} · {levy} ' + pct(L) : ' {smog}');
  m.classList.toggle('over', L > 0); m.classList.toggle('near', !L && share > 0.85);
  m.setAttribute('aria-label', tr(`{Smog} at ${pct(share)} of what the {air} clears${L > 0 ? `, taking ${pct(L)} of sales` : ''}. Tap for details`));
}
/* Power: what the floor has against what it draws, and the brownout when it falls short. */
function powerMeter() {
  const m = $('pow');
  if (!m) return;
  const have = F.supplied(S, roomNow()), want = S.pw.use, v = F.voltage(S, roomNow());
  const down = S.rooms.reduce((n, cells, r) => n + F.tripsIn(S, r).length, 0); // tripped, every room
  $('powx').textContent = '⚡' + pct(want > 0 ? Math.min(9.99, have / want) : 1);
  $('powl').textContent = tr((v < 1 ? ' {brownout}' : ' {power}') + (down ? ` · ${down} {tripped}` : ''));
  m.classList.toggle('over', v < 1 || down > 0); m.classList.toggle('near', v >= 1 && !down && want > have * 0.85);
  m.setAttribute('aria-label', tr(`{Power}: ${per(have)} {kW} for ${per(want)} {kW} drawn${v < 1 ? `, everything at ${pct(v)} speed` : ''}${down ? `, ${down} {tripped}` : ''}. Tap for details`));
}
function powerTip() {
  const v = F.voltage(S, roomNow()), plants = Math.max(0, S.pw.gen);
  toggleTip($('pow'), `Your {floor} draws ${per(S.pw.use)} {kW}. The {mains} {mainsgive} ${per(F.mains(S, roomNow()))} {kW} and your {generator/s} and {panel/s} ${per(plants)} {kW}. ` +
    (v < 1 ? `That is not enough, so everything that draws {power} runs at ${pct(v)} of its speed, and ${tripRate(v)} ` : 'That is enough to run everything at full speed. ') +
    `{Purchaser/s} and {machine/s} draw {power} while they work: ${gerund('smelt', 1)} 2 {kW}, ${gerund('parts', 1)} 1, ${gerund('combine', 1)} 1.5, ${gerund('assemble', 1)} 3, {purchaser/a} 0.5. ` +
    `{Build:solar/s} make 2 {kW} each; {generator/s}, in three tiers, ${F.PLANT_KINDS.map(t => F.PLANTS[t].kw).join(', ')} {kW} while they burn, more for each one touching them${F.mech(S, 'pollution') ? ', and {smog}' : ''}. Every {room} adds {mains}. ` +
    `${title('power:all', true)} {onstaff} cut what the buildings around them draw, and ${FW.article(title('mains:room'))} raises the {mains} of their {room}.`);
}
const mmss = t => { t = Math.ceil(t); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
/* How often something trips at this voltage (see F.TRIP), as a sentence's end. */
const tripRate = v => `over by ${pct(F.overload(v))}, {trip/a} stops something about every ${Math.round(F.TRIP.every / F.overload(v))} s for ${F.TRIP.time / 60} minutes unless you {reboot} it.`;
function smogTip() {
  const clear = F.clearing(S, sim.B, roomNow()), made = Math.max(0, S.smog), L = F.levyOf(made, clear);
  toggleTip($('smog'), `Your {factory} makes ${per(made)} {smog} a second and the {air} of your {room/s} clears ${per(clear)} (${pct(made / clear)}). ` +
    `Each 10% over takes 5% of every sale, up to 90%${L > 0 ? `: now ${pct(L)}` : ''}. ` +
    `{Purchaser/s} and {machine/s} make {smog} while they work, {smelter/s} most; each good sold makes a little, and dumped {item:slag/l} or {item:scrap/l} a lot. ` +
    `{Machine:recycler/s}, {machine:crusher/sl} and {machine:fluxmill/sl} take {smog} out, ${F.OPS.clean.n} mode halves {machine/a}'s, {build:scrubber/sl} (three tiers) cut it in the square around them, and every {room} adds {air}. ` +
    `${title('smog:all', true)} {onstaff} cut the {smog} of the buildings around them, and ${FW.article(title('air:room'))} clears more in their {room}.`);
}
const warpText = sec => sec < 60 ? Math.ceil(sec) + unit('s') : span(sec);
/* ---- overlays: the Loads button opens a menu of them ---- */
// Each puts one figure on every building it applies to, with a headline for the room on the button. A mechanic that
// gives every building a figure of its own (power, wear, rust) adds an entry; `show` keeps it out of the cycle until
// it applies to this run. `tint`, if any, shades tiles under the figures.
const OK_INK = '#8dff96', MID_INK = '#ffd23f', BAD_INK = '#ff8066', COOL_INK = '#8fd8ff';
const mean = xs => xs.length ? xs.reduce((t, x) => t + x, 0) / xs.length : 0; // none: no smog or draw, which is good
const smogFig = n => Math.abs(n) >= 9.95 ? String(Math.round(n)) : n.toFixed(1);
const lostFig = n => n < 0.05 ? '0.0' : '-' + smogFig(n); // purity points lost
// What staff can affect, by type: each gets a colour and a number, which the legend over the floor explains.
const TYPES = [['buyer', '#ffb454'], ['smelt', '#ff6b5e'], ['parts', '#ffd23f'], ['combine', '#6bd96b'], ['assemble', '#5ec8ff'],
  ['seller', '#c78bff'], ['lab', '#ff8fd0'], ['belt', '#aab4bc'], ['fixer', '#ffffff'], ['pipe', '#8fd8ff']];
const typeOf = t => TYPES.findIndex(([k]) => F.hits(k, t));
/* The types the Types figure shows: the ones picked in the legend that this room has, or all of them when none are. */
const typeOn = cells => {
  const here = new Set(cells.map(c => c ? typeOf(c.t) : -1)), picked = [...ui.types].filter(k => here.has(k));
  return ui.typeOn = picked.length ? new Set(picked) : null;
};
const typeShown = k => k >= 0 && (!ui.typeOn || ui.typeOn.has(k));
const tuned = c => F.tuneOpen(S, c.t) || !!F.levelOf(c); // a machine that can be tuned, or has been
const NET_INKS = ['#63ecc9', '#8fd8ff', '#ffd23f', '#ff8fb0', '#b48cff', '#9be15d', '#ffb05a', '#e0e4ea']; // steam networks, in turn
const OVERLAYS = [
  { id: 'loads', n: 'Loads', show: () => true,
    head: (cells, r = ui.room) => { const f = F.roomFlow(S, r); return f.n ? f.load + '%' : ''; }, // machines only, as Flawless counts it
    tone: (cells, r) => { const f = F.roomFlow(S, r); return f.load >= 85 ? OK_INK : f.load >= 50 ? MID_INK : BAD_INK; },
    say: head => `{Room} efficiency ${head || 'unknown'}`,
    badge: c => F.isMaker(c.t) ? [pct(F.load(c)), F.load(c) >= .85 ? OK_INK : c.clogged ? BAD_INK : MID_INK] : null },
  { id: 'types', n: 'Types', show: () => true,
    head: cells => { typeOn(cells); return String(cells.filter(c => c && typeShown(typeOf(c.t))).length); },
    say: head => `${head} buildings {staff} can affect in this {room}, by type`,
    badge: c => { const k = typeOf(c.t); return typeShown(k) ? [String(k + 1), TYPES[k][1]] : null; },
    tint: (cells, r, paint) => { // a wash over every tile of each building, in its type's colour
      typeOn(cells);
      cells.forEach((_, j) => {
        const a = cells[F.anchorOf(cells, j)], k = a && !F.isFixed(a) ? typeOf(a.t) : -1;
        if (typeShown(k)) paint(j, TYPES[k][1] + '50');
      });
    },
    // Tap a type to show only it (and any others tapped); tap again to let it go.
    legend: cells => {
      typeOn(cells);
      return TYPES.map(([k, ink], n) => [ink, n + 1, FW.upperFirst(tr(k === 'fixer' ? '{Build:fixer/s}' : targetName(k))), cells.filter(c => c && typeOf(c.t) === n).length,
        !ui.typeOn || ui.typeOn.has(n), () => { ui.types.has(n) ? ui.types.delete(n) : ui.types.add(n); hud(); }]).filter(x => x[3]);
    } },
  { id: 'tune', n: 'Tune', show: () => Object.keys(MACHINES).some(k => F.tuneOpen(S, k) || S.tune[k]),
    head: cells => {
      const m = cells.filter(c => c && F.isMachine(c.t) && tuned(c)), max = F.tuneMax(S);
      return m.length ? pct(m.reduce((n, c) => n + F.activeTune(c), 0) / m.length / max) : '';
    },
    say: head => `{Machine/s} in this {room} are tuned ${head || 'nowhere'} of the way, on average`,
    tone: cells => { const x = mean(cells.filter(c => c && F.isMachine(c.t) && tuned(c)).map(c => F.activeTune(c) / F.tuneMax(S))); return x >= 1 ? OK_INK : x >= 0.5 ? COOL_INK : MID_INK; },
    badge: c => { // the level each is running at: grey untuned, up to green at the top
      if (!F.isMachine(c.t) || !tuned(c)) return null;
      const n = F.activeTune(c), share = n / F.tuneMax(S);
      return [String(n), !n ? '#8a949b' : share >= 1 ? OK_INK : share >= 0.5 ? COOL_INK : MID_INK];
    } },
  { id: 'smog', n: '{Smog}', show: () => F.mech(S, 'pollution'),
    head: cells => smogFig(cells.reduce((t, c) => t + (c && c.sm || 0), 0)),
    say: head => `This {room} makes ${head} {smog} a second`,
    tone: cells => { const x = mean(cells.filter(c => c && c.sm).map(c => c.sm)); return x < 0 ? COOL_INK : x < 0.3 ? OK_INK : x < 0.8 ? MID_INK : BAD_INK; }, // as one building's badge, on the average
    badge: c => { // every building that can make smog shows a figure, idle ones 0.0
      if (!(F.isMaker(c.t) || ['seller', 'bigsell', 'lab', 'biglab', 'center'].includes(c.t))) return null;
      const n = Math.abs(c.sm || 0) < 0.05 ? 0 : c.sm;
      return [smogFig(n), n < 0 ? COOL_INK : n < 0.3 ? OK_INK : n < 0.8 ? MID_INK : BAD_INK];
    },
    tint: (cells, r, paint) => { // the tiles a burning scrubber is cutting, so gaps in the cover show
      const done = new Set();
      cells.forEach((c, i) => { if (F.scrubbing(c)) for (const j of F.reachCells(r, i, F.reachOf(S, c.t))) if (!done.has(j) && !F.isFixed(cells[j])) { done.add(j); paint(j, 'rgba(120,210,255,.2)'); } });
    } },
  { id: 'power', n: '{Power}', show: () => F.mech(S, 'power'),
    head: cells => per(Math.max(0, cells.reduce((t, c) => t + (c && c.pk > 0 ? c.pk : 0), 0))),
    say: head => `This {room} draws ${head} {kW}`,
    tone: cells => { const x = mean(cells.filter(c => c && c.pk > 0).map(c => c.pk)); return x < 1 ? OK_INK : x < 2.5 ? MID_INK : BAD_INK; },
    badge: c => { // what each building draws (kW), and what plants make as +kW
      if (!(F.isMaker(c.t) || F.BURNERS[c.t] || c.t === 'solar')) return null;
      const n = Math.abs(c.pk || 0) < 0.05 ? 0 : c.pk;
      return n < 0 ? ['+' + smogFig(-n), COOL_INK] : [smogFig(n), n < 1 ? OK_INK : n < 2.5 ? MID_INK : BAD_INK];
    } },
  { id: 'wear', n: '{Wear}', show: () => F.mech(S, 'wear'),
    head: cells => { const m = cells.filter(c => c && F.isMachine(c.t)); return m.length ? pct(m.reduce((t, c) => t + F.wearOf(c), 0) / m.length) : ''; },
    say: head => `{Machine/s} in this {room} are ${head || 'not'} {worn} on average`,
    tone: cells => { const x = mean(cells.filter(c => c && F.isMachine(c.t)).map(F.wearOf)); return x < 0.25 ? OK_INK : x < 0.75 ? MID_INK : BAD_INK; },
    badge: c => F.isMachine(c.t) ? [pct(F.wearOf(c)), F.wearOf(c) < 0.25 ? OK_INK : F.wearOf(c) < 0.75 ? MID_INK : BAD_INK] : null,
    tint: (cells, r, paint) => { // the tiles a working depot keeps in repair
      const done = new Set(), reach = F.reachOf(S, 'depot');
      cells.forEach((c, i) => { if (c && c.t === 'depot' && F.burning(c)) for (const j of F.reachCells(r, i, reach)) if (!done.has(j) && !F.isFixed(cells[j])) { done.add(j); paint(j, 'rgba(255,210,63,.22)'); } });
    } },
  { id: 'steam', n: '{Steam}', own: true, show: () => F.mech(S, 'vents'), // its own button, not in the Loads cycle
    head: (cells, r = ui.room) => { // the average speed steam lets this room's machines run at
      const st = sim.steam && sim.steam[r]; if (!st || !st.on.size) return '';
      let n = 0; for (const i of st.on.keys()) n += F.steamAt(st, i); return pct(n / st.on.size);
    },
    say: head => head ? `{Machine/s} in this {room} run at ${head} of their speed on {steam}, on average` : 'Nothing in this {room} draws {steam}',
    tone: (cells, r) => { const st = sim.steam[r], x = mean([...st.on.keys()].map(i => F.steamAt(st, i))); return x >= 1 ? COOL_INK : x > F.VENT.crawl + 1e-9 ? MID_INK : BAD_INK; }, // only asked when head found some
    badge: (c, r, i) => { // the steam each machine takes of what it draws, blue in full, red at the crawl; each pipe's steam
      const st = sim.steam && sim.steam[r]; if (st && c.t === 'pipe' && st.net[i] >= 0 && (ui.netOn === null || ui.netOn === st.net[i])) return [st.p[i] < 10 ? st.p[i].toFixed(1) : String(Math.round(st.p[i])), st.p[i] > 0 ? '#8fd8ff' : BAD_INK];
      if (!st || !st.on.has(i)) return null;
      const f = F.steamAt(st, i), short = n => String(n >= 10 ? Math.round(n) : Math.round(n * 10) / 10);
      return [`${short(st.got.get(i) || 0)}/${short(st.want.get(i))}`, f >= 1 ? '#8fd8ff' : f > F.VENT.crawl + 1e-9 ? MID_INK : BAD_INK];
    },
    tint: (cells, r, paint) => { // each network in its own colour, the machines on it washed lighter; machines on none, red
      const st = sim.steam && sim.steam[r]; if (!st) return;
      const ink = k => NET_INKS[k % NET_INKS.length], shown = k => ui.netOn === null || ui.netOn === k;
      st.net.forEach((k, j) => { if (k >= 0 && shown(k)) paint(j, ink(k) + '66'); });
      for (const [i, k] of [...st.on, ...st.cond]) if (k < 0 ? ui.netOn === null : shown(k)) for (const j of F.tilesOf(r, i, cells[i])) paint(j, k < 0 ? 'rgba(255,96,72,.3)' : ink(k) + '30');
    },
    // Which way steam flows: an arrow on each tile's edge toward each tile it feeds.
    over: (cells, r, draw) => {
      const st = sim.steam && sim.steam[r]; if (!st) return;
      for (const [j, ks] of st.kids) if (ui.netOn === null || ui.netOn === st.net[j]) for (const m of ks) for (let d = 0; d < 4; d++) if (F.nb(r, j, d) === m) draw(j, g => A.steamArrow(g, d));
    },
    // A network each: what it gives and is asked for, and the speed it runs at. Tap one to show only it.
    legend: () => {
      const st = sim.steam && sim.steam[ui.room]; if (!st || !st.nets.length) return null;
      if (ui.netOn !== null && ui.netOn >= st.nets.length) ui.netOn = null;
      return st.nets.map((n, k) => [NET_INKS[k % NET_INKS.length], k + 1, tr(`Gives ${per(n.S)}, asked ${per(n.D)}:`), pct(n.f), ui.netOn === null || ui.netOn === k,
        () => { ui.netOn = ui.netOn === k ? null : k; hud(); }]);
    } },
  { id: 'rust', n: '{Rust}', show: () => F.mech(S, 'rust'),
    head: cells => { const m = cells.filter(c => c && c.rl !== undefined); return m.length ? lostFig(m.reduce((t, c) => t + c.rl, 0) / m.length) : ''; },
    say: head => head ? `Goods reach buildings in this {room} ${head.replace('-', '')} points less {pure} on average` : 'Nothing has arrived anywhere yet',
    tone: cells => { const x = mean(cells.filter(c => c && c.rl !== undefined).map(c => c.rl)); return x < 0.5 ? OK_INK : x < 2 ? MID_INK : BAD_INK; },
    badge: c => c.rl === undefined ? null : [lostFig(c.rl), c.rl < 0.5 ? OK_INK : c.rl < 2 ? MID_INK : BAD_INK] },
];
const overlay = () => OVERLAYS.find(o => o.id === ui.overlay && o.show()) || null;
/* The Loads button opens this menu: Basic (no figures), Clean (no figures, arrows or warnings), and one row per figure
   with its number for this room, live while the menu is open (hud refreshes it). The list scrolls if it runs long. */
let pickerHeads = [];
function overlayPicker() {
  const picker = $('overlay-picker');
  if (picker.open) return;
  const pick = (id, bare) => { // bare: Basic puts arrows and warnings back, Clean takes them away; a figure leaves them as they are
    if (bare !== undefined) { setting('ports', !bare); setting('warn', !bare); }
    ui.overlay = id; picker.close(); buzz(); hud();
  };
  const row = (label, on, go, live) => el('button', { type: 'button', 'aria-pressed': String(on), onclick: go }, el('span', {}, label), live);
  const none = !overlay(), shown = OVERLAYS.filter(o => o.show() && !o.own); // Steam has a button of its own
  pickerHeads = shown.map(o => [o, el('b', { class: 'live' })]);
  picker.replaceChildren(el('div', { class: 'card' },
    el('h2', { id: 'overlay-picker-title' }, 'Show on the {floor}'),
    el('div', { class: 'col' },
      row('Basic', none && (ui.ports || ui.warn), () => pick(null, false)),
      row('Clean', none && !ui.ports && !ui.warn, () => pick(null, true)),
      ...pickerHeads.map(([o, live]) => row(o.n, ui.overlay === o.id, () => pick(o.id), live))),
    btn('Cancel', () => picker.close())));
  picker.onclick = e => { if (e.target === picker) picker.close(); };
  hideTip(); picker.showModal(); hud();
}
/* Half speed is always there; 2x joins it while it's free (F.freeFast).
   The dev build goes up to 10x, free. Every one is trimmed to the 15x cap on the whole clock (F.topSpeed). */
const DEV_SPEEDS = [0.5, 1, 2, 5, 10];
function cycleSpeed() {
  const steps = DEV ? DEV_SPEEDS : F.freeFast(S) ? [0.5, 1, 2] : [0.5, 1];
  ui.speed = steps[(steps.indexOf(ui.speed) + 1) % steps.length] || 1;
  buzz(); hud();
}
function togglePause() {
  if (F.held(S)) { toCharters(); return toast('Pick {charter/a} to start the {factory}'); }
  ui.paused = !ui.paused; buzz(); hud(); toast(ui.paused ? 'Paused: you can still build and undo' : 'Running'); }
const researching = () => F.feature(S, 'labs') || Object.keys(S.research).length > 0;
function armed(key) { // two-tap confirmation for anything that can't be undone
  if (ui.arm === key) { ui.arm = null; return true; }
  ui.arm = key; setTimeout(() => { if (ui.arm === key) { ui.arm = null; renderRooms(); renderPanel(); } }, 3000);
  return false;
}
function goRoom(k, lift = null) {
  ui.room = k; ui.sel = null; ui.stroke = null; ui.lift = lift; ui.area = null;
  if (ui.stamp) ui.stamp.x = undefined; // a blueprint can go in any room
  renderRooms(); renderContext(); renderInspector(); hud();
}
/* The rooms bar: the run's chips, then a dropdown naming the room in view, which opens the room picker. */
function roomBar() {
  const kids = [btn(`${roomName(ui.room)} ▾`, roomPicker, { class: 'roompick', 'aria-label': `{Room/s}: in the ${roomName(ui.room)}`, 'aria-haspopup': 'dialog' })];
  if (F.mech(S, 'pollution')) kids.unshift(btn([el('b', { id: 'smogx' }), el('span', { id: 'smogl' })], smogTip, { id: 'smog', class: 'smog' }));
  if (F.mech(S, 'power')) kids.unshift(btn([el('b', { id: 'powx' }), el('span', { id: 'powl' })], powerTip, { id: 'pow', class: 'smog' }));
  if (F.level(S)) kids.unshift(btn('P' + F.level(S), () => toast(runName()), { class: 'lvl', 'aria-label': tr(runName()) })); // this run's level and pressures
  return kids;
}
function renderRooms() {
  $('rooms').replaceChildren(...roomBar(), $('tray')); // the banked warp and the crate boosts sit at the bar's right end
}
function buyNextRoom() {
  const was = F.freeFast(S);
  const res = F.buyRoom(S);
  if (!result(res)) return;
  $('modal').hidden = true;
  goRoom(res.r); changed();
  if (was && !F.freeFast(S)) { // the Foundry ends the free 2x
    ui.speed = Math.min(ui.speed, 1);
    toast('Free 2× ends here'); hud();
  }
}
/* A room's plan at art size, in the look in use: its floor and walls, with the pillars and partitions it comes with. */
function roomPlan(k) {
  const def = ROOMS[k], c = el('canvas', { width: def.w * T, height: def.h * T, class: 'plan', role: 'img', 'aria-label': tr(`Plan of the ${def.n}`) });
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false; g.drawImage(A.floor(k), 0, 0);
  F.emptyRoom(k).forEach((x, i) => { if (x && x.t !== 'wall') { g.save(); g.translate((i % def.w) * T, ((i / def.w) | 0) * T); A.tile(g, x, {}); g.restore(); } });
  return c;
}
function buyPlot(k) {
  const res = F.buyPlot(S, ROOMS[k].plot);
  if (!result(res)) return;
  $('modal').hidden = true;
  goRoom(res.r); changed();
}
/* The card shown before buying the next room or a plot: its plan, size and price. The rooms after the next stay a surprise. */
function roomPreview(k) {
  const m = $('modal'), close = () => { m.hidden = true; m.onclick = null; }, def = ROOMS[k];
  const cost = F.roomCost(S, k), plan = def.plan.join(''), count = ch => plan.split(ch).length - 1, open = count('.'), walled = count('=');
  const facts = [`${def.w}×${def.h} · ${open} tiles of {floor}`];
  if (F.isPlot(k)) facts.push(`An open copy of the ${ROOMS[def.plot].n}: nothing to {blast}`);
  if (walled) facts.push(`${walled} more behind {partition/s} to {blast} open`);
  if (def.outdoor && F.mech(S, 'pollution')) facts.push('Open air: clears {smog} twice as fast');
  m.replaceChildren(el('div', { class: 'card room-preview', role: 'dialog', 'aria-label': tr(def.n) },
    el('h2', {}, def.n), roomPlan(k), ...facts.map(f => el('div', { class: 'dim' }, f)),
    el('div', { class: 'row' }, btn(`Buy for ${money(cost)}`, F.isPlot(k) ? () => buyPlot(k) : buyNextRoom, { class: 'primary', disabled: S.money < cost, 'data-cost': cost }), btn('Close', close))));
  m.onclick = e => { if (e.target === m) close(); };
  m.hidden = false;
}
/* The room picker: every room owned, with its jam mark. Rooms are bought in the Journal. */
function roomPicker() {
  const m = $('modal'), close = () => { m.hidden = true; m.onclick = null; };
  const rows = S.rooms.flatMap((cells, k) => {
    if (!cells.length) return []; // [] holds a place not owned
    const n = F.jamsIn(S, k).length, b = btn(roomName(k), () => { close(); goRoom(k); }, { 'aria-pressed': String(k === ui.room), 'data-room': k });
    b.classList.toggle('jammed', ui.warn && n > 0); if (ui.warn && n) b.title = tr(`${n} jammed`);
    return [b];
  });
  m.replaceChildren(el('div', { class: 'card rooms-pick', role: 'dialog', 'aria-label': tr('{Room/s}') }, el('h2', {}, '{Room/s}'), ...rows, btn('Close', close)));
  m.onclick = e => { if (e.target === m) close(); }; // a tap beside the card closes it
  m.hidden = false;
}
/* Why a purchaser or machine runs at the speed it does: every factor the tick multiplies, from sim.speedParts. */
function speedInfo(c, r, i) {
  const m = $('modal'), close = () => { m.hidden = true; m.onclick = null; }, buyer = c.t === 'buyer';
  const parts = sim.speedParts(r, i), base = buyer ? 1 : F.makes(MACHINES[c.t]) / MACHINES[c.t].t;
  const signed = x => x >= 0 ? `+${pct(x)}` : `−${pct(-x)}`;
  const label = p => {
    switch (p.k) {
      case 'upgrade': return `${F.REPEAT.find(u => u.id === p.id).n}, level ${p.lvl}`;
      case 'prestige': return `Prestige ${p.lvl}`;
      case 'penalty': return '{Charter} penalty';
      case 'tune': return `Tuning level ${p.lvl}`;
      case 'bonus': return '{Research} and achievements';
      case 'staff': return 'Staff and {charter}';
      case 'set': return 'Full set of {plot/s}';
      case 'mode': return `Mode: ${F.OPS[p.op].n}`;
      case 'power': return 'Short of {power}';
      case 'boost': return '{Build:booster/s} in reach';
      case 'steam': return 'Short of {steam}';
      case 'heat': return '{Build:heatcore}';
      case 'wear': return '{Wear}';
    }
  };
  const source = f => f.research ? `{research:${f.research}}` : f.mile ? F.MILESTONES.find(x => x.id === f.mile).n
    : f.charter ? ['{Charter}: ', F.clauseText(f.charter)] : [FW.staffName(f.name), f.room ? ', whole {room}' : ''];
  const rows = parts.flatMap(p => [el('div', { class: 'row' }, el('span', { class: 'grow' }, label(p)), el('b', { class: p.x < 1 ? 'bad' : '' }, signed(p.x - 1))),
    ...(p.from || []).map(f => el('p', { class: 'dim' }, '· ', source(f), ` ${signed(f.m)}`))]);
  const now = base * parts.reduce((n, p) => n * p.x, 1);
  m.replaceChildren(el('div', { class: 'card', role: 'dialog', 'aria-label': tr('Why it runs at this speed') },
    el('h2', {}, 'Why it runs at this speed'),
    el('div', { class: 'row' }, el('span', { class: 'grow' }, 'Base'), el('b', {}, `${per(base)} /s`)),
    ...rows,
    el('div', { class: 'row' }, el('span', { class: 'grow' }, 'Now'), el('b', {}, `${per(now)} /s`)),
    !parts.length && el('p', { class: 'dim' }, 'Nothing speeds it up or slows it down yet.'),
    el('div', { class: 'row' }, btn('Close', close))));
  m.onclick = e => { if (e.target === m) close(); };
  m.hidden = false;
}
/* What applies to one room alone: a full set of its plots, whole-room staff, the charter's clauses on it, open air. */
function roomMods(r) {
  const def = ROOMS[r], good = [], bad = [], add = (x, text) => (x < 0 ? bad : good).push(text);
  if (F.setOn(S, r)) {
    good.push(`Full set of {plot/s}: +${pct(F.PLOT_SET)} speed for {machine/s}, {purchaser/s} and {belt/s}`);
    good.push('Full set of {plot/s}: +1 good on each {belt} tile');
  }
  const lead = (sim.mods[r] || []).map(t => t && t.by.find(b => b.room && b.k === 'speed')).find(Boolean);
  if (lead) add(lead.m, [`+${pct(lead.m)} speed for {purchaser/s} and {machine/s}`, ' (', FW.staffName(lead.name), ')']);
  const R = sim.mods.room && sim.mods.room[r];
  if (R) for (const b of R.by) add(b.m, [FW.upperFirst(tr(perkWords({ k: b.k, t: 'room', m: b.m }))), ' (', FW.staffName(b.name), ')']);
  for (const cl of F.charterNow(S)) if (cl.t === 'room:' + r) add(cl.m, ['{Charter}: ', F.clauseText(cl)]); // apart, so each is translated whole
  if (def.outdoor && F.mech(S, 'pollution')) good.push('Outdoors: the {air} clears {smog} twice as fast');
  return { good, bad };
}
function roomInfo(r) {
  const m = $('modal'), close = () => { m.hidden = true; m.onclick = null; }, def = ROOMS[r], { good, bad } = roomMods(r);
  const list = (head, xs, cls) => xs.length ? [el('h3', {}, head), ...xs.map(x => el('p', { class: cls }, x))] : [];
  m.replaceChildren(el('div', { class: 'card', role: 'dialog', 'aria-label': tr(roomName(r)) },
    el('h2', {}, roomName(r)),
    el('p', { class: 'dim' }, F.isPlot(r) ? `${def.w}×${def.h}, all {floor}: a {plot} the size of the ${ROOMS[def.plot].n}` : `${def.w}×${def.h}`),
    ...list('Helps', good, ''), ...list('Hurts', bad, 'bad'),
    el('div', { class: 'row' }, btn('Close', close))));
  m.onclick = e => { if (e.target === m) close(); };
  m.hidden = false;
}
const hasMods = r => { const { good, bad } = roomMods(r); return good.length + bad.length > 0; };
/* The rooms on sale now: the next room, once it is in sight, and the next plot of each size owned. Nothing further on. */
function forSale() {
  const out = F.roomShown(S) ? [F.roomCount(S)] : [];
  for (let k = 0; k < F.roomCount(S); k++) { const r = F.nextPlot(S, k); if (r >= 0) out.push(r); }
  return out;
}
/* A room's figure in the Journal's table: the Loads menu's number for it, on its colour (dark text: the inks are light). */
function paintFig(e) {
  const [id, r] = e.dataset.rm.split('|'), o = OVERLAYS.find(x => x.id === id), cells = S.rooms[+r];
  const text = o.head(cells, +r), ink = text && o.tone(cells, +r);
  e.textContent = text || '–'; e.style.background = ink || '';
}
/* The Journal's Rooms: a row for each room owned, with its figures, its mods and (for a plot) its name to edit; then,
   under the table so they fit a phone however wide it runs, a line for each room on sale: buy (two taps), and preview. */
function roomsBody() {
  const figs = OVERLAYS.filter(o => o.tone && o.show());
  const rows = S.rooms.flatMap((cells, r) => !cells.length ? [] : [el('tr', {},
    el('th', {}, F.isPlot(r)
      ? el('input', { value: roomName(r), maxlength: 24, 'aria-label': `Name of ${ROOMS[r].n}`, onchange: e => { F.renamePlot(S, r, e.target.value); renderRooms(); renderPanel(); } })
      : roomName(r)),
    ...figs.map(o => el('td', {}, el('span', { class: 'fig', 'data-rm': o.id + '|' + r }))),
    el('td', {}, btn('Mods', () => roomInfo(r), { class: 'primary', disabled: !hasMods(r), 'aria-label': `Mods of the ${roomName(r)}` })))]);
  const sale = forSale().map(k => {
    const cost = F.roomCost(S, k), key = 'buy' + k;
    return el('div', { class: 'row' }, btn(ui.arm === key ? 'Tap again to buy' : [`+ ${ROOMS[k].n} `, el('small', {}, money(cost))], () => {
      if (S.money < cost) return toast(`${ROOMS[k].n} costs ${money(cost)}`);
      if (!armed(key)) return renderPanel();
      F.isPlot(k) ? buyPlot(k) : buyNextRoom();
    }, { class: 'buy grow' + (S.money >= cost ? ' can' : '') }),
    btn('Preview', () => roomPreview(k), { 'aria-haspopup': 'dialog' }));
  });
  const table = el('table', { class: 'rooms-table' },
    el('tr', {}, el('th', {}, '{Room}'), ...figs.map(o => el('th', {}, o.n)), el('th', {}, 'Mods')), ...rows);
  for (const e of table.querySelectorAll('[data-rm]')) paintFig(e);
  return [el('div', { class: 'card' }, el('div', { class: 'rooms-wrap' }, table), ...sale)];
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
// The tiles a burner reaches: a big one (the heat core) from every tile of its footprint.
const burnerReach = (r, i, c) => { const own = F.isBig(c.t) ? F.footTiles(r, i, c.t, c.d) : [i]; return [...new Set(own.flatMap(k => F.reachCells(r, k, F.reachOf(S, c.t, sim.mods, r, i))))].filter(j => !own.includes(j)); };
/* The waste depots (anchors) that take the slag or scrap of the machine at i, or null. */
function sweptBy(r, i) {
  const c = S.rooms[r][i], by = c && F.isMachine(c.t) && MACHINES[c.t].by;
  return by && F.WASTE_ITEMS.includes(by) && sim.dumps && sim.dumps[r] && sim.dumps[r].get(i) || null;
}
/* A waste depot's or heat core's square, its reach with staff and the charter: from the 2×2's footprint for the big ones. */
const ringSquare = (c, r, i) => 2 * F.ringOf(S, c.t, sim.mods, r, i) + (F.isBig(c.t) ? 2 : 1);
/* The inspector's lines on steam (Vents), for a pipe or a building that draws it. */
function steamLines(c, r, i) {
  const st = sim.steam && sim.steam[r], k = !st ? undefined : c.t === 'pipe' ? st.net[i] : c.t === 'condenser' ? st.cond.get(i) : st.on.get(i);
  if (k === undefined) return [];
  if (c.t === 'condenser') {
    if (k < 0) return [el('span', { class: 'bad' }, 'On no {network}: set it beside a {build:pipe/l} or {vent}')];
    const took = st.took.get(i) || 0;
    return [el('span', { class: took > 0 ? 'good' : 'dim' }, took > 0 ? `Takes the ${per(took)} {steam} that reaches it: ${cash(per(took * (sim.steamValue || 0)))} a second` : 'No {steam} reaches it: what comes before takes it all'),
      el('span', { class: 'dim' }, `Each unit pays ${pct(F.VENT.cond)} of what one earns in a {machine}, from your income`)];
  }
  const n = k >= 0 ? st.nets[k] : null, about = n ? el('span', { class: 'dim' }, `{Network}: {vent/s} ${n.vents}, {build:pipe/s} ${n.pipes} · gives ${per(n.S)}, asked ${per(n.D)}: ${pct(n.f)}`) : null;
  if (c.t === 'pipe') return [el('span', { class: st.p[i] > 0 ? 'good' : 'bad' }, `{Steam} here: ${per(st.p[i])}`), about];
  const w = F.steamDraw(c.t) * Math.max(0, 1 - F.staffStat(staffMods(), r, i, 'steam')), f = F.steamAt(st, i);
  if (k < 0) return [el('span', { class: 'bad' }, `Draws ${per(w)} {steam} · on no {network}: runs at ${pct(F.VENT.crawl)}`)];
  return [el('span', { class: f >= 1 ? 'good' : 'bad' }, `Draws ${per(w)} {steam} · gets ${per(st.got.get(i) || 0)}: runs at ${pct(f)}`), about];
}
const HOT_DULLS = new Set(['seller', 'bigsell', 'lab', 'biglab', 'center']);
// What the burning boosters reaching a purchaser add to its speed.
const boostNow = (r, i) => sim.boosts && sim.boosts[r] ? F.boostSum(S, S.rooms[r], sim.boosts[r].get(i)) : 0;
const boostOn = (r, i) => boostNow(r, i) > 0;
const itemIcon = (id, size, pu) => icon(size || 24, x => A.item(x, id, 6, 6, pu), 12);
const mysteryIcon = size => icon(size || 24, x => A.unknown(x, 6, 6), 12);
/* A good's picture, or a question mark until one has been made, bought, sold or studied. */
const goodIcon = (id, size) => F.known(S, id) ? itemIcon(id, size) : mysteryIcon(size); // names found in an earlier run show too
const goodName = id => F.known(S, id) ? ITEMS[id].n : '???';
const gemIcon = (min, size) => icon(size || 14, x => A.gem(x, 0, 0, F.tierOf(min)), 7);
/* The picture of something you can build. */
function buildIcon(t, size, ore) {
  if (A.ICONS[t]) return icon(size, x => { x.translate(2, 2); A.glyph(x, t); }, 16);
  if (F.isBig(t)) { // drawn whole and shrunk to fit, centred
    const [w, h] = F.footSize(t, 1), n = Math.max(w, h);
    return icon(size, x => { x.translate((n - w) * T / 2, (n - h) * T / 2); A.tile(x, F.newCell(t, 1)); }, n * T);
  }
  return icon(size, x => {
    if (t === 'belt') x.drawImage(A.track([3], [1], 0), 0, 0);
    else if (t === 'bridge') A.bridge(x, 0, 3, 0);
    else if (t === 'lift') A.tile(x, { t: 'lift', to: 1, d: 0 });
    else {
      const c = F.newCell(t, 1, t === 'buyer' ? { ore: ore || S.pick.buyer } : t === 'sorter' ? (F.puritySort(S) && S.pick.sort === 'purity' ? { min: S.pick.sorter } : { mode: 'item', item: F.WASTE }) : {});
      if (t === 'split') x.drawImage(A.track([3], [0, 1, 2], 0), 0, 0);
      if (t === 'sorter') x.drawImage(A.track([3], F.outDirs(c), 0), 0, 0);
      A.tile(x, c);
    }
  });
}
const minTag = (min, short) => el('span', { class: 'min' }, gemIcon(min), min + (short ? '%' : '%+'));
/* Inputs, an arrow, the product, then any byproduct and purity requirement. A byproduct nobody has seen yet
   is a question mark: the building's name gives away its product, but not what else comes out. */
function recipe(t, size) {
  const m = MACHINES[t], name = k => ITEMS[k].n;
  if (m.wash) return el('span', { class: 'recipe', role: 'img', 'aria-label': `Any ore and {item:flux/l} make the same ore ${m.wash}% {purer}` },
    itemIcon('iron_ore', size), el('i', {}, '+'), itemIcon('flux', size), el('i', {}, '→'), itemIcon('iron_ore', size), el('b', {}, `+${m.wash}%`));
  const n = k => F.need(m, k), made = F.makes(m), many = (k, c) => c > 1 ? [el('b', { class: 'qty' }, c + '×'), itemIcon(k, size)] : itemIcon(k, size);
  const min = F.minPu(S, t);
  const outs = m.outs ? Object.entries(m.outs) : [[m.out, made]], qty = ([k, c]) => (c > 1 ? c + ' × ' : '') + name(k);
  const label = m.outs ? `${andList(m.in.map(k => qty([k, n(k)])))} make ${andList(outs.map(qty).concat(m.by ? [F.seen(S, m.by) ? name(m.by) : 'something unknown'] : []))}${min ? `, inputs ${min}% or {purer}` : ''}` // several products: one sentence
    : `${m.in.map(k => (n(k) > 1 ? n(k) + ' × ' : '') + name(k)).join(' and ')} make${made > 1 ? ' ' + made + ' ×' : 's'} ${name(m.out)}${m.by ? ' and ' + (F.seen(S, m.by) ? name(m.by) : 'something unknown') : ''}${min ? `, inputs ${min}% or {purer}` : ''}`;
  return el('span', { class: 'recipe', role: 'img', 'aria-label': label },
    m.in.map(k => many(k, n(k))), el('i', {}, '→'), outs.map(([k, c]) => many(k, c)),
    m.by && [el('i', { class: 'by' }, '+'), goodIcon(m.by, size)], min ? minTag(min) : null);
}
/* ---- rates, once Time and motion has been researched ---- */
/* What one machine of kind t eats each second at full speed (or at `rate` runs a second, for one in hand). How many of each to build is left to the player:
   the book gives every machine's rates, never the answer. */
function ratios(t, rate = F.craftRate(S, t, null)) {
  return MACHINES[t].in.map(k => el('span', { class: 'ratio' }, itemIcon(k, 18), `${per(rate * F.need(MACHINES[t], k))}/s`));
}
/* The five purity tiers with a contract's range marked on them. */
function purityBar(r) {
  const segs = TIERS.map((t, k) => el('i', { style: `left:${t.min}%;width:${(TIERS[k + 1] ? TIERS[k + 1].min : 100) - t.min}%;background:${t.c}` }));
  return el('span', { class: 'purity', role: 'img', 'aria-label': '{Purity} ' + range(r) }, segs, el('b', { style: `left:${r[0]}%;width:${Math.max(2, r[1] - r[0])}%` }));
}

/* ================= toolbar and build menus ================= */
const PINNED = ['select', 'move', 'erase', 'belt']; // named in the dictionary's `tool`
const MENUS = [
  { id: 'ores', show: 'buyer', list: () => ['buyer'] }, // named in the dictionary's `menu`
  { id: 'make', show: 'smelter', list: () => Object.keys(MACHINES) },
  { id: 'route', show: 'split', list: () => ['split', 'sorter', 'bridge', 'cache', 'bigcache', 'lift', 'fixer'] },
  { id: 'sell', show: 'seller', list: () => ['seller', 'bigsell', 'lab', 'biglab', 'center'] },
  { id: 'plant', show: null, list: () => ['pipe', 'condenser', ...F.PLANT_KINDS, 'solar', 'rebooter', ...F.SCRUB_KINDS, 'depot', ...F.BOOST_KINDS, ...F.DUMP_KINDS, 'heatcore'] }, // `show` null: the first one unlocked
];
const menuOf = t => (MENUS.find(m => m.list().includes(t)) || {}).id;
function setTool(t) {
  hideTip();
  if (t !== ui.tool) $('context').scrollLeft = 0; // a new tool's bar starts at its beginning
  ui.tool = t; ui.moveFrom = null; ui.area = null; ui.stamp = null; ui.sel = null; ui.lift = null; ui.dir = -1; ui.menu = null;
  if (t !== 'staff') ui.staffId = null;
  renderTools(); renderSheet(); renderContext(); renderInspector(); hud();
}
let toolSig = '';
function openMenu(id) { ui.menu = ui.menu === id ? null : id; ui.sel = null; renderInspector(); renderTools(); renderSheet(); hud(); }
function renderTools() {
  const menus = MENUS.filter(m => m.list().some(t => F.unlocked(S, t)));
  const sig = [FW.skin(), ui.tool, ui.menu, S.pick.buyer, S.pick.sorter, S.pick.sort, menus.map(m => m.id), ui.modals].join();
  if (sig === toolSig) return;
  toolSig = sig;
  const tool = (iconEl, name, onclick, pressed, id) => btn([iconEl, el('span', {}, name)], onclick, { class: 'tool', 'aria-pressed': String(pressed), 'data-tool': id });
  const pinned = PINNED.map(id => tool(buildIcon(id, 28), FW.word('tool', id), () => setTool(id), ui.tool === id && !ui.menu, id));
  // Modals: one Build button for every menu, showing the building picked, if any.
  if (ui.modals) return $('tools').replaceChildren(...pinned,
    tool(buildIcon(menuOf(ui.tool) ? ui.tool : 'smelter', 28), FW.word('tool', 'build'), () => openMenu('build'), ui.menu === 'build' || !!menuOf(ui.tool), 'build'));
  $('tools').replaceChildren(...pinned, el('span', { class: 'sep' }),
    ...menus.map(m => {
      const mine = menuOf(ui.tool) === m.id;
      return tool(buildIcon(mine ? ui.tool : m.show || m.list().find(t => F.unlocked(S, t)), 28), FW.word('menu', m.id), () => openMenu(m.id), ui.menu ? ui.menu === m.id : mine, m.id);
    }));
}
function pickCard(t, name, cost, pressed, onclick, ore, extra) {
  return btn([buildIcon(t, 40, ore), el('span', { class: 'name' }, name), el('small', {}, priceText(cost)), saleTag(t), extra], onclick, { class: 'pick', 'aria-pressed': String(pressed), 'data-cost': cost, 'data-pick': ore || t });
}
// On a wide screen the sheet never closes: with no menu picked it lists every menu, a palette filling the column.
// In Modals it is the Build window instead, every menu over the floor, opened and closed by the Build button.
function renderSheet() {
  const box = $('sheet'), build = ui.modals && ui.menu === 'build', menu = !build && MENUS.find(m => m.id === ui.menu);
  box.hidden = ui.modals ? !build : !menu && !WIDE.matches;
  if (box.hidden) return;
  const grid = cards => el('div', { class: 'grid' }, cards);
  // In the Build window a card's (i) opens its details large (bigInfo) instead of the small tip.
  const pick = pickCard;
  // Buildings unlocked in an earlier run but not yet in this one show greyed (`ghost`), unless the player hides them.
  const ghost = t => !F.unlocked(S, t) && F.live(S, F.BUILD[t]) && S.legacy.builds.includes(t);
  const shown = t => F.unlocked(S, t) || (ui.ghosts && ghost(t));
  const card = t => {
    const lock = !F.unlocked(S, t), cost = F.price(S, t, null, ui.room), go = lock ? () => toast(lockWhy(t)) : () => setTool(t), name = F.BUILD[t].n;
    const open = build && (() => bigInfo(t, null, name, cost, go));
    const i = F.isMachine(t) ? hintBtn(machineTip(t), 'corner', factNote(MACHINES[t].out, t), open) : HELP[t] && hintBtn(HELP[t][1].replace('the @ROOM', 'another {room}'), 'corner', undefined, open);
    const c = pick(t, name, cost, ui.tool === t, go, null, F.isMachine(t) ? [recipe(t, 18), i] : i);
    if (lock) { c.classList.add('ghost'); c.setAttribute('aria-disabled', 'true'); }
    return c;
  };
  const anyGhost = (menu ? [menu] : MENUS).some(m => m.list().some(ghost));
  const kids = [build && el('div', { class: 'row mhead' }, el('h2', { class: 'grow' }, FW.word('tool', 'build')), btn('✕', () => openMenu('build'), { class: 'close', 'aria-label': 'Close' })),
    anyGhost && el('div', { class: 'row' }, btn('🔒 Show locked', () => setting('ghosts', !ui.ghosts), { class: 'chip', 'aria-pressed': String(ui.ghosts) }))], all = !menu;
  for (const m of menu ? [menu] : MENUS) {
    const title = all && m.id !== 'make' && el('h3', {}, FW.word('menu', m.id)); // Make's groups head themselves
    if (m.id === 'ores') kids.push(title, grid(F.oreList(S).map(o => pick('buyer', ITEMS[o].n, F.price(S, 'buyer', o), ui.tool === 'buyer' && S.pick.buyer === o, () => { S.pick.buyer = o; setTool('buyer'); }, o))));
    else if (m.id === 'make') {
      for (const [group, title] of F.GROUPS) {
        const list = Object.keys(MACHINES).filter(t => MACHINES[t].group === group && shown(t));
        if (list.length) kids.push(el('h3', {}, title), grid(list.map(card)));
      }
    } else {
      const list = m.list().filter(shown);
      if (list.length) kids.push(title, grid(list.map(card)));
    }
  }
  const top = box.scrollTop;
  box.replaceChildren(...kids.filter(Boolean)); box.scrollTop = top;
}
// What a greyed building in Build waits for in this run.
function lockWhy(t) {
  const idea = F.RESEARCH.find(r => r.machines.includes(t) && F.live(S, r));
  return idea ? `🔒 Research ${idea.n} to build it again` : '🔒 Not unlocked yet in this run';
}
/* Modals: in the Build window a card's (i) opens a larger card of what its tip says, with Pick. */
function bigInfo(t, ore, name, cost, go) {
  const m = $('modal'), close = () => { m.hidden = true; renderCoach(); };
  const text = F.isMachine(t) ? machineTip(t) : (HELP[t] ? HELP[t][1].replace('the @ROOM', 'another {room}') : '') + (ore && factOf(ore) ? '\n\n' + factOf(ore) : '');
  const note = F.isMachine(t) ? factNote(MACHINES[t].out, t) : ore ? factNote(ore) : '';
  m.replaceChildren(el('div', { class: 'card info', role: 'dialog', 'aria-label': name },
    el('div', { class: 'row' }, buildIcon(t, 56, ore), el('h2', { class: 'grow' }, name), el('span', { class: 'cost', 'data-cost': cost }, priceText(cost))),
    F.isMachine(t) && el('div', { class: 'row wrap' }, recipe(t, 28)),
    text && el('p', { class: 'text' }, text), note && el('p', { class: 'note' }, note),
    el('div', { class: 'row' }, btn('Close', close, { class: 'grow' }), btn('Pick', () => { close(); go(); }, { class: 'primary grow' }))));
  m.hidden = false; hud();
}
/* ---- undo ---- */
// Each touch starts by noting the floor; once it has been handled, whatever tiles it changed become one undoable
// edit, with exactly the money it cost (sales and wages during the touch are taken out of the difference).
document.addEventListener('pointerdown', e => {
  if (!S || !e.isPrimary) return; // a second finger is part of the same touch
  if (ui.pre) commitEdit(); // the last touch's edit, if it is still waiting
  if (e.target.closest('#undo, #redo')) return;
  ui.pre = { rooms: JSON.parse(JSON.stringify(S.rooms)), money: S.money, earned: sim.earned, wages: sim.wages, sim };
}, true);
const settle = e => { // after the click that follows the lift of the finger, for this touch only
  if (!e.isPrimary) return;
  const pre = ui.pre;
  setTimeout(() => { if (ui.pre === pre) commitEdit(); }, 0);
};
document.addEventListener('pointerup', settle); document.addEventListener('pointercancel', settle);
function commitEdit() {
  const pre = ui.pre; ui.pre = null;
  if (!pre || !S || pre.sim !== sim) return; // a different factory was loaded meanwhile
  const tiles = F.editDiff(pre.rooms, S);
  if (!tiles.length) return;
  ui.undo.push({ tiles, spent: (pre.money - S.money) + (sim.earned - pre.earned) - (sim.wages - pre.wages) });
  while (ui.undo.length > F.undoCap(S)) ui.undo.shift();
  ui.redo = []; // a new edit: the old way forward no longer fits
  hud();
}
const bank = (stack, edit) => { stack.push(edit); while (stack.length > F.undoCap(S)) stack.shift(); };
function undo() {
  ui.pre = null;
  const last = ui.undo[ui.undo.length - 1];
  if (!last) return;
  const back = F.invertEdit(S, last), res = F.undoEdit(S, last); // `back` redoes it
  if (!res.ok && !res.err.startsWith('Undoing that costs')) ui.undo.pop(); // that edit can't come back any more
  if (!result(res)) return hud();
  ui.undo.pop(); bank(ui.redo, back); ui.sel = null; buzz(); toast('Undone'); changed();
}
function redo() {
  ui.pre = null;
  const last = ui.redo[ui.redo.length - 1];
  if (!last) return;
  const back = F.invertEdit(S, last), res = F.undoEdit(S, last); // `back` undoes it again
  if (!res.ok && !res.err.startsWith('Undoing that costs')) ui.redo.pop();
  if (!result(res.ok ? res : { ok: false, err: res.err.replace('Undoing', 'Redoing') })) return hud();
  ui.redo.pop(); bank(ui.undo, back); ui.sel = null; buzz(); toast('Redone'); changed();
}
/* ---- areas, stamps and blueprints ---- */
function areaOf(a, b) {
  const W = ROOMS[ui.room].w, [ax, ay, bx, by] = [a % W, (a / W) | 0, b % W, (b / W) | 0];
  return { r: ui.room, x0: Math.min(ax, bx), y0: Math.min(ay, by), x1: Math.max(ax, bx), y1: Math.max(ay, by) };
}
function nudge(d) {
  const res = F.shift(S, ui.area.r, ui.area, d);
  if (result(res)) { ui.area = Object.assign({ r: ui.area.r }, res.area); buzz(); changed(); }
}
/* A blueprint drawn with its corner at tile (x, y): what this run hasn't unlocked is a faint, hatched ghost. */
function drawBp(g, bp, x0, y0, alpha) {
  for (const e of bp.cells) {
    const x = x0 + e.dx, y = y0 + e.dy, locked = F.bpLocked(S, e);
    g.save(); g.globalAlpha = locked ? .22 : alpha; g.translate(x * T, y * T);
    if (e.t === 'belt') g.drawImage(A.track(e.ins || [opp(e.d)], [e.d], 0), 0, 0);
    else if (e.t === 'bridge') A.bridge(g, 0, 3, 0);
    else if (F.BUILD[e.t]) A.tile(g, F.newCell(e.t, e.d, { side: e.side, ore: e.ore, min: e.min === undefined ? S.pick.sorter : e.min, mode: e.mode, item: e.item }), { ports: false });
    g.restore();
    if (locked) {
      g.fillStyle = 'rgba(160,160,170,.55)';
      for (const [tx, ty] of F.bpTiles(e)) for (let k = 0; k < T; k += 5) g.fillRect((x0 + tx) * T + k, (y0 + ty) * T + (T - 1 - k), 2, 2);
    }
  }
}
/* A small picture of a blueprint, for telling them apart in the Journal. */
function bpPreview(bp, box = 72) {
  const k = Math.min(box / (bp.w * T), box / (bp.h * T), 1);
  const c = el('canvas', { width: bp.w * T, height: bp.h * T, class: 'bp-preview', 'aria-hidden': 'true' });
  c.style.width = Math.round(bp.w * T * k) + 'px'; c.style.height = Math.round(bp.h * T * k) + 'px';
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  drawBp(g, bp, 0, 0, 1);
  return c;
}
/* Start placing a saved blueprint, saying what it will leave out. */
function pickBp(bp) {
  const use = F.usableBp(S, bp);
  if (!use.cells.length) return toast('Nothing in this blueprint is unlocked yet');
  // Under purity, recycled goods and byproducts come out dirty and jam machines with a minimum (balance check 2026-12-13).
  if (F.pure(S) && use.cells.some(c => c.t === 'recycler' || c.t === 'crusher' || (F.MACHINES[c.t] && F.MACHINES[c.t].by))) toast(PASTE_DIRTY, 7000);
  else toast(use.skip ? `Tap where it goes. It leaves out ${many(use.skip, 'building')} not unlocked yet` : 'Tap where it goes');
  ui.stamp = { bp }; renderContext();
}
function copyArea() {
  const bp = F.capture(S, ui.area.r, ui.area);
  if (!bp.cells.length) return toast('Nothing to copy here. {Staff} and {build:lift/sl} are never copied.');
  ui.stamp = { bp }; ui.area = null; toast('Tap where the copy goes'); renderContext();
}
const BP_KEY = LOCAL + '-bp';
function loadBps() {
  try { return (JSON.parse(localStorage.getItem(BP_KEY)) || []).map(b => b && { name: String(b.name || 'Blueprint').slice(0, 24), bp: F.cleanBp(b.bp) }).filter(b => b && b.bp); }
  catch (e) { return []; }
}
function saveBps(list) { try { localStorage.setItem(BP_KEY, JSON.stringify(list)); return true; } catch (e) { toast('Blueprints couldn’t be saved on this device'); return false; } }
function saveArea() {
  const bp = F.capture(S, ui.area.r, ui.area), list = loadBps();
  if (!bp.cells.length) return toast('Nothing to save here');
  if (list.length >= F.bpCap(S)) return toast(`All ${F.bpCap(S)} blueprint slots are full. Delete one in Journal → Blueprints.`);
  let n = list.length + 1;
  while (list.some(b => b.name === 'Blueprint ' + n)) n++;
  list.push({ name: 'Blueprint ' + n, bp });
  if (saveBps(list)) { toast(`Saved as Blueprint ${n}. Rename it in Journal → Blueprints.`); buzz(); }
}
function deleteArea() {
  if (!armed('area')) return renderContext();
  let refund = 0, n = 0;
  for (const i of F.inArea(S, ui.area.r, ui.area)) { const res = F.remove(S, ui.area.r, i); if (res.ok) { refund += res.refund; n++; } }
  toast(n ? `Removed ${n} for +${money(refund)}` : 'Nothing to remove'); buzz();
  ui.area = null; changed();
}
function renderContext() {
  const t = ui.tool, kids = [];
  const chip = (content, onclick, props) => btn(content, onclick, Object.assign({ class: 'chip' }, props));
  const info = (...content) => el('div', { class: 'info' }, content);
  const facing = () => chip('↻ ' + (ui.dir < 0 ? 'Auto' : DIRS[ui.dir]), () => { ui.dir = ui.dir === 3 ? -1 : ui.dir + 1; renderContext(); }, { 'aria-label': 'Facing ' + (ui.dir < 0 ? 'automatic' : DIRS[ui.dir]) });
  if (ui.lift) kids.push(info('Tap an open tile for the exit'),
    chip([buildIcon('lift', 24), `Exit in ${roomName(ui.lift.to)}  ✕`], () => goRoom(ui.lift.r), { 'aria-label': 'Cancel exit placement' }));
  else if (t === 'move' && ui.stamp) {
    const st = ui.stamp, cost = F.stampCost(S, st.bp, ui.room), placed = st.x !== undefined, skip = F.usableBp(S, st.bp).skip;
    kids.push(chip('⟳', () => { st.bp = F.rotateBp(st.bp); renderContext(); }, { class: 'chip big', 'aria-label': 'Turn blueprint' }),
      chip('⇋', () => { st.bp = F.mirrorBp(st.bp); renderContext(); }, { class: 'chip big', 'aria-label': 'Mirror blueprint' }),
      placed ? chip(`Build ${money(cost)}`, () => {
        const res = F.stamp(S, ui.room, st.x, st.y, st.bp);
        if (result(res)) { buzz(); toast(`Built ${res.n} for ${money(res.cost)}` + (res.skip ? `, leaving out ${res.skip} not unlocked yet` : '')); st.x = undefined; changed(); }
      }, { class: 'chip big primary', 'data-cost': cost }) : info(el('span', {}, `Tap where its top-left goes · ${money(cost)}`)),
      skip ? info(el('span', {}, `🔒 ${skip} locked: left out`)) : null,
      chip('✕', () => { ui.stamp = null; renderContext(); }, { class: 'chip big', 'aria-label': 'Stop placing' }));
  } else if (t === 'move' && ui.area) {
    kids.push(...[3, 0, 2, 1].map(d => chip(ARROWS[d], () => nudge(d), { class: 'chip big', 'aria-label': 'Nudge ' + DIRS[d] })),
      chip('Copy', copyArea, { class: 'chip big' }), chip('Save', saveArea, { class: 'chip big' }),
      chip(ui.arm === 'area' ? 'Tap again' : 'Delete', deleteArea, { class: 'chip big danger' }),
      chip('✕', () => { ui.area = null; renderContext(); }, { class: 'chip big', 'aria-label': 'Clear selection' }));
  } else if (t === 'move' && !ui.moveFrom) {
    kids.push(info(el('span', {}, 'Tap one to move it, or drag an area')),
      ...loadBps().map(b => chip('▦ ' + b.name, () => pickBp(b.bp))));
  } else if (t === 'move' && ui.moveFrom) {
    const c = S.rooms[ui.moveFrom.r][ui.moveFrom.i];
    const a = c && c.t === 'staff' && S.staff.find(x => x.id === c.sid), name = !c ? '' : a ? who(a) : c.t === 'exit' ? '{build:exit}' : F.BUILD[c.t].n;
    kids.push(chip(`Moving ${name}  ✕`, () => { ui.moveFrom = null; renderContext(); }));
  } else if (t === 'staff') {
    const a = S.staff.find(x => x.id === ui.staffId);
    if (a) kids.push(chip([icon(24, x => A.portrait(x, a)), `${who(a)}  ✕`], () => setTool('select')));
  } else if (t === 'buyer') {
    const o = S.pick.buyer, r = F.purityRange(S, 0);
    kids.push(facing(), info(el('span', {}, `${ITEMS[o].n} ${money(F.price(S, 'buyer', o))}`), F.pure(S) && purityBar(r), F.pure(S) && el('span', {}, range(r))));
  } else if (F.isMachine(t)) kids.push(facing(), info(recipe(t, 24), el('span', {}, money(F.price(S, t, null, ui.room)))));
  else if (t === 'sorter') {
    const byPu = F.puritySort(S) && S.pick.sort === 'purity';
    kids.push(facing(), ...(F.puritySort(S) ? [chip(itemIcon('slag', 22), () => { S.pick.sort = 'item'; renderTools(); renderContext(); }, { class: 'chip slim', 'aria-pressed': String(!byPu), 'aria-label': 'Waste aside', title: 'Waste aside' }),
      ...F.THRESHOLDS.map(m => chip(minTag(m, true), () => { S.pick.sort = 'purity'; S.pick.sorter = m; renderTools(); renderContext(); }, { class: 'chip slim', 'aria-pressed': String(byPu && S.pick.sorter === m), 'aria-label': m + '% or {purer} ahead' }))]
      : [info(el('span', {}, 'Sends {item:slag/l} and {item:scrap/l} aside; tap it to change'))]), info(el('span', {}, money(F.price(S, 'sorter', null, ui.room)))));
  } else if (t === 'lift') {
    const rooms = liftDestinations(ui.room);
    kids.push(info('Tap an open tile for the entry',
      rooms.length === 1 && el('span', {}, priceText(F.price(S, 'lift', null, ui.room, rooms[0]))), saleTag('lift')), hintBtn(TOOL_HINT.lift, 'chip'));
  } else if (t === 'erase') {
    kids.push(...[['all', 'Everything'], ['belts', '{Belt/s} only'], ['buildings', 'Buildings only']].map(([k, n]) => chip(n, () => {
      ui.eraseFilter = k; try { localStorage.setItem(LOCAL + '-erase', k); } catch (e) { /* remembered for this session only */ }
      renderContext();
    }, { 'aria-pressed': String(ui.eraseFilter === k) })));
  } else if (t === 'belt') {
    // New players see one switch; the side editor appears only once they ask for Manual.
    const manual = !!ui.piece;
    kids.push(hintBtn(TOOL_HINT.belt, 'chip'),
      chip(manual ? 'Manual' : 'Auto', () => { ui.piece = manual ? null : { ins: [3], outs: [1] }; renderContext(); },
        { 'aria-pressed': String(manual), 'aria-label': manual ? 'Manual {belt/s}: tap for automatic' : 'Automatic {belt/s}: tap for manual' }),
      ...(manual ? sideEditor(ui.piece, 'belt', p => { ui.piece = p; renderContext(); }) : []));
  } else if (F.BUILD[t]) kids.push(HELP[t] && hintBtn(HELP[t][1].replace('the @ROOM', 'another {room}'), 'chip'), info(el('span', {}, `${F.BUILD[t].n} ${money(F.price(S, t, null, ui.room))}`)));
  else if (TOOL_HINT[t] && !(t === 'move' && ui.moveFrom)) kids.unshift(hintBtn(TOOL_HINT[t], 'chip'));
  const keep = $('context').scrollLeft;
  $('context').classList.toggle('tall', t === 'move' && !!(ui.stamp || ui.area));
  $('context').replaceChildren(...kids.filter(Boolean)); $('context').scrollLeft = keep;
}

/* ================= inspector ================= */
const pay = n => n < 1 ? cash(n.toFixed(2)) : money(n); // wages are cents a second early on
const RARITY_INK = ['#56626b', '#256f2a', '#1c5aa6', '#7430a8', '#9a5000']; // readable on parchment
const BOOST_NAME = { speed: 'speed', yield: 'bonus output', value: 'sale value', rp: '{research}', purity: '{purity}' };
const TARGET_NAME = { buyer: '{purchaser/s}', any: '{purchaser/s} and {machine/s}', seller: '{build:seller/sl}', lab: '{build:lab/sl}',
  machine: '{machine/s}', all: 'every building', belt: '{belt/s}', pipe: '{build:pipe/sl}', wastedepot: '{build:wastedepot/sl} and {build:sanitation/sl}', heatcore: '{build:heatcore/sl}' };
const targetName = t => F.GROUPS.some(g => g[0] === t) ? gerund(t) : TARGET_NAME[t]; // a kind of machine is named for its work
const points = m => Math.round(Math.abs(m) * F.PURITY_POINTS) + '%';
/* A perk or flaw in words, for staff cards. A flaw's strength is below zero, which turns the words around. */
function perkText(p) {
  if (p.t === 'room' && p.k === 'speed') return tr(`+${pct(p.m)} speed for {purchaser/s} and {machine/s} in ${ROOMS[p.room].n} when placed there`);
  const t = tr(perkWords(p));
  return p.t === 'room' ? tr('Whole {room}: ') + t : FW.upperFirst(t);
}
function perkWords(p) {
  const up = p.m >= 0, x = pct(Math.abs(p.m)), on = targetName(p.t);
  switch (p.k) {
    case 'purity': return `+${points(p.m)} {purity} for ${on}`;
    case 'refine': return `${up ? '+' : '−'}${points(p.m)} {purity} in what {machine/s} make`;
    case 'grade': return `{machine/s} take goods ${points(p.m)} under their minimum {purity}`;
    case 'smog': return `${up ? '−' : '+'}${x} {smog} from ${on}`;
    case 'power': return `${up ? '−' : '+'}${x} {power} drawn by ${on}`;
    case 'wear': return `{worn} {machine/s} lose ${x} ${up ? 'less' : 'more'} speed`;
    case 'rust': return up && p.m >= 1 ? 'no {rust} on {belt/s}' : `{belt/s} {rustverb} ${x} ${up ? 'slower' : 'faster'}`;
    case 'air': return `the {air} clears ${x} more {smog}`;
    case 'mains': return `${x} more {power} from the {mains}`;
    case 'wage': return `paid ${x} more`;
    case 'fix': return `{build:fixer/sl} ${up ? 'look' : 'are'} ${x} ${up ? 'more often and reach further' : 'slower and reach less far'}`;
    case 'steam': return `${up ? '−' : '+'}${x} {steam} drawn by ${on}`;
    case 'leak': return `${on} leak ${x} ${up ? 'less' : 'more'}`;
    case 'reach': return `${on} reach ${Math.abs(p.m)} ${Math.abs(p.m) === 1 ? 'tile' : 'tiles'} ${up ? 'farther' : 'less far'}`;
    case 'heat': return `${on} speed {machine/s} ${x} ${up ? 'more' : 'less'}`;
    default: return `${up ? '+' : '−'}${x} ${BOOST_NAME[p.k]} for ${on}`;
  }
}
/* The same, short, for a building's inspector: what one member of staff does to it. */
function effectText(b) {
  const up = b.m >= 0, x = pct(Math.abs(b.m));
  switch (b.k) {
    case 'purity': return `${b.m < 0 ? '−' : '+'}${points(Math.abs(b.m))} {purity}`;
    case 'refine': return `${up ? '+' : '−'}${points(b.m)} {purity} out`;
    case 'grade': return `takes goods ${points(b.m)} under its minimum`;
    case 'smog': return `${up ? '−' : '+'}${x} {smog}`;
    case 'power': return `${up ? '−' : '+'}${x} {power} drawn`;
    case 'wear': return `${up ? '−' : '+'}${x} speed lost to {wear}`;
    case 'rust': return `{rusts} ${x} ${up ? 'slower' : 'faster'}`;
    case 'fix': return `${up ? '+' : '−'}${x} quicker at jams`;
    case 'steam': return `${up ? '−' : '+'}${x} {steam} drawn`;
    case 'leak': return `leaks ${x} ${up ? 'less' : 'more'}`;
    case 'reach': return `reaches ${Math.abs(b.m)} ${Math.abs(b.m) === 1 ? 'tile' : 'tiles'} ${up ? 'farther' : 'less far'}`;
    case 'heat': return `${up ? '+' : '−'}${x} {machine} speed-up`;
    default: return `${up ? '+' : '−'}${x} ${BOOST_NAME[b.k]}`;
  }
}
const flawName = a => F.flawOf(a.flaw) ? F.flawTitle(a.flaw) : 'Flaw';
const flawLine = a => a.flaw && el('p', { class: F.dormant(S, a.flaw) ? 'bad off' : 'bad' }, `${flawName(a)}: ${perkText(a.flaw)}${needs(a.flaw)}`);
/* A perk or flaw for a pressure that's off this run rests: greyed, with what it needs. */
function needs(p) {
  if (!F.dormant(S, p)) return '';
  const e = F.PERKS.find(x => x[0] === p.k && x[1] === p.t) || F.flawOf(p), L = F.LEVELS.find(x => x.mech === e[4]);
  return ` (needs ${L ? L.n : '{research:fixing}'})`;
}
const perkLine = (p, cls = '') => el('p', { class: (cls + (F.dormant(S, p) ? ' off' : '')).trim() }, perkText(p) + needs(p));
const staffMods = () => sim.mods; // what staff give now
const roomNow = () => sim.mods.room;
/* A share of sales, readable however small: wages are a few thousandths of a percent early on. */
const share = x => { const p = x * 100; return p >= 10 ? p.toFixed(0) + '%' : p >= 1 ? p.toFixed(1) + '%' : p > 0 ? +p.toPrecision(2) + '%' : '0%'; };
/* What a share of sales comes to a second at the floor's measured sales. */
const shareCash = x => { const p = ui.proj, n = p ? x * (p.money + p.wages) : 0; return n >= 0.005 ? ` (${pay(n)} /s)` : ''; }; // nothing under a cent
const wageShare = (a, bench) => F.wageOf(S, a, bench) ? `${share(F.wageOf(S, a, bench))} of sales` : '{Experience}'; // under WAGE.min, unpaid
const wageText = (a, bench) => F.wageOf(S, a, bench) ? `Takes ${wageShare(a, bench)}${shareCash(F.wageOf(S, a, bench))}` : wageShare(a, bench);
/* Who on staff does what to the building at r, i: from those in reach, and whole-room perks that apply to it. */
function staffOn(c, r, i) {
  const m = sim.mods[r] && sim.mods[r][i], R = sim.mods.room && sim.mods.room[r];
  const room = R ? R.by.filter(b => (b.k === 'wear' && F.isMachine(c.t)) || (b.k === 'rust' && F.BELTS.has(c.t))).map(b => Object.assign({ room: true }, b)) : [];
  const say = (b, n) => [n ? ', ' : '', effectText(b), ' (', FW.staffName(b.name), b.room ? ', whole {room}' : '', ')']; // pieces, so each is translated on its own
  const all = (m ? m.by : []).filter(b => !b.charter).concat(room);
  return { good: all.filter(b => !b.flaw).map(say), bad: all.filter(b => b.flaw).map(say) };
}
/* What the charter in force does to the building at r, i: its clauses on the tile, and on what the building carries,
   sells or studies. */
function charterOn(c, r, i) {
  const m = sim.mods[r] && sim.mods[r][i], all = (m ? m.by : []).filter(b => b.charter).map(b => ({ m: b.m, text: F.clauseText(b.charter) })); // the clause itself, so two that add up read apart
  const fam = F.family(c.t), now = F.charterNow(S);
  for (const cl of now) {
    const goods = /^(good|made):/.test(cl.t) && ((cl.k === 'value' && fam === 'seller') || (cl.k === 'rp' && fam === 'lab'));
    if (goods || (cl.k === 'belt' && F.BELTS.has(c.t))) all.push({ m: cl.m, text: F.clauseText(cl) });
  }
  return { good: all.filter(x => x.m > 0).map(x => x.text), bad: all.filter(x => x.m < 0).map(x => x.text) };
}
const reachText = a => `Reaches ${[0, 4, 8, 12, 24, 48, 80][F.staffReach(a)]} tiles`;
/* A staffer's reach as a tiny 9×9 map: their tile dark, the tiles they reach in their rarity's colour. */
const reachIcon = a => icon(27, x => {
  for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
    x.fillStyle = !dx && !dy ? '#2b2f33' : F.inReach(dx, dy, F.staffReach(a)) ? RARITY_INK[a.rar] : 'rgba(128,128,128,.22)';
    x.fillRect(dx + 4.1, dy + 4.1, 0.8, 0.8);
  }
}, 9);
// Match the selected building's coverage tint on the floor, including research, staff and charter changes.
function inspectorReach(c, r, i, staff) {
  if (staff) return [0, 1, 1, 2, 2, 3, 4][F.staffReach(staff)];
  if (c.t === 'fixer' || c.t === 'rebooter') return F.fixerStat(S, sim.mods, r, i).reach;
  const reach = (F.BURNERS[c.t] || F.isDump(c.t)) && F.reachOf(S, c.t, sim.mods, r, i);
  return reach ? Math.max(1, reach - 2) + (F.isBig(c.t) ? 1 : 0) : 0;
}

function makeInspectorFloor(c, r, i, staff) {
  const { w, h } = ROOMS[r], cells = S.rooms[r], x = i % w, y = Math.floor(i / w);
  const [fw, fh] = F.footSize(c.t, c.d), reach = inspectorReach(c, r, i, staff);
  const baseX = x + Math.floor((fw - 1) / 2) - 2, baseY = y + Math.floor((fh - 1) / 2) - 2;
  const left = Math.min(baseX, Math.max(0, x - reach)), top = Math.min(baseY, Math.max(0, y - reach));
  const cols = Math.max(baseX + 5, Math.min(w, x + reach + 1)) - left;
  const rows = Math.max(baseY + 5, Math.min(h, y + reach + 1)) - top;
  const label = reach ? 'Effective area' : 'Nearby {floor}';
  const canvas = el('canvas', {
    width: cols * T, height: rows * T, style: `width:${cols * 36}px`, 'aria-hidden': 'true',
  });
  const viewport = el('div', { class: 'inspect-floor-view', role: 'region', 'aria-label': label, tabindex: '0' }, canvas);
  const node = el('div', { class: 'inspect-floor' }, el('h4', {}, label), viewport);
  const focus = new Path2D();
  focus.rect((x - left) * T, (y - top) * T, fw * T, fh * T);
  // Keep the staffer's actual boosts and flaws at full strength, as in their reach map.
  if (staff) for (const j of F.reachCells(r, i, F.staffReach(staff))) {
    const anchor = F.anchorOf(cells, j);
    if (sim.mods[r][anchor]?.by.some(b => b.name === staff.name && !b.charter))
      focus.rect((j % w - left) * T, (Math.floor(j / w) - top) * T, T, T);
  }
  return { r, i, reach, cols, rows, left, top, canvas, viewport, node, focus, g: canvas.getContext('2d') };
}

function drawInspectorFloor(view) {
  const { g, canvas, r, left, top, focus } = view, x = -left * T, y = -top * T;
  g.clearRect(0, 0, canvas.width, canvas.height);
  // Blend the rendered scene with its floor so neighboring buildings recede without losing live badges.
  g.drawImage(A.floor(r), x, y);
  g.globalAlpha = .78;
  g.drawImage(scene, x, y);
  g.globalAlpha = 1;
  g.save();
  g.clip(focus);
  g.drawImage(scene, x, y);
  g.restore();
}
const lower = k => ITEMS[k].n.toLowerCase();
const ARROWS = ['↑', '→', '↓', '←'];
/* What the buildings without a recipe do: a few words for the build menu, a sentence for the inspector.
   @ROOM is the room at the other end of a lift. Machines explain themselves with their recipe. */
// A scrubber's square, from its reach (F.ringReach): 3×3, then 5×5, 7×7, 9×9 and on.
const squareOf = t => { const k = F.reachOf(S, t); return 2 * (k <= 2 ? 1 : k - 2) + 1; };
const scrubHelp = t => {
  const b = F.BURNERS[t], k = F.SCRUBBERS[t], n = 2 * k.tier + 3;
  return [`Cuts {smog} ${pct(k.cut)} nearby`, `Burns {item:${b.fuel}/l}, one every ${b.every} seconds. While it burns, buildings in the ${n}×${n} square around it make ${pct(k.cut)} less {smog}. The strongest in reach counts.`];
};
const plantHelp = t => {
  const b = F.BURNERS[t], k = F.PLANTS[t];
  return [`{Item:${b.fuel}} into {power}`, `Burns {item:${b.fuel}/l}, one every ${b.every} seconds, making ${per(k.kw)} {kW} of {power}, and ${pct(k.bond)} more for each {generator} or {build:solar/l} touching its sides. With {smog} on, it makes ${per(k.smog)} {smog} a second.`];
};
const HELP = {
  belt: ['Carries goods', 'Carries goods one tile at a time, the way it points. Drag to lay a line; tap {belt/a} to turn it.'],
  split: ['Shares goods out', 'Shares goods out, in turn, to every other side something is connected to. In the inspector, set each side yourself.'],
  ...Object.fromEntries(Object.entries(F.CACHE).map(([t, n]) => [t, [
    `Holds ${n} goods`,
    `Holds up to ${n} goods and sends them out of its outlet at {belt} speed. Turn it to aim. A {machine} beside it can take an ingredient from anywhere inside. Each one makes the next in this {room} cost more.`,
  ]])),
  sorter: ['Sends matches ahead', 'Goods that match go out of the front; everything else goes out of the grey side arrow. Set what matches below.'],
  bridge: ['Lets two {belt/s} cross', 'Two {belt/s} cross here without mixing: one runs up and down, the other left and right.'],
  lift: ['Carries goods between {room/s}', 'Goods fed in here come out of its exit in the @ROOM. {Build:lift/s} come in pairs: the entry in one {room}, the exit in another.'],
  exit: [null, 'Goods {sentup} the {build:lift/l} in the @ROOM come out here, heading the way it faces. Turn it to aim.'],
  seller: ['Sells anything', 'Sells anything fed into its open side (the green arrow). Turn it to face your {belt}. {Purer} goods fetch more. {Raw} fetch a tenth of their value: make something of them.'],
  lab: ['Turns goods into {research}', 'Studies anything fed into its open side (the green arrow), for {rp}. Turn it to face your {belt}. Valuable, {pure} goods teach more. {Raw} teach a tenth as much.'],
  bigsell: ['Sells, 15% dearer', 'A wide {build:seller/l}: takes goods along both long sides and pays 15% more for everything.'],
  biglab: ['{Research}, 15% more', 'A wide {build:lab/l}: takes goods along both long sides and earns 15% more {research}.'],
  center: ['Studies reports, 2.5× {research}', 'Takes only reports ({item:assay_report/sl}, {item:stress_report/sl} and {dossier/s}), from any side, and earns 2.5 times their {research}.'],
  buyer: [null, 'Buys ore and sends it out of the front. {Raw} fetch a tenth of their value: make something of them.'],
  depot: ['Keeps {machine/s} in repair', 'Burns any {shaped}, fed from any side, to repair the {machine/s} on the 12 tiles around it. Goods further along repair faster.'],
  condenser: ['Turns leftover {steam} into money', `Put it at the end of a line: it takes the {steam} left over, after the {machine/s} beside it, and pays ${pct(F.VENT.cond)} of what a unit earns in a {machine}.`],
  booster: ['Speeds {purchaser/s} nearby', 'Takes {item:flux/l} and speeds up the {purchaser/s} in the 5×5 square around it.'],
  booster2: ['Speeds {purchaser/s} more', 'Takes {item:flux/l} and speeds up the {purchaser/s} in the 5×5 square around it, more than {build:booster/a}.'],
  fixer: ['Clears jams nearby', 'Sends a helper to clear jammed {machine/s} nearby: it throws away the goods in the {machine} and keeps a tenth of their worth. One at a time.'],
  rebooter: ['{Reboot/s} {tripped} {machine/s} nearby', 'Sends a helper to {reboot/s} nearby {purchaser/s} and {machine/s} {tripped} by too little {power}, for nothing. One at a time.'],
  solar: ['{Power}, always', 'Makes 2 {kW} of {power}, day and night, with nothing to feed it. It takes a tile of {floor}.'],
  pipe: ['Carries {steam}', `A tile of {build:pipe/l}. It joins the {vent/s} and {build:pipe/sl} beside it into a {network}. Each {vent} gives ${F.VENT.steam} {steam} a second, fading ${F.VENT.leak} a tile. {Machine/s} beside it take what they need, nearest the {vent} first, so the end of a long line can starve. Drag to lay a run.`],
  heatcore: ['Speeds {machine/s} nearby', `A 2×2 that burns {item:flux/l}, one every ${F.BURNERS.heatcore.every} seconds. While it burns, {machine/s} within 2 tiles run ${pct(F.HEAT.speed - 1)} faster, but {build:seller/sl} there pay ${pct(F.HEAT.sell)} and {build:lab/sl} study at ${pct(F.HEAT.rp)}.`],
  wastedepot: ['Takes waste nearby', 'Eats {item:slag/l} and {item:scrap/l} automatically from the 5×5 square around it.'],
  sanitation: ['Takes waste far around', 'Eats {item:slag/l} and {item:scrap/l} automatically from the 10×10 square around it.'],
  ...Object.fromEntries(F.SCRUB_KINDS.map(t => [t, scrubHelp(t)])),
  ...Object.fromEntries(F.PLANT_KINDS.map(t => [t, plantHelp(t)])),
};
// Machines that work differently from the rest say how.
const PORT_HELP = 'One good to a port, never a mixed {belt}. Tap a port in the inspector to change its good; every good keeps at least one port.';
const MACHINE_HELP = {
  rocketyard: PORT_HELP,
  arcfoundry: PORT_HELP + ' Its ports are fixed: turn it to move them.',
  reactor: PORT_HELP + ' Feed {item:catalyst/sl} into the top-left port: one goes in each run and most come back out of the top-right, to loop round.',
  digester: PORT_HELP + ' It eats a lot of waste for a little ore.',
  converter: `{Item:iron_ingot/s} and {item:coal/l} arrive together on one {belt}. It stores up to ${F.MIX_HOLD} of each and takes eligible goods from anywhere in the queue. If no usable ingredient arrives, the line can jam. Turn and flip it to fit.`,
};
/* What a machine eats, what it makes and where everything goes in and out, for its (i) tip. Built from the
   recipe itself so it can't drift. Given a placed machine `c`, the sides are named as it now stands. */
const nth = n => ui.lang === 'zh' ? String(n) : n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
const REL_NAME = ['the front', 'its right side', 'behind', 'its left side'];
const an = w => ui.lang === 'zh' ? w : (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w;
const andList = a => ui.lang === 'zh' ? a.join('、') : a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
/* An educational skin's fact for a good, and the red note for it and for the machine that makes it. */
const factOf = id => { const f = id && FW.fact('item', id); return f ? f[0] : ''; };
const factNote = (id, t) => [id && FW.fact('item', id), t && FW.fact('machine', t)].filter(f => f && f[1]).map(f => f[1]).join(' ');
function machineTip(t, c) {
  const m = MACHINES[t], qty = k => { const n = F.need(m, k); return (n > 1 ? n + ' × ' : '1 ') + lower(k); };
  const byName = m.by && (F.seen(S, m.by) ? '1 ' + lower(m.by) : 'something you haven\'t seen yet');
  const mixed = c ? F.isMixed(c) : m.mixed, waste = m.by ? `, waste${c && c.spill ? ' and spare goods' : ''}` : '';
  const product = m.out ? lower(m.out) : 'the washed ore';
  const lines = [];
  if (m.wash) lines.push(`Eats: 1 {item:flux/l} and 1 of any ore per run`, `Makes: the same ore, ${m.wash}% {purer}`);
  else {
    lines.push(`Eats: ${andList(m.in.map(qty))} per run`);
    lines.push(`Makes: ${m.outs ? andList(Object.entries(m.outs).map(([k, n]) => (n > 1 ? n + ' × ' : '') + lower(k))) : (F.makes(m) > 1 ? F.makes(m) + ' × ' : '') + product}`);
    if (m.cat) lines.push(`Gives back: ${Math.round(m.cat * 10)} in 10 {item:catalyst/sl}, from a port of its own`);
  }
  if (m.by) lines.push(`Waste: ${byName}${m.every > 1 ? `, every ${nth(m.every)} run` : ' every run'}`);
  if (F.minPu(S, t)) lines.push(`Inputs must be ${m.min}% {pure} or better`);
  // Where goods go in and come out.
  const big = F.isBig(t);
  if (big) {
    const [w, h] = F.FOOT[t];
    if (F.fixedPorts(t)) lines.push(`Size: ${w} × ${h} tiles`, 'In: fixed ports, one good each', `Out: each product from a port of its own${waste ? ', waste from the bottom middle' : ''}`);
    else lines.push(`Size: ${w} × ${h} tiles`, F.ported(t) ? 'In: any outer edge, one good each' : `In: any outer edge`, `Out: ${product}${waste} from the front-right corner`);
  } else if (c) {
    const ins = [0, 1, 2, 3].filter(k => F.takesFrom(c, k)).map(k => tr(SIDE_NAME[k])); // each side's name already in the language, so the line reads as one
    lines.push(`In: ${andList(ins)} side${ins.length > 1 ? 's' : ''}${mixed ? ', everything on one {belt}' : ''}`);
    lines.push(`Out: ${product} on the ${tr(SIDE_NAME[c.d])}${m.by ? waste + ' on the ' + tr(SIDE_NAME[F.byDir(c)]) : ''}`);
    if (!m.by && c.spill) lines.push(`Spill: spare goods on the ${tr(SIDE_NAME[F.byDir(c)])}`);
  } else {
    const rel = F.portsOf(t) === 1 ? [2] : F.portsOf(t) === 2 ? [1, 3] : [1, 2, 3];
    lines.push(`In: from ${andList(rel.map(k => tr(REL_NAME[k])))}${m.mixed ? ', everything on one {belt}' : ''}`);
    const side = F.portsOf(t) === 1 ? 'a side' : F.portsOf(t) === 2 ? 'behind' : 'the side left over';
    lines.push(`Out: ${product} from the front${m.by ? waste + ' from ' + tr(side) : ''}`);
  }
  if (MACHINE_HELP[t]) lines.push('', MACHINE_HELP[t]);
  if (factOf(m.out)) lines.push('', factOf(m.out));
  return lines.join('\n');
}
const TOOL_HINT = {
  move: 'Tap a building, then where it should go. Or drag to select an area: you can then nudge it, copy it, save it as a blueprint or delete it.',
  belt: 'Drag to lay a line of {belt/s}; they bend to follow your finger. Tap {belt/a} to turn it. Switch Auto to Manual to set each side yourself (closed, in or out): a tap then lays exactly that piece, or reshapes {belt/a} already there. {Belt/a} set by hand takes goods only through its in sides.',
  lift: 'Tap an open tile for the {build:lift/l} entry. Choose a {room} if asked, then tap an open tile for the exit. Goods fed into the entry come out of the exit, heading the way it faces.',
};
/* An (i) button that opens a short explanation, so the screen stays clear until it is asked for. */
function tipBtn(text, cls, note, open) { // `open`, if given, replaces the small tip
  return el('span', { class: 'tip-i' + (cls ? ' ' + cls : ''), role: 'button', tabindex: '0', 'aria-label': 'What is this?',
    onclick: e => { e.stopPropagation(); e.preventDefault(); open ? open() : toggleTip(e.currentTarget, text, note); } }, 'i');
}
/* tipBtn for Inspect and Build, which the Menu's Tips setting can hide. */
const hintBtn = (...a) => ui.hints ? tipBtn(...a) : null;
/* `note`, if any, shows in red under the text: where a fact, or a step, isn't pure biology (see FACTS in words.js). */
function toggleTip(anchor, text, note) {
  const tip = $('tip');
  if (!tip.hidden && tip.dataset.text === text) return hideTip();
  tip.replaceChildren(tr(text), note ? el('span', { class: 'note' }, note) : ''); tip.dataset.text = text; tip.hidden = false;
  // Worked out in screen pixels, then set in the tip's own, which a big screen's zoom (--z in style.css) scales.
  const z = parseFloat(getComputedStyle(tip).zoom) || 1;
  const app = $('app').getBoundingClientRect(), a = anchor.getBoundingClientRect(), w = Math.min(290 * z, app.width - 24);
  tip.style.width = w / z + 'px';
  const h = tip.getBoundingClientRect().height, left = Math.max(12, Math.min(app.width - w - 12, a.left + a.width / 2 - w / 2 - app.left));
  const below = a.bottom + 8 + h < app.bottom - 8;
  tip.style.left = left / z + 'px'; tip.style.top = (below ? a.bottom - app.top + 8 : a.top - app.top - h - 8) / z + 'px';
}
function hideTip() { const tip = $('tip'); tip.hidden = true; tip.dataset.text = ''; }
// Any tap outside the tip closes it.
document.addEventListener('pointerdown', e => { if (!$('tip').hidden && !e.target.closest('#tip, .tip-i')) hideTip(); }, true);
/* The twelve belt pieces as [in, out]: for each way out, a straight and the two corners. */
/* A piece set by hand, as { ins, outs }: each side is closed, an in or an out. A belt has exactly one out and at
   least one in; a splitter at least one of each. Tapping a side cycles it closed, in, out, closed. */
const SIDE_STATE = (p, k) => p.outs.includes(k) ? 'out' : p.ins.includes(k) ? 'in' : 'closed';
const pieceOk = (p, kind) => p.ins.length > 0 && (kind === 'belt' ? p.outs.length === 1 : p.outs.length > 0);
function cycleSide(p, k, kind) {
  const ins = p.ins.filter(x => x !== k), outs = p.outs.filter(x => x !== k), now = SIDE_STATE(p, k);
  if (now === 'closed') ins.push(k);
  else if (now === 'in') { if (kind === 'belt') outs.length = 0; outs.push(k); } // a belt's one out moves here
  return { ins: ins.sort(), outs: outs.sort() };
}
const ARROW_IN = ['↓', '←', '↑', '→'], ARROW_OUT = ['↑', '→', '↓', '←'];
const ROLE_ORDER = ['in', 'waste', 'closed', 'out'];
const ROLE_MARK = { in: k => ARROW_IN[k] + ' in', out: k => ARROW_OUT[k] + ' out',
  waste: (k, name) => ARROW_OUT[k] + ' ' + name, closed: () => '–' };
/* The editor: a preview of a belt piece, then a chip for each side showing and cycling its state. */
function sideEditor(p, kind, onChange) {
  const chips = [0, 1, 2, 3].map(k => {
    const st = SIDE_STATE(p, k), mark = st === 'in' ? ARROW_IN[k] + ' in' : st === 'out' ? ARROW_OUT[k] + ' out' : '–';
    return btn(`${SIDE_NAME[k]} ${mark}`, () => onChange(cycleSide(p, k, kind)), { class: 'chip side ' + st, 'aria-label': `${SIDE_NAME[k]} side: ${st}. Tap to change` });
  });
  const preview = (kind === 'belt' || ui.modals) && pieceOk(p, kind) && icon(ui.modals ? 64 : 26, x => x.drawImage(A.track(p.ins, p.outs, 0), 0, 0));
  return cross(preview, chips);
}
/* Modals: a tile's four side chips round a large picture of it, each on its own side. Compact: in a row. */
const cross = (mid, chips) => ui.modals ? el('div', { class: 'cross' }, el('span', { class: 'mid' }, mid), chips) : [mid, ...chips];
/* What the splitter's Priority and Routing rows do, and how they work together. */
const SPLIT_TIP = {
  prio: 'Priority: one side gets every good it can take, always tried first. Goods it cannot take are shared out among the other sides, in turn.',
  route: () => 'Plain takes turns. Smart skips lines that are backed up while any other is moving' + (F.routeLevel(S) > 1 ? ', and sends each good down the line with the most room for it' : '') + '. Priority comes first either way.',
};
const PIECE_HINT = { belt: '{Belt/a} needs one way out and at least one way in', split: '{Build:split/la} needs at least one way in and one way out' };
const SIDE_NAME = ['top', 'right', 'bottom', 'left'];
// What a mode does to a machine of kind t in this run: only the effects that apply.
function opText(t, op) {
  const by = !!MACHINES[t].by, smog = F.mech(S, 'pollution') && !(t in F.SMOG.green);
  if (op === 'std') return by ? 'Normal speed and waste' : 'Normal speed';
  if (op === 'clean') return ['20% slower', by && 'no waste', smog && 'half the {smog}'].filter(Boolean).join(', ');
  return ['33% faster', by && 'double waste', smog && 'double {smog}', F.pure(S) && '−10% {purity}', F.mech(S, 'wear') && 'wears twice as fast'].filter(Boolean).join(', ');
}
function status(c, r, i) {
  if (F.isScrubber(c.t)) return F.scrubbing(c) ? ['{Scrubbing}', 'good'] : [`Out of {item:${F.BURNERS[c.t].fuel}/l}`, 'bad'];
  if (F.isPlant(c.t)) return F.burning(c) ? ['Making {power}', 'good'] : [`Out of {item:${F.BURNERS[c.t].fuel}/l}`, 'bad'];
  if (c.t === 'solar') return ['Making {power}', 'good'];
  if (c.t === 'fixer') {
    const j = c.job, t = j && S.rooms[r][j.at], name = t && F.isMachine(t.t) ? MACHINES[t.t].n.toLowerCase() : '{machine}';
    if (!j) return ['Watching for jams', 'good'];
    return [['On the way to the ' + name, 'Fixing the ' + name, 'Coming back'][j.ph], j.ph === 1 ? 'good' : 'accent'];
  }
  if (c.t === 'rebooter') {
    const j = c.job, t = j && S.rooms[r][j.at], name = t && F.isMachine(t.t) ? MACHINES[t.t].n.toLowerCase() : t ? '{purchaser}' : '{machine}';
    if (!j) return ['Watching for {trip/s}', 'good'];
    return [['On the way to the ' + name, 'Seeing to the ' + name, 'Coming back'][j.ph], j.ph === 1 ? 'good' : 'accent'];
  }
  if (c.t === 'depot') return F.burning(c) ? ['Repairing', 'good'] : ['Out of {shaped/s}', 'bad'];
  if (c.t === 'condenser') { const st = sim.steam && sim.steam[r], k = st ? st.cond.get(i) : -1, n = k >= 0 ? st.nets[k] : null; return !n ? ['On no {network}', 'bad'] : st.took.get(i) > 0 ? ['Condensing', 'good'] : ['No {steam} reaches it', 'bad']; }
  if (F.isBooster(c.t)) return F.burning(c) ? ['Speeding {purchaser/s}', 'good'] : ['Out of fuel', 'bad'];
  if (F.isDump(c.t)) return c.q.length >= F.DUMPS[c.t].hold ? ['Full', 'bad'] : c.oe !== undefined ? ['Sending waste on', 'good'] : ['Dumping waste', 'good'];
  if (c.trip) return [`{Tripped}: back by itself in ${mmss(c.trip)}`, 'bad'];
  if (refusing(c)) return [`Blocked: ${an(lower(c.oddIt))} it can't use is in the way`, 'bad'];
  if (jammed(c)) {
    const m = MACHINES[c.t], short = m.in.filter(k => !(c.inv[k] && c.inv[k].length >= F.need(m, k))).map(lower);
    return [`Jammed: full of ${lower(c.fullIt)}, needs ${andList(short)}`, 'bad'];
  }
  if (rejecting(c)) return [`Rejecting ${c.rejPu}% ${lower(c.rejIt)}: needs ${MACHINES[c.t].min}%+`, 'bad'];
  const why = F.isMaker(c.t) && c.clogged ? c.why : null;
  if (why) return [why === 'by' ? `Blocked: ${lower(MACHINES[c.t].by)} has nowhere to go` : 'Blocked: output is backed up', 'bad'];
  if (c.t === 'buyer') return ['Buying', 'good'];
  if (F.isMachine(c.t)) {
    if (c.p !== null) return ['Working', 'good'];
    const short = MACHINES[c.t].in.filter(k => !(c.inv[k] && c.inv[k].length)).map(lower);
    if (MACHINES[c.t].wash && !Object.keys(c.inv).some(k => F.WASHABLE(k) && c.inv[k].length)) short.unshift('ore');
    const open = F.isBig(c.t) ? F.unfedEdges(S.rooms[r], r, i) : 0;
    if (open) return [`Needs every input fed: ${open} edge${open > 1 ? 's' : ''} with no {belt}`, 'accent'];
    if (short.length && c.starved) return ['Starved: no ' + short.join(' or ') + ' arriving', 'accent'];
    return short.length ? ['Waiting for ' + short.join(' and '), 'accent'] : ['Waiting', 'accent'];
  }
  if (c.t === 'bridge') {
    if (c.laneTraffic?.some(t => t.stopped)) return ['A lane is backed up', 'bad'];
    if (c.laneTraffic?.some(t => t.clogged)) return ['A lane is queuing', 'accent'];
    return c.lanes.some(q => q.length) ? ['Carrying', 'dim'] : ['Empty', 'dim'];
  }
  const q = c.q;
  if (!q) return ['', 'dim'];
  if (c.stopped) {
    // Say so when the good at the front is one the building ahead can never take.
    const g = q[0], k = c.t === 'belt' || c.t === 'exit' ? F.nb(r, i, c.d) : -1, j = k >= 0 ? F.anchorOf(S.rooms[r], k) : -1, m = j >= 0 && S.rooms[r][j];
    if (g && m && F.isMachine(m.t) && !F.takesIn(MACHINES[m.t], g.i)) return [`Stuck: the ${MACHINES[m.t].n.toLowerCase()} can't use ${lower(g.i)}`, 'bad'];
    if (g && m && jammed(m) && m.fullIt === g.i) return [`Stuck: the ${MACHINES[m.t].n.toLowerCase()} is full of ${lower(g.i)}`, 'bad'];
    return ['Backed up: the line ahead has stopped', 'bad'];
  }
  if (c.clogged) return ['Queuing: moving, but slower than goods arrive', 'accent'];
  return [q.length ? (F.isCache(c.t) ? 'Holding goods' : 'Carrying') : 'Empty', 'dim'];
}
/* The goods a tile is holding, as [item, purity] pairs. */
function holding(c) {
  if (F.isMachine(c.t)) return Object.keys(c.inv).flatMap(k => c.inv[k].map(pu => [k, pu])).concat(c.pass || []);
  if (c.t === 'buyer') return c.out.map(pu => [c.ore, pu]);
  const q = c.t === 'bridge' ? c.lanes.flat() : c.q;
  return q ? q.map(x => [x.i, x.pu]) : [];
}
/* The Types figure's chip for a building: its type on that type's colour, with black or white writing, whichever shows better. */
const inkOn = hex => { // WCAG relative luminance; 0.179 is where black and white contrast equally
  const [r, g, b] = [1, 3, 5].map(n => { const v = parseInt(hex.slice(n, n + 2), 16) / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  return .2126 * r + .7152 * g + .0722 * b > .179 ? '#111' : '#fff';
};
function typeChip(t) {
  const k = typeOf(t);
  if (k < 0) return false;
  const [type, ink] = TYPES[k];
  return el('span', { class: 'tchip' }, '•', el('span', { class: 'pill', style: `background:${ink};color:${inkOn(ink)}` }, FW.upperFirst(tr(type === 'fixer' ? '{Build:fixer/s}' : targetName(type)))));
}
function renderInspector() {
  const box = $('inspector'), previousFloor = inspectorFloor;
  inspectorFloor = null;
  const c = ui.sel && S.rooms[ui.sel.r] && S.rooms[ui.sel.r][ui.sel.i];
  if (!c || F.isFixed(c)) { ui.sel = null; box.hidden = true; inspectorScroll(); return; }
  const { r, i } = ui.sel, mod = sim.mods[r][i], kids = [], actions = [], line = (...content) => el('div', { class: 'row line' }, content);
  const staff = c.t === 'staff' && S.staff.find(a => a.id === c.sid);
  if (ui.modals && staff && !ui.sel.open) { box.hidden = true; inspectorScroll(); return; } // selected: only the floor shows their reach
  const title = staff ? `${who(staff)}, ${F.staffTitle(staff)}` : c.t === 'exit' ? '{build:exit}' : c.t === 'buyer' ? ITEMS[c.ore].n + ' {buys}' : F.BUILD[c.t].n;
  const sub = staff ? el('p', { class: 'tag', style: `color:${RARITY_INK[staff.rar]}` }, `${RARITY[staff.rar].n}. ${reachText(staff)}`)
    : el('p', { class: 'state' }, el('span', { id: 'i-status', class: 'tag' }), el('span', { id: 'i-goods', class: 'goods' + (F.isCache(c.t) ? ' cache-goods' : '') }));
  const help = F.isMachine(c.t) ? machineTip(c.t, c) : HELP[c.t] && HELP[c.t][1] && HELP[c.t][1].replace('@ROOM', roomName(c.t === 'lift' ? c.to : c.t === 'exit' ? c.from : r))
    + (c.t === 'buyer' && F.pure(S) ? ' Upgrading its {contract} buys {purer} ore.' : '') + (c.t === 'buyer' && factOf(c.ore) ? '\n\n' + factOf(c.ore) : '');
  const note = F.isMachine(c.t) ? factNote(MACHINES[c.t].out, c.t) : c.t === 'buyer' ? factNote(c.ore) : '';
  kids.push(el('div', { class: 'row top' }, el('div', { class: 'grow' }, el('h3', {}, title, !staff && typeChip(c.t), help && hintBtn(help, null, note)), sub), btn('Close', () => { ui.sel = null; renderInspector(); })));
  const rate = n => line(el('span', {}, `${per(n)} /s · `), el('span', { id: 'i-load' }), tipBtn('', '', null, () => speedInfo(c, r, i)));
  if (staff) kids.push(el('div', { class: 'perks' }, staff.perks.map(p => perkLine(p, 'dim')), flawLine(staff),
    el('p', { class: 'dim' }, wageText(staff, false))));
  else {
    if (c.t === 'buyer') {
      if (F.keptFree(S, c)) kids.push(line(el('span', { class: 'dim' }, `Free, to feed your ${andList([F.mech(S, 'pollution') && '{build:scrub1/sl}', F.mech(S, 'power') && '{build:gen1/sl}'].filter(Boolean))}: you can move it, but it stays until {research:alloys} opens {item:coal/l} {purchaser/s}.`)));
      const now = F.purityRange(S, c.g);
      if (F.pure(S)) kids.push(line(purityBar(now), el('span', {}, `${range(now)} · grade ${c.g + 1} of ${F.MAX_GRADE + 1}`)));
      kids.push(rate(F.buyRate(S, mod) * (1 + boostNow(r, i)) * (1 + F.setSpeed(S, r))));
      if (F.pure(S) && c.g < F.MAX_GRADE) {
        const cost = F.upgradeCost(c.ore, c.g);
        actions.push(btn(`▲ ${range(F.purityRange(S, c.g + 1))} ${money(cost)}`, () => { if (result(F.upgradeBuyer(S, r, i))) changed(); }, { class: 'primary', 'data-cost': cost, 'data-act': 'upgrade' }));
      }
    }
    if (F.isMachine(c.t)) {
      kids.push(line(recipe(c.t, 24)));
      const runs = F.craftRate(S, c.t, mod, undefined, F.activeTune(c)) * (1 + F.setSpeed(S, r)) * F.opOf(c).speed; // the level it runs at, not the kind's best
      kids.push(rate(runs * F.makes(MACHINES[c.t])));
      const ops = Object.keys(F.OPS).filter(k => F.opFits(S, c.t, k));
      if (F.feature(S, 'modes') && ops.length > 1) { // no buttons when every mode would only change speed
        kids.push(line(ops.map(k => btn(F.OPS[k].n, () => { if (result(F.setOp(S, r, i, k))) changed(); }, { class: 'chip', 'aria-pressed': String((c.op || 'std') === k) })),
          el('span', { class: 'dim' }, opText(c.t, c.op || 'std'))));
      }
      if (F.feature(S, 'routing') && F.canSpill(c)) kids.push(line(
        btn('Back up', () => { if (result(F.setSpill(S, r, i, false))) changed(); }, { class: 'chip', 'aria-pressed': String(!c.spill) }),
        btn('Spill', () => { if (result(F.setSpill(S, r, i, true))) changed(); }, { class: 'chip', 'aria-pressed': String(!!c.spill) }),
        el('span', { class: 'dim' }, c.spill ? 'Spare goods leave by the side' : 'When an input fills, its {belt} waits')));
      else if (F.isMixed(c)) kids.push(line(el('span', { class: 'dim' }, `Holds up to ${F.MIX_HOLD} of each input, then the {belt} waits`)));
      const bought = F.levelOf(c), canTune = F.tuneOpen(S, c.t);
      if (canTune || bought) { // each machine is tuned on its own
        const max = F.tuneMax(S);
        kids.push(line(el('span', {}, `Tuned ${bought}/${max}`), el('span', { class: 'dim' }, 'This one only')));
        if (bought && F.feature(S, 'activetune')) {
          const active = F.activeTune(c);
          const level = el('select', { id: 'i-tuning', onchange: e => {
            if (result(F.setTuneLevel(S, r, i, Number(e.target.value)))) {
              const focused = document.activeElement === e.target;
              changed();
              persist(false);
              if (focused) $('i-tuning')?.focus({ preventScroll: true });
            }
          } }, Array.from({ length: bought }, (_, index) => {
            const n = index + 1;
            return el('option', { value: n, selected: n === active }, `Level ${n} (+${pct(n * F.TUNE.step)})`);
          }));
          kids.push(el('div', { class: 'row' }, el('label', { for: level.id }, 'Active tuning'), level));
        }
        if (canTune && bought < max) {
          const cost = F.machineTuneCost(c), total = F.machineTuneCost(c, max);
          const tune = target => { if (result(F.tuneMachine(S, r, i, target))) { buzz(); changed(); } };
          actions.push(
            btn(`Tune +1 ${money(cost)}`, () => tune(), { class: 'primary', 'data-cost': cost, 'data-act': 'tune' }),
            btn(`Max ${money(total)}`, () => tune(max), { class: 'primary', 'data-cost': total, 'data-act': 'tune-max',
              'aria-label': `Tune to level ${max} for ${money(total)}`, disabled: S.money < total }));
        }
      } else { // not open yet: show what is coming, locked
        const max = F.tuneMax(S), lock = `Opens after ${F.TUNE.after} runs (${Math.min(F.TUNE.after, S.runs[c.t] || 0)} so far)`;
        kids.push(line(el('span', {}, `Tuned 0/${max}`), el('span', { class: 'dim' }, lock)));
        actions.push(
          btn(`Tune +1 ${money(F.machineTuneCost(c))}`, () => {}, { class: 'primary', disabled: true }),
          btn(`Max ${money(F.machineTuneCost(c, max))}`, () => {}, { class: 'primary', disabled: true }));
      }
      if (F.feature(S, 'ratios')) kids.push(line(el('span', { class: 'dim' }, 'Eats'), ratios(c.t, runs)));
    }
    if (c.t === 'sorter') {
      const item = c.mode === 'item';
      if (F.puritySort(S)) kids.push(line(
        btn('By {purity}', () => { if (result(F.setSort(S, r, i, 'purity'))) changed(); }, { class: 'chip', 'aria-pressed': String(!item) }),
        btn('By good', () => { if (result(F.setSort(S, r, i, 'item', c.item || F.WASTE))) changed(); }, { class: 'chip', 'aria-pressed': String(item) }),
        el('span', { class: 'dim' }, 'Matches go ahead, the rest aside')));
      else kids.push(line(el('span', { class: 'dim' }, 'Matches go ahead, the rest aside')));
      if (!item) kids.push(line(F.THRESHOLDS.map(m => btn(minTag(m), () => { if (result(F.setMin(S, r, i, m))) changed(); }, { class: 'chip', 'aria-pressed': String(c.min === m) }))));
      else kids.push(el('div', { class: 'row line picks' },
        btn([itemIcon('slag', 22), 'Waste'], () => { if (result(F.setSort(S, r, i, 'item', F.WASTE))) changed(); }, { class: 'chip', 'aria-pressed': String(c.item === F.WASTE) }),
        Object.keys(ITEMS).filter(k => F.seen(S, k)).map(k => btn(itemIcon(k, 22), () => { if (result(F.setSort(S, r, i, 'item', k))) changed(); },
          { class: 'chip', 'aria-pressed': String(c.item === k), 'aria-label': ITEMS[k].n, title: ITEMS[k].n }))));
      if (item) kids.push(line(el('span', {}, c.item === F.WASTE ? 'Sends waste ahead: {item:slag/l} and {item:scrap/l}' : `Sends ${ITEMS[c.item].n} ahead`))); // icons alone look alike
      if (F.routeLevel(S)) kids.push(line(el('span', { class: 'dim' }, 'Routing'),
        btn('Plain', () => { if (result(F.setSmart(S, r, i, false))) changed(); }, { class: 'chip', 'aria-pressed': String(!c.smart) }),
        btn('Smart', () => { if (result(F.setSmart(S, r, i, true))) changed(); }, { class: 'chip', 'aria-pressed': String(!!c.smart) })),
        line(el('span', { class: 'dim' }, c.smart ? 'Backed up, it sends everything aside' : 'Matches wait for room ahead')));
    }
    if (c.t === 'split' && F.feature(S, 'routing')) {
      const outs = F.splitLinks(S.rooms[r], r, i).outs;
      kids.push(line(el('span', { class: 'dim' }, 'Priority', hintBtn(SPLIT_TIP.prio)),
        btn('None', () => { if (result(F.setPrio(S, r, i, null))) changed(); }, { class: 'chip', 'aria-pressed': String(c.prio === undefined) }),
        [0, 1, 2, 3].filter(d => outs.includes(d) || c.prio === d).map(d => btn(ARROWS[d], () => { if (result(F.setPrio(S, r, i, d))) changed(); },
          { class: 'chip', 'aria-pressed': String(c.prio === d), 'aria-label': 'Priority ' + DIRS[d] }))));
    }
    if (c.t === 'split' && F.routeLevel(S)) kids.push(line(el('span', { class: 'dim' }, 'Routing', hintBtn(SPLIT_TIP.route())),
      btn('Plain', () => { if (result(F.setSmart(S, r, i, false))) changed(); }, { class: 'chip', 'aria-pressed': String(!c.smart) }),
      btn('Smart', () => { if (result(F.setSmart(S, r, i, true))) changed(); }, { class: 'chip', 'aria-pressed': String(!!c.smart) })),
      line(el('span', { class: 'dim' }, !c.smart ? 'Takes turns, whatever lies ahead'
        : F.routeLevel(S) >= 2 ? 'Sends each good down the line with the most room for it; sellers and labs get the rest' : 'Skips lines that are queuing or backed up')));
    if (c.t === 'lift') kids.push(line(el('span', { id: 'i-flow' })));
    if (F.BURNERS[c.t]) kids.push(line(el('span', { id: 'i-flux' })));
    kids.push(...steamLines(c, r, i).filter(Boolean).map(x => line(x)));
    if (F.isDump(c.t)) { // its reach, the machines it takes waste from, and where the waste goes
      const n = ringSquare(c, r, i), D = F.DUMPS[c.t], from = S.rooms[r].filter((x, j) => (sweptBy(r, j) || []).includes(i)).length, o = F.dumpOut(r, i, c);
      kids.push(line(el('span', {}, `Reach ${n}×${n} · takes the waste of ${from} ${from === 1 ? '{machine}' : '{machine/s}'}`), el('span', { class: 'dim' }, 'framed in blue')));
      kids.push(line(el('span', { id: 'i-dump' }), el('span', { class: 'dim' }, o ? `· sends it out the ${tr(SIDE_NAME[o.d])} at {belt} speed` : `· dumps ${per(D.rate)} a second`)));
      if (F.feature(S, 'retool') && !F.isBig(c.t)) kids.push(el('div', { class: 'row line picks' }, el('span', { class: 'dim' }, c.retooled ? 'Waste out' : `Waste out · {research:retool/l} ${money(F.retoolCost(S, c.t))} once`),
        btn('Dump', () => { if (result(F.setDump(S, r, i, i, -1))) changed(); }, { class: 'chip', 'aria-pressed': String(c.oe === undefined) }),
        [0, 1, 2, 3].map(d => btn(ARROWS[d], () => { if (result(F.setDump(S, r, i, i, d))) changed(); }, { class: 'chip', 'aria-pressed': String(c.oe === d), 'aria-label': 'Send waste out ' + DIRS[d], 'data-cost': c.retooled ? 0 : F.retoolCost(S, c.t) }))));
      if (F.feature(S, 'retool') && F.isBig(c.t) && c.oe !== undefined) kids.push(line(btn('Dump instead', () => { if (result(F.setDump(S, r, i, i, -1))) changed(); }, { class: 'chip' })));
    }
    if (F.isMachine(c.t) && sweptBy(r, i)) kids.push(line(el('span', { class: 'good' }, `Its {item:${MACHINES[c.t].by}/l} goes to {build:${S.rooms[r][sweptBy(r, i)[0]].t}/a}, when it has room`)));
    if (c.t === 'heatcore') kids.push(line(el('span', {}, `While it burns: {machine/s} in its ${ringSquare(c, r, i)}×${ringSquare(c, r, i)} run ${pct(F.heatPower(S, sim.mods, r, i) - 1)} faster`)),
      line(el('span', { class: 'dim' }, `{Build:seller/s} there pay ${pct(F.HEAT.sell)}, {build:lab/sl} study at ${pct(F.HEAT.rp)} · ${F.heatCap(S) > 1 ? 'two' : 'one'} to a {room}`)));
    if (c.t !== 'heatcore' && sim.heat && F.heated(S.rooms[r], sim.heat[r], i)) kids.push(line(el('span', { class: F.isMachine(c.t) ? 'good' : 'bad' },
      F.isMachine(c.t) ? `{Build:heatcore}: runs ${pct(F.heatAt(S, sim.mods, S.rooms[r], sim.heat[r], r, i) - 1)} faster` : HOT_DULLS.has(c.t) ? `{Build:heatcore}: ${c.t === 'seller' || c.t === 'bigsell' ? `pays ${pct(F.HEAT.sell)}` : `studies at ${pct(F.HEAT.rp)}`}` : '{Build:heatcore}: no effect here')));
    if (F.isBooster(c.t)) { // reach and strength as facts; tuning is per kind, like scrubbers'
      const n = squareOf(c.t), lvl = S.tune[c.t] || 0, next = F.boostOf(Object.assign({}, S, { tune: Object.assign({}, S.tune, { [c.t]: lvl + 1 }) }), c.t) - F.boostOf(S, c.t);
      kids.push(line(el('span', {}, `Reach ${n}×${n} · {purchaser/s} buy ${pct(F.boostOf(S, c.t))} faster while it burns`), el('span', { class: 'dim' }, `tier ${F.BOOSTERS[c.t].tier} of 2`)));
      kids.push(line(el('span', { class: 'dim' }, 'A load: 3 {item:slag/l} or {item:scrap/l}, in any mix, or ½ {item:flux/l} · several in reach add up')));
      if (F.kindTunable(S, c.t)) {
        kids.push(line(el('span', {}, `Tuned ${lvl}/${F.TUNE.max}`), el('span', { class: 'dim' }, `Tuning strengthens every ${F.BUILD[c.t].n}`)));
        if (lvl < F.TUNE.max) {
          const cost = F.tuneCost(S, c.t);
          actions.push(btn(`Tune +${pct(next)} ${money(cost)}`, () => { if (result(F.buyTune(S, c.t))) { buzz(); changed(); } }, { class: 'primary', 'data-cost': cost, 'data-act': 'tune' }));
        }
      }
    }
    if (c.t === 'buyer' && sim.boosts && sim.boosts[r] && sim.boosts[r].get(i)) kids.push(line(boostOn(r, i)
      ? el('span', { class: 'good' }, `Boosted: buys ${pct(boostNow(r, i))} faster`)
      : el('span', { class: 'dim' }, '{Build:booster/a} is in reach, but out of fuel')));
    if (F.isScrubber(c.t)) { // reach and strength as facts; tuning is per kind, like machines'
      const n = squareOf(c.t), lvl = S.tune[c.t] || 0, step = (F.SCRUBBERS[c.t].top - F.SCRUBBERS[c.t].cut) / F.TUNE.max;
      kids.push(line(el('span', {}, `Reach ${n}×${n} · cuts {smog} ${pct(F.scrubCut(S, c.t))}`), el('span', { class: 'dim' }, `tier ${F.SCRUBBERS[c.t].tier} of 3`)));
      if (F.scrubTunable(S, c.t)) {
        kids.push(line(el('span', {}, `Tuned ${lvl}/${F.TUNE.max}`), el('span', { class: 'dim' }, `Tuning strengthens every ${F.BUILD[c.t].n}`)));
        if (lvl < F.TUNE.max) {
          const cost = F.tuneCost(S, c.t);
          actions.push(btn(`Tune +${pct(step)} ${money(cost)}`, () => { if (result(F.buyTune(S, c.t))) { buzz(); changed(); } }, { class: 'primary', 'data-cost': cost, 'data-act': 'tune' }));
        }
      }
    }
    if (c.t === 'rebooter') {
      const st = F.fixerStat(S, mod ? sim.mods : null, r, i);
      kids.push(line(el('span', {}, `Reach ${st.reach} tiles · looks every ${+st.every.toFixed(1)} s`)));
      kids.push(line(el('span', { class: 'dim' }, `${fmt(S.runs.rebooter || 0)} {trip/s} seen to so far`)));
    }
    if (c.t === 'fixer') {
      const st = F.fixerStat(S, mod ? sim.mods : null, r, i);
      kids.push(line(el('span', {}, `Reach ${st.reach} tiles · looks every ${+st.every.toFixed(1)} s`)));
      kids.push(line(el('span', { class: 'dim' }, `Keeps ${pct(F.FIXER.fee)} of what it throws away · ${fmt(S.runs.fixer || 0)} jams cleared so far`)));
    }
    const rust = rustText(c, r, i);
    if (rust) kids.push(line(el('span', { class: 'dim' }, rust)));
    const worn = wearText(c, r, i);
    if (worn) kids.push(line(el('span', { class: 'dim', id: 'i-wear' }, worn)));
    const power = powerText(c, r, i);
    if (power) kids.push(line(el('span', { class: 'dim' }, power)));
    const smog = smogText(c, r, i);
    if (smog) kids.push(line(el('span', { class: 'dim' }, smog)));
    const deal = charterOn(c, r, i);
    if (deal.good.length) kids.push(line(el('span', { class: 'dim' }, '{Charter}: ' + deal.good.join(', '))));
    if (deal.bad.length) kids.push(el('p', { class: 'bad' }, '{Charter}: ' + deal.bad.join(', ')));
    const crew = staffOn(c, r, i);
    if (crew.good.length) kids.push(line(el('span', { class: 'dim' }, '{Staff}: ', crew.good)));
    if (crew.bad.length) kids.push(el('p', { class: 'bad' }, 'Flaws: ', crew.bad));
    if (F.isDoor(c.t)) {
      const L = F.intakeLevel(S), cap = F.intakeCap(L), sides = c.ins.map(k => SIDE_NAME[k]).join(' and ');
      if (L < 2 || L >= 4) kids.push(line(el('span', { class: 'dim' }, L >= 4 ? 'Open on every side' : `Open on the ${sides}`)));
      else kids.push(line(el('span', { class: 'dim' }, `Open sides (up to ${cap})`), [0, 1, 2, 3].map(k => btn(SIDE_NAME[k], () => {
        const on = c.ins.includes(k), next = on ? c.ins.filter(x => x !== k) : c.ins.concat(k);
        if (!next.length) return toast('Keep at least one side open');
        if (next.length > cap) return toast(`Up to ${cap} sides: close one first`);
        if (result(F.setIntake(S, r, i, next))) changed();
      }, { class: 'chip', 'aria-pressed': String(c.ins.includes(k)) }))));
    }
    const fee = () => c.retooled ? 'Sides' : `Sides · {research:retool/l} ${money(F.retoolCost(S, c.t))} once`;
    if (F.retoolable(c.t) && F.feature(S, 'retool')) {
      const roles = F.sidesOf(c), sides = [0, 1, 2, 3];
      const ins = sides.filter(k => roles[k] === 'in'), closed = sides.filter(k => roles[k] === 'closed');
      const waste = roles.indexOf('waste'), sorter = c.t === 'sorter', byproduct = !sorter && !!MACHINES[c.t].by;
      const fixedWaste = sorter || byproduct, wasteName = sorter ? 'aside' : byproduct ? 'waste' : 'spares';
      const cost = c.retooled ? 0 : F.retoolCost(S, c.t);
      const apply = next => { if (result(F.setSides(S, r, i, next))) changed(); };
      const swapSide = k => {
        // Swap existing roles. Changing which side is an input must preserve the number of inputs and outlets.
        const at = ROLE_ORDER.indexOf(roles[k]);
        const role = ROLE_ORDER.slice(at + 1).concat(ROLE_ORDER.slice(0, at)).find(role => roles.includes(role));
        const other = roles.indexOf(role), next = roles.slice();
        next[k] = role;
        next[other] = roles[k];
        apply(next);
      };
      kids.push(el('div', { class: 'row line picks' }, el('span', { class: 'dim' }, fee()),
        cross(ui.modals && icon(64, x => A.tile(x, c)), sides.map(k => btn(`${SIDE_NAME[k]} ${ROLE_MARK[roles[k]](k, wasteName)}`, () => swapSide(k),
          { class: 'chip side ' + roles[k], 'aria-label': `${SIDE_NAME[k]} side: ${roles[k] === 'waste' ? wasteName : roles[k]}. Tap to change`, 'data-cost': cost })))));
      if (F.feature(S, 'retool2')) {
        const setInputCount = count => {
          if (count === ins.length) return;
          // Keep current inputs where possible. Repurpose the optional outlet only after using the closed sides.
          const available = ins.concat(closed, !fixedWaste && waste >= 0 && count === 3 ? [waste] : []);
          const next = roles.slice();
          for (const k of available) next[k] = 'closed';
          for (const k of available.slice(0, count)) next[k] = 'in';
          apply(next);
        };
        kids.push(line(el('span', { class: 'dim' }, 'Input sides'), (fixedWaste ? [1, 2] : [1, 2, 3]).map(n =>
          btn(String(n), () => setInputCount(n), { class: 'chip', 'aria-label': `${n} input ${n === 1 ? 'side' : 'sides'}`,
            'aria-pressed': String(n === ins.length), 'data-cost': n === ins.length ? 0 : cost }))));
        if (!fixedWaste && F.portsOf(c.t) > 1 && ins.length < 3) kids.push(line(btn('Spare outlet', () => {
          const next = roles.slice();
          next[waste >= 0 ? waste : closed[0]] = waste >= 0 ? 'closed' : 'waste';
          apply(next);
        }, { class: 'chip', 'aria-pressed': String(waste >= 0), 'data-cost': cost })));
      }
    }
    if (F.isCache(c.t)) kids.push(line(el('span', { id: 'i-cache' }), el('span', { class: 'dim' }, `· Up to ${per(F.beltRate(S, r))} /s`)));
    const ported = F.ported(c.t), fixed = F.fixedPorts(c.t);
    const dumpMap = F.isDump(c.t) && F.isBig(c.t) && F.feature(S, 'retool'); // a sanitation depot: tap an edge to send its waste out there
    if (dumpMap || ((F.isMachine(c.t) || F.isCache(c.t)) && F.isBig(c.t) && (ported || F.feature(S, 'retool2')))) {
      // A map of its edges. A machine bigger than six tiles takes one good to a port: tap one for the next good (free).
      // With Retooling II tap one to send goods out there, or with Retooling III and IV to close or reopen it; fixed ports don't move.
      const W = ROOMS[r].w, [fw, fh] = F.footSize(c.t, c.d), x0 = i % W, y0 = (i / W) | 0;
      const retool = !fixed && (dumpMap || F.feature(S, 'retool2')), three = F.isCache(c.t) || (!dumpMap && retool && F.feature(S, 'retool3'));
      const modes = [ported && 'goods', retool && 'out', three && 'in'].filter(Boolean), mode = modes.includes(ui.edgeMode) ? ui.edgeMode : modes[0];
      const MODE_NAME = { goods: 'Set goods', out: 'Move output', in: 'Choose inputs' };
      const cellAt = (x, y, kid) => el('span', { style: `grid-column:${x + 2};grid-row:${y + 2}` }, kid);
      const body = F.footTiles(r, i, c.t, c.d).map(j => cellAt(j % W - x0, ((j / W) | 0) - y0, el('span', { class: 'foot' })));
      const tap = p => mode === 'goods' ? F.setPortGood(S, r, i, p.j, p.side) : (dumpMap ? F.setDump : mode === 'in' ? F.setIn : F.setOut)(S, r, i, p.j, p.side);
      const label = p => mode === 'goods' ? (p.it ? `${p.kind === 'out' ? 'Gives' : 'Takes'} ${ITEMS[p.it].n}${p.fixed ? ': fixed' : ': tap for the next good'}` : 'Closed')
        : p.kind === 'out' ? 'The output' : dumpMap ? 'Send waste out here' : mode === 'in' ? (p.kind === 'in' ? (F.isCache(c.t) ? 'Input: tap to close or to choose it alone' : 'Input: tap to close') : 'Closed: tap to open') : 'Make this the output';
      const edges = F.footPorts(S.rooms[r], r, i).filter(p => mode !== 'goods' || p.kind !== 'closed').map(p => cellAt(p.j % W - x0 + F.DX[p.side], ((p.j / W) | 0) - y0 + F.DY[p.side],
        btn(mode === 'goods' && p.it ? itemIcon(p.it, 18) : p.kind === 'closed' ? '×' : (p.kind === 'out' ? ARROW_OUT : ARROW_IN)[p.side], () => { if (result(tap(p))) changed(); },
          { class: 'chip side ' + p.kind + (p.fixed ? ' fixed' : ''), 'aria-pressed': String(mode === 'goods' ? p.kind === 'in' : mode === 'in' ? p.kind === 'in' : p.kind === 'out'), 'aria-label': label(p), title: label(p), 'data-cost': mode === 'goods' || c.retooled ? 0 : F.retoolCost(S, c.t) })));
      if (modes.length > 1) kids.push(line(modes.map(m => btn(MODE_NAME[m], () => { ui.edgeMode = m; renderInspector(); }, { class: 'chip', 'aria-pressed': String(mode === m) })),
        el('span', { class: 'dim' }, mode === 'goods' ? 'One good to a port' : c.inAt ? `Takes goods on ${c.inAt.length} of ${F.inPorts(Object.assign({}, c, { inAt: null })).length} edges` : 'Takes goods on every edge')));
      kids.push(line(el('span', { class: 'dim' }, mode === 'goods' ? (fixed ? 'Ports · turn it to move them' : 'Ports · one good each, free') : dumpMap ? (c.retooled ? 'Waste out' : `Waste out · {research:retool/l} ${money(F.retoolCost(S, c.t))} once`) : fee()), el('div', { class: 'edges', style: `grid-template-columns:repeat(${fw + 2},var(--cell))` }, body, edges)));
    }
    if (c.t === 'belt' || c.t === 'split' || c.t === 'bridge') kids.push(line(el('span', {}, `Up to ${per(F.beltRate(S, r))} /s`)));
    if (c.t === 'belt' || c.t === 'split') {
      // Edit the sides as a draft; the tile changes whenever the draft makes a working piece.
      const kind = c.t, key = `${r}:${i}`, manual = kind === 'belt' ? !!c.ins : !!(c.ins && c.outs);
      const shown = kind === 'belt' ? { ins: c.ins || fedSides(r, i).filter(k => k !== c.d), outs: [c.d] } : F.splitLinks(S.rooms[r], r, i);
      if (!ui.draft || ui.draft.key !== key) ui.draft = { key, p: { ins: shown.ins.slice(), outs: shown.outs.slice() } };
      const apply = p => {
        ui.draft.p = p;
        if (!pieceOk(p, kind)) { toast(PIECE_HINT[kind]); return renderInspector(); }
        if (result(kind === 'belt' ? F.setBelt(S, r, i, p.outs[0], p.ins) : F.setSplit(S, r, i, p.ins, p.outs))) changed(); else renderInspector();
      };
      kids.push(el('div', { class: 'row line picks' },
        btn(manual ? 'Set by hand' : 'Auto', () => {
          if (!manual) return apply({ ins: ui.draft.p.ins.length ? ui.draft.p.ins : [opp(c.d)], outs: ui.draft.p.outs.length ? ui.draft.p.outs : [c.d] });
          ui.draft = null;
          if (result(kind === 'belt' ? F.setBelt(S, r, i, c.d, null) : F.setSplit(S, r, i, null, null))) changed();
        }, { class: 'chip', 'aria-pressed': String(manual), 'aria-label': manual ? 'Set by hand: tap to go back to automatic' : 'Automatic: tap to set by hand' }),
        sideEditor(ui.draft.p, kind, apply)));
    }
    if (c.trip) actions.unshift(btn('{Reboot}', () => { if (result(F.reboot(S, r, i))) changed(); }, { class: 'primary', 'data-act': 'reboot' })); // free, paused too
    if (c.t === 'lift') actions.push(btn('Go to ' + roomName(c.to), () => { goRoom(c.to); select(c.to, c.at); }, { class: 'primary' }));
    // A line stuck behind a good nothing ahead will take, or a machine full of the wrong mix, can be emptied by hand. The goods are lost.
    if (c.q || c.lanes || F.isMachine(c.t)) {
      const clearKey = `clear:${r}:${i}`;
      actions.push(btn('Clear goods', () => {
        if (F.isCache(c.t) && c.q.length && !armed(clearKey)) return toast('Tap Clear goods again to empty this buffer');
        const res = F.clearGoods(S, r, i);
        if (result(res)) { toast(res.n ? `Threw away ${res.n} ${res.n === 1 ? 'good' : 'goods'}` : 'Nothing to clear'); changed(); }
      }, { 'data-act': 'clear' }));
    }
    if (c.t === 'exit') actions.push(btn('Go to ' + roomName(c.from), () => { goRoom(c.from); select(c.from, c.at); }));
    if (F.isBig(c.t) || c.t === 'belt' || c.t === 'sorter' || c.t === 'exit' || F.isMaker(c.t) || F.isBooster(c.t) || F.isDump(c.t) || (F.isDoor(c.t) && F.intakeLevel(S) < 4)) actions.unshift(btn('Turn', () => { if (result(F.turn(S, r, i))) changed(); }));
    if (F.hasSide(c.t)) actions.push(btn('Flip side', () => { if (result(F.flip(S, r, i))) changed(); }));
  }
  actions.push(btn('Move', () => { const from = { r, i }; setTool('move'); ui.moveFrom = from; renderContext(); }));
  actions.push(staff ? btn('Send to bench', () => { if (result(F.remove(S, r, i))) { ui.sel = null; changed(); } })
    : btn(`Delete +${money(F.refundOf(S, c))}`, () => { F.remove(S, r, i); ui.sel = null; changed(); }, { class: 'danger' }));
  kids.splice(1, 0, el('div', { class: 'row actions' }, actions));
  if (ui.modals) {
    inspectorFloor = makeInspectorFloor(c, r, i, staff);
    kids.splice(2, 0, inspectorFloor.node);
  }
  const top = box.scrollTop, mapX = previousFloor?.viewport.scrollLeft, mapY = previousFloor?.viewport.scrollTop;
  box.replaceChildren(...kids); box.hidden = false; box.scrollTop = top;
  if (inspectorFloor) {
    const view = inspectorFloor, p = previousFloor;
    if (p && p.r === r && p.i === i && p.left === view.left && p.top === view.top && p.cols === view.cols && p.rows === view.rows) {
      view.viewport.scrollTo(mapX, mapY);
    } else {
      // Start over the selection in a large area; the player can pan to the room's edges.
      const w = ROOMS[r].w, tile = view.canvas.offsetWidth / view.cols;
      view.viewport.scrollTo((i % w - view.left + .5) * tile - view.viewport.clientWidth / 2,
        (Math.floor(i / w) - view.top + .5) * tile - view.viewport.clientHeight / 2);
    }
  }
  goodsSig = '';
  liveInspector();
  inspectorScroll();
}
/* Show the inspector's scrollbar and arrows only while it has more than fits, the up arrow faint at the top and
   the down arrow faint at the bottom. */
function inspectorScroll() {
  const box = $('inspector'), bar = $('iscroll');
  const more = !box.hidden && box.scrollHeight > box.clientHeight + 2;
  box.classList.toggle('scrolls', more); bar.hidden = !more;
  if (!more) return;
  const max = box.scrollHeight - box.clientHeight, top = Math.min(box.scrollTop, max);
  $('iup').classList.toggle('off', top <= 1); $('idown').classList.toggle('off', top >= max - 1);
  const track = $('itrack').clientHeight, h = Math.max(14, track * box.clientHeight / box.scrollHeight), thumb = $('ithumb');
  thumb.style.height = h + 'px'; thumb.style.top = (track - h) * top / max + 'px';
}
$('inspector').addEventListener('scroll', inspectorScroll, { passive: true });
new ResizeObserver(inspectorScroll).observe($('inspector'));
for (const [id, dir] of [['iup', -1], ['idown', 1]]) $(id).addEventListener('click', () => {
  const box = $('inspector');
  box.scrollBy({ top: dir * Math.max(40, box.clientHeight * 0.7), behavior: 'smooth' });
});
/* What a building does to the air, as plain facts (pollution only). */
function smogText(c, r, i) {
  if (!F.mech(S, 'pollution')) return '';
  const by = sim.cover && sim.cover[r] && sim.cover[r].get(i), best = F.bestScrub(S, S.rooms[r], by);
  const half = best ? ` (${pct(best.cut)} less: {build:${best.c.t}/la} is at work)` : by ? ' ({build:scrubber/la} is in reach, but out of fuel)' : '';
  const n = x => per(x * Math.max(0, 1 - sim.B.smog) * (1 - F.staffStat(staffMods(), r, i, 'smog')));
  if (c.t === 'buyer') return `{Smog}: ${n(F.SMOG.buy)} a second while buying${half}`;
  if (F.isMachine(c.t)) {
    const x = F.smogOf(c.t, c.op);
    return x < 0 ? `Takes ${per(-x)} {smog} a second out of the {air} while it runs` : `{Smog}: ${n(x)} a second while running${half}`;
  }
  if (c.t === 'seller' || c.t === 'bigsell') return `{Smog}: ${n(F.SMOG.sale)} for each good sold, ${n(F.SMOG.dump)} for {item:slag/l} or {item:scrap/l}${half}`;
  if (c.t === 'lab' || c.t === 'biglab') return `{Smog}: none for study, but ${n(F.SMOG.dump)} for each {item:slag/l} or {item:scrap/l}${half}`;
  if (F.isScrubber(c.t)) { const n = squareOf(c.t); return `While it burns, the buildings in its ${n}×${n} square make ${pct(F.scrubCut(S, c.t))} less {smog}; where several reach one, the strongest counts. Its reach shows on the {floor} while it is selected.`; }
  if (F.isPlant(c.t)) return `{Smog}: ${n(F.PLANTS[c.t].smog)} a second while it burns`;
  if (c.t === 'heatcore') return `{Smog}: ${n(F.HEAT.smog)} a second while it burns`;
  return '';
}
const rustValue = pts => pct(1 - F.worth(Math.max(0, F.PAR - pts)) / F.worth(F.PAR)); // without purity, what points cost
/* What rust does here (rust only): how much purity goods lose on the way, or how fast a belt rusts them. */
function rustText(c, r, i) {
  if (!F.mech(S, 'rust')) return '';
  if (F.BELTS.has(c.t)) {
    const k = F.staffStat(staffMods(), r, i, 'rust');
    if (k >= 1) return '{Rust}: none here, while {staff} look after it';
    return `{Rust}: goods lose a point${F.pure(S) ? ' of {purity}' : ' (2% of their value)'} for every ${per(F.rustTiles(S) / (1 - k))} tiles of {belt}${k ? ' like this one' : ''}`;
  }
  if (c.rl !== undefined) return `{Rust}: goods arrive ${per(c.rl)} points less {pure}${F.pure(S) ? '' : `, worth ${rustValue(c.rl)} less`}, on average`;
  return '';
}
/* How worn a machine is, and what that costs it (wear only). */
function wearText(c, r, i) {
  if (!F.mech(S, 'wear') || !F.isMachine(c.t)) return '';
  const by = sim.depots && sim.depots[r] && sim.depots[r].get(i), k = F.repairOf(S.rooms[r], by);
  return `{Wear}: ${pct(F.wearOf(c))}, running at ${pct(F.wornSpeed(S, c, sim.B, F.staffStat(staffMods(), r, i, 'wear')))} of its speed · {wear} class ${F.wearClass(c.t)} of 3` +
    (k ? ` · {depot/a} burning tier-${k} goods holds it near ${pct(F.wearHold(c.t, k, c.op))} while it works` : by ? ' · {depot/a} is in reach, but out of {shaped/s}' : '');
}
/* What a building does to the power, as plain facts (power only). */
function powerText(c, r, i) {
  if (!F.mech(S, 'power')) return '';
  const draw = F.drawOf(c.t) * Math.max(0, 1 - sim.B.power) * (1 - F.staffStat(staffMods(), r, i, 'power')), make = x => per(x * (1 + sim.B.gen));
  if (F.isPlant(c.t)) {
    const k = F.bundleOf(S, r, i);
    return `Makes ${make(F.plantKw(S, c.t, k))} {kW} while it burns {item:${F.BURNERS[c.t].fuel}/l} · ${k} of 4 sides touch {generator/a} or {build:solar/l}: +${pct(k * F.bondOf(S, c.t))}`;
  }
  if (c.t === 'solar') return `Makes ${make(F.POWER.solar)} {kW}, always`;
  if (!draw) return '';
  const v = F.voltage(S, roomNow());
  return `{Power}: draws ${per(draw)} {kW} while ${F.isMachine(c.t) ? 'running' : c.t === 'buyer' ? 'buying' : 'burning'}${v < 1 ? ` · {brownout}: running at ${pct(v)}` : ''}`;
}
let goodsSig = '';
function liveInspector() {
  const c = ui.sel && S.rooms[ui.sel.r][ui.sel.i], e = $('i-status');
  if (inspectorFloor && c) {
    const { r, i, reach } = inspectorFloor, staff = c.t === 'staff' && S.staff.find(a => a.id === c.sid);
    if (reach !== inspectorReach(c, r, i, staff)) return renderInspector();
  }
  if (!c || !e) return;
  const [text, tone] = status(c, ui.sel.r, ui.sel.i);
  e.textContent = tr(text); e.style.color = `var(--${tone})`;
  if ($('i-load')) $('i-load').textContent = tr('busy ' + pct(F.load(c)));
  if ($('i-wear')) $('i-wear').textContent = tr(wearText(c, ui.sel.r, ui.sel.i));
  if ($('i-cache')) $('i-cache').textContent = tr(`${c.q.length} / ${F.CACHE[c.t]} goods stored`);
  if ($('i-dump')) $('i-dump').textContent = tr(`Holds ${c.q.length} of ${F.DUMPS[c.t].hold}`);
  if ($('i-flow')) $('i-flow').textContent = tr(`${per(c.flow || 0)} /s · ${pct(c.jam || 0)} congested`);
  if ($('i-flux')) { // a depot burns any Shape good: name the one burning and its repair tier (1 to 3)
    const b = F.BURNERS[c.t], now = c.t === 'depot' && ITEMS[c.fi] ? `${ITEMS[c.fi].n}, tier ${F.REPAIR[c.fi]}` : F.isBooster(c.t) && ITEMS[c.fi] ? ITEMS[c.fi].n : '';
    $('i-flux').textContent = tr(F.isBooster(c.t) ? `Fuel ${c.fx} of ${b.hold}` : `${c.t === 'depot' ? '{Shaped/s}' : ITEMS[b.fuel].n} ${c.fx} of ${b.hold}`) + (F.burning(c) ? tr(` · ${now ? now + ', ' : ''}${Math.ceil(c.burn)}s left on this one`) : ''); // two sentences: Chinese has a line for each
  }
  const box = $('i-goods');
  if (!box) return;
  const held = holding(c), sig = JSON.stringify(held);
  if (sig === goodsSig) return;
  goodsSig = sig;
  // A machine holding a lot shows each good once with a count (and the average purity) so the row still fits.
  if (F.isCache(c.t) || held.length > 8) {
    const by = {};
    for (const [k, pu] of held) (by[k] || (by[k] = [])).push(pu);
    box.replaceChildren(...Object.keys(by).map(k => el('span', {}, itemIcon(k, 20, Math.round(by[k].reduce((a, b) => a + b, 0) / by[k].length)),
      '×' + by[k].length + (F.pure(S) ? ' ' + Math.round(by[k].reduce((a, b) => a + b, 0) / by[k].length) + '%' : ''))));
  } else box.replaceChildren(...held.map(([k, pu]) => el('span', {}, itemIcon(k, 20, pu), F.pure(S) ? pu + '%' : '')));
}

/* ================= panels ================= */
// Research appears with labs or away upgrades, and staff with the payroll milestone.
const TABS = [ // named in the dictionary's `tab`
  ['floor', () => true], ['research', () => researching() || F.feature(S, 'away')], ['staff', () => F.feature(S, 'staff') || S.staff.length > 0],
  ['journal', () => true], ['menu', () => true],
];
function openPanel(id) {
  hideTip();
  if (ui.panel === 'research' && id !== 'research') ui.fresh.clear(); // new ideas have been seen
  if (id === 'journal') ui.jping = false;
  ui.panel = id === 'floor' ? null : id; ui.look = false; ui.sel = null; ui.stroke = null; ui.arm = null; ui.menu = null;
  renderInspector(); renderSheet(); renderTools(); renderPanel(); $('pbody').scrollTop = 0; renderTabs();
}
function renderTabs() {
  const tabs = TABS.filter(t => t[1]());
  $('tabs').style.gridTemplateColumns = `repeat(${tabs.length}, 1fr)`;
  $('tabs').replaceChildren(...tabs.map(([id]) => btn(FW.word('tab', id), () => openPanel(id), { 'data-tab': id, 'aria-pressed': String((ui.panel || 'floor') === id) })));
  hud();
}
const FEATURE_NAME = { charterlen: 'Choose how long each {charter} runs: 2 to 6 hours', charter2: 'Two rerolls of each {charter} offer', charter3: 'Three rerolls of each {charter} offer', undo2: 'Undo up to 10 edits', undo3: 'Undo up to 15 edits', bp10: 'Save up to 10 blueprints', bp20: 'Save up to 20 blueprints', sensing: '{Build:split/s} skip lines that are queuing or backed up; {build:sorter/s} can send everything aside when backed up', balance: '{Build:split/s} send each good down the line with the most room', intake1: '{Build:seller/s} and {build:lab/sl} open a second, opposite side', intake2: 'Choose any two open sides for {build:seller/sl} and {build:lab/sl}',
  intake3: 'Choose up to three open sides, and wide {build:seller/sl} and {build:lab/sl}', intake4: '{Build:seller/s} and {build:lab/sl}, wide ones too, open on every side', retool: 'Choose the in, out and waste sides of {machine/a} and {build:sorter/sl}', retool2: 'Feed {machine/a} on one to three sides, and move a big one’s output', retool3: 'Close edges of a big {machine}, down to one for each good it takes', retool4: 'Feed a big {machine} on as few as one edge', routing: '{Build:split/s} can favour one side, and {machine:converter/s} can spill spares', puritysort: '{Build:sorter/s} can split a line by {purity} instead', modes: '{op:clean} and {op:over} modes for {machine/s}', labs: '{Build:lab/s} discovered', staff: 'Hiring opens: the {tab:staff} screen', away: '{Nightshift} {upgrade/s} in {tab:research} → {Upgrade/s}', ratios: 'What every {machine} eats and makes a second', fixer2: '{Build:fixer/s} reach 6 tiles and look every 3 seconds', fixer3: '{Build:fixer/s} reach 8 tiles and look every 2 seconds', ledger: 'A ledger in the journal', liftsale: '{Build:lift/s} on sale: a cent off each',
  talentnetwork: 'Moves 5% of applicants up one rarity',
  activetune: 'Freely adjust each kind of {machine} to any purchased tuning level in its inspector',
  finetune: 'Five more levels of tuning for every kind of {machine}' };
const BONUS_NAME = { crate: 'from {crate/s}', gold: 'chance of a golden {crate}', value: 'sale value', speed: '{machine} speed', rp: '{research}', air: '{smog} the {air} clears', gen: '{power} made', mains: '{power} from the {mains}', steam: '{steam} from every {vent}' };
/* What a milestone or research gives, in words. */
function gifts(g) {
  const out = [];
  if (g.feature) out.push(FEATURE_NAME[g.feature]);
  for (const id of [].concat(g.up || [], g.ups || [])) out.push('New {upgrade}: ' + F.REPEAT.find(u => u.id === id).n);
  if (g.bonus) for (const k in g.bonus) out.push(k === 'smog' ? `−${pct(g.bonus[k])} {smog}` : k === 'power' ? `−${pct(g.bonus[k])} {power} drawn`
    : k === 'wear' ? `−${pct(g.bonus[k])} speed lost to {wear}` : k === 'leak' ? `−${pct(g.bonus[k])} lost from {build:pipe/sl}` : `+${pct(g.bonus[k])} ${BONUS_NAME[k]}`);
  if (g.set !== undefined) out.push(`+${pct(F.PLOT_SET)} speed in the ${ROOMS[g.set].n} and its {plot/s}, {belt/s} included, and +1 good on each {belt} tile there`);
  if (!out.length) out.push('Bragging rights'); // the look achievements
  return out;
}
/* Reward buttons open the same details on a tap, keyboard activation, or a hold. */
function rewardPreview(name, icon, text, note, cls = '') {
  let timer, x, y;
  const cancel = () => clearTimeout(timer);
  const open = source => {
    cancel();
    const m = $('modal');
    if (!m.hidden || !source.isConnected) return;
    hideTip();
    const close = () => { m.hidden = true; source.focus(); renderCoach(); };
    const done = btn('Close', close);
    m.replaceChildren(el('div', { class: 'card info', role: 'dialog', 'aria-modal': 'true', 'aria-label': name,
      onkeydown: e => {
        if (e.key === 'Escape') close();
        if (e.key === 'Tab') e.preventDefault(); // Close is the dialog's only focusable element.
      } },
      el('div', { class: 'row' }, icon && icon(48), el('h2', { class: 'grow' }, name)),
      el('p', { class: 'text' }, text), note && el('p', { class: 'note' }, note), done));
    m.hidden = false;
    done.focus();
  };
  return btn([icon && icon(24), name], e => open(e.currentTarget), {
    class: 'reward ' + cls, 'aria-haspopup': 'dialog',
    onpointerdown: e => {
      if (!e.isPrimary || e.button !== 0) return;
      cancel();
      x = e.clientX; y = e.clientY;
      const currentTarget = e.currentTarget;
      timer = setTimeout(() => open(currentTarget), 450);
    },
    onpointermove: e => { if (Math.hypot(e.clientX - x, e.clientY - y) > 8) cancel(); },
    onpointerup: cancel, onpointerleave: cancel, onpointercancel: cancel,
    oncontextmenu: e => { e.preventDefault(); open(e.currentTarget); },
  });
}
const FEATURE_DETAILS = {
  reroll: ['Reroll job applicants', 'Bank a reroll on the {tab:staff} screen. Spend it to get three new applicants immediately. It refills after the normal wait for the next batch.'],
  seats25: ['Up to 25 {staff} seats', 'You can buy up to 25 seats from the {tab:staff} screen.'],
  seats50: ['Up to 50 {staff} seats', 'You can buy up to 50 seats from the {tab:staff} screen.'],
  seats100: ['Up to 100 {staff} seats', 'You can buy up to 100 seats from the {tab:staff} screen.'],
  scrubtune: ['Tune {build:scrubber/sl}', 'Buy tuning levels in a scrubber’s inspector to make it more effective.'],
  crews: ['{Build:depot/s} reach further', 'A {build:depot} can repair {machine/s} on the 24 tiles around it, not 12.'],
  coated: ['{Belt/s} {rustverb} more slowly', 'Goods can travel twice as many {belt} tiles before losing a point of {purity}.'],
  sealed: ['{Belt/s} {rustverb} even more slowly', 'Goods can travel twice as many {belt} tiles as with coated {belt/s} before losing a point of {purity}.'],
};
function unlocks(t) {
  const buildings = t.machines.filter(m => F.live(S, F.BUILD[m]) && !F.unlocked(S, m));
  const upgrades = t.ups.map(id => F.REPEAT.find(u => u.id === id)).filter(u => F.live(S, u));
  const achievements = F.goals(S).filter(m => m.research === t.id && !F.mileShown(S, m));
  const feature = FEATURE_DETAILS[t.feature], effect = FEATURE_NAME[t.feature];
  return el('div', { class: 'unlocks' },
    t.ores.map(o => rewardPreview(ITEMS[o].n, size => buildIcon('buyer', size, o),
      ['{Purchaser/a} can buy and deliver this good. Choose it in the {menu:ores} build menu.', factOf(o)].filter(Boolean).join('\n\n'), factNote(o))),
    buildings.map(m => rewardPreview(F.BUILD[m].n, size => buildIcon(m, size),
      F.isMachine(m) ? machineTip(m) : HELP[m][1], F.isMachine(m) ? factNote(MACHINES[m].out, m) : '')),
    upgrades.map(u => rewardPreview(u.n, null, `${u.d}\n\nBuy up to ${u.max} levels in {Upgrade/s}.`, null, 'gift')),
    feature && rewardPreview(feature[0], null, feature[1], null, 'gift'),
    effect && rewardPreview(effect, null, 'This takes effect when you complete the {research}.', null, 'gift'),
    t.bonus && gifts({ bonus: t.bonus }).map(text =>
      rewardPreview(text, null, 'This bonus applies for the rest of this run after you complete the {research}.', null, 'gift')),
    achievements.map(m => rewardPreview(m.n, size => pinIcon(m.id, FW.skin(), true, size),
      `This {milestone} becomes visible in the Journal.\n\n${m.goal}\n\nReward: ${gifts(m.gives).join(', ')}`, null, 'gift')));
}
/* One line of a clue: the good, what to do with it, and how far along it is. Kept current by liveMeters. */
function clueLine([kind, item, n]) {
  const key = [kind, item, n].join('|'), have = Math.min(n, F.tally(S, kind, item));
  return el('div', { class: 'clue' },
    el('div', { class: 'row' }, item === '*' ? null : goodIcon(item, 20),
      el('span', { class: 'grow' }, kind === 'seat' ? FW.word('clue', kind) : [
        kind === 'jam' ? tr('Any {machine}') : item === '*' ? 'Any goods' : goodName(item),
        el('span', { class: 'dim' }, ' · ' + FW.word('clue', kind)),
      ]),
      el('span', { class: 'tag', 'data-tally': key }, `${fmt(have)}/${fmt(n)}`)),
    el('div', { class: 'meter rp' }, el('i', { 'data-tally': key, style: `width:${pct(have / n)}` })));
}
function treeBody() {
  const by = { open: [], clue: [], known: [], done: [], hidden: [] };
  const list = F.ideas(S);
  for (const t of list) by[F.ideaState(S, t)].push(t);
  by.open.sort((a, b) => F.ideaCost(S, a) - F.ideaCost(S, b));
  const found = list.length - by.hidden.length - by.clue.length;
  const fresh = t => ui.fresh.has(t.id) ? el('span', { class: 'new' }, 'NEW') : null;
  const open = t => { const cost = F.ideaCost(S, t); return el('div', { class: 'card' },
    el('div', { class: 'row' }, el('h3', { class: 'grow' }, t.n, fresh(t)),
      btn(rp(fmt(cost)), () => { if (result(F.buyResearch(S, t.id))) { toast(t.n + ' researched'); ui.fresh.delete(t.id); changed(); renderPanel(); } }, { 'data-rp': cost, class: 'primary', disabled: S.rp < cost })),
    unlocks(t), el('div', { class: 'meter rp' }, el('i', { 'data-need': cost, style: `width:${pct(Math.min(1, S.rp / cost))}` }))); };
  const clue = t => el('div', { class: 'card clue-card' },
    el('div', { class: 'row' }, el('h3', { class: 'grow' }, F.knownIdea(S, t.id) ? t.n : '???'), el('span', { class: 'tag' }, F.knownIdea(S, t.id) ? 'Known from an earlier run' : 'An idea is forming')), t.clue.map(clueLine));
  const known = t => el('div', { class: 'card locked' }, el('h3', {}, t.n), unlocks(t), el('p', { class: 'dim' }, 'Needs earlier {research} first'));
  const out = [el('p', { class: 'dim' }, `Ideas found: ${found} of ${list.length}. {Build:lab/s} turn goods into {rp}, and studying new goods gives people ideas.`)];
  if (by.open.length || by.known.length) out.push(el('p', { class: 'dim' }, 'Tap or hold a reward to see what it does.'));
  if (by.open.length) out.push(el('h3', {}, 'Ready to research'), ...by.open.map(open));
  if (by.clue.length) out.push(el('h3', {}, 'Ideas forming'), ...by.clue.map(clue));
  if (by.known.length) out.push(el('h3', {}, 'Waiting'), ...by.known.map(known));
  if (by.done.length) out.push(el('h3', {}, 'Done'), el('p', { class: 'dim' }, by.done.map(t => t.n).join(', ')));
  if (by.hidden.length) out.push(el('p', { class: 'dim' }, `${by.hidden.length} more ${by.hidden.length === 1 ? 'idea hasn’t' : 'ideas haven’t'} occurred to anyone yet.`));
  return out;
}
const openUps = () => F.REPEAT.filter(u => F.live(S, u) && F.upOpen(S, u.id));
const upsHere = () => F.REPEAT.filter(u => F.live(S, u)); // the upgrades this run has
function upgradesBody() {
  const list = openUps();
  return [...list.map(u => {
    const lvl = S.rep[u.id], max = lvl >= u.max, cost = F.repeatCost(S, u);
    return el('div', { class: 'card' }, el('div', { class: 'row' },
      el('div', { class: 'grow' }, el('h3', {}, u.n), el('p', { class: 'dim' }, `${u.d} · ${lvl}/${u.max}`)),
      btn(max ? 'Maxed' : rp(fmt(cost)), () => { if (result(F.buyRepeat(S, u.id))) { changed(); renderPanel(); } }, { class: 'primary', 'data-rp': max ? 0 : cost, disabled: max || S.rp < cost })));
  }), list.length < upsHere().length && el('p', { class: 'dim' }, `{Upgrade/s} found: ${list.length} of ${upsHere().length}. {Milestone/s} and {research} turn up the rest.`),
    ...(F.feature(S, 'away') ? awayUpgrades() : [])];
}
function awayUpgrades() {
  const out = [el('h3', {}, 'While you’re away'), el('p', { class: 'dim' }, `${pct(F.awayRate(S))} rate, up to ${F.awayHours(S)} hours`)];
  for (const u of F.AWAY) {
    const lvl = S.away[u.id], max = lvl >= u.max, cost = F.awayCost(S, u);
    out.push(el('div', { class: 'card' }, el('div', { class: 'row' }, el('div', { class: 'grow' }, el('h3', {}, u.n), el('p', { class: 'dim' }, `${u.d} · ${lvl}/${u.max}`)),
      btn(max ? 'Maxed' : money(cost), () => { if (result(F.buyAway(S, u.id))) { changed(); renderPanel(); } }, { class: 'primary', disabled: max, 'data-cost': max ? 0 : cost }))));
  }
  return out;
}
/* Every machine you can build, then every good, unknown ones as question marks. */
function bookBody() {
  const out = [], ratio = F.feature(S, 'ratios'), pu = F.PAR + 2 * S.rep.assay, at = F.pure(S) ? ` at ${pu}%` : '';
  if (!ratio) out.push(el('p', { class: 'dim' }, 'Rates are per {machine}. Somebody may yet work out how they fit together.'));
  else out.push(el('p', { class: 'dim' }, `Each {machine} at full speed, with your {research} and its best tuning. {Purchaser/a} delivers ${per(F.buyRate(S, null))} ore a second. How many of each to build is yours to work out.`));
  for (const t of Object.keys(MACHINES).filter(k => F.unlocked(S, k))) {
    const m = MACHINES[t];
    out.push(el('div', { class: 'card' },
      el('div', { class: 'row' }, buildIcon(t, 32), el('div', { class: 'grow' }, el('h3', {}, m.n),
        el('p', { class: 'dim' }, `Makes ${per(F.craftRate(S, t, null) * F.makes(m))}/s${m.out ? ` · ${money(F.saleValue(S, m.out, pu, null))} each${at}` : ''}${S.tune[t] ? ` · best tuned ${S.tune[t]}/${F.tuneMax(S)}` : ''}`))),
      recipe(t, 24), ratio && el('div', { class: 'row wrap' }, el('span', { class: 'dim' }, 'Eats'), ratios(t))));
  }
  const ids = Object.keys(ITEMS), known = ids.filter(k => F.seen(S, k));
  out.push(el('h3', {}, 'Goods'), el('p', { class: 'dim' }, `Found ${known.length} of ${ids.length}`),
    el('div', { class: 'goods-grid' }, ids.map(k => el('span', { class: F.seen(S, k) ? '' : 'unknown' }, goodIcon(k, 28), goodName(k),
      F.seen(S, k) && factOf(k) && tipBtn(factOf(k), null, factNote(k))))));
  return out;
}
/* Mastery: each kind of machine tuned all the way, as a collection. Locked kinds stay out of the grid but count. */
function mastery() {
  const kinds = Object.keys(MACHINES).filter(k => F.live(S, MACHINES[k])), top = F.TUNE.max + F.TUNE.fine;
  return [el('h3', {}, 'Mastery'), el('p', { class: 'dim' }, `${kinds.filter(k => F.mastered(S, k)).length} of ${kinds.length} {machine/s} tuned to level ${top}. A mastered {machine} shows a gold mark on the {floor}.`),
    el('div', { class: 'goods-grid' }, kinds.filter(k => F.unlocked(S, k)).map(k => el('span', { class: F.mastered(S, k) ? 'mastered' : 'unknown' }, buildIcon(k, 28), MACHINES[k].n, el('span', { class: 'dim' }, `${S.tune[k] || 0}/${top}`))))];
}
const unitText = (unit, n) => unit === '$' ? money(n) : unit === '%' ? Math.floor(n) + '%' : unit === 's' ? clock(n) : fmt(n);
// For a Flawless milestone, how its room stands now, so a timer stuck at 0:00 says why.
const flowNow = m => { if (m.id === 'redline') { const sup = F.supplied(S); return S.pw.use > 0 && sup > 0 ? `Now: ${Math.floor(S.pw.use / sup * 100)}% of your {power} in use` : ''; } const r = F.ROOMS.findIndex(def => 'flawless_' + def.id === m.id); if (r < 0 || r >= F.roomCount(S)) return ''; const f = F.roomFlow(S, r); return `Now: ${many(f.n, '{machine}')} of ${f.kinds} ${f.kinds === 1 ? 'kind' : 'kinds'}, ${f.load}% busy`; };
const mileText = m => { const [have, need] = m.progress(S); return `${unitText(m.unit, Math.min(have, need))} / ${unitText(m.unit, need)}`; };
function pinIcon(id, look, outline = false, size = 48) {
  const c = icon(size, g => g.drawImage(A.pin(id, look, outline), 0, 0), 96);
  c.className = 'enamel-pin';
  return c;
}
function goalsBody() {
  // Milestones reached in an earlier run but not yet in this one show greyed, with how to reach them again.
  const list = F.goals(S), done = list.filter(m => S.mile[m.id]), before = m => !S.mile[m.id] && S.legacy.miles.includes(m.id);
  const sight = list.filter(m => !before(m) && !S.mile[m.id] && F.mileShown(S, m)), earlier = list.filter(before);
  const goal = m => {
    const [have, need] = m.progress(S), lvl = S.legacy.mile[m.id], now = flowNow(m);
    return el('div', { class: before(m) ? 'card achievement earlier' : 'card achievement' },
      pinIcon(m.id, FW.skin(), !before(m)), el('div', { class: 'achievement-info' },
        el('div', { class: 'row' }, el('h3', { class: 'grow' }, m.n), el('span', { class: 'tag', 'data-mile': m.id }, mileText(m))),
        before(m) && el('p', { class: 'dim' }, `Earned in an earlier run${lvl !== undefined ? ` (prestige ${lvl})` : ''}`),
        el('p', {}, m.goal), el('div', { class: 'meter' }, el('i', { 'data-mile': m.id, style: `width:${pct(Math.min(1, have / need))}` })),
        now && el('p', { class: 'dim', 'data-now': m.id }, now),
        el('p', { class: 'dim' }, 'Reward: ' + (S.legacy.miles.includes(m.id) ? gifts(m.gives).join(', ') : '???'))));
  };
  const reached = m => el('div', { class: 'card achievement done' }, pinIcon(m.id, FW.skin()),
    el('div', { class: 'achievement-info' }, el('h3', {}, m.n), el('p', { class: 'dim' }, m.goal),
      el('p', { class: 'gift' }, gifts(m.gives).join(', '))));
  const hidden = list.length - done.length - sight.length - earlier.length;
  return [completionCard(), el('p', { class: 'dim' }, `{Milestone/s} reached: ${done.length} of ${list.length}`),
    sight.length && el('h3', {}, 'In sight'), ...sight.map(goal),
    earlier.length && el('h3', {}, 'From earlier runs'), ...earlier.map(goal),
    done.length && el('h3', {}, 'Reached'), ...done.slice().reverse().map(reached),
    hidden > 0 && el('p', { class: 'dim' }, `${hidden} more not yet in sight.`), ...mastery()];
}
/* ---- prestige ---- */
const many = (n, word) => `${fmt(n)} ${n === 1 ? word : FW.pluralOf(word)}`; // word may be a token: '{room}' makes '{room}s'
const staffers = n => `${fmt(n)} ${n === 1 ? '{member}' : '{member/s}'}`;
/* The way to a fresh start. Prestige 0 sees one teaser for pressures; from prestige 1 every pressure is shown, with this
   run's read-only, and starting over (open at any time) states as a fact whether this run counts. */
const LEVEL = id => F.LEVELS.find(L => L.mech === id);
const pressureList = ids => ids.length ? ids.map(id => LEVEL(id).n).join(', ') : 'no {pressure/s}';
const runName = () => `Prestige ${F.level(S)}${F.level(S) ? ' · ' + pressureList(F.pressuresOf(S)) : ''}`;
const starsOf = L => '★'.repeat(L.stars) + '☆'.repeat(3 - L.stars);
const seedText = g => `${money(g.money)} {seed} and ${rp(fmt(g.rp))}`;
const speedText = n => '×' + +F.speedOf(n).toFixed(1);
const crewText = n => n === 0 ? '' : n === 1 ? 'your one {member}' : `all ${staffers(n)}`; // who comes along
function countsText(info) {
  const lvl = F.level(S), on = info.now.length, need = F.full(lvl), hangar = ROOMS[F.PRESTIGE.gate - 1].n;
  if (info.counts) return `This run counts: starting over takes you to prestige ${info.next}.`;
  if (on < need) return `This run has ${on} of ${need} {pressure/s} on: starting over keeps you at prestige ${lvl}.`;
  if (S.sandbox) return `This run is a sandbox: it earns no new {milestone/s}, and starting over keeps you at prestige ${lvl}.`;
  return `Buy the ${hangar} for this run to count. Starting over before then keeps you at prestige ${lvl}.`;
}
/* Journal > Charters: the charter's clock as a bar (green: its term; yellow: lapsed, the old charter holding while a
   pick is due; red: the penalty) with a marker at now, the charter in force, the next one's length, and the offer. */
const hms = sec => { sec = Math.max(0, Math.ceil(sec)); return `${Math.floor(sec / 3600)}:${String(Math.floor(sec % 3600 / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`; };
const charterLeft = () => { const c = F.charterOf(S), ph = F.charterPhase(S); return ph === 'term' ? c.left - F.CHARTER.grace : ph === 'lapsed' ? c.left : 0; };
const PHASE = {
  held: { h: 'Pick your first {charter}', now: () => 'Pick {charter/a} below to start the {factory}', more: 'The {factory} waits for your pick, like a pause. You can still build.' },
  term: { h: '{Charter} in force', now: t => `Within {charter} time – ${t} left`, more: 'When the time is up, three new {charter/s} are offered, and this one holds for 3 hours more while you pick.' },
  lapsed: { h: '{Charter} up for renewal', now: t => `{Charter} {lapse} – ${t} until the penalty`, more: 'This {charter} still holds. Pick a new one below before the penalty.' },
  penalty: { h: 'Penalty!', now: () => 'Penalty – half speed and half worth until you pick', more: 'The old {charter} no longer counts. Until you pick a new one below, the whole {factory} runs at half speed, and goods sell and teach for half.' },
};
const phaseNow = () => tr(PHASE[F.charterPhase(S)].now(hms(charterLeft())));
const RED = 0.15; // the penalty's share of the bar: it lasts until a pick
const charterRun = c => (c.now ? c.term : c.len * 3600) + F.CHARTER.grace;
const charterMark = () => { const c = F.charterOf(S), ph = F.charterPhase(S); return ph === 'penalty' ? 1 - RED / 2 : ph === 'held' ? 0 : (1 - RED) * (1 - c.left / charterRun(c)); };
const at = x => (x * 100).toFixed(2) + '%';
function charterBar(c) {
  const g = (1 - RED) * (charterRun(c) - F.CHARTER.grace) / charterRun(c), y = 1 - RED - g, hours = h => h + unit('h');
  const seg = (k, w, label) => [el('i', { class: k, style: `width:${at(w)}` }), el('span', { style: `width:${at(w)}` }, label)];
  const [gi, gl] = seg('g', g, hours((charterRun(c) - F.CHARTER.grace) / 3600)), [yi, yl] = seg('y', y, hours(F.CHARTER.grace / 3600)), [ri, rl] = seg('r', RED, 'penalty');
  return el('div', { class: 'cbar', 'aria-hidden': 'true' }, el('div', { class: 'cbar-track' }, gi, yi, ri, el('b', { 'data-cmark': 1, style: `left:${at(charterMark())}` })), el('div', { class: 'cbar-lab dim' }, gl, yl, rl));
}
const charterSig = () => { const c = F.charterOf(S); return c ? [F.charterPhase(S), c.offer ? c.rolls : '-', F.rerollsOf(S), c.len, +F.feature(S, 'charterlen')].join('') : ''; };
// The Journal's buttons: pulsing yellow while a pick is due (or the first one, before the floor starts), red under the penalty.
function charterFlags(b) {
  const ph = F.charterPhase(S);
  b.classList.toggle('alarm', ph === 'penalty');
  b.classList.toggle('warn', ph === 'held' || ph === 'lapsed');
}
const clauseList = list => el('div', { class: 'clauses' },
  ...list.filter(c => c.m > 0).map(c => el('p', { class: 'good' }, '+ ' + F.clauseText(c))),
  ...list.filter(c => c.m < 0).map(c => el('p', { class: 'bad' }, '− ' + F.clauseText(c))));
function charterLength(c) {
  const [lo, hi] = F.CHARTER.lens, hs = [];
  for (let h = lo; h <= hi; h++) hs.push(btn(h + unit('h'), () => { if (result(F.setCharterLen(S, h))) { buzz(); renderPanel(); } }, { class: h === c.len ? 'primary' : '', 'aria-pressed': String(h === c.len) }));
  return el('div', { class: 'card' }, el('div', { class: 'row' }, el('h3', { class: 'grow' }, 'Next {charter} runs'), ...hs),
    el('p', { class: 'dim' }, 'From your next pick. Whatever its length, the penalty comes 3 hours after it ends.'));
}
function charterBody() {
  const c = F.charterOf(S), ph = F.charterPhase(S), P = PHASE[ph], out = [];
  if (!c) return out;
  out.push(el('div', { class: 'card ' + (ph === 'penalty' ? 'lapsed' : ph === 'term' ? '' : 'due') },
    el('h3', {}, P.h), charterBar(c),
    el('p', { class: ph === 'penalty' ? 'bad' : ph === 'term' ? 'good' : 'due', 'data-charter': 1 }, phaseNow()),
    el('p', { class: 'dim' }, P.more),
    ph !== 'penalty' && c.now && clauseList(c.now)));
  if (F.feature(S, 'charterlen')) out.push(charterLength(c));
  if (c.offer) {
    const left = F.rerollsOf(S) - c.rolls;
    out.push(el('div', { class: 'row' }, el('h3', { class: 'grow' }, 'On offer'),
      btn(`Reroll (${left} left)`, () => { if (result(F.rerollCharter(S))) { buzz(); renderPanel(); } }, { class: 'primary', disabled: left < 1 })));
    c.offer.forEach((list, k) => out.push(el('div', { class: 'card' },
      el('div', { class: 'row' }, el('h3', { class: 'grow' }, `${list.filter(x => x.m > 0).length} {boon/s}, ${list.filter(x => x.m < 0).length} {demerit/s}`),
        btn('Pick', () => {
          const first = ph === 'held';
          if (!result(F.pickCharter(S, k))) return;
          if (first) ui.paused = false; // the first pick starts the floor
          toast(`{Charter} picked: it runs ${c.term / 3600} hours${first ? '. The {factory} starts' : ''}`); changed(); renderPanel();
        }, { class: 'primary' })),
      clauseList(list))));
  }
  out.push(el('p', { class: 'dim' }, 'Time away counts. New {charter/s} are sized to the {room/s} you own: more {boon/s} and {demerit/s}, and bigger ones, as the {factory} grows.'));
  return out;
}
// Before the first pick a run with Charters on waits: this takes the player there.
function toCharters() { ui.jtab = 'charters'; openPanel('journal'); }
/* Journal > Prestige: this run, whether starting over moves up, and the two ways out: Prestige and Sandbox. */
function prestigeBody() {
  const info = F.prestigeInfo(S), lvl = F.level(S), runs = S.legacy.runs.length, on = F.pressuresOf(S);
  const kids = [el('div', { class: 'row' }, el('h3', { class: 'grow' }, runName()), lvl ? el('span', { class: 'tag' }, `${speedText(lvl)} speed`) : null)];
  const pins = F.prestigePins(S);
  if (pins.length) kids.push(el('div', { class: 'prestige-pins' }, pins.map(([n, look]) => {
    const skin = FW.SKINS.find(k => k.id === look) || FW.SKINS[0];
    const label = (n ? 'P' + n : 'P') + ' · ' + skin.n;
    return el('span', { role: 'img', 'aria-label': label, title: label }, pinIcon(n, skin.id));
  })));
  if (lvl) kids.push(...on.map(id => el('p', { class: 'dim' }, `${LEVEL(id).n} ${starsOf(LEVEL(id))}: ${LEVEL(id).short}`)),
    !on.length && el('p', { class: 'dim' }, 'No {pressure/s} this run.'),
    el('p', { class: 'dim' }, `${many(runs, 'earlier run')}, ${money(S.legacy.runs.reduce((t, x) => t + x.earned, 0))} earned in them.`));
  kids.push(el('p', {}, countsText(info)),
    el('p', { class: 'dim' }, `Still to find in this run: ${many(info.goods, 'good')}, ${many(info.ideas, 'idea')} and ${many(info.goals, '{milestone}')}.`),
    el('div', { class: 'row' }, btn('Prestige…', () => prestigeModal(), { class: 'primary grow' }), btn('Sandbox…', sandboxModal, { class: 'grow' })));
  return [el('div', { class: 'card prestige' }, kids),
    el('p', { class: 'dim' }, 'Sandbox removes every building, refunded, and lets you try any {pressure/s}, but earns no {milestone/s}.')];
}
/* Starting over takes two steps: the pressures for the next run (up to its cap, any mix; the last run's and, when
   moving up, the next one in line come switched on), then a last look at what goes and what comes along, with the one
   button that does it. `force` (the dev build) counts the run as if the Hangar were owned. */
function prestigeModal(force = false) {
  const m = $('modal'), info = force ? Object.assign(F.prestigeInfo(S), { counts: true, next: F.level(S) + 1, cap: F.full(F.level(S) + 1) }) : F.prestigeInfo(S);
  const pick = new Set(info.pick.slice(0, info.cap));
  let step = 'pick';
  const close = btn('Not yet', () => { m.hidden = true; });
  const render = () => {
    let body;
    if (step === 'pick') body = [
      el('h2', {}, 'Start over'),
      el('p', {}, force ? `Dev: this run counts as if the ${ROOMS[F.PRESTIGE.gate - 1].n} were owned.` : countsText(info)),
      el('p', { class: 'dim' }, `Choose the {pressure/s} for the next run: prestige ${info.next} allows ${info.cap}. ${pick.size} of ${info.cap} on. Sandbox in the {tab:journal} tries any of them without starting over.`),
      pressureCards(pick, info.cap, info.next, render),
      el('div', { class: 'row' }, close, btn('Next', () => { step = 'sure'; render(); }, { class: 'primary' }))];
    else {
      const on = F.LEVELS.filter(L => pick.has(L.mech)).map(L => L.mech);
      body = [
        el('h2', {}, `Start over at prestige ${info.next}?`),
        el('p', {}, `This {factory} ends here: ${money(S.money)}, ${many(F.roomCount(S), '{room}')}, ${many(Object.keys(S.research).length, 'idea')} researched and ${many(Object.keys(S.mile).length, '{milestone}')}, with every {upgrade}${F.pure(S) ? ', tuning level and {contract}' : ' and tuning level'}.`),
        el('p', {}, `{Pressure/s} next run: ${pressureList(on)}.`),
        el('p', { class: 'dim' }, `Your {factory}, money and {research} go. ${info.staff ? FW.upperFirst(crewText(info.staff)) + ', blueprints' : 'Blueprints'} and the names of what you’ve found come along. Everything runs ${speedText(info.next)} as fast, and you start with ${seedText(info.seed)}.`),
        dirtyNote(on), bpNote(),
        el('p', { class: 'dim' }, 'Menu → Backups keeps a copy of this {factory} for about half an hour, until newer backups replace it.'),
        el('div', { class: 'row' }, btn('Back', () => { step = 'pick'; render(); }),
          btn('Yes, start over', () => startOver(on, force), { class: 'danger' }))];
    }
    m.replaceChildren(el('div', { class: 'card', role: 'dialog', 'aria-label': 'Start over' }, body));
    m.hidden = false;
  };
  render();
}
/* A card per pressure with an On/Off chip, up to `cap` on (prestige `lvl` allows that many); `pick` is the set. */
function pressureCards(pick, cap, lvl, render) {
  return el('div', { class: 'pressures' }, F.LEVELS.map(L => el('div', { class: 'card' },
    el('div', { class: 'row' },
      btn(pick.has(L.mech) ? 'On' : 'Off', () => {
        if (pick.has(L.mech)) pick.delete(L.mech); else if (pick.size < cap) pick.add(L.mech);
        else return toast(`Prestige ${lvl} allows ${cap}: switch one off first`);
        render();
      }, { class: 'chip', 'aria-pressed': String(pick.has(L.mech)), 'aria-label': L.n }),
      el('b', { class: 'grow' }, L.n), el('span', { class: 'tag', 'aria-label': `Difficulty ${L.stars} of 3` }, starsOf(L))),
    el('p', { class: 'dim' }, L.short, ' ', tipBtn(L.d)))));
}
/* Sandbox: every building is removed and refunded, then any mix of pressures is on (F.sandbox). Two steps, like
   starting over: the pressures, then a last look at what it means, with the save and blueprints advice. */
function sandboxModal() {
  const m = $('modal'), lvl = F.level(S), all = F.LEVELS.length, pick = new Set(F.pressuresOf(S));
  let step = 'pick';
  const render = () => {
    const body = step === 'pick' ? [
      el('h2', {}, 'Sandbox'),
      el('p', { class: 'dim' }, `Try any {pressure/s} on this {factory}. ${pick.size} of ${all} on.`),
      pressureCards(pick, all, lvl, render),
      el('div', { class: 'row' }, btn('Not yet', () => { m.hidden = true; }), btn('Next', () => { step = 'sure'; render(); }, { class: 'primary' }))
    ] : [
      el('h2', {}, S.sandbox ? 'Switch the sandbox?' : 'Make this run a sandbox?'),
      el('p', {}, `Every building in every {room} is removed and refunded. {Room/s}, money, {research} and {upgrade/s} stay, and {staff} go to the bench.`),
      el('p', {}, `{Pressure/s}: ${pressureList(F.LEVELS.map(L => L.mech).filter(id => pick.has(id)))}.`),
      el('p', { class: 'bad' }, `A sandbox earns no new {milestone/s}, and starting over from it keeps you at prestige ${lvl}. To move up, use Prestige and buy the ${ROOMS[F.PRESTIGE.gate - 1].n} in a fresh run.`),
      dirtyNote([...pick]), bpNote(true),
      el('div', { class: 'row' }, btn('Back', () => { step = 'pick'; render(); }),
        btn('Yes, clear it', () => {
          const res = F.sandbox(S, [...pick]);
          if (!result(res)) return;
          ui.pre = null; ui.undo = []; ui.redo = []; ui.sel = null; // the cleared floor can't be undone
          m.hidden = true; buzz(); toast(`Sandbox: ${money(res.refund)} refunded`); changed(); openPanel('floor');
          if (F.held(S)) toCharters();
        }, { class: 'danger' }))];
    m.replaceChildren(el('div', { class: 'card', role: 'dialog', 'aria-label': 'Sandbox' }, body));
    m.hidden = false;
  };
  render();
}
// A prestige 0 layout that recycles its refuse jams once purity is on: said wherever purity is about to come on.
const DIRTY = 'With {purity} on, recycled goods and byproducts come out dirtier and can jam {machine/s} that need a minimum {purity}. Blueprints from runs without it may need {build:sorter/sl} set to {purity} to split them off.';
const PASTE_DIRTY = 'Tap where it goes. With {purity} on, this blueprint’s recycled goods and byproducts come out dirtier and can jam {machine/s} that need a minimum {purity}.';
const dirtyNote = on => on.includes('purity') ? el('p', { class: 'bad' }, DIRTY) : null;
/* Before the floor is cleared: a nudge to save the layouts worth keeping as blueprints, which come along. */
function bpNote(stay = false) { // `stay`: this run goes on (a sandbox), so the slots don't reset
  const n = loadBps().length, cap = F.bpCap(S), next = F.bpCap(F.newState());
  const review = () => { $('modal').hidden = true; ui.jtab = 'blueprints'; openPanel('journal'); };
  return el('div', { class: 'card' },
    el('b', {}, 'Keep what you want first.'),
    el('p', { class: 'dim' }, 'Download your save to come back to this {factory} later with Import save.'),
    el('p', { class: 'dim' }, `Blueprints come along (${n} of ${cap} slots used). With the Move tool, drag an area and tap Save. ` +
      'They can hold buildings you will have to unlock again: pasting leaves those out until you do.' +
      (cap > next && !stay ? ` The next run starts with ${next} slots again: every blueprint stays and still places, but saving new ones waits until there are fewer than ${next}.` : '')),
    el('div', { class: 'row wrap' },
      btn('Download save', downloadSave),
      n < cap ? btn('Save some first', () => { $('modal').hidden = true; openPanel('floor'); setTool('move'); toast('Drag an area, then tap Save'); }) : null,
      n ? btn('Review blueprints', review) : null));
}
function startOver(pressures, force) {
  if (S.earnings) return toast('Claim earnings before starting over.');
  const res = F.prestige(S, pressures, Date.now(), force);
  if (!result(res)) return;
  backup(); // the factory left behind can be restored from the Menu
  const next = res.state; next.lastSeen = Date.now();
  $('modal').hidden = true;
  adopt(next, false); persist(true); openPanel('floor'); levelCard();
}
/* The welcome to a new run: the full story of each pressure on for the first time (in any run), a line for the rest. */
function levelCard() {
  const lvl = F.level(S), m = $('modal'), on = F.pressuresOf(S), earlier = S.legacy.runs; // every run before this one
  const first = on.filter(id => !earlier.some(r => r.pressures.includes(id))), again = on.filter(id => !first.includes(id));
  const opened = skinsHere().filter(k => !k.first); // looks that were "???" until now
  const has = id => first.includes(id), flawsNew = lvl === F.FLAW.from && !earlier.some(r => r.level >= F.FLAW.from);
  m.replaceChildren(el('div', { class: 'card', role: 'dialog', 'aria-label': 'Prestige ' + lvl },
    el('h2', {}, runName()),
    !on.length && el('p', {}, 'No {pressure/s} this run: just the speed.'),
    ...first.flatMap(id => [el('h3', {}, LEVEL(id).n), el('p', {}, LEVEL(id).d), LEVEL(id).staff && el('p', {}, LEVEL(id).staff)]),
    ...again.map(id => el('p', { class: 'dim' }, `${LEVEL(id).n}: ${LEVEL(id).short}`)),
    flawsNew && el('p', {}, `From now on most applicants have a flaw, shown in red: something they make worse on the tiles around them or, for the ${F.flawTitle({ k: 'wage', t: 'self' })}, a bigger wage. ` +
      `In return they are ${pct(F.FLAW.boost - 1)} better at their job, and the rest are paid less. The rarer they are, the less likely a flaw; ${FW.plural('rarity', RARITY.length - 1)} never have one.`),
    el('p', { class: 'dim' }, `Everything runs ${speedText(lvl)} as fast${S.seed.money ? `, and you start with ${seedText(S.seed)}` : ''}. 2× game speed is free until the ${ROOMS[F.FAST.rooms - 1].n}.${S.staff.length ? ` ${S.staff.length > 3 ? `All ${staffers(S.staff.length)} are` : `${andList(S.staff.map(who))} ${S.staff.length > 1 ? 'are' : 'is'}`} on the bench.${S.staff.some(a => a.perks.concat(a.flaw || []).some(p => F.dormant(S, p))) ? ' Perks for {pressure/s} that are off rest, greyed, until a run that has them.' : ''}` : ''}`),
    has('pollution') && el('p', { class: 'dim' }, 'The {smog} meter is first in the {room/s} bar: tap it for the numbers. Each building\'s {smog} shows when you inspect it.'),
    has('rust') && el('p', { class: 'dim' }, 'Tap the Loads button and pick {Rust} to see how many points goods lose on the way to each building. {Build:lift/s} and {build:bridge/sl} don\'t {rustverb}.'),
    has('wear') && el('p', { class: 'dim' }, 'Inspect {machine/a} to see how {worn} it is, or tap the Loads button and pick {Wear}. {Build:depot/s} are in the {menu:plant} menu from the start, and burn any {shaped}.'),
    has('power') && el('p', { class: 'dim' }, `The {power} meter is first in the {room/s} bar: tap it for the numbers. {Build:gen1/s} are there from the start, fed by your free {item:coal/l} {purchaser}; {build:solar/sl} come early and stronger {generator/s} with {research}; all are in the {menu:plant} menu. {Generator/s} side by side make more.${F.mech(S, 'pollution') ? ' {Generator/s} make {smog} too, lower tiers more for their {power}.' : ''}`),
    lvl === 1 && earlier.every(r => r.level === 0) && opened.length > 0 && el('p', {}, `New looks open: ${andList(opened.map(k => k.n))}. Switch in the {tab:menu}, under Look.`),
    has('vents') && el('p', { class: 'dim' }, 'Pick {build:pipe/sl} in the {menu:plant} menu and drag them from a {vent} to your {machine/s}. Inspect one to see what its {network} gives and is asked for.'),
    has('charters') && el('p', { class: 'dim' }, 'The {factory} waits until you pick your first {charter}, in the {tab:journal} under {Charter/s}. Inspect a building to see what the {charter} does to it.'),
    has('purity') && el('p', { class: 'dim' }, '{Purchaser/a}\'s {contract} sets how {pure} its ore is: tap one to upgrade it. A corner pip on each good shows its {purity}, and a gem on {machine/a} the least it will take.'),
    btn('Start', () => { m.hidden = true; if (F.held(S)) toCharters(); }, { class: 'primary' })));
  m.hidden = false;
}
/* How much of everything there is to get has been got: research, milestones, goods, rooms, upgrades, tuning. */
const donePct = share => Math.floor(share * 100 + 1e-9) + '%';
const doneParts = () => F.completion(S).parts.map(([n, have, of]) => `${n} ${fmt(Math.min(have, of))}/${fmt(of)}`);
function completionCard() {
  const c = F.completion(S);
  return el('div', { class: 'card' },
    el('div', { class: 'row' }, el('h3', { class: 'grow' }, 'Everything'), el('span', { class: 'tag', 'data-done': 'pct' }, donePct(c.share))),
    el('div', { class: 'meter' }, el('i', { 'data-done': 'bar', style: `width:${donePct(c.share)}` })),
    el('div', { class: 'done-grid dim' }, doneParts().map((t, k) => el('span', { 'data-done': k }, t))));
}
/* Where the money and research come from, measured on the same copy of the factory as the $/s figure. */
function ledgerBody() {
  const p = ui.proj, runs = S.legacy.runs.length, past = [el('h3', {}, 'Over time'), historyCard(), ...(F.roomCount(S) > 1 ? [el('h3', {}, 'Placed'), placedCard()] : []), el('h3', {}, runs ? 'This run' : 'Totals'), totalsCard(), runs ? el('h3', {}, 'All runs') : null, runs ? allRunsCard() : null];
  if (!p) return [...past, el('p', { class: 'dim' }, 'Measuring…')];
  const table = (title, values, counts, show) => {
    const rows = Object.entries(values).filter(([, v]) => v > 1e-6).sort((a, b) => b[1] - a[1]), sum = rows.reduce((t, [, v]) => t + v, 0);
    if (!rows.length) return [];
    return [el('h3', {}, title), el('div', { class: 'card ledger' }, rows.map(([k, v]) => el('div', { class: 'row' },
      itemIcon(k, 22), el('span', { class: 'grow' }, ITEMS[k].n, el('span', { class: 'dim' }, counts && counts[k] ? ` · ${per(counts[k])}/s at ${cash(per(v / counts[k]))}` : '')),
      el('span', { class: 'share' }, el('i', { style: `width:${pct(v / sum)}` })), el('b', {}, show(v)))))];
  };
  const levy = p.levy ? `, ${cash(per(p.levy))} /s of {smog} {levy}` : '';
  return [...past, el('h3', {}, 'Right now'), el('p', { class: 'dim' }, `${cash(per(p.money))} /s after ${p.wages ? `${cash(per(p.wages))} /s of wages` : 'wages'}${levy}, and ${rp(per(p.rp))} /s, at full speed, measured over three minutes.`),
    conditionsCard(p), ...table('Sales a second', p.value, p.sold, v => cash(per(v))), ...table('{Research} a second', p.rpBy, null, v => rp(per(v)))];
}
/* What there is to watch over, as measured for "Right now": a line for each prestige mechanic in play, its reading
   and what it costs. Nothing shows in the base game. */
function conditionsCard(p) {
  const c = p.cond, rows = [];
  const row = (name, value, note, bad) => el('div', { class: 'cond' },
    el('div', { class: 'row' }, el('span', { class: 'grow' }, name), el('b', { class: bad ? 'bad' : '' }, value)), note && el('p', { class: 'dim' }, note));
  if (F.pure(S) && p.pu !== null) rows.push(row('{Purity}', `${Math.round(p.pu)}% sold`,
    `Goods sold average ${Math.round(p.pu)}% {pure}, worth ${F.worth(p.pu).toFixed(2)}× their value. {Contract/s} and ${title('purity:buyer', true)} raise it; ${F.OPS.over.n}${F.mech(S, 'rust') ? ' and {rust}' : ''} lower it.`));
  if (F.mech(S, 'pollution')) {
    const share = Math.max(0, p.smog) / p.clear, L = F.levyOf(Math.max(0, p.smog), p.clear);
    rows.push(row('{Smog}', `${pct(share)} of the {air}`, L > 0 ? `${per(p.smog)} {smog} a second against ${per(p.clear)} the {air} clears: the {levy} takes ${pct(L)} of sales, ${cash(per(p.levy))} /s.`
      : `${per(p.smog)} {smog} a second against ${per(p.clear)} the {air} clears: no {levy}.`, L > 0));
  }
  if (F.mech(S, 'power')) rows.push(row('{Power}', p.volt < 0.995 ? `${pct(p.volt)} speed` : 'full speed',
    `${per(c.use)} {kW} drawn against ${per(c.mains + c.gen)} {kW} ({mains} ${per(c.mains)}, {generator/s} and {panel/s} ${per(c.gen)}).${p.volt < 0.995 ? ' Short of {power}, everything runs this much slower.' : ''}`, p.volt < 0.995));
  const trips = F.mech(S, 'power') ? sum(S.tripped) : 0, down = trips ? S.rooms.reduce((n, cells, r) => n + F.tripsIn(S, r).length, 0) : 0;
  if (trips) rows.push(row('{Trip/s}', `${fmt(trips)} this run`, `${fmt(Math.round(S.lost.trip / 60))} {machine}-minutes lost to them so far${down ? `; ${down} {tripped} now` : ''}.${p.volt < 0.995 ? ' At this draw, ' + tripRate(p.volt) : ''}`, down > 0));
  if (F.mech(S, 'wear') && c.machines) rows.push(row('{Wear}', `${pct(c.wear)} {worn}`,
    `{Machine/s} run at ${pct(c.keep)} of their speed on average; {depot/s} keep ${fmt(c.fixing)} of ${fmt(c.machines)} in repair.`, c.keep < 0.9));
  if (F.mech(S, 'rust') && c.rust !== null) rows.push(row('{Rust}', c.rust < 0.05 ? 'none' : F.pure(S) ? `−${per(c.rust)} {purity}` : `−${rustValue(c.rust)} value`,
    `Goods arrive ${per(c.rust)} points less {pure} on average${F.pure(S) ? '' : `, worth ${rustValue(c.rust)} less: without {purity}, each point costs 2% of a good’s value`}.${p.rustLoss > 0 ? ` What they lose on the way to {build:seller/sl} costs ${cash(per(p.rustLoss))} /s.` : ''}`, c.rust >= 2));
  const deal = F.charterOf(S), ph = F.charterPhase(S);
  if (deal) rows.push(row('{Charter}', ph === 'held' ? 'none yet' : ph === 'penalty' ? 'Penalty' : `${deal.now.filter(x => x.m > 0).length} {boon/s}, ${deal.now.filter(x => x.m < 0).length} {demerit/s}`,
    { held: 'The {factory} waits until you pick one in the {tab:journal}.', term: `{Charter} time left: ${hms(charterLeft())}.`, lapsed: `{Charter} {lapse}: pick a new one in the {tab:journal} within ${hms(charterLeft())}, or the penalty: half speed and half worth.`, penalty: 'Half speed, and goods sell and teach for half, until you pick a new one in the {tab:journal}.' }[ph],
    ph !== 'term'));
  const out = [['gen1', '{item:coal/l}'], ['generator', '{item:coal/l}'], ['gen3', '{item:cell/sl}'], ['scrub1', '{item:coal/l}'], ['scrubber', '{item:flux/l}'], ['scrub3', '{item:flux/l}'], ['depot', '{shaped/s}'], ['booster', '{item:slag/l} or {item:flux/l}'], ['booster2', '{item:slag/l} or {item:flux/l}']].filter(([t]) => c.out[t])
    .map(([t, fuel]) => `${fmt(c.out[t])} ${(c.out[t] === 1 ? F.BUILD[t].n : FW.plural(F.isMachine(t) ? 'machine' : 'build', t)).toLowerCase()} out of ${fuel}`);
  if (out.length) rows.push(row('Out of fuel', fmt(Object.values(c.out).reduce((a, b) => a + b, 0)), andList(out) + '.', true));
  return rows.length ? el('div', { class: 'card ledger conditions' }, el('h3', {}, 'Conditions'), rows) : null;
}
const signed = n => n < 0 ? '−' + money(-n) : money(n);
const dur = sec => sec >= 86400 ? `${Math.floor(sec / 86400)}${unit('d')} ${Math.floor(sec % 86400 / 3600)}${unit('h')}` : span(sec);
const sum = o => Object.values(o).reduce((t, n) => t + n, 0);
/* Everything earned and spent since the factory began, and the goods and time that went into it. */
function totalsCard() {
  const spent = Object.entries(F.SPENT).map(([k, n]) => [n, S.spent[k] || 0]).filter(([, v]) => Math.abs(v) >= 0.5);
  const row = (name, value, cls) => el('div', { class: 'row' + (cls ? ' ' + cls : '') }, el('span', { class: 'grow' }, name), el('b', {}, value));
  const made = Object.entries(S.made).reduce((t, [k, n]) => t + (F.BUY_COST[k] ? 0 : n), 0);
  return el('div', { class: 'card ledger totals' },
    row('Money earned', money(S.earned)), S.seed.money > 0 && row('{Seed}', seedText(S.seed)), row('Money spent', signed(sum(Object.fromEntries(spent)))),
    ...spent.map(([n, v]) => row(n, signed(v), 'sub')),
    S.lost.rust >= 0.5 && row('Lost to {rust} at {build:seller/sl}', money(S.lost.rust)), S.lost.brown >= 1 && row('Full output lost to {brownout/s}', S.lost.brown < 60 ? Math.round(S.lost.brown) + unit('s') : dur(S.lost.brown)),
    row('{Research} earned', rp(fmt(S.rpEarned))), row('{Research} spent', rp(fmt(S.rpSpent))),
    row('Goods made', fmt(made)), row('Goods sold', fmt(sum(S.sales))), row('Goods studied', fmt(sum(S.study))),
    row('Time on the {floor}', dur(S.tick * DT)), row('Time away', dur(S.awayTime)), S.born > 0 && row('Started', dur((Date.now() - S.born) / 1000) + ' ago'),
    S.partial && el('p', { class: 'dim' }, 'This {factory} began before spending was counted, so it is counted from then.'));
}
/* Every building placed, by kind, and how busy they are: the average load (the game's own efficiency) and how many that is of the ones that make things. */
function placedCard() {
  const by = Object.entries(F.placed(S)).sort((a, b) => b[1] - a[1]), n = sum(Object.fromEntries(by)), e = F.efficiency(S.rooms.flat()), m = by.reduce((t, [k, c]) => t + (F.isMaker(k) ? c : 0), 0);
  const row = (name, value, cls) => el('div', { class: 'row' + (cls ? ' ' + cls : '') }, el('span', { class: 'grow' }, name), el('b', {}, value));
  return el('div', { class: 'card ledger totals' }, row('Buildings placed', fmt(n)),
    e !== null && row('Average load', pct(e)), e !== null && m > 0 && row('Busy', `${fmt(Math.round(e * m))} of ${fmt(m)}`), ...by.map(([k, c]) => row(F.BUILD[k].n, fmt(c), 'sub')),
    el('p', { class: 'dim' }, '{Build:belt/s}, {staff/s} and the extra tiles of big buildings are left out.'));
}
/* This run and every run before it, added up: money, research and goods. Runs from before goods were counted have
   no counts, so goods are summed from the version that began counting them. */
function allRunsCard() {
  const runs = S.legacy.runs, add = k => runs.reduce((t, r) => t + (r[k] || 0), 0), row = (name, value) => el('div', { class: 'row' }, el('span', { class: 'grow' }, name), el('b', {}, value));
  const n = runs.filter(r => r.sold === undefined).length;
  return el('div', { class: 'card ledger totals' },
    row('Runs', fmt(runs.length + 1)), row('Money earned', money(add('earned') + S.earned)), row('{Research} earned', rp(fmt(add('rp') + S.rpEarned))),
    row('Goods sold', fmt(add('sold') + sum(S.sales))), row('Goods studied', fmt(add('studied') + sum(S.study))),
    n > 0 && el('p', { class: 'dim' }, `Goods are counted since ${S.legacy.goodsFrom || 'this version'}: ${n === 1 ? 'one earlier run is' : n + ' earlier runs are'} left out of them.`));
}
/* The run's history as a graph: what the factory earned a second on a log scale (money, research), or the share of
   {power} drawn and of {smog} against what the {air} clears, on a straight scale with a line at 100% (with those
   {pressure/s} on), or, from the second {room}, the buildings placed and their average load. Each step is the average over one stretch of the history, which keeps at most 120 points,
   thinning out as it grows. It starts afresh with every run. */
const GRAPHS = [['money', 'Money', 1], ['rp', '{Research}', 2], ['power', '{Power}', 3], ['smog', '{Smog}', 4], ['placed', 'Buildings', 5], ['load', 'Load', 6]];
function historyCard() {
  const key5 = id => id === 'placed' || id === 'load', kinds = GRAPHS.filter(([id]) => id === 'power' ? F.mech(S, 'power') : id === 'smog' ? F.mech(S, 'pollution') : key5(id) ? F.roomCount(S) > 1 : true);
  const [id, , key] = kinds.find(([k]) => k === ui.graph) || kinds[0], share = key === 3 || key === 4 || key === 6, lin = key > 2, pts = S.hist.pts.slice(), now = Date.now() / 1000 + S.skew;
  const a = S.hist.sum, live = k => a[0] > 0 ? a[k] / a[0] : null; // the stretch so far
  if (S.owed <= 0 && pts.length && now - pts[pts.length - 1][0] >= 10) pts.push([now, S.earned, S.rpEarned, live(1), live(2), Object.values(F.placed(S)).reduce((a, b) => a + b, 0), F.efficiency(S.rooms.flat())]);
  const chips = el('div', { class: 'row' }, ...kinds.map(([k, n]) =>
    btn(n, () => { ui.graph = k; renderPanel(); }, { class: 'chip', 'aria-pressed': String(id === k) })));
  const clear = S.hist.pts.length ? btn('Reset graphs', () => {
    if (!armed('graphs')) { buzz(); return toast('Wipe every graph and start them again? Tap it again.'); }
    S.hist = { every: F.HIST.every, pts: [], sum: [0, 0, 0] }; persist(true); renderPanel();
  }) : null;
  if (pts.length < 3) return el('div', { class: 'card' }, chips, el('p', { class: 'dim' }, 'The graph fills in as the {factory} runs: a point every few minutes.'), clear);
  const steps = [];
  for (let k = 1; k < pts.length; k++) {
    const v = lin ? pts[k][key] : Math.max(0, (pts[k][key] - pts[k - 1][key]) / Math.max(1, pts[k][0] - pts[k - 1][0]));
    if (v !== null && v !== undefined) steps.push([pts[k - 1][0], pts[k][0], v]); // a stretch from before shares were kept is a gap
  }
  const W = 300, H = 140, L = 44, R = 6, Tp = 8, B = 18, cv = el('canvas', { width: W, height: H, class: 'graph', role: 'img' }), g = cv.getContext('2d');
  const pos = steps.map(x => x[2]).filter(x => x > 0), lo = lin ? 0 : pos.length ? Math.floor(Math.log10(Math.min(...pos))) : 0;
  const top = Math.max(0, ...pos), mag = Math.pow(10, Math.floor(Math.log10(Math.max(1, top) / 4))), cstep = mag * [1, 2, 5, 10].find(m => top <= 5 * m * mag); // buildings: a tidy step
  const hi = key === 6 ? 1 : key === 5 ? Math.max(1, Math.ceil(top / cstep)) * cstep : share ? Math.max(1.5, Math.ceil(top * 2) / 2) : Math.max(lo + 1, Math.ceil(Math.log10(Math.max(1e-9, ...pos))));
  const t0 = pts[0][0], t1 = pts[pts.length - 1][0], X = t => L + (t - t0) / Math.max(1, t1 - t0) * (W - L - R);
  const Y = lin ? v => H - B - v / hi * (H - B - Tp) : v => v <= 0 ? H - B : H - B - (Math.log10(v) - lo) / (hi - lo) * (H - B - Tp);
  const label = d => { const v = d < 0 ? String(Number(Math.pow(10, d).toFixed(-d))) : fmt(Math.pow(10, d)).replace(/\.0+(?=\D|$)/, ''); return (key === 2 ? rp(v) : cash(v)) + '/s'; };
  const css = getComputedStyle(document.documentElement), inks = { grid: css.getPropertyValue('--graph-grid').trim(), text: css.getPropertyValue('--graph-text').trim(), line: css.getPropertyValue('--line').trim() };
  g.font = '11px "Jersey 15", monospace'; g.textBaseline = 'middle';
  const gap = key === 5 ? cstep : key === 6 ? 0.25 : hi > 3 ? 1 : 0.5;
  const lines = lin ? Array.from({ length: Math.round(hi / gap) + 1 }, (_, k) => [k * gap, share ? pct(k * gap) : fmt(k * gap)])
    : Array.from({ length: Math.floor((hi - lo) / Math.max(1, Math.ceil((hi - lo) / 5))) + 1 }, (_, k) => { const d = lo + k * Math.max(1, Math.ceil((hi - lo) / 5)); return [Math.pow(10, d), label(d)]; }); // at most six labelled lines
  for (const [v, text] of lines) {
    const y = Math.round(Y(v));
    g.fillStyle = inks.grid; g.fillRect(L, y, W - L - R, 1);
    g.fillStyle = inks.text; g.textAlign = 'right'; g.fillText(text, L - 4, y);
  }
  g.fillStyle = inks.line; g.fillRect(L, H - B, W - L - R, 2); g.fillRect(L - 1, Tp, 2, H - B - Tp + 2);
  const ink = { 1: '#3d8f3a', 2: '#2f8fc4', 3: '#c9a227', 4: '#8a6f9e', 5: '#c0632f', 6: '#2a9d8f' }[key];
  g.fillStyle = { 1: 'rgba(61,143,58,.22)', 2: 'rgba(47,143,196,.22)', 3: 'rgba(201,162,39,.22)', 4: 'rgba(138,111,158,.22)', 5: 'rgba(192,99,47,.22)', 6: 'rgba(42,157,143,.22)' }[key];
  for (const [a, b, v] of steps) { const x = Math.round(X(a)), w = Math.max(1, Math.round(X(b)) - x), y = Math.round(Y(v)); g.fillRect(x, y, w, H - B - y); }
  g.fillStyle = ink;
  let prev = null, end = null;
  for (const [a, b, v] of steps) {
    const x = Math.round(X(a)), x2 = Math.round(X(b)), y = Math.round(Y(v));
    if (prev !== null && end === a) g.fillRect(x - 1, Math.min(prev, y), 2, Math.abs(prev - y) + 2);
    g.fillRect(x, y - 1, Math.max(1, x2 - x), 2); prev = y; end = b;
  }
  if (share) { const y = Math.round(Y(1)); g.fillStyle = css.getPropertyValue('--bad').trim() || '#c0392b'; for (let x = L; x < W - R; x += 6) g.fillRect(x, y - 1, 3, 2); } // where the {brownout} or the {levy} starts
  g.fillStyle = inks.text; g.textBaseline = 'alphabetic';
  g.textAlign = 'left'; g.fillText(tr(dur(now - t0) + ' ago'), L, H - 4);
  g.textAlign = 'right'; g.fillText(tr('now'), W - R, H - 4);
  const what = { 1: 'Money a second', 2: '{Research} a second', 3: '{Power} drawn as a share of what is supplied', 4: '{Smog} as a share of what the {air} clears', 5: 'Buildings placed', 6: 'Load: how busy the buildings are on average' }[key];
  cv.setAttribute('aria-label', tr(`${what} over ${dur(now - t0)}, ${share ? 'with a line at 100%' : lin ? 'on a straight scale' : 'on a log scale'}`));
  const note = { 1: 'Average earnings a second over each stretch, time away included.', 2: 'Average {research} a second over each stretch, time away included.',
    3: 'Average {power} drawn over each stretch, as a share of what is supplied: past 100% is a {brownout}.', 4: 'Average {smog} over each stretch, as a share of what the {air} clears: past 100%, the {levy} takes a share of sales.',
    5: 'Buildings placed at the end of each stretch, {build:belt/sl} and {staff/s} left out.', 6: 'The average load across everything that works, at the end of each stretch: the share of time each building spent working. Buildings placed against load shows whether new ones earn their place.' }[key];
  return el('div', { class: 'card' }, chips, cv,
    el('p', { class: 'dim' }, `${note} ${S.hist.pts.length} of ${F.HIST.max} points, ${span(S.hist.every)} apart; older stretches merge as it fills. Every run starts a new graph.`), clear);
}
function staffCard(a, ...actions) {
  return el('div', { class: 'card' },
    el('div', { class: 'row' }, icon(48, x => A.portrait(x, a)),
      el('div', { class: 'grow' }, el('h3', {}, `${who(a)}, ${F.staffTitle(a)}`), el('p', { class: 'tag', style: `color:${RARITY_INK[a.rar]}` }, RARITY[a.rar].n), el('p', { class: 'dim' }, reachText(a))), reachIcon(a)),
    a.perks.map(p => perkLine(p)), flawLine(a),
    el('div', { class: 'row' }, actions));
}
const clock = sec => sec >= 3600 ? span(sec) : `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`; // a countdown
const oddsPct = p => p <= 0 ? '0%' : p < 0.0005 ? '<0.1%' : p < 0.0995 ? (p * 100).toFixed(1) + '%' : Math.round(p * 100) + '%';
function staffBody() {
  const out = [], cost = F.recruitCost(S), refresh = () => { changed(); renderPanel(); };
  const full = F.seatsFull(S), seat = F.seatCost(S), more = F.canBuySeat(S), seats = F.seatsOf(S), wage = F.payroll(S);
  F.bankRerolls(S, 0); // a bank that just opened shows its reroll at once
  const rr = S.reroll, bank = rr.cap ? el('p', { class: 'dim' }, `Rerolls banked: ${rr.n} of ${rr.cap}`, rr.n < rr.cap ? [' · the next in ', el('span', { 'data-rewait': '' }, clock(rr.wait))] : '',
    '. A reroll sends the applicants on show away and brings three new ones at once; each takes as long to bank again as the wait for the next batch.') : null;
  out.push(el('div', { class: 'card' }, el('div', { class: 'row' },
    el('div', { class: 'grow' }, el('h3', {}, `{Seat/s}: ${S.staff.length} of ${seats} taken`),
      el('p', { class: 'dim' }, `${F.benchCount(S)} on the bench. Wages take ${share(wage)} of sales${shareCash(wage)}.`)),
    more && btn(`+1 {seat} ${money(seat)}`, () => { if (result(F.buySeat(S))) refresh(); }, { class: 'primary', 'data-cost': seat })),
    el('p', { class: 'dim' }, `{Staff} take a share of every sale, which grows with each {room} you own: now ${share(F.wageRate(S))} for each point of a {staffer}'s weight` +
      ` (about ${share(F.wageRate(S) * 0.7)} for ${FW.article(RARITY[0].n)}, ${share(F.wageRate(S) * 2.6)} for ${FW.article(RARITY[RARITY.length - 1].n)}), half on the bench. ` +
      (more ? 'Everyone {onstaff} needs {seat/a}, on the {floor} or benched.' : seats < 100 ? 'Everyone {onstaff} needs {seat/a}. More {seat/s} come later.' : 'Everyone {onstaff} needs {seat/a}.'))));
  if (!F.feature(S, 'staff')) out.push(el('p', { class: 'dim' }, 'Hiring opens again as the {factory} starts to earn. Your {staff} from the last run are on the bench: place them on the {floor}.'));
  else if (S.applicants) {
    out.push(el('h3', {}, 'Hire one'), ...S.applicants.map((a, k) => staffCard(a, btn('Hire ' + who(a), () => { if (result(F.hire(S, k))) refresh(); }, { class: 'primary', disabled: full }),
      el('span', { class: 'dim' }, wageText(a, true)))));
    out.push(el('div', { class: 'card' }, el('div', { class: 'row' },
      btn(ui.arm === 'decline' ? 'Tap again: all three leave' : 'Decline all', () => { if (!armed('decline')) return renderPanel(); if (result(F.decline(S))) refresh(); }, { class: 'danger' }),
      rr.cap ? btn(`Reroll (${rr.n} of ${rr.cap})`, () => { if (result(F.reroll(S))) { buzz(); refresh(); } }, { class: 'primary', disabled: rr.n < 1 }) : null),
      el('p', { class: 'dim' }, S.wait > 0 ? ['Declining all means waiting for the next batch: ', el('span', { 'data-wait': '' }, clock(S.wait)), ' more.']
        : 'Declining all lets you recruit again straight away: the wait is already over.'),
      bank));
  } else {
    const odds = F.oddsOf(S), n = S.staff.length;
    out.push(el('div', { class: 'card' },
      S.wait > 0 ? btn(['Next applicants in ', el('span', { 'data-wait': '' }, clock(S.wait))], null, { disabled: true })
        : btn('Recruit for ' + money(cost), () => { if (result(F.recruit(S))) refresh(); }, { class: 'primary', disabled: full, 'data-cost': cost }),
      el('p', { class: 'dim' }, full ? `Every {seat} is taken. ${more ? 'Buy {seat/a}, promote' : 'Promote'} or let someone go.` : '3 applicants, hire 1.'),
      el('p', { class: 'dim' }, `Each recruit makes the next wait longer the more {staff} you have: a minute with one, 8 with four, half an hour with ten, 2 hours with 25. With ${n} now, the next would wait ${span(F.hireWait(S))}.`),
      bank,
      el('p', { class: 'dim' }, 'Odds now: ' + odds.map((p, k) => `${RARITY[k].n} ${oddsPct(p)}`).join(' · ') + '. They get better as the {factory} earns more.'),
      F.level(S) >= F.FLAW.from && el('p', { class: 'dim' }, 'Most applicants have a flaw (in red): ' +
        F.FLAW.odds.map((p, k) => `${RARITY[k].n} ${p ? oddsPct(p) : 'never'}`).join(' · ') +
        `. {Staff} with a flaw are ${pct(F.FLAW.boost - 1)} better at their job, and paid less unless ${F.flawTitle({ k: 'wage', t: 'self' })}: place them where the flaw does least harm.`)));
  }
  for (let rar = 0; rar < RARITY.length - 1; rar++) {
    if (F.benched(S, rar).length < 3) continue;
    out.push(btn(ui.arm === 'promo' + rar ? 'Tap again: three leave, one arrives' : `Promote 3 benched ${RARITY[rar].n} into 1 ${RARITY[rar + 1].n}`, () => {
      if (!armed('promo' + rar)) return renderPanel();
      const res = F.promote(S, rar);
      if (result(res)) { toast(`${who(res.staff)} joined as ${RARITY[res.staff.rar].n}`); refresh(); }
    }));
  }
  if (S.staff.length) out.push(el('h3', {}, 'Your {staff}'));
  for (const a of S.staff.slice().sort((x, y) => y.rar - x.rar || x.id - y.id)) {
    const pos = F.staffPos(S, a.id);
    const put = btn(pos ? 'Move' : 'Place on {floor}', () => { openPanel('floor'); setTool('staff'); ui.staffId = a.id; renderContext(); }, { class: 'primary' });
    const second = pos ? btn('Send to bench', () => { if (result(F.remove(S, pos.r, pos.i))) refresh(); })
      : btn(ui.arm === 'fire' + a.id ? 'Tap again to dismiss' : `Dismiss, +${money(a.paid * .25)}`, () => { if (!armed('fire' + a.id)) return renderPanel(); if (result(F.dismiss(S, a.id))) refresh(); }, { class: 'danger' });
    out.push(staffCard(a, put, second, el('span', { class: 'dim' }, `${pos ? 'In ' + roomName(pos.r) : 'Benched'} · ${wageShare(a, !pos)}`)));
  }
  return out;
}
/* Every save says which build wrote it and when, and which build first made the factory, for bug reports. Play ignores it. */
function snap() {
  S.meta = { v: VERSION, commit: BUILD.commit, saved: Date.now(), first: (S.meta && S.meta.first) || { v: VERSION, commit: BUILD.commit } };
  return JSON.stringify(S);
}
function decode(code) {
  const m = code.trim().match(/^FF1:([A-Za-z0-9+/=]+)$/);
  if (!m) return null;
  try { return F.revive(JSON.parse(decodeURIComponent(escape(atob(m[1]))))); } catch (e) { return null; }
}
/* The dev build's tools: skip ahead at the rate the floor earns now, tallies and all, as the game would have. */
function devBody() {
  const skip = (sec, label) => btn(label, () => {
    const r = F.fastForward(S, sec);
    noticed(F.discover(S)); changed(); renderPanel(); persist(true);
    toast(`${label}: ${r.money < 0 ? '−' + money(-r.money) : '+' + money(r.money)}${r.rp >= 1 ? `, +${rp(fmt(r.rp))}` : ''}`);
  });
  return [el('h3', {}, 'Dev tools'),
    el('p', { class: 'dim' }, 'This dev build saves apart from the game. The speed button goes up to 10×, no {warp} needed. Skipping ahead pays what the {floor} earns now (as measured for ' + FW.cash('').trim() + '/s) and counts the goods it makes, sells and studies.'),
    el('div', { class: 'row' }, skip(3600, 'Skip 1 hour'), skip(8 * 3600, 'Skip 8 hours'), skip(86400, 'Skip 1 day')),
    ...devLevels(),
    el('p', { class: 'dim' }, `Prestiging here goes through the real start-over menu, counting this run as if the ${ROOMS[F.PRESTIGE.gate - 1].n} were owned.`),
    btn(`Prestige now (to ${F.level(S) + 1})…`, () => prestigeModal(true), { class: 'danger' })];
}
/* Hop between prestige levels: tap a level to switch this factory to it as it stands, or start a fresh one there. */
function devLevels() {
  const lvl = F.level(S), top = F.LEVELS.length + 1; // one past the last mechanic: speed only
  const label = n => n === 0 ? 'Base game' : F.LEVELS[n - 1] ? F.LEVELS[n - 1].n : 'Speed only';
  const go = (n, fresh) => {
    const res = F.setLevel(S, n, fresh, Date.now());
    if (!result(res)) return;
    if (fresh) backup(); // the factory left behind is in Backups
    res.state.lastSeen = Date.now();
    adopt(res.state, false); persist(true); renderPanel();
    toast(`${fresh ? 'Fresh factory at' : 'Now at'} prestige ${n}: ${F.LEVELS.slice(0, n).map(L => L.n).join(', ') || 'no mechanics'}, ${speedText(n)} speed` +
      (res.refit ? `. ${res.refit === 1 ? 'One {member}' : res.refit + ' {member/s}'} retrained for this level` : ''));
  };
  return [el('h3', {}, 'Prestige level'),
    el('p', { class: 'dim' }, `At prestige ${lvl} (${pressureList(F.pressuresOf(S))}). A level keeps this {factory} as it is and switches only the {pressure/s} (to all the level allows) and speed; a fresh start begins a new one at that level.`),
    el('div', { class: 'row wrap' }, [...Array(top + 1).keys()].map(n => btn(`${n} · ${label(n)}`, () => go(n, false), { class: 'chip', 'aria-pressed': String(n === lvl && F.pressuresOf(S).length === F.full(n)) }))),
    btn(ui.arm === 'devfresh' ? 'Tap again: this factory goes to Backups' : `Fresh start at prestige ${lvl}`, () => {
      if (!armed('devfresh')) return renderPanel();
      go(lvl, true);
    }, { class: 'danger' })];
}
/* A per-device setting (ui.heldMeters, ui.ports, ui.warn, the accessibility ones), kept in localStorage, not in the
   save. On and off are stored as 1 and 0; the text size as its name. */
const SETTING_KEY = { lang: 'lang', heldMeters: 'held', ports: 'ports', warn: 'warn', menuLeft: 'menuleft', text: 'text', plain: 'plain', calm: 'calm', fps: 'fps', modals: 'modals', hints: 'hints', ghosts: 'ghosts', crates: 'crates' };
function setting(k, on) {
  ui[k] = on;
  if (k === 'heldMeters') A.showStash(on);
  if (k === 'menuLeft') $('app').dataset.side = on ? 'left' : 'right';
  if (k === 'text') { document.documentElement.style.setProperty('--text', TEXT[on]); document.documentElement.dataset.text = on; renderRooms(); }
  if (k === 'plain') { A.showPlain(on); toolSig = ''; renderTools(); renderSheet(); renderInspector(); } // icons too
  if (k === 'ghosts') renderSheet();
  if (k === 'crates') syncCrate(performance.now());
  if (k === 'hints') { hideTip(); toolSig = ''; renderTools(); renderSheet(); renderInspector(); }
  if (k === 'modals') { $('app').dataset.ui = on ? 'modals' : 'compact'; ui.menu = null; renderTools(); renderSheet(); }
  if (k === 'lang') { ui[k] = on = FW.setLang(on); staticWords(); if (on === 'zh') ui.look = false; applySkin(); }
  try { localStorage.setItem(LOCAL + '-' + SETTING_KEY[k], on === true ? '1' : on === false ? '0' : on); } catch (e) { /* kept for this session only */ }
  refreshSetting(k); hud();
}
function refreshSetting(k) {
  const selector = `[data-setting-control="${k}"]`;
  const focused = document.activeElement?.matches(selector);
  renderPanel();
  if (focused) $('pbody').querySelector(selector)?.focus({ preventScroll: true });
}
function settingHelp(name, description) {
  const picker = $('settings-help');
  picker.replaceChildren(el('div', { class: 'card' },
    el('h2', { id: 'settings-help-title' }, name), el('p', {}, description),
    el('div', { class: 'row' }, btn('Close', () => picker.close(), { class: 'primary grow' }))));
  picker.showModal();
}
function settingRow(name, summary, description, control) {
  return el('div', { class: 'setting-row card' },
    el('div', { class: 'setting-copy' },
      el('h4', {}, name, btn('i', () => settingHelp(name, description), {
        class: 'tip-i setting-info', 'aria-label': `About ${name}`, 'aria-haspopup': 'dialog',
      })),
      el('p', { class: 'dim' }, summary)),
    control);
}
function settingSwitch(k, name, on, change, disabled = false) {
  return btn(on ? 'On' : 'Off', () => change(!on), {
    class: 'chip setting-switch' + (on ? ' primary' : ''), role: 'switch', 'aria-checked': String(on),
    'aria-label': name, 'data-setting-control': k, disabled,
  });
}
function settingChoices(k, name, choices) {
  return el('select', { class: 'setting-choice', 'aria-label': name, 'data-setting-control': k,
    onchange: e => setting(k, choices.find(([id]) => String(id) === e.currentTarget.value)[0]),
  }, choices.map(([id, label]) => el('option', { value: String(id), selected: ui[k] === id }, label)));
}
function settingsBody() {
  const toggle = (k, name, summary, description) =>
    settingRow(name, summary, description, settingSwitch(k, name, ui[k], on => setting(k, on)));
  const earned = F.feature(S, 'liftsale'), portals = F.MILESTONES.find(m => m.id === 'portals');
  const liftSale = 'Each {build:lift/l} costs one cent less when this setting is on.';
  const liftUnlock = `Earn ${portals.n} to unlock this setting.`;
  return [
    settingRow('Language · 语言', 'English or Chinese. The Chinese is AI-translated.', 'Changes the language of the whole game. The Chinese translation was made by AI, so some lines may read oddly.' + (zhLooks.length < FW.SKINS.length ? ` Chinese (中文) has these looks so far: ${andList(zhLooks.map(k => k.n))}. Any other look shows as ${FW.SKINS[0].n} until you switch back to English.` : ''),
      settingChoices('lang', 'Language', FW.LANGS)),
    toggle('heldMeters', 'Goods held in {machine/s}', 'Show what idle {machine/s} are holding.',
      'An idle {machine} shows a small meter of the inputs it holds; a working one shows its progress.'),
    settingRow('Text size', 'Resize menus and messages.', 'Resizes menus, buttons, screens and messages. The {floor} zooms separately.',
      settingChoices('text', 'Text size', [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large'], ['xlarge', 'Extra large']])),
    toggle('plain', 'Plain goods', 'Use shapes and patterns for goods.',
      'Every good is a plain shape in a dull colour, the same in every look: squares for {raw} and waste, then circles, diamonds and hexagons further along. Patterns tell goods of one shape apart. Buildings become plain labelled blocks.'),
    toggle('calm', 'Calm animations', 'Keep animations at first-run speed.',
      '{Belt/s}, {machine/s}, coins and sparks keep their first-run speed whatever the game speed. Goods on {belt/s} keep their real speed; above three times the first-run speed, only some are drawn.'),
    settingRow('Frame rate', 'Draw the {floor} less often to save battery.',
      'Auto redraws the {floor} 60 times a second, or 30 if the device can’t keep up. 30 saves battery; the {factory} runs at the same speed either way.',
      settingChoices('fps', 'Frame rate', [['auto', 'Auto'], ['60', '60 fps'], ['30', '30 fps']])),
    F.crateOpen(S) && toggle('crates', '{Crate/s}', 'Show {crate/s} that float up while you play.',
      'Now and then a {crate} floats up while the game runs. Tap it before it goes. Turned off, none show.'),
    toggle('hints', 'Tips in Inspect and Build', 'Show the (i) buttons that explain things.',
      'Shows an (i) button beside buildings, tools and {build:split/l} settings in Inspect and Build. Turn it off once you know your way around; the Journal and Menu keep theirs.'),
    settingRow('Interface', 'Choose Compact or Modals.',
      'Compact keeps the build bar and menus on screen. Modals has five big buttons ({tool:select}, {tool:move}, {tool:erase}, {tool:belt} and {tool:build}) and opens buildings and inspected tiles in a large window. Hold a building to read about it.',
      settingChoices('modals', 'Interface', [[false, 'Compact'], [true, 'Modals']])),
    WIDE.matches && settingRow('Menu side', 'Place tools and menus left or right.',
      'On a wide screen, chooses which side of the {floor} the tools, menus and screens sit on.',
      settingChoices('menuLeft', 'Menu side', [[true, 'Left'], [false, 'Right']])),
    settingRow('{Build:lift} sale', earned ? liftSale : liftUnlock, earned ? liftSale : liftSale + ' ' + liftUnlock,
      settingSwitch('sale', '{Build:lift} sale', F.onSale(S), on => {
        S.sale = on; changed(); refreshSetting('sale');
      }, !earned)),
  ];
}
function menuBody() {
  if (ui.look) return lookBody();
  const out = DEV ? devBody() : [];
  out.push(el('h3', {}, 'Settings'), ...settingsBody());
  if (skinsHere().length > 1) out.push(el('h3', {}, 'Look'), el('div', { class: 'row' },
    btn(`Look: ${FW.SKINS[FW.skinAt()].n} ›`, () => { ui.look = true; renderPanel(); $('pbody').scrollTop = 0; }, { class: 'grow' })),
    ui.lang === 'zh' && el('p', { class: 'dim' }, `Chinese has these looks so far: ${andList(skinsHere().map(k => k.n))}. Switch the language to English to use the others.`));
  out.push(el('h3', {}, 'Save file'),
    (cloud.ready || cloud.unreadable) && el('p', { class: 'dim' }, saveWhere()), el('div', { class: 'row' },
    btn('Download save', downloadSave), btn('Import save', () => $('importsave').click())));
  out.push(...deviceSync.menu());
  out.push(el('h3', {}, 'Help'), el('div', { class: 'row' },
    btn('Show the tutorial again', () => { S.tut = 0; F.replayTips(S); persist(true); openPanel('floor'); goRoom(0); renderCoach(); })));
  const baks = backups();
  out.push(el('h3', {}, 'Backups'), el('p', { class: 'dim' }, 'Kept on this device every 10 minutes. Restoring backs up the current {factory} first.'));
  if (!baks.length) out.push(el('p', { class: 'dim' }, 'No backups yet.'));
  baks.forEach((b, k) => out.push(el('div', { class: 'card' }, el('div', { class: 'row' },
    el('div', { class: 'grow' }, el('h3', {}, ago(b.at)), el('p', { class: 'dim' }, `${money(b.money)} · ${b.rooms} ${b.rooms > 1 ? '{room/s}' : '{room}'}` + (b.meta ? ` · ${b.meta.v} · ${b.meta.commit}` : ''))),
    btn(ui.arm === 'restore' + k ? 'Tap again' : 'Restore', () => {
      if (!armed('restore' + k)) return renderPanel();
      const next = parse(b.text);
      if (!next) return toast('That backup can’t be read');
      backup(); next.lastSeen = Date.now(); adopt(next, false); persist(true); openPanel('floor'); toast('Backup restored');
    })))));
  out.push(el('div', { class: 'row' }, btn(FW.SKINS[FW.skinAt()].n + ' ' + VERSION + (DEV ? ' (dev build)' : '') + ' · About', aboutCard)),
    el('div', { class: 'row' }, btn(ui.arm === 'reset' ? 'Tap again to erase everything' : 'Start over', () => {
      if (!armed('reset')) return renderPanel();
      const next = fresh(); next.lastSeen = Date.now(); adopt(next, false); persist(true); openPanel('floor');
    }, { class: 'danger grow' })));
  return out;
}
function blueprintsBody() {
  const bps = loadBps();
  const cap = F.bpCap(S);
  const out = [el('p', { class: 'dim' }, bps.length > cap
    ? `${bps.length} saved, room for ${cap}. They all still place; delete ${bps.length - cap + 1} to save a new one.`
    : `${bps.length} of ${cap} slots. Drag an area with the Move tool to save one.`)];
  bps.forEach((b, k) => out.push(el('div', { class: 'card' }, el('div', { class: 'row' },
    bpPreview(b.bp, 56),
    el('div', { class: 'grow' },
      el('input', { value: b.name, maxlength: 24, 'aria-label': 'Blueprint name', onchange: e => { const l = loadBps(); if (l[k]) { l[k].name = e.target.value.trim() || l[k].name; saveBps(l); } } }),
      el('div', { class: 'dim' }, `${many(b.bp.cells.length, 'building')} · ${b.bp.w}×${b.bp.h}` + (F.usableBp(S, b.bp).skip ? ` · 🔒 ${F.usableBp(S, b.bp).skip} locked` : ''))),
    btn('Place', () => { if (!F.usableBp(S, b.bp).cells.length) return toast('Nothing in this blueprint is unlocked yet'); setTool('move'); openPanel('floor'); pickBp(b.bp); }, { class: 'primary' }),
    btn(ui.arm === 'bp' + k ? 'Tap again' : '✕', () => {
      if (!armed('bp' + k)) return renderPanel();
      const l = loadBps(); l.splice(k, 1); saveBps(l); renderPanel();
    }, { class: 'danger', 'aria-label': 'Delete blueprint' })))));
  return out;
}
function releaseNotes() {
  if (!RELEASE_NOTES.length) return null;
  const notes = el('section', { id: 'about-notes', class: 'about-notes', hidden: true, tabindex: '0', 'aria-label': 'Release notes' },
    RELEASE_NOTES.map(({ kind, version, body }) => {
      const lines = body.trim().split(/\r?\n/);
      const changes = lines.flatMap(line => {
        if (!line.trim() || /^## What's Changed\s*$|^\*\*Full Changelog\*\*:/.test(line)) return [];
        const pr = /^(?:[*-] )(.+?) by @\S+ in https:\/\/github\.com\/vzeddie\/factory-idle\/pull\/(\d+)\s*$/.exec(line);
        if (pr) return [el('p', {}, document.createTextNode('• ' + pr[1] + ' '),
          el('a', { href: REPO + '/pull/' + pr[2], target: '_blank', rel: 'noopener' }, '#' + pr[2]))];
        const text = line.replace(/^\s*[*-] /, '• ').replace(/^#{1,6} /, '');
        return [el('p', {}, document.createTextNode(text))];
      });
      return el('article', {},
        el('h4', {}, kind + ' · ', el('a', { href: REPO + '/releases/tag/' + encodeURIComponent(version), target: '_blank', rel: 'noopener' }, version)),
        changes.length ? changes : el('p', { class: 'dim' }, 'No notes for this release.'));
    }));
  const toggle = btn('Release Notes - Note: may contain spoilers', () => {
    notes.hidden = !notes.hidden;
    toggle.setAttribute('aria-expanded', String(!notes.hidden));
  }, { 'aria-expanded': 'false', 'aria-controls': notes.id });
  return [toggle, notes];
}
/* Menu → About the game: build information and recent release notes. */
function aboutCard() {
  const m = $('modal'), name = FW.SKINS[FW.skinAt()].n, row = (k, v) => el('p', {}, el('span', { class: 'dim' }, k + ' '), v), meta = S.meta;
  m.replaceChildren(el('div', { class: 'card about-card', role: 'dialog', 'aria-label': 'About the game' },
    el('h2', {}, name), row('Version', VERSION), row('Commit', BUILD.commit), row('Released', BUILD.date), row('Build', BUILD.kind),
    meta && meta.first && row('This save', `made in ${meta.first.v} (${meta.first.commit})`),
    el('p', {}, el('a', { href: REPO, target: '_blank', rel: 'noopener' }, REPO.replace('https://', ''))),
    el('p', {}, el('a', { href: REPO + '/releases/latest/download/factory-idle.html' }, 'Download the latest full HTML release')),
    el('p', { class: 'dim' }, 'Foundry Floor was built largely with Anthropic Claude Code and OpenAI ChatGPT Codex. A human directed the game’s concepts, features, and ideas.'),
    el('p', { class: 'dim' }, 'Font: Jersey 15, SIL Open Font License 1.1.'),
    releaseNotes(),
    el('div', { class: 'row' },
      btn('Copy commit', () => (navigator.clipboard ? navigator.clipboard.writeText(BUILD.commit) : Promise.reject()).then(() => toast('Commit copied'), () => toast('Select the commit and copy it'))),
      btn('Close', () => { m.hidden = true; }, { class: 'primary' }))));
  m.hidden = false;
}
/* ---- skins ---- */
// A new factory picks one of the first skins (`first` in words.js); the rest open together with the first prestige,
// so none is worth more than another. The dev build has them all from the start. A skin whose art isn't drawn yet
// (`ready` false in words.js) shows only in the dev build, and one the language doesn't name (FW.speaks) not at all.
const skinsHere = () => FW.SKINS.filter(k => (k.ready || DEV) && FW.speaks(k.id));
const zhLooks = FW.ZH ? FW.SKINS.filter(k => FW.ZH.looks[k.id]) : []; // the looks Chinese names
const skinOpen = id => DEV || F.skinOpen(S, id);
const COSMETIC = 'A look is purely cosmetic: it has no effect on gameplay, only on how the game looks and what everything is called.';
// Looks that open later, counted but never named: the first prestige's card names them.
const laterLine = n => n > 0 && el('p', { class: 'dim later' }, `??? · ${n} more ${n > 1 ? 'looks open' : 'look opens'} later`);
/* One look as a small card for the two-column grid the Look sub-panel and the new-game picker share: its first line
   (purchaser, first machine, seller) drawn in that look, and its name. */
function lookCard(k, attrs, ...extra) {
  FW.use(k.id); A.useSkin(k.id); // drawn and named in that look, whatever is in use
  const card = el('div', Object.assign({ class: 'look' }, attrs),
    k.edu && el('span', { class: 'edu', role: 'img', 'aria-label': 'Educational', title: 'Educational: every good comes with a true fact' }, '🧠'),
    el('div', { class: 'row' }, buildIcon('buyer', 24, 'iron_ore'), buildIcon('smelter', 24), buildIcon('seller', 24)),
    el('h3', {}, k.n), ...extra);
  FW.use(S.skin); A.useSkin(FW.skin());
  return card;
}
/* The Menu's Look sub-panel. Owned looks (F.owns: Foundry Floor, the new-game pick and every look bought) switch for
   free; buying one costs money (F.skinCost, more each time this run). The first purchase ever asks in a dialog, later
   ones take two taps. */
function lookBody() {
  const list = skinsHere(), open = list.filter(k => skinOpen(k.id)), cost = F.skinCost(S);
  return [el('div', { class: 'row' }, btn('‹ Back', () => { ui.look = false; renderPanel(); $('pbody').scrollTop = 0; })), el('h3', {}, 'Look'),
    el('p', { class: 'dim' }, COSMETIC, ' ', `Any save works with any look. ${FW.SKINS[0].n} is always free. A look you buy is yours for good: switch back to it any time for free. The next one costs ${money(cost)}, then ${money(F.skinCost({ skinBuys: S.skinBuys + 1 }))}, and less again after a fresh start.`),
    el('div', { class: 'looks' }, open.map(k => lookCard(k, {}, el('p', { class: 'dim' }, k.d + (k.ready ? '' : ' (names only so far)')),
      FW.skin() === k.id ? btn('In use', null, { class: 'primary', disabled: true })
        : F.owns(S, k.id) ? btn('Use · free', () => switchLook(k.id), { class: 'primary' })
        : btn(ui.arm === 'look:' + k.id ? `Tap again · ${money(cost)}` : `Buy · ${money(cost)}`, () => switchLook(k.id), { class: 'primary', 'data-cost': cost })))),
    laterLine(list.length - open.length)];
}
function switchLook(id) {
  const cost = F.skinCost(S), k = FW.SKINS.find(x => x.id === id), owned = F.owns(S, id);
  if (!owned && S.money < cost) return toast(`Buying a look costs ${money(cost)}`);
  const go = () => { if (result(F.chooseSkin(S, id))) { persist(true); applySkin(); toast(owned ? k.n : `${k.n} · ${money(cost)}`); } };
  if (owned) return go();
  if (S.legacy.skinWarned) { if (armed('look:' + id)) go(); else renderPanel(); return; }
  const m = $('modal'); // the first purchase ever: say what it costs, and what the next will
  m.replaceChildren(el('div', { class: 'card', role: 'dialog', 'aria-label': 'Buy look' },
    el('h2', {}, `Buy ${k.n}?`),
    el('p', {}, `It costs ${money(cost)} and is yours for good: switching back to it later is free. The next look this run will cost ${money(F.skinCost({ skinBuys: S.skinBuys + 1 }))}.`),
    el('p', { class: 'dim' }, COSMETIC),
    el('div', { class: 'row' }, btn('Cancel', () => { m.hidden = true; }), btn('Buy', () => { m.hidden = true; go(); }, { class: 'primary grow' }))));
  m.hidden = false;
}
/* A new factory's first question: which look to play in. Tapping one puts it on at once, behind the card; Start
   settles it. The grid fits five looks on a phone; the chosen one's line and goods show below it. */
function skinPicker() {
  const m = $('modal'), first = skinsHere().filter(k => k.first);
  if (first.length < 2) { F.chooseSkin(S, FW.skin(), true); return; }
  const pick = id => { if (S.skin !== id && result(F.chooseSkin(S, id))) { applySkin(); draw(); } };
  const draw = () => {
    const looks = first.map(k => lookCard(k, { role: 'radio', tabindex: 0, 'aria-checked': String(S.skin === k.id), onclick: () => pick(k.id),
      onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(k.id); } } }));
    const k = FW.SKINS[FW.skinAt()];
    m.replaceChildren(el('div', { class: 'card picker', role: 'dialog', 'aria-label': 'Choose a look' },
      el('h2', {}, 'Choose a look'),
      el('p', {}, `Pick the one you like. ${COSMETIC}`),
      el('div', { role: 'radiogroup', 'aria-label': 'Looks', class: 'looks' }, looks),
      el('p', { class: 'dim' }, k.d, ' ', `${ITEMS.iron_ore.n} → ${ITEMS.iron_ingot.n}, sold for ${money(ITEMS.iron_ingot.v)}.`),
      laterLine(skinsHere().length - first.length),
      btn('Start', () => { F.chooseSkin(S, S.skin, true); persist(true); m.hidden = true; renderPanel(); renderCoach(); }, { class: 'primary' })));
    m.hidden = false; renderCoach(); // the tutorial waits behind it
  };
  draw();
}
/* Put the save's skin in use: its words everywhere, then everything drawn again. */
function applySkin() {
  FW.use(S.skin);
  // The art draws in the skin if it has art of its own (a skin without, in the dev build, keeps the industrial art).
  const drawn = A.useSkin(FW.skin()) ? FW.skin() : 'industrial', root = document.documentElement;
  if (root.dataset.skin !== drawn) {
    root.dataset.skin = drawn; // the stylesheet's colours for the skin
    for (const [k, v] of Object.entries(A.textures())) root.style.setProperty('--tx-' + k, v);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', getComputedStyle(root).getPropertyValue('--chrome').trim() || '#4a2c1c');
  }
  const name = FW.SKINS[FW.skinAt()].n;
  document.title = DEV ? name + ' (dev)' : name;
  cv.setAttribute('aria-label', tr('{Factory} {floor}'));
  $('rooms').setAttribute('aria-label', tr('{Room/s}'));
  toolSig = ''; panelSig = '';
  renderRooms(); renderTools(); renderSheet(); renderContext(); renderInspector(); renderTabs(); renderPanel(); renderCoach(); hud();
}

/* ---- backups and save files ---- */
const BACKUPS = 3, BACKUP_EVERY = 10 * 60 * 1000;
function backups() {
  const out = [];
  for (let k = 0; k < BACKUPS; k++) {
    try { const b = JSON.parse(localStorage.getItem(`${LOCAL}-bak${k}`)); if (b && b.text) out.push(b); } catch (e) { /* skip a damaged slot */ }
  }
  return out;
}
let backedUp = 0;
function backup() { // newest first: each slot moves down one and the oldest drops off
  if (!S) return;
  try {
    for (let k = BACKUPS - 1; k > 0; k--) {
      const prev = localStorage.getItem(`${LOCAL}-bak${k - 1}`);
      if (prev) localStorage.setItem(`${LOCAL}-bak${k}`, prev);
    }
    localStorage.setItem(`${LOCAL}-bak0`, JSON.stringify({ at: Date.now(), money: S.money, rooms: F.roomCount(S), text: snap() }));
    backedUp = Date.now();
  } catch (e) { /* storage full or blocked: the main save still stands */ }
}
const ago = t => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? 'Just now' : m < 60 ? tr(`${m + unit('m')} ago`) : tr(`${span(m * 60)} ago`); };
function downloadSave() {
  const name = `foundry-floor-${new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-')}.json`, text = snap();
  if (window.FFAndroid && window.FFAndroid.saveFile) { window.FFAndroid.saveFile(name, text); return; } // the app asks where to put it
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = el('a', { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('Save downloaded');
}
window.FFSaved = ok => toast(ok ? 'Save file written' : 'The save file could not be written');
$('importsave').addEventListener('change', e => {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!file) return;
  file.text().then(text => {
    const next = decode(text) || parse(text);
    if (!next) return toast(`That file isn’t ${FW.article(FW.SKINS[FW.skinAt()].n)} save`);
    backup(); next.lastSeen = Date.now(); adopt(next, false); persist(true); openPanel('floor');
    toast('Save imported. The {factory} it replaced is in Backups.');
  }, () => toast('That file couldn’t be read'));
});
let panelSig = '';
/* Anything that would change what a panel shows; it is rebuilt when this differs. Progress bars update in place. */
function panelSignature() {
  if (ui.panel === 'research') return [ui.rtab, F.ideas(S).map(t => F.ideaState(S, t)[0] + +(S.rp >= F.ideaCost(S, t))).join(''),
    F.REPEAT.map(u => +F.upOpen(S, u.id) + '' + +(S.rp >= F.repeatCost(S, u))).join(''), Object.keys(S.told).length, +F.feature(S, 'away')].join('|');
  if (ui.panel === 'journal') return [ui.jtab, charterSig(), F.goals(S).map(m => +!!S.mile[m.id] + '' + +F.mileShown(S, m)).join(''), +F.canPrestige(S), S.staff.length, ui.jtab === 'ledger' ? [ui.projN, S.hist.pts.length, ui.graph].join() : '',
    ui.jtab === 'rooms' ? [S.rooms.map((c, r) => c.length ? roomName(r) + +hasMods(r) : '').join(), forSale().map(k => k + '' + +(S.money >= F.roomCost(S, k))).join(), ui.arm, OVERLAYS.filter(o => o.tone && o.show()).length].join() : ''].join('|');
  if (ui.panel === 'staff') return +(S.money >= F.recruitCost(S)) + '' + +(S.wait > 0) + +F.feature(S, 'staff') + '|' + S.reroll.n + '/' + S.reroll.cap;
  return '';
}
const subTabs = (list, key) => list.map(([id, n]) => btn(n, () => { ui[key] = id; renderPanel(); $('pbody').scrollTop = 0; }, { 'aria-pressed': String(ui[key] === id), 'data-tab': id }));
function renderPanel() {
  const p = $('panel');
  p.hidden = !ui.panel;
  if (!ui.panel) return;
  $('ptitle').textContent = FW.word('tab', ui.panel);
  let tabs = [], body;
  if (ui.panel === 'research') {
    const ideas = researching();
    tabs = [ideas && ['tree', 'Ideas'], (openUps().length || F.feature(S, 'away')) && ['upgrades', '{Upgrade/s}'], ideas && ['book', 'Book']].filter(Boolean);
    if (!tabs.some(t => t[0] === ui.rtab)) ui.rtab = tabs[0]?.[0] || 'tree';
    body = ui.rtab === 'upgrades' ? upgradesBody() : ui.rtab === 'book' ? bookBody() : treeBody();
    tabs = subTabs(tabs, 'rtab');
  } else if (ui.panel === 'journal') {
    tabs = [['goals', 'Goals'], ['rooms', '{Room/s}'], F.feature(S, 'ledger') && ['ledger', 'Ledger'], F.charterOf(S) && ['charters', '{Charter/s}'], F.canStartOver(S) && ['prestige', '⭐ Prestige ⭐'], ['blueprints', 'Blueprints']].filter(Boolean);
    if (!tabs.some(x => x[0] === ui.jtab)) ui.jtab = 'goals';
    const journalBody = { goals: goalsBody, rooms: roomsBody, ledger: ledgerBody, charters: charterBody, prestige: prestigeBody, blueprints: blueprintsBody };
    body = journalBody[ui.jtab]();
    tabs = subTabs(tabs, 'jtab');
    const ch = tabs.find(b => b.dataset.tab === 'charters');
    if (ch) charterFlags(ch);
  } else body = ui.panel === 'staff' ? staffBody() : menuBody();
  $('ptabs').replaceChildren(...tabs);
  const box = $('pbody'), top = box.scrollTop;
  box.replaceChildren(...body.filter(Boolean));
  box.scrollTop = top; panelSig = panelSignature();
}
/* Progress bars and counts on the open panel, kept current without rebuilding it. */
function liveMeters() {
  const box = $('pbody');
  for (const e of box.querySelectorAll('[data-need]')) e.style.width = pct(Math.min(1, S.rp / +e.dataset.need));
  for (const e of box.querySelectorAll('[data-tally]')) {
    const [kind, item, n] = e.dataset.tally.split('|'), have = Math.min(+n, F.tally(S, kind, item));
    if (e.tagName === 'I') e.style.width = pct(have / n); else e.textContent = `${fmt(have)}/${fmt(+n)}`;
  }
  for (const e of box.querySelectorAll('[data-mile]')) {
    const m = F.MILESTONES.find(x => x.id === e.dataset.mile), [have, need] = m.progress(S);
    if (e.tagName === 'I') e.style.width = pct(Math.min(1, have / need)); else e.textContent = mileText(m);
  }
  for (const e of box.querySelectorAll('[data-now]')) e.textContent = tr(flowNow(F.MILESTONES.find(x => x.id === e.dataset.now)));
  for (const e of box.querySelectorAll('[data-rm]')) paintFig(e);
  for (const e of box.querySelectorAll('[data-wait]')) e.textContent = clock(S.wait);
  for (const e of box.querySelectorAll('[data-charter]')) e.textContent = phaseNow();
  for (const e of box.querySelectorAll('[data-cmark]')) e.style.left = at(charterMark());
  for (const e of box.querySelectorAll('[data-rewait]')) e.textContent = clock(S.reroll.wait);
  const done = box.querySelectorAll('[data-done]');
  if (done.length) {
    const share = F.completion(S).share, parts = doneParts();
    for (const e of done) {
      const k = e.dataset.done;
      if (k === 'bar') e.style.width = donePct(share); else if (k === 'pct') e.textContent = donePct(share); else e.textContent = parts[+k];
    }
  }
}

/* ================= saving and time away ================= */
const cloud = { doc: null, ready: false, busy: false, wrote: 0, unreadable: false };
/*@@DEVICE_SYNC@@*/
// Only a session someone is actually using writes to the account, so a forgotten tab can't overwrite newer play.
let touched = 0;
for (const type of ['pointerdown', 'keydown']) document.addEventListener(type, () => { touched = Date.now(); }, true);
const saveWhere = () => cloud.ready ? 'Saved to your Claude account and this device'
  : 'The account save could not be read. Saving on this device.';
const fresh = () => { const s = F.newState(); s.rng = (Math.random() * 1e9) | 0; s.born = Date.now(); return s; };
const keep = (name, text) => { try { localStorage.setItem(`${LOCAL}-${name}`, text); } catch (e) { /* storage may be blocked */ } };
function parse(text) {
  try {
    return F.revive(JSON.parse(text));
  } catch (e) { return null; }
}
function readLocal() {
  try {
    const t = localStorage.getItem(LOCAL), s = t ? parse(t) : null;
    if (t && !s) keep('unreadable', t);
    return s;
  } catch (e) { return null; }
}
function persist(force, leaving = false) {
  if (!S) return;
  const text = snap();
  try { localStorage.setItem(LOCAL, text); } catch (e) { /* storage may be blocked */ }
  if (force && !leaving) deviceSync.mark();
  deviceSync.push(text, leaving);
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
  if (DEV || !window.claude || !window.claude.use) return null; // a dev factory must never overwrite the real one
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
  if ($('lift-picker').open) $('lift-picker').close();
  if ($('overlay-picker').open) $('overlay-picker').close();
  cancelEarnings();
  ui.proj = null;
  S = next; sim = F.createSim(S); behind = 0;
  if (!S.legacy.goodsFrom && S.legacy.runs.some(r => r.sold === undefined)) S.legacy.goodsFrom = VERSION; // runs before this one didn't count goods (see allRunsCard) sim.onSale = sold; coins = []; views = []; ui.proj = null; toolSig = ''; gesture = null;
  A.showPurity(F.pure(S)); // purity marks on goods and machines only where purity is in play
  FW.use(S.skin);
  Object.assign(ui, { room: 0, sel: null, tool: 'select', moveFrom: null, area: null, stamp: null, undo: [], redo: [], pre: null, stroke: null, staffId: null, lift: null, menu: null, erasing: false, jping: false, saleTold: F.roomShown(S) ? F.roomCount(S) : 0 });
  ui.fresh.clear(); queue.length = 0;
  ui.speed = 1;
  if (withAway) catchUp(); else { S.lastSeen = Date.now(); resumeEarnings(); }
  applySkin();
  if (!earningsJob) scheduleProject(50);
  if (!S.chosen && !deviceSync.pairing()) skinPicker(); // a new factory picks its look first
  else if (F.held(S)) toCharters();
}
const unit = k => (ui.lang === 'zh' ? { h: '小时', m: '分', d: '天', s: '秒' } : { h: 'h', m: 'm', d: 'd', s: 's' })[k]; // time units, as the language writes them
const span = sec => sec >= 3600 ? `${Math.floor(sec / 3600)}${unit('h')} ${Math.floor(sec % 3600 / 60)}${unit('m')}` : `${Math.floor(sec / 60)}${unit('m')}`;
/* A short absence is simply played through. A long one is owed until the player picks how to take it. */
function catchUp() {
  const now = Date.now(), gap = S.lastSeen ? (now - S.lastSeen) / 1000 : 0;
  S.lastSeen = now;
  if (gap > 300) S.owed += gap;
  else if (gap > 0.5) behind += Math.round(gap / DT); // run over the next frames (see frame)
  resumeEarnings();
}
function warpCard() {
  if (S.earnings || S.warp < 1) return;
  const m = $('modal'), close = () => { m.hidden = true; };
  const go = () => {
    close();
    if (S.earnings || S.warp < 1) return;
    S.earnings = { warp: true, seconds: S.warp };
    resumeEarnings();
    persist(true);
  };
  m.replaceChildren(el('div', { class: 'card', role: 'dialog', 'aria-label': 'Skip ahead' },
    el('h2', {}, 'Skip ahead'), el('p', { class: 'dim' }, `${warpText(S.warp)} of {warp} banked.`),
    btn('Use it all', go, { class: 'primary' }), btn('Cancel', close)));
  m.hidden = false;
}
// The save owns the reserved time and finished offer. Only the calculation
// itself is transient, so a reload can resume a claim without paying twice.
let earningsJob = null;
function cancelEarnings() {
  earningsJob?.worker?.terminate();
  earningsJob = null;
  $('claim').replaceChildren();
  $('earnings').hidden = true;
}
function resumeEarnings() {
  if (!S.earnings && S.owed > 0) S.earnings = { warp: false, seconds: S.owed };
  if (!S.earnings || earningsJob || S.earnings.result) return;
  clearTimeout(projTimer);
  projJob = null;
  const snapshot = JSON.stringify(S);
  const job = earningsJob = { progress: 0, edited: false };
  renderEarnings();
  $('warpbtn').disabled = true;
  // Some embedded browsers block blob workers. Use the same simulation in
  // small slices there so input and drawing still get a turn.
  function fallback() {
    job.worker?.terminate();
    if (earningsJob !== job || job.measure) return;
    job.measure = F.earningsProjector(JSON.parse(snapshot), S.earnings.warp, S.earnings.seconds);
  }
  try {
    const source = $('simulation-scripts').textContent;
    const code = `onmessage = e => {
      const state = JSON.parse(e.data);
      const measure = FF.earningsProjector(state, state.earnings.warp, state.earnings.seconds);
      let result;
      while (!(result = measure(32))) postMessage({ progress: measure.progress() });
      postMessage({ result });
    };`;
    const url = URL.createObjectURL(new Blob([source, '\n', code], { type: 'text/javascript' }));
    try { job.worker = new Worker(url); } finally { URL.revokeObjectURL(url); }
    job.worker.onerror = fallback;
    job.worker.onmessageerror = fallback;
    job.worker.onmessage = e => {
      if (e.data.result) {
        job.worker.terminate();
        job.result = e.data.result;
      } else job.progress = e.data.progress;
    };
    job.worker.postMessage(snapshot);
  } catch { fallback(); }
}
function workEarnings() {
  const job = earningsJob;
  if (!job) return;
  if (job.measure && !job.result) {
    const end = performance.now() + 5;
    do job.result = job.measure(1); while (!job.result && performance.now() < end);
    job.progress = job.measure.progress();
  }
  if (!job.result) return renderEarnings();
  earningsJob = null;
  const pending = S.earnings;
  pending.result = job.result;
  if (!job.edited) showProjection(job.result.p);
  const { gain } = job.result;
  if (!pending.warp && gain.money < 1 && gain.rp < 1) return claimEarnings(pending, false);
  renderEarnings();
  persist(true);
}
function claimEarnings(pending, bank) {
  if (pending !== S.earnings) return;
  const payout = F.claimEarnings(S, bank);
  if (!result(payout)) return;
  cancelEarnings();
  if (bank) toast(`${warpText(payout.warp)} of {warp} banked. Spend it from the room bar.`);
  noticed(F.discover(S));
  changed();
  resumeEarnings();
  persist(true);
}
function renderEarnings() {
  const pending = S.earnings;
  const bar = $('earnings'), meter = $('calculating'), claim = $('claim');
  bar.hidden = !pending;
  if (!pending) return;
  meter.hidden = !!pending.result;
  claim.hidden = !pending.result;
  if (!pending.result) {
    const label = tr(pending.warp ? 'Warping...' : 'Calculating Earnings...');
    const percent = Math.floor((earningsJob?.progress || 0) * 100);
    if (meter.getAttribute('aria-label') !== label) {
      meter.setAttribute('aria-label', label);
      meter.querySelector('span').textContent = label;
    }
    if (meter.getAttribute('aria-valuenow') !== String(percent)) {
      meter.setAttribute('aria-valuenow', percent);
      meter.querySelector('i').style.width = percent + '%';
      meter.querySelector('b').textContent = percent + '%';
    }
    return;
  }
  const { gain } = pending.result;
  const bank = pending.warp ? 0 : Math.min(gain.warp, F.warpCap(S) - S.warp);
  const amount = gain.money < 0 ? '−' + money(-gain.money) : money(gain.money);
  const label = tr(`Claim ${amount} and ${rp(fmt(gain.rp))}`);
  const bankLabel = bank >= 1 ? tr(`Bank ${warpText(bank)} of {warp}`) : '';
  if (claim.firstChild && claim.textContent === label + bankLabel) return;
  claim.replaceChildren(btn(label, () => claimEarnings(pending, false), { class: 'primary' }));
  if (bankLabel) claim.append(btn(bankLabel, () => claimEarnings(pending, true)));
}

/* ================= tutorial ================= */
// A few cards for a new run, one at a time at the foot of the floor. Each points at what it talks about: a tile of
// the starter line (`tile`, framed on the floor) and the buttons named in `coach` in the stylesheet, which pulse.
// The cards' titles and text are in the dictionary's `tutorial`, in order.
const TUTORIAL = [{ tile: 'buyer' }, { tile: 'smelter' }, { tile: 'seller' }, {}, {}].map((card, k) => FW.named(card, 'tutorial', k, ['n', 'text']));
/* Topics: a few more cards each, shown once when their thing first opens (F.TOPICS; S.tips holds the card reached).
   A pressure's cards point at its demo line (`at`, from the corner S.demoAt gives); buttons pulse by the `coach`
   styles, keyed by topic and card. Words come from the dictionary through tokens; facts, never "build N". */
const TOPIC = {
  labs: [
    { n: '{Build:lab/s}', text: '{Build:lab/s} turn goods into {rp}. They are in the {menu:sell} menu, beside {build:seller/sl}.' },
    { n: 'Feeding {build:lab/la}', text: 'Feed {build:lab/la} as you would {build:seller/la}: what reaches it is studied, not sold. Goods further along the chain teach more.' },
    { n: 'Spending {rp}', text: 'Spend {rp} in the {tab:research} tab. Ideas show as ??? clues at first: making, selling or studying what a clue names opens one.' }],
  staff: [
    { n: 'Hiring', text: 'Recruit {staff} in the {tab:staff} tab. Each has perks, shown on their card.' },
    { n: 'On the {floor}', text: 'Tap Place on {floor} on a card, then a tile. {Staff} boost what is in their reach, shaded when you select them.' },
    { n: 'Wages', text: 'Wages are a share of what you sell, tiny while the {factory} is small.' }],
  purity: [
    { at: [0, 0], n: '{Purity}', text: 'This {purchaser} is on a better {contract}, so its ore is {purer}. The pip in the corner of each good shows its {purity}.' },
    { at: [4, 0], n: 'Worth more', text: '{Purer} goods sell for more: compare this {build:seller/l} with the starter line\'s.' },
    { at: [0, 0], n: '{Purer} supplies', text: 'Tap any {purchaser} and press ▲ for a better {contract}. Each step costs more and brings {purer} goods.' }],
  pollution: [
    { at: [1, 0], n: '{Smog}', text: '{Purchaser/s} and {machine/s} make {smog} while they work, and each sale makes a little. The {smog} meter is first in the {room/s} bar.' },
    { n: 'Over the limit', text: 'When the {factory} makes more {smog} than its {room/s} clear, every sale loses a share to the {levy}: 5% for each 10% over, at most 90%.' },
    { at: [2, 1], n: '{Machine:crusher}', text: 'This {machine:crusher/l} turns {item:slag/l} into {item:sand/l} and takes {smog} out while it runs.' },
    { at: [0, 1], n: '{Build:scrub1}', text: 'This {build:scrub1/l} burns {item:coal/l} and cuts the {smog} of everything in the 5×5 square around it. Your free {item:coal/l} {purchaser} can feed more.' }],
  power: [
    { n: '{Power}', text: '{Purchaser/s} and {machine/s} draw {power} while they work. The ⚡ meter, first in the {room/s} bar, shows what you have against what you draw.' },
    { at: [5, 0], n: 'Making {power}', text: 'The {mains} {mainsgive} each {room} a little {power} for its size. These two {build:gen1/sl} burn {item:coal/l} from your free {purchaser} for more; side by side, each makes a little more.' },
    { n: '{Brownout}', text: () => `Draw more than you have and everything that draws {power} slows to fit: {brownout/a}. Over that, {trip/a} can stop {machine/a} for ${F.TRIP.time / 60} minutes.` },
    { at: [2, 0], n: '{Tripped}', text: 'This {smelter} has {tripped} and stands idle. Tap it and {reboot} it to start it now, or it restarts by itself. {Build:rebooter/s} do it for you.' }],
  wear: [
    { at: [2, 0], n: '{Wear}', text: () => `{Machine/s} get {worn} as they work, and run up to ${pct(F.WEAR.loss)} slower for it. This one starts 60% {worn}.` },
    { at: [2, 1], n: '{Build:depot}', text: '{Build:depot/la} burning {shaped/s} ({item:plate/sl} here) keeps the {machine/s} around it in repair and brings {worn} ones back. This one holds a few: keep it fed on a {belt}.' },
    { n: 'Seeing {wear}', text: 'Inspect {machine/a} to see how {worn} it is, or tap the Loads button and pick {Wear}.' }],
  charters: [
    { n: '{Charter/s}', text: 'This run works to {charter/a}: {boon/s}, and at least one {demerit}, drawn at random. The {factory} waits until you pick your first, in the {tab:journal} under {Charter/s}.' },
    { n: 'Renewal', text: 'Each {charter} runs 3 hours, time away included. When it ends, the {tab:journal} pulses yellow: three new ones are offered, and the old one holds 3 hours more while you pick.' },
    { n: 'Penalty', text: 'Pick nothing in those 3 hours and the {tab:journal} pulses red: the {factory} runs at half speed, and goods sell and teach for half, until you pick.' }],
  vents: [
    { n: '{Vent/s}', text: () => `Every {room} has a few {vent/s}, fixed where they fell this run. {Machine/s} run on their {steam}; {purchaser/s} need none. Off a {network}, a {machine} crawls at ${pct(F.VENT.crawl)} of its speed.` },
    { n: '{Build:pipe/s}', text: () => `Pick {build:pipe/sl} in the {menu:plant} menu and drag from a {vent}. Any {machine} beside the {network} draws from it. Each {vent} gives ${F.VENT.steam} {steam} a second, and each {build:pipe/l} tile leaks ${F.VENT.leak}.` },
    { n: 'How it flows', text: () => `{Steam} flows out from the {vent/s} along the {build:pipe/sl}. Each {machine} takes its draw as it passes, nearest the {vent} first: short of it, a {machine} runs at the share it gets, never below ${pct(F.VENT.crawl)}. Tap the {Steam} button beside Loads to see the flow.` }],
  rust: [
    { at: [2, 0], n: '{Rust}', text: () => `Goods lose a point of {purity} for every ${F.rustTiles(S)} {belt} tiles they ride. On this long {belt} they lose more than on the starter line's short one.` },
    { n: 'Seeing {rust}', text: 'Tap the Loads button and pick {Rust} to see what goods lose on the way to each building. {Build:lift/s} and {build:bridge/sl} don\'t {rustverb}.' }],
};
/* What the coach shows: the first tutorial until it is done, then the first topic started and not finished. */
function coachNow() {
  if (!S || !$('modal').hidden) return null;
  if (S.tut < TUTORIAL.length) return { id: '', cards: TUTORIAL, k: S.tut, go: n => { S.tut = n; } };
  const id = F.TOPICS.find(t => S.tips[t] < TOPIC[t].length);
  return id ? { id, cards: TOPIC[id], k: S.tips[id], go: n => { S.tips[id] = n < TOPIC[id].length ? n : F.TIP_DONE; } } : null;
}
const coachSig = c => c ? c.id + c.k : ''; // also the styles' key: "3" for the first tutorial's 4th card, "power3" for a topic's
/* The Garage tile the card on show points at, or -1. */
function coachTile(cells) {
  const c = coachNow(), card = c && c.cards[c.k];
  if (!card) return -1;
  if (card.tile) return cells.findIndex(x => x && x.t === card.tile);
  const at = card.at && S.demoAt[c.id], i = at ? (at[1] + card.at[1]) * ROOMS[0].w + at[0] + card.at[0] : -1;
  return i >= 0 && cells[i] ? i : -1;
}
function renderCoach() {
  let box = $('coach');
  const c = coachNow();
  $('app').dataset.coach = coachSig(c);
  if (!c) { if (box) box.hidden = true; return; }
  if (!box) {
    box = el('div', { id: 'coach', class: 'card', role: 'dialog', 'aria-label': 'How to play' });
    // It sits on the floor, but a tap on it is for its buttons, not for the floor's gestures.
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchend', 'wheel']) box.addEventListener(type, e => e.stopPropagation());
    stageEl.append(box);
  }
  const k = c.k, n = c.cards.length, last = k === n - 1, step = c.cards[k];
  const go = to => { c.go(to); persist(true); renderCoach(); };
  box.hidden = false;
  box.classList.toggle('up', coachTile(S.rooms[0]) >= ROOMS[0].w * 5); // a tile low in the Garage: the card moves out of its way
  box.replaceChildren(
    el('div', { class: 'row' }, el('h3', { class: 'grow' }, step.n), el('span', { class: 'tag dim' }, `${k + 1} of ${n}`)),
    el('p', {}, typeof step.text === 'function' ? step.text() : step.text),
    el('div', { class: 'row' }, !last && btn('Skip', () => go(n)), el('span', { class: 'grow' }),
      k > 0 && btn('Back', () => go(k - 1)), btn(last ? (c.id ? 'Got it' : 'Start playing') : 'Next', () => go(k + 1), { class: 'primary' })));
}
/* Topics that have just started, and the once-only reminder for labs or staff left unused (see F.nudges). */
function topics() {
  for (const k of F.nudges(S)) {
    toast(k === 'labs' ? '{Build:lab/s} turn goods into {rp}: find them in the {menu:sell} menu' : 'Nobody hired yet: recruit {staff} in the {tab:staff} tab');
    const app = $('app'); app.dataset.nudge = k; setTimeout(() => { if (app.dataset.nudge === k) delete app.dataset.nudge; }, 8000);
  }
  if (coachSig(coachNow()) !== $('app').dataset.coach) renderCoach();
}

/* ================= discoveries ================= */
// Each one gets a banner in turn. A burst of them (a big catch-up, say) is summed up rather than queued for ages.
const queue = [];
let newsTimer = null;
function headline(n) {
  if (n.k === 'mile') { const m = F.MILESTONES.find(x => x.id === n.id); return [null, `★ ${m.n}! ${gifts(m.gives).join(', ')}`]; }
  if (n.k === 'item') return [itemIcon(n.id, 24), `New good: ${ITEMS[n.id].n}`];
  if (n.k === 'idea') return [null, `Idea: ${F.RESEARCH.find(t => t.id === n.id).n} can be researched`];
  if (n.k === 'room') return [null, '✦ Every {wall} is down and every tile is built on. A hidden {room} opens.'];
  if (n.k === 'menu') return [null, '✦ Prestige and Sandbox are open in the {tab:journal}'];
  return [buildIcon(n.id, 24), `Your crew can tune the ${MACHINES[n.id].n} now`];
}
function nextNews() {
  const box = $('news');
  if (!queue.length) { box.classList.remove('show'); newsTimer = null; return; }
  let n = queue.shift(), kids;
  if (queue.length > 3) { kids = [null, `${queue.length + 1} new discoveries! See the {tab:journal} and {tab:research}.`]; queue.length = 0; }
  else kids = headline(n);
  box.replaceChildren(...kids.filter(Boolean).map(k => typeof k === 'string' ? tr(k) : k)); box.classList.add('show');
  newsTimer = setTimeout(() => { box.classList.remove('show'); newsTimer = setTimeout(nextNews, 250); }, 3200);
}
function noticed(news) {
  if (!news.length) return;
  for (const n of news) {
    if (n.k === 'idea') ui.fresh.add(n.id);
    if ((n.k === 'mile' || n.k === 'menu') && ui.panel !== 'journal') ui.jping = true;
  }
  queue.push(...news);
  if (!newsTimer) nextNews();
  // What was found may open screens, buildings or upgrades, and change the factory's earnings.
  toolSig = ''; scheduleProject(100);
  renderTabs(); renderRooms(); renderTools(); renderSheet(); renderInspector(); renderPanel();
}

/* ================= loop and boot ================= */
let last = 0, acc = 0, slow = 0, saveAt = 0, syncing = false, lag = 0;
let behind = 0; // ticks owed from a short absence, run a few milliseconds' worth a frame so coming back doesn't freeze
// Frame pacing: never more than 60 draws a second (120 Hz screens would double the work), and in Auto a device that
// can't hold 60 for two 2-second windows draws a steady 30 for the rest of the session.
let drawAt = 0, winAt = 0, winN = 0, slowWins = 0, saver = false;
const ANIM_MAX = 5; // the fastest the floor's animations run, whatever the game speed and bonuses, against the first run's
/* Crates (see CRATE in engine.js): one waiting lands on a random floor tile in view, a tile in size, fades in over
   CRATE_FADE seconds, and fades out over the last CRATE_FADE of CRATE_LIFE. It stays on its tile of its room: looking
   at another room, it goes on fading there. Its time stands still, and it hides, while the game is paused, anything
   (a screen, the build bar, Build/Inspect in Modals) covers its tile, a modal is open or crates are turned off. */
const CRATE_LIFE = 15, CRATE_FADE = 3;
let crate = null, crateSeen = 0; // where the one showing is ({ r, i, age }), and when it was last moved on
// What can lie over the floor: the build bar, the inspector, the tutorial card, the legend, a screen.
const OVER_FLOOR = ['sheet', 'inspector', 'coach', 'legend', 'panel', 'iscroll'];
// Whether anything open covers part of a box given in the stage's own pixels.
function covered(x, y, w, h) {
  const st = stageEl.getBoundingClientRect(), a = { l: st.left + x, t: st.top + y, r: st.left + x + w, b: st.top + y + h };
  return OVER_FLOOR.some(id => {
    const e = $(id);
    if (!e || e.hidden) return false;
    const o = e.getBoundingClientRect();
    return o.width > 0 && o.height > 0 && o.left < a.r && o.right > a.l && o.top < a.b && o.bottom > a.t;
  });
}
function crateTile() { // a random floor tile of the room in view, inside what the screen shows and under nothing
  const c = camera(), def = ROOMS[ui.room], cells = S.rooms[ui.room], size = T * c.k;
  const x0 = Math.max(0, Math.floor(-c.ox / size)), x1 = Math.min(def.w, Math.floor((stage.w - c.ox) / size));
  const y0 = Math.max(0, Math.floor(-c.oy / size)), y1 = Math.min(def.h, Math.floor((stage.h - c.oy) / size));
  const free = [];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const k = cells[y * def.w + x];
    if ((!k || !['wall', 'pillar', 'partition'].includes(k.t)) && !covered(c.ox + x * size, c.oy + y * size, size, size)) free.push(y * def.w + x);
  }
  return free.length ? free[Math.floor(Math.random() * free.length)] : -1;
}
const floorHidden = () => (ui.panel && !WIDE.matches) || (ui.modals && (!$('sheet').hidden || !$('inspector').hidden)); // the whole floor
function syncCrate(now) {
  const b = $('crate'), held = ui.paused || F.held(S) || !$('modal').hidden || floorHidden();
  if (!S.box.up || !ui.crates || !ui.proj) { crate = null; b.hidden = true; return; }
  if (!crate) { const i = crateTile(); if (i < 0) return; crate = { r: ui.room, i, age: 0 }; crateSeen = now; }
  if (!held && !crate.held) crate.age += Math.min(0.25, (now - crateSeen) / 1000); // a long gap between frames (a hidden tab) doesn't count
  crateSeen = now;
  if (crate.age >= CRATE_LIFE) { F.missCrate(S); crate = null; b.hidden = true; return; }
  if (crate.r !== ui.room) { crate.held = false; b.hidden = true; return; } // on its own floor, still fading
  const c = camera(), def = ROOMS[crate.r], size = T * c.k, x = c.ox + (crate.i % def.w) * size, y = c.oy + ((crate.i / def.w) | 0) * size;
  crate.held = held || covered(x, y, size, size); // under a menu or window: hidden, and its time stands still
  b.hidden = crate.held;
  if (b.hidden) return;
  Object.assign(b.style, { left: x + 'px', top: y + 'px',
    width: size + 'px', height: size + 'px', fontSize: size * 0.7 + 'px', lineHeight: size + 'px',
    opacity: Math.min(1, crate.age / CRATE_FADE, (CRATE_LIFE - crate.age) / CRATE_FADE) });
  if (b.dataset.skin !== FW.skin()) { b.dataset.skin = FW.skin(); b.textContent = FW.SKINS[FW.skinAt()].crate; }
  b.classList.toggle('still', ui.calm); b.classList.toggle('gold', S.box.gold);
  b.setAttribute('aria-label', tr(S.box.gold ? 'Open the golden {crate}' : 'Open the {crate}'));
}
function openCrate() {
  const r = F.openCrate(S, ui.proj);
  $('crate').hidden = true; crate = null;
  if (!result(r)) return;
  buzz();
  const g = r.gold ? 'Golden ' : '', by = r.by > 1 ? ` (×${r.by})` : '';
  toast(r.kind === 'cash' ? `${g}Windfall! +${money(r.got)}${by}`
    : r.kind === 'idea' ? `${g}Eureka! +${rp(fmt(r.got))}${by}`
    : r.kind === 'rush' ? `${g}Rush! Sales ×${r.by} for ${clockText(r.left)}`
    : r.kind === 'spark' ? `${g}Spark! {Research} ×${r.by} for ${clockText(r.left)}`
    : `${g}Overtime! +${warpText(r.got)} of {warp} banked`, r.gold ? 4500 : 3200);
  hud();
}
// The floor's touch handlers swallow clicks, so a tap opens it on pointerdown and a keyboard press on click.
$('crate').addEventListener('pointerdown', e => { e.stopPropagation(); openCrate(); });
$('crate').addEventListener('click', e => { if (e.detail === 0) openCrate(); });
const clockText = sec => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
function frame(now) {
  requestAnimationFrame(frame);
  if (!S || syncing) { last = now; return; }
  const dt = Math.max(0, (now - last) / 1000); last = now;
  let pace = 1, beltPace = 1; // how fast the floor's animations, and the belts' chevrons, run this frame
  if (Date.now() - S.lastSeen > 2000) { catchUp(); acc = 0; }
  else if (ui.paused || F.held(S)) { S.lastSeen = Date.now(); pace = beltPace = 0; } // stopped: time passing while paused, or waiting for a first charter, is not owed later
  else {
    const want = F.topSpeed(S, ui.speed), speed = DEV ? want : Math.min(want, F.freeSpeed(S));
    // Goods, money and everything else run at full speed, but machines' flicker and the belts' chevrons top out
    // at ANIM_MAX: much faster and they strobe at 60 frames a second instead of looking busy. Calm animations keep
    // them at 1x, and draw goods on fast belts one in `thin` (see draw).
    const belts = speed * F.beltSpeed(S) / F.BELT; // how much faster than on a first run goods move
    pace = ui.calm ? 1 : Math.min(speed, ANIM_MAX);
    beltPace = ui.calm ? 1 : Math.min(belts, ANIM_MAX);
    ui.thin = ui.calm && belts > 3 ? 2 ** Math.ceil(Math.log2(belts / 3)) : 1;
    if (speed < want) { ui.speed = speed; hud(); } // 2x once it's no longer free (a new run, the Foundry)
    acc = Math.min(acc + dt * speed, 2);
    const began = performance.now();
    while (acc >= DT) { sim.step(); acc -= DT; }
    // A device that can't keep up at this speed drops a notch rather than stutter.
    if (speed > 1 && performance.now() - began > 12 && ++lag > 20) {
      lag = 0; ui.speed = DEV ? DEV_SPEEDS[DEV_SPEEDS.indexOf(ui.speed) - 1] || 1 : ui.speed / 2;
      toast(`Slowed to ${ui.speed}× to keep up`); hud();
    }
    else if (speed > 1) lag = Math.max(0, lag - 1);
    S.lastSeen = Date.now();
  }
  ui.anim += Math.min(dt, 0.25) * pace; // a long gap between frames doesn't jump the animations
  ui.belt += Math.min(dt, 0.25) * beltPace * F.BELT;
  if (behind > 0) { const end = performance.now() + 6; while (behind > 0 && performance.now() < end) { sim.step(); behind--; } }
  const cap = ui.fps === 'auto' ? (saver ? 30 : 60) : +ui.fps;
  if (now >= drawAt - 2) { // on schedule, so a 90 Hz screen still averages 60
    drawAt = Math.max(drawAt + 1000 / cap, now);
    if (ui.panel && !WIDE.matches) winAt = 0; // a screen covers the floor: nothing to draw
    else {
      F.memoLinks(() => draw(acc / DT, ui.anim)); // the layout holds still for a frame
      if (ui.fps === 'auto' && !saver) {
        if (!winAt || dt > 0.25) { winAt = now; winN = 0; }
        else if (++winN && now - winAt >= 2000) { slowWins = winN < 90 ? slowWins + 1 : 0; saver = slowWins >= 2; winAt = now; winN = 0; }
      }
    }
    syncCrate(now); // with the floor, so it pans, zooms and fades smoothly
    workEarnings();
    workProject(); // on drawn frames only: on a 120 Hz screen, every frame would be twice the measuring
  }
  if (now - slow > 250) {
    slow = now; noticed(F.discover(S)); topics(); hud(); liveInspector();
    if (S.owed <= 0) F.record(S, Date.now() / 1000); // not while time away waits to be collected: it would read as a lull
    if (ui.panel && panelSignature() !== panelSig) renderPanel();
    if (ui.panel) liveMeters();
  }
  if (now - saveAt > 5000) { saveAt = now; persist(false); if (Date.now() - backedUp > BACKUP_EVERY) backup(); }
}
let hiddenAt = 0;
document.addEventListener('visibilitychange', async () => {
  // What wasn't caught up yet is owed again on return.
  if (document.hidden) { if (S) S.lastSeen -= behind * DT * 1000; behind = 0; ui.paused = false; hiddenAt = S ? S.lastSeen : 0; ui.stroke = null; ui.erasing = false; gesture = null; pointers.clear(); persist(true, true); return; }
  if (!cloud.ready) return deviceSync.pull();
  syncing = true; // check whether another device played while this one was in the background
  try {
    const remote = await Promise.race([readCloud(), new Promise(res => setTimeout(() => res(null), 3000))]);
    if (remote && remote.lastSeen > hiddenAt + 5000) adopt(remote, true);
  } catch (e) { /* keep playing from this device's copy */ }
  syncing = false;
});
window.addEventListener('pagehide', () => persist(true, true));
window.addEventListener('pageshow', e => { if (e.persisted) void deviceSync.pull(); });
window.addEventListener('online', () => { if (S && !document.hidden) void deviceSync.pull(); });
$('speed').addEventListener('click', cycleSpeed);
$('warpbtn').addEventListener('click', warpCard);
$('pause').addEventListener('click', togglePause);
$('warnoff').addEventListener('click', () => { setting('warn', true); toast('Warnings on the {floor} are back on'); });
$('undo').addEventListener('click', undo);
$('redo').addEventListener('click', redo);
$('unjam').addEventListener('click', () => { // free, by hand: throws away what was in each jammed machine
  const res = F.clearJams(S, ui.room);
  if (res.n) deviceSync.mark();
  toast(res.n ? `Cleared ${res.n} ${res.n === 1 ? 'jam' : 'jams'}; threw away ${res.goods} ${res.goods === 1 ? 'good' : 'goods'}` : 'No jams here');
  hud();
});
$('loads').addEventListener('click', overlayPicker);
$('steamv').addEventListener('click', () => { ui.overlay = ui.overlay === 'steam' ? null : 'steam'; buzz(); hud(); }); // Steam: on and off, a button of its own
new ResizeObserver(() => resize()).observe(stageEl);
// The screens sit between the top bar and the tab bar, whatever height the device makes them.
const sizeBars = () => {
  document.documentElement.style.setProperty('--hud-h', ($('hud').offsetHeight + $('earnings').offsetHeight) + 'px');
  document.documentElement.style.setProperty('--tabs-h', $('tabs').offsetHeight + 'px');
};
const bars = new ResizeObserver(sizeBars);
bars.observe($('hud')); bars.observe($('earnings')); bars.observe($('tabs'));
$('pclose').addEventListener('click', () => openPanel('floor'));

async function start(hot) {
  resize(); staticWords();
  const local = (!DEV && hot && hot.v && F.revive(hot)) || readLocal();
  let settled = false;
  const pending = connectCloud().catch(() => null).finally(() => { settled = true; });
  const remote = await Promise.race([pending, new Promise(res => setTimeout(() => res(null), 2500))]);
  const booted = local ? local.lastSeen : 0; // read before catching up moves it to now
  adopt(remote && (!local || remote.lastSeen > local.lastSeen) ? remote : local || fresh(), true);
  void deviceSync.start();
  persist(false); backup(); // a backup of the factory as it opened, before anything changes

  requestAnimationFrame(t => { last = t; requestAnimationFrame(frame); });
  // A slow account read still wins if it is newer than the copy this session started from.
  if (!settled) pending.then(late => { if (late && late.lastSeen > booted + 5000) adopt(late, true); });
  if (!DEV && window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => S);
}
window.FoundryDebug = {
  get state() { return S; }, ui, camera, project: () => F.project(S),
  // Screen position of the middle of tile (x, y) in the room on show.
  point(x, y) { const b = stageEl.getBoundingClientRect(), c = camera(); return { x: b.left + c.ox + (x + .5) * T * c.k, y: b.top + c.oy + (y + .5) * T * c.k }; },
};
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(start);
else start((window.claude && window.claude.hot && window.claude.hot.data) || {});
})();
