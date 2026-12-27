/**
 * Jadwal Kereta Kenangan dan keadaan penumpangnya (murni, tanpa three).
 *
 * Kereta bolak-balik Stasiun Kota ↔ Terminal Senja menurut jam scene. Saat
 * pengunjung menekan "Naik kereta", jamnya digeser sehingga kereta sudah
 * menunggu di stasiun itu (layar sedang gelap), jadi tidak perlu menunggu
 * satu putaran penuh. Pergeseran hanya berlaku di perangkat pengunjung itu.
 */
import { KOTA_STOP, RAIL_LENGTH, STATIONS } from './layout';

export const CAR_OFF = 2.98; // jarak pusat lokomotif → pusat gerbong
const LOCO_HALF = 1.3;
const CAR_HALF = 1.75;
export const SPEED = 1.4;
/** Pintu menutup segini detik setelah pengunjung duduk. */
const BERANGKAT = 3.5;
/** Kereta menunggu lebih lama di tiap stasiun selama ada pengunjung di dalamnya. */
const TUNGGU = 7;

const stopC = (S) => Math.min(RAIL_LENGTH - CAR_OFF - LOCO_HALF, Math.max(CAR_HALF, S.id === 'kota' ? KOTA_STOP : S.s));

/** Jarak rel pusat gerbong saat kereta berhenti di stasiun S. */
export const berhentiDi = stopC;

export const LEGS = (() => {
  const legs = [];
  const wait = (S) => (S.terminal ? 18 : S.id === 'kota' ? 8 : 4);
  const name = (S) => S.island || S.id;
  let start = 0;
  const push = (l) => {
    legs.push({ ...l, start });
    start += l.dur;
  };
  for (const path of [STATIONS, [...STATIONS].reverse()]) {
    for (let i = 0; i < path.length; i++) {
      const here = stopC(path[i]);
      const nextSt = path[i + 1] ?? path[i - 1];
      push({ hold: here, at: path[i].id, dur: wait(path[i]), next: name(nextSt) });
      if (i < path.length - 1) {
        const there = stopC(path[i + 1]);
        const dur = Math.abs(there - here) / SPEED;
        if (dur > 1e-3) push({ from: here, to: there, dur, next: name(path[i + 1]), dari: path[i].id, ke: path[i + 1].id });
      }
    }
  }
  return legs;
})();
export const LOOP = LEGS.reduce((a, l) => a + l.dur, 0);

/** s pusat gerbong, arah gerak, pulau berikutnya, dan stasiun singgah (at) pada waktu t. */
export function trainS(t) {
  let r = ((t % LOOP) + LOOP) % LOOP;
  for (const l of LEGS) {
    if (r <= l.dur) {
      if (l.hold !== undefined) return { s: l.hold, dir: 0, next: l.next, rem: l.dur - r, at: l.at };
      const f = r / l.dur;
      return { s: l.from + (l.to - l.from) * f * f * (3 - 2 * f), dir: Math.sign(l.to - l.from), next: l.next, dari: l.dari, ke: l.ke, dur: l.dur };
    }
    r -= l.dur;
  }
  return { s: LEGS[0].hold, dir: 0, next: 'bandung', rem: 0, at: 'kota' };
}

let geser = 0;
/** Jam kereta dari jam scene (detik). */
export const jamKereta = (elapsed) => elapsed + 5 + geser;

/** Kereta sudah menunggu di stasiun `id`, siap berangkat (ke arah pulau, kecuali dari terminal). */
export function panggilKereta(elapsed, id) {
  const now = trainS(jamKereta(elapsed));
  if (now.at === id && now.rem > BERANGKAT - 1) return;
  const leg = LEGS.find((l) => l.at === id);
  if (!leg) return;
  geser += leg.start + leg.dur - BERANGKAT - (jamKereta(elapsed) % LOOP);
}

/** Kereta tiba di stasiun `id` paling lama `detik` lagi; dipanggil saat relnya tidak terlihat. */
export function jemputKereta(elapsed, id, detik) {
  const leg = LEGS.find((l) => l.at === id);
  const kini = ((jamKereta(elapsed) % LOOP) + LOOP) % LOOP;
  const sisa = leg ? leg.start - kini : 0;
  if (!leg || (sisa <= detik && sisa > 1.6 - leg.dur)) return;
  geser += sisa - detik;
}
/** Tahan kereta yang sedang singgah di `id` selama dipanggil; true bila tertahan. */
export function tahanKereta(elapsed, dt, id) {
  const k = trainS(jamKereta(elapsed));
  if (k.at !== id || k.rem > 2) return false;
  geser -= dt;
  return true;
}

// ------------------------------------------------------------ langsung ke tujuan

/** Kecepatan rata-rata dan batas lama perjalanan langsung (tanpa singgah). */
const LAJU_LANGSUNG = 2.6;
const TUTUP_PINTU = 1.8;
const LAMA_REM = 1.6;
let langsung = null;
export const lamaLangsung = (jarak) => Math.min(30, Math.max(6, Math.abs(jarak) / LAJU_LANGSUNG));

/** Kereta berangkat ke stasiun `ke` tanpa singgah, dari tempatnya sekarang; lamanya paling sedikit `paling` detik. */
export function mulaiLangsung(elapsed, ke, paling = 0) {
  const S = STATIONS.find((q) => q.id === ke);
  if (!S) return;
  const k = posisiKereta(elapsed);
  const to = stopC(S);
  const i = STATIONS.indexOf(S);
  langsung = {
    ke,
    to,
    from: k.s,
    at: k.dir === 0 ? k.at : null,
    // Ruas terakhir sebelum tujuan: kalimat perjalanannya yang dipakai.
    dari: STATIONS[i + (to >= k.s ? -1 : 1)]?.id ?? k.at,
    t0: elapsed + (k.dir === 0 ? TUTUP_PINTU : 0),
    dur: Math.max(paling, lamaLangsung(to - k.s)),
    next: S.island || S.id,
  };
}
/** Penumpang minta berhenti (atau jalan lagi) di tengah rel; true bila keretanya sekarang berhenti. */
export function hentikanLangsung(elapsed) {
  if (!langsung) return false;
  if (langsung.henti) langsung.henti = null;
  else {
    const { s, dir } = posisiKereta(elapsed);
    if (dir === 0) return false;
    langsung.henti = STATIONS.reduce((a, b) => (Math.abs(stopC(b) - s) < Math.abs(stopC(a) - s) ? b : a)).id;
  }
  return Boolean(langsung.henti);
}
/** Stasiun tempat turun selama kereta dihentikan. */
export const turunHenti = () => langsung?.henti ?? null;
export const tujuanLangsung = () => langsung?.ke ?? null;
/** Awal dan akhir perjalanan langsung (jarak rel), untuk garis jalur di layar. */
export const ruteLangsung = () => langsung && { from: langsung.from, to: langsung.to, ke: langsung.ke };

const JAUH_DATANG = 20; // jarak mulai kereta yang dipanggil: di luar pandangan dari peron
const LAJU_DATANG = 3.6;
/**
 * Penjaga memanggil kereta kembali ke stasiun `id`: datang dari arahnya
 * sekarang, lalu menunggu di sana sampai mulaiLangsung atau akhiriLangsung.
 */
export function panggilDatang(elapsed, id) {
  const S = STATIONS.find((q) => q.id === id);
  if (!S) return;
  const k = posisiKereta(elapsed);
  const to = stopC(S);
  const dasar = { ke: id, to, at: null, dari: null, next: S.island || S.id };
  if (k.dir === 0 && k.at === id) {
    langsung = { ...dasar, from: to, t0: elapsed - 1.5, dur: 0 };
    return;
  }
  if (langsung?.ke === id) return; // sudah di jalan
  const ujung = (arah) => Math.min(stopC(STATIONS.at(-1)), Math.max(stopC(STATIONS[0]), to + arah * JAUH_DATANG));
  let from = k.s;
  if (Math.abs(from - to) > JAUH_DATANG) {
    const arah = Math.sign(from - to);
    from = ujung(arah);
  }
  langsung = { ...dasar, from, t0: elapsed, dur: Math.max(2, Math.abs(to - from) / LAJU_DATANG) };
}

/** Akhiri: kereta tinggal di stasiun `ke` (biasanya tujuannya) dan jadwal biasa berlanjut dari sana. */
export function akhiriLangsung(elapsed, ke = langsung?.ke) {
  if (!langsung) return;
  const leg = LEGS.find((l) => l.at === ke);
  langsung = null;
  geser += leg.start + 0.01 - (jamKereta(elapsed) % LOOP);
}

/** Keadaan kereta sekarang: perjalanan langsung bila ada, selain itu menurut jadwal. */
export function posisiKereta(elapsed) {
  if (!langsung) return trainS(jamKereta(elapsed));
  const { ke, to, from, at, dari, t0, dur, next } = langsung;
  const t = elapsed - t0;
  if (t < 0) return { s: from, dir: 0, next, rem: -t, at };
  if (t >= dur) return { s: to, dir: 0, next, at: ke, tiba: t - dur };
  // Berangkat dan mengerem halus, tengahnya berkecepatan tetap.
  const f = t / dur;
  const A = 0.2;
  const v = 1 / (1 - A);
  const g = f < A ? (v * f * f) / (2 * A) : f > 1 - A ? 1 - (v * (1 - f) ** 2) / (2 * A) : v * (f - A / 2);
  return { s: from + (to - from) * g, dir: Math.sign(to - from), next, dari, ke, dur, lewat: t };
}

// ------------------------------------------------------------ penumpang

const rider = { dari: null, tunggu: 0, at: null };
/** Pengunjung duduk di gerbong, naik dari stasiun `dari` (null = turun). */
export function setPenumpang(dari) {
  rider.dari = dari;
  rider.at = dari;
  rider.tunggu = 0;
}
/**
 * Tiap frame selama menumpang: keadaan kereta, dan stasiun tempat boleh turun.
 * Di stasiun singgah, jamnya ditahan sebentar supaya sempat menekan "Turun".
 */
export function jalanPenumpang(elapsed, dt) {
  if (langsung) {
    // Mengerem dan melaju lagi dengan halus: waktunya sendiri yang melambat.
    const L = langsung;
    if (elapsed > L.t0) {
      const laju = L.laju ?? 1;
      L.laju = L.henti ? Math.max(0, laju - dt / LAMA_REM) : Math.min(1, laju + dt / LAMA_REM);
      L.t0 += dt * (1 - L.laju);
    }
    return { ...posisiKereta(elapsed), turun: null };
  }
  const k = trainS(jamKereta(elapsed));
  if (k.dir !== 0) {
    rider.at = null;
    rider.dari = null;
    rider.tunggu = 0;
  } else if (k.at !== rider.dari) {
    rider.at = k.at;
    if (rider.tunggu < TUNGGU && k.rem > 1.6) {
      rider.tunggu += dt;
      geser -= dt;
    }
  }
  return { ...k, turun: k.dir === 0 && k.at !== rider.dari ? k.at : null };
}

const NAMA = Object.fromEntries(STATIONS.map((S) => [S.id, S.name]));

/** Titik naik di peron, bingkai lokal stasiun; turunnya di tengah peron (x 0). */
export const PERON = { x: 1, z: 0.28 };

/** Ajakan mode jalan: satu titik naik per stasiun, dan satu untuk turun (tanpa tempat). */
export const KERETA_LANDMARKS = [
  ...STATIONS.map((S) => ({
    id: `kereta-${S.id}`,
    label: 'Mau naik kereta?',
    x: S.x + S.c * PERON.x + S.sn * PERON.z,
    z: S.z - S.sn * PERON.x + S.c * PERON.z,
    radius: 1.2,
    // Menghadap penjaga di peron: menang dari papan stasiun di sebelahnya.
    dulu: 0.6,
    lini: true,
  })),
  {
    id: 'kereta-turun',
    get label() {
      if (langsung?.henti) return `Turun di ${NAMA[langsung.henti]}`;
      return langsung ? `Langsung sampai di ${NAMA[langsung.ke]}` : `Turun di ${NAMA[rider.at] ?? 'stasiun ini'}`;
    },
    x: 1e6,
    z: 1e6,
    radius: 0,
    lini: true,
  },
];
