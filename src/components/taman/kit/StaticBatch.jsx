/**
 * StaticBatch: penggabung otomatis untuk scene Town yang dibangun dari
 * ribuan <mesh> deklaratif. Peta sebelumnya ±3.600 mesh = ±4.000 draw
 * call per frame; itu batas utama fps, apalagi nanti kalau kamera turun
 * ke tanah (mode jalan kaki).
 *
 * Sekali setelah isi scene tenang, subtree diamati beberapa detik
 * (matriks lokal tiap objek, keadaan material dan visibilitas tiap mesh),
 * lalu dua alat dipakai:
 *
 * 1. Gabung (merge). Mesh opaque yang diam relatif terhadap penggerak
 *    terdekatnya digabung per penggerak (jangkar), jadi tetap ikut
 *    bergerak; mesh yang diam total digabung per sel ruang `cell` meter
 *    supaya frustum culling tetap bekerja saat kamera dekat tanah. Warna,
 *    roughness, metalness, emissive dan parameter look (TOWN_*) dibakar
 *    per vertex.
 * 2. Pool instance. Mesh berulang yang tidak bisa digabung (partikel,
 *    lampion berayun satu per satu, objek yang sendirian di jangkarnya,
 *    transparan) dengan geometri identik jadi satu InstancedMesh. Tiap
 *    frame matriks dunia, warna, opacity, emissive dan visibilitas mesh
 *    asli disalin ke instance-nya, jadi animasi aplikasi tetap jalan
 *    apa adanya. Instance transparan diurutkan jauh → dekat tiap frame,
 *    seperti urutan bawaan three; yang ber-depthWrite hanya dikelompokkan
 *    per sel kecil supaya posisinya di urutan gambar tetap dekat aslinya.
 *
 * Mesh asli disembunyikan lewat layer kamera, bukan `visible`, jadi
 * `visible` tetap sepenuhnya milik aplikasi dan perubahannya ke dua arah
 * terbaca. Raycaster ikut melihat layer itu, jadi klik/hover tidak berubah.
 *
 * Penjaga (bergiliran tiap frame): kalau mesh asli berubah dengan cara
 * yang tidak bisa diikuti (material/geometri diganti, struktur material
 * berubah, mesh gabungan mulai bergerak, dilepas React), mesh itu
 * dikembalikan ke bentuk aslinya. Hasilnya selalu sama dengan tanpa
 * batch, paling telat beberapa frame.
 *
 * Bonus, tanpa mengubah gambar:
 * - mesh transparan ber-opacity 0 (kotak klik, partikel padam) tidak
 *   digambar selama opacity-nya 0;
 * - bidang datar transparan dua sisi digambar sekali, bukan dua pass
 *   (untuk geometri datar hasilnya identik).
 *
 * Opt-out: userData.noBatch pada mesh atau leluhurnya.
 * Dev: ?batch=0 mematikan semuanya untuk perbandingan.
 */
import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';

// Harus sama dengan default di look/townShaders.js.
const TOWN_KEYS = ['TOWN_AMP', 'TOWN_DIRT', 'TOWN_SCALE', 'TOWN_GRIME'];
const TOWN_DEFAULTS = [0.085, 0.2, 1, 0];
const KNOWN_DEFINES = new Set(['STANDARD', ...TOWN_KEYS, 'TOWN_LOOK_OFF']);
const TEX_KEYS = [
  'map', 'alphaMap', 'normalMap', 'bumpMap', 'roughnessMap', 'metalnessMap', 'emissiveMap',
  'aoMap', 'lightMap', 'displacementMap', 'specularMap', 'envMap', 'gradientMap', 'matcap',
];
const FLAT_TYPES = new Set(['PlaneGeometry', 'CircleGeometry', 'RingGeometry', 'ShapeGeometry']);
const BASE_OBC = THREE.Material.prototype.onBeforeCompile;
const BASE_OBR = THREE.Object3D.prototype.onBeforeRender;
const ZERO_OPACITY = 0.002;
const MAT_N = 11;
const BATCH_NAME = 'town-batch';
const POOL_NAME = 'town-pool';
const OWN_NAMES = new Set([BATCH_NAME, POOL_NAME]);
// Layer tempat mesh asli disembunyikan: kamera (layer 0) tidak melihatnya,
// raycaster diberi akses supaya klik/hover tetap kena.
const HIDE_LAYER = 31;
const HIDDEN_MASK = (1 << HIDE_LAYER) | 0;
const POOL_MIN = 3;
// Jangkar bergerak dengan sedikit mesh lebih hemat dijadikan instance
// bersama jangkar kembarannya daripada digabung satu per satu.
const SMALL_ANCHOR = 3;
const COMPACT_CELL = 4;
// Penukaran dibagi per frame supaya unggahan geometri ke GPU tidak
// menumpuk di satu frame.
const ACTIVATE_VERTS = 40000;
// Mesh transparan sebesar ini (radius dunia) tidak di-pool: ia jadi
// patokan urutan gambar untuk pool transparan (lihat markOut).
const BIG_R = 0.5;
// Belajar dari mesh yang dilepas: bangun ulang setelah sebanyak ini
// berubah dan suasana tenang sejenak. Dibatasi supaya tidak berulang.
const REBUILD_AFTER = 24;
const REBUILD_QUIET = 2.5;
const MAX_REBUILDS = 8;

const devOff =
  import.meta.env.DEV &&
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('batch') === '0';

const noRaycast = () => {};
const _inv = new THREE.Matrix4();
const _rel = new THREE.Matrix4();
const _m4 = new THREE.Matrix4();
const _nm = new THREE.Matrix3();
const _c = new THREE.Vector3();
const _pa = new THREE.Vector3();
const _pb = new THREE.Vector3();
const _pc = new THREE.Vector3();
const _pn = new THREE.Vector3();
const _matTmp = new Float32Array(MAT_N);
const _vp = new THREE.Matrix4();
const _bm = new THREE.Matrix4();
const _ri = new Float32Array(4);
const _rj = new Float32Array(4);

// ------------------------------------------------------------ shader patch

const VERT_DECL = /* glsl */ `
#ifdef BATCH_PBR
	attribute vec2 batchPbr;
	varying vec2 vBatchPbr;
#endif
#ifdef BATCH_EMISSIVE
	attribute vec3 batchEmissive;
	varying vec3 vBatchEmissive;
#endif
#ifdef BATCH_TOWN
	attribute vec4 batchTown;
	varying vec4 vBatchTown;
#endif
#ifdef BATCH_OPACITY
	attribute float batchOpacity;
	varying float vBatchOpacity;
#endif
`;
const VERT_MAIN = /* glsl */ `
#ifdef BATCH_PBR
	vBatchPbr = batchPbr;
#endif
#ifdef BATCH_EMISSIVE
	vBatchEmissive = batchEmissive;
#endif
#ifdef BATCH_TOWN
	vBatchTown = batchTown;
#endif
#ifdef BATCH_OPACITY
	vBatchOpacity = batchOpacity;
#endif
`;
const FRAG_DECL = /* glsl */ `
#ifdef BATCH_PBR
	varying vec2 vBatchPbr;
#endif
#ifdef BATCH_EMISSIVE
	varying vec3 vBatchEmissive;
#endif
#ifdef BATCH_TOWN
	varying vec4 vBatchTown;
#endif
#ifdef BATCH_OPACITY
	varying float vBatchOpacity;
#endif
`;

// Disisipkan tepat setelah include-nya: roughness per vertex dipasang
// sebelum modulasi roughness lapisan look (yang juga menempel di sana).
// Atribut per vertex (mesh gabungan) dan per instance (pool) dibaca
// dengan cara yang sama di shader.
function patchBatchShader(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${VERT_DECL}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT_MAIN}`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${FRAG_DECL}`)
    .replace(
      '#include <color_fragment>',
      '#include <color_fragment>\n#ifdef BATCH_OPACITY\n\tdiffuseColor.a *= vBatchOpacity;\n#endif',
    )
    .replace(
      '#include <roughnessmap_fragment>',
      '#include <roughnessmap_fragment>\n#ifdef BATCH_PBR\n\troughnessFactor = vBatchPbr.x;\n#endif',
    )
    .replace(
      '#include <metalnessmap_fragment>',
      '#include <metalnessmap_fragment>\n#ifdef BATCH_PBR\n\tmetalnessFactor = vBatchPbr.y;\n#endif',
    )
    .replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n#ifdef BATCH_EMISSIVE\n\ttotalEmissiveRadiance = vBatchEmissive;\n#endif',
    );
}
const batchCacheKey = () => 'town-batch-2';

// ------------------------------------------------------------ helpers

function isStandard(m) {
  return m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial;
}

// Syarat umum mesh yang boleh diambil alih (digabung atau di-instance).
function baseOk(o) {
  if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh) return false;
  if (o.children.length || o.userData.noBatch || o.isTroikaText) return false;
  if (o.layers.mask !== 1) return false;
  if (o.onBeforeRender !== BASE_OBR || o.customDepthMaterial || o.customDistanceMaterial) return false;
  const m = o.material;
  if (!m || Array.isArray(m) || !m.visible) return false;
  if (!(isStandard(m) || m.isMeshBasicMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial)) return false;
  if (m.isDerivedMaterial || m.onBeforeCompile !== BASE_OBC) return false;
  if (m.alphaTest > 0 || m.alphaHash || m.alphaToCoverage || m.wireframe) return false;
  if (m.clippingPlanes?.length) return false;
  const g = o.geometry;
  if (!g?.attributes.position) return false;
  if (g.morphAttributes && Object.keys(g.morphAttributes).length) return false;
  // groups (Box/Cylinder punya 3–6) diabaikan three kalau materialnya satu:
  // seluruh index tetap digambar, jadi aman.
  if (g.drawRange.start !== 0 || g.drawRange.count !== Infinity) return false;
  return true;
}

function batchOk(o) {
  if (!baseOk(o) || o.renderOrder !== 0) return false;
  const m = o.material;
  if (m.transparent) return false;
  for (const k of TEX_KEYS) if (k !== 'envMap' && m[k]) return false;
  return !!o.geometry.attributes.normal;
}

// Objek dengan handler pointer R3F (hover/klik) lazim bergerak atau
// berubah saat disentuh, walau diam selama pengamatan.
const interactive = (o) => (o.__r3f?.eventCount ?? 0) > 0;

// renderOrder grup terdekat: three mengurutkan transparan per grup dulu.
function groupOrderOf(o, root) {
  for (let p = o.parent; p; p = p.parent) {
    if (p.isGroup) return p.renderOrder;
    if (p === root) return 0;
  }
  return 0;
}

function poolOk(o, root) {
  if (!baseOk(o)) return false;
  const m = o.material;
  if (m.transparent) {
    // Dua pass (belakang lalu depan) tidak bisa ditiru per instance untuk
    // geometri melengkung; untuk bidang datar hasilnya identik.
    if (m.side === THREE.DoubleSide && !isPlanar(o.geometry)) return false;
    if (groupOrderOf(o, root) !== 0) return false;
  }
  // Instance bercermin (determinan negatif) akan salah sisi.
  return o.matrixWorld.determinant() > 0;
}

const planarCache = new WeakMap();
function isPlanar(g) {
  if (FLAT_TYPES.has(g.type)) return true;
  const hit = planarCache.get(g);
  if (hit !== undefined) return hit;
  const P = g.attributes.position;
  let flat = false;
  if (P && P.count >= 3) {
    _pa.fromBufferAttribute(P, 0);
    let found = false;
    for (let i = 1; i < P.count && !found; i++) {
      _pb.fromBufferAttribute(P, i).sub(_pa);
      if (_pb.lengthSq() < 1e-12) continue;
      for (let j = i + 1; j < P.count; j++) {
        _pc.fromBufferAttribute(P, j).sub(_pa);
        _pn.crossVectors(_pb, _pc);
        if (_pn.lengthSq() > 1e-12) {
          found = true;
          break;
        }
      }
    }
    if (found) {
      _pn.normalize();
      if (!g.boundingSphere) g.computeBoundingSphere();
      const eps = Math.max(1e-6, g.boundingSphere.radius * 1e-4);
      flat = true;
      for (let i = 0; i < P.count; i++) {
        _pb.fromBufferAttribute(P, i).sub(_pa);
        if (Math.abs(_pb.dot(_pn)) > eps) {
          flat = false;
          break;
        }
      }
    }
  }
  planarCache.set(g, flat);
  return flat;
}

function writeMat(m, out, k) {
  out[k] = m.color ? m.color.r : -1;
  out[k + 1] = m.color ? m.color.g : -1;
  out[k + 2] = m.color ? m.color.b : -1;
  out[k + 3] = m.emissive ? m.emissive.r : -1;
  out[k + 4] = m.emissive ? m.emissive.g : -1;
  out[k + 5] = m.emissive ? m.emissive.b : -1;
  out[k + 6] = m.emissiveIntensity ?? -1;
  out[k + 7] = m.opacity;
  out[k + 8] = (m.transparent ? 1 : 0) + (m.visible ? 2 : 0);
  out[k + 9] = m.roughness ?? -1;
  out[k + 10] = m.metalness ?? -1;
}

function sameMat(m, ref, k) {
  writeMat(m, _matTmp, 0);
  for (let i = 0; i < MAT_N; i++) if (Math.abs(_matTmp[i] - ref[k + i]) > 1e-6) return false;
  return true;
}

function sameMatrix(a, b, eps) {
  for (let i = 0; i < 16; i++) if (Math.abs(a[i] - b[i]) > eps) return false;
  return true;
}

// Rantai visible dari o (inklusif atau tidak) sampai root; false kalau lepas.
function chainOk(o, root, includeSelf) {
  for (let p = includeSelf ? o : o.parent; p; p = p.parent) {
    if (!p.visible) return false;
    if (p === root) return true;
  }
  return false;
}

function attached(o, root) {
  for (let p = o; p; p = p.parent) if (p === root) return true;
  return false;
}

function townParams(m) {
  const d = m.defines || {};
  return TOWN_KEYS.map((k, i) => (d[k] !== undefined ? Number(d[k]) : TOWN_DEFAULTS[i]));
}

function extraDefines(m) {
  const d = m.defines || {};
  return Object.keys(d)
    .filter((k) => !KNOWN_DEFINES.has(k))
    .sort()
    .map((k) => `${k}=${d[k]}`)
    .join(',');
}

function sigStandard(m) {
  const d = m.defines || {};
  return [
    'S', m.side, m.flatShading, m.toneMapped, m.fog, m.depthWrite, m.depthTest, m.colorWrite,
    m.blending, m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits, m.dithering,
    m.envMap ? m.envMap.uuid : '', m.envMapIntensity, 'TOWN_LOOK_OFF' in d, m.shadowSide, extraDefines(m),
  ].join('|');
}

function sigOther(m) {
  return [
    m.type, m.side, m.flatShading, m.toneMapped, m.fog, m.depthWrite, m.depthTest, m.colorWrite,
    m.blending, m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits, m.dithering,
    m.emissive ? m.emissive.getHexString() : '', m.emissiveIntensity ?? '',
    m.specular ? m.specular.getHexString() : '', m.shininess ?? '', m.reflectivity ?? '',
    m.combine ?? '', m.envMap ? m.envMap.uuid : '', m.shadowSide, JSON.stringify(m.defines || {}),
  ].join('|');
}

// Kunci pool: semua yang membentuk program/keadaan GL, tanpa nilai yang
// dibawa per instance (warna, opacity, emissive, roughness, metalness,
// parameter look).
function sigPool(m) {
  const d = m.defines || {};
  return [
    m.type, m.side, m.shadowSide, m.flatShading, m.toneMapped, m.fog, m.transparent, m.depthWrite,
    m.depthTest, m.depthFunc, m.colorWrite, m.blending, m.blendSrc, m.blendDst, m.blendEquation,
    m.premultipliedAlpha, m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits, m.dithering,
    m.vertexColors, m.envMapIntensity ?? '', m.reflectivity ?? '', m.refractionRatio ?? '',
    m.combine ?? '', m.specular ? m.specular.getHexString() : '', m.shininess ?? '',
    m.normalScale ? `${m.normalScale.x},${m.normalScale.y}` : '', m.bumpScale ?? '',
    m.aoMapIntensity ?? '', m.lightMapIntensity ?? '', m.displacementScale ?? '',
    'TOWN_LOOK_OFF' in d, extraDefines(m), TEX_KEYS.map((k) => (m[k] ? m[k].uuid : '')).join(','),
  ].join('|');
}

// Pemeriksaan murah tiap giliran atas sifat yang menentukan program/GL.
// Bukan material.version: three sendiri menaikkannya dua kali per frame
// untuk transparan dua sisi (trik dua pass).
function fastSig(m) {
  return [
    m.side, m.transparent, m.depthWrite, m.depthTest, m.blending, m.vertexColors, m.map, m.alphaMap,
    m.envMap, m.flatShading, m.fog, m.toneMapped, m.visible, m.alphaTest, m.wireframe, m.polygonOffset,
  ];
}

function sameFast(a, b) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

function geoKey(g) {
  const names = Object.keys(g.attributes).sort().join(',');
  const prm = g.parameters ? JSON.stringify(g.parameters) : g.uuid;
  return `${g.type}|${g.attributes.position.count}|${g.index ? g.index.count : -1}|${names}|${prm}`;
}

function sameArrays(a, b) {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

// Geometri kembar persis (Town*Geometry bisa saja diberi acak per objek).
function sameGeometry(g, h) {
  if (g === h) return true;
  if ((g.index === null) !== (h.index === null)) return false;
  if (g.index && !sameArrays(g.index.array, h.index.array)) return false;
  for (const name in g.attributes) {
    const a = g.attributes[name];
    const b = h.attributes[name];
    if (!b || a.itemSize !== b.itemSize || a.normalized !== b.normalized) return false;
    if (a.isInterleavedBufferAttribute || b.isInterleavedBufferAttribute) return false;
    if (!sameArrays(a.array, b.array)) return false;
  }
  return true;
}

function readAttr(attr) {
  // Jalur cepat untuk BufferAttribute biasa; sisanya lewat getX/getY/getZ.
  const fast = !attr.isInterleavedBufferAttribute && !attr.normalized && attr.itemSize === 3;
  return fast ? attr.array : null;
}

// Tanda bayangan untuk RoomShadows: ia tidak pernah mematikan castShadow,
// tapi menilai ulang ukuran objek tiap detik. Mesh gabungan/pool jauh
// lebih besar dari sumbernya, jadi tanpa tanda ini benda kecil yang dulu
// tidak berbayang tiba-tiba memberi bayangan.
function copyShadowFlags(mesh, cast, recv) {
  mesh.castShadow = cast;
  mesh.receiveShadow = recv;
  if (!cast && recv) mesh.userData.noCast = true;
  if (!cast && !recv) mesh.userData.noShadow = true;
}

function set1(arr, i, v) {
  const f = Math.fround(v);
  if (arr[i] === f) return false;
  arr[i] = f;
  return true;
}

// ------------------------------------------------------------ merge

// Merakit saja; dipasang ke scene dan sumbernya disembunyikan saat aktivasi.
function buildGroup(anchor, sources) {
  const std = isStandard(sources[0].material);
  let vCount = 0;
  let iCount = 0;
  for (const o of sources) {
    const g = o.geometry;
    vCount += g.attributes.position.count;
    iCount += g.index ? g.index.count : g.attributes.position.count;
  }

  // Apakah nilai PBR/emissive/look berbeda antar sumber?
  const m0 = sources[0].material;
  const t0 = std ? townParams(m0) : null;
  let varyPbr = false;
  let varyTown = false;
  let varyEmis = false;
  if (std) {
    const e0 = [m0.emissive.r * m0.emissiveIntensity, m0.emissive.g * m0.emissiveIntensity, m0.emissive.b * m0.emissiveIntensity];
    for (const o of sources) {
      const m = o.material;
      if (m.roughness !== m0.roughness || m.metalness !== m0.metalness) varyPbr = true;
      const t = townParams(m);
      if (t.some((v, i) => v !== t0[i])) varyTown = true;
      const ei = m.emissiveIntensity;
      if (
        Math.abs(m.emissive.r * ei - e0[0]) > 1e-6 ||
        Math.abs(m.emissive.g * ei - e0[1]) > 1e-6 ||
        Math.abs(m.emissive.b * ei - e0[2]) > 1e-6
      ) {
        varyEmis = true;
      }
    }
  }
  const lookOn = std && !('TOWN_LOOK_OFF' in (m0.defines || {}));

  const pos = new Float32Array(vCount * 3);
  const nor = new Float32Array(vCount * 3);
  const col = new Float32Array(vCount * 3);
  const pbr = varyPbr ? new Float32Array(vCount * 2) : null;
  const town = varyTown && lookOn ? new Float32Array(vCount * 4) : null;
  const emis = varyEmis ? new Float32Array(vCount * 3) : null;
  const idx = vCount > 65535 ? new Uint32Array(iCount) : new Uint16Array(iCount);

  _inv.copy(anchor.matrixWorld).invert();
  const entries = [];
  let vo = 0;
  let io = 0;
  for (const o of sources) {
    const g = o.geometry;
    const m = o.material;
    const P = g.attributes.position;
    const N = g.attributes.normal;
    const C = m.vertexColors ? g.attributes.color : null;
    _rel.multiplyMatrices(_inv, o.matrixWorld);
    _nm.getNormalMatrix(_rel);
    const e = _rel.elements;
    const n = _nm.elements;
    const flip = _rel.determinant() < 0;
    const pa = readAttr(P);
    const na = readAttr(N);
    const cr = m.color.r;
    const cg = m.color.g;
    const cb = m.color.b;
    const tp = town ? townParams(m) : null;
    const ei = emis ? m.emissiveIntensity : 0;
    for (let i = 0; i < P.count; i++) {
      const x = pa ? pa[i * 3] : P.getX(i);
      const y = pa ? pa[i * 3 + 1] : P.getY(i);
      const z = pa ? pa[i * 3 + 2] : P.getZ(i);
      const k = (vo + i) * 3;
      pos[k] = e[0] * x + e[4] * y + e[8] * z + e[12];
      pos[k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      pos[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      const nx = na ? na[i * 3] : N.getX(i);
      const ny = na ? na[i * 3 + 1] : N.getY(i);
      const nz = na ? na[i * 3 + 2] : N.getZ(i);
      const tx = n[0] * nx + n[3] * ny + n[6] * nz;
      const ty = n[1] * nx + n[4] * ny + n[7] * nz;
      const tz = n[2] * nx + n[5] * ny + n[8] * nz;
      const l = Math.hypot(tx, ty, tz) || 1;
      nor[k] = tx / l;
      nor[k + 1] = ty / l;
      nor[k + 2] = tz / l;
      if (C) {
        col[k] = cr * C.getX(i);
        col[k + 1] = cg * C.getY(i);
        col[k + 2] = cb * C.getZ(i);
      } else {
        col[k] = cr;
        col[k + 1] = cg;
        col[k + 2] = cb;
      }
      if (pbr) {
        pbr[(vo + i) * 2] = m.roughness;
        pbr[(vo + i) * 2 + 1] = m.metalness;
      }
      if (town) {
        const q = (vo + i) * 4;
        town[q] = tp[0];
        town[q + 1] = tp[1];
        town[q + 2] = tp[2];
        town[q + 3] = tp[3];
      }
      if (emis) {
        emis[k] = m.emissive.r * ei;
        emis[k + 1] = m.emissive.g * ei;
        emis[k + 2] = m.emissive.b * ei;
      }
    }
    if (g.index) {
      const I = g.index;
      const ia = I.array;
      for (let t = 0; t < I.count; t += 3) {
        const a = ia[t] + vo;
        const b = ia[t + 1] + vo;
        const c = ia[t + 2] + vo;
        idx[io] = a;
        idx[io + 1] = flip ? c : b;
        idx[io + 2] = flip ? b : c;
        io += 3;
      }
    } else {
      for (let t = 0; t < P.count; t += 3) {
        idx[io] = vo + t;
        idx[io + 1] = vo + (flip ? t + 2 : t + 1);
        idx[io + 2] = vo + (flip ? t + 1 : t + 2);
        io += 3;
      }
    }
    const matState = new Float32Array(MAT_N);
    writeMat(m, matState, 0);
    entries.push({
      kind: 'merge',
      src: o,
      mat: m,
      geo: g,
      cast: o.castShadow,
      recv: o.receiveShadow,
      start: vo,
      count: P.count,
      rel: Float32Array.from(e),
      matState,
      ejected: false,
      group: null,
      anchor,
    });
    vo += P.count;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (pbr) geo.setAttribute('batchPbr', new THREE.BufferAttribute(pbr, 2));
  if (town) geo.setAttribute('batchTown', new THREE.BufferAttribute(town, 4));
  if (emis) geo.setAttribute('batchEmissive', new THREE.BufferAttribute(emis, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  const mat = m0.clone();
  // clone() Standard mereset defines: salin manual (TOWN_*, dll).
  mat.defines = { ...(m0.defines || {}) };
  mat.color.setRGB(1, 1, 1);
  mat.vertexColors = true;
  if (std) {
    if (pbr) mat.defines.BATCH_PBR = '';
    if (emis) {
      mat.defines.BATCH_EMISSIVE = '';
      mat.emissive.setRGB(0, 0, 0);
    }
    if (town) {
      Object.assign(mat.defines, {
        BATCH_TOWN: '',
        TOWN_AMP: 'vBatchTown.x',
        TOWN_DIRT: 'vBatchTown.y',
        TOWN_SCALE: 'vBatchTown.z',
        TOWN_GRIME: 'vBatchTown.w',
      });
    }
    if (pbr || emis || town) {
      mat.onBeforeCompile = patchBatchShader;
      mat.customProgramCacheKey = batchCacheKey;
    }
  }

  const src0 = sources[0];
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = BATCH_NAME;
  mesh.userData.noBatch = true;
  copyShadowFlags(mesh, src0.castShadow, src0.receiveShadow);
  mesh.raycast = noRaycast;
  // Geometri dibakar di ruang lokal jangkar: matriks dunia = jangkar.
  // Mesh gabungan ditaruh paling akhir di root, jadi jangkar (di subtree
  // sebelumnya) sudah diperbarui saat giliran mesh ini.
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrixWorld = function updateFromAnchor() {
    this.matrixWorld.copy(anchor.matrixWorld);
  };
  mesh.updateWorldMatrix = mesh.updateMatrixWorld;
  mesh.matrixWorld.copy(anchor.matrixWorld);

  const group = { mesh, anchor, entries, live: entries.length };
  for (const en of entries) en.group = group;
  return { group, entries };
}

function disposeMesh(mesh) {
  mesh.parent?.remove(mesh);
  mesh.geometry.dispose();
  mesh.material.dispose();
  if (mesh.isInstancedMesh) mesh.dispose();
}

// ------------------------------------------------------------ pool

// ------------------------------------------------- urutan transparan

// Persegi di layar (NDC, dipotong ke layar) untuk kotak lokal geometri.
// false: seluruhnya di luar layar. Kotak yang memotong bidang kamera
// dianggap menutupi seluruh layar.
function boxRect(geometry, matrixWorld, vp, out) {
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const b = geometry.boundingBox;
  const e = _bm.multiplyMatrices(vp, matrixWorld).elements;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (let i = 0; i < 8; i++) {
    const x = i & 1 ? b.max.x : b.min.x;
    const y = i & 2 ? b.max.y : b.min.y;
    const z = i & 4 ? b.max.z : b.min.z;
    const w = e[3] * x + e[7] * y + e[11] * z + e[15];
    if (w <= 1e-5) {
      out[0] = -1;
      out[1] = -1;
      out[2] = 1;
      out[3] = 1;
      return true;
    }
    const sx = (e[0] * x + e[4] * y + e[8] * z + e[12]) / w;
    const sy = (e[1] * x + e[5] * y + e[9] * z + e[13]) / w;
    if (sx < x0) x0 = sx;
    if (sx > x1) x1 = sx;
    if (sy < y0) y0 = sy;
    if (sy > y1) y1 = sy;
  }
  return clipRect(x0, y0, x1, y1, out);
}

// Persegi layar untuk bola (titik urut + radius), dilebihkan 1.5× supaya
// aman untuk bola di pinggir layar.
function sphereRect(x, y, z, r, vp, proj, out) {
  const e = vp.elements;
  const w = e[3] * x + e[7] * y + e[11] * z + e[15];
  if (w <= r) {
    if (w <= -r) return false;
    out[0] = -1;
    out[1] = -1;
    out[2] = 1;
    out[3] = 1;
    return true;
  }
  const sx = (e[0] * x + e[4] * y + e[8] * z + e[12]) / w;
  const sy = (e[1] * x + e[5] * y + e[9] * z + e[13]) / w;
  const rx = (1.5 * r * proj[0]) / w;
  const ry = (1.5 * r * proj[5]) / w;
  return clipRect(sx - rx, sy - ry, sx + rx, sy + ry, out);
}

function clipRect(x0, y0, x1, y1, out) {
  out[0] = Math.max(x0, -1);
  out[1] = Math.max(y0, -1);
  out[2] = Math.min(x1, 1);
  out[3] = Math.min(y1, 1);
  return out[0] < out[2] && out[1] < out[3];
}

const rectsMeet = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

function maxScale(e) {
  return Math.sqrt(
    Math.max(
      e[0] * e[0] + e[1] * e[1] + e[2] * e[2],
      e[4] * e[4] + e[5] * e[5] + e[6] * e[6],
      e[8] * e[8] + e[9] * e[9] + e[10] * e[10],
    ),
  );
}

// three mengurutkan tiap mesh transparan sendiri-sendiri (titik tengah
// bounding sphere, jauh → dekat); pool diurutkan sebagai satu benda di
// rata-rata anggotanya. Anggota yang dengan cara itu akan tergambar di
// sisi lain sebuah lapisan transparan besar, padahal keduanya bertumpuk
// di layar, digambar sendiri (mesh aslinya) untuk frame ini. Begitu pula
// anggota yang lalu bertukar urutan dengan anggota yang keluar itu.
// Hasilnya: urutan terhadap lapisan besar persis seperti tanpa pool,
// dari kamera mana pun.
function markOut(p, bigs, vp, proj, dP) {
  const { n, depth: d, wpos: W, vis, out, r0 } = p;
  out.fill(0);
  let any = false;
  for (const b of bigs) {
    if (!b.on || b.ro !== p.ro || b.go !== 0 || (p.add && b.add)) continue;
    const poolFirst = dP < b.dC;
    for (let i = 0; i < n; i++) {
      if (!vis[i] || out[i] || d[i] < b.dC === poolFirst) continue;
      if (b.rs === 0) b.rs = boxRect(b.o.geometry, b.o.matrixWorld, vp, b.rect) ? 1 : 2;
      if (b.rs === 2) break;
      const r = r0 * maxScale(p.members[i].src.matrixWorld.elements);
      if (sphereRect(W[i * 3], W[i * 3 + 1], W[i * 3 + 2], r, vp, proj, _ri) && rectsMeet(_ri, b.rect)) {
        out[i] = 1;
        any = true;
      }
    }
  }
  if (!any) return 0;
  let count = 0;
  for (let i = 0; i < n; i++) if (out[i]) count++;
  // Sebar: anggota yang tetap di pool tidak boleh bertukar urutan dengan
  // anggota yang keluar di tempat keduanya bertumpuk.
  for (let pass = 0; pass < n; pass++) {
    let grew = false;
    for (let i = 0; i < n; i++) {
      if (out[i] !== 1) continue;
      out[i] = 2;
      const ri = r0 * maxScale(p.members[i].src.matrixWorld.elements);
      if (!sphereRect(W[i * 3], W[i * 3 + 1], W[i * 3 + 2], ri, vp, proj, _ri)) continue;
      for (let j = 0; j < n; j++) {
        if (!vis[j] || out[j] || d[j] < d[i] === dP < d[i]) continue;
        const rj = r0 * maxScale(p.members[j].src.matrixWorld.elements);
        if (sphereRect(W[j * 3], W[j * 3 + 1], W[j * 3 + 2], rj, vp, proj, _rj) && rectsMeet(_ri, _rj)) {
          out[j] = 1;
          count++;
          grew = true;
        }
      }
    }
    if (!grew) break;
  }
  return count;
}

function buildPool(list) {
  const rep = list[0].o;
  const m0 = rep.material;
  const n = list.length;
  const std = isStandard(m0);
  const transparent = m0.transparent;
  const lookOn = std && !transparent && !('TOWN_LOOK_OFF' in (m0.defines || {}));

  // Geometri sendiri (salinan): atribut instance tidak boleh menempel di
  // geometri milik mesh asli.
  const geo = rep.geometry.clone();
  const inst = (size) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size);
    a.setUsage(THREE.DynamicDrawUsage);
    return a;
  };
  const opacity = transparent ? inst(1) : null;
  const emis = m0.emissive ? inst(3) : null;
  const pbr = std ? inst(2) : null;
  const town = lookOn ? inst(4) : null;
  if (opacity) geo.setAttribute('batchOpacity', opacity);
  if (emis) geo.setAttribute('batchEmissive', emis);
  if (pbr) geo.setAttribute('batchPbr', pbr);
  if (town) geo.setAttribute('batchTown', town);

  const mat = m0.clone();
  mat.defines = { ...(m0.defines || {}) };
  mat.color.setRGB(1, 1, 1);
  mat.opacity = 1;
  if (opacity) mat.defines.BATCH_OPACITY = '';
  if (emis) {
    mat.emissive.setRGB(0, 0, 0);
    mat.emissiveIntensity = 1;
    mat.defines.BATCH_EMISSIVE = '';
  }
  if (pbr) mat.defines.BATCH_PBR = '';
  if (town) {
    Object.assign(mat.defines, {
      BATCH_TOWN: '',
      TOWN_AMP: 'vBatchTown.x',
      TOWN_DIRT: 'vBatchTown.y',
      TOWN_SCALE: 'vBatchTown.z',
      TOWN_GRIME: 'vBatchTown.w',
    });
  }
  mat.onBeforeCompile = patchBatchShader;
  mat.customProgramCacheKey = batchCacheKey;
  // Bidang datar: sekali gambar = dua pass (dan urutan instance terjaga).
  if (transparent && m0.side === THREE.DoubleSide) mat.forceSinglePass = true;

  const mesh = new THREE.InstancedMesh(geo, mat, n);
  mesh.name = POOL_NAME;
  mesh.userData.noBatch = true;
  mesh.raycast = noRaycast;
  mesh.renderOrder = rep.renderOrder;
  mesh.frustumCulled = false;
  copyShadowFlags(mesh, rep.castShadow, rep.receiveShadow);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.instanceMatrix.array.fill(0);
  mesh.instanceColor = inst(3);
  // Posisi urut transparan; diperbarui tiap frame dari instance terlihat.
  if (!geo.boundingSphere) geo.computeBoundingSphere();
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), geo.boundingSphere.radius);

  const members = list.map(({ o }) => ({
    kind: 'pool',
    src: o,
    mat: o.material,
    geo: o.geometry,
    cast: o.castShadow,
    recv: o.receiveShadow,
    fast: fastSig(o.material),
    town: lookOn ? townParams(o.material) : null,
    ejected: false,
    out: false,
    pool: null,
  }));
  const pool = {
    mesh,
    members,
    n,
    live: n,
    transparent,
    // Titik urut three = pusat bounding sphere geometri, di ruang dunia.
    c0: geo.boundingSphere.center.clone(),
    r0: geo.boundingSphere.radius,
    ro: rep.renderOrder,
    add: m0.blending === THREE.AdditiveBlending,
    wpos: transparent ? new Float32Array(n * 3) : null,
    vis: transparent ? new Uint8Array(n) : null,
    out: transparent ? new Uint8Array(n) : null,
    center: new THREE.Vector3(),
    opacity,
    emis,
    pbr,
    town,
    order: Int32Array.from({ length: n }, (_, i) => i),
    sortIdx: Array.from({ length: n }, (_, i) => i),
    depth: new Float32Array(n),
    dynamic: list.some((c) => c.dynamic),
  };
  for (const e of members) e.pool = pool;
  return pool;
}

// Salin keadaan mesh asli ke instance-nya. Dipanggil sekali per frame,
// setelah scene.updateMatrixWorld dan sebelum three menyusun daftar gambar.
// Mengembalikan jumlah anggota yang digambar sendiri frame ini.
function updatePool(p, root, inv, camera, vp, bigs) {
  const { mesh, members, n } = p;
  let reorder = false;
  let outCount = 0;
  if (p.transparent) {
    const v = camera.matrixWorldInverse.elements;
    const { depth: d, wpos: W, vis, c0 } = p;
    let sx = 0;
    let sy = 0;
    let sz = 0;
    let nv = 0;
    for (let i = 0; i < n; i++) {
      const e = members[i];
      const o = e.src;
      const w = o.matrixWorld.elements;
      const x = w[0] * c0.x + w[4] * c0.y + w[8] * c0.z + w[12];
      const y = w[1] * c0.x + w[5] * c0.y + w[9] * c0.z + w[13];
      const z = w[2] * c0.x + w[6] * c0.y + w[10] * c0.z + w[14];
      W[i * 3] = x;
      W[i * 3 + 1] = y;
      W[i * 3 + 2] = z;
      d[i] = v[2] * x + v[6] * y + v[10] * z;
      const on = !e.ejected && o.visible && chainOk(o, root, false);
      vis[i] = on ? 1 : 0;
      if (on) {
        sx += x;
        sy += y;
        sz += z;
        nv++;
      }
    }
    p.out.fill(0);
    if (nv) {
      p.center.set(sx / nv, sy / nv, sz / nv);
      const dP = v[2] * p.center.x + v[6] * p.center.y + v[10] * p.center.z;
      outCount = markOut(p, bigs, vp, camera.projectionMatrix.elements, dP);
      // Titik urut pool sendiri (ruang lokal pool = ruang root).
      mesh.boundingSphere.center.copy(p.center).applyMatrix4(inv);
    }
    // Anggota yang keluar: mesh aslinya ditampilkan lagi (layer 0), yang
    // kembali disembunyikan. Layer yang diubah aplikasi tidak disentuh;
    // stillValid yang melepasnya.
    for (let i = 0; i < n; i++) {
      const e = members[i];
      if (e.ejected) continue;
      const want = p.out[i] !== 0;
      if (want === e.out) continue;
      const o = e.src;
      if (o.layers.mask !== (e.out ? 1 : HIDDEN_MASK)) continue;
      o.layers.mask = want ? 1 : HIDDEN_MASK;
      e.out = want;
    }
    // z kamera makin negatif = makin jauh: gambar dulu.
    const idx = p.sortIdx;
    idx.sort((a, b) => d[a] - d[b]);
    for (let k = 0; k < n; k++) {
      if (p.order[k] !== idx[k]) {
        reorder = true;
        break;
      }
    }
    if (reorder) for (let k = 0; k < n; k++) p.order[k] = idx[k];
  }

  const M = mesh.instanceMatrix.array;
  const C = mesh.instanceColor.array;
  const A = p.opacity?.array;
  const E = p.emis?.array;
  const R = p.pbr?.array;
  const T = p.town?.array;
  let dM = false;
  let dC = false;
  let dA = false;
  let dE = false;
  let dR = false;
  let dT = false;
  let cx = 0;
  let cy = 0;
  let cz = 0;
  let nv = 0;
  for (let k = 0; k < n; k++) {
    const i = p.order[k];
    const e = members[i];
    const o = e.src;
    const k16 = k * 16;
    const drawn = p.transparent
      ? p.vis[i] && !e.out
      : !e.ejected && o.visible && chainOk(o, root, false);
    if (!drawn) {
      for (let j = 0; j < 16; j++) if (set1(M, k16 + j, 0)) dM = true;
      continue;
    }
    _m4.multiplyMatrices(inv, o.matrixWorld);
    const el = _m4.elements;
    for (let j = 0; j < 16; j++) if (set1(M, k16 + j, el[j])) dM = true;
    cx += el[12];
    cy += el[13];
    cz += el[14];
    nv++;
    const m = o.material;
    if (set1(C, k * 3, m.color.r)) dC = true;
    if (set1(C, k * 3 + 1, m.color.g)) dC = true;
    if (set1(C, k * 3 + 2, m.color.b)) dC = true;
    if (A && set1(A, k, m.opacity)) dA = true;
    if (E) {
      const ei = m.emissiveIntensity;
      if (set1(E, k * 3, m.emissive.r * ei)) dE = true;
      if (set1(E, k * 3 + 1, m.emissive.g * ei)) dE = true;
      if (set1(E, k * 3 + 2, m.emissive.b * ei)) dE = true;
    }
    if (R) {
      if (set1(R, k * 2, m.roughness)) dR = true;
      if (set1(R, k * 2 + 1, m.metalness)) dR = true;
    }
    if (T) {
      for (let j = 0; j < 4; j++) if (set1(T, k * 4 + j, e.town[j])) dT = true;
    }
  }
  if (dM) mesh.instanceMatrix.needsUpdate = true;
  if (dC) mesh.instanceColor.needsUpdate = true;
  if (dA) p.opacity.needsUpdate = true;
  if (dE) p.emis.needsUpdate = true;
  if (dR) p.pbr.needsUpdate = true;
  if (dT) p.town.needsUpdate = true;
  // Pool opak: titik urut cukup rata-rata posisi (urutan opak tidak
  // mengubah gambar).
  if (!p.transparent && nv) mesh.boundingSphere.center.set(cx / nv, cy / nv, cz / nv);
  return outCount;
}

// ------------------------------------------------------------ component

export default function StaticBatch({
  children,
  enabled = true,
  delay = 2.5,
  settle = 2.4,
  cell = 10,
  checksPerFrame = 200,
  frameBudgetMs = 6,
  rebuildKey = 0,
}) {
  const rootRef = useRef();
  const scene = useThree((s) => s.scene);
  const raycaster = useThree((s) => s.raycaster);
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const st = useRef(null);
  if (!st.current) st.current = { phase: 'idle' };
  // Pelajaran yang bertahan lintas bangun ulang. WeakSet: objek yang
  // dilepas React ikut hilang dari sini.
  const learnRef = useRef(null);
  if (!learnRef.current) {
    learnRef.current = { movers: new WeakSet(), dyn: new WeakSet(), skip: new WeakSet(), rebuilds: 0 };
  }

  const teardown = () => {
    const s = st.current;
    for (const g of s.groups || []) disposeMesh(g.mesh);
    for (const p of s.pools || []) disposeMesh(p.mesh);
    for (const item of s.actQueue || []) disposeMesh((item.g || item.p).mesh);
    if (s.built) {
      for (const g of s.built.groups) disposeMesh(g.mesh);
      for (const p of s.built.pools) disposeMesh(p.mesh);
    }
    if (s.layerSaved) {
      for (const [o, mask] of s.layerSaved) if (o.layers.mask === HIDDEN_MASK) o.layers.mask = mask;
    }
    for (const m of s.singlePass || []) m.forceSinglePass = false;
    if (s.rayLayer) raycaster.layers.disable(HIDE_LAYER);
    if (s.hook && scene.onBeforeRender === s.hook) scene.onBeforeRender = s.prevHook;
    s.dead = true;
    st.current = { phase: 'idle' };
  };

  useEffect(() => {
    teardown();
    st.current = { phase: enabled && !devOff ? 'wait' : 'off', t: 0, lastCount: -1, stableFor: 0 };
    return teardown;
    // Sengaja hanya enabled/rebuildKey: teardown memakai ref dan objek three
    // milik Canvas (scene, raycaster) yang tidak berganti.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, rebuildKey]);

  useFrame((_, delta) => {
    const s = st.current;
    if (!import.meta.env.DEV) {
      step(s, delta);
      return;
    }
    // Dev: catat waktu terlama tiap tahap (window.__townBatchProf).
    const phase = s.phase;
    const t0 = performance.now();
    step(s, delta);
    const ms = performance.now() - t0;
    const prof = (window.__townBatchProf = window.__townBatchProf || {});
    if (ms > (prof[phase] || 0)) prof[phase] = +ms.toFixed(2);
  });

  function step(s, delta) {
    const root = rootRef.current;
    if (!root || s.phase === 'off' || s.phase === 'idle') return;
    const dt = Math.min(delta, 0.1);
    s.t += dt;
    s.tickDirty = true;

    if (s.phase === 'wait') {
      // Tunggu isi scene berhenti bertambah (data siraman, lazy mount).
      if (s.t < delay) return;
      s.tick = (s.tick || 0) + dt;
      if (s.tick < 0.5) return;
      s.tick = 0;
      let count = 0;
      root.traverse(() => count++);
      s.stableFor = count === s.lastCount ? s.stableFor + 1 : 0;
      s.lastCount = count;
      if (s.stableFor < 2 && s.t < delay + 8) return;
      // Mulai pengamatan.
      s.snaps = new Map();
      root.traverse((o) => {
        if (OWN_NAMES.has(o.name)) return;
        const snap = { m: Float32Array.from(o.matrix.elements), mat: null, vis: false };
        if (o.isMesh && o.material && !Array.isArray(o.material)) {
          snap.mat = new Float32Array(MAT_N);
          writeMat(o.material, snap.mat, 0);
          snap.vis = chainOk(o, root, true);
        }
        s.snaps.set(o, snap);
      });
      s.movers = new Set();
      s.dyn = new Set();
      s.checks = 0;
      s.obsT = 0;
      installHook(s, root);
      s.phase = 'observe';
      return;
    }

    if (s.phase === 'observe') {
      s.obsT += dt;
      if (s.obsT < settle / 4) return;
      s.obsT = 0;
      s.checks++;
      for (const [o, snap] of s.snaps) {
        if (!attached(o, root)) {
          s.dyn.add(o);
          continue;
        }
        if (!sameMatrix(o.matrix.elements, snap.m, 1e-6)) s.movers.add(o);
        if (snap.mat) {
          if (o.material !== null && !Array.isArray(o.material) && !sameMat(o.material, snap.mat, 0)) s.dyn.add(o);
          if (chainOk(o, root, true) !== snap.vis) s.dyn.add(o);
        }
      }
      if (s.checks < 4) return;
      plan(s, root);
      return;
    }

    if (s.phase === 'assemble') {
      assemble(s);
      return;
    }

    if (s.phase === 'compile') {
      if (s.compiled || s.t > s.compileDeadline) startActivate(s);
      return;
    }

    if (s.phase === 'activate') {
      activateSlice(s, root);
      return;
    }

    if (s.phase === 'live') live(s, root, dt);
  }

  // Satu hook per frame tepat sebelum three menyusun daftar gambar (setelah
  // scene.updateMatrixWorld): salin keadaan mesh asli ke pool, dan catat
  // render target utama untuk kompilasi shader.
  function installHook(s, root) {
    if (s.hook) return;
    s.prevHook = scene.onBeforeRender;
    const prev = s.prevHook;
    s.hook = function townBatchHook(renderer, sc, cam, target) {
      prev.call(this, renderer, sc, cam, target);
      if (s.dead || !s.tickDirty) return;
      s.tickDirty = false;
      s.lastTarget = target;
      if ((s.phase !== 'live' && s.phase !== 'activate') || !s.pools?.length) return;
      _inv.copy(root.matrixWorld).invert();
      _vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      const v = cam.matrixWorldInverse.elements;
      for (const b of s.bigs) {
        const o = b.o;
        const m = o.material;
        b.on =
          o.layers.mask === 1 &&
          !Array.isArray(m) &&
          m.transparent &&
          m.visible &&
          m.opacity >= ZERO_OPACITY &&
          o.visible &&
          chainOk(o, root, false);
        if (!b.on) continue;
        const g = o.geometry;
        if (!g.boundingSphere) g.computeBoundingSphere();
        _c.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);
        b.dC = v[2] * _c.x + v[6] * _c.y + v[10] * _c.z;
        b.ro = o.renderOrder;
        b.go = groupOrderOf(o, root);
        b.add = m.blending === THREE.AdditiveBlending;
        b.rs = 0;
      }
      let out = 0;
      for (const p of s.pools) out += updatePool(p, root, _inv, cam, _vp, s.bigs);
      if (import.meta.env.DEV && window.__townBatch) {
        window.__townBatch.out = out;
        if (out > (window.__townBatch.outMax || 0)) window.__townBatch.outMax = out;
      }
    };
    scene.onBeforeRender = s.hook;
  }

  function hideFor(s) {
    return (o) => {
      if (!s.layerSaved.has(o)) s.layerSaved.set(o, o.layers.mask);
      o.layers.mask = HIDDEN_MASK;
    };
  }

  function show(s, o) {
    const mask = s.layerSaved.get(o);
    if (mask === undefined) return;
    s.layerSaved.delete(o);
    if (o.layers.mask === HIDDEN_MASK) o.layers.mask = mask;
  }

  // Tahap 1 (satu frame): klasifikasi dan rencana kerja.
  function plan(s, root) {
    const t0 = performance.now();
    root.updateMatrixWorld(true);
    s.layerSaved = new Map();
    s.managed = new Set();
    s.why = import.meta.env.DEV ? {} : null;
    const L = learnRef.current;
    const note = (k, n = 1) => {
      if (s.why) s.why[k] = (s.why[k] || 0) + n;
    };

    // Lapisan transparan besar (jalan tanah, air, alas): tetap mesh sendiri
    // dan jadi patokan urutan pool transparan. Termasuk yang sedang
    // tersembunyi; keadaannya diperiksa tiap frame.
    s.bigs = [];
    const bigSet = new Set();
    root.traverse((o) => {
      if (!o.isMesh || OWN_NAMES.has(o.name) || Array.isArray(o.material) || !o.material?.transparent) return;
      const g = o.geometry;
      if (!g?.attributes?.position) return;
      if (!g.boundingSphere) g.computeBoundingSphere();
      if (g.boundingSphere.radius * maxScale(o.matrixWorld.elements) < BIG_R) return;
      bigSet.add(o);
      s.bigs.push({ o, on: false, dC: 0, ro: 0, go: 0, add: false, rs: 0, rect: new Float32Array(4) });
    });

    const buckets = new Map();
    const cands = [];
    root.traverse((o) => {
      if (!o.isMesh || OWN_NAMES.has(o.name)) return;
      const snap = s.snaps.get(o);
      if (!snap?.mat) return note('baru/tanpa-snapshot');
      if (!chainOk(o, root, true)) return note('tersembunyi');
      let anchor = root;
      for (let p = o.parent; p && p !== root; p = p.parent) {
        if (p.userData.noBatch) return note('noBatch');
        if (anchor === root && (s.movers.has(p) || L.movers.has(p) || interactive(p))) anchor = p;
      }
      if (L.skip.has(o)) return note('dipelajari-lewati');
      const moving = s.movers.has(o) || s.dyn.has(o) || L.movers.has(o) || L.dyn.has(o) || interactive(o);
      if (!moving && batchOk(o)) {
        const m = o.material;
        let key = `${anchor.id}|${isStandard(m) ? sigStandard(m) : sigOther(m)}|${o.castShadow ? 1 : 0}${o.receiveShadow ? 1 : 0}`;
        if (anchor === root) {
          const g = o.geometry;
          if (!g.boundingSphere) g.computeBoundingSphere();
          _c.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);
          key += `#${Math.floor(_c.x / cell)},${Math.floor(_c.z / cell)}`;
        }
        let b = buckets.get(key);
        if (!b) {
          b = { anchor, sources: [] };
          buckets.set(key, b);
        }
        b.sources.push(o);
        return;
      }
      if (bigSet.has(o)) return note('lapisan-transparan-besar');
      if (poolOk(o, root)) {
        cands.push({ o, dynamic: moving || anchor !== root });
        return;
      }
      note(o.material?.transparent ? 'transparan-lain' : 'tidak-memenuhi-syarat');
    });

    // Kelompok gabung yang terlalu kecil → calon pool.
    const tasks = [];
    const deferred = [];
    for (const b of buckets.values()) {
      const small = b.sources.length < 2 || (b.anchor !== root && b.sources.length <= SMALL_ANCHOR);
      if (!small) {
        tasks.push({ type: 'merge', anchor: b.anchor, sources: b.sources });
        continue;
      }
      if (b.sources.length >= 2) deferred.push({ type: 'deferred', anchor: b.anchor, sources: b.sources });
      for (const o of b.sources) {
        if (poolOk(o, root)) cands.push({ o, dynamic: b.anchor !== root });
      }
    }

    // Pool: geometri kembar + material sejenis. Pool dirakit dulu supaya
    // kelompok kecil yang ditunda tahu sisa anggotanya.
    const poolMap = new Map();
    for (const c of cands) {
      const o = c.o;
      const m = o.material;
      let key = `${geoKey(o.geometry)}|${sigPool(m)}|${o.castShadow ? 1 : 0}${o.receiveShadow ? 1 : 0}|${o.renderOrder}`;
      if (m.transparent && m.depthWrite) {
        const g = o.geometry;
        if (!g.boundingSphere) g.computeBoundingSphere();
        _c.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);
        key += `#${Math.floor(_c.x / COMPACT_CELL)},${Math.floor(_c.z / COMPACT_CELL)}`;
      }
      let variants = poolMap.get(key);
      if (!variants) {
        variants = [];
        poolMap.set(key, variants);
      }
      let v = variants.find((x) => sameGeometry(x.rep.geometry, o.geometry));
      if (!v) {
        v = { rep: o, list: [] };
        variants.push(v);
      }
      v.list.push(c);
    }
    const poolTasks = [];
    for (const variants of poolMap.values()) {
      for (const v of variants) if (v.list.length >= POOL_MIN) poolTasks.push({ type: 'pool', list: v.list });
    }

    s.tasks = [...poolTasks, ...tasks, ...deferred];
    s.built = { groups: [], pools: [], entries: [], pooled: new Set() };
    s.holding = new THREE.Group();
    // snaps disimpan: dipakai learn() untuk mencari siapa yang bergerak.
    s.movers = null;
    s.dyn = null;
    s.buildMs = performance.now() - t0;
    s.phase = 'assemble';
  }

  // Tahap 2 (beberapa frame): rakit mesh gabungan dan pool di luar scene,
  // dalam jatah waktu per frame. Mesh asli masih tampil seperti biasa.
  function assemble(s) {
    const t0 = performance.now();
    const b = s.built;
    while (s.tasks.length && performance.now() - t0 < frameBudgetMs) {
      const task = s.tasks.shift();
      if (task.type === 'pool') {
        const pool = buildPool(task.list);
        s.holding.add(pool.mesh);
        b.pools.push(pool);
        for (const e of pool.members) b.pooled.add(e.src);
        continue;
      }
      const sources = task.type === 'deferred' ? task.sources.filter((o) => !b.pooled.has(o)) : task.sources;
      if (sources.length < 2) continue;
      const { group, entries } = buildGroup(task.anchor, sources);
      s.holding.add(group.mesh);
      b.groups.push(group);
      for (const e of entries) b.entries.push(e);
    }
    s.buildMs += performance.now() - t0;
    if (s.tasks.length) return;

    // Tahap 3: kompilasi shader di latar (KHR_parallel_shader_compile),
    // ke render target yang sama dengan render utama supaya programnya
    // persis yang nanti dipakai.
    // Sekali panggil: dicicil per irisan justru lebih lama tersendat
    // (driver tetap mengompilasi di tiap frame).
    s.phase = 'compile';
    s.compiled = false;
    s.compileDeadline = s.t + 6;
    const done = () => {
      s.compiled = true;
    };
    const prevTarget = gl.getRenderTarget();
    try {
      gl.setRenderTarget(s.lastTarget ?? null);
      gl.compileAsync(s.holding, camera, scene).then(done, done);
    } catch {
      done();
    } finally {
      gl.setRenderTarget(prevTarget);
    }
  }

  // Tahap 4 (beberapa frame): tukar per kelompok. Tiap penukaran persis
  // (sumber disembunyikan, gantinya tampil di frame yang sama), jadi
  // separuh-tertukar pun tidak terlihat. Sumber yang berubah selama
  // perakitan langsung dikembalikan.
  function startActivate(s) {
    const b = s.built;
    s.groups = [];
    s.pools = [];
    s.entries = [];
    s.merged = 0;
    s.actQueue = [...b.pools.map((p) => ({ p })), ...b.groups.map((g) => ({ g }))];
    s.built = null;
    if (!raycaster.layers.isEnabled(HIDE_LAYER)) {
      raycaster.layers.enable(HIDE_LAYER);
      s.rayLayer = true;
    }
    s.phase = 'activate';
  }

  function activateSlice(s, root) {
    const t0 = performance.now();
    const hide = hideFor(s);
    let verts = 0;
    while (s.actQueue.length && verts < ACTIVATE_VERTS && performance.now() - t0 < frameBudgetMs) {
      const item = s.actQueue.shift();
      const batchMesh = item.g ? item.g.mesh : item.p.mesh;
      if (!batchMesh.geometry?.attributes?.position) {
        // Jaga-jaga: sekali terlihat di dev (pool tanpa atribut posisi,
        // belum bisa diulang). Lewati pool/gabungan ini: sumbernya belum
        // disembunyikan, jadi tetap tampil seperti biasa.
        if (import.meta.env.DEV) {
          const list = item.g ? item.g.entries : item.p.members;
          console.warn('[StaticBatch] dilewati: geometri tanpa posisi', {
            kind: item.g ? 'gabung' : 'pool',
            attrs: Object.keys(batchMesh.geometry?.attributes || {}),
            sources: list.slice(0, 4).map((e) => `${e.src.name || e.src.type}:${e.src.material?.type}`),
          });
        }
        disposeMesh(batchMesh);
        continue;
      }
      let entries;
      if (item.g) {
        const g = item.g;
        root.add(g.mesh);
        g.mesh.matrixWorld.copy(g.anchor.matrixWorld);
        s.groups.push(g);
        entries = g.entries;
        verts += g.mesh.geometry.attributes.position.count;
      } else {
        const p = item.p;
        root.add(p.mesh);
        s.pools.push(p);
        entries = p.members;
        verts += p.mesh.geometry.attributes.position.count;
      }
      for (const e of entries) {
        s.entries.push(e);
        const bad = activationProblem(e, root);
        if (!bad) {
          hide(e.src);
          s.managed.add(e.src);
          if (e.kind === 'merge') s.merged++;
        } else {
          if (s.why) s.why[`kembali:${bad}`] = (s.why[`kembali:${bad}`] || 0) + 1;
          learn(s, e, bad);
          eject(s, e);
        }
      }
    }
    s.buildMs += performance.now() - t0;
    if (s.actQueue.length) return;

    s.actQueue = null;
    s.holding = null;
    s.tickDirty = true;
    s.cursor = 0;
    s.zeroHidden = new Set();
    s.singlePass = new Set();
    s.transparents = [];
    s.scanT = 0;
    s.recountT = 3;
    s.builtCount = 0;
    root.traverse((o) => {
      if (!OWN_NAMES.has(o.name)) s.builtCount++;
    });
    s.phase = 'live';
    if (import.meta.env.DEV) {
      const merged = s.merged;
      const inPools = s.pools.reduce((a, p) => a + p.live, 0);
      const why = s.why;
      why.digabung = merged;
      why['di-pool'] = inPools;
      const ms = s.buildMs.toFixed(1);
      window.__townBatch = { merged, groups: s.groups.length, pooled: inPools, pools: s.pools.length, ejected: 0, ms, why };
      console.info(
        `[town-batch] ${merged} mesh → ${s.groups.length} gabungan, ${inPools} mesh → ${s.pools.length} pool (${ms} ms total, dibagi per frame)`,
      );
    }
  }

  function activationProblem(e, root) {
    const o = e.src;
    if (!attached(o, root)) return 'dilepas';
    if (o.material !== e.mat) return 'material-diganti';
    if (o.geometry !== e.geo) return 'geometri-diganti';
    if (o.layers.mask !== 1 || o.children.length) return 'struktur';
    if (o.castShadow !== e.cast || o.receiveShadow !== e.recv) return 'bayangan';
    if (e.kind === 'pool') return sameFast(fastSig(o.material), e.fast) ? '' : 'material-berubah';
    if (!o.visible || !chainOk(o, root, false)) return 'disembunyikan';
    if (!sameMat(o.material, e.matState, 0)) return 'warna-berubah';
    _rel.copy(e.anchor.matrixWorld).invert().multiply(o.matrixWorld);
    return sameMatrix(_rel.elements, e.rel, 1e-4) ? '' : 'bergerak';
  }

  function eject(s, e) {
    e.ejected = true;
    e.out = false;
    s.managed.delete(e.src);
    if (e.kind === 'merge') {
      const g = e.group;
      const posAttr = g.mesh.geometry.attributes.position;
      const a = posAttr.array;
      const k0 = e.start * 3;
      for (let i = 1; i < e.count; i++) {
        a[k0 + i * 3] = a[k0];
        a[k0 + i * 3 + 1] = a[k0 + 1];
        a[k0 + i * 3 + 2] = a[k0 + 2];
      }
      posAttr.addUpdateRange(k0, e.count * 3);
      posAttr.needsUpdate = true;
      g.live--;
      if (g.live === 0) {
        disposeMesh(g.mesh);
        s.groups = s.groups.filter((x) => x !== g);
      }
    } else {
      // Slot-nya dinolkan oleh updatePool di frame ini.
      const p = e.pool;
      p.live--;
      if (p.live === 0) {
        disposeMesh(p.mesh);
        s.pools = s.pools.filter((x) => x !== p);
      }
    }
    show(s, e.src);
    if (import.meta.env.DEV && window.__townBatch) window.__townBatch.ejected++;
  }

  // '' = masih sah; selain itu alasan (kosakata sama dengan
  // activationProblem).
  function problem(e, root) {
    const o = e.src;
    if (!attached(o, root)) return 'dilepas';
    if (o.material !== e.mat) return 'material-diganti';
    if (o.geometry !== e.geo) return 'geometri-diganti';
    if (o.layers.mask !== (e.out ? 1 : HIDDEN_MASK) || o.children.length) return 'struktur';
    if (o.castShadow !== e.cast || o.receiveShadow !== e.recv) return 'bayangan';
    if (e.kind === 'pool') {
      if (!sameFast(fastSig(o.material), e.fast)) return 'material-berubah';
      // Skala 0 (disembunyikan lewat skala) aman; cermin tidak.
      if (o.matrixWorld.determinant() < 0) return 'cermin';
      if (e.town) {
        const t = townParams(o.material);
        for (let j = 0; j < 4; j++) e.town[j] = t[j];
      }
      return '';
    }
    // Gabungan: harus tetap terlihat, diam relatif jangkar, material sama.
    if (!o.visible || !chainOk(o, root, false)) return 'disembunyikan';
    if (!sameMat(o.material, e.matState, 0)) return 'warna-berubah';
    _rel.copy(e.anchor.matrixWorld).invert().multiply(o.matrixWorld);
    return sameMatrix(_rel.elements, e.rel, 1e-4) ? '' : 'bergerak';
  }

  // Catat kenapa mesh lepas, supaya bangun ulang berikutnya tidak
  // mengulanginya: yang bergerak bersama leluhurnya → leluhur jadi jangkar;
  // yang berubah warna/terlihat → pool (disalin tiap frame); perubahan
  // struktur → dibiarkan sendiri.
  function learn(s, e, why) {
    if (why === 'dilepas') return;
    const L = learnRef.current;
    const o = e.src;
    s.learned = (s.learned || 0) + 1;
    s.learnT = s.t;
    if (why === 'bergerak') {
      let found = false;
      for (let p = o; p && p !== e.anchor && p !== rootRef.current; p = p.parent) {
        const snap = s.snaps?.get(p);
        if (snap && !sameMatrix(p.matrix.elements, snap.m, 1e-6)) {
          if (p === o) L.dyn.add(o);
          else L.movers.add(p);
          found = true;
        }
      }
      if (!found) L.dyn.add(o);
    } else if (why === 'warna-berubah' || why === 'disembunyikan' || why === 'material-berubah') {
      L.dyn.add(o);
    } else {
      L.skip.add(o);
    }
    if (import.meta.env.DEV && window.__townBatch) {
      const w = (window.__townBatch.ejectWhy = window.__townBatch.ejectWhy || {});
      w[why] = (w[why] || 0) + 1;
    }
  }

  function live(s, root, delta) {
    const list = s.entries;
    if (list.length) {
      const n = Math.min(list.length, checksPerFrame);
      for (let c = 0; c < n; c++) {
        s.cursor = (s.cursor + 1) % list.length;
        const e = list[s.cursor];
        if (e.ejected) continue;
        const why = problem(e, root);
        if (why) {
          learn(s, e, why);
          eject(s, e);
        }
      }
    }

    // Pindai transparan: opacity 0 tidak digambar; bidang datar dua sisi
    // cukup satu pass.
    s.scanT -= delta;
    if (s.scanT <= 0) {
      s.scanT = 1.5;
      s.transparents = [];
      const users = new Map();
      root.traverse((o) => {
        if (!o.isMesh || OWN_NAMES.has(o.name) || Array.isArray(o.material)) return;
        const m = o.material;
        if (!m?.transparent) return;
        if (!o.children.length && !o.userData.noBatch && !s.managed.has(o)) s.transparents.push(o);
        if (m.side === THREE.DoubleSide && !m.forceSinglePass) {
          users.set(m, (users.get(m) ?? true) && isPlanar(o.geometry));
        }
      });
      for (const [m, flat] of users) {
        if (!flat) continue;
        m.forceSinglePass = true;
        s.singlePass.add(m);
      }
    }
    for (const o of s.transparents) {
      if (s.managed.has(o)) continue;
      const m = o.material;
      // Tanpa depthWrite dan dengan blending biasa/aditif, alpha 0 memang
      // tidak mengubah apa pun di layar.
      const zero =
        m.opacity < ZERO_OPACITY &&
        !m.depthWrite &&
        (m.blending === THREE.NormalBlending || m.blending === THREE.AdditiveBlending);
      if (s.zeroHidden.has(o)) {
        if (o.layers.mask !== HIDDEN_MASK) {
          // Aplikasi mengganti layer sendiri: lepas.
          s.zeroHidden.delete(o);
          s.layerSaved.delete(o);
        } else if (!zero || !o.parent) {
          show(s, o);
          s.zeroHidden.delete(o);
        }
      } else if (zero && o.layers.mask === 1) {
        s.layerSaved.set(o, o.layers.mask);
        o.layers.mask = HIDDEN_MASK;
        s.zeroHidden.add(o);
      }
    }

    // Cukup banyak yang lepas dan sudah tenang: bangun ulang dengan
    // pelajaran tadi.
    const L = learnRef.current;
    if (s.learned >= REBUILD_AFTER && s.t - s.learnT > REBUILD_QUIET && L.rebuilds < MAX_REBUILDS) {
      L.rebuilds++;
      if (import.meta.env.DEV) console.info(`[town-batch] bangun ulang #${L.rebuilds}: ${s.learned} mesh berubah sejak dirakit`);
      teardown();
      st.current = { phase: 'wait', t: delay, lastCount: -1, stableFor: 0 };
      return;
    }

    // Isi baru yang banyak (mis. tahap siraman baru terbuka): bangun ulang.
    s.recountT -= delta;
    if (s.recountT <= 0) {
      s.recountT = 3;
      let count = 0;
      root.traverse((o) => {
        if (!OWN_NAMES.has(o.name)) count++;
      });
      if (count > s.builtCount + 150) {
        teardown();
        st.current = { phase: 'wait', t: delay, lastCount: -1, stableFor: 0 };
      }
    }
  }

  return <group ref={rootRef}>{children}</group>;
}
