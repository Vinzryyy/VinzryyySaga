import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cwd } from 'node:process';
import { describe, expect, it } from 'vitest';
import { ABOUT_MAX, BASE_CREDIT, BASE_LAYERS, CANVAS_ASPECT, DEFAULT_BG, DEFAULT_SET, LEMARI_IN_HUB, LEMARI_ITEMS, LEMARI_SETS, SIDE_SLOTS, SIDE_SUFFIX, SLOTS } from '../../data/lemari';
import { PAGES } from '../pageMeta';
import {
  applySet,
  cleanName,
  creditsFor,
  clearSlot,
  decodeOutfit,
  defaultOutfit,
  describeOutfit,
  encodeOutfit,
  layersFor,
  matchSet,
  openingOutfit,
  pushHistory,
  randomOutfit,
  sameLook,
  setSide,
  setTint,
  sideOf,
  startingOutfit,
  toggleItem,
  wearItem,
} from '../lemari';

const items = [
  { id: 'bg-a', slot: 'bg', name: 'Latar A', file: 'bg_a', credit: 'X' },
  { id: 'bg-b', slot: 'bg', name: 'Latar B', file: 'bg_b', credit: 'X' },
  { id: 'dress-a', slot: 'dress', name: 'Dress A', file: 'dress_a', credit: 'Ilus 1', tintable: true },
  { id: 'top-a', slot: 'top', name: 'Atasan A', file: 'top_a', credit: 'Ilus 2' },
  { id: 'bottom-a', slot: 'bottom', name: 'Rok A', file: 'bottom_a', credit: 'Ilus 2' },
  { id: 'shoes-a', slot: 'shoes', name: 'Sepatu A', file: 'shoes_a', credit: 'Ilus 1' },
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
  });
});

describe('randomOutfit', () => {
  it('is always valid and skips locked items', () => {
    let seed = 1;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let n = 0; n < 200; n += 1) {
      const o = randomOutfit(items, rng);
      expect(o.bg).toBeTruthy();
      expect(o.dress && (o.top || o.bottom)).toBeFalsy();
      expect(o.accHead).toBeUndefined();
    }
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
});

describe('layers, text, credits', () => {
  it('stacks bottom to top', () => {
    expect(layersFor({ bg: 'bg-a', dress: 'dress-a', shoes: 'shoes-a' }, items).map((l) => l.file)).toEqual([
      'bg_a', BASE_LAYERS.body, 'dress_a', 'shoes_a',
    ]);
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
    }
    expect(manifest.files[BASE_LAYERS.body]).toBeTruthy();
    expect(ids.has(DEFAULT_BG)).toBe(true);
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
    if (!LEMARI_IN_HUB) expect(inSitemap, 'public/sitemap.xml').toBe(false);
  });

  it("a song's one-line story is short enough for the card", () => {
    for (const set of LEMARI_SETS) {
      if (set.about === undefined) continue;
      expect(set.about.trim().length, set.id).toBeGreaterThan(0);
      expect(set.about.length, set.id).toBeLessThanOrEqual(ABOUT_MAX);
    }
  });
});
