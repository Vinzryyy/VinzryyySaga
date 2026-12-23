/**
 * Warga yang tinggal di satu ruangan (Aula r6, Panggung r5, ...). Sosok
 * dari figureKit yang sama dengan warga di Peta, berdiri di tempatnya sendiri (tidak
 * berjalan). Klik = ia menoleh, melambai, lalu gelembung teks muncul;
 * klik lagi untuk kalimat berikutnya. Gelembung menutup sendiri kalau
 * didiamkan.
 *
 * Props: spec (figureKit), at [x, z], face [x, z] (yang ia pandangi saat
 * diam), height (meter), idle ('read' | 'behind' | 'sit' | 'sitread', dengan seat =
 * tinggi dudukan dalam meter), lines() -> string[]
 * (dibaca saat percakapan dimulai), onDone (percakapan selesai).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { createFigure, disposeFigure, figureMaterial } from './figureKit';
import { poseBreath, poseHandsBehind, poseLook, poseNod, poseRead, poseReset, poseWave } from './figureMotion';
import { gayaCocok, pilihGaya, poseDuduk } from './figureDuduk';
import { isMotionOff } from '../../../lib/motionPref';

const AUTO_CLOSE_MS = 9000;
const _v = new THREE.Vector3();
const smooth = (a, b, k) => a + (b - a) * k;

export default function WargaBicara(props) {
  return props.spec ? <WargaSosok {...props} /> : <Bicara {...props} top={props.height} />;
}

/** Warga dengan sosok figureKit. */
function WargaSosok({ spec, height = 1.65, ...rest }) {
  const material = useMemo(() => figureMaterial(), []);
  const fig = useMemo(() => createFigure(spec, material), [spec, material]);
  useEffect(() => () => disposeFigure(fig), [fig]);
  useEffect(() => () => material.dispose(), [material]);
  const scale = height / (fig.m.headY + fig.m.hs);
  return <Bicara {...rest} fig={fig} scale={scale} top={(fig.m.headY + fig.m.hs) * scale} />;
}

/**
 * Hitbox + gelembung percakapan. Tanpa `fig` (mis. maskot yang badannya
 * ikut model Blender) hanya gelembungnya yang muncul.
 */
/** Hanya satu gelembung terbuka: warga yang mulai bicara menutup yang lain. */
const speakers = new Set();

/**
 * Di ruangan orbit: putaran otomatis kamera berhenti selama ada warga yang
 * sedang bicara, supaya wargamu tidak bergeser keluar layar. Pasang di
 * dalam Canvas, sesudah <OrbitControls makeDefault autoRotate /> (atau beri
 * controlsRef kalau kontrolnya tidak makeDefault).
 */
export function JedaPutarSaatBicara({ controlsRef }) {
  const defaultControls = useThree((s) => s.controls);
  const saved = useRef(null); // nilai autoRotate sebelum jeda; null = tidak sedang jeda
  useFrame(() => {
    const controls = controlsRef?.current || defaultControls;
    if (!controls || !('autoRotate' in controls)) return;
    const talking = speakers.size > 0;
    if (talking && saved.current === null) {
      saved.current = controls.autoRotate;
      controls.autoRotate = false;
    } else if (!talking && saved.current !== null) {
      controls.autoRotate = saved.current;
      saved.current = null;
    }
  });
  return null;
}

const JARI = typeof window !== 'undefined' && !!window.matchMedia?.('(hover: none) and (pointer: coarse)').matches;
const KETUK = JARI ? 'ketuk' : 'klik';
const _g = new THREE.Vector3();
/**
 * Letak gelembung di mode jalan: tetap utuh di layar walau orangnya dekat
 * sekali, di bawah tombol atas dan di atas ajakan bawah.
 */
function dalamLayar(el, camera, size) {
  _g.setFromMatrixPosition(el.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
  // Di samping atau di belakang pandangan: menempel di tepi layar sisi orangnya.
  const samping = _g.z > -0.05 && Math.sign(_g.x);
  _g.applyMatrix4(camera.projectionMatrix);
  const x = samping ? (samping > 0 ? size.width : 0) : (_g.x * 0.5 + 0.5) * size.width;
  const y = samping ? size.height * 0.4 : (0.5 - _g.y * 0.5) * size.height;
  const tepi = Math.min(146, size.width / 2);
  return [Math.min(size.width - tepi, Math.max(tepi, x)), Math.min(size.height - 130, Math.max(size.height < 480 ? 74 : 112, y))];
}

/** Gelembung teks di atas kepala; tanpa `line` hanya nama dan ajakan menyapa. */
export function Gelembung({ name, line, more, y, bubble }) {
  return (
    <Html position={[0, y, 0]} center distanceFactor={bubble || undefined} {...(bubble ? null : { calculatePosition: dalamLayar })} occlude={false} style={{ pointerEvents: 'none' }} zIndexRange={[40, 0]}>
      <div
        role="status"
        aria-live="polite"
        style={{
          background: 'rgba(28, 22, 20, 0.95)',
          color: '#f4e2c4',
          padding: line ? '9px 13px' : '5px 10px',
          borderRadius: 10,
          border: '1px solid rgba(232, 160, 120, 0.45)',
          fontSize: line ? 15 : 12,
          fontFamily: '"Plus Jakarta Sans Variable", sans-serif',
          width: line ? 260 : 'auto',
          whiteSpace: line ? 'normal' : 'nowrap',
          lineHeight: 1.4,
          textAlign: 'left',
          boxShadow: '0 6px 20px rgba(0,0,0,0.5)',
        }}
      >
        <div style={{ fontSize: 10, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#e8a078', marginBottom: line ? 3 : 0 }}>
          {name}
        </div>
        {line && <div>{line}</div>}
        {line && (
          <div style={{ marginTop: 5, fontSize: 10, opacity: 0.55, textAlign: 'right' }}>{more ? `${KETUK} untuk lanjut ›` : `${KETUK} untuk menutup`}</div>
        )}
        {!line && <div style={{ fontSize: 11, opacity: 0.7 }}>{KETUK} untuk menyapa</div>}
      </div>
    </Html>
  );
}

function Bicara({ name, at, face, idle = 'behind', seat = 0.45, lines, onDone, fig, scale = 1, top: fullTop, base = 0, radius = 0.32, bubble = 9 }) {
  // Yang duduk lebih pendek: gelembung + hitbox ikut turun.
  const top = idle === 'sit' || idle === 'sitread' ? fullTop * 0.74 : fullTop;
  const yaw = Math.atan2(face[0] - at[0], face[1] - at[1]);
  const camera = useThree((s) => s.camera);
  const group = useRef();
  const st = useRef({ talk: 0, wave: 0, waveT: 99, look: 0 });
  const [talk, setTalk] = useState(null); // { list, i }
  const [hover, setHover] = useState(false);
  const timer = useRef(0);
  const seed = useMemo(() => (at[0] * 7.3 + at[1] * 3.1) % 6.28, [at]);

  const close = () => {
    setTalk(null);
    onDone?.();
  };
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });
  useEffect(() => {
    if (!talk) return undefined;
    const me = () => closeRef.current();
    speakers.add(me);
    return () => speakers.delete(me);
  }, [talk]);
  // Gelembung menutup sendiri kalau didiamkan.
  useEffect(() => {
    if (!talk) return undefined;
    clearTimeout(timer.current);
    timer.current = setTimeout(close, AUTO_CLOSE_MS);
    return () => clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [talk]);

  const onClick = (e) => {
    e.stopPropagation();
    if (!talk) {
      st.current.waveT = 0;
      for (const other of [...speakers]) other();
      setTalk({ list: lines(), i: 0 });
    } else if (talk.i + 1 < talk.list.length) {
      setTalk({ ...talk, i: talk.i + 1 });
    } else {
      close();
    }
  };

  useEffect(() => {
    if (!hover) return undefined;
    document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hover]);

  useFrame((state, dt) => {
    if (!fig) return;
    const s = st.current;
    const still = isMotionOff();
    const t = still ? 0 : state.clock.elapsedTime;
    const k = Math.min(1, dt * 4);
    s.talk = smooth(s.talk, talk ? 1 : 0, k);
    s.waveT += dt;
    // Melambai sekali di awal percakapan (~1,4 s).
    const waving = s.waveT < 1.4 && !still;
    s.wave = smooth(s.wave, waving ? 1 : 0, Math.min(1, dt * 6));

    poseReset(fig);
    const sitting = idle === 'sit' || idle === 'sitread';
    if (sitting) {
      const d = (s.duduk ??= { gaya: null, sisi: 1, ganti: 0 });
      pilihGaya(d, idle === 'sit' ? gayaCocok(fig.s, true) : ['pangku'], t, Math.random);
      poseDuduk(fig, 1, { gaya: d.gaya, sisi: d.sisi, seatH: seat / scale, t, seed });
    }
    poseBreath(fig, t, seed, 1, !sitting);
    const work = 1 - s.wave;
    if (idle === 'sit') {
      /* tangan sudah di pangkuan (poseDuduk) */
    } else if (idle === 'read' || idle === 'sitread') poseRead(fig, t, work * (1 - 0.35 * s.talk));
    else poseHandsBehind(fig, work);
    if (s.wave > 0.01) {
      if (idle === 'read' || idle === 'sitread') poseNod(fig, s.waveT, s.wave);
      else poseWave(fig, s.waveT, s.wave);
    }
    // Saat bicara menoleh ke kamera (dibatasi leher), saat diam ke sasarannya.
    if (group.current) {
      group.current.getWorldPosition(_v);
      const toCam = Math.atan2(camera.position.x - _v.x, camera.position.z - _v.z) - yaw;
      const rel = Math.atan2(Math.sin(toCam), Math.cos(toCam));
      s.look = smooth(s.look, talk ? THREE.MathUtils.clamp(rel, -1.1, 1.1) : 0, k);
      poseLook(fig, s.look, talk ? -0.08 : 0, 1);
    }
  });

  const line = talk ? talk.list[talk.i] : null;
  const more = talk && talk.i + 1 < talk.list.length;
  return (
    <group ref={group} position={[at[0], base, at[1]]} rotation={[0, yaw, 0]}>
      {fig && (
        <group scale={scale}>
          <primitive object={fig.mesh} />
        </group>
      )}
      {/* Hitbox klik (raycast SkinnedMesh dimatikan di figureKit). */}
      <mesh
        position={[0, top / 2, 0]}
        onClick={onClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHover(true);
        }}
        onPointerOut={() => setHover(false)}
        userData={{ noShadow: true }}
      >
        <cylinderGeometry args={[radius, radius, top, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {(line || hover) && <Gelembung name={name} line={line} more={more} y={top + 0.35} bubble={bubble} />}
    </group>
  );
}
