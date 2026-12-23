#!/usr/bin/env node
/**
 * Hapus serpihan rok Gaun Gothic Kelelawar yang tertinggal di luar kedua pergelangan Eli
 * (roknya sedikit lebih lebar daripada lengannya, jadi sisanya tampak seperti bayangan tangan).
 *
 *   node scripts/lemari-vroid/serpihan.cjs   → menulis ulang assets/lemari/, lalu npm run build-lemari
 *
 * Yang dihapus hanya potongan terpisah yang seluruhnya ada di dalam KOTAK. Aman dijalankan berulang.
 */
const path = require('node:path');
const sharp = require('sharp');

const DIR = path.resolve(__dirname, '../../assets/lemari');
const WARNA = ['', '-biru-muda', '-lavender', '-mint', '-pink'];
/** [kiri, atas, kanan, bawah] di kanvas web selebar 1240 piksel. */
const KOTAK = [[330, 795, 370, 880], [797, 795, 837, 880]];

/** Piksel yang lebih tipis dari ini tidak dianggap menyambung. */
const TIPIS = 40;

(async () => {
  for (const w of WARNA) {
    const file = path.join(DIR, `dress_gothic-kelelawar${w}.png`);
    const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const { width: W, height: H } = info;
    const s = W / 1240;
    const lihat = new Uint8Array(W * H);
    let hapus = 0;
    for (const kotak of KOTAK) {
      const [x0, y0, x1, y1] = kotak.map((v) => Math.round(v * s));
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        if (lihat[y * W + x] || data[(y * W + x) * 4 + 3] <= TIPIS) continue;
        const isi = [];
        const antre = [[x, y]];
        let didalam = true;
        lihat[y * W + x] = 1;
        while (antre.length) {
          const [a, b] = antre.pop();
          isi.push(b * W + a);
          if (a < x0 || a >= x1 || b < y0 || b >= y1) didalam = false;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            const c = a + dx, d = b + dy, i = d * W + c;
            if (c < 0 || d < 0 || c >= W || d >= H || lihat[i] || data[i * 4 + 3] <= TIPIS) continue;
            lihat[i] = 1;
            antre.push([c, d]);
          }
        }
        if (!didalam) continue;
        for (const i of isi) { data.fill(0, i * 4, i * 4 + 4); hapus++; }
        // tepi halusnya ikut
        for (const i of isi) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const j = i + dy * W + dx;
          if (data[j * 4 + 3] && data[j * 4 + 3] <= TIPIS) { data.fill(0, j * 4, j * 4 + 4); hapus++; }
        }
      }
    }
    if (hapus) await sharp(data, { raw: { width: W, height: H, channels: 4 } }).png().toFile(file);
    console.log(path.basename(file), hapus, 'piksel dihapus');
  }
})();
