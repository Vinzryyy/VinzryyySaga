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
  ...STATIONS.map((S, i) => ({
    id: `kereta-${S.id}`,
    label: STATIONS[i + 1] ? `Naik kereta ke ${STATIONS[i + 1].name}` : 'Naik kereta pulang',
    x: S.x + S.c * PERON.x + S.sn * PERON.z,
    z: S.z - S.sn * PERON.x + S.c * PERON.z,
    radius: 1.05,
    lini: true,
  })),
  {
    id: 'kereta-turun',
    get label() {
      return `Turun di ${NAMA[rider.at] ?? 'stasiun ini'}`;
    },
    x: 1e6,
    z: 1e6,
    radius: 0,
    lini: true,
  },
];
