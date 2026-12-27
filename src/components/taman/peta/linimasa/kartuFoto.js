/** Foto dari peron sebagai gambar yang bisa disimpan: satu kartu, atau selembar penuh. */
import { CAPS } from './capStasiun';
import { CAHAYA, FOTO_H, FOTO_W, JUMLAH_FOTO, fotoTerbaru, jumlahFoto } from './fotoRel';

const SERIF = '"Fraunces Variable", Georgia, serif';
const SANS = '"Plus Jakarta Sans", system-ui, sans-serif';
const TINTA = '#3a2418';
const NAMA = Object.fromEntries(CAPS.map((c) => [c.id, c.name]));
const tanggal = (iso) => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
export const judulFoto = (f) => NAMA[f.id];
export const ketFoto = (f) => `${CAHAYA.find((c) => c.id === f.cahaya).nama}, ${tanggal(f.at)}`;

const muatGambar = (url) =>
  new Promise((ok, gagal) => {
    const g = new Image();
    g.onload = () => ok(g);
    g.onerror = () => gagal(new Error('foto tidak terbaca'));
    g.src = url;
  });
async function kanvas(w, h) {
  await document.fonts?.ready;
  const el = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const c = el.getContext('2d');
  c.fillStyle = '#e9d9b6';
  c.fillRect(0, 0, w, h);
  c.textAlign = 'center';
  return [el, c];
}
/** Kertas foto putih dengan bayangan tipis. */
function kertas(c, x, y, w, h) {
  c.save();
  c.shadowColor = 'rgba(58,36,24,.35)';
  c.shadowBlur = 24;
  c.shadowOffsetY = 8;
  c.fillStyle = '#fffaf0';
  c.fillRect(x, y, w, h);
  c.restore();
}
const tulis = (c, teks, x, y, font, warna = TINTA) => {
  c.font = font;
  c.fillStyle = warna;
  c.fillText(teks, x, y);
};
const jadi = (el) => new Promise((ok, gagal) => el.toBlob((b) => (b ? ok(b) : gagal(new Error('gambar kosong'))), 'image/jpeg', 0.92));

export async function kartuFoto(f) {
  const g = await muatGambar(f.url);
  const [el, c] = await kanvas(1080, 1000);
  kertas(c, 40, 40, 1000, 860);
  c.drawImage(g, 0, 0, FOTO_W, FOTO_H, 70, 70, 940, (940 * FOTO_H) / FOTO_W);
  tulis(c, judulFoto(f), 540, 788, `600 60px ${SERIF}`);
  tulis(c, ketFoto(f), 540, 846, `400 30px ${SANS}`);
  tulis(c, 'Kereta Kenangan di Armeniaca Town. Karya penggemar, bukan barang resmi.', 540, 958, `400 24px ${SANS}`);
  return jadi(el);
}

/** Tujuh stasiun, masing-masing foto terbarunya. */
export async function lembarFoto(foto) {
  const W = 1080;
  const kolom = 486;
  const tinggi = 392;
  const [el, c] = await kanvas(W, 1920);
  tulis(c, 'Kereta Kenangan', W / 2, 122, `600 76px ${SERIF}`);
  tulis(c, `${jumlahFoto(foto)} dari ${JUMLAH_FOTO} foto terkumpul`, W / 2, 176, `400 32px ${SANS}`);
  for (const [i, cap] of CAPS.entries()) {
    const x = i === CAPS.length - 1 ? (W - kolom) / 2 : 36 + (i % 2) * (kolom + 36);
    const y = 218 + Math.floor(i / 2) * (tinggi + 22);
    const f = fotoTerbaru(cap.id, foto);
    if (f) {
      kertas(c, x, y, kolom, tinggi);
      c.drawImage(await muatGambar(f.url), x + 14, y + 14, kolom - 28, ((kolom - 28) * FOTO_H) / FOTO_W);
    } else {
      c.strokeStyle = 'rgba(58,36,24,.4)';
      c.lineWidth = 3;
      c.setLineDash([12, 10]);
      c.strokeRect(x + 2, y + 2, kolom - 4, tinggi - 4);
      c.setLineDash([]);
      tulis(c, 'Belum ada foto', x + kolom / 2, y + 176, `400 26px ${SANS}`, 'rgba(58,36,24,.75)');
    }
    tulis(c, cap.name, x + kolom / 2, y + tinggi - 20, `600 30px ${SERIF}`);
  }
  tulis(c, 'Armeniaca Town. Karya penggemar, bukan barang resmi.', W / 2, 1890, `400 25px ${SANS}`);
  return jadi(el);
}
