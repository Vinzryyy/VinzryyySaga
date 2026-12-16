import { describe, expect, it } from 'vitest';
import { armeReply } from '../armeReplies.js';

describe('armeReply', () => {
  it('answers the suggestion chips with the right page', () => {
    expect(armeReply('Cara kirim ucapan ulang tahun?')).toContain('/wishes');
    expect(armeReply('Eli di JKT48 sejak kapan?')).toContain('2018');
    expect(armeReply('Halaman apa aja yang ada di sini?')).toContain('/profile');
    expect(armeReply('Cara siram Pohon Kebaikan?')).toContain('/26');
    expect(armeReply('Kapan lagunya kebuka?')).toContain('/byu-music');
    expect(armeReply('Diskografi Eli apa aja?')).toContain('/profile');
  });

  it('matches words at their start only', () => {
    // "era" must not fire inside "berapa", nor "hi" inside "hidup"
    expect(armeReply('berapa hidup')).toContain('belum paham');
  });

  it('stays Arme, never Eli', () => {
    expect(armeReply('kamu Eli ya?')).toContain('bukan Eli');
  });

  it('falls back on anything else', () => {
    expect(armeReply('write a python function')).toContain('belum paham');
    expect(armeReply('')).toContain('belum paham');
  });
});
