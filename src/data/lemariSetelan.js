/**
 * Setelan siap pakai: padanan lengkap (baju, aksesori, latar) yang dipakai
 * sekali ketuk dari laci Setelan. Disusun Armeniaca, bukan pilihan Eli.
 *
 * `gaya` memakai bentuk link berbagi (encodeOutfit): "id" atau "id~warna",
 * dipisah titik. Dijaga src/lib/__tests__/lemariSetelan.test.js.
 */
const setelan = (id, name, ...gaya) => ({ id, name, gaya: gaya.join('.') });

export const SETELAN = [
  setelan('lemon-langit', 'Lemon & Langit', 'bg-taman-dua-jalan', 'shoes-sneakers-hightop', 'bottom-jins-longgar', 'top-tank-lucu', 'outer-kemeja-kotak', 'acc-topi-pet~biru-muda'),
  setelan('dongeng-motor', 'Dongeng Naik Motor', 'bg-gang-rahasia', 'dress-gaun-paris~merah', 'shoes-boots-motor', 'acc-gelang-tumpuk', 'acc-bando-emas'),
  setelan('anak-motor', 'Sore Naik Motor', 'bg-stasiun-gugur', 'shoes-boots-motor', 'bottom-jins-cutbray', 'top-kaos-loreng', 'outer-jaket-kulit', 'acc-kupluk'),
  setelan('overall-kuning', 'Overall Ceria', 'bg-bunga-matahari', 'dress-overall', 'shoes-sneakers-hightop', 'acc-gelang-tumpuk', 'acc-topi-pet-perca'),
  setelan('main-basket', 'Main Basket', 'bg-lapangan-tenis', 'shoes-sneakers-hightop', 'bottom-celana-basket', 'top-jersey-basket', 'acc-jam-tangan'),
  setelan('rok-cokelat', 'Jalan Musim Gugur', 'bg-stasiun-gugur', 'shoes-boots-motor~cokelat', 'bottom-rok-panjang-tebal', 'top-tank-lucu~kuning', 'outer-kemeja-kotak~kuning', 'acc-kupluk~cokelat'),
  setelan('putri-layangan', 'Putri & Layangan', 'bg-negeri-awan', 'dress-majalah-putri', 'shoes-hak-pita', 'acc-layangan', 'acc-mahkota-bunga'),
  setelan('laut-turquoise', 'Laut Turquoise', 'bg-bawah-laut', 'dress-putri-duyung', 'acc-gelang-mutiara', 'acc-jepit-bintang-laut'),
  setelan('kebaya-prambanan', 'Kebaya Biru', 'bg-festival-prambanan', 'dress-kebaya', 'shoes-flat-lancip-putih', 'acc-gelang-mutiara', 'acc-jepit-mutiara'),
  setelan('malam-beruang', 'Malam Piyama', 'bg-kamar-live', 'dress-piyama-beruang', 'acc-telinga-beruang'),
];
