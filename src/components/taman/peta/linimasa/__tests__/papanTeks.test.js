import { describe, expect, it } from 'vitest';
import { splitTitle } from '../papanTeks';
import { LINIMASA } from '../layout';

describe('papanTeks.splitTitle', () => {
  it('memisah judul berkutip menjadi judul besar dan keterangan', () => {
    expect(splitTitle('Senbatsu Pertama — "Rapsodi"')).toEqual({ big: 'Rapsodi', small: 'Senbatsu Pertama' });
    expect(splitTitle('Partisipasi "Sayonara Crawl"')).toEqual({ big: 'Sayonara Crawl', small: 'Partisipasi' });
    expect(splitTitle('Mencapai 100 Show Theater')).toEqual({ big: 'Mencapai 100 Show Theater', small: '' });
  });

  it('tiap poster punya judul besar yang tidak kosong, persis dari data', () => {
    for (const m of LINIMASA.moments.filter((q) => q.kind === 'poster')) {
      const { big, small } = splitTitle(m.entry.title);
      expect(big.length).toBeGreaterThan(0);
      expect(m.entry.title).toContain(big);
      for (const w of small.split(/\s+/).filter(Boolean)) expect(m.entry.title).toContain(w);
    }
  });
});
