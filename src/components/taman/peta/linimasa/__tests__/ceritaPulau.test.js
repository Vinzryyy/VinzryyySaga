// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { CERITA_PULAU, KEY, baruLanjut, muatCerita, pernahTamat } from '../ceritaPulau';
import { getJejak, setJejak } from '../jejak';
import { faseSorot, getSorot, setSorot } from '../jejakSorot';
import { malamLangit, setLangit } from '../jejakLangit';
import { senjaMimpi, setMimpi } from '../jejakMimpi';
import { malamSenja, setSenja, tamatSenja } from '../jejakSenja';
import { getTunas, malamDebut, setTunas } from '../jejakTunas';

const muatUlang = () => {
  const simpan = localStorage.getItem(KEY);
  for (const C of CERITA_PULAU) C.ulang();
  if (simpan === null) localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, simpan);
  muatCerita();
};

describe('cerita pulau tersimpan', () => {
  beforeEach(() => {
    for (const C of CERITA_PULAU) C.ulang();
    localStorage.clear();
    muatCerita();
  });

  it('melanjutkan dari perhentian terakhir setelah dimuat ulang', () => {
    setJejak({ at: 2, teks: { id: 'x' } });
    setTunas({ at: 3, lampu: 2, fase: 'giliran', i: 1 });
    setSorot({ at: 4, lampu: 100, menara: [true, false, true] });
    muatUlang();
    expect(getJejak()).toMatchObject({ at: 2, teks: null });
    expect(getTunas()).toMatchObject({ at: 3, lampu: 2, fase: 'diam', i: 0, usai: false });
    expect(getSorot()).toMatchObject({ at: 4, lampu: 100, menara: [true, false, true], teks: null });
    expect(faseSorot()).toBe('sepi');
    expect([baruLanjut('sorot'), baruLanjut('sorot')]).toEqual([true, false]);
  });

  it('yang sudah tamat tidak memutar malamnya lagi, dan bisa diulang', () => {
    setTunas({ at: CERITA_PULAU[1].jumlah - 1, lampu: 99 });
    setSorot({ at: CERITA_PULAU[2].jumlah - 1, lampu: 100 });
    setLangit({ at: CERITA_PULAU[3].jumlah - 1, perahu: 7 });
    setMimpi({ at: CERITA_PULAU[4].jumlah - 1, babak: 3 });
    setSenja({ at: CERITA_PULAU[5].jumlah - 1, lepas: true, pulau: 6 });
    muatUlang();
    expect([malamLangit(), senjaMimpi(), malamSenja()]).toEqual([false, false, false]);
    expect(tamatSenja()).toBe(true);
    expect(malamDebut()).toBe(false);
    expect(faseSorot()).toBe('biasa');
    expect(baruLanjut('sorot')).toBe(false);
    CERITA_PULAU[2].ulang();
    expect(getSorot().at).toBe(-1);
    muatUlang();
    expect(getSorot().at).toBe(-1);
    expect(pernahTamat('sorot')).toBe(true);
  });

  it('simpanan rusak atau dari versi cerita lain dimulai dari awal', () => {
    for (const isi of ['{', 'null', '[]', '{"sorot":5}', '{"sorot":{"at":99,"n":9}}', '{"sorot":{"at":3,"n":4}}']) {
      localStorage.setItem(KEY, isi);
      expect(() => muatCerita()).not.toThrow();
      expect(getSorot().at, isi).toBe(-1);
    }
  });
});
