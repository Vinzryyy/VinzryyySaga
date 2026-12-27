/** Berjalan di dalam ruangan cerita: perabot sebagai kotak dan lingkaran. */
const BADAN = 0.2;

/** kotak: [x0, x1, z0, z1][]; bulat: { x, z, r }[]. */
export function buatLangkah(RUANG, kotak, bulat = []) {
  const meja = bulat.map((m) => ({ ...m, r: m.r + BADAN }));
  /** Boleh berdiri di sini? */
  const lega = (x, z) => {
    if (Math.abs(x) > RUANG.x - BADAN - 0.05 || z < RUANG.z0 + BADAN + 0.05 || z > RUANG.z1 - BADAN - 0.05) return false;
    if (meja.some((m) => Math.hypot(x - m.x, z - m.z) < m.r)) return false;
    return !kotak.some(([a, b, c, d]) => x > a - BADAN && x < b + BADAN && z > c - BADAN && z < d + BADAN);
  };
  /** Langkah dari (px, pz) ke (x, z); tertahan perabot = menyusur sisinya. */
  const langkah = (x, z, px, pz) => {
    if (lega(x, z)) return [x, z];
    if (lega(x, pz)) return [x, pz];
    if (lega(px, z)) return [px, z];
    // Perabot bundar: geser menyusur lingkarannya.
    for (const m of meja) {
      const d = Math.hypot(x - m.x, z - m.z) || 1;
      if (d >= m.r) continue;
      const gx = m.x + ((x - m.x) / d) * (m.r + 0.002);
      const gz = m.z + ((z - m.z) / d) * (m.r + 0.002);
      if (lega(gx, gz)) return [gx, gz];
    }
    return [px, pz];
  };
  return { lega, langkah };
}

/** Benda terdekat yang ada di depan mata. */
export function terdekat(x, z, yaw, benda) {
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  let best = null;
  let skor = Infinity;
  for (const b of benda) {
    const dx = b.x - x;
    const dz = b.z - z;
    const d = Math.hypot(dx, dz) || 1e-4;
    const hadap = (dx * fx + dz * fz) / d;
    if (d > b.r || hadap < 0.62) continue;
    const s = d / b.r - hadap * 1.6;
    if (s < skor) {
      skor = s;
      best = b;
    }
  }
  return best;
}
