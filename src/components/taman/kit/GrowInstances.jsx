/**
 * Satu InstancedMesh yang tumbuh mengikuti gelombang uGrow (kit/grow.js).
 * Dipakai untuk rumput (mode 'blade') serta bunga, tajuk, dan pohon jauh
 * (mode 'blob'). Kalau castShadow, bayangannya ikut tumbuh lewat
 * customDepthMaterial dengan patch yang sama.
 *
 * items: [{ x, y, z, s | sx sy sz, rx, ry, rz, color, grow, dry, phase }]
 * geometry/material jadi milik komponen ini dan di-dispose saat unmount.
 */
import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { applyGrowth } from './grow';

const _m = new THREE.Matrix4();
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _c = new THREE.Color();

export default function GrowInstances({
  geometry,
  material,
  items,
  mode = 'blob',
  uniforms,
  castShadow = false,
  receiveShadow = true,
  growOptions,
}) {
  const mesh = useMemo(() => {
    const n = items.length;
    const inst = new THREE.InstancedMesh(geometry, material, n);
    const grow = new Float32Array(n);
    const extra = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const it = items[i];
      _e.set(it.rx || 0, it.ry || 0, it.rz || 0);
      _q.setFromEuler(_e);
      const s = it.s ?? 1;
      _s.set(it.sx ?? s, it.sy ?? s, it.sz ?? s);
      _m.compose(_p.set(it.x, it.y, it.z), _q, _s);
      inst.setMatrixAt(i, _m);
      if (it.color) inst.setColorAt(i, _c.set(it.color));
      grow[i] = it.grow ?? -1000;
      extra[i] = mode === 'blade' ? (it.dry ? 1 : 0) : it.phase ?? i * 1.7;
    }
    geometry.setAttribute('aGrow', new THREE.InstancedBufferAttribute(grow, 1));
    geometry.setAttribute(
      mode === 'blade' ? 'aDry' : 'aPhase',
      new THREE.InstancedBufferAttribute(extra, 1),
    );
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    applyGrowth(material, uniforms, mode, growOptions);
    inst.castShadow = castShadow;
    inst.receiveShadow = receiveShadow;
    if (castShadow) {
      inst.customDepthMaterial = applyGrowth(new THREE.MeshDepthMaterial(), uniforms, mode, growOptions);
    }
    return inst;
  }, [geometry, material, items, mode, uniforms, castShadow, receiveShadow, growOptions]);

  useEffect(
    () => () => {
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.customDepthMaterial?.dispose();
      mesh.dispose();
    },
    [mesh],
  );

  return <primitive object={mesh} />;
}
