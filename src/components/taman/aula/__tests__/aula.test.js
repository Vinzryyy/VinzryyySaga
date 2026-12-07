import { describe, expect, it } from 'vitest';
import { NOTE_CELLS, NOTE_MAX, countNotes, getNotes, removeNote, writeNote } from '../aulaKebaikan';
import { pelukisLines, pengunjungLines, topiLines } from '../wargaAula';
import { KEBAIKAN_ENTRIES } from '../../../../data/galeriKebaikan';

describe('Aula: kertas tempel kebaikan', () => {
  it('menulis, merapikan spasi, memangkas, mengganti, dan melepas kertas', () => {
    expect(countNotes()).toBe(0);
    expect(writeNote(3, '   ')).toBe(false);
    expect(writeNote(NOTE_CELLS, 'di luar dinding')).toBe(false);
    expect(writeNote(3, '  Menyapa   tetangga  ')).toBe(true);
    expect(getNotes().notes[3].text).toBe('Menyapa tetangga');
    writeNote(3, 'x'.repeat(NOTE_MAX + 20));
    expect(getNotes().notes[3].text).toHaveLength(NOTE_MAX);
    expect(countNotes()).toBe(1);
    expect(JSON.parse(localStorage.getItem('armeniaca.aulaKebaikan')).notes[3]).toBeTruthy();
    expect(removeNote(3)).toBe(true);
    expect(removeNote(3)).toBe(false);
    expect(countNotes()).toBe(0);
  });
});

describe('Aula: kalimat warga', () => {
  it('pelukis berganti cerita mengikuti jumlah kertas', () => {
    expect(pelukisLines(0).join(' ')).toMatch(/kanvas kosong/);
    expect(pelukisLines(4)[0]).toMatch(/4 kertas/);
    expect(pelukisLines(4).join(' ')).toMatch(/31 kertas kosong/);
    expect(pelukisLines(NOTE_CELLS)[0]).toMatch(/Penuh/);
  });

  it('pengunjung membacakan sertifikat sesuai data, berurutan lalu mengulang', () => {
    const done = KEBAIKAN_ENTRIES.filter((e) => e.status === 'executed');
    expect(pengunjungLines(0)[1]).toBe(`${done[0].title}. Untuk ${done[0].recipient}.`);
    expect(pengunjungLines(1)[1]).toContain(done[1].title);
    expect(pengunjungLines(done.length)[1]).toContain(done[0].title);
    const last = pengunjungLines(done.length - 1);
    expect(last[last.length - 1]).toContain(`${done.length} kebaikan`);
    // Tidak ada kalimat atas nama Eli: semua fakta dari data.
    for (let i = 0; i < done.length; i++) expect(pengunjungLines(i).join(' ')).not.toMatch(/Eli (bilang|berkata)/);
  });

  it('Si Topi memilih obrolan acak dan bisa menyebut jumlah kertas', () => {
    expect(topiLines(0, () => 0)[0]).toMatch(/Si Topi/);
    expect(topiLines(5, () => 0.99)[0]).toMatch(/5 kertas/);
    expect(topiLines(0, () => 0.99)[0]).toMatch(/masih kosong/);
  });
});
