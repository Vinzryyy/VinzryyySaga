/**
 * Muka dial menara (kanvas → tekstur), sama gaya kertas krem dengan jam
 * WIB di Peta (drawClockFace), supaya kedelapan dial tampak satu set.
 *
 * - Dial depan yagura kiri: hitung mundur menuju ulang tahun Eli (atau
 *   acara Eli ≤ 14 hari, sama seperti dial atas versi lama). Busur kuning
 *   = sisa tahun, jarum di ujung busur, angka hari di bawah.
 * - Dial depan yagura kanan: roda kalender 12 bulan, titik emas di tanggal
 *   penting Eli (ulang tahun lebih besar), jarum menunjuk hari ini.
 * - Enam dial lain: jam WIB sungguhan (drawClockFace dari Peta).
 *
 * UV dial: u ke kanan penonton, v = 0 di atas (glTF), jadi kanvas dipakai
 * dengan flipY = false.
 */
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

const FONT = '"Fraunces Variable", Georgia, serif';
const INK = '#33251a';
const INK_SOFT = 'rgba(51,37,26,0.55)';
const GOLD = '#c8963e';
const MONTH_INITIAL = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const MONTH_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'];
const MONTH_START = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334].map((d) => d / 365);

const TAU = Math.PI * 2;
/** Sudut searah jarum jam dari arah jam 12 → titik di kanvas. */
const at = (c, a, r) => [c + Math.sin(a) * r, c - Math.cos(a) * r];

function paper(ctx, S) {
  const c = S / 2;
  ctx.clearRect(0, 0, S, S);
  const bg = ctx.createRadialGradient(c, c * 0.9, S * 0.05, c, c, S * 0.52);
  bg.addColorStop(0, '#fbf3e2');
  bg.addColorStop(1, '#e6d4b0');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, S, S);
  // Serat kertas washi: goresan tipis acak (tetap, bukan Math.random).
  ctx.strokeStyle = 'rgba(120,92,60,0.07)';
  ctx.lineWidth = S * 0.002;
  for (let i = 0; i < 70; i++) {
    const x = ((i * 97) % 101) / 101;
    const y = ((i * 61) % 89) / 89;
    const a = ((i * 37) % 360) * (Math.PI / 180);
    const l = S * (0.04 + ((i * 13) % 7) * 0.01);
    ctx.beginPath();
    ctx.moveTo(x * S, y * S);
    ctx.lineTo(x * S + Math.cos(a) * l, y * S + Math.sin(a) * l);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(60,40,26,0.85)';
  ctx.lineWidth = S * 0.012;
  ctx.beginPath();
  ctx.arc(c, c, S * 0.455, 0, TAU);
  ctx.stroke();
}

function hand(ctx, S, angle, len, width, tail, color) {
  const c = S / 2;
  ctx.save();
  ctx.translate(c, c);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-width * 0.5, S * tail);
  ctx.lineTo(-width * 0.5, -S * len * 0.74);
  ctx.lineTo(0, -S * len);
  ctx.lineTo(width * 0.5, -S * len * 0.74);
  ctx.lineTo(width * 0.5, S * tail);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function cap(ctx, S) {
  const c = S / 2;
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(c, c, S * 0.034, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#5a3a1a';
  ctx.beginPath();
  ctx.arc(c, c, S * 0.013, 0, TAU);
  ctx.fill();
}

function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU - Math.PI / 2;
    const rr = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

/** { daysUntil, yearFraction (0 = hari H, 1 = setahun lagi), isOverride } */
export function drawCountdownFace(canvas, { daysUntil, yearFraction, isOverride }) {
  const ctx = canvas.getContext('2d');
  const S = canvas.width;
  const c = S / 2;
  paper(ctx, S);
  const a = THREE.MathUtils.clamp(yearFraction, 0, 1) * TAU;
  // Sisa tahun: busur kuning dari jam 12 searah jarum jam.
  ctx.fillStyle = 'rgba(222,160,72,0.3)';
  ctx.beginPath();
  ctx.moveTo(c, c);
  ctx.arc(c, c, S * 0.43, -Math.PI / 2, -Math.PI / 2 + a);
  ctx.closePath();
  ctx.fill();
  // 52 titik minggu, 12 garis bulan.
  ctx.fillStyle = INK;
  for (let i = 0; i < 52; i++) {
    const [x, y] = at(c, (i / 52) * TAU, S * 0.408);
    ctx.beginPath();
    ctx.arc(x, y, S * 0.0055, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = S * 0.011;
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * TAU;
    const [x0, y0] = at(c, ang, S * 0.37);
    const [x1, y1] = at(c, ang, S * 0.43);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  // Hari H di jam 12: bintang emas.
  ctx.fillStyle = GOLD;
  star(ctx, c, c - S * 0.4, S * 0.04);
  // Label atas.
  ctx.fillStyle = INK_SOFT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${Math.round(S * 0.05)}px ${FONT}`;
  ctx.fillText(isOverride ? 'ELI TAMPIL' : 'ULANG TAHUN ELI', c, c - S * 0.215);
  // Jarum (di atas busur), lalu angka hari di kartu kecil supaya terbaca.
  ctx.shadowColor = 'rgba(40,24,12,0.35)';
  ctx.shadowBlur = S * 0.012;
  ctx.shadowOffsetY = S * 0.006;
  hand(ctx, S, a, 0.4, S * 0.03, 0.06, '#2c1e15');
  ctx.shadowColor = 'transparent';
  const label = daysUntil === 0 ? 'HARI INI' : String(daysUntil);
  const big = daysUntil === 0 ? S * 0.09 : S * 0.15;
  ctx.font = `600 ${Math.round(big)}px ${FONT}`;
  const w = Math.max(S * 0.24, ctx.measureText(label).width + S * 0.08);
  ctx.fillStyle = 'rgba(251,243,226,0.92)';
  ctx.beginPath();
  ctx.roundRect(c - w / 2, c + S * 0.09, w, S * 0.215, S * 0.05);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.fillText(label, c, c + S * 0.172);
  if (daysUntil !== 0) {
    ctx.font = `600 ${Math.round(S * 0.042)}px ${FONT}`;
    ctx.fillStyle = INK_SOFT;
    ctx.fillText('HARI LAGI', c, c + S * 0.262);
  }
  cap(ctx, S);
}

/**
 * { todayFrac, day, month (0..11), dates: [{ frac, birthday }] }.
 * frac = posisi dalam tahun (0 = 1 Januari).
 */
export function drawCalendarFace(canvas, { todayFrac, day, month, dates }) {
  const ctx = canvas.getContext('2d');
  const S = canvas.width;
  const c = S / 2;
  paper(ctx, S);
  // Dua belas bulan: belang lembut, garis batas, huruf awal.
  for (let m = 0; m < 12; m++) {
    const a0 = MONTH_START[m] * TAU;
    const a1 = (m < 11 ? MONTH_START[m + 1] : 1) * TAU;
    if (m % 2 === 0) {
      ctx.fillStyle = 'rgba(150,110,70,0.08)';
      ctx.beginPath();
      ctx.arc(c, c, S * 0.44, a0 - Math.PI / 2, a1 - Math.PI / 2);
      ctx.arc(c, c, S * 0.25, a1 - Math.PI / 2, a0 - Math.PI / 2, true);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = S * 0.007;
    const [x0, y0] = at(c, a0, S * 0.25);
    const [x1, y1] = at(c, a0, S * 0.44);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    const [tx, ty] = at(c, (a0 + a1) / 2, S * 0.31);
    ctx.fillStyle = m === month ? INK : INK_SOFT;
    ctx.font = `600 ${Math.round(S * 0.058)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(MONTH_INITIAL[m], tx, ty);
  }
  ctx.strokeStyle = INK_SOFT;
  ctx.lineWidth = S * 0.005;
  ctx.beginPath();
  ctx.arc(c, c, S * 0.25, 0, TAU);
  ctx.stroke();
  // Tanggal penting Eli: titik emas di cincin luar.
  for (const d of dates) {
    const [x, y] = at(c, d.frac * TAU, S * 0.395);
    ctx.fillStyle = GOLD;
    if (d.birthday) {
      star(ctx, x, y, S * 0.036);
    } else {
      ctx.beginPath();
      ctx.arc(x, y, S * 0.017, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(90,58,26,0.6)';
      ctx.lineWidth = S * 0.003;
      ctx.stroke();
    }
  }
  // Hari ini di tengah, jarum ke posisinya.
  ctx.fillStyle = INK;
  ctx.font = `600 ${Math.round(S * 0.1)}px ${FONT}`;
  ctx.fillText(String(day), c, c - S * 0.075);
  ctx.font = `600 ${Math.round(S * 0.045)}px ${FONT}`;
  ctx.fillStyle = INK_SOFT;
  ctx.fillText(MONTH_SHORT[month], c, c + S * 0.135);
  ctx.shadowColor = 'rgba(40,24,12,0.35)';
  ctx.shadowBlur = S * 0.012;
  ctx.shadowOffsetY = S * 0.006;
  hand(ctx, S, todayFrac * TAU, 0.43, S * 0.024, 0.0, '#2c1e15');
  cap(ctx, S);
}

/**
 * Tekstur kanvas yang digambar ulang saat `version` berubah (dan sekali
 * lagi setelah font Fraunces siap). draw(canvas) boleh berganti tiap render.
 */
export function useFaceTexture(size, draw, version) {
  const drawRef = useRef(draw);
  useLayoutEffect(() => {
    drawRef.current = draw;
  });
  const tex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const t = new THREE.CanvasTexture(canvas);
    t.flipY = false;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [size]);
  useEffect(() => {
    let alive = true;
    const run = () => {
      if (!alive) return;
      drawRef.current(tex.image);
      tex.needsUpdate = true;
    };
    run();
    document.fonts?.ready?.then(run);
    return () => {
      alive = false;
    };
  }, [tex, version]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}
