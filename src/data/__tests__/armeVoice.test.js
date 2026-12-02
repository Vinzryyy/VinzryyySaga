/**
 * Arme voice lines: every path in the dialog catalog and on the Pohon
 * Aprikot cards must be a compressed file that really ships in public/AI.
 * The 24-bit WAV masters (about 1 MB per line) stay out of the deploy;
 * they live in git history.
 */

import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { cwd } from 'node:process';
import { describe, expect, it } from 'vitest';
import { ARME_DIALOGS } from '../armeDialogs';
import { POHON_APRIKOT_POOL } from '../pohonAprikot';

const voicePaths = [
  ...ARME_DIALOGS.flatMap((dialog) => dialog.audio ?? []),
  ...POHON_APRIKOT_POOL.map((card) => card.audio),
].filter(Boolean);

describe('Arme voice lines', () => {
  it('point at mp3 files that exist in public/AI', () => {
    expect(voicePaths.length).toBeGreaterThan(100);
    for (const path of voicePaths) {
      expect(path, path).toMatch(/^\/AI\/.+\.mp3$/);
      expect(existsSync(resolve(cwd(), 'public', decodeURI(path).slice(1))), path).toBe(true);
    }
  });

  it('ship no uncompressed audio in public/AI', () => {
    const heavy = readdirSync(resolve(cwd(), 'public/AI')).filter((name) => /\.(wav|flac|aiff?)$/i.test(name));
    expect(heavy, 'convert new voice lines to mp3 before adding them').toEqual([]);
  });
});
