import { createContext } from 'react';

/**
 * true selama mode jalan kaki aktif (masuk, jalan, keluar). Dipakai label
 * 3D yang perlu menyesuaikan ukuran saat kamera turun ke tinggi mata.
 */
export const PetaWalkContext = createContext(false);
