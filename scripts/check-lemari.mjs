#!/usr/bin/env node
/**
 * Lemari Eli: check the clothes before they go live.
 *
 *   npm run check-lemari                       every item; report in .lemari-check/index.html
 *   npm run check-lemari -- --only <id>,<id>   findings about these items, and a preview of each
 *   npm run check-lemari -- --ci               no report; fails on any finding not yet decided (CI)
 *   npm run check-lemari -- --ok <key> "<why>"     a person looked: fine as drawn
 *   npm run check-lemari -- --todo <key> "<why>"   a known problem, to fix later
 *   npm run check-lemari -- --dir <folder>          layers built elsewhere (same names as full/)
 *
 * It reads the built layers (public/minigames/lemari/full: run
 * npm run build-lemari first) and the wardrobe data. Each item is checked
 * against Eli's base and against every item it can be worn with, by the
 * game's own rules (wearItem) and layer order (layerOrder), so a new rule or
 * a new order is checked too. One fault needs a person: whether what covers
 * her neck is the front of a collar (fine) or the inside of its back (not),
 * so every garment over her neck waits for a look at its zoomed neck.
 *
 * A finding stays open, and CI fails, until the drawing is fixed or the
 * finding is recorded in scripts/lemari-check/accepted.json with a reason.
 * A neck record keeps a fingerprint of the pixels looked at: when the drawing
 * changes there, it is looked at again. See docs/lemari-eli.md (Pemeriksaan).
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { BACK_SUFFIX, BASE_LAYERS, DEFAULT_BG, LEMARI_ITEMS } from '../src/data/lemari.js';
import { colourFile, layerOrder, layersFor, shoeFile, wearItem } from '../src/lib/lemari.js';
import * as C from './lemari-check/core.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argDir = process.argv.includes('--dir') ? process.argv[process.argv.indexOf('--dir') + 1] : null;
// --dir <folder>: check layers built somewhere else (same file names as full/).
const FULL = argDir ? resolve(argDir) : resolve(ROOT, 'public/minigames/lemari/full');
const ACCEPTED = resolve(ROOT, 'scripts/lemari-check/accepted.json');
const OUT = resolve(ROOT, '.lemari-check');

const { W, H, N, LIMITS } = C;
const CLOTHES = ['dress', 'top', 'bottom', 'outer', 'legs', 'shoes'];
const NECK_BOX = [480, 290, 206, 160];
const byId = new Map(LEMARI_ITEMS.map((i) => [i.id, i]));
// Whether slot a is drawn over slot b when `outfit` is worn (a dress can put the shoes under it).
const above = (outfit, a, b) => layerOrder(outfit).indexOf(a) > layerOrder(outfit).indexOf(b);

// ── Arguments ─────────────────────────────────────────────────────────
const argv = process.argv.slice(2);
const flag = (name) => argv.includes(name);
const value = (name) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined);
const recording = flag('--ok') ? 'ok' : flag('--todo') ? 'todo' : null;
const ci = flag('--ci');
let only = value('--only') ? new Set(value('--only').split(',').map((s) => s.trim()).filter(Boolean)) : null;
if (recording) {
  const key = value(`--${recording}`);
  const why = argv[argv.indexOf(`--${recording}`) + 2];
  if (!key || !why) fail(`Pakai: npm run check-lemari -- --${recording} <kunci> "<alasan>"`);
  only = new Set(key.slice(key.indexOf(':') + 1).split('+').filter((id) => id !== '*'));
}
for (const id of only || []) if (!byId.has(id)) fail(`Item tidak dikenal: ${id}`);
const involved = (ids) => !only || ids.some((id) => only.has(id));

function fail(message) {
  console.error(message);
  process.exit(2);
}

// ── Loading ───────────────────────────────────────────────────────────
const load = async (file) => {
  const path = resolve(FULL, `${file}.webp`);
  if (!existsSync(path)) fail(`Belum di-build: ${relative(ROOT, path)} (jalankan npm run build-lemari)`);
  const { data, info } = await sharp(path).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.width !== W || info.height !== H) fail(`${file}: ${info.width}×${info.height}, harus ${W}×${H} seperti base_body`);
  return data;
};

const accepted = existsSync(ACCEPTED) ? JSON.parse(readFileSync(ACCEPTED, 'utf8')) : {};

// ── Checks ────────────────────────────────────────────────────────────
const started = Date.now();
const base = await load(BASE_LAYERS.body);
const regions = C.baseRegions(base);
C.assertRegions(regions);
const tubeIn = C.erode(regions.tube, 2);
const shortsIn = C.erode(regions.shorts, 2);
const legsNear = C.dilate(regions.legs, 3);
const socksRoom = C.dilate(regions.legs, 4);

const findings = [];
const add = (f) => findings.push({ ...f, mark: f.mark ? C.pixels(f.mark) : null });
const name = (id) => byId.get(id)?.name || id;
const kept = { dress: new Map(), bottom: new Map(), shoes: new Map(), top: new Map(), outer: new Map() };
const needPairs = !only || [...only].some((id) => kept[byId.get(id).slot]);
let layers = 0;

for (const item of LEMARI_ITEMS) {
  if (item.slot === 'bg') continue;
  const pairable = Boolean(kept[item.slot]);
  if (!involved([item.id]) && !(needPairs && pairable)) continue;
  const rgba = await load(item.file);
  layers++;
  const alpha = C.alphaOf(rgba);
  if (pairable) kept[item.slot].set(item.id, alpha);
  if (!involved([item.id])) continue;
  const outfit = { [item.slot]: item.id };
  const on = { items: [item.id], outfit };

  if (['dress', 'top', 'outer'].includes(item.slot)) {
    const { share, mark } = C.neckCover(alpha, regions);
    if (share >= LIMITS.neckCover) {
      add({ ...on, key: `neck:${item.id}`, check: 'neck', level: 'review', box: NECK_BOX, zoom: 2.4, mark, hash: C.fingerprint(rgba, NECK_BOX),
        text: `Cek leher: ${name(item.id)} menutupi ${Math.round(share * 100)}% leher dan dada atas Eli (diwarnai). Yang boleh menutupi hanya bagian depan kerah (kerah tinggi, choker, pita). Bagian dalam kerah belakang tidak boleh terlihat di depan leher: potong dengan scripts/lemari-neck.mjs.` });
    }
  }
  if (['dress', 'top'].includes(item.slot)) {
    const r = C.baseShows(alpha, tubeIn);
    if (r.open > LIMITS.baseShow || r.sheer > LIMITS.baseSheer) {
      add({ ...on, key: `tube:${item.id}`, check: 'tube', level: 'problem', box: [460, 380, 250, 220], zoom: 1.6, mark: r.mark,
        text: `Tube top hitam bawaan Eli kelihatan di bawah ${name(item.id)}: ${r.open} piksel terbuka${r.sheer ? `, ${r.sheer} tembus` : ''}.` });
    }
  }
  if (['dress', 'bottom'].includes(item.slot)) {
    const r = C.baseShows(alpha, shortsIn);
    if (r.open > LIMITS.baseShow || r.sheer > LIMITS.baseSheer) {
      add({ ...on, key: `shorts:${item.id}`, check: 'shorts', level: 'problem', box: [390, 670, 400, 270], zoom: 1.2, mark: r.mark,
        text: `Celana pendek hitam bawaan Eli kelihatan di bawah ${name(item.id)}: ${r.open} piksel terbuka${r.sheer ? `, ${r.sheer} tembus` : ''}.` });
    }
  }
  // The part that hangs behind Eli is a drawing of its own, with the same faults to look for.
  const parts = [[item.id, name(item.id), alpha]];
  if (item.belakang) {
    parts.push([`${item.id}${BACK_SUFFIX}`, `bagian belakang ${name(item.id)}`, C.alphaOf(await load(`${item.file}${BACK_SUFFIX}`))]);
    layers++;
  }
  if (CLOTHES.includes(item.slot)) {
    for (const [id, nama, a] of parts) {
      const s = C.specks(a);
      if (s.n) add({ ...on, key: `specks:${id}`, check: 'specks', level: 'problem', mark: s.mark, grow: 6, text: `${s.n} titik nyasar jauh dari ${nama} (diwarnai): hapus dari file.` });
      const c = C.cracks(a);
      if (c.n) add({ ...on, key: `cracks:${id}`, check: 'cracks', level: 'problem', mark: c.mark, grow: 3, text: `${c.n} garis celah tipis di dalam ${nama} (diwarnai): kulit atau latar tembus di sambungan.` });
    }
    const box = C.bboxOf(alpha);
    const dx = box ? Math.round((box[0] + box[2]) / 2 - C.AXIS) : 0;
    if (Math.abs(dx) > LIMITS.centre) {
      add({ ...on, key: `centre:${item.id}`, check: 'centre', level: 'problem', text: `${name(item.id)} bergeser ${dx > 0 ? 'ke kanan' : 'ke kiri'} ${Math.abs(dx)} px dari garis tengah tubuh Eli. Kalau desainnya memang tidak simetris, catat sebagai ok.` });
    }
  }
  if (item.slot !== 'accHand' && item.slot !== 'accHead' && item.slot !== 'accNeck') {
    for (const [id, nama, a] of parts) {
      const h = C.haze(a);
      if (h.n > LIMITS.haze) add({ ...on, key: `haze:${id}`, check: 'haze', level: 'problem', mark: h.mark, grow: 2, text: `${h.n} piksel hampir transparan di luar ${nama} (diwarnai): sisa latar atau kuas lembut. Bersihkan sebelum dipakai.` });
    }
  }
  if (item.slot === 'shoes') {
    for (const f of C.shoeFit(alpha, regions)) {
      const off = f.missing ? 'tidak ada' : Math.abs(f.dx) > LIMITS.footShift ? `bergeser ${f.dx} px` : f.below < -LIMITS.soleAbove ? `berakhir ${-f.below} px di atas telapak (jari kaki Eli keluar)` : f.below > LIMITS.soleBelow ? `turun ${f.below} px di bawah telapak` : null;
      if (off) add({ ...on, key: `foot:${item.id}`, check: 'foot', level: 'problem', box: [420, 1440, 340, 314], zoom: 1.2, mark: regions.feet, text: `${name(item.id)}: sepatu ${f.side} ${off} dari kaki Eli (kaki diwarnai).` });
    }
  }
  if (item.slot === 'legs') {
    const s = C.socksFit(alpha, regions, socksRoom);
    if (s.off > LIMITS.socksOff) add({ ...on, key: `socks:${item.id}`, check: 'socks', level: 'problem', mark: s.mark, grow: 1, text: `${name(item.id)} keluar dari kaki Eli di ${s.off} piksel (diwarnai).` });
  }
  for (const colour of (item.colorways || []).slice(1)) {
    const other = C.alphaOf(await load(colourFile(item, colour)));
    layers++;
    const d = C.shapeDiff(alpha, other);
    if (d.n > LIMITS.colour) {
      add({ ...on, key: `colour:${item.id}~${colour}`, check: 'colour', level: 'problem', outfit: { ...outfit, tints: { [item.slot]: colour } }, mark: d.mark, grow: 1,
        text: `${name(item.id)} warna ${colour} bentuknya beda dari warna pertamanya di ${d.n} piksel (diwarnai): setiap warna harus render yang sama.` });
    }
  }
}

// Pairs: shoes against what they can be worn with, in the game's order.
const together = (a, b) => {
  const o = wearItem(wearItem({ bg: DEFAULT_BG }, byId.get(a)), byId.get(b));
  return o[byId.get(a).slot] === a && o[byId.get(b).slot] === b;
};
let pairs = 0;
const LEGS_BOX = [390, 860, 400, 894];
const hems = new Map([...kept.dress].map(([id, alpha]) => [id, C.skirtHem(alpha, legsNear)]));
for (const [shoeId, shoe] of kept.shoes) {
  for (const [dressId, dress] of kept.dress) {
    if (!involved([shoeId, dressId]) || !together(dressId, shoeId)) continue;
    pairs++;
    const outfit = { dress: dressId, shoes: shoeId };
    if (above(outfit, 'shoes', 'dress')) {
      const r = C.shoesOverSkirt(shoe, dress, hems.get(dressId));
      if (r.n > LIMITS.pair) add({ items: [dressId, shoeId], outfit, key: `skirt:${dressId}+${shoeId}`, check: 'skirt', level: 'problem', box: LEGS_BOX, zoom: 0.55, mark: r.mark,
        text: `${name(shoeId)} tergambar di atas rok ${name(dressId)} (${r.n} piksel). Pilihannya: sepatu digambar di bawah dress ini (shoesUnder, seperti Kinjirareta), dress ini hanya dipakai dengan sepatu tertentu atau tanpa sepatu (onlyShoes, seperti yukata), atau sepatunya digambar ulang.` });
    } else {
      // Under the dress: its skirt may cover the top of a boot, but nothing may cover the shoes below its hem.
      const r = C.shoesHidden(shoe, dress, hems.get(dressId));
      if (r.n > LIMITS.pair) add({ items: [dressId, shoeId], outfit, key: `hidden:${dressId}+${shoeId}`, check: 'hidden', level: 'problem', box: LEGS_BOX, zoom: 0.55, mark: r.mark,
        text: `${name(shoeId)} tertutup ${name(dressId)} di bawah ujung roknya (${r.n} piksel), misalnya oleh stoking yang menempel di gambar dress.` });
    }
  }
  for (const [bottomId, bottom] of kept.bottom) {
    if (!involved([shoeId, bottomId]) || !together(bottomId, shoeId)) continue;
    pairs++;
    const outfit = { bottom: bottomId, shoes: shoeId };
    if (above(outfit, 'bottom', 'shoes')) {
      const file = shoeFile(byId.get(shoeId), bottomId);
      const r = C.bootsPeek(file === byId.get(shoeId).file ? shoe : C.alphaOf(await load(file)), bottom);
      if (r.n > LIMITS.pair) add({ items: [bottomId, shoeId], outfit, key: `peek:${bottomId}+${shoeId}`, check: 'peek', level: 'problem', box: LEGS_BOX, zoom: 0.55, mark: r.mark,
        text: `${name(shoeId)} keluar dari samping ${name(bottomId)} (${r.n} piksel): kaki celananya lebih sempit dari batang sepatu.` });
    } else {
      const r = C.shoesHidden(bottom, shoe);
      if (r.n > LIMITS.pair) add({ items: [bottomId, shoeId], outfit, key: `over:${bottomId}+${shoeId}`, check: 'over', level: 'problem', box: LEGS_BOX, zoom: 0.55, mark: r.mark,
        text: `${name(shoeId)} tergambar di atas ${name(bottomId)} (${r.n} piksel): celana seharusnya menutupi sepatu.` });
    }
  }
}

// A Luaran must cover the sleeves and shoulders of what is worn under it.
for (const [outerId, outer] of kept.outer) {
  for (const [id, garment] of [...kept.dress, ...kept.top]) {
    if (!involved([outerId, id]) || !together(id, outerId)) continue;
    pairs++;
    const r = C.sleevesPeek(garment, outer);
    if (r.n > LIMITS.sleeve) add({ items: [id, outerId], outfit: { [byId.get(id).slot]: id, outer: outerId }, key: `sleeve:${id}+${outerId}`, check: 'sleeve', level: 'problem', box: [360, 330, 450, 330], zoom: 1, mark: r.mark,
      text: `Lengan atau bahu ${name(id)} menyembul dari ${name(outerId)} (${r.n} piksel). Tandai bajunya noOuter, atau longgarkan luarannya.` });
  }
}

// ── Decisions ─────────────────────────────────────────────────────────
const matchKey = (entryKey, key) => {
  if (entryKey === key) return true;
  if (!entryKey.endsWith('+*')) return false;
  return key.startsWith(entryKey.slice(0, -1));
};
const decisionFor = (f) => {
  const entryKey = Object.keys(accepted).find((k) => matchKey(k, f.key));
  if (!entryKey) return null;
  const entry = accepted[entryKey];
  if (f.hash && entry.hash && entry.hash !== f.hash) return { ...entry, entryKey, changed: true };
  return { ...entry, entryKey };
};
for (const f of findings) f.decision = decisionFor(f);

if (recording) {
  const key = value(`--${recording}`);
  const why = argv[argv.indexOf(`--${recording}`) + 2];
  const hits = findings.filter((f) => matchKey(key, f.key));
  if (!hits.length) fail(`Tidak ada temuan dengan kunci ${key}. Kunci yang ada untuk item ini:\n${findings.map((f) => `  ${f.key}`).join('\n') || '  (tidak ada)'}`);
  const entry = { status: recording, why, ...(hits.length === 1 && hits[0].hash ? { hash: hits[0].hash } : {}) };
  const next = { ...accepted, [key]: entry };
  writeFileSync(ACCEPTED, `${JSON.stringify(Object.fromEntries(Object.entries(next).sort(([a], [b]) => a.localeCompare(b))), null, 2)}\n`);
  console.log(`Dicatat (${recording}): ${key} — ${why}`);
  process.exit(0);
}

if (flag('--json')) {
  console.log(JSON.stringify(findings.map(({ mark, outfit, box, zoom, grow, ...f }) => f), null, 2));
  process.exit(0);
}

const open = findings.filter((f) => !f.decision || f.decision.changed);
const todo = findings.filter((f) => f.decision?.status === 'todo' && !f.decision.changed);
const ok = findings.filter((f) => f.decision?.status === 'ok' && !f.decision.changed);
const unused = only ? [] : Object.keys(accepted).filter((k) => !findings.some((f) => matchKey(k, f.key)));

// ── Summary ───────────────────────────────────────────────────────────
const seconds = ((Date.now() - started) / 1000).toFixed(1);
console.log(`Lemari Eli: ${layers} layer, ${pairs} pasangan diperiksa${only ? ` (hanya ${[...only].join(', ')})` : ''} dalam ${seconds} detik.`);
if (open.length) {
  console.log(`\n✗ ${open.length} perlu dicek:`);
  for (const f of open) console.log(`  ${f.key}${f.decision?.changed ? ' (gambarnya berubah sejak dicek)' : ''}\n    ${f.text}`);
}
if (todo.length) {
  console.log(`\n• ${todo.length} masalah lama, belum diperbaiki:`);
  for (const f of todo) console.log(`  ${f.key}: ${f.decision.why}`);
}
if (ok.length) console.log(`\n✓ ${ok.length} sudah dicek dan ok.`);
if (unused.length) console.log(`\nCatatan di accepted.json yang tidak terpakai lagi (bisa dihapus): ${unused.join(', ')}`);
if (!open.length) console.log('\nSemua beres: tidak ada temuan yang belum diputuskan.');

// ── Report ────────────────────────────────────────────────────────────
if (!ci) {
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(resolve(OUT, 'img'), { recursive: true });
  const bgFile = byId.get(DEFAULT_BG)?.file;
  // The marked pixels with room around them (at least 300 px square), or Eli's whole figure.
  const around = (mark) => {
    if (!mark?.length) return [250, 220, 740, 1534];
    let [x0, y0, x1, y1] = [W, H, 0, 0];
    for (const i of mark) {
      const x = i % W;
      const y = (i - x) / W;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const w = Math.min(W, Math.max(300, x1 - x0 + 120));
    const h = Math.min(H, Math.max(300, y1 - y0 + 120));
    const left = Math.round(Math.min(W - w, Math.max(0, cx - w / 2)));
    const top = Math.round(Math.min(H - h, Math.max(0, cy - h / 2)));
    return [left, top, Math.round(w), Math.round(h)];
  };
  const picture = async (outfit, { box, zoom, mark, grow = 0, file }) => {
    const files = layersFor({ bg: DEFAULT_BG, ...outfit }).map((l) => l.file).filter((f) => f !== bgFile);
    const parts = files.map((f) => ({ input: resolve(FULL, `${f}.webp`) }));
    if (mark?.length) {
      const over = Buffer.alloc(N * 4);
      for (const i of mark) {
        const x = i % W;
        const y = (i - x) / W;
        for (let dy = -grow; dy <= grow; dy++) {
          for (let dx = -grow; dx <= grow; dx++) {
            const xx = x + dx;
            const yy = y + dy;
            if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
            const j = (yy * W + xx) * 4;
            over[j] = 255;
            over[j + 1] = 0;
            over[j + 2] = 170;
            over[j + 3] = 150;
          }
        }
      }
      parts.push({ input: await sharp(over, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer() });
    }
    const flat = await sharp({ create: { width: W, height: H, channels: 4, background: '#b9c3d1' } }).composite(parts).png().toBuffer();
    const [x, y, w, h] = box || around(mark);
    const scale = zoom || Math.min(2, 520 / h);
    await sharp(flat).extract({ left: x, top: y, width: w, height: h }).resize(Math.round(w * scale), Math.round(h * scale), { kernel: scale > 1 ? 'nearest' : 'lanczos3' }).png().toFile(resolve(OUT, 'img', file));
    return `img/${file}`;
  };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let n = 0;
  const card = async (f) => {
    const shot = (mark) => picture(f.outfit, { box: f.box, zoom: f.zoom, mark, grow: f.grow, file: `${++n}.png` });
    // A neck is judged on the drawing itself, so it comes first, uncoloured.
    const imgs = f.check === 'neck' ? [await shot(null), await shot(f.mark)] : [await shot(f.mark)];
    const img = imgs.join('" alt=""><img src="');
    const note = f.decision ? `<p class="why">${f.decision.changed ? 'Gambarnya berubah sejak dicek. Catatan lama: ' : ''}${esc(f.decision.why)}</p>` : '';
    const cmd = f.decision && !f.decision.changed ? '' : `<code>npm run check-lemari -- --ok ${esc(f.key)} "alasan"</code>`;
    return `<figure class="${f.level}"><div class="row"><img src="${img}" alt=""></div><figcaption><b>${esc(f.key)}</b><p>${esc(f.text)}</p>${note}${cmd}</figcaption></figure>`;
  };
  const cards = async (list) => {
    const out = [];
    for (const f of list) out.push(await card(f));
    return out.join('');
  };
  const section = async (title, list, intro = '') => (list.length ? `<h2>${title} (${list.length})</h2>${intro}<div class="grid">${await cards(list)}</div>` : '');
  let previews = '';
  if (only) {
    const PARTNERS = {
      dress: ['shoes-boots-selutut-hitam', 'shoes-boots-tali-putih', 'shoes-sneakers-hightop'].map((id) => ({ shoes: id })),
      top: ['bottom-jins-cutbray', 'bottom-rok-lipit-hitam'].map((id) => ({ bottom: id })),
      outer: [{ top: 'top-kaos-hitam', bottom: 'bottom-jins-cutbray' }],
      bottom: ['shoes-boots-selutut-hitam', 'shoes-boots-tali-putih', 'shoes-sneakers-hightop'].map((id) => ({ shoes: id, top: 'top-kaos-hitam' })),
      shoes: ['bottom-jins-cutbray', 'bottom-jogger-abu', 'bottom-rok-lipit-hitam'].map((id) => ({ bottom: id, top: 'top-kaos-hitam' })),
      legs: [{ shoes: 'shoes-mary-jane-hitam', bottom: 'bottom-rok-lipit-hitam' }],
    };
    const rows = [];
    for (const id of only) {
      const item = byId.get(id);
      const looks = [{ [item.slot]: id }, ...(PARTNERS[item.slot] || []).filter((o) => Object.values(o).every((p) => byId.has(p))).map((o) => ({ ...o, [item.slot]: id }))];
      const imgs = [];
      for (const look of looks) {
        let o = { bg: DEFAULT_BG };
        for (const pid of Object.values(look)) o = wearItem(o, byId.get(pid));
        // A partner the rules take off (shoes with the yukata) would only repeat the first picture.
        if (Object.values(look).some((pid) => o[byId.get(pid).slot] !== pid)) continue;
        imgs.push(await picture(o, { box: [300, 250, 640, 1504], zoom: 0.4, file: `${++n}.png` }));
      }
      if (['dress', 'top', 'outer'].includes(item.slot)) imgs.push(await picture({ [item.slot]: id }, { box: NECK_BOX, zoom: 2.4, file: `${++n}.png` }));
      rows.push(`<h3>${esc(item.name)} <small>${esc(id)}</small></h3><div class="row">${imgs.map((src) => `<img src="${src}" alt="">`).join('')}</div>`);
    }
    previews = `<h2>Pratinjau</h2><p>Item dipakai sendiri, dengan beberapa pasangan, dan lehernya diperbesar. Lihat di ukuran penuh sebelum dipakai.</p>${rows.join('')}`;
  }
  const html = `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>Pemeriksaan Lemari Eli</title><style>
body{font:15px/1.5 system-ui,sans-serif;margin:24px;color:#222;background:#f4f1ec}h1{margin:0 0 4px}h2{margin-top:32px;border-bottom:2px solid #ddd}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(420px,1fr));gap:16px}figure{margin:0;background:#fff;border-radius:10px;padding:10px;border-left:6px solid #c33}
figure.review{border-left-color:#e0a100}figure img{max-width:100%;display:block;margin:0 auto 8px;image-rendering:pixelated}figure .row img{max-width:calc(50% - 5px);margin:0 0 8px}figure .row img:only-child{max-width:100%;margin:0 auto 8px}figcaption p{margin:4px 0}
.why{color:#555;font-style:italic}code{display:block;background:#f0f0f0;padding:4px 6px;border-radius:4px;font-size:12px;overflow-x:auto}
.ok figure{border-left-color:#3a9a4a}.row{display:flex;gap:10px;flex-wrap:wrap;align-items:flex-start}.row img{background:#fff;border-radius:8px;image-rendering:pixelated}small{color:#777}
</style></head><body><h1>Pemeriksaan Lemari Eli</h1><p>${layers} layer dan ${pairs} pasangan diperiksa, ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}. Warna magenta di gambar = bagian yang bermasalah atau yang perlu dilihat.</p>
${open.length ? '' : '<p><b>Semua beres:</b> tidak ada temuan yang belum diputuskan.</p>'}
${await section('Perlu dicek', open, '<p>Perbaiki gambarnya, atau kalau memang benar seperti itu, catat dengan perintah di bawah setiap kartu (alasannya ditulis). Kuning = perlu dilihat orang (leher). Merah = kemungkinan besar salah.</p>')}
${previews}
${await section('Masalah lama, belum diperbaiki', todo)}
${ok.length ? `<details class="ok"><summary><h2 style="display:inline">Sudah dicek dan ok (${ok.length})</h2></summary><div class="grid">${await cards(ok)}</div></details>` : ''}
</body></html>`;
  writeFileSync(resolve(OUT, 'index.html'), html);
  console.log(`\nLaporan: ${relative(process.cwd(), resolve(OUT, 'index.html'))}`);
  if (flag('--open') && process.platform === 'darwin') execFileSync('open', [resolve(OUT, 'index.html')]);
}

process.exit(open.length ? 1 : 0);
