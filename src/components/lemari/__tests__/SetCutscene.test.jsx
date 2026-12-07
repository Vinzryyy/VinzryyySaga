import { describe, expect, it, vi, afterEach } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import SetCutscene, { readCutscenePref, shouldPlayCutscene, writeCutscenePref } from '../SetCutscene';

afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
});

describe('Cutscene Masuk Panggung', () => {
  it('pilihan pemain tersimpan; tidak diputar saat gerak dikurangi', () => {
    expect(readCutscenePref()).toBe(true);
    writeCutscenePref(false);
    expect(readCutscenePref()).toBe(false);
    expect(shouldPlayCutscene(false)).toBe(false);
    window.matchMedia = vi.fn(() => ({ matches: true }));
    expect(shouldPlayCutscene(true)).toBe(false);
    window.matchMedia = vi.fn(() => ({ matches: false }));
    expect(shouldPlayCutscene(true)).toBe(true);
  });

  it('menampilkan judul + about, dan bisa dilewati (onDone sekali)', () => {
    const onDone = vi.fn();
    render(<SetCutscene set={{ name: 'Ame no Pianist', about: 'Patah hati pertama.' }} stage={<div />} bgSrc={null} onDone={onDone} />);
    expect(screen.getByRole('heading', { name: 'Ame no Pianist' })).toBeInTheDocument();
    expect(screen.getByText('Patah hati pertama.')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Lewati'));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('selesai sendiri setelah tirai membuka', async () => {
    vi.useFakeTimers();
    const onDone = vi.fn();
    render(<SetCutscene set={{ name: 'X' }} stage={<div />} bgSrc={null} onDone={onDone} />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(8000);
    });
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
