/**
 * Kartu di layar → PNG, tanpa foto di dalam SVG.
 *
 * html-to-image menaruh seluruh kartu, fotonya juga, ke dalam satu SVG. Safari
 * (jadi juga semua peramban di iPhone) menggambar SVG itu sebelum foto di
 * dalamnya selesai dibuka, sehingga kartunya bisa kosong. Di sini fotonya
 * digambar langsung ke kanvas, di antara dua lapis html-to-image yang hanya
 * berisi bentuk dan tulisan: alasnya, lalu hiasan bertanda `data-atas`.
 *
 * Tanda di Kartu.jsx: `data-foto` = bingkai foto, `data-miring` = kotak yang
 * dimiringkan (derajat), `data-atas` = digambar di atas foto.
 */

const f = (teks, bawaan) => {
  const v = parseFloat(teks);
  return Number.isNaN(v) ? bawaan : /%/.test(teks) ? v / 100 : v;
};
const campur = (s) => [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s];
const skala = (n, geser = 0) => ({ m: [n, 0, 0, 0, n, 0, 0, 0, n], geser });
/** Filter CSS yang dipakai warna baju, sebagai matriks: Safari tidak punya ctx.filter. */
const FILTER = {
  brightness: (v) => skala(f(v, 1)),
  contrast: (v) => skala(f(v, 1), 127.5 * (1 - f(v, 1))),
  saturate: (v) => ({ m: campur(f(v, 1)), geser: 0 }),
  grayscale: (v) => ({ m: campur(1 - Math.min(1, f(v, 1))), geser: 0 }),
  sepia: (v) => {
    const s = 1 - Math.min(1, f(v, 1));
    return { m: [0.393 + 0.607 * s, 0.769 - 0.769 * s, 0.189 - 0.189 * s, 0.349 - 0.349 * s, 0.686 + 0.314 * s, 0.168 - 0.168 * s, 0.272 - 0.272 * s, 0.534 - 0.534 * s, 0.131 + 0.869 * s], geser: 0 };
  },
  'hue-rotate': (v) => {
    const r = (parseFloat(v) * (/rad/.test(v) ? 180 / Math.PI : 1) * Math.PI) / 180;
    const c = Math.cos(r);
    const s = Math.sin(r);
    return {
      m: [0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928, 0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283, 0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072],
      geser: 0,
    };
  },
};
export const bacaFilter = (css) => [...String(css || '').matchAll(/([a-z-]+)\(([^)]*)\)/g)].filter(([, n]) => FILTER[n]).map(([, n, v]) => FILTER[n](v));

/** Menerapkan filter ke `data` (RGBA) di tempat. */
export const warnai = (data, langkah) => {
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    let [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    for (const { m, geser } of langkah) {
      const j = (k) => Math.min(255, Math.max(0, m[k] * r + m[k + 1] * g + m[k + 2] * b + geser));
      [r, g, b] = [j(0), j(3), j(6)];
    }
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
  }
};

const kanvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
};

const muat = (src) => new Promise((ok, gagal) => {
  const img = new Image();
  img.onload = () => ok(img);
  img.onerror = () => gagal(new Error('gambar tidak bisa dibuka'));
  img.src = src;
});

/** <svg> wajah (bentuk saja, tanpa foto) sebagai gambar yang berdiri sendiri. */
const svgJadiGambar = (svg, w, h) => {
  const s = svg.cloneNode(true);
  s.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  s.setAttribute('width', w);
  s.setAttribute('height', h);
  s.removeAttribute('class');
  return muat(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(s))}`);
};

/** Satu bingkai foto, dengan sudut bulatnya, sebesar `n` kali di layar. */
const gambarFoto = async (foto, isi, n) => {
  const { width: w, height: h } = isi.kotak;
  const hasil = kanvas(w * n, h * n);
  const ctx = hasil.getContext('2d');
  ctx.scale(n, n);
  const r = Math.min(parseFloat(getComputedStyle(foto).borderTopLeftRadius) || 0, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.arcTo(w, 0, w, h, r);
  ctx.arcTo(w, h, 0, h, r);
  ctx.arcTo(0, h, 0, 0, r);
  ctx.arcTo(0, 0, w, 0, r);
  ctx.closePath();
  ctx.clip();
  for (const { el, x, y, lebar, tinggi } of isi.lapis) {
    if (el.tagName !== 'IMG') {
      ctx.drawImage(await svgJadiGambar(el, lebar, tinggi), x, y, lebar, tinggi);
      continue;
    }
    const langkah = bacaFilter(getComputedStyle(el).filter);
    if (!langkah.length) {
      ctx.drawImage(el, x, y, lebar, tinggi);
      continue;
    }
    const c = kanvas(w * n, h * n);
    const cx = c.getContext('2d', { willReadFrequently: true });
    cx.drawImage(el, x * n, y * n, lebar * n, tinggi * n);
    const px = cx.getImageData(0, 0, c.width, c.height);
    warnai(px.data, langkah);
    cx.putImageData(px, 0, 0);
    ctx.drawImage(c, 0, 0, w, h);
  }
  return hasil;
};

/** Letak semua lapis terhadap bingkainya, diukur saat kotak miringnya diluruskan sebentar. */
const ukur = (akar, fotos) => {
  const a = akar.getBoundingClientRect();
  const tengah = fotos.map((el) => {
    const r = el.getBoundingClientRect();
    return { x: (r.left + r.right) / 2 - a.left, y: (r.top + r.bottom) / 2 - a.top };
  });
  const miring = [...akar.querySelectorAll('[data-miring]')].map((el) => [el, el.style.transform]);
  miring.forEach(([el]) => { el.style.transform = 'none'; });
  const isi = fotos.map((el, i) => {
    const k = el.getBoundingClientRect();
    return {
      kotak: { width: k.width, height: k.height },
      tengah: tengah[i],
      sudut: ((Number(el.closest('[data-miring]')?.dataset.miring) || 0) * Math.PI) / 180,
      lapis: [...el.querySelectorAll('img, svg')].map((x) => {
        const r = x.getBoundingClientRect();
        return { el: x, x: r.left - k.left, y: r.top - k.top, lebar: r.width, tinggi: r.height };
      }),
    };
  });
  miring.forEach(([el, t]) => { el.style.transform = t; });
  return isi;
};

/** PNG dari kartu `akar`. Gagal dengan jelas kalau ada foto yang tidak termuat, daripada menyimpan kartu kosong. */
export async function kartuJadiBlob(akar, { pixelRatio = 2, backgroundColor } = {}) {
  const [{ toCanvas }] = await Promise.all([import('html-to-image'), document.fonts?.ready]);
  const fotos = [...akar.querySelectorAll('[data-foto]')];
  await Promise.all([...akar.querySelectorAll('[data-foto] img')].map(async (img) => {
    await img.decode().catch(() => null);
    if (!img.complete || !img.naturalWidth) throw new Error(`foto tidak termuat: ${img.src}`);
  }));
  const isi = ukur(akar, fotos);

  const diFoto = (n) => Boolean(n.parentElement?.closest?.('[data-foto]'));
  const atas = [...akar.querySelectorAll('[data-atas]')];
  const alas = await toCanvas(akar, { pixelRatio, backgroundColor, filter: (n) => !(n.nodeType === 1 && (diFoto(n) || n.hasAttribute('data-atas'))) });
  const ctx = alas.getContext('2d');
  for (let i = 0; i < fotos.length; i++) {
    const { kotak, tengah, sudut } = isi[i];
    const foto = await gambarFoto(fotos[i], isi[i], pixelRatio);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, tengah.x * pixelRatio, tengah.y * pixelRatio);
    ctx.rotate(sudut);
    ctx.drawImage(foto, -kotak.width / 2, -kotak.height / 2, kotak.width, kotak.height);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  if (atas.length) {
    const dulu = akar.style.visibility;
    akar.style.visibility = 'hidden';
    atas.forEach((el) => { el.style.visibility = 'visible'; });
    try {
      ctx.drawImage(await toCanvas(akar, { pixelRatio, filter: (n) => !(n.nodeType === 1 && diFoto(n)) }), 0, 0);
    } finally {
      akar.style.visibility = dulu;
      atas.forEach((el) => { el.style.visibility = ''; });
    }
  }
  return new Promise((ok, gagal) => { alas.toBlob((b) => (b ? ok(b) : gagal(new Error('gambar kosong'))), 'image/png'); });
}
