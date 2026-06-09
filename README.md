# Scene Builder — Image to 3D

Upload a room photo, get an editable 3D scene instantly.

Claude analyzes the image, identifies furniture and architectural elements, and places procedural 3D models on a Three.js canvas at approximate real-world positions.

![Scene Builder](https://img.shields.io/badge/Three.js-r128-black) ![Vanilla JS](https://img.shields.io/badge/Vanilla-JS-yellow) ![No build step](https://img.shields.io/badge/No%20build-step-green)

---

## How it works

1. Upload a room photo (JPEG / PNG / WebP)
2. Claude vision analyzes the image and returns a structured JSON list of objects with positions
3. Each object maps to a procedural Three.js geometry (sofa, chair, table, lamp, etc.)
4. Objects are placed on the canvas at their detected real-world coordinates
5. Edit position, rotation, and scale via the properties panel

---

## Quick start

No build step required. Just serve the files over HTTP.

### Option A — Python (fastest)
```bash
cd scene-builder
python3 -m http.server 8080
# Open http://localhost:8080
```

### Option B — Node
```bash
cd scene-builder
npx serve .
# Open the URL it prints
```

### Option C — VS Code
Install the **Live Server** extension, right-click `index.html` → Open with Live Server.

> ⚠️ Must be served over HTTP — ES modules don't work from `file://`

---

## API key

You need an [Anthropic API key](https://console.anthropic.com/keys).

Enter it in the sidebar when the app loads. It stays in your browser session only — never stored, never sent anywhere except directly to `api.anthropic.com`.

---

## Canvas controls

| Action | How |
|--------|-----|
| Orbit  | Left-click drag |
| Zoom   | Scroll wheel |
| Select object | Click it |
| Move object | Switch to Move mode, drag |
| Edit transform | Properties panel (right sidebar) |
| Remove object | Properties panel → Remove |
| Clear scene | Clear button in toolbar |

---

## Supported object types

`sofa` · `chair` · `table` · `desk` · `bed` · `lamp` · `monitor` · `door` · `window` · `plant` · `shelf` · `cabinet` · `tv` · `rug` · `mirror` · `bookshelf` · `painting` · `sink`

All geometry is procedural — no external `.glb` files, no network requests for assets.

---

## Project structure

```
scene-builder/
├── index.html        ← Full UI, styles, HTML layout
└── src/
    ├── catalog.js    ← Asset definitions + Three.js geometry builders
    ├── scene.js      ← SceneManager: Three.js init, camera, raycasting
    ├── ui.js         ← DOM rendering: lists, props panel, chips, status
    └── main.js       ← Entry point: wires upload → API → scene → UI
```

---

## Extending

**Add a new object type:**
1. Add an entry to `CATALOG` in `src/catalog.js`
2. Add a `case` to `buildGeometry()` returning a `THREE.Group` or `THREE.Mesh`

**Swap to real .glb assets:**
Replace `buildGeometry()` calls in `addObject()` (`scene.js`) with `THREE.GLTFLoader` — the rest of the pipeline stays the same.

---

## Tech

- [Three.js r128](https://threejs.org/) via CDN — 3D rendering
- [Claude claude-opus-4-5](https://anthropic.com) via Anthropic API — vision analysis
- Vanilla ES modules — no bundler, no framework
