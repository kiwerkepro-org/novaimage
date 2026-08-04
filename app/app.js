/*
 * app.js
 * UI Logik: Theme, Upload Warteschlange, Live Vorschau, Verarbeitung, Downloads.
 * Nutzt die reine Logik aus core.js (window.KICore).
 */
(function () {
  "use strict";

  const K = window.KICore;
  const $ = (id) => document.getElementById(id);

  // ---------- Theme ----------
  const THEME_KEY = 'novaimage-theme';
  const root = document.documentElement;
  const themeToggle = $('themeToggle');
  const themeLabel = $('themeLabel');

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    themeLabel.textContent = theme === 'dark' ? 'Dunkel' : 'Hell';
    try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* ignore */ }
  }
  (function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) { /* ignore */ }
    applyTheme(saved === 'light' ? 'light' : 'dark'); // Dark ist Standard
  })();
  themeToggle.addEventListener('click', () => {
    const current = root.getAttribute('data-theme');
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });

  // ---------- Zustand ----------
  let items = []; // { id, file, name, size, origImg, thumbUrl, processedBlob, processedUrl, outName }
  let logoImage = null;
  let previewItemId = null;

  // ---------- UI Referenzen ----------
  const dropzone = $('dropzone');
  const fileInput = $('fileInput');
  const processBtn = $('processBtn');
  const downloadZipBtn = $('downloadZipBtn');
  const clearBtn = $('clearBtn');
  const resultsEl = $('results');
  const emptyHint = $('emptyHint');
  const queueEl = $('queue');
  const queueEmpty = $('queueEmpty');
  const queueCount = $('queueCount');
  const previewSelect = $('previewSelect');
  const previewCanvas = $('previewCanvas');
  const previewEmpty = $('previewEmpty');
  const transparentBgEl = $('transparentBg');
  const bgColorEl = $('bgColor');

  const sizeRange = $('sizePercent'), sizeTag = $('sizeTag');
  const marginRange = $('marginPercent'), marginTag = $('marginTag');
  const opacityRange = $('opacity'), opacityTag = $('opacityTag');
  sizeRange.oninput = () => { sizeTag.textContent = sizeRange.value + '%'; updatePreview(); };
  marginRange.oninput = () => { marginTag.textContent = marginRange.value + '%'; updatePreview(); };
  opacityRange.oninput = () => { opacityTag.textContent = opacityRange.value + '%'; updatePreview(); };

  document.querySelectorAll('input[name="labelMode"]').forEach(r => {
    r.addEventListener('change', () => {
      const mode = document.querySelector('input[name="labelMode"]:checked').value;
      $('textOptions').style.display = mode === 'text' ? 'block' : 'none';
      $('logoOptions').style.display = mode === 'logo' ? 'block' : 'none';
      updatePreview();
    });
  });

  $('logoInput').addEventListener('change', (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const img = new Image();
    img.onload = () => { logoImage = img; updatePreview(); };
    img.src = URL.createObjectURL(f);
  });

  $('writeMetadata').addEventListener('change', () => {
    $('metaOptions').style.display = $('writeMetadata').checked ? 'block' : 'none';
  });

  transparentBgEl.addEventListener('change', () => {
    bgColorEl.disabled = transparentBgEl.checked;
    updatePreview();
  });

  ['labelText', 'bgColor', 'textColor'].forEach(id => {
    $(id).addEventListener('input', updatePreview);
  });
  $('position').addEventListener('change', updatePreview);

  // ---------- Datei Auswahl ----------
  dropzone.addEventListener('click', () => fileInput.click());
  dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('drag'); });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('drag'));
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('drag');
    handleFiles(e.dataTransfer.files);
  });
  // Tastaturbedienung: Enter/Leertaste öffnen die Dateiauswahl, wie ein Klick.
  dropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      fileInput.click();
    }
  });
  fileInput.addEventListener('change', (e) => {
    handleFiles(e.target.files);
    fileInput.value = '';
  });

  function formatSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function handleFiles(fileList) {
    const files = Array.from(fileList).filter(f => f.type.startsWith('image/'));
    files.forEach(file => {
      const id = 'img_' + Math.random().toString(36).slice(2);
      const thumbUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        items.push({
          id, file, name: file.name, size: file.size,
          origImg: img, thumbUrl,
          processedBlob: null, processedUrl: null, outName: null
        });
        if (previewItemId === null) previewItemId = id;
        renderQueue();
        updateButtons();
        updatePreviewSelectOptions();
        updatePreview();
      };
      img.src = thumbUrl;
    });
  }

  function removeItem(id) {
    items = items.filter(it => it.id !== id);
    if (previewItemId === id) {
      previewItemId = items.length ? items[0].id : null;
    }
    renderQueue();
    updateButtons();
    updatePreviewSelectOptions();
    updatePreview();
  }

  function renderQueue() {
    queueEl.innerHTML = '';
    if (items.length === 0) {
      queueEl.appendChild(queueEmpty);
      queueEmpty.style.display = 'block';
      queueCount.textContent = '';
      return;
    }
    queueCount.textContent = '(' + items.length + ')';
    items.forEach(it => {
      const row = document.createElement('div');
      row.className = 'queue-item';
      row.innerHTML =
        '<img src="' + it.thumbUrl + '" alt="">' +
        '<div class="qi-name">' + it.name + '<div class="qi-size">' + formatSize(it.size) + '</div></div>' +
        '<button class="qi-remove" type="button" aria-label="Entfernen" data-id="' + it.id + '">' +
        '<svg viewBox="0 0 24 24"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2L4 6"/></svg>' +
        '</button>';
      row.querySelector('.qi-remove').addEventListener('click', () => removeItem(it.id));
      queueEl.appendChild(row);
    });
  }

  function updatePreviewSelectOptions() {
    previewSelect.innerHTML = '';
    if (items.length <= 1) {
      previewSelect.style.display = 'none';
      return;
    }
    previewSelect.style.display = 'block';
    items.forEach(it => {
      const opt = document.createElement('option');
      opt.value = it.id;
      opt.textContent = it.name;
      if (it.id === previewItemId) opt.selected = true;
      previewSelect.appendChild(opt);
    });
  }
  previewSelect.addEventListener('change', () => {
    previewItemId = previewSelect.value;
    updatePreview();
  });

  function updateButtons() {
    processBtn.disabled = items.length === 0;
    clearBtn.disabled = items.length === 0;
    downloadZipBtn.disabled = !items.some(it => it.processedBlob);
  }

  clearBtn.addEventListener('click', () => {
    items = [];
    previewItemId = null;
    renderQueue();
    resultsEl.innerHTML = '';
    resultsEl.appendChild(emptyHint);
    emptyHint.style.display = 'block';
    updateButtons();
    updatePreviewSelectOptions();
    updatePreview();
  });

  // ---------- Badge Position und Zeichnen ----------
  function getPosition(pos, canvasW, canvasH, boxW, boxH, margin) {
    let x, y;
    if (pos === 'br') { x = canvasW - boxW - margin; y = canvasH - boxH - margin; }
    else if (pos === 'bl') { x = margin; y = canvasH - boxH - margin; }
    else if (pos === 'tr') { x = canvasW - boxW - margin; y = margin; }
    else { x = margin; y = margin; }
    return { x, y };
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function currentOpts() {
    const mode = document.querySelector('input[name="labelMode"]:checked').value;
    return {
      mode,
      text: $('labelText').value || 'KI-generiert',
      bgColor: $('bgColor').value,
      textColor: $('textColor').value,
      transparentBg: transparentBgEl.checked,
      logoImage,
      position: $('position').value,
      sizePercent: parseFloat(sizeRange.value),
      marginPercent: parseFloat(marginRange.value),
      opacity: parseFloat(opacityRange.value) / 100
    };
  }

  function drawBadge(ctx, canvasW, canvasH, opts) {
    const margin = canvasW * (opts.marginPercent / 100);
    ctx.save();
    ctx.globalAlpha = opts.opacity;
    if (opts.mode === 'logo' && opts.logoImage) {
      const logoW = canvasW * (opts.sizePercent / 100);
      const logoH = opts.logoImage.height * (logoW / opts.logoImage.width);
      const { x, y } = getPosition(opts.position, canvasW, canvasH, logoW, logoH, margin);
      ctx.drawImage(opts.logoImage, x, y, logoW, logoH);
    } else {
      const fontSize = Math.max(14, canvasW * (opts.sizePercent / 100) * 0.32);
      ctx.font = 'bold ' + fontSize + 'px Inter, sans-serif';
      const metrics = ctx.measureText(opts.text);
      const padX = fontSize * 0.55;
      const padY = fontSize * 0.4;
      const boxW = metrics.width + padX * 2;
      const boxH = fontSize + padY * 2;
      const { x, y } = getPosition(opts.position, canvasW, canvasH, boxW, boxH, margin);

      if (!opts.transparentBg) {
        roundRectPath(ctx, x, y, boxW, boxH, boxH * 0.22);
        ctx.fillStyle = opts.bgColor;
        ctx.fill();
      } else {
        ctx.shadowColor = 'rgba(0,0,0,0.65)';
        ctx.shadowBlur = fontSize * 0.3;
        ctx.shadowOffsetY = 1;
      }
      ctx.globalAlpha = opts.opacity;
      ctx.fillStyle = opts.textColor;
      ctx.textBaseline = 'middle';
      ctx.font = 'bold ' + fontSize + 'px Inter, sans-serif';
      ctx.fillText(opts.text, x + padX, y + boxH / 2 + fontSize * 0.03);
    }
    ctx.restore();
  }

  // ---------- Live Vorschau ----------
  const MAX_PREVIEW_WIDTH = 760;
  const POSITION_LABELS = { br: 'unten rechts', bl: 'unten links', tr: 'oben rechts', tl: 'oben links' };
  function updatePreview() {
    const item = items.find(it => it.id === previewItemId) || items[0];
    if (!item) {
      previewCanvas.style.display = 'none';
      previewEmpty.style.display = 'block';
      return;
    }
    previewEmpty.style.display = 'none';
    previewCanvas.style.display = 'block';

    const scale = Math.min(1, MAX_PREVIEW_WIDTH / item.origImg.naturalWidth);
    const w = Math.round(item.origImg.naturalWidth * scale);
    const h = Math.round(item.origImg.naturalHeight * scale);
    previewCanvas.width = w;
    previewCanvas.height = h;
    const ctx = previewCanvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(item.origImg, 0, 0, w, h);
    const opts = currentOpts();
    drawBadge(ctx, w, h, opts);

    const posText = POSITION_LABELS[opts.position] || opts.position;
    const modeText = opts.mode === 'logo' ? 'eigenes Logo' : 'Text "' + opts.text + '"';
    previewCanvas.setAttribute('aria-label',
      'Live Vorschau: ' + item.name + ' mit Label (' + modeText + ') ' + posText + ' platziert.');
  }

  // ---------- Verarbeitung ----------
  processBtn.addEventListener('click', async () => {
    processBtn.disabled = true;
    processBtn.textContent = 'Verarbeite...';

    const opts = currentOpts();
    const writeMeta = $('writeMetadata').checked;
    const sourceType = $('sourceType').value;
    const metaText = $('metaText').value;

    resultsEl.innerHTML = '';

    for (const item of items) {
      const canvas = document.createElement('canvas');
      canvas.width = item.origImg.naturalWidth;
      canvas.height = item.origImg.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(item.origImg, 0, 0);
      drawBadge(ctx, canvas.width, canvas.height, opts);

      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      let finalBlob = blob;

      if (writeMeta) {
        const buf = await blob.arrayBuffer();
        const descChunk = K.buildITXtChunk('Description', metaText);
        const xmpChunk = K.buildXmpChunk(sourceType, metaText);
        const withMeta = K.insertPngTextChunks(buf, [descChunk, xmpChunk]);
        finalBlob = new Blob([withMeta], { type: 'image/png' });
      }

      item.processedBlob = finalBlob;
      item.processedUrl = URL.createObjectURL(finalBlob);
      const baseName = item.name.replace(/\.[^.]+$/, '');
      item.outName = baseName + '_ki-gekennzeichnet.png';

      renderResultCard(item, writeMeta);
    }

    processBtn.disabled = false;
    processBtn.textContent = 'Alle Bilder verarbeiten';
    updateButtons();
  });

  // ---------- Speichern: Browser (blob Download) oder Tauri App (nativer Dialog) ----------
  // In der installierten Tauri App löst ein <a download> auf einer blob URL keinen
  // Download aus, die WebView blockiert das. Darum dort über einen echten
  // "Speichern unter" Dialog (Rust Command save_bytes_as) gehen, im normalen
  // Browser bleibt der herkömmliche Weg bestehen.
  function isTauri() {
    return typeof window.__TAURI__ !== 'undefined' && window.__TAURI__.core;
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result;
        resolve(result.substring(result.indexOf(',') + 1));
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  async function saveBlob(blob, suggestedName, statusEl) {
    if (isTauri()) {
      try {
        const base64Data = await blobToBase64(blob);
        await window.__TAURI__.core.invoke('save_bytes_as', { suggestedName, base64Data });
        if (statusEl) { statusEl.textContent = 'gespeichert'; }
      } catch (err) {
        // "abgebrochen" kommt, wenn der Nutzer den Dialog geschlossen hat, kein echter Fehler
        if (err !== 'abgebrochen' && statusEl) {
          statusEl.textContent = 'Fehler beim Speichern';
        }
      }
    } else {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = suggestedName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
  }

  function renderResultCard(item, withMeta) {
    if (emptyHint.parentNode) emptyHint.style.display = 'none';
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML =
      '<img src="' + item.processedUrl + '" alt="Verarbeitetes Bild: ' + item.outName + '">' +
      '<div class="meta">' +
        '<div class="fname">' + item.outName + '</div>' +
        '<div class="status-ok" data-status>verarbeitet' + (withMeta ? ' + metadaten' : '') + '</div>' +
        '<button class="dl" type="button">' +
          '<svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>' +
          'Herunterladen' +
        '</button>' +
      '</div>';
    const statusEl = card.querySelector('[data-status]');
    card.querySelector('.dl').addEventListener('click', () => {
      saveBlob(item.processedBlob, item.outName, statusEl);
    });
    resultsEl.appendChild(card);
  }

  downloadZipBtn.addEventListener('click', async () => {
    const processed = items.filter(it => it.processedBlob);
    if (processed.length === 0) return;
    const files = [];
    for (const it of processed) {
      const buf = await it.processedBlob.arrayBuffer();
      files.push({ name: it.outName, data: new Uint8Array(buf) });
    }
    const zipBytes = K.buildZip(files);
    const zipBlob = new Blob([zipBytes], { type: 'application/zip' });
    const dateStr = new Date().toISOString().slice(0, 10);
    await saveBlob(zipBlob, 'novaimage-kennzeichnung_' + dateStr + '.zip', null);
  });

  // ---------- Auto Update (nur in der installierten Tauri App, im Standalone Browser passiert nichts) ----------
  const updateBanner = $('updateBanner');
  const updateBannerText = $('updateBannerText');
  const updateInstallBtn = $('updateInstallBtn');
  const updateDismissBtn = $('updateDismissBtn');
  let pendingUpdate = null;

  updateDismissBtn.addEventListener('click', () => {
    updateBanner.style.display = 'none';
  });

  updateInstallBtn.addEventListener('click', async () => {
    if (!pendingUpdate) return;
    updateInstallBtn.disabled = true;
    updateInstallBtn.textContent = 'Wird installiert...';
    try {
      await pendingUpdate.downloadAndInstall();
      await window.__TAURI__.process.relaunch();
    } catch (err) {
      updateInstallBtn.disabled = false;
      updateInstallBtn.textContent = 'Jetzt installieren';
      updateBannerText.innerHTML = '<strong>Update fehlgeschlagen.</strong> Bitte später erneut versuchen oder den Installer manuell von GitHub laden.';
    }
  });

  // Rueckgabewert: 'found' | 'none' | 'error', damit der manuelle Button dem
  // Nutzer eine Rueckmeldung geben kann, auch wenn kein Update verfuegbar ist.
  async function checkForUpdate() {
    if (!isTauri() || !window.__TAURI__.updater) return 'none';
    try {
      const update = await window.__TAURI__.updater.check();
      if (update) {
        pendingUpdate = update;
        updateBannerText.innerHTML =
          '<strong>Update verfügbar: Version ' + update.version + '.</strong> Jetzt installieren, NovaImage startet danach neu.';
        updateBanner.style.display = 'flex';
        return 'found';
      }
      return 'none';
    } catch (err) {
      // Kein Internet oder GitHub gerade nicht erreichbar, still ignorieren, kein Fehler für den Nutzer nötig.
      return 'error';
    }
  }

  // Manueller "Nach Updates suchen" Button, nur sichtbar in der installierten
  // Tauri App. Der automatische Check beim Start reicht nicht aus, weil man
  // dafuer sonst die App schliessen und neu oeffnen muesste.
  const checkUpdateBtn = $('checkUpdateBtn');
  if (isTauri()) {
    checkUpdateBtn.style.display = 'inline-flex';
  }
  checkUpdateBtn.addEventListener('click', async () => {
    checkUpdateBtn.disabled = true;
    checkUpdateBtn.textContent = 'Prüfe...';
    const result = await checkForUpdate();
    if (result === 'found') {
      checkUpdateBtn.disabled = false;
      checkUpdateBtn.textContent = 'Nach Updates suchen';
    } else if (result === 'error') {
      checkUpdateBtn.textContent = 'Prüfung fehlgeschlagen';
      setTimeout(() => {
        checkUpdateBtn.disabled = false;
        checkUpdateBtn.textContent = 'Nach Updates suchen';
      }, 3000);
    } else {
      checkUpdateBtn.textContent = 'Bereits aktuell';
      setTimeout(() => {
        checkUpdateBtn.disabled = false;
        checkUpdateBtn.textContent = 'Nach Updates suchen';
      }, 3000);
    }
  });

  checkForUpdate();

})();
