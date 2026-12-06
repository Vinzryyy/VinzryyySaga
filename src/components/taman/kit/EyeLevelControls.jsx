/**
 * Kamera setinggi mata untuk ruangan Kota (kit). Dipakai Lorong Pohon
 * (lewat LorongControls) dan Telaga Harapan.
 *
 * - Seret (mouse/satu jari) = melihat sekeliling, "memegang dunia";
 *   ada sedikit inersia setelah dilepas.
 * - Roda / cubit dua jari = zoom (FOV).
 * - WASD / panah = berjalan, Shift = lebih cepat. Di ponsel joystick
 *   MobileFPVControls bekerja saat viewMode === 'fpv'.
 * - Penghalang: lingkaran { x, z, r }. Batas jalan: constrain(nx, nz,
 *   x, z) → [x, z] (mis. tepi jalan, tepi kolam).
 * - heightAt(x, z) = tinggi pijakan (tanah, dek dermaga, jembatan).
 * - gazePitch (opsional): saat viewMode 'fpv' kamera menengadah ke sudut
 *   ini, kembali ke stand.pitch saat keluar. Tanpa gazePitch mode 'fpv'
 *   cuma menyalakan joystick.
 * - intro: { from, duration, pose(u, out) } — pembuka kunjungan pertama;
 *   pose mengisi out.x/z/yaw/pitch untuk kemajuan u (0..1).
 */
import { useEffect, useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';

const WALK = 2.0;
const RUN = 3.6;
const BODY_R = 0.26;
const ss = THREE.MathUtils.smoothstep;

const isTyping = (el) => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);

export default function EyeLevelControls({
  viewMode,
  transitioning = false,
  introActive,
  paused,
  joystickRef,
  lookRef,
  obstacles = [],
  heightAt,
  eye = 1.6,
  stand,
  gazePitch = null,
  intro,
  constrain,
  pitchMin = -0.55,
  pitchMax = 1.3,
  fovBase = 57,
  fovMin = 20,
  devName = null,
  onIntroComplete,
}) {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const st = useRef(null);
  if (st.current === null) {
    const start = introActive && intro ? intro.from : stand;
    st.current = {
      x: start.x,
      z: start.z,
      y: heightAt(start.x, start.z) + eye,
      yaw: start.yaw,
      pitch: start.pitch,
      vx: 0,
      vz: 0,
      yawVel: 0,
      pitchVel: 0,
      zoom: 1,
      zoomTarget: 1,
      pointers: new Map(),
      samples: [],
      pinchDist: 0,
      pinchZoom: 1,
      keys: { w: false, a: false, s: false, d: false, run: false },
      introT: introActive ? 0 : -1,
      introDone: !introActive,
      step: 0,
      pitchTarget: null,
      lookLast: { yaw: 0, pitch: 0 },
      fov: 0,
      pose: { x: 0, z: 0, yaw: 0, pitch: 0 },
    };
  }
  const live = useRef({ introActive, paused, transitioning, pitchMin, pitchMax });
  useLayoutEffect(() => {
    live.current = { introActive, paused, transitioning, pitchMin, pitchMax };
  });

  // Intro dimulai ulang bila diaktifkan lagi; dilewati = langsung berdiri di stand.
  useEffect(() => {
    const s = st.current;
    if (introActive && intro) {
      s.introT = 0;
      s.introDone = false;
      s.x = intro.from.x;
      s.z = intro.from.z;
      s.yaw = intro.from.yaw;
      s.pitch = intro.from.pitch;
      s.y = heightAt(s.x, s.z) + eye;
    } else if (!introActive && !s.introDone) {
      s.introDone = true;
      s.x = stand.x;
      s.z = stand.z;
      s.yaw = stand.yaw;
      s.pitch = stand.pitch;
      s.y = heightAt(s.x, s.z) + eye;
    }
    // intro/heightAt dianggap stabil (konstanta modul).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [introActive]);

  // Mode 'fpv': menengadah / kembali berdiri (bila ada gazePitch), dan
  // tatapan ponsel mulai dari nol. Lewati render pertama.
  const firstMode = useRef(true);
  useEffect(() => {
    const s = st.current;
    if (firstMode.current) {
      firstMode.current = false;
      return;
    }
    if (gazePitch !== null) s.pitchTarget = viewMode === 'fpv' ? gazePitch : stand.pitch;
    s.yawVel = 0;
    s.pitchVel = 0;
    // Halaman mengenolkan lookRef saat masuk mode jalan ponsel.
    s.lookLast.yaw = lookRef?.current?.yaw ?? 0;
    s.lookLast.pitch = lookRef?.current?.pitch ?? 0;
  }, [viewMode, lookRef, gazePitch, stand]);

  // Seret, zoom, cubit.
  useEffect(() => {
    const el = gl.domElement;
    const s = st.current;
    el.style.touchAction = 'none';
    const blocked = () => live.current.introActive || live.current.paused || live.current.transitioning;
    const radPerPx = () => THREE.MathUtils.degToRad(camera.fov) / Math.max(1, el.clientHeight);
    const onDown = (e) => {
      if (blocked()) return;
      s.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      s.yawVel = 0;
      s.pitchVel = 0;
      s.pitchTarget = null;
      if (s.pointers.size === 2) {
        const [a, b] = [...s.pointers.values()];
        s.pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
        s.pinchZoom = s.zoomTarget;
      }
    };
    const onMove = (e) => {
      const p = s.pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      if (blocked()) return;
      if (s.pointers.size === 1) {
        const k = radPerPx();
        s.yaw += dx * k;
        s.pitch = THREE.MathUtils.clamp(s.pitch + dy * k, live.current.pitchMin, live.current.pitchMax);
        const now = performance.now();
        s.samples.push({ t: now, dy: dx * k, dp: dy * k });
        while (s.samples.length && now - s.samples[0].t > 100) s.samples.shift();
      } else if (s.pointers.size === 2 && s.pinchDist > 0) {
        const [a, b] = [...s.pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        s.zoomTarget = THREE.MathUtils.clamp((s.pinchZoom * s.pinchDist) / Math.max(1, d), 0.3, 1);
      }
    };
    const onUp = (e) => {
      if (!s.pointers.has(e.pointerId)) return;
      s.pointers.delete(e.pointerId);
      if (s.pointers.size < 2) s.pinchDist = 0;
      // Inersia dari rata-rata gerak 100 ms terakhir, hanya bila masih
      // bergerak saat dilepas, dan dibatasi supaya kibasan cepat tidak
      // memutar pandangan berkeliling.
      const now = performance.now();
      const smp = s.samples;
      s.samples = [];
      if (!smp.length || now - smp[smp.length - 1].t > 60) {
        s.yawVel = 0;
        s.pitchVel = 0;
        return;
      }
      const span = Math.max(0.032, (now - smp[0].t) / 1000);
      let sy = 0;
      let sp = 0;
      for (const m of smp) {
        sy += m.dy;
        sp += m.dp;
      }
      s.yawVel = THREE.MathUtils.clamp(sy / span, -2.4, 2.4);
      s.pitchVel = THREE.MathUtils.clamp(sp / span, -1.6, 1.6);
    };
    const onWheel = (e) => {
      if (blocked()) return;
      e.preventDefault();
      s.zoomTarget = THREE.MathUtils.clamp(s.zoomTarget * Math.exp(e.deltaY * 0.0011), 0.3, 1);
    };
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      el.removeEventListener('wheel', onWheel);
      s.pointers.clear();
    };
  }, [gl, camera]);

  // Keyboard.
  useEffect(() => {
    const keys = st.current.keys;
    const set = (e, v) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTyping(e.target)) return;
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup') keys.w = v;
      else if (k === 's' || k === 'arrowdown') keys.s = v;
      else if (k === 'a' || k === 'arrowleft') keys.a = v;
      else if (k === 'd' || k === 'arrowright') keys.d = v;
      else if (k === 'shift') keys.run = v;
      else return;
      // Panah dipakai berjalan: jangan sampai ikut menggulir halaman ke
      // footer situs. Saat kartu terbuka panah milik kartu itu.
      if (v && k.startsWith('arrow') && !live.current.paused) e.preventDefault();
    };
    const down = (e) => set(e, true);
    const up = (e) => set(e, false);
    const clear = () => {
      keys.w = keys.a = keys.s = keys.d = keys.run = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
      clear();
    };
  }, []);

  useEffect(() => {
    camera.rotation.order = 'YXZ';
    camera.near = 0.05;
    camera.far = 420;
    // Alat bantu uji di mode dev: window.__<nama>Cam = posisi & arah pandang.
    if (import.meta.env.DEV && devName) {
      window[`__${devName}Cam`] = st.current;
      window[`__${devName}Three`] = { scene, camera, gl, THREE };
    }
    return () => {
      if (import.meta.env.DEV && devName) {
        delete window[`__${devName}Cam`];
        delete window[`__${devName}Three`];
      }
    };
  }, [camera, scene, gl, devName]);

  useFrame((state, rawDelta) => {
    const s = st.current;
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const { introActive: introOn, paused: isPaused, pitchMin: pMin, pitchMax: pMax } = live.current;

    let speed = 0;
    if (introOn && intro && !s.introDone) {
      // --- pembuka: berjalan pelan mengikuti intro.pose ---
      s.introT += dt;
      const u = Math.min(1, s.introT / intro.duration);
      const px = s.x;
      const pz = s.z;
      intro.pose(u, s.pose);
      s.x = s.pose.x;
      s.z = s.pose.z;
      s.yaw = s.pose.yaw;
      s.pitch = s.pose.pitch;
      speed = dt > 0 ? Math.hypot(s.x - px, s.z - pz) / dt : 0;
      if (u >= 1) {
        s.introDone = true;
        onIntroComplete?.();
      }
    } else {
      // --- melihat: inersia dan transisi pitch ---
      if (s.pointers.size === 0 && (Math.abs(s.yawVel) > 1e-4 || Math.abs(s.pitchVel) > 1e-4)) {
        s.yaw += s.yawVel * dt;
        s.pitch = THREE.MathUtils.clamp(s.pitch + s.pitchVel * dt, pMin, pMax);
        const k = Math.exp(-dt * 6.5);
        s.yawVel *= k;
        s.pitchVel *= k;
      }
      if (s.pitchTarget !== null) {
        s.pitch += (s.pitchTarget - s.pitch) * (1 - Math.exp(-dt * 3.4));
        if (Math.abs(s.pitchTarget - s.pitch) < 0.002) s.pitchTarget = null;
      }
      // Ponsel: tatapan dari MobileFPVControls (akumulasi) → pakai selisihnya.
      if (lookRef?.current && viewMode === 'fpv') {
        const ly = lookRef.current.yaw;
        const lp = lookRef.current.pitch;
        const dyaw = ly - s.lookLast.yaw;
        const dpitch = lp - s.lookLast.pitch;
        if (dyaw || dpitch) s.pitchTarget = null;
        s.yaw += dyaw;
        s.pitch = THREE.MathUtils.clamp(s.pitch + dpitch, pMin, pMax);
        s.lookLast.yaw = ly;
        s.lookLast.pitch = lp;
      }

      // --- berjalan ---
      let fwd = 0;
      let str = 0;
      if (!isPaused) {
        const k = s.keys;
        fwd = (k.w ? 1 : 0) - (k.s ? 1 : 0);
        str = (k.d ? 1 : 0) - (k.a ? 1 : 0);
        const j = joystickRef?.current;
        if (j && viewMode === 'fpv' && (j.x || j.y)) {
          fwd += j.y;
          str += j.x;
        }
      }
      const len = Math.hypot(fwd, str);
      if (len > 1) {
        fwd /= len;
        str /= len;
      }
      const sp = s.keys.run ? RUN : WALK;
      const sin = Math.sin(s.yaw);
      const cos = Math.cos(s.yaw);
      const tx = (-sin * fwd + cos * str) * sp;
      const tz = (-cos * fwd - sin * str) * sp;
      const a = 1 - Math.exp(-dt * 7);
      s.vx += (tx - s.vx) * a;
      s.vz += (tz - s.vz) * a;
      if (Math.abs(s.vx) + Math.abs(s.vz) > 1e-4) {
        let nx = s.x + s.vx * dt;
        let nz = s.z + s.vz * dt;
        // Dorong keluar dari lingkaran penghalang (dua putaran cukup).
        for (let it = 0; it < 2; it++) {
          for (const o of obstacles) {
            const dx = nx - o.x;
            const dz = nz - o.z;
            const min = o.r + BODY_R;
            const d2 = dx * dx + dz * dz;
            if (d2 < min * min) {
              const d = Math.sqrt(d2) || 1e-4;
              nx = o.x + (dx / d) * min;
              nz = o.z + (dz / d) * min;
            }
          }
        }
        if (constrain) [nx, nz] = constrain(nx, nz, s.x, s.z);
        speed = Math.hypot(nx - s.x, nz - s.z) / Math.max(dt, 1e-4);
        s.x = nx;
        s.z = nz;
      }
    }

    // --- tinggi mata, langkah, napas ---
    s.step += dt * speed * 2.6;
    const walkK = ss(speed, 0.15, 1.2);
    const bob = Math.sin(s.step * 2) * 0.022 * walkK + Math.sin(t * 1.15) * 0.006 * (1 - walkK);
    const sway = Math.sin(s.step) * 0.012 * walkK;
    const targetY = heightAt(s.x, s.z) + eye;
    s.y += (targetY - s.y) * (1 - Math.exp(-dt * 10));
    camera.position.set(s.x + Math.cos(s.yaw) * sway, s.y + bob, s.z - Math.sin(s.yaw) * sway);
    camera.rotation.set(s.pitch, s.yaw, 0, 'YXZ');

    // --- FOV: dasar fovBase, lebih lebar di layar potret, dikali zoom ---
    s.zoom += (s.zoomTarget - s.zoom) * (1 - Math.exp(-dt * 8));
    const aspect = state.size.width / Math.max(1, state.size.height);
    const portrait = THREE.MathUtils.clamp(1 - aspect, 0, 1);
    const fov = Math.max(fovMin, (fovBase + portrait * 40) * s.zoom);
    if (Math.abs(fov - s.fov) > 0.01) {
      s.fov = fov;
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  });

  return null;
}
