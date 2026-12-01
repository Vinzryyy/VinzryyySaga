// node compose.cjs '<json>': VRoid renders → Lemari layers on base_body's canvas (1240×1754)
//   { tag, garment, sleeves?, shoes?, behind?, patch = true, shoeMargin = 1.06,
//     legwear?: spec or [spec], spec = { color: '#rrggbb', top: <y px>, curve = 5, side = 'both' | 'L' | 'R' (as seen on screen),
//                                        stripes?: { color: '#rrggbb', period: <px> } (bands of `color` and stripes.color from the top) } }
// garment: the outfit in one render (no shoes or legwear); sleeves: the parts that follow the arms, on their own.
// Eli's arms (below the armpit) are in front of the garment, the bodice and the skirt alike, and the sleeves are on
// her arms, so the layer is: the garment with her arms cut out, then the sleeves.
// Writes <tag>_layer_dress.png (what hangs behind Eli, only outside her; legwear; the garment with Eli's arms cut out; the sleeves),
// <tag>_layer_shoes.png (each shoe scaled onto that foot) and <tag>_overlay.png.
// Paths in the JSON are relative to the working directory. Used by dresses.cjs.
const path = require('node:path');
const sharp = require('sharp');
const BASE = path.resolve(__dirname, '../../assets/lemari/base_body.png');
const AXIS = 583, ARM_TOP = 555;
const raw = async (f) => { const { data, info } = await sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: data, w: info.width, h: info.height }; };
const toPng = (img) => sharp(img.d, { raw: { width: img.w, height: img.h, channels: 4 } }).png().toBuffer();
const over = (dst, src) => {   // src over dst, both raw RGBA, in place on dst
  for (let i = 0; i < dst.d.length; i += 4) {
    const a = src.d[i + 3] / 255; if (!a) continue;
    const b = dst.d[i + 3] / 255, o = a + b * (1 - a);
    for (let k = 0; k < 3; k++) dst.d[i + k] = Math.round((src.d[i + k] * a + dst.d[i + k] * b * (1 - a)) / o);
    dst.d[i + 3] = Math.round(o * 255);
  }
};
(async () => {
  const cfg = { patch: true, shoeMargin: 1.06, ...JSON.parse(process.argv[2]) };
  const base = await raw(BASE); const { w, h } = base; const A = (x, y) => base.d[(y * w + x) * 4 + 3];
  const lum = (d, i) => (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
  // Eli's tube top and shorts: dark grey, inside their boxes (the hair is outside them)
  const isClothes = (x, y) => { const i = (y * w + x) * 4, d = base.d; const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
    const inBox = (x >= 470 && x <= 700 && y >= 440 && y <= 560) || (x >= 485 && x <= 685 && y >= 430 && y < 440) || (x >= 420 && x <= 745 && y >= 670 && y <= 880);   // the top's upper edge reaches y 436 in the middle
    return inBox && d[i + 3] > 200 && mx < 120 && mx - mn < 30; };
  // arms below the armpit: flood fill from each hand
  const arm = new Uint8Array(w * h);
  for (const [sx, sy] of [[340, 900], [822, 900]]) {
    const st = [[sx, sy]];
    while (st.length) {
      const [x, y] = st.pop(); const i = y * w + x;
      if (x < 0 || x >= w || y < ARM_TOP || y >= h || arm[i] || A(x, y) < 8) continue;
      arm[i] = 1; st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
  }
  const layer = { d: Buffer.alloc(w * h * 4), w, h };
  // behind: parts that hang behind Eli (wings, a tail): kept only where she isn't
  if (cfg.behind) {
    const bh = await raw(cfg.behind);
    for (let i = 0; i < w * h; i++) bh.d[i * 4 + 3] = Math.round(bh.d[i * 4 + 3] * (1 - base.d[i * 4 + 3] / 255));
    over(layer, bh);
  }
  // legwear: Eli's own legs, recoloured with their shading kept
  const specs = cfg.legwear ? [].concat(cfg.legwear) : [];
  const ls = []; for (let y = 862; y < h; y += 3) for (let x = 400; x < 767; x += 3) { const i = (y * w + x) * 4; if (base.d[i + 3] > 250) ls.push(lum(base.d, i)); }
  ls.sort((a, b) => a - b); const L0 = ls[Math.floor(ls.length * 0.6)] * 1.04;
  const rgb = (c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16));
  for (const { color, top, curve = 5, side = 'both', stripes } of specs) {
    const t = rgb(color), t2 = stripes && rgb(stripes.color), half = stripes && stripes.period / 2;
    const xa = side === 'R' ? AXIS : 400, xb = side === 'L' ? AXIS : 767;
    const legs = [];   // spans of the legs at the top row
    { let s = -1; for (let x = xa; x <= xb; x++) { const on = x < xb && A(x, top) > 128; if (on && s < 0) s = x; if (!on && s >= 0) { legs.push([s, x - 1]); s = -1; } } }
    const bulge = (x) => { for (const [a, b] of legs) if (x >= a - 6 && x <= b + 6) { const u = Math.max(-1, Math.min(1, (2 * x - a - b) / (b - a))); return curve * (1 - u * u); } return 0; };
    let n = 0;
    for (let y = top - 1; y < h; y++) for (let x = xa; x < xb; x++) {
      const i = (y * w + x) * 4; if (base.d[i + 3] < 8 || isClothes(x, y)) continue;
      const tt = top + bulge(x); if (y < tt) continue;
      let shade = Math.min(1.08, lum(base.d, i) / L0);
      if (y - tt < 2.5) shade *= 0.86;   // the band at the top edge
      let c = t;
      if (stripes) {   // 4 sub-rows, so the stripe edges are smooth
        c = [0, 0, 0];
        for (const dy of [0.125, 0.375, 0.625, 0.875]) { const band = Math.floor((y + dy - tt) / half) % 2 ? t2 : t; for (let k = 0; k < 3; k++) c[k] += band[k] / 4; }
      }
      for (let k = 0; k < 3; k++) layer.d[i + k] = Math.min(255, Math.round(c[k] * shade));
      layer.d[i + 3] = base.d[i + 3]; n++;
    }
    console.log('legwear', side, 'pixels', n, 'legs at top', JSON.stringify(legs), 'L0', L0.toFixed(3));
  }
  // the garment with Eli's arms cut out, then the gap patch; the sleeves go on top after it. The garment render is
  // whole, so where a sleeve meets the bodice nothing shows through; a sleeve's own render puts back what lies on her
  // arm (a cuff, a bracelet) even where the VRoid wrist was inside the skirt.
  const garment = await raw(cfg.garment);
  const sl = cfg.sleeves ? await raw(cfg.sleeves) : null;
  const smooth = (a) => Math.min(1, Math.max(0, (a - 0.5) / 0.5));
  for (let i = ARM_TOP * w; i < w * h; i++) if (arm[i]) garment.d[i * 4 + 3] = Math.round(garment.d[i * 4 + 3] * (1 - smooth(base.d[i * 4 + 3] / 255)));
  if (cfg.patch) {   // tube top above a low neckline's edges: Eli's skin, mirrored about the top's upper edge
    let patched = 0;
    for (let x = 470; x <= 700; x++) {
      let top = -1; for (let y = 420; y < 520; y++) if (isClothes(x, y)) { top = y; break; }
      if (top < 0) continue;
      for (let y = top - 2; y < top + 40; y++) {
        const i = (y * w + x) * 4; if (garment.d[i + 3] > 230) continue;
        if (![-2, -1, 0, 1, 2].some((dx) => [-2, -1, 0, 1, 2].some((dy) => isClothes(x + dx, y + dy)))) continue;
        const j = ((2 * (top - 3) - y) * w + x) * 4, a = garment.d[i + 3] / 255;
        for (let k = 0; k < 3; k++) garment.d[i + k] = Math.round(garment.d[i + k] * a + base.d[j + k] * (1 - a));
        garment.d[i + 3] = 255; patched++;
      }
    }
    console.log('tube top pixels covered with skin:', patched);
  }
  over(layer, garment);
  if (sl) over(layer, sl);
  await sharp(await toPng(layer)).toFile(`${cfg.tag}_layer_dress.png`);
  // what still shows: Eli's tube top/shorts, and her arm where a sleeve carries on below it (inside the sleeve)
  let topShow = 0, shortsShow = 0, inSleeve = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; const covered = layer.d[i * 4 + 3] >= 128;
    if (!covered && isClothes(x, y)) (y < 600 ? topShow++ : shortsShow++);
    if (!covered && sl && arm[i] && y < 845 && base.d[i * 4 + 3] > 200) {
      for (let yy = y + 4; yy < Math.min(h, y + 120); yy++) if (sl.d[(yy * w + x) * 4 + 3] >= 200) { inSleeve++; break; }
    }
  }
  console.log(`still showing: tube top ${topShow}, shorts ${shortsShow}, arm inside a sleeve ${inSleeve} px`);
  const layers = [{ input: BASE }, { input: `${cfg.tag}_layer_dress.png` }];
  if (cfg.shoes) {
    const shoes = await raw(cfg.shoes);
    const box = (img, side, yMin) => { let x0 = w, x1 = -1, y0 = h, y1 = -1;
      for (let y = yMin; y < h; y++) for (let x = 0; x < w; x++) {
        if ((side < 0) !== (x < AXIS) || img.d[(y * w + x) * 4 + 3] < 128) continue;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      return { x0, x1, y0, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 }; };
    const parts = [];
    for (const side of [-1, 1]) {
      const foot = box(base, side, 1490), shoe = box(shoes, side, 0);
      const k = (foot.w / shoe.w) * cfg.shoeMargin, sw = Math.round(shoe.w * k), sh = Math.round(shoe.h * k);
      const left = Math.round((foot.x0 + foot.x1) / 2 - sw / 2), top = Math.round(foot.y1 + 3 - sh);
      console.log(side < 0 ? 'left ' : 'right', 'shoe scale', k.toFixed(3), 'box', `${left},${top} ${sw}x${sh}`);
      parts.push({ input: await sharp(cfg.shoes).extract({ left: shoe.x0, top: shoe.y0, width: shoe.w, height: shoe.h }).resize(sw, sh).png().toBuffer(), left, top });
    }
    await sharp({ create: { width: w, height: h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(parts).png().toFile(`${cfg.tag}_layer_shoes.png`);
    layers.push({ input: `${cfg.tag}_layer_shoes.png` });
  }
  await sharp({ create: { width: w, height: h, channels: 4, background: '#ffffff' } }).composite(layers).png().toFile(`${cfg.tag}_overlay.png`);
  console.log('wrote', `${cfg.tag}_overlay.png`);
})();
