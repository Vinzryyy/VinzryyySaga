import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { buatTitikLembut } from '../kit/titikLembut';

const MAKS = 16;
const _p = new THREE.Vector3();
const _bawah = new THREE.Vector3(0, -1, 0);
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _w = new THREE.Color();
const _putih = new THREE.Color('#fff');

/**
 * HP: lampu titik kota dimatikan, karena tiap piksel menghitung semuanya
 * walau di luar jangkauan (±1/3 waktu gambar). Gantinya pendar di tanah,
 * sekali gambar untuk semua lampu, mengikuti kuat dan warna lampu aslinya.
 * Lampu dengan userData.lampuAsli (panggung) tetap menyala sungguhan.
 */
export default function PendarLampu() {
  const scene = useThree((s) => s.scene);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const mesh = useMemo(() => {
    const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    const m = new THREE.MeshBasicMaterial({
      map: buatTitikLembut(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    });
    const o = new THREE.InstancedMesh(g, m, MAKS);
    o.count = 0;
    o.frustumCulled = false;
    o.renderOrder = 1;
    o.raycast = () => {};
    o.userData = { noBatch: true, noShadow: true, walkIgnore: true };
    for (let i = 0; i < MAKS; i++) o.setColorAt(i, _putih);
    return o;
  }, []);
  const st = useRef({ t: 0, lampu: new Map() });

  useEffect(() => {
    const { lampu } = st.current;
    return () => {
      for (const l of lampu.keys()) l.visible = true;
      lampu.clear();
    };
  }, []);
  useEffect(() => () => {
    mesh.geometry.dispose();
    mesh.material.map.dispose();
    mesh.material.dispose();
    mesh.dispose();
  }, [mesh]);

  // Tinggi tanah di sekitar lampu: nilai tengah beberapa titik di sampingnya.
  const tanah = (l, r, camera) => {
    raycaster.camera = camera; // dibutuhkan sprite di jalur sinar
    l.getWorldPosition(_p);
    const { x, y, z } = _p;
    const hasil = [];
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257;
      raycaster.set(_p.set(x + Math.cos(a) * r, y, z + Math.sin(a) * r), _bawah);
      raycaster.far = 4;
      const kena = raycaster.intersectObject(scene, true).find((h) => h.object.isMesh && !h.object.isSkinnedMesh && !h.object.material.transparent);
      if (kena) hasil.push(kena.point.y);
    }
    return hasil.length ? hasil.sort((a, b) => a - b)[hasil.length >> 1] : null;
  };

  useFrame(({ camera }, dt) => {
    const s = st.current;
    s.t -= dt;
    if (s.t <= 0) {
      s.t = 1;
      scene.traverse((l) => {
        if (!l.isPointLight || l.userData.lampuAsli || s.lampu.has(l)) return;
        s.lampu.set(l, null);
        l.visible = false;
      });
      for (const l of s.lampu.keys()) {
        let p = l;
        while (p.parent) p = p.parent;
        if (p !== scene) s.lampu.delete(l);
      }
      // Satu lampu per detik supaya pencarian tanahnya tidak terasa.
      for (const [l, d] of s.lampu) {
        if (d) continue;
        const r = l.distance * 0.6;
        const baru = { r, y: null };
        s.lampu.set(l, baru); // dicoba sekali saja
        baru.y = tanah(l, Math.min(0.8, r * 0.6), camera);
        break;
      }
    }
    let n = 0;
    for (const [l, d] of s.lampu) {
      if (!d || d.y === null || n === MAKS || l.intensity < 0.02) continue;
      l.getWorldPosition(_p);
      const h = Math.max(0.35, _p.y - d.y);
      _p.y = d.y + 0.015;
      mesh.setMatrixAt(n, _m.compose(_p, _q, _s.setScalar(d.r)));
      mesh.setColorAt(n, _w.copy(l.color).multiplyScalar(Math.min(0.5, (l.intensity * 0.3) / (h * h + 0.4))));
      n += 1;
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
  });
  return <primitive object={mesh} />;
}
