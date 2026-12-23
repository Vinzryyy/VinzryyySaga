/**
 * Suasana ruang ganti: hujan, salju, kelopak, hati, bintang, atau cahaya
 * lightstick, menurut Set Panggung yang dipakai atau latarnya (`suasana` di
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
};

const Suasana = ({ jenis, depan = false }) => {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const c = el?.getContext?.('2d');
    const B = BENTUK[jenis];
    if (!c || !B || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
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
        gambar[jenis](c, p, t);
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
