import { describe, expect, it } from 'vitest';
import { anakLines, arahRasi, bintangTerbaru, eraLines, pendongengLines } from '../kalimatLorong';
import { ERA_DEFS } from '../../r1/era';
import { ELI_TIMELINE } from '../../../../data/eliProfile';

describe('Warga Lorong Pohon (r1)', () => {
  it('pendongeng: pembuka, tujuh rasi berurutan, lalu penutup', () => {
    expect(pendongengLines(0).join(' ')).toMatch(/Bangku itu lagi menunggu/);
    for (let i = 1; i < ERA_DEFS.length; i++) expect(pendongengLines(i).join(' ')).toContain(`Rasi ${ERA_DEFS[i].name}`);
    expect(pendongengLines(ERA_DEFS.length).join(' ')).toMatch(/ketujuh rasinya/);
    expect(pendongengLines(ERA_DEFS.length + 1).join(' ')).toContain(`Rasi ${ERA_DEFS[0].name}`);
  });

  it('judul dan periode bintang dikutip apa adanya dari ELI_TIMELINE', () => {
    for (let i = 0; i < ERA_DEFS.length; i++) {
      const first = ELI_TIMELINE.find((e) => e.id === ERA_DEFS[i].milestoneIds[0]);
      expect(eraLines(i).join(' ')).toContain(`${first.title}, ${first.period}`);
    }
  });

  it('arah rasi dan bintang terbaru', () => {
    expect(arahRasi(0)).toMatch(/depan/);
    expect(arahRasi(1.795)).toBe('di sebelah kanan');
    expect(arahRasi(-2.693)).toMatch(/kiri belakang/);
    const b = bintangTerbaru('2026-12-07');
    expect(b && b.date <= '2026-12-07').toBe(true);
    expect(anakLines('2026-12-07', () => 0).join(' ')).toContain(b.title);
  });
});
