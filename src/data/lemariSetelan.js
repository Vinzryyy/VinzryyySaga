/**
 * Setelan siap pakai: padanan lengkap (baju, aksesori, latar) yang dipakai
 * sekali ketuk dari laci Setelan. Disusun Armeniaca, bukan pilihan Eli.
 *
 * `gaya` memakai bentuk link berbagi (encodeOutfit): "id" atau "id~warna",
 * dipisah titik. Dijaga src/lib/__tests__/lemariSetelan.test.js.
 */
const setelan = (id, name, ...gaya) => ({ id, name, gaya: gaya.join('.') });

export const SETELAN = [
  setelan('hanbok-malam', 'Hanbok Malam', 'bg-taman-mawar', 'shoes-boots-tali-hitam', 'bottom-rok-ekor-hitam', 'top-hanbok-merah', 'acc-jepit-mutiara'),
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
  setelan('zoo-keeper', 'Sehari Jadi Zoo Keeper', 'bg-sabana-unta', 'dress-penjaga-satwa', 'shoes-boots-karet', 'acc-topi-safari', 'acc-ember-pakan'),
  setelan('hari-pertama-kerja', 'Hari Pertama Kerja', 'bg-stasiun-gugur', 'shoes-flat-lancip-hitam', 'bottom-rok-span~navy', 'top-kemeja-kantor~putih', 'outer-blazer-panjang~biru-muda', 'acc-kartu-pegawai~kuning'),
  setelan('jumat-batik', 'Jumat Batik', 'bg-kafe-manis', 'shoes-loafer-cokelat', 'bottom-celana-bahan~putih', 'top-batik-jumat', 'acc-kartu-pegawai', 'acc-jam-tangan'),
  setelan('rapat-pagi', 'Rapat Pagi', 'bg-studio', 'shoes-loafer-hitam', 'bottom-celana-bahan~navy', 'top-rompi-kantor~navy', 'acc-jam-tangan'),
  setelan('piknik-gaun-smok', 'Piknik Gaun Smok', 'bg-bunga-matahari', 'dress-gaun-smok~kuning', 'shoes-flat-lancip-putih', 'acc-mahkota-bunga'),
  setelan('koboi-biru', 'Koboi Biru', 'bg-bukit-perjalanan', 'shoes-boots-koboi~biru-muda', 'bottom-rok-balon~kuning', 'top-tank-lucu', 'outer-jaket-barn~putih', 'acc-gelang-tumpuk'),
  setelan('boho-sore', 'Boho Sore', 'bg-pantai-senja', 'shoes-boots-koboi', 'bottom-rok-denim-panjang', 'top-blus-boho', 'acc-gelang-tumpuk'),
  setelan('papan-catur', 'Papan Catur', 'bg-gang-rahasia', 'shoes-sneakers-hightop', 'bottom-jins-longgar~navy', 'top-sweater-catur', 'acc-kupluk'),
  setelan('kelas-balet', 'Kelas Balet', 'bg-studio-lukis', 'dress-balet', 'shoes-flat-pita-pink', 'acc-pita-besar-putih'),
  setelan('kafe-polkadot', 'Kafe Polkadot', 'bg-kafe-manis', 'shoes-flat-pita-hitam', 'bottom-celana-capri', 'top-blus-polkadot', 'acc-jepit-mutiara'),
  setelan('anak-kampus', 'Anak Kampus', 'bg-kelas-sore', 'shoes-loafer-cokelat', 'bottom-celana-barrel', 'top-rompi-argyle', 'acc-jam-tangan'),
  setelan('rebahan', 'Rebahan Seharian', 'bg-kamar-live', 'dress-setelan-gradasi', 'acc-telinga-beruang'),
];
