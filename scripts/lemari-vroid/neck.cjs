#!/usr/bin/env node
/**
 * VRoid neck accessories for Lemari Eli, each in the original and four pastels.
 *
 *   VROID_DIR=<exported outfits> node scripts/lemari-vroid/neck.cjs render
 *   node scripts/lemari-vroid/neck.cjs install   → assets/lemari/acc-neck_*.png, then npm run build-lemari
 *
 * Rendered at twice the web canvas, posed like the dresses but without their shoulder raise (the chains are cut
 * before the shoulders), with the VRoid body ($VROID_DIR/base.vrm) as a
 * holdout pushed 2 mm inside its skin, so the pieces VRoid paints on the body suit (chains, lace) win over it;
 * then halved with lanczos3. Renders go to WORK (default <tmp>/lemari-vroid/neck).
 */
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const sharp = require('sharp');

const WORK = process.env.WORK || path.join(os.tmpdir(), 'lemari-vroid', 'neck');
const OUT = path.resolve(__dirname, '../../assets/lemari');
const BLENDER = process.env.BLENDER || '/Applications/Blender.app/Contents/MacOS/Blender';
// name: file name; chest: bodice widening (pieces on the skin follow Eli's wider chest, rigid bows and ties keep
// their shape); trim: the chain and the pearls end where they turn in over the shoulder (2x px, faded over 6 px)
const NK = {
  '01': { name: 'kalung-kristal', chest: 1.12, trim: 745 },
  '02': { name: 'choker-renda-mawar', chest: 1.12 },
  '03': { name: 'kalung-mutiara-mawar', chest: 1.12, trim: 750 },
  '05': { name: 'pita-satin', chest: 1 },
  '06': { name: 'dasi-panjang', chest: 1 },
  10: { name: 'pita-tali', chest: 1 },
  13: { name: 'dasi-kotak', chest: 1 },
  14: { name: 'pita-kotak', chest: 1 },
};
const COLOURS = { asli: '', pink: '-pink', lavender: '-lavender', biru: '-biru-muda', mint: '-mint' };
const jobs = Object.entries(NK).flatMap(([nk, a]) => Object.keys(COLOURS).map((c) => ({ nk: String(nk).padStart(2, '0'), a, c })));
fs.mkdirSync(WORK, { recursive: true });

const render = async () => {
  const dir = process.env.VROID_DIR;
  if (!dir) throw new Error('set VROID_DIR to the folder of exported VRoid outfits');
  const queue = [...jobs];
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const { nk, a, c } = job;
      const blend = path.join(dir, 'aksesoris_leher', `nk${nk}`, c === 'asli' ? `nk${nk}_outfit.blend` : `nk${nk}_outfit_${c}.blend`);
      const out = path.join(WORK, `r_${nk}_${c}.png`);
      const args = ['-b', '--python-exit-code', '1', '-P', path.join(__dirname, 'fit.py'), '--', blend, out,
        '--s=1750', '--neck=770', '--axis=1166', '--w=2480', '--h=3508', '--arm=16', '--armlen=1.163', `--chest=${a.chest}`,
        `--holdout=${path.join(dir, 'base.vrm')}`, '--inset=0.002'];
      const code = await new Promise((done) => spawn(BLENDER, args, { stdio: 'ignore' }).on('close', done));
      console.log(code ? 'FAILED' : 'done', `nk${nk} ${c}`);
    }
  };
  await Promise.all([1, 2, 3, 4].map(worker));
};

const install = async () => {
  for (const { nk, a, c } of jobs) {
    const { data, info } = await sharp(path.join(WORK, `r_${nk}_${c}.png`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    if (a.trim) for (let y = 0; y < a.trim + 6; y++) for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * 4 + 3;
      data[i] = Math.round(data[i] * Math.max(0, Math.min(1, (y - a.trim) / 6)));
    }
    const file = `acc-neck_${a.name}${COLOURS[c]}`;
    const buf = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).resize(1240, 1754, { kernel: 'lanczos3' }).png({ compressionLevel: 9 }).toBuffer();
    await sharp(buf).toFile(path.join(OUT, `${file}.png`));
    console.log(`${file}.png`.padEnd(44), `${(buf.length / 1024).toFixed(0)} KB`);
  }
};

const run = { render, install }[process.argv[2]];
if (!run) {
  console.error('usage: neck.cjs render|install');
  process.exit(1);
}
run().catch((e) => { console.error(e.message); process.exit(1); });
