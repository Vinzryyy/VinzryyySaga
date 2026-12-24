/* Duyung kecil di peta Rekap 2026: gelembungnya selalu tegak, ekornya terseret mengikuti arah renangnya.
   Digambar di kanvas 2D. Gambarnya duyung Wrapped yang sama, gelembung dan ekornya dipisah. */
import alamatEkor from '../../assets/rekap/ekor.webp';
import alamatBola from '../../assets/rekap/gelembung.webp';

/** Letak gambarnya dari pusat gelembung, dalam jari-jari gelembung: [kiri, atas, kanan, bawah]. Di gambarnya duyung berenang ke kanan. */
const EKOR = [-3.851, -0.898, -0.836, 0.887];
const BOLA = [-1.031, -1.053, 1.024, 0.997];
const PANJANG = -EKOR[0];
const SENDI = 14;
const BELOK = 0.3; // belokan paling tajam di satu sendi, radian
const IRIS = 30; // ekornya digambar sebagai irisan tipis, supaya bisa meliuk

const jepit = (x, a, b) => Math.max(a, Math.min(b, x));
const lingkar = (s) => Math.atan2(Math.sin(s), Math.cos(s));

/** → null kalau browsernya tidak punya kanvas 2D. */
export function buatDuyungKecil(kanvas) {
  const c = kanvas.getContext('2d');
  if (!c) return null;
  const ekor = new Image();
  const bola = new Image();
  let siap = false;
  let r = 26;
  let sisi = 0;
  let rapat = 1;
  let fase = 0;
  let laju = 0; // 0 diam, 1 berenang cepat
  let balik = 1; // 1 berenang ke kanan, -1 ke kiri; punggungnya selalu di atas
  let P = null; // letak sendinya di peta, dari gelembung ke ujung ekor

  /** Ekor lurus ke belakang dari (x, y). arah: ke mana ekornya, radian. */
  const taruh = (x, y, arah) => {
    P = Array.from({ length: SENDI + 1 }, (_, i) => {
      const d = (i / SENDI) * PANJANG * r;
      return [x + Math.cos(arah) * d, y + Math.sin(arah) * d];
    });
  };

  return {
    async muat() {
      ekor.src = alamatEkor;
      bola.src = alamatBola;
      await Promise.all([ekor.decode(), bola.decode()]);
      siap = true;
    },

    /** jari: jari-jari gelembung dalam px, kerapatan: titik layar per px. */
    ukuran(jari, kerapatan) {
      r = jari;
      rapat = kerapatan;
      sisi = Math.ceil(r * 9);
      kanvas.width = Math.round(sisi * rapat);
      kanvas.height = kanvas.width;
      kanvas.style.width = `${sisi}px`;
      kanvas.style.height = `${sisi}px`;
      P = null;
    },

    /** Memindahkan gelembungnya ke (x, y); sendi ekornya ikut terseret. */
    ke(x, y, dt) {
      if (!P) taruh(x, y, -0.4); // dari Jakarta ekornya ke arah laut
      const jauh = Math.hypot(x - P[0][0], y - P[0][1]);
      if (dt > 0) laju += (Math.min(1, jauh / (r * 5 * dt)) - laju) * (1 - Math.exp(-dt / 0.2));
      P[0] = [x, y];
      const L = (PANJANG * r) / SENDI;
      let lalu = null;
      for (let i = 1; i <= SENDI; i++) {
        let s = Math.atan2(P[i][1] - P[i - 1][1], P[i][0] - P[i - 1][0]);
        if (lalu !== null) s = lalu + jepit(lingkar(s - lalu), -BELOK, BELOK);
        P[i] = [P[i - 1][0] + Math.cos(s) * L, P[i - 1][1] + Math.sin(s) * L];
        lalu = s;
      }
      const hadap = (P[0][0] - P[6][0]) / (6 * L);
      const tuju = Math.abs(hadap) > 0.3 ? Math.sign(hadap) : Math.sign(balik) || 1;
      balik += (tuju - balik) * (dt > 0 ? 1 - Math.exp(-dt / 0.12) : 1);
      kanvas.style.transform = `translate(${x - sisi / 2}px, ${y - sisi / 2}px)`;
    },

    gambar(dt) {
      if (!siap || !P) return;
      fase += dt * (1.9 + 6 * laju);
      const m = sisi / 2;
      const Q = P.map(([x, y], i) => {
        const [a, b] = P[Math.max(0, i - 1)];
        const [d, e] = P[Math.min(SENDI, i + 1)];
        const l = Math.hypot(d - a, e - b) || 1;
        const t = i / SENDI;
        const liuk = r * 0.24 * t ** 1.5 * Math.sin(fase - t * 3.4) * (0.4 + 0.6 * laju);
        return [x - P[0][0] + m - ((e - b) / l) * liuk, y - P[0][1] + m + ((d - a) / l) * liuk];
      });
      const arah = Q.map((_, i) => {
        const [a, b] = Q[Math.max(0, i - 1)];
        const [d, e] = Q[Math.min(SENDI, i + 1)];
        return Math.atan2(b - e, a - d);
      });

      c.setTransform(rapat, 0, 0, rapat, 0, 0);
      c.clearRect(0, 0, sisi, sisi);
      c.imageSmoothingQuality = 'high';

      const lebar = ((EKOR[2] - EKOR[0]) * r) / IRIS;
      const potong = ekor.naturalWidth / IRIS;
      for (let k = 0; k < IRIS; k++) {
        const u = (-(EKOR[0] + ((k + 0.5) * (EKOR[2] - EKOR[0])) / IRIS) / PANJANG) * SENDI;
        const i = Math.min(SENDI - 1, Math.floor(u));
        const f = u - i;
        c.save();
        c.translate(Q[i][0] + (Q[i + 1][0] - Q[i][0]) * f, Q[i][1] + (Q[i + 1][1] - Q[i][1]) * f);
        c.rotate(arah[i] + lingkar(arah[i + 1] - arah[i]) * f);
        c.scale(1, (balik < 0 ? -1 : 1) * Math.max(0.45, Math.abs(balik)));
        c.drawImage(ekor, k * potong, 0, potong, ekor.naturalHeight, -lebar / 2 - 0.4, EKOR[1] * r, lebar + 0.8, (EKOR[3] - EKOR[1]) * r);
        c.restore();
      }

      const naik = Math.sin(fase * 0.7) * r * 0.03;
      c.drawImage(bola, m + BOLA[0] * r, m + BOLA[1] * r + naik, (BOLA[2] - BOLA[0]) * r, (BOLA[3] - BOLA[1]) * r);
    },
  };
}
