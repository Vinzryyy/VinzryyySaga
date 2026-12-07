import { describe, expect, it, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import LenteraForm from '../LenteraForm';

afterEach(() => vi.unstubAllGlobals());

describe('LenteraForm → petal book', () => {
  it('tanpa centang: tidak ada yang dikirim ke server', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const onRelease = vi.fn();
    render(<LenteraForm onRelease={onRelease} onClose={() => {}} />);
    expect(screen.getByRole('checkbox')).not.toBeChecked();
    fireEvent.change(screen.getByLabelText('Harapan untuk Eli'), { target: { value: 'Semoga bahagia' } });
    fireEvent.click(screen.getByText('Lepaskan lentera'));
    expect(onRelease).toHaveBeenCalledWith('Semoga bahagia');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('dicentang: dikirim dulu, lalu lentera ditandai book', async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => ({ ok: true }) }));
    vi.stubGlobal('fetch', fetchMock);
    const onRelease = vi.fn();
    render(<LenteraForm onRelease={onRelease} onClose={() => {}} />);
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.change(screen.getByLabelText('Harapan untuk Eli'), { target: { value: 'Semoga bahagia' } });
    fireEvent.change(screen.getByLabelText(/Nama panggilan/), { target: { value: 'Arme' } });
    fireEvent.click(screen.getByText('Lepaskan lentera'));
    await waitFor(() => expect(onRelease).toHaveBeenCalledWith('Semoga bahagia', { book: true }));
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body).toMatchObject({ action: 'submit', name: 'Arme', msg: 'Semoga bahagia' });
  });

  it('gagal kirim: lentera belum dilepas, pesan galat muncul', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 500, json: async () => ({ error: 'Lentera Harapan belum dikonfigurasi.' }) })));
    const onRelease = vi.fn();
    render(<LenteraForm onRelease={onRelease} onClose={() => {}} />);
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.change(screen.getByLabelText('Harapan untuk Eli'), { target: { value: 'Semoga bahagia' } });
    fireEvent.click(screen.getByText('Lepaskan lentera'));
    expect(await screen.findByRole('alert')).toHaveTextContent(/belum dikonfigurasi.*Hapus centangnya/);
    expect(onRelease).not.toHaveBeenCalled();
  });
});
