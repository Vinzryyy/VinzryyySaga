// Dump the restored Perpustakaan (r2) shelf layouts to JSON for scripts/blender/perpustakaan_rak.py:
// every shelf's world position, rotation, size, boards and decorative books (the same numbers the
// Bookshelf component computes), plus the interactive-book slots so the model leaves them free.
// Run from the repo root:
//   npx esbuild scripts/blender/tools/export_r2.mjs --bundle --platform=node --format=esm \
//     --outfile=<tmp>/export_r2.mjs && node <tmp>/export_r2.mjs <out.json>
import { writeFileSync } from 'node:fs';
import { getInteractiveBooks } from '../../../src/data/arsipBooks';
import {
  EXTRA_SHELVES,
  MAIN_SHELVES,
  layoutFor,
  restoredShelfBooks,
  shelfSize,
} from '../../../src/components/taman/r2/shelfLayout';

const books = getInteractiveBooks(true);
const shelves = [...MAIN_SHELVES, ...EXTRA_SHELVES].map((sh) => {
  const shelfBooks = sh.slot ? restoredShelfBooks(books, sh.slot) : [];
  const lay = layoutFor(sh, shelfBooks, true);
  return {
    key: sh.key,
    pos: sh.pos,
    rot: sh.rot,
    ...shelfSize(sh.scaleH),
    boards: lay.boards,
    deco: lay.deco,
    bands: lay.bands,
    slots: lay.slots.slice(0, shelfBooks.length),
  };
});
writeFileSync(process.argv[2], JSON.stringify({ shelves }, null, 0));
console.log(shelves.map((s) => `${s.key}: ${s.deco.length} deco, ${s.bands.length} bands, ${s.slots.length} slots`).join('\n'));
