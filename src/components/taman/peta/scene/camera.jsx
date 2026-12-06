/**
 * Peta — Kamera Peta: terbang masuk, penyetel FOV, dan arah kompas.
 * (Dipecah dari pages/TamanPeta.jsx.)
 */
import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { lerp } from '../mathUtil';

// MAP_THRESHOLDS, MILESTONE_REVEALS, storage helpers, formatRelativeVisit
// → src/components/taman/peta/constants.js
// useArmeniacaProgress, useWibHour
// → src/components/taman/peta/hooks.js

// Kamera akhir setelah fly-in. Posisi sama dengan camera default di
// Canvas, di-track terpisah biar OrbitControls tau target rotation
// pivot-nya di mana.
const CAMERA_FINAL = { x: 9, y: 11, z: 9 };
const CAMERA_START = { x: 0, y: 1, z: 0 };
const FLY_IN_DURATION = 2.5;
export const ORBIT_TARGET = [0, 1, 0];

// Fly-in kamera dari posisi rendah (deket lantai) ke posisi isometrik.
// Kerasa kayak "naik" dari R0 ke denah. Saat fly-in jalan, OrbitControls
// di-disable supaya user nggak bisa interrupt animasi. Setelah selesai,
// onComplete dipanggil sekali, dan parent enable OrbitControls.
export const FlyInCamera = ({ onComplete, duration = FLY_IN_DURATION }) => {
  const { camera } = useThree();
  const elapsedRef = useRef(0);
  const completedRef = useRef(false);

  useEffect(() => {
    camera.position.set(CAMERA_START.x, CAMERA_START.y, CAMERA_START.z);
    camera.lookAt(0, 1, 0);
  }, [camera]);

  useFrame((_, delta) => {
    if (completedRef.current) return;
    elapsedRef.current = Math.min(elapsedRef.current + delta, duration);
    const t = elapsedRef.current / duration;
    const eased = 1 - Math.pow(1 - t, 3);
    camera.position.x = lerp(CAMERA_START.x, CAMERA_FINAL.x, eased);
    camera.position.y = lerp(CAMERA_START.y, CAMERA_FINAL.y, eased);
    camera.position.z = lerp(CAMERA_START.z, CAMERA_FINAL.z, eased);
    camera.lookAt(0, 1, 0);
    if (t >= 1) {
      completedRef.current = true;
      onComplete?.();
    }
  });

  return null;
};

// FovTuner — adjust camera FOV based on viewport orientation. Default
// FOV 38° dirancang untuk landscape (16:9 → hFov ~60°). Di portrait
// (9:16 → hFov ~22°), scene kerasa squished karena Three.js
// PerspectiveCamera.fov adalah vertikal. Untuk portrait + mobile, bump
// FOV ke 55° supaya hFov ~32°. Kompromi: scene gak terlalu zoom, masih
// kepake feel isometrik.
//
// Dipake di Canvas sebagai child. Listen matchMedia portrait/landscape;
// update camera.fov + projectionMatrix saat orientation berubah.
// RotateRecommendation banner masih show — FOV tweak ini cuma buat user
// yg dismiss banner / stick di portrait.
// disabled: mode jalan kaki memegang FOV sendiri (lebih lebar di tanah).
export const FovTuner = ({ disabled = false }) => {
  const { camera, size } = useThree();
  useEffect(() => {
    if (disabled || typeof window === 'undefined') return undefined;
    const portraitMq = window.matchMedia('(orientation: portrait)');
    const smallMq = window.matchMedia('(max-width: 767px)');
    const apply = () => {
      const portrait = portraitMq.matches && smallMq.matches;
      const targetFov = portrait ? 55 : 38;
      if (Math.abs(camera.fov - targetFov) > 0.5) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
      }
    };
    apply();
    portraitMq.addEventListener('change', apply);
    smallMq.addEventListener('change', apply);
    return () => {
      portraitMq.removeEventListener('change', apply);
      smallMq.removeEventListener('change', apply);
    };
  }, [camera, size, disabled]);
  return null;
};

// CompassTracker — inside-Canvas component yg baca camera azimuth tiap
// frame dan update DOM ref rotation imperatively (avoid React re-render
// per frame). Compass DOM widget di luar Canvas pakai ref ini.
// Mengikuti arah pandang kamera (bukan posisinya), jadi benar untuk orbit
// (kamera melihat ke pusat) maupun jalan kaki (kamera melihat ke mana saja).
const _compassDir = new THREE.Vector3();
export const CompassTracker = ({ targetRef }) => {
  const { camera } = useThree();
  useFrame(() => {
    if (!targetRef.current) return;
    camera.getWorldDirection(_compassDir);
    const theta = Math.atan2(-_compassDir.x, -_compassDir.z);
    targetRef.current.style.transform = `rotate(${-theta}rad)`;
  });
  return null;
};
