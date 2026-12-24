// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ACARA_2026, ACARA_SAMPAI, KOTA_2026, LEWAT, RUMAH } from '../../data/perjalanan2026';
import { BATAS, GUNUNG, PULAU } from '../../data/petaIndonesia';
import { SHOW_CADANGAN } from '../../data/wrapped2026';
import { daftarSinggah, garisRuas, isiSinggah, jarakKm, rangkai, rentang, susunPerjalanan } from '../perjalanan';
import { logTerkini } from '../wrapped2026';

const log = JSON.parse(readFileSync('public/data/eli-show-log.json', 'utf8'));
const pada = (iso) => susunPerjalanan(logTerkini(log, SHOW_CADANGAN, Date.parse(`${iso}+07:00`)));

const pasangan = (P) => Array.from({ length: P.length / 2 }, (_, i) => [P[i * 2], P[i * 2 + 1]]);
/** Pulau tempat sebuah titik berada, atau undefined kalau di laut. */
const pulauDi = ([x, y]) =>
  Object.keys(PULAU).find((n) => {
    const T = pasangan(PULAU[n]);
    let dalam = false;
    T.forEach(([a, b], i) => {
      const [c, d] = T[(i + T.length - 1) % T.length];
      if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) dalam = !dalam;
    });
    return dalam;
  });
/** Jarak ke garis pantai terdekat, dalam derajat. */
const kePantai = ([x, y]) => {
  let d = Infinity;
  for (const P of Object.values(PULAU)) {
    const T = pasangan(P);
    T.forEach(([a, b], i) => {
      const [c, e] = T[(i + 1) % T.length];
      const f = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2 || 1)));
      d = Math.min(d, Math.hypot(a + (c - a) * f - x, b + (e - b) * f - y));
    });
  }
  return d;
};

describe('susunPerjalanan', () => {
  it('urut tanggal dari kota ke kota, dan jumlah kilometernya jumlah semua ruasnya', () => {
    const p = pada('2026-12-24T12:00:00');
    expect(p.ruas.map((r) => `${r.dari}-${r.ke}`)).toEqual([
      'jakarta-belitung', 'belitung-jakarta', 'jakarta-tangerang', 'tangerang-jakarta', 'jakarta-surabaya', 'surabaya-yogyakarta',
      'yogyakarta-jakarta', 'jakarta-tangerang', 'tangerang-jakarta', 'jakarta-manado', 'manado-jakarta', 'jakarta-bekasi',
      'bekasi-bali', 'bali-jakarta', 'jakarta-surabaya',
    ]);
    expect(p.km).toBe(p.ruas.reduce((a, r) => a + r.km, 0));
    expect(p.km).toBeGreaterThan(9100);
    expect(p.km).toBeLessThan(9250);
    expect([p.terjauh.dari, p.terjauh.ke]).toEqual(['jakarta', 'manado']);
    expect(p.kota.map((k) => k.nama)).toEqual(['Jakarta', 'Belitung', 'Tangerang', 'Surabaya', 'Yogyakarta', 'Manado', 'Bekasi', 'Bali']);
  });

  it('jumlah shownya sama dengan Wrapped, dan 6 di antaranya di luar Jakarta', () => {
    const p = pada('2026-12-24T12:00:00');
    const show = Object.fromEntries(p.kota.map((k) => [k.id, k.show]));
    expect(p.kota.reduce((a, k) => a + k.show, 0)).toBe(54);
    expect(show).toMatchObject({ jakarta: 48, surabaya: 3, yogyakarta: 3, manado: 0 });
    expect(p.kota.reduce((a, k) => a + k.acara.length, 0)).toBe(ACARA_2026.length);
    expect(p.undangan).toBe(15);
  });

  it('pulang ke Jakarta baru dihitung sesudah show 28 Desember lewat', () => {
    const [sebelum, sesudah] = [pada('2026-12-28T22:00:00'), pada('2026-12-29T06:00:00')];
    expect(sebelum.ruas).toHaveLength(15);
    expect(sesudah.ruas).toHaveLength(16);
    expect(sesudah.ruas.at(-1)).toMatchObject({ dari: 'surabaya', ke: 'jakarta', km: sebelum.ruas.at(-1).km });
    expect(sesudah.km - sebelum.km).toBe(sesudah.ruas.at(-1).km);
  });

  it('menulis apa yang terjadi di tiap persinggahan', () => {
    const p = pada('2026-12-29T06:00:00');
    const teks = p.ruas.map(({ singgah: s }) => `${rentang(s.dari, s.kota === RUMAH ? s.dari : s.sampai)}, ${isiSinggah(s)}`);
    expect(teks).toEqual([
      '26 April, Spectaphoria',
      '10 Mei, kembali ke teater',
      '23 Mei, meet and greet Love Dream Passion',
      '30 Mei, kembali ke teater',
      '29 Juni sampai 2 Juli, tiga show teater dan meet and greet',
      '5 sampai 8 Juli, meet and greet dan tiga show teater',
      '11 Juli, kembali ke teater',
      '24 Oktober, meet and greet JKT48 dan AKB48',
      '25 Oktober, kembali ke teater',
      '14 November, mini tour Ayo Senyumlah',
      '20 November, SCTV Awards',
      '27 November, Moshi Moshi Fest',
      '28 November, Healix The Fest',
      '3 Desember, kembali ke teater',
      '19 dan 20 Desember, konser 15 tahun JKT48 dan meet and greet',
      '28 Desember, kembali ke teater',
    ]);
  });

  it('daftar acaranya urut tanggal, tidak dobel, dan kotanya dikenal', () => {
    expect(ACARA_2026.map((x) => x.tgl)).toEqual(ACARA_2026.map((x) => x.tgl).sort());
    expect(new Set(ACARA_2026.map((x) => x.tgl)).size).toBe(ACARA_2026.length);
    expect(ACARA_2026.every((x) => KOTA_2026[x.kota] && x.nama && x.tgl <= ACARA_SAMPAI)).toBe(true);
    // yang ada di log show tidak ditulis lagi di sini
    const show = new Set(log.shows.map((s) => s.date));
    expect(ACARA_2026.filter((x) => show.has(x.tgl))).toEqual([]);
  });
});

describe('daftarSinggah', () => {
  const p = pada('2026-12-24T12:00:00');
  const daftar = daftarSinggah(p);

  it('semua show dan acara tertulis sekali, dengan jarak dari persinggahan sebelumnya', () => {
    expect(daftar).toHaveLength(p.ruas.length + 1);
    expect(daftar.reduce((a, x) => a + x.show, 0)).toBe(54);
    expect(daftar.flatMap((x) => x.acara)).toHaveLength(ACARA_2026.length);
    expect(daftar.map((x) => x.km)).toEqual([0, ...p.ruas.map((r) => r.km)]);
    expect(new Set(daftar.map((x) => x.dari)).size).toBe(daftar.length); // dipakai sebagai key
  });

  it('tanggal acaranya hanya ditulis kalau singgahnya lebih dari sehari', () => {
    expect(daftar[1]).toMatchObject({ nama: 'Belitung', tanggal: '26 April', show: 0, acara: [{ tanggal: '', nama: 'Spectaphoria', jenis: 'Off air' }] });
    expect(daftar[0].acara[0]).toEqual({ tanggal: '10 Jan', nama: 'Konser Raya Indosiar 31', tempat: 'Studio 6 Emtek City', jenis: 'TV' });
    expect(daftar.at(-1).acara.map((x) => [x.tanggal, x.nama, x.jenis])).toEqual([['19 Des', 'Konser 15 tahun JKT48', ''], ['20 Des', 'Meet and greet', '']]);
  });

  it('15 undangan: 5 di TV, sama dengan jumlah stasiun TV di Wrapped, dan 10 off air', () => {
    const jenis = daftar.flatMap((x) => x.acara.map((a) => a.jenis));
    expect(['TV', 'Off air', ''].map((j) => jenis.filter((x) => x === j).length)).toEqual([5, 10, 9]);
  });
});

describe('jarakKm', () => {
  it('mengikuti lengkung bumi', () => {
    expect(jarakKm([0, 0], [1, 0])).toBeCloseTo((6371 * Math.PI) / 180, 6); // satu derajat di khatulistiwa
    expect(jarakKm([106.8, -6.2], [106.8, -6.2])).toBe(0);
    expect(jarakKm([0, 0], [0, 90])).toBeCloseTo((6371 * Math.PI) / 2, 6); // seperempat keliling bumi
    // tidak tergantung arahnya
    expect(jarakKm([106.8, -6.2], [124.8, 1.5])).toBeCloseTo(jarakKm([124.8, 1.5], [106.8, -6.2]), 9);
  });
});

describe('rentang dan rangkai', () => {
  it('menulis tanggal dan daftar seperti orang bicara', () => {
    expect([rentang('2026-04-26'), rentang('2026-12-19', '2026-12-20'), rentang('2026-07-05', '2026-07-08'), rentang('2026-06-29', '2026-07-02')])
      .toEqual(['26 April', '19 dan 20 Desember', '5 sampai 8 Juli', '29 Juni sampai 2 Juli']);
    expect([rangkai(['a']), rangkai(['a', 'b']), rangkai(['a', 'b', 'c'])]).toEqual(['a', 'a dan b', 'a, b, dan c']);
  });
});

describe('garis di peta', () => {
  const p = pada('2026-12-29T06:00:00');

  it('mulai dan berakhir tepat di kotanya, dengan titik yang jaraknya sama', () => {
    for (const { dari, ke } of p.ruas) {
      const { titik, panjang } = garisRuas(dari, ke, 50);
      expect(titik).toHaveLength(51);
      expect(titik[0]).toEqual(KOTA_2026[dari].letak);
      titik.at(-1).forEach((x, i) => expect(x).toBeCloseTo(KOTA_2026[ke].letak[i], 6));
      for (let i = 1; i <= 50; i++) {
        expect(Math.hypot(titik[i][0] - titik[i - 1][0], titik[i][1] - titik[i - 1][1]) / (panjang / 50)).toBeGreaterThan(0.9);
      }
    }
  });

  it('rute lautnya tidak lewat di atas pulau, kecuali di dekat kotanya', () => {
    for (const nama of Object.keys(LEWAT)) {
      const [dari, ke] = nama.split('-');
      const { titik, laut } = garisRuas(dari, ke, 240);
      expect(laut).toBe(true);
      const jauh = (t) => Math.min(...[dari, ke].map((k) => Math.hypot(t[0] - KOTA_2026[k].letak[0], t[1] - KOTA_2026[k].letak[1])));
      const kena = titik.filter((t) => jauh(t) > 0.42 && pulauDi(t)).map((t) => `${t.map((x) => x.toFixed(2))} ${pulauDi(t)}`);
      expect(kena, nama).toEqual([]);
    }
  });

  it('garis lautnya tidak jauh lebih panjang daripada garis lurusnya', () => {
    for (const nama of Object.keys(LEWAT)) {
      const [dari, ke] = nama.split('-');
      const a = KOTA_2026[dari].letak;
      const b = KOTA_2026[ke].letak;
      expect(garisRuas(dari, ke).panjang / Math.hypot(a[0] - b[0], a[1] - b[1]), nama).toBeLessThan(1.3);
    }
  });
});

describe('peta Indonesia', () => {
  it('kota yang letaknya sudah pasti ada di pulaunya, dan yang di pantai dekat garis pantainya', () => {
    const PANTAI = {
      jawa: [[106.84, -6.13], [108.56, -6.72], [110.42, -6.97], [110.67, -6.59], [112.05, -6.91], [112.75, -7.26], [113.21, -7.75], [114.37, -8.22], [109.01, -7.73], [111.1, -8.2], [106.0, -5.94]],
      madura: [[112.74, -7.04]], bali: [[115.09, -8.12]], lombok: [[116.09, -8.58]], sumbawa: [[118.73, -8.46]], flores: [[119.88, -8.49], [121.66, -8.83]],
      belitung: [[107.64, -2.74], [108.27, -2.87]], bangka: [[106.13, -2.13], [105.18, -2.07]],
      sulawesi: [[119.42, -5.14], [118.89, -2.68], [119.87, -0.9], [123.06, 0.53], [124.85, 1.48], [125.19, 1.45], [122.55, -3.98]],
      kalimantan: [[108.99, 0.9], [109.98, -1.85], [116.84, -1.26], [117.48, 0.13], [116.08, 5.98], [118.1, 5.82], [117.89, 4.26]],
      sumatra: [[95.32, 5.55], [98.78, 1.74], [100.36, -0.95], [102.27, -3.79], [105.27, -5.43]],
      timor: [[123.6, -10.17], [125.58, -8.56]], papua: [[131.25, -0.88], [134.08, -0.86], [140.7, -2.55]],
    };
    for (const [pulau, L] of Object.entries(PANTAI)) {
      for (const t of L) {
        expect(kePantai(t), `${pulau} ${t}`).toBeLessThan(0.12);
      }
    }
    const DALAM = { jawa: [[107.61, -6.91], [110.37, -7.8], [112.63, -7.98], [110.82, -7.57], [106.8, -6.6]], sumatra: [[104.76, -2.98], [103.61, -1.61], [98.67, 3.59]], kalimantan: [[114.59, -3.32], [113.92, -2.21], [117.15, -0.5]], bali: [[115.22, -8.65], [115.26, -8.51]], sulawesi: [[119.95, -3.0]] };
    for (const [pulau, L] of Object.entries(DALAM)) {
      for (const t of L) expect(pulauDi(t), String(t)).toBe(pulau);
    }
    for (const t of [[110, -5], [105.75, -6.1], [118, -3], [114.43, -8.05], [115.78, -8.5], [108, -9.5], [121, -7], [122, 3], [104.9, 3.5], [107, -2.6]]) {
      expect(pulauDi(t), String(t)).toBeUndefined();
    }
  });

  it('semua kota di rute ada di pulau yang benar', () => {
    const pulau = Object.fromEntries(Object.entries(KOTA_2026).map(([k, { letak }]) => [k, pulauDi(letak)]));
    expect(pulau).toEqual({ jakarta: 'jawa', belitung: 'belitung', tangerang: 'jawa', surabaya: 'jawa', yogyakarta: 'jawa', manado: 'sulawesi', bekasi: 'jawa', bali: 'bali' });
  });

  it('semua titiknya di dalam batas peta, kecuali daratan yang memang terpotong tepinya', () => {
    const [x0, y0, x1, y1] = BATAS;
    for (const [n, P] of Object.entries(PULAU)) {
      expect(P.length % 2, n).toBe(0);
      expect(P.length, n).toBeGreaterThanOrEqual(8);
      if (['malaya', 'indocina', 'samar', 'papua', 'darwin'].includes(n)) continue;
      for (const [x, y] of pasangan(P)) expect(x > x0 && x < x1 && y > y0 && y < y1, `${n} ${x} ${y}`).toBe(true);
    }
    for (const [tinggi, lebar, ...T] of GUNUNG) {
      expect(tinggi > 0.2 && tinggi < 4.5 && lebar > 0.05 && lebar < 0.6 && T.length >= 2 && T.length % 2 === 0).toBe(true);
    }
  });
});
