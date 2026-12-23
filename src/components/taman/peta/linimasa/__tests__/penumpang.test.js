import { beforeEach, describe, expect, it } from 'vitest';
import { ISI, KONDEKTUR, LAMA_KARCIS, MULAI, kerjaKondektur, ucapKondektur } from '../daftarPenumpang';
import { KURSI } from '../kabin';
import { BAB, KEY, getKarcis, lubangi, muatKarcis, penuh, sudahLubang } from '../karcis';
import { STATIONS } from '../layout';

const semua = Object.values(ISI).flat();
describe('isi gerbong tiap bab', () => {
  it('tiap tujuan punya isi; id unik; kursi tidak berebut dan kursi pengunjung kosong', () => {
    expect(Object.keys(ISI).sort()).toEqual(STATIONS.map((S) => S.id).sort());
    expect(new Set(semua.map((p) => p.id)).size).toBe(semua.length);
    for (const [bab, isi] of Object.entries(ISI)) {
      for (const [i, p] of isi.entries()) {
        for (const o of isi.slice(i + 1)) expect(Math.hypot(p.x - o.x, p.z - o.z), `${p.id} ${o.id}`).toBeGreaterThan(0.3);
        for (const s of [-1, 1]) expect(Math.hypot(p.x - s * KURSI.x, p.z - KURSI.z), p.id).toBeGreaterThan(0.28);
        if (p.teman) expect(isi.some((o) => o.id === p.teman), p.id).toBe(true);
        expect(p.kata.length, p.id).toBeGreaterThan(0);
      }
      expect(isi.filter((p) => p.hp).length, bab).toBeLessThan(6);
      expect(isi.filter((p) => p.hp).length, bab).toBeGreaterThan(1);
      // Yang di depan pengunjung menyapa, di sisi mana pun ia duduk (Senja hening).
      if (bab !== 'senja') for (const s of [-1, 1]) expect(isi.some((p) => p.hp && p.sapa && Math.sign(p.x) === s), bab).toBe(true);
    }
  });
  it('ramai di Sorot, sepi di Langit Biru, semua berlentera ke Senja', () => {
    expect(ISI.sorot.length).toBeGreaterThan(ISI.langit.length * 2);
    expect(ISI.senja.every((p) => p.bawa === 'lentera')).toBe(true);
  });
  it('tidak ada yang bicara tentang Eli', () => {
    const ucap = STATIONS.flatMap((S) => [0, 2].flatMap((sisa) => Object.values(ucapKondektur({ ke: S.id, nama: S.name, sisa, lama: false }))));
    for (const p of [...semua, KONDEKTUR]) expect(`${p.nama} ${p.kata.join(' ')} ${p.sapa ?? ''}`, p.id).not.toMatch(/\b(eli|helisma|jkt48)\b/i);
    expect(ucap.join(' ')).not.toMatch(/\b(eli|helisma|jkt48)\b/i);
  });
});

describe('kondektur', () => {
  const N = { nama: 'Stasiun Sorot', minta: 'a', pamit: 'b' };
  it('berjalan tanpa melompat dan kembali sebelum pengunjung turun', () => {
    for (const dur of [6, LAMA_KARCIS - 0.1, LAMA_KARCIS, 30]) {
      let { z } = KONDEKTUR;
      z = KONDEKTUR.pos;
      for (let t = 0; t <= dur; t += 0.05) {
        const k = kerjaKondektur(t, dur, N);
        expect(Math.abs(k.z - z), `${dur} ${t}`).toBeLessThan(0.05);
        z = k.z;
      }
      expect(z, `${dur}`).toBeCloseTo(KONDEKTUR.pos, 1);
    }
    expect(kerjaKondektur(MULAI + 3, 30, N).layani).toBe(true);
    expect(kerjaKondektur(MULAI + 1, 8, N).layani).toBe(false);
  });
  it('ke Senja hening: tidak ada pengumuman, dan pamitnya menurut karcis', () => {
    expect(kerjaKondektur(29, 30, { ...N, hening: true }).ucap).toBe(null);
    expect(ucapKondektur({ ke: 'senja', nama: '', sisa: 0 }).pamit).toMatch(/kenang-kenangan/);
    expect(ucapKondektur({ ke: 'senja', nama: '', sisa: 2 }).pamit).toMatch(/2 bab/);
  });
});

describe('karcis', () => {
  beforeEach(() => {
    localStorage.clear();
    muatKarcis();
  });
  it('satu lubang per bab, berurutan, tersimpan, dan penuh sesudah semuanya', () => {
    expect(lubangi('kota')).toBe(false);
    expect(lubangi('tunas')).toBe(true);
    expect(lubangi('tunas')).toBe(false);
    lubangi('bandung');
    muatKarcis();
    expect(getKarcis().lubang).toEqual(['bandung', 'tunas']);
    expect(sudahLubang('sorot')).toBe(false);
    for (const b of BAB) lubangi(b.id);
    expect(penuh()).toBe(true);
  });
  it('simpanan rusak diabaikan', () => {
    localStorage.setItem(KEY, '{"x":1');
    muatKarcis();
    expect(getKarcis().lubang).toEqual([]);
  });
});
