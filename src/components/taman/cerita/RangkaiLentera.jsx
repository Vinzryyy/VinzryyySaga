/**
 * Memilih kertas untuk lentera di depan rumah yang paling gelap: kertasnya
 * melingkari kerangka bambu, boleh diganti, lalu dinyalakan.
 */
import React, { useEffect, useRef, useState } from 'react';
import { isMotionOff } from '../../../lib/motionPref';
import { playSfx } from '../../../lib/townSfx';
import { denting } from './bunyiRumah';
import { KERTAS } from './naskah';

const W = 600;
const H = 760;
const CX = W / 2;
const CY = 380;
const RX = 214;
const RY = 226;
const TAU = Math.PI * 2;
const lembut = (t) => t * t * (3 - 2 * t);
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const campur = (hex, ke, t) => `rgb(${rgb(hex).map((v, i) => Math.round(v + (ke[i] - v) * t)).join(',')})`;

/** Garis bujur lampion pada sudut a (−π/2 kiri … π/2 kanan). */
function bujur(g, a, mulai = true) {
  const n = 24;
  for (let i = 0; i <= n; i++) {
    const v = -0.42 * Math.PI + (0.84 * Math.PI * i) / n;
    const x = CX + Math.sin(a) * RX * Math.cos(v);
    const y = CY + (RY * Math.sin(v)) / Math.sin(0.42 * Math.PI);
    if (i === 0 && mulai) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
}
function kulit(g, a0, a1) {
  g.beginPath();
  bujur(g, a0);
  const n = 24;
  for (let i = n; i >= 0; i--) {
    const v = -0.42 * Math.PI + (0.84 * Math.PI * i) / n;
    g.lineTo(CX + Math.sin(a1) * RX * Math.cos(v), CY + (RY * Math.sin(v)) / Math.sin(0.42 * Math.PI));
  }
  g.closePath();
}

function lukis(g, s, t) {
  g.clearRect(0, 0, W, H);
  const goyang = isMotionOff() ? 0 : 0.018 * Math.sin(t * 1.1);
  g.save();
  g.translate(CX, 20);
  g.rotate(goyang);
  g.translate(-CX, -20);
  if (s.nyala > 0.01) {
    const l = g.createRadialGradient(CX, CY, 80, CX, CY, 292);
    l.addColorStop(0, `rgba(255,226,160,${0.75 * s.nyala})`);
    l.addColorStop(0.8, `rgba(255,210,136,${0.2 * s.nyala})`);
    l.addColorStop(1, 'rgba(255,200,120,0)');
    g.fillStyle = l;
    g.fillRect(0, 0, W, H);
  }
  g.lineCap = 'round';
  g.strokeStyle = '#8a6238';
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(CX, 6);
  g.lineTo(CX, CY - RY - 26);
  g.stroke();
  // Ruas belakang, kelihatan sebelum kertasnya menutup.
  const ruas = (warna, tebal, geser) => {
    g.strokeStyle = warna;
    g.lineWidth = tebal;
    for (let i = 0; i < 7; i++) {
      g.beginPath();
      bujur(g, -Math.PI / 2 + ((i + geser) / 6.5) * Math.PI);
      g.stroke();
    }
  };
  ruas('#7a5630', 5, 0.25);
  // Lilin kecil di tengah kerangka.
  g.fillStyle = '#f4e6c8';
  g.fillRect(CX - 15, CY + RY - 74, 30, 62);
  if (s.nyala > 0.01) {
    g.fillStyle = '#fff2b0';
    g.beginPath();
    g.ellipse(CX, CY + RY - 98, 11 * s.nyala, 26 * s.nyala, 0, 0, TAU);
    g.fill();
  }
  const tempel = (hex, a0, a1) => {
    if (a1 - a0 < 0.01) return;
    const u = s.nyala;
    const l = g.createRadialGradient(CX, CY + 40, 20, CX, CY, RX * 1.25);
    l.addColorStop(0, campur(hex, [255, 250, 214], 0.18 + 0.62 * u));
    l.addColorStop(0.6, campur(hex, [255, 236, 176], 0.06 + 0.3 * u));
    l.addColorStop(1, campur(hex, [90, 40, 20], 0.34 - 0.24 * u));
    g.fillStyle = l;
    kulit(g, a0, a1);
    g.globalAlpha = 0.93;
    g.fill();
    g.globalAlpha = 1;
  };
  const batas = -Math.PI / 2 + Math.PI * lembut(s.maju);
  if (s.lama !== null) tempel(KERTAS[s.lama].warna, batas, Math.PI / 2);
  if (s.pilih !== null) {
    tempel(KERTAS[s.pilih].warna, -Math.PI / 2, batas);
    if (s.maju < 1) {
      // Gulungan kertas yang sedang ditempelkan.
      g.strokeStyle = campur(KERTAS[s.pilih].warna, [255, 255, 255], 0.45);
      g.lineWidth = 20;
      g.beginPath();
      bujur(g, batas);
      g.stroke();
    }
  }
  ruas(s.nyala > 0.4 ? 'rgba(120,70,30,.55)' : '#a87a44', 4.5, 0.0);
  g.strokeStyle = 'rgba(130,86,42,.75)';
  g.lineWidth = 4.5;
  for (const v of [-0.27, -0.13, 0, 0.13, 0.27]) {
    const y = CY + (RY * Math.sin(v * Math.PI)) / Math.sin(0.42 * Math.PI);
    g.beginPath();
    g.ellipse(CX, y, RX * Math.cos(v * Math.PI), 24 * Math.cos(v * Math.PI), 0, 0, Math.PI);
    g.stroke();
  }
  // Tutup kayu dan rumbai.
  for (const [y, k] of [[CY - RY - 14, 1], [CY + RY + 14, -1]]) {
    g.fillStyle = '#6e4426';
    g.beginPath();
    g.roundRect(CX - 66, y - 15, 132, 30, 9);
    g.fill();
    g.fillStyle = '#95623a';
    g.fillRect(CX - 60, y - 11 * k - 3, 120, 6);
  }
  g.strokeStyle = '#d9a648';
  g.lineWidth = 4;
  for (let i = -4; i <= 4; i++) {
    g.beginPath();
    g.moveTo(CX, CY + RY + 52);
    g.quadraticCurveTo(CX + i * 5, CY + RY + 74, CX + i * 5.5 + 5 * goyang * 40, CY + RY + 124);
    g.stroke();
  }
  g.fillStyle = '#c9493a';
  g.beginPath();
  g.arc(CX, CY + RY + 48, 11, 0, TAU);
  g.fill();
  g.restore();
}

export default function RangkaiLentera({ onSelesai }) {
  const kanvas = useRef(null);
  const st = useRef({ pilih: null, lama: null, maju: 1, nyala: 0, tujuan: 0 });
  const [pilih, setPilih] = useState(null);
  const [nyala, setNyala] = useState(false);
  const pertama = useRef(null);
  const selesai = useRef(onSelesai);
  useEffect(() => {
    selesai.current = onSelesai;
  }, [onSelesai]);

  useEffect(() => {
    pertama.current?.focus({ preventScroll: true });
    const g = kanvas.current.getContext('2d');
    let id = 0;
    let lalu = performance.now();
    const langkah = (kini) => {
      const dt = Math.min(0.05, (kini - lalu) / 1000);
      lalu = kini;
      const s = st.current;
      s.maju = Math.min(1, s.maju + dt / (isMotionOff() ? 0.01 : 0.9));
      if (s.maju >= 1) s.lama = null;
      s.nyala += (s.tujuan - s.nyala) * Math.min(1, dt * 2.6);
      lukis(g, s, kini / 1000);
      id = requestAnimationFrame(langkah);
    };
    id = requestAnimationFrame(langkah);
    return () => cancelAnimationFrame(id);
  }, []);
  // Sesudah menyala, dipandang sebentar dulu.
  useEffect(() => {
    if (!nyala) return undefined;
    const t = setTimeout(() => selesai.current(pilih), 2400);
    return () => clearTimeout(t);
  }, [nyala, pilih]);

  const ambil = (k) => {
    if (nyala || k === pilih) return;
    playSfx('paperSlide');
    Object.assign(st.current, { lama: st.current.pilih, pilih: k, maju: 0 });
    setPilih(k);
  };
  return (
    <div className="absolute inset-0 flex items-center justify-center gap-6 bg-[#22160f]/75 p-3 portrait:flex-col md:gap-14">
      <canvas ref={kanvas} width={W} height={H} aria-hidden="true" className="tp-naik" style={{ height: 'min(94dvh, 74vw, 720px)', aspectRatio: `${W} / ${H}` }} />
      <div className="w-[min(320px,40vw)] text-[#4a3022] portrait:w-[min(420px,92vw)]">
        <div className="rounded-2xl bg-[#fff8ea] px-5 py-4 shadow-2xl">
          <p aria-live="polite" className="text-[17px] leading-snug md:text-xl" style={{ fontFamily: '"Fraunces Variable", Georgia, serif' }}>
            {nyala ? 'Sekarang rumahnya kelihatan dari jalan.' : 'Kertas yang mana?'}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {KERTAS.map((k, i) => (
              <button
                key={k.nama}
                ref={i === 0 ? pertama : null}
                type="button"
                data-jawab
                disabled={nyala}
                aria-pressed={pilih === i}
                onClick={() => ambil(i)}
                className={`flex min-h-[44px] items-center gap-2.5 rounded-full border bg-white pl-2 pr-3 text-left text-[15px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b5562f] ${pilih === i ? 'border-[#b5562f] ring-1 ring-[#b5562f]' : 'border-[#b5562f]/35 hover:bg-[#ffe9d2]'}`}
              >
                <span className="h-7 w-7 shrink-0 rounded-full ring-1 ring-black/10" style={{ backgroundColor: k.warna }} />
                {k.nama.slice(0, -1)}
              </button>
            ))}
          </div>
        </div>
        {pilih !== null && !nyala && (
          <button
            type="button"
            data-jawab
            onClick={() => {
              playSfx('chime');
              denting(2, 0.5);
              st.current.tujuan = 1;
              setNyala(true);
            }}
            className="tp-naik mt-3 min-h-[48px] rounded-full bg-[#b5562f] px-6 text-[15px] font-medium text-white shadow-lg hover:bg-[#9c4624] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Nyalakan
          </button>
        )}
      </div>
    </div>
  );
}
