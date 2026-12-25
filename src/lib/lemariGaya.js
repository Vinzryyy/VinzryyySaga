/**
 * Lemari Eli — rak "Gayaku", Acak bertema, dan tantangan harian. Fungsi
 * murni (diuji di __tests__/lemariGaya.test.js), kecuali baca/tulis
 * localStorage di bagian bawah.
 */
import { LEMARI_ITEMS } from '../data/lemari.js';
import { TANTANGAN } from '../data/lemariTantangan.js';
import { EKSPRESI } from '../data/lemariWajah.js';
import WARNA from '../data/lemariWarna.json';
import { colourFile, coloursOf, decodeOutfit, defaultOutfit, encodeOutfit, sameLook, setSide, setTint, sideOf, wearItem } from './lemari.js';

// ── Acak ──────────────────────────────────────────────────────────────

/** Tema Acak. `latar` = tag latar yang cocok; `gelap` memilih warna gelap. */
export const TEMA = [
  { id: 'bebas', label: 'Bebas', icon: 'ri-shuffle-line', kata: 'Apa saja, asal warnanya akur' },
  { id: 'manis', label: 'Manis', icon: 'ri-heart-3-line', kata: 'Pita, renda, dan warna permen', tags: ['manis', 'seitansai', 'mermaid'], latar: ['manis', 'seitansai'] },
  { id: 'panggung', label: 'Panggung', icon: 'ri-mic-line', kata: 'Kostum untuk lampu sorot', tags: ['panggung', 'konser', 'formal'], latar: ['panggung', 'konser'] },
  { id: 'harian', label: 'Harian', icon: 'ri-sun-line', kata: 'Santai, bisa dipakai jalan', tags: ['santai'], latar: ['santai', 'festival'] },
  { id: 'gelap', label: 'Gelap', icon: 'ri-moon-line', kata: 'Hitam, navy, dan burgundy', gelap: true, latar: ['gelap', 'panggung', 'konser'] },
];

/** Kelompok yang bisa dikunci saat mengacak. */
export const KUNCI = [
  { id: 'baju', label: 'Baju', slots: ['dress', 'top', 'bottom', 'outer'] },
  { id: 'sepatu', label: 'Sepatu', slots: ['shoes', 'legs'] },
  { id: 'aksesori', label: 'Aksesori', slots: ['accHead', 'accNeck', 'accHand'] },
  { id: 'latar', label: 'Latar', slots: ['bg'] },
];

const warnaDari = (item, tint) => WARNA[colourFile(item, tint)] || WARNA[item.file] || [0, 0, 50];
/** Hitam, putih, abu, dan krem cocok dengan apa saja. */
const netral = ([, s, l]) => s < 18 || l < 22 || l > 88;
const jauh = (a, b) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

/** Seberapa akur dua warna, 0 (bentrok) sampai 1: netral, sewarna, atau berseberangan. */
export const serasi = (a, b) => {
  if (netral(a) || netral(b)) return 0.85;
  const d = jauh(a[0], b[0]);
  if (d <= 32) return 1;
  if (d >= 150) return 0.7;
  return d <= 60 ? 0.6 : 0.2;
};

/**
 * Gaya acak menurut tema. Kelompok yang dikunci (`kunci`: id KUNCI) tetap
 * seperti di `outfit`. Setiap potong dipilih dari beberapa calon: yang
 * warnanya paling akur dengan yang sudah dipakai yang menang.
 */
export const acakGaya = ({ outfit = defaultOutfit(), tema = 'bebas', kunci = [], items = LEMARI_ITEMS, rng = Math.random } = {}) => {
  const t = TEMA.find((x) => x.id === tema) || TEMA[0];
  const terkunci = new Set(KUNCI.filter((k) => kunci.includes(k.id)).flatMap((k) => k.slots));
  const by = new Map(items.map((i) => [i.id, i]));
  const open = items.filter((i) => !i.unlock);
  const satu = (list) => list[Math.floor(rng() * list.length)];
  const cocokTag = (item, tags) => !tags || item.tags?.some((x) => tags.includes(x));
  const pakai = []; // warna yang sudah dipakai
  // Tema Gelap hanya menarik dari yang punya warna gelap, sebanyak apa pun baju terang di lemari.
  const adaGelap = (item) => [null, ...coloursOf(item).filter((c) => !c.filter).map((c) => c.id)].some((c) => warnaDari(item, c)[2] < 50);

  const calon = (slot, only) => {
    const semua = open.filter((i) => i.slot === slot && (!only || only.includes(i.id)));
    const pas = semua.filter((i) => cocokTag(i, slot === 'bg' ? t.latar : t.tags) && (slot === 'bg' || !t.gelap || adaGelap(i)));
    return pas.length ? pas : semua;
  };
  /** Satu item dan warnanya: yang terbaik dari beberapa tarikan. */
  const pilih = (slot, only) => {
    const pool = calon(slot, only);
    if (!pool.length) return null;
    let best = null;
    for (let i = 0; i < 9; i++) {
      const item = satu(pool);
      const colours = coloursOf(item).filter((c) => !c.filter);
      const tint = colours.length ? satu(colours).id : null;
      const w = warnaDari(item, tint);
      let nilai = pakai.length ? pakai.reduce((a, b) => a + serasi(w, b), 0) / pakai.length : 0.8;
      if (t.gelap) nilai += w[2] < 38 ? 1 : w[2] < 50 ? 0.3 : -0.8;
      nilai += rng() * 0.25;
      if (!best || nilai > best.nilai) best = { item, tint, w, nilai };
    }
    return best;
  };

  let next = defaultOutfit();
  // Yang dikunci dipasang dulu, dengan warna dan sisinya.
  const salin = (slot) => {
    const item = by.get(outfit[slot]);
    if (!item) return;
    next = wearItem(next, item, items);
    const tint = outfit.tints?.[slot];
    if (tint) next = setTint(next, slot, tint, items);
    if (slot !== 'bg') pakai.push(warnaDari(item, tint));
  };
  for (const k of KUNCI) if (kunci.includes(k.id)) k.slots.forEach(salin);
  next = setSide(next, 'accHand', sideOf(outfit, 'accHand'));

  const pasang = (slot, only) => {
    const p = pilih(slot, only);
    if (!p) return;
    const coba = p.tint ? setTint(wearItem(next, p.item, items), slot, p.tint, items) : wearItem(next, p.item, items);
    // Jangan sampai melepas yang dikunci (yukata dan sepatu, luaran dan gaun).
    if ([...terkunci].some((s) => outfit[s] && next[s] && !coba[s])) return;
    next = coba;
    if (slot !== 'bg') pakai.push(p.w);
  };

  if (!terkunci.has('bg')) pasang('bg');
  if (!terkunci.has('dress')) {
    const dress = calon('dress');
    const atasan = calon('top');
    if (dress.length && (!atasan.length || rng() < 0.5)) pasang('dress');
    else {
      pasang('top');
      pasang('bottom');
      // Atasan atau bawahan yang tidak ada di tema tetap terisi.
      if (!next.top && !next.dress) pasang('dress');
    }
  }
  const boleh = by.get(next.dress)?.onlyShoes;
  if (!terkunci.has('shoes')) {
    if (rng() < 0.95) pasang('shoes', boleh);
    if (!next.dress && rng() < 0.45) pasang('legs');
  }
  const muat = !['dress', 'top'].some((s) => by.get(next[s])?.noOuter);
  if (!terkunci.has('outer') && muat && rng() < (next.top ? 0.6 : 0.25)) pasang('outer');
  if (!terkunci.has('accHead')) {
    if (rng() < 0.6) pasang('accHead');
    if (!next.outer && rng() < 0.35) pasang('accNeck');
    if (rng() < 0.35) pasang('accHand');
  }
  return next;
};

// ── Tantangan harian ──────────────────────────────────────────────────

/** Tantangan untuk `hari` ('YYYY-MM-DD'): bergiliran, tidak berulang sampai semuanya kebagian. */
export const tantanganHari = (hari, daftar = TANTANGAN) => {
  const n = Math.floor(Date.parse(hari) / 86400000);
  return daftar[(((n * 5) % daftar.length) + daftar.length) % daftar.length];
};

/** Ide item untuk satu tantangan: yang disebut dulu, lalu yang tag-nya cocok, tanpa berulang. */
export const ideTantangan = (t, items = LEMARI_ITEMS, max = 14) => {
  const dulu = t.ide.map((id) => items.find((i) => i.id === id)).filter(Boolean);
  const lain = t.tags.flatMap((tag, n) => items.filter((i) => !i.unlock && !dulu.includes(i) && i.slot !== 'bg' && i.tags?.includes(tag) && !t.tags.slice(0, n).some((x) => i.tags.includes(x))));
  // Berselang-seling antarlaci, supaya tidak semuanya sepatu.
  const laci = new Map();
  for (const i of lain) laci.set(i.slot, [...(laci.get(i.slot) || []), i]);
  const campur = [];
  for (let k = 0; campur.length < lain.length; k++) for (const l of laci.values()) if (l[k]) campur.push(l[k]);
  return [...dulu, ...campur].slice(0, max);
};

// ── Rak "Gayaku" ──────────────────────────────────────────────────────

export const GAYA_MAX = 12;

/** Simpan `outfit` di depan rak. Gaya yang sama tidak disimpan dua kali; rak penuh = tidak berubah. */
export const tambahGaya = (rak, outfit) => {
  if (rak.length >= GAYA_MAX || rak.some((g) => sameLook(g, outfit))) return rak;
  return [outfit, ...rak];
};
export const hapusGaya = (rak, outfit) => rak.filter((g) => !sameLook(g, outfit));

const KEY_GAYA = 'armeniaca_lemari_gaya';
const KEY_TANTANGAN = 'armeniaca_lemari_tantangan';
const KEY_WAJAH = 'armeniaca_lemari_wajah';
const KEY_DEKAT = 'armeniaca_lemari_dekat';
const KEY_UKURAN = 'armeniaca_lemari_ukuran';
const KEY_COLEK = 'armeniaca_lemari_colek';
const KEY_ACAK = 'armeniaca_lemari_acak';
const baca = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null');
  } catch {
    return null;
  }
};
const tulis = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

export const bacaRak = () => {
  const v = baca(KEY_GAYA);
  if (!Array.isArray(v)) return [];
  return v.filter((x) => typeof x === 'string').slice(0, GAYA_MAX).map((x) => decodeOutfit(x));
};
export const tulisRak = (rak) => tulis(KEY_GAYA, rak.map(encodeOutfit));

/** Hari terakhir tantangan dibuat jadi kartu. */
export const bacaTantanganSelesai = () => baca(KEY_TANTANGAN);
export const tulisTantanganSelesai = (hari) => tulis(KEY_TANTANGAN, hari);

/** Ekspresi pilihan pemain, atau null = mengikuti lagu. */
export const bacaWajah = () => {
  const v = baca(KEY_WAJAH);
  return EKSPRESI.some((e) => e.id === v) ? v : null;
};
export const tulisWajah = (id) => tulis(KEY_WAJAH, id);

/** Kartu setengah badan (true) atau seluruh badan. */
export const bacaDekat = () => baca(KEY_DEKAT) === true;
export const tulisDekat = (ya) => tulis(KEY_DEKAT, ya);

/** Ukuran kartu: 'post' (4:5) atau 'story' (9:16). */
export const bacaUkuran = () => (baca(KEY_UKURAN) === 'story' ? 'story' : 'post');
export const tulisUkuran = (id) => tulis(KEY_UKURAN, id);

/** Pernah mencolek Eli: ajakannya tidak muncul lagi. */
export const bacaSudahColek = () => baca(KEY_COLEK) === true;
export const tulisSudahColek = () => tulis(KEY_COLEK, true);

/** Pilihan Acak terakhir: { tema, kunci }. */
export const bacaAcak = () => {
  const v = baca(KEY_ACAK);
  return {
    tema: TEMA.some((t) => t.id === v?.tema) ? v.tema : 'bebas',
    kunci: Array.isArray(v?.kunci) ? KUNCI.map((k) => k.id).filter((id) => v.kunci.includes(id)) : [],
  };
};
export const tulisAcak = (v) => tulis(KEY_ACAK, v);
