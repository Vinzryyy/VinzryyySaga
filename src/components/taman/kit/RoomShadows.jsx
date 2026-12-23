/**
 * Bayangan otomatis untuk ruangan lama yang dibangun tanpa castShadow /
 * receiveShadow. Pasang <RoomShadows /> di dalam <Canvas shadows="percentage">:
 *
 * - Mesh yang diterangi (bukan MeshBasic/Shader/transparan tipis) diberi
 *   receiveShadow; yang punya volume juga castShadow. Plane/Circle/Ring
 *   cuma menerima. InstancedMesh besar (rumput) cuma menerima.
 * - DirectionalLight paling terang di scene dijadikan matahari bayangan,
 *   dan kamera bayangannya dipaskan ke kotak semua benda pemberi bayangan.
 * - Scene diperiksa ulang tiap ~1 detik, jadi benda yang muncul belakangan
 *   (lazy, restored) ikut kebagian.
 *
 * maxCasterSize: benda lebih besar dari ini (diagonal kotak, meter) cuma
 * menerima. Untuk ruangan tertutup, supaya dinding & langit-langit tidak
 * menutup cahaya matahari dari seluruh ruangan.
 * minCasterSize: benda lebih kecil dari ini cuma menerima (kerikil, daun,
 * pernak-pernik), supaya pass bayangan tidak menggambar ribuan benda kecil.
 * updateEvery: peta bayangan digambar ulang tiap N frame (scene yang
 * sangat ramai seperti Peta); 1 = tiap frame.
 * ikut={{ r, maju }}: bayangan cuma dihitung di lingkaran r di sekitar
 * kamera (digeser `maju` ke arah pandang), jadi lebih tajam dan jauh lebih
 * sedikit yang digambar. null = seluruh scene.
 * fit={false}: kamera bayangan yang sudah diatur ruangan dibiarkan; cuma
 * flag cast/receive yang dipasang.
 *
 * Opt-out per objek: userData.noShadow = true (tidak memberi/menerima),
 * userData.noCast = true (cuma menerima). Light: userData.noShadow = true.
 */
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';

const RECEIVE_ONLY = new Set(['PlaneGeometry', 'CircleGeometry', 'RingGeometry', 'ShapeGeometry']);
const _box = new THREE.Box3();
const _obj = new THREE.Box3();
const _p = new THREE.Vector3();
const _t = new THREE.Vector3();
const _k = new THREE.Vector3();

function litMaterial(m) {
  if (!m || m.isMeshBasicMaterial || m.isShaderMaterial || m.isPointsMaterial || m.isSpriteMaterial || m.isLineBasicMaterial) {
    return false;
  }
  return true;
}

function classify(o, maxInstances) {
  if (!o.isMesh || o.userData.noShadow) return 0;
  const mats = Array.isArray(o.material) ? o.material : [o.material];
  if (!mats.some(litMaterial)) return 0;
  const thin = mats.every((m) => (m.transparent && m.opacity < 0.85) || m.depthWrite === false);
  if (thin || o.userData.noCast) return 1;
  if (RECEIVE_ONLY.has(o.geometry?.type)) return 1;
  if (o.isInstancedMesh && o.count > maxInstances) return 1;
  return 2;
}

/** Geser kotak bayangan ke sekitar kamera, dibulatkan per texel supaya tepinya tidak bergetar. */
function geserKe(sun, camera, { r, maju }, mapSize) {
  const cam = sun.shadow.camera;
  cam.position.setFromMatrixPosition(sun.matrixWorld);
  cam.lookAt(_t.setFromMatrixPosition(sun.target.matrixWorld));
  cam.updateMatrixWorld();
  camera.getWorldDirection(_k).setY(0);
  if (_k.lengthSq() > 1e-6) _k.normalize().multiplyScalar(maju);
  _k.add(camera.position).applyMatrix4(cam.matrixWorldInverse);
  const texel = (r * 2) / mapSize;
  const x = Math.round(_k.x / texel) * texel;
  const y = Math.round(_k.y / texel) * texel;
  cam.left = x - r;
  cam.right = x + r;
  cam.bottom = y - r;
  cam.top = y + r;
  cam.updateProjectionMatrix();
  sun.shadow.normalBias = THREE.MathUtils.clamp(texel * 1.5, 0.006, 0.08);
}

export default function RoomShadows({
  mapSize = 2048,
  intensity = 0.72,
  maxInstances = 1500,
  margin = 1.5,
  maxExtent = 140,
  maxCasterSize = Infinity,
  minCasterSize = 0,
  updateEvery = 1,
  fit = true,
  ikut = null,
}) {
  const scene = useThree((s) => s.scene);
  const gl = useThree((s) => s.gl);
  const state = useRef({ t: 0, signature: '', frame: 0 });

  useEffect(() => {
    gl.shadowMap.enabled = true;
    gl.shadowMap.autoUpdate = updateEvery <= 1;
    state.current.signature = '';
    return () => {
      gl.shadowMap.autoUpdate = true;
    };
  }, [gl, updateEvery]);
  useEffect(() => {
    state.current.signature = '';
    state.current.t = 0;
  }, [ikut]);

  useFrame(({ camera }, delta) => {
    const st = state.current;
    if (ikut && st.sun) geserKe(st.sun, camera, ikut, mapSize);
    if (updateEvery > 1) {
      st.frame = (st.frame + 1) % updateEvery;
      if (st.frame === 0) gl.shadowMap.needsUpdate = true;
    }
    st.t -= delta;
    if (st.t > 0) return;
    st.t = 1;

    let sun = null;
    let casters = 0;
    let meshes = 0;
    _box.makeEmpty();
    scene.updateMatrixWorld();
    scene.traverse((o) => {
      if (o.isDirectionalLight && !o.userData.noShadow && (!sun || o.intensity > sun.intensity)) sun = o;
      const kind = classify(o, maxInstances);
      if (!kind) return;
      meshes++;
      o.receiveShadow = true;
      if (kind === 2) {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        if (o.isInstancedMesh) {
          o.computeBoundingBox?.();
          if (o.boundingBox) _obj.copy(o.boundingBox).applyMatrix4(o.matrixWorld);
          else _obj.setFromObject(o);
        } else {
          _obj.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
        }
        const size = _obj.getSize(_p).length();
        if (size > maxCasterSize || size < minCasterSize) return;
        o.castShadow = true;
        casters++;
        if (Number.isFinite(size) && size < maxExtent) _box.union(_obj);
      }
    });
    if (!sun || _box.isEmpty()) return;

    const signature = `${sun.uuid}:${sun.position.toArray().map((v) => v.toFixed(1))}:${casters}:${meshes}:${_box.min.toArray().map((v) => v.toFixed(1))}:${_box.max.toArray().map((v) => v.toFixed(1))}`;
    if (signature === st.signature) return;
    st.signature = signature;

    sun.castShadow = true;
    st.sun = null;
    const shadow = sun.shadow;
    if (!fit) return;
    if (shadow.mapSize.x !== mapSize) {
      shadow.mapSize.set(mapSize, mapSize);
      shadow.map?.dispose();
      shadow.map = null;
    }
    shadow.intensity = intensity;

    // Paskan kamera ortografis bayangan ke kotak pemberi bayangan,
    // dilihat dari arah matahari.
    const cam = shadow.camera;
    cam.position.setFromMatrixPosition(sun.matrixWorld);
    _t.setFromMatrixPosition(sun.target.matrixWorld);
    cam.lookAt(_t);
    cam.updateMatrixWorld();
    let minX = Infinity;
    let minY = Infinity;
    let minZ = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let maxZ = -Infinity;
    for (let i = 0; i < 8; i++) {
      _p.set(i & 1 ? _box.max.x : _box.min.x, i & 2 ? _box.max.y : _box.min.y, i & 4 ? _box.max.z : _box.min.z);
      _p.applyMatrix4(cam.matrixWorldInverse);
      minX = Math.min(minX, _p.x);
      maxX = Math.max(maxX, _p.x);
      minY = Math.min(minY, _p.y);
      maxY = Math.max(maxY, _p.y);
      minZ = Math.min(minZ, _p.z);
      maxZ = Math.max(maxZ, _p.z);
    }
    cam.left = minX - margin;
    cam.right = maxX + margin;
    cam.bottom = minY - margin;
    cam.top = maxY + margin;
    cam.near = Math.max(0.05, -maxZ - margin * 4);
    cam.far = -minZ + margin * 4;
    cam.updateProjectionMatrix();
    const extent = Math.max(maxX - minX, maxY - minY);
    shadow.bias = -0.0005;
    shadow.normalBias = THREE.MathUtils.clamp((extent / mapSize) * 1.5, 0.006, 0.08);
    shadow.needsUpdate = true;
    st.sun = sun;
    if (ikut) geserKe(sun, camera, ikut, mapSize);
  });

  return null;
}
