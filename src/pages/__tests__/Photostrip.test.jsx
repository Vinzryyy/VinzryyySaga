import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';

// No Firebase in tests: the pages only need to know it is there.
vi.mock('../../lib/firebase', () => ({
  isFirebaseConfigured: true,
  realtimeDb: {},
  ensureSignedIn: vi.fn(async () => 'uid'),
  serverNow: vi.fn(async () => Date.now()),
}));

// The credit line under the picker, read as a whole: "Bingkai oleh …".
const credit = (name) => screen.getByText((_, el) => el?.tagName === 'P' && el.textContent === `Bingkai oleh ${name}`);

const renderAt = (path, page) =>
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[path]}>
        {React.createElement(page)}
      </MemoryRouter>
    </HelmetProvider>,
  );

describe('/photostrip', () => {
  it('offers every frame, with its credit and its own photo counts', async () => {
    const { default: Photostrip } = await import('../Photostrip');
    renderAt('/photostrip', Photostrip);
    const frames = screen.getAllByRole('radio');
    expect(frames.map((f) => f.textContent)).toEqual(['Harmoni Kebaikan', 'Aprikot', 'Krem Klasik', 'Rol Film']);
    expect(frames[0]).toHaveAttribute('aria-checked', 'true');
    expect(credit('HarmoniKebaikan × Armeniaca')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '3 foto' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '6 foto' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: 'Krem Klasik' }));
    expect(screen.getByRole('radio', { name: 'Krem Klasik' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('button', { name: '4 foto' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '2 foto' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '6 foto' })).toBeNull();
    expect(credit('Armeniaca')).toBeInTheDocument();
  });

  it('says photos stay on the device, and points to Foto Bareng', async () => {
    const { default: Photostrip } = await import('../Photostrip');
    renderAt('/photostrip', Photostrip);
    expect(screen.getByText(/tidak diunggah ke mana pun/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Coba Foto Bareng/ })).toHaveAttribute('href', '/photostrip/bareng');
  });
});

describe('/photostrip/bareng', () => {
  beforeEach(() => {
    vi.resetModules();
    window.RTCPeerConnection = class {};
    navigator.mediaDevices = { getUserMedia: vi.fn(() => Promise.reject(Object.assign(new Error('no'), { name: 'NotAllowedError' }))) };
  });
  afterEach(() => {
    delete window.RTCPeerConnection;
    delete navigator.mediaDevices;
  });

  it('fills in the code from the link, and says photos go phone to phone', async () => {
    const { default: Bareng } = await import('../PhotostripBareng');
    renderAt('/photostrip/bareng?kode=abcd2345', Bareng);
    expect(screen.getByLabelText(/Punya kode dari teman/)).toHaveValue('ABCD-2345');
    expect(screen.getByRole('button', { name: 'Buat ruangan' })).toBeEnabled();
    expect(screen.getByText(/tidak pernah disimpan di server/)).toBeInTheDocument();
  });

  it('checks the code before asking for the camera', async () => {
    const { default: Bareng } = await import('../PhotostripBareng');
    renderAt('/photostrip/bareng', Bareng);
    fireEvent.change(screen.getByLabelText(/Punya kode dari teman/), { target: { value: 'abc' } });
    fireEvent.click(screen.getByRole('button', { name: 'Gabung' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Kodenya 8 huruf dan angka');
    expect(navigator.mediaDevices.getUserMedia).not.toHaveBeenCalled();
  });

  it('explains a refused camera instead of making a room', async () => {
    const { default: Bareng } = await import('../PhotostripBareng');
    renderAt('/photostrip/bareng', Bareng);
    fireEvent.click(screen.getByRole('button', { name: 'Buat ruangan' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Izin kamera ditolak');
  });

  it('says so in a browser without WebRTC', async () => {
    delete window.RTCPeerConnection;
    const { default: Bareng } = await import('../PhotostripBareng');
    renderAt('/photostrip/bareng', Bareng);
    expect(screen.getByRole('alert')).toHaveTextContent('belum mendukung Foto Bareng');
    expect(screen.queryByRole('button', { name: 'Buat ruangan' })).toBeNull();
  });
});
