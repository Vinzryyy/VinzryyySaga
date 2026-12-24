/**
 * Suara yang ikut tempat, disintesis tanpa berkas: ombak di pantai, hujan,
 * angklung dekat pendopo Bandung selagi gurunya mengajar, burung siang hari,
 * jangkrik malam hari, dan denting ramai di pusat kota. Musik kota ikut
 * mengecil di pantai. Ikut tombol suara kota; diam saat kota dijeda.
 */
import { useEffect } from 'react';
import { readDuckFactor, readEnabled, readVolume, writeTempat } from '../../../../lib/townAudioBus';
import { sfxContext } from '../../../../lib/townSfx';
import { playTrainSfx } from '../../../../lib/trainSfx';
import { islandWalkLimit } from '../PetaIsland';
import { hujan } from '../cuaca';
import { nightOf, townHour } from '../dayClock';
import { WARGA, adaPada } from '../linimasa/daftarWarga';
import { BANDUNG, bandungToWorld } from '../linimasa/bandung';
import { PUTARAN, acara, putaranKendang } from '../linimasa/irama';
import { getJejak } from '../linimasa/jejak';
import { linimasaActive } from '../linimasa/layout';
import { buatSuaraPulau, lapisanPulau } from './suaraPulau';

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const guru = WARGA.find((w) => w.id === 'angklung');
const PENDOPO = bandungToWorld(...guru.di);
// Pelog-ish lembut: C D E G A; tiap larik satu kalimat pendek.
const LAGU = [
  [523.25, 587.33, 659.25, 783.99, 659.25],
  [783.99, 880, 783.99, 659.25, 523.25],
  [659.25, 659.25, 587.33, 523.25],
  [523.25, 659.25, 783.99, 880, 783.99, 659.25],
];
const PUSAT = [392, 440, 523.25, 587.33, 659.25, 783.99];

function gemuruh(ctx, tipe, freq, q) {
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = tipe;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.value = 0;
  src.connect(f).connect(g).connect(ctx.destination);
  src.start();
  return { g, f, stop: () => src.stop() };
}
function nada(ctx, f0, f1, peak, dur, tipe = 'sine') {
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  o.type = tipe;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.7);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

/** Kuat tiap suara di (x, z), 0..1; murni supaya bisa diuji. */
export function suaraDi(x, z, jam, diBandung) {
  const r = Math.hypot(x, z);
  const bdg = diBandung ? clamp01(1.25 - Math.hypot(x - BANDUNG.x, z - BANDUNG.z) / 9) : 0;
  const tepi = islandWalkLimit(x, z, 0) - r;
  const laut = Math.max(clamp01(1.25 - tepi / 6), bdg * 0.25);
  const malam = nightOf(jam);
  const angklung = diBandung && adaPada(guru.jam, jam) ? clamp01(1.1 - Math.hypot(x - PENDOPO.x, z - PENDOPO.z) / 9) : 0;
  // Kendang latihan dari sanggar: samar di jalan toko, jelas di depan pintunya.
  const kendang = diBandung && jam >= 7 && jam < 22 ? clamp01(1.12 - Math.hypot(x - PENDOPO.x, z - PENDOPO.z) / 10) ** 1.4 : 0;
  const pusat = clamp01(1.3 - r / 8) * (1 - 0.75 * malam);
  return { laut, angklung, kendang, pusat, malam, musik: clamp01(1 - 0.55 * laut * (1 - bdg) - 0.6 * Math.max(angklung, 0.8 * kendang)) };
}

export default function SuaraTempat({ bus }) {
  useEffect(() => {
    let N = null;
    let pukulan = [];
    let kerasKendang = 0;
    const kapan = { kendang: 1, angklung: 10, pusat: 3, satwa: 2 };
    let larik = 0;
    let antre = []; // [detik, nada]
    const tick = () => {
      const s = bus.jalan?.duduk?.b.hanabi ? { ...bus.jalan, ...bus.jalan.duduk.b } : bus.jalan;
      const vol = !document.hidden && readEnabled() && readDuckFactor() > 0 ? Math.min(1.4, readVolume() / 0.25) : 0;
      const ctx = N?.ctx ?? (vol > 0 ? sfxContext() : null);
      if (!s || !ctx || ctx.state !== 'running') return;
      if (!N) N = { ctx, laut: gemuruh(ctx, 'lowpass', 520, 0.4), hujan: gemuruh(ctx, 'highpass', 2600, 0.2), pulau: buatSuaraPulau(ctx, gemuruh, nada) };
      const t = ctx.currentTime;
      const S = suaraDi(s.x, s.z, townHour(), linimasaActive());
      const h = hujan();
      const L = lapisanPulau(s.x, s.z);
      if (linimasaActive()) N.pulau.tick(t, L, { vol, malam: S.malam, hujan: h, diam: Boolean(s.ride) });
      writeTempat(Math.round(S.musik * (1 - 0.25 * h) * 10) / 10);
      const dalam = s.ride ? 0.35 : 1;
      // Ombak: datang dan surut tiap ±9 detik.
      const alun = 0.45 + 0.55 * Math.sin(t * 0.7) ** 2;
      N.laut.g.gain.setTargetAtTime(0.04 * Math.max(S.laut, 1.5 * L.senja) * alun * vol * dalam, t, 0.5);
      N.laut.f.frequency.setTargetAtTime(360 + 420 * alun, t, 0.5);
      N.hujan.g.gain.setTargetAtTime(0.022 * h * vol * dalam, t, 0.6);
      if (vol === 0 || s.ride) {
        antre = [];
        kerasKendang = 0;
        return;
      }
      if (S.angklung > 0.05 && t > kapan.angklung) {
        const L = LAGU[larik++ % LAGU.length];
        antre = L.map((f, i) => [t + 0.1 + i * 0.95, f]);
        kapan.kendang = t + L.length * 0.95 + 0.4;
        kapan.angklung = t + L.length * 0.95 + 2 * PUTARAN + 1.6;
      }
      // Bergantian dengan angklung; diam selagi panggung atau air mancur punya kendangnya sendiri.
      kerasKendang = getJejak().rampak || acara.k > 0.1 ? 0 : 0.6 * S.kendang * Math.min(1, vol) * (1 - 0.5 * h);
      if (kerasKendang > 0.02 && t > kapan.kendang) {
        pukulan = putaranKendang(2).map(([at, b]) =>
          setTimeout(() => kerasKendang > 0.02 && playTrainSfx(b === 'gong' ? 'gong' : 'kendang', kerasKendang, 0, b), at * 1000),
        );
        kapan.kendang = t + 2 * PUTARAN + 3;
      }
      while (antre.length && antre[0][0] <= t) playTrainSfx('angklung', 0.32 * S.angklung * Math.min(1, vol), 0, antre.shift()[1]);
      if (S.pusat > 0.15 && h < 0.3 && t > kapan.pusat) {
        const f = PUSAT[Math.floor(Math.random() * PUSAT.length)];
        nada(ctx, f, f, 0.011 * S.pusat * vol, 0.9, 'triangle');
        if (Math.random() < 0.5) setTimeout(() => nada(ctx, f * 1.5, f * 1.5, 0.007 * S.pusat * vol, 0.8, 'triangle'), 210);
        kapan.pusat = t + 1.4 + Math.random() * 3.2;
      }
      if (h < 0.3 && t > kapan.satwa) {
        if (S.malam > 0.6) {
          for (let i = 0; i < 3; i++) setTimeout(() => nada(ctx, 4300, 4250, 0.0035 * vol, 0.05), i * 75);
          kapan.satwa = t + 0.9 + Math.random() * 1.4;
        } else {
          const f = 2300 + Math.random() * 1300;
          const n = 2 + Math.floor(Math.random() * 3);
          for (let i = 0; i < n; i++) setTimeout(() => nada(ctx, f, f * (1.1 + 0.2 * Math.random()), 0.005 * vol, 0.12), i * 150);
          kapan.satwa = t + 3 + Math.random() * 6;
        }
      } else if (h > 0.3 && t > kapan.satwa) {
        // Kodok bersahutan selama hujan.
        for (let i = 0; i < 2; i++) setTimeout(() => nada(ctx, 210 + Math.random() * 50, 165, 0.012 * vol, 0.16, 'sawtooth'), i * 230);
        kapan.satwa = t + 1.8 + Math.random() * 3;
      }
    };
    const id = setInterval(tick, 200);
    return () => {
      clearInterval(id);
      pukulan.forEach(clearTimeout);
      writeTempat(1);
      if (!N) return;
      N.pulau.stop();
      for (const q of [N.laut, N.hujan]) {
        q.g.gain.setTargetAtTime(0, N.ctx.currentTime, 0.1);
        setTimeout(q.stop, 600);
      }
    };
  }, [bus]);
  return null;
}
