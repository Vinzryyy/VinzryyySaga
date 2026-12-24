/* Bentuk-bentuk dasar: papan bersudut bulat, permata, pita, pipa. Satuan: sentimeter. */
import {
  BufferAttribute, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, Matrix4, Quaternion,
  SphereGeometry, Vector3,
} from 'three';

export const acakan = b => () => {
  b |= 0;
  b = b + 0x6d2b79f5 | 0;
  let t = Math.imul(b ^ b >>> 15, 1 | b);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
export const geo = (p, n, uv, i) => {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  if (n) {
    g.setAttribute('normal', new Float32BufferAttribute(n, 3));
  }
  if (uv) {
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  }
  if (i) {
    g.setIndex(i);
  }
  if (!n) {
    g.computeVertexNormals();
  }
  return g;
};

/** Garis tepi persegi bersudut bulat, dengan arah ke luar. Mulai dari kanan, berlawanan jarum jam. */
export function tepian(w, h, R, n = 12) {
  const T = [];
  for (const [cx, cy, a] of [[w / 2 - R, h / 2 - R, 0], [-w / 2 + R, h / 2 - R, 1], [-w / 2 + R, -h / 2 + R, 2], [w / 2 - R, -h / 2 + R, 3]]) {
    for (let i = 0; i <= n; i++) {
      const t = (a + i / n) * Math.PI / 2;
      const c = Math.cos(t);
      const s = Math.sin(t);
      T.push([cx + R * c, cy + R * s, c, s]);
    }
  }
  return T;
}

/** Papan w × h (bidang xy) setebal t (z dari 0 ke t), sudut R, pinggiran membulat r. cembung: tengah muka atas naik sekian. */
export function papan(w, h, t, R, r = .1, { cembung = 0, n = 12, m = 6, cincin = 8, alas = true } = {}) {
  const T = tepian(w, h, R, n);
  const N = T.length;
  const p = [];
  const nr = [];
  const uv = [];
  const ix = [];
  const baris = [];
  const kubah = (x, y) => cembung * Math.max(0, 1 - (2 * x / (w - 2 * r)) ** 2) * Math.max(0, 1 - (2 * y / (h - 2 * r)) ** 2);
  const tambah = (x, y, z, a, b, c) => {
    p.push(x, y, z);
    nr.push(a, b, c);
    uv.push(x / w + .5, y / h + .5);
    return p.length / 3 - 1;
  };
  const ring = (inset, z, s, c) => {
    const a = [];
    for (const [x, y, nx, ny] of T) {
      a.push(tambah(x - nx * inset, y - ny * inset, z, nx * c, ny * c, s));
    }
    baris.push(a);
  };
  if (alas) {
    for (let k = 0; k <= m; k++) {
      const f = -Math.PI / 2 * (1 - k / m);
      ring(r * (1 - Math.cos(f)), r + r * Math.sin(f), Math.sin(f), Math.cos(f));
    }
  } else {
    ring(0, 0, 0, 1);
  }
  for (let k = 0; k <= m; k++) {
    const f = Math.PI / 2 * k / m;
    ring(r * (1 - Math.cos(f)), t - r + r * Math.sin(f), Math.sin(f), Math.cos(f));
  }
  for (let j = 0; j + 1 < baris.length; j++) {
    for (let i = 0; i < N; i++) {
      const a = baris[j][i];
      const b = baris[j][(i + 1) % N];
      const c = baris[j + 1][i];
      const d = baris[j + 1][(i + 1) % N];
      ix.push(a, b, d, a, d, c);
    }
  }
  for (const [z, s] of alas ? [[t, 1], [0, -1]] : [[t, 1]]) {
    // tutup atas dan bawah, cincin demi cincin ke tengah
    let lalu = null;
    const q = s > 0 ? cincin : 1;
    for (let k = 0; k < q; k++) {
      const f = 1 - k / q;
      const a = T.map(([x, y, nx, ny]) => {
        const X = (x - nx * r) * f;
        const Y = (y - ny * r) * f;
        const e = .01;
        const h0 = s > 0 && k ? kubah(X, Y) : 0;
        const dx = s > 0 ? (kubah(X + e, Y) - kubah(X - e, Y)) / (2 * e) : 0;
        const dy = s > 0 ? (kubah(X, Y + e) - kubah(X, Y - e)) / (2 * e) : 0;
        const l = Math.hypot(dx, dy, 1);
        return tambah(X, Y, z + h0, -dx / l * s, -dy / l * s, s / l);
      });
      if (lalu) {
        for (let i = 0; i < N; i++) {
          const u = (i + 1) % N;
          if (s > 0) {
            ix.push(lalu[i], lalu[u], a[u], lalu[i], a[u], a[i]);
          } else {
            ix.push(lalu[i], a[u], lalu[u], lalu[i], a[i], a[u]);
          }
        }
      }
      lalu = a;
    }
    const c = tambah(0, 0, z + (s > 0 ? cembung : 0), 0, 0, s);
    for (let i = 0; i < N; i++) {
      if (s > 0) {
        ix.push(lalu[i], lalu[(i + 1) % N], c);
      } else {
        ix.push(lalu[(i + 1) % N], lalu[i], c);
      }
    }
  }
  return geo(p, nr, uv, ix);
}

/** Permata tempel (flatback): meja segi delapan, delapan bintang, delapan layang-layang, enam belas muka bawah. Tinggi H, jari-jari 1, atasnya +y. */
export const H_PERMATA = .62;

export function permata(H = H_PERMATA) {
  const p = [];
  const n = [];
  const q = (r, a, y) => new Vector3(r * Math.cos(a), y * H, r * Math.sin(a));
  const A = Math.PI / 4;
  const T = [...Array(8)].map((_, i) => q(.52, A * i, 1));
  const M = [...Array(8)].map((_, i) => q(.815, A * (i + .5), .63));
  const G = [...Array(16)].map((_, i) => q(1, A / 2 * i, .17));
  const D = [...Array(16)].map((_, i) => q(1, A / 2 * i, 0));
  const a = new Vector3();
  const b = new Vector3();
  const segi = (x, y, z) => {
    a.subVectors(y, x);
    b.subVectors(z, x);
    a.cross(b).normalize();
    if (a.y < -.01 || Math.abs(a.y) < .2 && a.x * x.x + a.z * x.z < 0) {
      [y, z] = [z, y];
      a.negate();
    }
    for (const v of [x, y, z]) {
      p.push(v.x, v.y, v.z);
      n.push(a.x, a.y, a.z);
    }
  };
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    const k = (i + 7) % 8;
    segi(q(0, 0, 1), T[i], T[j]);
    segi(T[i], T[j], M[i]);
    segi(T[i], M[k], G[2 * i]);
    segi(T[i], G[2 * i], M[i]);
    segi(M[i], G[2 * i], G[2 * i + 1]);
    segi(M[i], G[2 * i + 1], G[(2 * i + 2) % 16]);
  }
  for (let i = 0; i < 16; i++) {
    const j = (i + 1) % 16;
    segi(G[i], G[j], D[i]);
    segi(G[j], D[j], D[i]);
  }
  return geo(p, n);
}

/** Arah tiap muka yang bisa berkilat, untuk menghitung bintang cahaya. */
export const MUKA = (() => {
  const H = H_PERMATA;
  const A = Math.PI / 4;
  const o = [[0, 1, 0]];
  const q = (r, a, y) => new Vector3(r * Math.cos(a), y * H, r * Math.sin(a));
  for (let i = 0; i < 8; i++) {
    const n = q(.52, A * (i + 1), 1).sub(q(.52, A * i, 1)).cross(q(.815, A * (i + .5), .63).sub(q(.52, A * i, 1))).normalize();
    if (n.y < 0) {
      n.negate();
    }
    o.push(n.toArray());
  }
  return o;
})();

/** Gabung beberapa geometri jadi satu. */
export function satukan(L) {
  const p = [];
  const n = [];
  const uv = [];
  const ix = [];
  let o = 0;
  for (const [g, M] of L) {
    const h = M ? g.clone().applyMatrix4(M) : g;
    const a = h.attributes;
    p.push(...a.position.array);
    n.push(...a.normal.array);
    if (a.uv) {
      uv.push(...a.uv.array);
    } else {
      for (let i = 0; i < a.position.count; i++) {
        uv.push(0, 0);
      }
    }
    if (h.index) {
      for (const k of h.index.array) {
        ix.push(k + o);
      }
    } else {
      for (let i = 0; i < a.position.count; i++) {
        ix.push(i + o);
      }
    }
    o += a.position.count;
  }
  return geo(p, n, uv, ix);
}
export const taruh = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => {
  const M = new Matrix4();
  const q = new Quaternion();
  const X = new Quaternion();
  q.setFromAxisAngle(new Vector3(0, 1, 0), ry);
  X.setFromAxisAngle(new Vector3(1, 0, 0), rx);
  q.multiply(X);
  X.setFromAxisAngle(new Vector3(0, 0, 1), rz);
  q.multiply(X);
  return M.compose(new Vector3(x, y, z), q, Array.isArray(s) ? new Vector3(...s) : new Vector3(s, s, s));
};

const PI = Math.PI;
const halus = (a, b, x) => {
  x = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

/** Kisi (n+1) x (m+1) titik jadi satu permukaan. f(u, v) mengembalikan [x, y, z] dan boleh warna [r, g, b]. */
export function kisi(n, m, f, { uv = (u, v) => [u, v], tutup = false, balik = false } = {}) {
  const p = [];
  const t = [];
  const w = [];
  const ix = [];
  for (let j = 0; j <= m; j++) {
    for (let i = 0; i <= n; i++) {
      const q = f(i / n, j / m);
      p.push(q[0], q[1], q[2]);
      t.push(...uv(i / n, j / m));
      if (q[3]) {
        w.push(...q[3]);
      }
    }
  }
  for (let j = 0; j < m; j++) {
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i;
      const b = a + 1;
      const c = a + n + 1;
      const d = c + 1;
      if (balik) {
        ix.push(a, b, c, b, d, c);
      } else {
        ix.push(a, c, b, b, c, d);
      }
    }
  }
  const g = geo(p, null, t, ix);
  if (w.length) {
    g.setAttribute('color', new BufferAttribute(new Float32Array(w), 3));
  }
  if (tutup) {
    const N = g.attributes.normal;
    for (let j = 0; j <= m; j++) {
      const a = j * (n + 1);
      const b = a + n;
      const x = N.getX(a) + N.getX(b);
      const y = N.getY(a) + N.getY(b);
      const z = N.getZ(a) + N.getZ(b);
      const l = Math.hypot(x, y, z) || 1;
      N.setXYZ(a, x / l, y / l, z / l);
      N.setXYZ(b, x / l, y / l, z / l);
    }
  }
  return g;
}

/** Gabung geometri berwarna. L: [[geometri, Matrix4?, warna hex?], ...] */
export function campur(L) {
  const o = satukan(L.map(([g, M]) => [g, M]));
  const w = [];
  const c = new Color();
  for (const [g,, h] of L) {
    const n = g.attributes.position.count;
    const a = g.attributes.color;
    if (h) {
      c.set(h);
    } else {
      c.setRGB(1, 1, 1);
    }
    for (let i = 0; i < n; i++) {
      if (a) {
        w.push(a.getX(i) * c.r, a.getY(i) * c.g, a.getZ(i) * c.b);
      } else {
        w.push(c.r, c.g, c.b);
      }
    }
  }
  o.setAttribute('color', new BufferAttribute(new Float32Array(w), 3));
  return o;
}
const rgb = h => new Color(h).toArray();
const antara = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);

/** Sisik: kipas kerang kecil, pangkal di z = 0, ujung bulat di z = 1, lebarnya 1. */
export function sisik({ n = 30, m = 10, rusuk = 5 } = {}) {
  const A = 1.02;
  const f = (u, v) => {
    const a = (u * 2 - 1) * A;
    const r = Math.min(1, v * 1.12);
    const t = Math.max(0, v * 1.12 - 1) / .12;
    const R = 1 + .018 * Math.cos(a / A * PI * rusuk);
    const x = Math.sin(a) * r * R * .60;
    const z = Math.cos(a) * r * R;
    const tepi = Math.sqrt(Math.max(0, 1 - Math.pow(r, 7)));
    const rs = .030 * Math.pow(r, .8) * Math.cos(a / A * PI * rusuk) * tepi;
    return [x, .055 + .105 * Math.sin(Math.min(1, r * 1.25) * PI * .62) * tepi * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), 6))) + rs - t * .075, z];
  };
  return kisi(n, m, f);
}

/** Sirip ekor berbentuk pita: dua cuping dengan rusuk seperti kipas. Pangkal di titik nol, membuka ke arah +z. */
export function sirip({ R = 3.5, takik = .42, sudut = 1.16, n = 64, m = 26 } = {}) {
  const T = [];
  for (const s of [-1, 1]) {
    T.push([kisi(n, m, (u, v) => {
      const e = halus(0, .72, u);
      const rr = R * (takik + (1 - takik) * e) * (1 - .10 * halus(.86, 1, u)) * (1 + .020 * Math.cos(u * PI * 18));
      const th = .05 + (sudut - .05) * Math.pow(u, .86);
      const ex = Math.sin(th) * rr;
      const ez = Math.cos(th) * rr;
      const r = v;
      const b = r * (1 - r);
      const luar = Math.pow(u, 1.6) * .62 * b;
      const dalam = Math.pow(1 - u, 2) * .20 * b;
      const x = ex * r + luar * .9 - dalam * .2 + .20 * Math.min(1, u * 3) * (1 - r);
      const z = ez * r - luar * 1.5 + dalam;
      const rusuk = Math.cos(u * PI * 18);
      const y = .050 * rusuk * Math.min(1, r * 3) * (1 - .35 * r) + .15 * r * r * Math.sin(u * 15 + 1.1) + .62 * r * r * Math.pow(u, 1.5) - .10 * r * (1 - u) + .26 * (1 - r) * (1 - r) * Math.cos(u * 1.4);
      return [x * s, y, z];
    }, {
      uv: (u, v) => [.5 + s * Math.sin(.05 + 1.11 * u) * v * .55, Math.cos(.05 + 1.11 * u) * v * .55],
      balik: s < 0
    })]);
  }
  return satukan(T);
}

/** Garis tepi sirip, untuk deretan mutiara. */
export function tepiSirip(jumlah, { R = 3.5, takik = .42, sudut = 1.16 } = {}) {
  const L = [];
  for (const s of [-1, 1]) {
    const T = [];
    for (let i = 0; i <= 200; i++) {
      const u = i / 200;
      const e = halus(0, .72, u);
      const rr = R * (takik + (1 - takik) * e) * (1 - .10 * halus(.86, 1, u));
      const th = .05 + (sudut - .05) * Math.pow(u, .86);
      T.push([Math.sin(th) * rr * s, .15 * Math.sin(u * 15 + 1.1) + .62 * Math.pow(u, 1.5) - .10 * (1 - u), Math.cos(th) * rr]);
    }
    let l = 0;
    const J = [0];
    for (let i = 1; i < T.length; i++) {
      J.push(l += Math.hypot(T[i][0] - T[i - 1][0], T[i][1] - T[i - 1][1], T[i][2] - T[i - 1][2]));
    }
    const n = Math.round(jumlah / 2);
    let k = 0;
    for (let i = 0; i < n; i++) {
      const t = l * (i + .5) / n;
      while (J[k] < t) {
        k++;
      }
      L.push(T[k]);
    }
  }
  return L;
}

/** Kerang simping: pangkal di z = 0, terbuka ke +z, lebar kira-kira 2. */
export function kerang(w1 = '#ff8fc4', w2 = '#fff4ec', rusuk = 9) {
  const A = 1.26;
  const a1 = rgb(w1);
  const a2 = rgb(w2);
  const badan = kisi(rusuk * 8, 16, (u, v) => {
    const a = (u * 2 - 1) * A;
    const r = Math.min(1, v * 1.08);
    const t = Math.max(0, v * 1.08 - 1) / .08;
    const c = Math.cos(a / A * PI * rusuk);
    const R = (1 - .16 * Math.pow(Math.abs(u * 2 - 1), 3)) * (1 + .030 * c * r);
    const tepi = Math.sqrt(Math.max(0, 1 - Math.pow(r, 5)));
    const y = .02 + .46 * Math.sin(Math.pow(r, .62) * PI * .86) * Math.sqrt(Math.max(.02, 1 - Math.pow(Math.abs(u * 2 - 1), 4))) + .055 * c * Math.pow(r, .7) * (.35 + .65 * tepi);
    return [Math.sin(a) * r * R * 1.04, y * (1 - t) + .0 * t, Math.cos(a) * r * R * 1.5 - .02, antara(a2, a1, Math.min(1, .16 + .84 * Math.pow(r, 1.3) * (.62 + .38 * Math.sin(r * 21)) * (.72 - .28 * c)))];
  });
  const kuping = papan(.62, .20, .12, .05, .04, { n: 4, m: 3, cincin: 2 }).rotateX(-PI / 2);
  return campur([[badan], [kuping, taruh(0, .02, .05), w2]]);
}

export function bintangLaut(w1 = '#ffa14a', w2 = '#ffd9a6') {
  const a1 = rgb(w1);
  const a2 = rgb(w2);
  const r = t => .34 + .66 * Math.pow(.5 + .5 * Math.cos(5 * t), 1.55);
  const f = kisi(80, 12, (u, v) => {
    const t = u * 2 * PI;
    const q = v;
    const R = r(t);
    const k = .5 + .5 * Math.cos(5 * t);
    return [Math.sin(t) * R * q, .34 * Math.sqrt(Math.max(0, 1 - Math.pow(q, 2.4))) * (.42 + .58 * (1 - q)) * (.65 + .35 * k) + .035 * Math.pow(k, 6) * q * (1 - q) * 4, Math.cos(t) * R * q, antara(a2, a1, Math.min(1, .25 + q * .9))];
  }, { tutup: true });
  const L = [[f]];
  const b = new SphereGeometry(1, 8, 6);
  for (let k = 0; k < 5; k++) {
    for (let i = 1; i < 6; i++) {
      const t = k * 2 * PI / 5;
      const q = i / 6.4;
      L.push([b, taruh(Math.sin(t) * q, .34 * Math.sqrt(Math.max(0, 1 - Math.pow(q, 2.4))) * (.42 + .58 * (1 - q)) + .035 * 4 * q * (1 - q), Math.cos(t) * q, 0, 0, 0, .052 - .005 * i), '#fff6ea']);
    }
  }
  return campur(L);
}

/** Keong runcing: berdiri, alas di y = 0, ujung di y = 2. */
export function keong(w1 = '#a98cff', w2 = '#fff1f7', putaran = 5.2) {
  const a1 = rgb(w1);
  const a2 = rgb(w2);
  return kisi(48, 90, (u, v) => {
    const t = u * 2 * PI;
    const s = putaran * Math.pow(v, .82) + u;
    const g = Math.abs(Math.sin(PI * s));
    const R = .62 * Math.pow(1 - v, .92) * (.78 + .30 * Math.pow(g, .7)) + .012;
    return [Math.cos(t) * R, v * 2, -Math.sin(t) * R, antara(a1, a2, Math.pow(g, 1.4))];
  }, { tutup: true, balik: true });
}

/** Krim busa dari spuit bintang: jari-jari r, tinggi h. */
export function krim(r = .6, h = 1.1, gigi = 7, putar = 1.9) {
  return kisi(gigi * 10, 34, (u, v) => {
    const t = u * 2 * PI;
    const lapis = .5 + .5 * Math.cos(v * PI * 2 * 2.6 - .4);
    const prof = v < .06 ? .72 + .28 * Math.sqrt(v / .06) : Math.pow(Math.max(0, 1 - (v - .06) / .94), .74);
    const R = r * prof * (.90 + .10 * lapis);
    const k = Math.cos(gigi * (t + v * putar * 2.4));
    const g = Math.pow(.5 + .5 * k, .62);
    const q = R * (.70 + .30 * g);
    const a = .62 + .38 * Math.pow(g, .8);
    const lekuk = .10 * Math.pow(v, 6);
    return [Math.cos(t) * q + lekuk * r * 2, h * v, -Math.sin(t) * q, [a * .985, a * .99 + .004, Math.min(1, a * .97 + .035)]];
  }, { tutup: true, balik: true });
}

/** Kembang sepatu lima kelopak, menghadap +y. */
export function kembangSepatu(w1 = '#ff2f86', w2 = '#ffb3d6') {
  const a1 = rgb(w1);
  const a2 = rgb(w2);
  const a3 = rgb('#8f0b45');
  const a4 = rgb('#d3146a');
  const L = [];
  const k = kisi(26, 22, (u, v) => {
    const x = u * 2 - 1;
    const w = .08 + .56 * Math.pow(Math.sin(Math.min(1, v * 1.04) * PI * .62), 1.15) * (1 - .30 * halus(.80, 1, v));
    const z = .08 + 1.16 * v - .16 * x * x * v;
    const lipat = Math.exp(-x * x * 26);
    const y = .08 + .46 * Math.sin(v * PI * .60) - .46 * v * v + .13 * x * x * v - .045 * lipat * v + .075 * v * v * Math.sin(x * 8 + 1) + .03 * Math.sin(x * 15 + v * 5) * v * v;
    const urat = Math.pow(.5 + .5 * Math.cos(x * 17 / (.35 + v)), 5) * (1 - v) * .8;
    const c = v < .34 ? antara(a3, a1, halus(.10, .34, v)) : antara(a1, a2, halus(.80, 1.02, v + .10 * Math.pow(Math.abs(x), 3)));
    return [x * w, y, z, antara(c, a4, Math.min(1, urat + .55 * lipat * (1 - v * .7)))];
  });
  for (let i = 0; i < 5; i++) {
    L.push([k, taruh(0, .030 * (i % 2) + .010 * i, 0, .05 * (i % 2 ? 1 : -1), i * 2 * PI / 5 + .1, .10)]);
  }
  L.push([new CylinderGeometry(.045, .065, 1.0, 10), taruh(0, .62, .10, .22, 0, 0), '#ffc9de']);
  const b = new SphereGeometry(1, 8, 6);
  const a = acakan(3);
  for (let i = 0; i < 26; i++) {
    const h = .62 + .46 * a();
    const t = a() * 6.28;
    L.push([b, taruh(Math.cos(t) * .11, h, .10 + (h - .62) * .22 + Math.sin(t) * .11, 0, 0, 0, .040), '#ffb319']);
  }
  for (let i = 0; i < 5; i++) {
    L.push([b, taruh(Math.cos(i * 1.256) * .06, 1.15, .235 + Math.sin(i * 1.256) * .06, 0, 0, 0, .052), '#d3104f']);
  }
  return campur(L);
}

/** Jumlah sisik tiap baris supaya totalnya pas n. Pola dasarnya 51; selisihnya ditambah atau dikurangi mulai dari ujung ekor. */
export function barisSisik(n) {
  const b = [6, 5, 6, 5, 6, 5, 4, 5, 4, 3, 2];
  let i = b.length - 1;
  let d = n - b.reduce((a, x) => a + x, 0);
  while (d) {
    if (d > 0) {
      b[i]++;
      d--;
    } else if (b[i] > 1) {
      b[i]--;
      d++;
    }
    i = i ? i - 1 : b.length - 1;
  }
  return b;
}

/** Ekor di atas tutup HP. alas(x, z): tinggi muka tutup. Mengembalikan badan ekor, letak sisik per show, dan letak siripnya. */
export function ekor({ alas, z0 = 3.42, z1 = 9.55, baris = barisSisik(51) }) {
  const cx = t => {
    t = Math.max(0, t);
    return -.44 * Math.sin(PI * 1.72 * t) * Math.pow(t, .7) + .06 * Math.pow(t, 2.4);
  };
  const cz = t => z0 + (z1 - z0) * t;
  const w = t => (1.84 + .24 * Math.sin(Math.max(0, Math.min(1, t * 2.4)) * PI)) * (1 - .87 * halus(.10, 1.08, t)) + .14;
  const h = t => .98 - .52 * halus(.15, 1, t);
  const arah = t => {
    const e = .004;
    const x = cx(t + e) - cx(t - e);
    const z = cz(t + e) - cz(t - e);
    const l = Math.hypot(x, z);
    return [x / l, z / l];
  };
  const P = (t, f, tebal = 1) => {
    const [dx, dz] = arah(t);
    const c = Math.cos(f);
    const s = Math.sin(f);
    const W = w(t) * tebal;
    const x = cx(t) + dz * c * W;
    const z = cz(t) - dx * c * W;
    const ya = alas(cx(t), cz(t));
    return [x, ya - .06 + h(t) * tebal * Math.pow(Math.max(0, s), .82), z];
  };
  const badan = kisi(30, 60, (u, v) => P(v, PI * u), { balik: true });
  const S = [];
  const n1 = new Vector3();
  const n2 = new Vector3();
  const n3 = new Vector3();
  const M = new Matrix4();
  const L = baris.length;
  baris.forEach((jml, b) => {
    const t = .93 * (b + .02) / L;
    const dt = .93 / L; // sudut diratakan menurut panjang busur
    const J = [0];
    let lama = P(t, 0);
    for (let i = 1; i <= 120; i++) {
      const q = P(t, PI * i / 120);
      J.push(J[i - 1] + Math.hypot(q[0] - lama[0], q[1] - lama[1], q[2] - lama[2]));
      lama = q;
    }
    const pj = J[120];
    const pad = .05 * pj;
    const lebar = (pj - 2 * pad) / jml;
    for (let k = 0; k < jml; k++) {
      const l = pj - pad - (k + .5) * lebar;
      let i = 0;
      while (J[i] < l) {
        i++;
      }
      const f = PI * i / 120;
      const o = P(t, f);
      const a = P(t + .01, f);
      const d = P(t, f + .02);
      n1.set(a[0] - o[0], a[1] - o[1], a[2] - o[2]).normalize();
      n2.set(d[0] - o[0], d[1] - o[1], d[2] - o[2]).normalize();
      n3.crossVectors(n2, n1).normalize();
      if (n3.y < 0) {
        n3.negate();
      }
      const x = new Vector3().crossVectors(n3, n1).normalize();
      M.makeBasis(x, n3, n1);
      const q = new Quaternion().setFromRotationMatrix(M).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -.20));
      S.push({
        p: [o[0], o[1] - .015, o[2]],
        q,
        lebar: lebar * 1.17,
        panjang: dt * (z1 - z0) * 2.05,
        n: n3.toArray(),
        t,
        baris: b
      });
    }
  });
  const [dx, dz] = arah(1);
  const akhir = P(1, PI / 2);
  return { badan, S, pangkal: { p: akhir, putar: Math.atan2(dx, dz) }, cx, cz, w, P };
}
