/**
 * Properti halaman luar dari Blender (scripts/blender/*_props.py): satu
 * GLB berisi satu mesh per properti di koordinat lokal grupnya di halaman,
 * tekstur warna + AO terpanggang dan tekstur relief (serat kayu, pori batu,
 * cat mengelupas), disinari lampu halaman (bukan unlit).
 *
 * <BakedPropsProvider name="lorong-props"> memuat model di latar; selama
 * memuat atau bila gagal, nilai konteks null dan komponen memakai versi
 * kodenya sendiri. useBakedProps() → { geo, material } atau null.
 * terang={1.3}: mencerahkan tekstur warna (pengali linear, 1 = apa adanya).
 * normal={false}: model tanpa tekstur relief <name>-n.webp.
 * enabled={false}: belum dimuat (mis. Peta sebelum kota pulih).
 * tex="<name>-m": pakai tekstur warna lain (versi HP setengah resolusi).
 * tex/normal boleh berganti saat hidup (LOD tekstur): material lama tetap
 * tampil sampai tekstur baru siap; dengan freeOld tekstur lama dilepas dari
 * GPU sesudahnya (cache loader tetap memegang gambarnya untuk dipakai lagi).
 *
 * <BakedPiece name="Torii">{kit}</BakedPiece>: mesh Blender bila sudah ada,
 * selain itu anak-anaknya (versi kode). Keduanya lepas dari StaticBatch,
 * supaya pergantian tidak meninggalkan salinan gabungan. Provider boleh
 * bersarang: BakedPiece mencari namanya dari provider terdekat ke atas,
 * jadi model dalam tidak menutupi mesh model luar.
 */
import React, { Suspense, createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { ModelBoundary, modelUrl, prepNormal, useBakedModel } from '../peta/BakedModel';

const BakedPropsContext = createContext(null);
const BakedChainContext = createContext([]);

export const useBakedProps = () => useContext(BakedPropsContext);

/** { geo, material } dari provider terdekat yang punya mesh `name`, atau null. */
export function useBakedPiece(name) {
  const chain = useContext(BakedChainContext);
  for (const b of chain) if (b?.geo[name]) return { geo: b.geo[name], material: b.material };
  return null;
}

function Loader({ name, tex, normal, roughness, relief, terang, freeOld, olah, onReady }) {
  const { geo, map } = useBakedModel(name, tex || name);
  // Tanpa relief: pinjam URL tekstur warna (sudah di cache) supaya hook tetap
  // satu dan pergantian normal ↔ tanpa-normal tidak memasang ulang Loader.
  const nTex = useLoader(THREE.TextureLoader, normal ? modelUrl(`${name}-n`, 'webp') : modelUrl(tex || name, 'webp'));
  const normalMap = normal ? prepNormal(nTex) : null;
  const prev = useRef(null);
  useEffect(() => {
    const old = prev.current;
    prev.current = { map, normalMap };
    if (!freeOld || !old) return undefined;
    // Lepas tekstur yang tidak dipakai lagi sesudah material baru tampil.
    const t = setTimeout(() => {
      if (old.map !== map) old.map.dispose();
      if (old.normalMap && old.normalMap !== normalMap) old.normalMap.dispose();
    }, 800);
    return () => clearTimeout(t);
  }, [map, normalMap, freeOld]);
  useEffect(() => {
    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color(terang, terang, terang),
      map,
      roughness,
      normalMap,
      normalScale: normalMap ? new THREE.Vector2(relief, -relief) : new THREE.Vector2(1, 1),
    });
    olah?.(material);
    onReady({ geo, material });
    return () => {
      onReady(null);
      material.dispose();
    };
  }, [geo, map, normalMap, roughness, relief, terang, olah, onReady]);
  return null;
}

// Hitungan model yang sudah termuat: peta tabrakan jalan kaki dibangun ulang
// saat model menggantikan blok penggantinya (lihat PetaWalk).
let bakedVersion = 0;
const bakedListeners = new Set();
export function subscribeBaked(fn) {
  bakedListeners.add(fn);
  return () => bakedListeners.delete(fn);
}
export const getBakedVersion = () => bakedVersion;

export function BakedPropsProvider({
  name,
  tex,
  roughness = 0.88,
  relief = 1,
  terang = 1,
  normal = true,
  enabled = true,
  freeOld = false,
  olah, // fungsi (material) => …, dipasang sebelum materialnya dipakai; harus tetap
  children,
}) {
  const [value, setValue] = useState(null);
  // Ganti tekstur saja (LOD) tidak mengubah bentuk: peta tabrakan tetap berlaku.
  const builtGeo = useRef(null);
  useEffect(() => {
    if (!value || value.geo === builtGeo.current) return;
    builtGeo.current = value.geo;
    bakedVersion++;
    for (const fn of bakedListeners) fn();
  }, [value]);
  const parent = useContext(BakedChainContext);
  const chain = useMemo(() => [value, ...parent], [value, parent]);
  return (
    <>
      {enabled && (
        <ModelBoundary name={name} fallback={null}>
          <Suspense fallback={null}>
            <Loader
              name={name}
              tex={tex}
              normal={normal}
              roughness={roughness}
              relief={relief}
              terang={terang}
              freeOld={freeOld}
              olah={olah}
              onReady={setValue}
            />
          </Suspense>
        </ModelBoundary>
      )}
      <BakedPropsContext.Provider value={value}>
        <BakedChainContext.Provider value={chain}>{children}</BakedChainContext.Provider>
      </BakedPropsContext.Provider>
    </>
  );
}

const PIECE_DATA = { noBatch: true };

export function BakedPiece({ name, children, ...props }) {
  const piece = useBakedPiece(name);
  if (piece) return <mesh geometry={piece.geo} material={piece.material} userData={PIECE_DATA} {...props} />;
  return <group userData={PIECE_DATA}>{children}</group>;
}
