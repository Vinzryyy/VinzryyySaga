/**
 * Yang hidup di Rumah Nenek: pemandangan berlapis di balik jendela, gorden yang
 * melambai, debu cahaya, uap teh, jam dinding, radio, dan tutup kaleng biskuit.
 * Semuanya diam bila pengunjung menjeda animasi.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../lib/motionPref';
import { makeRng } from '../kit/rng';
import { townHour } from '../peta/dayClock';
import { FOTO, JAM, KALENDER, RUANG } from './rumahNenek';

const noRay = { raycast: () => null };
const lembut = (t) => t * t * (3 - 2 * t);

// ------------------------------------------------------------ pemandangan

const PALET = {
  siang: { atas: '#4fa8e0', bawah: '#e2f4fb', awan: 'rgba(255,255,255,.9)', jauh: '#a9d3c4', bukit: '#8cc48a', dekat: '#73b356', rumput: '#7fbd58', pohon: ['#4d9440', '#64ab4a', '#7fc05c'], bunga: ['#f4a9bd', '#f9c4d1', '#fde0e6'], batang: '#80573a', pagar: '#fff6e4', pagarBawah: '#d9d3b4', kuntum: ['#ffffff', '#f4a9bd', '#f2b03c'], sari: '#f7c948', gerbang: '#d8513f' },
  sore: { atas: '#f08f5e', bawah: '#ffe7ae', awan: 'rgba(255,226,196,.85)', jauh: '#dfae98', bukit: '#c4a670', dekat: '#a3a554', rumput: '#a9ab58', pohon: ['#6d8a3c', '#8a9c46', '#a9ae56'], bunga: ['#f2a08e', '#f8b9a0', '#fdd6b8'], batang: '#6f4630', pagar: '#ffe2bd', pagarBawah: '#cfa27c', kuntum: ['#ffeeda', '#ef9d8c', '#eda23c'], sari: '#f2bb48', gerbang: '#c8452f' },
  malam: { atas: '#131f45', bawah: '#40548a', awan: 'rgba(110,130,180,.35)', jauh: '#33486e', bukit: '#29405a', dekat: '#22394a', rumput: '#22394a', pohon: ['#1d3536', '#24403d', '#2b4a45'], bunga: ['#5d5678', '#6c6487', '#7a7295'], batang: '#2a2430', pagar: '#6d7898', pagarBawah: '#3f4a69', kuntum: ['#8e97b8', '#75688f', '#6f6a80'], sari: '#a09a80', gerbang: '#7a3b40' },
};
export const suasanaJam = (jam) => (jam < 5.6 || jam >= 18.4 ? 'malam' : jam >= 15.8 ? 'sore' : 'siang');
export function kanvas(w, h, lukis) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  lukis(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
/** Bulatan bertumpuk dengan sisi terang di kiri atas: rumpun daun atau awan. */
function rumpun(g, rng, x, y, r, warna, n = 34) {
  for (let k = 0; k < n; k++) {
    const u = k / n;
    const a = rng() * 6.283;
    const d = Math.sqrt(rng()) * r;
    g.fillStyle = warna[Math.min(warna.length - 1, Math.floor(u * warna.length))];
    g.beginPath();
    g.arc(x + Math.cos(a) * d * 1.12 - u * r * 0.16, y + Math.sin(a) * d * 0.82 - u * r * 0.2, r * (0.42 - 0.24 * u), 0, 6.3);
    g.fill();
  }
}
function lapisJauh(P, malam, gerbang = true) {
  return kanvas(2048, 800, (g) => {
    const rng = makeRng(12);
    const l = g.createLinearGradient(0, 0, 0, 560);
    l.addColorStop(0, P.atas);
    l.addColorStop(1, P.bawah);
    g.fillStyle = l;
    g.fillRect(0, 0, 2048, 800);
    if (malam) {
      for (let i = 0; i < 150; i++) {
        g.fillStyle = `rgba(255,244,214,${0.35 + rng() * 0.6})`;
        g.beginPath();
        g.arc(rng() * 2048, rng() * 430, 0.8 + rng() * 1.5, 0, 6.3);
        g.fill();
      }
      g.fillStyle = '#fff2cc';
      g.beginPath();
      g.arc(1240, 190, 38, 0, 6.3);
      g.fill();
    }
    g.filter = 'blur(5px)';
    for (const [x, y, s] of [[330, 220, 1.2], [830, 130, 0.9], [1190, 290, 0.8], [1640, 180, 1.3]])
      for (let k = 0; k < 9; k++) {
        const u = (k / 8) * 2 - 1;
        g.fillStyle = P.awan;
        g.beginPath();
        g.ellipse(x + u * 105 * s, y - (1 - u * u) * 24 * s, 46 * s, (17 + 19 * (1 - u * u)) * s, 0, 0, 6.3);
        g.fill();
      }
    g.filter = 'none';
    const bukit = (y, a, f, warna) => {
      const b = g.createLinearGradient(0, y - a, 0, y + 170);
      b.addColorStop(0, warna);
      b.addColorStop(1, P.dekat);
      g.fillStyle = b;
      g.beginPath();
      g.moveTo(0, 800);
      for (let x = 0; x <= 2048; x += 8) g.lineTo(x, y - a * (0.7 * Math.sin(x * f + y) + 0.3 * Math.sin(x * f * 2.7)));
      g.lineTo(2048, 800);
      g.fill();
    };
    bukit(500, 52, 0.0032, P.jauh);
    bukit(556, 34, 0.0041, P.bukit);
    // Gerbang di kejauhan, sama dengan yang digambar anak-anak.
    g.strokeStyle = P.gerbang;
    g.lineCap = 'round';
    const garis = (x0, y0, x1, y1, w) => {
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
    };
    if (gerbang) {
      garis(972, 548, 978, 424, 15);
      garis(1090, 548, 1084, 424, 15);
      garis(940, 416, 1122, 416, 17);
      garis(958, 454, 1104, 454, 11);
    }
    for (let i = 0; i < 34; i++) {
      const x = i * 62 + rng() * 34;
      if (Math.abs(x - 1031) < 105) continue;
      rumpun(g, rng, x, 556 + rng() * 26, 21 + rng() * 11, rng() < 0.22 ? P.bunga : P.pohon, 16);
    }
    g.fillStyle = P.dekat;
    g.fillRect(0, 600, 2048, 200);
  });
}
function lapisPohon(P) {
  return kanvas(2048, 820, (g) => {
    const rng = makeRng(41);
    for (const [x, r, bunga] of [[150, 118, 0], [470, 100, 1], [745, 84, 0], [1400, 122, 1], [1810, 112, 0]]) {
      const y = 780;
      g.fillStyle = P.batang;
      g.beginPath();
      g.moveTo(x - 20, y);
      g.quadraticCurveTo(x - 8, y - r, x - 11, y - r * 2.1);
      g.lineTo(x + 11, y - r * 2.1);
      g.quadraticCurveTo(x + 9, y - r, x + 22, y);
      g.fill();
      for (const s of [-1, 1]) {
        g.lineWidth = 9;
        g.strokeStyle = P.batang;
        g.beginPath();
        g.moveTo(x, y - r * 1.5);
        g.quadraticCurveTo(x + s * r * 0.2, y - r * 2, x + s * r * 0.6, y - r * 2.3);
        g.stroke();
      }
      const W = bunga ? P.bunga : P.pohon;
      rumpun(g, rng, x - r * 0.55, y - r * 2.35, r * 0.72, W, 60);
      rumpun(g, rng, x + r * 0.6, y - r * 2.4, r * 0.7, W, 60);
      rumpun(g, rng, x, y - r * 2.95, r * 0.85, W, 90);
    }
  });
}
/** Pohon kampung dengan bangku melingkar, dilihat dari jendela rumah tetangga. */
function lapisKampung(P, malam) {
  return kanvas(2048, 820, (g) => {
    const rng = makeRng(58);
    // Rumah di seberang; jendelanya menyala saat gelap.
    for (const [x, w, atap] of [[250, 330, '#c4674a'], [1530, 360, '#7f98a8']]) {
      g.fillStyle = malam ? '#55597a' : '#fbe9c8';
      g.fillRect(x, 520, w, 262);
      g.fillStyle = malam ? '#3a3550' : atap;
      g.beginPath();
      g.moveTo(x - 46, 530);
      g.lineTo(x + w * 0.24, 386);
      g.lineTo(x + w * 0.76, 386);
      g.lineTo(x + w + 46, 530);
      g.fill();
      for (const u of [0.16, 0.62]) {
        g.fillStyle = malam ? '#ffd98a' : '#a9cfdc';
        g.fillRect(x + w * u, 582, w * 0.22, 84);
        g.strokeStyle = malam ? '#3a3550' : '#94643f';
        g.lineWidth = 8;
        g.strokeRect(x + w * u, 582, w * 0.22, 84);
      }
      g.fillStyle = malam ? '#3a3550' : '#94643f';
      g.fillRect(x + w * 0.42, 640, w * 0.15, 142);
    }
    const x = 1010;
    g.fillStyle = P.batang;
    g.beginPath();
    g.moveTo(x - 66, 790);
    g.quadraticCurveTo(x - 30, 640, x - 36, 380);
    g.lineTo(x + 36, 380);
    g.quadraticCurveTo(x + 32, 640, x + 70, 790);
    g.fill();
    for (const [dx, dy, r, n] of [[-210, 330, 150, 100], [215, 320, 150, 100], [-90, 220, 165, 120], [110, 210, 160, 120], [0, 300, 150, 90]]) rumpun(g, rng, x + dx, dy, r, P.pohon, n);
    // Bangku melingkar, kosong.
    g.fillStyle = malam ? '#4a4258' : '#a8703f';
    for (const dx of [-190, -70, 70, 178]) g.fillRect(x + dx - 9, 712, 18, 74);
    g.fillStyle = malam ? '#5d5470' : '#c98f58';
    g.beginPath();
    g.ellipse(x, 706, 232, 30, 0, 0, 6.3);
    g.fill();
    g.fillStyle = malam ? '#4a4258' : '#a8703f';
    g.beginPath();
    g.ellipse(x, 712, 232, 30, 0, 0, Math.PI);
    g.fill();
  });
}
function lapisKebun(P) {
  return kanvas(2048, 420, (g) => {
    const rng = makeRng(77);
    // Pagar kayu putih.
    const cat = g.createLinearGradient(0, 80, 0, 400);
    cat.addColorStop(0, P.pagar);
    cat.addColorStop(1, P.pagarBawah);
    g.fillStyle = P.pagarBawah;
    g.fillRect(0, 150, 2048, 17);
    g.fillRect(0, 262, 2048, 17);
    for (let x = 12; x < 2048; x += 58) {
      g.fillStyle = P.pagarBawah;
      g.fillRect(x + 26, 106, 7, 294);
      g.fillStyle = cat;
      g.beginPath();
      g.moveTo(x, 400);
      g.lineTo(x, 104);
      g.lineTo(x + 15, 82);
      g.lineTo(x + 30, 104);
      g.lineTo(x + 30, 400);
      g.fill();
    }
    g.lineCap = 'round';
    for (let i = 0; i < 620; i++) {
      const x = rng() * 2048;
      const h = 70 + rng() * 130;
      g.strokeStyle = P.pohon[Math.floor(rng() * 3)];
      g.lineWidth = 3 + rng() * 3;
      g.beginPath();
      g.moveTo(x, 420);
      g.quadraticCurveTo(x, 420 - h * 0.6, x + (rng() - 0.5) * 46, 420 - h);
      g.stroke();
    }
    for (let i = 0; i < 78; i++) {
      const x = rng() * 2048;
      const y = 190 + rng() * 150;
      const r = 8 + rng() * 6;
      g.fillStyle = P.kuntum[i % 3];
      for (let k = 0; k < 6; k++) {
        g.beginPath();
        g.arc(x + Math.cos(k * 1.047) * r, y + Math.sin(k * 1.047) * r, r * 0.68, 0, 6.3);
        g.fill();
      }
      g.fillStyle = i % 3 === 2 ? P.batang : P.sari;
      g.beginPath();
      g.arc(x, y, r * 0.55, 0, 6.3);
      g.fill();
    }
  });
}
const KELOPAK = new THREE.CircleGeometry(0.026, 7).scale(1, 0.68, 1);
const N_KELOPAK = 22;
const _o = new THREE.Object3D();
function Kelopak({ warna }) {
  const ref = useRef(null);
  const asal = useMemo(() => {
    const rng = makeRng(5);
    return Array.from({ length: N_KELOPAK }, () => ({ x: -3.5 - rng() * 1.6, z: -3 + rng() * 6, f: rng() * 9, v: 0.16 + rng() * 0.12 }));
  }, []);
  useFrame(({ clock }) => {
    const t = isMotionOff() ? 4 : clock.elapsedTime;
    asal.forEach((k, i) => {
      const s = (t * k.v + k.f) % 3;
      _o.position.set(k.x + 0.12 * Math.sin(t + k.f), 3 - s, k.z + 0.35 * s + 0.16 * Math.sin(t * 0.8 + k.f * 2));
      _o.rotation.set(t * 0.9 + k.f, Math.PI / 2 + t * 0.6, k.f);
      _o.updateMatrix();
      ref.current.setMatrixAt(i, _o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[KELOPAK, undefined, N_KELOPAK]} frustumCulled={false} {...noRay}>
      <meshBasicMaterial color={warna} side={THREE.DoubleSide} />
    </instancedMesh>
  );
}
/** Tiga lapis pada jarak berbeda, jadi pemandangannya bergeser saat kamu berjalan. */
export function Pemandangan({ suasana, kampung = false }) {
  const P = PALET[suasana];
  const T = useMemo(() => [lapisJauh(P, suasana === 'malam', !kampung), kampung ? lapisKampung(P, suasana === 'malam') : lapisPohon(P), lapisKebun(P)], [P, suasana, kampung]);
  useEffect(() => () => T.forEach((t) => t.dispose()), [T]);
  const L = (t, x, y, w, h, alpha) => (
    <mesh position={[x, y, -0.3]} rotation={[0, Math.PI / 2, 0]} renderOrder={alpha ? 1 : 0} {...noRay}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial map={t} transparent={alpha} alphaTest={alpha ? 0.04 : 0} />
    </mesh>
  );
  return (
    <>
      {L(T[0], -13, 2.9, 34, 13.3, false)}
      <mesh position={[-8, -0.15, -0.3]} rotation={[-Math.PI / 2, 0, 0]} {...noRay}>
        <planeGeometry args={[10, 34]} />
        <meshBasicMaterial color={P.rumput} />
      </mesh>
      {L(T[1], -7.6, 1.55, 16, 6.4, true)}
      {L(T[2], -4.5, 0.42, 9.6, 1.97, true)}
      <Kelopak warna={P.bunga[1]} />
    </>
  );
}

// ------------------------------------------------------------ gorden, debu, uap

/** Kain kembang; bagian di bawah ikatannya melambai pelan, hanya ke arah ruangan. */
export function Gorden({ geo, map }) {
  const [material, pola] = useMemo(() => {
    const t = kembang();
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.9, side: THREE.DoubleSide });
    m.userData.t = { value: 0 };
    m.onBeforeCompile = (s) => {
      s.uniforms.uT = m.userData.t;
      s.vertexShader = `uniform float uT;\n${s.vertexShader}`.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float turun = smoothstep(1.22, 0.63, transformed.y);
        transformed.x += turun * 0.055 * (0.5 + 0.5 * sin(uT * 1.1 + transformed.z * 2.6)) + turun * 0.008 * sin(uT * 2.3 + transformed.z * 21.0);
        transformed.z += turun * 0.016 * sin(uT * 0.8 + transformed.y * 3.0);`,
      );
    };
    pakaiPola(m, t, 'vPola.zy / 0.3');
    return [m, t];
  }, [map]);
  useEffect(
    () => () => {
      material.dispose();
      pola.dispose();
    },
    [material, pola],
  );
  const ref = useRef(null);
  useFrame((_, dt) => {
    if (!isMotionOff()) ref.current.material.userData.t.value += Math.min(dt, 0.05);
  });
  return <mesh ref={ref} geometry={geo} material={material} castShadow receiveShadow {...noRay} />;
}

const bulat = (() => {
  let t = null;
  return () => {
    t ??= kanvas(64, 64, (g) => {
      const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, 'rgba(255,255,255,1)');
      r.addColorStop(0.5, 'rgba(255,255,255,.35)');
      r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 64, 64);
    });
    return t;
  };
})();
/** Debu yang terlihat di jalur cahaya jendela. */
export function Debu() {
  const ref = useRef(null);
  const geo = useMemo(() => {
    const rng = makeRng(31);
    const p = new Float32Array(70 * 3);
    for (let i = 0; i < 70; i++) {
      const d = rng();
      p.set([-2.4 + d * 2.3, 0.45 + rng() * 1.1 + (1 - d) * 0.7, -1.3 + rng() * 2.1], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    return g;
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame(({ clock }) => {
    if (isMotionOff()) return;
    const t = clock.elapsedTime;
    ref.current.position.set(0.09 * Math.sin(t * 0.11), 0.09 * Math.sin(t * 0.17), 0.14 * Math.sin(t * 0.07));
  });
  return (
    <points ref={ref} geometry={geo} {...noRay}>
      <pointsMaterial map={bulat()} color="#fff0c8" size={0.016} transparent opacity={0.6} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}
/** Uap tipis di atas cangkir. */
export function Uap({ at, seed = 0 }) {
  const ref = useRef(null);
  useFrame(({ clock }) => {
    const t = isMotionOff() ? 1.4 : clock.elapsedTime;
    ref.current.children.forEach((s, i) => {
      const u = (t * 0.26 + i / 4 + seed * 0.13) % 1;
      s.position.set(0.016 * Math.sin(u * 5 + i + seed + t * 0.4), u * 0.2, 0.012 * Math.cos(u * 4 + i * 2));
      s.scale.set(0.035 + u * 0.055, 0.06 + u * 0.075, 1);
      s.material.opacity = 0.34 * Math.sin(Math.PI * u) ** 1.3;
    });
  });
  return (
    <group ref={ref} position={at}>
      {[0, 1, 2, 3].map((i) => (
        <sprite key={i} {...noRay}>
          <spriteMaterial map={bulat()} transparent depthWrite={false} color="#fffaf0" />
        </sprite>
      ))}
    </group>
  );
}

// ------------------------------------------------------------ jam, radio, kaleng

/** Jam bandul menunjukkan jam kota. */
export function Jam() {
  const pendek = useRef(null);
  const panjang = useRef(null);
  const bandul = useRef(null);
  useFrame(({ clock }) => {
    const j = townHour();
    // Dilihat dari depan (+z), searah jarum jam = putaran negatif.
    pendek.current.rotation.z = -(j / 12) * Math.PI * 2;
    panjang.current.rotation.z = -(j % 1) * Math.PI * 2;
    bandul.current.rotation.z = isMotionOff() ? 0 : 0.2 * Math.sin(clock.elapsedTime * Math.PI);
  });
  const jarum = (ref, p, l, z) => (
    <group ref={ref} position={[0, 0, z]}>
      <mesh position={[0, p * 0.4, 0]} {...noRay}>
        <boxGeometry args={[l, p, 0.003]} />
        <meshStandardMaterial color="#3a2a20" roughness={0.6} />
      </mesh>
    </group>
  );
  const emas = <meshStandardMaterial color="#e0ae4c" roughness={0.35} metalness={0.3} />;
  return (
    <group position={[JAM.x, JAM.y, RUANG.z0]}>
      <group position={[0, 0.225, 0.114]}>
        {Array.from({ length: 12 }, (_, i) => (
          <mesh key={i} position={[Math.sin((i * Math.PI) / 6) * 0.094, Math.cos((i * Math.PI) / 6) * 0.094, 0]} rotation={[0, 0, (-i * Math.PI) / 6]} {...noRay}>
            <boxGeometry args={[i % 3 ? 0.004 : 0.008, i % 3 ? 0.01 : 0.02, 0.002]} />
            <meshStandardMaterial color="#6b4028" roughness={0.6} />
          </mesh>
        ))}
        {jarum(pendek, 0.062, 0.009, 0.004)}
        {jarum(panjang, 0.088, 0.006, 0.008)}
      </group>
      <group ref={bandul} position={[0, 0.06, 0.112]}>
        <mesh position={[0, -0.125, 0]} {...noRay}>
          <boxGeometry args={[0.007, 0.25, 0.003]} />
          {emas}
        </mesh>
        <mesh position={[0, -0.26, 0.002]} rotation={[Math.PI / 2, 0, 0]} {...noRay}>
          <cylinderGeometry args={[0.036, 0.036, 0.008, 28]} />
          {emas}
        </mesh>
      </group>
    </group>
  );
}

// ------------------------------------------------------------ tegel, kain kembang, kertas

const TEGEL = 0.24;
/** Satu tegel; seperempat lingkaran di sudutnya bertemu tetangganya menjadi bunga utuh. */
export const tegel = () =>
  kanvas(256, 256, (g) => {
    const lingkaran = (x, y, r, c) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y, r, 0, 6.3);
      g.fill();
    };
    const daun = (x, y, a, p, l, c) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(p * 0.5, -l, p, 0);
      g.quadraticCurveTo(p * 0.5, l, 0, 0);
      g.fill();
      g.restore();
    };
    g.fillStyle = '#f3e4c3';
    g.fillRect(0, 0, 256, 256);
    for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256]]) {
      lingkaran(x, y, 112, '#c9694a');
      lingkaran(x, y, 98, '#f3e4c3');
      lingkaran(x, y, 88, '#7f9f80');
      for (let k = 0; k < 8; k++) daun(x, y, (k * Math.PI) / 4, 84, 19, '#f7ebd0');
      lingkaran(x, y, 22, '#dfa544');
    }
    for (let k = 0; k < 4; k++) daun(128, 128, Math.PI / 4 + (k * Math.PI) / 2, 62, 20, '#c9694a');
    for (let k = 0; k < 4; k++) daun(128, 128, (k * Math.PI) / 2, 46, 13, '#4f7d86');
    lingkaran(128, 128, 14, '#dfa544');
    g.strokeStyle = 'rgba(120,90,60,.55)';
    g.lineWidth = 3;
    g.strokeRect(0, 0, 256, 256);
  });
export const kembang = () =>
  kanvas(512, 512, (g) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 512, 512);
    for (const [x, y, s, c] of [[128, 120, 1, '#e8788a'], [384, 376, 1, '#e8788a'], [390, 110, 0.62, '#f0a64a'], [120, 384, 0.62, '#7aa7c4'], [256, 250, 0.42, '#e8788a']]) {
      g.save();
      g.translate(x, y);
      g.scale(s, s);
      g.fillStyle = '#7fa464';
      for (let k = 0; k < 3; k++) {
        g.save();
        g.rotate(0.5 + k * 2.1);
        g.beginPath();
        g.moveTo(40, 0);
        g.quadraticCurveTo(74, -30, 108, 0);
        g.quadraticCurveTo(74, 30, 40, 0);
        g.fill();
        g.restore();
      }
      for (let k = 0; k < 6; k++) {
        g.fillStyle = c;
        g.beginPath();
        g.arc(Math.cos(k * 1.047) * 31, Math.sin(k * 1.047) * 31, 25, 0, 6.3);
        g.fill();
      }
      g.fillStyle = '#fbe3a6';
      g.beginPath();
      g.arc(0, 0, 17, 0, 6.3);
      g.fill();
      g.restore();
    }
  });
/** Kalikan warna panggang dengan pola berulang di ruang dunia; `uv` = ungkapan GLSL dari vPola. */
export function pakaiPola(m, tekstur, uv, sudut = '') {
  tekstur.wrapS = tekstur.wrapT = THREE.RepeatWrapping;
  const lalu = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    s.uniforms.uPola = { value: tekstur };
    s.vertexShader = `varying vec3 vPola;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPola = position;');
    s.fragmentShader = `uniform sampler2D uPola;\nvarying vec3 vPola;\n${s.fragmentShader}`.replace('#include <map_fragment>', `#include <map_fragment>\nvec3 pola = texture2D(uPola, ${uv}).rgb;\n${sudut}\ndiffuseColor.rgb *= pola;`);
    lalu.call(m, s, r);
  };
}

/** Lantai tegel kunci dengan bingkai polos di tepi ruangan. */
export function Lantai({ geo, map }) {
  const [material, pola] = useMemo(() => {
    const t = tegel();
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.42 });
    pakaiPola(
      m,
      t,
      `vPola.xz / ${TEGEL.toFixed(2)}`,
      `pola = mix(pola, vec3(0.80, 0.68, 0.49), 0.3);
      float tepi = min(${RUANG.x.toFixed(2)} - abs(vPola.x), min(vPola.z + ${(-RUANG.z0).toFixed(2)}, ${RUANG.z1.toFixed(2)} - vPola.z));
      pola = mix(pola, vec3(0.50, 0.135, 0.07), step(tepi, 0.17));
      pola = mix(pola, vec3(0.87, 0.74, 0.52), step(abs(tepi - 0.17), 0.012));`,
    );
    return [m, t];
  }, [map]);
  useEffect(
    () => () => {
      material.dispose();
      pola.dispose();
    },
    [material, pola],
  );
  return <mesh geometry={geo} material={material} receiveShadow {...noRay} />;
}

const HARI = ['MINGGU', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];
const BULAN = ['JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI', 'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'];
/** Kalender sobek: tanggal hari ini di WIB, merah di hari Minggu. */
export const kalender = () =>
  kanvas(384, 596, (g) => {
    const d = new Date(Date.now() + 7 * 3600e3);
    const merah = d.getUTCDay() === 0;
    g.fillStyle = '#fffaf0';
    g.fillRect(0, 0, 384, 596);
    g.fillStyle = '#c9493a';
    g.fillRect(0, 0, 384, 96);
    g.fillStyle = '#fff3dc';
    g.textAlign = 'center';
    g.font = '600 46px Georgia, serif';
    g.fillText(BULAN[d.getUTCMonth()], 192, 64);
    g.fillStyle = merah ? '#c9493a' : '#33404a';
    g.font = '700 260px Georgia, serif';
    g.fillText(String(d.getUTCDate()), 192, 392);
    g.font = '600 52px Georgia, serif';
    g.fillText(HARI[d.getUTCDay()], 192, 484);
    g.font = '34px Georgia, serif';
    g.fillText(String(d.getUTCFullYear()), 192, 542);
    g.strokeStyle = '#e4d6b8';
    g.lineWidth = 3;
    for (let i = 0; i < 4; i++) g.strokeRect(-4, -4, 380 - i * 4, 592 - i * 5);
  });
/** Foto lama berwarna sepia: Gerbang, jalan, dan bangku yang sama. */
const fotoLama = () =>
  kanvas(768, 592, (g) => {
    const rng = makeRng(9);
    const l = g.createLinearGradient(0, 0, 0, 592);
    l.addColorStop(0, '#d9c29a');
    l.addColorStop(0.7, '#f0dfba');
    l.addColorStop(0.71, '#b59a6e');
    l.addColorStop(1, '#8f744e');
    g.fillStyle = '#fbf3df';
    g.fillRect(0, 0, 768, 592);
    g.save();
    g.beginPath();
    g.rect(34, 34, 700, 524);
    g.clip();
    g.fillStyle = l;
    g.fillRect(0, 0, 768, 592);
    for (let i = 0; i < 12; i++) rumpun(g, rng, i * 70, 392 + rng() * 14, 38 + rng() * 22, ['#a48a60', '#b39a6e', '#c2ab7f'], 26);
    g.fillStyle = '#cdb488';
    g.beginPath();
    g.moveTo(352, 420);
    g.lineTo(428, 420);
    g.lineTo(560, 592);
    g.lineTo(230, 592);
    g.fill();
    g.fillStyle = '#5e4630';
    for (const x of [276, 480]) g.fillRect(x, 176, 26, 262);
    g.fillRect(262, 232, 258, 18);
    g.beginPath();
    g.moveTo(206, 140);
    g.quadraticCurveTo(391, 172, 576, 140);
    g.lineTo(566, 178);
    g.quadraticCurveTo(391, 200, 216, 178);
    g.fill();
    g.fillRect(588, 432, 112, 12);
    g.fillRect(588, 398, 112, 10);
    for (const x of [596, 682]) g.fillRect(x, 398, 9, 76);
    const v = g.createRadialGradient(384, 296, 190, 384, 296, 450);
    v.addColorStop(0, 'rgba(70,45,20,0)');
    v.addColorStop(1, 'rgba(70,45,20,.5)');
    g.fillStyle = v;
    g.fillRect(0, 0, 768, 592);
    g.restore();
  });
/** Kalender dan foto di dinding depan, di atas mesin jahit. */
export function DindingDepan() {
  const T = useMemo(() => [kalender(), fotoLama()], []);
  useEffect(() => () => T.forEach((t) => t.dispose()), [T]);
  return [KALENDER, FOTO].map((k, i) => (
    <mesh key={i} position={[k.x, k.y, RUANG.z1 - 0.0125]} rotation={[0, Math.PI, 0]} receiveShadow {...noRay}>
      <planeGeometry args={[k.w, k.h]} />
      <meshStandardMaterial map={T[i]} roughness={0.85} />
    </mesh>
  ));
}

export const sejak = (ref, id) => (performance.now() - (ref.current[id] ?? -1e7)) / 1000;
/** Lampu siaran radio; jarumnya mencari siaran saat didengarkan. */
export function Radio({ sentuhRef, malam }) {
  const kaca = useRef(null);
  const jarum = useRef(null);
  useFrame(({ clock }) => {
    const s = sejak(sentuhRef, 'radio');
    const e = s < 6 ? Math.min(1, s * 4) * Math.min(1, (6 - s) / 1.5) : 0;
    const t = isMotionOff() ? 0 : clock.elapsedTime;
    kaca.current.color.setRGB(1, 0.78, 0.4).multiplyScalar((malam ? 0.9 : 0.75) + 0.9 * e + 0.05 * Math.sin(t * 3));
    jarum.current.position.z = 0.02 + e * 0.045 * Math.sin(s * 2.6);
  });
  return (
    <group position={[2.312, 0.941, -0.81]}>
      <mesh rotation={[0, -Math.PI / 2, 0]} {...noRay}>
        <planeGeometry args={[0.142, 0.038]} />
        <meshBasicMaterial ref={kaca} />
      </mesh>
      <mesh ref={jarum} position={[-0.002, 0, 0.02]} {...noRay}>
        <boxGeometry args={[0.002, 0.036, 0.004]} />
        <meshBasicMaterial color="#c23b2f" />
      </mesh>
    </group>
  );
}

const KALENG = [2.36, 0.868, -0.23];
/** Tutup kaleng biskuit diangkat, diletakkan di sebelahnya, lalu ditutup lagi. */
export function TutupKaleng({ geo, map, sentuhRef }) {
  const ref = useRef(null);
  useFrame(() => {
    const s = sejak(sentuhRef, 'kaleng');
    const buka = isMotionOff() ? Number(s < 8) : lembut(Math.min(1, s / 0.8)) * lembut(THREE.MathUtils.clamp((9 - s) / 0.8, 0, 1));
    const naik = Math.sin(Math.PI * buka) * 0.1;
    ref.current.position.set(KALENG[0], KALENG[1] - 0.079 * buka + naik + 0.02 * Math.sin(Math.PI * buka), KALENG[2] + 0.268 * buka);
    ref.current.rotation.set(0.35 * Math.sin(Math.PI * buka), 0, 0);
  });
  return (
    <mesh ref={ref} geometry={geo} castShadow receiveShadow {...noRay}>
      <meshStandardMaterial map={map} roughness={0.5} side={THREE.DoubleSide} />
    </mesh>
  );
}
