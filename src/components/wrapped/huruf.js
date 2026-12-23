/* Huruf pena glitter, digambar sendiri: bulat-bulat seperti tulisan di purikura. Satu goresan = satu path.
   Tinggi huruf kecil 100, garis dasar y = 0, ke atas negatif. [lebar, ...goresan] */

export const HURUF = {
  a: [112, 'M90,-74 C74,-108 5,-106 5,-48 C5,10 78,12 90,-40', 'M91,-99 C89,-62 87,-26 92,-11 C95,-1 104,1 111,-6'],
  b: [108, 'M13,-172 C10,-118 9,-58 12,-3', 'M12,-50 C22,-106 103,-108 103,-48 C103,12 24,12 12,-40'],
  c: [94, 'M86,-78 C68,-110 5,-106 5,-48 C5,12 72,10 91,-22'],
  d: [112, 'M89,-62 C78,-108 5,-106 5,-47 C5,12 80,12 90,-42', 'M93,-172 C90,-112 87,-52 92,-13 C95,-1 104,1 111,-6'],
  e: [102, 'M9,-50 C38,-43 91,-44 94,-66 C96,-108 5,-116 5,-47 C5,12 72,12 98,-20'],
  f: [66, 'M68,-156 C48,-184 28,-164 28,-126 C27,-80 27,-40 28,-2', 'M3,-95 C24,-91 48,-92 65,-97'],
  g: [106, 'M89,-72 C76,-108 5,-106 5,-52 C5,2 80,4 90,-46', 'M91,-99 C91,-44 95,8 90,34 C83,76 20,78 8,42'],
  h: [106, 'M13,-172 C10,-120 10,-52 11,-2', 'M11,-44 C24,-104 93,-118 93,-52 C93,-32 91,-16 94,-2'],
  i: [38, 'M13,-99 C10,-62 9,-28 13,-11 C16,-1 26,1 33,-6', 'M14,-131 C-2,-144 2,-158 14,-149 C26,-158 30,-144 14,-131 Z'],
  j: [44, 'M29,-99 C29,-44 33,10 28,34 C22,72 -8,72 -16,48', 'M30,-131 C14,-144 18,-158 30,-149 C42,-158 46,-144 30,-131 Z'],
  k: [92, 'M13,-172 C10,-110 10,-50 11,-2', 'M80,-99 C60,-74 34,-58 13,-49 C40,-46 64,-22 87,-2'],
  l: [40, 'M14,-172 C10,-110 9,-40 13,-14 C16,-1 27,1 35,-6'],
  m: [156, 'M12,-97 C10,-62 10,-30 11,-2', 'M11,-46 C20,-108 77,-116 77,-52 C77,-32 76,-16 77,-2', 'M77,-46 C86,-108 143,-116 143,-52 C143,-32 141,-16 144,-2'],
  n: [106, 'M12,-97 C10,-62 10,-30 11,-2', 'M11,-44 C24,-106 93,-118 93,-52 C93,-32 91,-16 94,-2'],
  o: [106, 'M56,-101 C-12,-106 -14,4 52,3 C118,2 118,-98 56,-101 Z'],
  p: [108, 'M12,-98 C10,-34 10,20 12,68', 'M12,-52 C22,-108 103,-108 103,-48 C103,12 24,10 12,-38'],
  q: [110, 'M89,-70 C78,-108 5,-106 5,-50 C5,8 80,8 90,-44', 'M92,-99 C90,-40 90,20 92,50 C94,66 104,66 112,56'],
  r: [72, 'M12,-97 C10,-62 10,-30 11,-2', 'M11,-42 C18,-84 44,-108 70,-93'],
  s: [90, 'M80,-82 C62,-108 9,-108 10,-74 C11,-42 85,-58 85,-26 C85,10 22,12 5,-16'],
  t: [76, 'M36,-146 C31,-92 28,-44 33,-18 C38,4 60,3 73,-10', 'M4,-98 C28,-93 52,-95 72,-100'],
  u: [112, 'M11,-99 C5,-40 12,3 48,3 C82,3 92,-42 92,-99', 'M92,-99 C89,-62 87,-26 92,-11 C95,-1 104,1 111,-6'],
  v: [94, 'M7,-98 C18,-60 32,-20 46,-3 C62,-20 78,-60 88,-98'],
  w: [146, 'M7,-99 C0,-32 12,3 40,3 C66,3 73,-34 73,-76 C73,-34 82,3 107,3 C136,3 146,-34 138,-99'],
  x: [92, 'M9,-97 C34,-68 60,-34 86,-2', 'M84,-98 C60,-68 34,-34 9,-2'],
  y: [106, 'M11,-99 C5,-44 14,-3 48,-4 C80,-5 90,-46 91,-99', 'M91,-99 C91,-44 95,8 90,34 C83,76 20,78 8,42'],
  z: [94, 'M10,-95 C34,-99 60,-98 82,-99 C60,-68 30,-32 8,-4 C34,-8 62,-4 89,-3'],
  0: [104, 'M54,-148 C-8,-150 -8,4 52,3 C112,2 112,-146 54,-148 Z'],
  1: [58, 'M8,-114 C24,-122 36,-136 41,-149 C39,-100 39,-50 40,-2'],
  2: [102, 'M9,-110 C12,-162 92,-162 90,-112 C88,-74 42,-42 8,-5 C36,-10 66,-5 96,-4'],
  3: [100, 'M11,-126 C24,-162 88,-156 86,-116 C84,-88 54,-82 38,-83 C62,-84 94,-76 94,-42 C94,10 20,12 5,-26'],
  4: [108, 'M64,-149 C48,-112 28,-78 7,-48 C40,-43 72,-45 103,-48', 'M78,-94 C75,-62 75,-30 77,-2'],
  5: [102, 'M86,-147 C62,-150 40,-149 20,-147 C18,-122 15,-104 12,-86 C38,-108 96,-98 95,-48 C94,10 22,12 5,-24'],
  6: [102, 'M80,-140 C38,-156 6,-104 6,-50 C6,12 96,12 96,-44 C96,-98 22,-98 8,-44'],
  7: [94, 'M8,-145 C34,-149 62,-148 87,-147 C62,-102 42,-54 34,-2'],
  8: [100, 'M82,-122 C78,-158 14,-160 14,-120 C14,-82 94,-88 94,-40 C94,12 6,12 6,-38 C6,-82 84,-84 82,-122 Z'],
  9: [102, 'M93,-100 C86,-58 6,-52 6,-104 C6,-160 94,-162 95,-106 C96,-60 84,-20 62,-2'],
  '!': [40, 'M22,-168 C20,-122 18,-84 17,-52', 'M14,-8 C6,-8 6,3 14,3 C22,3 22,-8 14,-8 Z'],
  '?': [92, 'M8,-124 C14,-166 88,-162 84,-116 C81,-84 44,-86 44,-48', 'M43,-8 C35,-8 35,3 43,3 C51,3 51,-8 43,-8 Z'],
  '.': [28, 'M12,-6 C6,-6 6,3 12,3 C18,3 18,-6 12,-6 Z'],
  ',': [30, 'M14,-6 C18,6 12,18 4,26'],
  '-': [66, 'M8,-52 C24,-49 42,-50 58,-53'],
  '“': [62, 'M22,-170 C10,-158 8,-146 11,-134', 'M50,-170 C38,-158 36,-146 39,-134'],
  '”': [62, 'M20,-170 C26,-158 24,-146 14,-134', 'M48,-170 C54,-158 52,-146 42,-134'],
  // kaki p yang jadi ekor, untuk judul "wrapped"
  P: [108, 'M12,-98 C10,-34 10,16 12,52', 'M12,-52 C22,-108 103,-108 103,-48 C103,12 24,10 12,-38', 'M12,50 C6,72 -40,74 -58,118 C-30,124 -2,114 12,92 C26,114 54,124 82,118 C64,74 18,72 12,50 Z'],
  // coretan
  '♥': [124, 'M62,-4 C-22,-62 -4,-132 38,-122 C54,-118 60,-104 62,-92 C66,-104 74,-118 90,-121 C132,-128 146,-58 62,-4 Z'],
  '★': [132, 'M66,-140 C72,-118 78,-104 84,-92 C98,-92 112,-92 128,-92 C114,-80 104,-70 94,-60 C98,-42 102,-24 108,-4 C92,-14 80,-24 66,-34 C52,-24 40,-14 24,-4 C30,-24 34,-42 38,-60 C28,-70 18,-80 4,-92 C20,-92 34,-92 48,-92 C54,-104 60,-118 66,-140 Z'],
  '✦': [96, 'M48,-128 C52,-88 58,-78 92,-68 C58,-58 52,-48 48,-8 C44,-48 38,-58 4,-68 C38,-78 44,-88 48,-128 Z']
};
const NS = 'http://www.w3.org/2000/svg';
const simpanTitik = {};

/** Titik-titik sebuah goresan, rata jaraknya. */
export function titik(d, jarak = 4) {
  return simpanTitik[d + jarak] ??= (() => {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d);
    const l = p.getTotalLength();
    const n = Math.max(2, Math.ceil(l / jarak));
    return Array.from({ length: n + 1 }, (_, i) => {
      const q = p.getPointAtLength(l * i / n);
      return [q.x, q.y];
    });
  })();
}
const acak = i => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Susun baris jadi goresan: [[titik...], ...] beserta ukurannya. Huruf yang diulang (uuu, eee) makin besar, dasar hurufnya sedikit naik turun seperti ditulis tangan. */
export function susun(baris, { spasi = 13, tinggi = 196, rata = 'kiri', miring = -.045, goyang = 1 } = {}) {
  const G = [];
  const L = [];
  let no = 0;
  baris.forEach((b, j) => {
    let x = 0;
    let lalu = '';
    let ulang = 0;
    const awal = G.length;
    for (const h of b) {
      if (h === ' ') {
        x += 58;
        lalu = '';
        continue;
      }
      const H = HURUF[h];
      if (!H) {
        throw Error('huruf belum ada: ' + h);
      }
      ulang = h === lalu ? ulang + 1 : 0;
      lalu = h;
      no++;
      const s = (1 + .055 * ulang) * (1 + .05 * goyang * (acak(no) - .5));
      const r = goyang * .06 * (acak(no + 50) - .5);
      const dy = goyang * 7 * (acak(no + 90) - .5) + j * tinggi;
      const c = Math.cos(r);
      const n = Math.sin(r);
      for (const d of H.slice(1)) {
        G.push(titik(d).map(([u, v]) => [x + (u * c - v * n) * s, dy + (u * n + v * c) * s]));
      }
      x += H[0] * s + spasi;
    }
    L.push([awal, G.length, x - spasi]);
  });
  const lebar = Math.max(...L.map(l => l[2]));
  for (const [a, b, l] of L) {
    const g = rata === 'tengah' ? (lebar - l) / 2 : rata === 'kanan' ? lebar - l : 0;
    for (let i = a; i < b; i++) {
      for (const p of G[i]) {
        p[0] += g;
        p[0] += p[1] * miring;
      }
    }
  }
  let x0 = 1e9;
  let y0 = 1e9;
  let x1 = -1e9;
  let y1 = -1e9;
  for (const g of G) {
    for (const [x, y] of g) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  }
  return { G, x0, y0, x1, y1, tinggi, baris: baris.length };
}

/** Kanvas berisi goresan: merah = tinta, hijau = kapan ditulis (0..1), biru = tinta + tepi. */
export function kanvasTulisan(S, { skala = 1.6, tebal = 21, tepi = 13 } = {}) {
  const m = tebal / 2 + tepi + 7;
  const w = Math.ceil((S.x1 - S.x0 + 2 * m) * skala);
  const h = Math.ceil((S.y1 - S.y0 + 2 * m) * skala);
  const panjang = S.G.map(g => {
    let l = 0;
    for (let i = 1; i < g.length; i++) {
      l += Math.hypot(g[i][0] - g[i - 1][0], g[i][1] - g[i - 1][1]);
    }
    return l;
  });
  const jeda = 46;
  const total = panjang.reduce((a, b) => a + b + jeda, 0);
  const buat = () => {
    const k = document.createElement('canvas');
    k.width = w;
    k.height = h;
    const c = k.getContext('2d');
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
    c.setTransform(skala, 0, 0, skala, (m - S.x0) * skala, (m - S.y0) * skala);
    c.lineCap = c.lineJoin = 'round';
    return [k, c];
  };
  const [K, c] = buat();
  const [T, t] = buat();
  const garis = (q, g, a = 0, b = g.length - 1) => {
    q.beginPath();
    q.moveTo(...g[a]);
    for (let i = a + 1; i <= b; i++) {
      q.lineTo(...g[i]);
    }
    q.stroke();
  };
  t.lineWidth = tebal + 2 * tepi + 9;
  let mulai = total;
  for (let k = S.G.length - 1; k >= 0; k--) {
    mulai -= panjang[k] + jeda;
    const g = S.G[k];
    const n = g.length - 1;
    for (let i = n - 1; i >= 0; i--) {
      t.strokeStyle = `rgb(0,${Math.round(8 + 240 * (mulai + panjang[k] * i / n) / total)},0)`;
      garis(t, g, i, i + 1);
    }
  }
  c.globalCompositeOperation = 'lighter';
  c.strokeStyle = '#00f';
  c.lineWidth = tebal + 2 * tepi;
  for (const g of S.G) {
    garis(c, g);
  }
  c.strokeStyle = '#f00';
  c.lineWidth = tebal;
  for (const g of S.G) {
    garis(c, g);
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(T, 0, 0);
  return { kanvas: K, w, h, lebar: w / skala, tinggi: h / skala, total, m };
}
