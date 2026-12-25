import { act, fireEvent, render, screen } from '@testing-library/react';
import React, { useRef, useState } from 'react';
import { describe, expect, it } from 'vitest';
import { useKunciFokus } from '../useKunciFokus';

const Coba = () => {
  const [isi, setIsi] = useState(null);
  const ref = useRef(null);
  useKunciFokus(ref, isi);
  return (
    <>
      <button onClick={() => setIsi('kartu')}>Buka</button>
      <button>Luar</button>
      {isi && (
        <div ref={ref} role="dialog" aria-modal="true">
          <button onClick={() => setIsi(null)}>Tutup</button>
          <button>Akhir</button>
        </div>
      )}
    </>
  );
};

describe('useKunciFokus', () => {
  it('goes in, stays in, and returns to the opener', () => {
    render(<Coba />);
    const buka = screen.getByText('Buka');
    buka.focus();
    fireEvent.click(buka);
    expect(document.activeElement).toBe(screen.getByText('Tutup'));
    fireEvent.keyDown(document.activeElement, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(screen.getByText('Akhir'));
    fireEvent.keyDown(document.activeElement, { key: 'Tab' });
    expect(document.activeElement).toBe(screen.getByText('Tutup'));
    act(() => screen.getByText('Luar').focus());
    expect(document.activeElement).toBe(screen.getByText('Tutup'));
    fireEvent.click(screen.getByText('Tutup'));
    expect(document.activeElement).toBe(buka);
  });
});
