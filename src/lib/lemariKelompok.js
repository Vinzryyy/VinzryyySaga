/**
 * Kategori laci Lemari Eli: empat kelompok besar, masing-masing dengan
 * beberapa laci. Laci = satu slot baju, atau laci khusus (Set,
 * Kenangan, …). Dress dan Kostum berbagi slot 'dress': Eli memakai satu saja.
 */
import { LEMARI_ITEMS, SLOTS } from '../data/lemari';

const slot = (key) => {
  const s = SLOTS.find((x) => x.key === key);
  return { ...s, label: s.label.replace(/^Aksesori\s+/, ''), panjang: s.label };
};
/** Laci sebuah barang: slotnya, kecuali baju panggung dan baju bertema (`kostum`), yang punya laci sendiri di samping Dress. */
export const laciDari = (item) => (item.slot === 'dress' && (item.setId || item.kostum) ? 'kostum' : item.slot);

const adaIsi = (t) => !SLOTS.some((s) => s.key === t.key) || LEMARI_ITEMS.some((i) => i.slot === t.key);

export const KELOMPOK = [
  {
    id: 'set',
    label: 'Set',
    icon: 'ri-sparkling-2-line',
    laci: [{ key: 'sets', label: 'Set Panggung', icon: 'ri-sparkling-2-line' }, { key: 'setelan', label: 'Setelan', icon: 'ri-t-shirt-line' }, slot('bg')],
  },
  { id: 'baju', label: 'Baju', icon: 'ri-t-shirt-line', laci: [slot('dress'), { key: 'kostum', label: 'Kostum', icon: 'ri-sparkling-2-line', slot: 'dress' }, ...['top', 'bottom', 'outer', 'legs', 'shoes'].map(slot)] },
  {
    id: 'aksesori',
    label: 'Aksesori',
    icon: 'ri-vip-crown-2-line',
    laci: [...['accHead', 'accNeck', 'accHand'].map(slot), { key: 'wajah', label: 'Wajah', icon: 'ri-emotion-happy-line' }],
  },
  {
    id: 'cerita',
    label: 'Cerita',
    icon: 'ri-history-line',
    laci: [
      { key: 'kenangan', label: 'Kenangan', icon: 'ri-history-line' },
      { key: 'harian', label: 'Hari Ini', icon: 'ri-calendar-event-line' },
      { key: 'gayaku', label: 'Gayaku', icon: 'ri-heart-3-line' },
    ],
  },
]
  .map((k) => ({ ...k, laci: k.laci.filter(adaIsi) }))
  .filter((k) => k.laci.length);

/** Semua laci, urut seperti di layar. */
export const LACI = KELOMPOK.flatMap((k) => k.laci);

/** Kelompok tempat sebuah laci, atau null (laci Acak). */
export const kelompokDari = (key) => KELOMPOK.find((k) => k.laci.some((t) => t.key === key)) || null;

/** Slot baju yang diisi sebuah laci. */
export const slotLaci = (key) => LACI.find((t) => t.key === key)?.slot || key;
