/* Isi layar HP: digambar di kanvas 640 x 1113, sama bangunnya dengan layar 4,34 x 7,55 cm. */

export const LW = 640;
export const LH = 1113;
export const TINTA = '#062b36';
const PI = Math.PI;
const rad = d => d * PI / 180;

/** Ikon sisik dalam kotak 24 x 24: pangkal lancip di atas, tepi bawah lima lekuk. Dipakai di layar, di kartu, dan di halaman. */
export const SISIK = (() => {
  const p = [-12, 28.4, 68.8, 109.2, 149.6, 192].map(a => [12 + 9.6 * Math.cos(rad(a)), 11.6 + 9.6 * Math.sin(rad(a))].map(x => x.toFixed(2)).join(' '));
  return `M12 1C14.6 4 20.4 4.6 ${p[0]}${p.slice(1).map(q => `A3.6 3.6 0 0 1 ${q}`).join('')}C3.6 4.6 9.4 4 12 1Z`;
})();
export const RUSUK = [30, 60, 90, 120, 150].map(a => `M${(12 + 1.2 * Math.cos(rad(a))).toFixed(2)} ${(6 + 1.5 * Math.sin(rad(a))).toFixed(2)}L${(12 + 7.6 * Math.cos(rad(a))).toFixed(2)} ${(11.4 + 7.4 * Math.sin(rad(a))).toFixed(2)}`).join('');
let jejak;
function sisikIkon(c, x, y, s, warna, { rusuk = 'rgba(6,43,54,.26)', tepi = '', skala = 1 } = {}) {
  jejak ??= [new Path2D(SISIK), new Path2D(RUSUK)];
  c.save();
  c.translate(x + s / 2, y + s / 2);
  c.scale(s / 24 * skala, s / 24 * skala);
  c.translate(-12, -12);
  if (warna) {
    c.fillStyle = warna;
    c.fill(jejak[0]);
  }
  if (tepi) {
    c.strokeStyle = tepi;
    c.lineWidth = 1.5;
    c.setLineDash([2.2, 1.6]);
    c.stroke(jejak[0]);
    c.setLineDash([]);
  }
  if (rusuk) {
    c.strokeStyle = rusuk;
    c.lineWidth = 1.15;
    c.lineCap = 'round';
    c.stroke(jejak[1]);
  }
  c.restore();
}
/** Bidang yang tepi bawah atau atasnya bergerigi sisik. */
export function gerigi(c, y0, y1, warna, { atas = false, n = 10, w = LW, geser = 0 } = {}) {
  const r = w / n / 2;
  c.fillStyle = warna;
  c.beginPath();
  if (atas) {
    c.moveTo(0, y1);
    c.lineTo(0, y0);
    for (let i = -1; i <= n; i++) {
      c.arc((i + .5 + geser) * 2 * r, y0, r, PI, 0);
    }
    c.lineTo(w, y1);
  } else {
    c.moveTo(0, y0);
    c.lineTo(w, y0);
    c.lineTo(w, y1);
    for (let i = n; i >= -1; i--) {
      c.arc((i + .5 + geser) * 2 * r, y1, r, 0, PI);
    }
    c.lineTo(0, y1);
  }
  c.closePath();
  c.fill();
}
const F = {
  angka: u => `840 ${u}px 'Mona 112', 'Mona Sans', sans-serif`,
  judul: u => `800 ${u}px 'Mona 88', 'Mona Sans', sans-serif`,
  isi: u => `680 ${u}px 'Mona 88', 'Mona Sans', sans-serif`
};
const muat = (c, t, u, lebar, f) => {
  do {
    c.font = f(u);
    u -= 1;
  } while (c.measureText(t).width > lebar && u > 12);
  return u + 1;
};

export function laut(c, [a, b], w = LW, h = LH) {
  // air biasa: dipakai di belakang foto Eli
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.save();
  c.globalAlpha = .30;
  c.fillStyle = '#fff';
  c.translate(w * .22, -h * .16);
  for (const [t, l] of [[.10, .05], [.30, .09], [.55, .045], [.80, .07], [1.05, .05]]) {
    c.save();
    c.rotate(-t);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(-l * h * 1.5, h * 1.6);
    c.lineTo(l * h * 1.5, h * 1.6);
    c.fill();
    c.restore();
  }
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,.75)';
  c.lineWidth = 5;
  for (const [x, y, r] of [[.14, .30, 26], [.86, .16, 38], [.80, .55, 20], [.12, .66, 40], [.90, .78, 28]]) {
    c.beginPath();
    c.arc(w * x, h * y, r, 0, 7);
    c.stroke();
    c.beginPath();
    c.arc(w * x, h * y, r * .62, 3.5, 4.5);
    c.stroke();
  }
}

/** Peringkat setlist. L: [[nama, jumlah, warna], ...]; m: 0..1, jalannya animasi. */
export function setlist(c, L, m = 1) {
  const T = [[0, 452], [452, 672], [672, 892], [892, LH]];
  const muda = ['#8ff3ea', '#ffb3d5', '#d5c4ff', '#ffd49b'];
  for (let i = 3; i >= 0; i--) {
    const [a, b] = T[i];
    gerigi(c, a, i === 3 ? b + 60 : b, muda[i], { n: 9, geser: i % 2 * .5 });
  }
  c.fillStyle = TINTA;
  let no = 0;
  const total = L.reduce((a, x) => a + x[1], 0);
  L.forEach(([nama, n, warna], i) => {
    const [a] = T[i];
    const k = Math.max(0, Math.min(n, Math.round(m * total * 1.04 - no)));
    no += n;
    c.fillStyle = TINTA;
    c.textAlign = 'left';
    if (!i) {
      muat(c, nama, 74, LW - 72, F.judul);
      c.fillText(nama, 36, a + 112);
      c.font = F.angka(168);
      c.fillText(k, 30, a + 268);
      const l = c.measureText(k).width;
      c.font = F.judul(56);
      c.fillText('show', 48 + l, a + 268);
      for (let j = 0; j < n; j++) {
        sisikIkon(c, 32 + j % 9 * 64.5, a + 300 + Math.floor(j / 9) * 72, 62, j < k ? '#ffffff' : 'rgba(255,255,255,.35)', { rusuk: j < k ? 'rgba(10,150,150,.6)' : '' });
      }
      return;
    }
    const u = nama.length > 20 ? 34 : 42;
    const kata = nama.length > 20 ? ['Sambil Menggandeng', 'Erat Tanganku'] : [nama];
    c.font = F.judul(u);
    kata.forEach((t, j) => c.fillText(t, 36, a + (kata.length > 1 ? 70 : 84) + j * 38));
    c.textAlign = 'right';
    c.font = F.angka(96);
    c.fillText(k, LW - 34, a + 112);
    const p = Math.min(44, (LW - 72) / n);
    for (let j = 0; j < n; j++) {
      sisikIkon(c, 34 + j * p, a + 136, p * .98, j < k ? warna : 'rgba(255,255,255,.4)', { rusuk: j < k ? 'rgba(6,43,54,.28)' : '' });
    }
  });
}

/** Satu bulan: foto di atas, panel bersisik di bawah. b: { nama, show: [warna], foto, kosong: bool } */
export function bulan(c, b, dx = 0) {
  c.save();
  c.translate(dx, 0);
  if (b.foto) {
    c.drawImage(b.foto, 0, 0, LW, 724);
  } else {
    laut(c, ['#c9fff8', '#5fd9e6'], LW, 760);
    const n = b.show.length + (b.kosong ? 1 : 0);
    const br = Math.ceil(n / 2);
    const u = br > 2 ? Math.min(244, 600 / br) : 244;
    for (let i = 0; i < n; i++) {
      sisikIkon(c, LW / 2 - u / 2 + (n > 1 ? (i % 2 ? .484 : -.484) * u : 0), 70 + Math.floor(i / 2) * u * 1.107, u, b.show[i] || 'rgba(255,255,255,.55)', { tepi: b.show[i] ? '' : '#0b5364', rusuk: b.show[i] ? 'rgba(6,43,54,.24)' : '' });
    }
  }
  gerigi(c, 742, LH, '#fff3f7', { atas: true, n: 9 });
  c.fillStyle = TINTA;
  c.textAlign = 'right';
  c.font = F.angka(170);
  const j = b.show.length;
  const l = c.measureText(j).width;
  c.fillText(j, LW - 34, 896);
  c.font = F.judul(48);
  c.fillText('show', LW - 36, 958);
  c.textAlign = 'left';
  muat(c, b.nama, 98, LW - 92 - l, F.judul);
  c.fillText(b.nama, 34, 896);
  const n = j + (b.kosong ? 1 : 0);
  const p = Math.min(78, (LW - 64) / n);
  for (let i = 0; i < n; i++) {
    sisikIkon(c, 32 + i * p, 990, p * .97, b.show[i], { tepi: b.show[i] ? '' : '#0b5364', rusuk: b.show[i] ? 'rgba(6,43,54,.28)' : '' });
  }
  c.restore();
}

/** Teks dalam paling banyak dua baris; ukurannya mengecil sampai muat. */
const duaBaris = (c, t, u, lebar, f) => {
  for (;; u -= 1) {
    c.font = f(u);
    const kata = t.split(' ');
    const L = [''];
    for (const k of kata) {
      const x = L.at(-1) ? `${L.at(-1)} ${k}` : k;
      if (c.measureText(x).width <= lebar || !L.at(-1)) {
        L[L.length - 1] = x;
      } else {
        L.push(k);
      }
    }
    if (u < 13 || L.length < 3 && L.every(x => c.measureText(x).width <= lebar)) {
      return [L, u];
    }
  }
};
/**
 * Pencapaian dan lagunya: angkanya besar di atas keping CD, satuannya dan judul lagunya di bawah, lalu tombol putar dan garis jalannya.
 * m: 0..1, putaran waktu lagunya diganti; putar: sudut kepingnya; keadaan dan maju dari musik.js.
 */
export function lagu(c, L, i, { m = 1, putar = 0, keadaan = 'diam', maju = 0 } = {}) {
  const { depan = '', angka, satuan, judul, video, muda, tua } = L[i];
  const x = LW / 2;
  const y = 312;
  const r = 262;
  c.fillStyle = muda;
  c.fillRect(0, 0, LW, LH);
  gerigi(c, 118, 680, 'rgba(255,255,255,.34)', { atas: true, n: 7 });
  gerigi(c, 330, 680, 'rgba(255,255,255,.34)', { atas: true, n: 7, geser: .5 });
  c.save();
  c.translate(x, y);
  const s = .82 + .18 * m;
  c.scale(s, s);
  c.rotate((1 - m) * -5.2 + i * .9 + putar);
  const g = c.createConicGradient(0, 0, 0);
  const P = ['#ffd3ea', '#ffffff', '#b8fff4', '#dccbff', '#ffffff', '#fff2bd', '#ffc3e0', '#ffffff', '#bdf3ff', '#e6d2ff', '#ffffff', '#ffe7c0', '#ffd3ea'];
  P.forEach((w, k) => g.addColorStop(k / (P.length - 1), w));
  c.fillStyle = 'rgba(6,43,54,.20)';
  c.beginPath();
  c.arc(0, 12, r + 4, 0, 7);
  c.fill();
  const cincin = (b, k) => {
    c.beginPath();
    c.arc(0, 0, b, 0, PI * 2);
    c.closePath();
    c.moveTo(k, 0);
    c.arc(0, 0, k, 0, PI * 2, true);
    c.closePath();
    c.fill('evenodd');
  };
  c.fillStyle = g;
  cincin(r, 100);
  c.strokeStyle = 'rgba(6,43,54,.07)';
  c.lineWidth = 2;
  for (let k = 128; k < r; k += 9) {
    c.beginPath();
    c.arc(0, 0, k, 0, 7);
    c.stroke();
  }
  c.strokeStyle = 'rgba(255,255,255,.95)';
  c.lineWidth = 6;
  c.beginPath();
  c.arc(0, 0, r - 4, 0, 7);
  c.stroke();
  c.fillStyle = '#fff3f7';
  cincin(112, 0);
  c.restore();
  gerigi(c, 664, LH, '#fff3f7', { atas: true, n: 9 });
  // angkanya bertepi seperti stiker, dan ikut membesar waktu kepingnya diganti
  c.save();
  c.translate(x, y);
  const k = .7 + .3 * m;
  c.scale(k, k);
  c.lineJoin = 'round';
  c.textAlign = 'center';
  const stiker = (t, tx, ty, tebal) => {
    c.strokeStyle = '#fff3f7';
    c.lineWidth = tebal;
    c.strokeText(t, tx, ty);
    c.fillStyle = TINTA;
    c.fillText(t, tx, ty);
  };
  const v = muat(c, angka, 430, 540, F.judul);
  c.font = F.judul(v);
  const l = c.measureText(angka).width;
  stiker(angka, 0, v * .36, 46);
  if (depan) {
    c.font = F.judul(128);
    stiker(depan, Math.max(-l / 2 + 20, -230), v * -.36 - 34, 34);
  }
  c.restore();
  c.fillStyle = TINTA;
  c.textAlign = 'left';
  muat(c, satuan, 92, LW - 68, F.judul);
  c.fillText(satuan, 34, 788);
  const [baris, u] = duaBaris(c, judul, 54, LW - 68, F.isi);
  baris.forEach((t, j) => c.fillText(t, 34, 806 + u + j * u * 1.1));
  const ty = 1014;
  c.fillStyle = tua;
  c.beginPath();
  c.arc(84, ty, 50, 0, 7);
  c.fill();
  c.fillStyle = TINTA;
  c.beginPath();
  if (keadaan === 'main') {
    c.roundRect(65, ty - 22, 14, 44, 4);
    c.roundRect(89, ty - 22, 14, 44, 4);
  } else if (keadaan === 'muat') {
    for (const k of [-1, 0, 1]) {
      c.moveTo(84 + k * 21 + 7, ty);
      c.arc(84 + k * 21, ty, 7, 0, 7);
    }
  } else {
    c.moveTo(70, ty - 25);
    c.lineTo(112, ty);
    c.lineTo(70, ty + 25);
    c.closePath();
  }
  c.fill();
  if (video) {
    c.font = F.isi(38);
    c.fillText('Tonton cuplikannya', 158, ty + 13);
  } else {
    const w = LW - 34 - 160;
    c.fillStyle = 'rgba(6,43,54,.16)';
    c.beginPath();
    c.roundRect(160, ty - 7, w, 14, 7);
    c.fill();
    c.fillStyle = TINTA;
    c.beginPath();
    c.roundRect(160, ty - 7, Math.max(14, w * maju), 14, 7);
    c.fill();
    sisikIkon(c, 160 + w * maju - 26, ty - 26, 52, tua, { rusuk: 'rgba(6,43,54,.45)' });
  }
}

/** Kertas berisi angka di gambar story mulai dari sini. Yang penting berhenti sekitar 120 piksel di atas tepi bawah: di sana aplikasi menaruh tombolnya. */
export const KARTU_Y = 1382;
/** Kartu story 1080 x 1920. gambar: hasil gambar 3D; aku: berapa show yang ditonton pembuatnya, boleh kosong. */
export function kartu(c, { gambar, sisik, angka, aku, alamat, kredit }) {
  const w = 1080;
  const h = 1920;
  const y = KARTU_Y;
  c.drawImage(gambar, 0, 0, w, h);
  c.save();
  c.shadowColor = 'rgba(6,43,54,.35)';
  c.shadowBlur = 40;
  gerigi(c, y, h, '#fff3f7', { atas: true, n: 14, w });
  c.restore();
  gerigi(c, y, h, '#fff3f7', { atas: true, n: 14, w });
  const per = Math.ceil(sisik.length / 2);
  const p = 990 / per;
  sisik.forEach((s, i) => sisikIkon(c, 45 + i % per * p, y + 6 + Math.floor(i / per) * 44, p + .4, s)); // dua baris, berapa pun shownya
  c.fillStyle = TINTA;
  angka.forEach(([n, t], i) => {
    const x = i % 2 ? 560 : 58;
    const q = y + 194 + Math.floor(i / 2) * 104;
    c.textAlign = 'left';
    c.font = F.angka(104);
    c.fillText(n, x, q);
    const l = c.measureText(n).width;
    c.font = "720 34px 'Mona 88', 'Mona Sans', sans-serif";
    t.forEach((s, j) => c.fillText(s, x + l + 20, q - 40 + j * 38));
  });
  c.textAlign = 'center';
  if (aku) {
    c.font = F.judul(40);
    const l = c.measureText(aku).width + 72;
    c.fillStyle = '#ff4f9e';
    c.beginPath();
    c.roundRect((w - l) / 2, y + 326, l, 70, 35);
    c.fill();
    c.fillStyle = '#fff';
    c.fillText(aku, w / 2, y + 374);
  }
  c.fillStyle = TINTA;
  c.font = F.judul(aku ? 42 : 48);
  c.fillText(alamat, w / 2, y + (aku ? 452 : 404));
  c.font = "640 27px 'Mona Sans', sans-serif";
  c.fillText(kredit, w / 2, y + 500);
}
