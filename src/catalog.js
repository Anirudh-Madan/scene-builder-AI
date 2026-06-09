// ── catalog.js ───────────────────────────────────────────────────────────────
// Asset catalog: maps semantic type names → geometry builder + display config.
// All geometry is procedural Three.js — no external .glb files needed.

export const CATALOG = {
  sofa:      { label: 'Sofa',           icon: '🛋',  color: 0xD4C9B0, geo: 'sofa',     scale: [1.3,  0.55, 0.65] },
  chair:     { label: 'Chair',          icon: '🪑',  color: 0x8B6F47, geo: 'chair',    scale: [0.55, 0.55, 0.55] },
  table:     { label: 'Table',          icon: '🪵',  color: 0xC8A86A, geo: 'table',    scale: [1.0,  0.4,  0.7 ] },
  desk:      { label: 'Desk',           icon: '🖥',  color: 0xC8A87A, geo: 'table',    scale: [1.2,  0.4,  0.6 ] },
  bed:       { label: 'Bed',            icon: '🛏',  color: 0xA89FC0, geo: 'bed',      scale: [1.5,  0.55, 2.1 ] },
  lamp:      { label: 'Lamp',           icon: '💡',  color: 0xF0D88A, geo: 'lamp',     scale: [0.22, 1.1,  0.22] },
  monitor:   { label: 'Monitor',        icon: '🖥',  color: 0x2A2A2A, geo: 'monitor',  scale: [0.9,  0.55, 0.12] },
  door:      { label: 'Door',           icon: '🚪',  color: 0xA07840, geo: 'door',     scale: [0.85, 2.1,  0.1 ] },
  window:    { label: 'Window',         icon: '🪟',  color: 0xAAD8F0, geo: 'window',   scale: [1.1,  1.3,  0.1 ] },
  plant:     { label: 'Plant',          icon: '🌿',  color: 0x4A7C59, geo: 'plant',    scale: [0.35, 0.9,  0.35] },
  shelf:     { label: 'Shelf',          icon: '📚',  color: 0x9B7A55, geo: 'shelf',    scale: [1.0,  0.12, 0.32] },
  cabinet:   { label: 'Cabinet',        icon: '🗄',  color: 0xB89A6A, geo: 'cabinet',  scale: [0.7,  1.1,  0.45] },
  tv:        { label: 'TV',             icon: '📺',  color: 0x1A1A1A, geo: 'monitor',  scale: [1.3,  0.75, 0.1 ] },
  rug:       { label: 'Rug',            icon: '🟫',  color: 0x8A8A9A, geo: 'rug',      scale: [2.4,  0.03, 1.7 ] },
  mirror:    { label: 'Mirror',         icon: '🪞',  color: 0xC0D8F0, geo: 'mirror',   scale: [0.8,  0.8,  0.08] },
  bookshelf: { label: 'Bookshelf',      icon: '📚',  color: 0x9B7A55, geo: 'shelf',    scale: [0.95, 1.9,  0.32] },
  painting:  { label: 'Painting',       icon: '🖼',  color: 0xD4C4A0, geo: 'painting', scale: [0.8,  0.6,  0.05] },
  sink:      { label: 'Sink',           icon: '🚿',  color: 0xEEEEEE, geo: 'cabinet',  scale: [0.5,  0.9,  0.4 ] },
  default:   { label: 'Object',         icon: '📦',  color: 0x999999, geo: 'box',      scale: [0.5,  0.5,  0.5 ] },
};

export const VALID_TYPES = Object.keys(CATALOG).filter(k => k !== 'default');

// ── Geometry builders ────────────────────────────────────────────────────────

function mat(color, roughness = 0.75, metalness = 0.05) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function bx(w, h, d, color, roughness, metalness) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, roughness, metalness));
}

export function buildGeometry(geoType, color) {
  switch (geoType) {

    case 'sofa': {
      const g = new THREE.Group();
      const base = bx(2.5, 0.45, 0.9, color);           base.position.y = 0.225;
      const back = bx(2.5, 0.65, 0.15, color * 0.88);   back.position.set(0, 0.77, -0.37);
      const a1   = bx(0.15, 0.55, 0.9, color * 0.88);   a1.position.set(-1.17, 0.5, 0);
      const a2   = a1.clone();                            a2.position.x = 1.17;
      const c1   = bx(0.75, 0.16, 0.72, 0xEEE8DC);      c1.position.set(-0.62, 0.54, 0.04);
      const c2   = c1.clone();                            c2.position.x = 0.62;
      const p1   = bx(0.3, 0.22, 0.28, 0xC8C0B0);       p1.position.set(-0.8, 0.60, -0.28); p1.rotation.z = 0.15;
      const p2   = p1.clone();                            p2.position.x = 0.5;  p2.rotation.z = -0.12;
      g.add(base, back, a1, a2, c1, c2, p1, p2);
      return g;
    }

    case 'chair': {
      const g = new THREE.Group();
      const seat = bx(1, 0.12, 0.95, color);             seat.position.y = 0.48;
      const back = bx(1, 0.9, 0.1, color);               back.position.set(0, 0.98, -0.43);
      [[-0.43,0,-0.43],[0.43,0,-0.43],[-0.43,0,0.43],[0.43,0,0.43]].forEach(([x,,z]) => {
        const leg = bx(0.07, 0.96, 0.07, 0x7A6040);      leg.position.set(x, 0, z); g.add(leg);
      });
      g.add(seat, back);
      return g;
    }

    case 'table': {
      const g = new THREE.Group();
      const top   = bx(2.0, 0.07, 1.1, color);           top.position.y = 0.42;
      const shelf = bx(1.6, 0.05, 0.8, color * 0.9);     shelf.position.y = 0.14;
      [[-0.88,0,-0.48],[-0.88,0,0.48],[0.88,0,-0.48],[0.88,0,0.48]].forEach(([x,,z]) => {
        const leg = bx(0.06, 0.84, 0.06, color * 0.85);  leg.position.set(x, 0, z); g.add(leg);
      });
      g.add(top, shelf);
      return g;
    }

    case 'bed': {
      const g = new THREE.Group();
      const frame   = bx(1.65, 0.32, 2.25, 0x7A6A5A);   frame.position.y = 0.16;
      const matt    = bx(1.55, 0.28, 2.05, 0xF0EAE0);   matt.position.y = 0.46;
      const pillow1 = bx(0.55, 0.12, 0.45, 0xFFFDF8);   pillow1.position.set(-0.35, 0.66, -0.7);
      const pillow2 = pillow1.clone();                    pillow2.position.x = 0.35;
      const hb      = bx(1.65, 0.7, 0.12, color);        hb.position.set(0, 0.66, -1.06);
      const blanket = bx(1.5, 0.1, 1.1, color);          blanket.position.set(0, 0.62, 0.45);
      g.add(frame, matt, pillow1, pillow2, hb, blanket);
      return g;
    }

    case 'lamp': {
      const g = new THREE.Group();
      const base  = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.06, 16), mat(0x444444));
      const pole  = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.7, 8), mat(0x888888));
      pole.position.y = 0.88;
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.42, 16, 1, true),
        new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.9 }));
      shade.position.y = 1.82;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6),
        new THREE.MeshStandardMaterial({ color: 0xFFFAD0, emissive: 0xFFFAD0, emissiveIntensity: 0.8 }));
      bulb.position.y = 1.65;
      g.add(base, pole, shade, bulb);
      return g;
    }

    case 'monitor': {
      const g = new THREE.Group();
      const screen = bx(1.7, 0.95, 0.09, color);         screen.position.y = 0.88;
      const inset  = bx(1.55, 0.82, 0.02, 0x1A3A5C);     inset.position.set(0, 0.88, 0.06);
      const stand  = bx(0.07, 0.42, 0.07, 0x444444);     stand.position.y = 0.21;
      const base   = bx(0.55, 0.04, 0.32, 0x333333);
      g.add(screen, inset, stand, base);
      return g;
    }

    case 'door': {
      const g = new THREE.Group();
      const frame  = bx(1.05, 2.2, 0.12, color);          frame.position.y = 1.1;
      const panel  = bx(0.88, 2.0, 0.04, 0xC09050);       panel.position.set(0, 1.1, 0.05);
      const handle = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), mat(0xD4A030, 0.1, 0.9));
      handle.position.set(0.36, 1.05, 0.1);
      g.add(frame, panel, handle);
      return g;
    }

    case 'window': {
      const g = new THREE.Group();
      const frame = bx(1.1, 1.35, 0.1, 0xDDDDDD);         frame.position.y = 1.1;
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.18),
        new THREE.MeshStandardMaterial({ color: 0xA8D8F0, transparent: true, opacity: 0.45, roughness: 0.05 }));
      glass.position.set(0, 1.1, 0.06);
      const barV = bx(0.04, 1.18, 0.04, 0xCCCCCC);        barV.position.set(0, 1.1, 0.06);
      const barH = bx(0.95, 0.04, 0.04, 0xCCCCCC);        barH.position.set(0, 1.1, 0.06);
      g.add(frame, glass, barV, barH);
      return g;
    }

    case 'plant': {
      const g = new THREE.Group();
      const pot  = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.35, 12), mat(0xC07840));
      pot.position.y = 0.175;
      const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 12), mat(0x2A1A0A));
      soil.position.y = 0.37;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.7, 6), mat(0x3A6030));
      stem.position.y = 0.72;
      for (let i = 0; i < 6; i++) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 4), mat(0x3A7040));
        leaf.scale.set(0.45, 0.3, 1.1);
        const a = i * Math.PI * 0.38 + 0.2;
        leaf.position.set(Math.cos(a) * 0.24, 0.95 + i * 0.11, Math.sin(a) * 0.24);
        g.add(leaf);
      }
      g.add(pot, soil, stem);
      return g;
    }

    case 'shelf': {
      const g = new THREE.Group();
      for (let i = 0; i < 3; i++) {
        const s  = bx(1.05, 0.06, 0.32, color);            s.position.y = i * 0.55;
        const bl = bx(0.06, 0.55, 0.32, color * 0.9);      bl.position.set(-0.5, i * 0.55 + 0.27, 0);
        const br = bl.clone();                               br.position.x = 0.5;
        g.add(s, bl, br);
      }
      return g;
    }

    case 'cabinet': {
      const g = new THREE.Group();
      const body = bx(0.85, 0.55, 0.45, color);            body.position.y = 0.825;
      const top  = bx(0.92, 0.04, 0.5, 0x888888, 0.3, 0.5); top.position.y = 1.07;
      [[-0.38,0.25,-0.18],[0.38,0.25,-0.18],[-0.38,0.25,0.18],[0.38,0.25,0.18]].forEach(([x,y,z]) => {
        const leg = bx(0.06, 0.5, 0.06, 0x666666); leg.position.set(x, y, z); g.add(leg);
      });
      const d1 = bx(0.38, 0.48, 0.04, color * 1.05); d1.position.set(-0.22, 0.83, 0.24);
      const d2 = d1.clone();                           d2.position.x = 0.22;
      const h1 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 6), mat(0xCCCCCC, 0.2, 0.8));
      h1.rotation.z = Math.PI / 2; h1.position.set(-0.07, 0.83, 0.27);
      const h2 = h1.clone(); h2.position.x = 0.44;
      g.add(body, top, d1, d2, h1, h2);
      return g;
    }

    case 'rug': {
      const g = new THREE.Group();
      const border = bx(3.3, 0.018, 2.3, 0x5A5060);        border.position.y = 0;
      const inner  = bx(3.0, 0.022, 2.0, color);            inner.position.y = 0.002;
      const pat    = bx(1.6, 0.025, 0.9, 0xA8A8B8);         pat.position.y = 0.004;
      g.add(border, inner, pat);
      return g;
    }

    case 'mirror': {
      const g = new THREE.Group();
      const frame = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.055, 10, 32), mat(0xD4AA44, 0.15, 0.7));
      frame.rotation.x = Math.PI / 2; frame.position.y = 1.25;
      const glass = new THREE.Mesh(new THREE.CircleGeometry(0.40, 32), mat(0xD0EEFF, 0.05, 0.9));
      glass.rotation.x = Math.PI / 2; glass.position.y = 1.25;
      const wall = bx(0.06, 1.5, 0.06, 0x888888); wall.position.y = 0.75;
      g.add(frame, glass, wall);
      return g;
    }

    case 'painting': {
      const g = new THREE.Group();
      const frame  = bx(0.9, 0.68, 0.06, 0x3A2510);        frame.position.y = 1.55;
      const canvas = bx(0.78, 0.56, 0.03, color);           canvas.position.set(0, 1.55, 0.045);
      const detail = bx(0.5, 0.35, 0.025, 0xA09070);        detail.position.set(0, 1.55, 0.062);
      g.add(frame, canvas, detail);
      return g;
    }

    default:
      return new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), mat(0x999999));
  }
}
