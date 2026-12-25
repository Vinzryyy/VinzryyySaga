/**
 * Warga kota memakai badan dan muka manusia yang sama dengan warga pulau.
 * Hanya sosok yang digambar yang berganti; `def.spec` asli (langkah, giliran
 * bicara, siapa anak dan siapa sesepuh) tidak disentuh.
 */
const BADAN = { tall: 'dewasa', medium: 'dewasa', slim: 'ramping', teen: 'remaja', short: 'bocah', elder: 'lansia', big: 'kekar', stout: 'kekar' };
const cache = new WeakMap();
export function manusia(spec) {
  const body = BADAN[spec?.body ?? 'medium'];
  if (!spec || !body) return spec;
  if (!cache.has(spec)) cache.set(spec, { ...spec, body });
  return cache.get(spec);
}
