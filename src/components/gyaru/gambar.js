/* Foto HP Gyaru Eli, dari arsip Armeniaca: hanya digunting dan diberi tepi putih, isinya tidak diubah. */

const BERKAS = import.meta.glob('../../assets/gyaru/*.webp', { eager: true, query: '?url', import: 'default' });
const alamat = (nama) => BERKAS[`../../assets/gyaru/${nama}.webp`];

export const LOGO = '/logo-armeniaca-760.webp';
/** Tulisan tangan Eli dari cheki 19 Juni 2026. */
export const TULISAN_ELI = alamat('tulisan-eli');
/** g: alamat, w dan h: ukuran, k: kapan difoto. */
export const FOTO = Object.fromEntries(
  Object.entries({
    peace: [940, 1224, 'Juli 2026'],
    outfit: [960, 1219, 'Juli 2026'],
    dekat: [820, 1175, 'Juli 2026'],
    kibas: [860, 1045, 'Juni 2024'],
    kedip: [1120, 798, 'Oktober 2026'],
    dadah: [860, 987, 'April 2026'],
    geng1: [420, 622, 'Oktober 2023'],
    geng2: [420, 656, 'Mei 2024'],
    geng3: [420, 625, 'Agustus 2025'],
    geng4: [420, 641, 'Oktober 2026'],
    geng6: [520, 530, 'November 2025'],
    geng7: [560, 481, 'Juni 2026'],
  }).map(([nama, [w, h, k]]) => [nama, { g: alamat(nama), w, h, k }]),
);
