/**
 * Model kasar untuk yang jauh (HP, mode jalan kaki). Geometri besar dipecah
 * per petak; tiap petak punya indeks utuh, sedang, dan kasar yang memakai
 * vertex yang sama. Indeks gabungannya disusun ulang saat pemain berpindah,
 * jadi jumlah panggilan gambar tidak bertambah dan modelnya tidak diubah.
 */
import * as THREE from 'three';

export const PETAK = 3;
/** Jarak mulai (m) dan galat terbesar (m) tiap tingkat; kira-kira 1–2 piksel di HP. */
export const TINGKAT_JAUH = [
  { dari: 6, galat: 0.014 },
  { dari: 12, galat: 0.035 },
];

/** Segitiga dikelompokkan per petak x–z menurut titik tengahnya. */
export function pecahPetak(index, pos, petak = PETAK) {
  const isi = new Map();
  const n = index.length - (index.length % 3);
  for (let i = 0; i < n; i += 3) {
    let x = 0;
    let z = 0;
    for (let k = 0; k < 3; k++) {
      x += pos.getX(index[i + k]);
      z += pos.getZ(index[i + k]);
    }
    const kunci = `${Math.floor(x / 3 / petak)},${Math.floor(z / 3 / petak)}`;
    let a = isi.get(kunci);
    if (!a) isi.set(kunci, (a = []));
    a.push(index[i], index[i + 1], index[i + 2]);
  }
  const kotak = new THREE.Box3();
  const v = new THREE.Vector3();
  return [...isi.values()].map((a) => {
    kotak.makeEmpty();
    for (const i of a) kotak.expandByPoint(v.fromBufferAttribute(pos, i));
    return { bola: kotak.getBoundingSphere(new THREE.Sphere()), indeks: [Uint32Array.from(a)] };
  });
}

/** Isi tingkat sedang dan kasar satu petak. Tepi petak dikunci supaya tidak bolong. */
export function sederhanakan(S, petak, geometry) {
  const { position, normal, color } = geometry.attributes;
  const utuh = petak.indeks[0];
  const nomor = new Map();
  const asal = [];
  const lokal = new Uint32Array(utuh.length);
  utuh.forEach((v, i) => {
    let n = nomor.get(v);
    if (n === undefined) {
      n = asal.length;
      nomor.set(v, n);
      asal.push(v);
    }
    lokal[i] = n;
  });
  const p = new Float32Array(asal.length * 3);
  const a = new Float32Array(asal.length * 6);
  asal.forEach((v, i) => {
    p.set([position.getX(v), position.getY(v), position.getZ(v)], i * 3);
    if (normal) a.set([normal.getX(v), normal.getY(v), normal.getZ(v)], i * 6);
    if (color) a.set([color.getX(v), color.getY(v), color.getZ(v)], i * 6 + 3);
  });
  for (const { galat } of TINGKAT_JAUH) {
    const [baru] = S.simplifyWithAttributes(
      lokal, p, 3, a, 6, [0.02, 0.02, 0.02, 0.1, 0.1, 0.1], null, 0, galat,
      ['LockBorder', 'ErrorAbsolute'],
    );
    const sebelum = petak.indeks.at(-1);
    petak.indeks.push(baru.length < sebelum.length * 0.9 ? baru.map((i) => asal[i]) : sebelum);
  }
}

/** Tingkat sebuah petak dari jarak tepinya. */
export function tingkatJarak(jarak) {
  let t = 0;
  while (t < TINGKAT_JAUH.length && jarak > TINGKAT_JAUH[t].dari) t += 1;
  return t;
}

/** Susun indeks gabungan ke `atribut`. Mengembalikan true kalau isinya berubah. */
export function susun(petak, mata, atribut) {
  let beda = false;
  for (const q of petak) {
    const t = Math.min(tingkatJarak(mata.distanceTo(q.bola.center) - q.bola.radius), q.indeks.length - 1);
    if (t === q.t) continue;
    if (q.indeks[t] !== q.indeks[q.t]) beda = true;
    q.t = t;
  }
  if (!beda) return false;
  let n = 0;
  for (const q of petak) {
    atribut.array.set(q.indeks[q.t], n);
    n += q.indeks[q.t].length;
  }
  atribut.count = n;
  atribut.clearUpdateRanges();
  atribut.addUpdateRange(0, n);
  atribut.needsUpdate = true;
  return true;
}
