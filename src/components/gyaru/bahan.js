/* Bahan khusus HP Gyaru: bulu, tuts, dan ruang studio untuk pantulan. Semua digambar di sini, tidak ada gambar luar. */
import {
  AmbientLight,
  BackSide,
  BoxGeometry,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  RepeatWrapping,
  RGBAFormat,
  Scene,
  UnsignedByteType,
} from 'three';
import { kanvas } from '../wrapped/bahan.js';
import { acakan } from '../wrapped/bentuk.js';

/** Peta helai bulu: tiap titik = satu helai, nilainya tinggi helai dan makin kecil ke pinggir (jadi ujungnya meruncing). Hijau = warna helai. */
export function petaBulu(n = 256, jumlah = 3400) {
  const d = new Uint8Array(n * n * 4),
    a = acakan(11);
  for (let i = 0; i < jumlah; i++) {
    const x = a() * n,
      y = a() * n,
      h = 0.35 + 0.65 * Math.pow(a(), 0.6),
      r = 2.3 + 1.5 * a(),
      w = a() * 255,
      b = Math.ceil(r);
    for (let v = -b; v <= b; v++)
      for (let u = -b; u <= b; u++) {
        const l = Math.hypot(Math.floor(x) + u + 0.5 - x, Math.floor(y) + v + 0.5 - y) / r;
        if (l > 1) continue;
        const q = h * (1 - l * l) * 255,
          k = (((Math.floor(y) + v + n) % n) * n + ((Math.floor(x) + u + n) % n)) * 4;
        if (q > d[k]) {
          d[k] = q;
          d[k + 1] = w;
        }
      }
  }
  for (let i = 0; i < n * n; i++) d[i * 4 + 3] = 255;
  const t = new DataTexture(d, n, n, RGBAFormat, UnsignedByteType);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** Tulisan di tuts: 5 x 4 petak, masing-masing 320 x 256. */
export function petaTuts() {
  const [k, c] = kanvas(1600, 1024);
  c.fillStyle = '#fff7f0';
  c.fillRect(0, 0, 1600, 1024);
  c.fillStyle = '#3a1218';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const H = ['', 'abc', 'def', 'ghi', 'jkl', 'mno', 'pqrs', 'tuv', 'wxyz', '', '', ''];
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].forEach((t, i) => {
    const x = (i % 5) * 320,
      y = Math.floor(i / 5) * 256;
    c.font = "800 126px 'Mona 100', 'Mona Sans', sans-serif";
    c.fillText(t, x + (H[i] ? 104 : 160), y + 134);
    if (H[i]) {
      c.font = `700 ${H[i].length > 3 ? 46 : 54}px 'Mona Sans', sans-serif`;
      c.fillText(H[i], x + 212, y + 142);
    }
  });
  const g = (i, f) => {
    c.save();
    c.translate((i % 5) * 320 + 160, Math.floor(i / 5) * 256 + 128);
    f();
    c.restore();
  };
  c.lineWidth = 20;
  c.lineCap = 'round';
  for (const [i, w] of [
    [12, '#19a86b'],
    [13, '#e2264d'],
  ])
    g(i, () => {
      c.strokeStyle = w;
      c.lineWidth = 30;
      c.beginPath();
      if (i === 12) c.arc(0, 40, 62, 3.5, 5.92);
      else c.arc(0, 62, 74, 3.75, 5.67);
      c.stroke();
    });
  g(14, () => {
    c.fillStyle = '#e8327f';
    c.beginPath();
    c.moveTo(0, 62);
    c.bezierCurveTo(-110, -20, -60, -92, 0, -40);
    c.bezierCurveTo(60, -92, 110, -20, 0, 62);
    c.fill();
  });
  g(15, () => {
    c.strokeStyle = '#3a1218';
    c.lineWidth = 18;
    c.strokeRect(-62, -42, 124, 84);
    c.beginPath();
    c.moveTo(-62, -42);
    c.lineTo(0, 14);
    c.lineTo(62, -42);
    c.stroke();
  });
  return k;
}

/** Ruang studio: kertas di bawah, langit-langit terang, tiga lampu kotak, satu sisi gelap. Dipakai untuk pantulan di plastik, emas, dan kaca. */
export function studio(renderer, kertas = '#ff5fa8') {
  const s = new Scene(),
    m = (c, k = 1) => {
      const x = new MeshBasicMaterial({ color: c });
      x.color.multiplyScalar(k);
      return x;
    },
    kotak = new Mesh(
      new BoxGeometry(60, 40, 60),
      [m('#8d3560', 0.55), m('#ffd9ea', 0.75), m('#ffffff', 0.85), m(kertas, 0.8), m('#ffe9f2', 0.7), m('#c9708f', 0.5)].map((x) => {
        x.side = BackSide;
        return x;
      }),
    );
  s.add(kotak);
  const lampu = (w, h, x, y, z, k, c = '#fff') => {
    const l = new Mesh(new PlaneGeometry(w, h), m(c, k));
    l.position.set(x, y, z);
    l.lookAt(0, 0, 0);
    s.add(l);
  };
  lampu(16, 10, -14, 17, 10, 9);
  lampu(5, 26, 24, 6, 6, 5);
  lampu(26, 5, 0, 18, -14, 5.5);
  lampu(3, 18, -26, 3, -6, 4, '#ffe3cf');
  lampu(9, 3, 10, 4, 27, 3);
  s.add(new AmbientLight(0xffffff, 1));
  const p = new PMREMGenerator(renderer),
    t = p.fromScene(s, 0.018, 0.1, 200);
  p.dispose();
  s.traverse((o) => {
    if (o.isMesh) o.geometry.dispose();
  });
  return t.texture;
}
