import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { PENONTON_SOROT, WARGA_PULAU } from '../daftarWargaPulau';
import { LANGKAH_SOROT, adaPenonton, faseSorot, getSorot, malamSorot, nyalakanJalan, nyalakanMenara, resetSorot, sampaiSorot, setSorot, telapakSorot, tujuanSorot } from '../jejakSorot';
import { LINIMASA, STATIONS, hillY, linimasaSdf, railDist, stationUnder } from '../layout';
import { tamanPulau } from '../letakTaman';
import { BARIS, BUKIT, GAPURA, GERAI, KURSI, LAMPU_BIBIR, LAMPU_JALAN, MENARA, PANGGUNG, TANJAKAN, diPanggung, majuTanjakan, titikTanjakan } from '../sorotTata';
import { jalurDist } from '../../tanah';

const ke = (id) => LANGKAH_SOROT.find((l) => l.id === id);
const capai = (id) => {
  setSorot({ teks: null });
  return sampaiSorot(ke(id).x, ke(id).z)?.id;
};
const naik = () => {
  for (let u = 0; u <= 1.0001; u += 0.02) {
    const p = titikTanjakan(u);
    nyalakanJalan(majuTanjakan(p.x, p.z));
  }
};

describe('Pulau Sorot', () => {
  beforeEach(resetSorot);

  it('tanggal jejaknya ada di profil atau daftar konser', () => {
    const isi = readFileSync('src/data/eliProfile.js', 'utf8') + readFileSync('src/components/taman/peta/linimasa/konser.js', 'utf8');
    for (const [tgl, iso] of [['21 Juli 2019', '2019-07-21'], ['15 Desember 2019', '2019-12-15'], ['22 Januari 2020', '2020-01-22'], ['13 Maret 2021', '2021-03-13'], ['4 September 2021', '2021-09-04'], ['20 November 2021', '2021-11-20']]) {
      expect(LANGKAH_SOROT.some((l) => l.judul === tgl), tgl).toBe(true);
      expect(isi, tgl).toContain(iso);
    }
  });

  it('ceritanya bisa dijalani dari stasiun sampai seluruh bukit menyala', () => {
    expect(capai('seratus')).toBeUndefined(); // belum tiba
    expect(capai('tiba')).toBe('tiba');
    expect(capai('tanjakan')).toBe('tanjakan');
    expect(capai('seratus')).toBeUndefined(); // lampunya belum seratus
    naik();
    expect(getSorot().lampu).toBe(100);
    expect(capai('seratus')).toBe('seratus');
    expect(malamSorot()).toBe(false);
    expect(capai('rapsodi')).toBe('rapsodi');
    expect(faseSorot()).toBe('terang');
    expect(capai('sepi')).toBe('sepi');
    expect(adaPenonton()).toBe(false);
    expect(capai('satu')).toBeUndefined();
    for (const [i, m] of MENARA.entries()) {
      expect(MENARA).toContain(tujuanSorot(m.x, m.z));
      expect(nyalakanMenara(m.x, m.z)).toBe(i + 1);
      expect(nyalakanMenara(m.x, m.z)).toBe(0);
    }
    expect(capai('satu')).toBe('satu');
    expect(capai('jauh')).toBe('jauh');
    expect(adaPenonton()).toBe(false);
    expect(capai('duaratus')).toBe('duaratus');
    expect(faseSorot()).toBe('penuh');
    expect(capai('lanjut')).toBe('lanjut');
    setSorot({ usai: true });
    expect(malamSorot()).toBe(false);
  });

  it('puncak tidak bisa dicapai dengan memotong jalan', () => {
    capai('tiba');
    capai('tanjakan');
    expect(nyalakanJalan(1)).toBe(0);
    expect(nyalakanJalan(0.1)).toBe(10);
  });

  it('seratus lampu di tanjakan, seratus lagi di undakan, semuanya di bukit', () => {
    expect(LAMPU_JALAN).toHaveLength(100);
    expect(LAMPU_BIBIR).toHaveLength(100);
    for (const [x, , z] of LAMPU_JALAN) expect(stationUnder(x, z)).toBe(null);
    for (const [x, , z] of [...LAMPU_BIBIR, ...KURSI]) expect(Math.hypot(x - BUKIT.x, z - BUKIT.z)).toBeLessThan(BUKIT.r);
    expect(KURSI.length).toBeGreaterThan(40);
  });

  it('jejaknya di darat, di luar rel dan panggung', () => {
    for (const [x, , z] of telapakSorot()) {
      expect(linimasaSdf(x, z)).toBeLessThan(-0.2);
      expect(railDist(x, z), `${x},${z}`).toBeGreaterThan(0.6);
      expect(Math.hypot(x - PANGGUNG.x, z - PANGGUNG.z)).toBeGreaterThan(1.3);
    }
  });

  it('benda di darat, tidak menutup rel, papan, atau jalan pulau', () => {
    const benda = { m0: MENARA[0], m1: MENARA[1], m2: MENARA[2], GAPURA, GERAI };
    for (const [n, o] of Object.entries(benda)) {
      expect(linimasaSdf(o.x, o.z), n).toBeLessThan(-0.4);
      expect(railDist(o.x, o.z), n).toBeGreaterThan(1.0);
      expect(jalurDist(o.x, o.z), n).toBeGreaterThan(0.5);
      expect(stationUnder(o.x, o.z, 0.1), n).toBe(null);
      expect(hillY(o.x, o.z), n).toBeLessThan(0.06);
      for (const M of LINIMASA.moments) expect(Math.hypot(M.x - o.x, M.z - o.z), `${n} ~ ${M.id}`).toBeGreaterThan(0.7);
    }
    for (const lx of [-1.65, 1.65]) for (const lz of [-0.6, 1]) expect(railDist(...diPanggung(lx, lz)), `${lx},${lz}`).toBeGreaterThan(0.95);
    for (const l of [-1, 1]) expect(linimasaSdf(...diPanggung(l * 1.5, 0.8))).toBeLessThan(-0.15);
    for (const n of ['PohonMerah', 'PinusB']) for (const [x, , z] of tamanPulau('sorot')[n] ?? []) expect(Math.hypot(x - PANGGUNG.x, z - PANGGUNG.z)).toBeGreaterThan(1.75);
  });

  it('ukurannya sama dengan skrip modelnya', () => {
    const py = readFileSync('scripts/blender/pulau_sorot.py', 'utf8');
    expect(py).toContain(`BARIS, BUKA, LORONG = (${BARIS.join(', ')}), 0.95, 0.2`);
    expect(py).toContain(`HR, HH = ${BUKIT.r}, ${BUKIT.h}`);
    expect(TANJAKAN.at(-1)).toEqual([BUKIT.x, BUKIT.z]);
    expect(STATIONS.some((s) => s.id === 'sorot')).toBe(true);
  });

  it('kalimatnya tanpa nama grup atau orang, dan tanpa kutipan', () => {
    const isi = LANGKAH_SOROT.map((l) => l.teks).join(' ') + [...PENONTON_SOROT, ...WARGA_PULAU.filter((w) => w.pulau === 'sorot')].flatMap((w) => w.kata).join(' ');
    expect(isi).not.toMatch(/JKT48|Helisma|Eli\b|["“”]/);
    expect(readFileSync('scripts/blender/pulau_sorot.py', 'utf8')).not.toMatch(/"[^"\n]*(JKT|Eli\b)[^"\n]*", V3/);
  });
});
