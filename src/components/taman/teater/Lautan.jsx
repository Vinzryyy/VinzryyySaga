/**
 * Penonton di balkon: beberapa sosok kit dibekukan dalam pose mengangkat
 * lightstick, lalu disalin (satu draw call per rupa). Tiap salinan berayun
 * dari kakinya; lightstick dan pendarnya ikut.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../lib/motionPref';
import { B, createFigure, disposeFigure, figureMaterial } from '../kit/figureKit';
import { posePenlight, poseReset } from '../kit/figureMotion';
import { makeRng } from '../kit/rng';
import { TITIK } from './layout';
import { balkon, gelombang, nyalaStick } from './debut';

const SKALA = 2.1;
const RUPA = [
  { body: 'dewasa', outfit: 'shirt', top: '#33415a', bottom: '#2b2b33', hair: '#1a1614', hairStyle: 'short', skin: '#c89f7c' },
  { body: 'ramping', outfit: 'shirt', hoodie: true, top: '#8f5a66', bottom: '#33323c', hair: '#1f1814', hairStyle: 'long', skin: '#d6b494' },
  { body: 'kekar', outfit: 'shirt', jacket: '#3a4048', top: '#b8b2a4', bottom: '#2e2f38', hair: '#15110f', hairStyle: 'cropped', skin: '#b98e6c' },
  { body: 'remaja', outfit: 'shirt', top: '#b9ae9c', bottom: '#3b4256', hair: '#241a15', hairStyle: 'bob', skin: '#ddbb9b' },
];
const tanpaSentuh = { raycast: () => null };
const _v = new THREE.Vector3();
const _n = new THREE.Vector3();

/** Sosok kit → geometri diam { geo, tangan } dalam meter, kaki di y = 0, menghadap +z. */
function bekukan(spec, seed, angkat) {
  const material = figureMaterial();
  const fig = createFigure({ shoes: '#cfcac0', ...spec, seed }, material);
  poseReset(fig);
  if (angkat) posePenlight(fig, 0.25, 1, { lift: 0.55 });
  fig.mesh.updateMatrixWorld(true);
  fig.mesh.skeleton.update();
  const src = fig.mesh.geometry;
  const p = src.attributes.position;
  const nor = src.attributes.normal;
  const pos = new Float32Array(p.count * 3);
  const arah = new Float32Array(p.count * 3);
  const k = fig.m.scale * SKALA;
  for (let i = 0; i < p.count; i++) {
    _v.fromBufferAttribute(p, i);
    _n.fromBufferAttribute(nor, i).multiplyScalar(0.002).add(_v);
    fig.mesh.applyBoneTransform(i, _v);
    fig.mesh.applyBoneTransform(i, _n);
    _n.sub(_v).normalize().toArray(arah, i * 3);
    _v.multiplyScalar(k).toArray(pos, i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(arah, 3));
  geo.setAttribute('color', src.attributes.color.clone());
  if (src.index) geo.setIndex(src.index.clone());
  const tangan = new THREE.Matrix4().compose(
    fig.bones[B.handR].getWorldPosition(new THREE.Vector3()).multiplyScalar(k),
    fig.bones[B.handR].getWorldQuaternion(new THREE.Quaternion()),
    new THREE.Vector3(1, 1, 1),
  );
  disposeFigure(fig);
  material.dispose();
  return { geo, tangan };
}

const BATANG = new THREE.CapsuleGeometry(0.02, 0.19, 3, 8).translate(0, -0.13, 0);
const _o = new THREE.Object3D();
const _m = new THREE.Matrix4();
const _c = new THREE.Color();
const NOL = new THREE.Matrix4().makeScale(0, 0, 0);

export default function Lautan({ waktu, jumlah, warna, puncak, peta }) {
  const S = useMemo(() => {
    const rng = makeRng(1218);
    const rupa = RUPA.map((r, i) => bekukan(r, 900 + i, true));
    const diam = RUPA.map((r, i) => bekukan(r, 900 + i, false));
    const orang = balkon(jumlah).map(([x, y, z, r], i) => ({ x, y, z, r, rupa: Math.floor(rng() * rupa.length), s: 0.94 + rng() * 0.1, f: rng() * 0.5, d: Math.hypot(x - TITIK.x, z - TITIK.z), w: new THREE.Color(warna[Math.floor(rng() * warna.length)]), urut: 0.08 + 0.92 * rng(), i }));
    const badan = rupa.map((_, k) => orang.filter((o) => o.rupa === k));
    badan.forEach((l) => l.forEach((o, j) => {
      o.j = j;
    }));
    const titik = new THREE.BufferGeometry();
    titik.setAttribute('position', new THREE.BufferAttribute(new Float32Array(orang.length * 3), 3));
    titik.setAttribute('color', new THREE.BufferAttribute(new Float32Array(orang.length * 3), 3));
    return { rupa, diam, orang, badan, titik };
  }, [jumlah, warna]);
  const bahan = useMemo(() => ({ orang: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), nyala: new THREE.MeshBasicMaterial({ toneMapped: false }) }), []);
  useEffect(() => () => {
    [...S.rupa, ...S.diam].forEach((r) => r.geo.dispose());
    S.titik.dispose();
  }, [S]);
  useEffect(() => () => Object.values(bahan).forEach((m) => m.dispose()), [bahan]);
  const badan = useRef([]);
  const batang = useRef(null);
  const pendar = useRef(null);
  const pasang = (t, w) => {
    const beat = (t * 66) / 60;
    for (const o of S.orang) {
      const g = gelombang(w.t2 ?? 99, o.d);
      const ayun = Math.sin((beat + o.f) * Math.PI);
      _o.position.set(o.x, o.y + 0.05 * g, o.z);
      _o.rotation.set(0, o.r, 0.06 * ayun * Math.min(1, w.stick * 3), 'YXZ');
      _o.scale.setScalar(o.s);
      _o.updateMatrix();
      const k = nyalaStick(w.stick, o.urut);
      // Tangannya terangkat begitu lightstick-nya menyala; rupa yang lain disembunyikan.
      const [ada, tidak] = k > 0.3 ? [0, RUPA.length] : [RUPA.length, 0];
      badan.current[o.rupa + ada]?.setMatrixAt(o.j, _o.matrix);
      badan.current[o.rupa + tidak]?.setMatrixAt(o.j, NOL);
      _m.multiplyMatrices(_o.matrix, S.rupa[o.rupa].tangan);
      _v.set(0, -0.13, 0).applyMatrix4(_m).toArray(S.titik.attributes.position.array, o.i * 3);
      if (k < 0.01) _m.scale(_n.setScalar(1e-4));
      batang.current.setMatrixAt(o.i, _m);
      _c.copy(o.w).lerp(puncak, w.puncak).multiplyScalar(k * (1.5 + 1.2 * g + 0.6 * w.puncak));
      batang.current.setColorAt(o.i, _c);
      _c.multiplyScalar(0.42).toArray(S.titik.attributes.color.array, o.i * 3);
    }
    badan.current.forEach((b) => {
      if (b) b.instanceMatrix.needsUpdate = true;
    });
    batang.current.instanceMatrix.needsUpdate = true;
    batang.current.instanceColor.needsUpdate = true;
    S.titik.attributes.position.needsUpdate = true;
    S.titik.attributes.color.needsUpdate = true;
  };
  useLayoutEffect(() => {
    pasang(0, waktu.current);
    // Sekali saat dipasang; selanjutnya tiap frame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [S]);
  useFrame(({ clock }) => pasang(isMotionOff() ? 0 : clock.elapsedTime, waktu.current));
  return (
    <>
      {[...S.badan, ...S.badan].map((l, k) => l.length > 0 && (
        <instancedMesh
          key={k}
          ref={(o) => {
            badan.current[k] = o;
          }}
          args={[(k < RUPA.length ? S.rupa[k] : S.diam[k - RUPA.length]).geo, bahan.orang, l.length]}
          frustumCulled={false}
          {...tanpaSentuh}
        />
      ))}
      <instancedMesh ref={batang} args={[BATANG, bahan.nyala, S.orang.length]} frustumCulled={false} {...tanpaSentuh} />
      <points ref={pendar} geometry={S.titik} frustumCulled={false} renderOrder={4} {...tanpaSentuh}>
        <pointsMaterial map={peta} size={0.75} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
    </>
  );
}
