/**
 * Dev saja: membakar ulang peta rintangan warga (wargaNav.data.js) dari
 * scene Peta yang sedang terbuka. PetaWalk memasang window.__bakeWargaNav()
 * selama mode jalan (hanya di dev). Di konsol DevTools:
 *
 *   copy(await __bakeWargaNav())
 *
 * lalu tempel hasilnya menggantikan seluruh isi wargaNav.data.js. Bakar
 * dengan semua petak terbuka (?count=27824), supaya semua benda ada. Dua
 * kali bakar bisa berbeda beberapa puluh sel tunggal (benda yang bergoyang
 * tertiup angin); itu wajar dan tidak mengubah jalur.
 *
 * Pita rintangan warga 0,1–0,82 di atas tanah, lebih rendah dari pemain
 * (yang melangkahi 0,24): bangku dan batu pijakan ikut dihindari warga.
 */
import { GRID_CELL, GRID_HALF, buildWalkGrid, createWalkGrid } from './walk/walkGrid.js';
import { NAV_CELL, NAV_HALF, NAV_N } from './wargaNav.js';

const STEP = 0.1;
const HEADROOM = 0.82;

/** Isi berkas wargaNav.data.js untuk baris RLE `rows` (array string). */
export function navDataFile(rows, count) {
  const fmt = count ? ` (count ${Number(count).toLocaleString('id-ID')})` : '';
  const lines = [];
  for (let i = 0; i < rows.length; i += 8) {
    const chunk = rows.slice(i, i + 8).join('|') + (i + 8 < rows.length ? '|' : '');
    lines.push(`  ${JSON.stringify(chunk)},`);
  }
  return `/**
 * Peta rintangan untuk jalan warga (dibuat otomatis, jangan disunting
 * tangan). Grid ${NAV_N} × ${NAV_N} sel ${String(NAV_CELL).replace('.', ',')} unit, x/z dari −${NAV_HALF} sampai ${NAV_HALF}, dibaca dari
 * scene Peta${fmt} dengan pita rintangan 0,1–0,82 di atas tanah:
 * bangku dan batu pijakan ikut dihindari. Tiap baris (z) = panjang lari
 * bergantian bebas/terhalang dalam basis 36, mulai dari bebas.
 *
 * Membuat ulang sesudah isi Peta berubah: lihat wargaNavBake.js
 * (copy(await __bakeWargaNav()) di konsol dev, dalam mode jalan).
 */
// prettier-ignore
export const NAV_RLE = [
${lines.join('\n')}
].join('');
`;
}

/** Jejak RLE (hash 31) untuk membandingkan hasil bakar. */
export function navHash(rle) {
  let h = 0;
  for (let i = 0; i < rle.length; i++) h = (Math.imul(h, 31) + rle.charCodeAt(i)) >>> 0;
  return h;
}

export async function bakeWargaNav(scene) {
  const grid = createWalkGrid();
  const gen = buildWalkGrid(grid, scene, { stepHeight: STEP, headroom: HEADROOM });
  // Dicicil per frame (±14 ms) seperti PetaWalk, supaya halaman tidak macet.
  await new Promise((resolve) => {
    const step = () => {
      const end = performance.now() + 14;
      let r;
      do r = gen.next();
      while (!r.done && performance.now() < end);
      if (r.done) resolve();
      else requestAnimationFrame(step);
    };
    step();
  });
  const big = Math.round((GRID_HALF * 2) / GRID_CELL);
  const i0 = Math.round((GRID_HALF - NAV_HALF) / GRID_CELL);
  const rows = [];
  let blocked = 0;
  for (let j = 0; j < NAV_N; j++) {
    const runs = [];
    let cur = 0;
    let len = 0;
    for (let i = 0; i < NAV_N; i++) {
      const v = grid.occ[(i0 + j) * big + (i0 + i)] ? 1 : 0;
      blocked += v;
      if (v === cur) len++;
      else {
        runs.push(len.toString(36));
        cur = v;
        len = 1;
      }
    }
    runs.push(len.toString(36));
    rows.push(runs.join('.'));
  }
  const count = new URLSearchParams(window.location.search).get('count');
  const rle = rows.join('|');
  console.info(`[wargaNav] ${rle.length} karakter, ${blocked} sel terhalang, hash ${navHash(rle)}`);
  return navDataFile(rows, count);
}
