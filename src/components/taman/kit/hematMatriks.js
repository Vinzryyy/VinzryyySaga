/**
 * Benda diam tidak dihitung ulang. Bawaan three menyusun matriks lokal dan
 * matriks dunia SEMUA objek tiap frame; di Peta itu ±3.700 objek padahal
 * lebih dari separuhnya tidak pernah bergerak, dan di HP pelan jadi beban
 * terbesar. Di sini updateMatrix dilewati selama posisi, putaran, skala, dan
 * induknya sama dengan terakhir kali. Hasilnya identik; anak dari benda yang
 * bergerak tetap ikut (three meneruskan `force` dari induknya).
 *
 * Syarat: jangan menulis langsung ke object.matrix selama matrixAutoUpdate
 * menyala (bawaan three pun akan menimpanya).
 */
import * as THREE from 'three';

const asli = THREE.Object3D.prototype.updateMatrix;
let pemakai = 0;

function updateMatrixHemat() {
  const p = this.position;
  const q = this.quaternion;
  const s = this.scale;
  let c = this._diam;
  if (!c) {
    c = { induk: undefined, px: NaN, py: 0, pz: 0, qx: 0, qy: 0, qz: 0, qw: 0, sx: 0, sy: 0, sz: 0 };
    // Tugas biasa, bukan defineProperty: yang itu membuat objek jadi lambat dibaca.
    this._diam = c;
  } else if (
    c.px === p.x && c.py === p.y && c.pz === p.z &&
    c.qx === q.x && c.qy === q.y && c.qz === q.z && c.qw === q.w &&
    c.sx === s.x && c.sy === s.y && c.sz === s.z &&
    c.induk === this.parent
  ) {
    return;
  }
  c.px = p.x;
  c.py = p.y;
  c.pz = p.z;
  c.qx = q.x;
  c.qy = q.y;
  c.qz = q.z;
  c.qw = q.w;
  c.sx = s.x;
  c.sy = s.y;
  c.sz = s.z;
  c.induk = this.parent;
  asli.call(this);
}

/** Nyalakan selama halaman terbuka; kembalikan fungsi untuk mematikannya. */
export function nyalakanHematMatriks() {
  if (pemakai++ === 0) THREE.Object3D.prototype.updateMatrix = updateMatrixHemat;
  let lepas = false;
  return () => {
    if (lepas) return;
    lepas = true;
    if (--pemakai === 0) THREE.Object3D.prototype.updateMatrix = asli;
  };
}
