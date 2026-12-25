/**
 * Tulisan datar di ruang 3D, digambar ke kanvas dengan huruf situs ini.
 *
 * Pengganti <Text> drei. Itu menyusun huruf di worker blob dan mengunduh
 * hurufnya dari CDN; dua-duanya dilarang aturan keamanan situs (CSP di
 * vercel.json), jadi ruangannya menunggu selamanya di layar "Memuat".
 *
 * `teks`: string, atau satu baris [[kata, warna], ...] yang berwarna-warni.
 * `ukuran` dan `lebarMaks` dalam satuan dunia, `px` = tajamnya satu huruf.
 */
import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';

const HURUF = '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", system-ui, sans-serif';

/** Potong teks jadi baris yang muat; kata yang kepanjangan dipatahkan. */
export function potongBaris(lebar, teks, maks) {
  const hasil = [];
  for (const paragraf of teks.split('\n')) {
    let baris = '';
    for (const kata of paragraf.split(' ')) {
      const coba = baris ? `${baris} ${kata}` : kata;
      if (lebar(coba) <= maks) {
        baris = coba;
        continue;
      }
      if (baris) hasil.push(baris);
      baris = '';
      // Array.from: emoji tidak terbelah.
      for (const huruf of Array.from(kata)) {
        if (baris && lebar(baris + huruf) > maks) {
          hasil.push(baris);
          baris = '';
        }
        baris += huruf;
      }
    }
    hasil.push(baris);
  }
  return hasil;
}

function lukis({ teks, warna, ukuran, tebal, lebarMaks, jarakBaris, px }) {
  // Dua gambar: `tinta` warnanya (latarnya sewarna huruf, jadi tepi huruf
  // tidak menggelap), `bentuk` putih di tempat ada huruf.
  const [tinta, bentuk] = [0, 1].map(() => document.createElement('canvas').getContext('2d'));
  if (!tinta) return null;
  const font = `${tebal} ${px}px ${HURUF}`;
  tinta.font = font;
  const lebar = (t) => tinta.measureText(t).width;
  const kata = Array.isArray(teks) ? teks.map(([t, w], i) => [i < teks.length - 1 ? `${t} ` : t, w]) : null;
  const baris = kata ? [kata.map(([t]) => t).join('')] : potongBaris(lebar, teks, lebarMaks ? (lebarMaks / ukuran) * px : Infinity);

  const tepi = px * 0.2;
  const tinggi = px * jarakBaris;
  const w = Math.ceil(Math.max(...baris.map(lebar)) + tepi * 2);
  const h = Math.ceil(baris.length * tinggi + tepi * 2);
  for (const g of [tinta, bentuk]) {
    Object.assign(g.canvas, { width: w, height: h });
    Object.assign(g, { font, textBaseline: 'middle' });
  }
  tinta.fillStyle = bentuk.fillStyle = kata ? kata[0][1] : warna;
  tinta.fillRect(0, 0, w, h);
  baris.forEach((isi, i) => {
    let x = (w - lebar(isi)) / 2;
    const y = tepi + (i + 0.5) * tinggi;
    for (const [t, c] of kata ?? [[isi, warna]]) {
      tinta.fillStyle = c;
      if (kata) tinta.fillRect(x, 0, w, h);
      for (const g of [tinta, bentuk]) g.fillText(t, x, y);
      x += lebar(t);
    }
  });
  for (const [cara, c] of [['source-in', '#fff'], ['destination-over', '#000']]) {
    Object.assign(bentuk, { globalCompositeOperation: cara, fillStyle: c });
    bentuk.fillRect(0, 0, w, h);
  }

  const [map, alphaMap] = [tinta, bentuk].map((g) => Object.assign(new THREE.CanvasTexture(g.canvas), { anisotropy: 8 }));
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, alphaMap, w: (w / px) * ukuran, h: (h / px) * ukuran };
}

export default function TulisanDatar({
  teks, warna = '#000', ukuran, tebal = 500, lebarMaks = 0, jarakBaris = 1.15, px = 64, ...props
}) {
  const [siap, setSiap] = useState(false);
  useEffect(() => {
    let aktif = true;
    // Kalau hurufnya gagal diunduh, gambar pertama (huruf sistem) tetap dipakai.
    document.fonts?.load(`${tebal} 20px ${HURUF}`).then(() => aktif && setSiap(true), () => {});
    return () => { aktif = false; };
  }, [tebal]);

  const gambar = useMemo(
    () => lukis({ teks, warna, ukuran, tebal, lebarMaks, jarakBaris, px, siap }),
    [teks, warna, ukuran, tebal, lebarMaks, jarakBaris, px, siap],
  );
  useEffect(() => () => {
    gambar?.map.dispose();
    gambar?.alphaMap.dispose();
  }, [gambar]);

  if (!gambar) return null;
  return (
    <mesh {...props} userData={{ noShadow: true }}>
      <planeGeometry args={[gambar.w, gambar.h]} />
      <meshBasicMaterial map={gambar.map} alphaMap={gambar.alphaMap} transparent depthWrite={false} />
    </mesh>
  );
}
