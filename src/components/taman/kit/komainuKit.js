/**
 * Sepasang komainu (singa-anjing penjaga) di depan Arsip, dari kit.
 *
 * Dulu tiap patung = kotak badan, dua batang kaki, bola kepala dan
 * torus sebagai surai: dari tinggi mata terbaca seperti mainan balok.
 * Sekarang patung batu duduk sungguhan di atas umpak berpanel:
 * - badan duduk: paha belakang terlipat, dada membusung, kaki depan
 *   lurus dengan telapak, leher pendek;
 * - kepala besar dengan alis menonjol, mata melotot, moncong, pipi,
 *   telinga terkulai; agyō membuka mulut (rongga gelap + taring) dan
 *   menahan bola (tama) di bawah kaki luarnya, ungyō menutup mulut
 *   (alur bibir) dan bertanduk kecil, seperti pasangan di kuil;
 * - surai dari ikal-ikal bulat (dua cincin di sekeliling muka, menurun
 *   ke tengkuk dan dada), ekor seperti nyala api dari ikal bertumpuk;
 * - kepala sedikit menoleh ke jalan setapak di antara keduanya.
 *
 * Satu geometri berwarna per verteks per patung (umpak ikut di
 * dalamnya): nada batu, bawah lebih gelap, lumut di muka atas dan kaki
 * umpak, bintik lumut kerak. Dibuat sekali lalu dipakai ulang.
 *
 * Satuan = satuan lokal Arsip (grup Arsip berskala 1,6). Tapak umpak
 * 0,166 x 0,186, sama dengan versi lama, jadi tabrakan mode jalan tetap.
 * Arah depan patung = -x (menghadap pengunjung yang datang dari jalan).
 */
import * as THREE from 'three';
import { merge, roundedBox } from './geometry';
import { paint } from './paint';
import { clamp, smoothstep, wave3 } from './rng';

const KEEP = ['position', 'normal', 'color'];
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const Z_AXIS = new THREE.Vector3(0, 0, 1);

const TONE = {
  stone: '#a39682',
  curl: '#968974',
  deep: '#3f352c',
  nose: '#8d806b',
  tama: '#ab9f8a',
  slab: '#8e8270',
  die: '#9a8e7b',
  cap: '#a29683',
  panel: '#857967',
};

const cache = new Map();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _v = new THREE.Vector3();
const _w = new THREE.Vector3();
const _one = new THREE.Vector3(1, 1, 1);

/** Elipsoid (bola diskala) di p, rotasi Euler XYZ opsional. */
function ell(p, r, hex, rot = [0, 0, 0], seg = [9, 7]) {
  const g = new THREE.SphereGeometry(1, seg[0], seg[1]);
  _q.setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2]));
  _m.compose(_v.set(p[0], p[1], p[2]), _q, _w.set(r[0], r[1], r[2]));
  g.applyMatrix4(_m);
  return paint(g, hex);
}

/** Tabung meruncing dari a (jari-jari ra) ke b (jari-jari rb). */
function limb(a, b, ra, rb, hex) {
  _v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = _v.length();
  const g = new THREE.CylinderGeometry(rb, ra, len, 9, 1);
  _q.setFromUnitVectors(Y_AXIS, _v.normalize());
  _m.compose(_w.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), _q, _one);
  g.applyMatrix4(_m);
  return paint(g, hex);
}

/**
 * Satu ikal surai: torus gemuk (lubangnya hampir tertutup) yang
 * menghadap ke luar dari pusat c, seperti ikal pada patung batu.
 */
function curl(p, c, r, hex = TONE.curl) {
  const g = new THREE.TorusGeometry(r * 0.55, r * 0.45, 5, 8);
  _v.set(p[0] - c[0], p[1] - c[1], p[2] - c[2]).normalize();
  _q.setFromUnitVectors(Z_AXIS, _v);
  _m.compose(_w.set(p[0], p[1], p[2]), _q, _one);
  g.applyMatrix4(_m);
  return paint(g, hex);
}

function slab(w, h, d, r, p, hex) {
  const g = roundedBox(w, h, d, r);
  g.translate(p[0], p[1], p[2]);
  return paint(g, hex);
}

/** Pseudo-acak per sel kecil, untuk bintik lumut kerak. */
function hash3(x, y, z) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Lapuk: bawah gelap, lumut di muka atas & kaki umpak, bintik kerak. */
function weather(g, seed) {
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  const col = g.attributes.color;
  const moss = new THREE.Color('#5f6b3a');
  const lichen = new THREE.Color('#cdc7ae');
  const grime = new THREE.Color('#4a4137');
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ny = nor.getY(i);
    c.setRGB(col.getX(i), col.getY(i), col.getZ(i));
    // Langit tertutup dari bawah: muka yang menghadap tanah lebih gelap.
    c.multiplyScalar(0.74 + 0.26 * (ny * 0.5 + 0.5));
    const low = smoothstep(0.06, 0.0, y);
    c.lerp(grime, low * 0.3);
    const n = wave3(x * 58 + seed, y * 58, z * 58 - seed) * 0.5 + 0.5;
    const up = smoothstep(0.35, 0.9, ny) * (y > 0.15 ? 0.45 : 1);
    c.lerp(moss, clamp((up * 0.6 + low * 0.7) * smoothstep(0.42, 0.72, n), 0, 0.72));
    const h = hash3(Math.floor(x / 0.007) + seed, Math.floor(y / 0.007), Math.floor(z / 0.007));
    if (h > 0.93) c.lerp(lichen, 0.4);
    col.setXYZ(i, c.r, c.g, c.b);
  }
  col.needsUpdate = true;
}

/**
 * Geometri komainu. side 'a' = agyō (mulut terbuka, bola di kaki luar,
 * menoleh ke +z dunia), 'un' = ungyō (mulut tertutup, bertanduk,
 * menoleh ke -z dunia). Dibangun menghadap +z lalu diputar ke -x.
 */
export function komainuGeometry(side = 'a') {
  if (cache.has(side)) return cache.get(side);
  const open = side === 'a';
  // Arah luar (menjauhi jalan setapak) dalam bingkai bangun: agyō di
  // z dunia negatif = -x bangun; ungyō sebaliknya.
  const out = open ? -1 : 1;
  const turn = open ? 0.28 : -0.28;
  const parts = [];

  // --- Umpak berpanel (atas di y 0,14, sama dengan versi lama) ---
  parts.push(slab(0.172, 0.03, 0.192, 0.006, [0, 0.015, 0], TONE.slab));
  parts.push(slab(0.142, 0.088, 0.162, 0.006, [0, 0.074, 0], TONE.die));
  parts.push(slab(0.166, 0.022, 0.186, 0.006, [0, 0.129, 0], TONE.cap));
  parts.push(slab(0.096, 0.052, 0.006, 0.002, [0, 0.074, 0.0815], TONE.panel));
  parts.push(slab(0.006, 0.052, 0.096, 0.002, [0.0715, 0.074, 0], TONE.panel));
  parts.push(slab(0.006, 0.052, 0.096, 0.002, [-0.0715, 0.074, 0], TONE.panel));
  // Alas tipis yang dipahat bersama patung.
  parts.push(slab(0.11, 0.012, 0.15, 0.004, [0, 0.1455, 0.004], TONE.stone));

  const S = 0.152; // permukaan duduk
  const st = TONE.stone;

  // --- Badan duduk ---
  for (const s of [-1, 1]) {
    parts.push(ell([s * 0.03, S + 0.03, -0.022], [0.03, 0.034, 0.046], st, [0.2, 0, 0]));
    parts.push(ell([s * 0.04, S + 0.009, 0.016], [0.017, 0.011, 0.026], st));
  }
  parts.push(ell([0, S + 0.07, -0.008], [0.04, 0.062, 0.042], st, [0.25, 0, 0], [11, 9]));
  parts.push(ell([0, S + 0.092, 0.024], [0.036, 0.036, 0.036], st, [0, 0, 0], [11, 9]));
  for (const s of [-1, 1]) parts.push(ell([s * 0.026, S + 0.098, 0.022], [0.02, 0.03, 0.028], st));
  parts.push(ell([0, S + 0.122, 0.018], [0.03, 0.035, 0.03], st));

  // Kaki depan + telapak. Agyō: kaki luar bertumpu pada bola (tama).
  for (const s of [-1, 1]) {
    const onBall = open && s === out;
    const pawY = onBall ? S + 0.031 : S + 0.01;
    parts.push(limb([s * 0.024, S + 0.09, 0.03], [s * 0.026, pawY + 0.004, 0.047], 0.0145, 0.012, st));
    parts.push(ell([s * 0.026, pawY, 0.055], [0.017, 0.011, 0.021], st));
    // Jari: tiga alur kecil di depan telapak.
    for (const k of [-1, 0, 1]) {
      parts.push(ell([s * 0.026 + k * 0.0085, pawY - 0.001, 0.0715], [0.0055, 0.0065, 0.006], st, [0, 0, 0], [6, 5]));
    }
    if (onBall) parts.push(ell([s * 0.027, S + 0.0175, 0.058], [0.0175, 0.0175, 0.0175], TONE.tama, [0, 0, 0], [12, 9]));
  }

  // Surai dada & tengkuk (ikut badan, bukan kepala).
  const chestC = [0, S + 0.092, 0.024];
  for (const [x, y, z, r] of [
    [-0.016, S + 0.113, 0.05, 0.012],
    [0.016, S + 0.113, 0.05, 0.012],
    [0, S + 0.104, 0.057, 0.012],
    [-0.013, S + 0.093, 0.056, 0.0105],
    [0.013, S + 0.093, 0.056, 0.0105],
  ]) parts.push(curl([x, y, z], chestC, r));
  const backC = [0, S + 0.09, 0.0];
  for (const [x, y, z, r] of [
    [0, S + 0.136, -0.024, 0.013],
    [-0.019, S + 0.122, -0.032, 0.012],
    [0.019, S + 0.122, -0.032, 0.012],
    [0, S + 0.108, -0.042, 0.012],
    [-0.022, S + 0.1, -0.036, 0.0105],
    [0.022, S + 0.1, -0.036, 0.0105],
  ]) parts.push(curl([x, y, z], backC, r));

  // Ekor seperti nyala api di punggung bawah.
  parts.push(ell([0, S + 0.05, -0.06], [0.024, 0.03, 0.016], st, [-0.2, 0, 0]));
  const tailC = [0, S + 0.08, -0.04];
  for (const [x, y, z, r] of [
    [0, S + 0.07, -0.068, 0.016],
    [0, S + 0.092, -0.072, 0.015],
    [0, S + 0.112, -0.068, 0.013],
    [0, S + 0.128, -0.06, 0.0105],
    [-0.02, S + 0.083, -0.068, 0.013],
    [0.02, S + 0.083, -0.068, 0.013],
    [-0.018, S + 0.104, -0.066, 0.011],
    [0.018, S + 0.104, -0.066, 0.011],
  ]) parts.push(curl([x, y, z], tailC, r));

  // --- Kepala (dibangun di bingkai kepala, lalu menoleh + menunduk) ---
  const head = [];
  head.push(ell([0, 0.004, 0], [0.04, 0.036, 0.036], st, [0, 0, 0], [12, 9]));
  for (const s of [-1, 1]) {
    head.push(ell([s * 0.016, 0.018, 0.03], [0.013, 0.008, 0.009], st, [0, 0, -s * 0.3]));
    head.push(ell([s * 0.016, 0.006, 0.033], [0.0068, 0.0068, 0.0068], st, [0, 0, 0], [8, 6]));
    head.push(ell([s * 0.016, 0.006, 0.0395], [0.0032, 0.0032, 0.0022], TONE.deep, [0, 0, 0], [6, 4]));
    head.push(ell([s * 0.024, -0.008, 0.02], [0.016, 0.014, 0.014], st));
    head.push(ell([s * 0.037, 0.014, -0.004], [0.011, 0.017, 0.006], st, [0, s * 0.3, s * 0.9]));
  }
  head.push(ell([0, -0.011, 0.03], [0.027, 0.019, 0.022], st));
  head.push(ell([0, -0.002, 0.05], [0.012, 0.008, 0.008], TONE.nose));
  if (open) {
    // Mulut terbuka: rahang bawah turun, rongga gelap, dua taring.
    head.push(ell([0, -0.036, 0.026], [0.022, 0.008, 0.017], st, [0.25, 0, 0]));
    head.push(ell([0, -0.027, 0.035], [0.02, 0.011, 0.012], TONE.deep));
    for (const s of [-1, 1]) {
      const fang = new THREE.ConeGeometry(0.0032, 0.012, 5);
      fang.rotateX(Math.PI);
      fang.translate(s * 0.012, -0.026, 0.044);
      head.push(paint(fang, TONE.tama));
    }
  } else {
    // Mulut tertutup: rahang rapat + alur bibir melengkung; tanduk kecil.
    head.push(ell([0, -0.027, 0.024], [0.023, 0.009, 0.018], st));
    const lip = new THREE.TorusGeometry(0.019, 0.0018, 4, 12, Math.PI);
    lip.rotateX(Math.PI / 2);
    lip.scale(1.15, 1, 1);
    lip.translate(0, -0.021, 0.03);
    head.push(paint(lip, TONE.deep));
    const horn = new THREE.ConeGeometry(0.0065, 0.017, 7);
    horn.rotateX(0.3);
    horn.translate(0, 0.043, 0.016);
    head.push(paint(horn, st));
  }
  // Surai: dua cincin ikal di sekeliling muka + ikal di belakang kepala.
  const headC = [0, 0, 0.01];
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2 + 0.11;
    const below = Math.sin(a) < -0.6;
    head.push(curl([Math.cos(a) * 0.047, Math.sin(a) * 0.043 + 0.002, below ? -0.016 : -0.008], headC, 0.0135 + (k % 3) * 0.0008));
  }
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2 + 0.35;
    head.push(curl([Math.cos(a) * 0.033, Math.sin(a) * 0.03 + 0.004, -0.027], [0, 0, 0], 0.014));
  }
  for (const [x, y, z] of [
    [0, 0.026, -0.032],
    [-0.02, 0.022, -0.03],
    [0.02, 0.022, -0.03],
    [-0.03, 0.0, -0.034],
    [0.03, 0.0, -0.034],
    [0, -0.004, -0.04],
  ]) head.push(curl([x, y, z], [0, 0, 0], 0.013));

  const headM = new THREE.Matrix4().compose(
    new THREE.Vector3(0, S + 0.152, 0.03),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0.08, turn, 0, 'YXZ')),
    new THREE.Vector3(1, 1, 1),
  );
  for (const g of head) parts.push(g.applyMatrix4(headM));

  const geo = merge(parts, KEEP);
  weather(geo, open ? 3.1 : 7.7);
  geo.rotateY(-Math.PI / 2);
  geo.computeBoundingSphere();
  cache.set(side, geo);
  return geo;
}
