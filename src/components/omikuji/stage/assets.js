/**
 * Loads the stage's pictures and meshes. Everything was made for this page:
 * the pictures were rendered in Blender (one eye, one picture per layer), the
 * meshes carry their light baked in. Arme's frames are the site's own stickers.
 */

import { BufferAttribute, BufferGeometry, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, Texture } from 'three';

const FILES = import.meta.glob(['../../../assets/omikuji/*.{webp,bin}', '../../../assets/omikuji/figure/*.webp'], { eager: true, query: '?url', import: 'default' });
export const urlOf = (name) => FILES[`../../../assets/omikuji/${name}`];

const TRIES = 2;

export const image = async (url) => {
  for (let i = 0; ; i++) {
    const im = new Image();
    im.decoding = 'async';
    try {
      await new Promise((ok, no) => {
        im.onload = ok;
        im.onerror = no;
        im.src = url;
      });
      await im.decode?.().catch(() => {});
      return im;
    } catch (e) {
      if (i + 1 >= TRIES) throw new Error(`omikuji: ${url}`, { cause: e });
    }
  }
};

/** Pictures hold finished screen colours, so nothing converts them. */
export async function picture(name, { alpha = false, aniso = 1 } = {}) {
  const t = new Texture(await image(urlOf(`${name}.webp`)));
  t.colorSpace = NoColorSpace;
  t.premultiplyAlpha = alpha;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}

/**
 * A mesh file: "KIOS", header length, JSON header, then the arrays. Per part:
 * position (int16 × scale), normal (int8), uv (uint16), four bytes of colour
 * (or rough / metal / gloss for baked parts) and the index.
 */
export async function meshes(name) {
  const r = await fetch(urlOf(`${name}.bin`));
  if (!r.ok) throw new Error(`omikuji: ${name}.bin ${r.status}`);
  const buf = await r.arrayBuffer();
  const n = new DataView(buf).getUint32(4, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n)));
  const base = 8 + n;
  const parts = {};
  for (const [part, h] of Object.entries(head)) {
    const g = new BufferGeometry();
    const arr = (Type, [at, len]) => new Type(buf.slice(base + at, base + at + len * Type.BYTES_PER_ELEMENT));
    g.setAttribute('position', new BufferAttribute(arr(Int16Array, h.pos), 4, true));
    g.setAttribute('normal', new BufferAttribute(arr(Int8Array, h.nor), 4, true));
    g.setAttribute('uv', new BufferAttribute(arr(Uint16Array, h.uv), 2, true));
    g.setAttribute('aSurface', new BufferAttribute(arr(Uint8Array, h.wrn), 4, true));
    g.setIndex(new BufferAttribute(arr(Uint16Array, h.ind), 1));
    g.userData.scale = h.skala;
    parts[part] = g;
  }
  return parts;
}
