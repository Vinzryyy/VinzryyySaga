/** Gambar dari kode untuk Dapur Selai: buku resep, label cuaca, dan stoples. */
import { LABEL } from './naskah';

const kanvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
};
const tulis = (g, teks, x, y, lebar, ukuran, jarak = 1.1) => {
  g.font = `italic 600 ${ukuran}px "Fraunces Variable", Georgia, serif`;
  const baris = [];
  for (const k of teks.split(' ')) {
    const b = baris.length ? `${baris[baris.length - 1]} ${k}` : k;
    if (baris.length && g.measureText(b).width <= lebar) baris[baris.length - 1] = b;
    else baris.push(k);
  }
  baris.forEach((b, i) => g.fillText(b, x, y + (i - (baris.length - 1) / 2) * ukuran * jarak));
};

/** Dua halaman buku: kiri kosong bernoda selai, kanan satu kata. */
export function halamanResep(skala = 1) {
  const [c, g] = kanvas(1000 * skala, 660 * skala);
  g.scale(skala, skala);
  g.fillStyle = '#c4553f';
  g.fillRect(0, 0, 1000, 660);
  g.fillStyle = '#fdf5e2';
  g.fillRect(18, 16, 964, 628);
  const l = g.createLinearGradient(380, 0, 620, 0);
  l.addColorStop(0, 'rgba(120,80,40,0)');
  l.addColorStop(0.5, 'rgba(120,80,40,.34)');
  l.addColorStop(1, 'rgba(120,80,40,0)');
  g.fillStyle = l;
  g.fillRect(380, 16, 240, 628);
  g.strokeStyle = 'rgba(150,110,70,.2)';
  g.lineWidth = 2;
  for (let y = 120; y < 600; y += 48) {
    g.beginPath();
    g.moveTo(60, y);
    g.lineTo(450, y);
    g.moveTo(550, y);
    g.lineTo(940, y);
    g.stroke();
  }
  // Noda selai dan bekas cangkir.
  for (const [x, y, r, a] of [[156, 470, 40, 0.5], [214, 512, 15, 0.45], [122, 526, 9, 0.5], [876, 118, 17, 0.4]]) {
    g.fillStyle = `rgba(236,140,46,${a})`;
    g.beginPath();
    g.ellipse(x, y, r * 1.12, r, 0.4, 0, 6.3);
    g.fill();
  }
  g.strokeStyle = 'rgba(168,96,44,.22)';
  g.lineWidth = 9;
  g.beginPath();
  g.arc(330, 220, 66, 0.4, 5.9);
  g.stroke();
  g.fillStyle = '#5a3a24';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  tulis(g, 'Tunggu.', 745, 318, 380, 96);
  return c;
}

/** Label kertas untuk satu stoples. */
export function labelStoples(i) {
  const [c, g] = kanvas(384, 224);
  g.fillStyle = '#fff8e6';
  g.fillRect(0, 0, 384, 224);
  g.strokeStyle = '#d9604a';
  g.lineWidth = 8;
  g.strokeRect(14, 14, 356, 196);
  g.fillStyle = '#5a3a24';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  tulis(g, LABEL[i], 192, 114, 310, 54);
  return c;
}

/** Tiga stoples di rak, dan stoples pemain bila sudah ada. */
export function stoplesDekat(label = null) {
  const isi = [['Mendung sedikit.', '#e79a3a'], ['Terang sekali.', '#f6bd52'], ['Hujan, tapi enak.', '#c9571f']];
  if (label !== null) isi.push([LABEL[label], '#ee8f33']);
  const L = 330;
  const [c, g] = kanvas(isi.length * L + 60, 600);
  const W = c.width;
  g.fillStyle = '#efdcb4';
  g.fillRect(0, 0, W, 600);
  g.fillStyle = '#a56a3c';
  g.fillRect(0, 520, W, 80);
  g.fillStyle = '#c58750';
  g.fillRect(0, 520, W, 16);
  isi.forEach(([teks, warna], i) => {
    const x = 30 + L * i + L / 2;
    g.fillStyle = 'rgba(90,50,20,.22)';
    g.beginPath();
    g.ellipse(x + 10, 524, 132, 14, 0, 0, 6.3);
    g.fill();
    const m = g.createLinearGradient(x - 120, 0, x + 120, 0);
    m.addColorStop(0, warna);
    m.addColorStop(0.24, '#ffe0a0');
    m.addColorStop(0.36, warna);
    m.addColorStop(1, '#a8481a');
    g.fillStyle = m;
    g.beginPath();
    g.roundRect(x - 118, 190, 236, 332, [70, 70, 30, 30]);
    g.fill();
    // Penutup kain bertali.
    g.fillStyle = i % 2 ? '#fbf1dc' : '#d9604a';
    g.beginPath();
    g.moveTo(x - 92, 118);
    g.quadraticCurveTo(x, 84, x + 92, 118);
    g.lineTo(x + 96, 186);
    for (let k = 0; k <= 8; k++) g.lineTo(x + 132 - k * 33, k % 2 ? 216 : 236);
    g.lineTo(x - 96, 186);
    g.fill();
    g.strokeStyle = i % 2 ? 'rgba(217,96,74,.55)' : 'rgba(251,241,220,.6)';
    g.lineWidth = 6;
    for (let k = -2; k < 3; k++) {
      g.beginPath();
      g.moveTo(x + k * 36, 112);
      g.lineTo(x + k * 44, 214);
      g.stroke();
    }
    g.strokeStyle = '#b98a4c';
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(x - 97, 184);
    g.quadraticCurveTo(x, 200, x + 97, 184);
    g.stroke();
    g.save();
    g.translate(x, 372);
    g.rotate([-0.03, 0.02, -0.015, 0.03][i]);
    g.fillStyle = '#fff8e6';
    g.fillRect(-104, -70, 208, 140);
    g.strokeStyle = 'rgba(181,86,47,.6)';
    g.lineWidth = 3;
    g.strokeRect(-95, -61, 190, 122);
    g.fillStyle = '#5a3a24';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    tulis(g, teks, 0, 0, 172, 37);
    g.restore();
  });
  return c;
}
