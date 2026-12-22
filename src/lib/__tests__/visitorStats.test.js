import { describe, expect, it } from 'vitest';
import { cleanPageView } from '../visitorStats';

const seen = (url) => cleanPageView({ type: 'pageview', url })?.url ?? null;

describe('cleanPageView', () => {
  it('drops room codes and other parameters', () => {
    expect(seen('https://www.armeniaca.online/photostrip/bareng?kode=ABCD2345#x')).toBe('https://www.armeniaca.online/photostrip/bareng');
    expect(seen('https://www.armeniaca.online/')).toBe('https://www.armeniaca.online/');
  });

  it('does not count the admin pages', () => {
    expect(seen('https://www.armeniaca.online/admin')).toBeNull();
    expect(seen('https://www.armeniaca.online/admin/jadwal')).toBeNull();
    expect(seen('https://www.armeniaca.online/administrasi')).not.toBeNull();
  });
});
