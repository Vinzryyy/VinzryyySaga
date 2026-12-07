/**
 * Warga Telaga Harapan (r3) — warga fiksi kota, teks saja.
 *
 *  - Penjaga telaga (ReturningResidents: "Dulu jaga Telaga"): pemilik
 *    termos dan cangkir yang tertinggal di bangku. Minum teh di sana pagi
 *    hari (WIB); di luar jam itu termosnya saja yang bisa diklik.
 *  - Petani aprikot di jalan seberang (ReturningResidents).
 *
 * Aturan: tidak membocorkan isi harapan penggemar (cukup jumlah dan nama
 * yang memang tampil di kartu teratai); tidak ada kutipan atas nama Eli.
 */
export const TEH_HOURS = [6, 12];
export const penjagaHadir = (hour) => hour >= TEH_HOURS[0] && hour < TEH_HOURS[1];

/** pads = teratai di telaga (wishes.js buildPads), terbaru dulu. */
export function penjagaTelagaLines(pads = []) {
  const lines = ['Dulu aku yang jaga telaga ini. Aku balik waktu dengar air menetes lagi.', 'Termos itu punyaku. Teh jahe. Cangkirnya cuma satu, maaf ya.'];
  if (pads.length) {
    lines.push(`Sekarang ada ${pads.length} teratai yang mekar. Satu teratai, satu harapan.`);
    const top = pads.find((p) => p.isCenter) || pads[0];
    if (top?.name) lines.push(`Yang paling besar di depan dermaga itu harapan terbaru, dari ${top.name}.`);
    lines.push('Klik bunganya kalau mau baca. Aku sudah hafal semuanya, tapi nggak akan kubocorkan.');
  } else {
    lines.push('Telaganya lagi sepi. Belum ada teratai yang mekar hari ini.');
  }
  lines.push('Lentera yang hanyut dari bawah jembatan itu bagian yang paling kusuka. Nggak pernah tahu berhentinya di mana.');
  return lines;
}

export function termosLines() {
  return [
    'Termos dan satu cangkir, tertinggal di bangku. Masih agak hangat.',
    `Pemiliknya penjaga telaga. Ia minum teh di sini tiap pagi, jam ${String(TEH_HOURS[0]).padStart(2, '0')}.00 sampai ${TEH_HOURS[1]}.00 WIB.`,
  ];
}

export function petaniLines() {
  return [
    'Aku petani aprikot dari Peta. Waktu telaga kering, kebunku hampir mati.',
    'Sekarang airnya penuh lagi, jadi pohon-pohonku bisa disiram.',
    'Kota ini dinamai dari pohonku, lho. Nama Latinnya Prunus armeniaca.',
    'Bunganya lima kelopak. Kalau gugur, bukan berarti selesai. Tahun depan mekar lagi.',
  ];
}
