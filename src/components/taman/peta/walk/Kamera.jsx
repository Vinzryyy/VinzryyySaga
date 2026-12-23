/** Pengambil foto: gambar kanvas tepat setelah digambar, tanpa tombol apa pun. */
import { useEffect } from 'react';
import { addAfterEffect, useThree } from '@react-three/fiber';

const LEBAR = 2560;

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
    return () => {
      bus.jepret = null;
    };
  }, [bus, get]);
  return null;
}
