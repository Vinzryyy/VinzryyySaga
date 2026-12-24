/**
 * Lemari Eli — pure outfit rules, shared by the page and tests.
 *
 * An outfit is { [slot]: itemId, tints?: { [slot]: tintId }, sides?:
 * { [slot]: 'kiri' } }. An empty slot means Eli wears what the base layer
 * shows (black tube top and shorts), so a look is never "bare". Rules:
 *   - a dress replaces top and bottom; wearing a top or bottom takes the
 *     dress off;
 *   - a dress worn only with some shoes (`onlyShoes`: the yukata, with its
 *     geta or barefoot) takes other shoes off, and putting other shoes on
 *     takes it off; a random look never pairs them, and a share link that
 *     does (saved before the rule) keeps the dress;
 *   - a dress or top that doesn't fit under a jacket (`noOuter`: puffy or
 *     wide sleeves) and a Luaran are never worn together: the last one put
 *     on wins, and a share link keeps the garment;
 *   - there is always a background;
 *   - a colour (tint) belongs to the item in its slot: changing or
 *     removing the item drops it, and an item takes only its own colours
 *     (coloursOf: TINTS when tintable, its own COLORWAYS when it lists them);
 *   - a side belongs to the slot (SIDE_SLOTS: the hand): it stays when the
 *     item changes or comes off and when a set is put on, like a choice of
 *     wrist; only Reset (startingOutfit) clears it. It goes into the share
 *     link only while something is worn there.
 */

import { BACK_SUFFIX, BASE_CREDIT, BASE_LAYERS, COLORWAYS, DEFAULT_BG, DEFAULT_SET, DEFAULT_SIDE, HANDS_LAYER, LAYER_ORDER, LEMARI_ITEMS, LEMARI_SETS, NEW_DAYS, OUTER_PARTNERS, SIDES, SIDE_SLOTS, SIDE_SUFFIX, TINTS } from '../data/lemari.js';

export const NAME_MAX = 24;

const byId = (items) => new Map(items.map((i) => [i.id, i]));

const COLORWAY_BY_ID = new Map(COLORWAYS.map((c) => [c.id, c]));

/** The colours `item` comes in, the one in its own file first: its COLORWAYS (own files), TINTS (filters) when tintable, or none. */
export const coloursOf = (item) =>
  item?.colorways ? item.colorways.map((id) => COLORWAY_BY_ID.get(id)).filter(Boolean) : item?.tintable ? TINTS : [];

/** The file of `item` in colour `tintId`: each colourway after the first has its own file; a filter tint keeps the item's. */
export const colourFile = (item, tintId) =>
  item.colorways?.includes(tintId) && tintId !== item.colorways[0] ? `${item.file}-${tintId}` : item.file;

export const defaultOutfit = () => ({ bg: DEFAULT_BG });

const JAKARTA_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' });

/** Today in Jakarta as 'YYYY-MM-DD', the calendar the site's dates use. */
export const todayJakarta = (now = new Date()) => JAKARTA_DAY.format(now);

/** Whether `item` is still "Baru" on `today` ('YYYY-MM-DD'): from its `added` date for NEW_DAYS days. */
export const isNewItem = (item, today) => {
  if (!item?.added) return false;
  const days = (Date.parse(today) - Date.parse(item.added)) / 86400000;
  return days >= 0 && days < NEW_DAYS;
};

/**
 * Whether `item` carries the "Baru" label: only the latest arrivals (the
 * newest `added` date in the wardrobe), so the label stays rare. Older new
 * items still come first in their tab.
 */
export const isLatestItem = (item, today, items = LEMARI_ITEMS) =>
  isNewItem(item, today) && item.added === items.reduce((max, i) => (isNewItem(i, today) && i.added > max ? i.added : max), '');

/** A wardrobe tab's items: the new ones first (newest first), then the rest, in data order. Locked items are left out. */
export const slotItems = (slot, today, items = LEMARI_ITEMS) => {
  const open = items.filter((i) => i.slot === slot && !i.unlock);
  const fresh = open.filter((i) => isNewItem(i, today)).sort((a, b) => b.added.localeCompare(a.added));
  return [...fresh, ...open.filter((i) => !isNewItem(i, today))];
};

/** [slot, itemId] pairs of what is worn, in layer order (tints left out). */
export const wornEntries = (outfit) => LAYER_ORDER.filter((slot) => outfit[slot]).map((slot) => [slot, outfit[slot]]);

const dropTint = (outfit, slot) => {
  if (!outfit.tints?.[slot]) return outfit;
  const tints = { ...outfit.tints };
  delete tints[slot];
  const next = { ...outfit, tints };
  if (!Object.keys(tints).length) delete next.tints;
  return next;
};

const removeSlot = (outfit, slot) => {
  const next = dropTint(outfit, slot);
  if (next === outfit) {
    const copy = { ...outfit };
    delete copy[slot];
    return copy;
  }
  delete next[slot];
  return next;
};

/** Whether `shoes` go with the dress worn (`onlyShoes`: the yukata takes its geta or none). */
const shoesFit = (outfit, shoes, items) => {
  const only = outfit.dress && items.find((i) => i.id === outfit.dress)?.onlyShoes;
  return !only || only.includes(shoes.id);
};

/** The slots whose garment doesn't fit under a Luaran. */
const outerClash = (outfit, items) => ['dress', 'top'].filter((slot) => outfit[slot] && items.find((i) => i.id === outfit[slot])?.noOuter);

/** Put `item` on (no toggling). Returns a new outfit. */
export const wearItem = (outfit, item, items = LEMARI_ITEMS) => {
  if (!item) return outfit;
  let next = outfit[item.slot] === item.id ? { ...outfit } : { ...dropTint(outfit, item.slot), [item.slot]: item.id };
  if (item.slot === 'dress') {
    next = removeSlot(removeSlot(next, 'top'), 'bottom');
    if (item.onlyShoes && next.shoes && !item.onlyShoes.includes(next.shoes)) next = removeSlot(next, 'shoes');
  } else if (item.slot === 'top' || item.slot === 'bottom') {
    next = removeSlot(next, 'dress');
  } else if (item.slot === 'shoes' && !shoesFit(outfit, item, items)) {
    next = removeSlot(next, 'dress');
  } else if (item.slot === 'outer') {
    for (const slot of outerClash(next, items)) next = removeSlot(next, slot);
  }
  if (item.noOuter && next.outer) next = removeSlot(next, 'outer');
  // Leg warmer tidak muat di balik boots tinggi: yang terakhir dipasang yang dipakai.
  const punya = (slot, tanda) => items.find((i) => i.id === next[slot])?.[tanda];
  if (item.noBoots && punya('shoes', 'tinggi')) next = removeSlot(next, 'shoes');
  if (item.tinggi && punya('legs', 'noBoots')) next = removeSlot(next, 'legs');
  if (item.noHead && next.accHead) next = removeSlot(next, 'accHead');
  // Hiasan kepala tidak muat di atas tudung: bajunya diganti yang sederhana.
  if (item.slot === 'accHead' && next.top && items.find((i) => i.id === next.top)?.noHead) next = { ...dropTint(next, 'top'), top: OUTER_PARTNERS.top };
  return next;
};

/**
 * Put a Luaran on. A garment that doesn't fit under it comes off, and a
 * simple one (OUTER_PARTNERS) takes its place, so Eli is never left in the
 * base's plain black. Returns { outfit, swapped: names put on instead }.
 */
export const wearOuter = (outfit, item, items = LEMARI_ITEMS) => {
  const clash = outerClash(outfit, items);
  let next = wearItem(outfit, item, items);
  const partners = clash.includes('dress') ? ['top', 'bottom'] : clash;
  const swapped = [];
  for (const slot of partners) {
    const partner = items.find((i) => i.id === OUTER_PARTNERS[slot]);
    if (!partner) continue;
    next = wearItem(next, partner, items);
    swapped.push(partner.name);
  }
  return { outfit: next, swapped };
};

/**
 * Eli tidak pernah tinggal memakai kemben atau celana hitam dasarnya: tanpa
 * gaun, atasan atau bawahan yang kosong diisi yang sederhana (OUTER_PARTNERS).
 * Mengembalikan { outfit, diisi: nama yang ditambahkan }; gaya yang sudah
 * lengkap dikembalikan apa adanya.
 */
export const lengkapi = (outfit, items = LEMARI_ITEMS) => {
  let next = outfit;
  const diisi = [];
  if (!outfit.dress) {
    for (const slot of ['top', 'bottom']) {
      const partner = !next[slot] && items.find((i) => i.id === OUTER_PARTNERS[slot]);
      if (!partner) continue;
      next = wearItem(next, partner, items);
      diisi.push(partner.name);
    }
  }
  return { outfit: next, diisi };
};

/** Take off whatever is in `slot` (the background stays). */
export const clearSlot = (outfit, slot) => (slot === 'bg' || !outfit[slot] ? outfit : removeSlot(outfit, slot));

/** Tap on an item: put it on, or take it off if already worn (background stays). */
export const toggleItem = (outfit, item, items = LEMARI_ITEMS) => {
  if (!item) return outfit;
  if (outfit[item.slot] !== item.id) return wearItem(outfit, item, items);
  return clearSlot(outfit, item.slot);
};

/** Recolour the item in `slot` with one of its own colours (its first = no tint). Ignored otherwise. */
export const setTint = (outfit, slot, tintId, items = LEMARI_ITEMS) => {
  const colours = coloursOf(byId(items).get(outfit[slot]));
  const tint = colours.find((t) => t.id === tintId);
  if (!tint) return outfit;
  if (tint === colours[0]) return dropTint(outfit, slot);
  return { ...outfit, tints: { ...(outfit.tints || {}), [slot]: tint.id } };
};

/** The colour of the item in `slot` (its first when none is chosen; TINTS' 'asli' when it has no colours). */
export const tintOf = (outfit, slot, items = LEMARI_ITEMS) => {
  const colours = coloursOf(items.find((i) => i.id === outfit[slot]));
  return colours.find((t) => t.id === outfit.tints?.[slot]) || colours[0] || TINTS[0];
};

/** The side of `slot`, as seen on screen: 'kiri' or 'kanan' (where the art is drawn). */
export const sideOf = (outfit, slot) => (SIDE_SLOTS.includes(slot) && outfit.sides?.[slot]) || DEFAULT_SIDE;

/** Move `slot` to a side ('kiri' / 'kanan'). Ignored for slots that have no sides. */
export const setSide = (outfit, slot, sideId) => {
  if (!SIDE_SLOTS.includes(slot) || !SIDES.some((s) => s.id === sideId) || sideOf(outfit, slot) === sideId) return outfit;
  const sides = { ...(outfit.sides || {}) };
  if (sideId === DEFAULT_SIDE) delete sides[slot];
  else sides[slot] = sideId;
  const next = { ...outfit, sides };
  if (!Object.keys(sides).length) delete next.sides;
  return next;
};

/** Wear a whole Set Panggung over the base (keeps the background unless the set has one, and the chosen wrist). */
export const applySet = (outfit, set, items = LEMARI_ITEMS) => {
  const map = byId(items);
  let next = { bg: set.bg || outfit.bg || DEFAULT_BG };
  if (outfit.sides) next.sides = { ...outfit.sides };
  for (const id of set.items) next = wearItem(next, map.get(id), items);
  return next;
};

/**
 * The same look, counting a wrist chosen for an empty hand: it isn't in the
 * share link, but Reset must still clear it, so a change can't be told
 * apart by the link alone.
 */
export const sameLook = (a, b) => encodeOutfit(a) === encodeOutfit(b) && SIDE_SLOTS.every((slot) => sideOf(a, slot) === sideOf(b, slot));

/**
 * What a first visit, and Reset, show: Eli in DEFAULT_SET. (defaultOutfit
 * stays bare: share links are decoded on top of it.)
 */
export const startingOutfit = (items = LEMARI_ITEMS, sets = LEMARI_SETS) => {
  const set = sets.find((s) => s.id === DEFAULT_SET);
  return set ? applySet(defaultOutfit(), set, items) : defaultOutfit();
};

/**
 * The look a visit opens with when the link has none: the one saved in this
 * browser, unless it is only the bare base. Before DEFAULT_SET existed, the
 * game saved the bare base on every first visit, so a saved bare base means
 * "nothing chosen yet".
 */
export const openingOutfit = (saved, items = LEMARI_ITEMS, sets = LEMARI_SETS) =>
  saved && encodeOutfit(saved) !== encodeOutfit(defaultOutfit()) ? saved : startingOutfit(items, sets);

/**
 * Which set the outfit shows, if any:
 *   { set, modified: false } when exactly the set's clothes are worn,
 *   uncoloured; { set, modified: true } when some of a set's clothes are
 *   worn with other changes; or null. Its shoes or accessory alone don't
 *   make it that costume: at least its dress, top or bottom must be on.
 */
export const matchSet = (outfit, sets = LEMARI_SETS) => {
  const worn = new Set(wornEntries(outfit).filter(([slot]) => slot !== 'bg').map(([, id]) => id));
  const tinted = Boolean(outfit.tints && Object.keys(outfit.tints).length);
  let best = null;
  for (const set of sets) {
    const hits = set.items.filter((id) => worn.has(id)).length;
    if (!hits || !['dress', 'top', 'bottom'].some((slot) => outfit[slot] && set.items.includes(outfit[slot]))) continue;
    const exact = hits === set.items.length && worn.size === set.items.length;
    if (exact && !tinted) return { set, modified: false };
    if (!best || hits > best.hits) best = { set, hits };
  }
  return best ? { set: best.set, modified: true } : null;
};

/** A random valid look: always a background, a dress or top/bottom, sometimes extras and a colour. */
export const randomOutfit = (items = LEMARI_ITEMS, rng = Math.random) => {
  const map = byId(items);
  const open = items.filter((i) => !i.unlock);
  const pick = (slot, only) => {
    const pool = open.filter((i) => i.slot === slot && (!only || only.includes(i.id)));
    return pool.length ? pool[Math.floor(rng() * pool.length)] : null;
  };
  let outfit = { bg: (pick('bg') || { id: DEFAULT_BG }).id };
  const hasDress = open.some((i) => i.slot === 'dress');
  const hasSeparates = open.some((i) => i.slot === 'top' || i.slot === 'bottom');
  if (hasDress && (!hasSeparates || rng() < 0.5)) outfit = wearItem(outfit, pick('dress'), items);
  else {
    outfit = wearItem(outfit, pick('top'), items);
    outfit = wearItem(outfit, pick('bottom'), items);
  }
  // Shoes most of the time (only those the dress goes with); extras now and then.
  const onlyShoes = map.get(outfit.dress)?.onlyShoes;
  for (const slot of ['shoes', 'legs', 'outer', 'accHead', 'accNeck', 'accHand']) {
    if (slot === 'outer' && outerClash(outfit, items).length) continue;
    if (rng() < (slot === 'shoes' ? 0.85 : 0.4)) outfit = wearItem(outfit, pick(slot, slot === 'shoes' ? onlyShoes : null), items);
  }
  for (const [slot, id] of wornEntries(outfit)) {
    const colours = coloursOf(map.get(id));
    if (colours.length && rng() < 0.5) outfit = setTint(outfit, slot, colours[Math.floor(rng() * colours.length)].id, items);
  }
  for (const slot of SIDE_SLOTS) {
    if (outfit[slot] && rng() < 0.5) outfit = setSide(outfit, slot, 'kiri');
  }
  return outfit;
};

/** Outfit → share-link value: "id", "id~tint", "id~kiri" or "id~tint~kiri" in layer order, joined by ".". */
export const encodeOutfit = (outfit) =>
  wornEntries(outfit)
    .map(([slot, id]) => {
      const side = sideOf(outfit, slot);
      return [id, outfit.tints?.[slot], side !== DEFAULT_SIDE && side].filter(Boolean).join('~');
    })
    .join('.');

/** Share-link value → outfit. Unknown or locked ids are skipped; rules re-applied. */
export const decodeOutfit = (value, items = LEMARI_ITEMS) => {
  const map = byId(items);
  let outfit = defaultOutfit();
  String(value || '')
    .split('.')
    .slice(0, LAYER_ORDER.length)
    .forEach((token) => {
      const [id, ...mods] = token.trim().split('~');
      const item = map.get(id);
      if (!item || item.unlock) return;
      // A look saved before the yukata's rule keeps the yukata, not the shoes.
      if (item.slot === 'shoes' && !shoesFit(outfit, item, items)) return;
      if (item.slot === 'outer' && outerClash(outfit, items).length) return;
      outfit = wearItem(outfit, item, items);
      for (const mod of mods.slice(0, 2)) {
        outfit = SIDES.some((s) => s.id === mod) ? setSide(outfit, item.slot, mod) : setTint(outfit, item.slot, mod, items);
      }
    });
  return outfit;
};

/** Whether a skirt as wide as Eli's hands is worn (`tanganDepan`). */
const handsInFront = (outfit, items) => ['dress', 'bottom'].some((slot) => outfit[slot] && items.find((i) => i.id === outfit[slot])?.tanganDepan);

/**
 * The slots bottom → top for `outfit`: LAYER_ORDER, except that shoes go
 * under a dress whose skirt falls over them (`shoesUnder`), so the skirt
 * covers the tops of tall boots, and a bracelet goes in front of a skirt
 * that Eli's hands are in front of (`tanganDepan`).
 */
export const layerOrder = (outfit, items = LEMARI_ITEMS) => {
  let order = LAYER_ORDER;
  const pindah = (slot, sebelum) => {
    order = order.filter((s) => s !== slot);
    order.splice(order.indexOf(sebelum), 0, slot);
  };
  if (items.find((i) => i.id === outfit.dress)?.shoesUnder) pindah('shoes', 'dress');
  if (handsInFront(outfit, items)) pindah('accHand', 'top');
  return order;
};

/** Under trousers narrower than the boots (`diDalam`), only the part that shows below them is drawn: `<file>-bawah`. */
export const shoeFile = (item, bottomId) => (item.diDalam?.includes(bottomId) ? `${item.file}-bawah` : item.file);

/**
 * Layers to stack, bottom → top (layerOrder): [{ file, filter }]. A
 * colourway uses its own file, and an item on its other side its mirrored
 * file. What hangs behind Eli (`belakang`) comes before her body, and her
 * hands come again after a skirt they are in front of (`tanganDepan`).
 */
export const layersFor = (outfit, items = LEMARI_ITEMS) => {
  const map = byId(items);
  const order = layerOrder(outfit, items);
  const layer = (slot, akhiran = '') => {
    const item = map.get(outfit[slot]);
    if (!item) return null;
    const tint = tintOf(outfit, slot, items);
    const file = slot === 'shoes' && item.diDalam ? shoeFile(item, outfit.bottom) : colourFile(item, tint.id);
    return { file: `${file}${sideOf(outfit, slot) === DEFAULT_SIDE ? '' : SIDE_SUFFIX}${akhiran}`, filter: tint.filter || null };
  };
  return order.flatMap((slot) => {
    if (slot === 'body') {
      const badan = map.get(outfit.top)?.noHead ? 'tudung' : [outfit.top, outfit.dress].some((id) => map.get(id)?.tanpaIkal) ? 'lengan' : 'body';
      // The back of what is worn on top is the furthest behind her.
      const diBelakang = order.filter((s) => map.get(outfit[s])?.belakang).reverse();
      return [...diBelakang.map((s) => layer(s, BACK_SUFFIX)), { file: BASE_LAYERS[badan], filter: null }];
    }
    if (slot === 'accHand' && handsInFront(outfit, items)) return [{ file: HANDS_LAYER, filter: null }, layer(slot)];
    return layer(slot);
  }).filter(Boolean);
};

/** Alt text, e.g. "Eli memakai Dress Nice To Meet You (Burgundy) dan Ankle Boots Hitam, latar Panggung Teater". */
export const describeOutfit = (outfit, items = LEMARI_ITEMS) => {
  const map = byId(items);
  const clothes = wornEntries(outfit)
    .filter(([slot]) => slot !== 'bg')
    .map(([slot, id]) => {
      const name = map.get(id)?.name;
      const tint = outfit.tints?.[slot] && tintOf(outfit, slot, items);
      return name && (tint ? `${name} (${tint.label})` : name);
    })
    .filter(Boolean);
  const wear = clothes.length
    ? clothes.length === 1
      ? clothes[0]
      : `${clothes.slice(0, -1).join(', ')} dan ${clothes.at(-1)}`
    : 'baju latihan';
  const bg = map.get(outfit.bg)?.name;
  return `Eli memakai ${wear}${bg ? `, latar ${bg}` : ''}`;
};

/**
 * Distinct credits of the base and the items worn. The game prints none for
 * now (the site owner took the credit line off the card and the page);
 * this stays so a credit line can come back in one place.
 */
export const creditsFor = (outfit, items = LEMARI_ITEMS) => {
  const map = byId(items);
  return [...new Set([BASE_CREDIT, ...wornEntries(outfit).map(([, id]) => map.get(id)?.credit)].filter(Boolean))];
};

/** The "Didandani oleh" name: plain text, one line, at most NAME_MAX characters. */
export const cleanName = (value) =>
  String(value || '')
    .replace(/\s+/g, ' ')
    // Drop control characters and angle brackets.
    .split('')
    .filter((ch) => ch.charCodeAt(0) >= 32 && ch.charCodeAt(0) !== 127 && ch !== '<' && ch !== '>')
    .join('')
    .trim()
    .slice(0, NAME_MAX);

// ── Per-browser memory of the last look ───────────────────────────────
const KEY = 'armeniaca_lemari';

export const readSaved = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!raw || typeof raw !== 'object') return null;
    return { outfit: decodeOutfit(raw.o), name: cleanName(raw.n), template: typeof raw.t === 'string' ? raw.t : null };
  } catch {
    return null;
  }
};

export const writeSaved = (outfit, name, template) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ o: encodeOutfit(outfit), n: cleanName(name), t: template }));
  } catch {
    /* storage blocked: the look lasts for this visit */
  }
};

/**
 * The clothes the visitor chose for Eli, or null: the wardrobe also remembers
 * the look a first visit opens with, and a look that only has another place.
 */
export const gayaPilihan = () => {
  const saved = readSaved()?.outfit;
  const clothes = (outfit) => ({ ...outfit, bg: null });
  if (!saved || !wornEntries(clothes(saved)).length || sameLook(clothes(saved), clothes(startingOutfit()))) return null;
  return lengkapi(saved).outfit;
};

// ── Undo ──────────────────────────────────────────────────────────────
export const HISTORY_MAX = 30;

/** Push the current outfit before a change; unchanged looks aren't recorded. */
export const pushHistory = (history, outfit) => {
  const last = history.at(-1);
  if (last && encodeOutfit(last) === encodeOutfit(outfit)) return history;
  return [...history, outfit].slice(-HISTORY_MAX);
};
