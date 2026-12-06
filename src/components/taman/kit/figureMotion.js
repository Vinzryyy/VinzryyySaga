/**
 * Pose dan gerak untuk sosok kit (figureKit.js). Semua fungsi menulis
 * rotasi tulang langsung (tanpa React). Urutan per frame:
 *
 *   poseReset → lapisan dasar (poseWalk / poseSit / poseFloorSit / postur)
 *   → lapisan lengan (poseClap, posePenlight, poseWave, …) → poseLook.
 *
 * Lapisan lengan memakai `amt` 0..1 dan mencampur ke arah target, jadi
 * peralihan (jalan → berhenti → melambai) halus kalau amt dihaluskan
 * oleh pemanggil.
 *
 * Arah (sosok menghadap +z, kiri = +x):
 *   lengan: rotation.x negatif = ke depan; armL.z positif / armR.z
 *     negatif = menjauh dari badan; fore.x negatif = siku menekuk.
 *   paha: rotation.x negatif = ke depan; betis: x positif = lutut menekuk.
 *   kepala: y positif = menoleh ke kiri sosok; x negatif = mendongak.
 */
import { Matrix4, Quaternion, Vector3 } from 'three';
import { B, BROOM, BUCKET, HAND_GRIP, LADLE } from './figureKit';

const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const mix = (a, b, t) => a + (b - a) * t;

function to(bone, axis, target, amt) {
  bone.rotation[axis] = mix(bone.rotation[axis], target, amt);
}

/* ------------------------------------------------------------------ */
/* IK lengan dua tulang + arah pergelangan                             */
/* ------------------------------------------------------------------ */
/*
 * Semua sasaran dalam "ruang sosok" (akar, kaki di y 0, menghadap +z),
 * jadi tidak bergantung letak sosok di dunia. Badan (pinggang yang
 * condong/memutar) dihitung dari rotasi tulang saat ini, jadi panggil
 * sesudah lapisan badan.
 */
const CHAIN_SPINE = [B.root, B.hips, B.spine];
const CHAIN_FORE = { true: [B.root, B.hips, B.spine, B.armL, B.foreL], false: [B.root, B.hips, B.spine, B.armR, B.foreR] };
const X_AXIS = new Vector3(1, 0, 0);
const UP = new Vector3(0, 1, 0);
const Q_UPRIGHT = new Quaternion();
const _mS = new Matrix4();
const _mSi = new Matrix4();
const _mF = new Matrix4();
const _mA = new Matrix4();
const _vT = new Vector3();
const _vP = new Vector3();
const _vD = new Vector3();
const _vJ = new Vector3();
const _vU = new Vector3();
const _vF = new Vector3();
const _vN = new Vector3();
const _vX = new Vector3();
const _vW = new Vector3();
const _qA = new Quaternion();
const _qF = new Quaternion();
const _qH = new Quaternion();

function chainMatrix(fig, list, out) {
  out.identity();
  for (let i = 0; i < list.length; i++) {
    const bone = fig.bones[list[i]];
    bone.updateMatrix();
    out.multiply(bone.matrix);
  }
  return out;
}

/**
 * Arahkan lengan (left = kiri) supaya ujungnya, pergelangan + `reach` di
 * sepanjang lengan bawah, jatuh di `target`. Siku condong ke arah `pole`.
 * Di luar jangkauan: lengan lurus ke arah sasaran.
 */
export function reachArm(fig, left, target, pole, amt, reach = 0) {
  if (amt <= 0.001) return;
  const b = fig.bones;
  const m = fig.m;
  const arm = b[left ? B.armL : B.armR];
  const fore = b[left ? B.foreL : B.foreR];
  chainMatrix(fig, CHAIN_SPINE, _mS);
  _mSi.copy(_mS).invert();
  _vT.copy(target).applyMatrix4(_mSi);
  _vP.copy(pole).transformDirection(_mSi);
  const L1 = m.upperLen;
  const L2 = m.foreLen + reach;
  _vD.subVectors(_vT, arm.position);
  const raw = _vD.length();
  _vD.divideScalar(raw || 1);
  const d = clamp(raw, Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-4);
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  _vP.addScaledVector(_vD, -_vP.dot(_vD));
  if (_vP.lengthSq() < 1e-8) _vP.set(0, -1, 0).addScaledVector(_vD, _vD.y);
  _vP.normalize();
  _vJ.copy(arm.position).addScaledVector(_vD, a).addScaledVector(_vP, h);
  _vU.subVectors(_vJ, arm.position).normalize();
  _vF.copy(arm.position).addScaledVector(_vD, d).sub(_vJ).normalize();
  _vN.crossVectors(_vU, _vF);
  if (_vN.lengthSq() < 1e-10) _vN.crossVectors(_vU, _vP);
  _vN.normalize();
  const bend = Math.acos(clamp(_vU.dot(_vF), -1, 1));
  // Kolom: x lokal → −n (sumbu engsel siku), y lokal → −u (lengan atas
  // menggantung ke −y), z lokal → n × u.
  _vX.crossVectors(_vN, _vU);
  _mA.makeBasis(_vN.negate(), _vU.negate(), _vX);
  _qA.setFromRotationMatrix(_mA);
  arm.quaternion.slerp(_qA, amt);
  _qF.setFromAxisAngle(X_AXIS, -bend);
  fore.quaternion.slerp(_qF, amt);
}

/** Pergelangan diputar sehingga telapak (dan barangnya) menghadap `q` di ruang sosok. */
export function orientHand(fig, left, q, amt) {
  if (amt <= 0.001) return;
  chainMatrix(fig, CHAIN_FORE[left], _mF);
  _qH.setFromRotationMatrix(_mF).invert().multiply(q);
  fig.bones[left ? B.handL : B.handR].quaternion.slerp(_qH, amt);
}

/**
 * Barang kaku di tangan: titik barang `local` (ruang pergelangan saat
 * pose ikat) diletakkan di `target` dengan orientasi `q` (ruang sosok).
 */
export function holdProp(fig, left, q, local, target, pole, amt) {
  if (amt <= 0.001) return;
  _vW.copy(local).applyQuaternion(q);
  _vW.subVectors(target, _vW);
  reachArm(fig, left, _vW, pole, amt, 0);
  orientHand(fig, left, q, amt);
}

/** Barang yang digantung (ember, keranjang, lentera) tetap tegak. */
export function poseHang(fig, left, amt) {
  orientHand(fig, left, Q_UPRIGHT, amt);
}

export function poseReset(fig) {
  const b = fig.bones;
  for (let i = 1; i < b.length; i++) b[i].rotation.set(0, 0, 0);
  b[B.hips].position.set(0, fig.m.hipY, 0);
  b[B.armL].rotation.z = 0.13;
  b[B.armR].rotation.z = -0.13;
  b[B.foreL].rotation.x = -0.14;
  b[B.foreR].rotation.x = -0.14;
}

/**
 * Napas + pindah tumpuan pelan saat berdiri diam. shift = false untuk
 * yang duduk (panggul tidak ikut bergeser).
 */
export function poseBreath(fig, t, seed, amt = 1, shift = true) {
  const b = fig.bones;
  const br = Math.sin(t * 1.7 + seed);
  b[B.spine].rotation.x += (0.012 + br * 0.012) * amt;
  b[B.armL].rotation.z += br * 0.012 * amt;
  b[B.armR].rotation.z -= br * 0.012 * amt;
  if (!shift) return;
  const sway = Math.sin(t * 0.43 + seed * 2.3) * amt;
  b[B.hips].rotation.z += sway * 0.03;
  b[B.thighL].rotation.z -= sway * 0.03;
  b[B.thighR].rotation.z -= sway * 0.03;
  b[B.spine].rotation.z -= sway * 0.022;
}

/** Postur lansia: punggung membungkuk, lutut sedikit menekuk. */
export function poseElder(fig, amt = 1) {
  const b = fig.bones;
  b[B.spine].rotation.x += 0.2 * amt;
  b[B.head].rotation.x -= 0.16 * amt;
  b[B.thighL].rotation.x -= 0.08 * amt;
  b[B.thighR].rotation.x -= 0.08 * amt;
  b[B.shinL].rotation.x += 0.16 * amt;
  b[B.shinR].rotation.x += 0.16 * amt;
  b[B.hips].position.y -= fig.m.legLen * (1 - Math.cos(0.08)) * 2 * amt;
}

/**
 * Siklus langkah. phase bertambah π per langkah. st: { stride, swing,
 * holdL, holdR } — lengan yang memegang barang hampir tidak berayun.
 */
export function poseWalk(fig, phase, amt, st = {}) {
  if (amt <= 0.001) return;
  const b = fig.bones;
  const m = fig.m;
  const stride = (st.stride ?? 0.42) * amt;
  const swing = (st.swing ?? 0.34) * amt;
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  b[B.thighL].rotation.x -= s * stride;
  b[B.thighR].rotation.x += s * stride;
  b[B.shinL].rotation.x += (0.05 + Math.max(0, c) * 0.8) * amt;
  b[B.shinR].rotation.x += (0.05 + Math.max(0, -c) * 0.8) * amt;
  b[B.hips].position.y -= m.legLen * (1 - Math.cos(stride * s)) + 0.003 * amt * Math.abs(c);
  b[B.hips].rotation.y -= 0.09 * s * amt;
  b[B.spine].rotation.y += 0.13 * s * amt;
  b[B.spine].rotation.x += 0.05 * amt;
  b[B.head].rotation.y -= 0.05 * s * amt;
  b[B.hips].rotation.z += 0.03 * c * amt;
  const kl = st.holdL ? 0.25 : 1;
  const kr = st.holdR ? 0.25 : 1;
  b[B.armL].rotation.x += s * swing * kl;
  b[B.armR].rotation.x -= s * swing * kr;
  b[B.foreL].rotation.x -= (0.08 + 0.26 * Math.max(0, -s)) * amt * kl;
  b[B.foreR].rotation.x -= (0.08 + 0.26 * Math.max(0, s)) * amt * kr;
}

/** Kepala (dan sedikit badan) menoleh ke arah yaw/pitch relatif badan. */
export function poseLook(fig, yaw, pitch, amt = 1) {
  const b = fig.bones;
  const y = clamp(yaw, -1.25, 1.25) * amt;
  const p = clamp(pitch, -0.7, 0.45) * amt;
  b[B.head].rotation.y += y * 0.78;
  b[B.spine].rotation.y += y * 0.22;
  b[B.head].rotation.x += p;
}

/** Duduk di bangku: seatH = tinggi dudukan dari kaki, satuan sosok. */
export function poseSit(fig, seatH, open = 0.07) {
  const b = fig.bones;
  const m = fig.m;
  const thighLen = m.hipY - m.kneeY;
  const hipH = seatH + m.thighR * 0.75;
  const drop = Math.asin(clamp((hipH - m.kneeY) / thighLen, -0.75, 0.75));
  b[B.hips].position.y = hipH;
  b[B.thighL].rotation.x = -Math.PI / 2 + drop;
  b[B.thighR].rotation.x = -Math.PI / 2 + drop;
  b[B.thighL].rotation.z = open;
  b[B.thighR].rotation.z = -open;
  b[B.shinL].rotation.x = Math.PI / 2 - drop - 0.12;
  b[B.shinR].rotation.x = Math.PI / 2 - drop - 0.12;
  b[B.spine].rotation.x += 0.03;
  // Tangan istirahat di pangkuan.
  b[B.armL].rotation.x = -0.52;
  b[B.armR].rotation.x = -0.52;
  b[B.armL].rotation.z = 0.06;
  b[B.armR].rotation.z = -0.06;
  b[B.foreL].rotation.x = -0.78;
  b[B.foreR].rotation.x = -0.78;
}

/**
 * Duduk di lantai dengan lutut ditekuk ke atas, kedua lengan memeluk
 * lutut (anak-anak di depan panggung). hug 0..1: seberapa erat. amt 0..1
 * untuk peralihan berdiri ↔ duduk (warga yang duduk di rumput).
 */
export function poseFloorSit(fig, hug = 1, amt = 1) {
  if (amt <= 0.001) return;
  const b = fig.bones;
  const m = fig.m;
  const thighLen = m.hipY - m.kneeY;
  const lift = 0.5;
  const shinAbs = -0.3;
  // Telapak kaki menapak: lutut setinggi panjang betis tegak.
  const kneeH = m.kneeY * Math.cos(shinAbs);
  const hipH = Math.max(m.thighR * 0.95, kneeH - thighLen * Math.sin(lift));
  b[B.hips].position.y = mix(b[B.hips].position.y, hipH, amt);
  to(b[B.thighL], 'x', -(Math.PI / 2 + lift), amt);
  to(b[B.thighR], 'x', -(Math.PI / 2 + lift), amt);
  to(b[B.thighL], 'z', 0.14, amt);
  to(b[B.thighR], 'z', -0.14, amt);
  to(b[B.shinL], 'x', shinAbs + Math.PI / 2 + lift, amt);
  to(b[B.shinR], 'x', shinAbs + Math.PI / 2 + lift, amt);
  b[B.spine].rotation.x += 0.1 * hug * amt;
  to(b[B.armL], 'x', -0.62 - 0.2 * hug, amt);
  to(b[B.armR], 'x', -0.62 - 0.2 * hug, amt);
  to(b[B.armL], 'z', 0.12 - 0.1 * hug, amt);
  to(b[B.armR], 'z', -0.12 + 0.1 * hug, amt);
  to(b[B.foreL], 'x', -0.5 - 0.35 * hug, amt);
  to(b[B.foreR], 'x', -0.5 - 0.35 * hug, amt);
  to(b[B.foreL], 'z', -0.3 * hug, amt);
  to(b[B.foreR], 'z', 0.3 * hug, amt);
}

/**
 * Duduk di bangku taman dengan peralihan (amt 0..1). Bangku kota dibuat
 * untuk orang dewasa: dudukannya lebih tinggi dari lutut sosok, jadi paha
 * mendatar dan betis menjuntai, berayun pelan bergantian.
 */
export function poseBenchSit(fig, seatH, amt, t = 0, seed = 0) {
  if (amt <= 0.001) return;
  const b = fig.bones;
  const m = fig.m;
  const thighLen = m.hipY - m.kneeY;
  const hipH = seatH + m.thighR * 0.75;
  const reach = (hipH - m.kneeY) / thighLen;
  const high = reach > 0.75;
  const drop = high ? 0.1 : Math.asin(clamp(reach, -0.75, 0.75));
  const swing = high ? Math.sin(t * 1.25 + seed) * 0.2 : 0;
  const shin = Math.PI / 2 - drop - (high ? 0.04 : 0.12);
  b[B.hips].position.y = mix(b[B.hips].position.y, hipH, amt);
  to(b[B.thighL], 'x', -Math.PI / 2 + drop, amt);
  to(b[B.thighR], 'x', -Math.PI / 2 + drop, amt);
  to(b[B.thighL], 'z', 0.07, amt);
  to(b[B.thighR], 'z', -0.07, amt);
  to(b[B.shinL], 'x', shin + swing, amt);
  to(b[B.shinR], 'x', shin - swing, amt);
  b[B.spine].rotation.x += 0.03 * amt;
  to(b[B.armL], 'x', -0.52, amt);
  to(b[B.armR], 'x', -0.52, amt);
  to(b[B.armL], 'z', 0.06, amt);
  to(b[B.armR], 'z', -0.06, amt);
  to(b[B.foreL], 'x', -0.78, amt);
  to(b[B.foreR], 'x', -0.78, amt);
}

/** Menunjuk ke depan-atas (ke panggung) dengan lengan lurus. */
export function posePoint(fig, t, amt, left = false) {
  if (amt <= 0.001) return;
  const b = fig.bones;
  const arm = left ? b[B.armL] : b[B.armR];
  const fore = left ? b[B.foreL] : b[B.foreR];
  const sx = left ? 1 : -1;
  to(arm, 'x', -2.05 + 0.06 * Math.sin(t * 3), amt);
  to(arm, 'z', sx * 0.12, amt);
  to(fore, 'x', -0.08, amt);
  to(fore, 'z', 0, amt);
  b[B.spine].rotation.x -= 0.06 * amt;
}

/** Lambaian (tangan kanan; left = tangan kiri, untuk yang bertongkat). */
export function poseWave(fig, t, amt, left = false) {
  if (amt <= 0.001) return;
  const b = fig.bones;
  const arm = left ? b[B.armL] : b[B.armR];
  const fore = left ? b[B.foreL] : b[B.foreR];
  const sx = left ? 1 : -1;
  to(arm, 'x', -0.3, amt);
  to(arm, 'z', sx * 2.45, amt);
  to(arm, 'y', 0, amt);
  to(fore, 'x', -0.18, amt);
  to(fore, 'z', sx * (0.45 - 0.5 * Math.sin(t * 10)), amt);
  b[B.head].rotation.z -= sx * 0.07 * amt;
  b[B.spine].rotation.z -= sx * 0.04 * amt;
}

/**
 * Mengangguk menyapa (dua kali), dipakai kalau kedua tangan memegang
 * barang atau sedang bekerja, jadi gayung/sapu tidak ikut dilambaikan.
 */
export function poseNod(fig, t, amt) {
  if (amt <= 0.001) return;
  const b = fig.bones;
  const k = Math.max(0, Math.sin(t * 5.5));
  b[B.head].rotation.x += (0.1 + 0.24 * k) * amt;
  b[B.spine].rotation.x += 0.1 * amt;
}

/** Tepuk tangan; rate = tepukan per detik. */
export function poseClap(fig, t, rate, amt) {
  if (amt <= 0.001) return;
  const b = fig.bones;
  const k = Math.pow(0.5 + 0.5 * Math.sin(t * rate * TAU), 2.5);
  to(b[B.armL], 'x', -0.98, amt);
  to(b[B.armR], 'x', -0.98, amt);
  to(b[B.armL], 'z', 0.1 - 0.36 * k, amt);
  to(b[B.armR], 'z', -0.1 + 0.36 * k, amt);
  to(b[B.foreL], 'x', -0.92, amt);
  to(b[B.foreR], 'x', -0.92, amt);
  to(b[B.foreL], 'z', 0, amt);
  to(b[B.foreR], 'z', 0, amt);
}

/**
 * Lightstick terangkat, berayun kiri-kanan mengikuti ketukan (satu
 * ayunan = dua ketukan). both = dua tangan.
 */
export function posePenlight(fig, beat, amt, { both = false, left = false, lift = 0 } = {}) {
  if (amt <= 0.001) return;
  const b = fig.bones;
  const sway = Math.sin(beat * Math.PI);
  const up = -1.95 - lift;
  if (!left || both) {
    to(b[B.armR], 'x', up, amt);
    to(b[B.armR], 'z', -0.16 + 0.4 * sway, amt);
    to(b[B.foreR], 'x', -0.32, amt);
    to(b[B.foreR], 'z', 0, amt);
  }
  if (left || both) {
    to(b[B.armL], 'x', up, amt);
    to(b[B.armL], 'z', 0.16 + 0.4 * sway, amt);
    to(b[B.foreL], 'x', -0.32, amt);
    to(b[B.foreL], 'z', 0, amt);
  }
  b[B.spine].rotation.z -= 0.05 * sway * amt;
  b[B.head].rotation.z += 0.04 * sway * amt;
}

/** Sorak: satu lengan teracung, memompa. */
export function poseCheer(fig, t, amt, left = false) {
  if (amt <= 0.001) return;
  const b = fig.bones;
  const pump = 0.5 + 0.5 * Math.sin(t * 7.5);
  const arm = left ? b[B.armL] : b[B.armR];
  const fore = left ? b[B.foreL] : b[B.foreR];
  const sx = left ? 1 : -1;
  to(arm, 'x', -2.7 - 0.18 * pump, amt);
  to(arm, 'z', sx * 0.22, amt);
  to(fore, 'x', -0.15 - 0.35 * pump, amt);
  to(fore, 'z', 0, amt);
}

/** Mengipas uchiwa (tangan kanan). */
export function poseFan(fig, t, amt) {
  if (amt <= 0.001) return;
  const b = fig.bones;
  to(b[B.armR], 'x', -0.72, amt);
  to(b[B.armR], 'z', -0.32, amt);
  to(b[B.foreR], 'x', -1.5, amt);
  to(b[B.foreR], 'z', 0.38 * Math.sin(t * 8.5), amt);
}

/** Lutut mengentak mengikuti ketukan (penonton berdiri). */
export function poseBounce(fig, beat, amt) {
  if (amt <= 0.001) return;
  const b = fig.bones;
  const k = (0.5 - 0.5 * Math.cos(beat * TAU)) * amt;
  const a = 0.3 * k;
  b[B.thighL].rotation.x -= a;
  b[B.thighR].rotation.x -= a;
  b[B.shinL].rotation.x += a * 2;
  b[B.shinR].rotation.x += a * 2;
  b[B.spine].rotation.x += a * 0.4;
  b[B.hips].position.y -= fig.m.legLen * (1 - Math.cos(a)) * 1.1;
}

/** Badan bergoyang di tempat duduk mengikuti ketukan. */
export function poseSeatSway(fig, beat, amt) {
  if (amt <= 0.001) return;
  const b = fig.bones;
  const s = Math.sin(beat * Math.PI);
  b[B.spine].rotation.z += 0.07 * s * amt;
  b[B.head].rotation.z -= 0.03 * s * amt;
  b[B.head].rotation.x += 0.05 * (0.5 - 0.5 * Math.cos(beat * TAU)) * amt;
}

/** Membaca buku di tangan kiri. */
export function poseRead(fig, t, amt) {
  if (amt <= 0.001) return;
  const b = fig.bones;
  to(b[B.armL], 'x', -0.55, amt);
  to(b[B.armL], 'z', -0.22, amt);
  to(b[B.foreL], 'x', -1.32, amt);
  to(b[B.foreL], 'y', 0.5, amt);
  to(b[B.armR], 'x', -0.42, amt);
  to(b[B.armR], 'z', 0.12, amt);
  to(b[B.foreR], 'x', -1.0, amt);
  b[B.head].rotation.x += (0.34 + 0.03 * Math.sin(t * 0.7)) * amt;
}

/** Tangan bertaut di punggung (menunggu, mengamati). */
export function poseHandsBehind(fig, amt) {
  if (amt <= 0.001) return;
  const b = fig.bones;
  to(b[B.armL], 'x', 0.42, amt);
  to(b[B.armR], 'x', 0.42, amt);
  to(b[B.armL], 'z', 0.02, amt);
  to(b[B.armR], 'z', -0.02, amt);
  to(b[B.foreL], 'x', -1.05, amt);
  to(b[B.foreR], 'x', -1.05, amt);
  to(b[B.foreL], 'z', -0.45, amt);
  to(b[B.foreR], 'z', 0.45, amt);
}

/** Lengan yang membawa barang (buku, keranjang, tongkat). */
export function poseCarry(fig, kind, phase, walkAmt) {
  const b = fig.bones;
  if (kind === 'book') {
    to(b[B.armL], 'x', -0.12, 1);
    to(b[B.foreL], 'x', -0.95, 1);
    to(b[B.armL], 'z', 0.05, 1);
  } else if (kind === 'basket') {
    to(b[B.armL], 'z', 0.3, 1);
    to(b[B.foreL], 'x', -0.3, 1);
  } else if (kind === 'cane') {
    const s = Math.sin(phase) * walkAmt;
    b[B.armR].rotation.x = -0.32 - 0.16 * s;
    b[B.armR].rotation.z = -0.1;
    b[B.foreR].rotation.x = 0.22 + 0.1 * s;
  }
}

/** Peregangan dua lengan ke atas (selingan saat menunggu lama). */
export function poseStretch(fig, t, amt) {
  if (amt <= 0.001) return;
  const b = fig.bones;
  to(b[B.armL], 'x', -2.9, amt);
  to(b[B.armR], 'x', -2.9, amt);
  to(b[B.armL], 'z', -0.2, amt);
  to(b[B.armR], 'z', 0.2, amt);
  to(b[B.foreL], 'x', -0.35, amt);
  to(b[B.foreR], 'x', -0.35, amt);
  b[B.spine].rotation.x -= 0.1 * amt;
  b[B.head].rotation.x -= 0.25 * amt;
}

/**
 * Menyapu dengan dua tangan: tangan kanan menggenggam gagang, tangan kiri
 * lebih atas di dekat dada. Satu sapuan ±2,4 detik: didorong cepat dari
 * kanan ke kiri, lalu diangkat sedikit dan ditarik pelan kembali. Badan
 * condong, lutut menekuk, pinggang ikut memutar. Ujung lidi menggaruk
 * busur di tanah depan kaki (ruang sosok, lewat IK lengan + pergelangan).
 */
const POLE_SWEEP_R = new Vector3(-1, -0.35, -0.5);
const POLE_SWEEP_L = new Vector3(1, -0.55, -0.15);
const _tip = new Vector3();
const _top = new Vector3();
const _dir = new Vector3();
const _grip = new Vector3();
const _local = new Vector3();
const _qProp = new Quaternion();

export function poseSweep(fig, t, amt) {
  if (amt <= 0.001) return;
  const b = fig.bones;
  const m = fig.m;
  const u = (t / 2.4) % 1;
  const push = u < 0.42 ? smooth01(u / 0.42) : 1 - smooth01((u - 0.42) / 0.58);
  const s = push * 2 - 1;
  const lift = u >= 0.42 ? Math.sin(((u - 0.42) / 0.58) * Math.PI) : 0;
  const bend = 0.14 * amt;
  b[B.thighL].rotation.x -= bend;
  b[B.thighR].rotation.x -= bend;
  b[B.shinL].rotation.x += bend * 2;
  b[B.shinR].rotation.x += bend * 2;
  b[B.hips].position.y -= m.legLen * (1 - Math.cos(bend)) * 2;
  b[B.spine].rotation.x += 0.26 * amt;
  b[B.spine].rotation.y += 0.16 * s * amt;
  b[B.hips].rotation.y -= 0.05 * s * amt;
  b[B.head].rotation.y -= 0.12 * s * amt;
  b[B.head].rotation.x += 0.24 * amt;
  _tip.set(-0.07 + 0.15 * s, 0.006 + 0.025 * lift, 0.31 - 0.035 * s * s);
  _top.set(0.06 + 0.03 * s, m.shoulderY - 0.08, 0.17);
  _dir.subVectors(_top, _tip).normalize();
  _qProp.setFromUnitVectors(UP, _dir);
  _local.set(0, -m.hs * HAND_GRIP - BROOM.grip, BROOM.z);
  holdProp(fig, false, _qProp, _local, _tip, POLE_SWEEP_R, amt);
  _grip.copy(_tip).addScaledVector(_dir, BROOM.grip + 0.13);
  reachArm(fig, true, _grip, POLE_SWEEP_L, amt, m.hs * 0.12);
}

/**
 * Sapu dibawa tegak seperti tongkat saat berjalan: lengan kanan menekuk,
 * ujung lidi sedikit di atas tanah, ikut condong dengan langkah.
 */
const POLE_CARRY_R = new Vector3(-0.6, -0.3, -1);
const POLE_CARRY_L = new Vector3(0.6, -0.3, -1);
export function poseCarryStaff(fig, phase, walkAmt, amt = 1) {
  if (amt <= 0.001) return;
  const m = fig.m;
  const s = Math.sin(phase) * walkAmt;
  _grip.set(-m.shoulderX - 0.012, BROOM.grip + 0.035, 0.12 + 0.016 * s);
  _qProp.setFromAxisAngle(X_AXIS, 0.07 * s);
  _local.set(0, -m.hs * HAND_GRIP, 0);
  holdProp(fig, false, _qProp, _local, _grip, POLE_CARRY_R, amt);
}

/** Lentera dijinjing di depan samping badan (tangan yang bebas). */
export function poseLantern(fig, left, phase, walkAmt, amt) {
  if (amt <= 0.001) return;
  const m = fig.m;
  const sx = left ? 1 : -1;
  const s = Math.sin(phase) * walkAmt;
  _grip.set(sx * (m.shoulderX - 0.03), m.shoulderY - m.upperLen * 1.32, 0.15 + 0.014 * s);
  _local.set(0, -m.hs * HAND_GRIP, 0);
  holdProp(fig, left, Q_UPRIGHT, _local, _grip, left ? POLE_CARRY_L : POLE_CARRY_R, amt);
}

/** Membungkuk hormat (ojigi): badan dan kepala menunduk, tangan di paha. */
export function poseBow(fig, amt) {
  if (amt <= 0.001) return;
  const b = fig.bones;
  b[B.spine].rotation.x += 0.62 * amt;
  b[B.head].rotation.x += 0.2 * amt;
  b[B.hips].rotation.x += 0.08 * amt;
  to(b[B.armL], 'x', -0.6, amt);
  to(b[B.armR], 'x', -0.6, amt);
  to(b[B.armL], 'z', 0.05, amt);
  to(b[B.armR], 'z', -0.05, amt);
  to(b[B.foreL], 'x', -0.1, amt);
  to(b[B.foreR], 'x', -0.1, amt);
}

/**
 * Mengetuk pintu dengan tangan kanan: tiga ketukan, jeda mendengarkan
 * (kepala sedikit miring), lalu mengetuk lagi.
 */
export function poseKnock(fig, t, amt) {
  if (amt <= 0.001) return;
  const b = fig.bones;
  const ph = t % 2.4;
  const tap = ph < 0.72 ? Math.max(0, Math.sin((ph / 0.24) * Math.PI)) : 0;
  const listen = smooth01((ph - 0.9) / 0.4) * (1 - smooth01((ph - 2.1) / 0.3));
  to(b[B.armR], 'x', -1.2, amt);
  to(b[B.armR], 'z', -0.04, amt);
  to(b[B.foreR], 'x', -1.0 + 0.32 * tap, amt);
  to(b[B.foreR], 'z', 0.2, amt);
  b[B.head].rotation.z += 0.12 * listen * amt;
  b[B.head].rotation.x += 0.05 * listen * amt;
}

/** Menimba air sumur: tangan kanan menarik tali bergantian naik-turun. */
export function poseDrawWater(fig, t, amt) {
  if (amt <= 0.001) return;
  const b = fig.bones;
  const u = 0.5 + 0.5 * Math.sin(t * 3.1);
  b[B.spine].rotation.x += 0.14 * amt;
  b[B.head].rotation.x += 0.18 * amt;
  to(b[B.armR], 'x', mix(-2.45, -1.15, u), amt);
  to(b[B.armR], 'z', -0.12, amt);
  to(b[B.foreR], 'x', mix(-0.2, -0.95, u), amt);
  to(b[B.foreR], 'z', 0, amt);
  b[B.hips].position.y -= 0.004 * u * amt;
}

/**
 * Memercik air dengan gayung (tangan kanan) dari ember (tangan kiri). Ember
 * dipegang tegak di depan pinggang kiri; mangkuk gayung benar-benar masuk
 * ke air ember dan menciduk (mulut menghadap atas), diangkat, diayun ke
 * depan sambil dimiringkan (air terlempar), lalu kembali ke atas ember.
 * Mengembalikan 1 saat air lepas (untuk memunculkan percikan).
 */
const POLE_SPR_R = new Vector3(-1, -0.45, -0.35);
const POLE_SPR_L = new Vector3(1, -0.6, -0.25);
const _bk = new Vector3();
const _water = new Vector3();
const _cupP = new Vector3();
const _hDir = new Vector3();
const _mouth = new Vector3();
const _bx = new Vector3();
const _mb = new Matrix4();
// [fase, posisi mangkuk relatif permukaan air ember, arah gagang (mangkuk →
// tangan), arah mulut mangkuk]. Posisi "fwd" relatif genggaman ember.
const SPRINKLE_KEYS = [
  [0.0, [0.0, 0.055, 0.0], [-0.8, 0.5, -0.28], [0, 1, 0]],
  [0.38, [-0.006, -0.008, 0.0], [-0.8, 0.5, -0.28], [0.18, 1, 0]],
  [0.62, [0.012, -0.006, 0.008], [-0.8, 0.5, -0.28], [0, 1, 0.05]],
  [0.86, [0.0, 0.085, 0.02], [-0.72, 0.55, -0.32], [0, 1, 0.1]],
  [1.14, [-0.07, 0.15, 0.2], [-0.32, 0.55, -0.76], [0, 0.25, 1]],
  [1.5, [-0.06, 0.12, 0.2], [-0.32, 0.5, -0.78], [0, -0.35, 1]],
  [2.1, [-0.01, 0.07, 0.04], [-0.74, 0.5, -0.36], [0, 1, 0.2]],
  [2.6, [0.0, 0.055, 0.0], [-0.8, 0.5, -0.28], [0, 1, 0]],
];

function basisQuat(out, yAxis, zHint) {
  _mouth.copy(zHint).addScaledVector(yAxis, -zHint.dot(yAxis)).normalize();
  _bx.crossVectors(yAxis, _mouth);
  _mb.makeBasis(_bx, yAxis, _mouth);
  return out.setFromRotationMatrix(_mb);
}

export function poseSprinkle(fig, t, amt) {
  if (amt <= 0.001) return 0;
  const ph = t % 2.6;
  const b = fig.bones;
  const m = fig.m;
  let k = 0;
  while (k < SPRINKLE_KEYS.length - 2 && ph >= SPRINKLE_KEYS[k + 1][0]) k++;
  const A = SPRINKLE_KEYS[k];
  const Bk = SPRINKLE_KEYS[k + 1];
  const e = smooth01((ph - A[0]) / (Bk[0] - A[0]));
  const dip = ph < 0.86 || ph > 2.1 ? 1 : 0;
  const fling = ph > 0.9 && ph < 1.6 ? 1 : 0;
  b[B.spine].rotation.x += (0.12 + 0.07 * dip) * amt;
  b[B.spine].rotation.y += (0.08 * dip - 0.1 * fling) * amt;
  b[B.head].rotation.x += (0.14 + 0.1 * dip) * amt;
  // Ember tegak di depan pinggang kiri.
  _bk.set(m.shoulderX * 0.5, m.hipY + 0.075, 0.15);
  _local.set(0, -m.hs * HAND_GRIP, 0);
  holdProp(fig, true, Q_UPRIGHT, _local, _bk, POLE_SPR_L, amt);
  _water.set(_bk.x + BUCKET.dx, _bk.y + BUCKET.dy + BUCKET.water, _bk.z + BUCKET.dz);
  _cupP.set(mix(A[1][0], Bk[1][0], e), mix(A[1][1], Bk[1][1], e), mix(A[1][2], Bk[1][2], e)).add(_water);
  _hDir.set(mix(A[2][0], Bk[2][0], e), mix(A[2][1], Bk[2][1], e), mix(A[2][2], Bk[2][2], e)).normalize();
  _dir.set(mix(A[3][0], Bk[3][0], e), mix(A[3][1], Bk[3][1], e), mix(A[3][2], Bk[3][2], e)).normalize();
  basisQuat(_qProp, _hDir, _dir);
  _local.set(0, -m.hs * HAND_GRIP - LADLE.cup, LADLE.z);
  holdProp(fig, false, _qProp, _local, _cupP, POLE_SPR_R, amt);
  return ph > 1.02 && ph < 1.24 ? 1 : 0;
}

/** Melihat-lihat dagangan di meja kios: condong, menunduk, menunjuk. */
export function poseBrowse(fig, t, amt) {
  if (amt <= 0.001) return;
  const b = fig.bones;
  const k = 0.5 + 0.5 * Math.sin(t * 0.9);
  b[B.spine].rotation.x += 0.16 * amt;
  b[B.head].rotation.x += (0.3 + 0.06 * k) * amt;
  b[B.head].rotation.y += 0.2 * Math.sin(t * 0.45) * amt;
  to(b[B.armR], 'x', -0.95 - 0.12 * k, amt);
  to(b[B.armR], 'z', 0.08, amt);
  to(b[B.foreR], 'x', -0.42 + 0.12 * k, amt);
  to(b[B.foreR], 'z', 0, amt);
}

/**
 * Anak bermain: kedua lengan terentang, melompat kecil-kecil (pemanggil
 * memutar badan dan mengangkat sosok sesuai `hop`). Mengembalikan tinggi
 * lompatan dalam satuan sosok.
 */
export function posePlay(fig, t, amt) {
  if (amt <= 0.001) return 0;
  const b = fig.bones;
  const c = Math.abs(Math.sin(t * 5.2));
  const land = 1 - c;
  // Main pesawat: tangan terentang dan miring bergantian seperti sayap,
  // badan ikut condong ke sayap yang turun.
  const bank = Math.sin(t * 1.7);
  to(b[B.armL], 'z', 1.22 + 0.08 * c + 0.28 * bank, amt);
  to(b[B.armR], 'z', -1.22 - 0.08 * c + 0.28 * bank, amt);
  b[B.spine].rotation.z += 0.13 * bank * amt;
  b[B.head].rotation.z -= 0.08 * bank * amt;
  to(b[B.armL], 'x', -0.1, amt);
  to(b[B.armR], 'x', -0.1, amt);
  to(b[B.foreL], 'x', -0.1, amt);
  to(b[B.foreR], 'x', -0.1, amt);
  const k = 0.22 * land * amt;
  b[B.thighL].rotation.x -= k;
  b[B.thighR].rotation.x -= k;
  b[B.shinL].rotation.x += k * 2;
  b[B.shinR].rotation.x += k * 2;
  b[B.hips].position.y -= fig.m.legLen * (1 - Math.cos(k)) * 2;
  b[B.head].rotation.x -= 0.15 * amt;
  return 0.05 * c * amt;
}

function smooth01(x) {
  const v = clamp(x, 0, 1);
  return v * v * (3 - 2 * v);
}
