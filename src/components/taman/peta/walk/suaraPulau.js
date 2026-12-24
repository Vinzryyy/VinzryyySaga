/**
 * Lapisan suara khas tiap pulau, disintesis tanpa berkas: lalu lintas Jakarta
 * di Tunas, gumam penonton di Sorot, angin dan genta di Langit Biru, kotak
 * musik di Mimpi, ombak, camar, dan lonceng pelampung di Terminal Senja.
 * Bandung dan kota punya suaranya sendiri di SuaraTempat.jsx.
 */
import { ISLAND_BY_ID, TERRACE } from '../linimasa/layout';
import { LANTAI_MIMPI } from '../linimasa/jejakMimpi';

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const P = (id) => ({ x: ISLAND_BY_ID[id].x, z: ISLAND_BY_ID[id].z });
/** [pusat, jarak penuh, jarak hilang]. */
const TEMPAT = {
  tunas: [P('tunas'), 3.5, 9],
  sorot: [P('sorot'), 3.5, 9.5],
  langit: [P('langit'), 3.5, 9],
  mimpi: [LANTAI_MIMPI, 3, 8],
  senja: [TERRACE, 2, 5.2],
};
/** Kuat lapisan tiap pulau di (x, z), 0..1. */
export function lapisanPulau(x, z) {
  const out = {};
  for (const [id, [c, dekat, jauh]] of Object.entries(TEMPAT)) {
    const u = clamp01((jauh - Math.hypot(x - c.x, z - c.z)) / (jauh - dekat));
    out[id] = u * u * (3 - 2 * u);
  }
  // Teras senja ada di pulau Mimpi: di sana lautnya yang terdengar.
  out.mimpi *= 1 - 0.85 * out.senja;
  return out;
}

// Kotak musik: frasa pendek pentatonik, not kosong = jeda.
const FRASA = [
  [1046.5, 1318.5, 1568, null, 1318.5, 1174.7, 1046.5],
  [1568, 1318.5, 1174.7, 1318.5, null, 1046.5],
  [1174.7, 1318.5, 1568, 1760, null, 1568, 1318.5],
];
const acak = (a, b) => a + Math.random() * (b - a);

/** Dipanggil tiap detak SuaraTempat. gemuruh dan nada = alat bunyinya. */
export function buatSuaraPulau(ctx, gemuruh, nada) {
  const N = {
    jalan: gemuruh(ctx, 'lowpass', 210, 0.5),
    gumam: gemuruh(ctx, 'bandpass', 620, 0.9),
    angin: gemuruh(ctx, 'bandpass', 420, 0.8),
  };
  const kapan = { jalan: 4, sorak: 8, dentum: 2, genta: 2, kotak: 3, camar: 4, lonceng: 6 };
  const tunda = new Set();
  const nanti = (ms, fn) => {
    const id = setTimeout(() => {
      tunda.delete(id);
      fn();
    }, ms);
    tunda.add(id);
  };
  const giliran = (k, t, a, b) => {
    if (t < kapan[k]) return false;
    kapan[k] = t + acak(a, b);
    return true;
  };
  let frasa = 0;
  return {
    tick(t, L, { vol, malam, hujan, diam }) {
      const v = diam ? 0 : vol;
      const atur = (n, g) => n.g.gain.setTargetAtTime(g * v, t, 0.6);
      atur(N.jalan, 0.05 * L.tunas * (0.75 + 0.25 * Math.sin(t * 0.31)) * (1 - 0.4 * malam));
      atur(N.gumam, 0.011 * L.sorot * (0.7 + 0.3 * Math.sin(t * 0.9) * Math.sin(t * 0.37)));
      N.angin.f.frequency.setTargetAtTime(380 + 190 * Math.sin(t * 0.23) + 80 * Math.sin(t * 0.71), t, 0.5);
      atur(N.angin, 0.02 * Math.max(L.langit, 0.5 * L.senja) * (0.6 + 0.4 * Math.sin(t * 0.29 + 1)));
      if (v <= 0) return;
      // Klakson jauh di antara gedung.
      if (L.tunas > 0.2 && giliran('jalan', t, 9, 20)) {
        const g = 0.0045 * L.tunas * v;
        nada(ctx, 415, 415, g, 0.22, 'triangle');
        if (Math.random() < 0.5) nanti(280, () => nada(ctx, 415, 415, g, 0.3, 'triangle'));
      }
      // Cek suara: dentum bas empat ketuk, lalu sorak singkat.
      if (L.sorot > 0.2 && giliran('dentum', t, 11, 19)) {
        for (let i = 0; i < 8; i++) nanti(i * 470, () => nada(ctx, 118, 46, 0.03 * L.sorot * v, 0.3));
      }
      if (L.sorot > 0.3 && giliran('sorak', t, 14, 26)) {
        N.gumam.g.gain.setTargetAtTime(0.034 * L.sorot * v, t, 0.35);
        N.gumam.f.frequency.setTargetAtTime(1050, t, 0.3);
        nanti(900, () => N.gumam.f.frequency.setTargetAtTime(620, ctx.currentTime, 0.8));
      }
      // Genta angin kaca: satu sampai tiga denting, lebih sering saat berangin.
      if (L.langit > 0.15 && giliran('genta', t, 2.6, 7.5)) {
        const f = [2093, 2349, 2637, 3136][Math.floor(Math.random() * 4)];
        for (let i = 0; i < 1 + Math.floor(Math.random() * 3); i++) {
          nanti(i * acak(130, 260), () => {
            nada(ctx, f, f, 0.0065 * L.langit * v, 1.7);
            nada(ctx, f * 2.76, f * 2.76, 0.0016 * L.langit * v, 0.7);
          });
        }
      }
      if (L.mimpi > 0.2 && hujan < 0.3 && giliran('kotak', t, 9, 15)) {
        FRASA[frasa++ % FRASA.length].forEach((f, i) => {
          if (f) nanti(i * 390, () => nada(ctx, f, f, 0.0075 * L.mimpi * v, 1.3));
        });
      }
      if (L.senja > 0.2 && malam < 0.6 && hujan < 0.3 && giliran('camar', t, 7, 16)) {
        const f = acak(1250, 1550);
        for (let i = 0; i < 3; i++) nanti(i * 330, () => nada(ctx, f * (1 - i * 0.05), f * 0.66, 0.0045 * L.senja * v, 0.28, 'triangle'));
      }
      if (L.senja > 0.2 && giliran('lonceng', t, 8, 15)) {
        const g = 0.009 * L.senja * v;
        for (const [k, a, d] of [[1, 1, 2.6], [2.4, 0.4, 1.4], [3.9, 0.18, 0.8]]) nada(ctx, 587 * k, 587 * k, g * a, d);
      }
    },
    stop() {
      tunda.forEach(clearTimeout);
      for (const n of Object.values(N)) {
        n.g.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
        setTimeout(n.stop, 600);
      }
    },
  };
}
