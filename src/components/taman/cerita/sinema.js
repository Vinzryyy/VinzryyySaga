/**
 * Adegan penutup: siapa yang disorot dan sampai mana. Kamera mode jalan
 * (PetaWalk.jsx) dipinjam lewat `kameraCerita.gerak` selama adegannya berjalan.
 */
const DIAM = { aktif: false, sorot: null, fase: 'meja' };
let S = DIAM;
const pendengar = new Set();
const ganti = (n) => {
  S = n;
  for (const f of pendengar) f();
};
export const getSinema = () => S;
export const subscribeSinema = (f) => {
  pendengar.add(f);
  return () => pendengar.delete(f);
};
export const mulaiSinema = () => ganti({ ...DIAM, aktif: true });
export const akhiriSinema = () => S !== DIAM && ganti(DIAM);
export const sorotkan = (sorot) => S.aktif && S.sorot !== sorot && ganti({ ...S, sorot });
/** fase: 'meja' → 'geser' (semua menggeser duduk) → 'naik' (kamera naik) → 'usai'. */
export const faseSinema = (fase) => S.aktif && S.fase !== fase && ganti({ ...S, fase });
/** gerak(camera, dt, s, state): true = kamera sedang dipegang cerita. */
export const kameraCerita = { gerak: null };
