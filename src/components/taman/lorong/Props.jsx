/**
 * Benda-benda kenangan di Lorong Pohon, dengan perilaku lama:
 * bangku tua (bisikan "Bangku kosong, masih menunggu."), ayunan dan
 * lonceng angin yang bergoyang saat disentuh, monumen batu di ujung
 * lorong, pohon tua tempat pulang ke Peta, burung hantu, kelinci, dan
 * siluet rusa jauh (r1; memudar saat didekati supaya tidak
 * ditembus).
 *
 * Badan bangku, ayunan, lonceng dan monumen dari Blender (lorong_props.py,
 * lewat BakedPropsProvider); gerak, klik dan ukiran tetap di sini. Selama
 * model belum siap atau gagal: versi kode.
 *
 * Semua klik mengabaikan lepas-seret (e.delta > 6 px), karena seret
 * dipakai untuk melihat sekeliling.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { benchGeometry } from '../kit/streetFurniture';
import { merge, place, roundedBox, taperedTube } from '../kit/geometry';
import { mixHex, paint, paintBy } from '../kit/paint';
import { townMaterial } from '../kit/materials';
import { useBakedProps } from '../kit/BakedProps';
import { getWind } from '../r1/utils';
import { DistantFigure, Owl, Rabbit } from '../r1/landmarks';
import { BENCH, BIG_TREE, CHIME, MONUMENT, SWING, groundY } from './layout';

const KEEP = ['position', 'normal', 'color'];
const FONT = '"Fraunces Variable", serif';
const DRAG = 6;
const ss = THREE.MathUtils.smoothstep;
const _c = new THREE.Color();

function clickable(onClick) {
  return {
    onClick: (e) => {
      e.stopPropagation();
      if (e.delta > DRAG) return;
      onClick?.();
    },
    onPointerOver: (e) => {
      e.stopPropagation();
      document.body.style.cursor = 'pointer';
    },
    onPointerOut: (e) => {
      e.stopPropagation();
      document.body.style.cursor = 'auto';
    },
  };
}

/** Kotak tak terlihat yang memperbesar area sentuh benda tipis. */
const HIT_MAT = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });

// ------------------------------------------------------------------ bangku
function Bench({ onClick, active }) {
  const mat = useMemo(() => townMaterial('#ffffff', { vertexColors: true, roughness: 0.9, amp: 0.22, dirt: 0.5, scale: 2.2, grime: 0.3 }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  // Dua daun kering di dudukan, seperti dulu.
  const leaves = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.05);
    shape.quadraticCurveTo(0.03, 0, 0, 0.05);
    shape.quadraticCurveTo(-0.03, 0, 0, -0.05);
    const a = new THREE.ShapeGeometry(shape, 4);
    a.rotateX(-Math.PI / 2);
    const b = a.clone();
    place(a, { p: [-0.28, 0.326, 0.02], r: [0, 0.7, 0] });
    place(b, { p: [0.18, 0.326, -0.05], r: [0, -1.1, 0] });
    return merge([paint(a, '#9c5f2c'), paint(b, '#7a4a26')], KEEP);
  }, []);
  useEffect(() => () => leaves.dispose(), [leaves]);
  const baked = useBakedProps();
  const y = groundY(BENCH.x, BENCH.z);
  return (
    <group position={[BENCH.x, y, BENCH.z]} rotation={[0, BENCH.rot, 0]}>
      <group scale={1.35} {...clickable(onClick)}>
        {baked ? (
          <mesh geometry={baked.geo.Bangku} material={baked.material} scale={1 / 1.35} castShadow receiveShadow />
        ) : (
          <>
            <mesh geometry={benchGeometry('aged')} material={mat} castShadow receiveShadow />
            <mesh geometry={leaves} material={mat} userData={{ noCast: true }} />
          </>
        )}
        {/* Kotak klik tak terlihat: celah antarbilah sandaran membuat klik sering meleset. */}
        <mesh position={[0, 0.36, -0.02]} material={HIT_MAT} userData={{ noShadow: true }}>
          <boxGeometry args={[1.3, 0.74, 0.46]} />
        </mesh>
      </group>
      {active && (
        <Html position={[0, 1.15, 0]} center occlude={false} zIndexRange={[30, 0]} style={{ pointerEvents: 'none' }}>
          <div
            className="whitespace-nowrap text-center"
            style={{
              fontFamily: FONT,
              fontStyle: 'italic',
              color: 'rgba(255,228,178,0.92)',
              fontSize: '15px',
              letterSpacing: '0.01em',
              textShadow: '0 0 10px rgba(0,0,0,0.75), 0 0 24px rgba(255,170,80,0.2)',
              animation: 'lorongBenchFade 5500ms ease-out forwards',
            }}
          >
            Bangku kosong, masih menunggu.
          </div>
          <style>{`
            @keyframes lorongBenchFade {
              0%   { opacity: 0; transform: translateY(6px); }
              12%  { opacity: 1; transform: translateY(0); }
              85%  { opacity: 1; transform: translateY(-2px); }
              100% { opacity: 0; transform: translateY(-8px); }
            }
          `}</style>
        </Html>
      )}
    </group>
  );
}

// ------------------------------------------------------------------ ayunan
const SEAT_Y = 0.6;

function Swing({ activeRef, onClick }) {
  const ref = useRef();
  const [px, py, pz] = SWING.pivot;
  const len = py - (groundY(px, pz) + SEAT_Y);
  const geo = useMemo(() => {
    const parts = [];
    for (const sx of [-0.17, 0.17]) {
      // Tali sedikit melengkung, simpul kecil di dahan dan di papan.
      const rope = taperedTube(
        [new THREE.Vector3(sx, 0, 0), new THREE.Vector3(sx * 1.02, -len * 0.5, 0.004), new THREE.Vector3(sx, -len + 0.03, 0)],
        0.011,
        0.011,
        { segments: 18, radial: 6, lump: 0.12 },
      );
      parts.push(paint(rope, '#8a7556'));
      parts.push(paint(place(new THREE.SphereGeometry(0.022, 8, 6), { p: [sx, -0.01, 0] }), '#6e5b42'));
      parts.push(paint(place(new THREE.SphereGeometry(0.02, 8, 6), { p: [sx, -len + 0.035, 0] }), '#6e5b42'));
    }
    const plank = roundedBox(0.46, 0.035, 0.17, 0.01);
    paintBy(plank, (x, yy, z) => mixHex('#6b4a30', '#57391f', 0.5 + 0.5 * Math.sin(x * 40 + z * 9)));
    parts.push(place(plank, { p: [0, -len, 0] }));
    return merge(parts, KEEP);
  }, [len]);
  useEffect(() => () => geo.dispose(), [geo]);
  const mat = useMemo(() => townMaterial('#ffffff', { vertexColors: true, roughness: 0.92, amp: 0.15, dirt: 0.35, scale: 3 }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  const windPhase = pz * 0.13 + 1.0;
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    const wind = getWind(t, windPhase);
    const dt = t - (activeRef?.current ?? -Infinity);
    let push = 0;
    if (dt >= 0 && dt < 3) {
      const u = dt / 3;
      push = Math.sin(dt * 4.4) * (1 - u) * Math.exp(-u * 1.2) * 0.6;
    }
    ref.current.rotation.x = wind.total * 0.06 + Math.sin(t * 0.6) * 0.03 + push;
  });
  const baked = useBakedProps();
  return (
    <group position={SWING.pivot}>
      <group ref={ref} {...clickable(onClick)}>
        <mesh geometry={baked ? baked.geo.Ayunan : geo} material={baked ? baked.material : mat} castShadow receiveShadow />
        <mesh position={[0, -len * 0.55, 0]} material={HIT_MAT} userData={{ noShadow: true }}>
          <boxGeometry args={[0.6, len * 1.05, 0.4]} />
        </mesh>
      </group>
    </group>
  );
}

// ------------------------------------------------------------ lonceng angin
const TUBE_LEN = [0.3, 0.25, 0.32, 0.27, 0.28];

function Chime({ activeRef, onClick }) {
  const ref = useRef();
  const geo = useMemo(() => {
    const wood = [];
    const metal = [];
    wood.push(paint(place(new THREE.CylinderGeometry(0.004, 0.004, 0.3, 4), { p: [0, -0.15, 0] }), '#7c6a50'));
    wood.push(paint(place(new THREE.CylinderGeometry(0.1, 0.1, 0.025, 16), { p: [0, -0.31, 0] }), '#4a3424'));
    TUBE_LEN.forEach((L, i) => {
      const a = (i / TUBE_LEN.length) * Math.PI * 2;
      const x = Math.cos(a) * 0.065;
      const z = Math.sin(a) * 0.065;
      wood.push(paint(place(new THREE.CylinderGeometry(0.0025, 0.0025, 0.12, 3), { p: [x, -0.38, z] }), '#7c6a50'));
      metal.push(paint(place(new THREE.CylinderGeometry(0.012, 0.012, L, 10, 1, false), { p: [x, -0.44 - L / 2, z] }), '#c9c6b8'));
    });
    wood.push(paint(place(new THREE.CylinderGeometry(0.0025, 0.0025, 0.32, 3), { p: [0, -0.47, 0] }), '#7c6a50'));
    wood.push(paint(place(new THREE.SphereGeometry(0.024, 10, 8), { p: [0, -0.6, 0] }), '#5a4530'));
    // Daun angin (sail) kecil di ujung tali tengah.
    wood.push(paint(place(roundedBox(0.07, 0.1, 0.006, 0.002), { p: [0, -0.7, 0] }), '#6b4a30'));
    return { wood: merge(wood, KEEP), metal: merge(metal, KEEP) };
  }, []);
  useEffect(
    () => () => {
      geo.wood.dispose();
      geo.metal.dispose();
    },
    [geo],
  );
  const mats = useMemo(
    () => ({
      wood: townMaterial('#ffffff', { vertexColors: true, roughness: 0.85, amp: 0.1, dirt: 0.2 }),
      metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.85 }),
    }),
    [],
  );
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  const windPhase = CHIME.pivot[2] * 0.13 + 2.0;
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    const wind = getWind(t, windPhase);
    const dt = t - (activeRef?.current ?? -Infinity);
    let bz = 0;
    let bx = 0;
    if (dt >= 0 && dt < 2) {
      const env = Math.exp(-(dt / 2) * 2.2);
      bz = Math.sin(dt * 8.0) * env * 0.18;
      bx = Math.sin(dt * 11.5) * env * 0.1;
    }
    ref.current.rotation.z = wind.total * 0.08 + bz;
    ref.current.rotation.x = wind.sway * 0.04 + bx;
  });
  const baked = useBakedProps();
  return (
    <group position={CHIME.pivot}>
      <group ref={ref} {...clickable(onClick)}>
        {baked ? (
          <mesh geometry={baked.geo.Lonceng} material={baked.material} castShadow />
        ) : (
          <>
            <mesh geometry={geo.wood} material={mats.wood} castShadow />
            <mesh geometry={geo.metal} material={mats.metal} castShadow />
          </>
        )}
        <mesh position={[0, -0.45, 0]} material={HIT_MAT} userData={{ noShadow: true }}>
          <boxGeometry args={[0.4, 0.8, 0.4]} />
        </mesh>
      </group>
    </group>
  );
}

// ----------------------------------------------------------------- monumen
function monumentGeometry() {
  const parts = [];
  parts.push(place(roundedBox(1.62, 0.22, 0.72, 0.035), { p: [0, 0.09, 0] }));
  parts.push(place(roundedBox(1.3, 0.16, 0.52, 0.03), { p: [0, 0.28, 0] }));
  // Lempeng berpuncak setengah lingkaran.
  const s = new THREE.Shape();
  s.moveTo(-0.5, 0);
  s.lineTo(0.5, 0);
  s.lineTo(0.5, 1.55);
  s.absarc(0, 1.55, 0.5, 0, Math.PI, false);
  s.lineTo(-0.5, 0);
  const slab = new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.022, bevelSegments: 2, curveSegments: 24 });
  slab.translate(0, 0.36, -0.09);
  slab.computeVertexNormals();
  parts.push(slab);
  for (const g of parts) {
    paintBy(g, (x, y, z, nx, ny) => {
      const n = Math.sin(x * 9.1 + y * 4.7) * Math.sin(z * 13.3 - y * 6.1);
      _c.set('#6f6a62').lerp(mixHex('#59554e', '#88837a', 0.5 + 0.5 * n), 0.6);
      // Lumut di permukaan atas dan kaki batu, noda air di bawah puncak.
      const moss = ss(ny, 0.55, 0.95) * 0.55 + (1 - ss(y, 0.05, 0.42)) * 0.5;
      _c.lerp(mixHex('#3f4f2a', '#56683a', 0.5 + 0.5 * n), Math.min(0.85, moss));
      const streak = ss(y, 1.2, 2.0) * (1 - Math.abs(ny)) * (0.5 + 0.5 * Math.sin(x * 31)) * 0.25;
      return _c.multiplyScalar(1 - streak);
    });
  }
  return merge(parts, KEEP);
}

/**
 * Ukiran di muka lempeng: teks digambar ke kanvas lalu ditempel sebagai
 * stiker tipis (bukan Html), jadi ikut cahaya, tertutup pohon, dan tidak
 * tembus terlihat dari belakang batu. Alur gelap + tepi bawah terang
 * memberi kesan dipahat.
 */
const ENGRAVE_LINES = ['Untuk yang menunggu', 'di ujung lorong'];
const ENGRAVE_W = 0.8;
const ENGRAVE_H = 0.35;

function engravingTexture() {
  const W = 1024;
  const H = Math.round((W * ENGRAVE_H) / ENGRAVE_W);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const draw = () => {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let size = 104;
    ctx.font = `italic 500 ${size}px ${FONT}`;
    const widest = Math.max(...ENGRAVE_LINES.map((t) => ctx.measureText(t).width));
    size = Math.min(size, Math.floor((size * W * 0.92) / widest));
    ctx.font = `italic 500 ${size}px ${FONT}`;
    ENGRAVE_LINES.forEach((t, i) => {
      const y = H * (0.3 + i * 0.42);
      ctx.fillStyle = 'rgba(232, 222, 200, 0.3)';
      ctx.fillText(t, W / 2, y + size * 0.045);
      ctx.fillStyle = 'rgba(22, 16, 11, 0.9)';
      ctx.fillText(t, W / 2, y);
    });
    tex.needsUpdate = true;
  };
  draw();
  document.fonts?.load(`italic 500 104px ${FONT}`).then(draw, () => {});
  return tex;
}

function Monument({ onClick }) {
  const geo = useMemo(() => monumentGeometry(), []);
  useEffect(() => () => geo.dispose(), [geo]);
  const mat = useMemo(() => townMaterial('#ffffff', { vertexColors: true, roughness: 0.94, amp: 0.24, dirt: 0.6, scale: 3.4, grime: 0.35 }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  const engrave = useMemo(() => {
    const map = engravingTexture();
    return {
      geo: new THREE.PlaneGeometry(ENGRAVE_W, ENGRAVE_H),
      mat: new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2 }),
    };
  }, []);
  useEffect(
    () => () => {
      engrave.geo.dispose();
      engrave.mat.map.dispose();
      engrave.mat.dispose();
    },
    [engrave],
  );
  const baked = useBakedProps();
  return (
    <group position={[MONUMENT.x, groundY(MONUMENT.x, MONUMENT.z) - 0.02, MONUMENT.z]} {...clickable(onClick)}>
      <mesh geometry={baked ? baked.geo.Monumen : geo} material={baked ? baked.material : mat} castShadow receiveShadow />
      <mesh geometry={engrave.geo} material={engrave.mat} position={[0, 1.6, 0.1135]} userData={{ noCast: true }} />
    </group>
  );
}

/** Saat sampai dekat monumen, momen monumen menyala sekali (diulang bila menjauh lalu kembali). */
function MonumentProximity({ onTrigger, enabled }) {
  const armed = useRef(true);
  useFrame((state) => {
    const c = state.camera.position;
    const d = Math.hypot(c.x - MONUMENT.x, c.z - MONUMENT.z);
    if (!enabled) return;
    if (armed.current && d < 4.2) {
      armed.current = false;
      onTrigger?.();
    } else if (!armed.current && d > 10) {
      armed.current = true;
    }
  });
  return null;
}

// ------------------------------------------------------------ pulang ke Peta
const RETURN_DIST = 3.4;

function ReturnPortal({ onTrigger, enabled }) {
  const fired = useRef(false);
  const hint = useRef();
  useFrame((state) => {
    const c = state.camera.position;
    const d = Math.hypot(c.x - BIG_TREE.x, c.z - BIG_TREE.z);
    // Petunjuk baru muncul setelah melewati monumen (tidak menimpa ukirannya).
    const past = 1 - ss(c.z, MONUMENT.z - 0.2, MONUMENT.z + 1.8);
    if (hint.current) hint.current.style.opacity = (0.85 * past * (1 - ss(d, 7, 10)) * ss(d, RETURN_DIST + 0.2, RETURN_DIST + 1.2)).toFixed(3);
    if (!enabled || fired.current) return;
    if (d < RETURN_DIST) {
      fired.current = true;
      onTrigger?.();
    }
  });
  return (
    <Html position={[BIG_TREE.x, 2.5, BIG_TREE.z + 2.0]} center occlude={false} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
      <div
        ref={hint}
        style={{
          fontFamily: FONT,
          fontStyle: 'italic',
          color: 'rgba(225,245,205,0.9)',
          fontSize: '13px',
          letterSpacing: '0.05em',
          textShadow: '0 0 12px rgba(0,0,0,0.8), 0 0 24px rgba(200,255,180,0.25)',
          whiteSpace: 'nowrap',
          opacity: 0,
        }}
      >
        dekati pohon ini untuk pulang
      </div>
    </Html>
  );
}

// ------------------------------------------------------ penghuni malam
function Owls({ perches, signatureEvent }) {
  // Bertengger di dahan pohon taman (setinggi 3–4 m), mata kuningnya
  // terlihat dari jalan; burung hantu r1 terlalu besar untuk setinggi mata.
  const spots = useMemo(() => {
    const out = [];
    for (const id of ['right-near', 'bench', 'left-far']) {
      const p = perches?.[id];
      if (p) out.push([p.x, p.y + 0.21, p.z]);
    }
    return out;
  }, [perches]);
  return spots.map((pos, i) => <Owl key={i} pos={pos} headPhase={i * 1.2} signatureEvent={signatureEvent} />);
}

const RABBITS = [
  { x: 1.85, z: -11.6, rot: Math.PI },
  { x: -2.5, z: -14.2, rot: 0.1 },
  { x: 2.3, z: -22.8, rot: Math.PI - 0.4 },
  { x: -2.0, z: -26.0, rot: 0.3 },
];

function Rabbits() {
  return RABBITS.map((r, i) => <Rabbit key={i} pos={[r.x, groundY(r.x, r.z), r.z]} rotY={r.rot} />);
}

const FIGURE_POS = new THREE.Vector3(0, 1, -34);

/** Siluet rusa r1; memudar saat didekati (tidak bisa ditembus). */
function FadingFigure({ signatureEvent }) {
  const ref = useRef();
  const mats = useRef(null);
  useFrame((state) => {
    const g = ref.current;
    if (!g) return;
    if (!mats.current) {
      const set = new Set();
      g.traverse((o) => {
        if (o.material) set.add(o.material);
      });
      mats.current = [...set];
    }
    // Berjalan setelah useFrame DistantFigure (anak berlangganan lebih dulu).
    const k = ss(state.camera.position.distanceTo(FIGURE_POS), 3.5, 9);
    g.visible = k > 0.01;
    for (const m of mats.current) m.opacity *= k;
  });
  return (
    <group ref={ref}>
      <DistantFigure signatureEvent={signatureEvent} />
    </group>
  );
}

export default function LorongProps({
  perches,
  signatureEvent,
  swingActiveRef,
  chimeActiveRef,
  benchActive,
  walkEnabled,
  onBenchClick,
  onSwingClick,
  onChimeClick,
  onMonumentTrigger,
  onReturnTrigger,
}) {
  return (
    <>
      <Bench onClick={onBenchClick} active={benchActive} />
      <Swing activeRef={swingActiveRef} onClick={onSwingClick} />
      <Chime activeRef={chimeActiveRef} onClick={onChimeClick} />
      <Monument onClick={onMonumentTrigger} />
      <MonumentProximity onTrigger={onMonumentTrigger} enabled={walkEnabled} />
      <ReturnPortal onTrigger={onReturnTrigger} enabled={walkEnabled} />
      <Owls perches={perches} signatureEvent={signatureEvent} />
      <Rabbits />
      <FadingFigure signatureEvent={signatureEvent} />
    </>
  );
}
