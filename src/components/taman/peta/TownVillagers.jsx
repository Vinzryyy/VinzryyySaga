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

import React, { useEffect, useState } from 'react';
import Warga from './Warga';
import { S, STORY_AUTO_DISMISS_MS, TREE, browse, storyKid, watch } from './wargaRoute';

const VILLAGER_DEFS = [
  {
    appearAt: 4000,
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
      [5.25, -6.85],
    ],
  },
  {
    appearAt: 5000,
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
      S([9.03, 1.59], { wait: [5.5, 7], face: [8.92, 1.2], act: 'knock' }),
      [10.15, 1.25],
      [10.05, -0.25],
      S([10.16, -0.58], { wait: [5.5, 7], face: [10.35, -0.93], act: 'knock' }),
      [10.05, -0.25],
      [10.65, 0.05],
      [11.55, -1.35],
      S([11.32, -2.08], { wait: [5.5, 7], face: [11.06, -2.38], act: 'knock' }),
      [10.75, -1.85],
      [9.95, -2.15],
      S([9.06, -2.52], { wait: [5.5, 7], face: [9.14, -2.92], act: 'knock' }),
      [9.55, -0.45],
      [10.25, 0.05],
      [9.85, 1.85],
      [9.35, 1.85],
    ],
  },
  {
    appearAt: 5000,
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
    home: 'H5',
    lantern: 'R',
    sleep: [20.5, 5],
    day: { siang: [browse('a1'), browse('c1')], malam: [watch(7)], larut: 'home' },
    route: [
      S([-6.24, 2.81], { wait: [6, 9], face: [-5.5, 2.5], act: 'draw' }),
      [-10.65, 4.15],
      S([-10.68, 3.32], { wait: [3.5, 5], face: [-10.96, 2.91], act: 'bow' }),
      [-10.65, 4.15],
      [-8.55, 3.85],
      S([-6.24, 2.81], { wait: [6, 9], face: [-5.5, 2.5], act: 'draw' }),
      [-10.35, 6.05],
      S([-11.0, 5.61], { wait: [3.5, 5], face: [-10.84, 5.25], act: 'bow' }),
      [-9.95, 6.05],
      [-6.45, 2.95],
    ],
  },
  {
    appearAt: 6000,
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
      [1.15, 5.75],
      S([2.2, 5.3], { wait: [5, 8], face: [2, 4.5], act: 'look-up' }),
      [1.15, 5.75],
    ],
  },
  {
    appearAt: 6500,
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
      S([-1.29, 7.19], { wait: [5, 8], face: [-1.4, 6.81], act: 'browse' }),
      [-0.25, 7.55],
      [2.35, 7.35],
      S([3.16, 7.63], { wait: [5, 8], face: [3.35, 7.28], act: 'browse' }),
      [1.15, 7.25],
      [-0.05, 8.05],
      [-1.65, 9.45],
      S([-2.59, 9.09], { wait: [5, 8], face: [-2.82, 8.76], act: 'browse' }),
      [-1.85, 9.45],
      [-0.05, 8.25],
      [-0.45, 7.55],
    ],
  },
  {
    appearAt: 6500,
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
    home: 'H5',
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
      S([5.9, 9.4], { wait: [4, 6], act: 'play' }),
      S([8.78, 10.48], { wait: [6, 9], face: [8.78, 11.03], act: 'floor' }),
      [8.35, 10.85],
      [8.15, 11.75],
      S([6.0, 12.4], { wait: [4, 6], act: 'play' }),
      [6.35, 11.75],
    ],
  },
];

const TownVillagers = ({ count = 0, loaded = false, isMobile = false }) => {
  const [activeIdx, setActiveIdx] = useState(null);
  useEffect(() => {
    if (activeIdx === null) return undefined;
    const t = setTimeout(() => setActiveIdx(null), STORY_AUTO_DISMISS_MS);
    return () => clearTimeout(t);
  }, [activeIdx]);

  if (!loaded || count < 4000) return null;
  const visible = VILLAGER_DEFS.filter((v) => count >= v.appearAt);
  // HP: maksimal 6 sosok (sudah ada warga + penonton).
  const capped = isMobile ? visible.slice(0, 6) : visible;
  return (
    <>
      {capped.map((v, i) => (
        <Warga
          key={`desa-${i}`}
          def={v}
          uid={100 + i}
          seed={9100 + i * 97}
          count={count}
          isActive={activeIdx === i}
          onSelect={() => setActiveIdx((prev) => (prev === i ? null : i))}
        />
      ))}
    </>
  );
};

export default TownVillagers;
