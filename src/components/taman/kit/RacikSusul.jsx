/**
 * Menyiapkan shader untuk isi yang datang belakangan (pulau yang baru dimuat).
 * racik.js hanya bekerja sebelum gambar pertama; sesudah itu, bahan yang belum
 * pernah tampil baru diracik saat pengunjung menoleh ke arahnya, dan layarnya
 * berhenti sebentar. Di sini bahannya diminta satu per satu selagi masih di
 * luar pandangan, dan programnya baru disentuh sesudah GPU selesai.
 */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { racikKe } from './racik';

const JEDA_PINDAI = 0.8; // detik antar pencarian bahan baru
const tersentuh = new WeakSet(); // program yang uniform dan atributnya sudah dibaca

const jenis = (o) => `${o.isSkinnedMesh ? 's' : ''}${o.isInstancedMesh ? 'i' : ''}${o.instanceColor ? 'c' : ''}${o.isLine ? 'l' : ''}`;

/** `grup`: ref ke Object3D yang isinya disiapkan. */
export function RacikSusul({ grup }) {
  const st = useRef({ kenal: new WeakMap(), antre: [], pindai: 0, layar: true, dengar: null });
  useFrame(({ gl, camera, scene, clock }) => {
    const s = st.current;
    if (!grup.current) return;
    // Program bergantung pada tujuan gambarnya (layar atau penyangga composer): catat dari gambar sungguhan.
    if (!s.dengar) {
      const semula = scene.onBeforeRender;
      s.dengar = true;
      scene.onBeforeRender = (r, ...sisa) => {
        s.layar = r.getRenderTarget() === null;
        s.tahu = true;
        scene.onBeforeRender = semula;
        semula?.call(scene, r, ...sisa);
      };
      return;
    }
    if (!s.tahu) return;
    if (!s.antre.length && clock.elapsedTime > s.pindai) {
      s.pindai = clock.elapsedTime + JEDA_PINDAI;
      grup.current.traverse((o) => {
        if (!(o.isMesh || o.isLine || o.isPoints || o.isSprite)) return;
        const j = jenis(o);
        for (const m of [o.material].flat()) {
          if (!m) continue;
          const sudah = s.kenal.get(m) ?? '';
          if (sudah.includes(`|${j}|`)) continue;
          s.kenal.set(m, `${sudah}|${j}|`);
          s.antre.push(o);
          break;
        }
      });
    }
    const o = s.antre.pop();
    if (o) {
      if (o.parent) racikKe(gl, s.layar, () => gl.compile({ traverse: (f) => f(o), traverseVisible() {} }, camera, scene));
      return;
    }
    // Satu program per bingkai: pembacaan pertamanya menunggu GPU.
    const p = gl.info.programs.find((q) => !tersentuh.has(q) && q.isReady());
    if (p) {
      p.getUniforms();
      p.getAttributes();
      tersentuh.add(p);
    }
  });
  return null;
}
