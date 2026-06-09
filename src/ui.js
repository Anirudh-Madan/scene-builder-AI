// ── ui.js ─────────────────────────────────────────────────────────────────────
// Handles all DOM rendering: object list, properties panel, status bar, chips.

import { CATALOG } from './catalog.js';

// ── Object list ───────────────────────────────────────────────────────────────

export function renderObjectList(objects, selectedId, onSelect) {
  const el = document.getElementById('obj-list');
  const cnt = document.getElementById('obj-count');

  cnt.textContent = objects.length ? `(${objects.length})` : '';

  if (!objects.length) {
    el.innerHTML = '<p class="empty-state">No objects in scene</p>';
    return;
  }

  el.innerHTML = objects.map(obj => {
    const def = CATALOG[obj.type] || CATALOG.default;
    return `
      <div class="obj-item ${obj.id === selectedId ? 'selected' : ''}"
           data-id="${obj.id}" role="button" tabindex="0"
           aria-label="Select ${obj.name}">
        <span class="obj-icon">${def.icon}</span>
        <span class="obj-name">${obj.name}</span>
        <span class="obj-tag">${obj.type}</span>
      </div>`;
  }).join('');

  el.querySelectorAll('.obj-item').forEach(item => {
    item.addEventListener('click',  () => onSelect(item.dataset.id));
    item.addEventListener('keydown', e => { if (e.key === 'Enter') onSelect(item.dataset.id); });
  });
}

// ── Properties panel ──────────────────────────────────────────────────────────

export function renderProps(entry, transform, callbacks) {
  const el = document.getElementById('props-content');

  if (!entry || !transform) {
    el.innerHTML = '<p class="empty-state">Click an object to edit it</p>';
    return;
  }

  const { id, name } = entry;
  const { px, py, pz, rx, ry, rz, sx, sy, sz } = transform;
  const fmt = v => parseFloat(v).toFixed(2);

  el.innerHTML = `
    <p class="props-name">${name}</p>

    <label class="props-label">Position — X / Y / Z</label>
    <div class="props-row">
      <input class="props-input" type="number" step="0.1" value="${fmt(px)}" data-key="pos-x" aria-label="Position X">
      <input class="props-input" type="number" step="0.1" value="${fmt(py)}" data-key="pos-y" aria-label="Position Y">
      <input class="props-input" type="number" step="0.1" value="${fmt(pz)}" data-key="pos-z" aria-label="Position Z">
    </div>

    <label class="props-label">Rotation — X / Y / Z °</label>
    <div class="props-row">
      <input class="props-input" type="number" step="5" value="${fmt(rx)}" data-key="rot-x" aria-label="Rotation X">
      <input class="props-input" type="number" step="5" value="${fmt(ry)}" data-key="rot-y" aria-label="Rotation Y">
      <input class="props-input" type="number" step="5" value="${fmt(rz)}" data-key="rot-z" aria-label="Rotation Z">
    </div>

    <label class="props-label">Scale — X / Y / Z</label>
    <div class="props-row">
      <input class="props-input" type="number" step="0.05" min="0.01" value="${fmt(sx)}" data-key="scale-x" aria-label="Scale X">
      <input class="props-input" type="number" step="0.05" min="0.01" value="${fmt(sy)}" data-key="scale-y" aria-label="Scale Y">
      <input class="props-input" type="number" step="0.05" min="0.01" value="${fmt(sz)}" data-key="scale-z" aria-label="Scale Z">
    </div>

    <button class="btn-remove" data-id="${id}">Remove object</button>
  `;

  el.querySelectorAll('.props-input').forEach(input => {
    input.addEventListener('input', () => {
      const val = parseFloat(input.value);
      if (isNaN(val)) return;
      callbacks.onTransform(id, input.dataset.key, val);
    });
  });

  el.querySelector('.btn-remove').addEventListener('click', () => callbacks.onRemove(id));
}

// ── Detection chips ───────────────────────────────────────────────────────────

export function renderChips(objects, roomType) {
  const el = document.getElementById('detected-wrap');
  if (!objects || !objects.length) {
    el.innerHTML = '<p class="empty-state">Upload an image to detect objects</p>';
    return;
  }

  const roomLabel = roomType
    ? `<p class="room-label">Detected room: <strong>${roomType}</strong></p>`
    : '';

  const chips = objects.map(o => {
    const def = CATALOG[o.type] || CATALOG.default;
    return `<span class="chip chip-ok" title="${o.type}">${def.icon} ${o.name}</span>`;
  }).join('');

  el.innerHTML = roomLabel + chips;
}

// ── Status bar ────────────────────────────────────────────────────────────────

export function setStatus(msg, state = 'idle') {
  const dot  = document.getElementById('status-dot');
  const text = document.getElementById('status-text');
  text.textContent = msg;
  dot.className = 'status-dot' + (state === 'busy' ? ' busy' : state === 'error' ? ' error' : '');
}

// ── Analyze button state ──────────────────────────────────────────────────────

export function setAnalyzeBtn(state) {
  const btn = document.getElementById('analyze-btn');
  if (state === 'loading') {
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Analyzing image...';
  } else if (state === 'done') {
    btn.disabled = false;
    btn.innerHTML = '↺ Re-analyze image';
  } else {
    btn.disabled = false;
    btn.innerHTML = '✦ Analyze &amp; build scene';
  }
}

export function disableAnalyzeBtn(disabled) {
  document.getElementById('analyze-btn').disabled = disabled;
}
