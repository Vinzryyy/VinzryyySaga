import { beforeEach, describe, expect, it } from 'vitest';
import { islandGroundY, islandWalkLimit } from '../../PetaIsland';
import { KEJUTAN, PANDANG, PANDANG_LANDMARKS, TEMPAT, belumKetemu, getJelajah, kataAngin, pilihTujuan, setJelajah, tandai, temukan } from '../jelajah';
import { jarakKe, petaInjak, rute, sebar } from '../ruteJalan';

beforeEach(() => {
  localStorage.clear();
  setJelajah({ ketemu: new Set(), tujuan: null, bidik: null, pesan: null });
});
const lurus = (px, pz) => (x, z) => Math.hypot(x - px, z - pz);

describe('data', () => {
  it('kejutan ada di sabuk pantai, bisa dicapai, dan berjauhan', () => {
    for (const k of KEJUTAN.filter((q) => !q.lini)) {
      const r = Math.hypot(k.x, k.z);
      expect(r, k.id).toBeLessThan(islandWalkLimit(k.x, k.z, 0) - 0.4);
      expect(islandGroundY(k.x, k.z), k.id).toBeLessThan(-0.8);
      for (const q of KEJUTAN) if (q !== k && !q.lini) expect(Math.hypot(q.x - k.x, q.z - k.z)).toBeGreaterThan(8);
    }
  });
  it('id unik dan tidak ada kejutan yang menyebut Eli', () => {
    const ids = [...TEMPAT, ...KEJUTAN, ...PANDANG].map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(KEJUTAN.map((k) => k.kabar + k.kata + k.nama).join(' ')).not.toMatch(/\b(Eli|Helisma)\b/i);
  });
});

describe('tujuan angin', () => {
  it('memilih yang terdekat dan melewati yang sudah ketemu', () => {
    const a = pilihTujuan(lurus(0, 7), []);
    expect(a.id).toBe('gerbang');
    tandai('gerbang');
    expect(pilihTujuan(lurus(0, 7), []).id).not.toBe('gerbang');
  });
  it('pilihan pemain didahulukan', () => {
    setJelajah({ tujuan: { ...TEMPAT.find((t) => t.id === 'menara'), jenis: 'tempat' } });
    expect(pilihTujuan(lurus(0, 8), []).id).toBe('menara');
  });
  it('tujuan di seberang laut diarahkan ke stasiun', () => {
    const st = TEMPAT.find((t) => t.id === 'st-kota');
    setJelajah({ tujuan: { ...TEMPAT.find((t) => t.id === 'st-sorot'), jenis: 'tempat' } });
    const T = pilihTujuan((x, z) => (Math.hypot(x - st.x, z - st.z) < 0.1 ? 9 : Infinity), []);
    expect(T.jenis).toBe('kereta');
    expect(kataAngin(T).join(' ')).toContain('Pulau Sorot');
  });
  it('tidak membocorkan nama rahasia', () => {
    const k = belumKetemu([]).find((q) => q.id === 'kodok');
    expect(kataAngin(k).join(' ')).not.toMatch(/kodok/i);
  });
  it('yang sudah di depan kaki dikabari dekat, lalu dilewati', () => {
    const k = KEJUTAN[2];
    const a = pilihTujuan(lurus(k.x, k.z), []);
    expect(a).toMatchObject({ id: k.id, dekat: true });
    expect(pilihTujuan(lurus(k.x, k.z), [], [k.id]).id).not.toBe(k.id);
  });
  it('semua ketemu: pulang ke pohon', () => {
    const semua = belumKetemu([]).filter((q) => q.jenis !== 'kisah');
    semua.forEach((q) => tandai(q.id));
    expect(belumKetemu([])).toEqual([]);
    expect(pilihTujuan(lurus(0, 0), []).jenis).toBe('habis');
  });
});

it('kabar kejutan hanya sekali, dan ajakan mengikuti bidikan', () => {
  temukan('kerang');
  const no = getJelajah().pesan.no;
  temukan('kerang');
  expect(getJelajah().pesan.no).toBe(no);
  setJelajah({ bidik: TEMPAT[4] });
  expect(PANDANG_LANDMARKS[0].label).toBe('Ikuti angin ke Menara Jam');
});

describe('rute', () => {
  // Tembok di x = 0 dengan celah di z = 5.
  const bisa = (x, z) => Math.hypot(x, z) < 12 && !(Math.abs(x) < 0.5 && Math.abs(z - 5) > 0.7);
  const S = sebar(petaInjak(bisa), -4, 0);
  it('memutar lewat celah, tidak menembus', () => {
    const R = rute(S, 4, 0, 1);
    expect(R.length).toBeGreaterThan(20);
    // Penghalusan boleh memangkas sudut tipis, tidak menembus tembok.
    expect(R.every(([x, z]) => Math.abs(x) > 0.4 || Math.abs(z - 5) < 1)).toBe(true);
    expect(jarakKe(S, 4, 0, 1)).toBeGreaterThan(10);
  });
  it('di luar jangkauan: Infinity dan rute kosong', () => {
    expect(jarakKe(S, 30, 30, 1)).toBe(Infinity);
    expect(rute(S, 30, 30, 1)).toEqual([]);
  });
});
