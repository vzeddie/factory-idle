/* Included inside ui.js when the Pages build has a sync endpoint. */
const deviceSync = (() => {
  const api = /*@@SAVE_SYNC_URL@@*/ null;
  const storageKey = LOCAL + '-device-sync';
  const pairMatch = /^#pair=([a-f0-9]{32})\.([a-f0-9]{32})$/;
  const interval = 300000, tickMs = 5000; // automatic uploads at most every 5 minutes; Cloud Save Now is the manual one
  let link = null, pendingPair = null, conflict = null, error = '';
  let busy = null, edit = 0, attempted = 0, synced = 0, sent = 0, ticked = 0, checking = false;

  if (api && !DEV) {
    try {
      const record = JSON.parse(localStorage.getItem(storageKey));
      if (record && /^[a-f0-9]{32}$/.test(record.slot) && /^[a-f0-9]{64}$/.test(record.token) &&
        Number.isSafeInteger(record.revision) && record.revision > 0) link = record;
    } catch { /* the game can still save on this device */ }
    readPairLink();
    window.addEventListener('hashchange', () => {
      if (readPairLink() && S && enabled()) showPair();
    });
  }

  const enabled = () => !!api && !DEV && !cloud.ready;
  const pairing = () => enabled() && !!pendingPair && !link;
  const render = () => { if (ui.panel === 'menu') renderPanel(); };

  function readPairLink() {
    const match = location.hash.match(pairMatch);
    if (!match) return false;
    history.replaceState(history.state, '', location.pathname + location.search);
    pendingPair = match;
    return true;
  }

  function showPair() {
    if (!link) {
      $('modal').hidden = true;
      openPanel('menu');
      $('save-sync-heading')?.scrollIntoView({ block: 'start' });
    } else {
      pendingPair = null;
      toast('This device is already linked. Disconnect it first to join a different save.');
    }
  }

  function remember(record) {
    if (record) localStorage.setItem(storageKey, JSON.stringify(record));
    else localStorage.removeItem(storageKey);
    link = record;
  }

  function mark() {
    if (!enabled()) return;
    edit++;
    if (link && !link.dirty) {
      link.dirty = true;
      try { remember(link); } catch { /* retain the pending edit for this session */ }
    }
  }

  async function request(path, method, body, token, leaving = false) {
    const data = body === undefined ? undefined : JSON.stringify(body);
    const response = await fetch(api + path, {
      method,
      headers: {
        ...(data !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: 'Bearer ' + token }),
      },
      body: data,
      credentials: 'omit',
      redirect: 'error',
      keepalive: leaving && new Blob([data || '']).size < 60000,
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok && !(method === 'PUT' && response.status === 409)) {
      if (response.status === 429) {
        const data = await response.json().catch(() => null);
        if (data?.code === 'signup_cap') {
          throw Object.assign(new Error('New cloud save signups are full for now. Your save is still on this device.'), { status: 429 });
        }
      }
      const message = {
        400: 'The save could not be accepted. A save must be under 512 KiB.',
        401: 'This device’s link has expired or been removed.',
        404: path.endsWith('/join') ? 'That pairing link has expired or has already been used.' : 'This sync action is unavailable right now.',
        413: 'The save is too large for sync.',
        429: 'Sync limit reached. Try again in a minute.',
      }[response.status];
      throw Object.assign(new Error(message || 'The sync service is temporarily unavailable.'), { status: response.status });
    }
    return { ...(await response.json()), status: response.status };
  }

  const slotPath = (slot, action) => '/slots/' + slot + '/' + action;

  async function task(work, quiet = false) {
    if (busy) return;
    busy = Promise.resolve().then(work);
    if (!quiet) render();
    try {
      await busy;
      error = '';
    } catch (e) {
      if (e.status === 401 && link) forgetLink();
      error = e.status ? e.message : 'Sync could not finish. Your progress is saved on this device.';
      if (!quiet) toast(error);
    } finally {
      busy = null;
      render();
    }
  }

  function apply(data, record, preserve) {
    const next = parse(data.save);
    if (!next || !Number.isSafeInteger(data.revision)) throw new Error('Invalid save');
    if (preserve) backup();
    touched = 0;
    adopt(next, true);
    localStorage.setItem(LOCAL, snap());
    remember({ ...record, revision: data.revision, dirty: false });
    conflict = null;
    synced = Date.now();
  }

  function receive(data) {
    if (!link || data.revision <= link.revision) return;
    if (link.dirty) {
      if (!conflict) toast('Two devices changed this save. Open Menu to choose which version to keep.');
      conflict = data;
    } else apply(data, link, true);
  }

  async function pull() {
    if (!enabled() || !link || checking) return;
    checking = true;
    try {
      if (busy) await busy.catch(() => {});
      await task(async () => {
        if (!link) return;
        const data = await request(slotPath(link.slot, 'save'), 'GET', undefined, link.token);
        receive(data);
        synced = Date.now();
      }, true);
    } finally {
      checking = false;
    }
  }

  async function upload(text, revision, leaving, version = edit) {
    const data = await request(slotPath(link.slot, 'save'), 'PUT', { save: text, revision }, link.token, leaving);
    if (data.status === 409) {
      receive(data);
      return;
    }
    remember({ ...link, revision: data.revision, dirty: edit !== version });
    conflict = null;
    synced = Date.now();
    sent = synced;
  }

  function push(text, leaving) {
    const now = Date.now();
    if (!enabled() || !link || conflict || busy || checking || (document.hidden && !leaving) ||
      (!link.dirty && now - touched > 180000) || (!leaving && now - attempted < interval) ||
      (leaving && !link.dirty && now - sent < 5000)) return;
    attempted = now;
    const version = edit;
    void task(() => upload(text, link.revision, leaving, version), true);
  }

  async function saveNow() {
    const before = sent;
    await task(() => upload(snap(), link.revision, false));
    if (sent === before) return; // failed, or the other device's newer save won instead
    attempted = ticked = sent;
    render();
    setTimeout(render, tickMs);
  }

  function enable() {
    void task(async () => {
      // Confirm that this browser can retain its pairing before creating a remote save.
      localStorage.setItem(storageKey, 'null');
      const version = edit;
      const data = await request('/slots', 'POST', { save: snap() });
      remember({ slot: data.slot, token: data.token, revision: data.revision, dirty: edit !== version });
      synced = sent = attempted = Date.now();
    });
  }

  function pair() {
    if (!pendingPair || link) return;
    void task(async () => {
      localStorage.setItem(storageKey, 'null');
      const [, slot, code] = pendingPair;
      const data = await request(slotPath(slot, 'join'), 'POST', { code });
      apply(data, { slot, token: data.token }, true);
      pendingPair = null;
    });
  }

  function invite() {
    void task(async () => {
      if (link.dirty && !conflict) await upload(snap(), link.revision, false);
      if (conflict) return;
      const { code } = await request(slotPath(link.slot, 'invite'), 'POST', undefined, link.token);
      const url = new URL(location.href);
      url.search = '';
      url.hash = 'pair=' + link.slot + '.' + code;
      showInvite(url.href);
    });
  }

  function forgetLink() {
    try { remember(null); } catch { link = null; }
    conflict = null;
    synced = sent = attempted = 0;
  }

  function disconnect() {
    void task(async () => {
      try { await request(slotPath(link.slot, 'unlink'), 'POST', undefined, link.token); }
      catch (e) { if (e.status !== 401) throw e; }
      forgetLink();
    });
  }

  function disconnectOthers() {
    const record = link;
    const modal = $('modal'), close = () => { modal.hidden = true; renderCoach(); };
    modal.replaceChildren(el('div', { class: 'card', role: 'dialog', 'aria-label': 'Disconnect all other devices' },
      el('h2', {}, 'Disconnect all other devices?'),
      el('p', {}, 'This device stays linked. Other devices keep their local saves and need to pair again. Any unused pairing invitation will expire.'),
      el('div', { class: 'row wrap' }, btn('Cancel', close), btn('Disconnect other devices', async () => {
        close();
        if (busy) await busy.catch(() => {});
        if (!link || link.token !== record.token) return;
        void task(async () => {
          await request(slotPath(record.slot, 'revoke-others'), 'POST', undefined, record.token);
          toast('All other devices disconnected.');
        });
      }, { class: 'danger' }))));
    modal.hidden = false;
  }

  function showInvite(url) {
    const qr = window.qrcode(0, 'M');
    qr.addData(url, 'Byte');
    qr.make();
    const n = qr.getModuleCount(), moduleSize = 4, quiet = 4;
    const size = (n + 2 * quiet) * moduleSize;
    const canvas = el('canvas', { width: size, height: size, role: 'img', 'aria-label': 'Device pairing QR code' });
    canvas.style.cssText = 'display:block;max-width:100%;height:auto;align-self:center;image-rendering:pixelated';
    const g = canvas.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, size, size);
    g.fillStyle = '#000';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if (qr.isDark(y, x)) g.fillRect((x + quiet) * moduleSize, (y + quiet) * moduleSize, moduleSize, moduleSize);
    }

    const modal = $('modal');
    modal.replaceChildren(el('div', { class: 'card', role: 'dialog', 'aria-label': 'Link another device' },
      el('h2', {}, 'Link another device'),
      el('p', {}, 'Scan with your other device’s camera. This invitation works once and expires in five minutes.'),
      canvas,
      el('input', { type: 'text', readonly: true, value: url, 'aria-label': 'Pairing link', onfocus: e => e.target.select() }),
      btn('Close', () => { modal.hidden = true; modal.replaceChildren(); renderCoach(); })));
    modal.hidden = false;
  }

  function menu() {
    if (!enabled()) return [];
    const button = (text, fn) => btn(text, fn, { disabled: !!busy });
    const out = [el('h3', { id: 'save-sync-heading' }, 'Sync save'),
      el('p', { class: 'dim' }, 'Cloud save sync is optional. This sends your save file to an external service and requires an internet connection. The rest of the game runs locally. The service operator can read hosted saves.')];
    if (error) out.push(el('p', { class: 'dim', role: 'status' }, error));
    if (!link && pendingPair) out.push(
      el('p', {}, 'Link this device and replace its current factory with the synced save? The current factory will be kept in Backups.'),
      el('div', { class: 'row wrap' }, button('Link this device', pair), button('Cancel', () => {
        pendingPair = null;
        openPanel('floor');
        if (!S.chosen) skinPicker();
        else if (S.owed > 0) awayCard();
        else if (F.held(S)) toCharters();
      })));
    else if (!link) out.push(button('Enable sync', enable));
    else {
      const status = busy ? 'Syncing…' : conflict ? 'Sync paused' : synced ? 'Last synced ' + ago(synced).toLowerCase() : 'This device is linked.';
      out.push(el('p', { class: 'dim', id: 'save-sync-status', role: 'status' }, status));
      if (conflict) {
        const choose = remote => {
          if (!armed(remote ? 'sync-remote' : 'sync-local')) {
            return toast('Tap the same choice again to confirm.');
          }
          if (remote) void task(() => apply(conflict, link, true));
          else void task(() => upload(snap(), conflict.revision, false));
        };
        out.push(el('p', {}, 'Two devices made changes. Select the version to keep, then tap it again to confirm.'),
          el('div', { class: 'row wrap' }, button('Keep this device’s save', () => choose(false)), button('Use synced save', () => choose(true))));
      }
      const shown = Date.now() - ticked;
      out.push(el('div', { class: 'row wrap' }, button('Cloud Save Now', saveNow),
        shown < tickMs && el('span', { class: 'save-tick', role: 'img', 'aria-label': 'Saved', style: `animation-delay:-${shown}ms` }, '✓')));
      out.push(el('div', { class: 'row wrap' },
        button('Link another device', invite), button('Disconnect this device', disconnect),
        button('Disconnect all other devices except this one', disconnectOthers)));
    }
    return out;
  }

  async function start() {
    if (!enabled()) return;
    await pull();
    if (pendingPair) showPair();
  }

  return { mark, menu, pairing, pull, push, start };
})();
