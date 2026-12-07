#!/usr/bin/env node
/**
 * Panggung Teater, versi lebar → assets/lemari/wide/bg_teater.svg
 *
 *   node scripts/lemari-wide/teater.mjs && node scripts/build-lemari-assets.mjs
 *
 * Satuan = kanvas ilustrator Lemari (2480×3507): figur Eli berdiri di
 * sumbu x 1166, telapak kaki di y 3296. Kanvas lebar ini setinggi kanvas
 * itu dan berpusat di tengahnya (x 1240), jadi halaman cukup menaruhnya
 * setinggi figur dan di tengah yang sama: lantai pas di bawah kaki.
 * Lebar 3,2× tinggi, cukup untuk layar 21:9; sisanya dinding polos.
 *
 * Isinya: dinding beludru gelap berpanel, layar latar dengan cahaya
 * mawar dan bunga aprikot samar, rangka lampu (truss) dengan lampu
 * gantung dan berkas cahaya berwarna, kabut tipis, lantai kayu
 * berperspektif dengan pantulan, tepi panggung bertrim emas dengan lampu
 * kaki. Tirai depan TIDAK digambar di sini: halaman memasangnya di tepi
 * layar, supaya selalu terlihat di layar sempit maupun lebar.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const H = 3507;
const CX = 1240; // tengah kanvas figur
const AXIS = 1166; // sumbu figur
const W = Math.round(H * 3.2);
const X0 = CX - W / 2;
const X1 = X0 + W;
const FLOOR_BACK = 2880; // garis belakang lantai panggung
const APRON = 3430; // tepi depan panggung
const VP = { x: AXIS, y: 1450 }; // titik hilang lantai
const f = (n) => Math.round(n * 10) / 10;

const out = [];
const add = (s) => out.push(s);

// Pseudo-acak tetap (gambar sama tiap build).
let seed = 7;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

add(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${X0} 0 ${W} ${H}">`);
add(`<defs>
  <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#12070a"/><stop offset="0.55" stop-color="#26100f"/><stop offset="0.82" stop-color="#3a1718"/><stop offset="1" stop-color="#2a1010"/>
  </linearGradient>
  <linearGradient id="panel" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#000" stop-opacity="0.35"/><stop offset="0.08" stop-color="#5a2a2a" stop-opacity="0.18"/><stop offset="0.5" stop-color="#000" stop-opacity="0"/><stop offset="0.92" stop-color="#000" stop-opacity="0.12"/><stop offset="1" stop-color="#000" stop-opacity="0.4"/>
  </linearGradient>
  <radialGradient id="cyc" cx="0.5" cy="0.62" r="0.62">
    <stop offset="0" stop-color="#d0607a"/><stop offset="0.45" stop-color="#7a2840"/><stop offset="0.85" stop-color="#3a1220"/><stop offset="1" stop-color="#2a0e16"/>
  </radialGradient>
  <linearGradient id="cycEdge" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#12070a" stop-opacity="0.85"/><stop offset="0.25" stop-color="#12070a" stop-opacity="0"/><stop offset="0.85" stop-color="#12070a" stop-opacity="0"/><stop offset="1" stop-color="#2a1010" stop-opacity="0.7"/>
  </linearGradient>
  <radialGradient id="halo" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#ffd9a0" stop-opacity="0.42"/><stop offset="0.55" stop-color="#ffb08a" stop-opacity="0.14"/><stop offset="1" stop-color="#ffb08a" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="strip" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#ffcf8a" stop-opacity="0"/><stop offset="0.3" stop-color="#ffcf8a" stop-opacity="0.85"/><stop offset="0.7" stop-color="#ff9fb0" stop-opacity="0.85"/><stop offset="1" stop-color="#ff9fb0" stop-opacity="0"/>
  </linearGradient>
  <radialGradient id="stripGlow" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#ffb894" stop-opacity="0.28"/><stop offset="1" stop-color="#ffb894" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#6d5c60"/><stop offset="0.5" stop-color="#2c2225"/><stop offset="1" stop-color="#16100f"/>
  </linearGradient>
  <linearGradient id="haze" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#ffd8c8" stop-opacity="0"/><stop offset="0.7" stop-color="#ffd8c8" stop-opacity="0.07"/><stop offset="1" stop-color="#ffd8c8" stop-opacity="0.12"/>
  </linearGradient>
  <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#4a2618"/><stop offset="0.35" stop-color="#6a3a22"/><stop offset="1" stop-color="#2e170d"/>
  </linearGradient>
  <linearGradient id="floorShade" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#0c0504" stop-opacity="0.85"/><stop offset="0.3" stop-color="#0c0504" stop-opacity="0"/><stop offset="0.7" stop-color="#0c0504" stop-opacity="0"/><stop offset="1" stop-color="#0c0504" stop-opacity="0.85"/>
  </linearGradient>
  <radialGradient id="pool" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#ffeac0" stop-opacity="0.55"/><stop offset="0.6" stop-color="#ffd9a0" stop-opacity="0.18"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="trim" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#f3d58a"/><stop offset="0.5" stop-color="#c9a24a"/><stop offset="1" stop-color="#7a5a20"/>
  </linearGradient>
  <linearGradient id="lip" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#2a130c"/><stop offset="1" stop-color="#0d0605"/>
  </linearGradient>
  <radialGradient id="foot" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#fff3d6" stop-opacity="0.95"/><stop offset="0.3" stop-color="#ffd890" stop-opacity="0.5"/><stop offset="1" stop-color="#ffd890" stop-opacity="0"/>
  </radialGradient>`);

// Warna lampu gantung (berulang).
const LIGHTS = ['#ffe6b0', '#ff9ab0', '#ffc870', '#d8b0ff', '#ffe6b0', '#ffb08a'];
LIGHTS.forEach((c, i) => {
  add(`  <linearGradient id="beam${i}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${c}" stop-opacity="0.34"/><stop offset="0.6" stop-color="${c}" stop-opacity="0.1"/><stop offset="1" stop-color="${c}" stop-opacity="0"/>
  </linearGradient>
  <radialGradient id="lens${i}" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#ffffff"/><stop offset="0.35" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="spill${i}" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="${c}" stop-opacity="0.3"/><stop offset="1" stop-color="${c}" stop-opacity="0"/>
  </radialGradient>`);
});
add(`</defs>`);

// 1. Dinding + panel beludru.
add(`<rect x="${X0}" y="0" width="${W}" height="${H}" fill="url(#wall)"/>`);
for (let x = X0; x < X1; x += 560) add(`<rect x="${x}" y="360" width="560" height="${FLOOR_BACK - 360}" fill="url(#panel)"/>`);

// 2. Layar latar (cyclorama) + bunga aprikot samar + halo di belakang figur.
const CYC = { x: AXIS - 2050, y: 470, w: 4100, h: FLOOR_BACK - 470 };
add(`<rect x="${CYC.x}" y="${CYC.y}" width="${CYC.w}" height="${CYC.h}" rx="40" fill="url(#cyc)"/>`);
add(`<rect x="${CYC.x}" y="${CYC.y}" width="${CYC.w}" height="${CYC.h}" rx="40" fill="url(#cycEdge)"/>`);
// Bingkai layar.
add(`<rect x="${CYC.x - 26}" y="${CYC.y - 26}" width="${CYC.w + 52}" height="${CYC.h + 26}" rx="52" fill="none" stroke="#120709" stroke-width="40"/>`);
add(`<rect x="${CYC.x - 8}" y="${CYC.y - 8}" width="${CYC.w + 16}" height="${CYC.h + 8}" rx="44" fill="none" stroke="#c9a24a" stroke-opacity="0.35" stroke-width="6"/>`);
/** Bunga aprikot lima kelopak (garis tipis). */
const blossom = (cx, cy, r, rot, op) => {
  const petals = [];
  for (let k = 0; k < 5; k++) {
    const a = ((rot + k * 72) * Math.PI) / 180;
    const px = cx + Math.cos(a) * r * 0.55;
    const py = cy + Math.sin(a) * r * 0.55;
    petals.push(`<ellipse cx="${f(px)}" cy="${f(py)}" rx="${f(r * 0.48)}" ry="${f(r * 0.36)}" transform="rotate(${f((a * 180) / Math.PI)} ${f(px)} ${f(py)})"/>`);
  }
  return `<g fill="#ffd0dc" fill-opacity="${op}" stroke="#ffe4ea" stroke-opacity="${op * 0.9}" stroke-width="4">${petals.join('')}<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.16)}" fill="#ffe9a8" fill-opacity="${op * 2}"/></g>`;
};
for (let i = 0; i < 26; i++) {
  const x = CYC.x + 120 + rnd() * (CYC.w - 240);
  const y = CYC.y + 140 + rnd() * (CYC.h - 700);
  // Jangan menumpuk tepat di belakang wajah/badan figur.
  if (Math.abs(x - AXIS) < 520 && y < 2300) continue;
  add(blossom(x, y, 60 + rnd() * 110, rnd() * 72, 0.07 + rnd() * 0.09));
}
add(`<ellipse cx="${AXIS}" cy="1350" rx="1150" ry="1250" fill="url(#halo)"/>`);

// 3. Lampu strip vertikal di kiri-kanan layar (berulang ke tepi).
for (let k = -4; k <= 4; k++) {
  if (k === 0) continue;
  const x = AXIS + Math.sign(k) * (2300 + (Math.abs(k) - 1) * 980);
  add(`<ellipse cx="${x}" cy="1700" rx="260" ry="1250" fill="url(#stripGlow)"/>`);
  add(`<rect x="${x - 14}" y="620" width="28" height="2150" rx="14" fill="url(#strip)"/>`);
}

// 4. Kabut tipis.
add(`<rect x="${X0}" y="1500" width="${W}" height="${FLOOR_BACK - 1500}" fill="url(#haze)"/>`);

// 5. Truss + lampu gantung + berkas cahaya.
const beams = [];
const fixtures = [];
const spills = [];
let li = 0;
for (let x = X0 + 380; x < X1; x += 740) {
  const c = li % LIGHTS.length;
  li++;
  // Berkas condong ke tengah panggung, makin jauh makin condong.
  const tilt = Math.max(-900, Math.min(900, (AXIS - x) * 0.32));
  const top = 420;
  const endY = FLOOR_BACK + 120;
  const half = 360 + Math.abs(tilt) * 0.12;
  // Dekat tengah: berkas penuh. Makin ke tepi: berselang dan makin redup,
  // supaya mata tetap ke figur.
  const dist = Math.abs(x - AXIS);
  const lit = dist < 2600 || li % 2 === 0;
  const op = Math.max(0.3, 1 - dist / 5200);
  if (lit) {
    beams.push(`<polygon points="${f(x - 34)},${top} ${f(x + 34)},${top} ${f(x + tilt + half)},${endY} ${f(x + tilt - half)},${endY}" fill="url(#beam${c})" opacity="${f(op)}"/>`);
    spills.push(`<ellipse cx="${f(x + tilt)}" cy="${endY + 40}" rx="${f(half * 1.1)}" ry="70" fill="url(#spill${c})" opacity="${f(op)}"/>`);
  }
  const ang = (Math.atan2(tilt, endY - top) * 180) / Math.PI;
  fixtures.push(`<g transform="rotate(${f(-ang)} ${x} 330)">
    <rect x="${x - 8}" y="300" width="16" height="50" fill="#1a1314"/>
    <path d="M${x - 58} 330 h116 l-14 92 h-88 z" fill="url(#metal)" stroke="#0b0708" stroke-width="5"/>
    <ellipse cx="${x}" cy="424" rx="48" ry="16" fill="#2a1f22"/>
    <ellipse cx="${x}" cy="426" rx="90" ry="44" fill="url(#lens${c})"/>
  </g>`);
}
add(beams.join(''));
// Truss: dua batang + kisi zig-zag.
add(`<rect x="${X0}" y="230" width="${W}" height="22" fill="url(#metal)"/>`);
add(`<rect x="${X0}" y="306" width="${W}" height="22" fill="url(#metal)"/>`);
let zig = `M${X0} 252`;
for (let x = X0; x < X1; x += 76) zig += ` L${x + 38} 306 L${x + 76} 252`;
add(`<path d="${zig}" fill="none" stroke="#3b2f32" stroke-width="8"/>`);
add(fixtures.join(''));
// Kabel tipis ke atas (keluar layar).
for (let x = X0 + 1100; x < X1; x += 2220) add(`<rect x="${x}" y="0" width="6" height="232" fill="#0d0809"/>`);

// 6. Lantai kayu berperspektif.
add(`<rect x="${X0}" y="${FLOOR_BACK}" width="${W}" height="${APRON - FLOOR_BACK}" fill="url(#floor)"/>`);
const planks = [];
const PLANK = 240;
for (let xf = AXIS - Math.ceil((AXIS - X0) / PLANK) * PLANK; xf <= X1; xf += PLANK) {
  // Garis dari tepi depan ke titik hilang, dipotong di garis belakang lantai.
  const t = (APRON - FLOOR_BACK) / (APRON - VP.y);
  const xb = xf + (VP.x - xf) * t;
  planks.push(`M${f(xf)} ${APRON} L${f(xb)} ${FLOOR_BACK}`);
}
add(`<path d="${planks.join(' ')}" stroke="#140906" stroke-opacity="0.45" stroke-width="5" fill="none"/>`);
// Sambungan papan melintang: makin rapat ke belakang.
for (let k = 1; k < 9; k++) {
  const y = FLOOR_BACK + (APRON - FLOOR_BACK) * Math.pow(k / 9, 1.6);
  add(`<rect x="${X0}" y="${f(y)}" width="${W}" height="3" fill="#140906" fill-opacity="0.22"/>`);
}
// Garis belakang lantai (terkena cahaya).
add(`<rect x="${X0}" y="${FLOOR_BACK - 4}" width="${W}" height="10" fill="#ffcf9a" fill-opacity="0.18"/>`);
add(spills.join(''));
// Pantulan halo di lantai + lingkar sorot di kaki figur.
add(`<ellipse cx="${AXIS}" cy="3080" rx="900" ry="110" fill="url(#pool)" opacity="0.5"/>`);
add(`<ellipse cx="${AXIS}" cy="3300" rx="700" ry="105" fill="url(#pool)"/>`);
add(`<rect x="${X0}" y="${FLOOR_BACK}" width="${W}" height="${APRON - FLOOR_BACK}" fill="url(#floorShade)"/>`);

// 7. Tepi panggung: trim emas, bibir gelap, lampu kaki.
add(`<rect x="${X0}" y="${APRON}" width="${W}" height="18" fill="url(#trim)"/>`);
add(`<rect x="${X0}" y="${APRON + 18}" width="${W}" height="${H - APRON - 18}" fill="url(#lip)"/>`);
for (let x = AXIS - Math.ceil((AXIS - X0) / 330) * 330 + 165; x < X1; x += 330) {
  add(`<ellipse cx="${x}" cy="${APRON + 2}" rx="120" ry="34" fill="url(#foot)"/>`);
  add(`<rect x="${x - 26}" y="${APRON + 18}" width="52" height="14" rx="5" fill="#1a0d08"/>`);
}

add(`</svg>`);

const file = resolve(ROOT, 'assets/lemari/wide/bg_teater.svg');
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, `${out.join('\n')}\n`);
console.log(`Wrote ${file} (${W}×${H}, ${(out.join('').length / 1024).toFixed(0)} KB)`);
