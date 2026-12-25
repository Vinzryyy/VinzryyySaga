/**
 * RacikDulu: program shader disiapkan di latar dulu, baru gambar pertama
 * (lihat racik.js). Pasang di dalam <Canvas>, sekali. `teks` + `kelas` = layar
 * tunggunya; samakan dengan fallback Suspense halamannya.
 */
import { useLayoutEffect } from 'react';
import { useStore } from '@react-three/fiber';
import { mulaiRacik } from './racik';

function pasangLayar(wadah, teks, kelas) {
  const layar = document.createElement('div');
  layar.className = `absolute inset-0 grid place-items-center text-white/50 text-sm transition-opacity duration-300 ${kelas}`;
  layar.textContent = teks;
  // Di atas label drei <Html>, tetapi tidak di atas tombol dan gerbang halaman.
  layar.style.zIndex = '2147483647';
  wadah.style.isolation = 'isolate';
  wadah.append(layar);
  return {
    lepas() {
      layar.remove();
      wadah.style.isolation = '';
    },
    pudar() {
      layar.style.opacity = '0';
      setTimeout(this.lepas, 300);
    },
  };
}

export default function RacikDulu({ teks = 'Memuat kota...', kelas = 'bg-black' }) {
  const store = useStore();
  useLayoutEffect(() => {
    if (!store.getState().gl.extensions.has('KHR_parallel_shader_compile')) return undefined;
    let berhenti = null;
    let layar = null;
    let batal = false;
    // Sesudah efek R3F yang menyalakan frame, sebelum frame pertamanya.
    queueMicrotask(() => {
      if (batal) return;
      const { events, gl } = store.getState();
      layar = pasangLayar(events.connected ?? gl.domElement.parentElement, teks, kelas);
      berhenti = mulaiRacik(store, () => {
        layar.pudar();
        layar = null;
      });
    });
    return () => {
      batal = true;
      berhenti?.();
      layar?.lepas();
    };
  }, [store, teks, kelas]);
  return null;
}
