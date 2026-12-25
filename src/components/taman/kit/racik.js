/**
 * Meracik program shader di latar, supaya gambar pertama tidak menunggu.
 *
 * three meracik tiap program tepat saat pertama dipakai dan menunggunya di
 * tempat. Pada kunjungan pertama itu puluhan program satu per satu, dan
 * selama itu halamannya terkunci: tombol gerbang pun tidak bereaksi (Safari:
 * lebih dari 10 detik). Browser bisa meraciknya sendiri di latar
 * (KHR_parallel_shader_compile), asal semuanya diminta dulu dan baru dipakai
 * sesudah siap.
 *
 * Caranya: frame R3F ditahan dan diganti frame kering, yaitu semua useFrame
 * jalan sekali (hampir tanpa waktu, jadi animasinya tidak maju), tetapi
 * gl.render milik composer hanya mencatat apa yang perlu diracik.
 * Permintaannya dicicil supaya halaman tetap bergerak. Sesudah semua siap:
 * gambar pertama, lalu frame berjalan seperti biasa. Bekerja juga selama
 * gerbang "Ketuk untuk mulai" tampil (MobileTownLock membekukan kanvas) dan
 * di HP yang tanpa composer.
 */
import * as THREE from 'three';

const BATAS_MS = 20000;
const JATAH_MS = 8; // kerja per langkah
const JATAH_PROGRAM = 2; // program baru sekali minta
const NAPAS_MS = 1; // jeda antarlangkah, supaya halaman sempat bergerak
const DT = 0.001;

/**
 * Jalankan `racik` (gl.compile) seolah menggambar ke layar atau ke penyangga.
 * Program hanya bergantung pada itu, jadi cukup penyangga tiruan. Penyangga
 * milik composer jangan dipasang di luar gilirannya: three menyusun bagian
 * kedalamannya dengan format lain, dan sejak itu layarnya kosong.
 */
export function racikKe(gl, layar, racik) {
  const tiruan = layar ? null : new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  gl.setRenderTarget(tiruan);
  try {
    return racik();
  } finally {
    gl.setRenderTarget(null);
    tiruan?.dispose();
  }
}

/**
 * Pemakaian pertama sebuah program (daftar uniform dan atribut) menunggu GPU,
 * juga kalau programnya sudah jadi. Lakukan sekarang, satu per satu.
 */
export async function sentuhSemua(gl) {
  for (const p of [...gl.info.programs]) {
    if (!p.isReady()) continue;
    const mulai = performance.now();
    p.getUniforms();
    p.getAttributes();
    if (performance.now() - mulai > JATAH_MS / 2) await new Promise((r) => { setTimeout(r, 16); });
  }
}

/** Tahan frame store R3F ini sampai semuanya siap. Mengembalikan pembatalnya. */
export function mulaiRacik(store, onSiap = () => {}) {
  const { gl } = store.getState();
  const batas = performance.now() + BATAS_MS;
  const antre = []; // [{ scene, camera, layar, objek }]
  const tekstur = [];
  const tersentuh = new Set(); // program dan tekstur yang sudah beres
  let jumlah = -1;
  let jeda = 0;

  const catat = (scene, camera, utama) => {
    const objek = [];
    scene.traverseVisible((o) => {
      if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.layers.test(camera.layers)) return;
      // Lapisan efek memakai satu mesh yang bahannya diganti-ganti: catat bahannya yang sekarang.
      objek.push(utama ? o : Object.create(o, { material: { value: o.material } }));
      for (const m of utama ? [o.material].flat() : []) {
        for (const k in m) {
          const t = m[k];
          if (t?.isTexture && t.image && !t.isRenderTargetTexture && !tersentuh.has(t)) {
            tersentuh.add(t);
            tekstur.push(t);
          }
        }
      }
    });
    antre.push({ scene, camera, layar: gl.getRenderTarget() === null, objek });
  };

  const frameKering = () => {
    const s = store.getState();
    const { render } = gl;
    let digambar = false;
    const minta = (scene, camera) => {
      digambar = true;
      catat(scene, camera, scene === s.scene);
    };
    try {
      for (const { ref, priority, store: milik } of s.internal.subscribers) {
        gl.render = priority > 0 ? minta : render;
        ref.current(milik.getState(), DT);
      }
    } finally {
      gl.render = render;
    }
    if (!digambar) catat(s.scene, s.camera, true);
  };

  // Tunggu yang barusan diminta diterima GPU, supaya antreannya tidak
  // menumpuk. Kalau hasilnya sudah tersimpan dari kunjungan lalu, ini sebentar
  // dan satu langkah memuat lebih banyak.
  const { programs } = gl.info;
  const diterima = () => programs.at(-1)?.isReady();

  const cicil = () => {
    const sampai = performance.now() + JATAH_MS;
    const { scene, camera, layar, objek } = antre[0];
    let cukup = 0;
    // compile() cuma butuh traverse; lampu dan kabut diambil dari scene aslinya.
    const sebagian = {
      traverse(kerjakan) {
        while (objek.length && programs.length < cukup && performance.now() < sampai) kerjakan(objek.pop());
      },
      traverseVisible() {},
    };
    racikKe(gl, layar, () => {
      do {
        cukup = programs.length + JATAH_PROGRAM;
        gl.compile(sebagian, camera, scene);
        diterima();
      } while (objek.length && performance.now() < sampai);
    });
    if (!objek.length) antre.shift();
  };

  const unggah = () => {
    const sampai = performance.now() + JATAH_MS;
    do {
      gl.initTexture(tekstur.pop());
      diterima();
    } while (tekstur.length && performance.now() < sampai);
  };

  // Pemakaian pertama (daftar uniform dan atribut) menunggu GPU. Kalau sudah
  // ada yang digambar, ikut menunggu itu juga; jadi sekarang, sedikit-sedikit.
  const sentuh = (baru) => {
    const sampai = performance.now() + JATAH_MS;
    for (const p of baru) {
      p.getUniforms();
      p.getAttributes();
      tersentuh.add(p);
      if (performance.now() > sampai) return;
    }
  };

  const selesai = () => {
    const { clock, advance } = store.getState();
    try {
      clock.oldTime = performance.now() - DT * 1000;
      advance(clock.elapsedTime + DT);
    } finally {
      // Lama meracik dan lama gambar pertama tidak dihitung sebagai waktu animasi.
      clock.oldTime = performance.now();
      const s = store.getState();
      s.internal.active = true;
      s.invalidate();
      onSiap();
    }
  };

  // Satu langkah kerja; mengembalikan jeda ke langkah berikutnya, 0 = selesai.
  const kerja = () => {
    if (performance.now() > batas) return 0;
    if (antre.length) {
      cicil();
      return NAPAS_MS;
    }
    if (tekstur.length) {
      unggah();
      return NAPAS_MS;
    }
    const baru = programs.filter((p) => !tersentuh.has(p));
    if (baru.some((p) => !p.isReady())) return 16;
    if (baru.length) {
      sentuh(baru);
      return NAPAS_MS;
    }
    // Isi yang datang belakangan ikut: ulang sampai tidak ada yang baru.
    if (jumlah === programs.length) return 0;
    jumlah = programs.length;
    frameKering();
    return NAPAS_MS;
  };

  const langkah = () => {
    let tunggu = 0;
    try {
      tunggu = kerja();
    } catch (e) {
      // Gambar saja seperti biasa, lebih baik tersendat daripada kosong.
      console.warn('[racik] dilewati:', e);
    }
    if (tunggu) jeda = setTimeout(langkah, tunggu);
    else selesai();
  };

  store.getState().internal.active = false;
  langkah();
  return () => clearTimeout(jeda);
}
