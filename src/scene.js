// ── scene.js ─────────────────────────────────────────────────────────────────
// Owns the Three.js renderer, scene graph, camera orbit, and object management.

import { CATALOG, buildGeometry } from './catalog.js';

export class SceneManager {
  constructor(canvas) {
    this.canvas    = canvas;
    this.objects   = [];       // { id, name, type, mesh }
    this.selectedId = null;
    this.selBox    = null;
    this.mode      = 'orbit';  // 'orbit' | 'move'

    // camera orbit state
    this.az    = 0.55;
    this.el    = 0.38;
    this.rad   = 9.5;
    this.camTarget = new THREE.Vector3(0, 0.5, 0);

    this._isDrag  = false;
    this._lastXY  = { x: 0, y: 0 };
    this._downXY  = { x: 0, y: 0 };
    this._rc      = new THREE.Raycaster();

    this.onSelect = null; // callback(obj | null)

    this._init();
  }

  // ── Init ──────────────────────────────────────────────────────────────────

  _init() {
    const W = this.canvas.clientWidth  || this.canvas.parentElement.clientWidth  || 800;
    const H = this.canvas.clientHeight || this.canvas.parentElement.clientHeight || 520;

    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setSize(W, H);
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.setClearColor(0xEDECEA, 1);

    this.scene  = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(44, W / H, 0.1, 100);
    this._updateCam();

    // Lights
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const sun = new THREE.DirectionalLight(0xffffff, 0.9);
    sun.position.set(5, 12, 5); sun.castShadow = true; this.scene.add(sun);
    const fill = new THREE.DirectionalLight(0xffffff, 0.25);
    fill.position.set(-5, 4, -4); this.scene.add(fill);

    // Floor + grid
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 30),
      new THREE.MeshStandardMaterial({ color: 0xECEAE4, roughness: 0.95 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);
    this.scene.add(new THREE.GridHelper(30, 30, 0xCCCAC5, 0xDAD8D2));

    // Events
    this.canvas.addEventListener('mousedown',  e => this._onDown(e));
    this.canvas.addEventListener('mousemove',  e => this._onMove(e));
    this.canvas.addEventListener('mouseup',    () => this._isDrag = false);
    this.canvas.addEventListener('mouseleave', () => this._isDrag = false);
    this.canvas.addEventListener('click',      e => this._onClick(e));
    this.canvas.addEventListener('wheel',      e => this._onWheel(e), { passive: true });
    this.canvas.addEventListener('contextmenu', e => e.preventDefault());

    window.addEventListener('resize', () => this._onResize());

    this._tick();
  }

  _tick() {
    requestAnimationFrame(() => this._tick());
    this.renderer.render(this.scene, this.camera);
  }

  _onResize() {
    const W = this.canvas.parentElement.clientWidth  || 800;
    const H = this.canvas.parentElement.clientHeight || 520;
    this.renderer.setSize(W, H);
    this.camera.aspect = W / H;
    this.camera.updateProjectionMatrix();
  }

  // ── Camera ────────────────────────────────────────────────────────────────

  _updateCam() {
    const { az, el, rad, camTarget: t } = this;
    this.camera.position.set(
      t.x + rad * Math.sin(az) * Math.cos(el),
      t.y + rad * Math.sin(el),
      t.z + rad * Math.cos(az) * Math.cos(el)
    );
    this.camera.lookAt(t);
  }

  resetCamera() {
    this.az = 0.55; this.el = 0.38; this.rad = 9.5;
    this.camTarget.set(0, 0.5, 0);
    this._updateCam();
  }

  // ── Input ─────────────────────────────────────────────────────────────────

  _onDown(e) {
    this._isDrag = true;
    this._lastXY = this._downXY = { x: e.clientX, y: e.clientY };
  }

  _onMove(e) {
    if (!this._isDrag) return;
    const dx = e.clientX - this._lastXY.x;
    const dy = e.clientY - this._lastXY.y;

    if (this.mode === 'orbit' || !this.selectedId) {
      this.az  -= dx * 0.007;
      this.el   = Math.max(0.05, Math.min(1.4, this.el - dy * 0.007));
      this._updateCam();
    } else if (this.mode === 'move' && this.selectedId) {
      const obj = this._find(this.selectedId);
      if (obj) {
        obj.mesh.position.x += dx * 0.014;
        obj.mesh.position.z += dy * 0.014;
        this._refreshSelBox(obj.mesh);
        this.onSelect && this.onSelect(obj);
      }
    }
    this._lastXY = { x: e.clientX, y: e.clientY };
  }

  _onWheel(e) {
    this.rad = Math.max(2, Math.min(22, this.rad + e.deltaY * 0.015));
    this._updateCam();
  }

  _onClick(e) {
    const moved = Math.abs(e.clientX - this._downXY.x) + Math.abs(e.clientY - this._downXY.y);
    if (moved > 6) return;

    const rect  = this.canvas.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width)  *  2 - 1,
      ((e.clientY - rect.top)  / rect.height) * -2 + 1
    );
    this._rc.setFromCamera(mouse, this.camera);
    const hits = this._rc.intersectObjects(this.scene.children, true);

    for (const h of hits) {
      let o = h.object;
      while (o) {
        if (o.userData && o.userData.sceneId) {
          this.select(o.userData.sceneId);
          return;
        }
        o = o.parent;
      }
    }
    this.deselect();
  }

  // ── Objects ───────────────────────────────────────────────────────────────

  addObject(name, type, x = 0, z = 0) {
    const def  = CATALOG[type] || CATALOG.default;
    const id   = 'o' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const mesh = buildGeometry(def.geo, def.color);

    mesh.scale.set(...def.scale);
    mesh.position.set(x, 0, z);

    // Ground the object
    const bb = new THREE.Box3().setFromObject(mesh);
    mesh.position.y -= bb.min.y;

    // Tag every child mesh so raycasting finds the parent
    mesh.traverse(m => {
      if (m.isMesh) {
        m.castShadow    = true;
        m.receiveShadow = true;
        m.userData.sceneId = id;
      }
    });
    mesh.userData.sceneId = id;

    this.scene.add(mesh);
    const entry = { id, name, type, mesh };
    this.objects.push(entry);
    return entry;
  }

  removeObject(id) {
    const entry = this._find(id);
    if (!entry) return;
    this.scene.remove(entry.mesh);
    this.objects = this.objects.filter(o => o.id !== id);
    if (this.selectedId === id) this.deselect();
  }

  clearAll() {
    [...this.objects].forEach(o => this.scene.remove(o.mesh));
    this.objects = [];
    this.deselect();
  }

  select(id) {
    this.selectedId = id;
    const entry = this._find(id);
    this._refreshSelBox(entry?.mesh || null);
    this.onSelect && this.onSelect(entry || null);
  }

  deselect() {
    this.selectedId = null;
    this._refreshSelBox(null);
    this.onSelect && this.onSelect(null);
  }

  setMode(mode) { this.mode = mode; }

  // ── Transform helpers (called by UI) ──────────────────────────────────────

  setPosition(id, axis, value) {
    const e = this._find(id); if (!e) return;
    e.mesh.position[axis] = value;
    this._refreshSelBox(e.mesh);
  }

  setRotation(id, axis, degrees) {
    const e = this._find(id); if (!e) return;
    e.mesh.rotation[axis] = degrees * (Math.PI / 180);
    this._refreshSelBox(e.mesh);
  }

  setScale(id, axis, value) {
    const e = this._find(id); if (!e) return;
    e.mesh.scale[axis] = value;
    this._refreshSelBox(e.mesh);
  }

  getTransform(id) {
    const e = this._find(id); if (!e) return null;
    const { position: p, rotation: r, scale: s } = e.mesh;
    return {
      px: p.x, py: p.y, pz: p.z,
      rx: r.x * 57.3, ry: r.y * 57.3, rz: r.z * 57.3,
      sx: s.x, sy: s.y, sz: s.z,
    };
  }

  // ── Internal ──────────────────────────────────────────────────────────────

  _find(id) { return this.objects.find(o => o.id === id) || null; }

  _refreshSelBox(mesh) {
    if (this.selBox) { this.scene.remove(this.selBox); this.selBox = null; }
    if (!mesh) return;
    const bb = new THREE.Box3().setFromObject(mesh);
    const sz = new THREE.Vector3(), ct = new THREE.Vector3();
    bb.getSize(sz); bb.getCenter(ct);
    this.selBox = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(sz.x + 0.08, sz.y + 0.08, sz.z + 0.08)),
      new THREE.LineBasicMaterial({ color: 0x178CE0 })
    );
    this.selBox.position.copy(ct);
    this.scene.add(this.selBox);
  }
}
