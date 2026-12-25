/* Bahan: motif macan, bulu, layar, tuts, dan ruang studio untuk pantulan. Semua digambar di sini, tidak ada gambar luar. */
import {
  AmbientLight, BackSide, BoxGeometry, CanvasTexture, ClampToEdgeWrapping, LinearFilter,
  LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry, PMREMGenerator, RepeatWrapping, Scene,
  SphereGeometry, SRGBColorSpace,
} from 'three';
import { acakan } from './bentuk.js';

// iPhone dengan iOS 15 belum punya roundRect
const pena = globalThis.CanvasRenderingContext2D?.prototype;
if (pena && !pena.roundRect) {
  pena.roundRect = function kotakBulat(x, y, w, h, r = 0) {
    const j = Math.min(+r || 0, w / 2, h / 2);
    this.moveTo(x + j, y);
    this.arcTo(x + w, y, x + w, y + h, j);
    this.arcTo(x + w, y + h, x, y + h, j);
    this.arcTo(x, y + h, x, y, j);
    this.arcTo(x, y, x + w, y, j);
    this.closePath();
  };
}

export const kanvas = (w, h) => {
  const k = document.createElement('canvas');
  k.width = w;
  k.height = h;
  return [k, k.getContext('2d')];
};
export const tekstur = (k, { warna = true, ulang = false, aniso = 8 } = {}) => {
  const t = new CanvasTexture(k);
  if (warna) {
    t.colorSpace = SRGBColorSpace;
  }
  t.wrapS = t.wrapT = ulang ? RepeatWrapping : ClampToEdgeWrapping;
  t.anisotropy = aniso;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  return t;
};

/** Motif macan yang bisa diulang ke segala arah: roset yang garisnya putus-putus dan tebal tipis, dengan bintik kecil di selanya. */
export function macan({
  n = 1024,
  dasar = '#f6e2d6',
  isi = '#c99672',
  bintik = '#1d0d0f',
  jumlah = 128,
  benih = 5,
  besar = 1
} = {}) {
  const [k, c] = kanvas(n, n);
  const a = acakan(benih);
  const T = [];
  c.fillStyle = dasar;
  c.fillRect(0, 0, n, n);
  const ulang = (x, y, r, f) => {
    for (const dx of [-n, 0, n]) {
      for (const dy of [-n, 0, n]) {
        if (x + dx < -r || x + dx > n + r || y + dy < -r || y + dy > n + r) {
          continue;
        }
        c.save();
        c.translate(x + dx, y + dy);
        f();
        c.restore();
      }
    }
  };
  for (let i = 0; i < 420; i++) {
    const x = a() * n;
    const y = a() * n;
    const w = 24 + a() * 60;
    const h = 6 + a() * 12;
    const t = a() * 3;
    const z = a() < .5;
    ulang(x, y, 90, () => {
      c.globalAlpha = .07;
      c.fillStyle = z ? '#ffffff' : isi;
      c.beginPath();
      c.ellipse(0, 0, w, h, t, 0, 7);
      c.fill();
    });
  }
  const jauh = (x, y) => T.reduce((m, [u, v, q]) => {
    let dx = Math.abs(x - u);
    let dy = Math.abs(y - v);
    dx = Math.min(dx, n - dx);
    dy = Math.min(dy, n - dy);
    return Math.min(m, Math.hypot(dx, dy) / q);
  }, 1e9);
  while (T.length < jumlah) {
    const kecil = T.length > jumlah * .66;
    const q = kecil ? .62 : .84 + .32 * a();
    let p;
    let d = -1;
    for (let i = 0; i < 40; i++) {
      const x = a() * n;
      const y = a() * n;
      const e = jauh(x, y);
      if (e > d) {
        d = e;
        p = [x, y, q, kecil];
      }
    }
    T.push(p);
  }
  const R0 = n / Math.sqrt(jumlah * .74) * .335 * besar;
  for (const [x, y, q, kecil] of T) {
    const r = R0 * q * (kecil ? .46 : 1);
    const f = Array.from({ length: 6 }, () => a() * 6.283);
    const lonjong = .80 + .34 * a();
    const putar = a() * 3.14;
    const tepi = t => r * (1 + .13 * Math.sin(2 * t + f[0]) + .10 * Math.sin(3 * t + f[1]) + .07 * Math.sin(5 * t + f[2]));
    const di = (t, m = 1) => [Math.cos(t) * tepi(t) * m * lonjong, Math.sin(t) * tepi(t) * m / lonjong];
    const ruas = kecil ? 0 : 2 + Math.floor(a() * 2.4);
    const L = [];
    let t0 = a() * 6.283;
    for (let i = 0; i < ruas; i++) {
      const u = 6.283 / ruas * (.80 + .40 * a());
      const s = .42 + .42 * a();
      L.push([t0, Math.max(.7, u - s), a() * 6.28, .30 + .15 * a()]);
      t0 += u;
    }
    ulang(x, y, r * 2, () => {
      c.rotate(putar);
      if (kecil) {
        c.fillStyle = bintik;
        c.beginPath();
        for (let i = 0; i <= 28; i++) {
          const [u, v] = di(i / 28 * 6.283);
          if (i) {
            c.lineTo(u, v);
          } else {
            c.moveTo(u, v);
          }
        }
        c.fill();
        return;
      }
      c.fillStyle = isi;
      c.beginPath();
      for (let i = 0; i <= 40; i++) {
        const [u, v] = di(i / 40 * 6.283, .93);
        if (i) {
          c.lineTo(u, v);
        } else {
          c.moveTo(u, v);
        }
      }
      c.fill();
      c.fillStyle = bintik;
      for (const [m, l, g, w] of L) {
        for (let i = 0; i <= 46; i++) {
          const e = i / 46;
          const t = m + l * e;
          const [u, v] = di(t, .98);
          const z = r * w * (.34 + .66 * Math.pow(Math.sin(Math.PI * (.06 + .88 * e)), .7)) * (1 + .22 * Math.sin(e * 9 + g));
          c.beginPath();
          c.arc(u, v, z * .62, 0, 7);
          c.fill();
        }
      }
    });
  }
  return k;
}

export const TINTA = '#06303c';
export const SINGKAT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const macanToska = () => macan({ dasar: '#7fe9df', isi: '#ff8fc6', bintik: '#0a4a58', jumlah: 116, benih: 8 });
export const macanSirip = () => macan({ dasar: '#58dcd4', isi: '#ff9fd0', bintik: '#0b5364', jumlah: 92, benih: 21, besar: 1.04 });

/** Dua belas tuts = dua belas bulan. 5 x 4 petak, masing-masing 320 x 256. */
export function petaTuts() {
  const [k, c] = kanvas(1600, 1024);
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, 1600, 1024);
  c.fillStyle = TINTA;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].forEach((t, i) => {
    const x = i % 5 * 320;
    const y = Math.floor(i / 5) * 256;
    c.font = "800 118px 'Mona 100', 'Mona Sans', sans-serif";
    c.fillText(t, x + 84, t === '*' ? y + 158 : y + 134);
    c.font = "760 76px 'Mona 100', 'Mona Sans', sans-serif";
    c.fillText(SINGKAT[i], x + 210, y + 138);
  });
  const g = (i, f) => {
    c.save();
    c.translate(i % 5 * 320 + 160, Math.floor(i / 5) * 256 + 128);
    f();
    c.restore();
  };
  c.lineCap = 'round';
  for (const [i, w] of [[12, '#12a386'], [13, '#e2336f']]) {
    g(i, () => {
      c.strokeStyle = w;
      c.lineWidth = 30;
      c.beginPath();
      if (i === 12) {
        c.arc(0, 40, 62, 3.5, 5.92);
      } else {
        c.arc(0, 62, 74, 3.75, 5.67);
      }
      c.stroke();
    });
  }
  g(14, () => {
    c.fillStyle = '#ff4f9e';
    c.beginPath();
    c.moveTo(0, 62);
    c.bezierCurveTo(-110, -20, -60, -92, 0, -40);
    c.bezierCurveTo(60, -92, 110, -20, 0, 62);
    c.fill();
  });
  g(15, () => {
    c.strokeStyle = TINTA;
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

/** Ruang pantulan: jendela langit di atas air, dinding toska, pasir merah muda, dan beberapa lampu. */
export function studioAir(R) {
  const s = new Scene();
  const m = (c, k = 1) => {
    const x = new MeshBasicMaterial({ color: c });
    x.color.multiplyScalar(k);
    return x;
  };
  s.add(new Mesh(new BoxGeometry(60, 44, 60), [m('#4fc6d8', .62), m('#d8a7ff', .72), m('#d6fbff', .95), m('#ffa3c9', .85), m('#9af0e6', .72), m('#5b7fd6', .55)].map(x => {
    x.side = BackSide;
    return x;
  })));
  const lampu = (w, h, x, y, z, k, c = '#fff') => {
    const l = new Mesh(new PlaneGeometry(w, h), m(c, k));
    l.position.set(x, y, z);
    l.lookAt(0, 0, 0);
    s.add(l);
  };
  lampu(15, 10, -14, 18, 10, 9);
  lampu(5, 26, 24, 6, 6, 4.6, '#eafcff');
  lampu(26, 5, 0, 19, -14, 5.2);
  lampu(3, 20, -26, 3, -6, 4.2, '#ffd3ea');
  lampu(9, 3, 10, 4, 27, 3, '#fff0d8');
  lampu(4, 12, -20, 2, 20, 2.4, '#ffc58f');
  for (let i = 0; i < 9; i++) {
    const l = new Mesh(new SphereGeometry(.9, 10, 8), m('#ffffff', 14));
    l.position.set(Math.cos(i * 2.4) * 19, 12 + i * 37 % 9, Math.sin(i * 2.4) * 19);
    s.add(l);
  }
  s.add(new AmbientLight(0xffffff, 1));
  const p = new PMREMGenerator(R);
  const t = p.fromScene(s, .012, .1, 200);
  p.dispose();
  s.traverse(o => {
    if (o.isMesh) {
      o.geometry.dispose();
    }
  });
  return t.texture;
}
