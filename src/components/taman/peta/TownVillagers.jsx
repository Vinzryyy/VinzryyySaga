/**
 * TownVillagers — warga desa yang pulang selama kota dipulihkan (4000 →
 * 7000 siraman), sebelum warga bercerita (ReturningResidents) datang.
 *
 * Dulu delapan pion kerucut (jubah silinder + kepala bola) yang berjalan
 * bolak-balik di jalur segi empat, menembus rumah dan kios. Sekarang
 * sosok kit yang sama dengan warga lain (Warga.jsx), masing-masing dengan
 * pekerjaan sehari-hari di tempatnya sendiri:
 *
 *   4000  biksu, "manusia pertama": menyapu jalan batu dari Gerbang ke
 *         Pohon, lalu membungkuk hormat ke Pohon.
 *   4500  tukang kebun bercaping: memercik air ke petak bunga timur laut
 *         dengan gayung dan ember (percikan airnya terlihat). Gema dari
 *         siraman yang menumbuhkan kota.
 *   5000  warga timur: mengetuk pintu rumah-rumah timur satu per satu
 *         sambil membawa keranjang buah, lalu membungkuk sebelum pergi.
 *   5000  pembawa air: menimba di sumur, mengantar ember ke rumah barat.
 *   6000  lansia: duduk lama di bangku dekat Gerbang (kaki menjuntai,
 *         berayun), sesekali berjalan pelan ke lonceng kota.
 *   6500  pembeli: mampir ke tiga kios pasar, melihat-lihat dagangan.
 *   6500  anak: duduk di rumput dekat bunga, berputar main di antaranya.
 *   7000  anak: berputar dan melompat-lompat di dekat rumah selatan.
 *
 * Jadwal WIB (dayClock.js, Warga.jsx): pagi menyapu, menyiram dan
 * menimba; siang ke pasar (tukang kebun pulang makan); sore menonton di
 * Panggung, anak-anak duduk di lingkaran dongeng; malam pulang ke rumah
 * yang jendelanya menyala, sebagian membawa lentera. Biksu tidak pulang:
 * malam berjaga di Pohon dengan lentera, larut malam duduk di depannya.
 *
 * Jalan di antara titik singgah dicari saat itu juga (wargaNav.js). Semua
 * bisa disapa di mode jalan kaki, dengan cerita satu baris.
 */

import React, { useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useFrame } from '@react-three/fiber';
import Warga from './Warga';
import { PetaWalkContext } from './walk/context';
import { diam, ucapkan } from './walk/suaraWarga';
import { WARGA_KOTA, WARGA_TITIPAN, ditunggu, obrolan } from './walk/titipan';
import { catatUid, letak } from '../cerita/hadir';
import { sapaCerita } from '../cerita/tempat';
import { ID_TAMU } from '../cerita/mejaPanjang';
import { PEMBUAT_BERTOPI } from '../cerita/pembuatSpec';
import { getSinema, subscribeSinema } from '../cerita/sinema';
import { getAdegan, getTas, kataSesudah, subscribeTas } from '../cerita/tasPos';
import { townHour } from './dayClock';
import { HOMES, S, personKey, planOf, STORY_AUTO_DISMISS_MS, TREE, browse, storyKid, watch } from './wargaRoute';
import { BANGKU_KAMPUNG, KAMPUNG, PENJUAL, POHON_TAMAN, SUMUR, TIKAR } from './town/tataLetak';
import { akhirPekan } from './acara';

// Penimba berdiri di sisi jalan, menghadap sumur.
const di = (b) => [b.pos[0], b.pos[2]];
const DI_SUMUR = [SUMUR.pos[0] - 0.2, SUMUR.pos[2] - 0.78];
/** Mengetuk pintu rumah `h`. */
const ketuk = (h) => S(HOMES[h].at, { wait: [5.5, 7], face: HOMES[h].in, act: 'knock' });

/** Penjual lapak ke-i: berdiri menghadap jalan, sesekali merapikan dagangan. */
const penjual = (i, id, home, kata, spec) => ({
  appearAt: 6500,
  id,
  kata,
  story: kata,
  spec,
  speed: 0.24,
  home,
  day: {
    // Malam biasa pulang; malam pasar tetap berjualan.
    get malam() {
      return akhirPekan() ? undefined : 'home';
    },
    larut: 'home',
  },
  route: [
    S(PENJUAL[i].titik[0], { wait: [16, 26], face: PENJUAL[i].jalan }),
    S(PENJUAL[i].titik[1], { wait: [7, 11], face: PENJUAL[i].meja, act: 'browse' }),
  ],
});
/** Duduk di bangku melingkar pohon kampung, di sudut `a` (radian). */
const tetangga = (id, a, b, home, kata, spec) => {
  const di = (r, s = a) => [KAMPUNG.x + Math.cos(s) * r, KAMPUNG.z + Math.sin(s) * r];
  // Badan sedikit serong ke tetangganya, supaya bisa saling menoleh.
  const serong = Math.sign(b - a) * 0.5;
  const depan = di(0.86);
  const muka = [depan[0] + Math.cos(a + serong) * 2, depan[1] + Math.sin(a + serong) * 2];
  return {
    appearAt: 6000,
    id,
    kata,
    story: kata,
    spec,
    speed: 0.28,
    home,
    sleep: [21, 6],
    day: { siang: 'home', larut: 'home' },
    route: [S(depan, { wait: [70, 110], face: muka, act: 'sit', seat: di(BANGKU_KAMPUNG.r), seatH: BANGKU_KAMPUNG.h, teman: { di: di(0.86, b), urut: a < b ? 0 : 1 } }), S(di(1.35), { wait: [4, 7], face: di(0), act: 'look-up' })],
  };
};
/**
 * Bersandar di batang pohon taman ke-i, menghadap `arah` (derajat, 0 = +z).
 * `r` = jarak panggul ke poros batang (batangnya setebal ± 0,08).
 */
const diBatang = (i, arah, r, opt) => {
  const [x, , z] = POHON_TAMAN[i].pos;
  const a = (arah * Math.PI) / 180;
  const di = (d) => [x + Math.sin(a) * d, z + Math.cos(a) * d];
  return S(di(0.52), { face: di(3), seat: di(r), ...opt });
};
/** Duduk di tikar taman timur; malam lentera ikut ke tepi Telaga. */
const piknik = (id, sisi, kata, spec) => {
  const c = Math.cos(TIKAR.rot);
  const s = Math.sin(TIKAR.rot);
  const di = (x, z) => [TIKAR.pos[0] + x * c + z * s, TIKAR.pos[2] - x * s + z * c];
  return {
    appearAt: 6500,
    id,
    kata,
    story: kata,
    spec,
    speed: 0.32,
    lantern: 'R',
    day: {
      get malam() {
        return akhirPekan() ? [browse(sisi < 0 ? 'a1' : 'b1'), browse(sisi < 0 ? 'c1' : 'a2')] : [S([sisi < 0 ? -5.35 : -4.85, sisi < 0 ? 1.4 : 1.05], { wait: [40, 60], face: [-7, -1] })];
      },
      larut: 'away',
    },
    route: [S(di(sisi, 0.12), { wait: [80, 120], face: di(0, 0.4), act: 'floor', alas: 0.028, teman: { di: di(-sisi, 0.12), urut: sisi < 0 ? 0 : 1 } }), S(di(sisi * 2.1, 0.75), { wait: [5, 8], face: [12.95, 3.4], act: 'look-up' })],
  };
};

export const VILLAGER_DEFS = [
  {
    appearAt: 4000,
    id: 'kota-sapu',
    kata: 'Saya orang pertama yang pulang. Dari Gerbang sampai Pohon, tiap hari disapu lagi.',
    story: 'Orang pertama yang pulang. Tiap hari nyapu jalan dari Gerbang ke Pohon.',
    spec: {
      body: 'medium',
      outfit: 'robe',
      top: '#8a5a2e',
      obi: '#4a3020',
      collar: '#efe4cc',
      skin: '#d8b48e',
      hair: '#2a1f1a',
      hairStyle: 'bald',
      feet: 'geta',
      socks: '#f2ede0',
      strap: '#4a3020',
      gear: ['broom', 'beads'],
      seed: 31,
    },
    speed: 0.24,
    lantern: 'L',
    day: {
      malam: [
        S([-0.5, 2.7], { wait: [30, 45], face: TREE }),
        S([0.52, -2.43], { wait: [20, 30], face: TREE, act: 'bow' }),
        S([-1.13, -1.92], { wait: [20, 30], face: TREE }),
      ],
      larut: [S([-0.5, 2.7], { wait: [60, 90], face: TREE, act: 'floor' })],
    },
    route: [
      S([-0.73, 6.11], { wait: [8, 12], face: [0.3, 5.9], act: 'sweep' }),
      S([-0.85, 4.2], { wait: [8, 12], face: [0.3, 4.3], act: 'sweep' }),
      S([-0.5, 2.7], { wait: [5, 7], face: TREE, act: 'bow' }),
      [-0.95, 5.25],
    ],
  },
  {
    appearAt: 4500,
    id: 'kota-siram',
    kata: 'Satu gayung dulu, baru satu gayung lagi. Kota ini juga tumbuhnya begitu.',
    story: 'Nyiram bunga satu gayung demi satu gayung. Katanya kota ini juga tumbuh begitu.',
    spec: {
      body: 'medium',
      outfit: 'tunic',
      top: '#6f8a5a',
      bottom: '#4a4036',
      collar: '#e8e0cc',
      obi: '#8a6a3a',
      apron: '#c9b48a',
      skin: '#c8a07a',
      hair: '#2a1f1a',
      hairStyle: 'cropped',
      shoes: '#4a3424',
      gear: ['caping', 'bucket', 'ladle'],
      seed: 32,
    },
    speed: 0.3,
    home: 'H3',
    // Menyiram pagi dan sore; siang pulang makan, malam tidur awal.
    day: { siang: 'home', malam: 'home', larut: 'home' },
    route: [
      S([4.77, -8.96], { wait: [8, 11], face: [4.56, -8.45], act: 'sprinkle' }),
      S([8.87, -6.76], { wait: [7, 10], face: [9.26, -7.15], act: 'sprinkle' }),
      S([8.64, -6.23], { wait: [6, 9], face: [9.19, -6.23], act: 'sprinkle' }),
      S([7.6, -3.32], { wait: [7, 10], face: [8.15, -3.32], act: 'sprinkle' }),
      [5.5, -7.15],
    ],
  },
  {
    appearAt: 5000,
    id: 'kota-buah',
    kata: 'Buah ini buat yang baru pulang. Pintunya saya ketok satu-satu.',
    story: 'Ngetok pintu tetangga satu-satu, bawa buah buat yang baru pulang.',
    spec: {
      body: 'stout',
      outfit: 'happi',
      top: '#3e5a7a',
      collar: '#f0e6d0',
      obi: '#c09040',
      bottom: '#3a3a40',
      skin: '#d8b090',
      hair: '#1e1a16',
      hairStyle: 'short',
      gear: ['basket', 'headband'],
      fruit: '#d8483a',
      seed: 33,
    },
    speed: 0.32,
    home: 'H1',
    lantern: 'R',
    sleep: [21, 5.8],
    day: { siang: [browse('a2'), browse('b1')], sore: [watch(3)], malam: [watch(3)], larut: 'home' },
    route: [
      // Keliling halaman kampung: tiap pintu diketuk.
      ketuk('H0'),
      ketuk('H1'),
      ketuk('H2'),
      ketuk('H3'),
      ketuk('H6'),
      ketuk('H7'),
    ],
  },
  {
    appearAt: 5000,
    id: 'kota-sumur',
    kata: 'Airnya buat rumah-rumah barat. Dapur di sana mulai ngepul lagi.',
    story: 'Nimba air sumur buat rumah-rumah barat. Dapur di sana mulai ngepul lagi.',
    spec: {
      body: 'medium',
      outfit: 'dress',
      top: '#7a8fa8',
      apron: '#efe6d6',
      skin: '#e0bc98',
      hair: '#3a2618',
      hairStyle: 'bun',
      socks: '#efe6d6',
      shoes: '#5a3a28',
      gear: ['bucket'],
      seed: 34,
    },
    speed: 0.28,
    home: 'H4',
    lantern: 'R',
    sleep: [20.5, 5],
    day: { siang: [browse('a1'), browse('c1')], malam: [watch(7)], larut: 'home' },
    route: [
      S(DI_SUMUR, { wait: [6, 9], face: di(SUMUR), act: 'draw' }),
      S(HOMES.H4.at, { wait: [3.5, 5], face: HOMES.H4.in, act: 'bow' }),
      S(DI_SUMUR, { wait: [6, 9], face: di(SUMUR), act: 'draw' }),
      S(HOMES.H5.at, { wait: [3.5, 5], face: HOMES.H5.in, act: 'bow' }),
    ],
  },
  {
    appearAt: 6000,
    id: 'kota-bangku',
    kata: 'Saya hafal muka semua yang pernah lewat sini. Kamu juga.',
    story: 'Duduk di bangku dekat Gerbang. Hafal muka semua yang pernah lewat sini.',
    spec: {
      body: 'elder',
      outfit: 'robe',
      top: '#6a7a6a',
      accent: '#8a9a88',
      pattern: 'stripes',
      collar: '#e8e0d0',
      obi: '#a87a4a',
      skin: '#d8b89a',
      hair: '#e2ded6',
      hairStyle: 'bun',
      feet: 'geta',
      socks: '#f5f1e8',
      gear: ['scarf'],
      scarf: '#b8553f',
      seed: 35,
    },
    speed: 0.17,
    home: 'H6',
    sleep: [19.6, 6.2],
    day: { larut: 'home' },
    walkHands: 'behind',
    route: [
      // Bangku dekat Gerbang (menghadap utara): dari depan bangku, naik ke dudukan.
      S([1.65, 8.04], { wait: [24, 36], face: [1.65, 6], act: 'sit', seat: [1.65, 8.46], seatH: 0.32 }),
      [0.95, 5.85],
      S([0.75, 3.6], { wait: [5, 8], face: TREE, act: 'look-up' }),
      [0.95, 5.85],
    ],
  },
  {
    appearAt: 6500,
    id: 'kota-belanja',
    kata: 'Belum banyak yang dijual, tapi tiap kios saya mampiri.',
    story: 'Belanja di pasar yang baru buka. Belum banyak yang dijual, tapi tiap kios dia mampiri.',
    spec: {
      body: 'tall',
      outfit: 'shirt',
      top: '#e6d6b8',
      bottom: '#4a5a6a',
      skin: '#c89a78',
      hair: '#2a1f1a',
      hairStyle: 'short',
      shoes: '#3a2a20',
      gear: ['basket', 'glasses'],
      fruit: '#7ea446',
      seed: 36,
    },
    speed: 0.3,
    home: 'H7',
    lantern: 'R',
    sleep: [21.4, 6],
    // Siang keliling semua kios, satu per satu.
    day: {
      siang: [browse('a1', [6, 9]), browse('c3', [5, 8]), browse('b2', [6, 9]), browse('a3'), browse('c1'), browse('b3')],
      sore: [watch(4)],
      malam: [watch(4)],
      larut: 'home',
    },
    route: [
      browse('a1', [5, 8]),
      browse('b1', [5, 8]),
      browse('c1', [5, 8]),
    ],
  },
  {
    appearAt: 6500,
    id: 'kota-kelopak',
    kata: 'Aku lagi ngitung kelopaknya. Jangan diajak ngobrol dulu, nanti ulang lagi.',
    story: 'Duduk lama dekat bunga. Lagi ngitung kelopaknya, katanya belum selesai.',
    spec: {
      body: 'short',
      outfit: 'dress',
      top: '#f2c84a',
      accent: '#ffffff',
      pattern: 'flowers',
      longSleeve: false,
      skin: '#e8c8a8',
      hair: '#3a2a1e',
      hairStyle: 'bob',
      hairPin: '#e86a8a',
      socks: '#ffffff',
      shoes: '#e05a4a',
      seed: 37,
    },
    speed: 0.42,
    home: 'H0',
    sleep: [19.2, 6.4],
    day: {
      sore: [storyKid(0), S([2.6, 0.45], { wait: [4, 6], act: 'play' })],
      malam: [storyKid(0)],
      larut: 'home',
    },
    route: [
      S([-4.58, -5.44], { wait: [9, 13], face: [-4.83, -5.07], act: 'floor' }),
      S([-5.8, -5.75], { wait: [4, 6], act: 'play' }),
      S([-6.94, -5.29], { wait: [8, 12], face: [-7.26, -4.97], act: 'floor' }),
      [-6.25, -6.25],
      S([-6.42, -6.58], { wait: [8, 11], face: [-6.74, -6.26], act: 'floor' }),
    ],
  },
  {
    appearAt: 7000,
    id: 'kota-putar',
    kata: 'Aku muter sampai pusing! Kotanya ikut muter juga.',
    story: 'Muter-muter sampai pusing. Kota yang rame lagi enak buat main.',
    spec: {
      body: 'short',
      outfit: 'shirt',
      shorts: true,
      top: '#5aa0d8',
      bottom: '#3a4a6a',
      longSleeve: false,
      skin: '#d8b090',
      hair: '#2a1f18',
      hairStyle: 'short',
      shoes: '#f0f0f0',
      gear: ['headband'],
      bandColor: '#e04a3a',
      seed: 38,
    },
    speed: 0.45,
    home: 'H7',
    sleep: [19.4, 6.2],
    day: {
      sore: [storyKid(3), S([4.05, 0.75], { wait: [4, 6], act: 'play' })],
      malam: [storyKid(3)],
      larut: 'home',
    },
    route: [
      S([5.9, 9.4], { wait: [6, 9], act: 'lompat' }),
      S([8.78, 10.48], { wait: [6, 9], face: [8.78, 11.03], act: 'floor', gaya: ['belai'] }),
      [8.35, 10.85],
      [7.85, 11.3],
      S([6.0, 12.4], { wait: [4, 6], act: 'play' }),
      [6.35, 11.75],
    ],
  },
  // Penjual tetap lima lapak: buka pagi, tutup petang (akhir pekan sampai pasar malam usai).
  penjual(0, 'jual-jeruk', 'H0', 'Jeruknya baru datang. Cicip dulu, belinya kapan-kapan.', { body: 'stout', outfit: 'shirt', top: '#c8743a', apron: '#efe6d6', bottom: '#4a4036', skin: '#d8b090', hair: '#2a1f1a', hairStyle: 'short', gear: ['headband'], seed: 41 }),
  penjual(1, 'jual-sate', 'H2', 'Apinya jangan ditinggal. Kalau ditinggal, dia yang masak sendiri.', { body: 'medium', outfit: 'happi', top: '#8e3230', collar: '#f0e6d0', obi: '#2f2a28', bottom: '#33302e', skin: '#c89a74', hair: '#1e1a16', hairStyle: 'spiky', gear: ['headband'], seed: 42 }),
  penjual(2, 'jual-selai', 'H7', 'Resepnya cuma dua: aprikot yang matang, dan sabar.', { body: 'elder', outfit: 'robe', top: '#8a6a8a', accent: '#b494b0', pattern: 'stripes', collar: '#f2e8dc', obi: '#5a4458', apron: '#f2ead8', skin: '#e0bc98', hair: '#cfc8c0', hairStyle: 'bun', seed: 43 }),
  penjual(3, 'jual-apel', 'H2', 'Yang agak miring bentuknya biasanya paling manis.', { body: 'medium', outfit: 'dress', top: '#6f8f5a', apron: '#f4ead6', skin: '#e8c8a8', hair: '#4a3020', hairStyle: 'braid', hairPin: '#d8483a', socks: '#ffffff', shoes: '#6a4028', seed: 44 }),
  penjual(4, 'jual-dango', 'H4', 'Tiga di satu tusuk. Kalau empat, tidak sempat ngobrol.', { body: 'short', outfit: 'happi', top: '#4a6a8a', collar: '#f0e6d0', obi: '#d8a0a8', bottom: '#3a3a40', skin: '#e0bc98', hair: '#3a2618', hairStyle: 'bob', gear: ['headband'], seed: 45 }),
  {
    appearAt: 5000,
    id: 'kampung-sapu',
    kata: 'Daunnya jatuh lagi, saya sapu lagi. Kami sudah saling paham.',
    story: 'Nyapu halaman kampung. Daunnya jatuh lagi, disapu lagi.',
    spec: { body: 'medium', outfit: 'robe', top: '#5a7a78', accent: '#7a9a96', pattern: 'stripes', collar: '#efe6d6', obi: '#3a4a48', skin: '#d8b48e', hair: '#5a4a40', hairStyle: 'bun', feet: 'geta', socks: '#f2ede0', gear: ['broom'], seed: 46 },
    speed: 0.22,
    home: 'H3',
    sleep: [20.6, 5.4],
    day: { siang: 'home', malam: 'home', larut: 'home' },
    route: [
      S([9.25, -7.55], { wait: [12, 18], face: [8.8, -7.3], act: 'sweep' }),
      S([8.75, -5.75], { wait: [12, 18], face: [8.5, -6.2], act: 'sweep' }),
      S([6.72, -6.85], { wait: [12, 18], face: [7.2, -6.95], act: 'sweep' }),
    ],
  },
  tetangga('kampung-obrol-a', 0.05, 1.15, 'H1', 'Terus ayamnya masuk ke rumah, duduk, kayak yang punya.', { body: 'stout', outfit: 'dress', top: '#b86a58', apron: '#f0e4d0', skin: '#d8b090', hair: '#2a1f1a', hairStyle: 'bun', socks: '#efe6d6', shoes: '#5a3a28', seed: 47 }),
  tetangga('kampung-obrol-b', 1.15, 0.05, 'H1', 'Cerita ayam itu sudah tiga kali. Tetap lucu.', { body: 'medium', outfit: 'shirt', top: '#d8c48a', bottom: '#5a5a6a', skin: '#e0bc98', hair: '#3a2a1e', hairStyle: 'short', shoes: '#4a3424', seed: 48 }),
  piknik('piknik-a', -0.42, 'Bekalnya cukup buat empat orang. Kami cuma berdua, jadi pas.', { body: 'medium', outfit: 'dress', top: '#e2a8b0', accent: '#ffffff', pattern: 'flowers', longSleeve: false, skin: '#e8c8a8', hair: '#4a3020', hairStyle: 'wavy', socks: '#ffffff', shoes: '#a05a4a', seed: 49 }),
  piknik('piknik-b', 0.42, 'Tadinya mau baca buku. Terus rumputnya enak.', { body: 'medium', outfit: 'shirt', top: '#7a9ab8', bottom: '#4a4a58', skin: '#d8b48e', hair: '#1e1a16', hairStyle: 'curly', shoes: '#3a3a44', seed: 50 }),
  {
    appearAt: 6500,
    id: 'taman-tidur',
    kata: 'Saya tidak tidur. Cuma matanya yang istirahat duluan.',
    story: 'Tidur siang di bawah pohon taman. Katanya cuma matanya yang istirahat.',
    spec: { body: 'big', outfit: 'shirt', top: '#8fae7c', bottom: '#5a5048', skin: '#c89a78', hair: '#2a1f1a', hairStyle: 'cropped', shoes: '#4a3424', seed: 51 },
    speed: 0.26,
    home: 'H3',
    sleep: [20.4, 7],
    day: { sore: [diBatang(2, 300, 0.2, { wait: [40, 60], act: 'floor', gaya: ['pohon'] })], malam: 'home', larut: 'home' },
    route: [diBatang(2, 300, 0.2, { wait: [80, 120], act: 'floor', gaya: ['pohon'], tidur: true })],
  },
  {
    appearAt: 6500,
    id: 'taman-sandar',
    kata: 'Janjiannya jam sembilan. Dia belum bilang sembilan yang mana.',
    story: 'Bersandar di pohon, nunggu teman yang janjiannya jam sembilan.',
    spec: { body: 'slim', outfit: 'shirt', top: '#d98a5a', jacket: '#4a6a72', bottom: '#38404e', skin: '#e0bc98', hair: '#2a1f18', hairStyle: 'spiky', shoes: '#f0f0f0', seed: 52 },
    speed: 0.34,
    sleep: [21.5, 7],
    day: { malam: [diBatang(4, 272, 0.2, { wait: [40, 60], act: 'lean' })], larut: 'away' },
    route: [diBatang(4, 272, 0.2, { wait: [45, 70], act: 'lean' }), S([8.9, 6.2], { wait: [5, 8], face: [5, 9] })],
  },
  {
    appearAt: 7000,
    id: 'taman-semut',
    kata: 'Semutnya lagi pindahan. Aku mandornya.',
    story: 'Tengkurap di rumput, ngawasin semut pindahan rumah.',
    spec: { body: 'short', outfit: 'shirt', shorts: true, longSleeve: false, top: '#e8b04a', bottom: '#4a6a5a', skin: '#d8b090', hair: '#3a2618', hairStyle: 'bob', socks: '#ffffff', shoes: '#c8503a', seed: 53 },
    speed: 0.42,
    home: 'H4',
    sleep: [19.2, 6.8],
    day: { malam: 'home', larut: 'home' },
    route: [S([10.1, 4.2], { wait: [45, 70], face: [10.02, 3.2], act: 'floor', gaya: ['tengkurap'] }), S([8.8, 3.4], { wait: [6, 9], act: 'lompat' })],
  },
  {
    appearAt: 6000,
    id: 'kampung-ayam',
    kata: 'Yang cokelat ini namanya Bos. Dia yang memutuskan, saya cuma bawa jagung.',
    story: 'Jongkok ngasih makan ayam kampung. Yang cokelat namanya Bos.',
    spec: { body: 'medium', outfit: 'shirt', top: '#9a6a8a', bottom: '#4a4a58', skin: '#d8b48e', hair: '#1e1a16', hairStyle: 'pony', shoes: '#6a4028', seed: 54 },
    speed: 0.3,
    home: 'H2',
    sleep: [20.2, 5.8],
    day: { siang: [browse('b1'), browse('a3')], malam: 'home', larut: 'home' },
    route: [S([8.1, -5.28], { wait: [30, 45], face: [8.3, -5.75], act: 'floor', gaya: ['belai', 'jongkok'] }), S([7.1, -5.75], { wait: [6, 9], face: [8, -6] })],
  },
  {
    // Hanya sesudah cerita Tas Pos tamat: malam hari berkeliling memeriksa lampu.
    appearAt: 6000,
    id: 'pembuat-lentera',
    syarat: () => getTas().tamat,
    kata: 'Lampu di ujung jalan itu suka malas. Saya temani sebentar, biasanya mau menyala.',
    story: 'Berkeliling malam memeriksa lampu jalan, satu per satu.',
    spec: PEMBUAT_BERTOPI,
    speed: 0.26,
    home: 'H5',
    lantern: 'R',
    day: { pagi: 'home', siang: 'home', sore: 'home' },
    route: [
      S([-0.5, 2.7], { wait: [10, 16], face: TREE, act: 'look-up' }),
      S([6.9, -6.3], { wait: [14, 22], face: di({ pos: [KAMPUNG.x, 0, KAMPUNG.z] }), act: 'look-up' }),
      S([-2.4, -7], { wait: [10, 16], face: [0, -8.4], act: 'look-up' }),
    ],
  },
];

catatUid(VILLAGER_DEFS, 100);

const HP_TETAP = 6;
const HP_TAMBAHAN = 4;
/**
 * HP: selain enam sosok tetap, yang terlibat titipan ikut digambar saat pemain
 * di dekatnya (yang sedang ditunggu didahulukan). Mengembalikan kunci "7,9,…".
 */
export function tambahanHp(x, z, jam, lama = '') {
  const kini = new Set(lama.split(',').filter(Boolean).map(Number));
  const dekat = [];
  VILLAGER_DEFS.forEach((v, i) => {
    if (i < HP_TETAP || !WARGA_TITIPAN.has(v.id)) return;
    const plan = planOf(v, personKey(v, jam));
    if (!plan.route) return;
    // Titik tempat Warga.jsx memunculkannya.
    const n = plan.route[((100 + i) * 3) % plan.route.length];
    const [px, pz] = Array.isArray(n) ? n : n.at;
    const p = letak(v.id) ?? { x: px, z: pz };
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < (kini.has(i) ? 14 : 11)) dekat.push([d - (ditunggu(v.id) ? 100 : 0) - (kini.has(i) ? 1.5 : 0), i]);
  });
  return dekat.sort((a, b) => a[0] - b[0]).slice(0, HP_TAMBAHAN).map((q) => q[1]).sort((a, b) => a - b).join(',');
}

const TownVillagers = ({ count = 0, isMobile = false }) => {
  const walking = useContext(PetaWalkContext);
  const [bicara, setBicara] = useState(null); // { i, kata, k }
  useEffect(() => {
    if (!bicara) return undefined;
    if (walking) ucapkan(VILLAGER_DEFS[bicara.i].id, bicara.kata[bicara.k]);
    const t = setTimeout(() => setBicara(null), walking ? 9000 : STORY_AUTO_DISMISS_MS);
    return () => {
      clearTimeout(t);
      diam();
    };
  }, [bicara, walking]);
  // Percakapan dimulai di luar pembaru state: obrolan() mencatat titipan.
  const mulai = (i) => {
    // Penerima surat Tas Pos: percakapannya di layar cerita (CeritaHud.jsx).
    if (walking && bicara?.i !== i && sapaCerita(VILLAGER_DEFS[i].id)) {
      setBicara(null);
      return;
    }
    if (bicara?.i === i) setBicara(bicara.k + 1 < bicara.kata.length ? { ...bicara, k: bicara.k + 1 } : null);
    else setBicara({ i, k: 0, kata: walking ? [...kataSesudah(VILLAGER_DEFS[i].id), ...obrolan(VILLAGER_DEFS[i].id, [VILLAGER_DEFS[i].kata ?? VILLAGER_DEFS[i].story])] : [VILLAGER_DEFS[i].story] });
  };

  const adegan = useSyncExternalStore(subscribeTas, getAdegan);

  // Selama makan bersama, tamunya digambar di mejanya (cerita/PenutupKota.jsx).
  const panggung = useSyncExternalStore(subscribeSinema, getSinema).aktif;

  const [tambahan, setTambahan] = useState('');
  const cek = useRef(0);
  useFrame(({ camera }, dt) => {
    if (!isMobile || !walking || (cek.current -= dt) > 0) return;
    cek.current = 1;
    const n = tambahanHp(camera.position.x, camera.position.z, townHour(), tambahan);
    // Yang sedang diajak bicara tidak menghilang di tengah kalimat.
    if (n !== tambahan && !(bicara && !n.split(',').includes(String(bicara.i)) && bicara.i >= HP_TETAP)) setTambahan(n);
  });

  if (count < 4000) return null;
  const visible = VILLAGER_DEFS.filter((v) => count >= v.appearAt);
  // HP: enam sosok tetap (sudah ada warga + penonton) dan beberapa yang dekat.
  const ekstra = walking ? tambahan.split(',') : [];
  const tampil = (v, i) => !isMobile || i < HP_TETAP || ekstra.includes(String(i));
  return (
    <>
      {visible.map((v, i) => !tampil(v, i) || (v.syarat && !v.syarat()) || (panggung && (isMobile || ID_TAMU.has(v.id))) ? null : (
        <Warga
          key={`desa-${i}`}
          def={v}
          uid={100 + i}
          seed={9100 + i * 97}
          count={count}
          isActive={bicara?.i === i || adegan?.dengan === v.id}
          tenang={adegan?.dengan === v.id}
          obrol={walking && bicara?.i === i ? { name: WARGA_KOTA[v.id], line: bicara.kata[bicara.k], more: bicara.k + 1 < bicara.kata.length } : null}
          onSelect={() => mulai(i)}
        />
      ))}
    </>
  );
};

export default TownVillagers;
