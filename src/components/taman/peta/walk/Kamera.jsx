/** Pengambil foto: gambar kanvas tepat setelah digambar, tanpa tombol apa pun. */
import { useEffect } from 'react';
import { addAfterEffect, useThree } from '@react-three/fiber';
import { townHour } from '../dayClock';
import { FOTO_H, FOTO_W, cahayaPada, potongan, simpanFoto } from '../linimasa/fotoRel';

const LEBAR = 2560;
const TUNGGU_GAMBAR = 6; // bingkai: benda yang mengikuti jarak kamera sempat berganti

export default function Kamera({ bus }) {
  const get = useThree((s) => s.get);
  useEffect(() => {
    bus.jepret = () =>
      new Promise((ok) => {
        const { gl, size, setDpr, viewport } = get();
        const lama = viewport.dpr;
        // Layar HP digambar lebih tajam untuk satu foto saja.
        const tajam = Math.min(3, Math.max(lama, LEBAR / size.width));
        if (tajam > lama) setDpr(tajam);
        let n = 0;
        const lepas = addAfterEffect(() => {
          if (++n < 3) return;
          lepas();
          gl.domElement.toBlob(
            (b) => {
              if (tajam > lama) setDpr(lama);
              ok(b);
            },
            'image/jpeg',
            0.93,
          );
        });
      });
    // Foto dari peron: dipanggil PetaWalk saat kameranya sudah di luar kereta dan layarnya gelap.
    bus.jepretRel = (id, selesai) => {
      let n = 0;
      const lepas = addAfterEffect(() => {
        if (++n < TUNGGU_GAMBAR) return;
        lepas();
        const cv = get().gl.domElement;
        const q = potongan(cv.width, cv.height, 40);
        const c = Object.assign(document.createElement('canvas'), { width: FOTO_W, height: FOTO_H });
        const x = c.getContext('2d');
        const cahaya = cahayaPada(townHour());
        x.drawImage(cv, q.x, q.y, q.w, q.h, 0, 0, FOTO_W, FOTO_H);
        if (cahaya === 'malam') {
          // Rana malam dibuka lebih lama: bagian gelapnya terangkat, lampunya tetap.
          x.globalCompositeOperation = 'screen';
          x.globalAlpha = 0.85;
          x.drawImage(cv, q.x, q.y, q.w, q.h, 0, 0, FOTO_W, FOTO_H);
        }
        selesai();
        c.toBlob((b) => simpanFoto(id, cahaya, b), 'image/jpeg', 0.86);
      });
    };
    return () => {
      bus.jepret = null;
      bus.jepretRel = null;
    };
  }, [bus, get]);
  return null;
}
