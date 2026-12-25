#!/usr/bin/env node
/**
 * VRoid dresses for Lemari Eli: render every colour in Blender, compose each onto Eli, install the layers.
 *
 *   VROID_DIR=<exported outfits> node scripts/lemari-vroid/dresses.cjs render [ws06 ...]
 *   node scripts/lemari-vroid/dresses.cjs compose [ws06 ...]
 *   node scripts/lemari-vroid/dresses.cjs install [ws06 ...]   → assets/lemari/, then npm run build-lemari
 *
 * Renders and layers go to WORK (default <tmp>/lemari-vroid/dresses). Each set is a VRoid Whole Set in
 * $VROID_DIR/<ws>/<ws>_outfit[_<colour>].blend, with $VROID_DIR/<ws>.vrm for the body. The first colour of a
 * set is the item's own file, each other `<file>-<id>` (COLORWAYS ids in src/data/lemari.js). Legwear colours
 * were sampled from each colour's VRoid legwear, rendered alone (`fit.py ... --only=Legwear`).
 */
const { execFileSync, spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const sharp = require('sharp');

const WORK = process.env.WORK || path.join(os.tmpdir(), 'lemari-vroid', 'dresses');
const OUT = path.resolve(__dirname, '../../assets/lemari');
const ID = { asli: 'asli', pastel: 'mint', pink: 'pink', lavender: 'lavender', biru: 'biru-muda', mint: 'mint', kuning: 'kuning', hitam: 'hitam', navy: 'navy' };
const pick = (table) => (c) => table[c];

// shoesOnly: the dress is now our own vector (scripts/lemari-luaran/gaun.mjs);
// dress/shoes: file names; colours: VRoid colour keys, the item's own first; hide/behind: see pass.sh;
// shoeColours false: the shoes look the same in every colour, so they come once; ids: colour key → id overrides;
// fit: extra fit.py options for the garment passes.
const SETS = {
  ws09: { dress: 'mawar-mutiara-pink', shoes: 'hak-mawar-pink', colours: ['pastel'] },
  ws15: { dress: 'jaket-lavender', shoes: 'bot-lavender', colours: ['pastel'],   // the dress hem down over the shorts; the hood off the chin
    fit: ['--scale=Onepiece_01:1.05:1.35,Tops_002-04:1.05:1.35,Tops_005-01:1.322:0.6:up'] },
  ws39: { dress: 'yukata-biru', shoes: 'geta-pink', colours: ['pastel'],   // Eli's longer legs, so the hem reaches her ankles; her wider hips, so the skirt hangs from them
    fit: ['--legs=77', '--shin=0.909', '--widen=830:1,880:1.2,900:1.2,1440:1'] },
  ws45: { dress: 'kardigan-peach', shoes: 'loafer-cokelat', colours: ['pastel'], legwear: () => ({ top: 1282, curve: 6, color: '#F7F5F4' }) },
  ws06: { dress: 'lolita-kue', shoesOnly: true, shoes: 'platform-permen', colours: ['asli', 'lavender', 'biru', 'mint', 'kuning'], hide: 'Onepiece',   // candy stickers float off her legs and arms
    legwear: (c) => ({ top: 1450, curve: 3, color: pick({ asli: '#feb4bc', lavender: '#d1bef3', biru: '#bddbfb', mint: '#afebd5', kuning: '#ffeeb4' })(c) }) },
  ws08: { dress: 'celemek-renda', shoes: 'bot-hak-tebal', colours: ['asli', 'pink', 'lavender', 'mint', 'kuning'], hide: 'Onepiece_01', shoeColours: false,   // wrist cuffs
    legwear: (c) => { const [dark, light] = { asli: ['#262626', '#858585'], pink: ['#df95af', '#fff3f7'], lavender: ['#a792d4', '#f9f4ff'], mint: ['#7ec7ad', '#f3fcf8'], kuning: ['#e7c77b', '#fefaee'] }[c];
      return { top: 1229, curve: 4, color: dark, stripes: { color: light, period: 48 } }; } },
  ws10: { dress: 'pesta-bordir', shoes: 'hak-permata', colours: ['asli', 'pink', 'lavender', 'biru', 'mint'] },
  ws12: { dress: 'off-shoulder', shoes: 'hak-pita', colours: ['asli', 'lavender', 'biru', 'mint', 'kuning'] },
  ws32: { dress: 'gothic-kelelawar', shoes: 'bot-gothic', colours: ['asli', 'pink', 'lavender', 'biru', 'mint'], hide: 'Onepiece_01', behind: 'Tops_007-01,Tops_002-01_02',   // gloves; wings and tail
    legwear: (c) => [
      { side: 'L', top: 975, curve: 5, color: pick({ asli: '#4a4a4a', pink: '#de94ad', lavender: '#a691d3', biru: '#89adda', mint: '#7cc5ab' })(c) },
      { side: 'R', top: 1312, curve: 4, color: pick({ asli: '#2c2c2c', pink: '#bf728e', lavender: '#8770b5', biru: '#678ebc', mint: '#61a28c' })(c) },
    ] },
  ws64: { dress: 'maid', shoesOnly: true, shoes: 'mary-jane-hitam', colours: ['asli', 'lavender', 'biru', 'mint', 'kuning'], shoeColours: false, legwear: () => ({ top: 975, curve: 5, color: '#f4eeee' }) },
  ws30: { dress: 'lolita-cheongsam', shoes: 'tali-bordir', colours: ['pastel', 'pink', 'lavender', 'biru', 'kuning', 'asli', 'hitam', 'navy'], ids: { asli: 'merah' },
    legwear: (c) => ({ top: 862, curve: 4, color: pick({ asli: '#5c464b', pastel: '#DDF3EA', pink: '#fff2f6', lavender: '#f8f3ff', biru: '#f2f8ff', kuning: '#fefaee', hitam: '#2c2a31', navy: '#f8f9fc' })(c) }) },
};

const [cmd, ...only] = process.argv.slice(2);
const sets = Object.entries(SETS).filter(([ws]) => !only.length || only.includes(ws));
const jobs = sets.flatMap(([ws, set]) => set.colours.map((c) => ({ ws, set, c, tag: `${ws}_${c}` })));
fs.mkdirSync(WORK, { recursive: true });

const render = async () => {
  if (!process.env.VROID_DIR) throw new Error('set VROID_DIR to the folder of exported VRoid outfits');
  const queue = [...jobs];
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const { ws, set, c, tag } = job;
      const blend = path.join(process.env.VROID_DIR, ws, c === 'asli' ? `${ws}_outfit.blend` : `${ws}_outfit_${c}.blend`);
      await new Promise((done) => spawn(path.join(__dirname, 'pass.sh'), [WORK, blend, ws, tag, ...(set.fit || [])], { stdio: 'inherit', env: { ...process.env, HIDE: set.hide || '', BEHIND: set.behind || '' } }).on('close', done));
    }
  };
  await Promise.all([1, 2, 3, 4].map(worker));   // four Blenders at a time
};

const compose = () => {
  for (const { ws, set, c, tag } of jobs) {
    const cfg = { tag, garment: `${tag}_garment.png`, sleeves: `${tag}_sleeves.png`, shoes: `${tag}_shoes.png` };
    if (set.behind) cfg.behind = `${tag}_behind.png`;
    if (set.legwear) cfg.legwear = set.legwear(c);
    const log = execFileSync('node', [path.join(__dirname, 'compose.cjs'), JSON.stringify(cfg)], { cwd: WORK }).toString();
    console.log(tag.padEnd(16), log.split('\n').filter((l) => l.startsWith('still showing')).join(''));
  }
};

const install = async () => {
  const put = async (src, file) => {
    const buf = await sharp(path.join(WORK, src)).png({ compressionLevel: 9, adaptiveFiltering: true }).toBuffer();
    await sharp(buf).toFile(path.join(OUT, `${file}.png`));
    console.log(`${file}.png`.padEnd(40), `${(buf.length / 1024).toFixed(0)} KB`);
  };
  for (const { ws, set, c, tag } of jobs) {
    const own = c === set.colours[0], suffix = own ? '' : `-${set.ids?.[c] || ID[c]}`;
    if (!set.shoesOnly) await put(`${tag}_layer_dress.png`, `dress_${set.dress}${suffix}`);
    if (own || set.shoeColours !== false) await put(`${tag}_layer_shoes.png`, `shoes_${set.shoes}${suffix}`);
  }
};

const run = { render, compose, install }[cmd];
if (!run) {
  console.error('usage: dresses.cjs render|compose|install [ws06 ...]');
  process.exit(1);
}
Promise.resolve(run()).catch((e) => { console.error(e.message); process.exit(1); });
