/**
 * Gambar layar LED dan poster gedung teater Pulau Tunas, dilukis di canvas:
 * panggung, sorot lampu, siluet penari umum, dan penonton. Tidak menggambarkan
 * orang tertentu, tanpa logo dan tanpa nama grup.
 */
import * as THREE from 'three';
import { makeRng } from '../../kit/rng';

function penari(g, x, y, t, pose, warna) {
  g.save();
  g.translate(x, y);
  g.scale(t / 100, t / 100);
  g.strokeStyle = g.fillStyle = warna;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  g.ellipse(0, -89, 8, 10, 0, 0, 7);
  g.fill();
  g.beginPath(); // rambut dan badan
  g.moveTo(-9, -92); g.quadraticCurveTo(-15, -76, -11, -68); g.lineTo(-5, -80); g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(-9, -76); g.lineTo(9, -76); g.lineTo(6, -52); g.quadraticCurveTo(14, -42, 20, -34); g.lineTo(-20, -34); g.quadraticCurveTo(-14, -42, -6, -52); g.closePath();
  g.fill();
  const garis = (w, ...p) => {
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.stroke();
  };
  const [a, b, k] = [[[-24, -88, -20, -112], [22, -66, 33, -76], 9], [[-24, -62, -36, -70], [18, -94, 30, -114], -8], [[-20, -92, -9, -112], [20, -92, 9, -112], 4]][pose % 3];
  garis(5, -8, -73, ...a);
  garis(5, 8, -73, ...b);
  garis(7, -5, -36, -8 - k / 2, -18, -9 - k, 0);
  garis(7, 5, -36, 9 + k / 2, -19, 8, 0);
  g.restore();
}

function panggung(g, W, H, [atas, bawah, sorot], n, benih, penonton) {
  const rnd = makeRng(benih);
  const l = g.createLinearGradient(0, 0, 0, H);
  l.addColorStop(0, atas);
  l.addColorStop(0.72, bawah);
  l.addColorStop(1, '#0a0510');
  g.fillStyle = l;
  g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const x = (W * (i + 0.5)) / 7;
    const ke = W * (0.15 + 0.7 * rnd());
    const s = g.createLinearGradient(x, 0, ke, H * 0.8);
    s.addColorStop(0, sorot[i % sorot.length]);
    s.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = s;
    g.beginPath();
    g.moveTo(x - 2, 0); g.lineTo(x + 2, 0); g.lineTo(ke + W * 0.07, H * 0.82); g.lineTo(ke - W * 0.07, H * 0.82);
    g.fill();
  }
  const c = g.createRadialGradient(W / 2, H * 0.62, 0, W / 2, H * 0.62, W * 0.42);
  c.addColorStop(0, 'rgba(255,225,205,.75)');
  c.addColorStop(1, 'rgba(255,190,190,0)');
  g.fillStyle = c;
  g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over';
  const t = H * (n > 3 ? 0.42 : 0.56);
  for (let i = 0; i < n; i++) {
    const m = Math.abs(i - (n - 1) / 2);
    penari(g, W / 2 + (i - (n - 1) / 2) * (W * 0.76) / Math.max(n, 2), H * (0.8 - 0.012 * m), t * (1 - 0.05 * m), i + benih, '#1c0b1e');
  }
  if (penonton) {
    for (let i = 0; i < 46; i++) {
      const x = W * rnd();
      const y = H * (0.9 + 0.1 * rnd());
      g.fillStyle = '#08040c';
      g.beginPath();
      g.arc(x, y, H * 0.035, 0, 7);
      g.fill();
      if (rnd() < 0.55) {
        g.strokeStyle = sorot[i % sorot.length].replace(/[\d.]+\)$/, '.95)');
        g.lineWidth = H * 0.009;
        g.beginPath();
        g.moveTo(x + 5, y); g.lineTo(x + 5 + H * 0.03 * (rnd() - 0.5), y - H * 0.09);
        g.stroke();
      }
    }
  }
}

const RONA = [
  ['#2a0f45', '#b0306a', ['rgba(255,130,180,.55)', 'rgba(255,205,140,.5)', 'rgba(150,130,255,.5)']],
  ['#0e1f42', '#2f6ea6', ['rgba(130,200,255,.55)', 'rgba(255,240,220,.45)', 'rgba(120,150,255,.5)']],
  ['#3a0d14', '#c2542f', ['rgba(255,170,90,.55)', 'rgba(255,220,170,.5)', 'rgba(255,110,110,.45)']],
];
const kanvas = (w, h) => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  return g ? [c, g] : null;
};
const tekstur = (c) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

export function gambarLayar() {
  const k = kanvas(1024, 588);
  if (!k) return null;
  const [c, g] = k;
  panggung(g, 1024, 588, RONA[0], 7, 3, true);
  g.fillStyle = '#fff6ea';
  g.textAlign = 'center';
  g.shadowColor = 'rgba(255,120,170,.9)';
  g.shadowBlur = 26;
  g.font = '600 74px Fraunces, Georgia, serif';
  g.fillText('Malam Debut', 512, 118);
  g.shadowBlur = 0;
  g.font = '500 30px "Plus Jakarta Sans", system-ui, sans-serif';
  g.fillText('16 Desember 2018', 512, 166);
  g.fillStyle = 'rgba(0,0,0,.2)'; // kisi piksel LED dan sambungan modul
  for (let x = 0; x < 1024; x += 4) g.fillRect(x, 0, 1, 588);
  for (let y = 0; y < 588; y += 4) g.fillRect(0, y, 1024, 1);
  g.fillStyle = 'rgba(0,0,0,.28)';
  for (let x = 128; x < 1024; x += 128) g.fillRect(x, 0, 1.5, 588);
  for (let y = 147; y < 588; y += 147) g.fillRect(0, y, 1024, 1.5);
  return tekstur(c);
}

/** Tiga poster berdampingan dalam satu tekstur (u: 0..1/3, 1/3..2/3, 2/3..1). */
export function gambarPoster() {
  const k = kanvas(1152, 720);
  if (!k) return null;
  const [c, g] = k;
  [['Malam', 'Debut', 1], ['Kelas', 'Academy', 3], ['Panggung', 'Pertama', 2]].forEach(([a, b, n], i) => {
    g.save();
    g.beginPath();
    g.rect(i * 384, 0, 384, 720);
    g.clip();
    g.translate(i * 384, 0);
    panggung(g, 384, 720, RONA[i], n, 11 + i, false);
    g.fillStyle = '#fff4e6';
    g.textAlign = 'left';
    g.font = '600 62px Fraunces, Georgia, serif';
    g.fillText(a, 30, 88);
    g.fillText(b, 30, 148);
    g.font = '500 20px "Plus Jakarta Sans", system-ui, sans-serif';
    g.fillText(['16 Desember 2018', '30 Oktober 2018', 'Setiap malam, pukul 19.00'][i], 30, 640);
    g.fillText('Gedung Teater, Pulau Tunas', 30, 670);
    g.restore();
  });
  return tekstur(c);
}
