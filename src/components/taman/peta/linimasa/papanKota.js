/**
 * Papan Kota di mulut pasar: alasan tata letak pulau utama. Pulau-pulau di
 * jalur kereta = perjalanan Eli; pulau utama = tempat orang-orang yang
 * menontonnya berkumpul dan merawat kota. Alasan tiap tempat ada di `alasan`
 * (ui/petakInfo.js). Ini cerita buatan penggemar, bukan ucapan Eli.
 */
export const PAPAN_KOTA = {
  id: 'papan-kota',
  x: 0.98,
  z: 3.2,
  // Menghadap tempat pengunjung mulai berjalan (WALK_SPAWNS[0]).
  rotY: Math.atan2(0 - 0.98, 5.4 - 3.2),
  tulisan: { atas: 'Armeniaca', judul: 'Kota dari kursi penonton', bawah: ['Perjalanan Eli ada di seberang.', 'Naik kereta dari Stasiun Kota.'] },
};

export const PAPAN_KOTA_STORY = {
  name: 'Kota dari kursi penonton',
  eyebrow: 'Papan Kota',
  longDesc:
    'Kota ini dirawat oleh orang-orang yang selama ini duduk di kursi penonton.\n\nPohonnya mereka siram bergantian, lalu kotanya tumbuh lagi mengelilinginya: pasar di jalan masuk untuk yang baru datang, kampung untuk yang memilih tinggal, dan tempat untuk menyimpan catatan, harapan, dan kebaikan.\n\nPerjalanan Eli sendiri ada di pulau-pulau seberang. Naik kereta dari Stasiun Kota, ikuti sampai Panggung Terakhir, lalu pulang lagi ke sini.\n\nCerita kota ini buatan penggemar.',
  accent: '#f4c890',
};

export const PAPAN_KOTA_LANDMARK = { id: PAPAN_KOTA.id, label: 'Baca Papan Kota', x: PAPAN_KOTA.x, z: PAPAN_KOTA.z, radius: 1.9, lini: true };
