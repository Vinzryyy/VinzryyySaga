/* Suara di Eli 2026 Wrapped: musik latar yang berbeda tiap bagian, bunyi kecil waktu bendanya disentuh, dan lagu aslinya.
   Musik latarnya dibuat dengan kode, bukan rekaman orang. Satu berkas satu putaran yang ujungnya menyambung ke awalnya.
   Tidak ada yang berbunyi sebelum pengunjung menekan tombolnya. */
import DAFTAR from '../../assets/wrapped/musik/musik.json';
import { audioSupported, releaseAudio, unlockAudio } from '../minigames/irama/audio';

const BERKAS = import.meta.glob('../../assets/wrapped/musik/*.mp3', { eager: true, query: '?url', import: 'default' });
const alamat = (nama) => BERKAS[`../../assets/wrapped/musik/${nama}.mp3`];

/** Musik yang disimpan sesudah diurai; masing-masing sekitar 10 MB di memori. */
const SIMPAN = 3;
/** Detik. Waktu bagiannya berganti, musik lama mengecil selagi yang baru membesar. */
const SILANG = 1.8;
/** Detik. Musik pertama masuk pelan-pelan, supaya tidak mengagetkan. */
const MASUK = 1.2;
/** Milidetik. Bagian yang cuma dilewati tidak sempat memutar musiknya. */
const SINGGAH = 450;
/** Milidetik. Lagu asli juga masuk pelan-pelan; yang mulai sendiri lebih pelan daripada yang ditekan. */
const MASUK_LAGU = [500, 2200];
/** Nada yang boleh terdengar bersamaan; satu petikan memakai empat. */
const SUARA = 40;

const NADA = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
/** Lima nada yang tidak pernah sumbang dengan musiknya, apa pun akornya. */
const TANGGA = { pelog: [0, 4, 5, 7, 11], minor: [0, 3, 5, 7, 10], mayor: [0, 2, 4, 7, 9], pentatonik: [0, 2, 4, 7, 9] };
/** Nada ke-i di tangga nada musiknya, mulai dari sekitar C4, dalam hertz. nada: misalnya 'A mayor' atau 'E mayor (pelog)'. */
export const nadaKe = (nada, i) => {
  const utama = nada.split(' / ')[0];
  const dasar = NADA.indexOf(utama.split(' ')[0]);
  const t = TANGGA[Object.keys(TANGGA).find((k) => utama.includes(k))];
  const n = 60 + dasar - (dasar > 7 ? 12 : 0) + t[i % 5] + 12 * Math.floor(i / 5);
  return 440 * 2 ** ((n - 69) / 12);
};
/** Nada tombol telepon: satu frekuensi dari barisnya, satu dari kolomnya. */
const BARIS = [697, 770, 852, 941];
const KOLOM = [1209, 1336, 1477];

const urai = (ctx, data) =>
  new Promise((beres, gagal) => {
    // Safari lama hanya mengenal cara callback.
    ctx.decodeAudioData(data, beres, gagal)?.then?.(beres, gagal);
  });

export function buatMusik() {
  const pendengar = new Set();
  const kabari = () => pendengar.forEach((f) => f());
  const tahan = new Set(); // alasan musik latarnya diam sebentar: 'lagu' atau 'video'
  const simpanan = new Map();
  let menyala = false;
  let nama = 'laut';
  let berikut = '';
  let main = null; // { nama, info, sumber, keras, mulai }
  let ctx = null;
  let latar = null;
  let efek = null;
  let jam = 0;
  let suara = 0; // bunyi kecil yang sedang terdengar
  let petikan = 0;

  const siapkan = () => {
    const { ctx: c } = unlockAudio();
    if (ctx) return;
    ctx = c;
    latar = ctx.createGain();
    latar.gain.value = 0;
    latar.connect(ctx.destination);
    // Bunyi kecil lewat pembatas dulu: sisik yang diusap beruntun jadi rapat, bukan pecah di atas musiknya.
    efek = ctx.createGain();
    efek.gain.value = 0.55;
    const batas = ctx.createDynamicsCompressor();
    Object.entries({ threshold: -22, knee: 6, ratio: 14, attack: 0.002, release: 0.12 }).forEach(([k, x]) => { batas[k].value = x; });
    const akhir = ctx.createGain();
    akhir.gain.value = 0.45;
    efek.connect(batas);
    batas.connect(akhir);
    akhir.connect(ctx.destination);
  };
  const aturLatar = (detik = 0.35) => {
    if (!ctx) return;
    latar.gain.cancelScheduledValues(ctx.currentTime);
    latar.gain.setTargetAtTime(menyala && !tahan.size ? 1 : 0, ctx.currentTime, detik / 3);
  };
  const ambil = (n) => {
    let janji = simpanan.get(n);
    if (janji) {
      simpanan.delete(n);
    } else {
      janji = fetch(alamat(n))
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.arrayBuffer();
        })
        .then((x) => urai(ctx, x));
      janji.catch(() => simpanan.get(n) === janji && simpanan.delete(n)); // yang gagal dicoba lagi lain kali
    }
    simpanan.set(n, janji); // yang terakhir dipakai di ujung
    while (simpanan.size > SIMPAN) simpanan.delete(simpanan.keys().next().value);
    return janji;
  };
  const lepas = (detik) => {
    if (!main) return;
    const t = ctx.currentTime;
    main.keras.gain.cancelScheduledValues(t);
    main.keras.gain.setTargetAtTime(0, t, detik / 3);
    main.sumber.stop(t + detik * 1.7);
    main = null;
  };
  const putar = async () => {
    const n = nama;
    const perlu = () => menyala && n === nama && main?.nama !== n;
    if (!perlu()) return;
    let isi;
    try {
      isi = await ambil(n);
    } catch {
      return; // internetnya putus: musik sebelumnya jalan terus
    }
    if (perlu()) {
      const info = DAFTAR[n];
      const mulai = ctx.currentTime + 0.04;
      const sumber = ctx.createBufferSource();
      const keras = ctx.createGain();
      sumber.buffer = isi;
      sumber.loop = true;
      sumber.loopStart = info.awal;
      sumber.loopEnd = info.awal + info.lama;
      keras.gain.setValueAtTime(0, mulai);
      keras.gain.linearRampToValueAtTime(1, mulai + (main ? SILANG * 0.8 : MASUK));
      sumber.connect(keras);
      keras.connect(latar);
      lepas(SILANG);
      sumber.start(mulai, info.awal);
      main = { nama: n, info, sumber, keras, mulai };
    }
    if (berikut && !navigator.connection?.saveData) ambil(berikut).catch(() => {});
  };

  // ---------- bunyi kecil
  /** Satu nada yang ditahan selama rata detik, lalu mengecil. lapis: [kali frekuensi, keras, detik]. */
  const nada = (f, keras, lapis, { jenis = 'sine', ke = f, tunda = 0, geser = 0.06, rata = 0 } = {}) => {
    if (!menyala || !ctx || suara > SUARA) return;
    const t = ctx.currentTime + tunda;
    lapis.forEach(([k, g, lama], i) => {
      const o = ctx.createOscillator();
      const v = ctx.createGain();
      o.type = i ? 'sine' : jenis;
      o.frequency.setValueAtTime(f * k, t);
      if (ke !== f) o.frequency.exponentialRampToValueAtTime(ke * k, t + geser);
      v.gain.setValueAtTime(0, t);
      v.gain.linearRampToValueAtTime(keras * g, t + 0.009);
      if (rata) v.gain.setValueAtTime(keras * g, t + rata);
      v.gain.exponentialRampToValueAtTime(1e-4, t + lama);
      o.connect(v);
      v.connect(efek);
      o.start(t);
      o.stop(t + lama + 0.02);
      suara++;
      o.onended = () => { suara--; v.disconnect(); };
    });
  };
  const kunci = () => (main?.info ?? DAFTAR[nama]).nada;

  // ---------- lagu aslinya, satu pemutar untuk semuanya
  let pemutar = null;
  let lagu = { id: -1, keadaan: 'diam', maju: 0 };
  let sendiri = false; // lagunya mulai tanpa ditekan
  let geseran = 0;
  /** Volumenya naik dari diam. iPhone mengabaikan volume, jadi di sana langsung sekeras aslinya. */
  const naikkan = (keras, lama) => {
    const mulai = performance.now();
    clearInterval(geseran);
    geseran = setInterval(() => {
      const x = Math.min(1, (performance.now() - mulai) / lama);
      pemutar.volume = keras * x * x;
      if (x === 1) clearInterval(geseran);
    }, 40);
  };
  const siarkan = (x) => {
    lagu = { ...lagu, ...x };
    // yang mulai sendiri baru menggantikan musik latarnya waktu benar-benar berbunyi
    const terdengar = lagu.keadaan === 'main' || (lagu.keadaan === 'muat' && !sendiri);
    if (terdengar !== tahan.has('lagu')) {
      if (terdengar) tahan.add('lagu');
      else tahan.delete('lagu');
      aturLatar(terdengar ? (sendiri ? 1.2 : 0.4) : 1.4);
    }
    kabari();
  };
  /** Yang ditekan pengunjung mengaku gagal; yang mulai sendiri diam saja, dan boleh dicoba lagi. */
  const gagal = () => siarkan(sendiri ? { id: -1, keadaan: 'diam', maju: 0 } : { keadaan: 'gagal' });
  const buatPemutar = () => {
    const p = new Audio();
    p.preload = 'none';
    p.addEventListener('playing', () => siarkan({ keadaan: 'main' }));
    p.addEventListener('waiting', () => siarkan({ keadaan: 'muat' }));
    p.addEventListener('pause', () => !p.ended && ['main', 'muat'].includes(lagu.keadaan) && siarkan({ keadaan: 'jeda' }));
    p.addEventListener('ended', () => siarkan({ keadaan: 'usai', maju: 0 }));
    p.addEventListener('error', () => p.currentSrc && gagal());
    p.addEventListener('timeupdate', () => siarkan({ maju: p.duration ? p.currentTime / p.duration : 0 }));
    return p;
  };

  const saatSembunyi = () => {
    if (!ctx || !menyala) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else ctx.resume().catch(() => {});
  };
  // Browser kadang menahan suaranya lagi, misalnya sesudah ada telepon masuk: dibangunkan di sentuhan berikutnya.
  const saatSentuh = () => menyala && ctx && ctx.state !== 'running' && ctx.resume().catch(() => {});
  const pasang = (cara) => {
    document[cara]('visibilitychange', saatSembunyi);
    window[cara]('pointerup', saatSentuh);
  };

  const musik = {
    bisa: audioSupported(),
    get menyala() { return menyala; },
    get lagu() { return lagu; },
    dengar(f) {
      pendengar.add(f);
      return () => pendengar.delete(f);
    },
    /** Harus dipanggil dari ketukan: browser baru mengizinkan suara sesudah itu. */
    nyalakan() {
      if (menyala || !musik.bisa) return;
      siapkan();
      if (!pemutar) {
        // Safari: pemutar yang pernah dimuat dari ketukan boleh berbunyi sendiri sesudahnya
        pemutar = buatPemutar();
        pemutar.load();
      }
      menyala = true;
      pasang('addEventListener');
      aturLatar();
      putar();
      kabari();
    },
    matikan() {
      if (!menyala) return;
      menyala = false;
      musik.hentikanLagu();
      pasang('removeEventListener');
      aturLatar(0.2);
      lepas(0.2);
      clearTimeout(jam);
      jam = setTimeout(() => menyala || releaseAudio(), 450);
      kabari();
    },
    /** Bagian yang sedang dilihat, dan musik bagian sesudahnya supaya sudah siap. */
    babak(n, sesudahnya = '') {
      nama = n;
      berikut = sesudahnya;
      if (!menyala) return;
      clearTimeout(jam);
      jam = setTimeout(putar, SINGGAH);
    },
    /** Ketukan yang sedang terdengar sejak musiknya mulai, atau null kalau diam. bar: jumlah ketukan dalam satu bar. */
    denyut() {
      if (!main || tahan.size || ctx.state !== 'running') return null;
      const t = ctx.currentTime - (ctx.outputLatency || 0) - main.mulai;
      return t < 0 ? null : { ketuk: (t * main.info.bpm) / 60, bar: main.info.ketuk, laju: main.info.bpm / 60 };
    },
    tahan(alasan, ya) {
      if (ya) tahan.add(alasan);
      else tahan.delete(alasan);
      aturLatar(ya ? 0.4 : 1.4);
    },

    /** Petikan harpa di tangga nada musiknya. i: 0 paling rendah. */
    petik(i, keras = 0.15) {
      const kini = performance.now();
      if (kini - petikan < 38) return;
      petikan = kini;
      nada(nadaKe(kunci(), i), keras, [[1, 1, 1.5], [2, 0.34, 0.8], [3, 0.12, 0.4], [5.4, 0.05, 0.06]], { jenis: 'triangle' });
    },
    mutiara(i) {
      nada(nadaKe(kunci(), 5 + (i % 8)), 0.2, [[1, 1, 0.8], [2.76, 0.3, 0.26], [5.4, 0.1, 0.09]]);
    },
    /** Tombol HP: 0 sampai 8 angka 1 sampai 9, lalu bintang, nol, pagar. */
    tuts(i) {
      nada(BARIS[Math.floor(i / 3)], 0.07, [[1, 1, 0.2]], { rata: 0.09 });
      nada(KOLOM[i % 3], 0.05, [[1, 1, 0.2]], { rata: 0.09 });
    },
    letus() {
      nada(330, 0.26, [[1, 1, 0.13]], { ke: 1500, rata: 0.025 });
      nada(2600, 0.05, [[1, 1, 0.06]], { tunda: 0.03, ke: 3400 });
    },
    kecipak() {
      nada(520, 0.13, [[1, 1, 0.2]], { ke: 210, geser: 0.12, rata: 0.04 });
      nada(700, 0.085, [[1, 1, 0.16]], { tunda: 0.07, ke: 1250, geser: 0.08, rata: 0.03 });
    },
    stiker(angkat) {
      nada(angkat ? 260 : 420, 0.2, [[1, 1, 0.14]], { ke: angkat ? 430 : 240, rata: 0.035 });
    },

    /** Memutar lagu, atau menjedanya kalau lagu itu yang sedang diputar. keras: 0 sampai 1; iPhone mengabaikannya. otomatis: tidak ditekan pengunjung. */
    putarLagu(id, berkas, keras = 1, otomatis = false) {
      pemutar ??= buatPemutar();
      if (lagu.id === id && !pemutar.paused) {
        pemutar.pause();
        return;
      }
      if (lagu.id !== id || lagu.keadaan === 'gagal') {
        pemutar.src = berkas;
        lagu = { id, keadaan: 'diam', maju: 0 };
      }
      sendiri = otomatis;
      clearInterval(geseran);
      pemutar.volume = 0;
      siarkan({ keadaan: 'muat' });
      pemutar.play().then(
        () => naikkan(keras, MASUK_LAGU[+otomatis]),
        (e) => e.name !== 'AbortError' && lagu.id === id && gagal(),
      );
    },
    hentikanLagu() {
      if (pemutar && !pemutar.paused) pemutar.pause();
    },
    tutup() {
      clearInterval(geseran);
      musik.hentikanLagu();
      musik.matikan();
      tahan.clear();
      simpanan.clear();
    },
  };
  return musik;
}
