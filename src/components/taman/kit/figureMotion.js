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
 * poseLook menutup urutan itu dengan peredam (settle): tulang mengejar pose
 * sasaran secara halus, badan berbelok dan berhenti tanpa sentakan, dan
 * kaki ikut melangkah kecil saat berputar di tempat.
 *
 * Arah (sosok menghadap +z, kiri = +x):
 *   lengan: rotation.x negatif = ke depan; armL.z positif / armR.z
 *     negatif = menjauh dari badan; fore.x negatif = siku menekuk.
 *   paha: rotation.x negatif = ke depan; betis: x positif = lutut menekuk.
 *   kepala: y positif = menoleh ke kiri sosok; x negatif = mendongak.
 */
import { Matrix4, Object3D, Quaternion, Vector3 } from 'three';
import { B, BROOM, BUCKET, HAND_GRIP, LADLE } from './figureKit';

const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const mix = (a, b, t) => a + (b - a) * t;

function to(bone, axis, target, amt) {
  bone.rotation[axis] = mix(bone.rotation[axis], target, amt);
  // Lengan yang tadinya dipecahkan IK (duduk) diluruskan dulu putarannya.
  if (axis === 'x') bone.rotation.y *= 1 - amt;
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
  b[B.smile].scale.setScalar(1);
  b[B.talk].scale.setScalar(0.001);
  faceBlink(fig);
}

/**
 * Kedipan: tiap sosok punya jadwalnya sendiri (2–6 detik sekali, kadang
 * dua kali beruntun). Dipanggil poseReset, jadi semua sosok berkedip.
 */
let blinkSeq = 0;
function faceBlink(fig) {
  const now = performance.now() / 1000;
  let k = fig.blink;
  if (!k) k = fig.blink = { n: ++blinkSeq, at: now + ((blinkSeq * 0.618) % 1) * 5 };
  const u = (now - k.at) / 0.17;
  if (u > 1) {
    k.n = (k.n * 16807 + 11) % 2147483647;
    const r = (k.n % 1000) / 1000;
    k.at = now + (r < 0.15 ? 0.12 : 1.8 + r * 4.2);
  }
  fig.bones[B.eyes].scale.y = u > 0 && u < 1 ? 1 - 0.9 * Math.sin(u * Math.PI) : 1;
}

/** Bicara: senyum berganti mulut yang membuka-menutup tak seragam. */
export function poseTalk(fig, t, amt) {
  if (amt <= 0.02) return;
  const b = fig.bones;
  const syll = Math.abs(Math.sin(t * 8.3) * 0.7 + Math.sin(t * 13.7 + 1.3) * 0.45);
  const pause = smooth01(1.6 + 2.2 * Math.sin(t * 1.35));
  const open = clamp(syll * pause, 0, 1) * amt;
  const show = smooth01(open * 5);
  b[B.smile].scale.setScalar(Math.max(0.001, 1 - show));
  b[B.talk].scale.set(Math.max(0.001, show * (1.15 - 0.3 * open)), Math.max(0.001, show * (0.3 + 0.85 * open)), Math.max(0.001, show));
  b[B.head].rotation.x += 0.035 * Math.sin(t * 4.1) * pause * amt;
  b[B.head].rotation.z += 0.03 * Math.sin(t * 1.9) * amt;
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
  // Tumpuan berpindah pelan dari kaki ke kaki lalu bertahan sebentar;
  // lutut kaki yang santai menekuk, bahu dan kepala mengimbangi.
  const raw = Math.sin(t * 0.36 + seed * 2.3);
  const sway = clamp(raw * 1.9, -1, 1) * amt;
  const loose = 0.17 * Math.abs(sway);
  const side = sway > 0 ? 'R' : 'L';
  b[B.hips].rotation.z += sway * 0.05;
  b[B.hips].position.x = sway * 0.012;
  b[B.thighL].rotation.z -= sway * 0.05 + 0.02 * sway;
  b[B.thighR].rotation.z -= sway * 0.05 + 0.02 * sway;
  b[B[`thigh${side}`]].rotation.x -= loose;
  b[B[`shin${side}`]].rotation.x += loose * 1.7;
  b[B[`foot${side}`]].rotation.x -= loose * 0.7;
  b[B.spine].rotation.z -= sway * 0.06;
  b[B.spine].rotation.y += sway * 0.04;
  b[B.head].rotation.z += sway * 0.03;
  poseIdleHands(fig, t, seed, clamp((amt - 0.75) * 4, 0, 1));
}

/**
 * Tangan yang menganggur: sesekali bertaut di depan perut, bertolak
 * pinggang, atau menaruh tangan di dada. Tangan yang membawa barang dibiarkan.
 * Pose lain yang dipanggil sesudahnya tetap menimpa lapisan ini.
 */
const LEFT_GEAR = ['book', 'basket', 'bucket'];
const HEAD_GEAR = ['caping', 'brim', 'hood', 'headphones', 'beret'];
const RIGHT_GEAR = ['cane', 'uchiwa', 'broom', 'ladle'];
const _idle = new Vector3();
const _pole = new Vector3();
function poseIdleHands(fig, t, seed, amt) {
  // Gerak selingan (figureSelingan.js) sedang memakai tangannya.
  amt *= 1 - (fig.selingan ?? 0);
  if (amt <= 0.001) return;
  const m = fig.m;
  const gear = fig.s.gear;
  const freeL = !gear.some((g) => LEFT_GEAR.includes(g));
  const freeR = !gear.some((g) => RIGHT_GEAR.includes(g));
  const clock = t / 9 + seed * 0.37;
  const n = Math.floor(clock);
  const u = clock - n;
  let k = smooth01(u / 0.09) * smooth01((0.72 - u) / 0.09) * amt;
  if (k <= 0.001) return;
  const pick = ((Math.imul(n + 7, 2654435761) ^ Math.imul(Math.round(seed * 10) + 3, 40503)) >>> 8) % 9;
  // Siku yang melebar hanya kalau di kiri-kanannya lega (fig.lega, diisi Warga.jsx).
  if (pick === 1 || pick >= 5) k *= fig.lega ?? 1;
  const front = m.sw * 0.84;
  // Tutup kepala: tangan tidak ke kepala.
  const tutup = gear.some((g) => HEAD_GEAR.includes(g));
  if (pick === 0 && freeL && freeR) {
    // Bertaut di depan perut.
    for (const left of [true, false]) {
      const sx = left ? 1 : -1;
      _idle.set(sx * 0.02, m.waistY - 0.03, front + (left ? 0.05 : 0.034));
      reachArm(fig, left, _idle, _pole.set(sx, -0.5, -0.35), k, m.hs * 0.2);
    }
  } else if (pick === 1 && (freeL || freeR)) {
    // Bertolak pinggang satu tangan.
    const left = freeL;
    const sx = left ? 1 : -1;
    _idle.set(sx * (m.hw + 0.018), m.waistY - 0.035, 0.03);
    reachArm(fig, left, _idle, _pole.set(sx, 0, -0.45), k, 0);
  } else if (pick === 2 && freeR) {
    // Tangan di dada, kepala sedikit miring.
    _idle.set(-m.hs * 0.12, m.headY - m.hs * 1.12, m.hs * 0.98);
    fig.bones[B.head].rotation.z -= 0.08 * k;
    fig.bones[B.head].rotation.x += 0.05 * k;
    reachArm(fig, false, _idle, _pole.set(-0.35, -1, 0.15), k, m.hs * 0.24);
  } else if (pick === 5 && freeL && freeR) {
    // Bertolak pinggang dua tangan, dada membusung.
    fig.bones[B.spine].rotation.x -= 0.05 * k;
    for (const left of [true, false]) {
      const sx = left ? 1 : -1;
      _idle.set(sx * (m.hw + 0.018), m.waistY - 0.035, 0.03);
      reachArm(fig, left, _idle, _pole.set(sx, 0, -0.45), k, 0);
    }
  } else if (pick === 6 && (freeL || freeR) && !tutup) {
    // Menggaruk belakang kepala.
    const left = !freeR;
    const sx = left ? 1 : -1;
    const g = Math.sin(t * 11) * 0.008;
    _idle.set(sx * m.hs * 0.62, m.headY + m.hs * 0.12 + g, -m.hs * 0.82);
    fig.bones[B.head].rotation.x += 0.14 * k;
    fig.bones[B.head].rotation.z -= sx * 0.08 * k;
    reachArm(fig, left, _idle, _pole.set(sx, 0.25, 0.1), k, m.hs * 0.12);
  } else if (pick === 7 && (freeL || freeR) && !tutup) {
    // Meneduhi mata, memandang jauh.
    const left = !freeR;
    const sx = left ? 1 : -1;
    _idle.set(sx * m.hs * 0.42, m.headY + m.hs * 0.46, m.hs * 1.02);
    fig.bones[B.head].rotation.y += 0.3 * Math.sin(t * 0.7 + seed) * k;
    fig.bones[B.spine].rotation.x += 0.05 * k;
    reachArm(fig, left, _idle, _pole.set(sx, -0.15, 0.1), k, m.hs * 0.1);
  } else if (pick === 3 && freeL && freeR && fig.s.outfit !== 'robe' && fig.s.body !== 'short') {
    // Bersedekap: kedua lengan bersilang di depan dada.
    const y = mix(m.waistY, m.shoulderY, 0.42);
    _idle.set(-m.sw * 0.3, y + 0.004, front + 0.012);
    reachArm(fig, true, _idle, _pole.set(0.25, -1, 0), k, 0);
    _idle.set(m.sw * 0.3, y - 0.004, front + 0.044);
    reachArm(fig, false, _idle, _pole.set(-0.25, -1, 0), k, 0);
  }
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
  b[B.footL].rotation.x -= 0.08 * amt;
  b[B.footR].rotation.x -= 0.08 * amt;
  b[B.hips].position.y -= fig.m.legLen * (1 - Math.cos(0.08)) * 2 * amt;
}

/**
 * Siklus langkah. phase bertambah π per langkah. st: { stride, swing,
 * holdL, holdR } — lengan yang memegang barang hampir tidak berayun.
 */
export function poseWalk(fig, phase, amt, st = {}) {
  fig.walkAmt = amt;
  if (amt <= 0.001) return;
  const b = fig.bones;
  const m = fig.m;
  const stride = (st.stride ?? 0.42) * amt;
  const swing = (st.swing ?? 0.34) * amt;
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  b[B.thighL].rotation.x -= s * stride;
  b[B.thighR].rotation.x += s * stride;
  b[B.shinL].rotation.x += (0.05 + smooth01(c) * 0.8) * amt;
  b[B.shinR].rotation.x += (0.05 + smooth01(-c) * 0.8) * amt;
  // Telapak rata saat menapak; kaki yang diayun ujungnya tetap menunduk.
  b[B.footL].rotation.x -= (b[B.thighL].rotation.x + b[B.shinL].rotation.x) * (1 - 0.7 * smooth01(c)) * amt;
  b[B.footR].rotation.x -= (b[B.thighR].rotation.x + b[B.shinR].rotation.x) * (1 - 0.7 * smooth01(-c)) * amt;
  b[B.hips].position.y -= m.legLen * (1 - Math.cos(stride * s)) + 0.003 * amt * c * c;
  b[B.hips].rotation.y -= 0.12 * s * amt;
  b[B.spine].rotation.y += 0.19 * s * amt;
  b[B.spine].rotation.x += 0.05 * amt;
  // Kepala tetap menghadap ke depan walau bahu berputar.
  b[B.head].rotation.y -= 0.07 * s * amt;
  b[B.hips].rotation.z += 0.045 * c * amt;
  b[B.spine].rotation.z -= 0.05 * c * amt;
  const kl = st.holdL ? 0.25 : 1;
  const kr = st.holdR ? 0.25 : 1;
  b[B.armL].rotation.x += s * swing * kl;
  b[B.armR].rotation.x -= s * swing * kr;
  b[B.foreL].rotation.x -= (0.26 - 0.2 * s) * amt * kl;
  b[B.foreR].rotation.x -= (0.26 + 0.2 * s) * amt * kr;
}

/** Kepala (dan sedikit badan) menoleh ke arah yaw/pitch relatif badan. */
export function poseLook(fig, yaw, pitch, amt = 1) {
  const b = fig.bones;
  const y = clamp(yaw, -1.25, 1.25) * amt;
  const p = clamp(pitch, -0.7, 0.45) * amt;
  b[B.head].rotation.y += y * 0.78;
  b[B.spine].rotation.y += y * 0.22;
  b[B.head].rotation.x += p;
  settle(fig);
}

/* ------------------------------------------------------------------ */
/* Peredam gerak                                                       */
/* ------------------------------------------------------------------ */

// [tulang, laju dasar]. Kaki paling patuh (tapaknya tidak boleh selip);
// makin ke ujung makin lambat, jadi lengan dan kepala menyusul badan.
const SOFT_BONES = [
  [B.hips, 15],
  [B.spine, 10],
  [B.head, 7.5],
  [B.armL, 9],
  [B.foreL, 8.5],
  [B.handL, 9],
  [B.armR, 9],
  [B.foreR, 8.5],
  [B.handR, 9],
  [B.thighL, 17],
  [B.shinL, 17],
  [B.thighR, 17],
  [B.shinR, 17],
  [B.footL, 17],
  [B.footR, 17],
];
const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Pegas teredam kritis: berangkat dan tiba pelan. st = { x, v }. */
function spring(st, target, time, dt) {
  const w = 2 / time;
  const e = 1 / (1 + w * dt + 0.48 * (w * dt) ** 2 + 0.235 * (w * dt) ** 3);
  const d = st.x - target;
  const k = (st.v + w * d) * dt;
  st.v = (st.v - w * k) * e;
  st.x = target + (d + k) * e;
}

/**
 * Dipasang di mesh.updateMatrix: badan digambar di letak pegasnya, dihitung
 * dari letak grup yang terakhir (pemanggil baru menggeser grup sesudah pose).
 */
function followRoot() {
  const s = this.userData.soft;
  const g = this.parent;
  let x = 0;
  let z = 0;
  let yaw = 0;
  if (g && performance.now() / 1000 - s.at < 0.3) {
    let dx = s.px.x - g.position.x;
    let dz = s.pz.x - g.position.z;
    if (Math.hypot(dx, dz) < 0.4) {
      dx += s.give.x;
      dz += s.give.z;
      const c = Math.cos(g.rotation.y);
      const n = Math.sin(g.rotation.y);
      const k = 1 / (g.scale.x || 1);
      x = (c * dx - n * dz) * k;
      z = (n * dx + c * dz) * k;
      yaw = wrapPi(s.yaw.x - g.rotation.y);
    }
  }
  this.position.x = x;
  this.position.z = z;
  this.rotation.y = yaw;
  // Bayangan bulat di tanah ikut bergeser.
  if (s.blob) {
    s.blob.position.x = x;
    s.blob.position.z = z;
  }
  Object3D.prototype.updateMatrix.call(this);
}

/*
 * Memberi jalan: pemanggil menggeser grup tanpa tahu letak semua orang,
 * jadi di sini yang berpapasan bergeser ke samping sebelum bersentuhan,
 * dan yang berdiri di titik yang sama saling merenggang. Yang duduk tetap.
 * CROWD: letak tiap sosok di dunia pada bingkai terakhirnya.
 */
const CROWD = new Map();
let crowdSeq = 0;
const _cw = new Vector3();
const _cq = new Quaternion();
const _ce = new Vector3();
const GIVE_MAX = 0.5;

function giveWay(fig, s, g, now, dt, seated) {
  let me = CROWD.get(fig.mesh);
  if (!me) CROWD.set(fig.mesh, (me = { id: ++crowdSeq, x: 0, y: 0, z: 0, hx: 0, hz: 1, r: (fig.m.sw + 0.075) * fig.m.scale, walks: false, seated, at: 0 }));
  const room = g.parent;
  _cw.copy(g.position);
  _ce.set(Math.sin(g.rotation.y), 0, Math.cos(g.rotation.y));
  if (room) {
    _cw.applyMatrix4(room.matrixWorld);
    _ce.transformDirection(room.matrixWorld);
  }
  me.hx = _ce.x;
  me.hz = _ce.z;
  me.walks = (fig.walkAmt || 0) > 0.25;
  me.seated = seated;
  // Letak yang terlihat = letak dari pemanggil + geseran memberi jalan.
  me.x = _cw.x + s.gx;
  me.y = _cw.y;
  me.z = _cw.z + s.gz;
  let touch = 0;
  if (!seated && g.visible) {
    for (const [mesh, o] of CROWD) {
      if (o === me) continue;
      if (now - o.at > 0.5) {
        if (now - o.at > 5) CROWD.delete(mesh);
        continue;
      }
      let nx = me.x - o.x;
      let nz = me.z - o.z;
      const need = me.r + o.r;
      const d = Math.hypot(nx, nz);
      if (d > need + 0.4 || Math.abs(o.y - me.y) > 0.4) continue;
      // Yang berjalan mengalah pada yang diam; yang duduk tidak bergeser.
      const share = o.seated || (me.walks && !o.walks) ? 1 : me.walks === o.walks ? 0.5 : 0.12;
      if (d > 0.01) {
        nx /= d;
        nz /= d;
      } else {
        nx = me.id < o.id ? me.hz : -me.hz;
        nz = me.id < o.id ? -me.hx : me.hx;
      }
      // Tidak boleh saling masuk: dorong keluar sepanjang garis penghubung.
      const over = need - d;
      if (over > 0) {
        const k = over * share * (1 - Math.exp(-13 * dt));
        s.gx += nx * k;
        s.gz += nz * k;
      }
      const near = 1 - smooth01((d - need) / 0.4);
      touch = Math.max(touch, near);
      // Mendekat dari depan: menepi lebih awal, ke sisi yang sudah lebih
      // dekat; kalau segaris, masing-masing ke kirinya sendiri.
      const ahead = -(nx * me.hx + nz * me.hz);
      if (me.walks && ahead > 0.2) {
        const lat = nx * me.hz - nz * me.hx;
        const facing = me.hx * o.hx + me.hz * o.hz < 0;
        const side = Math.abs(lat) > 0.12 ? Math.sign(lat) : facing || !o.walks || me.id < o.id ? 1 : -1;
        const v = 0.42 * near * Math.min(1, ahead * 1.4) * Math.max(0.3, share) * dt * side;
        s.gx += me.hz * v;
        s.gz -= me.hx * v;
      }
    }
  }
  // Sesudah lewat: kembali pelan ke jalurnya.
  const back = Math.exp(-(0.25 + 2.2 * (1 - touch)) * dt);
  s.gx *= back;
  s.gz *= back;
  const l = Math.hypot(s.gx, s.gz);
  if (l > GIVE_MAX) {
    s.gx *= GIVE_MAX / l;
    s.gz *= GIVE_MAX / l;
  }
  me.x = _cw.x + s.gx;
  me.z = _cw.z + s.gz;
  me.at = now;
  // Kembali ke ruang induk grup; sedikit diredam supaya tidak bergetar.
  _cw.set(s.gx, 0, s.gz);
  if (room) _cw.applyQuaternion(room.getWorldQuaternion(_cq).invert());
  s.give.lerp(_cw, 1 - Math.exp(-14 * dt));
}

function settle(fig) {
  const now = performance.now() / 1000;
  const b = fig.bones;
  const g = fig.mesh.parent;
  let s = fig.soft;
  // Pertama kali, atau lama tak tampak: langsung di posenya.
  const fresh = !s || now - s.at > 0.3;
  if (!s) {
    s = fig.soft = {
      at: now,
      q: SOFT_BONES.map(() => ({ q: new Quaternion(), last: new Quaternion(), speed: 0 })),
      hip: new Vector3(),
      yaw: { x: 0, v: 0 },
      px: { x: 0, v: 0 },
      pz: { x: 0, v: 0 },
      gx: 0,
      gz: 0,
      give: new Vector3(),
      blob: g?.children.find((o) => o !== fig.mesh && /^Circle/.test(o.geometry?.type || '')) || null,
      turn: 0,
      step: 0,
    };
    fig.mesh.userData.soft = s;
    fig.mesh.updateMatrix = followRoot;
  }
  const dt = Math.min(0.05, now - s.at);
  s.at = now;

  // Letak badan: grupnya digeser pemanggil dengan laju tetap, sosoknya
  // menyusul lewat pegas, jadi mulai dan berhenti tidak menyentak.
  if (g) {
    const yaw = g.rotation.y;
    const far = Math.hypot(g.position.x - s.px.x, g.position.z - s.pz.x) > 0.4;
    if (fresh || far) {
      s.yaw.x = yaw;
      s.px.x = g.position.x;
      s.pz.x = g.position.z;
      s.yaw.v = s.px.v = s.pz.v = 0;
      s.turn = 0;
    } else if (dt > 0) {
      s.yaw.x = yaw + wrapPi(s.yaw.x - yaw);
      spring(s.yaw, yaw, 0.2, dt);
      spring(s.px, g.position.x, 0.13, dt);
      spring(s.pz, g.position.z, 0.13, dt);
    }

    // Berbelok: kepala mendahului, badan condong; kalau berdiri, kakinya
    // melangkah kecil alih-alih berputar seperti patung.
    const w = s.yaw.v;
    b[B.head].rotation.y += clamp(w * 0.13, -0.4, 0.4);
    b[B.spine].rotation.y += clamp(w * 0.05, -0.16, 0.16);
    const walk = fig.walkAmt || 0;
    b[B.hips].rotation.z -= clamp(w * 0.03, -0.08, 0.08) * walk;
    giveWay(fig, s, g, now, dt, (fig.seated || 0) > 0.5 || b[B.hips].position.y < fig.m.hipY * 0.8);
    const stands = (fig.seated || 0) < 0.05 && Math.abs(b[B.thighL].rotation.x) < 0.75 && b[B.hips].position.y > fig.m.hipY * 0.86;
    const want = stands ? clamp((Math.abs(w) - 0.3) / 1.1, 0, 1) * (1 - walk) : 0;
    s.turn += (want - s.turn) * (1 - Math.exp(-9 * dt));
    if (s.turn > 0.01) {
      s.step += dt * (5 + 1.6 * Math.min(4, Math.abs(w)));
      const p = Math.sin(s.step);
      for (const [side, u] of [['L', smooth01(p)], ['R', smooth01(-p)]]) {
        const lift = u * 0.42 * s.turn;
        b[B[`thigh${side}`]].rotation.x -= lift;
        b[B[`shin${side}`]].rotation.x += lift * 1.9;
        b[B[`foot${side}`]].rotation.x -= lift * 0.7;
      }
      b[B.hips].rotation.z += 0.035 * p * s.turn;
      b[B.spine].rotation.z -= 0.035 * p * s.turn;
    }
  }

  // Tulang: saringan yang melonggar saat geraknya memang cepat (melambai,
  // tepuk tangan), dan mengunci pelan saat posenya berganti.
  for (let i = 0; i < SOFT_BONES.length; i++) {
    const [id, base] = SOFT_BONES[i];
    const e = s.q[i];
    const q = b[id].quaternion;
    if (fresh) {
      e.q.copy(q);
      e.speed = 0;
    } else if (dt > 0) {
      const v = Math.min(7, e.last.angleTo(q) / dt);
      e.speed += (v - e.speed) * (1 - Math.exp(-7 * dt));
      e.last.copy(q);
      e.q.slerp(q, 1 - Math.exp(-(base + 4.5 * e.speed) * dt));
      q.copy(e.q);
      continue;
    }
    if (fresh) e.last.copy(q);
    else q.copy(e.q);
  }
  const h = b[B.hips].position;
  if (fresh) s.hip.copy(h);
  else s.hip.lerp(h, 1 - Math.exp(-17 * dt));
  h.copy(s.hip);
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
  // Menyapa dengan senyum lebih lebar.
  b[B.smile].scale.set(1 + 0.35 * amt, 1 + 0.25 * amt, 1);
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

/** Lompat bintang (anak-anak): jongkok kecil, lalu tangan dan kaki membuka. */
export function poseLompat(fig, t, amt) {
  if (amt <= 0.001) return 0;
  const b = fig.bones;
  const u = (t * 1.15) % 1;
  // Empat hitungan melompat, lalu istirahat satu hitungan.
  const main = Math.floor(t * 1.15) % 5 === 4 ? 0 : 1;
  const naik = main * Math.sin(Math.PI * clamp((u - 0.22) / 0.56, 0, 1));
  const tekuk = main * (smooth01(u / 0.12) * smooth01((0.3 - u) / 0.14) + 0.7 * smooth01((u - 0.72) / 0.1) * smooth01((1 - u) / 0.16));
  const buka = smooth01(naik * 1.4);
  for (const [arm, fore, thigh, shin, foot, sx] of [
    [B.armL, B.foreL, B.thighL, B.shinL, B.footL, 1],
    [B.armR, B.foreR, B.thighR, B.shinR, B.footR, -1],
  ]) {
    to(b[arm], 'x', 0.3 * tekuk - 0.1, amt);
    to(b[arm], 'z', sx * (0.2 + 2.2 * buka), amt);
    to(b[fore], 'x', -0.2 - 0.3 * tekuk, amt);
    to(b[fore], 'z', 0, amt);
    const k = 0.5 * tekuk * amt;
    b[thigh].rotation.x -= k;
    b[thigh].rotation.z += sx * 0.34 * buka * amt;
    b[shin].rotation.x += k * 2;
    b[foot].rotation.x += (0.5 * buka - k / amt) * amt;
  }
  b[B.hips].position.y -= fig.m.legLen * (1 - Math.cos(0.5 * tekuk)) * amt;
  b[B.spine].rotation.x += 0.16 * tekuk * amt;
  b[B.head].rotation.x -= 0.12 * buka * amt;
  b[B.smile].scale.set(1 + 0.3 * amt, 1 + 0.2 * amt, 1);
  return 0.14 * naik * amt;
}

function smooth01(x) {
  const v = clamp(x, 0, 1);
  return v * v * (3 - 2 * v);
}
