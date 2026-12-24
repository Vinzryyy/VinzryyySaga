import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cwd } from 'node:process';
import { describe, expect, it } from 'vitest';
import { ABOUT_MAX, BACK_SUFFIX, BASE_CREDIT, BASE_LAYERS, CANVAS_ASPECT, COLORWAYS, DEFAULT_BG, DEFAULT_SET, HANDS_LAYER, LAYER_ORDER, LEMARI_IN_HUB, LEMARI_ITEMS, LEMARI_SETS, NEW_DAYS, OUTER_PARTNERS, SIDE_SLOTS, SIDE_SUFFIX, SLOTS, TINTS } from '../../data/lemari';
import { PAGES } from '../pageMeta';
import {
  applySet,
  cleanName,
  creditsFor,
  clearSlot,
  colourFile,
  coloursOf,
  decodeOutfit,
  lengkapi,
  defaultOutfit,
  describeOutfit,
  encodeOutfit,
  gayaPilihan,
  isNewItem,
  layerOrder,
  layersFor,
  matchSet,
  openingOutfit,
  pushHistory,
  randomOutfit,
  sameLook,
  setSide,
  setTint,
  sideOf,
  slotItems,
  startingOutfit,
  todayJakarta,
  toggleItem,
  wearItem,
  writeSaved,
} from '../lemari';

const items = [
  { id: 'bg-a', slot: 'bg', name: 'Latar A', file: 'bg_a', credit: 'X' },
  { id: 'bg-b', slot: 'bg', name: 'Latar B', file: 'bg_b', credit: 'X' },
  { id: 'dress-a', slot: 'dress', name: 'Dress A', file: 'dress_a', credit: 'Ilus 1', tintable: true },
  { id: 'top-a', slot: 'top', name: 'Atasan A', file: 'top_a', credit: 'Ilus 2' },
  { id: 'bottom-a', slot: 'bottom', name: 'Rok A', file: 'bottom_a', credit: 'Ilus 2' },
  { id: 'shoes-a', slot: 'shoes', name: 'Sepatu A', file: 'shoes_a', credit: 'Ilus 1' },
  { id: 'shoes-geta', slot: 'shoes', name: 'Geta', file: 'shoes_geta', credit: 'Ilus 1' },
  { id: 'dress-yukata', slot: 'dress', name: 'Yukata', file: 'dress_yukata', credit: 'Ilus 1', onlyShoes: ['shoes-geta'] },
  { id: 'dress-long', slot: 'dress', name: 'Gaun Panjang', file: 'dress_long', credit: 'Ilus 1', shoesUnder: true },
  { id: 'acc-locked', slot: 'accHead', name: 'Pita', file: 'acc_pita', credit: 'Ilus 1', unlock: 'tema-7' },
];
const find = (id) => items.find((i) => i.id === id);
const sets = [{ id: 'set-a', name: 'Set A', items: ['dress-a', 'shoes-a'], bg: 'bg-b' }];

describe('outfit rules', () => {
  it('a dress takes off top and bottom, and the other way round', () => {
    let o = wearItem(wearItem({ bg: 'bg-a' }, find('top-a')), find('bottom-a'));
    o = wearItem(o, find('dress-a'));
    expect(o).toEqual({ bg: 'bg-a', dress: 'dress-a' });
    o = wearItem(o, find('top-a'));
    expect(o).toEqual({ bg: 'bg-a', top: 'top-a' });
  });

  it('a dress worn only with some shoes takes other shoes off and keeps its own; other shoes take it off', () => {
    const shod = wearItem({ bg: 'bg-a' }, find('shoes-a'), items);
    expect(wearItem(shod, find('dress-a'), items)).toEqual({ bg: 'bg-a', dress: 'dress-a', shoes: 'shoes-a' });
    const yukata = wearItem(shod, find('dress-yukata'), items);
    expect(yukata).toEqual({ bg: 'bg-a', dress: 'dress-yukata' });
    const withGeta = { bg: 'bg-a', dress: 'dress-yukata', shoes: 'shoes-geta' };
    expect(wearItem(yukata, find('shoes-geta'), items)).toEqual(withGeta);
    expect(wearItem(wearItem({ bg: 'bg-a' }, find('shoes-geta'), items), find('dress-yukata'), items)).toEqual(withGeta);
    expect(toggleItem(yukata, find('shoes-a'), items)).toEqual({ bg: 'bg-a', shoes: 'shoes-a' });
    expect(toggleItem(withGeta, find('shoes-a'), items)).toEqual({ bg: 'bg-a', shoes: 'shoes-a' });
  });

  it('tapping a worn item takes it off, but never the background', () => {
    const o = toggleItem({ bg: 'bg-a' }, find('shoes-a'));
    expect(o.shoes).toBe('shoes-a');
    expect(toggleItem(o, find('shoes-a'))).toEqual({ bg: 'bg-a' });
    expect(toggleItem(o, find('bg-a'))).toEqual(o);
  });

  it('a set replaces the clothes and brings its background', () => {
    const o = applySet({ bg: 'bg-a', top: 'top-a' }, sets[0], items);
    expect(o).toEqual({ bg: 'bg-b', dress: 'dress-a', shoes: 'shoes-a' });
  });
});

describe('matchSet', () => {
  it('exact, modified, or none', () => {
    expect(matchSet({ bg: 'bg-a', dress: 'dress-a', shoes: 'shoes-a' }, sets)).toEqual({ set: sets[0], modified: false });
    expect(matchSet({ bg: 'bg-a', dress: 'dress-a' }, sets)).toEqual({ set: sets[0], modified: true });
    expect(matchSet({ bg: 'bg-a', top: 'top-a' }, sets)).toBeNull();
    // Its shoes alone are not that costume.
    expect(matchSet({ bg: 'bg-a', top: 'top-a', shoes: 'shoes-a' }, sets)).toBeNull();
  });
});

describe('randomOutfit', () => {
  it('is always valid and skips locked items', () => {
    let seed = 1;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const yukata = [];
    for (let n = 0; n < 200; n += 1) {
      const o = randomOutfit(items, rng);
      expect(o.bg).toBeTruthy();
      expect(o.dress && (o.top || o.bottom)).toBeFalsy();
      expect(o.accHead).toBeUndefined();
      if (o.dress === 'dress-yukata') yukata.push(o.shoes);
    }
    // The yukata only ever with its geta, or barefoot; both happen.
    expect(new Set(yukata)).toEqual(new Set([undefined, 'shoes-geta']));
  });
});

describe('share link', () => {
  it('round-trips', () => {
    const o = { bg: 'bg-b', dress: 'dress-a', shoes: 'shoes-a' };
    expect(encodeOutfit(o)).toBe('bg-b.dress-a.shoes-a');
    expect(decodeOutfit(encodeOutfit(o), items)).toEqual(o);
  });

  it('ignores junk, locked items and conflicting pieces', () => {
    expect(decodeOutfit('nope.<script>.acc-locked', items)).toEqual(defaultOutfit());
    expect(decodeOutfit('top-a.dress-a', items)).toEqual({ ...defaultOutfit(), dress: 'dress-a' });
    expect(decodeOutfit(undefined, items)).toEqual(defaultOutfit());
  });

  it('a link that pairs a dress with shoes it is not worn with keeps the dress', () => {
    expect(decodeOutfit('bg-a.dress-yukata.shoes-a', items)).toEqual({ bg: 'bg-a', dress: 'dress-yukata' });
    expect(decodeOutfit('bg-a.shoes-a.dress-yukata', items)).toEqual({ bg: 'bg-a', dress: 'dress-yukata' });
    expect(decodeOutfit('bg-a.dress-yukata.shoes-geta', items)).toEqual({ bg: 'bg-a', dress: 'dress-yukata', shoes: 'shoes-geta' });
  });
});

describe('layers, text, credits', () => {
  it('stacks bottom to top', () => {
    expect(layersFor({ bg: 'bg-a', dress: 'dress-a', shoes: 'shoes-a' }, items).map((l) => l.file)).toEqual([
      'bg_a', BASE_LAYERS.body, 'dress_a', 'shoes_a',
    ]);
  });

  it('puts shoes under a dress whose skirt falls over them, over any other dress', () => {
    expect(layersFor({ bg: 'bg-a', dress: 'dress-long', shoes: 'shoes-a' }, items).map((l) => l.file)).toEqual([
      'bg_a', BASE_LAYERS.body, 'shoes_a', 'dress_long',
    ]);
    expect(layerOrder({ dress: 'dress-a', shoes: 'shoes-a' }, items)).toBe(LAYER_ORDER);
    expect(LAYER_ORDER.filter((slot) => slot !== 'shoes')).toEqual(layerOrder({ dress: 'dress-long' }, items).filter((slot) => slot !== 'shoes'));
  });

  it('puts shoes under trousers and tops, so trousers fall over boots', () => {
    expect(layersFor({ bg: 'bg-a', top: 'top-a', bottom: 'bottom-a', shoes: 'shoes-a' }, items).map((l) => l.file)).toEqual([
      'bg_a', BASE_LAYERS.body, 'shoes_a', 'bottom_a', 'top_a',
    ]);
  });

  it('bot yang lebih lebar dari kaki celana hanya digambar bagian bawahnya', () => {
    const bot = LEMARI_ITEMS.find((i) => i.id === 'shoes-boots-paha-hitam');
    const berkas = (id) => layersFor(wearItem(wearItem(defaultOutfit(), bot), LEMARI_ITEMS.find((i) => i.id === id))).map((l) => l.file);
    for (const id of bot.diDalam) expect(berkas(id), id).toContain(`${bot.file}-bawah`);
    expect(berkas('bottom-rok-peach')).toContain(bot.file);
    expect(existsSync(resolve(cwd(), `public/minigames/lemari/full/${bot.file}-bawah.webp`))).toBe(true);
  });

  it('kostum lagu hanya punya warna aslinya, juga dari link lama', () => {
    for (const set of LEMARI_SETS) {
      for (const id of set.items) {
        const i = LEMARI_ITEMS.find((x) => x.id === id);
        if (i.slot === 'dress') expect([i.colorways, i.tintable], id).toEqual([undefined, undefined]);
      }
    }
    expect(decodeOutfit('dress-kinjirareta~burgundy').tints).toBeUndefined();
  });

  it('describes the look', () => {
    expect(describeOutfit({ bg: 'bg-a' }, items)).toBe('Eli memakai baju latihan, latar Latar A');
    expect(describeOutfit({ bg: 'bg-a', dress: 'dress-a', shoes: 'shoes-a' }, items)).toBe('Eli memakai Dress A dan Sepatu A, latar Latar A');
  });

  it('lists each credit once, starting with the base drawing', () => {
    expect(creditsFor({ bg: 'bg-a', dress: 'dress-a', shoes: 'shoes-a' }, items)).toEqual([BASE_CREDIT, 'X', 'Ilus 1']);
    expect(creditsFor({ bg: 'bg-a' }, [{ ...find('bg-a'), credit: BASE_CREDIT }])).toEqual([BASE_CREDIT]);
  });

  it('cleans the name', () => {
    expect(cleanName('  Fans <b>Eli</b>\n  dari   Bandung yang sangat panjang ')).toBe('Fans bEli/b dari Bandung');
  });
});

describe('tints', () => {
  const dressed = { bg: 'bg-a', dress: 'dress-a', shoes: 'shoes-a' };

  it('colours tintable items only, and "asli" removes the colour', () => {
    const o = setTint(dressed, 'dress', 'burgundy', items);
    expect(o.tints).toEqual({ dress: 'burgundy' });
    expect(setTint(dressed, 'shoes', 'burgundy', items)).toBe(dressed);
    expect(setTint(o, 'dress', 'asli', items)).toEqual(dressed);
    expect(setTint(dressed, 'dress', 'nope', items)).toBe(dressed);
  });

  it('applies the filter to that layer and names the colour', () => {
    const o = setTint(dressed, 'dress', 'biru', items);
    expect(layersFor(o, items).find((l) => l.file === 'dress_a').filter).toMatch(/hue-rotate/);
    expect(layersFor(o, items).find((l) => l.file === 'shoes_a').filter).toBeNull();
    expect(describeOutfit(o, items)).toBe('Eli memakai Dress A (Biru Dream) dan Sepatu A, latar Latar A');
  });

  it('drops the colour when the item changes or comes off', () => {
    const o = setTint(dressed, 'dress', 'emas', items);
    expect(wearItem(o, find('top-a')).tints).toBeUndefined();
    expect(clearSlot(o, 'dress').tints).toBeUndefined();
    expect(wearItem(o, find('dress-a')).tints).toEqual({ dress: 'emas' });
  });

  it('round-trips in the share link and marks a set as modified', () => {
    const o = setTint(dressed, 'dress', 'aprikot', items);
    expect(encodeOutfit(o)).toBe('bg-a.dress-a~aprikot.shoes-a');
    expect(decodeOutfit(encodeOutfit(o), items)).toEqual(o);
    expect(decodeOutfit('dress-a~zzz.shoes-a~burgundy', items)).toEqual({ ...defaultOutfit(), dress: 'dress-a', shoes: 'shoes-a' });
    expect(matchSet(o, sets)).toEqual({ set: sets[0], modified: true });
  });
});

describe('colourways', () => {
  const neck = { id: 'neck-a', slot: 'accNeck', name: 'Pita A', file: 'acc-neck_a', credit: 'X', colorways: ['asli', 'pink', 'biru-muda'] };
  // Joined in mint, so mint is its own file and the original is just another colour.
  const gown = { id: 'gown-a', slot: 'dress', name: 'Gaun A', file: 'dress_gown-a', credit: 'X', colorways: ['mint', 'merah', 'hitam'] };
  const all = [...items, neck, gown];
  const worn = wearItem({ bg: 'bg-a', dress: 'dress-a' }, neck);

  it('takes only its own colours, each drawn in its own file, with no filter', () => {
    const pink = setTint(worn, 'accNeck', 'pink', all);
    expect(pink.tints).toEqual({ accNeck: 'pink' });
    expect(layersFor(pink, all).at(-1)).toEqual({ file: 'acc-neck_a-pink', filter: null });
    expect(setTint(pink, 'accNeck', 'asli', all)).toEqual(worn);
    expect(layersFor(worn, all).at(-1)).toEqual({ file: 'acc-neck_a', filter: null });
    // A filter colour isn't one of its colours, nor a colourway it doesn't list, and a tintable item takes no colourway.
    expect(setTint(worn, 'accNeck', 'burgundy', all)).toBe(worn);
    expect(setTint(worn, 'accNeck', 'mint', all)).toBe(worn);
    expect(setTint(worn, 'dress', 'mint', all)).toBe(worn);
    expect(colourFile(find('dress-a'), 'burgundy')).toBe('dress_a');
    expect(colourFile(neck, 'mint')).toBe('acc-neck_a');
  });

  it('starts from the first colour it lists, whichever that is', () => {
    const on = wearItem({ bg: 'bg-a' }, gown);
    expect(layersFor(on, all).at(-1)).toEqual({ file: 'dress_gown-a', filter: null });
    const red = setTint(on, 'dress', 'merah', all);
    expect(layersFor(red, all).at(-1)).toEqual({ file: 'dress_gown-a-merah', filter: null });
    expect(encodeOutfit(red)).toBe('bg-a.gown-a~merah');
    expect(setTint(red, 'dress', 'mint', all)).toEqual(on);
    expect(setTint(on, 'dress', 'asli', all)).toBe(on);
  });

  it('names the colour, round-trips in the share link and comes off with the item', () => {
    const o = setTint(worn, 'accNeck', 'biru-muda', all);
    expect(describeOutfit(o, all)).toBe('Eli memakai Dress A dan Pita A (Biru Muda), latar Latar A');
    expect(encodeOutfit(o)).toBe('bg-a.dress-a.neck-a~biru-muda');
    expect(decodeOutfit(encodeOutfit(o), all)).toEqual(o);
    expect(clearSlot(o, 'accNeck').tints).toBeUndefined();
  });

  it("a random look picks one of the item's own colours", () => {
    let seed = 7;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    let coloured = 0;
    for (let n = 0; n < 200; n += 1) {
      const o = randomOutfit(all, rng);
      if (o.tints?.accNeck) coloured += Number(neck.colorways.includes(o.tints.accNeck));
      if (o.tints?.dress) expect([...TINTS.map((t) => t.id), ...gown.colorways]).toContain(o.tints.dress);
      if (o.dress === 'gown-a' && o.tints?.dress) expect(gown.colorways).toContain(o.tints.dress);
    }
    expect(coloured).toBeGreaterThan(0);
  });
});

describe('new items', () => {
  const day = (from, n) => new Date(Date.parse(from) + n * 86400000).toISOString().slice(0, 10);
  const list = [
    { id: 'd-old', slot: 'dress', name: 'Lama', file: 'd_old', credit: 'X' },
    { id: 'd-a', slot: 'dress', name: 'A', file: 'd_a', credit: 'X', added: '2026-11-30' },
    { id: 'd-b', slot: 'dress', name: 'B', file: 'd_b', credit: 'X', added: '2026-12-05' },
    { id: 'd-past', slot: 'dress', name: 'Lewat', file: 'd_past', credit: 'X', added: '2026-10-01' },
    { id: 'd-locked', slot: 'dress', name: 'Kunci', file: 'd_locked', credit: 'X', added: '2026-12-05', unlock: 'tema-1' },
    { id: 's-a', slot: 'shoes', name: 'Sepatu', file: 's_a', credit: 'X', added: '2026-11-30' },
  ];

  it('is "Baru" from its added date for NEW_DAYS days', () => {
    expect(isNewItem(list[1], '2026-11-30')).toBe(true);
    expect(isNewItem(list[1], day('2026-11-30', NEW_DAYS - 1))).toBe(true);
    expect(isNewItem(list[1], day('2026-11-30', NEW_DAYS))).toBe(false);
    expect(isNewItem(list[1], '2026-11-29')).toBe(false);
    expect(isNewItem(list[0], '2026-11-30')).toBe(false);
  });

  it('a tab lists the new items first, newest first, then the rest in data order', () => {
    expect(slotItems('dress', '2026-12-06', list).map((i) => i.id)).toEqual(['d-b', 'd-a', 'd-old', 'd-past']);
    expect(slotItems('dress', day('2026-12-05', NEW_DAYS), list).map((i) => i.id)).toEqual(['d-old', 'd-a', 'd-b', 'd-past']);
    expect(slotItems('shoes', '2026-12-06', list).map((i) => i.id)).toEqual(['s-a']);
  });

  it("counts days in Jakarta's calendar", () => {
    expect(todayJakarta(new Date('2026-11-30T16:30:00Z'))).toBe('2026-11-30'); // 23.30 WIB
    expect(todayJakarta(new Date('2026-11-30T17:30:00Z'))).toBe('2026-12-01'); // 00.30 WIB
  });
});

describe('sides', () => {
  const hands = [
    { id: 'hand-a', slot: 'accHand', name: 'Gelang A', file: 'acc-hand_a', credit: 'X' },
    { id: 'hand-b', slot: 'accHand', name: 'Gelang B', file: 'acc-hand_b', credit: 'X' },
  ];
  const all = [...items, ...hands];
  const left = setSide(wearItem({ bg: 'bg-a' }, hands[0]), 'accHand', 'kiri');

  it('moves a hand accessory to the left wrist with its mirrored file, and back', () => {
    expect(sideOf(left, 'accHand')).toBe('kiri');
    expect(layersFor(left, all).map((l) => l.file)).toEqual(['bg_a', BASE_LAYERS.body, 'acc-hand_a-kiri']);
    expect(setSide(left, 'accHand', 'kanan')).toEqual({ bg: 'bg-a', accHand: 'hand-a' });
    expect(setSide(left, 'accHand', 'atas')).toBe(left);
  });

  it('only hand accessories take a side, and it stays when the item changes or comes off', () => {
    const dressed = { bg: 'bg-a', dress: 'dress-a' };
    expect(setSide(dressed, 'dress', 'kiri')).toBe(dressed);
    expect(sideOf(wearItem(left, hands[1]), 'accHand')).toBe('kiri');
    expect(sideOf(clearSlot(left, 'accHand'), 'accHand')).toBe('kiri');
  });

  it('stays through a set too, and only Reset clears it, even with nothing on the wrist', () => {
    const emptyHand = clearSlot(left, 'accHand');
    expect(sideOf(applySet(emptyHand, sets[0], all), 'accHand')).toBe('kiri');
    expect(sideOf(applySet({ bg: 'bg-a' }, sets[0], all), 'accHand')).toBe('kanan');
    // The link can't tell them apart, so the page compares with sameLook: Reset back to a bare base is still a change.
    expect(encodeOutfit(emptyHand)).toBe(encodeOutfit({ bg: 'bg-a' }));
    expect(sameLook(emptyHand, { bg: 'bg-a' })).toBe(false);
    expect(sameLook(left, setSide(wearItem({ bg: 'bg-a' }, hands[0]), 'accHand', 'kiri'))).toBe(true);
    expect(sideOf(startingOutfit(), 'accHand')).toBe('kanan');
  });

  it('goes into the share link only while something is worn there', () => {
    expect(encodeOutfit(left)).toBe('bg-a.hand-a~kiri');
    expect(decodeOutfit(encodeOutfit(left), all)).toEqual(left);
    expect(encodeOutfit(clearSlot(left, 'accHand'))).toBe('bg-a');
    expect(decodeOutfit('dress-a~kiri', all)).toEqual({ ...defaultOutfit(), dress: 'dress-a' });
    expect(decodeOutfit('dress-a~aprikot~kiri', all)).toEqual(setTint({ ...defaultOutfit(), dress: 'dress-a' }, 'dress', 'aprikot', all));
  });
});

describe('undo history', () => {
  it('skips repeats and keeps the last entries', () => {
    let h = pushHistory([], { bg: 'bg-a' });
    h = pushHistory(h, { bg: 'bg-a' });
    expect(h).toHaveLength(1);
    for (let n = 0; n < 40; n += 1) h = pushHistory(h, { bg: n % 2 ? 'bg-a' : 'bg-b' });
    expect(h).toHaveLength(30);
  });
});

describe('real wardrobe data', () => {
  const manifest = JSON.parse(readFileSync(resolve(cwd(), 'public/minigames/lemari/manifest.json'), 'utf8'));
  const slotKeys = new Set(SLOTS.map((s) => s.key));

  it('every item has a valid slot, a unique id and a built file', () => {
    const ids = new Set();
    for (const item of LEMARI_ITEMS) {
      expect(slotKeys.has(item.slot), item.id).toBe(true);
      expect(ids.has(item.id), item.id).toBe(false);
      ids.add(item.id);
      expect(manifest.files[item.file], item.file).toBeTruthy();
      expect(item.credit, item.id).toBeTruthy();
      if (item.added !== undefined) expect(item.added, item.id).toMatch(/^20\d\d-[01]\d-[0-3]\d$/);
    }
    for (const f of Object.values(BASE_LAYERS)) expect(manifest.files[f], f).toBeTruthy();
    expect(ids.has(DEFAULT_BG)).toBe(true);
  });

  it('every wide background is built, and only backgrounds are wide', () => {
    const wide = LEMARI_ITEMS.filter((i) => i.wide);
    expect(wide.length).toBeGreaterThan(0);
    for (const item of wide) {
      expect(item.slot, item.id).toBe('bg');
      expect(manifest.wide?.[item.file], item.file).toBeTruthy();
      expect(existsSync(resolve(cwd(), 'public/minigames/lemari/wide', `${item.file}.webp`)), item.file).toBe(true);
    }
  });

  it('every colourway item lists known colours and has a built file in each', () => {
    expect(COLORWAYS[0].id).toBe('asli');
    const known = new Set(COLORWAYS.map((c) => c.id));
    expect(known.size).toBe(COLORWAYS.length);
    const coloured = LEMARI_ITEMS.filter((i) => i.colorways);
    expect(coloured.length).toBeGreaterThan(0);
    for (const item of coloured) {
      expect(item.tintable, item.id).toBeFalsy();
      expect(item.colorways.length, item.id).toBeGreaterThan(1);
      expect(new Set(item.colorways).size, item.id).toBe(item.colorways.length);
      for (const id of item.colorways) {
        expect(known.has(id), `${item.id}: ${id}`).toBe(true);
        expect(manifest.files[colourFile(item, id)], colourFile(item, id)).toBeTruthy();
      }
    }
  });

  it('every hand accessory has its copy for the other wrist', () => {
    const hands = LEMARI_ITEMS.filter((i) => SIDE_SLOTS.includes(i.slot));
    expect(hands.length).toBeGreaterThan(0);
    for (const item of hands) expect(manifest.files[`${item.file}${SIDE_SUFFIX}`], item.file).toBeTruthy();
  });

  it('every built file is on disk, and every item has its thumbnail', () => {
    // The build doesn't run build-lemari: a file in the manifest but left out of a commit would 404 on the live site.
    const built = (dir, file) => existsSync(resolve(cwd(), 'public/minigames/lemari', dir, `${file}.webp`));
    for (const file of Object.keys(manifest.files)) expect(built('full', file), `full/${file}`).toBe(true);
    for (const item of LEMARI_ITEMS) expect(built('thumb', item.file), `thumb/${item.file}`).toBe(true);
  });

  it('the page and the built art use the same canvas', () => {
    expect(CANVAS_ASPECT).toBeCloseTo(manifest.canvas.width / manifest.canvas.height, 4);
  });

  it('only dresses limit their shoes or wear them under the skirt, and every set can be worn whole', () => {
    const byId = new Map(LEMARI_ITEMS.map((i) => [i.id, i]));
    expect(byId.get('dress-yukata-biru').onlyShoes).toEqual(['shoes-geta-pink']);
    expect(LEMARI_ITEMS.filter((i) => i.shoesUnder).map((i) => i.id)).toEqual(expect.arrayContaining(['dress-kinjirareta', 'dress-sahabat-atau-cinta']));
    for (const item of LEMARI_ITEMS.filter((i) => i.onlyShoes || i.shoesUnder)) {
      expect(item.slot, item.id).toBe('dress');
      for (const id of item.onlyShoes || []) expect(byId.get(id)?.slot, `${item.id}: ${id}`).toBe('shoes');
    }
    for (const set of LEMARI_SETS) expect(matchSet(applySet(defaultOutfit(), set)), set.id).toEqual({ set, modified: false });
  });

  it('setiap lagu punya tempatnya sendiri', () => {
    const bg = LEMARI_SETS.map((s) => s.bg);
    expect(new Set(bg).size).toBe(LEMARI_SETS.length);
    expect(bg).not.toContain('bg-teater');
  });

  it('every set points at existing items', () => {
    const ids = new Set(LEMARI_ITEMS.map((i) => i.id));
    for (const set of LEMARI_SETS) {
      for (const id of [...set.items, set.bg].filter(Boolean)) expect(ids.has(id), `${set.id}: ${id}`).toBe(true);
    }
  });

  it("a set's story is text, with an optional link inside the site", () => {
    for (const set of LEMARI_SETS) {
      if (set.moment === null) continue;
      expect(set.moment.text?.trim().length, set.id).toBeGreaterThan(0);
      if (set.moment.to !== undefined) expect(set.moment.to, set.id).toMatch(/^\/[a-z]/);
    }
  });

  it('a first visit and Reset wear the default set, and share links still start bare', () => {
    const set = LEMARI_SETS.find((s) => s.id === DEFAULT_SET);
    expect(set, DEFAULT_SET).toBeTruthy();
    expect(matchSet(startingOutfit())).toEqual({ set, modified: false });
    expect(startingOutfit().bg).toBe(set.bg);
    expect(decodeOutfit('bg-studio')).toEqual({ bg: 'bg-studio' });
  });

  it('a visit opens on the saved look, but a saved bare base counts as nothing saved', () => {
    expect(openingOutfit(null)).toEqual(startingOutfit());
    // The game used to save the bare base on every first visit.
    expect(openingOutfit(decodeOutfit('bg-studio'))).toEqual(startingOutfit());
    const chosen = decodeOutfit('bg-konser.dress-ntmu-isshou');
    expect(openingOutfit(chosen)).toBe(chosen);
    const otherPlace = decodeOutfit('bg-konser');
    expect(openingOutfit(otherPlace)).toBe(otherPlace);
  });

  it('only clothes the visitor picked count as their own choice (Eli wears them at the omikuji table too)', () => {
    const choice = (outfit) => {
      localStorage.clear();
      if (outfit) writeSaved(outfit, '', 'polaroid');
      return gayaPilihan();
    };
    expect(choice(null)).toBe(null);
    expect(choice(startingOutfit())).toBe(null);
    expect(choice({ ...startingOutfit(), bg: 'bg-konser' })).toBe(null);
    expect(choice(decodeOutfit('bg-konser'))).toBe(null);
    expect(choice(decodeOutfit('bg-konser.dress-ntmu-isshou')).dress).toBe('dress-ntmu-isshou');
    // Never half dressed.
    const jacket = choice(decodeOutfit(`bg-konser.${LEMARI_ITEMS.find((i) => i.slot === 'outer').id}`));
    expect(jacket.dress || (jacket.top && jacket.bottom)).toBeTruthy();
    localStorage.clear();
  });

  it("a song preview is Apple's official file with a link to the song, and no song file is in the repo", () => {
    for (const set of LEMARI_SETS) {
      if (!set.listen) continue;
      expect(set.listen.title?.length, set.id).toBeGreaterThan(0);
      if (set.listen.youtube) {
        // A fan upload on YouTube: an 11-character video id and who uploaded it.
        expect(set.listen.youtube, set.id).toMatch(/^[A-Za-z0-9_-]{11}$/);
        expect(set.listen.channel?.length, set.id).toBeGreaterThan(0);
        continue;
      }
      expect(set.listen.preview, set.id).toMatch(/^https:\/\/audio-ssl\.itunes\.apple\.com\/.+\.m4a$/);
      expect(set.listen.link, set.id).toMatch(/^https:\/\/music\.apple\.com\//);
    }
    const audioFiles = (dir) => readdirSync(resolve(cwd(), dir), { recursive: true }).filter((f) => /\.(mp3|m4a|aac|ogg|opus|wav|flac)$/i.test(String(f)));
    expect(audioFiles('public/minigames/lemari')).toEqual([]);
    expect(audioFiles('assets/lemari')).toEqual([]);
  });

  it('the hub card, search engines and the sitemap agree on whether the game is listed', () => {
    // Link-only means: no hub card, noindex, not in the sitemap. Listed means the opposite.
    expect(Boolean(PAGES.lemari.noindex), 'PAGES.lemari.noindex').toBe(!LEMARI_IN_HUB);
    const inSitemap = readFileSync(resolve(cwd(), 'public/sitemap.xml'), 'utf8').includes('/mini-games/lemari');
    expect(inSitemap, 'public/sitemap.xml').toBe(LEMARI_IN_HUB);
    expect(readFileSync(resolve(cwd(), 'src/config/siteConfig.js'), 'utf8').includes("'mini-games/lemari'"), 'menu Games').toBe(LEMARI_IN_HUB);
  });

  it("a song's one-line story is short enough for the card", () => {
    for (const set of LEMARI_SETS) {
      if (set.about === undefined) continue;
      expect(set.about.trim().length, set.id).toBeGreaterThan(0);
      expect(set.about.length, set.id).toBeLessThanOrEqual(ABOUT_MAX);
    }
  });
});

describe('tanpaIkal', () => {
  it('lengan yang menutupi rambut memakai dasar tanpa ikal', () => {
    const pakai = (id) => layersFor(wearItem(defaultOutfit(), LEMARI_ITEMS.find((i) => i.id === id))).map((l) => l.file);
    expect(pakai('top-sweater-rajut-krem')).toContain(BASE_LAYERS.lengan);
    expect(pakai('dress-gingham-pink')).toContain(BASE_LAYERS.lengan);
    expect(pakai('dress-renda-putih')).toContain(BASE_LAYERS.body);
  });
});

describe('rok berekor dan rok selebar tangan', () => {
  const lemari = [
    ...items,
    { id: 'bottom-ekor', slot: 'bottom', name: 'Rok Ekor', file: 'bottom_ekor', credit: 'Ilus 1', belakang: true, tanganDepan: true, colorways: ['hitam', 'merah'] },
    { id: 'acc-gelang', slot: 'accHand', name: 'Gelang', file: 'acc-hand_gelang', credit: 'Ilus 1' },
  ];
  const berkas = (o) => layersFor(o, lemari).map((l) => l.file);

  it('ekornya di belakang badan; tangan dan gelangnya di depan rok, di bawah lengan baju', () => {
    const o = { bg: 'bg-a', top: 'top-a', bottom: 'bottom-ekor', shoes: 'shoes-a', accHand: 'acc-gelang' };
    expect(berkas(o)).toEqual(['bg_a', `bottom_ekor${BACK_SUFFIX}`, BASE_LAYERS.body, 'shoes_a', 'bottom_ekor', HANDS_LAYER, 'acc-hand_gelang', 'top_a']);
    expect(berkas({ ...o, bottom: 'bottom-a' })).toEqual(['bg_a', BASE_LAYERS.body, 'acc-hand_gelang', 'shoes_a', 'bottom_a', 'top_a']);
  });

  it('warna lain memakai ekor warnanya sendiri', () => {
    expect(berkas({ bottom: 'bottom-ekor', tints: { bottom: 'merah' } })).toEqual([`bottom_ekor-merah${BACK_SUFFIX}`, BASE_LAYERS.body, 'bottom_ekor-merah', HANDS_LAYER]);
  });

  it('gambar bagian belakang dan tangannya ada', () => {
    const manifest = JSON.parse(readFileSync(resolve(cwd(), 'public/minigames/lemari/manifest.json'), 'utf8'));
    const berekor = LEMARI_ITEMS.filter((i) => i.belakang);
    expect(berekor.map((i) => i.id)).toContain('bottom-rok-ekor-hitam');
    for (const i of berekor) for (const c of [null, ...coloursOf(i).map((x) => x.id)]) expect(manifest.files[`${colourFile(i, c)}${BACK_SUFFIX}`], i.id).toBeTruthy();
    expect(manifest.files[HANDS_LAYER]).toBeTruthy();
    // Hanya rok atau gaun yang bisa berada di belakang tangannya.
    for (const i of LEMARI_ITEMS.filter((x) => x.tanganDepan)) expect(['dress', 'bottom'], i.id).toContain(i.slot);
  });
});

describe('leg warmer', () => {
  const item = (id) => LEMARI_ITEMS.find((i) => i.id === id);
  it('bergantian dengan boots tinggi, tetap bersama sepatu biasa', () => {
    const hangat = wearItem(defaultOutfit(), item('legs-leg-warmer'));
    const boots = wearItem(hangat, item('shoes-boots-selutut-hitam'));
    expect(boots.legs).toBeUndefined();
    expect(wearItem(boots, item('legs-leg-warmer')).shoes).toBeUndefined();
    expect(wearItem(hangat, item('shoes-sneakers-hightop')).legs).toBe('legs-leg-warmer');
  });
});

describe('lengkapi', () => {
  const item = (id) => LEMARI_ITEMS.find((i) => i.id === id);
  it('tanpa gaun, atasan dan bawahan selalu terisi', () => {
    const gaun = wearItem(defaultOutfit(), item('dress-gingham-pink'));
    expect(lengkapi(gaun)).toEqual({ outfit: gaun, diisi: [] });
    const celana = lengkapi(wearItem(gaun, item('bottom-celana-pendek-putih')));
    expect(celana.outfit).toMatchObject({ top: OUTER_PARTNERS.top, bottom: 'bottom-celana-pendek-putih' });
    expect(celana.diisi).toEqual(['Kamisol Putih']);
    expect(lengkapi(wearItem(gaun, item('top-hoodie-kucing'))).outfit).toMatchObject({ top: 'top-hoodie-kucing', bottom: OUTER_PARTNERS.bottom });
    expect(lengkapi(clearSlot(gaun, 'dress')).outfit).toMatchObject(OUTER_PARTNERS);
  });
  it('semua Set Panggung sudah lengkap', () => {
    for (const s of LEMARI_SETS) expect(lengkapi(applySet(defaultOutfit(), s)).diisi, s.id).toEqual([]);
  });
});

describe('tudung (noHead)', () => {
  const item = (id) => LEMARI_ITEMS.find((i) => i.id === id);
  it('hoodie melepas hiasan kepala, dan hiasan kepala mengganti hoodie', () => {
    const berpita = wearItem(defaultOutfit(), item('acc-pita-besar-putih'));
    const hoodie = wearItem(berpita, item('top-hoodie-kucing'));
    expect(hoodie.accHead).toBeUndefined();
    const lagi = wearItem(hoodie, item('acc-pita-besar-putih'));
    expect(lagi.accHead).toBe('acc-pita-besar-putih');
    expect(lagi.top).toBe(OUTER_PARTNERS.top);
    expect(layersFor(hoodie).map((l) => l.file)).toContain(BASE_LAYERS.tudung);
    expect(layersFor(lagi).map((l) => l.file)).toContain(BASE_LAYERS.body);
  });
});
