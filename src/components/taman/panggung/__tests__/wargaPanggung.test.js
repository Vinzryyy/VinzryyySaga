import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { musisiLines, penontonLines, tanggal, veteranLines } from '../wargaPanggung';

const shows = JSON.parse(fs.readFileSync('public/data/eli-show-log.json', 'utf8')).shows;

describe('Warga Panggung (r5)', () => {
  it('musisi menunggu saat panggung rusak, lalu menyebut log show saat pulih', () => {
    expect(musisiLines(false, shows).join(' ')).toMatch(/belum disapu/);
    const on = musisiLines(true, shows).join(' ');
    expect(on).toContain(`${shows.length} show teater`);
    expect(on).toContain(tanggal(shows[0].date));
    // Tanggal show kelulusan belum ada: tidak boleh ada tanggal karangan.
    expect(on).toMatch(/belum diumumkan/);
  });

  it('penonton lama menyebut show pertama dan setlist tersering dari log', () => {
    const l = veteranLines(shows).join(' ');
    expect(l).toContain(shows[0].setlist);
    const n = shows.filter((s) => s.setlist === 'Renai Kinshi Jourei').length;
    expect(l).toContain(`${n} kali`);
  });

  it('penonton baru mengingat satu show sungguhan dari log', () => {
    const l = penontonLines(shows, () => 0.1);
    const m = l[1].match(/Show ke-(\d+)/);
    const s = shows.find((x) => x.no === Number(m[1]));
    expect(l[1]).toContain(s.setlist);
    expect(penontonLines([])).toHaveLength(1);
  });
});
