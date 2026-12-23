/**
 * Sepatu render VRoid dibuat untuk kaki yang lebih ramping, jadi tepi kaki Eli
 * keluar di sampingnya. Skrip ini melebarkan (dan sedikit memanjangkan) tiap
 * sepatu, baris demi baris, sampai kaki di base_body, juga dengan kaus kaki, tertutup. Aman dijalankan
 * lagi: sepatu yang sudah menutupi kakinya dibiarkan.
 *
 *   node scripts/lemari-vroid/lebar-sepatu.cjs [--cek]
 */
const { resolve } = require('node:path');
const { readdirSync } = require('node:fs');
const sharp = require('sharp');

const SRC = resolve(__dirname, '../../assets/lemari');
const W = 1240;
const H = 1754;
const TENGAH = 582; // di antara kedua kaki
// Baris pertama yang harus menutupi kaki: bot dari pergelangan, sepatu lain hanya ujungnya.
const SEPATU = [
  { awalan: 'shoes_bot-gothic', dari: 1500 },
  { awalan: 'shoes_bot-lavender', dari: 1590 },
  { awalan: 'shoes_mary-jane-hitam', dari: 1610 },
  { awalan: 'shoes_loafer-cokelat', dari: 1600 },
  { awalan: 'shoes_platform-permen', dari: 1600 },
  { awalan: 'shoes_hak-mawar-pink', dari: 1610 },
  { awalan: 'shoes_hak-permata', dari: 1615 },
  { awalan: 'shoes_hak-pita', dari: 1615 },
];
const UJUNG = 1600; // mulai bagian jari
const SISA = 2; // piksel lebih di luar garis tepi kaki

const baca = (n) => sharp(resolve(SRC, `${n}.png`)).ensureAlpha().raw().toBuffer();
const tepi = (d, y, x0, x1, batas) => {
  let l = -1;
  let r = -1;
  for (let x = x0; x < x1; x++) if (d[(y * W + x) * 4 + 3] > batas) { if (l < 0) l = x; r = x; }
  return l < 0 ? null : [l, r];
};
/** Piksel kaki di luar sepatu; bukaan di antara kedua sisinya tidak dihitung. */
const terbuka = (kaki, d, dari) => {
  let n = 0;
  for (let y = dari; y < H; y++) {
    for (const [x0, x1] of [[0, TENGAH], [TENGAH, W]]) {
      const s = tepi(d, y, x0, x1, 128);
      for (let x = x0; x < x1; x++) if (kaki[(y * W + x) * 4 + 3] > 60 && (!s || x < s[0] || x > s[1])) n++;
    }
  }
  return n;
};
/** Gambar yang ditarik ke bawah `k` kali mulai baris y0. */
const panjangkan = (d, y0, k) => {
  const out = Buffer.from(d);
  for (let y = y0; y < H; y++) {
    const s = y0 + (y - y0) / k;
    const a = Math.floor(s);
    const t = s - a;
    for (let x = 0; x < W; x++) campur(out, y * W + x, d, a * W + x, Math.min(a + 1, H - 1) * W + x, t);
  }
  return out;
};
/** Piksel antara i dan j (alpha premultiplied, supaya tepinya tidak menggelap). */
const campur = (out, o, d, i, j, t) => {
  const ai = d[i * 4 + 3] * (1 - t);
  const aj = d[j * 4 + 3] * t;
  const a = ai + aj;
  out[o * 4 + 3] = Math.round(a);
  for (let c = 0; c < 3; c++) out[o * 4 + c] = a ? Math.round((d[i * 4 + c] * ai + d[j * 4 + c] * aj) / a) : 0;
};
const halus = (v) => {
  const m = v.map((_, i) => Math.max(...v.slice(Math.max(0, i - 6), i + 7)));
  return m.map((_, i) => {
    let s = 0;
    let w = 0;
    for (let k = -14; k <= 14; k++) {
      const g = Math.exp(-(k * k) / 72);
      s += g * m[Math.min(m.length - 1, Math.max(0, i + k))];
      w += g;
    }
    return s / w;
  });
};
const lebarkan = (d, kaki, dari) => {
  const out = Buffer.from(d);
  let terbesar = 0;
  for (const [x0, x1] of [[0, TENGAH], [TENGAH, W]]) {
    const y0 = dari - 40;
    const n = 1700 - y0;
    const L = [];
    const R = [];
    const kiri = Array(n).fill(0);
    const kanan = Array(n).fill(0);
    let maks = 0;
    for (let i = 0; i < n; i++) {
      const s = tepi(d, y0 + i, x0, x1, 128);
      L[i] = s;
      if (s && y0 + i >= UJUNG) maks = Math.max(maks, s[1] - s[0]);
    }
    for (let i = 0; i < n; i++) {
      const s = L[i];
      const f = y0 + i >= dari && tepi(kaki, y0 + i, x0, x1, 40);
      if (!s || !f || (y0 + i >= UJUNG && s[1] - s[0] < maks * 0.6)) continue; // lengkung ujung sepatu tetap bulat
      kiri[i] = Math.max(0, s[0] - f[0] + SISA);
      kanan[i] = Math.max(0, f[1] - s[1] + SISA);
    }
    R[0] = halus(kiri);
    R[1] = halus(kanan);
    for (let i = 0; i < n; i++) {
      if (!L[i]) continue;
      // Tepi dirata-rata dengan baris sekitarnya, supaya hasilnya tidak bergerigi.
      const dekat = L.slice(Math.max(0, i - 3), i + 4).filter(Boolean);
      const s = [0, 1].map((k) => dekat.reduce((n, e) => n + e[k], 0) / dekat.length);
      // Baris yang menyempit di ujung sepatu dilebarkan lebih sedikit.
      const ukur = Math.min(1, (L[i][1] - L[i][0]) / (maks * 0.6));
      const a = R[0][i] * ukur;
      const b = R[1][i] * ukur;
      terbesar = Math.max(terbesar, a, b);
      if (a + b < 0.05) continue;
      const y = y0 + i;
      const skala = (s[1] - s[0]) / (s[1] - s[0] + a + b);
      for (let x = x0; x < x1; x++) {
        const asal = Math.min(x1 - 2, Math.max(x0, s[0] + (x - (s[0] - a)) * skala));
        const k = Math.floor(asal);
        campur(out, y * W + x, d, y * W + k, y * W + k + 1, asal - k);
      }
    }
  }
  return { out, terbesar };
};

(async () => {
  const kaki = await baca('base_body');
  // Kaus kaki pendek sedikit lebih besar dari kakinya, dan harus muat juga.
  const kaus = await baca('legs_kaus-kaki-putih');
  for (let i = 3; i < kaki.length; i += 4) kaki[i] = Math.max(kaki[i], kaus[i]);
  const cek = process.argv.includes('--cek');
  for (const { awalan, dari } of SEPATU) {
    for (const f of readdirSync(SRC).filter((n) => n.startsWith(awalan) && n.endsWith('.png')).sort()) {
      const nama = f.slice(0, -4);
      const d = await baca(nama);
      const sebelum = terbuka(kaki, d, dari);
      if (sebelum <= 12 || cek) {
        console.log(nama.padEnd(34), sebelum);
        continue;
      }
      let baik = null;
      for (let k = 1; k <= 1.3; k += 0.02) {
        const y0 = Math.max(dari, 1545);
        const h = lebarkan(k > 1 ? panjangkan(d, y0, k) : d, kaki, dari);
        const sisa = terbuka(kaki, h.out, dari);
        if (!baik || sisa < baik.sisa) baik = { ...h, sisa, k };
        if (sisa <= 12) break;
      }
      console.log(nama.padEnd(34), sebelum, '→', baik.sisa, `panjang ×${baik.k.toFixed(2)}`, `lebar +${baik.terbesar.toFixed(1)}`);
      await sharp(baik.out, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 9 }).toFile(resolve(SRC, f));
    }
  }
})();
