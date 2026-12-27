import { afterEach, describe, expect, it, vi } from 'vitest';
import { BANGKU } from '../../walk/bangku';
import { GRID_HALF, GRID_MAKS } from '../../walk/walkGrid';
import { SEA_BOX } from '../../petaLaut';
import { bandungH, bandungInset, bandungStand, bandungToWorld, insetLama, setBandungReady, worldToBandung } from '../bandung';
import { HENTI, LANTAI_PERON, PANJANG_CEPAT, PERON, PERON_DI, REL_CEPAT, cepatAt, cepatPijak, diPeronKe, jarakRelCepat, setCepatReady } from '../cepatRel';
import { K, LAMA_CEPAT, majuCepat, tumpanganCepat, tungguCepat } from '../cepat';
import { landY, linimasaGroundY, linimasaStand, railDist, setLinimasaActive } from '../layout';
import { BANGKU_SELATAN, BUKIT, JALAN_PERON, LAMPU_SELATAN, PUTARAN, SETAPAK_SELATAN, jarakPeron, jarakSetapakSelatan, selatanInset, selatanPlants } from '../selatan';
import { SETAPAK, timurInset } from '../timur';

vi.mock('../../../../../lib/motionPref', async (asli) => ({ ...(await asli()), isMotionOff: () => false }));

const on = () => {
  setLinimasaActive(true);
  setBandungReady(true);
  setCepatReady(true);
};
afterEach(() => {
  setBandungReady(false);
  setLinimasaActive(false);
  setCepatReady(false);
});
/** Semua titik dunia di P bisa dipijak, tanpa undakan. */
const lewat = (P) => {
  let y0 = null;
  for (let i = 1; i < P.length; i++) {
    const [a, b] = [P[i - 1], P[i]];
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.04));
    for (let k = 0; k <= n; k++) {
      const [x, z] = [a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n];
      expect(linimasaStand(x, z), `${x.toFixed(2)}, ${z.toFixed(2)}`).toBe(true);
      const y = linimasaGroundY(x, z);
      if (y0 !== null) expect(Math.abs(y - y0), `undakan ${x.toFixed(2)}, ${z.toFixed(2)}`).toBeLessThan(0.1);
      y0 = y;
    }
  }
};
const dunia = (P) => P.map((p) => bandungToWorld(p.x, p.z));

describe('Bandung Selatan', () => {
  it('menambah lebih dari separuh luas pulau, menyatu dengan bagian timur', () => {
    on();
    let lama = 0;
    let baru = 0;
    for (let x = -12; x < 37; x += 0.25)
      for (let z = -12; z < 39; z += 0.25) {
        const w = bandungToWorld(x, z);
        if (!bandungStand(w.x, w.z)) continue;
        if (Math.max(insetLama(x, z), timurInset(x, z)) > 0.3) lama++;
        else baru++;
      }
    expect(baru / lama).toBeGreaterThan(0.5);
    lewat(dunia([SETAPAK[5][0], ...JALAN_PERON]));
  });

  it('jalannya memutar lewat puncak bukit dan kembali ke peron', () => {
    on();
    SETAPAK_SELATAN.forEach((P) => lewat(dunia(P)));
    for (const ujung of [PUTARAN[0], PUTARAN.at(-1)]) expect(jarakPeron(ujung.x, ujung.z)).toBeLessThan(0.5);
    expect(Math.max(...PUTARAN.map((p) => bandungH(p.x, p.z)))).toBeGreaterThan(BUKIT[0].h * 0.9);
  });

  it('seluruh daratannya di dalam peta jalan kaki dan peta laut', () => {
    for (let x = 0; x < 30; x += 0.2)
      for (let z = 14; z < 36; z += 0.2) {
        if (selatanInset(x, z) < 0.3) continue;
        const w = bandungToWorld(x, z);
        expect(Math.max(w.x, w.z)).toBeLessThan(GRID_MAKS - 0.3);
        expect(Math.min(w.x, w.z)).toBeGreaterThan(-GRID_HALF);
        expect(w.z).toBeLessThan(SEA_BOX.z + SEA_BOX.size - 6);
        expect(railDist(w.x, w.z)).toBeGreaterThan(1.5);
      }
  });

  it('tanaman, lampu, dan bangku tidak di jalan atau di peron', () => {
    on();
    const T = selatanPlants(false);
    for (const [n, list] of Object.entries(T))
      for (const [x, , z] of list) {
        expect(bandungInset(x, z), n).toBeGreaterThan(0.2);
        const w = bandungToWorld(x, z);
        expect(jarakRelCepat(w.x, w.z), n).toBeGreaterThan(0.9);
        expect(cepatPijak(w.x, w.z), n).toBe(null);
        const pohon = /Pohon|Pinus/.test(n) ? 0.2 : 0;
        expect(Math.min(jarakPeron(x, z) - 0.5, jarakSetapakSelatan(x, z) - 0.25), `${n} ${x}, ${z}`).toBeGreaterThan(pohon);
      }
    expect(selatanPlants(true).RumputA.length).toBeLessThan(T.RumputA.length / 2);
    for (const [x, z] of LAMPU_SELATAN) expect(Math.min(jarakPeron(x, z) - 0.5, jarakSetapakSelatan(x, z) - 0.3)).toBeGreaterThan(0.1);
    for (const { id } of BANGKU_SELATAN) {
      const b = BANGKU.find((q) => q.id === id);
      expect(linimasaStand(b.x + b.ux * 0.35, b.z + b.uz * 0.35), id).toBe(true);
    }
  });
});

describe('kereta cepat', () => {
  it('kedua peron bisa dinaiki dari darat, tanpa jembatan bambu; relnya tidak bisa diinjak', () => {
    on();
    for (const S of Object.values(PERON_DI)) {
      const kaki = diPeronKe(S, S.tx, PERON.z1 + S.run + 0.12);
      lewat([kaki, diPeronKe(S, S.tx, 1.2), diPeronKe(S, 0.3, 0.95), diPeronKe(S, -2.6, 1.2)]);
      const lantai = diPeronKe(S, 0, 1.2);
      expect(linimasaGroundY(lantai.x, lantai.z)).toBe(LANTAI_PERON);
      for (const [lx, lz] of [[0, 0], [3.6, 0], [-3.5, 1.2], [0, 2], [S.tx + 0.65, 2.2]]) {
        const w = diPeronKe(S, lx, lz);
        expect(linimasaStand(w.x, w.z), `${S.id} ${lx}, ${lz}`).toBe(false);
      }
    }
  });

  it('relnya di atas laut: jauh dari gunung, rel lama, dan daratan Tunas', () => {
    for (const p of REL_CEPAT) {
      expect(railDist(p.x, p.z)).toBeGreaterThan(0.9);
      const b = worldToBandung(p.x, p.z);
      expect(Math.max(insetLama(b.x, b.z), timurInset(b.x, b.z))).toBeLessThan(-0.5);
      expect(landY(p.x, p.z) ?? -9).toBeLessThan(-0.6);
    }
    // Belokannya landai: arah berubah paling banyak ±13° tiap satuan.
    for (let s = 0.5; s < PANJANG_CEPAT - 1; s += 0.5) {
      const [a, b] = [cepatAt(s), cepatAt(s + 1)];
      expect(a.dx * b.dx + a.dz * b.dz).toBeGreaterThan(Math.cos(0.32));
    }
  });

  it('bolak-balik sendiri, datang kalau dipanggil, dan menunggu penumpang duduk', () => {
    on();
    Object.assign(K, { di: 'bandung', ke: null, u: 0, s: HENTI.bandung, jeda: 0, dipanggil: null, naik: null, dipesan: false });
    const jalan = (detik) => { for (let i = 0; i < detik * 30; i++) majuCepat(1 / 30); };
    expect(tumpanganCepat('tunas')).toBe(null);
    expect(tungguCepat('tunas')).toBe(LAMA_CEPAT);
    jalan(LAMA_CEPAT + 0.2);
    expect(K.di).toBe('tunas');
    const T = tumpanganCepat('tunas');
    jalan(40); // pintunya masih terbuka
    expect(K.di).toBe('tunas');
    T.masuk();
    jalan(5);
    expect(K.di).toBe(null);
    expect(T.tiba()).toBe(false);
    jalan(LAMA_CEPAT);
    expect(T.tiba()).toBe(true);
    const w = T.turun();
    expect(linimasaStand(w.x, w.z)).toBe(true);
    T.selesai();
    jalan(15);
    expect(K.di).toBe('bandung');
    jalan(3);
    expect(K.ke).toBe('tunas');
  });

  it('perjalanan bisa dilewati: langsung turun di tujuan', () => {
    on();
    Object.assign(K, { di: 'bandung', ke: null, u: 0, s: HENTI.bandung, jeda: 0, naik: null, dipesan: false });
    const T = tumpanganCepat('bandung');
    T.masuk();
    for (let i = 0; i < 90; i++) majuCepat(1 / 30);
    expect(T.berhenti()).toBe(false);
    T.minta();
    expect(T.berhenti()).toBe(true);
    T.turun();
    expect(K.di).toBe('tunas');
    T.selesai();
  });
});
