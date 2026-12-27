/** Gambar dari kode untuk Rumah Dua Tetangga: foto masa kecil dan tutup lem. */
import { makeRng } from '../kit/rng';

const kanvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
};
const S = { tua: '#4a3423', sedang: '#7d5f41', muda: '#b8976b', terang: '#e6d0a4', kulit: '#dcbb8b' };

/** Dua anak di bangku kampung: yang kiri bercerita, yang kanan tertawa. */
export function fotoKecil() {
  const [c, g] = kanvas(1080, 800);
  const rng = makeRng(21);
  const bulat = (x, y, r, w, ry = r) => {
    g.fillStyle = w;
    g.beginPath();
    g.ellipse(x, y, r, ry, 0, 0, 6.3);
    g.fill();
  };
  const garis = (w, t, ...p) => {
    g.strokeStyle = w;
    g.lineWidth = t;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(p[0], p[1]);
    if (p.length === 6) g.quadraticCurveTo(p[2], p[3], p[4], p[5]);
    else g.lineTo(p[2], p[3]);
    g.stroke();
  };
  g.fillStyle = '#fbf3df';
  g.fillRect(0, 0, 1080, 800);
  g.save();
  g.beginPath();
  g.rect(46, 46, 988, 708);
  g.clip();
  const l = g.createLinearGradient(0, 0, 0, 800);
  l.addColorStop(0, '#d8bf92');
  l.addColorStop(0.7, '#f0dcb2');
  l.addColorStop(0.71, '#bfa071');
  l.addColorStop(1, '#94764c');
  g.fillStyle = l;
  g.fillRect(0, 0, 1080, 800);
  // Rumah samar di belakang, batang pohon, rimbun daunnya.
  g.fillStyle = '#cdb283';
  g.fillRect(90, 330, 220, 240);
  g.fillRect(800, 350, 210, 220);
  g.fillStyle = '#b09467';
  for (const [x, w] of [[90, 220], [800, 210]]) {
    g.beginPath();
    g.moveTo(x - 34, 344);
    g.lineTo(x + w / 2, 240);
    g.lineTo(x + w + 34, 344);
    g.fill();
  }
  g.fillStyle = '#6d5236';
  g.beginPath();
  g.moveTo(462, 640);
  g.quadraticCurveTo(492, 400, 484, 60);
  g.lineTo(600, 60);
  g.quadraticCurveTo(590, 400, 622, 640);
  g.fill();
  for (let i = 0; i < 130; i++) bulat(rng() * 1080, 30 + rng() * 120 * (0.6 + rng() * 0.6), 26 + rng() * 34, ['#8b6f48', '#a08357', '#b79a6b'][Math.floor((i / 130) * 3)]);
  // Bangku melingkar.
  g.fillStyle = '#5e452d';
  for (const x of [230, 430, 650, 850]) g.fillRect(x - 11, 590, 22, 110);
  bulat(540, 588, 400, '#8a6844', 40);
  bulat(540, 578, 400, '#a9845a', 36);

  const anak = (x, kiri) => {
    const baju = kiri ? '#8b5f43' : '#e9d6ad';
    // Kaki menggantung, tidak sampai tanah.
    for (const s of [-1, 1]) {
      const ayun = kiri ? s * 10 : s * 5 - 6;
      garis(kiri ? S.sedang : S.tua, 34, x + s * 26, 562, x + s * 30, 612);
      garis(S.kulit, 21, x + s * 30, 622, x + s * 30 + ayun, 676);
      bulat(x + s * 30 + ayun + (kiri ? 8 : -8), 688, 21, S.tua, 11);
    }
    g.fillStyle = baju;
    g.beginPath();
    g.moveTo(x - 44, 420);
    g.quadraticCurveTo(x, 396, x + 44, 420);
    g.lineTo(x + 58, 572);
    g.quadraticCurveTo(x, 592, x - 58, 572);
    g.fill();
    if (kiri) {
      // Dua tangan terangkat lebar: ceritanya sedang seru.
      garis(baju, 32, x - 38, 436, x - 84, 440, x - 100, 398);
      garis(S.kulit, 21, x - 102, 390, x - 104, 344);
      garis(baju, 32, x + 38, 436, x + 80, 446, x + 98, 410);
      garis(S.kulit, 21, x + 101, 402, x + 112, 358);
      for (const [hx, hy, k] of [[x - 104, 334, -1], [x + 114, 348, 1]]) {
        bulat(hx, hy, 17, S.kulit);
        for (let j = -1; j < 2; j++) garis(S.kulit, 8, hx, hy, hx + k * 6 + j * 13, hy - 28);
      }
    } else {
      // Memegang perut karena tertawa, satu tangan bertumpu di bangku.
      garis(baju, 32, x - 38, 438, x - 74, 482, x - 34, 506);
      garis(S.kulit, 21, x - 30, 508, x + 4, 508);
      bulat(x + 10, 508, 16, S.kulit);
      garis(baju, 32, x + 40, 438, x + 74, 480, x + 74, 516);
      garis(S.kulit, 21, x + 75, 524, x + 76, 564);
      bulat(x + 77, 568, 16, S.kulit, 11);
    }
    g.fillStyle = S.kulit;
    g.fillRect(x - 14, 384, 28, 36);
    g.save();
    g.translate(x, 338);
    g.rotate(kiri ? 0.09 : -0.2);
    const h = kiri ? 1 : -1; // arah menoleh: ke temannya
    if (kiri) {
      bulat(-52, -44, 26, S.tua);
      bulat(44, -56, 26, S.tua);
    }
    bulat(0, -8, 68, S.tua, 66);
    bulat(h * 7, 6, 58, S.kulit, 55);
    g.fillStyle = S.tua;
    g.beginPath();
    g.ellipse(h * -4, -34, 58, 26, h * -0.16, Math.PI, 0);
    g.quadraticCurveTo(h * 14, -20, -60, -30);
    g.fill();
    for (const s of [-1, 1]) {
      const ex = h * 14 + s * 21;
      if (kiri) {
        bulat(ex, 2, 6.5, S.tua, 8.5);
        garis(S.tua, 4, ex - 9, -16, ex, -22, ex + 9, -16);
      } else garis(S.tua, 5, ex - 10, 5, ex, -7, ex + 10, 5);
      bulat(h * 12 + s * 33, 21, 10, 'rgba(176,112,66,.38)', 7);
    }
    g.fillStyle = '#5a2f20';
    g.beginPath();
    if (kiri) g.ellipse(h * 15, 30, 11, 13, 0, 0, 6.3);
    else {
      g.moveTo(h * 15 - 20, 20);
      g.quadraticCurveTo(h * 15, 25, h * 15 + 20, 20);
      g.quadraticCurveTo(h * 15 + 12, 45, h * 15, 45);
      g.quadraticCurveTo(h * 15 - 12, 45, h * 15 - 20, 20);
    }
    g.fill();
    g.restore();
  };
  anak(372, true);
  anak(664, false);
  const v = g.createRadialGradient(540, 400, 280, 540, 400, 660);
  v.addColorStop(0, 'rgba(70,45,20,0)');
  v.addColorStop(1, 'rgba(70,45,20,.46)');
  g.fillStyle = v;
  g.fillRect(0, 0, 1080, 800);
  g.restore();
  return c;
}

/** Tutup lem dari atas: “PUNYA” dan “KITA” dengan tulisan yang berbeda. */
export function tutupLem(sisi = 640) {
  const [c, g] = kanvas(sisi, sisi);
  g.scale(sisi / 640, sisi / 640);
  const r = g.createRadialGradient(270, 240, 60, 320, 320, 320);
  r.addColorStop(0, '#dc6d55');
  r.addColorStop(1, '#b8432f');
  g.fillStyle = r;
  g.beginPath();
  g.arc(320, 320, 318, 0, 6.3);
  g.fill();
  g.strokeStyle = 'rgba(90,20,10,.35)';
  g.lineWidth = 10;
  g.beginPath();
  g.arc(320, 320, 276, 0, 6.3);
  g.stroke();
  g.save();
  g.translate(320, 320);
  g.rotate(-0.05);
  g.fillStyle = '#fdf3dc';
  g.fillRect(-226, -142, 452, 284);
  g.textAlign = 'center';
  // Tulisan yang bercerita: besar, miring, tiap huruf naik turun.
  g.fillStyle = '#c04a35';
  g.font = '700 108px "Chalkboard SE", "Comic Sans MS", cursive';
  [...'PUNYA'].forEach((h, i) => {
    g.save();
    g.translate(-156 + i * 78, -26 + [6, -10, 8, -6, 4][i]);
    g.rotate([-0.12, 0.08, -0.06, 0.12, -0.08][i]);
    g.fillText(h, 0, 0);
    g.restore();
  });
  // Tulisan yang mendengar: kecil, tegak, digaris bawah.
  g.fillStyle = '#33505c';
  g.font = '500 78px Georgia, serif';
  [...'KITA'].forEach((h, i) => g.fillText(h, -96 + i * 64, 86));
  g.fillRect(-130, 106, 260, 5);
  g.restore();
  return c;
}
