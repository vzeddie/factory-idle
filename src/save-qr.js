/* The QR format holds a gzipped save in a URL fragment, which browsers keep on the device. */
function qrCanvas(text, label, className) {
  const qr = window.qrcode(0, 'M');
  qr.addData(text, 'Byte');
  qr.make();
  const margin = 4, n = qr.getModuleCount(), size = (n + 2 * margin) * 4;
  const canvas = el('canvas', { width: size, height: size, class: className, role: 'img', 'aria-label': label });
  const g = canvas.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); g.fillStyle = '#000';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (qr.isDark(y, x)) g.fillRect((x + margin) * 4, (y + margin) * 4, 4, 4);
  }
  return canvas;
}

const saveQr = (() => {
  const budget = 2331; // Version 40, medium error correction, byte mode
  const maxSaveBytes = 8 * 1024 * 1024;
  const hosted = /^https?:$/.test(location.protocol);
  const available = () => hosted || !DEV;
  const title = 'Show QR save';
  const fileHelp = 'Download the save and move the file with Google Drive, iCloud Drive, or another shared folder. Open Import save on your other device.';

  function dialog(heading, content, primary, dismiss = 'Close') {
    const box = $('save-qr');
    const card = el('div', { class: 'card' }, el('h2', { id: 'save-qr-title' }, heading), content,
      el('div', { class: 'row wrap' }, primary, btn(dismiss, () => box.close())));
    box.replaceChildren(card);
    if (!box.open) box.showModal();
    return () => box.open && box.firstChild === card;
  }

  const download = () => btn('Download save', downloadSave, { class: 'primary' });

  async function show() {
    const isCurrent = dialog(title, el('p', { role: 'status' }, 'Preparing the QR code…'));
    const url = new URL(hosted ? location.href : 'https://vzeddie.github.io/factory-idle/');
    url.hash = 'save=g1.';
    const prefix = url.href;
    try {
      const source = new Blob([snap()]);
      const bytes = source.size <= maxSaveBytes
        ? new Uint8Array(await new Response(source.stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer())
        : null;
      if (!isCurrent()) return;
      const length = bytes ? prefix.length + Math.ceil(bytes.length * 4 / 3) : Infinity;
      if (length > budget) {
        dialog(title, [el('p', { class: 'bad' }, 'This save is too large for one QR code.'), el('p', {}, fileHelp)], download());
        return;
      }
      const payload = btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
      const percent = Math.floor(100 * length / budget), near = length * 100 >= budget * 90;
      const code = qrCanvas(prefix + payload, 'QR code containing your save', 'qr-code');
      const pixelsPerCssPixel = (window.devicePixelRatio || 1) * (parseFloat(getComputedStyle($('save-qr')).zoom) || 1);
      // Round the display width by whole modules so each module uses the same number of screen pixels.
      code.style.setProperty('--qr-module-step', (code.width / 4 / pixelsPerCssPixel) + 'px');
      dialog(title, [
        el('p', {}, 'Scan with your other device’s camera to transfer this save.'),
        el('p', { class: near ? 'bad' : 'dim', role: 'status' }, near
          ? `${percent}% of QR capacity. This save is close to the limit. As it grows, you may need to transfer a save file with Google Drive or another shared folder.`
          : `${percent}% of QR capacity.`),
        code,
      ], near && download());
    } catch {
      if (isCurrent()) dialog(title, [el('p', {}, 'This browser couldn’t create the QR code.'), el('p', {}, fileHelp)], download());
    }
  }

  async function unpack(payload) {
    const compressed = Uint8Array.from(atob(payload.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
    const reader = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
    const decoder = new TextDecoder('utf-8', { fatal: true });
    let text = '', size = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) return parse(text + decoder.decode());
        size += value.byteLength;
        if (size > maxSaveBytes) return null;
        text += decoder.decode(value, { stream: true });
      }
    } finally {
      await reader.cancel().catch(() => {});
    }
  }

  async function openLink() {
    if (!S || !location.hash.startsWith('#save=')) return;
    const hash = location.hash;
    history.replaceState(history.state, '', location.pathname + location.search);
    const isCurrent = dialog('Import QR save', el('p', { role: 'status' }, 'Reading the QR save…'));
    let next;
    try {
      const match = hash.length <= budget && hash.match(/^#save=g1\.([A-Za-z0-9_-]+)$/);
      if (match) next = await unpack(match[1]);
    } catch { /* a malformed or unsupported link never replaces the current save */ }
    if (!isCurrent()) return;
    if (!next) {
      dialog('Import QR save', el('p', {}, 'This QR save couldn’t be read. Scan a new code or use Import save with a file.'));
      return;
    }
    dialog('Import QR save', el('p', {}, 'Replace this device’s factory with the QR save? Your current factory will be kept in Backups.'),
      btn('Import QR save', () => {
        backup();
        $('save-qr').close();
        $('modal').hidden = true;
        adopt(next, false); persist(true); openPanel('floor');
        toast('QR save imported.');
      }, { class: 'primary' }), 'Cancel');
  }

  window.addEventListener('hashchange', openLink);
  return { available, show, openLink };
})();
