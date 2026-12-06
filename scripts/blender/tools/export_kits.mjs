// Dump three.js kit geometry (houseKit: 4 styles, stageKit: body + wood) to JSON for
// scripts/blender/rumah.py and panggung.py. Non-indexed positions + linear vertex colours.
// Run from the repo root:
//   npx esbuild scripts/blender/tools/export_kits.mjs --bundle --platform=node --format=esm \
//     --outfile=<tmp>/export_kits.mjs && node <tmp>/export_kits.mjs <houses.json> <stage.json>
import { writeFileSync } from 'node:fs';
import { houseGeometries } from '../../../src/components/taman/kit/houseKit';
import { stageGeometries } from '../../../src/components/taman/kit/stageKit';

function dump(geometry) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  return {
    pos: Array.from(g.attributes.position.array, (x) => +x.toFixed(5)),
    col: Array.from(g.attributes.color.array, (x) => +x.toFixed(4)),
  };
}

const houses = [];
for (let v = 0; v < 4; v++) houses.push({ variant: v, ...dump(houseGeometries(v).body) });
writeFileSync(process.argv[2], JSON.stringify(houses));
const st = stageGeometries();
writeFileSync(process.argv[3], JSON.stringify({ body: dump(st.body), wood: dump(st.wood) }));
console.log('houses', houses.map((h) => h.pos.length / 9), 'stage', st.body.attributes.position.count / 3, st.wood.attributes.position.count / 3);
