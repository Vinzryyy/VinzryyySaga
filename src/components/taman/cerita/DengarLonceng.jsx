/**
 * Lima lonceng angin di pantai timur laut, dilihat dari dekat. Jari yang lewat
 * mendorong lonceng; tiap lonceng yang berbunyi menipiskan kabut, sampai kota
 * di belakangnya kelihatan. Papan tombol: 1–5, atau Tab lalu Enter.
 */
import React, { useEffect, useRef, useState } from 'react';
import { isMotionOff } from '../../../lib/motionPref';
import { playSfx } from '../../../lib/townSfx';
import { townHour } from '../peta/dayClock';
import { makeRng } from '../kit/rng';
import { denting } from './bunyiRumah';
import { DENTING } from './naskah';

const TAU = Math.PI * 2;
const N = 5;
const PALET = {
  siang: { atas: '#5fb4e6', bawah: '#e8f6fa', laut: '#5cbccb', laut2: '#a9e2dc', bukit: '#8ec98f', dekat: '#68b062', atap: ['#cf6a4c', '#6e8da6', '#d98f4a'], dinding: '#fff0d2', kaca: '#a9cfdc', kabut: '243,248,248', pasir: '#f1dcae' },
  sore: { atas: '#ee8a5c', bawah: '#ffe6ac', laut: '#d99a7c', laut2: '#f8d29a', bukit: '#b9a568', dekat: '#8f9a4c', atap: ['#b9553c', '#7a7488', '#c97a3c'], dinding: '#ffe3b4', kaca: '#ffd98a', kabut: '255,236,214', pasir: '#ecc890' },
  malam: { atas: '#121d42', bawah: '#46588e', laut: '#25365f', laut2: '#4b5f94', bukit: '#26405a', dekat: '#1d3444', atap: ['#3a3452', '#2f3a58', '#453a50'], dinding: '#4c5074', kaca: '#ffd98a', kabut: '92,106,150', pasir: '#5a5c74' },
};
const KACA = [
  ['#ff9d86', '#e2553e'],
  ['#bfeaf0', '#5fb3c8'],
  ['#ffd98c', '#eba23a'],
  ['#c9ecc0', '#6cb074'],
  ['#f3c2dc', '#d2709f'],
];
const suasana = () => {
  const j = townHour();
  return j < 5.6 || j >= 18.4 ? 'malam' : j >= 15.8 ? 'sore' : 'siang';
};

/** Latar tetap: langit, pulau dengan kotanya, laut, dan pasir. */
function lukisLatar(W, H, dpr, nama) {
  const P = PALET[nama];
  const c = document.createElement('canvas');
  c.width = W * dpr;
  c.height = H * dpr;
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  const rng = makeRng(21);
  const isi = (warna, x, y, w, h) => {
    g.fillStyle = warna;
    g.fillRect(x, y, w, h);
  };
  const air = H * 0.6;
  const s = Math.max(W / 1200, H / 900);
  let l = g.createLinearGradient(0, 0, 0, air);
  l.addColorStop(0, P.atas);
  l.addColorStop(1, P.bawah);
  isi(l, 0, 0, W, air);
  if (nama === 'malam')
    for (let i = 0; i < 110; i++) {
      g.fillStyle = `rgba(255,244,214,${0.3 + rng() * 0.6})`;
      g.beginPath();
      g.arc(rng() * W, rng() * air * 0.8, 0.6 + rng() * 1.2, 0, TAU);
      g.fill();
    }
  // Bukit pulau.
  const bukit = (y, a, f, w) => {
    g.fillStyle = w;
    g.beginPath();
    g.moveTo(0, air + 2);
    for (let x = 0; x <= W; x += 6) g.lineTo(x, air - (y + a * Math.sin((x - W / 2) * f + 1.6)) * s * Math.max(0.12, 1 - (Math.abs(x - W / 2) / (W * 0.62)) ** 2));
    g.lineTo(W, air + 2);
    g.fill();
  };
  bukit(95, 16, 0.006 / s, P.bukit);
  bukit(56, 7, 0.013 / s, P.dekat);
  // Rumah-rumah.
  const cx = W / 2;
  for (let i = 0; i < 17; i++) {
    const u = (i / 16) * 2 - 1;
    if (Math.abs(u) < 0.13) continue;
    const x = cx + u * 430 * s;
    const y = air - (48 - 20 * u * u + ((i * 7) % 5) * 5) * s;
    const w = (38 + (i % 3) * 7) * s;
    const h = 25 * s;
    isi(P.dinding, x - w / 2, y - h, w, h);
    g.fillStyle = P.atap[i % 3];
    g.beginPath();
    g.moveTo(x - w * 0.64, y - h);
    g.lineTo(x - w * 0.3, y - h - 19 * s);
    g.lineTo(x + w * 0.3, y - h - 19 * s);
    g.lineTo(x + w * 0.64, y - h);
    g.fill();
    for (const k of [-0.24, 0.24]) isi(P.kaca, x + k * w - 4 * s, y - h * 0.72, 8 * s, 9 * s);
  }
  // Menara jam di kiri, pohon besar yang mekar di tengah.
  const mx = cx - 1.5 * susun(W, H).jarak; // di sela lonceng pertama dan kedua
  const my = air - 62 * s;
  isi(P.dinding, mx - 16 * s, my - 112 * s, 32 * s, 112 * s);
  g.fillStyle = P.atap[1];
  g.beginPath();
  g.moveTo(mx - 27 * s, my - 112 * s);
  g.lineTo(mx, my - 156 * s);
  g.lineTo(mx + 27 * s, my - 112 * s);
  g.fill();
  g.fillStyle = nama === 'malam' ? P.kaca : '#fffaf0';
  g.beginPath();
  g.arc(mx, my - 90 * s, 11 * s, 0, TAU);
  g.fill();
  g.strokeStyle = '#5a3a24';
  g.lineWidth = 1.6 * s;
  g.stroke();
  g.beginPath();
  g.moveTo(mx, my - 97 * s);
  g.lineTo(mx, my - 90 * s);
  g.lineTo(mx + 5 * s, my - 87 * s);
  g.stroke();
  g.strokeStyle = nama === 'malam' ? '#33283a' : '#7a5238';
  g.lineCap = 'round';
  for (const [dx, dy, w] of [[0, -120, 17], [-48, -146, 9], [50, -150, 9]]) {
    g.lineWidth = w * s;
    g.beginPath();
    g.moveTo(cx, air - 46 * s);
    g.quadraticCurveTo(cx, air - 105 * s, cx + dx * s, air + dy * s);
    g.stroke();
  }
  const mekar = nama === 'malam' ? ['#76688c', '#8a7a9e', '#9f8fb0'] : ['#f09ab2', '#f7bccb', '#fde2e8'];
  for (let i = 0; i < 230; i++) {
    const a = rng() * TAU;
    const d = Math.sqrt(rng());
    g.fillStyle = mekar[Math.min(2, Math.floor((i / 230) * 3))];
    g.beginPath();
    g.arc(cx + Math.cos(a) * d * 104 * s - i * 0.06 * s, air - 178 * s + Math.sin(a) * d * 56 * s - i * 0.08 * s, (20 - i * 0.055) * s, 0, TAU);
    g.fill();
  }
  // Laut dan pasir.
  l = g.createLinearGradient(0, air, 0, H * 0.9);
  l.addColorStop(0, P.laut);
  l.addColorStop(1, P.laut2);
  isi(l, 0, air, W, H - air);
  g.fillStyle = P.pasir;
  g.beginPath();
  g.moveTo(0, H);
  g.lineTo(0, H * 0.88);
  g.quadraticCurveTo(W * 0.35, H * 0.82, W * 0.62, H * 0.89);
  g.quadraticCurveTo(W * 0.85, H * 0.94, W, H * 0.87);
  g.lineTo(W, H);
  g.fill();
  return c;
}

/** Ukuran susunan lonceng untuk layar W × H. */
const susun = (W, H) => {
  const u = Math.min(W / 760, H / 640);
  return { u, y: H * 0.1, jarak: Math.min(W / 5.6, 150 * u), R: 46 * u, tali: (i) => (66 + [0, 26, 8, 34, 12][i]) * u };
};

function lukis(g, W, H, s, t) {
  const P = PALET[s.nama];
  g.drawImage(s.latar, 0, 0, W, H);
  // Kilau ombak.
  g.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const y = H * 0.61 + ((i * 37) % 100) * 0.0023 * H;
    const x = ((i * 0.137 + 0.02 * Math.sin(t * 0.5 + i)) % 1) * W;
    g.strokeStyle = `rgba(255,255,255,${0.16 + 0.16 * Math.sin(t * 1.2 + i * 1.9)})`;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 26 + (i % 4) * 14, y);
    g.stroke();
  }
  // Kabut: naik dan menipis menurut banyaknya lonceng yang sudah berbunyi.
  if (s.kabut > 0.01) {
    const l = g.createLinearGradient(0, H * 0.14, 0, H * 0.74);
    l.addColorStop(0, `rgba(${P.kabut},${0.5 * s.kabut})`);
    l.addColorStop(0.5, `rgba(${P.kabut},${s.kabut})`);
    l.addColorStop(1, `rgba(${P.kabut},0)`);
    g.fillStyle = l;
    g.fillRect(0, 0, W, H * 0.74);
    for (let i = 0; i < 6; i++) {
      const x = W * (((i * 0.21 + t * 0.006 * (1 + (i % 3))) % 1.3) - 0.15);
      const y = H * (0.36 + 0.045 * i) - (1 - s.kabut) * H * 0.12;
      const r = W * 0.2;
      const b = g.createRadialGradient(x, y, 0, x, y, r);
      b.addColorStop(0, `rgba(${P.kabut},${0.6 * s.kabut})`);
      b.addColorStop(1, `rgba(${P.kabut},0)`);
      g.fillStyle = b;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  // Palang kayu dan tali tuanya.
  const S = susun(W, H);
  const { u } = S;
  const x0 = W / 2 - S.jarak * 2.55;
  const x1 = W / 2 + S.jarak * 2.55;
  for (const [w, c, d] of [[21, '#5f3a22', 3], [18, '#8a5733', 0], [6, '#b07a4c', -4]]) {
    g.strokeStyle = c;
    g.lineWidth = w * u;
    g.beginPath();
    g.moveTo(x0, S.y + d * u);
    g.lineTo(x1, S.y + d * u);
    g.stroke();
  }
  s.bel.forEach((b, i) => {
    const x = W / 2 + (i - 2) * S.jarak;
    const T = S.tali(i);
    const { R } = S;
    // Simpul di palang.
    g.strokeStyle = '#d9c08c';
    g.lineWidth = 5 * u;
    for (const d of [-5, 1, 7]) {
      g.beginPath();
      g.moveTo(x + (d - 4) * u, S.y - 10 * u);
      g.lineTo(x + d * u, S.y + 11 * u);
      g.stroke();
    }
    g.save();
    g.translate(x, S.y + 8 * u);
    g.rotate(b.a);
    g.strokeStyle = '#c9ad78';
    g.lineWidth = 2.6 * u;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, T);
    g.stroke();
    const y = T + R * 0.9;
    if (b.nyala > 0.02) {
      const c = g.createRadialGradient(0, y, R * 0.4, 0, y, R * 2.3);
      c.addColorStop(0, `rgba(255,246,206,${0.75 * b.nyala})`);
      c.addColorStop(1, 'rgba(255,246,206,0)');
      g.fillStyle = c;
      g.fillRect(-R * 2.4, y - R * 2.4, R * 4.8, R * 4.8);
      g.strokeStyle = `rgba(255,252,236,${0.8 * b.nyala})`;
      g.lineWidth = 2 * u;
      g.beginPath();
      g.arc(0, y, R * (1.15 + (1 - b.nyala) * 1.3), 0, TAU);
      g.stroke();
    }
    // Kertas di bawah lonceng tertinggal sedikit dari ayunannya.
    g.save();
    g.translate(0, y + R * 0.3);
    g.rotate(-b.v * 0.1 - b.a * 0.4);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, R * 1.15);
    g.stroke();
    g.fillStyle = '#c99a4c';
    g.beginPath();
    g.arc(0, R * 0.42, 6.5 * u, 0, TAU);
    g.fill();
    g.translate(0, R * 1.15);
    g.rotate(-b.v * 0.09);
    const [muda, tua] = KACA[i];
    g.fillStyle = '#fff6e2';
    g.fillRect(-R * 0.27, 0, R * 0.54, R * 1.45);
    g.fillStyle = tua;
    g.fillRect(-R * 0.27, R * 1.27, R * 0.54, R * 0.18);
    for (let k = 0; k < 5; k++) {
      const a = (k * TAU) / 5 - Math.PI / 2;
      g.beginPath();
      g.arc(Math.cos(a) * R * 0.1, R * 0.56 + Math.sin(a) * R * 0.1, R * 0.075, 0, TAU);
      g.fill();
    }
    g.restore();
    // Kubah kaca: terbuka di bawah.
    const kubah = () => {
      g.beginPath();
      g.arc(0, y, R, Math.PI * 0.83, Math.PI * 0.17);
      g.quadraticCurveTo(0, y + R * 0.74, -R * 0.86, y + R * 0.51);
      g.closePath();
    };
    const l = g.createRadialGradient(-R * 0.35, y - R * 0.4, R * 0.1, 0, y, R * 1.1);
    l.addColorStop(0, '#ffffff');
    l.addColorStop(0.3, muda);
    l.addColorStop(1, tua);
    g.globalAlpha = 0.86;
    g.fillStyle = l;
    kubah();
    g.fill();
    g.globalAlpha = 1;
    g.strokeStyle = tua;
    g.lineWidth = 2.4 * u;
    kubah();
    g.stroke();
    // Bunga yang dilukis tangan di kacanya.
    g.fillStyle = 'rgba(255,255,255,.88)';
    for (let k = 0; k < 5; k++) {
      const a = (k * TAU) / 5 + 0.3;
      g.beginPath();
      g.ellipse(R * 0.2 + Math.cos(a) * R * 0.19, y + R * 0.05 + Math.sin(a) * R * 0.19, R * 0.14, R * 0.1, a, 0, TAU);
      g.fill();
    }
    g.strokeStyle = 'rgba(255,255,255,.8)';
    g.lineWidth = 5 * u;
    g.beginPath();
    g.arc(0, y, R * 0.76, Math.PI * 1.08, Math.PI * 1.36);
    g.stroke();
    g.fillStyle = '#d9b060';
    g.beginPath();
    g.arc(0, T - 1 * u, 7 * u, 0, TAU);
    g.fill();
    g.restore();
  });
}

const ada = (n) => n.filter(Boolean).length;

export default function DengarLonceng({ onSelesai }) {
  const kanvas = useRef(null);
  const st = useRef(null);
  const tombol = useRef(null);
  const [sudah, setSudah] = useState(() => Array(N).fill(false));
  const n = ada(sudah);

  const dorong = (i, kuat) => {
    const b = st.current?.bel[i];
    if (!b) return;
    b.v += kuat;
    const kini = performance.now();
    if (kini - b.bunyi < 220) return;
    b.bunyi = kini;
    b.nyala = 1;
    denting(i, Math.min(1, 0.5 + Math.abs(kuat) * 0.16));
    setSudah((l) => (l[i] ? l : l.map((v, k) => v || k === i)));
  };

  useEffect(() => {
    const c = kanvas.current;
    const g = c.getContext('2d');
    c.focus({ preventScroll: true });
    st.current = { nama: suasana(), latar: null, kabut: 0.97, tujuan: 0.97, bel: Array.from({ length: N }, () => ({ a: 0, v: 0, nyala: 0, bunyi: 0 })) };
    const s = st.current;
    let W = 1;
    let H = 1;
    const ukur = () => {
      W = Math.max(1, c.clientWidth);
      H = Math.max(1, c.clientHeight);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = W * dpr;
      c.height = H * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      s.latar = lukisLatar(W, H, dpr, s.nama);
    };
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(c);
    let id = 0;
    let lalu = performance.now();
    const langkah = (kini) => {
      const dt = Math.min(0.033, (kini - lalu) / 1000);
      lalu = kini;
      const diam = isMotionOff();
      const t = diam ? 2 : kini / 1000;
      s.kabut += (s.tujuan - s.kabut) * Math.min(1, dt * 1.4);
      s.bel.forEach((b, i) => {
        const angin = diam ? 0 : 0.5 * Math.sin(t * 0.9 - i * 0.55) + 0.25 * Math.sin(t * 2.3 - i);
        b.v += (-17 * Math.sin(b.a) - 1.1 * b.v + angin) * dt;
        b.a = Math.max(-0.75, Math.min(0.75, b.a + b.v * dt));
        b.nyala = Math.max(0, b.nyala - dt * 0.9);
      });
      lukis(g, W, H, s, t);
      id = requestAnimationFrame(langkah);
    };
    id = requestAnimationFrame(langkah);
    return () => {
      cancelAnimationFrame(id);
      ro.disconnect();
    };
  }, []);
  useEffect(() => {
    if (st.current) st.current.tujuan = 0.97 * (1 - n / N) ** 0.9;
    if (n < N) return undefined;
    const a = setTimeout(() => {
      playSfx('lonceng');
      tombol.current?.focus({ preventScroll: true });
    }, 500);
    return () => clearTimeout(a);
  }, [n]);

  /** Lonceng di bawah titik layar, atau -1. */
  const kena = (x, y) => {
    const k = kanvas.current.getBoundingClientRect();
    const S = susun(k.width, k.height);
    const i = Math.round((x - k.left - k.width / 2) / S.jarak + 2);
    if (i < 0 || i >= N) return -1;
    const dx = x - k.left - k.width / 2 - (i - 2) * S.jarak;
    const dy = y - k.top - S.y;
    return Math.abs(dx) < S.R * 1.25 && dy > S.tali(i) * 0.5 && dy < S.tali(i) + S.R * 4.6 ? i : -1;
  };
  const jari = useRef(null);
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#dfeef0]">
      <canvas
        ref={kanvas}
        tabIndex={0}
        data-geser
        role="application"
        aria-label="Lima lonceng angin. Usap untuk membunyikan, atau tekan angka 1 sampai 5."
        className="h-full w-full cursor-pointer"
        style={{ touchAction: 'none', outline: 'none' }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const i = kena(e.clientX, e.clientY);
          jari.current = { x: e.clientX, i };
          if (i >= 0) dorong(i, i % 2 ? 1.7 : -1.7);
        }}
        onPointerMove={(e) => {
          const J = jari.current;
          if (!J) return;
          const i = kena(e.clientX, e.clientY);
          if (i >= 0 && i !== J.i) dorong(i, Math.max(-2.6, Math.min(2.6, (e.clientX - J.x) * 0.16 || 1)));
          J.i = i;
          J.x = e.clientX;
        }}
        onPointerUp={() => {
          jari.current = null;
        }}
        onPointerCancel={() => {
          jari.current = null;
        }}
        onKeyDown={(e) => {
          const i = Number(e.key) - 1;
          if (e.repeat || !(i >= 0 && i < N)) return;
          e.preventDefault();
          e.stopPropagation();
          dorong(i, i % 2 ? 1.8 : -1.8);
        }}
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 px-4 [@media(max-height:500px)]:flex-row [@media(max-height:500px)]:justify-center [@media(max-height:500px)]:pl-[9.5rem] [@media(max-height:500px)]:pr-4" style={{ paddingBottom: 'max(.9rem, env(safe-area-inset-bottom))' }}>
        <p key={n} aria-live="polite" className="tp-naik max-w-[min(640px,58vw)] [@media(max-height:500px)]:max-w-[min(400px,46vw)] rounded-2xl bg-[#fff8ea] px-5 py-3 text-center text-[16px] leading-snug text-[#4a3022] shadow-xl portrait:max-w-full md:text-xl" style={{ fontFamily: '"Fraunces Variable", Georgia, serif' }}>
          {DENTING[n]}
        </p>
        {n === N && (
          <button ref={tombol} type="button" data-jawab onClick={onSelesai} className="tp-naik pointer-events-auto min-h-[48px] shrink-0 rounded-full bg-[#b5562f] px-6 text-[15px] font-medium text-white shadow-lg hover:bg-[#9c4624] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white md:mb-4">
            Simpan bunyinya
          </button>
        )}
      </div>
    </div>
  );
}
