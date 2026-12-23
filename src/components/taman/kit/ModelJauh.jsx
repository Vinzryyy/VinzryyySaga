import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { pecahPetak, sederhanakan, susun } from './petakModel';

const MIN_SEGITIGA = 2500;
const _mata = new THREE.Vector3();
const _balik = new THREE.Matrix4();

const cocok = (o) => {
  const g = o.geometry;
  if (!o.isMesh || o.isInstancedMesh || o.isBatchedMesh || o.layers.mask !== 1) return false;
  if (!g?.index || Array.isArray(o.material) || o.material.transparent || o.material.wireframe) return false;
  const p = g.attributes.position;
  return !!p && !p.isInterleavedBufferAttribute && g.index.count >= MIN_SEGITIGA * 3
    && g.drawRange.start === 0 && g.drawRange.count === Infinity && !g.morphAttributes.position;
};

/** Lihat petakModel.js. Dikerjakan sedikit-sedikit supaya tidak tersendat. */
export default function ModelJauh() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const st = useRef(null);

  useEffect(() => {
    // Kunci: objek. Versi indeks dicek supaya model yang berganti isi ikut diolah lagi.
    const s = { olah: new Map(), antre: [], t: 1.5, S: null };
    st.current = s;
    let batal = false;
    import('meshoptimizer/simplifier').then(async ({ MeshoptSimplifier: S }) => {
      if (!S.supported) return;
      await S.ready;
      if (!batal) s.S = S;
    }).catch(() => {});
    const asli = gl.renderBufferDirect;
    const ganti = function (camera, sc, geometry, material, object, group) {
      const r = s.olah.get(object);
      if (!r?.siap || r.geometry !== geometry || r.index !== geometry.index) {
        asli.call(this, camera, sc, geometry, material, object, group);
        return;
      }
      geometry.index = r.atribut;
      try {
        asli.call(this, camera, sc, geometry, material, object, group);
      } finally {
        geometry.index = r.index;
      }
    };
    gl.renderBufferDirect = ganti;
    return () => {
      batal = true;
      st.current = null;
      if (gl.renderBufferDirect === ganti) gl.renderBufferDirect = asli;
      else s.olah.clear();
    };
  }, [gl, scene]);

  useFrame(({ camera }, dt) => {
    const s = st.current;
    if (!s?.S) return;
    s.t -= dt;
    if (s.t <= 0) {
      s.t = 2;
      const ada = new Set();
      scene.traverseVisible((o) => {
        if (!cocok(o)) return;
        ada.add(o);
        const r = s.olah.get(o);
        if (r && r.geometry === o.geometry && r.index === o.geometry.index) return;
        const baru = { geometry: o.geometry, index: o.geometry.index, siap: false };
        s.olah.set(o, baru);
        s.antre.push(baru);
      });
      // Yang sedang tersembunyi disimpan; yang sudah dilepas dari kota dibuang.
      for (const o of s.olah.keys()) {
        if (ada.has(o)) continue;
        let p = o;
        while (p.parent) p = p.parent;
        if (p !== scene) s.olah.delete(o);
      }
    }
    const r = s.antre[0];
    if (r) {
      const g = r.geometry;
      if (!r.petak) {
        // Tokoh bertulang: satu petak utuh, vertexnya bergerak bersama tulang.
        r.petak = pecahPetak(r.index.array, g.attributes.position, g.attributes.skinIndex ? 1e6 : undefined);
        r.n = 0;
      } else {
        const t0 = performance.now();
        while (r.n < r.petak.length && performance.now() - t0 < 3) sederhanakan(s.S, r.petak[r.n++], g);
        if (r.n === r.petak.length) {
          s.antre.shift();
          const Isi = g.attributes.position.count > 65535 ? Uint32Array : Uint16Array;
          r.atribut = new THREE.BufferAttribute(new Isi(r.index.count), 1);
          r.atribut.setUsage(THREE.DynamicDrawUsage);
          r.hemat = r.petak.some((q) => q.indeks[2] !== q.indeks[0]);
        }
      }
    }
    for (const [o, d] of s.olah) {
      if (!d.hemat || d.geometry !== o.geometry) continue;
      _mata.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(_balik.copy(o.matrixWorld).invert());
      if (d.siap && _mata.distanceToSquared(d.dari) < 1) continue;
      (d.dari ??= new THREE.Vector3()).copy(_mata);
      susun(d.petak, _mata, d.atribut);
      d.siap = true;
    }
  });
  return null;
}
