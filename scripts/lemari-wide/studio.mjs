#!/usr/bin/env node
/**
 * Studio Krem, versi lebar → assets/lemari/wide/bg_studio.svg
 *
 *   node scripts/lemari-wide/studio.mjs && node scripts/build-lemari-assets.mjs
 *
 * Satuan dan aturan sama dengan teater.mjs: kanvas ilustrator 2480×3507,
 * sumbu figur x 1166, telapak kaki y 3296; kanvas lebar setinggi itu,
 * berpusat di x 1240, lebar 3,2× tinggi.
 *
 * Isinya: studio foto berdinding krem, gulungan kertas latar (backdrop
 * sweep) krem yang melengkung ke lantai di belakang figur, softbox dan
 * payung lampu di atas tiang di kiri-kanan, reflektor bundar, bangku
 * kayu, vas bunga aprikot, rak properti, lantai kayu muda, dan lingkar
 * cahaya lembut di kaki figur. Tengah dibiarkan polos untuk Eli.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const H = 3507;
const CX = 1240;
const AXIS = 1166;
const W = Math.round(H * 3.2);
const X0 = CX - W / 2;
const X1 = X0 + W;
const FLOOR = 3060; // garis dinding–lantai di luar kertas latar
const f = (n) => Math.round(n * 10) / 10;

const out = [];
const add = (s) => out.push(s);
let seed = 11;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

add(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${X0} 0 ${W} ${H}">`);
add(`<defs>
  <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#e9d9c4"/><stop offset="0.6" stop-color="#f1e4d2"/><stop offset="1" stop-color="#e2cdb2"/>
  </linearGradient>
  <linearGradient id="wallSide" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#5a3f2c" stop-opacity="0.32"/><stop offset="0.28" stop-color="#5a3f2c" stop-opacity="0"/><stop offset="0.72" stop-color="#5a3f2c" stop-opacity="0"/><stop offset="1" stop-color="#5a3f2c" stop-opacity="0.32"/>
  </linearGradient>
  <linearGradient id="panel" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#b89a7a" stop-opacity="0.22"/><stop offset="0.06" stop-color="#fff" stop-opacity="0.25"/><stop offset="0.5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#b89a7a" stop-opacity="0.2"/>
  </linearGradient>
  <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#f7ece0"/><stop offset="0.7" stop-color="#fdf6ee"/><stop offset="1" stop-color="#f6e8d8"/>
  </linearGradient>
  <linearGradient id="paperEdge" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#c9ad8c" stop-opacity="0.55"/><stop offset="0.12" stop-color="#c9ad8c" stop-opacity="0"/><stop offset="0.88" stop-color="#c9ad8c" stop-opacity="0"/><stop offset="1" stop-color="#c9ad8c" stop-opacity="0.55"/>
  </linearGradient>
  <radialGradient id="halo" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#fff9ef" stop-opacity="0.9"/><stop offset="0.6" stop-color="#fff3e4" stop-opacity="0.3"/><stop offset="1" stop-color="#fff3e4" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="roll" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fdf4e8"/><stop offset="0.5" stop-color="#e6d2b8"/><stop offset="1" stop-color="#bfa182"/>
  </linearGradient>
  <linearGradient id="metal" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#2c2624"/><stop offset="0.45" stop-color="#77706b"/><stop offset="1" stop-color="#2c2624"/>
  </linearGradient>
  <linearGradient id="soft" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#f7efe4"/>
  </linearGradient>
  <radialGradient id="softGlow" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#fffdf6" stop-opacity="0.75"/><stop offset="1" stop-color="#fffdf6" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="beam" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#fff8ea" stop-opacity="0.32"/><stop offset="1" stop-color="#fff8ea" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="umb" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e8ddd0"/>
  </linearGradient>
  <radialGradient id="refl" cx="0.4" cy="0.35" r="0.7">
    <stop offset="0" stop-color="#fff6d8"/><stop offset="0.6" stop-color="#e8c98a"/><stop offset="1" stop-color="#b8924a"/>
  </radialGradient>
  <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#d9bf9e"/><stop offset="1" stop-color="#b8956e"/>
  </linearGradient>
  <linearGradient id="floorShade" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#3a2614" stop-opacity="0.45"/><stop offset="0.3" stop-color="#3a2614" stop-opacity="0"/><stop offset="0.7" stop-color="#3a2614" stop-opacity="0"/><stop offset="1" stop-color="#3a2614" stop-opacity="0.45"/>
  </linearGradient>
  <radialGradient id="pool" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#fffaf0" stop-opacity="0.95"/><stop offset="0.6" stop-color="#fff2de" stop-opacity="0.35"/><stop offset="1" stop-color="#fff2de" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="shadow" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#7a4a2e" stop-opacity="0.28"/><stop offset="1" stop-color="#7a4a2e" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#c58f5e"/><stop offset="1" stop-color="#8e5f37"/>
  </linearGradient>
</defs>`);

// 1. Dinding studio + panel.
add(`<rect x="${X0}" y="0" width="${W}" height="${H}" fill="url(#wall)"/>`);
for (let x = X0; x < X1; x += 620) add(`<rect x="${x}" y="200" width="620" height="${FLOOR - 200}" fill="url(#panel)"/>`);
add(`<rect x="${X0}" y="0" width="${W}" height="${H}" fill="url(#wallSide)"/>`);
// Lis atas + lis bawah.
add(`<rect x="${X0}" y="170" width="${W}" height="30" fill="#d7c1a4"/><rect x="${X0}" y="196" width="${W}" height="6" fill="#fff" fill-opacity="0.5"/>`);
add(`<rect x="${X0}" y="${FLOOR - 70}" width="${W}" height="70" fill="#d8c3a6"/><rect x="${X0}" y="${FLOOR - 70}" width="${W}" height="6" fill="#fff" fill-opacity="0.45"/>`);

// 2. Lantai kayu muda (di luar kertas latar).
add(`<rect x="${X0}" y="${FLOOR}" width="${W}" height="${H - FLOOR}" fill="url(#floor)"/>`);
for (let k = 1; k < 7; k++) {
  const y = FLOOR + (H - FLOOR) * Math.pow(k / 7, 1.4);
  add(`<rect x="${X0}" y="${f(y)}" width="${W}" height="4" fill="#7a5532" fill-opacity="0.22"/>`);
}
for (let x = AXIS - 7000; x < X1; x += 310) {
  const xb = x + (AXIS - x) * 0.18;
  add(`<path d="M${f(x)} ${H} L${f(xb)} ${FLOOR}" stroke="#7a5532" stroke-opacity="0.16" stroke-width="4"/>`);
}
add(`<rect x="${X0}" y="${FLOOR}" width="${W}" height="${H - FLOOR}" fill="url(#floorShade)"/>`);

// 3. Kertas latar krem (sweep) di belakang figur: jatuh dari gulungan, melengkung ke lantai.
const PW = 3400; // lebar kertas
const PL = AXIS - PW / 2;
const PR = AXIS + PW / 2;
add(`<path d="M${PL} 330 H${PR} V2880 Q${PR} 3380 ${PR + 60} 3507 H${PL - 60} Q${PL} 3380 ${PL} 2880 Z" fill="url(#paper)"/>`);
add(`<path d="M${PL} 330 H${PR} V2880 Q${PR} 3380 ${PR + 60} 3507 H${PL - 60} Q${PL} 3380 ${PL} 2880 Z" fill="url(#paperEdge)"/>`);
// Lengkung lantai kertas: sedikit lebih terang di bawah.
add(`<ellipse cx="${AXIS}" cy="3230" rx="${PW * 0.6}" ry="330" fill="url(#halo)" opacity="0.8"/>`);
// Gulungan + palang + penjepit.
add(`<rect x="${PL - 160}" y="250" width="${PW + 320}" height="40" rx="20" fill="url(#metal)"/>`);
add(`<rect x="${PL - 40}" y="270" width="${PW + 80}" height="96" rx="48" fill="url(#roll)"/>`);
for (const x of [PL - 120, PR + 120]) {
  add(`<rect x="${x - 12}" y="0" width="24" height="270" fill="url(#metal)"/>`);
  add(`<rect x="${x - 40}" y="232" width="80" height="78" rx="14" fill="#2f2826"/>`);
}
for (const x of [PL + 140, PR - 140]) add(`<rect x="${x - 26}" y="340" width="52" height="40" rx="8" fill="#3a302c"/>`);
// Cahaya lembut di belakang figur.
add(`<ellipse cx="${AXIS}" cy="1450" rx="1300" ry="1350" fill="url(#halo)"/>`);

// 4. Lampu: softbox (dekat) + payung (lebih jauh), berkas lembut ke tengah.
/** Tiang lampu tiga kaki. */
const stand = (x, top, foot = FLOOR + 230) => {
  add(`<rect x="${x - 10}" y="${top}" width="20" height="${foot - top - 120}" fill="url(#metal)"/>`);
  add(`<path d="M${x} ${foot - 140} L${x - 170} ${foot} M${x} ${foot - 140} L${x + 170} ${foot} M${x} ${foot - 140} L${x} ${foot + 10}" stroke="#2c2624" stroke-width="16" stroke-linecap="round"/>`);
  add(`<ellipse cx="${x}" cy="${foot + 18}" rx="230" ry="30" fill="url(#shadow)"/>`);
};
const softbox = (x, side) => {
  // side: -1 kiri (menghadap kanan), 1 kanan (menghadap kiri)
  stand(x, 1400);
  add(`<ellipse cx="${x - side * 420}" cy="1150" rx="700" ry="600" fill="url(#softGlow)"/>`);
  const bx = x - side * 40;
  add(`<g transform="rotate(${side * 8} ${x} 1180)">
    <path d="M${bx - 330} 760 L${bx + 330} 760 L${bx + 210} 1520 L${bx - 210} 1520 Z" fill="#2b2523"/>
    <rect x="${bx - 300}" y="790" width="600" height="700" rx="18" fill="url(#soft)" stroke="#1f1a19" stroke-width="22"/>
    <rect x="${bx - 260}" y="830" width="520" height="620" rx="10" fill="#fffef9" fill-opacity="0.6"/>
    <rect x="${x - 30}" y="1380" width="60" height="70" rx="10" fill="#1f1a19"/>
  </g>`);
  // berkas cahaya condong ke figur
  const tx = AXIS + side * 260;
  add(`<polygon points="${bx - side * 300},820 ${bx - side * 300},1480 ${tx},2500 ${tx},1500" fill="url(#beam)" transform="${side > 0 ? `scale(-1 1) translate(${-2 * bx} 0)` : ''}" opacity="0"/>`);
};
const umbrella = (x, side) => {
  stand(x, 1150);
  add(`<ellipse cx="${x}" cy="950" rx="560" ry="420" fill="url(#softGlow)" opacity="0.7"/>`);
  add(`<g transform="rotate(${side * -14} ${x} 1000)">
    <path d="M${x - 420} 980 Q${x} 640 ${x + 420} 980 Q${x} 900 ${x - 420} 980 Z" fill="url(#umb)" stroke="#cbbba6" stroke-width="6"/>
    ${[-300, -150, 0, 150, 300].map((d) => `<path d="M${x} 860 L${x + d * 1.35} ${980 - Math.abs(d) * 0.05}" stroke="#d8c9b4" stroke-width="4"/>`).join('')}
    <rect x="${x - 6}" y="860" width="12" height="320" fill="#3a302c"/>
    <rect x="${x - 40}" y="1060" width="80" height="54" rx="10" fill="#1f1a19"/>
  </g>`);
};
softbox(AXIS - 2350, -1);
softbox(AXIS + 2350, 1);
umbrella(AXIS - 3500, -1);
umbrella(AXIS + 3500, 1);

// 5. Reflektor bundar emas (kiri) + bangku kayu dan vas aprikot (kanan).
const RX = AXIS - 2950;
add(`<ellipse cx="${RX + 30}" cy="${FLOOR + 210}" rx="300" ry="34" fill="url(#shadow)"/>`);
add(`<g transform="rotate(-12 ${RX} 2600)"><ellipse cx="${RX}" cy="2600" rx="300" ry="330" fill="url(#refl)" stroke="#8a6a34" stroke-width="10"/><ellipse cx="${RX - 60}" cy="2520" rx="120" ry="70" fill="#fff" fill-opacity="0.35"/></g>`);
add(`<rect x="${RX - 8}" y="2900" width="16" height="${FLOOR + 190 - 2900}" fill="url(#metal)"/>`);
// Bangku
const BX = AXIS + 2950;
add(`<ellipse cx="${BX}" cy="${FLOOR + 225}" rx="330" ry="40" fill="url(#shadow)"/>`);
add(`<rect x="${BX - 260}" y="2720" width="520" height="60" rx="26" fill="url(#wood)"/>`);
add(`<path d="M${BX - 210} 2780 L${BX - 250} ${FLOOR + 220} M${BX + 210} 2780 L${BX + 250} ${FLOOR + 220} M${BX - 90} 2780 L${BX - 110} ${FLOOR + 200} M${BX + 90} 2780 L${BX + 110} ${FLOOR + 200}" stroke="#8e5f37" stroke-width="28" stroke-linecap="round"/>`);
add(`<rect x="${BX - 230}" y="3000" width="460" height="16" fill="#8e5f37"/>`);
// Vas + bunga aprikot di atas bangku
const blossom = (cx, cy, r, rot) => {
  let s = '';
  for (let k = 0; k < 5; k++) {
    const a = ((rot + k * 72) * Math.PI) / 180;
    const px = cx + Math.cos(a) * r * 0.55;
    const py = cy + Math.sin(a) * r * 0.55;
    s += `<ellipse cx="${f(px)}" cy="${f(py)}" rx="${f(r * 0.5)}" ry="${f(r * 0.38)}" transform="rotate(${f((a * 180) / Math.PI)} ${f(px)} ${f(py)})"/>`;
  }
  return `<g fill="#ffd3dc" stroke="#f3a5b6" stroke-width="3">${s}<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.2)}" fill="#e8a33d" stroke="none"/></g>`;
};
add(`<path d="M${BX - 80} 2720 Q${BX - 110} 2560 ${BX - 50} 2480 H${BX + 50} Q${BX + 110} 2560 ${BX + 80} 2720 Z" fill="#f6efe6" stroke="#cdb79c" stroke-width="6"/>`);
const branches = [[-260, 2050], [-120, 1900], [40, 1960], [210, 2080], [300, 2260]];
for (const [dx, y] of branches) add(`<path d="M${BX} 2490 Q${BX + dx * 0.4} ${(2490 + y) / 2} ${BX + dx} ${y}" stroke="#6a4a32" stroke-width="10" fill="none" stroke-linecap="round"/>`);
for (let i = 0; i < 16; i++) {
  const [dx, y] = branches[i % branches.length];
  const t = 0.45 + rnd() * 0.55;
  add(blossom(BX + dx * t + (rnd() - 0.5) * 40, 2490 + (y - 2490) * t + (rnd() - 0.5) * 40, 34 + rnd() * 22, rnd() * 72));
}

// 6. Rak properti di dinding jauh (kiri & kanan): topi, kotak, buku.
const shelf = (x) => {
  add(`<rect x="${x - 420}" y="1250" width="840" height="34" rx="6" fill="#c9a983"/><rect x="${x - 420}" y="1284" width="840" height="10" fill="#8e6c48" fill-opacity="0.4"/>`);
  add(`<rect x="${x - 420}" y="1850" width="840" height="34" rx="6" fill="#c9a983"/><rect x="${x - 420}" y="1884" width="840" height="10" fill="#8e6c48" fill-opacity="0.4"/>`);
  // atas: kotak topi + buku
  add(`<rect x="${x - 360}" y="1130" width="200" height="120" rx="14" fill="#f2c9cf"/><rect x="${x - 360}" y="1150" width="200" height="16" fill="#e8a7b4"/>`);
  ['#d9b48a', '#8a2a33', '#e9dccb', '#b6c4a8', '#c9a0dc'].forEach((c, i) => add(`<rect x="${x - 100 + i * 46}" y="${1250 - 150 - (i % 2) * 20}" width="40" height="${150 + (i % 2) * 20}" rx="4" fill="${c}"/>`));
  add(`<ellipse cx="${x + 300}" cy="1236" rx="110" ry="18" fill="#c99a6a"/><path d="M${x + 230} 1236 Q${x + 300} 1110 ${x + 370} 1236 Z" fill="#d9ad7a"/><rect x="${x + 230}" y="1210" width="140" height="14" fill="#8a2a33"/>`);
  // bawah: tanaman + bingkai
  add(`<path d="M${x - 300} 1850 h120 l-18 -120 h-84 z" fill="#e6d6c2"/><path d="M${x - 240} 1730 q-90 -140 -20 -230 q40 120 20 230 M${x - 240} 1730 q80 -150 30 -240 q-50 110 -30 240" fill="#8fb48f"/>`);
  add(`<rect x="${x - 40}" y="1640" width="260" height="210" rx="8" fill="#fff8ef" stroke="#c9a983" stroke-width="16"/><circle cx="${x + 90}" cy="1745" r="54" fill="#f6c9d4"/>`);
};
shelf(AXIS - 4500);
shelf(AXIS + 4500);

// 7. Lingkar cahaya + bayangan di kaki figur.
add(`<ellipse cx="${AXIS}" cy="3300" rx="760" ry="120" fill="url(#pool)"/>`);
add(`<ellipse cx="${AXIS}" cy="3302" rx="470" ry="58" fill="url(#shadow)"/>`);

add(`</svg>`);

const file = resolve(ROOT, 'assets/lemari/wide/bg_studio.svg');
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, `${out.join('\n')}\n`);
console.log(`Wrote ${file} (${W}×${H}, ${(out.join('').length / 1024).toFixed(0)} KB)`);
