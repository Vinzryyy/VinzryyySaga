/**
 * Mengaduk selai, dilihat dari atas panci. Sendok mengikuti jari atau tetikus;
 * panah kiri/kanan (atau ketukan) juga memutarnya. Terlalu cepat tidak gagal,
 * hanya ditegur. Selesai saat selainya meletup kecil-kecil.
 */
import React, { useEffect, useRef, useState } from 'react';
import { makeRng } from '../kit/rng';
import { playSfx } from '../../../lib/townSfx';
import { letup } from './bunyiRumah';
import { ADUK, PENJUAL } from './naskah';

const N = 720; // sisi gambar
const C = N / 2;
const R = 262; // tepi dalam panci
const TOTAL = 34; // radian mengaduk sampai matang (± 5,5 putaran)
const CEPAT = 7.5; // radian per detik
const TAU = Math.PI * 2;
const campur = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const rgb = (c, a = 1) => `rgba(${c.join(',')},${a})`;
const selisih = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

function lukis(g, s) {
  const p = Math.min(1, s.maju / TOTAL);
  g.clearRect(0, 0, N, N);
  // Panci tembaga: bibir, dinding dalam, gagang.
  g.lineCap = 'round';
  g.strokeStyle = '#9c4f2c';
  g.lineWidth = 26;
  for (const d of [-1, 1]) {
    g.beginPath();
    g.moveTo(C + d * 290, C - 62);
    g.quadraticCurveTo(C + d * 372, C, C + d * 290, C + 62);
    g.stroke();
  }
  const bibir = g.createLinearGradient(90, 60, 620, 660);
  bibir.addColorStop(0, '#f6b083');
  bibir.addColorStop(0.45, '#d07a48');
  bibir.addColorStop(1, '#9a4e2b');
  g.fillStyle = bibir;
  g.beginPath();
  g.arc(C, C, 304, 0, TAU);
  g.fill();
  g.fillStyle = '#7f3d22';
  g.beginPath();
  g.arc(C, C, 278, 0, TAU);
  g.fill();
  g.save();
  g.beginPath();
  g.arc(C, C, R, 0, TAU);
  g.clip();
  // Selai: dari kuning encer ke oranye pekat.
  const dasar = campur([248, 196, 98], [224, 112, 34], p);
  const isi = g.createRadialGradient(C - 60, C - 80, 30, C, C, R);
  isi.addColorStop(0, rgb(campur(dasar, [255, 224, 150], 0.35)));
  isi.addColorStop(1, rgb(campur(dasar, [120, 45, 10], 0.28)));
  g.fillStyle = isi;
  g.fillRect(0, 0, N, N);
  // Alur adukan: busur-busur yang tertinggal di belakang putaran.
  for (const a of s.alur) {
    const w = s.putar * a.laju + a.f;
    g.strokeStyle = rgb(a.terang ? campur(dasar, [255, 232, 170], 0.5) : campur(dasar, [130, 50, 12], 0.35), 0.3);
    g.lineWidth = a.l;
    g.beginPath();
    g.arc(C, C, a.r, w, w + a.p);
    g.stroke();
  }
  // Potongan aprikot yang makin lembek dan menghilang.
  for (const b of s.buah) {
    const w = s.putar * b.laju + b.f;
    const k = Math.max(0, 1 - p * b.lumer);
    if (k <= 0.03) continue;
    g.save();
    g.translate(C + Math.cos(w) * b.r, C + Math.sin(w) * b.r);
    g.rotate(w + b.f);
    g.globalAlpha = Math.min(1, k * 1.6);
    g.fillStyle = '#d9722a';
    g.beginPath();
    g.ellipse(3, 5, b.u * (0.55 + 0.45 * k), b.u * 0.78 * (0.55 + 0.45 * k), 0, 0, TAU);
    g.fill();
    g.fillStyle = '#f7a548';
    g.beginPath();
    g.ellipse(0, 0, b.u * (0.55 + 0.45 * k), b.u * 0.78 * (0.55 + 0.45 * k), 0, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(255,226,160,.75)';
    g.beginPath();
    g.ellipse(-b.u * 0.22, -b.u * 0.2, b.u * 0.3 * k, b.u * 0.17 * k, -0.4, 0, TAU);
    g.fill();
    g.restore();
  }
  // Letupan kecil.
  for (const b of s.letup) {
    const u = b.t / 0.7;
    const r = b.r * Math.sin(Math.min(1, u * 1.35) * Math.PI * 0.62);
    if (u < 0.72) {
      g.fillStyle = rgb(campur(dasar, [255, 214, 130], 0.45), 0.95);
      g.beginPath();
      g.arc(b.x, b.y, r, 0, TAU);
      g.fill();
      g.fillStyle = 'rgba(255,248,222,.85)';
      g.beginPath();
      g.arc(b.x - r * 0.32, b.y - r * 0.36, r * 0.24, 0, TAU);
      g.fill();
    } else {
      g.strokeStyle = `rgba(255,226,160,${(1 - u) * 2.6})`;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(b.x, b.y, b.r * (0.8 + (u - 0.72) * 2.4), 0, TAU);
      g.stroke();
    }
  }
  // Kilap permukaan dan bayangan bibir panci.
  g.strokeStyle = 'rgba(255,246,214,.34)';
  g.lineWidth = 20;
  g.beginPath();
  g.arc(C, C, 214, 3.5, 4.35);
  g.stroke();
  const tepi = g.createRadialGradient(C, C, R * 0.8, C, C, R);
  tepi.addColorStop(0, 'rgba(90,30,8,0)');
  tepi.addColorStop(1, 'rgba(90,30,8,.42)');
  g.fillStyle = tepi;
  g.fillRect(0, 0, N, N);
  // Ujung sendok di dalam selai.
  const x = C + Math.cos(s.sudut) * 140;
  const y = C + Math.sin(s.sudut) * 140;
  g.fillStyle = rgb(campur(dasar, [255, 236, 180], 0.4), 0.8);
  g.beginPath();
  g.ellipse(x, y, 62, 47, s.sudut, 0, TAU);
  g.fill();
  g.fillStyle = '#c08a50';
  g.beginPath();
  g.ellipse(x, y, 50, 36, s.sudut, 0, TAU);
  g.fill();
  g.fillStyle = '#dcab70';
  g.beginPath();
  g.ellipse(x - 5, y - 6, 38, 25, s.sudut, 0, TAU);
  g.fill();
  g.restore();
  // Gagang sendok keluar dari panci.
  const x2 = C + Math.cos(s.sudut) * 326;
  const y2 = C + Math.sin(s.sudut) * 326;
  for (const [w, c, d] of [[25, 'rgba(70,25,8,.3)', 9], [25, '#a8733e', 0], [13, '#d6a468', -4]]) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(C + Math.cos(s.sudut) * 172 + d, C + Math.sin(s.sudut) * 172 + d);
    g.lineTo(x2 + d, y2 + d);
    g.stroke();
  }
}

function awal() {
  const rng = makeRng(34);
  return {
    maju: 0, putar: 0, sudut: -0.7, tujuan: null, laju: 0, dorong: 0, tegur: -9, tahan: 0,
    letup: [], jeda: 0.4,
    alur: Array.from({ length: 22 }, (_, i) => ({ r: 34 + i * 10.6, f: rng() * TAU, p: 0.5 + rng() * 1.5, l: 5 + rng() * 9, laju: 0.62 - i * 0.012, terang: i % 2 === 0 })),
    buah: Array.from({ length: 15 }, (_, i) => ({ r: 46 + ((i * 61) % 190), f: i * 2.4, u: 34 + rng() * 13, laju: 0.6 - (((i * 61) % 190) / 190) * 0.2, lumer: 0.85 + rng() * 0.75 })),
  };
}

export default function AdukSelai({ onSelesai }) {
  const kanvas = useRef(null);
  const st = useRef(null);
  const [kata, setKata] = useState(null); // 'cepat' | 'bagus' | null
  const [matang, setMatang] = useState(false);
  const tombol = useRef(null);

  useEffect(() => {
    st.current ??= awal();
    const g = kanvas.current.getContext('2d');
    kanvas.current.focus({ preventScroll: true });
    let id = 0;
    let lalu = performance.now();
    let kataKini = null;
    const bilang = (k) => {
      if (k === kataKini) return;
      kataKini = k;
      setKata(k);
    };
    const langkah = (kini) => {
      const dt = Math.min(0.05, (kini - lalu) / 1000);
      lalu = kini;
      const s = st.current;
      const t = kini / 1000;
      let d = 0;
      if (s.tujuan !== null) {
        // Selainya kental: sendok tertinggal sedikit dari jari.
        d = selisih(s.tujuan, s.sudut) * (1 - Math.exp(-14 * dt));
        d = Math.max(-0.32, Math.min(0.32, d));
      } else if (s.tahan) d = s.tahan * 3.4 * dt;
      else {
        d = s.dorong * dt;
        s.dorong *= Math.exp(-1.6 * dt);
      }
      s.sudut += d;
      s.putar += d;
      s.laju += (Math.abs(d) / Math.max(dt, 1e-3) - s.laju) * Math.min(1, dt * 5);
      s.maju += Math.min(Math.abs(d), 5 * dt);
      if (s.laju > CEPAT) s.tegur = t;
      const p = s.maju / TOTAL;
      bilang(t - s.tegur < 2.4 ? 'cepat' : p > 0.42 ? 'bagus' : null);
      s.jeda -= dt;
      if (p > 0.38 && s.jeda < 0) {
        s.jeda = (0.75 - 0.6 * Math.min(1, p)) * (0.6 + Math.random() * 0.8);
        const a = Math.random() * TAU;
        const r = Math.sqrt(Math.random()) * 220;
        s.letup.push({ x: C + Math.cos(a) * r, y: C + Math.sin(a) * r, r: 9 + Math.random() * 17, t: 0 });
        letup();
      }
      for (const b of s.letup) b.t += dt;
      s.letup = s.letup.filter((b) => b.t < 0.7);
      if (p >= 1 && !s.matang) {
        s.matang = true;
        playSfx('chime');
        setMatang(true);
      }
      lukis(g, s);
      id = requestAnimationFrame(langkah);
    };
    id = requestAnimationFrame(langkah);
    return () => cancelAnimationFrame(id);
  }, []);
  useEffect(() => {
    if (matang) tombol.current?.focus({ preventScroll: true });
  }, [matang]);

  const arah = (e) => {
    const k = kanvas.current.getBoundingClientRect();
    return Math.atan2(e.clientY - k.top - k.height / 2, e.clientX - k.left - k.width / 2);
  };
  const tombolArah = (e, turun) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    st.current.tahan = turun ? d : 0;
  };
  const p = kata === 'cepat' ? ADUK.cepat : kata === 'bagus' ? ADUK.bagus : null;
  return (
    <div className="absolute inset-0 flex items-center justify-center gap-4 bg-[#2a1c14]/60 p-3 portrait:flex-col md:gap-8">
      <canvas
        ref={kanvas}
        width={N}
        height={N}
        tabIndex={0}
        data-geser
        role="application"
        aria-label="Panci selai. Seret memutar untuk mengaduk, atau tahan panah kanan."
        className="tp-naik aspect-square cursor-grab rounded-full focus-visible:ring-4 focus-visible:ring-[#ffe1b4] active:cursor-grabbing"
        style={{ height: 'min(88dvh, 60vw, 640px)', touchAction: 'none', outline: 'none' }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          st.current.tujuan = arah(e);
          st.current.x = e.clientX;
          st.current.y = e.clientY;
        }}
        onPointerMove={(e) => {
          if (st.current.tujuan !== null) st.current.tujuan = arah(e);
        }}
        onPointerUp={(e) => {
          // Ketukan tanpa seretan mendorong sendoknya sedikit.
          if (Math.hypot(e.clientX - st.current.x, e.clientY - st.current.y) < 6) st.current.dorong = Math.min(5, st.current.dorong + 3);
          st.current.tujuan = null;
        }}
        onPointerCancel={() => {
          st.current.tujuan = null;
        }}
        onKeyDown={(e) => tombolArah(e, true)}
        onKeyUp={(e) => tombolArah(e, false)}
        onBlur={() => {
          if (st.current) st.current.tahan = 0;
        }}
      />
      <div className="w-[min(320px,34vw)] text-[#4a3022] portrait:w-[min(420px,92vw)]">
        <div aria-live="polite" className="rounded-2xl bg-[#fff8ea] px-5 py-4 shadow-2xl">
          <p className="text-[13px] font-semibold text-[#b5562f]">{p ? PENJUAL : 'Mengaduk selai'}</p>
          <p key={p} className="tp-naik mt-1 text-[16px] leading-snug md:text-lg" style={{ fontFamily: '"Fraunces Variable", Georgia, serif' }}>
            {p ?? 'Putar sendoknya pelan-pelan.'}
          </p>
        </div>
        {matang && (
          <button ref={tombol} type="button" data-jawab onClick={onSelesai} className="tp-naik mt-3 min-h-[48px] rounded-full bg-[#b5562f] px-6 text-[15px] font-medium text-white shadow-lg hover:bg-[#9c4624] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
            Angkat pancinya
          </button>
        )}
      </div>
    </div>
  );
}
