/**
 * Benda yang bereaksi saat disentuh (klik, ketuk, atau tombol F untuk yang
 * terdekat di depan). Beberapa menyimpan kelopak: ia meloncat keluar, lalu
 * terbang ke pengunjung.
 *
 * benda: [{ id, poros: [x, y, z], hit: [w, h, d], pusat?, geo?, gerak?,
 *   jangkau?, kelopak?, bunyi? }]. Tanpa `geo`, reaksinya digambar komponen
 * lain dengan membaca sentuhRef.current[id] (detik jam scene saat disentuh).
 * pot = letak pot bunga yang terisi kelopak. cermin = z bidang cermin: benda digambar sekali lagi terbalik di baliknya.
 */
import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { isMotionOff } from '../../../lib/motionPref';
import { RUANG_KELOPAK, sudah } from './kelopakRuang';
import KelopakTerbang from './KelopakTerbang';
import PotBunga, { bentukKelopak } from './PotBunga';

const LAMA = 3.2;
const TAK_TAMPAK = new THREE.MeshBasicMaterial({ visible: false });
const KOTAK = new THREE.BoxGeometry(1, 1, 1);
const _v = new THREE.Vector3();
const _d = new THREE.Vector3();

/** Gerak benda pada detik τ sesudah disentuh. */
const GERAK = {
  ayun: (o, t, e) => (o.rotation.x = 0.55 * e * Math.sin(t * 6.5)),
  kibas: (o, t, e) => {
    o.rotation.x = 0.5 * e * Math.sin(t * 7);
    o.rotation.z = -0.35 * e * Math.abs(Math.sin(t * 4));
  },
  goyang: (o, t, e) => {
    o.rotation.z = 0.32 * e * Math.sin(t * 13);
    o.position.y += 0.1 * e * Math.abs(Math.sin(t * 6.5));
  },
  loncat: (o, t, e) => {
    const s = Math.sin(t * 8);
    o.position.y += 0.26 * e * Math.abs(s);
    o.rotation.y = 0.5 * e * s;
  },
  putarY: (o, t) => {
    const k = 1 - (1 - Math.min(1, t / 1.5)) ** 3;
    o.rotation.y = k * Math.PI * 4;
    o.position.y += 0.2 * Math.sin(Math.PI * k);
  },
  putarZ: (o, t) => (o.rotation.z = -(1 - (1 - Math.min(1, t / 2.2)) ** 3) * Math.PI * 4),
  gembul: (o, t, e) => {
    const s = e * Math.sin(t * 12);
    o.scale.set(1 + 0.16 * s, 1 - 0.3 * s, 1 + 0.16 * s);
  },
  geleng: (o, t, e) => (o.rotation.y = 0.9 * e * Math.sin(t * 5)),
};

function Benda({ b, material, sentuhRef, cermin }) {
  const asli = useRef();
  const pantul = useRef();
  const diam = useRef(false);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime - (sentuhRef.current[b.id] ?? -99);
    const main = t < LAMA && !isMotionOff();
    if (!main && diam.current) return;
    for (const o of [asli.current, pantul.current]) {
      if (!o) continue;
      o.position.set(...b.poros);
      o.rotation.set(0, 0, 0);
      o.scale.set(1, 1, 1);
      if (main) GERAK[b.gerak](o, t, Math.exp(-1.7 * t) * Math.min(1, (LAMA - t) * 3));
    }
    diam.current = !main;
  });
  const mesh = (ref) => <mesh ref={ref} geometry={b.geo} material={material} position={b.poros} castShadow receiveShadow raycast={() => null} />;
  return (
    <>
      {mesh(asli)}
      {cermin !== undefined && (
        <group position={[0, 0, 2 * cermin]} scale={[1, 1, -1]}>
          {mesh(pantul)}
        </group>
      )}
    </>
  );
}

export default function RuangSentuh({ ruang, benda, material, aktif, sentuhRef, cermin, pot, onHover, onKelopak }) {
  const camera = useThree((s) => s.camera);
  const kanvas = useThree((s) => s.gl.domElement);
  const clock = useThree((s) => s.clock);
  const terbang = useRef([]);
  const R = RUANG_KELOPAK[ruang];
  const bentuk = bentukKelopak(R.runcing);
  const warna = useMemo(() => new THREE.MeshStandardMaterial({ color: R.cat, emissive: R.pijar, emissiveIntensity: 0.3, roughness: 0.6, side: THREE.DoubleSide }), [R]);
  useEffect(() => () => warna.dispose(), [warna]);

  const pusat = (b) => b.pusat ?? b.poros;
  const sentuh = useCallback(
    (b) => {
      const kini = clock.elapsedTime;
      if (kini - (sentuhRef.current[b.id] ?? -99) < 0.35) return;
      sentuhRef.current[b.id] = kini;
      b.bunyi?.();
      if (b.kelopak && !sudah(ruang, b.kelopak) && !terbang.current.some((k) => k.id === b.kelopak)) terbang.current.push({ id: b.kelopak, dari: new THREE.Vector3(...(b.pusat ?? b.poros)), t: 0 });
    },
    [clock, ruang, sentuhRef],
  );

  useEffect(() => {
    if (!aktif) return undefined;
    // Tombol F: benda terdekat yang ada di depan.
    const onKey = (e) => {
      if (e.code !== 'KeyF' || e.repeat || e.metaKey || e.ctrlKey) return;
      camera.getWorldDirection(_d);
      let best = null;
      let nilai = Infinity;
      for (const b of benda) {
        _v.set(...(b.pusat ?? b.poros)).sub(camera.position);
        const l = _v.length();
        const arah = _v.dot(_d) / Math.max(l, 0.01);
        if (l > (b.jangkau ?? 4) || arah < 0.75) continue;
        const n = l * 0.08 + Math.acos(Math.min(1, arah)) * 3;
        if (n < nilai) {
          nilai = n;
          best = b;
        }
      }
      if (best) sentuh(best);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [aktif, benda, camera, sentuh]);

  // Ponsel: lapisan usap (MobileFPVControls) menutupi kanvas, jadi ketukan
  // singkat di atasnya diteruskan ke kanvas sebagai klik.
  useEffect(() => {
    if (!aktif) return undefined;
    const awal = new Map();
    const onStart = (e) => {
      const lewat = e.target !== kanvas && !e.target.closest?.('a,button,input,[role="dialog"]');
      for (const t of e.changedTouches) if (lewat) awal.set(t.identifier, [t.clientX, t.clientY, performance.now()]);
    };
    const onEnd = (e) => {
      for (const t of e.changedTouches) {
        const a = awal.get(t.identifier);
        awal.delete(t.identifier);
        if (!a || e.type === 'touchcancel' || performance.now() - a[2] > 300 || Math.hypot(t.clientX - a[0], t.clientY - a[1]) > 10) continue;
        const isi = { clientX: t.clientX, clientY: t.clientY, bubbles: true, pointerId: 991, pointerType: 'touch' };
        kanvas.dispatchEvent(new PointerEvent('pointerdown', isi));
        kanvas.dispatchEvent(new PointerEvent('pointerup', isi));
        kanvas.dispatchEvent(new MouseEvent('click', isi));
      }
    };
    window.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchend', onEnd);
    window.addEventListener('touchcancel', onEnd);
    return () => {
      window.removeEventListener('touchstart', onStart);
      window.removeEventListener('touchend', onEnd);
      window.removeEventListener('touchcancel', onEnd);
    };
  }, [aktif, kanvas]);

  const bisa = (e, b) => aktif && e.distance <= (b.jangkau ?? 4);
  return (
    <>
      {benda.map((b) => (
        <React.Fragment key={b.id}>
          {b.geo && <Benda b={b} material={material} sentuhRef={sentuhRef} cermin={cermin} />}
          <mesh
            geometry={KOTAK}
            material={TAK_TAMPAK}
            position={pusat(b)}
            scale={b.hit}
            onClick={(e) => {
              if (e.delta > 6 || !bisa(e, b)) return;
              e.stopPropagation();
              sentuh(b);
            }}
            onPointerMove={(e) => onHover(bisa(e, b))}
            onPointerOut={() => onHover(false)}
          />
        </React.Fragment>
      ))}
      <PotBunga ruang={ruang} pos={pot} warna={warna} cermin={cermin} />
      <KelopakTerbang terbangRef={terbang} bentuk={bentuk} warna={warna} onKelopak={onKelopak} />
    </>
  );
}
