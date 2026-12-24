/** Hiasan kecil yang dipakai bersama oleh rok.mjs dan ../lemari-motif.mjs: potongan SVG berpusat di (x, y). */

/** Bunga aprikot, bunga Armeniaca: lima kelopak bulat dan benang sari. */
export const bunga = (x, y, s, putar, warna, tengah = '#e98a6a') => {
  let g = '';
  for (let i = 0; i < 5; i++) g += `<ellipse cx="0" cy="-5.6" rx="4.4" ry="5" transform="rotate(${i * 72})"/>`;
  let sari = '';
  for (let i = 0; i < 5; i++) sari += `<path d="M0 0V-4.6" transform="rotate(${i * 72 + 36})"/>`;
  return `<g transform="translate(${+x.toFixed(1)} ${+y.toFixed(1)}) rotate(${putar}) scale(${s})"><g fill="${warna}" stroke="${tengah}" stroke-width=".7">${g}</g><circle r="2" fill="${tengah}"/><g stroke="${tengah}" stroke-width=".9" stroke-linecap="round">${sari}</g></g>`;
};

/** Pita simpul: dua daun, dua ekor, satu simpul. */
export const pita = (x, y, s, warna, tepi) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="${tepi}" stroke-width="${+(1.5 / s).toFixed(2)}" stroke-linejoin="round" fill="${warna}"><path d="M-3 5C-9 18 -16 30 -23 42L-12 40L-6 47C-3 33 0 18 2 6ZM3 5C9 18 16 30 23 42L12 40L6 47C3 33 0 18 -2 6Z"/><path d="M0 0C-14 -17 -36 -19 -40 -13C-43 -4 -42 9 -38 15C-28 17 -12 11 0 3ZM0 0C14 -17 36 -19 40 -13C43 -4 42 9 38 15C28 17 12 11 0 3Z"/><path d="M-9 0C-18 -4 -25 -6 -31 -5M9 0C18 -4 25 -6 31 -5M-10 5C-17 6 -23 8 -28 9M10 5C17 6 23 8 28 9" fill="none" stroke-width="${+(1 / s).toFixed(2)}" opacity=".6"/><rect x="-8" y="-7.5" width="16" height="16" rx="5"/></g>`;
