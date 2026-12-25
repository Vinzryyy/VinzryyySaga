/**
 * Suara Lemari Eli, semuanya dibuat Web Audio (tanpa berkas, tanpa lisensi,
 * tanpa suara orang). Memakai AudioContext dan tombol suara yang sama dengan
 * mini game lain (lib/gameSfx.js). Setiap resep menerima (ctx, keluaran, opsi),
 * jadi bisa dirender juga di OfflineAudioContext untuk diukur.
 */
import { readSoundOn, soundContext, subscribeSound } from './gameSfx.js';

const derau = new WeakMap();
/** Dua detik derau putih, dibuat sekali per context. */
const bufferDerau = (c) => {
  if (!derau.has(c)) {
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    derau.set(c, b);
  }
  return derau.get(c);
};

/** Desir: derau yang disaring, frekuensinya bergerak dari → ke. */
const desir = (c, out, { mulai = 0, lama = 0.3, keras = 0.1, dari = 900, ke = 2600, q = 0.8, naik = 0.35 }) => {
  const t = c.currentTime + mulai;
  const src = c.createBufferSource();
  src.buffer = bufferDerau(c);
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = q;
  f.frequency.setValueAtTime(dari, t);
  f.frequency.exponentialRampToValueAtTime(ke, t + lama);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(keras, t + lama * naik);
  g.gain.exponentialRampToValueAtTime(0.0001, t + lama);
  src.connect(f).connect(g).connect(out);
  src.start(t, Math.random());
  src.stop(t + lama + 0.02);
};
const nada = (c, out, { hz, ke, mulai = 0, lama = 0.3, keras = 0.05, bentuk = 'sine' }) => {
  const t = c.currentTime + mulai;
  const o = c.createOscillator();
  o.type = bentuk;
  o.frequency.setValueAtTime(hz, t);
  if (ke) o.frequency.exponentialRampToValueAtTime(ke, t + lama);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(keras, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + lama);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + lama + 0.02);
};
/** Satu bilah kotak musik: nada dasar, dan harmonik tinggi yang cepat hilang. */
const bilah = (c, out, hz, mulai, keras = 0.05) => {
  nada(c, out, { hz, mulai, lama: 1.5, keras });
  nada(c, out, { hz: hz * 3.01, mulai, lama: 0.35, keras: keras * 0.3 });
  nada(c, out, { hz: hz * 5.4, mulai, lama: 0.12, keras: keras * 0.15 });
};
const ketuk = (c, out, mulai, hz) => {
  nada(c, out, { hz, ke: hz * 0.6, mulai, lama: 0.07, keras: 0.1, bentuk: 'triangle' });
  desir(c, out, { mulai, lama: 0.035, keras: 0.12, dari: 2400, ke: 1500, naik: 0.05 });
};

// Pentatonik C: nada apa pun yang berdekatan tetap akur.
const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98];

export const RESEP = {
  /** Mengelus kepala: rambut berdesir, lalu satu bilah yang makin tinggi; ngambek = dua nada turun. */
  elus: (c, out, { ke = 1, ngambek = false } = {}) => {
    desir(c, out, { lama: 0.2, keras: 0.07, dari: 1800, ke: 3400 });
    if (ngambek) {
      nada(c, out, { hz: 330, ke: 290, mulai: 0.05, lama: 0.14, keras: 0.05, bentuk: 'triangle' });
      nada(c, out, { hz: 262, ke: 215, mulai: 0.2, lama: 0.22, keras: 0.05, bentuk: 'triangle' });
    } else bilah(c, out, PENTA[Math.min(ke + 1, PENTA.length - 1)], 0.05, 0.04);
  },
  /** Dicolek: "boing" kecil yang makin tinggi; di hidung lebih melengking. */
  colek: (c, out, { ke = 1, hidung = false } = {}) => {
    const hz = (hidung ? 620 : 380) * 1.09 ** Math.min(ke - 1, 5);
    nada(c, out, { hz, ke: hz * 1.9, lama: 0.09, keras: 0.07 });
    nada(c, out, { hz: hz * 1.7, ke: hz * 1.05, mulai: 0.09, lama: 0.16, keras: 0.05 });
  },
  /** Tos: tepukan, lalu dua bilah riang. */
  tos: (c, out, { ke = 1 } = {}) => {
    desir(c, out, { lama: 0.07, keras: 0.3, dari: 1900, ke: 1100, naik: 0.04 });
    bilah(c, out, PENTA[Math.min(ke + 1, 5)], 0.07, 0.04);
    bilah(c, out, PENTA[Math.min(ke + 3, 8)], 0.15, 0.04);
  },
  stiker: (c, out) => nada(c, out, { hz: 520, ke: 980, lama: 0.08, keras: 0.06 }),
  /** Kain ringan bergeser: atasan, bawahan, luaran. */
  kain: (c, out) => {
    desir(c, out, { lama: 0.22, keras: 0.16, dari: 1100, ke: 2900 });
    desir(c, out, { mulai: 0.13, lama: 0.26, keras: 0.11, dari: 2600, ke: 1200 });
  },
  /** Gaun berputar: desir panjang yang naik lalu turun. */
  putar: (c, out) => {
    desir(c, out, { lama: 0.42, keras: 0.17, dari: 500, ke: 2400 });
    desir(c, out, { mulai: 0.26, lama: 0.5, keras: 0.13, dari: 2600, ke: 600 });
  },
  /** Mendarat dengan sepatu baru: tok, tok. */
  sepatu: (c, out) => {
    ketuk(c, out, 0.44, 300);
    ketuk(c, out, 0.55, 260);
  },
  aksesori: (c, out) => [2093, 2637, 3136].forEach((hz, i) => nada(c, out, { hz, mulai: i * 0.05, lama: 0.3, keras: 0.026 })),
  latar: (c, out) => desir(c, out, { lama: 0.75, keras: 0.15, dari: 260, ke: 800, naik: 0.45 }),
  /** Garis waktu digeser: detik kecil, makin baru makin tinggi (`di` 0–1). */
  detik: (c, out, { di = 0 } = {}) => nada(c, out, { hz: PENTA[Math.round(di * (PENTA.length - 1))], lama: 0.07, keras: 0.028, bentuk: 'triangle' }),
  /** Benda kenangan dibuka: kotak musik pendek, nadanya beda untuk tiap benda (`ke`). */
  kenangan: (c, out, { ke = 0 } = {}) => {
    const lagu = [[0, 2, 4, 7], [2, 4, 5, 7], [4, 3, 5, 7], [0, 3, 5, 8], [2, 5, 4, 7], [0, 4, 3, 5], [5, 4, 2, 3], [3, 5, 3, 7], [0, 2, 5, 8]][ke % 9];
    lagu.forEach((n, i) => bilah(c, out, PENTA[n], i * 0.19 + (i === 3 ? 0.08 : 0), 0.055));
  },
  simpan: (c, out) => {
    bilah(c, out, PENTA[3], 0, 0.045);
    bilah(c, out, PENTA[5], 0.11, 0.045);
  },
  /** Rana kamera: kartu tersimpan. */
  kamera: (c, out) => {
    ketuk(c, out, 0, 900);
    desir(c, out, { mulai: 0.05, lama: 0.09, keras: 0.1, dari: 3200, ke: 1800 });
    ketuk(c, out, 0.13, 700);
  },
};

const terakhir = {};
/** Bunyikan satu efek; diam kalau suara dimatikan atau tidak didukung. */
export const bunyi = (nama, opsi) => {
  if (!RESEP[nama] || !readSoundOn()) return;
  const kini = Date.now();
  if (kini - (terakhir[nama] || 0) < 55) return;
  terakhir[nama] = kini;
  const c = soundContext();
  if (!c) return;
  try {
    RESEP[nama](c, c.destination, opsi);
  } catch {
    /* suara boleh gagal */
  }
};

// ── Suasana: berulang pelan di bawah semuanya ─────────────────────────

const lapisan = (c, out, { jenis, hz, q = 0.7, keras }) => {
  const src = c.createBufferSource();
  src.buffer = bufferDerau(c);
  src.loop = true;
  const f = c.createBiquadFilter();
  f.type = jenis;
  f.frequency.value = hz;
  f.Q.value = q;
  const g = c.createGain();
  g.gain.value = keras;
  src.connect(f).connect(g).connect(out);
  src.start(0, Math.random());
  return { src, f, g };
};
/** Ayunan pelan pada satu parameter (angin yang datang dan pergi). */
const ayun = (c, param, hz, besar) => {
  const o = c.createOscillator();
  o.frequency.value = hz;
  const g = c.createGain();
  g.gain.value = besar;
  o.connect(g).connect(param);
  o.start();
  return { src: o };
};
const angin = (c, out, hz, keras) => {
  const l = lapisan(c, out, { jenis: 'bandpass', hz, q: 0.9, keras });
  return [l, ayun(c, l.f.frequency, 0.11, hz * 0.35), ayun(c, l.g.gain, 0.17, keras * 0.5)];
};

/** `titik`: bunyi kecil acak di atas alasnya; `jeda` dalam milidetik [paling cepat, paling lama]. */
export const SUASANA = {
  hujan: {
    alas: (c, out) => [lapisan(c, out, { jenis: 'bandpass', hz: 3400, q: 0.5, keras: 0.03 }), lapisan(c, out, { jenis: 'lowpass', hz: 700, keras: 0.045 })],
    titik: (c, out) => {
      const hz = 900 + Math.random() * 1500;
      nada(c, out, { hz, ke: hz * 1.35, lama: 0.05, keras: 0.012 + Math.random() * 0.012 });
    },
    jeda: [70, 380],
  },
  salju: { alas: (c, out) => angin(c, out, 420, 0.05), titik: (c, out) => nada(c, out, { hz: PENTA[5 + Math.floor(Math.random() * 4)] * 2, lama: 1.4, keras: 0.007 }), jeda: [2200, 5200] },
  kelopak: { alas: (c, out) => angin(c, out, 700, 0.03), titik: (c, out) => nada(c, out, { hz: PENTA[4 + Math.floor(Math.random() * 5)] * 2, lama: 1.1, keras: 0.009 }), jeda: [1600, 4200] },
  /** Angin sore dan daun kering yang berdesir. */
  daun: { alas: (c, out) => angin(c, out, 560, 0.04), titik: (c, out) => desir(c, out, { lama: 0.35 + Math.random() * 0.4, keras: 0.02, dari: 2600, ke: 4200, naik: 0.4 }), jeda: [1400, 4200] },
  gelembung: {
    alas: (c, out) => { const l = lapisan(c, out, { jenis: 'lowpass', hz: 260, keras: 0.08 }); return [l, ayun(c, l.g.gain, 0.12, 0.03)]; },
    titik: (c, out) => { const hz = 380 + Math.random() * 520; nada(c, out, { hz, ke: hz * 1.8, lama: 0.09, keras: 0.014 }); },
    jeda: [260, 1500],
  },
  /** Jangkrik jauh. */
  kunang: { alas: (c, out) => angin(c, out, 340, 0.025), titik: (c, out) => [0, 0.07, 0.14].forEach((mulai) => nada(c, out, { hz: 4300, mulai, lama: 0.045, keras: 0.0045 })), jeda: [900, 2600] },
  /** Letusan jauh: dentum rendah lalu gemeresik. */
  kembangapi: {
    alas: (c, out) => angin(c, out, 300, 0.02),
    titik: (c, out) => {
      nada(c, out, { hz: 95, ke: 45, lama: 0.5, keras: 0.05 });
      desir(c, out, { mulai: 0.12, lama: 0.7, keras: 0.025, dari: 5200, ke: 2400 });
    },
    jeda: [1700, 4200],
  },
  /** Laut: derau rendah yang datang dan pergi. */
  ombak: { alas: (c, out) => { const l = lapisan(c, out, { jenis: 'lowpass', hz: 620, keras: 0.06 }); return [l, ayun(c, l.g.gain, 0.12, 0.045), ayun(c, l.f.frequency, 0.12, 260)]; }, titik: (c, out) => desir(c, out, { lama: 1.8, keras: 0.02, dari: 1200, ke: 3000, naik: 0.5 }), jeda: [4200, 8000] },
};

/**
 * Putar suasana sampai fungsi yang dikembalikan dipanggil. `sibuk()` = true
 * (lagu atau cutscene sedang jalan) menurunkannya sampai diam. Baru mulai
 * sesudah pemain menyentuh halaman, sesuai aturan browser.
 */
export const putarSuasana = (jenis, sibuk = () => false) => {
  const S = SUASANA[jenis];
  if (!S || typeof window === 'undefined') return () => {};
  let hidup = null; // { c, master, simpul }
  let titikId = 0;
  let tutup = false;
  const mati = () => {
    clearTimeout(titikId);
    if (!hidup) return;
    const { c, master, simpul } = hidup;
    hidup = null;
    master.gain.cancelScheduledValues(c.currentTime);
    master.gain.setTargetAtTime(0, c.currentTime, 0.18);
    simpul.forEach((s) => s.src.stop(c.currentTime + 1));
    setTimeout(() => master.disconnect(), 1200);
  };
  const jadwal = () => {
    titikId = setTimeout(() => {
      if (!hidup) return;
      if (hidup.c.state === 'running' && !document.hidden) S.titik(hidup.c, hidup.master);
      jadwal();
    }, S.jeda[0] + Math.random() * (S.jeda[1] - S.jeda[0]));
  };
  const nyala = () => {
    if (tutup || hidup || !readSoundOn()) return;
    const c = soundContext();
    if (!c) return;
    const master = c.createGain();
    master.gain.value = 0;
    master.connect(c.destination);
    hidup = { c, master, simpul: S.alas(c, master) };
    jadwal();
    atur();
  };
  const atur = () => {
    if (hidup) hidup.master.gain.setTargetAtTime(document.hidden || sibuk() ? 0 : 1, hidup.c.currentTime, 0.5);
  };
  const cekId = setInterval(atur, 400);
  const lepas = subscribeSound((on) => (on ? nyala() : mati()));
  const sentuh = () => nyala();
  if (navigator.userActivation?.hasBeenActive) nyala();
  window.addEventListener('pointerdown', sentuh);
  window.addEventListener('keydown', sentuh);
  return () => {
    tutup = true;
    clearInterval(cekId);
    lepas();
    window.removeEventListener('pointerdown', sentuh);
    window.removeEventListener('keydown', sentuh);
    mati();
  };
};
