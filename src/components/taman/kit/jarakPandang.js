/**
 * Jarak pandang menurut ukuran: benda yang di layar tinggal beberapa piksel
 * tidak digambar. Benda besar (rumah, pohon, pulau) tetap terlihat sejauh apa
 * pun. Benda bercahaya (lampion, bohlam) punya batas sendiri yang jauh lebih
 * kecil, karena titik cahayanya tetap terlihat dari jauh.
 *
 * Dipasang di pemeriksaan frustum three, jadi tidak menyentuh `visible` atau
 * layer milik aplikasi dan StaticBatch, dan berlaku juga untuk peta bayangan.
 */
import * as THREE from 'three';

const asli = THREE.Frustum.prototype.intersectsObject;
const _bola = new THREE.Sphere();
const mata = new THREE.Vector3();
let batas = 0;
let bagiLampu = 3;

const bercahaya = (m) =>
  !!m && (m.isMeshBasicMaterial || (m.emissive && m.emissiveIntensity > 0.05 && m.emissive.r + m.emissive.g + m.emissive.b > 0.05));

/** Terlalu kecil untuk digambar dari titik pandang ini? */
export function terlaluKecil(o, dari, min, lampu = 3) {
  const sumber = o.boundingSphere !== undefined ? o.boundingSphere : o.geometry?.boundingSphere;
  if (!sumber) return false;
  _bola.copy(sumber).applyMatrix4(o.matrixWorld);
  const batasnya = bercahaya(o.material) ? min / lampu : min;
  return _bola.radius < batasnya * _bola.center.distanceTo(dari);
}

function intersectsObjectJarak(o) {
  return asli.call(this, o) && !(batas > 0 && terlaluKecil(o, mata, batas, bagiLampu));
}

/** min = jari-jari benda dibagi jaraknya (lampu: min / lampu); 0 mematikan. Panggil tiap frame. */
export function aturJarakPandang(camera, min, lampu = 3) {
  batas = min;
  bagiLampu = lampu;
  if (min > 0) mata.setFromMatrixPosition(camera.matrixWorld);
}

export function pasangJarakPandang() {
  THREE.Frustum.prototype.intersectsObject = intersectsObjectJarak;
  return () => {
    batas = 0;
    THREE.Frustum.prototype.intersectsObject = asli;
  };
}
