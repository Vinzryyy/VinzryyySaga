import { describe, expect, it } from 'vitest';
import {
  MSG_MAX,
  READS_PER,
  availableOf,
  getLentera,
  lenteraCard,
  readsToNext,
  recordRead,
  releaseLentera,
} from '../lenteraHarapan';
import { LINIMASA_LANDMARKS } from '../layout';

const DAY = new Date('2026-12-06T12:00:00+07:00');
const NEXT_DAY = new Date('2026-12-07T12:00:00+07:00');

describe('Lentera Harapan (#WhenThePetalsFall)', () => {
  it('lentera pertama langsung ada; pesannya tersimpan, dipangkas, dan label E berganti', () => {
    const L = LINIMASA_LANDMARKS.find((q) => q.id === 'lentera-harapan');
    expect(availableOf()).toBe(1);
    expect(L.label).toBe('Tulis harapan di lentera');
    expect(releaseLentera(`  Semoga   ${'a'.repeat(200)}`, DAY)).toBe(true);
    expect(getLentera().lanterns[0].msg.length).toBe(MSG_MAX);
    expect(getLentera().lanterns[0].msg.startsWith('Semoga a')).toBe(true);
    expect(availableOf()).toBe(0);
    expect(releaseLentera('lagi')).toBe(false);
    expect(L.label).toBe('Lihat Lentera Harapan');
  });

  it(`satu lentera baru tiap ${READS_PER} kartu; kartu yang sama dihitung sekali sehari`, () => {
    expect(recordRead('lini:a', DAY)).toBe(false);
    expect(recordRead('lini:a', DAY)).toBe(false); // sama, hari sama: tidak dihitung
    expect(readsToNext()).toBe(READS_PER - 1);
    for (let i = 1; i < READS_PER - 1; i++) expect(recordRead(`lini:${i}`, DAY)).toBe(false);
    expect(recordRead('lini:a', NEXT_DAY)).toBe(true); // hari berikutnya dihitung lagi
    expect(availableOf()).toBe(1);
    expect(releaseLentera('Semoga sehat selalu', NEXT_DAY)).toBe(true);
    expect(getLentera().lanterns).toHaveLength(2);
  });

  it('kartunya memuat harapan pemain, terbaru dulu, tanpa menyebut pohon /26', () => {
    const c = lenteraCard();
    expect(c.eyebrow).toContain('#WhenThePetalsFall');
    expect(c.eyebrow).toContain('2 lentera');
    expect(c.longDesc.indexOf('Semoga sehat selalu')).toBeLessThan(c.longDesc.indexOf('Semoga a'));
    expect(c.longDesc).toContain('7 Desember 2026');
    expect(c.longDesc).not.toMatch(/pohon|siram|\/26/i);
  });

  it('format lama { at } dibaca sebagai satu lentera tanpa tulisan', async () => {
    localStorage.setItem('armeniaca.lenteraHarapan', JSON.stringify({ at: '2026-12-06T05:00:00.000Z' }));
    const { vi } = await import('vitest');
    vi.resetModules();
    const fresh = await import('../lenteraHarapan');
    expect(fresh.getLentera().lanterns).toEqual([{ at: '2026-12-06T05:00:00.000Z', msg: '' }]);
    expect(fresh.availableOf()).toBe(0);
    localStorage.removeItem('armeniaca.lenteraHarapan');
  });
});

describe('Lentera Harapan → petal book', () => {
  it('lentera yang dikirim ke petal book ditandai di kartu', () => {
    // Tambah bacaan supaya ada lentera baru.
    for (let i = 0; i < READS_PER; i++) recordRead(`book-test-${i}`, new Date('2026-12-08T12:00:00+07:00'));
    expect(availableOf()).toBeGreaterThan(0);
    expect(releaseLentera('Semoga bahagia', new Date('2026-12-08T13:00:00+07:00'), { book: true })).toBe(true);
    expect(getLentera().lanterns.at(-1).book).toBe(true);
    expect(lenteraCard().longDesc).toMatch(/dikirim ke petal book/);
    expect(lenteraCard().longDesc).toMatch(/dibaca admin dulu/);
  });
});
