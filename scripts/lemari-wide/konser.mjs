#!/usr/bin/env node
/**
 * Panggung Konser, versi lebar → assets/lemari/wide/bg_konser.svg
 *
 *   node scripts/lemari-wide/konser.mjs && node scripts/build-lemari-assets.mjs
 *
 * Satuan dan aturan sama dengan teater.mjs: kanvas ilustrator 2480×3507,
 * figur di sumbu x 1166, telapak kaki di y 3296; kanvas lebar setinggi
 * kanvas itu, berpusat di x 1240, lebar 3,2× tinggi.
 *
 * Isinya: arena malam dengan tribun bertitik lampu, layar LED raksasa di
 * belakang figur dan layar samping, rangka lampu dengan moving head dan
 * berkas cahaya bersilang, kabut, riser bertepi LED, lantai panggung
 * hitam mengilap dengan pantulan, dan lightstick penonton sebagai titik
 * cahaya saja (tanpa siluet orang). Tanpa tulisan atau logo.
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
const FLOOR_BACK = 2900;
const APRON = 3430;
const VP = { x: AXIS, y: 1450 };
const f = (n) => Math.round(n * 10) / 10;

const out = [];
const add = (s) => out.push(s);

let seed = 11;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const STICKS = ['#ff7fb0', '#7fd8ff', '#ffe08a', '#c79bff', '#ffffff', '#ff9f7f'];

add(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${X0} 0 ${W} ${H}">`);
add(`<defs>
  <linearGradient id="night" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#05061a"/><stop offset="0.55" stop-color="#0f0c2c"/><stop offset="1" stop-color="#1a1238"/>
  </linearGradient>
  <linearGradient id="led" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#8a2d4a"/><stop offset="0.45" stop-color="#5a2a86"/><stop offset="1" stop-color="#23408f"/>
  </linearGradient>
  <linearGradient id="ledSide" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#9a3360"/><stop offset="0.5" stop-color="#4a2a8a"/><stop offset="1" stop-color="#1f3f8f"/>
  </linearGradient>
  <linearGradient id="ledFade" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#000" stop-opacity="0.15"/><stop offset="0.75" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.35"/>
  </linearGradient>
  <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse">
    <circle cx="11" cy="11" r="4.2" fill="#ffffff" fill-opacity="0.09"/>
  </pattern>
  <radialGradient id="bokeh" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#ffe6f4" stop-opacity="0.55"/><stop offset="0.6" stop-color="#ffc0e0" stop-opacity="0.18"/><stop offset="1" stop-color="#ffc0e0" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="halo" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#ffd0f0" stop-opacity="0.32"/><stop offset="0.6" stop-color="#b080ff" stop-opacity="0.1"/><stop offset="1" stop-color="#b080ff" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#8a8aa0"/><stop offset="0.5" stop-color="#3a3a4c"/><stop offset="1" stop-color="#16161f"/>
  </linearGradient>
  <linearGradient id="haze" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#d8c8ff" stop-opacity="0"/><stop offset="0.7" stop-color="#d8c8ff" stop-opacity="0.08"/><stop offset="1" stop-color="#d8c8ff" stop-opacity="0.14"/>
  </linearGradient>
  <linearGradient id="tier" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#0b0a22"/><stop offset="1" stop-color="#151236"/>
  </linearGradient>
  <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#14112a"/><stop offset="0.4" stop-color="#1d1838"/><stop offset="1" stop-color="#08070f"/>
  </linearGradient>
  <linearGradient id="floorShade" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#030208" stop-opacity="0.85"/><stop offset="0.3" stop-color="#030208" stop-opacity="0"/><stop offset="0.7" stop-color="#030208" stop-opacity="0"/><stop offset="1" stop-color="#030208" stop-opacity="0.85"/>
  </linearGradient>
  <linearGradient id="reflect" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#7a4ab0" stop-opacity="0.35"/><stop offset="1" stop-color="#7a4ab0" stop-opacity="0"/>
  </linearGradient>
  <radialGradient id="pool" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#f4e6ff" stop-opacity="0.6"/><stop offset="0.6" stop-color="#d6b8ff" stop-opacity="0.2"/><stop offset="1" stop-color="#d6b8ff" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="riser" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#221c40"/><stop offset="1" stop-color="#0c0a18"/>
  </linearGradient>
  <linearGradient id="lip" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#0d0b1a"/><stop offset="1" stop-color="#040309"/>
  </linearGradient>
  <radialGradient id="stick" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#ffffff" stop-opacity="0.9"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
  </radialGradient>`);
const BEAMC = ['#ff8fc0', '#8fd0ff', '#d6a8ff', '#ffe3a0', '#ff8fc0', '#9fffe0'];
BEAMC.forEach((c, i) => {
  add(`  <linearGradient id="beam${i}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${c}" stop-opacity="0.42"/><stop offset="0.6" stop-color="${c}" stop-opacity="0.12"/><stop offset="1" stop-color="${c}" stop-opacity="0"/>
  </linearGradient>
  <radialGradient id="lens${i}" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#ffffff"/><stop offset="0.35" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/>
  </radialGradient>`);
});
STICKS.forEach((c, i) => {
  add(`  <radialGradient id="glow${i}" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#ffffff"/><stop offset="0.3" stop-color="${c}" stop-opacity="0.9"/><stop offset="1" stop-color="${c}" stop-opacity="0"/>
  </radialGradient>`);
});
add(`</defs>`);

// 1. Langit arena malam.
add(`<rect x="${X0}" y="0" width="${W}" height="${H}" fill="url(#night)"/>`);

// 2. Tribun di kiri-kanan: pita gelap bertingkat dengan titik lightstick.
const tierDots = [];
for (const side of [-1, 1]) {
  const inner = AXIS + side * 2900;
  const outer = side < 0 ? X0 : X1;
  for (let k = 0; k < 5; k++) {
    const y = 1200 + k * 330;
    const h = 300;
    const x = Math.min(inner, outer);
    const w = Math.abs(outer - inner);
    add(`<rect x="${f(x)}" y="${y}" width="${f(w)}" height="${h}" fill="url(#tier)" opacity="${f(0.75 + k * 0.05)}"/>`);
    add(`<rect x="${f(x)}" y="${y}" width="${f(w)}" height="6" fill="#3a3070" fill-opacity="0.6"/>`);
    const n = Math.round(w / 55);
    for (let i = 0; i < n; i++) {
      const dx = x + rnd() * w;
      const dy = y + 40 + rnd() * (h - 70);
      const c = Math.floor(rnd() * STICKS.length);
      const r = 7 + rnd() * 7 + k * 1.5;
      tierDots.push(`<circle cx="${f(dx)}" cy="${f(dy)}" r="${f(r)}" fill="url(#glow${c})" opacity="${f(0.45 + rnd() * 0.5)}"/>`);
    }
  }
}
add(tierDots.join(''));

// 3. Layar LED raksasa di belakang figur + layar samping.
const LED = { x: AXIS - 1550, y: 430, w: 3100, h: 1980 };
add(`<rect x="${LED.x - 40}" y="${LED.y - 40}" width="${LED.w + 80}" height="${LED.h + 80}" rx="18" fill="#05040c"/>`);
add(`<rect x="${LED.x}" y="${LED.y}" width="${LED.w}" height="${LED.h}" fill="url(#led)"/>`);
for (let i = 0; i < 22; i++) {
  const x = LED.x + 120 + rnd() * (LED.w - 240);
  const y = LED.y + 120 + rnd() * (LED.h - 240);
  if (Math.abs(x - AXIS) < 420 && y < 1500) continue;
  const r = 70 + rnd() * 170;
  add(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#bokeh)" opacity="${f(0.4 + rnd() * 0.5)}"/>`);
}
add(`<rect x="${LED.x}" y="${LED.y}" width="${LED.w}" height="${LED.h}" fill="url(#dots)"/>`);
add(`<rect x="${LED.x}" y="${LED.y}" width="${LED.w}" height="${LED.h}" fill="url(#ledFade)"/>`);
// Garis panel LED.
for (let x = LED.x + 310; x < LED.x + LED.w; x += 310) add(`<rect x="${x}" y="${LED.y}" width="3" height="${LED.h}" fill="#000" fill-opacity="0.18"/>`);
for (let y = LED.y + 330; y < LED.y + LED.h; y += 330) add(`<rect x="${LED.x}" y="${y}" width="${LED.w}" height="3" fill="#000" fill-opacity="0.18"/>`);
add(`<ellipse cx="${AXIS}" cy="1400" rx="1300" ry="1200" fill="url(#halo)"/>`);
// Layar samping tegak.
for (const side of [-1, 1]) {
  for (const [dx, w, top, h, op] of [[1900, 340, 640, 1900, 1], [2450, 260, 820, 1600, 0.75]]) {
    const x = AXIS + side * dx - w / 2;
    add(`<rect x="${f(x - 18)}" y="${top - 18}" width="${w + 36}" height="${h + 36}" rx="10" fill="#05040c" opacity="${op}"/>`);
    add(`<rect x="${f(x)}" y="${top}" width="${w}" height="${h}" fill="url(#ledSide)" opacity="${op}"/>`);
    add(`<rect x="${f(x)}" y="${top}" width="${w}" height="${h}" fill="url(#dots)" opacity="${op}"/>`);
  }
}

// 4. Kabut.
add(`<rect x="${X0}" y="1300" width="${W}" height="${FLOOR_BACK - 1300}" fill="url(#haze)"/>`);

// 5. Truss + moving head + berkas cahaya bersilang.
const beams = [];
const fixtures = [];
let li = 0;
for (let x = X0 + 420; x < X1; x += 620) {
  const c = li % BEAMC.length;
  li++;
  const dist = Math.abs(x - AXIS);
  const lit = dist < 3200 || li % 2 === 0;
  // Bersilang: lampu berselang mengarah ke sisi seberang.
  const cross = li % 2 === 0 ? 1 : -1;
  const tilt = dist < 3200 ? cross * (700 + (li % 3) * 260) : Math.max(-900, Math.min(900, (AXIS - x) * 0.3));
  const top = 380;
  const endY = FLOOR_BACK + 100;
  const half = 140 + Math.abs(tilt) * 0.08;
  const op = Math.max(0.3, 1 - dist / 5600);
  if (lit) {
    beams.push(`<polygon points="${f(x - 20)},${top} ${f(x + 20)},${top} ${f(x + tilt + half)},${endY} ${f(x + tilt - half)},${endY}" fill="url(#beam${c})" opacity="${f(op)}"/>`);
  }
  const ang = (Math.atan2(tilt, endY - top) * 180) / Math.PI;
  fixtures.push(`<g transform="rotate(${f(-ang)} ${x} 320)">
    <rect x="${x - 44}" y="282" width="88" height="22" rx="6" fill="#1a1a26"/>
    <rect x="${x - 40}" y="300" width="80" height="80" rx="18" fill="url(#metal)" stroke="#08080d" stroke-width="5"/>
    <ellipse cx="${x}" cy="382" rx="70" ry="34" fill="url(#lens${c})"/>
  </g>`);
}
add(beams.join(''));
add(`<rect x="${X0}" y="200" width="${W}" height="22" fill="url(#metal)"/>`);
add(`<rect x="${X0}" y="272" width="${W}" height="22" fill="url(#metal)"/>`);
let zig = `M${X0} 222`;
for (let x = X0; x < X1; x += 72) zig += ` L${x + 36} 272 L${x + 72} 222`;
add(`<path d="${zig}" fill="none" stroke="#4a4a5e" stroke-width="7"/>`);
add(fixtures.join(''));
for (let x = X0 + 900; x < X1; x += 2000) add(`<rect x="${x}" y="0" width="6" height="202" fill="#08080d"/>`);

// 6. Riser bertepi LED di belakang figur.
add(`<rect x="${AXIS - 1700}" y="2700" width="3400" height="${FLOOR_BACK - 2700}" fill="url(#riser)"/>`);
add(`<rect x="${AXIS - 1700}" y="2700" width="3400" height="7" fill="#ff8fc0" fill-opacity="0.85"/>`);
add(`<rect x="${AXIS - 2100}" y="2800" width="4200" height="${FLOOR_BACK - 2800}" fill="url(#riser)"/>`);
add(`<rect x="${AXIS - 2100}" y="2800" width="4200" height="7" fill="#8fd0ff" fill-opacity="0.85"/>`);

// 7. Lantai panggung hitam mengilap berperspektif.
add(`<rect x="${X0}" y="${FLOOR_BACK}" width="${W}" height="${APRON - FLOOR_BACK}" fill="url(#floor)"/>`);
const grid = [];
const PANEL = 300;
for (let xf = AXIS - Math.ceil((AXIS - X0) / PANEL) * PANEL; xf <= X1; xf += PANEL) {
  const t = (APRON - FLOOR_BACK) / (APRON - VP.y);
  const xb = xf + (VP.x - xf) * t;
  grid.push(`M${f(xf)} ${APRON} L${f(xb)} ${FLOOR_BACK}`);
}
add(`<path d="${grid.join(' ')}" stroke="#3a3070" stroke-opacity="0.35" stroke-width="4" fill="none"/>`);
for (let k = 1; k < 7; k++) {
  const y = FLOOR_BACK + (APRON - FLOOR_BACK) * Math.pow(k / 7, 1.6);
  add(`<rect x="${X0}" y="${f(y)}" width="${W}" height="3" fill="#3a3070" fill-opacity="0.25"/>`);
}
// Pantulan layar LED di lantai.
add(`<rect x="${LED.x}" y="${FLOOR_BACK}" width="${LED.w}" height="380" fill="url(#reflect)"/>`);
add(`<rect x="${X0}" y="${FLOOR_BACK - 3}" width="${W}" height="8" fill="#c8b0ff" fill-opacity="0.22"/>`);
add(`<ellipse cx="${AXIS}" cy="3080" rx="1000" ry="120" fill="url(#pool)" opacity="0.45"/>`);
add(`<ellipse cx="${AXIS}" cy="3300" rx="720" ry="105" fill="url(#pool)"/>`);
add(`<rect x="${X0}" y="${FLOOR_BACK}" width="${W}" height="${APRON - FLOOR_BACK}" fill="url(#floorShade)"/>`);

// 8. Tepi panggung: garis LED, bibir gelap, lightstick penonton di depan.
add(`<rect x="${X0}" y="${APRON}" width="${W}" height="12" fill="#ff8fc0" fill-opacity="0.9"/>`);
add(`<rect x="${X0}" y="${APRON + 12}" width="${W}" height="${H - APRON - 12}" fill="url(#lip)"/>`);
const front = [];
for (let i = 0; i < 520; i++) {
  const x = X0 + rnd() * W;
  // Tengah depan dibiarkan agak jarang supaya kaki tetap bersih.
  if (Math.abs(x - AXIS) < 700 && rnd() < 0.7) continue;
  const y = APRON + 30 + rnd() * (H - APRON - 30);
  const c = Math.floor(rnd() * STICKS.length);
  front.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(9 + rnd() * 12)}" fill="url(#glow${c})" opacity="${f(0.55 + rnd() * 0.45)}"/>`);
}
add(front.join(''));

add(`</svg>`);

const file = resolve(ROOT, 'assets/lemari/wide/bg_konser.svg');
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, `${out.join('\n')}\n`);
console.log(`Wrote ${file} (${W}×${H}, ${(out.join('').length / 1024).toFixed(0)} KB)`);
