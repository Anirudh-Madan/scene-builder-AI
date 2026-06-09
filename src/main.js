// ── main.js ───────────────────────────────────────────────────────────────────
// Entry point. Wires together: image upload → Claude API → scene placement → UI.

import { SceneManager }  from './scene.js';
import { VALID_TYPES }   from './catalog.js';
import {
  renderObjectList, renderProps, renderChips,
  setStatus, setAnalyzeBtn, disableAnalyzeBtn
} from './ui.js';

// ── State ─────────────────────────────────────────────────────────────────────

let sceneManager = null;
let imageB64     = null;
let imageMime    = 'image/jpeg';
let busy         = false;

// ── Boot ──────────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('three-canvas');
  sceneManager = new SceneManager(canvas);

  sceneManager.onSelect = (entry) => {
    renderObjectList(sceneManager.objects, sceneManager.selectedId, id => sceneManager.select(id));
    const transform = entry ? sceneManager.getTransform(entry.id) : null;
    renderProps(entry, transform, {
      onTransform: handleTransform,
      onRemove:    handleRemove,
    });
  };

  renderObjectList([], null, () => {});
  renderProps(null, null, {});

  // Gizmo bar buttons
  document.querySelectorAll('.gizmo-btn[data-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      sceneManager.setMode(btn.dataset.mode);
      document.querySelectorAll('.gizmo-btn[data-mode]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  document.getElementById('btn-reset-cam').addEventListener('click', () => sceneManager.resetCamera());
  document.getElementById('btn-clear').addEventListener('click', handleClear);

  // File input
  const fileInput = document.getElementById('file-input');
  fileInput.addEventListener('change', e => handleFile(e.target.files[0]));

  // Drag and drop
  const dropzone = document.getElementById('dropzone');
  dropzone.addEventListener('click',     () => fileInput.click());
  dropzone.addEventListener('dragover',  e => { e.preventDefault(); dropzone.classList.add('drag-over'); });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('drag-over'));
  dropzone.addEventListener('drop', e => {
    e.preventDefault();
    dropzone.classList.remove('drag-over');
    handleFile(e.dataTransfer.files[0]);
  });

  // Analyze button
  document.getElementById('analyze-btn').addEventListener('click', runAnalysis);

  // API key toggle
  document.getElementById('toggle-key').addEventListener('click', () => {
    const inp = document.getElementById('api-key');
    inp.type = inp.type === 'password' ? 'text' : 'password';
  });

  setStatus('Ready — upload an image to begin');
});

// ── File handling ─────────────────────────────────────────────────────────────

function handleFile(file) {
  if (!file || !file.type.startsWith('image/')) {
    setStatus('Please upload an image file (JPEG, PNG, WebP)', 'error');
    return;
  }

  imageMime = file.type || 'image/jpeg';

  const reader = new FileReader();
  reader.onerror = () => setStatus('Failed to read file', 'error');
  reader.onload  = ev => {
    const src = ev.target.result;
    imageB64  = src.split(',')[1];

    // Show preview
    const preview = document.getElementById('img-preview');
    preview.src   = src;
    preview.style.display = 'block';

    document.getElementById('dropzone').style.display = 'none';
    document.getElementById('preview-wrap').style.display = 'block';

    disableAnalyzeBtn(false);
    setStatus(`Image loaded: ${file.name} (${Math.round(file.size / 1024)} KB)`);
  };
  reader.readAsDataURL(file);
}

// ── Claude API call ───────────────────────────────────────────────────────────

async function runAnalysis() {
  if (!imageB64 || busy) return;

  const apiKey = document.getElementById('api-key').value.trim();
  if (!apiKey) {
    setStatus('Enter your Anthropic API key first', 'error');
    document.getElementById('api-key').focus();
    return;
  }

  busy = true;
  setAnalyzeBtn('loading');
  setStatus('Sending image to Claude...', 'busy');
  renderChips(null);

  const prompt = `You are analyzing an interior photograph to extract furniture and room objects for a 3D scene builder.

Return ONLY valid JSON — no markdown fences, no explanation, nothing else:
{
  "room": "living room",
  "objects": [
    { "name": "Cream three-seater sofa", "type": "sofa",  "x": -1.5, "z": 0.8 },
    { "name": "Blue accent armchair",    "type": "chair", "x":  1.4, "z": 0.6 }
  ]
}

Rules:
- "type" must be one of: ${VALID_TYPES.join(', ')}
- "name" should include the visible color or material (e.g. "Light wood coffee table")
- "x" and "z" are approximate real-world positions in meters from the room center (range -5 to 5)
  - x increases left→right, z increases front→back
  - Try to reflect the actual layout you see — don't just grid them
- List every clearly visible object (up to 12)
- Omit small accessories (books, vases, etc.)`;

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-calls': 'true',
      },
      body: JSON.stringify({
        model: 'claude-opus-4-5',
        max_tokens: 1024,
        messages: [{
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: imageMime, data: imageB64 } },
            { type: 'text', text: prompt }
          ]
        }]
      })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || `HTTP ${res.status}`);
    }

    const data = await res.json();
    const textBlock = data.content?.find(c => c.type === 'text');
    if (!textBlock) throw new Error('No text in API response');

    // Parse JSON — strip any accidental fences
    let parsed;
    try {
      const clean = textBlock.text.replace(/```json|```/g, '').trim();
      parsed = JSON.parse(clean);
    } catch {
      // Fallback: extract first {...} block
      const match = textBlock.text.match(/\{[\s\S]*\}/);
      if (!match) throw new Error('Could not parse JSON from response');
      parsed = JSON.parse(match[0]);
    }

    const items = parsed.objects || [];
    if (!items.length) throw new Error('No objects detected in image');

    // Clear previous scene and populate
    sceneManager.clearAll();
    items.forEach(obj => sceneManager.addObject(obj.name, obj.type || 'default', obj.x ?? 0, obj.z ?? 0));

    renderChips(items, parsed.room);
    renderObjectList(sceneManager.objects, null, id => sceneManager.select(id));
    renderProps(null, null, {});
    setStatus(`Scene built — ${items.length} objects placed from "${parsed.room}"`, 'idle');
    setAnalyzeBtn('done');

  } catch (err) {
    setStatus(`Error: ${err.message}`, 'error');
    setAnalyzeBtn('idle');
    console.error('[SceneBuilder]', err);
  }

  busy = false;
}

// ── Transform & remove callbacks ──────────────────────────────────────────────

function handleTransform(id, key, value) {
  const [type, axis] = key.split('-'); // e.g. 'pos-x' → ['pos','x']
  if (type === 'pos')   sceneManager.setPosition(id, axis, value);
  if (type === 'rot')   sceneManager.setRotation(id, axis, value);
  if (type === 'scale') sceneManager.setScale(id, axis, value);
  // Refresh props display with new values
  const entry     = sceneManager.objects.find(o => o.id === id);
  const transform = sceneManager.getTransform(id);
  renderProps(entry, transform, { onTransform: handleTransform, onRemove: handleRemove });
}

function handleRemove(id) {
  sceneManager.removeObject(id);
  renderObjectList(sceneManager.objects, sceneManager.selectedId, id => sceneManager.select(id));
  renderProps(null, null, {});
  setStatus(`Object removed. ${sceneManager.objects.length} objects in scene.`);
}

function handleClear() {
  sceneManager.clearAll();
  renderObjectList([], null, () => {});
  renderProps(null, null, {});
  renderChips(null);
  setStatus('Scene cleared');
}
