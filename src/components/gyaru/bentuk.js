/* Bentuk khusus HP Gyaru: bingkai, pita kain, dan letak permatanya. Bentuk dasarnya sama dengan Wrapped (components/wrapped/bentuk.js). Satuan: sentimeter. */
import { Vector3 } from 'three';
import { acakan, geo, tepian } from '../wrapped/bentuk.js';

/** Bingkai: papan w × h berlubang w2 × h2, pinggirannya membulat. */
export function bingkai(w, h, t, R, r, w2, h2, R2, geserY = 0, n = 12, m = 6) {
  const A = tepian(w, h, R, n),
    B = tepian(w2, h2, R2, n).map(([x, y, a, b]) => [x, y + geserY, a, b]),
    N = A.length,
    p = [],
    nr = [],
    uv = [],
    ix = [],
    J = [];
  const ring = (T, f) => {
      const a = [];
      for (const q of T) {
        const [x, y, z, u, v, s] = f(q);
        p.push(x, y, z);
        nr.push(u, v, s);
        uv.push(x / w + 0.5, y / h + 0.5);
        a.push(p.length / 3 - 1);
      }
      J.push(a);
    },
    sambung = (a, b) => {
      for (let i = 0; i < N; i++) {
        const u = (i + 1) % N;
        ix.push(J[a][i], J[a][u], J[b][u], J[a][i], J[b][u], J[b][i]);
      }
    };
  ring(A, ([x, y, a, b]) => [x, y, 0, a, b, 0]);
  for (let k = 0; k <= m; k++) {
    const f = ((Math.PI / 2) * k) / m;
    ring(A, ([x, y, a, b]) => [
      x - a * r * (1 - Math.cos(f)),
      y - b * r * (1 - Math.cos(f)),
      t - r + r * Math.sin(f),
      a * Math.cos(f),
      b * Math.cos(f),
      Math.sin(f),
    ]);
  }
  for (let k = 0; k <= m; k++) sambung(k, k + 1);
  const e = 0.05;
  ring(A, ([x, y, a, b]) => [x - a * r, y - b * r, t, 0, 0, 1]);
  ring(B, ([x, y, a, b]) => [x + a * e, y + b * e, t, 0, 0, 1]);
  sambung(m + 2, m + 3);
  for (let k = 0; k <= 3; k++) {
    const f = ((Math.PI / 2) * k) / 3;
    ring(B, ([x, y, a, b]) => [
      x + a * e * (1 - Math.sin(f)),
      y + b * e * (1 - Math.sin(f)),
      t - e * (1 - Math.cos(f)),
      -a * Math.sin(f),
      -b * Math.sin(f),
      Math.cos(f),
    ]);
  }
  for (let k = 0; k < 3; k++) sambung(m + 4 + k, m + 5 + k);
  ring(B, ([x, y, a, b]) => [x, y, t - e, -a, -b, 0]);
  ring(B, ([x, y, a, b]) => [x, y, 0.02, -a, -b, 0]);
  sambung(m + 8, m + 9);
  return geo(p, nr, uv, ix);
}

/** Pita kain: garis tengah P(t), arah lebar L(t), setengah lebar w(t). */
export function kain(P, L, w, { n = 40, m = 6, ulang = 1, lipat = () => 0, ujung = 0 } = {}) {
  const p = [],
    uv = [],
    ix = [],
    a = new Vector3(),
    b = new Vector3(),
    c = new Vector3();
  let l = 0,
    lama = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      q = new Vector3(...P(t)),
      d = new Vector3(...L(t)).normalize();
    a.set(...P(Math.min(1, t + 0.004)))
      .sub(b.set(...P(Math.max(0, t - 0.004))))
      .normalize();
    c.crossVectors(a, d).normalize();
    if (lama) l += q.distanceTo(lama);
    lama = q.clone();
    for (let j = 0; j <= m; j++) {
      const s = (j / m) * 2 - 1,
        W = w(t),
        e = lipat(t, s),
        mundur = ujung * (1 - Math.abs(s)) * Math.max(0, (t - 0.86) / 0.14);
      p.push(q.x + d.x * W * s + c.x * e - a.x * mundur, q.y + d.y * W * s + c.y * e - a.y * mundur, q.z + d.z * W * s + c.z * e - a.z * mundur);
      uv.push((l - mundur) * ulang, s * W * ulang);
    }
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const k = i * (m + 1) + j;
      ix.push(k, k + m + 1, k + 1, k + 1, k + m + 1, k + m + 2);
    }
  return geo(p, null, uv, ix);
}

/** Tempat semua permata di muka luar tutup HP: dimulai dari baris teratur lalu saling mendorong sampai pas. besar = nomor yang batunya besar. */
export function susunPermata(jumlah, besar, { w, h, R, layar }) {
  const r0 = 0.161,
    r = Float64Array.from({ length: jumlah }, (_, i) => (besar.has(i) ? besar.get(i) * r0 : r0)),
    X = new Float64Array(jumlah),
    Y = new Float64Array(jumlah),
    ac = acakan(7);
  const bebas = (x, y, s) => {
    const u = Math.max(0, Math.abs(x - layar.x) - layar.w / 2 + layar.R),
      v = Math.max(0, Math.abs(y - layar.y) - layar.h / 2 + layar.R);
    return Math.hypot(u, v) - layar.R - s;
  };
  {
    // awal: baris demi baris dari atas, melewati layar kecil
    const T = [],
      d = r0 * 1.94;
    let k = 0;
    for (let y = h / 2 - r0; y > -h / 2 + r0 * 0.5; y -= d * 0.866, k++)
      for (let x = -w / 2 + r0 + ((k % 2) * d) / 2; x < w / 2 - r0 * 0.7; x += d) if (bebas(x, y, r0 * 0.5) > 0) T.push([x, y]);
    const f = (T.length - 1) / (jumlah - 1);
    for (let i = 0; i < jumlah; i++) {
      const [x, y] = T[Math.round(i * f)];
      X[i] = x + (ac() - 0.5) * 0.03;
      Y[i] = y + (ac() - 0.5) * 0.03;
    }
  }
  for (let it = 0; it < 420; it++) {
    const s = it < 380 ? 1 : 0.5,
      longgar = it < 300 ? 1.045 : 1;
    for (let i = 0; i < jumlah; i++)
      for (let j = i + 1; j < jumlah; j++) {
        const dy = Y[i] - Y[j],
          m = (r[i] + r[j]) * longgar;
        if (dy > m || dy < -m) continue;
        const dx = X[i] - X[j];
        if (dx > m || dx < -m) continue;
        const l = Math.hypot(dx, dy) || 1e-6;
        if (l >= m) continue;
        const o = ((m - l) / l) * 0.5 * s,
          a = r[j] / (r[i] + r[j]),
          b = 1 - a;
        X[i] += dx * o * 2 * a;
        Y[i] += dy * o * 2 * a;
        X[j] -= dx * o * 2 * b;
        Y[j] -= dy * o * 2 * b;
      }
    for (let i = 0; i < jumlah; i++) {
      const q = r[i],
        bx = w / 2 - q,
        by = h / 2 - q;
      X[i] = Math.max(-bx, Math.min(bx, X[i]));
      Y[i] = Math.max(-by, Math.min(by, Y[i]));
      const cx = w / 2 - R,
        cy = h / 2 - R,
        u = Math.abs(X[i]) - cx,
        v = Math.abs(Y[i]) - cy;
      if (u > 0 && v > 0) {
        const l = Math.hypot(u, v);
        if (l > R - q) {
          const f = (R - q) / l;
          X[i] = Math.sign(X[i]) * (cx + u * f);
          Y[i] = Math.sign(Y[i]) * (cy + v * f);
        }
      }
      const b = bebas(X[i], Y[i], q);
      if (b < 0) {
        const e = 0.001,
          gx = (bebas(X[i] + e, Y[i], q) - bebas(X[i] - e, Y[i], q)) / (2 * e),
          gy = (bebas(X[i], Y[i] + e, q) - bebas(X[i], Y[i] - e, q)) / (2 * e),
          l = Math.hypot(gx, gy) || 1;
        X[i] -= (gx / l) * b;
        Y[i] -= (gy / l) * b;
      }
    }
  }
  let tindih = 0;
  for (let i = 0; i < jumlah; i++) for (let j = i + 1; j < jumlah; j++) tindih = Math.max(tindih, r[i] + r[j] - Math.hypot(X[i] - X[j], Y[i] - Y[j]));
  return { X, Y, r, tindih };
}
