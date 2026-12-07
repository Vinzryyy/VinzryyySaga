import { describe, expect, it } from 'vitest';
import { pembacaLines, penjagaBukuLines } from '../kalimatArsip';
import { getInteractiveBooks } from '../../../../data/arsipBooks';

const books = getInteractiveBooks(true);

describe('Warga Arsip Ingatan (r2)', () => {
  it('menghitung bacaan sama dengan footer dan menyarankan judul yang belum dibaca', () => {
    const readIds = new Set([books[0].id, books[1].id]);
    const l = penjagaBukuLines({ books, readIds, restored: true, rnd: () => 0 });
    expect(l.join(' ')).toContain(`2 dari ${books.length} buku`);
    const unread = books.filter((b) => !readIds.has(b.id));
    expect(l.join(' ')).toContain(`“${unread[0].title.split(' — ')[0]}”`);
  });

  it('tidak pernah membocorkan isi buku (kebijakan arsipBooks: hanya judul)', () => {
    for (let k = 0; k < 20; k++) {
      const all = penjagaBukuLines({ books, readIds: new Set(), restored: true, rnd: () => k / 20 }).join(' ');
      for (const b of books) {
        const body = String(b.body || b.pages?.join?.(' ') || '');
        const probe = body.replace(/\s+/g, ' ').slice(20, 60);
        if (probe.length > 20) expect(all).not.toContain(probe);
      }
    }
  });

  it('selesai semua: halaman terakhir dibiarkan kosong; kering: sedikit buku', () => {
    const all = new Set(books.map((b) => b.id));
    expect(penjagaBukuLines({ books, readIds: all, restored: true }).join(' ')).toMatch(/halaman terakhir/);
    const dry = getInteractiveBooks(false);
    expect(penjagaBukuLines({ books: dry, readIds: new Set(), restored: false }).join(' ')).toContain(`${dry.length} buku`);
    expect(pembacaLines(() => 0)[0]).toBe('Ssst.');
  });
});
