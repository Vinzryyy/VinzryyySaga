// Daftarkan geometri kit ke R3F supaya bisa dipakai sebagai elemen JSX:
// <townBoxGeometry args={[w, h, d]} /> dan
// <townCylinderGeometry args={[rTop, rBottom, h, seg]} /> — argumennya
// sama dengan <boxGeometry> dan <cylinderGeometry>.
import { extend } from '@react-three/fiber';
import { TownBoxGeometry, TownCylinderGeometry } from './geometry';

extend({ TownBoxGeometry, TownCylinderGeometry });
