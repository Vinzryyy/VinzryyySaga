import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PEJALAN, RINGAN, WARGA } from '../daftarWarga';
import { bandungInset } from '../bandung';
import { HALTE, jarakRaya } from '../lingkar';
import { halteDepan } from '../lapangan';
import { LAPAK_KAIN, LAPAK_SARAPAN, MEJA_SARAPAN, bebasPasar } from '../tempatMuter';
import { BAGIAN, HALTE_KOSONG_LANDMARK, NAMA_MAKS, PENUTUP_MUTER, dengarMuter, getMuter, lupakanUcapan, mulaiNaik, muterDari, muterLengkap, namaiHalte, pencerita, punyaMuter, sentuhHalteKosong, setMuter, sopirBercerita, tujuanMuter } from '../muter';
import { setKisah } from '../kisahBandung';
import { obrolan, setTitipan } from '../../walk/titipan';
import { getJelajah } from '../../walk/jelajah';

const semua = BAGIAN.map((B) => B.id);
const halte = (id) => HALTE.find((h) => h.id === id);
beforeEach(() => {
  setMuter({ ada: [], nama: '', tulis: false });
  setKisah({ bab: {}, judul: false, lepas: false });
  setTitipan({});
  lupakanUcapan();
});

describe('Muter Sekali Lagi', () => {
  it('pencerita dan haltenya ada, tokohnya rekaan, tanpa harga', () => {
    const ada = new Set([...WARGA, ...PEJALAN].map((w) => w.id));
    for (const id of pencerita) {
      expect(ada.has(id), id).toBe(true);
      expect(RINGAN.has(id), id).toBe(true);
    }
    for (const B of BAGIAN) {
      if (B.halte) expect(halte(B.halte), B.id).toBeTruthy();
      for (const t of [...B.sopir, ...(B.kata ?? []), B.lembar, B.petunjuk]) expect(t).not.toMatch(/\b(eli|helisma|jkt48|rp|rupiah)\b/i);
      for (const t of [...B.sopir, ...(B.kata ?? []), ...PENUTUP_MUTER]) expect(t.length, t).toBeLessThan(110);
    }
  });
  it('tempat barunya di darat dan tidak di jalan', () => {
    const titik = [...LAPAK_KAIN, ...LAPAK_SARAPAN].map((l) => [l.x, l.z]).concat(MEJA_SARAPAN);
    for (const [x, z] of titik) {
      expect(bandungInset(x, z), `${x},${z}`).toBeGreaterThan(0.6);
      expect(jarakRaya(x, z), `${x},${z}`).toBeGreaterThan(1);
      expect(bebasPasar(x, z)).toBe(false);
    }
    for (const id of ['kain', 'sarapan', 'kosong']) expect(bandungInset(halte(id).teduh.x, halte(id).teduh.z), id).toBeGreaterThan(0.4);
  });
  it('warga melanjutkan cerita sekali, sebelum kisahnya yang lain', () => {
    const k = obrolan('piknik', ['x']);
    expect(k).toEqual(muterDari('piknik'));
    dengarMuter('piknik', k[0]);
    expect(punyaMuter('piknik')).toBe(true);
    dengarMuter('piknik', k.at(-1));
    expect(getMuter().ada).toEqual(['pantai']);
    expect(obrolan('piknik', ['x'])).not.toEqual(k);
  });
  it('sopir bercerita berurutan, tidak menumpuk', () => {
    vi.useFakeTimers();
    mulaiNaik();
    const ucap = [];
    for (let t = 0; t < 30; t += 0.1) {
      const no = getJelajah().pesan?.no;
      sopirBercerita(halte('danau'), 20, t);
      if (getJelajah().pesan?.no !== no) ucap.push([t, getJelajah().pesan.teks]);
      vi.advanceTimersByTime(100);
    }
    vi.useRealTimers();
    const kata = ucap.map(([, k]) => k);
    for (const s of BAGIAN[0].sopir) expect(kata).toContain(s);
    expect(kata).toContain(BAGIAN.find((B) => B.id === 'danau').sopir[0]);
    expect(getMuter().ada).toEqual(['bundaran']);
  });
  it('halte terakhir dilewati sampai bernama, dan hanya bisa dinamai setelah lengkap', () => {
    const h = halte('kosong');
    const s = h.s - 1;
    expect(halteDepan(s).h.id).not.toBe('kosong');
    expect(namaiHalte('Rumah')).toBe(false);
    sentuhHalteKosong();
    expect(getMuter().tulis).toBe(false);
    setMuter({ ada: semua });
    expect(muterLengkap()).toBe(true);
    expect(tujuanMuter()).toBeTruthy();
    sentuhHalteKosong();
    expect(getMuter().tulis).toBe(true);
    expect(namaiHalte('   ')).toBe(false);
    expect(namaiHalte(`  Halte   Pulang ${'a'.repeat(40)}`)).toBe(true);
    expect(getMuter().nama).toMatch(/^Pulang/);
    expect(getMuter().nama.length).toBeLessThanOrEqual(NAMA_MAKS);
    expect(getMuter().tulis).toBe(false);
    expect(halteDepan(s).h.id).toBe('kosong');
    expect(HALTE_KOSONG_LANDMARK.label).toBe('Ganti nama halte');
    expect(tujuanMuter()).toBe(null);
  });
});
