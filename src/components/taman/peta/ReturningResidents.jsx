/**
 * ReturningResidents — warga ArmeniacaTown mulai balik post-purified.
 *
 * Bayar janji narasi Arme: pas purified (7000) dia bilang "yang lain
 * butuh waktu balik". Mulai dari 7500, warga muncul satu per satu
 * (7500: 3, 8000: 6, 8500: 8, 9000: 10, 9500: 11, 10000: 14), masing-masing
 * memudar masuk selama 200 siraman sesudah ambangnya.
 *
 * Sosok dari kit/figureKit (SkinnedMesh 14 tulang): kepala dengan mata,
 * alis dan senyum, rambut, baju sesuai cerita (jubah, mantel, celemek,
 * gaun, happi), kaki yang melangkah, barang bawaan (caping, keranjang
 * aprikot, buku, tongkat, tas alat musik).
 *
 * Tiap warga berjalan di rutenya sendiri; jalan di antara titik singgah
 * dicari saat itu juga dengan A* di peta rintangan (wargaNav.js). Di
 * titik singgah mereka berhenti dan melakukan sesuatu yang sesuai
 * ceritanya: penjaga Menara Jam mendongak memeriksa jam, anak kecil
 * memandangi Pohon, penjaga buku membaca di depan Perpustakaan, musisi
 * menonton panggung.
 *
 * Jadwal WIB: siang sebagian ke pasar, sore berkumpul menonton di
 * Panggung (pendongeng membacakan cerita untuk anak-anak di rumput),
 * malam pulang pada jam tidurnya masing-masing (def.sleep) ke rumah yang
 * jendelanya menyala, banyak yang membawa lentera. Pengelana tidak punya
 * rumah: malam berkeliling dengan lentera, larut duduk di bangku Gerbang.
 * Penjaga Menara Jam berkeliling malam. Pengunjung datang pagi lewat
 * Gerbang dan pergi lagi malam hari.
 *
 * Mode jalan kaki: warga menoleh ke arahmu kalau kamu dekat, melambai
 * sekali saat kamu menghampiri, berhenti kalau kamu menghalangi jalannya,
 * dan saat disapa (klik / E) berbalik menghadapmu, melambai, lalu cerita
 * satu barisnya muncul. Mereka tetap lingkaran tabrakan yang bergerak
 * (userData.walkActor). Gerak dan kegiatannya ada di Warga.jsx, dipakai
 * bersama warga desa (TownVillagers).
 */

import React, { useEffect, useState } from 'react';
import Warga from './Warga';
import { S, STORY_AUTO_DISMISS_MS, browse, storyKid, storyTeller, watch } from './wargaRoute';

const POND = [-7, -1];
const TOWER = [0, -8];
const TREE = [0, 0];
const STAGE = [5, 5];
const LIBRARY = [7, -1];

const WARGA_DEFS = [
  // Tier 1 (7500)
  {
    appearAt: 7500,
    story: 'Sosok pertama yang muncul. Arme gak yakin dari mana.',
    spec: {
      body: 'tall',
      outfit: 'tunic',
      top: '#6e6a5e',
      bottom: '#463d36',
      obi: '#3a302a',
      gear: ['cloak', 'hood', 'bundle'],
      cloak: '#4e5468',
      bag: '#8a7a5e',
      skin: '#d8b89a',
      hair: '#2a1f1a',
      shoes: '#3a2a20',
    },
    speed: 0.3,
    route: [S([-10.7, 6.6], { wait: [4, 7] }), S([-8.7, 8.6], { wait: [4, 8], face: [-6, 8.8] }), S([-10.4, 8.9])],
    lantern: 'R',
    day: {
      sore: [watch(8, [20, 30])],
      malam: [
        S([0.6, 9.2], { wait: [6, 10], face: [0, 8.2] }),
        S([-1.3, 4.6], { wait: [5, 8], face: TREE }),
        S([-5.75, 1.35], { wait: [8, 12], face: POND }),
        S([-3.15, 5.5], { wait: [4, 7] }),
      ],
      // Larut: duduk di bangku Gerbang, lentera di sampingnya.
      larut: [S([-1.65, 8.04], { wait: [60, 90], face: [-1.65, 6], act: 'sit', seat: [-1.65, 8.46], seatH: 0.32 })],
    },
  },
  {
    appearAt: 7500,
    story: 'Dulu jaga Telaga. Balik pas dengar air netes lagi.',
    spec: {
      body: 'elder',
      outfit: 'tunic',
      top: '#7d8a6a',
      bottom: '#4f5a48',
      collar: '#e8e0cc',
      obi: '#5a4a32',
      gear: ['caping', 'cane'],
      skin: '#c8a888',
      hair: '#d8d4cc',
      hairStyle: 'cropped',
      shoes: '#4a3a2a',
    },
    speed: 0.2,
    route: [
      S([-8.5, 2.3], { wait: [6, 10], face: POND, act: 'rest' }),
      S([-6.35, 1.9], { wait: [5, 9], face: POND, act: 'rest' }),
      S([-5.2, 1.2], { wait: [4, 7], face: POND }),
      [-7.65, 2.25],
    ],
    home: 'H4',
    lantern: 'L',
    sleep: [20.2, 5.4],
    day: { larut: 'home' },
  },
  {
    appearAt: 7500,
    story: 'Anak kecil. Cuma mau nemenin Pohon yang sendiri.',
    spec: {
      body: 'short',
      outfit: 'dress',
      top: '#e7a86a',
      longSleeve: false,
      collar: null,
      skin: '#e8c8a8',
      hair: '#4a3a2a',
      hairStyle: 'twin',
      hairPin: '#e0566a',
      socks: '#ffffff',
      shoes: '#c0503a',
    },
    speed: 0.36,
    route: [
      S([0.52, -2.43], { wait: [5, 9], face: TREE, act: 'look-up' }),
      [-0.35, -1.85],
      S([-1.13, -1.92], { wait: [5, 9], face: TREE, act: 'look-up' }),
      [-0.35, -1.85],
      [0.45, -2.65],
      S([0.4, -3], { wait: [2, 4] }),
    ],
    home: 'H4',
    sleep: [19, 6.5],
    day: {
      sore: [storyKid(1), S([2.35, 1.25], { wait: [5, 7], act: 'lompat' })],
      malam: [storyKid(1)],
      larut: 'home',
    },
  },

  // Tier 2 (8000)
  {
    appearAt: 8000,
    story: 'Tukang roti pasar dulu. Bawa resep baru dari kota seberang.',
    spec: {
      body: 'stout',
      outfit: 'tunic',
      top: '#d9c6a4',
      bottom: '#6a5040',
      apron: '#f4efe4',
      obi: '#8a5a3c',
      gear: ['basket', 'headband'],
      bandColor: '#f4efe4',
      fruit: '#d9a35e',
      skin: '#d8b89a',
      hair: '#3a2a1e',
      hairStyle: 'cropped',
    },
    speed: 0.3,
    route: [S([-9.95, 4.15]), [-8.2, 5.2], S([-7.6, 5.6], { wait: [4, 7] }), S([-9.7, 2.82], { wait: [3, 6] })],
    home: 'H0',
    lantern: 'R',
    // Tukang roti bangun paling pagi: keluar dengan lentera sebelum subuh.
    sleep: [20.8, 4.6],
    day: { siang: [browse('b2', [8, 12]), browse('c2')], sore: [watch(0)], malam: [watch(0)], larut: 'home' },
  },
  {
    appearAt: 8000,
    story: 'Pelukis Helismiley. Lagi cari kanvas kosong di Aula.',
    spec: {
      body: 'tall',
      outfit: 'shirt',
      top: '#ebe4d2',
      bottom: '#3e4a5e',
      gear: ['beret', 'scarf'],
      hatColor: '#7a3d52',
      scarf: '#d8a03a',
      skin: '#e0c0a0',
      hair: '#5a4030',
      hairStyle: 'bob',
      shoes: '#2e2620',
    },
    speed: 0.34,
    route: [S([10.8, 2.4], { wait: [3, 6] }), S([9.1, 2.7], { wait: [5, 9], face: [6.5, 1] }), S([8.6, 4.2], { wait: [3, 5] }), [9.05, 3.55]],
    home: 'H0',
    lantern: 'L',
    sleep: [21.8, 6.4],
    day: { sore: [watch(2)], malam: [watch(2)], larut: 'home' },
  },
  {
    appearAt: 8000,
    story: 'Pendongeng. Ngumpulin anak-anak yang baru dateng.',
    spec: {
      body: 'elder',
      outfit: 'robe',
      top: '#8a5a6a',
      obi: '#d9b46a',
      collar: '#efe6d2',
      gear: ['book', 'glasses'],
      book: '#3f5a7a',
      skin: '#d8b89a',
      hair: '#e8e4dc',
      hairStyle: 'bun',
      feet: 'geta',
      socks: '#f5f1e8',
    },
    speed: 0.2,
    route: [S([-4.8, -8.8]), S([-3.55, -9.34], { wait: [7, 11], act: 'read' }), S([-6.4, -8.4], { wait: [4, 7] })],
    home: 'H1',
    lantern: 'R',
    sleep: [20.5, 5.5],
    // Sore dan awal malam: membacakan cerita di lingkaran dongeng.
    day: {
      sore: [storyTeller, S([4.05, 1.68], { wait: [6, 10], face: [3.55, 1.6] })],
      malam: [storyTeller],
      larut: 'home',
    },
  },

  // Tier 3 (8500)
  {
    appearAt: 8500,
    story: 'Petani aprikot. Telaga udah penuh, pohonnya bisa hidup lagi.',
    spec: {
      body: 'medium',
      outfit: 'tunic',
      top: '#a8784a',
      bottom: '#5a4a3a',
      obi: '#5a3a2a',
      collar: '#e6d6b4',
      gear: ['caping', 'basket'],
      fruit: '#f0902c',
      skin: '#c8a888',
      hair: '#2a1f1a',
      hairStyle: 'cropped',
    },
    speed: 0.32,
    // Halaman kampung dan pohonnya.
    route: [S([6.9, -6.3]), S([8.9, -6.1], { wait: [4, 7], face: [8, -7], act: 'look-up' }), S([9.1, -7.8], { wait: [4, 7] }), S([9.35, -6.85], { wait: [3, 5], face: [8, -7] })],
    home: 'H2',
    lantern: 'R',
    sleep: [20, 5.2],
    day: { siang: [browse('b3', [6, 9]), browse('a3', [6, 10])], malam: [watch(5)], larut: 'home' },
  },
  {
    appearAt: 8500,
    story: 'Mantan penjaga Menara Jam. Ngecek detaknya masih akurat.',
    spec: {
      body: 'elder',
      outfit: 'tunic',
      top: '#4f5d75',
      bottom: '#3a3a40',
      collar: '#d9cdb4',
      obi: '#2e3446',
      gear: ['glasses', 'scarf'],
      scarf: '#a8463a',
      skin: '#e0c0a0',
      hair: '#cfcac2',
      hairStyle: 'bald',
      shoes: '#2a2420',
    },
    speed: 0.22,
    route: [
      S([-2.4, -7], { wait: [6, 10], face: TOWER, act: 'look-up' }),
      [-0.15, -5.45],
      [0.25, -5.45],
      S([2.4, -7], { wait: [6, 10], face: TOWER, act: 'look-up' }),
      [2.75, -9.05],
      S([2.2, -9.7], { wait: [5, 8], face: TOWER, act: 'look-up' }),
      [0.15, -9.95],
      [-1.75, -9.85],
      S([-2.2, -9.7], { wait: [4, 7], face: TOWER, act: 'rest' }),
    ],
    home: 'H2',
    lantern: 'L',
    sleep: [23.4, 6],
    // Malam: berkeliling memeriksa jam dan Pohon dengan lentera.
    day: {
      malam: [
        S([-2.4, -7], { wait: [8, 12], face: TOWER, act: 'look-up' }),
        S([2.4, -7], { wait: [8, 12], face: TOWER, act: 'look-up' }),
        S([0.36, -3.05], { wait: [6, 9], face: TREE }),
      ],
      larut: 'home',
    },
  },

  // Tier 4 (9000)
  {
    appearAt: 9000,
    story: 'Anak baru. Pertama kali ke kota ini, ikut keluarganya.',
    spec: {
      body: 'short',
      outfit: 'shirt',
      shorts: true,
      top: '#5f8fb5',
      bottom: '#8a7a56',
      longSleeve: false,
      gear: ['backpack'],
      bag: '#d0663e',
      socks: '#ffffff',
      shoes: '#3a5a8a',
      skin: '#d8b89a',
      hair: '#3a2a1e',
      hairStyle: 'short',
    },
    speed: 0.38,
    route: [
      S([-3.29, 7.91], { wait: [2, 4] }),
      [-4.55, 7.05],
      S([-4.9, 7], { wait: [8, 11], face: [-7, 6], act: 'floor', gaya: ['ikat'] }),
      [-5.05, 7.75],
      [-5.05, 8.05],
      [-4.75, 8.35],
      [-4.45, 8.35],
      [-4.15, 8.65],
      [-3.85, 9.25],
      S([-3.3, 9.8], { wait: [3, 5], face: [0, 8.4] }),
      [-3.95, 9.15],
      [-3.95, 8.45],
      [-3.45, 8.05],
    ],
    home: 'H6',
    sleep: [19.3, 6.6],
    day: {
      sore: [storyKid(2), S([4.0, 2.05], { wait: [4, 6], act: 'play' })],
      malam: [storyKid(2)],
      larut: 'home',
    },
  },
  {
    appearAt: 9000,
    story: 'Musisi orkes Armeniaca. Cari panggung yang udah disapu.',
    spec: {
      body: 'medium',
      outfit: 'happi',
      top: '#2f4f7a',
      bottom: '#2e2a2a',
      collar: '#f2ece0',
      obi: '#c8423a',
      gear: ['case', 'headband'],
      skin: '#e0c0a0',
      hair: '#2a1f1a',
      hairStyle: 'pony',
      hairPin: '#c8423a',
    },
    speed: 0.34,
    route: [S([8.1, 4.9], { wait: [8, 13], face: STAGE, act: 'watch' }), S([7.3, 8.9], { wait: [3, 5] }), S([8.8, 7], { wait: [14, 22], face: STAGE, act: 'floor', gaya: ['lututSatu', 'sila'] })],
    lantern: 'L',
    sleep: [22.6, 7],
    day: { larut: 'away' },
  },

  // Tier 5 (9500)
  {
    appearAt: 9500,
    story: 'Penjaga buku. Mau liat halaman terakhir Perpustakaan.',
    spec: {
      body: 'tall',
      outfit: 'robe',
      top: '#6a5a8a',
      pattern: 'dots',
      accent: '#8e80ad',
      obi: '#e8d8b0',
      collar: '#f4ecd8',
      gear: ['book', 'glasses'],
      book: '#7a3b3b',
      skin: '#e8c8a8',
      hair: '#3a2a1e',
      hairStyle: 'bun',
      hairPin: '#d9a03a',
      feet: 'geta',
      socks: '#f5f1e8',
    },
    speed: 0.3,
    route: [
      S([4.15, 0.95], { wait: [6, 10], face: LIBRARY, act: 'read' }),
      [6.9, 2.35],
      [8.35, 2.05],
      S([8.51, 1.81], { wait: [6, 10], act: 'read' }),
      [7.55, 2.55],
      [6.05, 2.25],
      [5.85, 2.05],
      S([6.13, 0.95], { wait: [4, 7], face: LIBRARY, act: 'look-up' }),
    ],
    home: 'H3',
    lantern: 'R',
    sleep: [22, 6],
    day: { larut: 'home' },
  },

  // Tier 6 (10000)
  {
    appearAt: 10000,
    story: 'Tinggal sini sekarang. Sama kayak Arme.',
    spec: {
      body: 'medium',
      outfit: 'tunic',
      top: '#c58a62',
      bottom: '#4a4a3e',
      obi: '#6a4a32',
      collar: '#efe4cc',
      skin: '#d8b89a',
      hair: '#4a3a2a',
      hairStyle: 'short',
    },
    speed: 0.34,
    route: [
      S([-2.6, 1.17], { wait: [3, 6] }),
      S([-2.73, -0.9], { wait: [4, 8], face: TREE }),
      [-1.75, -1.35],
      [-1.35, -1.75],
      [-1.35, -2.15],
      [-1.45, -2.35],
      S([-1.78, -2.95], { wait: [3, 6] }),
      [-1.35, -1.95],
      [-1.75, -0.15],
      [-2.55, 0.75],
    ],
    home: 'H6',
    lantern: 'L',
    sleep: [21.2, 5.8],
    day: { siang: [browse('c2'), browse('a1', [6, 9])], sore: [watch(6)], malam: [watch(6)], larut: 'home' },
  },
  {
    appearAt: 10000,
    story: 'Pengunjung tetap. Tiap pagi mampir, malam balik.',
    spec: {
      body: 'medium',
      outfit: 'robe',
      top: '#3f5f8a',
      pattern: 'flowers',
      accent: '#e4ecf2',
      obi: '#e0a040',
      collar: '#f2ece0',
      skin: '#e8c8a8',
      hair: '#2a1f1a',
      hairStyle: 'bun',
      hairPin: '#e05a6a',
      feet: 'geta',
      socks: '#f5f1e8',
    },
    speed: 0.3,
    route: [S([1.1, 2.9], { wait: [3, 6] }), S([0.6, 7.5], { wait: [3, 6], face: [0, 8.6] })],
    // "Tiap pagi mampir, malam balik": datang dan pergi lewat Gerbang.
    lantern: 'L',
    sleep: [19.8, 7.2],
    day: { siang: [browse('a2', [6, 9]), browse('b1'), browse('c3')], larut: 'away' },
  },
  {
    appearAt: 10000,
    story: 'Yang sengaja dateng buat liat lagi. Katanya kotanya beda dari yang dia inget.',
    spec: {
      body: 'tall',
      outfit: 'tunic',
      top: '#8a6a4a',
      bottom: '#4a4038',
      obi: '#3a2a20',
      gear: ['brim', 'bundle'],
      hatColor: '#5a4636',
      bag: '#7a8a6a',
      skin: '#c8a888',
      hair: '#5a4030',
      hairStyle: 'short',
    },
    speed: 0.34,
    route: [S([1.9, 2.6], { wait: [4, 7] }), S([3.21, 2.65], { wait: [12, 20], face: STAGE, act: 'watch' })],
    lantern: 'R',
    sleep: [22, 9],
    day: { larut: 'away' },
  },
];

const ReturningResidents = ({ count = 0, isMobile = false }) => {
  const [activeIdx, setActiveIdx] = useState(null);
  useEffect(() => {
    if (activeIdx === null) return undefined;
    const t = setTimeout(() => setActiveIdx(null), STORY_AUTO_DISMISS_MS);
    return () => clearTimeout(t);
  }, [activeIdx]);

  if (count < 7500) return null;
  const visible = WARGA_DEFS.filter((w) => count >= w.appearAt);
  // HP: maksimal 8 sosok.
  const capped = isMobile ? visible.slice(0, 8) : visible;
  return (
    <>
      {capped.map((w, i) => (
        <Warga
          key={`warga-${i}`}
          def={w}
          uid={i}
          seed={4100 + i * 97}
          count={count}
          isActive={activeIdx === i}
          onSelect={(id) => setActiveIdx((prev) => (prev === id ? null : id))}
        />
      ))}
    </>
  );
};

export default ReturningResidents;
