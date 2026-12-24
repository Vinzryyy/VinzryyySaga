/**
 * Adegan "Tetap Menyala" di Pulau Langit Biru (jejakLangit.js): api kecil di
 * tangan pengunjung, tiang lampu yang ikut menyala, sinar mercusuar yang
 * berputar, dan perahu cadik yang menjawabnya dari laut. Tanpa lampu
 * sungguhan. "Jeda animasi": sinar diam, ceritanya tetap bisa dijalani.
 */
import React, { useContext, useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { isMotionOff } from '../../../../lib/motionPref';
import { nightOf, townHour } from '../dayClock';
import { kabari } from '../walk/jelajah';
import { PetaWalkContext } from '../walk/context';
import { WATER_Y } from '../tanah';
import { JamCerita, Pendar, Penuntun, SOFT, ayem, bahanSinar, belumMalam, detak, useCerita } from './ceritaBersama';
import { BALKON, JUMLAH_PERAHU, LANGKAH_LANGIT, MERCU, PERAHU, TIANG_API, api, bawaApi, getLangit, lampuMercu, lewatLangit, malamLangit, rawatApi, sampaiLangit, setLangit, subscribeLangit, telapakLangit } from './jejakLangit';
import { setSorot } from './jejakSorot';
import { ISLAND_BY_ID, linimasaGroundY, railDist } from './layout';
import { LAMPU_PERAHU, perahuCadik } from './perahuCadik';

const I = ISLAND_BY_ID.langit;
const halus = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));

// ------------------------------------------------------------ api di tangan

const lentera = () => {
  const B = [
    new THREE.CylinderGeometry(0.05, 0.056, 0.018, 16).translate(0, -0.062, 0),
    new THREE.CylinderGeometry(0.016, 0.056, 0.035, 16).translate(0, 0.075, 0),
    new THREE.CylinderGeometry(0.018, 0.018, 0.012, 12).translate(0, 0.096, 0),
    new THREE.TorusGeometry(0.034, 0.0035, 6, 20).translate(0, 0.132, 0),
  ];
  for (let i = 0; i < 4; i++) {
    const a = (i + 0.5) * (Math.PI / 2);
    B.push(new THREE.CylinderGeometry(0.0035, 0.0035, 0.12, 6).translate(Math.cos(a) * 0.045, 0, Math.sin(a) * 0.045));
  }
  return mergeGeometries(B);
};
const NYALA_VS = `varying vec2 vU; uniform float uT, uM; void main() { vU = uv; vec3 p = position;
  p.x += uv.y * uv.y * (0.018 * sin(uT * 7.0 + uv.y * 4.0) + uM * 0.05); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`;
const NYALA_FS = `varying vec2 vU; void main() { vec2 q = vec2((vU.x - 0.5) * 2.0, vU.y); float w = 0.62 * pow(clamp(1.0 - q.y, 0.0, 1.0), 0.65) * smoothstep(0.0, 0.16, q.y);
  float a = smoothstep(w, w * 0.45, abs(q.x)); float inti = smoothstep(w * 0.55, 0.0, abs(q.x)) * (1.0 - q.y);
  gl_FragColor = vec4(mix(vec3(1.0, 0.42, 0.1), vec3(1.0, 0.92, 0.62), inti) * a * 1.3, a);
  #include <colorspace_fragment>
}`;
const bahanNyala = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uM: { value: 0 } }, vertexShader: NYALA_VS, fragmentShader: NYALA_FS });

function ApiDiTangan() {
  const g = useRef(null);
  const nyala = useRef(null);
  const st = useRef({ x: null, z: null, laju: 0, fase: 0, angin: 0, kabar: 0 });
  const terang = useRef(new Float32Array([1]));
  const [geo, mat, api3] = useMemo(() => [lentera(), new THREE.MeshStandardMaterial({ color: '#6e5228', roughness: 0.42, metalness: 0.75, emissive: '#2a1808' }), bahanNyala()], []);
  const pendar = useMemo(() => [{ p: [0, 0, 0], w: '#ff9a4a', u: 0.11 }], []);
  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
    api3.dispose();
  }, [geo, mat, api3]);
  useEffect(() => {
    api.k = 1;
  }, []);
  useFrame(({ camera, clock }, delta) => {
    const s = st.current;
    const dt = Math.min(delta, 0.1);
    const { x, z } = camera.position;
    const d = s.x === null ? 0 : Math.hypot(x - s.x, z - s.z);
    s.x = x;
    s.z = z;
    s.laju = halus(s.laju, d > 0.6 ? 0 : d / Math.max(dt, 0.001), 6, dt);
    s.fase += d * 5.2;
    // Angin laut: satu embusan tiap sembilan detik.
    const u = clock.elapsedTime % 9;
    const angin = isMotionOff() ? 0 : Math.min(1, Math.max(0, Math.min(u - 5.4, 8.2 - u) * 1.6));
    const k = rawatApi(dt, s.laju, angin);
    s.kabar = Math.max(0, s.kabar - dt);
    if (k < 0.42 && s.kabar <= 0) {
      s.kabar = 45;
      kabari('Apinya mengecil', 'Berhenti sebentar. Sesudah anginnya lewat, ia membesar lagi.');
    }
    const G = g.current;
    G.position.copy(camera.position);
    G.quaternion.copy(camera.quaternion);
    const sempit = camera.aspect < 1 ? 0.6 : 1;
    // Dekat ke mata (di dalam jarak badan), supaya tidak menembus tembok.
    G.translateX(0.088 * sempit + 0.002 * Math.sin(s.fase));
    G.translateY(-0.074 + 0.0025 * Math.abs(Math.cos(s.fase)));
    G.translateZ(-0.2);
    G.rotateZ(0.05 * Math.sin(s.fase * 0.5) + 0.1 * angin);
    const kedip = isMotionOff() ? 1 : 0.94 + 0.06 * Math.sin(clock.elapsedTime * 13);
    nyala.current.scale.set(0.4 + 0.6 * k, (0.35 + 0.75 * k) * kedip, 1);
    api3.uniforms.uT.value = detak(clock);
    api3.uniforms.uM.value = angin;
    terang.current[0] = (0.12 + 0.5 * k) * kedip;
  });
  return (
    <group ref={g} userData={SOFT} scale={0.33}>
      <mesh geometry={geo} material={mat} userData={SOFT} raycast={ayem} />
      <group ref={nyala} position={[0, -0.05, 0]}>
        <mesh material={api3} position={[0, 0.045, 0]} userData={SOFT} raycast={ayem} renderOrder={4}>
          <planeGeometry args={[0.062, 0.1, 4, 10]} />
        </mesh>
      </group>
      <Pendar titik={pendar} terang={terang} />
    </group>
  );
}

// ------------------------------------------------------------ tiang lampu perhentian

const tiangBatu = () =>
  mergeGeometries([
    new THREE.CylinderGeometry(0.1, 0.13, 0.07, 8).translate(0, 0.035, 0),
    new THREE.CylinderGeometry(0.045, 0.06, 0.36, 8).translate(0, 0.24, 0),
    new THREE.CylinderGeometry(0.1, 0.07, 0.04, 8).translate(0, 0.44, 0),
    ...[0, 1, 2, 3].map((i) => new THREE.CylinderGeometry(0.012, 0.012, 0.12, 6).translate(Math.cos(i * 1.571 + 0.785) * 0.075, 0.52, Math.sin(i * 1.571 + 0.785) * 0.075)),
    new THREE.ConeGeometry(0.15, 0.09, 8).translate(0, 0.625, 0),
    new THREE.SphereGeometry(0.022, 8, 6).translate(0, 0.68, 0),
  ]);
const K_TIANG = new THREE.Vector3(0.8, 0.88, 0.8);
function TiangApi() {
  const S = useSyncExternalStore(subscribeLangit, getLangit);
  const ref = useRef(null);
  const [geo, mat] = useMemo(() => [tiangBatu(), new THREE.MeshStandardMaterial({ color: '#6f6b62', roughness: 0.92 })], []);
  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
  }, [geo, mat]);
  const letak = useMemo(() => TIANG_API.map(([x, z]) => [x, Math.max(0, linimasaGroundY(x, z) ?? 0), z]), []);
  const titik = useMemo(() => letak.map(([x, y, z]) => ({ p: [x, y + 0.46, z], w: '#ffb066', u: 0.6 })), [letak]);
  const terang = useRef(new Float32Array(TIANG_API.length));
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    letak.forEach(([x, y, z], i) => ref.current.setMatrixAt(i, m.makeRotationY(i * 0.7).scale(K_TIANG).setPosition(x, y, z)));
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [letak]);
  useFrame(({ clock }, dt) => {
    const t = detak(clock);
    TIANG_API.forEach(([, , id], i) => {
      const mau = lewatLangit(id, S) ? 0.72 + 0.06 * Math.sin(t * 5 + i * 2) : 0;
      terang.current[i] = halus(terang.current[i], mau, 3, dt);
    });
  });
  return (
    <>
      <instancedMesh ref={ref} args={[geo, mat, letak.length]} castShadow receiveShadow />
      <Pendar titik={titik} terang={terang} />
    </>
  );
}

// ------------------------------------------------------------ perahu dan sinar

const SINAR_GEO = new THREE.CylinderGeometry(1, 0.05, 1, 24, 1, true).translate(0, 0.5, 0);
const PANTUL_GEO = new THREE.PlaneGeometry(1, 1, 1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
function Perahu({ dekat }) {
  const S = useSyncExternalStore(subscribeLangit, getLangit);
  const ref = useRef(null);
  const pantul = useRef([]);
  const [geo, mat, kilau] = useMemo(
    () => [
      perahuCadik(),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: THREE.DoubleSide }),
      PERAHU.map(
        () =>
          new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            uniforms: { uK: { value: 0 }, uT: { value: 0 } },
            vertexShader: 'varying vec2 vU; void main() { vU = vec2(position.x * 2.0, position.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
            fragmentShader: `uniform float uK, uT; varying vec2 vU; void main() { float g = 0.55 + 0.45 * sin(vU.y * 46.0 - uT * 2.6 + sin(vU.x * 5.0 + vU.y * 19.0) * 1.6);
              float a = uK * g * pow(max(0.0, 1.0 - abs(vU.x + 0.16 * sin(vU.y * 24.0 + uT))), 2.0) * pow(max(0.0, 1.0 - vU.y), 1.3); gl_FragColor = vec4(vec3(1.0, 0.66, 0.3) * a, a); }`,
          }),
      ),
    ],
    [],
  );
  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
    kilau.forEach((m) => m.dispose());
  }, [geo, mat, kilau]);
  const titik = useMemo(
    () => PERAHU.map(([x, z, r, s]) => ({ p: [x + Math.sin(r) * LAMPU_PERAHU[2] * s, WATER_Y + LAMPU_PERAHU[1] * s, z + Math.cos(r) * LAMPU_PERAHU[2] * s], w: '#ffb45e', u: 1.5 })),
    [],
  );
  const terang = useRef(new Float32Array(PERAHU.length));
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock, camera }, dt) => {
    const t = detak(clock);
    const malam = nightOf(townHour());
    PERAHU.forEach(([x, z, r, s], i) => {
      o.position.set(x, WATER_Y + 0.02 + 0.035 * Math.sin(t * 0.9 + i * 1.7), z);
      o.rotation.set(0.035 * Math.sin(t * 0.8 + i), r + 0.05 * Math.sin(t * 0.21 + i), 0.05 * Math.sin(t * 1.05 + i * 2.3), 'YXZ');
      o.scale.setScalar(s);
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
      const mau = i < S.perahu ? 0.3 + 0.7 * malam : 0;
      terang.current[i] = halus(terang.current[i], mau, 2.4, dt);
      const P = pantul.current[i];
      P.visible = terang.current[i] > 0.02;
      P.rotation.y = Math.atan2(camera.position.x - x, camera.position.z - z);
      kilau[i].uniforms.uK.value = terang.current[i] * 0.6 * malam;
      kilau[i].uniforms.uT.value = t;
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh ref={ref} args={[geo, mat, PERAHU.length]} frustumCulled={false} userData={SOFT} raycast={ayem} />
      {PERAHU.map(([x, z], i) => (
        <mesh key={x} ref={(m) => (pantul.current[i] = m)} geometry={PANTUL_GEO} material={kilau[i]} position={[x, WATER_Y + 0.03, z]} scale={[0.75, 1, 4.6]} userData={SOFT} raycast={ayem} visible={false} />
      ))}
      {dekat && <Pendar titik={titik} terang={terang} />}
    </>
  );
}

const LAMPU = [MERCU.x, 2.41, MERCU.z];
function SinarMercusuar() {
  const S = useSyncExternalStore(subscribeLangit, getLangit);
  const g = useRef(null);
  const mat = useMemo(() => bahanSinar('#ffe9bd', 0.5, 1.15), []);
  useEffect(() => () => mat.dispose(), [mat]);
  const titik = useMemo(() => [{ p: LAMPU, w: '#ffdca0', u: 2.1 }], []);
  const terang = useRef(new Float32Array(1));
  useFrame(({ clock }, dt) => {
    const u = mat.uniforms.uK;
    u.value = halus(u.value, lampuMercu(S) ? 0.18 + 0.82 * nightOf(townHour()) : 0, 1.2, dt);
    g.current.visible = u.value > 0.01;
    g.current.rotation.y = 2.1 - detak(clock) * 0.42;
    terang.current[0] = u.value * 0.7;
  });
  return (
    <>
      <group ref={g} position={LAMPU} visible={false}>
        {[0, Math.PI].map((r) => (
          <group key={r} rotation={[0, r, 0]}>
            <mesh geometry={SINAR_GEO} material={mat} rotation={[Math.PI / 2 + 0.05, 0, 0]} scale={[1.25, 19, 1.25]} userData={SOFT} raycast={ayem} />
          </group>
        ))}
      </group>
      <Pendar titik={titik} terang={terang} />
    </>
  );
}

// ------------------------------------------------------------ cerita

const NADA = [392, 440, 523, 587, 659, 784, 880];
const pusat = { x: I.x, z: I.z };
export function CeritaLangit() {
  const S = useSyncExternalStore(subscribeLangit, getLangit);
  const telapak = useMemo(() => telapakLangit(), []);
  const jeda = useRef(0);
  const [dekat] = useCerita({
    id: 'langit', pusat, tinggi: 3, langkah: LANGKAH_LANGIT, get: getLangit, set: setLangit, sampai: sampaiLangit,
    tiap(x, y, z, dt, play) {
      const naik = y > BALKON.y - 0.3 && Math.hypot(x - BALKON.x, z - BALKON.z) < 0.4;
      if (naik !== getLangit().naik) setLangit({ naik });
      const s = getLangit();
      if (!naik || !lewatLangit('puncak') || s.teks || s.perahu >= JUMLAH_PERAHU) {
        jeda.current = 0.8;
        return;
      }
      jeda.current -= dt;
      if (jeda.current > 0) return;
      jeda.current = 1.25;
      const [px, pz] = PERAHU[s.perahu];
      play('angklung', x + (px - x) * 0.2, 1, z + (pz - z) * 0.2, NADA[s.perahu], 0.8);
      setLangit({ perahu: s.perahu + 1 });
    },
    tiba(T, play) {
      if (T.id === 'tiba') setSorot({ usai: true, teks: null }); // jam malam Sorot dikembalikan dulu
      if (T.id === 'api') setTimeout(() => kabari('Api kecil di tanganmu', 'Berjalanlah pelan saat anginnya kencang.'), 2600);
      if (T.id === 'puncak') {
        play('gong', MERCU.x, 2, MERCU.z, 'gong', 0.8);
      } else if (bawaApi()) play('angklung', T.x, 0.5, T.z, 523, 0.6);
    },
  });
  // Turun dari menara setelah perahunya menjawab: diingatkan jalan pulangnya.
  useEffect(() => {
    if (lewatLangit('jawab') && !S.usai && S.naik) kabari('Tekan Berdiri untuk turun', 'Ikuti jejaknya kembali ke stasiun.', true);
  }, [S.at, S.naik, S.usai]);
  return (
    <group userData={SOFT}>
      <Perahu dekat={dekat} />
      <SinarMercusuar />
      <TiangApi />
      {dekat && (
        <>
          <Penuntun at={S.at} langkah={LANGKAH_LANGIT} telapak={telapak} tutup={S.naik} />
          {bawaApi(S) && <ApiSaatJalan />}
          <JamCerita aktif={malamLangit(S)} jam={19.7} perlu={belumMalam} set={setLangit} diam />
        </>
      )}
    </group>
  );
}
/** Api hanya tampak saat berjalan kaki, bukan dari kamera peta atau kereta. */
function ApiSaatJalan() {
  const jalan = useContext(PetaWalkContext);
  const g = useRef(null);
  useFrame(({ camera: { position: p } }) => {
    if (g.current) g.current.visible = p.y < 2 && railDist(p.x, p.z) > 0.6;
  });
  return jalan ? (
    <group ref={g}>
      <ApiDiTangan />
    </group>
  ) : null;
}
