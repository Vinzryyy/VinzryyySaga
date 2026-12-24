/**
 * Suasana ruang ganti: hujan, salju, kelopak, hati, bintang, cahaya
 * lightstick, daun gugur, gelembung, kunang-kunang, kembang api, serbuk
 * cahaya, atau kilau ombak, menurut Set Panggung yang dipakai atau latarnya (`suasana` di
 * data/lemari.js). Satu kanvas di belakang Eli dan satu yang jarang di
 * depannya. Halaman tidak memasangnya saat "Jeda animasi", dan ia diam
 * kalau perangkat meminta gerak dikurangi.
 */
import { useEffect, useRef } from 'react';

const BENTUK = {
  hujan: { n: 90, jatuh: [900, 1300], samping: -90, ukuran: [14, 30] },
  salju: { n: 70, jatuh: [26, 62], samping: 14, ukuran: [1.6, 4.2], ayun: 16 },
  kelopak: { n: 30, jatuh: [32, 64], samping: 18, ukuran: [5, 9], ayun: 26, warna: ['#f7b7c8', '#fbd3dc', '#f9c9a4', '#fff0dc'] },
  hati: { n: 18, jatuh: [-44, -20], samping: 0, ukuran: [5, 10], ayun: 12, warna: ['#f7a8bd', '#fbcad7', '#e98aa4'] },
  bintang: { n: 26, jatuh: [-6, -2], samping: 0, ukuran: [2.5, 5.5], ayun: 3, warna: ['#ffe7a8', '#fff6dc', '#f7c9e0'] },
  cahaya: { n: 34, jatuh: [-30, -10], samping: 0, ukuran: [2, 5], ayun: 14, warna: ['#8fd0ff', '#ffc6e4', '#ffe39a', '#c9b3ff'] },
  daun: { n: 26, jatuh: [38, 78], samping: 24, ukuran: [7, 13], ayun: 34, warna: ['#d9583a', '#efb040', '#a8342e', '#e98f38'] },
  gelembung: { n: 30, jatuh: [-62, -24], samping: 0, ukuran: [3, 11], ayun: 16 },
  kunang: { n: 28, jatuh: [-12, -3], samping: 4, ukuran: [1.8, 3.4], ayun: 22, warna: ['#ffe39a', '#fff3b8', '#d8f29a'] },
  kembangapi: { n: 7, jatuh: [0, 0], samping: 0, ukuran: [70, 130], warna: ['#ffd06a', '#ff8fb0', '#8fd6ff', '#d6a0ff', '#a9f0c4'], belakang: true },
  serbuk: { n: 34, jatuh: [-9, 7], samping: 7, ukuran: [1.2, 3], ayun: 10, warna: ['#fff3c4', '#ffe39a', '#ffffff'] },
  ombak: { n: 30, jatuh: [-5, -1], samping: 9, ukuran: [1.4, 3.2], ayun: 8, warna: ['#fff3c4', '#ffd9b4', '#ffffff'] },
};

/** Titik bercahaya yang redup dan terang; `irama` = secepat apa. */
const pendar = (irama, terang, halo) => (c, p, t) => {
  const a = terang * Math.sin(p.f + t * irama) ** 2;
  c.fillStyle = p.w;
  c.globalAlpha = a * 0.25;
  c.beginPath();
  c.arc(p.x, p.y, p.s * halo, 0, 7);
  c.fill();
  c.globalAlpha = a;
  c.beginPath();
  c.arc(p.x, p.y, p.s, 0, 7);
  c.fill();
  c.globalAlpha = 1;
};
/** Angka 0-1 yang tetap untuk satu benih. */
const undi = (n) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

const gambar = {
  hujan(c, p) {
    c.strokeStyle = 'rgba(206,224,245,0.5)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(p.x, p.y);
    c.lineTo(p.x + p.s * 0.09, p.y - p.s);
    c.stroke();
  },
  salju(c, p) {
    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.beginPath();
    c.arc(p.x, p.y, p.s, 0, 7);
    c.fill();
  },
  kelopak(c, p, t) {
    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.f + t * p.g);
    c.scale(1, 0.45 + 0.4 * Math.abs(Math.sin(p.f + t * 1.4)));
    c.fillStyle = p.w;
    c.beginPath();
    c.moveTo(0, -p.s);
    c.quadraticCurveTo(p.s * 0.95, -p.s * 0.2, 0, p.s);
    c.quadraticCurveTo(-p.s * 0.95, -p.s * 0.2, 0, -p.s);
    c.fill();
    c.restore();
  },
  hati(c, p, t) {
    c.save();
    c.translate(p.x, p.y);
    c.rotate(Math.sin(p.f + t) * 0.25);
    c.fillStyle = p.w;
    const s = p.s;
    c.beginPath();
    c.moveTo(0, s * 0.8);
    c.bezierCurveTo(-s * 1.5, -s * 0.3, -s * 0.6, -s * 1.1, 0, -s * 0.35);
    c.bezierCurveTo(s * 0.6, -s * 1.1, s * 1.5, -s * 0.3, 0, s * 0.8);
    c.fill();
    c.restore();
  },
  bintang(c, p, t) {
    const s = p.s * (0.45 + 0.55 * Math.abs(Math.sin(p.f + t * 1.3)));
    c.fillStyle = p.w;
    c.beginPath();
    c.moveTo(p.x, p.y - s);
    c.quadraticCurveTo(p.x, p.y, p.x + s, p.y);
    c.quadraticCurveTo(p.x, p.y, p.x, p.y + s);
    c.quadraticCurveTo(p.x, p.y, p.x - s, p.y);
    c.quadraticCurveTo(p.x, p.y, p.x, p.y - s);
    c.fill();
  },
  cahaya(c, p, t) {
    const a = 0.35 + 0.45 * Math.abs(Math.sin(p.f + t * 1.1));
    c.fillStyle = p.w;
    c.globalAlpha = a * 0.28;
    c.beginPath();
    c.arc(p.x, p.y, p.s * 2.8, 0, 7);
    c.fill();
    c.globalAlpha = a;
    c.beginPath();
    c.arc(p.x, p.y, p.s, 0, 7);
    c.fill();
    c.globalAlpha = 1;
  },
  daun(c, p, t) {
    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.f + t * p.g);
    c.scale(1, 0.35 + 0.6 * Math.abs(Math.sin(p.f + t * 1.1)));
    c.fillStyle = p.w;
    c.beginPath();
    for (let k = 0; k < 10; k++) {
      const r = k % 2 ? p.s * 0.45 : p.s;
      const a = (k * Math.PI) / 5 - Math.PI / 2;
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.fill();
    c.fillRect(-p.s * 0.07, p.s * 0.3, p.s * 0.14, p.s * 1.05);
    c.restore();
  },
  gelembung(c, p) {
    c.strokeStyle = 'rgba(240,255,255,0.75)';
    c.fillStyle = 'rgba(220,248,255,0.14)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(p.x, p.y, p.s, 0, 7);
    c.fill();
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.beginPath();
    c.arc(p.x - p.s * 0.35, p.y - p.s * 0.38, p.s * 0.17, 0, 7);
    c.fill();
  },
  kunang: pendar(0.9, 0.95, 2.8),
  serbuk: pendar(0.6, 0.7, 2.4),
  ombak: pendar(1.4, 0.8, 2.4),
  /** Satu letusan tiap 5 detik per titik, lalu pindah ke tempat lain di langit. */
  kembangapi(c, p, t, { w, h }) {
    const jalan = t / 5 + p.f;
    const ke = Math.floor(jalan);
    const u = (jalan - ke) * 2.4;
    if (u > 1) return;
    const x = undi(ke + p.s) * w;
    const y = h * (0.05 + 0.32 * undi(ke * 1.7 + p.s));
    const r = p.s * (1 - (1 - u) ** 3);
    c.strokeStyle = p.w;
    c.lineCap = 'round';
    c.lineWidth = 2;
    c.globalAlpha = 0.85 * (1 - u) ** 1.2;
    c.beginPath();
    for (let k = 0; k < 22; k++) {
      const a = (k / 22) * Math.PI * 2;
      const [dx, dy] = [Math.cos(a), Math.sin(a)];
      const turun = p.s * 0.22 * u * u;
      const dalam = r * (0.35 + 0.5 * u);
      c.moveTo(x + dx * dalam, y + dy * dalam + turun);
      c.lineTo(x + dx * r, y + dy * r + turun);
    }
    c.stroke();
    c.globalAlpha = 1;
  },
};

const Suasana = ({ jenis, depan = false }) => {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const c = el?.getContext?.('2d');
    const B = BENTUK[jenis];
    if (!c || !B || (depan && B.belakang) || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    let [w, h] = [0, 0];
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const ukur = () => {
      w = el.clientWidth;
      h = el.clientHeight;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    ukur();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(ukur);
    ro?.observe(el);
    const acak = ([a, b]) => a + Math.random() * (b - a);
    // Lebih sedikit di layar sempit, dan hanya beberapa di depan Eli.
    const n = Math.round(B.n * Math.min(1, 0.45 + w / 1800) * (depan ? 0.16 : 1));
    const P = Array.from({ length: n }, () => ({
      x: Math.random() * w, y: Math.random() * h, s: acak(B.ukuran) * (depan ? 1.25 : 1), v: acak(B.jatuh),
      f: Math.random() * 6.28, g: (Math.random() - 0.5) * 1.6, w: B.warna?.[Math.floor(Math.random() * B.warna.length)],
    }));
    let raf = 0;
    let lalu = 0;
    const langkah = (ms) => {
      raf = requestAnimationFrame(langkah);
      const dt = Math.min(0.05, lalu ? (ms - lalu) / 1000 : 0);
      lalu = ms;
      const t = ms / 1000;
      c.clearRect(0, 0, w, h);
      for (const p of P) {
        p.y += p.v * dt;
        p.x += (B.samping + (B.ayun ? Math.sin(p.f + t * 0.9) * B.ayun : 0)) * dt;
        if (p.y > h + 30) { p.y = -20; p.x = Math.random() * w * 1.1; }
        if (p.y < -30) { p.y = h + 20; p.x = Math.random() * w; }
        if (p.x < -20) p.x = w + 10;
        if (p.x > w + 20) p.x = -10;
        gambar[jenis](c, p, t, { w, h });
      }
    };
    raf = requestAnimationFrame(langkah);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, [jenis, depan]);
  return <canvas ref={ref} aria-hidden="true" data-suasana={jenis} className="pointer-events-none absolute inset-0 h-full w-full" />;
};

export default Suasana;
