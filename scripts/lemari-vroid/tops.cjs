/**
 * Atasan dari set VRoid: satu set tanpa roknya, dalam beberapa warna.
 *
 *   VROID_DIR=<exported outfits> node scripts/lemari-vroid/tops.cjs render
 *   node scripts/lemari-vroid/tops.cjs install      → assets/lemari/, lalu lemari-neck dan npm run build-lemari
 *
 * `render` memasang bajunya ke pose Eli (pass.sh, compose.cjs), lalu merender
 * tiap bagian yang diwarnai sendirian sebagai penanda. `install` mewarnai
 * bagian itu saja: terang-gelapnya tetap, jadi lipatan dan garisnya sama.
 */
const { execFileSync, spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const sharp = require('sharp');

const WORK = process.env.WORK || path.join(os.tmpdir(), 'lemari-vroid', 'tops');
const OUT = path.resolve(__dirname, '../../assets/lemari');
const BLENDER = process.env.BLENDER || '/Applications/Blender.app/Contents/MacOS/Blender';
const POSE = ['--shrug=20', '--arm=15.1', '--armlen=1.228', '--chest=1.12'];

// bagian: nama objek → [terang kain aslinya (0..255), hanya piksel yang berwarna?]; urutannya dari belakang ke depan.
const TOPS = [
  {
    file: 'top_kardigan-pita', ws: 'ws45', blend: 'ws45_outfit_pastel.blend', hide: 'Bottoms',
    bagian: { rajut: { objek: 'Tops_007-01', terang: 218, berwarna: true }, pita: { objek: 'Tie', terang: 128 } },
    // Celah gelap di kedua ketiak, tempat lengan bertemu badan: ditutup warna rajutannya (contoh diambil di `dari`).
    tambal: { dari: [500, 520], polys: ['467,462 478,473 476,475 467,474', '699,462 688,473 690,475 699,474'] },
    warna: {
      '': { rajut: '#fbc4d6', pita: '#e0708f' },
      lavender: { rajut: '#d6c8f0', pita: '#9a7fd0' },
      'biru-muda': { rajut: '#bfdaf5', pita: '#6f9bd6' },
      mint: { rajut: '#bfe8d8', pita: '#ee8fa8' },
      kuning: { rajut: '#fae6a8', pita: '#ee9a78' },
      putih: { rajut: '#fbf3ea', pita: '#ee8fa8' },
    },
  },
];

const jalan = (cmd, args, env) => new Promise((ok, gagal) => {
  spawn(cmd, args, { stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, ...env } })
    .on('close', (kode) => (kode ? gagal(new Error(`${path.basename(cmd)} ${args.at(-1)}: ${kode}`)) : ok()));
});
const rgba = (file) => sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

const render = async () => {
  if (!process.env.VROID_DIR) throw new Error('set VROID_DIR to the folder of exported VRoid outfits');
  for (const { file, ws, blend, hide, bagian } of TOPS) {
    const sumber = path.join(process.env.VROID_DIR, ws, blend);
    await Promise.all([
      jalan(path.join(__dirname, 'pass.sh'), [WORK, sumber, ws, file], { HIDE: hide }),
      ...Object.entries(bagian).map(([nama, { objek }]) => jalan(BLENDER, ['-b', '--python-exit-code', '1', '-P', path.join(__dirname, 'fit.py'), '--', sumber, path.join(WORK, `${file}_${nama}.png`), `--only=${objek}`, ...POSE])),
    ]);
    execFileSync('node', [path.join(__dirname, 'compose.cjs'), JSON.stringify({ tag: file, garment: `${file}_garment.png`, sleeves: `${file}_sleeves.png` })], { cwd: WORK, stdio: 'inherit' });
  }
};

const install = async () => {
  for (const { file, bagian, tambal, warna } of TOPS) {
    const { data, info } = await rgba(path.join(WORK, `${file}_layer_dress.png`));
    if (tambal) {
      const j = (tambal.dari[1] * info.width + tambal.dari[0]) * 4;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${info.width}" height="${info.height}">${tambal.polys.map((p) => `<polygon points="${p}" fill="rgb(${data[j]},${data[j + 1]},${data[j + 2]})"/>`).join('')}</svg>`;
      (await sharp(data, { raw: info }).composite([{ input: Buffer.from(svg) }]).raw().toBuffer()).copy(data);
    }
    const penanda = {};
    for (const nama of Object.keys(bagian)) penanda[nama] = (await rgba(path.join(WORK, `${file}_${nama}.png`))).data;
    for (const [id, pilihan] of Object.entries(warna)) {
      const out = Buffer.from(data);
      for (const [nama, { terang, berwarna }] of Object.entries(bagian)) {
        const c = [1, 3, 5].map((i) => parseInt(pilihan[nama].slice(i, i + 2), 16));
        for (let i = 0; i < data.length; i += 4) {
          const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
          // Kemeja di depan rajutan: putih kebiruan, bukan bagian yang diwarnai.
          const bobot = (penanda[nama][i + 3] / 255) * (berwarna ? Math.min(1, Math.max(0, (r - b) / 12)) : 1);
          if (!data[i + 3] || !bobot) continue;
          const v = (r * 0.299 + g * 0.587 + b * 0.114) / terang;
          for (let k = 0; k < 3; k++) {
            const baru = v <= 1 ? c[k] * v : c[k] + (255 - c[k]) * Math.min(1, v - 1);
            out[i + k] = Math.round(out[i + k] * (1 - bobot) + baru * bobot);
          }
        }
      }
      const nama = id ? `${file}-${id}` : file;
      await sharp(out, { raw: info }).png({ compressionLevel: 9 }).toFile(path.join(OUT, `${nama}.png`));
      console.log(nama);
    }
  }
};

fs.mkdirSync(WORK, { recursive: true });
const kerja = { render, install }[process.argv[2]];
if (!kerja) { console.error('usage: tops.cjs render|install'); process.exit(1); }
kerja().catch((e) => { console.error(e.message); process.exit(1); });
