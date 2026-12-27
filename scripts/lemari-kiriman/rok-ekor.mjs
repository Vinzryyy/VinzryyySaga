#!/usr/bin/env node
/**
 * Lemari Eli: Rok Ekor Hitam, short in front with a long train, in two parts.
 *
 *   node scripts/lemari-kiriman/rok-ekor.mjs <Skirt.png>
 *
 * The illustrator drew it in one piece, so its black train would hide Eli's
 * legs, socks and shoes. This writes
 *   bottom_rok-ekor-hitam.png           the skirt itself, over her legs
 *   bottom_rok-ekor-hitam-belakang.png  the train, behind her (`belakang`)
 * Two of the drawing's own lines are followed pixel by pixel: the black hem,
 * and the grey edge of the organza trim under it. In the drawing the trim
 * lies on the black lining, so only its edge shows; over her legs it is
 * see-through. The lining carries on behind the hem, so no gap can open.
 * Afterwards: node scripts/lemari-neck.mjs (the waistband's inside).
 */
import sharp from 'sharp';
import { tempatkan } from './tempatkan.mjs';

const [masuk] = process.argv.slice(2);
if (!masuk) {
  console.error('Usage: node scripts/lemari-kiriman/rok-ekor.mjs <Skirt.png>');
  process.exit(1);
}
const { data: D, info } = await sharp(masuk).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;
const N = W * H;
const terang = (i) => (D[i * 4] + D[i * 4 + 1] + D[i * 4 + 2]) / 3;
const alfa = (i) => D[i * 4 + 3] / 255;

// The drawing's own greys, and how much the trim covers what is behind it.
const LAPIS = 24;
const TINTA = 7;
const TEPI = 97;
const TIPIS = 0.5;

// ── Following a line ──────────────────────────────────────────────────
/** The part of the drawing the two lines run through: x, y, width, height. */
const [BX, BY, BW, BH] = [820, 2060, 1440, 420];
/** Cost per pixel of the box: low on a line, high off it and off the cloth. */
const biaya = (jauh) => Float32Array.from({ length: BW * BH }, (_, k) => {
  const i = (BY + Math.floor(k / BW)) * W + BX + (k % BW);
  return 0.05 + (alfa(i) < 0.98 ? 30 : jauh(terang(i)) ** 2);
});
const hitam = biaya((v) => Math.max(0, v - 6) / 10);
const abu = biaya((v) => Math.max(0, TEPI - v) / 30);

/** The cheapest 8-connected path from a to b (Dijkstra, binary heap). */
const jalur = (cost, [ax, ay], [bx, by]) => {
  const jarak = new Float64Array(BW * BH).fill(Infinity);
  const dari = new Int32Array(BW * BH).fill(-1);
  const heap = [];
  const tukar = (i, j) => ([heap[i], heap[j]] = [heap[j], heap[i]]);
  const push = (e) => {
    let i = heap.push(e) - 1;
    for (let p = (i - 1) >> 1; i && heap[p][0] > heap[i][0]; p = (i - 1) >> 1) {
      tukar(i, p);
      i = p;
    }
  };
  const pop = () => {
    tukar(0, heap.length - 1);
    const e = heap.pop();
    for (let i = 0; ;) {
      let c = 2 * i + 1;
      if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++;
      if (c >= heap.length || heap[i][0] <= heap[c][0]) return e;
      tukar(i, c);
      i = c;
    }
  };
  const tujuan = by * BW + bx;
  jarak[ay * BW + ax] = 0;
  push([0, ay * BW + ax]);
  while (heap.length) {
    const [d, i] = pop();
    if (i === tujuan) break;
    if (d > jarak[i]) continue;
    const x = i % BW;
    const y = (i - x) / BW;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dy) || x + dx < 0 || y + dy < 0 || x + dx >= BW || y + dy >= BH) continue;
        const j = (y + dy) * BW + x + dx;
        const next = d + cost[j] * (dx && dy ? Math.SQRT2 : 1);
        if (next >= jarak[j]) continue;
        jarak[j] = next;
        dari[j] = i;
        push([next, j]);
      }
    }
  }
  const out = [];
  for (let i = tujuan; i !== -1; i = dari[i]) out.push([BX + (i % BW), BY + Math.floor(i / BW)]);
  return out.reverse();
};

/** The cheapest pixel within 5 px of a waypoint. */
const jepret = (cost, [x, y]) => {
  let best = [Infinity, x, y];
  for (let dy = -5; dy <= 5; dy++) {
    for (let dx = -5; dx <= 5; dx++) {
      const c = cost[(y + dy) * BW + x + dx] + 0.002 * (dx * dx + dy * dy);
      if (c < best[0]) best = [c, x + dx, y + dy];
    }
  }
  return best.slice(1);
};
/** The whole line from waypoints on its left half: the drawing is symmetrical about its centre, x 1536. */
const susuri = (cost, kiri) => {
  const kanan = kiri.map(([x, y]) => [W - 2 * BX - x, y]).reverse().slice(1);
  const titik = [...kiri, ...kanan].map((p) => jepret(cost, p));
  return titik.slice(1).flatMap((p, i) => jalur(cost, titik[i], p).slice(i ? 1 : 0));
};
const kelim = susuri(hitam, [[31, 82], [48, 92], [120, 125], [155, 160], [190, 183], [190, 157], [225, 205], [270, 245], [305, 268], [380, 268], [387, 240], [405, 227], [500, 228], [590, 250], [650, 247], [715, 240]]);
const rumbai = susuri(abu, [[66, 135], [120, 181], [165, 235], [230, 247], [270, 280], [282, 293], [365, 316], [410, 297], [408, 287], [490, 297], [523, 286], [587, 315], [655, 306], [657, 292], [715, 284]]);

// ── Masks ─────────────────────────────────────────────────────────────
/** Coverage of a polygon per pixel, 0..1. */
const bidang = async (poly) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><polygon points="${poly.map((p) => p.join(',')).join(' ')}" fill="#fff"/></svg>`;
  const { data } = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return Float32Array.from({ length: N }, (_, i) => data[i * 4 + 3] / 255);
};
/** Distance to a line, up to r pixels. */
const jarakKe = (garis, r) => {
  const out = new Float32Array(N).fill(Infinity);
  for (const [x, y] of garis) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const j = (y + dy) * W + x + dx;
        out[j] = Math.min(out[j], Math.hypot(dx, dy));
      }
    }
  }
  return out;
};
const [kx, ky] = kelim[0];
const [nx, ny] = kelim.at(-1);
const tengah = kelim.filter(([x]) => x > kx + 12 && x < nx - 12);
// Everything above the hem; at both corners the skirt keeps its whole outline.
const rok = await bidang([
  [kx - 6, ky - 6], [kx - 6, ky + 4], [kx + 6, ky + 13], ...tengah, [nx - 6, ny + 13], [nx + 6, ny + 4], [nx + 6, ny - 6],
  [nx + 200, ny - 120], [nx + 200, 1200], [kx - 200, 1200], [kx - 200, ky - 120],
]);
const pita = await bidang([...tengah, ...[...rumbai].reverse()]);
const keKelim = jarakKe(kelim, 70);
const keRumbai = jarakKe(rumbai, 5);

// ── The two parts ─────────────────────────────────────────────────────
const depan = Buffer.alloc(N * 4);
const belakang = Buffer.alloc(N * 4);
const jepit = (v) => Math.min(1, Math.max(0, v));
for (let i = 0; i < N; i++) {
  const a = alfa(i);
  if (!a) continue;
  const j = i * 4;
  const v = terang(i);
  const f = rok[i];
  const diGaris = keRumbai[i] <= 4.5;

  // Front: the skirt, then the trim (see-through black, its grey edge, the outer half of the hem's ink).
  let berat = f * a;
  const warna = [0, 1, 2].map((k) => berat * D[j + k]);
  if (f < 1 && a > 0.98 && (pita[i] > 0 || diGaris)) {
    const kain = Math.min(pita[i], 1 - f) * TIPIS;
    const tepi = diGaris ? jepit((v - LAPIS - 1) / (TEPI - LAPIS - 1)) : 0;
    const tinta = keKelim[i] <= 7 ? jepit((LAPIS - v) / (LAPIS - TINTA)) : 0;
    const garis = Math.max(tepi, tinta);
    const tutup = garis + (1 - garis) * kain;
    if (tutup > 0) {
      const abuan = (garis * (tepi > 0 ? TEPI : TINTA) + (1 - garis) * kain * LAPIS) / tutup;
      const w = tutup * (1 - f);
      berat += w;
      for (let k = 0; k < 3; k++) warna[k] += w * abuan;
    }
  }
  if (berat > 0) {
    for (let k = 0; k < 3; k++) depan[j + k] = Math.round(warna[k] / berat);
    depan[j + 3] = Math.round(255 * jepit(berat));
  }

  // Back: the train as drawn; behind the skirt's hem and the trim, plain lining.
  if (f >= 1 && keKelim[i] > 60) continue;
  const polos = f > 0 || (pita[i] > 0 && keKelim[i] <= 7 && a > 0.98) || ((pita[i] > 0 || diGaris) && a > 0.98 && v > LAPIS + 1);
  if (f > 0 && a < 1) continue;
  for (let k = 0; k < 3; k++) belakang[j + k] = polos ? LAPIS : D[j + k];
  belakang[j + 3] = D[j + 3];
}
const mentah = { raw: { width: W, height: H, channels: 4 } };
await tempatkan(depan, 'bottom_rok-ekor-hitam', mentah);
await tempatkan(belakang, 'bottom_rok-ekor-hitam-belakang', mentah);
