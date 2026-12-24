import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buatSimpan, perangkatApel } from '../simpan';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1';
const IPHONE_APLIKASI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Twitter for iPhone';
const ANDROID = 'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15';

const kanvas = (isi = 'gambar') => ({ toBlob: (beres, jenis) => beres(isi && new Blob([isi], { type: jenis })) });
const batal = () => Promise.reject(new DOMException('ditutup', 'AbortError'));

describe('menyimpan gambar story', () => {
  let kotak;
  let tombol;
  let unduhan;

  const siap = ({ userAgent, jari = true, share = vi.fn(() => Promise.resolve()), gambar = vi.fn(() => kanvas()) }) => {
    vi.stubGlobal('navigator', { userAgent, platform: '', maxTouchPoints: jari ? 5 : 0, share, canShare: () => true });
    vi.stubGlobal('matchMedia', () => ({ matches: jari }));
    return { share, gambar, s: buatSimpan({ kotak, gambar }) };
  };

  beforeEach(() => {
    document.body.innerHTML = '<dialog><h3></h3><button class="selesai"></button><p></p><img alt=""><button class="bagi"></button></dialog><button id="t"></button>';
    kotak = document.querySelector('dialog');
    kotak.showModal = () => { kotak.open = true; };
    kotak.close = () => { kotak.open = false; };
    tombol = document.getElementById('t');
    unduhan = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function klik() { unduhan.push(this.download); });
    URL.createObjectURL = () => 'blob:uji';
    URL.revokeObjectURL = () => {};
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    delete URL.createObjectURL;
    delete URL.revokeObjectURL;
  });

  it('mengenali iPhone dan iPad, juga iPad yang mengaku Mac', () => {
    expect(perangkatApel({ userAgent: IPHONE })).toBe(true);
    expect(perangkatApel({ userAgent: MAC, platform: 'MacIntel', maxTouchPoints: 5 })).toBe(true);
    expect(perangkatApel({ userAgent: MAC, platform: 'MacIntel', maxTouchPoints: 0 })).toBe(false);
    expect(perangkatApel({ userAgent: ANDROID, platform: 'Linux armv81', maxTouchPoints: 5 })).toBe(false);
  });

  it('membuka menu Bagikan pada ketukan itu juga kalau gambarnya sudah siap', async () => {
    const { s, share, gambar } = siap({ userAgent: IPHONE });
    await s.siapkan(kanvas());
    const selesai = s.simpan(tombol);
    expect(share).toHaveBeenCalledOnce(); // tanpa menunggu apa pun
    const [{ files, ...lain }] = share.mock.calls[0];
    expect(files[0]).toMatchObject({ name: 'eli-wrapped-2026.jpg', type: 'image/jpeg' });
    expect(lain).toEqual({}); // berkas bersama tulisan tidak jalan di iPhone
    await selesai;
    expect(gambar).not.toHaveBeenCalled();
    expect(kotak.open).toBe(false);
    expect(unduhan).toEqual([]);
  });

  it('memperlihatkan gambarnya di iPhone kalau menunya ditutup', async () => {
    const { s, share } = siap({ userAgent: IPHONE, share: vi.fn(batal) });
    await s.siapkan(kanvas());
    await s.simpan(tombol);
    expect(kotak.open).toBe(true);
    expect(kotak.querySelector('img').src).toMatch(/^data:image\/jpeg;base64,/);
    expect(kotak.querySelector('p').textContent).toContain('Simpan ke Foto');
    expect(unduhan).toEqual([]);
    kotak.querySelector('.bagi').click();
    expect(share).toHaveBeenCalledTimes(2);
  });

  it('langsung memperlihatkan gambarnya di dalam aplikasi seperti X', async () => {
    const { s, share } = siap({ userAgent: IPHONE_APLIKASI });
    await s.siapkan(kanvas());
    await s.simpan(tombol);
    expect(share).not.toHaveBeenCalled();
    expect(kotak.open).toBe(true);
  });

  it('di Android menu yang ditutup berarti tidak jadi, dan yang ditolak menjadi unduhan', async () => {
    const tutup = siap({ userAgent: ANDROID, share: vi.fn(batal) });
    await tutup.s.siapkan(kanvas());
    await tutup.s.simpan(tombol);
    expect(kotak.open).toBe(false);
    expect(unduhan).toEqual([]);

    const tolak = siap({ userAgent: ANDROID, share: vi.fn(() => Promise.reject(new DOMException('', 'NotAllowedError'))) });
    await tolak.s.siapkan(kanvas());
    await tolak.s.simpan(tombol);
    expect(unduhan).toEqual(['eli-wrapped-2026.jpg']);
    expect(kotak.open).toBe(true);
  });

  it('mengunduh di komputer', async () => {
    const { s, share } = siap({ userAgent: MAC, jari: false });
    await s.simpan(tombol);
    expect(unduhan).toEqual(['eli-wrapped-2026.jpg']);
    expect(share).not.toHaveBeenCalled();
    expect(kotak.open).toBe(false);
  });

  it('menggambar lagi sesudah isinya berubah', async () => {
    const { s, gambar } = siap({ userAgent: IPHONE });
    await s.siapkan(kanvas());
    s.lupakan();
    const selesai = s.simpan(tombol);
    expect(tombol.disabled).toBe(true);
    await selesai;
    expect(gambar).toHaveBeenCalledOnce();
    expect(tombol.disabled).toBe(false);
  });

  it('bilang apa adanya kalau gambarnya gagal dibuat', async () => {
    const { s } = siap({ userAgent: IPHONE, gambar: () => kanvas('') });
    await s.simpan(tombol);
    expect(kotak.querySelector('h3').textContent).toBe('Gambarnya gagal dibuat');
    expect(kotak.querySelector('img').hidden).toBe(true);
    expect(tombol.disabled).toBe(false);
  });
});
