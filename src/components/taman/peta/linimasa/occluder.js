/**
 * Penghalang tak terlihat seukuran bangunan Stasiun Kota (badan + atap) untuk
 * label HTML drei (`<Html occlude={[KOTA_OCCLUDER]}>`, mis. plakat Monumen
 * Legacy): label disembunyikan bila sinar kamera → label menembus bangunan.
 * Mesh ini sengaja tidak masuk scene, jadi tidak terlihat dan tidak ikut
 * tabrakan jalan kaki, klik, atau bayangan. Hanya aktif saat Linimasa tampil.
 */
import * as THREE from 'three';
import { STATIONS, kotaToWorld, linimasaActive } from './layout';

const KOTA = STATIONS[0];
const box = new THREE.Mesh(
  new THREE.BoxGeometry(2.5, 1.82, 1.5),
  new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
);
const c = kotaToWorld(0, -1.1);
box.position.set(c.x, 1.09, c.z);
box.rotation.y = KOTA.rotY;
box.updateMatrixWorld(true);
const none = new THREE.Group();

export const KOTA_OCCLUDER = {
  get current() {
    return linimasaActive() ? box : none;
  },
};
