/** Hiasan kecil yang dipakai bersama oleh rok.mjs dan ../lemari-motif.mjs: potongan SVG berpusat di (x, y). */

/** Bunga aprikot, bunga Armeniaca: lima kelopak bulat dan benang sari. */
export const bunga = (x, y, s, putar, warna, tengah = '#e98a6a') => {
  let g = '';
  for (let i = 0; i < 5; i++) g += `<ellipse cx="0" cy="-5.6" rx="4.4" ry="5" transform="rotate(${i * 72})"/>`;
  let sari = '';
  for (let i = 0; i < 5; i++) sari += `<path d="M0 0V-4.6" transform="rotate(${i * 72 + 36})"/>`;
  return `<g transform="translate(${+x.toFixed(1)} ${+y.toFixed(1)}) rotate(${putar}) scale(${s})"><g fill="${warna}" stroke="${tengah}" stroke-width=".7">${g}</g><circle r="2" fill="${tengah}"/><g stroke="${tengah}" stroke-width=".9" stroke-linecap="round">${sari}</g></g>`;
};

/** Pita simpul: dua daun, dua ekor, satu simpul. */
export const pita = (x, y, s, warna, tepi) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="${tepi}" stroke-width="${+(1.5 / s).toFixed(2)}" stroke-linejoin="round" fill="${warna}"><path d="M-3 5C-9 18 -16 30 -23 42L-12 40L-6 47C-3 33 0 18 2 6ZM3 5C9 18 16 30 23 42L12 40L6 47C3 33 0 18 -2 6Z"/><path d="M0 0C-14 -17 -36 -19 -40 -13C-43 -4 -42 9 -38 15C-28 17 -12 11 0 3ZM0 0C14 -17 36 -19 40 -13C43 -4 42 9 38 15C28 17 12 11 0 3Z"/><path d="M-9 0C-18 -4 -25 -6 -31 -5M9 0C18 -4 25 -6 31 -5M-10 5C-17 6 -23 8 -28 9M10 5C17 6 23 8 28 9" fill="none" stroke-width="${+(1 / s).toFixed(2)}" opacity=".6"/><rect x="-8" y="-7.5" width="16" height="16" rx="5"/></g>`;

const b1 = (v) => +v.toFixed(1);
/** Titik-titik berjarak sama di sepanjang garis patah `p`, dengan normalnya (kanan dari arah jalan). */
export const sebar = (p, k) => {
  const pj = p.slice(1).map((b, i) => Math.hypot(b[0] - p[i][0], b[1] - p[i][1]));
  const total = pj.reduce((a, b) => a + b, 0);
  return Array.from({ length: k + 1 }, (_, i) => {
    let s = (total * i) / k;
    let j = 0;
    while (j < pj.length - 1 && s > pj[j]) { s -= pj[j]; j += 1; }
    const [a, b] = [p[j], p[j + 1]];
    const l = pj[j] || 1;
    return [a[0] + ((b[0] - a[0]) * s) / l, a[1] + ((b[1] - a[1]) * s) / l, -(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  });
};
/** Rimpel kain di sepanjang `p`: `k` gelombang selebar `w` (negatif = ke sisi lain). c = { dasar, teduh, garis }. */
export const rimpel = (p, w, k, c, { tepi = 1.3, renda = null, mekar = 0 } = {}) => {
  const s = sebar(p, k * 2);
  const luar = s.map(([x, y, nx, ny], i) => {
    const f = w * (i % 2 ? 1.08 : 0.84);
    const m = mekar * (i / k - 1);
    return [x + nx * f + ny * m, y + ny * f - nx * m];
  });
  let bawah = `L${b1(luar.at(-1)[0])} ${b1(luar.at(-1)[1])}`;
  let bayang = '';
  let kerut = '';
  for (let i = k * 2; i > 0; i -= 2) {
    const [a, t, b] = [luar[i], luar[i - 1], luar[i - 2]];
    bawah += `Q${b1(t[0] * 1.5 - (a[0] + b[0]) / 4)} ${b1(t[1] * 1.5 - (a[1] + b[1]) / 4)} ${b1(b[0])} ${b1(b[1])}`;
  }
  for (let i = 0; i <= k * 2; i += 2) {
    const [x, y] = s[i];
    const [u, v] = luar[i];
    const [q, r] = luar[Math.min(i + 1, k * 2)];
    bayang += `M${b1(x)} ${b1(y)}L${b1(u)} ${b1(v)}L${b1(u + (q - u) * 0.62)} ${b1(v + (r - v) * 0.62)}Z`;
    if (i && i < k * 2) kerut += `M${b1(x + (u - x) * 0.12)} ${b1(y + (v - y) * 0.12)}L${b1(u)} ${b1(v)}`;
  }
  const dalam = `M${s.map(([x, y]) => `${b1(x)} ${b1(y)}`).join('L')}`;
  const titik = renda ? s.map((_, i) => (i % 2 ? `<circle cx="${b1(s[i][0] + (luar[i][0] - s[i][0]) * 0.8)}" cy="${b1(s[i][1] + (luar[i][1] - s[i][1]) * 0.8)}" r="1.5" fill="${renda}"/>` : '')).join('') : '';
  return `<g stroke-linejoin="round"><path d="${dalam}${bawah}Z" fill="${c.dasar}"/><path d="${bayang}" fill="${c.teduh}" opacity=".75"/><path d="${kerut}" stroke="${c.garis}" stroke-width=".9" fill="none" opacity=".7"/>${titik}<path d="${dalam}${bawah}Z" fill="none" stroke="${c.garis}" stroke-width="${tepi}"/></g>`;
};
/** Mawar kecil: tiga lapis kelopak melingkar. */
export const mawar = (x, y, s, w, gelap, garis) => `<g transform="translate(${b1(x)} ${b1(y)}) scale(${s})" stroke="${garis}" stroke-width="${b1(1 / s)}" stroke-linejoin="round" fill="${w}"><path d="M0 -11C7 -13 12 -8 11 -2C15 3 11 11 4 11C-1 15 -10 12 -11 5C-15 -1 -10 -10 -4 -10Z"/><path d="M-9 -3C-7 6 5 9 10 1M-6 -8C2 -11 9 -5 6 1C4 6 -5 5 -5 -1C-4 -5 3 -5 3 -1C2 2 -1 1 -1 -1" fill="none"/><path d="M-9 -2C-7 7 5 9 10 2C9 9 1 11 -4 9C-9 7 -10 2 -9 -2Z" fill="${gelap}" stroke="none" opacity=".45"/></g>`;
