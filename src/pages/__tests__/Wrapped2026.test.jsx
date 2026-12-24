import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { bukaWrapped } from '../../components/wrapped/mesin';
import { buatMusik } from '../../components/wrapped/musik';
import { ID_PEMBUKA } from '../../components/wrapped/pembuka';
import { installMotionPref, isMotionOff, setMotionOff } from '../../lib/motionPref';
import { loadSchedule } from '../../lib/scheduleSource';
import Wrapped2026 from '../Wrapped2026';

// Mesinnya butuh WebGL, jadi di sini yang dites cuma cara halaman ini memakainya.
const berhenti = vi.fn();
vi.mock('../../components/wrapped/mesin', () => ({ bukaWrapped: vi.fn() }));
vi.mock('../../components/wrapped/musik', () => ({ buatMusik: vi.fn() }));
vi.mock('../../lib/scheduleSource', () => ({ loadSchedule: vi.fn() }));
vi.mock('../../hooks/useLiveRecaps', () => ({ loadLiveRecaps: () => Promise.resolve([]) }));

const LOG = { asOfDate: '2026-11-12', shows: [{ no: 371, date: '2026-01-08', setlist: 'Pertaruhan Cinta' }] };
const pasang = (riwayat = ['/wrapped-2026']) =>
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={riwayat} initialIndex={riwayat.length - 1}>
        <Routes>
          <Route path="/wrapped-2026" element={<Wrapped2026 />} />
          <Route path="/rekap-2026" element={<p>halaman rekap</p>} />
        </Routes>
      </MemoryRouter>
    </HelmetProvider>,
  );
const pilihan = () => bukaWrapped.mock.lastCall[1];
/** Musik tiruan: hanya mengingat nyala atau tidaknya. */
const musikTiruan = (bisa = true) => {
  const pendengar = new Set();
  const atur = (x) => () => {
    musik.menyala = x;
    pendengar.forEach((f) => f());
  };
  const musik = {
    bisa,
    menyala: false,
    dengar: (f) => {
      pendengar.add(f);
      return () => pendengar.delete(f);
    },
    nyalakan: vi.fn(atur(true)),
    matikan: vi.fn(atur(false)),
    tutup: vi.fn(),
  };
  return musik;
};
let musik;

beforeEach(() => {
  window.matchMedia = vi.fn((media) => ({ matches: false, media, addEventListener: () => {}, removeEventListener: () => {} }));
  installMotionPref();
  bukaWrapped.mockImplementation((_, { mulaiDari }) => ({ berhenti, babak: mulaiDari + 4 }));
  musik = musikTiruan();
  buatMusik.mockImplementation(() => musik);
  loadSchedule.mockResolvedValue({ events: [] });
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => LOG })));
});

afterEach(() => {
  act(() => setMotionOff(false));
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('Wrapped2026', () => {
  it('menyalakan mesin di layar penuh dengan data dari log, lalu membereskannya', async () => {
    const { unmount } = pasang();
    await waitFor(() => expect(bukaWrapped).toHaveBeenCalledTimes(1));
    const [akar, { data, mulaiDari, rata }] = bukaWrapped.mock.lastCall;
    expect(akar.parentNode).toBe(document.body);
    expect(akar).toHaveClass('wrapped');
    expect(data.show).toEqual([{ no: 371, tgl: '2026-01-08', setlist: 'Pertaruhan Cinta' }]);
    expect([mulaiDari, rata]).toEqual([0, false]);
    expect(document.documentElement.style.overflow).toBe('hidden');
    unmount();
    expect(berhenti).toHaveBeenCalledTimes(1);
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('tetap terbuka kalau jadwalnya gagal dimuat', async () => {
    loadSchedule.mockRejectedValue(new Error('mati'));
    pasang();
    await waitFor(() => expect(bukaWrapped).toHaveBeenCalled());
    expect(pilihan().data.show.length).toBeGreaterThan(1); // dari cadangan
  });

  it('menulis apa yang harus dilakukan kalau log show gagal dimuat', async () => {
    fetch.mockResolvedValue({ ok: false, status: 503 });
    pasang();
    expect(await screen.findByRole('alert')).toHaveTextContent('coba lagi');
    expect(screen.getByRole('button', { name: 'Coba lagi' })).toBeInTheDocument();
    expect(bukaWrapped).not.toHaveBeenCalled();
  });

  it('jeda menyalakan ulang mesinnya di bagian yang sama', async () => {
    pasang();
    await waitFor(() => expect(bukaWrapped).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: 'Jeda animasi' }));
    expect(isMotionOff()).toBe(true);
    await waitFor(() => expect(bukaWrapped).toHaveBeenCalledTimes(2));
    expect(berhenti).toHaveBeenCalledTimes(1);
    expect(pilihan().mulaiDari).toBe(4);
    expect(screen.getByRole('button', { name: 'Putar animasi' })).toBeInTheDocument();
  });

  it('musiknya mati sampai tombolnya ditekan, dan tetap sama waktu mesinnya dinyalakan ulang', async () => {
    const { unmount } = pasang();
    await waitFor(() => expect(bukaWrapped).toHaveBeenCalledTimes(1));
    expect(musik.nyalakan).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Nyalakan musik' }));
    expect(musik.nyalakan).toHaveBeenCalledTimes(1);
    act(() => pilihan().saatHilang());
    expect(pilihan().suara).toBe(musik);
    expect(musik.tutup).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Matikan musik' }));
    expect(musik.matikan).toHaveBeenCalledTimes(1);
    unmount();
    expect(musik.tutup).toHaveBeenCalledTimes(1);
  });

  it('tanpa tombol musik di browser yang tidak bisa memutarnya', async () => {
    musik = musikTiruan(false);
    pasang();
    await waitFor(() => expect(bukaWrapped).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: 'Nyalakan musik' })).toBeNull();
  });

  it('kartu grafis yang hilang dicoba sekali lagi, lalu pindah ke versi tanpa 3D', async () => {
    pasang();
    await waitFor(() => expect(bukaWrapped).toHaveBeenCalledTimes(1));
    act(() => pilihan().saatHilang());
    expect(pilihan()).toMatchObject({ mulaiDari: 4, rata: false });
    act(() => pilihan().saatHilang());
    expect(pilihan()).toMatchObject({ mulaiDari: 8, rata: true });
    expect(bukaWrapped).toHaveBeenCalledTimes(3);
  });

  it('3D yang gagal disiapkan langsung pindah ke versi tanpa 3D', async () => {
    pasang();
    await waitFor(() => expect(bukaWrapped).toHaveBeenCalledTimes(1));
    act(() => pilihan().saatGagal());
    expect(pilihan().rata).toBe(true);
  });

  describe('layar pembuka', () => {
    const layar = () => document.getElementById(ID_PEMBUKA);

    it('dipasang di bawah halaman ini, diserahkan ke mesinnya, dan dilepas waktu pergi', async () => {
      const { unmount } = pasang();
      expect(document.body.firstElementChild).toBe(layar());
      expect(layar().querySelectorAll('img')).toHaveLength(3);
      await waitFor(() => expect(bukaWrapped).toHaveBeenCalled());
      expect(pilihan().pembuka).toBe(layar());
      expect(pilihan().mulaiPada).toBeGreaterThan(performance.now()); // sesudah tirainya
      unmount();
      expect(layar()).toBeNull();
    });

    it('yang sudah ada di HTML-nya dipakai, tanpa menunggu tirai', async () => {
      const dariHTML = document.createElement('div');
      dariHTML.id = ID_PEMBUKA;
      document.body.prepend(dariHTML);
      pasang();
      await waitFor(() => expect(bukaWrapped).toHaveBeenCalled());
      expect(document.querySelectorAll(`#${ID_PEMBUKA}`)).toHaveLength(1);
      expect(pilihan().pembuka).toBe(dariHTML);
      expect(pilihan().mulaiPada).toBeLessThanOrEqual(performance.now());
    });

    it('tidak dipasang untuk yang menyelam dari beranda', async () => {
      pasang([{ pathname: '/wrapped-2026', state: { dive: true } }]);
      await waitFor(() => expect(bukaWrapped).toHaveBeenCalled());
      expect(layar()).toBeNull();
      expect(pilihan().pembuka).toBeNull();
    });

    it('tidak menutupi pesan gagalnya', async () => {
      fetch.mockResolvedValue({ ok: false, status: 503 });
      pasang();
      await screen.findByRole('alert');
      expect(layar()).toBeNull();
    });
  });

  it('tombol tutup ke Rekap 2026 kalau halamannya dibuka langsung', async () => {
    pasang();
    fireEvent.click(screen.getByRole('button', { name: 'Tutup Wrapped' }));
    expect(await screen.findByText('halaman rekap')).toBeInTheDocument();
  });
});
