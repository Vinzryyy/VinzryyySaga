/* Barang-barang kecil di sekitar HP: kacamata, tempat softlens, dan make up. */
import {
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Path,
  RingGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  CatmullRomCurve3,
  Vector2,
  Vector3,
} from 'three';
import { papan, tepian } from '../wrapped/bentuk.js';
import { kanvas, tekstur } from '../wrapped/bahan.js';

const HP2 = Math.PI / 2,
  mesh = (g, m, induk, x = 0, y = 0, z = 0, bayang = true) => {
    const o = new Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = bayang;
    o.receiveShadow = true;
    induk.add(o);
    return o;
  },
  fis = (o) => new MeshPhysicalMaterial(o);

export function kacamata() {
  const g = new Group(),
    bingkai = fis({ color: '#1a0b10', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03 }),
    kaca = fis({ color: '#ffffff', roughness: 0.02, transparent: true, opacity: 0.16, clearcoat: 1, clearcoatRoughness: 0, depthWrite: false }),
    lubang = (w, h, r) => tepian(w, h, r, 14).map(([x, y]) => new Vector2(x, y));
  for (const s of [-1, 1]) {
    const b = new Shape(lubang(2.5, 1.92, 0.78));
    b.holes.push(new Path(lubang(2.08, 1.5, 0.6).reverse()));
    const f = new ExtrudeGeometry(b, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 4, curveSegments: 12 });
    mesh(f, bingkai, g, s * 1.52, 0, -0.08);
    const k = mesh(papan(2.12, 1.54, 0.04, 0.6, 0.01, { n: 10, m: 1, cincin: 1 }), kaca, g, s * 1.52, 0, 0, false);
    k.renderOrder = 8;
    const T = new CatmullRomCurve3(
      [
        [s * 2.72, 0.42, -0.02],
        [s * 2.86, 0.44, -0.5],
        [s * 2.8, 0.4, -3.2],
        [s * 2.62, 0.0, -4.3],
        [s * 2.5, -0.55, -4.8],
      ].map((p) => new Vector3(...p)),
    );
    mesh(new TubeGeometry(T, 40, 0.085, 10), bingkai, g);
  }
  mesh(
    new TubeGeometry(
      new CatmullRomCurve3(
        [
          [-0.38, 0.22, 0],
          [0, 0.38, 0.06],
          [0.38, 0.22, 0],
        ].map((p) => new Vector3(...p)),
      ),
      16,
      0.1,
      10,
    ),
    bingkai,
    g,
  );
  return g;
}

export function softlens() {
  const g = new Group(),
    putih = fis({ color: '#ffffff', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 }),
    pink = fis({ color: '#ff3d92', roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.05 }),
    bibir = (x, m, huruf, tutup) => {
      const c = new Group();
      c.position.set(x, 0, 0);
      g.add(c);
      mesh(
        new LatheGeometry(
          [
            [0, 0],
            [0.92, 0],
            [1, 0.08],
            [1, 0.52],
            [0.94, 0.58],
            [0.86, 0.58],
            [0.8, 0.3],
            [0, 0.18],
          ].map((p) => new Vector2(...p)),
          48,
        ),
        putih,
        c,
      );
      const t = new Group();
      c.add(t);
      mesh(new CylinderGeometry(1.1, 1.13, 0.34, 48), m, t, 0, 0, 0);
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2;
        mesh(new CylinderGeometry(0.045, 0.05, 0.33, 6), m, t, Math.cos(a) * 1.12, 0, Math.sin(a) * 1.12, false);
      }
      const [k, q] = kanvas(256, 256);
      q.fillStyle = m === pink ? '#ff3d92' : '#ffffff';
      q.fillRect(0, 0, 256, 256);
      q.fillStyle = m === pink ? '#ffffff' : '#ff3d92';
      q.font = "860 190px 'Mona Sans', sans-serif";
      q.textAlign = 'center';
      q.textBaseline = 'middle';
      q.fillText(huruf, 128, 136);
      mesh(new CylinderGeometry(1.02, 1.02, 0.02, 48), fis({ map: tekstur(k), roughness: 0.3, clearcoat: 1 }), t, 0, 0.172, 0, false).rotation.y =
        HP2;
      tutup(t);
      return c;
    };
  bibir(-1.25, pink, 'L', (t) => t.position.set(0, 0.72, 0));
  bibir(1.25, putih, 'R', (t) => {
    t.position.set(1.75, 0.3, 1.2);
    t.rotation.set(0.42, 0, -0.95);
  });
  mesh(papan(1.4, 0.5, 0.16, 0.1, 0.05).rotateX(-HP2), putih, g, 0, 0.18, 0);
  // lensanya: mangkuk dangkal, bening di tengah dan di pinggir, dengan cincin cokelat bergurat
  const [k, c] = kanvas(512, 512);
  c.translate(256, 256);
  const cincin = (r, d, w) => {
    c.beginPath();
    c.arc(0, 0, r, 0, 7);
    c.arc(0, 0, d, 7, 0, true);
    c.fillStyle = w;
    c.fill();
  };
  cincin(254, 0, 'rgba(255,255,255,.20)');
  cincin(254, 243, 'rgba(255,255,255,.75)');
  const r = c.createRadialGradient(0, 0, 74, 0, 0, 200);
  r.addColorStop(0, 'rgba(176,104,52,0)');
  r.addColorStop(0.16, 'rgba(176,104,52,.72)');
  r.addColorStop(0.62, 'rgba(110,56,28,.92)');
  r.addColorStop(0.82, 'rgba(26,10,8,.98)');
  r.addColorStop(0.95, 'rgba(26,10,8,.9)');
  r.addColorStop(1, 'rgba(26,10,8,0)');
  c.fillStyle = r;
  c.beginPath();
  c.arc(0, 0, 200, 0, 7);
  c.fill();
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * 6.283,
      m = 88 + ((i * 37) % 30),
      l = 150 + ((i * 53) % 34);
    c.strokeStyle = i % 2 ? 'rgba(244,190,120,.62)' : 'rgba(40,16,10,.62)';
    c.lineWidth = 2 + (i % 3);
    c.beginPath();
    c.moveTo(Math.cos(a) * m, Math.sin(a) * m);
    c.lineTo(Math.cos(a) * l, Math.sin(a) * l);
    c.stroke();
  }
  const lengkung = new SphereGeometry(1.15, 56, 20, 0, Math.PI * 2, 0, 0.66),
    uv = lengkung.attributes.uv,
    p = lengkung.attributes.position,
    tepiL = 1.15 * Math.sin(0.66);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + (p.getX(i) / tepiL) * 0.5, 0.5 + (p.getZ(i) / tepiL) * 0.5);
  lengkung.translate(0, -1.15 * Math.cos(0.66), 0);
  const tk = tekstur(k),
    mt = fis({ map: tk, transparent: true, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0, side: DoubleSide, depthWrite: false });
  const a = mesh(lengkung, mt, g, 1.25, 0.62, 0, false);
  a.renderOrder = 7;
  a.rotation.x = Math.PI;
  a.scale.setScalar(1.12);
  const b = mesh(lengkung, mt, g, -0.55, 0.9, 2.0, false);
  b.rotation.set(1.28, 0, 0, 'YXZ');
  b.rotation.y = 0.12;
  b.scale.setScalar(1.25);
  b.renderOrder = 7;
  const by = mesh(
    new RingGeometry(0.52, 0.86, 48),
    fis({ color: '#6b2a18', transparent: true, opacity: 0.28, depthWrite: false, roughness: 1 }),
    g,
    -0.45,
    0.012,
    1.72,
    false,
  );
  by.rotation.x = -HP2;
  by.scale.set(1, 0.42, 1);
  return g;
}

export function makeUp() {
  const g = new Group(),
    emas = new MeshStandardMaterial({ color: '#ffd9a0', metalness: 1, roughness: 0.14 }),
    hitam = fis({ color: '#1c0c12', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.03 }),
    pink = fis({ color: '#ff3d92', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.04 });
  const lipstik = (x, z, w, badan, t) => {
    const o = new Group();
    o.position.set(x, 0, z);
    g.add(o);
    mesh(new CylinderGeometry(0.56, 0.56, 1.7, 40), badan, o, 0, 0.85, 0);
    mesh(new CylinderGeometry(0.5, 0.5, 0.55, 40), emas, o, 0, 1.95, 0);
    const R = 0.37,
      pr = [
        [0, -0.75],
        [R, -0.75],
      ];
    for (let i = 1; i <= 8; i++) pr.push([R, -0.75 + i * 0.16]);
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * HP2;
      pr.push([R - 0.11 + 0.11 * Math.cos(a), 0.6 + 0.11 * Math.sin(a)]);
    }
    for (let i = 1; i <= 6; i++) pr.push([(R - 0.11) * (1 - i / 6), 0.71]);
    const c = new LatheGeometry(
        pr.map((p) => new Vector2(...p)),
        48,
      ),
      p = c.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      if (y > -0.35) p.setY(i, -0.35 + (y + 0.35) * (0.62 - ((0.52 * p.getX(i)) / R) * 0.74));
    }
    c.computeVertexNormals();
    mesh(c, fis({ color: w, roughness: 0.36, clearcoat: 0.5, clearcoatRoughness: 0.25 }), o, 0, 2.2 + t, 0);
    return o;
  };
  lipstik(0, 0, '#d0123f', hitam, 0.5).rotation.y = -0.6;
  lipstik(1.55, 0.75, '#ff5a8f', pink, 0.28).rotation.y = 0.5;
  {
    const o = new Group();
    o.position.set(0.2, 0, 2.7);
    o.rotation.y = -0.35;
    g.add(o);
    const h = new Shape();
    h.moveTo(0, -0.95);
    h.bezierCurveTo(-1.9, 0.35, -1.05, 1.55, 0, 0.82);
    h.bezierCurveTo(1.05, 1.55, 1.9, 0.35, 0, -0.95);
    const e = (s, d, b) => {
      const q = new ExtrudeGeometry(h, { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 6, curveSegments: 28 });
      q.scale(s, s, 1);
      return q.rotateX(-HP2);
    };
    mesh(e(1.0, 0.3, 0.08), pink, o, 0, 0.09, 0);
    mesh(e(0.8, 0.03, 0.02), fis({ color: '#ff9fb8', roughness: 0.85, sheen: 1 }), o, 0, 0.45, 0.02);
    const t = new Group();
    t.position.set(0, 0.48, -0.98);
    t.rotation.x = -HP2 * 0.12 + 0.0;
    o.add(t);
    const c = mesh(e(1.0, 0.12, 0.06), pink, t, 0, 0, 0);
    c.rotation.x = HP2 * 0.8;
    c.position.set(0, 0.92, -0.3);
    const k = mesh(e(0.84, 0.02, 0.01), new MeshStandardMaterial({ color: '#f6f2f6', metalness: 1, roughness: 0.03 }), t, 0, 0, 0);
    k.rotation.x = HP2 * 0.8;
    k.position.set(0, 0.9, -0.08);
  }
  {
    const o = new Group();
    o.position.set(2.75, 0.3, 2.6);
    o.rotation.set(0, 0.5, 0);
    g.add(o);
    const s = mesh(new CylinderGeometry(0.3, 0.3, 3.3, 32), hitam, o);
    s.rotation.x = HP2;
    const c = mesh(new CylinderGeometry(0.312, 0.312, 0.16, 32), emas, o, 0, 0, 0.35);
    c.rotation.x = HP2;
  }
  return g;
}
