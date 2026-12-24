/* Mesin Eli 2026 Wrapped. HP lipatnya berekor satu sisik untuk tiap show teater Eli tahun ini, dan airnya dihitung kartu grafis.
   Foto Eli hanya digunting dan diberi tepi putih, isinya tidak diubah.
   bukaWrapped() membangun semuanya di dalam wadahnya sendiri dan mengembalikan berhenti() untuk membereskannya lagi. */
import {
  Color, DirectionalLight, Group, LinearMipmapLinearFilter, Matrix4, Mesh, MeshBasicMaterial,
  NeutralToneMapping, OrthographicCamera, PCFShadowMap, PerspectiveCamera, Plane, PlaneGeometry, Raycaster,
  Scene, SRGBColorSpace, Texture, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { AIR, buatDasar, buatGelembung, buatKaustik, buatPlankton, cahayaDari, LATAR } from './air.js';
import { DUYUNG_Y, KERANG_X, KOPER_X } from './tetapan.js';
import { buatHP, TB } from './hp.js';
import { kanvas, studioAir, tekstur } from './bahan.js';
import { CAHAYA } from './permata.js';
import { ARAH, tulisan } from './tinta.js';
import * as LCD from './lcd.js';
import { buatOrang, buatSebutan, buatSembur, buatTaliKota, buatUntaian } from './hias.js';
import { buatKoper, KL as KOPER_L, KT as KOPER_T, TEMPAT } from './koper.js';
import { buatMutiara } from './mutiara.js';
import { buatDuyung, POSE, SKALA } from './duyung.js';
import { buatSamudra, PETA_Y } from './samudra.js';
import { jagaLaju } from './laju.js';
import { ALAMAT, bagikanTautan, buatSimpan, perangkatApel } from './simpan.js';
import { GELEMBUNG_DIAM } from './pembuka.js';
import { angka, asalLagu, buatIsi, BULAN, catatan, FOTO_GELEMBUNG, gagalLagu, HARI_PENGUMUMAN, ketKota, ketRuas, KOPER, KUNCI, LAGU, lamanya, pendek, pukul, tanggal } from './isi.js';
import { petaSvg } from '../../lib/petaSvg.js';
import { sebutanShow } from '../../lib/wrapped2026.js';

const KUNCI_SIMPAN = 'eli-wrapped-2026';
const KUNCI_FOTO = 'eli-wrapped-2026-foto';
/** Tulisan di layar kecil HP: nomor show, atau 'Ramadan' untuk yang tidak bernomor. */
const nomorKecil = ({ no }) => (no > 0 ? String(no) : 'Ramadan');
const URUT = Object.keys(KOPER);
const rad = d => d * Math.PI / 180;

/** Tinggi foto Eli dalam cm dan letaknya. kerang: berdiri di kerang mutiara, bukan di HP. */
const FIG = {
  ungu: { t: 10.1, x: .15, y: -.25 },
  jafair: { t: 9.8, x: .1, y: -.25 },
  live: { t: 11.4, x: .1, y: -.35, kerang: 1 }
};
const HURUF_KANVAS = ["840 60px 'Mona 112'", "760 60px 'Mona 112'", "800 60px 'Mona 88'", "760 60px 'Mona 88'", "800 60px 'Mona Sans'", "640 27px 'Mona Sans'"];
const siapkanHuruf = () => Promise.all(HURUF_KANVAS.map(f => document.fonts.load(f, 'E1a')));
const muatGambar = async alamat => {
  const g = new Image();
  g.src = alamat;
  await g.decode();
  return g;
};
const tautan = t => t.replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
const svg = w => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${LCD.SISIK}" fill="${w}"/><path d="${LCD.RUSUK}" fill="none" stroke="#062b36" stroke-opacity=".28" stroke-width="1.2" stroke-linecap="round"/></svg>`;
const camp = (a, b, t) => a + (b - a) * t;
const halus = x => {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
};
/** Pegas teredam: o.x dikejar ke tuju. */
const pegas = (o, tuju, dt, k, c) => {
  const n = Math.max(1, Math.ceil(dt / .006));
  const h = dt / n;
  for (let i = 0; i < n; i++) {
    o.v += ((tuju - o.x) * k - o.v * c) * h;
    o.x += o.v * h;
  }
  if (Math.abs(tuju - o.x) < 2e-4 && Math.abs(o.v) < 2e-3) {
    o.x = tuju;
    o.v = 0;
  }
};
const KERANGKA = `<canvas role="img"></canvas>
<ol class="cerita"></ol>
<div class="gulir" tabindex="0" role="region"></div>
<div class="tanda" aria-live="polite"></div>
<dialog class="daftar" aria-labelledby="wrapped-judul-daftar"><header><h3 id="wrapped-judul-daftar">Show yang kamu tonton</h3><button type="button" class="selesai">Selesai</button></header><div class="isi-daftar"></div></dialog>
<dialog class="daftar video" aria-labelledby="wrapped-judul-video"><header><h3 id="wrapped-judul-video"></h3><button type="button" class="selesai">Tutup</button></header><div class="layar-video"></div><div class="capaian"><p aria-live="polite"></p><button type="button" class="lanjut"></button></div></dialog>
<dialog class="daftar hasil" aria-labelledby="wrapped-judul-hasil"><header><h3 id="wrapped-judul-hasil">Gambarnya sudah jadi</h3><button type="button" class="selesai">Tutup</button></header><p></p><img alt="Eli 2026 Wrapped, ukuran story"><button type="button" class="bagi">Buka menu Bagikan</button></dialog>`;
const YT = 'https://www.youtube-nocookie.com';
/** Volume awal videonya, dari 100: kira-kira sepelan musik latarnya. Pengunjung bisa mengubahnya di pemutarnya. */
const KERAS_VIDEO = 65;

/**
 * akar: elemen .wrapped; kelas dan data-* di sana dipakai CSS-nya.
 * data: hasil dataWrapped() (lib/wrapped2026.js). gambar: GAMBAR (gambar.js).
 * suara: hasil buatMusik() (musik.js). mulaiDari: bagian yang dibuka pertama. rata: tanpa 3D. mulaiPada: pembukaannya menunggu sampai performance.now() ini.
 * pembuka: layar pembuka yang masih tampil di belakang halaman ini (pembuka.js), atau null. Mesinnya yang menyingkirkannya.
 * saatHilang: dipanggil kalau kartu grafisnya melepas halaman ini. saatGagal: kalau 3D-nya tidak bisa disiapkan.
 */
export function bukaWrapped(akar, {
  data,
  gambar: { logo: LOGO, duyung: DUYUNG, gelembung: GELEMBUNG, rata: RATA, kartu: KARTU, foto: FOTO, bulan: FOTO_BULAN, peta: PETA, stiker: STIKER },
  suara,
  mulaiDari = 0,
  mulaiPada = 0,
  rata = false,
  pembuka = null,
  saatHilang,
  saatGagal
}) {
  const {
    babak: B,
    cerita: CERITA,
    show: SHOW,
    semua: SEMUA,
    lagi: LAGI,
    total: TOTAL,
    peringkat: PERINGKAT,
    perBulan: PER_BULAN,
    live: LIVE,
    perjalanan: RUTE,
    angkaKartu,
    ajakan: AJAKAN,
    obrolan: D
  } = buatIsi(data);
  const N = SHOW.length;
  const NE = SEMUA.length;
  const AKHIR = B.length - 1;
  const wadah = document.createElement('div');
  wadah.className = 'mesin';
  wadah.innerHTML = KERANGKA;
  akar.append(wadah);
  const $ = s => wadah.querySelector(s);
  const semua = s => [...wadah.querySelectorAll(s)];
  const C = $('canvas');
  const Q = $('.gulir');
  const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const warnaTema = document.querySelector('meta[name=theme-color]');
  const temaAsal = warnaTema?.dataset.asal ?? warnaTema?.content;

  // ---------- membereskan: semua pendengar, jam, dan bingkai yang dipasang di sini dilepas lagi
  let mati = false;
  const putus = new AbortController();
  const dengar = (e, n, f, o) => e.addEventListener(n, f, { ...o, signal: putus.signal });
  const jam = new Set();
  const nanti = (f, ms) => {
    const id = setTimeout(() => {
      jam.delete(id);
      f();
    }, ms);
    jam.add(id);
    return id;
  };
  const batalkan = id => {
    clearTimeout(id);
    jam.delete(id);
  };
  let bereskan3D = () => {};
  let menyusun = Promise.resolve();
  let kini = -1;
  function berhenti() {
    if (mati) {
      return;
    }
    mati = true;
    putus.abort();
    jam.forEach(clearTimeout);
    menyusun.then(bereskan3D);
    suara.hentikanLagu();
    suara.tahan('video', false);
    for (const x of semua('dialog[open]')) {
      x.close();
    }
    wadah.remove();
    if (warnaTema) {
      warnaTema.content = temaAsal;
    }
    akar.classList.remove('gelap', 'tanpa-gl');
    delete akar.dataset.b;
    delete akar.dataset.siap;
    delete akar.dataset.tulisan;
  }
  const iBulan = B.findIndex(b => b.bulan);
  const iMalam = B.findIndex(b => b.malam);
  const iSamudra = B.findIndex(b => b.samudra);
  const iKoper = B.findIndex(b => b.koper);
  const iLagu = B.findIndex(b => b.lagu);
  const iKamu = B.findIndex(b => b.kamu);
  const iMutiara = B.findIndex(b => b.mutiara);
  const iEkor = B.findIndex(b => b.ekor);
  let laguKini = 0; // lagu yang dipilih di bagian lagu
  let ubahLagu = () => {}; // menggambar ulang layar HP-nya sesudah lagunya diganti
  let tungguLagu = 0;
  const cuplikan = { siap: false, jalan: false, pelan: false, kirim: () => {} }; // pemutar di kotak video

  // ---------- show yang didatangi pengunjung, disimpan di browser ini saja
  const KAMU = new Set();
  try {
    for (const n of JSON.parse(localStorage.getItem(KUNCI_SIMPAN) || '[]')) {
      if (SHOW.some(s => s.no === n)) {
        KAMU.add(n);
      }
    }
  } catch {/* penyimpanan browser tertutup: mulai dari kosong */}
  const simpanKamu = () => {
    try {
      localStorage.setItem(KUNCI_SIMPAN, JSON.stringify([...KAMU]));
    } catch {/* pilihannya berlaku selama halaman ini terbuka */}
  };

  // ---------- foto di gelembung duyungnya, bisa diganti di bagian pertama; pilihannya diingat di browser ini
  let foto = 0; // nomor di FOTO_GELEMBUNG
  try {
    foto = Math.max(0, FOTO_GELEMBUNG.findIndex(x => x.n === localStorage.getItem(KUNCI_FOTO)));
  } catch {/* penyimpanan browser tertutup: mulai dari foto pertama */}
  const kreditFoto = () => `Foto Armeniaca, ${FOTO_GELEMBUNG[foto].ket} 2026`;
  /** Memilih foto ke-i: keterangannya ikut berganti di bagian pertama dan di sebelah gambar story-nya. */
  function pilihFoto(i) {
    foto = i;
    try {
      localStorage.setItem(KUNCI_FOTO, FOTO_GELEMBUNG[i].n);
    } catch {/* pilihannya berlaku selama halaman ini terbuka */}
    tulisFoto();
  }
  function tulisFoto() {
    babak[0].querySelector('.lihat').textContent = `Fotonya: ${FOTO_GELEMBUNG[foto].lihat}`;
    for (const x of [babak[0], babak[AKHIR]]) {
      const k = x.querySelector('.kredit');
      k.textContent = k.textContent.replace(/^Foto .+? 2026/, kreditFoto());
    }
  }

  // ---------- isi halaman
  const daftarLagu = `<div class="nomor" role="group" aria-label="Pilih lagu">${LAGU.map((l, i) => `<button type="button" data-lagu="${i}" aria-label="${i + 1}, ${l.capai}, lagunya ${l.judul}">${i + 1}</button>`).join('')}</div><div class="sedang"><button type="button" class="putar"><i aria-hidden="true"></i></button><div aria-live="polite"><p class="nama-lagu"></p><p class="cerita-lagu"></p><p class="asal-lagu"></p></div></div>`;
  const batang = `<div class="batang" role="group" aria-label="Pilih bulan">${BULAN.map((b, i) => `<button type="button" aria-label="${b}, ${PER_BULAN[i].length} show" data-bulan="${i}" style="--n:${PER_BULAN[i].length}"><b>${PER_BULAN[i].length}</b><i></i><span>${b[0]}</span></button>`).join('')}</div>`;
  const NAMA_KOTA = Object.fromEntries(RUTE.kota.map(k => [k.id, k.nama]));
  const kartuRute = '<div class="rute"><p class="nama-ruas"></p><p class="ket-ruas"></p><p class="sr" aria-live="polite"></p></div>';
  const geser = (m, nama, ikon) => `<button type="button" data-geser="${m}" aria-label="Perjalanan ${nama}"><i class="${ikon}" aria-hidden="true"></i></button>`;
  const kendaliRute = `<div class="kendali" role="group" aria-label="Perjalanannya">${geser(-1, 'sebelumnya', 'ri-arrow-left-s-line')}<button type="button" class="putar"><i aria-hidden="true"></i></button>${geser(1, 'berikutnya', 'ri-arrow-right-s-line')}</div>`;
  /** Nama kota di petanya: tombol sungguhan, jadi bisa dibuka dengan papan ketik dan dibaca pembaca layar. */
  const kotaPeta = `<div class="kota-peta" role="group" aria-label="Kota tempat Eli tampil di 2026">${RUTE.kota.map(k => `<button type="button" data-kota="${k.id}" aria-label="${[k.nama, ...ketKota(k)].join(', ')}"><i></i><span>${k.nama}</span></button>`).join('')}<p class="km-renang" aria-hidden="true"></p></div>`;
  /** Tombol pertama yang paling mungkin ditekan. data-b: tombol yang meneruskan cerita, atau menyimpan gambar di bagian terakhir. */
  const barisTombol = (b, i) => {
    const utama = `<button type="button" class="tombol${b.kamu ? ' garis' : ''}" data-b="${i}">${b.tanpa && !suara.bisa ? 'Mulai' : b.tombol}</button>`;
    if (b.kamu) {
      return `<button type="button" class="tombol buka-daftar">Pilih dari daftar</button>${utama}`;
    }
    if (b.kartu) {
      return `${utama}<button type="button" class="tombol garis bagikan"><span aria-live="polite">Bagikan tautan</span></button>`;
    }
    if (b.samudra) {
      return utama + kendaliRute;
    }
    return b.tanpa && suara.bisa ? `${utama}<button type="button" class="tombol garis tanpa" data-b="${i}">${b.tanpa}</button>` : utama;
  };
  Q.innerHTML = B.map((b, i) => `<section${b.malam ? ' class="malam"' : b.duyung || b.samudra ? ' class="dalam"' : b.rendah ? ` class="hampar" style="--pasir:${b.pasir}"` : ''}>${b.samudra ? kotaPeta : ''}<div class="teks${b.bulan ? ' per-bulan' : b.lagu ? ' per-lagu' : ''}">${b.judul ? `<h1><span class="sr">Eli 2026 Wrapped</span></h1>` : `<h2>${b.h}</h2>`}${b.bulan ? '<ol class="isi momen" aria-live="polite"></ol>' : `<p class="isi">${tautan(b.t)}</p>`}${b.lihat ? `<p class="sr lihat"${b.tanpa ? ' aria-live="polite"' : ''}>Fotonya: ${b.lihat}</p>` : ''}${b.koper ? `<ul class="sr" aria-label="Stiker di koper">${URUT.map(n => `<li>${KOPER[n].join('. ')}</li>`).join('')}</ul>` : ''}${b.bulan ? `<p class="sr uraian"></p>${batang}` : ''}${b.lagu ? daftarLagu : ''}${b.samudra ? kartuRute : ''}${b.kamu ? '<div class="hitung"><p aria-live="polite"></p><button type="button" class="kosongkan">Kosongkan</button></div>' : ''}<div class="baris">${barisTombol(b, i)}</div>${b.kredit ? `<p class="kredit"${b.tanpa ? ' aria-live="polite"' : ''}>${tautan(b.kredit)}</p>` : ''}</div>${b.tanpa ? '<button type="button" class="ganti-foto"><span>Ganti foto</span></button>' : ''}</section>`).join('');
  Q.setAttribute('aria-label', `Eli 2026 Wrapped, ${B.length} bagian, geser ke atas untuk lanjut`);
  C.setAttribute('aria-label', `Eli di dalam gelembung yang memakai ekor duyung dari ${NE} sisik, satu untuk tiap show teaternya. Di dasar laut ada HP lipat mermaid gyaru, sisiknya ${N}, sebanyak show Eli di 2026`);
  $('.cerita').innerHTML = B.map((b, i) => `<li><button type="button" aria-label="Bagian ${i + 1} dari ${B.length}: ${b.judul ? 'Eli 2026 Wrapped' : b.h.replace(/[“”]/g, '')}"><i></i></button></li>`).join('');
  const babak = [...Q.children];
  const ruas = semua('.cerita button');
  const tanda = $('.tanda');
  const h1 = $('h1');
  const daftar = $('.daftar');
  const video = $('.video');
  const hasil = $('.hasil');
  const hitung = $('.hitung p');
  const kosongkan = $('.kosongkan');
  const tuts12 = semua('.batang button');
  const pilihan = semua('.nomor button');
  const pemutar = $('.sedang');
  const gantiFoto = $('.ganti-foto');
  const rute = $('.rute');
  const kendali = $('.kendali');
  const wadahKota = $('.kota-peta');
  const tombolKota = semua('.kota-peta button');
  const kmRenang = $('.km-renang');
  if (perangkatApel()) {
    babak[AKHIR].querySelector('.baris').insertAdjacentHTML('afterend', '<p class="cara">Di menu yang muncul, pilih Simpan Gambar (Save Image).</p>');
  }
  {
    const t = $('.bagikan span');
    const asli = t.textContent;
    let id = 0;
    t.parentNode.onclick = () => bagikanTautan('Eli 2026 Wrapped', AJAKAN).then(kabar => {
      if (kabar && !mati) {
        t.textContent = kabar;
        batalkan(id);
        id = nanti(() => {
          t.textContent = asli;
        }, 3200);
      }
    });
  }
  tulisFoto();
  daftar.querySelector('.isi-daftar').innerHTML = PER_BULAN.map((L, i) => `<fieldset><legend>${BULAN[i]}</legend>${L.map(s => `<label><input type="checkbox" value="${s.no}"${KAMU.has(s.no) ? ' checked' : ''}>${svg(s.warna)}<span><b>${tanggal(s.tgl, false)}</b> ${s.setlist}</span></label>`).join('')}</fieldset>`).join('');
  Q.scrollTop = mulaiDari * Q.clientHeight;
  const [pilihShow, terusShow] = babak[iKamu].querySelectorAll('.tombol');
  const tulisHitung = () => {
    const ada = KAMU.size > 0;
    hitung.innerHTML = ada ? `<b>${KAMU.size}</b> dari ${N} show` : 'Belum ada yang dipilih';
    kosongkan.hidden = !ada;
    // sesudah ada yang dipilih, langkah berikutnya Lanjut
    pilihShow.classList.toggle('garis', ada);
    terusShow.classList.toggle('garis', !ada);
  };
  tulisHitung();

  // ---------- panggung
  let R;
  if (!rata) {
    try {
      R = new WebGLRenderer({ canvas: C, antialias: true, powerPreference: 'high-performance' });
    } catch {/* browser tanpa WebGL2: pakai versi ratanya */}
  }
  if (R) {
    bereskan3D = () => {
      R.dispose();
      R.forceContextLoss();
    };
    try {
      mulai();
    } catch (e) {
      gagal(e);
    }
  } else {
    tanpaGL();
  }
  return {
    berhenti,
    get babak() {
      return kini < 0 ? mulaiDari : kini;
    }
  };

  /** 3D-nya tidak jadi: halamannya diminta menyalakan versi ratanya. */
  function gagal(e) {
    if (mati) {
      return;
    }
    console.error('[wrapped]', e);
    nanti(() => saatGagal?.(), 0);
  }
  /** Gambar duyung yang sudah jadi, dengan tempat foto lain di atas gelembungnya. Kembang di tepinya tidak ikut tertutup. */
  function duyungRata(i) {
    return `<svg class="foto duyung-rata" viewBox="0 0 1100 1103" preserveAspectRatio="xMaxYMid" aria-hidden="true"><defs><radialGradient id="wrapped-tepi-${i}"><stop offset=".88" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient><mask id="wrapped-bulat-${i}"><circle cx="366" cy="368" r="356" fill="url(#wrapped-tepi-${i})"/><circle cx="116" cy="131" r="81"/></mask></defs><image href="${RATA.laut.g}" width="1100" height="1103"/><g mask="url(#wrapped-bulat-${i})"><image class="isi-gelembung" x="2" y="4" width="728" height="728"/></g></svg>`;
  }
  /** Peta rutenya sebagai gambar diam. Yang di Jakarta raya terlalu rapat untuk diberi nama semua. */
  function petaRata() {
    const p = petaSvg([104.6, -10.4, 126.4, 3.4], 1000);
    const kota = RUTE.kota.filter(k => !['tangerang', 'bekasi'].includes(k.id));
    return `<svg class="foto peta-rata" viewBox="0 0 ${p.w} ${p.h}" role="img" aria-label="Peta kota tempat Eli tampil di 2026: ${RUTE.kota.map(k => k.nama).join(', ')}"><path class="tanah" d="${p.pulau}"/>${[...new Set(RUTE.ruas.map(r => p.garis(r.dari, r.ke)))].map(d => `<path class="garis-rute" d="${d}"/>`).join('')}${kota.map(k => {
      const [a, c] = p.titik(k.letak);
      const rapat = { manado: 28, yogyakarta: 14 }[k.id]; // rata kanan: Manado di tepi petanya, Yogyakarta di sebelah Surabaya
      return `<circle cx="${a}" cy="${c}" r="9"/><text x="${a + (rapat ?? 0)}" y="${c + (k.id === 'manado' || k.id === 'belitung' ? -20 : 40)}"${rapat ? ' class="rapat"' : ''}>${k.nama}</text>`;
    }).join('')}</svg>`;
  }
  /** Browser lama: foto, kalimat, dan angkanya saja. */
  function tanpaGL() {
    akar.classList.add('tanpa-gl');
    C.remove();
    h1.innerHTML = 'Eli 2026 Wrapped';
    const ke = i => Q.scrollTo({ top: i * Q.clientHeight, behavior: tenang ? 'auto' : 'smooth' });
    babak.forEach((x, i) => {
      const b = B[i];
      if (b.rata) {
        x.querySelector('.isi').innerHTML = b.rata;
      }
      const g = b.f ? FOTO[b.f].g : b.ekor ? RATA[b.duyung].g : '';
      const [atas, tengah, dasar] = b.laut?.warna ?? [];
      x.style.background = b.laut ? `linear-gradient(${atas}, ${tengah} 42%, ${dasar})` : `linear-gradient(${b.air[1]}, ${b.air[0]} 55%, ${b.pasir} 56%)`;
      if (g) {
        x.insertAdjacentHTML('afterbegin', `<img class="foto${b.duyung ? ' duyung-rata' : ''}" src="${g}" alt="${b.lihat || B[0].lihat}">`);
      }
      if (b.tanpa || b.kartu) {
        x.insertAdjacentHTML('afterbegin', duyungRata(i));
      }
      if (b.bulan) {
        x.insertAdjacentHTML('afterbegin', '<img class="foto bulat" alt="">');
      }
      if (b.hitungMaju) {
        x.insertAdjacentHTML('afterbegin', `<div class="foto lima-puluh" aria-hidden="true">${SHOW.map(y => svg(y.warna)).join('')}</div>`);
      }
      if (b.samudra) {
        x.insertAdjacentHTML('afterbegin', petaRata());
      }
      if (b.koper) {
        x.insertAdjacentHTML('afterbegin', `<div class="foto koper-rata" aria-hidden="true">${TEMPAT.map(([n, u, v, t, r]) => `<img src="${STIKER[n].g}" alt="" style="left:${(50 + u / KOPER_L * 100).toFixed(1)}%;top:${(50 - v / KOPER_T * 100).toFixed(1)}%;height:${(t / KOPER_T * 100).toFixed(1)}%;rotate:${-r}deg">`).join('')}</div>`);
      }
      if (b.mutiara) {
        x.insertAdjacentHTML('afterbegin', `<div class="foto butir-rata" aria-hidden="true">${LIVE.map(y => `<i${y.emas ? ' class="emas"' : y.hitam ? ' class="hitam"' : ''} style="--u:${Math.sqrt(Math.max(16, y.lama || 110)).toFixed(1)}"></i>`).join('')}</div>`);
      }
      if (b.lagu) {
        x.insertAdjacentHTML('afterbegin', '<canvas class="foto bulat" width="640" height="1113" aria-hidden="true"></canvas>');
      }
      if (b.setlist) {
        x.insertAdjacentHTML('afterbegin', `<ul class="foto peringkat">${PERINGKAT.map(([n, j, w]) => `<li>${svg(w)}<b>${j}</b> ${n}</li>`).join('')}</ul>`);
      }
    });
    const simpanan = buatSimpan({ kotak: hasil, gambar: kartuRata });
    const isiGelembung = i => {
      const { n } = FOTO_GELEMBUNG[i];
      semua('.isi-gelembung').forEach(x => {
        x.style.display = GELEMBUNG[n] ? '' : 'none'; // yang pertama sudah ada di gambarnya
        x.setAttribute('href', GELEMBUNG[n]?.g ?? '');
      });
      pilihFoto(i);
    };
    isiGelembung(foto);
    gantiFoto.onclick = () => {
      const i = (foto + 1) % FOTO_GELEMBUNG.length;
      const g = GELEMBUNG[FOTO_GELEMBUNG[i].n]?.g;
      (g ? muatGambar(g) : Promise.resolve()).then(() => isiGelembung(i), () => {});
    };
    const img = babak[iBulan].querySelector('.foto');
    const pilih = i => {
      isiBulan(i);
      const g = FOTO_BULAN[KUNCI[i]];
      img.hidden = !g;
      if (g) {
        img.src = g;
        img.alt = CERITA[i].foto[1];
      }
    };
    tuts12.forEach((x, i) => {
      x.onclick = () => pilih(i);
    });
    const cl = babak[iLagu].querySelector('canvas').getContext('2d');
    const gambarLagu = () => LCD.lagu(cl, LAGU, laguKini, laguKini === suara.lagu.id ? suara.lagu : {});
    pasangLagu(gambarLagu);
    isiLagu(0);
    gambarLagu();
    siapkanHuruf().then(gambarLagu);
    tinggiBulan(6);
    dengar(window, 'resize', () => tinggiBulan(tuts12.findIndex(x => x.getAttribute('aria-pressed') === 'true')));
    pilih(6);
    ruas.forEach((x, i) => {
      x.onclick = () => ke(i);
    });
    const tandai = j => {
      if (j === AKHIR && j !== kini) {
        simpanan.lupakan();
        kartuRata().then(simpanan.siapkan).catch(() => {});
      }
      tandaiRuas(j);
    };
    dengar(Q, 'scroll', () => Q.clientHeight && tandai(Math.round(Q.scrollTop / Q.clientHeight)), { passive: true });
    tandai(mulaiDari);
    dengar(Q, 'click', e => {
      const t = e.target.closest('.tombol[data-b]');
      const i = +(t?.dataset.b ?? 0);
      if (t && i === AKHIR) {
        simpanan.simpan(t);
      } else if (t) {
        mulaiMusik(t);
        ke(i + 1);
      }
    });
    pasangDaftar(() => {});
    const tampilkan = () => {
      if (!mati) {
        akar.dataset.siap = 1;
        pembuka?.remove();
      }
    };
    if (pembuka) {
      // gambar duyungnya diunduh dulu, supaya Eli tidak hilang sebentar
      Promise.race([muatGambar(RATA.laut.g).catch(() => {}), new Promise(beres => nanti(beres, 4000))]).then(tampilkan);
    } else {
      tampilkan();
    }
  }
  /** Tulisan di gambar story-nya. */
  function isiKartu() {
    return {
      sisik: SHOW.map(x => x.warna),
      angka: angkaKartu,
      aku: KAMU.size ? `Aku nonton ${KAMU.size} show Eli tahun ini` : '',
      alamat: ALAMAT.replace(/^https:\/\/www\./, ''),
      kredit: kreditFoto()
    };
  }
  /** Gambar story tanpa 3D: latarnya sudah jadi, tinggal foto pilihannya ditaruh di gelembungnya. */
  async function kartuRata() {
    const lain = GELEMBUNG[FOTO_GELEMBUNG[foto].n];
    const [dasar, isi] = await Promise.all([muatGambar(lain ? KARTU.kosong : KARTU.g), lain && muatGambar(lain.g), siapkanHuruf()]);
    const [k, c] = kanvas(1080, 1920);
    const [latar, cl] = kanvas(1080, 1920);
    cl.drawImage(dasar, 0, 0);
    if (isi) {
      const { x, y, r, kembang } = KARTU;
      const [kb, cb] = kanvas(2 * r, 2 * r);
      cb.drawImage(isi, 0, 0, 2 * r, 2 * r);
      const tepi = cb.createRadialGradient(r, r, r * .88, r, r, r);
      tepi.addColorStop(0, '#000');
      tepi.addColorStop(1, 'transparent');
      cb.fillStyle = tepi;
      cb.globalCompositeOperation = 'destination-in';
      cb.fillRect(0, 0, 2 * r, 2 * r);
      cb.globalCompositeOperation = 'destination-out'; // kembang di tepinya tetap di depan fotonya
      cb.fillStyle = '#000';
      cb.beginPath();
      cb.arc(kembang[0] - x + r, kembang[1] - y + r, kembang[2], 0, 7);
      cb.fill();
      cl.drawImage(kb, x - r, y - r);
    }
    LCD.kartu(c, { gambar: latar, ...isiKartu() });
    return k;
  }
  /** Tombol di layar pertama: dengan atau tanpa musik. */
  function mulaiMusik(t) {
    if (t.classList.contains('tanpa')) {
      suara.matikan();
    } else if (B[t.dataset.b].tanpa) {
      suara.nyalakan();
    }
  }
  function tandaiRuas(j) {
    if (j !== kini) {
      suara.babak(B[j].musik, B[j + 1]?.musik);
      suara.hentikanLagu();
      batalkan(tungguLagu);
      if (B[j].lagu) {
        tungguLagu = nanti(mulaiSendiri, 900);
      }
    }
    kini = j;
    ruas.forEach((x, i) => {
      x.classList.toggle('lewat', i < j);
      if (i === j) {
        x.setAttribute('aria-current', 'true');
      } else {
        x.removeAttribute('aria-current');
      }
    });
    akar.classList.toggle('gelap', !!B[j].malam);
    akar.dataset.b = j;
    if (warnaTema) {
      warnaTema.content = B[j].laut?.warna[1] ?? B[j].air[1];
    }
  }
  function isiBulan(i) {
    const { judul: h, momen: L, foto: [a, u] = [] } = CERITA[i];
    const x = babak[iBulan];
    x.querySelector('h2').textContent = h;
    x.querySelector('.momen').innerHTML = L.map(([d, t]) => `<li><b>${d}<span class="sr"> ${BULAN[i]}:</span></b> <span>${t}</span></li>`).join('');
    x.querySelector('.uraian').textContent = u ? 'Fotonya: ' + u : '';
    x.querySelector('.kredit').textContent = a ? `Foto Armeniaca, ${a} 2026` : 'Belum ada foto bulan ini di arsip Armeniaca';
    tuts12.forEach((y, j) => y.setAttribute('aria-pressed', j === i));
  }
  /** Tingginya disamakan, supaya judul dan batangnya diam waktu bulannya diganti. */
  function tinggiBulan(kini) {
    const k = babak[iBulan].querySelector('.teks');
    let a = 0;
    k.style.minHeight = '';
    CERITA.forEach((_, i) => {
      isiBulan(i);
      a = Math.max(a, k.offsetHeight);
    });
    isiBulan(kini);
    k.style.minHeight = a + 'px';
  }
  function isiLagu(i) {
    laguKini = i;
    const l = LAGU[i];
    pilihan.forEach((x, j) => x.setAttribute('aria-pressed', j === i));
    pemutar.style.setProperty('--tua', l.tua);
    $('.nama-lagu').textContent = l.capai;
    $('.cerita-lagu').textContent = l.cerita;
    isiPemutar();
  }
  /** Tombol putarnya mengikuti keadaan lagu yang dipilih. */
  function isiPemutar() {
    const l = LAGU[laguKini];
    const { keadaan, maju } = suara.lagu.id === laguKini ? suara.lagu : { keadaan: 'diam', maju: 0 };
    const main = keadaan === 'main' || keadaan === 'muat';
    const t = pemutar.querySelector('.putar');
    t.style.setProperty('--maju', maju);
    t.setAttribute('aria-label', `${l.video ? 'Tonton' : main ? 'Jeda' : 'Putar'} cuplikan ${l.judul}`);
    t.firstElementChild.className = keadaan === 'muat' ? 'ri-loader-4-line' : main ? 'ri-pause-fill' : 'ri-play-fill';
    const asal = (keadaan === 'gagal' ? gagalLagu : asalLagu)(l);
    const p = $('.asal-lagu');
    if (p.dataset.isi !== asal) {
      p.dataset.isi = asal;
      p.innerHTML = tautan(asal) + '.';
    }
  }
  /** Tingginya disamakan, supaya nomornya diam waktu lagunya diganti. */
  function tinggiLagu() {
    const k = pemutar;
    const kini = laguKini;
    let a = 0;
    k.style.minHeight = '';
    LAGU.forEach((_, i) => {
      isiLagu(i);
      a = Math.max(a, k.offsetHeight);
    });
    isiLagu(kini);
    k.style.minHeight = a + 'px';
  }
  /** Tulisan di kartu rutenya. ke: nomor perpindahannya, atau RUTE.ruas.length untuk semuanya. ucap: dibacakan pembaca layar. */
  function isiRute(ke, ucap) {
    const r = RUTE.ruas[ke];
    const [nama, ket] = r ? ketRuas(r, NAMA_KOTA) : [`${RUTE.kota.length} kota, ${RUTE.ruas.length} kali pindah`, 'Sentuh nama kotanya untuk lihat acaranya.'];
    rute.querySelector('.nama-ruas').innerHTML = `${nama}${r ? ` <b>${angka(r.km)} km</b>` : ''}`;
    rute.querySelector('.ket-ruas').textContent = ket;
    if (ucap) {
      rute.querySelector('.sr').textContent = `${nama}${r ? `, ${angka(r.km)} km` : ''}. ${ket}`;
    }
  }
  /** Tingginya disamakan, supaya judulnya diam waktu duyungnya pindah kota. */
  function tinggiRute(ke = RUTE.ruas.length) {
    let a = 0;
    rute.style.minHeight = '';
    for (let i = 0; i <= RUTE.ruas.length; i++) {
      isiRute(i);
      a = Math.max(a, rute.offsetHeight);
    }
    isiRute(ke);
    rute.style.minHeight = a + 'px';
  }
  /** Memutar cuplikan lagu yang dipilih, atau membuka videonya. */
  function mainkan(i) {
    const l = LAGU[i];
    if (!l.video) {
      suara.putarLagu(i, l.cuplikan, l.keras);
      return;
    }
    suara.hentikanLagu();
    suara.tahan('video', true);
    putarVideo(i);
    video.showModal();
  }
  /** Sekali saja, kalau musiknya menyala: cuplikan pencapaian pertama mulai sendiri waktu bagiannya dilihat. */
  function mulaiSendiri() {
    const l = LAGU[laguKini];
    if (suara.menyala && suara.lagu.id < 0 && !laguKini && !document.hidden) {
      suara.putarLagu(laguKini, l.cuplikan, l.keras, true);
    }
  }

  // ---------- kotak video: cuplikannya diputar pemutar resmi YouTube, satu pencapaian satu cuplikan
  /** Pemutarnya menjawab kalau disapa; sesudah itu bisa diminta memutar cuplikan berikutnya di tempat yang sama. */
  function sapaVideo() {
    const kirim = x => video.querySelector('iframe')?.contentWindow?.postMessage(JSON.stringify({ id: 1, channel: 'widget', ...x }), YT);
    let sisa = 20;
    const sapa = () => {
      if (!cuplikan.siap && video.open && sisa--) {
        kirim({ event: 'listening' });
        nanti(sapa, 400);
      }
    };
    cuplikan.kirim = kirim;
    sapa();
  }
  function dariVideo(e) {
    if (e.origin !== YT || e.source !== video.querySelector('iframe')?.contentWindow) {
      return;
    }
    let keadaan;
    let volume;
    try {
      ({ playerState: keadaan, volume } = JSON.parse(e.data).info ?? {});
    } catch {
      return;
    }
    cuplikan.siap = true;
    if (!cuplikan.pelan && volume !== undefined) {
      cuplikan.pelan = true;
      if (volume > KERAS_VIDEO) {
        cuplikan.kirim({ event: 'command', func: 'setVolume', args: [KERAS_VIDEO] });
      }
    }
    if (keadaan === 1) {
      cuplikan.jalan = true;
    } else if (keadaan === 0 && cuplikan.jalan) {
      cuplikan.jalan = false;
      if (LAGU[laguKini + 1]) {
        putarVideo(laguKini + 1);
      }
    }
  }
  function putarVideo(i) {
    const l = LAGU[i];
    const judul = `${l.judul}, video resmi JKT48 di YouTube`;
    isiLagu(i);
    ubahLagu();
    video.style.setProperty('--muda', l.muda);
    video.querySelector('h3').textContent = l.judul;
    video.querySelector('.capaian p').innerHTML = `<b>${l.depan ? `<small>${l.depan}</small>` : ''}${l.angka}</b> <strong>${l.satuan}</strong> <span>${l.cerita}</span>`;
    video.querySelector('.lanjut').textContent = LAGU[i + 1] ? 'Berikutnya' : 'Selesai';
    cuplikan.jalan = false;
    if (cuplikan.siap) {
      video.querySelector('iframe').title = judul;
      cuplikan.kirim({ event: 'command', func: 'loadVideoById', args: [{ videoId: l.video, startSeconds: l.dari, endSeconds: l.sampai }] });
    } else {
      video.querySelector('.layar-video').innerHTML = `<iframe src="${YT}/embed/${l.video}?autoplay=1&rel=0&playsinline=1&start=${l.dari}&end=${l.sampai}&enablejsapi=1&origin=${location.origin}" title="${judul}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
      video.querySelector('iframe').onload = sapaVideo;
    }
  }
  /** Nomor, tombol putar, dan kotak video. ubah: dipanggil waktu lagunya diganti atau keadaannya berubah. */
  function pasangLagu(ubah, sebelum = () => {}) {
    ubahLagu = ubah;
    pilihan.forEach((x, i) => {
      x.onclick = () => {
        sebelum(i);
        const sama = i === laguKini;
        isiLagu(i);
        // videonya baru dibuka dari tombol putarnya, atau kalau nomornya ditekan sekali lagi
        if (!LAGU[i].video) {
          mainkan(i);
        } else if (sama) {
          mainkan(i);
        } else {
          suara.hentikanLagu();
        }
        ubah();
      };
    });
    pemutar.querySelector('.putar').onclick = () => {
      sebelum(laguKini);
      mainkan(laguKini);
    };
    const lepas = suara.dengar(() => {
      isiPemutar();
      ubah();
    });
    putus.signal.addEventListener('abort', lepas);
    dengar(video, 'close', () => {
      video.querySelector('.layar-video').textContent = '';
      cuplikan.siap = false;
      cuplikan.pelan = false;
      suara.tahan('video', false);
    });
    dengar(window, 'message', dariVideo);
    video.querySelector('.lanjut').onclick = () => {
      if (LAGU[laguKini + 1]) {
        putarVideo(laguKini + 1);
      } else {
        video.close();
      }
    };
    video.querySelector('.selesai').onclick = () => video.close();
    dengar(video, 'click', e => {
      if (e.target === video) {
        video.close();
      }
    });
    tinggiLagu();
    dengar(window, 'resize', tinggiLagu);
  }
  /** Daftar tanggal, untuk yang mau memilih tanpa mencari sisiknya. */
  function pasangDaftar(ubah) {
    const segarkan = () => {
      daftar.querySelectorAll('input').forEach(x => {
        x.checked = KAMU.has(+x.value);
      });
    };
    dengar(Q, 'click', e => {
      if (e.target.closest('.buka-daftar')) {
        segarkan();
        daftar.showModal();
      }
    });
    dengar(daftar, 'change', e => {
      const n = +e.target.value;
      if (e.target.checked) {
        KAMU.add(n);
      } else {
        KAMU.delete(n);
      }
      simpanKamu();
      tulisHitung();
      ubah();
    });
    daftar.querySelector('.selesai').onclick = () => daftar.close();
    dengar(daftar, 'click', e => {
      if (e.target === daftar) {
        daftar.close();
      }
    });
    kosongkan.onclick = () => {
      KAMU.clear();
      simpanKamu();
      tulisHitung();
      segarkan();
      ubah();
    };
  }
  function mulai() {
    R.toneMapping = NeutralToneMapping;
    R.shadowMap.enabled = true;
    R.shadowMap.type = PCFShadowMap;
    R.shadowMap.autoUpdate = false;
    R.localClippingEnabled = true;
    R.autoClear = false;
    const S = new Scene();
    const K = new PerspectiveCamera(22, 1, 2, 240);
    const LAPIS = new Scene();
    const KL = new OrthographicCamera(0, 1, 1, 0, -1, 1);
    S.environment = studioAir(R);
    const lampu = new DirectionalLight('#fff9ee', 2.9);
    lampu.position.copy(CAHAYA.uL.value).multiplyScalar(42);
    lampu.castShadow = true;
    lampu.shadow.mapSize.set(2048, 2048);
    Object.assign(lampu.shadow.camera, { left: -13, right: 13, top: 14, bottom: -12, near: 8, far: 80 });
    lampu.shadow.radius = 3.2;
    lampu.shadow.normalBias = .03;
    lampu.shadow.bias = -.0004;
    S.add(lampu, lampu.target);
    const kaustik = buatKaustik(R);
    const { latar, lantai } = buatDasar();
    const gelembung = buatGelembung();
    const plankton = buatPlankton(90);
    const sembur = buatSembur();
    const orang = buatOrang(D.malam.orang);
    S.add(latar, lantai, gelembung, plankton, sembur.m, orang);
    const badan = new Group();
    const dudukan = new Group();
    badan.add(dudukan);
    S.add(badan);
    let H;
    let SEBUT = [];
    let KOTA = [];
    let untaian;
    let koper;
    let mutiara;
    let duyung;
    let samudra;

    // ---------- keadaan
    const s = {
      buka: { x: 0, v: 0 },
      mekar: { x: 0, v: 0 },
      kota: { x: 0, v: 0 },
      sebut: { x: 0, v: 0 },
      rendah: 0,
      masuk: 1,
      untai: 0,
      orang: 0
    };
    const G = {
      jam: 0,
      tx: 0,
      ty: 0,
      mx: 0,
      my: 0,
      pilih: -1,
      putar: 0,
      laju: 0,
      hitung: N,
      redup: 0,
      bulan: 6,
      dari: 6,
      geser: 1,
      arah: 1,
      susun: 1,
      malam: 0,
      sebut: -1,
      kartu: 0,
      stiker: '',
      angkat: null,
      diKoper: 0,
      cd: 1,
      keping: 0,
      bar: -1,
      butir: -1,
      ekor: -1,
      ayun: 0,
      sapu: 9,
      kota: ''
    };
    const redup = { value: 0 };

    // ---------- foto Eli yang keluar dari busa
    const potong = new Plane(new Vector3(0, 1, 0), -(TB - .06));
    const figur = {};
    function muatFoto(n) {
      return (figur[n] ??= {
        x: 0,
        v: 0,
        g: 0,
        gv: 0,
        janji: (async () => {
          const F = FOTO[n];
          const A = FIG[n];
          const g = await muatGambar(F.g);
          if (mati) {
            return;
          }
          const T = new Texture(g);
          T.colorSpace = SRGBColorSpace;
          T.anisotropy = 8;
          T.minFilter = LinearMipmapLinearFilter;
          T.needsUpdate = true;
          const w = A.t * F.w / F.h;
          const m = new Mesh(new PlaneGeometry(w, A.t).translate(0, A.t / 2, 0), new MeshBasicMaterial({
            map: T,
            transparent: true,
            alphaTest: .02,
            toneMapped: false,
            clippingPlanes: A.kerang ? [] : [potong],
            clipShadows: true
          }));
          m.castShadow = true;
          m.renderOrder = 5;
          const [k, c] = kanvas(64, Math.round(64 * F.h / F.w));
          c.drawImage(g, 0, 0, k.width, k.height);
          const px = c.getImageData(0, 0, k.width, k.height).data;
          Object.assign(figur[n], {
            m,
            w,
            isi: (u, v) => px[(Math.min(k.height - 1, Math.floor((1 - v) * k.height)) * k.width + Math.min(k.width - 1, Math.floor(u * k.width))) * 4 + 3] > 90
          });
          R.initTexture(T);
          (A.kerang ? mutiara.akar : dudukan).add(m);
          m.visible = false;
        })()
      }).janji;
    }
    const fotoDuyung = {};
    const unduhDuyung = n => muatGambar((GELEMBUNG[n] ?? DUYUNG[n]).g);
    const muatDuyung = n => fotoDuyung[n] ??= unduhDuyung(n).then(g => {
      if (!mati) {
        R.initTexture(duyung.muat(n, g, { pas: !!GELEMBUNG[n], muka: FOTO_GELEMBUNG.find(x => x.n === n)?.muka }));
      }
    }).catch(e => {
      delete fotoDuyung[n]; // dicoba lagi lain kali
      throw e;
    });
    /** Foto yang dipasang di gelembungnya: pilihan pengunjung di bagian pertama. */
    const isiGelembung = b => b === B[0] || b.samudra ? FOTO_GELEMBUNG[foto].n : b.duyung;
    const judul = tulisan(B[0].judul, { tinggi: 222, layar: true, butir: 3, tinta: '#fff2fa', tepi: '#0a4f5c' });
    const judulKartu = tulisan(B[0].judul, { tinggi: 222, layar: true, butir: 3, tinta: '#fff2fa', tepi: '#0a4f5c', rata: 'tengah' });
    LAPIS.add(judul, judulKartu);
    judulKartu.visible = false;

    // ---------- ukuran layar dan letak tulisan
    let Lw = 1;
    let Lh = 1;
    const laju = jagaLaju();
    let letak = [];
    let hp = false;
    let kotakJudul = [0, 0, 1, 1];
    function ukur() {
      Lw = Q.clientWidth;
      Lh = Q.clientHeight;
      airDuyung = null;
      tinggiLagu();
      tinggiRute(samudra?.lari.ke);
      ukuranKota = tombolKota.map(({ lastElementChild: x }) => [x.offsetWidth, x.offsetHeight]);
      const atas = akar.querySelector('.kanan'); // milik halamannya, bukan milik mesin ini
      tepiKanan = atas ? [atas.offsetLeft - 4, 0, Lw, atas.offsetTop + atas.offsetHeight + 3] : [Lw, 0, Lw, 0];
      const d = Math.min(Math.min(devicePixelRatio || 1, 2) * laju.skala, Math.sqrt(4.2e6 / (Lw * Lh)));
      R.setPixelRatio(d);
      R.setSize(Lw, Lh, false);
      rasio(Lw, Lh, d);
      // sama dengan @media di wrapped.css: HP yang dimiringkan memakai letak layar lebar walaupun lebarnya di bawah 760
      const pendek = Lh <= 520 && Lw >= Lh;
      hp = !pendek && matchMedia('(max-width: 760px), (max-aspect-ratio: 95/100)').matches;
      tinggiBulan(G.bulan);
      letak = B.map((b, i) => {
        const k = babak[i].querySelector('.teks');
        const kn = k.offsetLeft + k.offsetWidth;
        const a = k.offsetTop;
        // koper: gantungan namanya di bawah tombol musik dan jeda; mutiara: hiasan di pasirnya tidak sampai ke judul
        return hp ? { x0: 6, x1: Lw - 6, y0: b.rendah ? 40 : b.koper ? 78 : 66, y1: a - (b.rendah ? 24 : b.mutiara ? 34 : 6) } : {
          x0: kn + (pendek ? 8 : 16),
          x1: Lw - (pendek ? 14 : 30),
          y0: pendek && b.bulan ? 62 : b.f ? 14 : 24,
          y1: b.duyung ? Lh - 24 : Lh
        };
      });
      const u = judul.userData;
      const w = h1.offsetWidth;
      const k = babak[0].querySelector('.teks');
      h1.style.height = '';
      const hh = w * u.h / u.w;
      h1.style.height = hh + 'px';
      kotakJudul = [k.offsetLeft + h1.offsetLeft, k.offsetTop + h1.offsetTop, w, hh];
      if (hp) {
        letak[0].y1 = k.offsetTop + hh * .02;
      }
      {
        const t = babak[iMalam].querySelector('.teks');
        const x0 = t.offsetLeft - 16;
        const x1 = t.offsetLeft + t.offsetWidth + 16;
        const y0 = t.offsetTop - 12;
        const y1 = t.offsetTop + t.offsetHeight + 12;
        orang.userData.atur([[x0 / Lw * 2 - 1.03, 1 - y1 / Lh * 2 - .03, x1 / Lw * 2 - .97, 1 - y0 / Lh * 2 + .03]]);
      }
      KL.right = Lw;
      KL.top = 0;
      KL.bottom = Lh;
      KL.updateProjectionMatrix();
    }
    function rasio(w, h, d) {
      LATAR.uRasio.value = w / h;
      CAHAYA.uRasio.value = h / w;
      orang.material.uniforms.uUkur.value = Math.max(9, Math.min(24, Math.sqrt(w * h / D.malam.orang) * .62)) * d;
      plankton.material.uniforms.uPx.value = 46 * d;
    }
    /** Jari-jari gelembungnya di petanya, dalam piksel. */
    const jariRenang = () => hp ? 45 : Math.max(40, Math.min(84, Lh * .08));
    const bidik = i => {
      const b = B[i];
      const L = letak[i];
      if (b.samudra) {
        return samudra.bidik(L, Lw, Lh, hp, jariRenang());
      }
      const q = b[hp ? 'hp' : 'pc'];
      const [w, h] = q.kotak;
      const px = Math.min((L.x1 - L.x0) / w, (L.y1 - L.y0) / h);
      return {
        t: q.t,
        T: Lh / px,
        az: q.az,
        el: q.el,
        putar: q.putar,
        sx: (L.x0 + L.x1) / Lw - 1,
        sy: 1 - (L.y0 + L.y1) / Lh
      };
    };
    const campBidik = (a, b, m) => ({
      t: a.t.map((x, i) => camp(x, b.t[i], m)),
      T: camp(a.T, b.T, m),
      az: camp(a.az, b.az, m),
      el: camp(a.el, b.el, m),
      putar: camp(a.putar, b.putar, m),
      sx: camp(a.sx, b.sx, m),
      sy: camp(a.sy, b.sy, m)
    });
    function kamera(q) {
      const i = Math.max(0, Math.min(AKHIR, Math.floor(q)));
      const f = Math.min(1, Math.max(0, q - i));
      let c = campBidik(bidik(i), bidik(Math.min(AKHIR, i + 1)), tenang && [i, i + 1].some(x => x === iSamudra || x === iKoper || x === iMutiara || B[x]?.duyung) ? +(f >= .5) : halus(f));
      if (s.masuk < 1) {
        const a = { ...c, t: [c.t[0], c.t[1] - 9, 0], T: c.T * 1.3, el: c.el - 9 };
        c = campBidik(a, c, 1 - Math.pow(1 - s.masuk, 3));
      }
      G.c = c;
      const d = c.T / 2 / Math.tan(rad(11));
      const gx = G.tx + (G.beku ? 0 : .30 * Math.sin(G.jam * .50));
      const gy = G.ty + (G.beku ? 0 : .26 * Math.sin(G.jam * .37 + 1));
      const a = rad(c.az + gx * 3.2);
      const e = rad(Math.max(1.5, c.el - gy * 2.2));
      K.position.set(c.t[0] + d * Math.sin(a) * Math.cos(e), c.t[1] + d * Math.sin(e), c.t[2] + d * Math.cos(a) * Math.cos(e));
      K.up.set(0, 1, 0);
      K.lookAt(c.t[0], c.t[1], c.t[2]);
      K.near = Math.max(1, Math.min(d - 40, d * .28));
      if (Math.abs(q - iSamudra) < 1 && K.position.y > PETA_Y) {
        K.near = Math.min(K.near, Math.max(.4, (K.position.y - PETA_Y) * .55)); // petanya tidak terpotong waktu kameranya baru lewat
      }
      K.far = d + 110;
      K.aspect = Lw / Lh;
      K.setViewOffset(Lw, Lh, -c.sx * Lw / 2, c.sy * Lh / 2, Lw, Lh);
      K.updateMatrixWorld();
      badan.rotation.y = rad(c.putar) + G.putar;
      const px = G.px = c.t[0];
      const py = G.py = c.t[1];
      LATAR.uPusat.value.set(px, py, 4);
      LATAR.uMuka.value = halus((py - 12) / (DUYUNG_Y - 20));
      LATAR.uTurun.value = Math.max(0, DUYUNG_Y - 2.4 - py) / c.T * .6;
      lantai.position.x = lampu.target.position.x = px;
      lampu.position.x = CAHAYA.uL.value.x * 42 + px;
      badan.visible = px < KOPER_X - 3 && px > KERANG_X + 3 && py < 27;
      lantai.visible = py < 40;
      koper.akar.visible = px > 3 && py < 27;
      mutiara.akar.visible = px < -3 && py < 27;
      const diPeta = Math.abs(q - iSamudra) < 1;
      samudra.terapkan(K, c.T, c.t, Lh, diPeta);
      duyung.akar.visible = diPeta ? samudra.ada > .4 : py > 24;
      latar.visible = samudra.ada < 1; // petanya sudah menutupi seluruh layar
      gelembung.visible = plankton.visible = samudra.ada < .5;
      if (!duyung.akar.visible) {
        duyung.K.putar = 0; // yang tadi digulingkan pengunjung
      }
      warnaAir(i, halus(f));
    }
    /** Air dan foto duyungnya mengikuti bagian yang paling dekat; gantinya selalu waktu duyungnya tidak kelihatan. */
    let airDuyung = null;
    let berlayar = false; // duyungnya sedang di peta, bukan di tempatnya
    function aturDuyung(q, kartu = false, dt = 0) {
      const b = Math.abs(q - iSamudra) < 1 ? B[iSamudra] : q < iEkor / 2 ? B[0] : B[iEkor];
      if (b !== airDuyung) {
        airDuyung = b;
        const { warna, surya } = b.laut;
        duyung.cahaya(b.laut);
        LATAR.uLaut.value.forEach((v, i) => v.fromArray(cahayaDari(warna[i])));
        LATAR.uSurya2.value.set(surya[0] * LATAR.uRasio.value * .5, surya[1] - .12);
        const k = babak[B.indexOf(b)].querySelector('.teks');
        LATAR.uTeks.value.set(hp ? 3 : (k.offsetLeft + k.offsetWidth) / Lw * 2 - 1, 1 - (k.offsetTop - (hp ? 34 : 0)) / Lh * 2, b.laut.dalam, .5);
      }
      if (!duyung.akar.visible) {
        return;
      }
      duyung.pasang(isiGelembung(b));
      duyung.K.sepi = kartu || b !== B[0];
      if (b.samudra) {
        berlayar = true;
        const r = jariRenang();
        duyung.terapkan(samudra.renangkan(duyung, K, Lh, r, dt), K, r / 2.7);
        return;
      }
      if (berlayar) {
        berlayar = false;
        duyung.akar.position.set(0, DUYUNG_Y, 0);
        duyung.akar.quaternion.identity();
        duyung.akar.scale.setScalar(SKALA);
      }
      const pose = POSE[hp ? 'hp' : 'pc'];
      // di layar yang sangat rendah gelembung kecilnya turun, supaya tidak kena tombol di kanan atas
      duyung.terapkan(pose, K, SKALA * Lh / G.c.T, Math.min(pose.kecil, (Lh - 280) * .18));
    }
    const w1 = new Color();
    const w2 = new Color();
    const BIRU = new Color('#6fb4ff');
    const hex = (h, w) => w.setStyle(h, '');
    const isiWarna = (o, a, b, f, l) => {
      if (l) {
        [a, b, f] = f < .5 ? [a, l, f * 2] : [l, b, f * 2 - 1];
      }
      hex(a, w1);
      hex(b, w2);
      w1.lerp(w2, f);
      o.set(w1.r, w1.g, w1.b);
    };
    function warnaAir(i, f) {
      const a = B[i];
      const b = B[Math.min(AKHIR, i + 1)];
      isiWarna(LATAR.uAir1.value, a.air[0], b.air[0], f, a.lewat?.[0]);
      isiWarna(LATAR.uAir2.value, a.air[1], b.air[1], f, a.lewat?.[1]);
      isiWarna(LATAR.uGelap.value, a.gelap, b.gelap, f);
      isiWarna(LATAR.uPasir.value, a.pasir, b.pasir, f);
      CAHAYA.uKertas.value.copy(w1).convertSRGBToLinear();
      const m = G.malam = camp(a.malam ? 1 : 0, b.malam ? 1 : 0, f);
      AIR.uMalam.value = m;
      lampu.intensity = 2.9 * (1 - .80 * m);
      lampu.color.set('#fff9ee').lerp(BIRU, m);
      S.environmentIntensity = .62 * (1 - .87 * m);
      CAHAYA.uKuat.value = 1 - .8 * m;
      if (H) {
        H.B.tuts.forEach((t, i) => {
          t.material.emissiveIntensity = m * 1.2 + (B[kini]?.lagu && i === laguKini ? .85 : 0);
        });
        for (const x of H.B.busaPutih) {
          x.emissiveIntensity = .24 * (1 - .8 * m);
        }
      }
    }

    // ---------- layar HP
    const [kl, cl] = kanvas(LCD.LW, LCD.LH);
    const tL = tekstur(kl);
    const foto12 = {};
    const [kk, ck] = kanvas(1080, 1920);
    let isiL = '';
    const laguDiputar = () => suara.lagu.id === laguKini ? suara.lagu : null;
    const kunciLagu = () => {
      const l = laguDiputar();
      return l ? `${l.keadaan}|${l.maju.toFixed(3)}|${G.keping.toFixed(2)}` : '';
    };
    const dataBulan = i => ({
      nama: BULAN[i],
      show: PER_BULAN[i].map(x => x.warna),
      foto: foto12[KUNCI[i]],
      kosong: !!LAGI && LAGI.tgl.slice(5, 7) - 1 === i
    });
    function gambarLCD(j) {
      const b = B[j];
      const kunci = b.setlist ? 'S' + Math.round(G.susun * 160) : b.bulan ? `B${G.bulan}|${G.geser.toFixed(3)}|${Object.keys(foto12).length}` : b.kartu ? 'K' + G.kartu : b.lagu ? `G${laguKini}|${G.cd.toFixed(3)}|${kunciLagu()}` : b.lcd ? 'L' + b.lcd : isiL;
      if (kunci === isiL) {
        return;
      }
      isiL = kunci;
      if (b.setlist) {
        LCD.setlist(cl, PERINGKAT, G.susun);
      } else if (b.bulan) {
        const g = halus(G.geser);
        const w = LCD.LW;
        if (g < 1) {
          LCD.bulan(cl, dataBulan(G.dari), -g * w * G.arah);
        }
        LCD.bulan(cl, dataBulan(G.bulan), (1 - g) * w * G.arah);
      } else if (b.lagu) {
        LCD.lagu(cl, LAGU, laguKini, { m: 1 - Math.pow(1 - G.cd, 3), putar: G.keping, ...laguDiputar() });
      } else if (b.kartu) {
        cl.drawImage(kk, 0, 15, 1080, 1890, 0, 0, LCD.LW, LCD.LH);
      } else {
        LCD.laut(cl, b.lcd);
      }
      tL.needsUpdate = true;
    }
    function pilihBulan(i, arah) {
      if (i === G.bulan) {
        return;
      }
      G.dari = G.bulan;
      G.arah = arah || (i > G.bulan ? 1 : -1);
      G.bulan = i;
      G.geser = tenang ? 1 : 0;
      isiBulan(i);
      H.tulisKecil(String(PER_BULAN[i].length), BULAN[i]);
      gambarkan();
    }
    /** Lagu berikutnya atau sebelumnya. Kalau ada yang sedang diputar, gantinya langsung diputar juga. */
    function geserLagu(m) {
      const i = (laguKini + m + LAGU.length) % LAGU.length;
      const main = ['main', 'muat'].includes(laguDiputar()?.keadaan);
      tekanTuts(i);
      isiLagu(i);
      if (main) {
        suara.hentikanLagu();
        if (!LAGU[i].video) {
          mainkan(i);
        }
      }
      return i;
    }
    function tekanTuts(i) {
      const t = H.B.tuts[i];
      if (!t) {
        return;
      }
      suara.tuts(i);
      t.position.y = TB - .09;
      nanti(() => {
        t.position.y = TB;
        R.shadowMap.needsUpdate = true;
        gambarkan();
      }, 140);
      R.shadowMap.needsUpdate = true;
    }

    // ---------- menunjuk benda
    const v3 = new Vector3();
    const keLayar = v => {
      v.project(K);
      return [(v.x + 1) / 2 * Lw, (1 - v.y) / 2 * Lh];
    };
    const tengah = [];
    const titikSisik = i => keLayar(v3.copy(tengah[i]).applyMatrix4(H.tutup.matrixWorld));
    const titikTuts = i => keLayar(v3.set(0, .1, 0).applyMatrix4(H.B.tuts[i].matrixWorld));
    function dekat(L, x, y, titik, r) {
      let d = r;
      let k = -1;
      for (let i = 0; i < L; i++) {
        const [a, b] = titik(i);
        const j = Math.hypot(a - x, b - y);
        if (j < d) {
          d = j;
          k = i;
        }
      }
      return k;
    }
    const cariSisik = (x, y) => s.buka.x > 4 || !B[kini]?.sisik ? -1 : dekat(TOTAL, x, y, titikSisik, Math.max(18, .46 * Lh / G.c.T));
    const kenaLayar = (x, y) => s.buka.x > 90 && arahkan(x, y).intersectObject(H.B.kaca).length > 0;
    const cariTuts = (x, y) => s.buka.x < 90 ? -1 : dekat(12, x, y, titikTuts, Math.max(20, .62 * Lh / G.c.T));
    const sinar = new Raycaster();
    const tikus = new Vector2();
    const arahkan = (x, y) => {
      sinar.setFromCamera(tikus.set(x / Lw * 2 - 1, 1 - y / Lh * 2), K);
      return sinar;
    };
    const titikEkor = i => duyung.titik(i, v3) ? keLayar(v3) : [-1e4, -1e4];
    const cariEkor = (x, y) => duyung.akar.visible && G.py > DUYUNG_Y - 9 ? dekat(LAGI ? NE + 1 : NE, x, y, titikEkor, Math.max(17, .30 * SKALA * Lh / G.c.T)) : -1;
    /** Seperti harpa: rendah di pinggang, tinggi di dekat sirip. */
    const petikEkor = (i, keras) => i >= 0 && keras && suara.petik(Math.round(duyung.sepanjang(i) * 14), keras);
    /** Titik tengah gelembungnya di layar, dan jari-jarinya. */
    const gelembungDiLayar = () => {
      const { x, y, z, w } = duyung.gelembung;
      const [a, b] = keLayar(duyung.akar.localToWorld(v3.set(x, y, z)));
      return [a, b, berlayar ? keLayar(duyung.akar.localToWorld(v3.set(x + w, y, z)))[0] - a : w * SKALA * Lh / G.c.T];
    };
    /** Titik layar menjadi jari-jari dari tengah gelembungnya. */
    const titikGelembung = (x, y) => {
      const [a, b, r] = gelembungDiLayar();
      return [(x - a) / r, (b - y) / r];
    };
    const kenaGelembung = (x, y) => {
      const [a, b, r] = gelembungDiLayar();
      return Math.hypot(a - x, b - y) < r;
    };
    // ---------- mengganti foto di gelembungnya
    const JF = FOTO_GELEMBUNG.length;
    let berikutnya = (foto + 1) % JF;
    let bisaGanti = false; // ada foto lain yang sudah dimuat
    let sisikTerpasang = false;
    let permintaan = 0;
    /** Foto berikutnya dimuat dan ditunjukkan di gelembung kecil. Yang gagal dimuat dilewati. */
    async function siapkanFoto() {
      const asal = foto;
      for (let m = 1; m < JF; m++) {
        const i = (asal + m) % JF;
        const { n } = FOTO_GELEMBUNG[i];
        const ada = await muatDuyung(n).then(() => true, () => false);
        if (mati || foto !== asal) {
          return;
        }
        if (ada) {
          berikutnya = i;
          bisaGanti = true;
          duyung.berikut(n);
          gambarkan();
          return;
        }
      }
      bisaGanti = false;
      duyung.berikut();
      gambarkan();
    }
    /** m: 1 foto berikutnya, -1 sebelumnya. titik: dari mana ombaknya datang, dalam jari-jari dari tengah gelembung. */
    async function geserFoto(m, titik) {
      const i = m > 0 ? berikutnya : (foto + JF - 1) % JF;
      const ini = ++permintaan;
      try {
        await muatDuyung(FOTO_GELEMBUNG[i].n);
      } catch {
        return; // internetnya putus: fotonya tetap
      }
      if (mati || ini !== permintaan) {
        return;
      }
      const a = rad(POSE[hp ? 'hp' : 'pc'].kecil);
      const [x, y] = titik ?? [Math.cos(a), Math.sin(a)];
      pilihFoto(i);
      berikutnya = (i + 1) % JF;
      duyung.ganti(FOTO_GELEMBUNG[i].n, x, y);
      suara.letus();
      if (!tenang) {
        const g = duyung.gelembung;
        sembur.sembur(duyung.akar.localToWorld(v3.set(g.x + x * g.w, g.y + y * g.w, g.z + .4)).clone(), 14, 1.6);
      }
      // yang disimpan di kartu grafis cukup foto ini dan dua tetangganya
      FOTO_GELEMBUNG.forEach(({ n }, k) => {
        if (fotoDuyung[n] && ![0, 1, JF - 1].includes((k - i + JF) % JF)) {
          delete fotoDuyung[n];
          duyung.buang(n);
        }
      });
      siapkanFoto();
      gambarkan();
    }
    let letakFoto = '';
    /** Tombolnya menempel di gelembung kecil, tulisannya di bawahnya. */
    function pasangGantiFoto() {
      sisikTerpasang ||= duyung.K.hitung > NE * .98; // tulisannya muncul bersama gelembung kecilnya
      const ada = bisaGanti && sisikTerpasang && !kini;
      gantiFoto.classList.toggle('ada', ada && Math.abs(qh) < .12);
      if (!ada) {
        return;
      }
      const k = duyung.kecil;
      const [x, y] = keLayar(duyung.akar.localToWorld(v3.set(k.x, k.y, k.z)));
      const [bx, by, br] = gelembungDiLayar();
      const r = Math.max(.2 * br, 25);
      const w = gantiFoto.firstElementChild.offsetWidth;
      const h = gantiFoto.firstElementChild.offsetHeight;
      const ty = y + r + 5;
      const sisi = Math.sqrt(Math.max(0, br * br - Math.pow(ty + h / 2 - by, 2))) + bx + 6; // tepi gelembung besar setinggi tulisannya
      const tx = Math.min(Lw - w - 12, Math.max(sisi, x - w / 2));
      const x0 = Math.min(x - r, tx);
      const ukuran = [Math.max(x + r, tx + w) - x0, ty + h - y + r, tx - x0, 2 * r + 5].map(Math.round).join();
      if (ukuran !== letakFoto) {
        letakFoto = ukuran;
        const [W, H, kiri, atas] = ukuran.split(',');
        gantiFoto.style.width = W + 'px';
        gantiFoto.style.height = H + 'px';
        gantiFoto.style.setProperty('--kiri', kiri + 'px');
        gantiFoto.style.setProperty('--atas', atas + 'px');
      }
      gantiFoto.style.transform = `translate(${x0.toFixed(1)}px, ${(y - r + Q.scrollTop).toFixed(1)}px)`;
    }
    const dasar = new Plane(new Vector3(0, 1, 0), 0);
    const bidangDuyung = new Plane(new Vector3(0, 0, 1), -2);
    const bidangPeta = new Plane(new Vector3(0, 1, 0), -PETA_Y);
    const kePasir = (x, y) => arahkan(x, y).ray.intersectPlane(dasar, new Vector3());
    function cariFoto(x, y) {
      const f = figur[B[kini]?.f];
      if (!f?.m?.visible || f.x < .8) {
        return '';
      }
      const k = arahkan(x, y).intersectObject(f.m)[0];
      return k && f.isi(k.uv.x, k.uv.y) && k.point.y > TB + 1 ? B[kini].f : '';
    }
    function cariSebut(x, y) {
      if (!B[kini]?.sebut) {
        return -1;
      }
      let k = -1;
      let d = 1;
      SEBUT.forEach((g, i) => {
        const u = g.userData;
        if (!g.visible || u.q.x < .6 || u.pecah) {
          return;
        }
        const [a, b] = keLayar(g.getWorldPosition(v3));
        const r = u.r * g.scale.x * Lh / G.c.T;
        const j = Math.hypot(a - x, b - y) / Math.max(r, 20);
        if (j < d) {
          d = j;
          k = i;
        }
      });
      return k;
    }
    const balik = new Matrix4();
    const mukaKoper = new Plane(new Vector3(0, 0, 1), 0);
    const titikKoper = (x, y) => {
      arahkan(x, y).ray.applyMatrix4(balik.copy(koper.badan.matrixWorld).invert());
      mukaKoper.constant = -koper.muka;
      return sinar.ray.intersectPlane(mukaKoper, new Vector3());
    };
    const titikStiker = (t, dy = 0) => keLayar(v3.set(t.x, t.y + dy, koper.muka).applyMatrix4(koper.badan.matrixWorld));
    const stiker = n => koper.S.find(t => t.n === n);
    function pilihStiker(n) {
      G.stiker = n || '';
      for (const t of koper.S) {
        t.tg = t.n === n && t !== G.angkat?.t ? .17 : 0;
      }
    }
    const keterangan = i => {
      if (i === N) {
        return `<b>${sebutanShow(LAGI)}</b>${tanggal(LAGI.tgl)}${LAGI.jam ? `, ${pukul(LAGI.jam)}` : ''}<br>${LAGI.setlist}`;
      }
      const x = SHOW[i];
      const c = catatan(x);
      return `<b>${sebutanShow(x)}</b>${tanggal(x.tgl)}<br>${x.setlist}${c ? `<br>${c}` : ''}${B[kini].kamu ? `<br><em>${KAMU.has(x.no) ? 'Kamu nonton ini' : 'Sentuh untuk menandai'}</em>` : ''}`;
    };
    const keteranganEkor = i => {
      const x = SEMUA[i] ?? LAGI;
      return `<b>Show ke-${x.no}</b>${tanggal(x.tgl)}${x.jam ? `, ${pukul(x.jam)}` : ''}<br>${x.setlist}`;
    };
    let isiTanda = '';
    let kotakTanda = null; // letak keterangan yang sedang terbuka
    function pasangTanda() {
      const i = G.pilih;
      const b = B[kini];
      let html = '';
      let p = null;
      let atasnya = 0;
      if (b?.sisik && i >= 0) {
        html = keterangan(i);
        p = titikSisik(i);
      } else if (b?.duyung && G.ekor >= 0) {
        html = keteranganEkor(G.ekor);
        duyung.titik(G.ekor, v3);
        p = keLayar(v3);
      } else if (b?.sebut && G.sebut >= 0 && (SEBUT[G.sebut].userData.r < .95 || SEBUT[G.sebut].userData.pecah)) {
        const g = SEBUT[G.sebut];
        html = `<b>${g.userData.kata}</b>${angka(g.userData.jumlah)} kali`;
        p = keLayar(g.getWorldPosition(v3));
      } else if (b?.koper && G.stiker && !G.angkat) {
        const t = stiker(G.stiker);
        if (t) {
          html = `<b>${KOPER[t.n][0]}</b>${KOPER[t.n][1]}`;
          p = titikStiker(t, -t.t * .46);
          atasnya = titikStiker(t, t.t * .46)[1];
        }
      } else if (b?.mutiara && G.butir >= 0) {
        const x = LIVE[G.butir];
        html = `<b>${tanggal(x.tgl)}, ${pukul(x.jam)}</b>${lamanya(x.lama)}${x.emas ? ', yang paling lama' : x.hitam ? '<br>Jam sahur' : ''}`;
        p = keLayar(mutiara.titik(G.butir, v3));
      } else if (b?.samudra && G.kota && samudra.ada > .85) {
        const k = RUTE.kota.find(x => x.id === G.kota);
        const [jarak, ...acara] = ketKota(k);
        html = acara.length ? `<b>${k.nama}, ${jarak}</b>${acara.join('<br>')}` : `<b>${k.nama}</b>${jarak}`;
        p = keLayar(samudra.titikKota(G.kota, v3));
      }
      if (html !== isiTanda) {
        isiTanda = html;
        if (html) {
          tanda.innerHTML = html;
        }
        tanda.classList.toggle('ada', !!html);
      }
      kotakTanda = null;
      if (!html) {
        return;
      }
      const w = tanda.offsetWidth;
      const h = tanda.offsetHeight;
      let [x, y] = p;
      let a;
      let c;
      if (b.koper) {
        a = x - w / 2;
        c = y + 8;
        // di HP tulisannya di bawah koper: jangan sampai menutup judulnya
        if (c + h > (hp ? babak[kini].querySelector('.teks').getBoundingClientRect().top - 4 : Lh - 14)) {
          c = atasnya - h - 8;
        }
      } else if (b.samudra) {
        // di bawah nama kotanya; kalau tempatnya kurang naik sedikit, dan baru pindah ke atas kalau akan menutup titiknya
        a = x - w / 2;
        c = Math.min(y + 42, (hp ? babak[kini].querySelector('.teks').getBoundingClientRect().top - 4 : Lh - 14) - h);
        if (c < y + 10) {
          c = y - h - 16;
        }
      } else if (G.jari || b.sebut || b.mutiara) {
        a = x - w / 2;
        c = y - h - 38;
        if (c < 70) {
          c = y + 38;
        }
      } else {
        a = x + 30 + w > Lw - 12 ? x - w - 30 : x + 30;
        c = y - h / 2;
      }
      if (b.duyung) {
        const [, d, r] = gelembungDiLayar();
        c = Math.max(c, d + r * .3); // wajah Eli jangan tertutup
      }
      const kanan = Lw - w - 10;
      const kiri = hp ? 10 : Math.min(letak[kini].x0, kanan); // di layar lebar jangan menimpa kolom tulisannya
      a = Math.round(Math.max(kiri, Math.min(kanan, a)));
      c = Math.round(Math.max(70, Math.min(Lh - h - 12, c)));
      tanda.style.transform = `translate(${a}px, ${c}px)`;
      kotakTanda = [a - 3, c - 3, a + w + 3, c + h + 3];
    }

    // ---------- jalannya
    let minta = 0;
    let siap = false;
    let tadi = 0;
    let qh = 0;
    let bergerak = 9;
    const posisi = () => Math.max(0, Math.min(AKHIR, Q.clientHeight ? Q.scrollTop / Q.clientHeight : kini));
    const kecil = b => b.kamu ? H.tulisKecil(String(KAMU.size), 'kamu nonton') : b.bulan ? H.tulisKecil(String(PER_BULAN[G.bulan].length), BULAN[G.bulan]) : H.tulisKecil(...b.kecil);
    function ganti(j) {
      const b = B[j];
      tandaiRuas(j);
      babak.forEach((x, i) => {
        x.inert = i !== j;
      });
      G.pilih = -1;
      G.sebut = -1;
      G.butir = -1;
      G.ekor = -1;
      G.kota = '';
      jatuhkan();
      pilihStiker('');
      Q[b.koper ? 'addEventListener' : 'removeEventListener']('touchmove', tahanGulir, { passive: false });
      for (const i of [j, j + 1, j - 1, j + 2]) {
        if (B[i]?.f) {
          muatFoto(B[i].f).then(gambarkan);
        }
        if (B[i]?.duyung) {
          muatDuyung(isiGelembung(B[i])).then(gambarkan, () => {});
        }
      }
      if (!j && siap) {
        siapkanFoto();
      }
      if (b.hitungMaju) {
        G.hitung = tenang ? N : -6;
      }
      if (b.setlist) {
        G.susun = tenang ? 1 : 0;
      }
      if (b.lagu) {
        G.cd = tenang ? 1 : 0;
      }
      if (b.sebut) {
        s.untai = tenang ? 1.1 : 0;
        for (const g of SEBUT) {
          g.userData.pecah = 0;
        }
      }
      if (b.malam) {
        s.orang = tenang ? 1.05 : 0;
      }
      if (b.kartu) {
        buatKartu();
        simpanan.lupakan();
        nanti(() => kini === j && simpanan.siapkan(kk).catch(() => {}), 700); // sesudah gerakannya selesai, supaya tidak tersendat
      }
      kecil(b);
      if (b.hitungMaju && G.hitung < N) {
        H.tulisKecil('0', 'show');
      }
    }
    const tahanGulir = e => {
      if (G.angkat && e.cancelable) {
        e.preventDefault();
      }
    }; // selama stikernya dipegang, halamannya diam
    function angkat(a) {
      G.angkat = a;
      const t = a.t;
      t.ta = 1;
      pilihStiker('');
      t.tg = .10;
      suara.stiker(true);
      koper.keDepan(t);
      koper.ayun.v += .9;
      Q.style.cursor = 'grabbing';
      gambarkan();
    }
    function jatuhkan() {
      const a = G.angkat;
      if (!a) {
        return;
      }
      G.angkat = null;
      a.t.ta = a.t.tg = 0;
      suara.stiker(false);
      koper.batas(a.t);
      koper.ayun.v -= 1.6;
      Q.style.cursor = '';
      if (!tenang) {
        sembur.sembur(koper.badan.localToWorld(v3.set(a.t.x, a.t.y - a.t.t * .3, koper.muka + .5)).clone(), 9, .8);
      }
      gambarkan();
    }
    function terapkan() {
      // pasang keadaan ke benda-bendanya
      const o = s.buka.x;
      const tutup = 1 - Math.min(1, o / 60);
      const m = Math.max(0, s.mekar.x);
      H.tutup.rotation.x = -rad(o);
      H.B.busa.position.set(0, TB - .15 + .80 * tutup - .50 * s.rendah, -.95 * tutup);
      {
        const g = H.B.busa.userData.sisi;
        g.visible = m > .02;
        g.scale.set(Math.max(.02, .35 + .65 * m), Math.max(.02, m), Math.max(.02, m));
      }
      H.B.sirip.rotation.x = -.05 * Math.sin(G.jam * .9) * (1 - tutup) - s.buka.v * .0010;
      H.B.sirip.rotation.z = .035 * Math.sin(G.jam * .7);
      for (const n in figur) {
        const q = figur[n];
        if (!q.m) {
          continue;
        }
        const A = FIG[n];
        q.m.visible = q.x > .004;
        if (!q.m.visible) {
          continue;
        }
        if (A.kerang) {
          q.m.position.set(A.x, A.y - A.t * .86 * (1 - q.x) + .05 * Math.sin(G.jam * .8), mutiara.EZ);
        } else {
          q.m.position.set(A.x, TB + A.y - A.t * .55 * Math.max(0, 1 - q.x) + .05 * Math.sin(G.jam * .8), .72);
        }
        q.m.rotation.set(rad(A.kerang ? -5 : -2.5), 0, q.g + .006 * Math.sin(G.jam * .6));
        const b = .72 + .28 * q.x;
        q.m.scale.set(b, b, 1);
      }
      KOTA.forEach((g, i) => {
        const x = s.kota.x;
        const u = g.userData;
        const [px, py, pz] = u[hp ? 'hp' : 'pc'];
        g.visible = x > .01;
        if (!g.visible) {
          return;
        }
        g.position.set(px, py + (1 - x) * 14, pz);
        g.rotation.z = u.q.x + .03 * Math.sin(G.jam * .8 + i * 1.7);
        u.h.rotation.z = u.w.x + .035 * Math.sin(G.jam * .8 + i * 1.7 - .7);
      });
      SEBUT.forEach(g => {
        const u = g.userData;
        const letakG = u[hp ? 'hp' : 'pc'];
        const x = Math.max(0, u.q.x);
        g.visible = !!letakG && x > .01;
        if (!g.visible) {
          return;
        }
        const [px, py, pz] = letakG;
        g.position.set(px + .12 * Math.sin(G.jam * .5 + u.fase), py + .18 * Math.sin(G.jam * .62 + u.fase * 2) - (1 - Math.min(1, x)) * 3, pz);
        g.scale.setScalar(Math.max(.01, x) * (hp ? u.bh : 1));
        u.b.material.uniforms.uPecah.value = u.pecah > 0 ? Math.min(1, u.pecah / .22) : 0;
        u.b.visible = u.t.visible = !(u.pecah > .22);
      });
      untaian.visible = s.untai > .01;
      untaian.material.uniforms.uMaju.value = s.untai;
      orang.visible = s.orang > .001 && G.malam > .02;
      orang.material.uniforms.uNyala.value = s.orang * Math.min(1, G.malam * 1.6);
      orang.material.uniforms.uGeser.value.set(G.ayun * .9 - G.tx, -G.ty, 0);
      AIR.uJam.value = CAHAYA.uT.value = ARAH.uT.value = G.jam;
      ARAH.uArah.value.set(G.tx * .5 + .12, G.ty * .4);
      LATAR.uArah.value.set(G.tx, G.ty);
      koper.terapkan(G.tx, G.ty);
      if (mutiara.akar.visible) {
        mutiara.terapkan();
      }
    }
    function langkah(dt) {
      const b = B[kini];
      const mauBuka = b.buka;
      const naik = Object.values(figur).some(f => f.x > .16);
      const boleh = s.masuk > .35;
      const f0 = b.f && figur[b.f];
      if (tenang) {
        s.buka.x = mauBuka;
        s.mekar.x = b.f && !b.mutiara ? 1 : 0;
        s.rendah = b.rendah ? 1 : 0;
      } else {
        if (mauBuka) {
          pegas(s.buka, boleh ? mauBuka : 0, dt, 62, 10.5);
        } else {
          pegas(s.buka, naik && s.buka.x > 20 ? s.buka.x : 0, dt, 70, 15);
          if (s.buka.x < 0) {
            s.buka.x = 0;
            s.buka.v *= -.22;
          }
        }
        {
          const m = b.f && !b.mutiara;
          pegas(s.mekar, m && s.buka.x > 62 ? 1 : 0, dt, m ? 70 : 90, m ? 9.5 : 18);
        }
        if (s.mekar.x < 0) {
          s.mekar.x = 0;
          s.mekar.v = 0;
        }
        s.rendah += ((b.rendah ? 1 : 0) - s.rendah) * (1 - Math.exp(-dt * 6));
      }
      let lain = false;
      for (const n in figur) {
        if (b.f !== n && figur[n].x > .3) {
          lain = true;
        }
      }
      for (const n in figur) {
        const q = figur[n];
        const diKerang = FIG[n].kerang;
        const mau = n === b.f && q.m && (diKerang ? Math.abs(G.px - KERANG_X) < 7 : s.buka.x > 78) && !lain;
        if (tenang) {
          q.x = n === b.f && q.m ? 1 : 0;
          q.g = 0;
          continue;
        }
        if (mau) {
          if (!q.v && q.x < .01) {
            q.gv += 1.1;
            if (sembur) {
              sembur.sembur((diKerang ? mutiara.akar : badan).localToWorld(diKerang ? v3.set(0, 3.4, 1) : v3.set(0, TB + 1.4, 1.4)).clone(), 16, 1.8);
            }
          }
          pegas(q, 1, dt, 105, 11.2);
        } else {
          pegas(q, 0, dt, 210, 29);
          if (q.x < 0) {
            q.x = 0;
            q.v = 0;
          }
        }
        const n2 = Math.max(1, Math.ceil(dt / .006));
        const h = dt / n2;
        for (let k = 0; k < n2; k++) {
          q.gv += (-q.g * 190 - q.gv * 6.5) * h;
          q.g += q.gv * h;
        }
      }
      {
        const t = b.kota && f0?.x > .5 ? 1 : 0;
        if (tenang) {
          s.kota.x = b.kota ? 1 : 0;
        } else {
          pegas(s.kota, t, dt, t ? 34 : 60, t ? 7.6 : 15);
        }
        for (const g of KOTA) {
          const u = g.userData;
          const h = dt / 4;
          if (!tenang) {
            for (let k = 0; k < 4; k++) {
              u.q.v += (-u.q.x * 17 - u.q.v * 1.15) * h;
              u.q.x += u.q.v * h;
              u.w.v += ((u.q.x * 1.1 - u.w.x) * 34 - u.w.v * 1.7) * h;
              u.w.x += u.w.v * h;
            }
          }
        }
      }
      SEBUT.forEach((g, i) => {
        const u = g.userData;
        const t = b.sebut && (tenang || f0?.x > .4) ? 1 : 0;
        if (u.pecah) {
          u.pecah += dt;
          if (u.pecah > (tenang ? .6 : 1.5)) {
            u.pecah = 0;
            u.q.x = 0;
            u.q.v = 0;
          }
          return;
        }
        if (tenang) {
          u.q.x = t;
          return;
        }
        u.tunda = t ? (u.tunda || 0) + dt : 0;
        pegas(u.q, t && u.tunda > .1 + i * .075 ? 1 : 0, dt, t ? 95 : 160, t ? 9 : 24);
        if (u.q.x < 0) {
          u.q.x = 0;
        }
      });
      if (b.sebut) {
        if (f0?.x > .6 || tenang) {
          s.untai = Math.min(1.1, s.untai + dt / 2.6);
        }
      } else {
        s.untai = tenang ? 0 : Math.max(0, s.untai - dt * 2.4);
      }
      if (b.malam && s.buka.x < 6 && G.malam > .6) {
        s.orang = Math.min(1.05, s.orang + dt / 5.5);
      } else if (!b.malam && G.malam < .02) {
        s.orang = 0;
      }
      if (b.koper && Math.abs(G.px - KOPER_X) < 9) {
        G.diKoper += dt;
      }
      koper.langkah(dt, G.diKoper);
      if (b.mutiara && !mutiara.mulai && Math.abs(G.px - KERANG_X) < 9) {
        if (tenang) {
          mutiara.tenangkan();
        } else {
          mutiara.jatuh();
        }
      }
      if (b.mutiara || mutiara.jalan) {
        mutiara.langkah(dt, b.mutiara ? G.butir : -1);
      }
      if (b.samudra) {
        berenang(dt);
      }
      if (b.lagu && G.cd < 1) {
        G.cd = Math.min(1, G.cd + dt / .9);
      }
      if (b.lagu && !tenang && laguDiputar()?.keadaan === 'main') {
        G.keping = (G.keping + dt * 1.7) % (Math.PI * 2);
      }
      if (b.setlist && s.buka.x > 84) {
        G.susun = Math.min(1, G.susun + dt / 1.7);
      }
      if (G.geser < 1) {
        G.geser = Math.min(1, G.geser + dt / .34);
      }
      if (s.masuk < 1 && performance.now() > mulaiPada) {
        s.masuk = Math.min(1, s.masuk + dt / 1.9);
      }
      const irama = tenang ? null : suara.denyut();
      ketukan(irama, b);
      if (duyung.akar.visible || tenang) {
        const p = b.duyung ? G.ekor : -1;
        // selama musiknya jalan, satu kilau turun dari pinggang ke sirip tiap bar
        G.sapu += dt * .8;
        const x = irama ? irama.ketuk / irama.bar % 1 * 1.5 - .2 : G.sapu;
        const kilau = i => Math.abs(duyung.sepanjang(i) - x) > .2 ? 0 : .42 * Math.exp(-Math.pow((duyung.sepanjang(i) - x) / .07, 2));
        duyung.langkah(dt, i => p < 0 ? kilau(i) : i === p ? 1 : SEMUA[i] && SEMUA[i].setlist === SEMUA[p]?.setlist ? .36 : 0, p >= 0 ? .62 : 0, s.masuk > .1, irama);
      }
      sisikan(dt, b);
    }
    // ---------- samudra: duyungnya berenang dari kota ke kota
    /** Satu nada untuk tiap kota, supaya sampai di kota yang sama terdengar sama. */
    const nadaKota = id => 2 + RUTE.kota.findIndex(k => k.id === id) % 8;
    let majuRute = '';
    function berenang(dt) {
      const { lari } = samudra;
      const kabar = samudra.langkah(dt, samudra.ada > .9 && Math.abs(qh - iSamudra) < .15);
      if (samudra.D.laju > .05) {
        duyung.K.tendang = Math.max(duyung.K.tendang, .55 * samudra.D.laju);
      }
      if (kabar === 'tiba') {
        suara.petik(nadaKota(RUTE.ruas[lari.ke].ke), .11);
      } else if (kabar === 'pindah') {
        isiRute(lari.ke);
        isiPutarRute();
      }
      const maju = ((lari.semua ? lari.n : lari.ke + lari.maju) / lari.n).toFixed(3);
      if (majuRute !== maju) {
        majuRute = maju;
        kendali.style.setProperty('--maju', maju);
      }
    }
    function isiPutarRute() {
      const { jalan, semua: akhir } = samudra.lari;
      const t = kendali.querySelector('.putar');
      t.setAttribute('aria-label', jalan ? 'Jeda perjalanan' : akhir ? 'Ulangi perjalanan' : 'Lanjutkan perjalanan');
      t.firstElementChild.className = jalan ? 'ri-pause-fill' : akhir ? 'ri-restart-line' : 'ri-play-fill';
    }
    /** m: 1 perpindahan berikutnya, -1 sebelumnya. */
    function geserRute(m) {
      samudra.lari.geser(m);
      G.kota = '';
      isiRute(samudra.lari.ke, true);
      isiPutarRute();
      gambarkan();
    }
    let kotaTampak = false;
    let ukuranKota = [];
    let tepiKanan = [0, 0, 0, 0]; // tombol musik, jeda, dan tutup
    /** Letak nama kota dilihat dari titiknya, sama dengan di wrapped.css: [kiri, atas] dari ukuran tulisannya. */
    const SISI = {
      bawah: (w) => [-w / 2, 12],
      'bawah-kanan': () => [-14, 12],
      'bawah-kiri': (w) => [14 - w, 12],
      kiri: (w, h) => [-13 - w, -h / 2],
      kanan: (w, h) => [13, -h / 2],
      atas: (w, h) => [-w / 2, -12 - h],
    };
    const SISI_KOTA = { tangerang: ['kiri', 'bawah-kiri'], bekasi: ['kanan', 'bawah-kanan'] };
    const URUT_KOTA = ['jakarta', 'manado', 'bali', 'surabaya', 'belitung', 'yogyakarta', 'tangerang', 'bekasi'];
    const namaKota = RUTE.kota.map(() => ({ sisi: 'bawah', tampil: false, sejak: 0 }));
    const bertumpuk = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
    /** Nama kota dan kilometernya mengikuti petanya. Nama yang bertumpuk mengalah pada kota yang sedang dituju. */
    function pasangKota() {
      const ada = kini === iSamudra && samudra.ada > .85 && Math.abs(qh - iSamudra) < .2;
      if (ada !== kotaTampak) {
        kotaTampak = ada;
        wadahKota.classList.toggle('ada', ada);
        namaKota.forEach(k => {
          k.tampil = false;
          k.sejak = 0;
        });
      }
      if (!ada) {
        return;
      }
      const L = letak[iSamudra];
      const { lari } = samudra;
      const turun = Q.scrollTop - iSamudra * Q.clientHeight;
      const [bx, by, br] = gelembungDiLayar();
      const kmTeks = `${angka(lari.km(samudra.porsi()))} km`;
      if (kmRenang.textContent !== kmTeks) {
        kmRenang.textContent = kmTeks;
      }
      kmRenang.style.transform = `translate(${bx.toFixed(1)}px, ${(by + br * .92 + turun).toFixed(1)}px) translate(-50%, -50%)`;
      const terisi = [tepiKanan, [bx - br * .8, by - br, bx + br * .8, by + br * .92 + 13]];
      if (kotakTanda) {
        terisi.push(kotakTanda); // nama kota jangan mengintip dari balik keterangannya
      }
      const r = RUTE.ruas[lari.ke];
      const urut = [...new Set([G.kota, r?.ke, r?.dari, ...URUT_KOTA])].map(id => RUTE.kota.findIndex(k => k.id === id)).filter(i => i >= 0);
      const titik = RUTE.kota.map(k => keLayar(samudra.titikKota(k.id, v3)).slice(0, 2));
      const waktu = performance.now();
      urut.forEach((i, n) => {
        const { id } = RUTE.kota[i];
        const t = tombolKota[i];
        const k = namaKota[i];
        const [w, h] = ukuranKota[i];
        const [x, y] = titik[i];
        const luar = (hp ? y > L.y1 - 6 : x < L.x0 - 4) || (x > tepiKanan[0] - 4 && y < tepiKanan[3] + 5);
        // dari jauh, titik kota yang berdempetan jadi satu
        const lebur = urut.slice(0, n).some(j => Math.hypot(titik[j][0] - x, titik[j][1] - y) < 9);
        const kotak = sisi => {
          const [a, b] = SISI[sisi](w, h);
          return [x + a, y + b, x + a + w, y + b + h];
        };
        const muat = sisi => {
          const o = kotak(sisi);
          return o[0] > (hp ? 2 : L.x0 - 14) && o[2] < Lw - 2 && o[3] < (hp ? L.y1 + 2 : Lh - 6) && o[1] > 58
            && !terisi.some(p => bertumpuk(o, p)) && !titik.some(([a, b], j) => j !== i && bertumpuk(o, [a - 6, b - 5, a + 6, b + 5]));
        };
        const boleh = SISI_KOTA[id] ?? ['bawah', 'bawah-kanan', 'bawah-kiri', 'atas'];
        const sisi = luar || lebur ? undefined : [k.sisi, ...boleh].find(s => boleh.includes(s) && muat(s));
        if (sisi) {
          terisi.push(kotak(sisi));
        }
        // pindah sisi: tulisannya memudar dulu
        if (sisi !== k.sisi && k.tampil) {
          k.tampil = false;
          k.sejak = waktu;
        } else if (!k.tampil && sisi && (tenang || waktu - k.sejak > 190)) {
          k.sisi = sisi;
          k.tampil = true;
          t.dataset.sisi = sisi;
        }
        t.classList.toggle('luar', luar || lebur);
        t.classList.toggle('tertutup', Math.hypot(x - bx, y - by) < br); // titiknya tidak menimpa fotonya
        t.classList.toggle('padat', !k.tampil);
        t.classList.toggle('tuju', id === r?.ke);
        t.style.transform = `translate(${x.toFixed(1)}px, ${(y + turun).toFixed(1)}px)`;
      });
    }
    /** Musiknya terasa di air: tiap awal bar ada riak dari benda di tengahnya, dan titik cahaya di bagian malam berayun pelan. */
    function ketukan(irama, b) {
      const bar = irama ? Math.floor(irama.ketuk / irama.bar) : -1;
      if (bar !== G.bar) {
        G.bar = bar;
        if (bar >= 0 && lantai.visible && !b.malam) {
          kaustik.sentuh(G.px, 2.4, .6);
        }
      }
      const ayun = irama && b.malam ? Math.sin(irama.ketuk / irama.bar * Math.PI) : 0;
      G.ayun += (ayun - G.ayun) * .08;
    }
    function sisikan(dt, b) {
      // tiap sisik: naik, terpilih, kilat
      if (b.hitungMaju && s.buka.x < 3 && G.hitung < N) {
        G.hitung = Math.min(N, G.hitung + dt * 19);
        H.tulisKecil(String(Math.max(0, Math.floor(G.hitung))), 'show');
      }
      const jalan = b.hitungMaju && G.hitung < N;
      const d = H.sisik.ket.array;
      const p = b.sisik ? G.pilih : -1;
      const e = tenang ? 1 : 1 - Math.exp(-dt * 12);
      const malam = SHOW.findIndex(x => x.tgl === HARI_PENGUMUMAN);
      let ubah = false;
      for (let i = 0; i < N; i++) {
        const k = i * 4;
        const x = d[k];
        const y = d[k + 1];
        const z = d[k + 2];
        let naik = 0;
        let nyala = 0;
        if (jalan) {
          nyala = i < G.hitung ? .5 : 0;
          if (i < G.hitung && i >= G.hitung - dt * 19 - .01) {
            d[k + 2] = 1;
          }
        } else if (b.kamu) {
          const ada = KAMU.has(SHOW[i].no);
          nyala = ada ? .54 : 0;
          naik = ada ? .10 : 0;
          if (i === p) {
            nyala = Math.max(nyala, .5);
            naik += .08;
          }
        } else if (b.malam) {
          nyala = i === malam ? .54 : i === p ? .5 : 0;
          naik = i === malam ? .14 : i === p ? .1 : 0;
        } else if (p >= 0) {
          nyala = i === p ? 1 : p < N && SHOW[i].setlist === SHOW[p].setlist ? .5 : 0;
          naik = i === p ? .24 : 0;
        }
        d[k] += (naik - d[k]) * e;
        d[k + 1] += (nyala - d[k + 1]) * e;
        d[k + 2] = tenang ? 0 : d[k + 2] * Math.exp(-dt * 4.2);
        if (d[k + 2] < .004) {
          d[k + 2] = 0;
        }
        if (Math.abs(x - d[k]) + Math.abs(y - d[k + 1]) + Math.abs(z - d[k + 2]) > 1e-5) {
          ubah = true;
        }
      }
      if (ubah) {
        H.sisik.ket.needsUpdate = true;
      }
      const r = jalan ? 1 : b.kamu ? KAMU.size ? .86 : 0 : b.malam ? 0 : p >= 0 ? .9 : 0;
      G.redup += (r - G.redup) * e;
      redup.value = G.redup;
    }
    let lamaBayang = '';
    const intiBayang = () => [G.px, s.buka.x, s.mekar.x, s.rendah, badan.rotation.y, ...(tenang ? [] : [Math.round(G.jam * 20) % 1e6 * (s.buka.x > 60 ? 1 : 0)]), mutiara.jalan ? G.jam : G.butir, ...Object.values(figur).map(f => f.x + f.g * 3)].map(x => (+x).toFixed(3)).join();
    function gambar(q, dt = 0) {
      terapkan();
      kamera(q);
      if (duyung.akar.visible || Math.abs(q - iSamudra) < 1) {
        aturDuyung(q, false, dt);
      }
      kaustik.gambar(G.jam, dt);
      const k = samudra.ada < 1 ? intiBayang() : lamaBayang; // di bawah peta tidak ada yang kelihatan
      if (k !== lamaBayang) {
        lamaBayang = k;
        R.shadowMap.needsUpdate = true;
      }
      const [x, y, w, h] = kotakJudul;
      const d = Math.min(1, Math.abs(q) * 3);
      judul.visible = d < 1;
      judul.position.set(x + w / 2, y + h / 2, 0);
      judul.scale.set(w, -h, 1);
      judul.material.uniforms.uAda.value = 1 - d;
      R.clear();
      R.render(S, K);
      if (judul.visible) {
        R.render(LAPIS, KL);
      }
    }
    function bingkai(t) {
      minta = 0;
      // tinggi nol: halamannya baru saja ditutup, tinggal menunggu dibereskan
      if (mati || !siap || document.hidden || G.beku || !Q.clientHeight) {
        return;
      }
      const asli = (t - tadi) / 1000;
      const dt = Math.min(.05, asli || .016);
      tadi = t;
      const p = posisi();
      qh = tenang ? p : qh + (p - qh) * (1 - Math.exp(-dt * 7.5));
      if (Math.abs(p - qh) < 1e-4) {
        qh = p;
      }
      const j = Math.round(p);
      if (j !== kini) {
        ganti(j);
      }
      gambarLCD(j);
      if (!tenang && laju.catat(asli)) {
        ukur();
      }
      const e = 1 - Math.exp(-dt * 5);
      G.tx += (G.mx - G.tx) * e;
      G.ty += (G.my - G.ty) * e;
      if (!tenang) {
        G.jam += dt;
      }
      const b = B[j];
      G.laju *= Math.exp(-dt * (G.seret ? 30 : 2.2));
      if (!G.seret) {
        G.putar += G.laju * dt;
      }
      if (!b.sisik) {
        if (Math.abs(G.putar) > Math.PI) {
          G.putar = Math.atan2(Math.sin(G.putar), Math.cos(G.putar));
        }
        G.putar *= Math.exp(-dt * 5);
      }
      if (!tenang && s.masuk > .7) {
        judul.material.uniforms.uMaju.value = Math.min(1.02, judul.material.uniforms.uMaju.value + dt * .95);
      }
      for (let i = 0; i < (G.kali || 1); i++) {
        langkah(dt);
      }
      gambar(qh, dt);
      pasangTanda();
      pasangGantiFoto();
      pasangKota();
      if (!tenang || --bergerak > 0) {
        minta = requestAnimationFrame(bingkai);
      }
    }
    const gambarkan = () => {
      if (mati) {
        return;
      }
      bergerak = 4;
      minta ||= requestAnimationFrame(bingkai);
    };
    const pergi = k => {
      const j = Math.max(0, Math.min(AKHIR, k));
      Q.scrollTo({ top: j * Q.clientHeight, behavior: tenang || Math.abs(j - kini) > 1 ? 'auto' : 'smooth' });
      gambarkan();
    };
    function tandaiShow(i) {
      if (i < 0 || i >= N) {
        return;
      }
      const n = SHOW[i].no;
      if (KAMU.has(n)) {
        KAMU.delete(n);
      } else {
        KAMU.add(n);
      }
      simpanKamu();
      tulisHitung();
      if (KAMU.has(n) && !tenang) {
        H.sisik.ket.array[i * 4 + 2] = 1;
        H.sisik.ket.needsUpdate = true;
        sembur.sembur(v3.copy(tengah[i]).applyMatrix4(H.tutup.matrixWorld).clone(), 6, .7);
      }
      kecil(B[kini]);
      gambarkan();
    }
    dengar(Q, 'scroll', gambarkan, { passive: true });
    let rodaTerakhir = 0;
    dengar(Q, 'wheel', e => {
      // Roda tetikus biasa: satu putaran satu bagian. Tanpa ini halamannya kembali lagi kalau diputar sedikit.
      // Trackpad tidak kena, gerakannya sudah halus sendiri.
      const berundak = e.deltaMode === 1 || Math.abs(e.wheelDeltaY) >= 120 && Math.abs(e.wheelDeltaY) < Math.abs(e.deltaY) * 2;
      if (!berundak || e.ctrlKey || !e.deltaY) {
        return;
      }
      e.preventDefault();
      if (e.timeStamp - rodaTerakhir > 420) {
        rodaTerakhir = e.timeStamp;
        pergi(kini + Math.sign(e.deltaY));
      }
    }, { passive: false });
    ruas.forEach((x, i) => {
      x.onclick = () => pergi(i);
    });
    let laguTadi = 0;
    pasangLagu(() => {
      if (laguTadi !== laguKini) {
        laguTadi = laguKini;
        G.cd = tenang ? 1 : 0;
      }
      gambarkan();
    }, tekanTuts);
    tuts12.forEach((x, i) => {
      x.onclick = () => {
        tekanTuts(i);
        pilihBulan(i);
      };
    });
    pasangDaftar(() => {
      kecil(B[kini]);
      gambarkan();
    });
    dengar(Q, 'click', e => {
      const t = e.target.closest('.tombol[data-b]');
      if (!t) {
        return;
      }
      const i = +t.dataset.b;
      if (i < AKHIR) {
        mulaiMusik(t);
        pergi(i + 1);
      } else {
        simpanan.simpan(t);
      }
    });
    {
      // menyentuh: sisik, tuts, gelembung, Eli, dan airnya; menggeser: memutar HP atau berganti bulan
      let x0 = 0;
      let y0 = 0;
      let tahan = null;
      let geser = 0;
      let riak = 0;
      let calon = null;
      let tunggu = 0;
      let diGelembung = false; // jarinya mulai dari gelembung di bagian pertama
      const tunjuk = e => {
        G.mx = e.clientX / Lw * 2 - 1;
        G.my = 1 - e.clientY / Lh * 2;
        if (e.pointerType !== 'mouse') {
          batalkan(G.w);
          G.w = nanti(() => {
            G.mx = G.my = 0;
          }, 1500);
        }
      };
      const pilih = (e, tekan) => {
        G.jari = e.pointerType !== 'mouse';
        const b = B[kini];
        const bebas = !e.target.closest?.('button, a, label');
        const x = e.clientX;
        const y = e.clientY;
        let k = false;
        if (!b || !bebas) {
          G.pilih = -1;
          Q.style.cursor = '';
          return;
        }
        if (b.sisik) {
          const p = cariSisik(x, y);
          if (p !== G.pilih) {
            G.pilih = p;
            if (p >= 0 && !tekan) {
              suara.petik(p % 10, .07);
            }
            if (!b.kamu) {
              if (p < 0) {
                kecil(b);
              } else {
                H.tulisKecil(nomorKecil(p === N ? LAGI : SHOW[p]), pendek(p === N ? LAGI.tgl : SHOW[p].tgl));
              }
            }
          }
          k = p >= 0;
          if (tekan && k) {
            suara.petik(p % 10);
          }
          if (tekan && b.kamu) {
            tandaiShow(p);
          }
        }
        if (b.duyung) {
          const p = cariEkor(x, y);
          if (p !== G.ekor && (tekan || !G.jari)) {
            G.ekor = p;
            petikEkor(p, tekan ? 0 : .07);
          }
          k = p >= 0;
          if (tekan) {
            petikEkor(p, .17);
          }
          if (!k && b === B[0] && kenaGelembung(x, y)) {
            k = true;
            if (tekan) {
              geserFoto(1, titikGelembung(x, y));
            }
          } else if (tekan && !k) {
            const w = arahkan(x, y).ray.intersectPlane(bidangDuyung, new Vector3());
            k = kenaGelembung(x, y);
            if (!tenang) {
              if (k) {
                duyung.K.goyang = 1;
                suara.letus();
              } else {
                suara.kecipak();
                duyung.K.tendang = Math.min(1, duyung.K.tendang + .6);
              }
              sembur.sembur(w, k ? 12 : 7, k ? 1.6 : .9);
            }
          }
        }
        if (b.samudra) {
          k = kenaGelembung(x, y);
          if (tekan) {
            G.kota = '';
            if (k) {
              duyung.K.goyang = 1;
              suara.letus();
              if (!tenang) {
                sembur.sembur(duyung.akar.getWorldPosition(new Vector3()), 10, .4);
              }
            } else {
              const p = arahkan(x, y).ray.intersectPlane(bidangPeta, new Vector3());
              if (p) {
                samudra.sentuh(p.x, p.z);
                suara.kecipak();
              }
            }
          }
        }
        if (!k && b.bulan) {
          const t = cariTuts(x, y);
          k = t >= 0;
          if (tekan && k) {
            tekanTuts(t);
            pilihBulan(t);
          }
        }
        if (!k && b.lagu) {
          const t = cariTuts(x, y);
          const layar = t < 0 && kenaLayar(x, y);
          k = layar || t >= 0 && t < LAGU.length;
          if (tekan && k) {
            (layar ? pemutar.querySelector('.putar') : pilihan[t]).click();
          }
        }
        if (b.mutiara) {
          const n = mutiara.kena(arahkan(x, y).ray);
          k = n >= 0;
          if (tekan || !G.jari) {
            G.butir = n;
          }
          if (tekan && k && !tenang) {
            suara.mutiara(n);
            mutiara.senggol(v3.set(mutiara.P[n * 3], mutiara.P[n * 3 + 1] - .6, mutiara.P[n * 3 + 2]), .62);
            sembur.sembur(mutiara.titik(n), 6, .7);
          }
        }
        if (!k && b.sebut) {
          const g = cariSebut(x, y);
          k = g >= 0;
          if (g !== G.sebut && (tekan || e.pointerType === 'mouse')) {
            G.sebut = g;
          }
          if (tekan && k) {
            const o = SEBUT[g];
            const p = o.getWorldPosition(new Vector3());
            o.userData.pecah = .001;
            suara.letus();
            if (!tenang) {
              sembur.sembur(p, 12, o.userData.r + .5);
            }
            batalkan(G.ws);
            G.sebut = g;
            G.ws = nanti(() => {
              G.sebut = -1;
              gambarkan();
            }, 1500);
          }
        }
        if (b.koper && !G.angkat) {
          const q = titikKoper(x, y);
          const t = q && koper.kena(q.x, q.y);
          k = !!t;
          pilihStiker(t?.n);
          if (tekan && !k && q && Math.abs(q.x) < KOPER_L / 2 && Math.abs(q.y) < KOPER_T / 2) {
            koper.ayun.v += x > Lw * .6 ? -2.4 : 2.4;
            Q.style.cursor = '';
            gambarkan();
            return;
          }
          if (t && !t.tetap && !G.jari) {
            Q.style.cursor = 'grab';
            gambarkan();
            return;
          }
        }
        if (!k && b.f) {
          const n = cariFoto(x, y);
          k = !!n;
          if (tekan && n && !tenang) {
            figur[n].gv += x > Lw * .5 ? -2.4 : 2.4;
          }
        }
        if (tekan && b.kota && !tenang) {
          KOTA.forEach((g, i) => {
            g.userData.q.v += (.9 + .3 * i) * (x > Lw * .5 ? -1 : 1);
          });
        }
        if (tekan && !k && !b.duyung && !b.samudra) {
          const p = kePasir(x, y);
          if (p && Math.hypot(p.x - G.px, p.z) < 26) {
            kaustik.sentuh(p.x, p.z, 1);
            suara.kecipak();
            if (!tenang) {
              sembur.sembur(p.setY(.2), 7, .9);
            }
          }
        }
        Q.style.cursor = k ? 'pointer' : '';
        gambarkan();
      };
      dengar(Q, 'pointerdown', e => {
        x0 = e.clientX;
        y0 = e.clientY;
        tahan = e.pointerId;
        geser = 0;
        diGelembung = !kini && kenaGelembung(x0, y0);
        tunjuk(e);
        batalkan(tunggu);
        calon = null;
        if (B[kini]?.koper && e.isPrimary && !e.button && !e.target.closest?.('button, a, label')) {
          const q = titikKoper(x0, y0);
          const t = q && koper.kena(q.x, q.y);
          if (t && !t.tetap) {
            calon = { t, dx: t.x - q.x, dy: t.y - q.y, id: e.pointerId };
            if (e.pointerType !== 'mouse') {
              tunggu = nanti(() => {
                if (calon) {
                  angkat(calon);
                }
              }, 170);
            }
          }
        }
      });
      dengar(Q, 'pointermove', e => {
        tunjuk(e);
        const b = B[kini];
        if (calon?.id === e.pointerId) {
          const dx = Math.abs(e.clientX - x0);
          const dy = Math.abs(e.clientY - y0);
          if (!G.angkat) {
            if (e.pointerType === 'mouse' ? dx + dy > 3 : dx > 6 && dx > dy) {
              batalkan(tunggu);
              angkat(calon);
            } else if (dy > 8) {
              batalkan(tunggu);
              calon = null;
            }
          }
          if (G.angkat) {
            if (!Q.hasPointerCapture(e.pointerId)) {
              Q.setPointerCapture(e.pointerId);
            }
            const q = titikKoper(e.clientX, e.clientY);
            const t = calon.t;
            if (q) {
              t.x = q.x + calon.dx;
              t.y = q.y + calon.dy;
              koper.batas(t);
            }
            gambarkan();
            return;
          }
        }
        if (tahan === e.pointerId && (b?.sisik || b?.bulan || b?.duyung || b?.samudra)) {
          const dx = e.clientX - x0;
          if (!G.seret && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - y0)) {
            G.seret = 1;
            Q.setPointerCapture(tahan);
          }
          if (G.seret) {
            if (b.sisik) {
              G.putar += (e.clientX - (geser || x0)) * .0046;
              G.laju = (e.movementX || 0) * .12;
            } else if (diGelembung) {
              duyung.K.goyang = Math.max(duyung.K.goyang, .5);
            } else if (b.duyung) {
              // mengusap ekornya: sisik di bawah jari berganti, dan ekornya ikut berguling
              duyung.K.putar -= (e.clientX - (geser || x0)) * .0042;
              G.jari = e.pointerType !== 'mouse';
              const p = cariEkor(e.clientX, e.clientY);
              if (p !== G.ekor) {
                G.ekor = p;
                petikEkor(p, .12);
              }
            }
            geser = e.clientX;
            G.pilih = -1;
            gambarkan();
            return;
          }
        }
        if (e.pointerType === 'mouse' && !e.buttons) {
          pilih(e);
          if (!tenang && G.jam - riak > .34) {
            const p = kePasir(e.clientX, e.clientY);
            if (p && Math.hypot(p.x - G.px, p.z) < 26) {
              riak = G.jam;
              kaustik.sentuh(p.x, p.z, .30);
            }
          }
        }
      });
      for (const n of ['pointerup', 'pointercancel']) {
        dengar(Q, n, e => {
          batalkan(tunggu);
          calon = null;
          const lepas = !!G.angkat;
          if (lepas) {
            jatuhkan();
          }
          if (n === 'pointerup' && !(lepas && Math.hypot(e.clientX - x0, e.clientY - y0) >= 10)) {
            if (!G.seret && Math.hypot(e.clientX - x0, e.clientY - y0) < 10) {
              pilih(e, true);
            } else if (G.seret && diGelembung && Math.abs(e.clientX - x0) > 36) {
              const a = e.clientX < x0 ? 1 : -1;
              geserFoto(a, [.97 * a, 0]);
            } else if (G.seret && B[kini]?.bulan && Math.abs(e.clientX - x0) > 40) {
              const a = e.clientX < x0 ? 1 : -1;
              pilihBulan((G.bulan + a + 12) % 12, a);
            } else if (G.seret && B[kini]?.samudra && Math.abs(e.clientX - x0) > 40) {
              geserRute(e.clientX < x0 ? 1 : -1);
            }
          }
          G.seret = 0;
          tahan = null;
          geser = 0;
        });
      }
      dengar(Q, 'pointerleave', e => {
        if (e.pointerType === 'mouse') {
          G.mx = G.my = 0;
          G.pilih = G.butir = G.ekor = -1;
          if (B[kini]?.koper) {
            pilihStiker('');
          }
          if (B[kini]) {
            kecil(B[kini]);
          }
          gambarkan();
        }
      });
    }
    gantiFoto.onclick = () => geserFoto(1);
    kendali.querySelector('.putar').onclick = () => {
      samudra.lari.putar();
      G.kota = '';
      isiRute(samudra.lari.ke);
      isiPutarRute();
      gambarkan();
    };
    kendali.querySelectorAll('[data-geser]').forEach(x => {
      x.onclick = () => geserRute(+x.dataset.geser);
    });
    tombolKota.forEach((x, i) => {
      const { id } = RUTE.kota[i];
      const tunjuk = kota => {
        if (G.kota !== kota) {
          G.kota = kota;
          gambarkan();
        }
      };
      x.onclick = () => {
        suara.petik(nadaKota(id), .15);
        tunjuk(id);
      };
      dengar(x, 'focus', () => x.matches(':focus-visible') && tunjuk(id));
      dengar(x, 'blur', () => G.kota === id && tunjuk(''));
      dengar(x, 'pointerenter', e => e.pointerType === 'mouse' && tunjuk(id));
      dengar(x, 'pointerleave', e => e.pointerType === 'mouse' && tunjuk(''));
    });
    for (const n of ['pointerenter', 'pointerleave', 'pointercancel']) {
      dengar(gantiFoto, n, () => {
        duyung.K.ditunjuk = n === 'pointerenter';
        gambarkan();
      });
    }
    dengar(window, 'keydown', e => {
      if (daftar.open || video.open || hasil.open || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) {
        return;
      }
      if (e.key === 'Escape') {
        G.pilih = -1;
        G.sebut = -1;
        G.butir = -1;
        G.ekor = -1;
        G.kota = '';
        pilihStiker('');
        gambarkan();
        return;
      }
      const b = B[kini];
      const m = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      const tombol = e.target.closest?.('button, a');
      if (e.key === ' ' && tombol) {
        return;
      }
      if (m && tombol === gantiFoto) {
        e.preventDefault();
        geserFoto(m, [.97 * m, 0]);
        return;
      }
      if (b?.bulan && m) {
        e.preventDefault();
        const i = (G.bulan + m + 12) % 12;
        tekanTuts(i);
        pilihBulan(i, m);
        if (tombol?.dataset.bulan) {
          tuts12[i].focus();
        }
        return;
      }
      if (b?.samudra && m) {
        e.preventDefault();
        geserRute(m);
        return;
      }
      if (b?.lagu && m) {
        e.preventDefault();
        const i = geserLagu(m);
        G.cd = tenang ? 1 : 0;
        laguTadi = i;
        gambarkan();
        if (tombol?.dataset.lagu) {
          pilihan[i].focus();
        }
        return;
      }
      if (b?.lagu && LAGU[e.key - 1]) {
        e.preventDefault();
        pilihan[e.key - 1].click();
        return;
      }
      if (b?.mutiara && m) {
        e.preventDefault();
        G.jari = false;
        G.butir = G.butir < 0 ? m > 0 ? 0 : LIVE.length - 1 : (G.butir + m + LIVE.length) % LIVE.length;
        suara.mutiara(G.butir);
        gambarkan();
        return;
      }
      if (b?.ekor && m) {
        e.preventDefault();
        G.jari = false;
        const n = LAGI ? NE + 1 : NE;
        G.ekor = G.ekor < 0 ? m > 0 ? 0 : n - 1 : (G.ekor + m + n) % n;
        petikEkor(G.ekor, .15);
        duyung.hadapkan(G.ekor, POSE[hp ? 'hp' : 'pc']);
        gambarkan();
        return;
      }
      if (b?.sisik && m) {
        e.preventDefault();
        G.jari = false;
        G.pilih = G.pilih < 0 ? m > 0 ? 0 : TOTAL - 1 : (G.pilih + m + TOTAL) % TOTAL;
        suara.petik(G.pilih % 10, .15);
        if (!b.kamu) {
          H.tulisKecil(nomorKecil(G.pilih === N ? LAGI : SHOW[G.pilih]), pendek(G.pilih === N ? LAGI.tgl : SHOW[G.pilih].tgl));
        }
        gambarkan();
        return;
      }
      if (b?.koper && e.shiftKey && G.stiker) {
        const g = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
        const t = stiker(G.stiker);
        if (g && t) {
          e.preventDefault();
          if (!t.tetap) {
            t.x += g[0] * .4;
            t.y += g[1] * .4;
            koper.batas(t);
            koper.keDepan(t);
          }
          gambarkan();
          return;
        }
      }
      if (b?.koper && m) {
        e.preventDefault();
        const i = URUT.indexOf(G.stiker);
        pilihStiker(URUT[i < 0 ? m > 0 ? 0 : URUT.length - 1 : (i + m + URUT.length) % URUT.length]);
        gambarkan();
        return;
      }
      if (b?.kamu && e.key === 'Enter' && !tombol && G.pilih >= 0) {
        e.preventDefault();
        tandaiShow(G.pilih);
        return;
      }
      const d = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ' ': 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key];
      if (d) {
        e.preventDefault();
        pergi(kini + d);
      } else if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        pergi(e.key === 'Home' ? 0 : AKHIR);
      }
    });
    let lama = 0;
    dengar(window, 'resize', () => {
      const k = Math.max(0, kini);
      ukur();
      if (lama !== Q.clientHeight) {
        Q.scrollTop = k * Q.clientHeight;
      }
      lama = Q.clientHeight;
      qh = posisi();
      gambarkan();
    });
    dengar(document, 'visibilitychange', gambarkan);
    dengar(C, 'webglcontextlost', () => {
      if (!mati) {
        saatHilang?.();
      }
    });

    // ---------- gambar story: babak pertama digambar ulang tegak, lalu diberi angka. Gambar yang sama dipasang di layar HP
    function buatKartu() {
      const w = 1080;
      const h = 1920;
      const E = duyung.K;
      const dulu = {
        G: { tx: G.tx, ty: G.ty, jam: G.jam, c: G.c },
        E: { ...E },
        masuk: s.masuk,
        L: [Lw, Lh, hp, letak]
      };
      Object.assign(G, { tx: 0, ty: 0, jam: 7.4 });
      Object.assign(E, { jam: 3, fase: 4, tendang: 0, putar: 0, goyang: 0, redup: 0 });
      duyung.lengkap();
      s.masuk = 1;
      Lw = w;
      Lh = h;
      hp = true;
      letak = B.map(() => ({ x0: 48, x1: w - 32, y0: 30, y1: LCD.KARTU_Y - 272 }));
      R.setPixelRatio(1);
      R.setSize(w, h, false);
      rasio(w, h, 1);
      const J = kotakJudul;
      terapkan();
      kamera(0);
      airDuyung = null;
      aturDuyung(0, true);
      airDuyung = null;
      kaustik.gambar(G.jam);
      R.clear();
      R.render(S, K);
      KL.right = w;
      KL.bottom = h;
      KL.updateProjectionMatrix();
      {
        const u = judulKartu.userData;
        const lw = 560;
        const lh = lw * u.h / u.w;
        judul.visible = false;
        judulKartu.visible = true;
        judulKartu.position.set(w / 2, LCD.KARTU_Y - 32 - lh / 2, 0);
        judulKartu.scale.set(lw, -lh, 1);
        R.render(LAPIS, KL);
        judulKartu.visible = false;
      }
      LCD.kartu(ck, { gambar: C, ...isiKartu() });
      Object.assign(G, dulu.G);
      Object.assign(E, dulu.E, { hitung: NE });
      s.masuk = dulu.masuk;
      [Lw, Lh, hp, letak] = dulu.L;
      kotakJudul = J;
      ukur();
      G.kartu++;
      lamaBayang = '';
      if (kini >= 0 && siap) {
        gambarLCD(kini);
        gambar(qh);
      }
    }
    const simpanan = buatSimpan({
      kotak: hasil,
      gambar: () => siapkanHuruf().then(() => {
        buatKartu();
        return kk;
      })
    });

    // ---------- layar pembuka: gambar diamnya digeser sampai gelembung dan judulnya pas di tempat yang akan digambar di sini
    function geserPembuka([x, y, r]) {
      const D = GELEMBUNG_DIAM[hp ? 'hp' : 'pc'];
      const w = r / D.r;
      const [jx, jy, jw] = kotakJudul;
      for (const [nama, kiri, atas, lebar] of [['.duyung', x - D.x * w, y - D.y * w, w], ['.judul', jx, jy, jw]]) {
        const e = pembuka.querySelector(nama);
        e.style.transform = `translate(${kiri - e.offsetLeft}px, ${atas - e.offsetTop}px) scale(${lebar / e.offsetWidth})`;
      }
    }
    /** Tulisannya muncul begitu hurufnya ada, sebelum benda 3D-nya dibuat: itu pekerjaan berat, jadi layarnya digambar dulu. */
    async function sambutTulisan() {
      ukur();
      const c = bidik(0);
      const px = Lh / c.T;
      geserPembuka([(c.sx + 1) / 2 * Lw - c.t[0] * px, (1 - c.sy) / 2 * Lh + (c.t[1] - DUYUNG_Y) * px, POSE.pc.g[2] * SKALA * px]);
      pembuka.classList.add('berisi');
      akar.dataset.tulisan = 1;
      await new Promise(beres => {
        requestAnimationFrame(() => requestAnimationFrame(beres));
        nanti(beres, 120); // halaman di latar belakang tidak digambar
      });
    }

    // ---------- mulai
    async function siapkan() {
      const [logo] = await Promise.all([muatGambar(LOGO), siapkanHuruf()]);
      if (mati) {
        return;
      }
      if (pembuka) {
        await sambutTulisan();
        if (mati) {
          return;
        }
      }
      H = buatHP({ show: SHOW, warna: x => x.warna, gambarLogo: logo, redup, lagi: !!LAGI });
      badan.add(H.akar);
      H.B.layar.map = tL;
      H.B.layar.needsUpdate = true;
      koper = buatKoper(H.B, tenang);
      mutiara = buatMutiara(H.B, tenang, LIVE);
      duyung = buatDuyung({ show: SEMUA, lagi: !!LAGI, tahun: data.hariIni.slice(0, 4), cat: H.B.cat, tenang });
      samudra = buatSamudra(RUTE, tenang);
      kendali.classList.toggle('diam', tenang); // tanpa gerak: tinggal maju dan mundur
      isiPutarRute();
      S.add(koper.akar, mutiara.akar, duyung.akar);
      for (const q of H.sisik.letak) {
        tengah.push(new Vector3(0, .12, .74).multiply(new Vector3(q.lebar, q.lebar, q.panjang)).applyQuaternion(q.q).add(new Vector3(...q.t)));
      }
      for (const q of H.B.permata) {
        const m = q.batu.material;
        m.uniforms.uMalam = AIR.uMalam;
        m.fragmentShader = m.fragmentShader.replace('uniform float uRedup;', 'uniform float uRedup, uMalam;').replace('gl_FragColor = vec4(o, 1.);', 'gl_FragColor = vec4(o*mix(1., .13, uMalam), 1.);');
      }
      for (const [kata, besar, pc, h, atas = 16] of [['SURABAYA★★★', 1, [-4.35, 14.4, 1.2], [-3.45, 14.0, 1.4]], ['JOGJA★★★', 1, [4.25, 13.2, 1.2], [3.5, 12.4, 1.4]], ['BELITUNG♥', .8, [-5.75, 11.4, .2], [-4.35, 9.2, .9], 32], ['MANADO♥', .8, [5.55, 10.2, .2], [4.35, 8.2, .9], 36]]) {
        const g = buatTaliKota(kata, H.B, { besar, atas });
        Object.assign(g.userData, { pc, hp: h });
        g.traverse(o => {
          o.castShadow = false;
        });
        g.visible = false;
        KOTA.push(g);
        dudukan.add(g);
      }
      const T = [[-5.5, 9.4, .2, -3.0, 11.9, -.6], [5.3, 8.5, .3, 3.05, 10.9, -.4], [-5.2, 6.1, .6, -3.75, 8.8, .4], [4.75, 5.55, .9, 3.80, 8.2, .8], [-3.75, 11.7, -.8, -3.95, 6.4, 1.1], [4.0, 11.4, -.8, 3.90, 6.0, 1.3], [-3.95, 7.9, 1.0], [6.35, 10.9, -.2], [-6.45, 7.4, .2]];
      D.budhe.teratas.slice(0, T.length).forEach(([kata, n], i) => {
        const r = Math.max(.60, 1.42 * Math.sqrt(n / D.budhe.teratas[0][1]));
        const g = buatSebutan(kata, n, r, i);
        Object.assign(g.userData, {
          pc: T[i].slice(0, 3),
          hp: T[i].length > 3 && T[i].slice(3),
          bh: i < 2 ? .88 : Math.max(1, .82 / r)
        });
        g.visible = false;
        SEBUT.push(g);
        dudukan.add(g);
      });
      untaian = buatUntaian(D.budhe.e);
      dudukan.add(untaian);
      untaian.visible = false;
      ukur();
    }
    /** Stiker kopernya 14 gambar. Kopernya baru terlihat di bagian ke-7, jadi pembukaannya tidak menunggu ini. */
    const tempelStiker = () => koper.tempelkan(STIKER, R).then(async () => {
      if (siap && !mati && R.compileAsync) {
        menyusun = R.compileAsync(koper.akar, K, S).catch(() => {});
        await menyusun;
      }
      gambarkan();
    });
    /** Gambar petanya, juga sesudah layar pertama. Dinaikkan satu-satu ke kartu grafisnya, supaya tidak tersendat. */
    const muatPeta = async () => {
      const g = Object.fromEntries(await Promise.all(Object.entries(PETA).map(async ([n, x]) => [n, await muatGambar(x)])));
      for (const [n, x] of Object.entries(g)) {
        if (mati) {
          return;
        }
        samudra.pasang(n, x, R);
        await new Promise(beres => nanti(beres, siap ? 50 : 0));
      }
      if (mati) {
        return;
      }
      S.add(samudra.akar);
      if (siap && R.compileAsync) {
        menyusun = R.compileAsync(samudra.akar, K, S).catch(() => {});
        await menyusun;
      }
      samudra.nyalakan(kini === iSamudra);
      gambarkan();
    };
    const sekaliLagi = f => f().catch(() => nanti(() => f().catch(() => {}), 4000)); // kalau jaringannya putus sebentar
    const muatBulan = () => Promise.all(Object.entries(FOTO_BULAN).map(async ([n, g]) => {
      foto12[n] = await muatGambar(g);
    })).then(gambarkan, gambarkan); // foto bulan yang gagal dimuat tidak menghentikan halamannya
    // Yang diunduh sekarang hanya yang dipakai layar pertama. Selebihnya sesudah 3D-nya tampil, supaya tidak berebut jaringan
    const dekatBulan = mulaiDari >= iBulan - 1;
    if (dekatBulan) {
      muatBulan();
    }
    unduhDuyung(isiGelembung(B[0])).catch(() => {}); // diunduh selagi benda 3D-nya dibuat
    siapkan().then(async () => {
      if (mati) {
        return;
      }
      lama = Q.clientHeight;
      qh = posisi();
      const j = Math.round(qh);
      const b = B[j];
      isiBulan(6);
      const fotoPertama = muatDuyung(isiGelembung(B[0])).catch(() => {
        pilihFoto(0); // foto pilihannya gagal dimuat
        return muatDuyung(isiGelembung(B[0]));
      });
      await Promise.all([fotoPertama, b.ekor && muatDuyung(b.duyung), b.f && muatFoto(b.f), j >= iSamudra - 1 && muatPeta(), j >= iKoper - 1 && tempelStiker()]);
      if (mati) {
        return;
      }
      if (R.compileAsync) {
        menyusun = R.compileAsync(S, K).catch(() => {});
        await menyusun;
      }
      if (mati) {
        return;
      }
      siap = true;
      ganti(j);
      gambarLCD(j);
      // dari layar pembuka duyungnya sudah lengkap: tinggal hidup, dengan satu kilau dari pinggang ke siripnya. Kalau tirainya masih menutup, pembukaannya utuh
      const sambung = !!pembuka && !j && performance.now() > mulaiPada;
      const lengkap = tenang || j || sambung;
      s.masuk = lengkap ? 1 : 0;
      judul.material.uniforms.uMaju.value = lengkap ? 1.02 : 0;
      if (lengkap) {
        duyung.lengkap();
      }
      if (j) {
        s.buka.x = b.buka;
        s.rendah = b.rendah ? 1 : 0;
        if (b.hitungMaju) {
          G.hitung = N;
        }
      }
      if (sambung) {
        Object.assign(duyung.K, { jam: 3, fase: 3.75 }); // gerakan yang sama dengan gambar diamnya
        G.jam = Math.PI * 2;
        G.sapu = tenang ? 9 : -.5;
        gambar(0);
        geserPembuka(gelembungDiLayar());
        nanti(() => pembuka.remove(), 700); // sesudah 3D-nya menutupi gambar diamnya
      } else {
        pembuka?.remove();
      }
      akar.dataset.siap = 1;
      gambarkan();
      if (!dekatBulan) {
        await muatBulan();
      }
      if (j < iSamudra - 1 && !mati) {
        await sekaliLagi(muatPeta);
      }
      if (j < iKoper - 1 && !mati) {
        sekaliLagi(tempelStiker);
      }
    }).catch(gagal);
    bereskan3D = () => {
      cancelAnimationFrame(minta);
      siap = false;
      for (const x of [S, LAPIS]) {
        x.traverse(o => {
          o.geometry?.dispose();
          for (const m of [o.material].flat()) {
            if (m) {
              for (const v of Object.values(m)) {
                if (v?.isTexture) {
                  v.dispose();
                }
              }
              for (const u of Object.values(m.uniforms || {})) {
                if (u?.value?.isTexture) {
                  u.value.dispose();
                }
              }
              m.dispose();
            }
          }
        });
      }
      S.environment?.dispose();
      duyung?.bereskan();
      kaustik.rt.dispose();
      if (AIR.uKaus.value === kaustik.rt.texture) {
        AIR.uKaus.value = null;
      }
      R.dispose();
      R.forceContextLoss();
    };
  }
}
