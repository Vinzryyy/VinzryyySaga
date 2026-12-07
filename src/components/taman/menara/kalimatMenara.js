/**
 * Warga Menara Jam (r4, keadaan pulih) — warga fiksi kota, teks saja.
 *
 *  - Mantan penjaga Menara Jam (dari ReturningResidents): tiap hari
 *    bercerita "hari ini, sekian tahun lalu" dari ELI_TIMELINE; kalau
 *    hari ini tidak ada, ia menyebut tanggal penting terdekat.
 *  - Pemilik payung di bangku: hanya datang sore hari (WIB). Di luar jam
 *    itu payungnya saja yang ada, dan payungnya bisa diklik.
 *
 * Aturan: judul peristiwa dikutip apa adanya dari timeline; tidak ada
 * kutipan atas nama Eli.
 */
import { ELI_TIMELINE } from '../../../data/eliProfile';

/** Jam kedatangan pemilik payung (WIB, [mulai, selesai)). */
export const PAYUNG_HOURS = [15, 19];
export const payungHadir = (hour) => hour >= PAYUNG_HOURS[0] && hour < PAYUNG_HOURS[1];

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const tglBulan = (mmdd) => `${Number(mmdd.slice(3, 5))} ${BULAN[Number(mmdd.slice(0, 2)) - 1]}`;
const DAY = 86400000;
const utc = (iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));

/** Peristiwa timeline yang jatuh pada MM-DD hari ini, dan yang terdekat sesudahnya. */
export function ulangTanggal(todayIso, timeline = ELI_TIMELINE) {
  const mmdd = todayIso.slice(5, 10);
  const year = +todayIso.slice(0, 4);
  const dated = timeline.filter((e) => e.date && e.date <= todayIso.slice(0, 10));
  const today = dated.filter((e) => e.date.slice(5) === mmdd && e.date.slice(0, 4) < String(year));
  let next = null;
  for (const e of dated) {
    const md = e.date.slice(5);
    if (md === mmdd) continue;
    let when = `${year}-${md}`;
    if (when < todayIso) when = `${year + 1}-${md}`;
    const years = +when.slice(0, 4) - +e.date.slice(0, 4);
    if (years < 1) continue;
    const days = Math.round((utc(when) - utc(todayIso)) / DAY);
    if (!next || days < next.days) next = { md, days, items: [{ e, years }] };
    else if (days === next.days) next.items.push({ e, years });
  }
  return { today: today.map((e) => ({ e, years: year - +e.date.slice(0, 4) })), next };
}

export function penjagaLines(todayIso) {
  const { today, next } = ulangTanggal(todayIso);
  const lines = ['Dulu aku yang menjaga menara ini. Sekarang tinggal mengingat tanggal.'];
  if (today.length) {
    for (const { e, years } of today) lines.push(`Hari ini, ${years} tahun lalu: ${e.title}.`);
    lines.push('Dial kanan itu tahu. Lihat, titiknya menyala hari ini.');
  } else {
    lines.push('Hari ini kosong di catatanku. Tidak apa-apa, hari kosong juga bagian dari kalender.');
    if (next) {
      const when = next.days === 1 ? `Tapi besok, ${tglBulan(next.md)}` : `Yang terdekat ${tglBulan(next.md)}, ${next.days} hari lagi`;
      next.items.forEach(({ e, years }, i) => lines.push(`${i ? 'Di tanggal yang sama' : when}. Genap ${years} tahun: ${e.title}.`));
    }
    lines.push('Titik-titik di dial kanan itu tanggal-tanggal begitu. Klik dialnya kalau mau lihat semuanya.');
  }
  lines.push('Loncengnya? Silakan dipukul. Aku sudah pensiun.');
  return lines;
}

/** Hari menuju ulang tahun Eli (15 Juni) dari todayIso. */
export function hariKeUlangTahun(todayIso, birthIso = '2000-06-15') {
  const md = birthIso.slice(5, 10);
  const year = +todayIso.slice(0, 4);
  let when = `${year}-${md}`;
  if (when < todayIso.slice(0, 10)) when = `${year + 1}-${md}`;
  return Math.round((utc(when) - utc(todayIso)) / DAY);
}

export function payungLines(todayIso) {
  const d = hariKeUlangTahun(todayIso);
  return [
    'Oh, ini bangkuku. Eh, bangku semua orang, sih.',
    'Tiap sore aku duduk di sini lihat dial kiri itu, hitung mundurnya.',
    d === 0 ? 'Hari ini angkanya nol. Ulang tahun Eli.' : `Tinggal ${d} hari lagi ke ulang tahun Eli. Kemarin masih ${d + 1}.`,
    'Payungnya kutinggal di sini biar tempatnya nggak diambil. Belum pernah diambil, sih.',
  ];
}

export function payungSendiriLines() {
  return [
    'Payung kertas, tertinggal di bangku.',
    `Kata penjaga, pemiliknya datang tiap sore, jam ${PAYUNG_HOURS[0]}.00 sampai ${PAYUNG_HOURS[1]}.00 WIB.`,
  ];
}
