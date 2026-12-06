import { useLayoutEffect, useRef, useState } from 'react';

/**
 * Satu objek handler yang identitasnya tetap selama komponen hidup, tapi
 * tiap pemanggilan selalu memakai versi terbaru (dengan state terkini).
 *
 * Gunanya: komponen anak yang di-React.memo tidak ikut render ulang hanya
 * karena induknya membuat fungsi baru di setiap render. Daftar nama handler
 * diambil sekali saat mount; nama yang ditambahkan belakangan tidak ikut.
 *
 * @template {Record<string, Function>} T
 * @param {T} handlers
 * @returns {T}
 */
export function useStableHandlers(handlers) {
  const latest = useRef(handlers);
  useLayoutEffect(() => {
    latest.current = handlers;
  });
  const [stable] = useState(() => {
    const out = {};
    for (const key of Object.keys(handlers)) {
      out[key] = (...args) => latest.current[key]?.(...args);
    }
    return out;
  });
  return stable;
}
