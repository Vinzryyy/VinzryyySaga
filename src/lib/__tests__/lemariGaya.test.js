import { readFileSync, existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LEMARI_ITEMS, LEMARI_SETS, OUTER_PARTNERS } from '../../data/lemari';
import { TANTANGAN } from '../../data/lemariTantangan';
import WARNA from '../../data/lemariWarna.json';
import { applySet, colourFile, coloursOf, decodeOutfit, defaultOutfit, encodeOutfit, isLatestItem, sameLook, startingOutfit, wearItem, wearOuter } from '../lemari';
import { GAYA_MAX, KUNCI, TEMA, acakGaya, bacaRak, hapusGaya, ideTantangan, serasi, tambahGaya, tantanganHari, tulisRak } from '../lemariGaya';

const by = new Map(LEMARI_ITEMS.map((i) => [i.id, i]));
const rngDari = (benih) => {
  let s = benih;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
};
const denim = by.get('outer-jaket-denim');

describe('Luaran', () => {
  it('tidak dipakai bersama baju berlengan lebar: yang terakhir dipasang menang', () => {
    const gaun = wearItem(defaultOutfit(), by.get('dress-maid'));
    expect(wearItem(gaun, denim)).toEqual({ ...defaultOutfit(), outer: denim.id });
    expect(wearItem({ ...defaultOutfit(), outer: denim.id }, by.get('dress-maid')).outer).toBeUndefined();
    const ramping = wearItem(defaultOutfit(), by.get('top-kaos-hitam'));
    expect(wearItem(ramping, denim)).toMatchObject({ top: 'top-kaos-hitam', outer: denim.id });
  });
  it('mengganti baju yang tidak muat dengan yang sederhana, dan membiarkan yang muat', () => {
    const dariGaun = wearOuter(startingOutfit(), denim);
    expect(dariGaun.outfit).toMatchObject({ ...OUTER_PARTNERS, outer: denim.id });
    expect(dariGaun.swapped).toHaveLength(2);
    const sweater = wearItem(wearItem(defaultOutfit(), by.get('top-sweater-lilac')), by.get('bottom-kargo-krem'));
    expect(wearOuter(sweater, denim).outfit).toMatchObject({ top: OUTER_PARTNERS.top, bottom: 'bottom-kargo-krem' });
    const biru = applySet(defaultOutfit(), LEMARI_SETS.find((s) => s.id === 'manazashi-sayonara'));
    expect(wearOuter(biru, denim)).toEqual({ outfit: { ...biru, outer: denim.id }, swapped: [] });
  });
  it('link yang memadukannya dengan gaun lebar mempertahankan gaunnya', () => {
    expect(decodeOutfit('dress-maid.outer-hoodie').outer).toBeUndefined();
    expect(decodeOutfit('outer-hoodie~pink.dress-maid')).toMatchObject({ dress: 'dress-maid' });
    const o = decodeOutfit('bg-studio.top-kaos-hitam.outer-hoodie~pink');
    expect(encodeOutfit(o)).toBe('bg-studio.top-kaos-hitam.outer-hoodie~pink');
  });
});

describe('label Baru', () => {
  it('hanya untuk kiriman terakhir', () => {
    const baru = LEMARI_ITEMS.filter((i) => isLatestItem(i, '2026-12-23'));
    expect(baru.length).toBeGreaterThan(0);
    expect(new Set(baru.map((i) => i.added))).toEqual(new Set(['2026-12-23']));
    expect(LEMARI_ITEMS.some((i) => isLatestItem(i, '2027-03-01'))).toBe(false);
  });
});

describe('Acak', () => {
  it('setiap tema selalu menghasilkan gaya utuh yang sah', () => {
    for (const t of TEMA) {
      for (let b = 1; b <= 150; b++) {
        const o = acakGaya({ tema: t.id, rng: rngDari(b * 7919) });
        expect(o.dress || (o.top && o.bottom), `${t.id} ${b}`).toBeTruthy();
        expect(sameLook(decodeOutfit(encodeOutfit(o)), o), encodeOutfit(o)).toBe(true);
        if (o.outer) expect(by.get(o.dress || o.top).noOuter).toBeFalsy();
      }
    }
  });
  it('yang dikunci tidak berubah', () => {
    const awal = [startingOutfit(), decodeOutfit('bg-konser.acc-gelang-mutiara~kiri.dress-yukata-biru.shoes-geta-pink'), decodeOutfit('bg-studio.shoes-loafer-hitam.bottom-jins-cutbray.top-kaos-hitam.outer-hoodie~pink.acc-baret')];
    for (const outfit of awal) {
      for (const k of KUNCI) {
        for (let b = 1; b <= 60; b++) {
          const o = acakGaya({ outfit, tema: TEMA[b % TEMA.length].id, kunci: [k.id], rng: rngDari(b * 104729) });
          for (const s of k.slots) {
            expect(o[s], `${k.id} ${s}`).toBe(outfit[s]);
            expect(o.tints?.[s]).toBe(outfit.tints?.[s]);
          }
        }
      }
    }
  });
  it('tema Gelap memang gelap', () => {
    let gelap = 0;
    let semua = 0;
    for (let b = 1; b <= 100; b++) {
      const o = acakGaya({ tema: 'gelap', rng: rngDari(b * 31337) });
      for (const s of ['dress', 'top', 'bottom']) {
        if (!o[s]) continue;
        semua++;
        if (WARNA[colourFile(by.get(o[s]), o.tints?.[s])][2] < 50) gelap++;
      }
    }
    expect(gelap / semua).toBeGreaterThan(0.85);
  });
  it('warna netral dan sewarna akur, yang berjauhan bentrok', () => {
    expect(serasi([10, 60, 50], [20, 60, 60])).toBeGreaterThan(serasi([10, 60, 50], [110, 60, 50]));
    expect(serasi([0, 5, 50], [110, 60, 50])).toBeGreaterThan(0.8);
  });
  it('setiap baju dan warnanya punya data warna dan salinan kecil', () => {
    for (const i of LEMARI_ITEMS) {
      for (const c of [null, ...coloursOf(i).map((x) => x.id)]) {
        const f = colourFile(i, c);
        expect(WARNA[f], f).toHaveLength(3);
        expect(existsSync(`public/minigames/lemari/mini/${f}.webp`), f).toBe(true);
      }
    }
  });
});

describe('Tantangan harian', () => {
  it('sama sepanjang hari, dan semua kebagian sebelum berulang', () => {
    const hari = Array.from({ length: TANTANGAN.length }, (_, i) => new Date(Date.UTC(2026, 11, 23 + i)).toISOString().slice(0, 10));
    expect(new Set(hari.map((h) => tantanganHari(h).id)).size).toBe(TANTANGAN.length);
  });
  it('idenya ada di lemari, dan kalimatnya muat', () => {
    for (const t of TANTANGAN) {
      for (const id of t.ide) expect(by.has(id), id).toBe(true);
      expect(t.ajakan.length).toBeLessThanOrEqual(90);
      const ide = ideTantangan(t);
      expect(ide.length).toBeGreaterThan(5);
      expect(new Set(ide).size).toBe(ide.length);
    }
  });
});

describe('Gayaku', () => {
  it('tidak menyimpan dua kali, berhenti saat penuh, dan bisa dibaca lagi', () => {
    const a = startingOutfit();
    let rak = tambahGaya([], a);
    expect(tambahGaya(rak, a)).toBe(rak);
    for (const i of LEMARI_ITEMS.filter((x) => x.slot === 'shoes')) rak = tambahGaya(rak, wearItem(defaultOutfit(), i));
    expect(rak).toHaveLength(GAYA_MAX);
    tulisRak(rak);
    expect(bacaRak().map(encodeOutfit)).toEqual(rak.map(encodeOutfit));
    expect(hapusGaya(rak, a)).toHaveLength(GAYA_MAX - 1);
    localStorage.setItem('armeniaca_lemari_gaya', '{rusak');
    expect(bacaRak()).toEqual([]);
  });
});

describe('Suasana', () => {
  it('setiap suasana di data punya gambarnya', () => {
    const kode = readFileSync('src/components/lemari/Suasana.jsx', 'utf8');
    for (const x of [...LEMARI_ITEMS, ...LEMARI_SETS]) if (x.suasana) expect(kode).toContain(`  ${x.suasana}: { n:`);
  });
});
