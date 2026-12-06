/**
 * Buku Perpustakaan yang bisa diklik, versi Blender
 * (scripts/blender/perpustakaan_buku_klik.py, model perpustakaan-buku-klik).
 *
 * Tiap varian = dua mesh: Sampul<v> (dipanggang hampir putih, diwarnai
 * spineColor buku; tekstur yang sama dipakai sebagai peta pendar supaya
 * pendar hover tetap memperlihatkan kulit dan rusuk punggung) dan Isi<v>
 * (halaman, pita, emas, kuningan; tidak diwarnai). Selama model belum ada,
 * anak-anaknya (kotak kode lama) yang tampil, tanpa transform `props`.
 *
 * Dipakai di dalam <BakedPropsProvider name="perpustakaan-buku-klik">.
 */
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useBakedProps } from '../kit/BakedProps';

const BOOK_DATA = { noBatch: true };
const isiMats = new WeakMap();

function isiMaterial(base) {
  let m = isiMats.get(base);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      map: base.map,
      normalMap: base.normalMap,
      normalScale: base.normalScale,
      roughness: 0.7,
      emissive: '#ffffff',
      emissiveMap: base.map,
      emissiveIntensity: 0.14,
    });
    isiMats.set(base, m);
  }
  return m;
}

export function BakedBook({ variant, color, hoverColor, hovered = false, read = false, children, ...props }) {
  const baked = useBakedProps();
  const cover = baked?.geo[`Sampul${variant}`];
  const isi = baked?.geo[`Isi${variant}`];
  const base = baked?.material;
  const coverMat = useMemo(
    () =>
      base
        ? new THREE.MeshStandardMaterial({
            map: base.map,
            normalMap: base.normalMap,
            normalScale: base.normalScale,
            emissiveMap: base.map,
            roughness: 0.72,
          })
        : null,
    [base],
  );
  useEffect(() => () => coverMat?.dispose(), [coverMat]);
  useEffect(() => {
    if (!coverMat) return;
    coverMat.color.set(color);
    coverMat.emissive.set(hovered ? hoverColor : color);
    coverMat.emissiveIntensity = hovered ? 0.5 : read ? 0.25 : 0.2;
  }, [coverMat, color, hoverColor, hovered, read]);
  if (!cover || !isi) return children;
  return (
    <group {...props} userData={BOOK_DATA}>
      <mesh geometry={cover} material={coverMat} userData={BOOK_DATA} />
      <mesh geometry={isi} material={isiMaterial(base)} userData={BOOK_DATA} />
    </group>
  );
}

/** Dua buku alas tumpukan lantai (warna tetap), atau anak-anaknya. */
export function BakedStackBase({ index, children }) {
  const baked = useBakedProps();
  const geo = baked?.geo[`TumpukanAlas${index}`];
  if (!geo) return children;
  return <mesh geometry={geo} material={isiMaterial(baked.material)} userData={BOOK_DATA} />;
}
