/**
 * Benda di tepi Telaga Harapan:
 * - Dermaga kayu lapuk: papan bercelah, balok, tiang berlumut di bawah
 *   garis air, dua tiang tambat di ujung.
 * - Jembatan lengkung merah (taikobashi) di atas anak sungai: dek papan
 *   mengikuti lengkung, balok sisi dan pagar vermilion, kepala tiang
 *   giboshi perunggu.
 * - Lentera batu kasuga di tepi (api kecil menyala hangat).
 * - Bangku menghadap kolam dengan termos dan cangkir yang tertinggal.
 * - Rak ema: papan harapan kayu bertali merah, coretan tangan pengunjung.
 * - Perahu kecil tertambat di dermaga, bergoyang pelan.
 *
 * Badan semua benda di atas dari Blender (scripts/blender/telaga_props.py,
 * lewat BakedPropsProvider): dermaga + tali di koordinat dunia, yang lain di
 * koordinat grupnya. Inti api lentera dan goyangan perahu tetap di sini.
 * Selama model belum siap atau gagal: versi kode.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { makeRng } from '../kit/rng';
import { merge, place, roundedBox, taperedTube } from '../kit/geometry';
import { mixHex, paint, paintBy } from '../kit/paint';
import { townMaterial } from '../kit/materials';
import { stoneLanternGeometries } from '../kit/stoneLantern';
import { benchGeometry } from '../kit/streetFurniture';
import { BakedPropsProvider, useBakedProps } from '../kit/BakedProps';
import { BENCH, BRIDGE, DOCK, EMA_RACK, ROWBOAT, STONE_LANTERNS, WATER_Y, bridgeDeckY, groundY } from './layout';

const KEEP = ['position', 'normal', 'color'];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const _c = new THREE.Color();
const _d = new THREE.Color();

// --------------------------------------------------------------- dermaga
function dockGeometry() {
  const rng = makeRng(61);
  const wood = [];
  const posts = [];
  const { x, zLand, zEnd, half, deckY } = DOCK;
  for (let z = zEnd + 0.07; z < zLand; z += 0.152) {
    const g = roundedBox(half * 2 + (rng() - 0.5) * 0.05, 0.042, 0.138, 0.012);
    // Kayu lapuk: abu kecoklatan, ujung dermaga lebih gelap (sering basah).
    const wet = THREE.MathUtils.smoothstep(z, zEnd + 1.2, zEnd);
    _c.copy(mixHex('#857158', '#a08b6c', rng())).lerp(_d.set('#5f5141'), wet * 0.45);
    paint(g, _c);
    place(g, {
      p: [x + (rng() - 0.5) * 0.03, deckY - 0.021 + (rng() - 0.5) * 0.006, z],
      r: [(rng() - 0.5) * 0.012, (rng() - 0.5) * 0.025, (rng() - 0.5) * 0.014],
    });
    wood.push(g);
  }
  const len = zLand - zEnd;
  for (const sx of [-1, 1]) {
    wood.push(paint(place(roundedBox(0.09, 0.16, len, 0.02), { p: [x + sx * (half - 0.15), deckY - 0.122, zEnd + len / 2] }), '#5c4b39'));
  }
  for (let z = zEnd + 0.1; z < zLand - 0.3; z += 1.55) {
    const end = z < zEnd + 0.2;
    for (const sx of [-1, 1]) {
      const px = x + sx * (half + 0.03);
      const bed = Math.min(groundY(px, z), deckY - 0.3);
      const top = deckY + (end ? 0.55 : 0.03);
      const h = top - bed + 0.25;
      const g = new THREE.CylinderGeometry(0.072, 0.085, h, 10, 6);
      place(g, { p: [px, bed - 0.25 + h / 2, z] });
      paintBy(g, (vx, vy) => {
        _c.set('#6f5e4a').lerp(_d.set('#8a7860'), 0.5 + 0.5 * Math.sin(vy * 13 + vx * 40));
        // Lumut hijau gelap di bawah air, pita basah di garis air.
        if (vy < WATER_Y + 0.08) _c.lerp(_d.set('#33402a'), THREE.MathUtils.smoothstep(vy, WATER_Y + 0.08, WATER_Y - 0.15));
        return _c;
      });
      posts.push(g);
      if (end) {
        // Tali tambat melingkar di tiang ujung.
        const coil = new THREE.TorusGeometry(0.095, 0.014, 6, 16);
        coil.rotateX(Math.PI / 2);
        // place() menggeser geometri di tempat: clone dulu supaya lilitan kedua tidak ikut tergeser dua kali.
        posts.push(paint(place(coil.clone(), { p: [px, deckY + 0.36, z] }), '#b59c6e'));
        posts.push(paint(place(coil, { p: [px, deckY + 0.39, z] }), '#a88f62'));
      }
    }
  }
  return { wood: merge(wood, KEEP), posts: merge(posts, KEEP) };
}

// --------------------------------------------------------------- jembatan
function bridgeGeometry() {
  const rng = makeRng(83);
  const { length: L, width: W, rise } = BRIDGE;
  const red = [];
  const wood = [];
  const metal = [];
  const n = 26;
  for (let i = 0; i < n; i++) {
    const s = -L / 2 + (i + 0.5) * (L / n);
    const ang = Math.atan((-8 * rise * s) / (L * L));
    const g = roundedBox(L / n - 0.014, 0.045, W - 0.02, 0.01);
    paint(g, mixHex('#5a4535', '#6f5743', rng()));
    place(g, { p: [s, bridgeDeckY(s) - 0.023, 0], r: [0, 0, ang] });
    wood.push(g);
  }
  const deckAt = (s) => bridgeDeckY(THREE.MathUtils.clamp(s, -L / 2, L / 2));
  const giboshi = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0),
      new THREE.Vector2(0.05, 0),
      new THREE.Vector2(0.058, 0.03),
      new THREE.Vector2(0.05, 0.07),
      new THREE.Vector2(0.026, 0.11),
      new THREE.Vector2(0.008, 0.15),
      new THREE.Vector2(0.0, 0.175),
    ],
    12,
  );
  for (const sz of [-1, 1]) {
    // Balok sisi melengkung di bawah tepi dek.
    const beam = [];
    for (let k = 0; k <= 14; k++) {
      const s = -L / 2 - 0.08 + (k / 14) * (L + 0.16);
      beam.push(V(s, deckAt(s) - 0.1, sz * (W / 2 + 0.01)));
    }
    red.push(paint(taperedTube(beam, 0.075, 0.075, { segments: 28, radial: 6, lump: 0 }), '#a32e27'));
    // Tiang pagar dan dua palang mengikuti lengkung.
    const posts = 7;
    const top = [];
    const mid = [];
    for (let k = 0; k < posts; k++) {
      const s = -L / 2 + 0.1 + (k * (L - 0.2)) / (posts - 1);
      const y = bridgeDeckY(s);
      const zz = sz * (W / 2 - 0.045);
      red.push(paint(place(roundedBox(0.07, 0.84, 0.07, 0.014), { p: [s, y + 0.4, zz] }), '#b3362c'));
      top.push(V(s, y + 0.8, zz));
      mid.push(V(s, y + 0.42, zz));
      if (k === 0 || k === posts - 1) metal.push(paint(place(giboshi.clone(), { p: [s, y + 0.82, zz] }), '#8b7b48'));
    }
    red.push(paint(taperedTube(top, 0.034, 0.034, { segments: 24, radial: 6, lump: 0 }), '#b9382d'));
    red.push(paint(taperedTube(mid, 0.022, 0.022, { segments: 24, radial: 5, lump: 0 }), '#a9332a'));
    // Tiang penyangga di dasar sungai.
    for (const s of [-1.05, 1.05]) {
      const wx = BRIDGE.x + BRIDGE.span[0] * s;
      const wz = BRIDGE.z + BRIDGE.span[1] * s;
      const bed = groundY(wx, wz);
      const h = deckAt(s) - 0.12 - bed + 0.2;
      const g = new THREE.CylinderGeometry(0.075, 0.09, h, 9, 4);
      place(g, { p: [s, bed - 0.2 + h / 2, sz * (W / 2 - 0.12)] });
      paintBy(g, (vx, vy) => (vy < WATER_Y + 0.05 ? _c.set('#2f3527') : _c.set('#4e3c2e')));
      wood.push(g);
    }
  }
  giboshi.dispose();
  return { red: merge(red, KEEP), wood: merge(wood, KEEP), metal: merge(metal, KEEP) };
}

// ------------------------------------------------------------------ ema
function emaGeometry() {
  const rng = makeRng(97);
  const wood = [];
  const plaques = [];
  for (const sx of [-1, 1]) wood.push(paint(place(roundedBox(0.09, 1.72, 0.09, 0.016), { p: [sx * 0.86, 0.86, 0] }), '#6a4930'));
  for (const y of [0.84, 1.24]) wood.push(paint(place(roundedBox(1.84, 0.05, 0.05, 0.012), { p: [0, y, 0] }), '#6a4930'));
  wood.push(paint(place(roundedBox(2.1, 0.08, 0.12, 0.02), { p: [0, 1.67, 0] }), '#573b27'));
  for (const sz of [-1, 1]) {
    wood.push(paint(place(roundedBox(2.3, 0.026, 0.36, 0.008), { p: [0, 1.79, sz * 0.15], r: [sz * 0.42, 0, 0] }), '#46321f'));
  }
  wood.push(paint(place(roundedBox(2.34, 0.05, 0.05, 0.012), { p: [0, 1.86, 0] }), '#3c2a1a'));
  const w = 0.15;
  const h = 0.105;
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(w / 2, h * 0.68);
  shape.lineTo(0, h);
  shape.lineTo(-w / 2, h * 0.68);
  shape.closePath();
  const plaqueBase = new THREE.ExtrudeGeometry(shape, { depth: 0.008, bevelEnabled: false });
  plaqueBase.translate(0, -h - 0.018, -0.004);
  for (const railY of [0.84, 1.24]) {
    for (const side of [-1, 1]) {
      for (let px = -0.78; px <= 0.78; px += 0.105 + rng() * 0.03) {
        if (rng() < 0.12) continue;
        const g = plaqueBase.clone();
        const tone = mixHex('#c9a272', '#dcb98a', rng()).clone();
        const seed = rng() * 100;
        // Coretan tangan: garis-garis tinta tipis di muka depan.
        paintBy(g, (x, y, z, nx, ny, nz) => {
          _c.copy(tone);
          if (nz > 0.5) {
            const ink = Math.sin(x * 160 + seed) * Math.sin(y * 95 + seed * 0.7);
            if (ink > 0.55 && y < -0.035 && y > -0.11) _c.set('#3a2a1c');
          }
          return _c;
        });
        place(g, {
          p: [px, railY, side * 0.034],
          r: [(rng() - 0.5) * 0.12, side > 0 ? 0 : Math.PI, (rng() - 0.5) * 0.18],
        });
        plaques.push(g);
        plaques.push(paint(place(new THREE.CylinderGeometry(0.003, 0.003, 0.03, 4), { p: [px, railY - 0.012, side * 0.034] }), '#c0392b'));
      }
    }
  }
  plaqueBase.dispose();
  return { wood: merge(wood, KEEP), plaques: merge(plaques, KEEP) };
}

// ----------------------------------------------------------------- perahu
function rowboatGeometry() {
  const L = 2.5;
  const B = 0.92;
  const D = 0.36;
  const T = 0.024;
  const nx = 20;
  const nphi = 12;
  const halfW = (x) => {
    const u = THREE.MathUtils.clamp(x / (L / 2), -1, 1);
    if (u >= 0) return (B / 2) * Math.pow(Math.max(0, 1 - u * u), 0.55);
    return (B / 2) * (0.6 + 0.4 * Math.pow(Math.max(0, 1 - u * u), 0.5));
  };
  const sheer = (x) => D + 0.07 * Math.pow(x / (L / 2), 2);
  const shell = (inset, flip) => {
    const pos = [];
    const idx = [];
    for (let i = 0; i <= nx; i++) {
      const x = -L / 2 + (i / nx) * L;
      const w = Math.max(0, halfW(x) - inset);
      const top = sheer(x);
      for (let j = 0; j <= nphi; j++) {
        const phi = -Math.PI / 2 + (j / nphi) * Math.PI;
        pos.push(x, inset + (top - inset) * (1 - Math.cos(phi)), w * Math.sin(phi));
      }
    }
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < nphi; j++) {
        const a = i * (nphi + 1) + j;
        const b = a + nphi + 1;
        if (flip) idx.push(a, a + 1, b, a + 1, b + 1, b);
        else idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const outer = paintBy(shell(0, false), (x, y) => {
    _c.set('#3d6c76');
    if (y < 0.13) _c.set('#6b3a2a');
    if (y > sheer(x) - 0.075 && y < sheer(x) - 0.04) _c.set('#e8e2d2');
    return _c;
  });
  const inner = paintBy(shell(T, true), (x, y) => _c.set('#9b7a52').lerp(_d.set('#b08d60'), 0.5 + 0.5 * Math.sin(y * 60)));
  const parts = [outer, inner];
  // Papan buritan (transom).
  const sternW = halfW(-L / 2);
  const tr = new THREE.Shape();
  for (let j = 0; j <= nphi; j++) {
    const phi = -Math.PI / 2 + (j / nphi) * Math.PI;
    const px = sternW * Math.sin(phi);
    const py = sheer(-L / 2) * (1 - Math.cos(phi));
    if (j === 0) tr.moveTo(px, py);
    else tr.lineTo(px, py);
  }
  tr.closePath();
  const transom = new THREE.ShapeGeometry(tr);
  transom.rotateY(-Math.PI / 2);
  parts.push(paint(place(transom, { p: [-L / 2, 0, 0] }), '#3d6c76'));
  // Bibir atas, dua papan duduk, dua dayung.
  for (const sz of [-1, 1]) {
    const rim = [];
    for (let i = 0; i <= nx; i++) {
      const x = -L / 2 + (i / nx) * L * 0.995;
      rim.push(V(x, sheer(x) + 0.008, sz * Math.max(0.01, halfW(x) - T / 2)));
    }
    parts.push(paint(taperedTube(rim, 0.02, 0.02, { segments: 30, radial: 5, lump: 0 }), '#7a5c3c'));
  }
  for (const sx of [-0.5, 0.32]) {
    parts.push(paint(place(roundedBox(0.2, 0.026, (halfW(sx) - T) * 2, 0.008), { p: [sx, 0.25, 0] }), '#8d6d47'));
  }
  for (const sz of [-1, 1]) {
    const oar = [
      place(new THREE.CylinderGeometry(0.017, 0.017, 1.8, 6), { r: [0, 0, Math.PI / 2] }),
      place(roundedBox(0.42, 0.012, 0.13, 0.004), { p: [0.98, 0, 0] }),
    ];
    const g = paint(merge(oar, ['position', 'normal']), '#a78354');
    place(g, { p: [-0.05, 0.29, sz * 0.17], r: [0, sz * 0.08, sz * 0.05] });
    parts.push(g);
  }
  return merge(parts, KEEP);
}

function Rowboat({ material, bakedGeo }) {
  const ownGeo = useMemo(() => rowboatGeometry(), []);
  const geo = bakedGeo || ownGeo;
  useEffect(() => () => ownGeo.dispose(), [ownGeo]);
  const ref = useRef();
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (!ref.current) return;
    ref.current.position.y = WATER_Y - 0.11 + Math.sin(t * 0.8) * 0.012;
    ref.current.rotation.set(Math.sin(t * 0.6 + 0.4) * 0.025, Math.PI / 2 + ROWBOAT.rot + Math.sin(t * 0.17) * 0.02, Math.sin(t * 0.5 + 1.1) * 0.012);
  });
  return (
    <group ref={ref} position={[ROWBOAT.x, WATER_Y - 0.11, ROWBOAT.z]} rotation={[0, Math.PI / 2 + ROWBOAT.rot, 0]}>
      <mesh geometry={geo} material={material} castShadow receiveShadow />
    </group>
  );
}

/** Tali dari tiang ujung dermaga ke haluan perahu (melengkung karena berat). */
function mooringRope() {
  const a = V(DOCK.x + DOCK.half + 0.03, DOCK.deckY + 0.4, DOCK.zEnd + 0.1);
  const b = V(ROWBOAT.x - 0.06, WATER_Y + 0.25, ROWBOAT.z - 1.12);
  const mid = a.clone().lerp(b, 0.5).add(V(0, -0.22, 0));
  return paint(taperedTube([a, a.clone().lerp(mid, 0.6), mid, mid.clone().lerp(b, 0.5), b], 0.011, 0.011, { segments: 16, radial: 5, lump: 0 }), '#b59c6e');
}

// ---------------------------------------------------------------- bangku
function benchExtras() {
  const parts = [];
  // Termos dan cangkir yang tertinggal di ujung bangku.
  const seat = 0.465;
  parts.push(paint(place(new THREE.CylinderGeometry(0.045, 0.045, 0.27, 14), { p: [0.62, seat + 0.135, 0.04] }), '#2f5d73'));
  parts.push(paint(place(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 14), { p: [0.62, seat + 0.3, 0.04] }), '#d8d2c4'));
  parts.push(paint(place(new THREE.CylinderGeometry(0.036, 0.03, 0.08, 12), { p: [0.48, seat + 0.04, 0.09] }), '#efe8da'));
  return merge(parts, KEEP);
}

function TelagaPropsInner() {
  const baked = useBakedProps();
  const g = baked?.geo;
  const bm = baked?.material;
  const data = useMemo(() => {
    const dock = dockGeometry();
    const bridge = bridgeGeometry();
    const ema = emaGeometry();
    return { dock, bridge, ema, rope: mooringRope(), benchExtras: benchExtras() };
  }, []);
  useEffect(
    () => () => {
      for (const v of Object.values(data)) {
        if (v?.isBufferGeometry) v.dispose();
        else Object.values(v).forEach((g) => g.dispose());
      }
    },
    [data],
  );
  const mats = useMemo(
    () => ({
      wood: townMaterial('#ffffff', { vertexColors: true, roughness: 0.9, amp: 0.26, dirt: 0.45, scale: 2.4, grime: 0.3 }),
      red: townMaterial('#ffffff', { vertexColors: true, roughness: 0.5, amp: 0.12, dirt: 0.32, scale: 1.8, grime: 0.35 }),
      metal: townMaterial('#ffffff', { vertexColors: true, roughness: 0.42, metalness: 0.65, amp: 0.15, dirt: 0.4 }),
      boat: townMaterial('#ffffff', { vertexColors: true, roughness: 0.62, side: THREE.DoubleSide, amp: 0.18, dirt: 0.35, scale: 2 }),
      plain: townMaterial('#ffffff', { vertexColors: true, roughness: 0.5, amp: 0.06, dirt: 0.1 }),
      stone: townMaterial('#8e887d', { roughness: 0.94, amp: 0.28, dirt: 0.55, scale: 1.8, grime: 0.4 }),
      roof: townMaterial('#7b766c', { roughness: 0.95, amp: 0.28, dirt: 0.6, scale: 1.8 }),
      flame: new THREE.MeshStandardMaterial({ color: '#3b2a18', emissive: '#ffae5c', emissiveIntensity: 2.2, roughness: 0.8 }),
    }),
    [],
  );
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  const lantern = stoneLanternGeometries();
  const bench = benchGeometry('aged');
  return (
    <group>
      {g ? (
        <mesh geometry={g.Dermaga} material={bm} castShadow receiveShadow />
      ) : (
        <>
          <mesh geometry={data.dock.wood} material={mats.wood} castShadow receiveShadow />
          <mesh geometry={data.dock.posts} material={mats.wood} castShadow receiveShadow />
          <mesh geometry={data.rope} material={mats.plain} />
        </>
      )}
      <group position={[BRIDGE.x, 0, BRIDGE.z]} rotation={[0, BRIDGE.rotY, 0]}>
        {g ? (
          <mesh geometry={g.Jembatan} material={bm} castShadow receiveShadow />
        ) : (
          <>
            <mesh geometry={data.bridge.red} material={mats.red} castShadow receiveShadow />
            <mesh geometry={data.bridge.wood} material={mats.wood} castShadow receiveShadow />
            <mesh geometry={data.bridge.metal} material={mats.metal} castShadow />
          </>
        )}
      </group>
      {STONE_LANTERNS.map((l, i) => (
        <group key={i} position={[l.x, groundY(l.x, l.z) - 0.03, l.z]} rotation={[0, l.rot, 0]} scale={1.25}>
          {g ? (
            <mesh geometry={g.Lentera} material={bm} scale={1 / 1.25} castShadow receiveShadow />
          ) : (
            <>
              <mesh geometry={lantern.stone} material={mats.stone} castShadow receiveShadow />
              <mesh geometry={lantern.roof} material={mats.roof} castShadow receiveShadow />
            </>
          )}
          <mesh geometry={lantern.glow} material={mats.flame} />
        </group>
      ))}
      <group position={[BENCH.x, groundY(BENCH.x, BENCH.z) - 0.02, BENCH.z]} rotation={[0, BENCH.rot, 0]}>
        {g ? (
          <mesh geometry={g.Bangku} material={bm} castShadow receiveShadow />
        ) : (
          <>
            <mesh geometry={bench} material={mats.wood} scale={1.45} castShadow receiveShadow />
            <mesh geometry={data.benchExtras} material={mats.plain} castShadow />
          </>
        )}
      </group>
      <group position={[EMA_RACK.x, groundY(EMA_RACK.x, EMA_RACK.z) - 0.03, EMA_RACK.z]} rotation={[0, EMA_RACK.rot, 0]}>
        {g ? (
          <mesh geometry={g.Ema} material={bm} castShadow receiveShadow />
        ) : (
          <>
            <mesh geometry={data.ema.wood} material={mats.wood} castShadow receiveShadow />
            <mesh geometry={data.ema.plaques} material={mats.wood} castShadow receiveShadow />
          </>
        )}
      </group>
      <Rowboat material={g ? bm : mats.boat} bakedGeo={g?.Perahu} />
    </group>
  );
}

export default function TelagaProps() {
  return (
    <BakedPropsProvider name="telaga-props">
      <TelagaPropsInner />
    </BakedPropsProvider>
  );
}
