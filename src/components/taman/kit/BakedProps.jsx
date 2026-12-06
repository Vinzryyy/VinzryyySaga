/**
 * Properti halaman luar dari Blender (scripts/blender/*_props.py): satu
 * GLB berisi satu mesh per properti di koordinat lokal grupnya di halaman,
 * tekstur warna + AO terpanggang dan tekstur relief (serat kayu, pori batu,
 * cat mengelupas), disinari lampu halaman (bukan unlit).
 *
 * <BakedPropsProvider name="lorong-props"> memuat model di latar; selama
 * memuat atau bila gagal, nilai konteks null dan komponen memakai versi
 * kodenya sendiri. useBakedProps() → { geo, material } atau null.
 * normal={false}: model tanpa tekstur relief <name>-n.webp.
 * enabled={false}: belum dimuat (mis. Peta sebelum kota pulih).
 * tex="<name>-m": pakai tekstur warna lain (versi HP setengah resolusi).
 *
 * <BakedPiece name="Torii">{kit}</BakedPiece>: mesh Blender bila sudah ada,
 * selain itu anak-anaknya (versi kode). Keduanya lepas dari StaticBatch,
 * supaya pergantian tidak meninggalkan salinan gabungan. Provider boleh
 * bersarang: BakedPiece mencari namanya dari provider terdekat ke atas,
 * jadi model dalam tidak menutupi mesh model luar.
 */
import React, { Suspense, createContext, useContext, useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { ModelBoundary, useBakedModel, useBakedNormal } from '../peta/BakedModel';

const BakedPropsContext = createContext(null);
const BakedChainContext = createContext([]);

export const useBakedProps = () => useContext(BakedPropsContext);

/** { geo, material } dari provider terdekat yang punya mesh `name`, atau null. */
export function useBakedPiece(name) {
  const chain = useContext(BakedChainContext);
  for (const b of chain) if (b?.geo[name]) return { geo: b.geo[name], material: b.material };
  return null;
}

function NormalLoader({ name, ...props }) {
  const normalMap = useBakedNormal(name);
  return <Loader name={name} normalMap={normalMap} {...props} />;
}

function Loader({ name, tex, roughness, relief, normalMap = null, onReady }) {
  const { geo, map } = useBakedModel(name, tex || name);
  useEffect(() => {
    const material = new THREE.MeshStandardMaterial({
      map,
      roughness,
      normalMap,
      normalScale: normalMap ? new THREE.Vector2(relief, -relief) : new THREE.Vector2(1, 1),
    });
    onReady({ geo, material });
    return () => {
      onReady(null);
      material.dispose();
    };
  }, [geo, map, normalMap, roughness, relief, onReady]);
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

export function BakedPropsProvider({ name, tex, roughness = 0.88, relief = 1, normal = true, enabled = true, children }) {
  const L = normal ? NormalLoader : Loader;
  const [value, setValue] = useState(null);
  useEffect(() => {
    if (!value) return;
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
            <L name={name} tex={tex} roughness={roughness} relief={relief} onReady={setValue} />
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
