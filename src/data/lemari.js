/**
 * Lemari Eli — wardrobe data for the dress-up game (/mini-games/lemari).
 *
 * Every layer file lives in public/minigames/lemari/{full,thumb}/<file>.webp,
 * built from assets/lemari/ by scripts/build-lemari-assets.mjs. All layers
 * share base_body's canvas, so they are stacked at 0,0 without offsets.
 * Illustrator brief and how to add an item: docs/lemari-eli.md.
 *
 * Item:
 *   id       unique, kebab-case; used in share links, never rename
 *   slot     one of SLOTS keys
 *   name     shown in the wardrobe and alt text
 *   file     layer file name without extension
 *   setId?   the Set Panggung it belongs to
 *   kostum?  a themed dress (period, festive, uniform): shown in the Kostum drawer, like every dress with a setId
 *   credit   who drew it (kept for the record; the game prints no credits)
 *   tags     theme tags, for Tema Hari Ini (phase 2, unused for now)
 *   unlock   null = open; reserved for Koleksi (phase 2)
 *   draft    true = placeholder art, shown with a "draft" label
 *   tintable true = can be recoloured with TINTS (never a stage costume: it keeps its own colours)
 *   colorways? the COLORWAYS ids it comes in, each colour its own file;
 *            the first is `file` itself
 *   added?   'YYYY-MM-DD' it joined the wardrobe: for NEW_DAYS days it is
 *            labelled "Baru" and comes first in its tab
 *   onlyShoes? the only shoes a dress is worn with, else barefoot (the
 *            yukata: its geta or none): putting it on takes other shoes
 *            off, and putting other shoes on takes it off
 *   noOuter? true = a dress or top whose sleeves (or whole shape) don't fit
 *            under a jacket: putting a Luaran on takes it off, and putting
 *            it on takes the Luaran off
 *   noHead?  true = a top with its hood up: putting it on takes the head
 *            accessory off, and putting one on swaps it for a simple top
 *   tinggi?  true = boots up the calf; noBoots? true = leg warmers, too wide
 *            for those: whichever goes on last takes the other off
 *   suasana? on a background or a Set Panggung: the weather in the room
 *            (components/lemari/Suasana.jsx)
 *   diDalam? the trousers these tall boots go inside: with them on, only
 *            the part below is drawn (`<file>-bawah`)
 *   shoesUnder? true = a dress whose skirt falls over tall boots: shoes are
 *            drawn under it, not over it (see LAYER_ORDER)
 *   belakang? true = part of it hangs behind Eli (a train): that part is a
 *            file of its own, `<file>-belakang`, drawn behind her body
 *   tanganDepan? true = a skirt as wide as her hands: her forearms and hands,
 *            and what she wears on them, are drawn in front of it
 */
import { LEMARI_VERSI } from './lemariVersi.js';


/**
 * Show the game card on /mini-games. On since 24 December 2026. To make the
 * game link-only again, turn this off, put `noindex` back on PAGES.lemari,
 * and take it out of the Games menu (siteConfig) and public/sitemap.xml.
 */
export const LEMARI_IN_HUB = true;

export const ASSET_BASE = '/minigames/lemari';
export const fullSrc = (file) => `${ASSET_BASE}/full/${file}.webp?v=${LEMARI_VERSI}`;
export const thumbSrc = (file) => `${ASSET_BASE}/thumb/${file}.webp?v=${LEMARI_VERSI}`;
/**
 * A background's wide version for the dressing room (`wide: true` on the
 * item): as tall as the canvas and centred on it, so drawn at the figure's
 * height and centre its floor meets the feet (scripts/lemari-wide/).
 */
export const wideSrc = (file) => `${ASSET_BASE}/wide/${file}.webp?v=${LEMARI_VERSI}`;

/** Width / height of the shared canvas (manifest.json `canvas`; a test checks they agree). */
export const CANVAS_ASPECT = 1240 / 1754;

/** `tudung`: Eli tanpa ujung rambut di luar bahu, untuk baju bertudung (`noHead`); `lengan`: tanpa ikal di ujung rambut, untuk lengan yang menutupi rambutnya (`tanpaIkal`). Dibuat scripts/lemari-neck.mjs. */
export const BASE_LAYERS = { body: 'base_body', tudung: 'base_body-tudung', lengan: 'base_body-lengan' };

/** The part of an item that hangs behind Eli (`belakang`): `<file>${BACK_SUFFIX}`. */
export const BACK_SUFFIX = '-belakang';

/** Eli's forearms and hands alone, drawn again in front of a wide skirt (`tanganDepan`). Made by scripts/lemari-neck.mjs. */
export const HANDS_LAYER = 'base_body-tangan';

/** Wardrobe tabs, in display order. */
export const SLOTS = [
  { key: 'dress', label: 'Dress', icon: 'ri-t-shirt-air-line' },
  { key: 'top', label: 'Atasan', icon: 'ri-t-shirt-line' },
  { key: 'bottom', label: 'Bawahan', icon: 'ri-layout-bottom-line' },
  { key: 'outer', label: 'Luaran', icon: 'ri-shirt-line' },
  { key: 'legs', label: 'Kaus Kaki', icon: 'ri-walk-line' },
  { key: 'shoes', label: 'Sepatu', icon: 'ri-footprint-line' },
  { key: 'accHead', label: 'Aksesori Kepala', icon: 'ri-vip-crown-2-line' },
  { key: 'accNeck', label: 'Aksesori Leher', icon: 'ri-heart-3-line' },
  { key: 'accHand', label: 'Aksesori Tangan', icon: 'ri-hand-heart-line' },
  { key: 'bg', label: 'Latar', icon: 'ri-landscape-line' },
];

/**
 * Bottom → top. 'body' is the base layer; the illustrated base keeps all of
 * the hair behind the shoulders, so clothes never cover it. Socks and tights
 * ('legs') are on the skin, under everything else. A bracelet sits on the
 * skin, under sleeves, gloves and the skirts drawn in front of the hands.
 * Shoes go under trousers, skirts and tops, so trousers fall over tall
 * boots, but over a dress: the VRoid dresses carry their own tights and
 * socks down to the toes. A dress with `shoesUnder` (a long skirt, no
 * tights) has them under it instead, so its skirt falls over tall boots:
 * layerOrder in src/lib/lemari.js. A dress is never worn with a top or
 * bottom, so shoes can sit between the two.
 */
export const LAYER_ORDER = ['bg', 'body', 'legs', 'accHand', 'dress', 'shoes', 'bottom', 'top', 'outer', 'accHead', 'accNeck'];

/**
 * Slots whose item can go on either side. A hand accessory is drawn on the
 * right wrist as seen on screen (Eli's left hand), where some costumes have
 * their own piece (Kinjirareta's ruffle), so it can move to the left wrist.
 * That side uses `<file>${SIDE_SUFFIX}`: the build script mirrors the item
 * about the figure's centre line, where base_body's arms are mirror images,
 * unless assets/lemari has the item's own copy (the watch, whose face would
 * read backwards).
 */
export const SIDE_SLOTS = ['accHand'];
export const SIDE_SUFFIX = '-kiri';
/** Sides as seen on screen, in screen order. 'kanan' is where the art is drawn. Share links use the ids. */
export const SIDES = [
  { id: 'kiri', label: 'Kiri', icon: 'ri-arrow-left-s-line' },
  { id: 'kanan', label: 'Kanan', icon: 'ri-arrow-right-s-line' },
];
export const DEFAULT_SIDE = 'kanan';

/**
 * Colour variants for tintable items, done with CSS filters on the layer
 * (so one drawing gives several colours). `swatch` is the dot shown in
 * the picker. Never rename an id: share links use it.
 */
export const TINTS = [
  { id: 'asli', label: 'Asli', swatch: 'linear-gradient(135deg,#f4f1ec 50%,#2b2b2b 50%)', filter: null },
  { id: 'burgundy', label: 'Burgundy', swatch: '#8a2a33', filter: 'sepia(1) saturate(3) hue-rotate(-45deg) brightness(0.65) contrast(1.1)' },
  { id: 'emas', label: 'Emas', swatch: '#c9a646', filter: 'sepia(1) saturate(1.8) hue-rotate(5deg) brightness(0.95)' },
  { id: 'aprikot', label: 'Aprikot', swatch: '#f0a060', filter: 'sepia(0.8) saturate(1.8) hue-rotate(-15deg) brightness(1.08)' },
  { id: 'biru', label: 'Biru Dream', swatch: '#34507e', filter: 'sepia(1) saturate(2) hue-rotate(185deg) brightness(0.8)' },
  { id: 'lavender', label: 'Lavender', swatch: '#a99ad6', filter: 'sepia(0.9) saturate(1.8) hue-rotate(215deg) brightness(1.02)' },
];

/**
 * Colours that come as their own files, for the VRoid clothes and
 * accessories, recoloured in Blender rather than by a filter. An item lists
 * the ones it comes in (`colorways`): the first is its own `file`, each
 * other colour is `<file>-<id>` (assets/lemari/acc-neck_pita-satin-pink.png).
 * They share the picker and the share-link token with TINTS
 * (`acc-pita-satin~pink`). Never rename an id: share links and file names
 * use it.
 */
export const COLORWAYS = [
  { id: 'asli', label: 'Asli', swatch: TINTS[0].swatch },
  { id: 'pink', label: 'Pink', swatch: '#f5a9c2' },
  { id: 'lavender', label: 'Lavender', swatch: '#bfa8ea' },
  { id: 'biru-muda', label: 'Biru Muda', swatch: '#a8cbf1' },
  { id: 'mint', label: 'Mint', swatch: '#9fdec7' },
  { id: 'kuning', label: 'Kuning', swatch: '#f4dc8f' },
  { id: 'merah', label: 'Merah', swatch: '#9e2433' },
  { id: 'hitam', label: 'Hitam', swatch: '#2f2c33' },
  { id: 'navy', label: 'Navy', swatch: '#2e3d6b' },
  { id: 'putih', label: 'Putih', swatch: '#f1eef2' },
  { id: 'hijau-tua', label: 'Hijau Tua', swatch: '#33614f' },
  { id: 'cokelat', label: 'Cokelat', swatch: '#7a5644' },
  { id: 'olive', label: 'Olive', swatch: '#7d8054' },
  { id: 'abu', label: 'Abu', swatch: '#a9a9ae' },
  { id: 'turquoise', label: 'Turquoise', swatch: '#4fc3bd' },
];

/** How long an item with `added` stays "Baru" (and first in its tab), in days. */
export const NEW_DAYS = 30;

export const DEFAULT_BG = 'bg-studio';

/** What Eli wears under a Luaran when the garment she had on doesn't fit under it. */
export const OUTER_PARTNERS = { top: 'top-kamisol-putih', bottom: 'bottom-jins-cutbray' };

/** A small whole-canvas copy of every layer, for the looks on the "Gayaku" shelf. */
export const miniSrc = (file) => `${ASSET_BASE}/mini/${file}.webp?v=${LEMARI_VERSI}`;

/**
 * The Set Panggung a first visit opens with, and Reset goes back to:
 * Eli's current costume (Kinjirareta Futari, Dream Bakudan), so the page
 * never greets people with the bare base drawing.
 */
export const DEFAULT_SET = 'kinjirareta';

/** The commissioned illustrations: base, stage costumes and tee. */
const ILLUSTRATION = 'Ilustrasi: komisi Armeniaca';

/** The base drawing is always on screen, so creditsFor() always lists it. */
export const BASE_CREDIT = ILLUSTRATION;

const stage = { credit: ILLUSTRATION, tags: ['panggung'], unlock: null, draft: false };

/** The second batch of stage looks. */
const kostum2 = { ...stage, added: '2026-12-24' };

/**
 * Everyday clothes from the same commission, drawn piece by piece (tops,
 * bottoms, socks, shoes) so they mix. Not costumes Eli wore, so they belong
 * to no Set Panggung. Drawn on a 3072 × 4096 canvas and moved onto
 * base_body's (scale 1 / 1.283, see docs/lemari-eli.md).
 */
const daily = { credit: ILLUSTRATION, unlock: null, draft: false, added: '2026-12-07' };

/** The second batch of the same everyday commission, same canvas. */
const komisi = { ...daily, added: '2026-12-23' };

/**
 * Clothes and accessories from VRoid Studio's preset items (pixiv's own;
 * free to use, also commercially), recoloured, posed to the base and
 * rendered by Armeniaca. Only the render is in this repo, never the mesh
 * or textures. Not costumes Eli wore, so they belong to no Set Panggung.
 * See docs/lemari-eli.md.
 */
const vroid = { credit: 'Model 3D: VRoid Studio (pixiv), dipaskan Armeniaca', unlock: null, draft: false };

/** Jackets and cardigans drawn as vectors for the game. */
const luaran = { credit: 'Armeniaca', unlock: null, draft: false, added: '2026-12-23' };

// Colour lists for `colorways` (the item's own file first). A VRoid dress
// isn't made again in a colour close to its own, and a dark one not in kuning.
const PASTEL = ['asli', 'pink', 'lavender', 'biru-muda', 'mint'];
const PASTEL_NOT_PINK = ['asli', 'lavender', 'biru-muda', 'mint', 'kuning'];
const PASTEL_NOT_BLUE = ['asli', 'pink', 'lavender', 'mint', 'kuning'];
// The cheongsam lolita joined in mint, so mint stays its own colour; the original is merah.
const LOLITA = ['mint', 'pink', 'lavender', 'biru-muda', 'kuning', 'merah', 'hitam', 'navy'];

export const LEMARI_ITEMS = [
  // Backgrounds: simple vector scenes by Armeniaca, each after a place in
  // Eli's archive; `note` is shown when it is picked.
  { id: 'bg-studio', slot: 'bg', name: 'Studio Krem', file: 'bg_studio', credit: 'Armeniaca', tags: ['santai'], unlock: null, draft: false, wide: true },
  { id: 'bg-teater', slot: 'bg', name: 'Panggung Teater', file: 'bg_teater', credit: 'Armeniaca', tags: ['panggung'], unlock: null, draft: false, wide: true, note: 'Theater JKT48 di fX Sudirman, Jakarta: panggung sebagian besar show Eli.' },
  { id: 'bg-teater-sementara', slot: 'bg', name: 'Teater Sementara', file: 'bg_teater-sementara', credit: 'Armeniaca', tags: ['panggung'], unlock: null, draft: false, wide: true, note: 'Teater Sementara di Surabaya dan Yogyakarta. Show ke-300 Eli digelar di Teater Sementara Surabaya, 7 Juli 2024.' },
  { id: 'bg-konser', slot: 'bg', name: 'Panggung Konser', file: 'bg_konser', credit: 'Armeniaca', tags: ['panggung', 'konser'], unlock: null, draft: false, wide: true, suasana: 'cahaya', note: 'Panggung besar seperti Konser Raya Indosiar, Musikaria, dan Request Hour.' },
  { id: 'bg-festival-prambanan', slot: 'bg', name: 'Festival Prambanan', file: 'bg_festival-prambanan', credit: 'Armeniaca', tags: ['panggung', 'festival', 'hujan'], unlock: null, draft: false, wide: true, suasana: 'hujan', note: 'Eli tampil di Prambanan Jazz (6 Juli 2025) dan Electriczone Prambanan (6 Desember 2025).' },
  { id: 'bg-seitansai', slot: 'bg', name: 'Seitansai', file: 'bg_seitansai', credit: 'Armeniaca', tags: ['seitansai', 'manis'], unlock: null, draft: false, wide: true, suasana: 'kelopak', note: 'Show ulang tahun di teater. Seitansai Eli terbaru digelar 21 Juni 2026.' },
  { id: 'bg-meet-greet', slot: 'bg', name: 'Meet & Greet', file: 'bg_meet-greet', credit: 'Armeniaca', tags: ['manis'], unlock: null, draft: false, wide: true, suasana: 'hati', note: 'Meet & Greet, tempat penggemar bertemu Eli langsung.' },
  { id: 'bg-kamar-live', slot: 'bg', name: 'Kamar Live', file: 'bg_kamar-live', credit: 'Armeniaca', tags: ['santai'], unlock: null, draft: false, wide: true, suasana: 'bintang', note: 'Sudut kamar saat live, seperti cermin pink di live Eli 25 November 2026.' },
  // Sepuluh tempat khayalan (bukan dari arsip Eli), dipilih supaya cocok dengan baju yang ada.
  { id: 'bg-bunga-matahari', slot: 'bg', name: 'Ladang Bunga Matahari', file: 'bg_bunga-matahari', credit: 'Armeniaca', tags: ['santai', 'manis'], unlock: null, draft: false, wide: true, suasana: 'serbuk', added: '2026-12-24', note: 'Tempat khayalan. Cocok dengan topi jerami dan gaun musim panas.' },
  { id: 'bg-pantai-senja', slot: 'bg', name: 'Pantai Senja', file: 'bg_pantai-senja', credit: 'Armeniaca', tags: ['santai', 'mermaid'], unlock: null, draft: false, wide: true, suasana: 'ombak', added: '2026-12-24', note: 'Tempat khayalan. Cocok dengan jepit kerang dan bintang laut.' },
  { id: 'bg-stasiun-gugur', slot: 'bg', name: 'Stasiun Musim Gugur', file: 'bg_stasiun-gugur', credit: 'Armeniaca', tags: ['santai', 'formal'], unlock: null, draft: false, wide: true, suasana: 'daun', added: '2026-12-24', note: 'Tempat khayalan yang terinspirasi judul lagu Kareha no Station, stasiun daun gugur.' },
  { id: 'bg-kafe-manis', slot: 'bg', name: 'Kafe Manis', file: 'bg_kafe-manis', credit: 'Armeniaca', tags: ['manis', 'santai'], unlock: null, draft: false, wide: true, suasana: 'hati', added: '2026-12-24', note: 'Tempat khayalan. Cocok dengan gaun berenda dan pita.' },
  { id: 'bg-kembang-api', slot: 'bg', name: 'Festival Kembang Api', file: 'bg_kembang-api', credit: 'Armeniaca', tags: ['festival', 'gelap'], unlock: null, draft: false, wide: true, suasana: 'kembangapi', added: '2026-12-24', note: 'Tempat khayalan. Cocok dengan yukata.' },
  { id: 'bg-kota-bersalju', slot: 'bg', name: 'Kota Bersalju', file: 'bg_kota-bersalju', credit: 'Armeniaca', tags: ['santai'], unlock: null, draft: false, wide: true, suasana: 'salju', added: '2026-12-24', note: 'Tempat khayalan. Cocok dengan sweter rajut dan kardigan.' },
  { id: 'bg-negeri-awan', slot: 'bg', name: 'Negeri Awan', file: 'bg_negeri-awan', credit: 'Armeniaca', tags: ['manis', 'seitansai'], unlock: null, draft: false, wide: true, suasana: 'bintang', added: '2026-12-24', note: 'Tempat khayalan. Cocok dengan warna permen.' },
  { id: 'bg-bawah-laut', slot: 'bg', name: 'Bawah Laut', file: 'bg_bawah-laut', credit: 'Armeniaca', tags: ['mermaid', 'manis'], unlock: null, draft: false, wide: true, suasana: 'gelembung', added: '2026-12-24', note: 'Tempat khayalan. Cocok dengan kostum putri duyung dan mutiara.' },
  { id: 'bg-taman-mawar', slot: 'bg', name: 'Taman Mawar Malam', file: 'bg_taman-mawar', credit: 'Armeniaca', tags: ['gelap', 'formal'], unlock: null, draft: false, wide: true, suasana: 'kunang', added: '2026-12-24', note: 'Tempat khayalan. Cocok dengan gaun hitam dan burgundy.' },
  { id: 'bg-kelas-sore', slot: 'bg', name: 'Kelas Sore', file: 'bg_kelas-sore', credit: 'Armeniaca', tags: ['santai', 'formal'], unlock: null, draft: false, wide: true, suasana: 'serbuk', added: '2026-12-24', note: 'Tempat khayalan. Cocok dengan seragam dan dasi.' },
  // Satu tempat untuk tiap lagu: digambar dari isi atau arti judulnya, dan dipakai `bg` di LEMARI_SETS.
  { id: 'bg-piano-hujan', slot: 'bg', name: 'Piano di Tengah Hujan', file: 'bg_piano-hujan', credit: 'Armeniaca', tags: ['panggung', 'formal', 'gelap'], unlock: null, draft: false, wide: true, suasana: 'hujan', added: '2026-12-24', note: 'Tempat khayalan dari lagu Ame no Pianist.' },
  { id: 'bg-halte-hujan', slot: 'bg', name: 'Halte Hujan', file: 'bg_halte-hujan', credit: 'Armeniaca', tags: ['santai'], unlock: null, draft: false, wide: true, suasana: 'hujan', added: '2026-12-24', note: 'Tempat khayalan dari lagu Manazashi Sayonara.' },
  { id: 'bg-danau-sunyi', slot: 'bg', name: 'Danau Sunyi', file: 'bg_danau-sunyi', credit: 'Armeniaca', tags: ['manis', 'formal'], unlock: null, draft: false, wide: true, suasana: 'kunang', added: '2026-12-24', note: 'Tempat khayalan dari lagu Kinjirareta Futari.' },
  { id: 'bg-teras-mawar-natal', slot: 'bg', name: 'Teras Mawar Natal', file: 'bg_teras-mawar-natal', credit: 'Armeniaca', tags: ['manis'], unlock: null, draft: false, wide: true, suasana: 'salju', added: '2026-12-24', note: 'Tempat khayalan dari lagu Manatsu no Christmas Rose.' },
  { id: 'bg-sabana-unta', slot: 'bg', name: 'Sabana Burung Unta', file: 'bg_sabana-unta', credit: 'Armeniaca', tags: ['santai'], unlock: null, draft: false, wide: true, suasana: 'serbuk', added: '2026-12-24', note: 'Tempat khayalan dari lagu Usotsuki na Dachou.' },
  { id: 'bg-lapangan-tenis', slot: 'bg', name: 'Lapangan Tenis Rumput', file: 'bg_lapangan-tenis', credit: 'Armeniaca', tags: ['santai'], unlock: null, draft: false, wide: true, suasana: 'serbuk', added: '2026-12-24', note: 'Tempat khayalan dari lagu Wimbledon e Tsureteitte.' },
  { id: 'bg-gang-rahasia', slot: 'bg', name: 'Gang Rahasia', file: 'bg_gang-rahasia', credit: 'Armeniaca', tags: ['gelap'], unlock: null, draft: false, wide: true, suasana: 'cahaya', added: '2026-12-24', note: 'Tempat khayalan dari lagu Renai Kinshi Jourei.' },
  { id: 'bg-taman-dua-jalan', slot: 'bg', name: 'Taman Dua Jalan', file: 'bg_taman-dua-jalan', credit: 'Armeniaca', tags: ['manis', 'santai'], unlock: null, draft: false, wide: true, suasana: 'kelopak', added: '2026-12-24', note: 'Tempat khayalan dari lagu Sahabat atau Cinta.' },
  { id: 'bg-bukit-perjalanan', slot: 'bg', name: 'Bukit Perjalanan', file: 'bg_bukit-perjalanan', credit: 'Armeniaca', tags: ['santai'], unlock: null, draft: false, wide: true, suasana: 'serbuk', added: '2026-12-24', note: 'Tempat khayalan dari lagu Nice To Meet You.' },
  { id: 'bg-rumah-mawar-biru', slot: 'bg', name: 'Rumah Kaca Mawar Biru', file: 'bg_rumah-mawar-biru', credit: 'Armeniaca', tags: ['gelap', 'formal'], unlock: null, draft: false, wide: true, suasana: 'kunang', added: '2026-12-24', note: 'Tempat khayalan dari lagu Blue Rose.' },
  { id: 'bg-aula-kaca-patri', slot: 'bg', name: 'Aula Kaca Patri', file: 'bg_aula-kaca-patri', credit: 'Armeniaca', tags: ['formal'], unlock: null, draft: false, wide: true, suasana: 'serbuk', added: '2026-12-24', note: 'Tempat khayalan dari lagu Junjou Shugi.' },
  { id: 'bg-tenda-peramal', slot: 'bg', name: 'Tenda Peramal', file: 'bg_tenda-peramal', credit: 'Armeniaca', tags: ['gelap', 'festival'], unlock: null, draft: false, wide: true, suasana: 'bintang', added: '2026-12-24', note: 'Tempat khayalan dari lagu Onna no Ko no Dairokkan.' },
  { id: 'bg-studio-lukis', slot: 'bg', name: 'Studio Warna Cinta', file: 'bg_studio-lukis', credit: 'Armeniaca', tags: ['manis', 'santai'], unlock: null, draft: false, wide: true, suasana: 'hati', added: '2026-12-24', note: 'Tempat khayalan dari lagu Ai no Iro.' },

  // Stage costumes. The illustrator drew each look as one file; it was split
  // into its dress and its shoes (scripts/split-lemari-look.mjs).
  { ...stage, id: 'dress-ntmu-isshou', slot: 'dress', name: 'Dress Nice To Meet You', file: 'dress_ntmu-isshou', setId: 'ntmu-isshou', tags: ['panggung', 'formal'], noOuter: true },
  { ...stage, id: 'dress-ame-no-pianist', slot: 'dress', name: 'Dress Ame no Pianist', file: 'dress_ame-no-pianist', setId: 'ame-no-pianist', noOuter: true },
  { ...stage, id: 'dress-kinjirareta', slot: 'dress', name: 'Dress Kinjirareta', file: 'dress_kinjirareta', setId: 'kinjirareta', shoesUnder: true, noOuter: true },
  { ...stage, id: 'dress-manatsu', slot: 'dress', name: 'Dress Manatsu', file: 'dress_manatsu', setId: 'manatsu', noOuter: true },
  { ...stage, id: 'dress-manazashi-sayonara', slot: 'dress', name: 'Dress Manazashi Sayonara', file: 'dress_manazashi-sayonara', setId: 'manazashi-sayonara' },
  { ...stage, id: 'dress-rkj', slot: 'dress', name: 'Dress RKJ', file: 'dress_rkj', setId: 'rkj' },
  { ...stage, id: 'dress-sahabat-atau-cinta', slot: 'dress', name: 'Dress Sahabat atau Cinta', file: 'dress_sahabat-atau-cinta', setId: 'sahabat-atau-cinta', shoesUnder: true, noOuter: true },
  { ...stage, id: 'dress-usotsuki-na-dachou', slot: 'dress', name: 'Dress Usotsuki na Dachou', file: 'dress_usotsuki-na-dachou', setId: 'usotsuki-na-dachou', noOuter: true },
  { ...stage, id: 'dress-wimbledon', slot: 'dress', name: 'Dress Wimbledon', file: 'dress_wimbledon', setId: 'wimbledon', noOuter: true },
  { ...kostum2, id: 'dress-himawari', slot: 'dress', name: 'Dress Himawari', file: 'dress_himawari', setId: 'himawari', tags: ['panggung', 'manis'], noOuter: true },
  { ...kostum2, id: 'dress-junjou-shugi', slot: 'dress', name: 'Dress Junjou Shugi', file: 'dress_junjou-shugi', setId: 'junjou-shugi', noOuter: true },
  { ...kostum2, id: 'dress-blue-rose', slot: 'dress', name: 'Dress & Jubah Blue Rose', file: 'dress_blue-rose', setId: 'blue-rose', noOuter: true },
  { ...kostum2, id: 'dress-onna-no-ko', slot: 'dress', name: 'Kostum Emas Dairokkan', file: 'dress_onna-no-ko', setId: 'onna-no-ko', noOuter: true },
  { ...kostum2, id: 'dress-kareha', slot: 'dress', name: 'Dress Kareha no Station', file: 'dress_kareha', setId: 'kareha', tags: ['panggung', 'formal'], shoesUnder: true, noOuter: true },
  { ...kostum2, id: 'dress-ai-no-iro', slot: 'dress', name: 'Dress Ai no Iro', file: 'dress_ai-no-iro', setId: 'ai-no-iro', tags: ['panggung', 'manis'], shoesUnder: true, noOuter: true },
  // VRoid dresses. Tights, stockings and socks are Eli's own legs from the
  // base, recoloured (striped for the apron dress), so they always fit her.
  { ...luaran, id: 'dress-lolita-kue', slot: 'dress', name: 'Gaun Lolita Kue', file: 'dress_lolita-kue', tags: ['manis', 'seitansai'], colorways: PASTEL_NOT_PINK, added: '2026-11-30', noOuter: true, tanpaIkal: true },
  { ...vroid, id: 'dress-celemek-renda', slot: 'dress', name: 'Gaun Celemek Renda', file: 'dress_celemek-renda', tags: ['manis'], colorways: PASTEL_NOT_BLUE, added: '2026-11-30', noOuter: true },
  { ...vroid, id: 'dress-pesta-bordir', slot: 'dress', name: 'Gaun Pesta Bordir', file: 'dress_pesta-bordir', tags: ['formal', 'konser'], colorways: PASTEL, added: '2026-11-30' },
  { ...vroid, id: 'dress-off-shoulder', slot: 'dress', name: 'Gaun Off-Shoulder', file: 'dress_off-shoulder', tags: ['formal', 'manis'], colorways: PASTEL_NOT_PINK, added: '2026-11-30' },
  { ...vroid, id: 'dress-gothic-kelelawar', slot: 'dress', kostum: true, name: 'Gaun Gothic Kelelawar', file: 'dress_gothic-kelelawar', tags: ['panggung', 'festival'], colorways: PASTEL, added: '2026-11-30', noOuter: true },
  { ...luaran, id: 'dress-maid', slot: 'dress', kostum: true, name: 'Gaun Maid', file: 'dress_maid', tags: ['manis'], colorways: PASTEL_NOT_PINK, added: '2026-11-30', noOuter: true, tanpaIkal: true },
  { ...luaran, id: 'dress-hanbok-aprikot', slot: 'dress', kostum: true, name: 'Hanbok Aprikot', file: 'dress_hanbok-aprikot', tags: ['manis', 'festival'], added: '2026-12-25', colorways: ['asli', 'lavender', 'biru-muda', 'mint', 'navy'], noOuter: true, tanpaIkal: true, note: 'Hanbok modern dengan ranting bunga aprikot di roknya.' },
  { ...luaran, id: 'dress-gaun-santa', slot: 'dress', kostum: true, name: 'Gaun Santa', file: 'dress_gaun-santa', tags: ['manis', 'festival'], added: '2026-12-25', colorways: ['merah', 'hijau-tua', 'pink', 'putih'], noOuter: true, tanpaIkal: true, note: 'Selamat Natal! Ada dua lonceng kecil di pitanya.' },
  { ...luaran, id: 'dress-kostum-sinterklas', slot: 'dress', kostum: true, name: 'Kostum Sinterklas', file: 'dress_kostum-sinterklas', tags: ['festival', 'santai'], added: '2026-12-25', colorways: ['merah', 'hijau-tua'], noOuter: true, tanpaIkal: true, note: 'Lengkapnya dengan Topi Santa, Janggut Sinterklas, dan Boots Bulu.' },
  { ...luaran, id: 'dress-kostum-rusa', slot: 'dress', kostum: true, name: 'Kostum Rusa', file: 'dress_kostum-rusa', tags: ['festival', 'manis'], added: '2026-12-25', colorways: ['cokelat', 'putih', 'pink'], noOuter: true, tanpaIkal: true, note: 'Lengkapnya dengan Bando Rusa dan Boots Bulu cokelat.' },
  { ...luaran, id: 'dress-dirndl', slot: 'dress', kostum: true, name: 'Dirndl', file: 'dress_dirndl', tags: ['manis', 'festival'], added: '2026-12-26', colorways: ['hijau-tua', 'merah', 'pink', 'biru-muda'], noOuter: true, tanpaIkal: true, note: 'Baju pesta desa dari Jerman dan Austria: korset bertali dan celemek.' },
  { ...luaran, id: 'dress-gaun-paris', slot: 'dress', name: 'Gaun Paris', file: 'dress_gaun-paris', tags: ['manis', 'santai'], added: '2026-12-26', colorways: ['hitam', 'navy', 'merah', 'putih'], noOuter: true, tanpaIkal: true, note: 'Coba dengan Baret.' },
  { ...luaran, id: 'dress-putri-eropa', slot: 'dress', kostum: true, name: 'Gaun Putri Eropa', file: 'dress_putri-eropa', tags: ['manis', 'festival'], added: '2026-12-26', colorways: ['pink', 'biru-muda', 'lavender', 'mint', 'kuning'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Gaun istana dengan deretan pita dan rok panjang.' },
  { ...luaran, id: 'dress-desa-bunga', slot: 'dress', name: 'Gaun Desa Bunga', file: 'dress_desa-bunga', tags: ['manis', 'santai'], added: '2026-12-26', colorways: ['putih', 'biru-muda', 'kuning', 'lavender'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Rok tiga tingkat bermotif bunga kecil.' },
  { ...luaran, id: 'dress-regency', slot: 'dress', kostum: true, name: 'Gaun Regency', file: 'dress_regency', tags: ['manis', 'formal'], added: '2026-12-26', colorways: ['biru-muda', 'putih', 'pink', 'mint', 'lavender'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Bangsawan Inggris awal 1800-an: pinggang tinggi dan bordir bunga di keliman.' },
  { ...luaran, id: 'dress-pesta-dansa', slot: 'dress', kostum: true, name: 'Gaun Pesta Dansa', file: 'dress_pesta-dansa', tags: ['manis', 'formal'], added: '2026-12-26', colorways: ['navy', 'pink', 'hijau-tua', 'lavender', 'kuning'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Gaun pesta dansa Inggris pertengahan 1800-an, dengan mawar di tiap lekuk roknya.' },
  { ...luaran, id: 'dress-gaun-victoria', slot: 'dress', kostum: true, name: 'Gaun Victoria', file: 'dress_gaun-victoria', tags: ['manis', 'formal'], added: '2026-12-26', colorways: ['hijau-tua', 'merah', 'navy', 'lavender', 'hitam'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Bangsawan Inggris akhir 1800-an: kerah tinggi, bros, dan lengan balon besar.' },
  { ...luaran, id: 'dress-baju-berkuda', slot: 'dress', kostum: true, name: 'Baju Berkuda', file: 'dress_baju-berkuda', tags: ['formal', 'santai'], added: '2026-12-26', colorways: ['merah', 'navy', 'hijau-tua', 'hitam'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Jas berkuda bangsawan Inggris dengan jabot putih.' },
  { ...luaran, id: 'dress-teh-sore', slot: 'dress', kostum: true, name: 'Gaun Teh Sore', file: 'dress_teh-sore', tags: ['manis', 'santai'], added: '2026-12-26', colorways: ['putih', 'biru-muda', 'mint', 'lavender'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Gaun renda untuk minum teh sore, gaya Inggris awal 1900-an.' },
  { ...luaran, id: 'dress-goguryeo', slot: 'dress', kostum: true, name: 'Busana Goguryeo', file: 'dress_goguryeo', tags: ['festival', 'formal'], added: '2026-12-26', colorways: ['merah', 'navy', 'hijau-tua', 'kuning'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Terinspirasi zaman Goguryeo: jaket panjang bersabuk dan rok lipit belang.' },
  { ...luaran, id: 'dress-silla', slot: 'dress', kostum: true, name: 'Busana Silla', file: 'dress_silla', tags: ['festival', 'formal'], added: '2026-12-26', colorways: ['pink', 'biru-muda', 'mint', 'lavender'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Terinspirasi zaman Silla Bersatu: rok setinggi dada dan selendang tipis.' },
  { ...luaran, id: 'dress-goryeo', slot: 'dress', kostum: true, name: 'Busana Goryeo', file: 'dress_goryeo', tags: ['festival', 'formal'], added: '2026-12-26', colorways: ['mint', 'pink', 'biru-muda', 'kuning'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Terinspirasi zaman Goryeo: jubah tipis di atas rok bermotif teratai.' },
  { ...luaran, id: 'dress-dangui', slot: 'dress', kostum: true, name: 'Dangui Joseon', file: 'dress_dangui', tags: ['festival', 'formal'], added: '2026-12-26', colorways: ['hijau-tua', 'pink', 'kuning', 'lavender', 'putih'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Atasan istana zaman Joseon dengan cap emas dan norigae.' },
  { ...luaran, id: 'dress-wonsam', slot: 'dress', kostum: true, name: 'Wonsam', file: 'dress_wonsam', tags: ['festival', 'formal'], added: '2026-12-26', colorways: ['merah', 'kuning', 'hijau-tua', 'navy'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Jubah upacara istana Joseon berlengan lebar dengan garis warna.' },
  { ...luaran, id: 'dress-putri-duyung', slot: 'dress', kostum: true, name: 'Gaun Putri Duyung', file: 'dress_putri-duyung', tags: ['manis', 'festival'], added: '2026-12-26', colorways: ['turquoise', 'biru-muda', 'lavender', 'kuning', 'pink'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Ekor bersisik dengan kerang dan mutiara. Coba dengan Jepit Bintang Laut.' },
  { ...luaran, id: 'dress-kebaya', slot: 'dress', kostum: true, name: 'Kebaya Modern', file: 'dress_kebaya', tags: ['manis', 'formal'], added: '2026-12-26', colorways: ['biru-muda', 'turquoise', 'kuning', 'putih', 'merah'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Kebaya kutubaru dengan tiga bros dan kain batik kawung.' },
  { ...luaran, id: 'dress-baju-bodo', slot: 'dress', kostum: true, name: 'Baju Bodo', file: 'dress_baju-bodo', tags: ['festival', 'formal'], added: '2026-12-26', colorways: ['pink', 'hijau-tua', 'kuning', 'biru-muda'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Terinspirasi busana Sulawesi Selatan: atasan longgar dan sarung kotak-kotak.' },
  { ...luaran, id: 'dress-kurung-minang', slot: 'dress', kostum: true, name: 'Baju Kurung Minang', file: 'dress_kurung-minang', tags: ['festival', 'formal'], added: '2026-12-26', colorways: ['merah', 'navy', 'hijau-tua', 'hitam'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Terinspirasi busana Minangkabau. Coba dengan Suntiang.' },
  { ...luaran, id: 'dress-kebaya-bali', slot: 'dress', kostum: true, name: 'Kebaya Bali', file: 'dress_kebaya-bali', tags: ['festival', 'formal'], added: '2026-12-26', colorways: ['putih', 'kuning', 'biru-muda', 'pink'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Terinspirasi busana Bali. Coba dengan Bunga Kamboja.' },
  { ...luaran, id: 'dress-kebaya-encim', slot: 'dress', kostum: true, name: 'Kebaya Encim', file: 'dress_kebaya-encim', tags: ['festival', 'formal'], added: '2026-12-26', colorways: ['putih', 'pink', 'biru-muda', 'kuning'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Terinspirasi kebaya Betawi: bordir bunga dan sarung buket.' },
  { ...luaran, id: 'dress-baju-dayak', slot: 'dress', kostum: true, name: 'Baju Dayak', file: 'dress_baju-dayak', tags: ['festival', 'formal'], added: '2026-12-26', colorways: ['hitam', 'merah', 'navy'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Terinspirasi busana Dayak di Kalimantan. Coba dengan Ikat Kepala Dayak.' },
  { ...luaran, id: 'dress-kebaya-ulos', slot: 'dress', kostum: true, name: 'Kebaya Ulos', file: 'dress_kebaya-ulos', tags: ['festival', 'formal'], added: '2026-12-26', colorways: ['merah', 'navy', 'putih', 'hitam'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Terinspirasi kain ulos Batak, tersampir di bahu.' },
  { ...luaran, id: 'dress-busana-aceh', slot: 'dress', kostum: true, name: 'Busana Aceh', file: 'dress_busana-aceh', tags: ['festival', 'formal'], added: '2026-12-26', colorways: ['hitam', 'kuning', 'merah', 'hijau-tua'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Terinspirasi busana Aceh: sabuk emas dan songket di atas celana panjang.' },
  { ...luaran, id: 'dress-piyama-beruang', slot: 'dress', name: 'Piyama Beruang', file: 'dress_piyama-beruang', tags: ['manis', 'santai'], added: '2026-12-26', colorways: ['asli', 'biru-muda', 'kuning', 'lavender'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Coba dengan Bando Telinga Beruang.' },
  { ...luaran, id: 'dress-majalah-putri', slot: 'dress', name: 'Gaun Majalah Putri', file: 'dress_majalah-putri', tags: ['manis', 'festival'], added: '2026-12-26', colorways: ['biru-muda', 'kuning', 'lavender', 'turquoise', 'pink'], noOuter: true, tanpaIkal: true, note: 'Gaun ala majalah putri. Coba dengan Layangan.' },
  { ...luaran, id: 'dress-overall', slot: 'dress', name: 'Overall Denim', file: 'dress_overall', tags: ['santai', 'manis'], added: '2026-12-26', colorways: ['biru-muda', 'navy', 'hitam', 'putih'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Sudah dengan kaos garis di dalamnya.' },
  { ...luaran, id: 'dress-renda-tumpuk', slot: 'dress', name: 'Rok Renda Tumpuk', file: 'dress_renda-tumpuk', tags: ['santai', 'manis'], added: '2026-12-26', colorways: ['biru-muda', 'navy', 'hitam'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Rok renda di atas jins, sudah dengan kaos garis.' },
  { ...luaran, id: 'dress-setelan-gradasi', slot: 'dress', name: 'Setelan Gradasi', file: 'dress_setelan-gradasi', tags: ['santai'], added: '2026-12-26', colorways: ['biru-muda', 'kuning', 'pink', 'turquoise'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Kilas tren 2020: setelan santai di rumah.' },
  { ...luaran, id: 'dress-gaun-smok', slot: 'dress', name: 'Gaun Smok', file: 'dress_gaun-smok', tags: ['santai', 'manis'], added: '2026-12-26', colorways: ['biru-muda', 'kuning', 'putih', 'lavender'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Kilas tren 2020: gaun rumahan yang nyaman.' },
  { ...luaran, id: 'dress-velour', slot: 'dress', name: 'Setelan Velour', file: 'dress_velour', tags: ['santai'], added: '2026-12-26', colorways: ['turquoise', 'pink', 'lavender', 'cokelat'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Kilas tren 2021: gaya awal 2000-an.' },
  { ...luaran, id: 'dress-balet', slot: 'dress', name: 'Setelan Balet', file: 'dress_balet', tags: ['manis'], added: '2026-12-26', colorways: ['biru-muda', 'pink', 'putih', 'hitam'], noOuter: true, tanpaIkal: true, note: 'Kilas tren 2022: gaya balet.' },
  { ...luaran, id: 'dress-setelan-jas', slot: 'dress', name: 'Setelan Jas Cerah', file: 'dress_setelan-jas', tags: ['formal'], added: '2026-12-26', colorways: ['pink', 'biru-muda', 'kuning', 'hijau-tua'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Kilas tren 2022: satu warna cerah dari atas sampai bawah.' },
  { ...luaran, id: 'dress-penjaga-satwa', slot: 'dress', kostum: true, name: 'Seragam Zoo Keeper', file: 'dress_penjaga-satwa', tags: ['santai', 'festival'], added: '2026-12-26', colorways: ['cokelat', 'biru-muda', 'hijau-tua'], noOuter: true, tanpaIkal: true, shoesUnder: true, note: 'Coba dengan Topi Safari, Boots Karet, dan Ember Pakan.' },
  { ...vroid, id: 'dress-lolita-cheongsam', slot: 'dress', name: 'Gaun Lolita Cheongsam', file: 'dress_lolita-cheongsam', tags: ['manis', 'formal'], colorways: LOLITA, added: '2026-11-30', noOuter: true },
  { ...vroid, id: 'dress-mawar-mutiara-pink', slot: 'dress', name: 'Gaun Mawar Mutiara', file: 'dress_mawar-mutiara-pink', tags: ['manis', 'formal'], added: '2026-11-30', noOuter: true },
  { ...vroid, id: 'dress-yukata-biru', slot: 'dress', kostum: true, name: 'Yukata Biru Muda', file: 'dress_yukata-biru', tags: ['festival', 'manis'], added: '2026-11-30', onlyShoes: ['shoes-geta-pink'], noOuter: true },
  { ...vroid, id: 'dress-kardigan-peach', slot: 'dress', name: 'Seragam Kardigan Peach', file: 'dress_kardigan-peach', tags: ['santai'], added: '2026-11-30', noOuter: true },
  { ...vroid, id: 'dress-jaket-lavender', slot: 'dress', name: 'Jaket Bertudung Lavender', file: 'dress_jaket-lavender', tags: ['santai'], added: '2026-11-30', noOuter: true },
  { ...daily, id: 'dress-rajut-cokelat', slot: 'dress', name: 'Gaun Rajut Cokelat', file: 'dress_rajut-cokelat', tags: ['santai', 'manis'], noOuter: true },
  { ...daily, id: 'dress-pinafore-hitam', slot: 'dress', name: 'Pinafore Hitam & Blus', file: 'dress_pinafore-hitam', tags: ['formal', 'manis'] },
  { ...komisi, id: 'dress-gingham-pink', slot: 'dress', name: 'Gaun Gingham Pink', file: 'dress_gingham-pink', tanpaIkal: true, tags: ['manis', 'seitansai'], noOuter: true },
  { ...komisi, id: 'dress-bunga-kuning', slot: 'dress', name: 'Gaun Panjang Bunga Kuning', file: 'dress_bunga-kuning', tanpaIkal: true, tags: ['manis', 'santai'], shoesUnder: true, noOuter: true },
  { ...komisi, id: 'dress-renda-putih', slot: 'dress', name: 'Gaun Panjang Renda Putih', file: 'dress_renda-putih', tags: ['manis', 'formal'], shoesUnder: true, noOuter: true },
  { ...komisi, id: 'dress-kotak-navy', slot: 'dress', name: 'Gaun Kotak Navy', file: 'dress_kotak-navy', tags: ['manis', 'formal'], noOuter: true },
  { ...komisi, id: 'dress-kerah-biru', slot: 'dress', name: 'Gaun Biru Kerah Putih', file: 'dress_kerah-biru', tags: ['manis', 'santai'], noOuter: true },
  { ...komisi, id: 'dress-halter-hitam', slot: 'dress', name: 'Gaun Halter Hitam', file: 'dress_halter-hitam', tags: ['formal', 'panggung'], shoesUnder: true },

  { ...stage, id: 'top-kaos-hitam', slot: 'top', name: 'Kaos Polos', file: 'top_kaos-hitam', tags: ['santai'], colorways: ['asli', 'putih', 'pink', 'lavender', 'biru-muda', 'mint', 'kuning', 'merah', 'navy'] },
  { ...daily, id: 'top-blus-biru-muda', slot: 'top', name: 'Blus Biru Muda', file: 'top_blus-biru-muda', tags: ['manis'], noOuter: true },
  // Sheer: a black inner tee (the commissioned Kaos Hitam, clipped to the
  // blouse) is baked into the file, so the base's tube top never shows through.
  { ...daily, id: 'top-blus-sifon-putih', slot: 'top', name: 'Blus Sifon Putih', file: 'top_blus-sifon-putih', tags: ['manis', 'santai'], noOuter: true },
  { ...daily, id: 'top-kamisol-putih', slot: 'top', name: 'Kamisol Putih', file: 'top_kamisol-putih', tags: ['santai'] },
  { ...daily, id: 'top-kamisol-abu', slot: 'top', name: 'Kamisol Abu', file: 'top_kamisol-abu', tags: ['santai'] },
  { ...daily, id: 'top-rib-krem', slot: 'top', name: 'Atasan Rib Krem', file: 'top_rib-krem', tags: ['santai'] },
  { ...daily, id: 'top-sweater-lilac', slot: 'top', name: 'Sweater Off-Shoulder Lilac', file: 'top_sweater-lilac', tags: ['santai', 'manis'], noOuter: true },
  // Worn as a top with a black inner tee baked in (like the sheer blouse), so
  // no other top's sleeves stick out from under it. The id keeps "outer-":
  // share links use it.
  { ...daily, id: 'outer-kardigan-krem', slot: 'top', name: 'Kardigan Krem', file: 'top_kardigan-krem', tags: ['santai', 'manis'], noOuter: true },
  { ...daily, id: 'top-sweater-garis-navy', slot: 'top', name: 'Sweater Garis Navy', file: 'top_sweater-garis-navy', tags: ['santai'], noOuter: true },
  // Motifnya digambar Armeniaca di atas Kaos Polos (scripts/lemari-motif.mjs).
  { ...stage, id: 'top-atasan-pelaut', slot: 'top', name: 'Atasan Pelaut', file: 'top_atasan-pelaut', tags: ['manis', 'santai'], added: '2026-12-24', noOuter: true, colorways: ['navy', 'pink', 'lavender'] },
  { ...stage, id: 'top-cheongsam-aprikot', slot: 'top', name: 'Cheongsam Aprikot', file: 'top_cheongsam-aprikot', tags: ['manis', 'formal'], added: '2026-12-24', noOuter: true, colorways: ['pink', 'mint', 'merah'], note: 'Bordirnya bunga aprikot, bunga Armeniaca.' },
  { ...stage, id: 'top-kaos-stroberi', slot: 'top', name: 'Kaos Stroberi', file: 'top_kaos-stroberi', tags: ['manis', 'santai'], added: '2026-12-24', colorways: ['putih', 'pink', 'kuning'] },
  { ...luaran, id: 'top-kaos-loreng', slot: 'top', name: 'Kaos Loreng', file: 'top_kaos-loreng', tags: ['santai'], added: '2026-12-26', colorways: ['olive', 'cokelat', 'biru-muda', 'pink'] },
  { ...luaran, id: 'top-tank-lucu', slot: 'top', name: 'Tank Top Lucu', file: 'top_tank-lucu', tags: ['santai', 'manis'], added: '2026-12-26', colorways: ['putih', 'kuning', 'biru-muda', 'mint'], note: 'Gambarnya beda di tiap warna.' },
  { ...luaran, id: 'top-rompi-argyle', slot: 'top', name: 'Rompi Argyle', file: 'top_rompi-argyle', tags: ['manis', 'santai'], added: '2026-12-26', colorways: ['biru-muda', 'kuning', 'navy', 'hijau-tua'], noOuter: true, note: 'Sudah dengan kemeja putih di dalamnya.' },
  { ...luaran, id: 'top-blus-polkadot', slot: 'top', name: 'Blus Polkadot', file: 'top_blus-polkadot', tags: ['manis', 'formal'], added: '2026-12-26', colorways: ['putih', 'biru-muda', 'hitam', 'merah'], noOuter: true },
  { ...luaran, id: 'top-jaket-kerah-tinggi', slot: 'top', name: 'Jaket Kerah Tinggi', file: 'top_jaket-kerah-tinggi', tags: ['santai'], added: '2026-12-26', colorways: ['navy', 'kuning', 'hitam', 'turquoise'], noOuter: true },
  { ...luaran, id: 'top-peplum', slot: 'top', name: 'Atasan Peplum', file: 'top_peplum', tags: ['manis'], added: '2026-12-26', colorways: ['biru-muda', 'kuning', 'putih', 'merah'], noOuter: true },
  { ...luaran, id: 'top-sweater-catur', slot: 'top', name: 'Sweater Papan Catur', file: 'top_sweater-catur', tags: ['santai'], added: '2026-12-26', colorways: ['biru-muda', 'kuning', 'hitam', 'hijau-tua'], noOuter: true, note: 'Kilas tren 2021.' },
  { ...luaran, id: 'top-sweater-bahu', slot: 'top', name: 'Sweater di Bahu', file: 'top_sweater-bahu', tags: ['santai', 'formal'], added: '2026-12-26', colorways: ['putih', 'biru-muda', 'navy', 'cokelat'], noOuter: true, note: 'Kilas tren 2023: sweater disampirkan di bahu.' },
  { ...luaran, id: 'top-blus-boho', slot: 'top', name: 'Blus Boho', file: 'top_blus-boho', tags: ['santai', 'manis'], added: '2026-12-26', colorways: ['putih', 'biru-muda', 'cokelat', 'hijau-tua'], noOuter: true, note: 'Kilas tren 2024.' },
  { ...luaran, id: 'top-kemeja-kantor', slot: 'top', name: 'Kemeja Kantor', file: 'top_kemeja-kantor', tags: ['formal'], added: '2026-12-26', colorways: ['biru-muda', 'putih', 'pink', 'navy'] },
  { ...luaran, id: 'top-blus-pita-satin', slot: 'top', name: 'Blus Pita Satin', file: 'top_blus-pita-satin', tags: ['formal', 'manis'], added: '2026-12-26', colorways: ['putih', 'biru-muda', 'merah', 'hijau-tua'] },
  { ...luaran, id: 'top-batik-jumat', slot: 'top', name: 'Batik Jumat', file: 'top_batik-jumat', tags: ['formal'], added: '2026-12-26', colorways: ['navy', 'biru-muda', 'merah', 'turquoise'], noOuter: true, note: 'Buat hari Jumat di kantor.' },
  { ...luaran, id: 'top-rompi-kantor', slot: 'top', name: 'Rompi Kantor', file: 'top_rompi-kantor', tags: ['formal'], added: '2026-12-26', colorways: ['abu', 'cokelat', 'navy', 'hitam'], noOuter: true, note: 'Sudah dengan kemeja di dalamnya.' },
  { ...luaran, id: 'top-jersey-basket', slot: 'top', name: 'Jersey Basket', file: 'top_jersey-basket', tags: ['santai'], added: '2026-12-26', noOuter: true, colorways: ['navy', 'kuning', 'merah', 'hitam'], note: 'Pasangan Celana Basket.' },
  { ...stage, id: 'top-kaos-garis', slot: 'top', name: 'Kaos Garis', file: 'top_kaos-garis', tags: ['santai', 'manis'], added: '2026-12-24', colorways: ['pink', 'biru-muda', 'lavender'] },
  { ...stage, id: 'top-kaos-hati', slot: 'top', name: 'Kaos Hati', file: 'top_kaos-hati', tags: ['santai', 'manis'], added: '2026-12-24', colorways: ['putih', 'pink', 'lavender'] },
  // Digambar Armeniaca (scripts/lemari-luaran/atasan.mjs).
  { ...luaran, id: 'top-hoodie-es-krim', slot: 'top', name: 'Hoodie Es Krim', file: 'top_hoodie-es-krim', tags: ['santai', 'manis'], added: '2026-12-24', noOuter: true, colorways: ['mint', 'pink', 'lavender', 'putih'] },
  { ...luaran, id: 'top-sweater-natal', slot: 'top', name: 'Sweater Natal', file: 'top_sweater-natal', tags: ['santai', 'manis'], added: '2026-12-25', colorways: ['merah', 'hijau-tua', 'putih', 'pink'], noOuter: true, tanpaIkal: true, note: 'Rajutan salju, pohon Natal, dan hati.' },
  // Digambar ulang dari model blus ビンの工房 (scripts/lemari-luaran/atasan.mjs).
  { ...luaran, id: 'top-blus-rimpel', slot: 'top', name: 'Blus Rimpel', file: 'top_blus-rimpel', tags: ['manis', 'formal'], added: '2026-12-24', noOuter: true, colorways: ['pink', 'lavender', 'biru-muda', 'putih'], credit: 'Ilustrasi: Armeniaca, model blus: ビンの工房 (BOOTH)' },
  // Bayangan kainnya dari tekstur BLUE & GREY (scripts/lemari-luaran/hoodie-aprikot.mjs).
  { ...luaran, id: 'top-hoodie-aprikot', slot: 'top', name: 'Hoodie Aprikot', file: 'top_hoodie-aprikot', tags: ['santai', 'manis'], added: '2026-12-24', noOuter: true, colorways: ['pink', 'putih', 'hitam', 'lavender'], note: 'Bordir di dadanya bunga aprikot, bunga Armeniaca.', credit: 'Ilustrasi: Armeniaca, tekstur kain: BLUE & GREY (BOOTH)' },
  { ...luaran, id: 'top-kardigan-pita', slot: 'top', name: 'Kardigan Pita', file: 'top_kardigan-pita', tags: ['manis', 'santai'], added: '2026-12-24', noOuter: true, colorways: ['pink', 'lavender', 'biru-muda', 'mint', 'kuning', 'putih'], note: 'Bordir kecil di dadanya bunga aprikot, bunga Armeniaca.' },
  { ...komisi, id: 'top-hoodie-kucing', slot: 'top', name: 'Hoodie Kucing Putih', file: 'top_hoodie-kucing', tags: ['santai', 'manis'], noOuter: true, noHead: true },
  { ...komisi, id: 'top-sweater-rajut-krem', slot: 'top', name: 'Sweater Rajut Krem', file: 'top_sweater-rajut-krem', tanpaIkal: true, tags: ['santai', 'manis'], noOuter: true },
  { ...komisi, id: 'top-hanbok-merah', slot: 'top', name: 'Atasan Hanbok Merah', file: 'top_hanbok-merah', tags: ['festival', 'manis'], added: '2026-12-27', noOuter: true },

  // Luaran, digambar Armeniaca (scripts/lemari-luaran/luaran.mjs): selalu
  // terbuka di depan, jadi baju di dalamnya tetap kelihatan.
  { ...luaran, id: 'outer-jaket-denim', slot: 'outer', name: 'Jaket Denim', file: 'outer_jaket-denim', tags: ['santai', 'festival'], colorways: ['biru-muda', 'navy', 'hitam'] },
  { ...luaran, id: 'outer-kardigan-rajut', slot: 'outer', name: 'Kardigan Rajut Panjang', file: 'outer_kardigan-rajut', tags: ['santai', 'manis'], colorways: ['kuning', 'pink', 'lavender', 'mint'] },
  { ...luaran, id: 'outer-blazer', slot: 'outer', name: 'Blazer Burgundy', file: 'outer_blazer', tags: ['formal', 'panggung'], colorways: ['merah', 'hitam', 'navy', 'pink'], note: 'Burgundy, warna utama Armeniaca.' },
  { ...luaran, id: 'outer-varsity', slot: 'outer', name: 'Jaket Varsity E', file: 'outer_varsity', tags: ['santai', 'konser'], colorways: ['navy', 'merah', 'hitam', 'mint'], note: 'E untuk Eli.' },
  { ...luaran, id: 'outer-hoodie', slot: 'outer', name: 'Hoodie Ritsleting', file: 'outer_hoodie', tags: ['santai'], colorways: ['lavender', 'pink', 'biru-muda', 'hitam'] },
  { ...luaran, id: 'outer-jas-hujan', slot: 'outer', name: 'Jas Hujan', file: 'outer_jas-hujan', tags: ['hujan', 'santai', 'manis'], colorways: ['kuning', 'biru-muda', 'pink'] },
  { ...luaran, id: 'outer-kardigan-rimpel', slot: 'outer', name: 'Kardigan Rimpel', file: 'outer_kardigan-rimpel', tags: ['manis', 'santai'], added: '2026-12-25', colorways: ['pink', 'putih', 'lavender', 'biru-muda', 'kuning'], note: 'Bordir kecil di dadanya bunga aprikot, asal nama Armeniaca.' },
  { ...luaran, id: 'outer-bolero-renda', slot: 'outer', name: 'Bolero Renda', file: 'outer_bolero-renda', tags: ['manis', 'formal'], added: '2026-12-25', colorways: ['putih', 'hitam', 'pink'], note: 'Motif rendanya bunga aprikot.' },
  { ...luaran, id: 'outer-jaket-pelaut', slot: 'outer', name: 'Jaket Pelaut', file: 'outer_jaket-pelaut', tags: ['manis', 'panggung'], added: '2026-12-25', colorways: ['navy', 'pink', 'putih'], note: 'Teman Rok Pelaut.' },
  { ...luaran, id: 'outer-jaket-tweed', slot: 'outer', name: 'Jaket Tweed', file: 'outer_jaket-tweed', tags: ['manis', 'formal'], added: '2026-12-25', colorways: ['pink', 'putih', 'biru-muda', 'hitam'], note: 'Satu setelan dengan Rok Tweed.' },
  { ...luaran, id: 'outer-jaket-bulu', slot: 'outer', name: 'Jaket Bulu', file: 'outer_jaket-bulu', tags: ['manis', 'santai'], added: '2026-12-25', colorways: ['putih', 'pink', 'lavender', 'hitam'] },
  { ...luaran, id: 'outer-bomber', slot: 'outer', name: 'Jaket Bomber', file: 'outer_bomber', tags: ['santai'], added: '2026-12-25', colorways: ['biru-muda', 'pink', 'putih', 'hitam'], note: 'Ranting kecil di dadanya bunga aprikot.' },
  { ...luaran, id: 'outer-trench-coat', slot: 'outer', name: 'Trench Coat', file: 'outer_trench-coat', tags: ['santai', 'hujan'], added: '2026-12-26', colorways: ['asli', 'biru-muda', 'pink', 'hitam'], note: 'Mantel panjang untuk hari berangin.' },
  { ...luaran, id: 'outer-jaket-kulit', slot: 'outer', name: 'Jaket Kulit', file: 'outer_jaket-kulit', tags: ['santai'], added: '2026-12-26', colorways: ['hitam', 'cokelat', 'navy', 'putih'], note: 'Jaket motor. Coba dengan Boots Motor.' },
  { ...luaran, id: 'outer-kemeja-kotak', slot: 'outer', name: 'Kemeja Kotak', file: 'outer_kemeja-kotak', tags: ['santai'], added: '2026-12-26', colorways: ['biru-muda', 'kuning', 'merah', 'hijau-tua'], note: 'Coba dengan Tank Top Lucu dan Jins Longgar.' },
  { ...luaran, id: 'outer-kardigan-mentega', slot: 'outer', name: 'Kardigan Mentega', file: 'outer_kardigan-mentega', tags: ['santai', 'manis'], added: '2026-12-26', colorways: ['kuning', 'biru-muda', 'putih', 'pink'], note: 'Kuning mentega, warna tren 2026.' },
  { ...luaran, id: 'outer-jaket-barn', slot: 'outer', name: 'Jaket Barn', file: 'outer_jaket-barn', tags: ['santai'], added: '2026-12-26', colorways: ['olive', 'cokelat', 'navy', 'putih'], note: 'Kilas tren 2025. Coba dengan Boots Koboi.' },
  { ...luaran, id: 'outer-blazer-panjang', slot: 'outer', name: 'Blazer Panjang', file: 'outer_blazer-panjang', tags: ['formal'], added: '2026-12-26', colorways: ['putih', 'biru-muda', 'abu', 'cokelat'], note: 'Coba dengan Kemeja Kantor dan Rok Span Midi.' },

  // Rok lipit yang digambar Armeniaca (scripts/lemari-luaran/rok.mjs).
  { ...luaran, id: 'bottom-rok-kotak', slot: 'bottom', name: 'Rok Kotak', file: 'bottom_rok-kotak', tags: ['manis', 'santai'], added: '2026-12-24', colorways: ['pink', 'lavender', 'biru-muda'] },
  { ...luaran, id: 'bottom-rok-pelaut', slot: 'bottom', name: 'Rok Pelaut', file: 'bottom_rok-pelaut', tags: ['manis', 'santai'], added: '2026-12-24', colorways: ['navy', 'pink', 'lavender'] },
  { ...luaran, id: 'bottom-rok-aprikot', slot: 'bottom', name: 'Rok Aprikot', file: 'bottom_rok-aprikot', tags: ['manis', 'formal'], added: '2026-12-24', colorways: ['pink', 'mint', 'merah'], note: 'Ranting bunga aprikot di kelimannya, bunga Armeniaca.' },
  { ...luaran, id: 'bottom-rok-tweed', slot: 'bottom', name: 'Rok Tweed', file: 'bottom_rok-tweed', tags: ['manis', 'formal'], added: '2026-12-25', colorways: ['pink', 'putih', 'biru-muda', 'hitam'], note: 'Satu setelan dengan Jaket Tweed.' },
  { ...luaran, id: 'bottom-rok-panjang-tebal', slot: 'bottom', name: 'Rok Panjang Tebal', file: 'bottom_rok-panjang-tebal', tags: ['santai', 'formal'], added: '2026-12-26', colorways: ['cokelat', 'olive', 'hitam', 'navy'] },
  { ...luaran, id: 'bottom-celana-basket', slot: 'bottom', name: 'Celana Basket', file: 'bottom_celana-basket', tags: ['santai'], added: '2026-12-26', colorways: ['navy', 'kuning', 'merah', 'hitam'] },
  { ...luaran, id: 'bottom-jins-longgar', slot: 'bottom', name: 'Jins Longgar', file: 'bottom_jins-longgar', tags: ['santai'], added: '2026-12-26', colorways: ['biru-muda', 'navy', 'hitam', 'putih'] },
  { ...luaran, id: 'bottom-celana-barrel', slot: 'bottom', name: 'Celana Barrel', file: 'bottom_celana-barrel', tags: ['santai'], added: '2026-12-26', colorways: ['biru-muda', 'putih', 'olive', 'cokelat'] },
  { ...luaran, id: 'bottom-celana-capri', slot: 'bottom', name: 'Celana Capri', file: 'bottom_celana-capri', tags: ['santai', 'manis'], added: '2026-12-26', colorways: ['hitam', 'putih', 'biru-muda', 'merah'] },
  { ...luaran, id: 'bottom-rok-denim-panjang', slot: 'bottom', name: 'Rok Denim Panjang', file: 'bottom_rok-denim-panjang', tags: ['santai'], added: '2026-12-26', colorways: ['biru-muda', 'navy', 'hitam', 'putih'], note: 'Kilas tren 2023.' },
  { ...luaran, id: 'bottom-rok-balon', slot: 'bottom', name: 'Rok Balon', file: 'bottom_rok-balon', tags: ['manis'], added: '2026-12-26', colorways: ['biru-muda', 'kuning', 'putih', 'hitam'], note: 'Kilas tren 2024.' },
  { ...luaran, id: 'bottom-celana-bahan', slot: 'bottom', name: 'Celana Bahan', file: 'bottom_celana-bahan', tags: ['formal'], added: '2026-12-26', colorways: ['hitam', 'putih', 'navy', 'abu'] },
  { ...luaran, id: 'bottom-rok-span', slot: 'bottom', name: 'Rok Span Midi', file: 'bottom_rok-span', tags: ['formal'], added: '2026-12-26', colorways: ['hitam', 'navy', 'cokelat', 'abu'] },
  { ...daily, id: 'bottom-rok-lipit-hitam', slot: 'bottom', name: 'Rok Lipit Hitam', file: 'bottom_rok-lipit-hitam', tags: ['manis'] },
  { ...daily, id: 'bottom-rok-tali-lilac', slot: 'bottom', name: 'Rok Mini Lilac', file: 'bottom_rok-tali-lilac', tags: ['santai', 'manis'] },
  { ...daily, id: 'bottom-jins-cutbray', slot: 'bottom', name: 'Jins Cutbray', file: 'bottom_jins-cutbray', tags: ['santai'] },
  { ...daily, id: 'bottom-jogger-abu', slot: 'bottom', name: 'Celana Jogger Abu', file: 'bottom_jogger-abu', tags: ['santai'] },
  { ...daily, id: 'bottom-kargo-krem', slot: 'bottom', name: 'Celana Kargo Krem', file: 'bottom_kargo-krem', tags: ['santai', 'festival'] },
  { ...daily, id: 'bottom-celana-pendek-hitam', slot: 'bottom', name: 'Celana Pendek Hitam', file: 'bottom_celana-pendek-hitam', tags: ['santai'] },
  { ...komisi, id: 'bottom-rok-peach', slot: 'bottom', name: 'Rok Flare Peach', file: 'bottom_rok-peach', tags: ['manis', 'santai'] },
  { ...komisi, id: 'bottom-celana-pendek-putih', slot: 'bottom', name: 'Celana Pendek Putih', file: 'bottom_celana-pendek-putih', tags: ['santai'] },
  { ...komisi, id: 'bottom-kargo-pendek-hitam', slot: 'bottom', name: 'Kargo Pendek Hitam', file: 'bottom_kargo-pendek-hitam', tags: ['santai', 'festival'] },
  // Pendek di depan, berekor panjang di belakang kaki Eli (scripts/lemari-kiriman/rok-ekor.mjs).
  { ...komisi, id: 'bottom-rok-ekor-hitam', slot: 'bottom', name: 'Rok Ekor Hitam', file: 'bottom_rok-ekor-hitam', tags: ['formal', 'panggung', 'gelap'], added: '2026-12-27', belakang: true, tanganDepan: true },

  { ...daily, id: 'legs-kaus-kaki-putih', slot: 'legs', name: 'Kaus Kaki Pastel', file: 'legs_kaus-kaki-putih', tags: ['santai'], colorways: ['asli', 'pink', 'lavender', 'biru-muda', 'mint', 'kuning'] },
  { ...daily, id: 'legs-kaus-kaki-kerut', slot: 'legs', name: 'Kaus Kaki Kerut', file: 'legs_kaus-kaki-kerut', tags: ['manis', 'santai'] },
  { ...luaran, id: 'legs-leg-warmer', slot: 'legs', name: 'Leg Warmer', file: 'legs_leg-warmer', tags: ['santai', 'manis'], added: '2026-12-25', colorways: ['putih', 'pink', 'lavender', 'hitam'], noBoots: true },
  { ...luaran, id: 'legs-kaus-kaki-permen', slot: 'legs', name: 'Kaus Kaki Permen', file: 'legs_kaus-kaki-permen', tags: ['festival', 'manis'], added: '2026-12-25', colorways: ['merah', 'hijau-tua', 'pink'], note: 'Bergaris seperti permen tongkat Natal.' },
  { ...daily, id: 'legs-kaus-kaki-renda', slot: 'legs', name: 'Kaus Kaki Renda', file: 'legs_kaus-kaki-renda', tags: ['manis'] },
  { ...daily, id: 'legs-stoking-hitam', slot: 'legs', name: 'Stoking Hitam Tipis', file: 'legs_stoking-hitam', tags: ['formal', 'panggung'] },
  { ...komisi, id: 'legs-kaus-kaki-lipat', slot: 'legs', name: 'Kaus Kaki Lipat', file: 'legs_kaus-kaki-lipat', tags: ['manis', 'santai'] },
  { ...komisi, id: 'legs-kaus-kaki-hitam', slot: 'legs', name: 'Kaus Kaki Gelap', file: 'legs_kaus-kaki-hitam', tags: ['santai'], colorways: ['asli', 'merah', 'navy', 'hijau-tua', 'cokelat'] },
  { ...komisi, id: 'legs-overknee-putih', slot: 'legs', name: 'Kaus Kaki Panjang Putih', file: 'legs_overknee-putih', tags: ['manis'] },
  { ...komisi, id: 'legs-overknee-hitam', slot: 'legs', name: 'Kaus Kaki Panjang Hitam', file: 'legs_overknee-hitam', tags: ['formal', 'manis'] },

  { ...stage, id: 'shoes-boots-hitam', slot: 'shoes', name: 'Ankle Boots Hitam', file: 'shoes_boots-hitam', setId: 'ntmu-isshou', tags: ['panggung', 'hujan'] },
  { ...stage, id: 'shoes-boots-tali-hitam', slot: 'shoes', name: 'Boots Tali Hitam', file: 'shoes_boots-tali-hitam', setId: 'ame-no-pianist', tinggi: true },
  { ...kostum2, id: 'shoes-boots-tali-hitam-tinggi', slot: 'shoes', name: 'Boots Tali Tinggi', file: 'shoes_boots-tali-hitam-tinggi', setId: 'kareha', tinggi: true },
  { ...kostum2, id: 'shoes-boots-paha-hitam', slot: 'shoes', name: 'Boots Atas Lutut', file: 'shoes_boots-paha-hitam', setId: 'blue-rose', diDalam: ['bottom-jins-cutbray', 'bottom-jogger-abu'], tinggi: true },
  // One pair, drawn for both Manatsu and RKJ.
  { ...stage, id: 'shoes-boots-tali-hitam-lancip', slot: 'shoes', name: 'Boots Tali Hitam Lancip', file: 'shoes_boots-tali-hitam-lancip', tinggi: true },
  { ...stage, id: 'shoes-boots-tali-putih', slot: 'shoes', name: 'Boots Tali Putih', file: 'shoes_boots-tali-putih', setId: 'wimbledon', tinggi: true },
  { ...stage, id: 'shoes-flat-putih', slot: 'shoes', name: 'Flat Shoes Putih', file: 'shoes_flat-putih', setId: 'kinjirareta' },
  { ...stage, id: 'shoes-sandal-hak-hitam', slot: 'shoes', name: 'Sandal Hak Hitam', file: 'shoes_sandal-hak-hitam', setId: 'manazashi-sayonara' },
  { ...stage, id: 'shoes-sandal-t-strap', slot: 'shoes', name: 'Sandal T-Strap Hitam', file: 'shoes_sandal-t-strap', setId: 'sahabat-atau-cinta' },
  { ...stage, id: 'shoes-ankle-boots-putih', slot: 'shoes', name: 'Ankle Boots Putih', file: 'shoes_ankle-boots-putih', setId: 'usotsuki-na-dachou' },
  { ...vroid, id: 'shoes-platform-permen', slot: 'shoes', name: 'Sepatu Platform Permen', file: 'shoes_platform-permen', tags: ['manis', 'seitansai'], colorways: PASTEL_NOT_PINK, added: '2026-11-30' },
  { ...vroid, id: 'shoes-bot-hak-tebal', slot: 'shoes', name: 'Bot Hak Tebal', file: 'shoes_bot-hak-tebal', tags: ['manis', 'santai'], added: '2026-11-30', tinggi: true },
  { ...vroid, id: 'shoes-hak-permata', slot: 'shoes', name: 'Sepatu Hak Permata', file: 'shoes_hak-permata', tags: ['formal', 'konser'], colorways: PASTEL, added: '2026-11-30' },
  { ...vroid, id: 'shoes-hak-pita', slot: 'shoes', name: 'Sepatu Hak Pita', file: 'shoes_hak-pita', tags: ['formal', 'manis'], colorways: PASTEL_NOT_PINK, added: '2026-11-30' },
  { ...vroid, id: 'shoes-bot-gothic', slot: 'shoes', name: 'Bot Gothic', file: 'shoes_bot-gothic', tags: ['panggung', 'festival'], colorways: PASTEL, added: '2026-11-30' },
  { ...vroid, id: 'shoes-mary-jane-hitam', slot: 'shoes', name: 'Sepatu Mary Jane Hitam', file: 'shoes_mary-jane-hitam', tags: ['manis'], added: '2026-11-30' },
  { ...vroid, id: 'shoes-tali-bordir', slot: 'shoes', name: 'Sepatu Tali Bordir', file: 'shoes_tali-bordir', tags: ['manis', 'formal'], colorways: LOLITA, added: '2026-11-30' },
  { ...vroid, id: 'shoes-hak-mawar-pink', slot: 'shoes', name: 'Sepatu Hak Mawar', file: 'shoes_hak-mawar-pink', tags: ['manis', 'formal'], added: '2026-11-30' },
  { ...vroid, id: 'shoes-geta-pink', slot: 'shoes', name: 'Geta Tali Pink', file: 'shoes_geta-pink', tags: ['festival'], added: '2026-11-30' },
  { ...vroid, id: 'shoes-loafer-cokelat', slot: 'shoes', name: 'Loafer Cokelat', file: 'shoes_loafer-cokelat', tags: ['santai'], added: '2026-11-30' },
  { ...vroid, id: 'shoes-bot-lavender', slot: 'shoes', name: 'Sepatu Bot Lavender', file: 'shoes_bot-lavender', tags: ['santai', 'hujan'], added: '2026-11-30', tinggi: true },
  { ...daily, id: 'shoes-sneakers-hightop', slot: 'shoes', name: 'Sneakers High-Top', file: 'shoes_sneakers-hightop', tags: ['santai', 'festival'] },
  { ...daily, id: 'shoes-boots-selutut-hitam', slot: 'shoes', name: 'Boots Selutut Hitam', file: 'shoes_boots-selutut-hitam', tags: ['formal', 'hujan'], tinggi: true },
  { ...luaran, id: 'shoes-boots-bulu', slot: 'shoes', name: 'Boots Bulu', file: 'shoes_boots-bulu', tags: ['festival', 'santai', 'hujan'], added: '2026-12-25', colorways: ['hitam', 'cokelat', 'merah', 'putih'], tinggi: true },
  { ...luaran, id: 'shoes-boots-motor', slot: 'shoes', name: 'Boots Motor', file: 'shoes_boots-motor', tags: ['santai', 'hujan'], added: '2026-12-26', colorways: ['hitam', 'cokelat', 'putih', 'merah'], tinggi: true },
  { ...luaran, id: 'shoes-boots-koboi', slot: 'shoes', name: 'Boots Koboi', file: 'shoes_boots-koboi', tags: ['santai', 'festival'], added: '2026-12-26', colorways: ['cokelat', 'putih', 'hitam', 'biru-muda'], tinggi: true, note: 'Kilas tren 2025.' },
  { ...luaran, id: 'shoes-boots-karet', slot: 'shoes', name: 'Boots Karet', file: 'shoes_boots-karet', tags: ['santai', 'hujan'], added: '2026-12-26', colorways: ['hijau-tua', 'biru-muda', 'kuning', 'merah'], tinggi: true },
  { ...daily, id: 'shoes-loafer-hitam', slot: 'shoes', name: 'Loafer Hitam', file: 'shoes_loafer-hitam', tags: ['santai', 'manis'] },
  { ...daily, id: 'shoes-flat-pita-hitam', slot: 'shoes', name: 'Flat Pita Hitam', file: 'shoes_flat-pita-hitam', tags: ['manis'] },
  { ...komisi, id: 'shoes-flat-pita-pink', slot: 'shoes', name: 'Flat Pita Pink', file: 'shoes_flat-pita-pink', tags: ['manis'] },
  { ...komisi, id: 'shoes-strap-krem', slot: 'shoes', name: 'Sepatu Strap Krem', file: 'shoes_strap-krem', tags: ['santai', 'manis'] },
  { ...komisi, id: 'shoes-strap-hitam', slot: 'shoes', name: 'Sepatu Strap Hitam', file: 'shoes_strap-hitam', tags: ['santai'] },
  { ...komisi, id: 'shoes-flat-lancip-putih', slot: 'shoes', name: 'Flat Lancip Putih', file: 'shoes_flat-lancip-putih', tags: ['formal', 'manis'] },
  { ...komisi, id: 'shoes-flat-lancip-hitam', slot: 'shoes', name: 'Flat Lancip Hitam', file: 'shoes_flat-lancip-hitam', tags: ['formal'] },

  // Simple vector accessories by Armeniaca, after things that belong to Eli
  // and her fans; `note` is shown when one is worn.
  { id: 'acc-pita-burgundy', slot: 'accHead', name: 'Pita Burgundy', file: 'acc-head_pita-burgundy', credit: 'Armeniaca', tags: ['manis', 'seitansai'], unlock: null, draft: false, note: 'Burgundy, warna utama Armeniaca.' },
  { id: 'acc-bando-emas', slot: 'accHead', name: 'Bando Emas', file: 'acc-head_bando-emas', credit: 'Armeniaca', tags: ['formal'], unlock: null, draft: false },
  { id: 'acc-jepit-kerang', slot: 'accHead', name: 'Jepit Kerang Mutiara', file: 'acc-head_jepit-kerang', credit: 'Armeniaca', tags: ['mermaid', 'manis'], unlock: null, draft: false, note: 'Kerang dan mutiara, untuk Eli yang disebut penggemarnya "our beloved mermaid".' },
  { id: 'acc-mahkota-seitansai', slot: 'accHead', name: 'Mahkota Seitansai', file: 'acc-head_mahkota-seitansai', credit: 'Armeniaca', tags: ['seitansai', 'formal'], unlock: null, draft: false, note: 'Untuk seitansai, show ulang tahun Eli yang lahir 15 Juni.' },
  { id: 'acc-jepit-kucing', slot: 'accHead', name: 'Jepit Kucing', file: 'acc-head_jepit-kucing', credit: 'Armeniaca', tags: ['manis', 'santai'], unlock: null, draft: false, note: 'Untuk TanTan, kucing peliharaan Eli.' },
  { id: 'acc-mahkota-bunga', slot: 'accHead', name: 'Mahkota Bunga Aprikot', file: 'acc-head_mahkota-bunga-aprikot', credit: 'Armeniaca', tags: ['manis', 'seitansai'], unlock: null, draft: false, note: 'Bunga aprikot yang sedang mekar, seperti tagar #BloomInSpring milik Armeniaca.' },
  { id: 'acc-jepit-bintang-laut', slot: 'accHead', name: 'Jepit Bintang Laut', file: 'acc-head_jepit-bintang-laut', credit: 'Armeniaca', tags: ['mermaid', 'manis'], unlock: null, draft: false, note: 'Bintang laut, teman si mermaid.' },
  { id: 'acc-telinga-kucing', slot: 'accHead', name: 'Bando Telinga Kucing', file: 'acc-head_telinga-kucing', credit: 'Armeniaca', tags: ['manis', 'santai'], unlock: null, draft: false, note: 'Telinga kucing, untuk TanTan si kucing Eli.' },
  { id: 'acc-jepit-mutiara', slot: 'accHead', name: 'Jepit Mutiara', file: 'acc-head_jepit-mutiara', credit: 'Armeniaca', tags: ['mermaid', 'formal'], unlock: null, draft: false, note: 'Tiga jepit mutiara, untuk Eli si mermaid.' },
  { id: 'acc-pita-lembayung', slot: 'accHead', name: 'Pita Besar Lembayung', file: 'acc-head_pita-lembayung', credit: 'Armeniaca', tags: ['manis', 'panggung'], unlock: null, draft: false, note: 'Pita besar warna lembayung senja, dari kiasan di catchphrase Eli.' },
  { id: 'acc-pita-polkadot', slot: 'accHead', name: 'Pita Polkadot Pink', file: 'acc-head_pita-polkadot', credit: 'Armeniaca', tags: ['manis'], unlock: null, draft: false },
  { id: 'acc-pita-kembar', slot: 'accHead', name: 'Pita Kembar Aprikot', file: 'acc-head_pita-kembar', credit: 'Armeniaca', tags: ['manis'], unlock: null, draft: false, note: 'Warna aprikot, dari nama Armeniaca.' },
  { id: 'acc-bando-polkadot', slot: 'accHead', name: 'Bando Empuk Polkadot', file: 'acc-head_bando-polkadot', credit: 'Armeniaca', tags: ['manis', 'santai'], unlock: null, draft: false },
  { id: 'acc-telinga-kelinci', slot: 'accHead', name: 'Bando Telinga Kelinci', file: 'acc-head_telinga-kelinci', credit: 'Armeniaca', tags: ['manis', 'santai'], unlock: null, draft: false },
  { id: 'acc-baret', slot: 'accHead', name: 'Baret Burgundy', file: 'acc-head_baret', credit: 'Armeniaca', tags: ['santai', 'formal'], unlock: null, draft: false, note: 'Baret burgundy, warna utama Armeniaca.' },
  { id: 'acc-topi-pesta', slot: 'accHead', name: 'Topi Pesta', file: 'acc-head_topi-pesta', credit: 'Armeniaca', tags: ['seitansai', 'manis'], unlock: null, draft: false, note: 'Topi pesta untuk seitansai Eli, 15 Juni.' },
  { ...luaran, id: 'acc-topi-pet', slot: 'accHead', name: 'Topi Pet Suede', file: 'acc-head_topi-pet', tags: ['santai'], added: '2026-12-26', colorways: ['cokelat', 'hitam', 'olive', 'merah', 'biru-muda'] },
  { ...luaran, id: 'acc-topi-pet-kotak', slot: 'accHead', name: 'Topi Pet Kotak', file: 'acc-head_topi-pet-kotak', tags: ['santai'], added: '2026-12-26', colorways: ['abu', 'cokelat', 'pink', 'olive'] },
  { ...luaran, id: 'acc-topi-pet-perca', slot: 'accHead', name: 'Topi Pet Perca', file: 'acc-head_topi-pet-perca', tags: ['santai'], added: '2026-12-26', colorways: ['kuning', 'pink', 'biru-muda'] },
  { ...luaran, id: 'acc-kupluk', slot: 'accHead', name: 'Kupluk', file: 'acc-head_kupluk', tags: ['santai'], added: '2026-12-26', colorways: ['abu', 'cokelat', 'kuning', 'turquoise', 'pink', 'hitam'] },
  { ...luaran, id: 'acc-suntiang', slot: 'accHead', name: 'Suntiang', file: 'acc-head_suntiang', tags: ['festival', 'formal'], added: '2026-12-26', colorways: ['kuning', 'pink', 'abu'], note: 'Pasangan Baju Kurung Minang.' },
  { ...luaran, id: 'acc-bunga-kamboja', slot: 'accHead', name: 'Bunga Kamboja', file: 'acc-head_bunga-kamboja', tags: ['festival', 'formal'], added: '2026-12-26', colorways: ['putih', 'pink', 'kuning'], note: 'Pasangan Kebaya Bali.' },
  { ...luaran, id: 'acc-ikat-dayak', slot: 'accHead', name: 'Ikat Kepala Dayak', file: 'acc-head_ikat-dayak', tags: ['festival', 'formal'], added: '2026-12-26', colorways: ['hitam', 'merah', 'navy'], note: 'Pasangan Baju Dayak.' },
  { ...luaran, id: 'acc-topi-santa', slot: 'accHead', name: 'Topi Santa', file: 'acc-head_topi-santa', tags: ['festival', 'manis'], added: '2026-12-25', colorways: ['merah', 'hijau-tua', 'pink', 'putih'] },
  { ...luaran, id: 'acc-bando-rusa', slot: 'accHead', name: 'Bando Rusa', file: 'acc-head_bando-rusa', tags: ['festival', 'manis'], added: '2026-12-25' },
  { ...luaran, id: 'acc-topi-safari', slot: 'accHead', name: 'Topi Safari', file: 'acc-head_topi-safari', tags: ['santai', 'festival'], added: '2026-12-26', colorways: ['cokelat', 'biru-muda', 'hijau-tua'], note: 'Pasangan Seragam Zoo Keeper.' },
  // Aksesori hewan (24 Desember 2026), digambar sendiri seperti telinga kucing.
  { id: 'acc-telinga-beruang', slot: 'accHead', name: 'Bando Telinga Beruang', file: 'acc-head_telinga-beruang', credit: 'Armeniaca', tags: ['manis', 'santai'], unlock: null, draft: false, added: '2026-12-24' },
  { id: 'acc-telinga-rubah', slot: 'accHead', name: 'Bando Telinga Rubah', file: 'acc-head_telinga-rubah', credit: 'Armeniaca', tags: ['manis', 'santai'], unlock: null, draft: false, added: '2026-12-24' },
  { id: 'acc-bando-kodok', slot: 'accHead', name: 'Bando Mata Kodok', file: 'acc-head_bando-kodok', credit: 'Armeniaca', tags: ['santai', 'manis'], unlock: null, draft: false, added: '2026-12-24' },
  { id: 'acc-bando-domba', slot: 'accHead', name: 'Bando Domba', file: 'acc-head_bando-domba', credit: 'Armeniaca', tags: ['manis', 'santai'], unlock: null, draft: false, added: '2026-12-24' },
  { id: 'acc-antena-lebah', slot: 'accHead', name: 'Antena Lebah', file: 'acc-head_antena-lebah', credit: 'Armeniaca', tags: ['santai', 'seitansai'], unlock: null, draft: false, added: '2026-12-24' },
  { id: 'acc-bebek-duduk', slot: 'accHead', name: 'Bebek di Kepala', file: 'acc-head_bebek-duduk', credit: 'Armeniaca', tags: ['santai', 'manis'], unlock: null, draft: false, added: '2026-12-24' },
  { ...daily, id: 'acc-bando-cokelat', slot: 'accHead', name: 'Bando Cokelat', file: 'acc-head_bando-cokelat', tags: ['santai', 'manis'] },
  { ...kostum2, id: 'acc-topi-himawari', slot: 'accHead', name: 'Topi Himawari', file: 'acc-head_topi-himawari', setId: 'himawari', tags: ['panggung', 'santai'] },
  { ...kostum2, id: 'acc-topi-mini-emas', slot: 'accHead', name: 'Topi Mini Emas', file: 'acc-head_topi-mini-emas', setId: 'onna-no-ko', tags: ['panggung', 'manis'] },
  { ...komisi, id: 'acc-pita-besar-putih', slot: 'accHead', name: 'Pita Besar Putih', file: 'acc-head_pita-besar-putih', tags: ['manis', 'formal'] },
  { ...komisi, id: 'acc-jepit-pita-pink', slot: 'accHead', name: 'Jepit Pita Pink', file: 'acc-head_jepit-pita-pink', tags: ['manis'] },
  { ...komisi, id: 'acc-bando-biru', slot: 'accHead', name: 'Bando Biru', file: 'acc-head_bando-biru', tags: ['manis', 'santai'] },
  { ...komisi, id: 'acc-bando-hijau', slot: 'accHead', name: 'Bando Hijau Muda', file: 'acc-head_bando-hijau', tags: ['manis', 'santai'] },
  { id: 'acc-kalung-aprikot', slot: 'accNeck', name: 'Kalung Bunga Aprikot', file: 'acc-neck_kalung-aprikot', credit: 'Armeniaca', tags: ['manis', 'formal'], unlock: null, draft: false, note: 'Bunga aprikot, asal nama Armeniaca (Prunus armeniaca).' },
  { id: 'acc-kalung-lembayung', slot: 'accNeck', name: 'Kalung Lembayung Senja', file: 'acc-neck_kalung-lembayung', credit: 'Armeniaca', tags: ['formal'], unlock: null, draft: false, note: 'Liontin warna senja, dari kiasan lembayung senja di catchphrase Eli.' },
  { ...kostum2, id: 'acc-kalung-mutiara-panggung', slot: 'accNeck', name: 'Kalung Mutiara Panggung', file: 'acc-neck_kalung-mutiara-panggung', setId: 'onna-no-ko', tags: ['panggung', 'formal'] },
  { id: 'acc-kalung-mutiara', slot: 'accNeck', name: 'Kalung Mutiara Laut', file: 'acc-neck_kalung-mutiara', credit: 'Armeniaca', tags: ['mermaid', 'formal'], unlock: null, draft: false, note: 'Untaian mutiara dengan kerang kecil, untuk Eli si mermaid.' },
  { id: 'acc-choker-pita', slot: 'accNeck', name: 'Choker Pita Hitam', file: 'acc-neck_choker-pita', credit: 'Armeniaca', tags: ['panggung', 'formal'], unlock: null, draft: false, note: 'Choker hitam, aksesori panggung yang juga ada di kostum Ame no Pianist.' },
  { id: 'acc-syal-handuk', slot: 'accNeck', name: 'Syal Handuk', file: 'acc-neck_syal-handuk', credit: 'Armeniaca', tags: ['konser', 'santai'], unlock: null, draft: false, note: 'Seperti handuk oshi yang dibawa penggemar ke konser.' },
  { ...luaran, id: 'acc-syal-natal', slot: 'accNeck', name: 'Syal Natal', file: 'acc-neck_syal-natal', tags: ['festival', 'santai'], added: '2026-12-25', colorways: ['merah', 'hijau-tua', 'pink'] },
  { ...luaran, id: 'acc-janggut-sinterklas', slot: 'accNeck', name: 'Janggut Sinterklas', file: 'acc-neck_janggut-sinterklas', tags: ['festival'], added: '2026-12-25', note: 'Ho ho ho!' },
  { id: 'acc-kalung-huruf-e', slot: 'accNeck', name: 'Kalung Huruf E', file: 'acc-neck_kalung-huruf-e', credit: 'Armeniaca', tags: ['manis'], unlock: null, draft: false, note: 'E untuk Eli.' },
  { id: 'acc-dasi-seragam', slot: 'accNeck', name: 'Dasi Pita Seragam', file: 'acc-neck_dasi-seragam', credit: 'Armeniaca', tags: ['panggung', 'manis'], unlock: null, draft: false, note: 'Pita seragam, dari setlist Tunas di Balik Seragam, tempat Eli membawakan Kareha no Station sendirian.' },
  // VRoid neck accessories, each in the original and four pastels.
  { ...vroid, id: 'acc-kalung-kristal', slot: 'accNeck', name: 'Kalung Bunga Kristal', file: 'acc-neck_kalung-kristal', tags: ['formal', 'manis'], colorways: PASTEL, added: '2026-11-30' },
  { ...luaran, id: 'acc-choker-renda-mawar', slot: 'accNeck', name: 'Choker Renda Mawar', file: 'acc-neck_choker-renda-mawar', tags: ['formal', 'manis'], colorways: PASTEL, added: '2026-11-30' },
  { ...vroid, id: 'acc-kalung-mutiara-mawar', slot: 'accNeck', name: 'Kalung Mutiara Mawar', file: 'acc-neck_kalung-mutiara-mawar', tags: ['formal', 'manis'], colorways: PASTEL, added: '2026-11-30' },
  { ...luaran, id: 'acc-pita-satin', slot: 'accNeck', name: 'Pita Satin Besar', file: 'acc-neck_pita-satin', tags: ['manis', 'formal'], colorways: PASTEL, added: '2026-11-30' },
  { ...vroid, id: 'acc-pita-kotak', slot: 'accNeck', name: 'Pita Besar Kotak-kotak', file: 'acc-neck_pita-kotak', tags: ['manis'], colorways: PASTEL, added: '2026-11-30' },
  { ...vroid, id: 'acc-pita-tali', slot: 'accNeck', name: 'Pita Tali', file: 'acc-neck_pita-tali', tags: ['manis', 'santai'], colorways: PASTEL, added: '2026-11-30' },
  { ...luaran, id: 'acc-dasi-panjang', slot: 'accNeck', name: 'Dasi Panjang Bergaris', file: 'acc-neck_dasi-panjang', tags: ['formal'], colorways: PASTEL, added: '2026-11-30' },
  { ...luaran, id: 'acc-kartu-pegawai', slot: 'accNeck', name: 'Kartu Pegawai', file: 'acc-neck_kartu-pegawai', tags: ['formal'], added: '2026-12-26', colorways: ['biru-muda', 'kuning', 'turquoise', 'merah'] },
  { ...vroid, id: 'acc-dasi-kotak', slot: 'accNeck', name: 'Dasi Pendek Kotak-kotak', file: 'acc-neck_dasi-kotak', tags: ['manis', 'santai'], colorways: PASTEL, added: '2026-11-30' },
  { id: 'acc-gelang-mutiara', slot: 'accHand', name: 'Gelang Mutiara', file: 'acc-hand_gelang-mutiara', credit: 'Armeniaca', tags: ['formal', 'mermaid'], unlock: null, draft: false, note: 'Mutiara, untuk Eli si mermaid.' },
  { id: 'acc-gelang-festival', slot: 'accHand', name: 'Gelang Festival', file: 'acc-hand_gelang-festival', credit: 'Armeniaca', tags: ['festival', 'santai'], unlock: null, draft: false, note: 'Gelang kain festival musik, seperti di Prambanan Jazz 2025 tempat Eli tampil.' },
  { id: 'acc-scrunchie-aprikot', slot: 'accHand', name: 'Scrunchie Aprikot', file: 'acc-hand_scrunchie-aprikot', credit: 'Armeniaca', tags: ['manis', 'santai'], unlock: null, draft: false, note: 'Warna aprikot, warna pohon yang menjadi nama Armeniaca.' },
  { id: 'acc-gelang-lembayung', slot: 'accHand', name: 'Gelang Manik Lembayung', file: 'acc-hand_gelang-lembayung', credit: 'Armeniaca', tags: ['manis'], unlock: null, draft: false, note: 'Manik warna lembayung senja, dari kiasan di catchphrase Eli.' },
  { id: 'acc-gelang-bunga-aprikot', slot: 'accHand', name: 'Gelang Bunga Aprikot', file: 'acc-hand_gelang-bunga-aprikot', credit: 'Armeniaca', tags: ['manis', 'formal'], unlock: null, draft: false, note: 'Tiga bunga aprikot, dari nama Armeniaca.' },
  { id: 'acc-gelang-persahabatan', slot: 'accHand', name: 'Gelang Persahabatan', file: 'acc-hand_gelang-persahabatan', credit: 'Armeniaca', tags: ['santai', 'manis'], unlock: null, draft: false, note: 'Dari lagu Sahabat atau Cinta, duet Eli di setlist Pertaruhan Cinta.' },
  { ...luaran, id: 'acc-gelang-tumpuk', slot: 'accHand', name: 'Gelang Tumpuk', file: 'acc-hand_gelang-tumpuk', tags: ['manis', 'santai'], added: '2026-12-26', colorways: ['asli', 'turquoise', 'merah'] },
  { ...luaran, id: 'acc-layangan', slot: 'accHand', name: 'Layangan', file: 'acc-hand_layangan', tags: ['santai', 'manis'], added: '2026-12-26', colorways: ['asli', 'biru-muda', 'pink'] },
  { ...luaran, id: 'acc-ember-pakan', slot: 'accHand', name: 'Ember Pakan', file: 'acc-hand_ember-pakan', tags: ['santai'], added: '2026-12-26', colorways: ['biru-muda', 'kuning', 'mint'], note: 'Isinya wortel dan pisang.' },
  { id: 'acc-gelang-pita', slot: 'accHand', name: 'Gelang Pita Burgundy', file: 'acc-hand_gelang-pita', credit: 'Armeniaca', tags: ['manis'], unlock: null, draft: false, note: 'Pita burgundy, warna utama Armeniaca.' },
  { id: 'acc-jam-tangan', slot: 'accHand', name: 'Jam Tangan', file: 'acc-hand_jam-tangan', credit: 'Armeniaca', tags: ['santai', 'formal'], unlock: null, draft: false, note: 'Jarumnya menunjuk 15.06, tanggal lahir Eli (15 Juni).' },
];

/**
 * Set Panggung: a full stage look in one tap. Each costume is from a unit
 * song Eli performed in theater. `moment` tells that story, from her show
 * record (400 shows, up to 24 July 2026); `moment.to` links to the
 * milestone on her timeline when the story has one. null = not verified
 * yet (the game then says the story is coming).
 *
 * `about` says in one line what the song tells, in our own words (never a
 * lyric line). It is shown with the story and printed on the share card,
 * so it stays under ABOUT_MAX characters. Leave it out until verified.
 * The current lines were written from the lyrics: the Japanese originals
 * (j-lyric.net, utaten.com) and JKT48's Indonesian versions, which tell
 * the same stories.
 *
 * `listen` plays a 30-second preview of the song's official JKT48
 * release (not always Eli's voice): Apple's own preview file, played only
 * on tap (its play button, or tapping the set when the "Masuk Panggung"
 * cutscene plays it), with a link to the song on Apple Music. Never put song files in
 * this repo: it is public, and the recordings belong to JKT48. `by` names
 * the recording when it isn't JKT48's own.
 *
 * The Ramune setlist has no official JKT48 release. At the site owner's
 * request, two of its songs play a fan upload of the JKT48 version on
 * YouTube instead (`youtube` id, `channel`, `end` in seconds; embedded via
 * youtube-nocookie on tap, and gone if the upload is removed), and Nice To
 * Meet You plays SKE48's original, the only version that can be played.
 *
 * 'ntmu-isshou' keeps the first draft's file name: "isshou" (衣装) means
 * costume, and NTMU was a typo for NTMY, Nice To Meet You.
 */
const TIMELINE = '/profile#timeline';

/** Longest `about` line that fits the share card in two lines. */
export const ABOUT_MAX = 100;

export const LEMARI_SETS = [
  // Batch kedua. `about` menyusul: arti lagunya belum kami pastikan dari sumber yang baik.
  {
    id: 'himawari',
    name: 'Himawari',
    items: ['dress-himawari', 'shoes-flat-putih', 'acc-topi-himawari'],
    bg: 'bg-bunga-matahari',
    listen: {
      title: 'Himawari',
      album: 'Matahari Milikku',
      year: 2014,
      preview: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/5b/08/61/5b086102-14f6-8dfe-f5c8-8e87eb20f23b/mzaf_17978833540049274760.plus.aac.p.m4a',
      link: 'https://music.apple.com/id/album/himawari/6833904434?i=6833904457',
    },
    moment: {
      text: 'Himawari artinya bunga matahari. Di catatan kami Eli baru sekali membawakannya: 15 Desember 2019, di setlist Romansa Sang Gadis, di hari yang sama dengan show ke-100-nya.',
      to: TIMELINE,
    },
  },
  {
    id: 'junjou-shugi',
    name: 'Junjou Shugi',
    items: ['dress-junjou-shugi', 'shoes-boots-tali-hitam'],
    bg: 'bg-aula-kaca-patri',
    listen: {
      title: 'Prinsip Kesucian Hati',
      album: 'Pajama Drive',
      year: 2012,
      preview: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/ed/f4/96/edf4963a-6d16-7400-3369-56a445b4413d/mzaf_2413248581936692991.plus.aac.p.m4a',
      link: 'https://music.apple.com/id/album/prinsip-kesucian-hati/6833900360?i=6833900567',
    },
    moment: {
      text: 'Unit song di setlist Pajama Drive. Eli membawakannya sepuluh kali di tahun pertamanya di teater, dari 23 Maret sampai 7 Juli 2019.',
      to: TIMELINE,
    },
  },
  {
    id: 'blue-rose',
    name: 'Blue Rose',
    items: ['dress-blue-rose', 'shoes-boots-paha-hitam'],
    bg: 'bg-rumah-mawar-biru',
    listen: {
      title: 'Blue Rose',
      album: 'Seishun Girls - Gadis Gadis Remaja',
      year: 2020,
      preview: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/64/e1/14/64e114fb-2865-0e6f-a731-72d128be28cf/mzaf_18199585149232942902.plus.aac.p.m4a',
      link: 'https://music.apple.com/id/album/blue-rose/6833899465?i=6833899651',
    },
    moment: {
      text: 'Unit song di setlist Seishun Girls. Eli membawakannya delapan kali, dari 27 Maret 2021 sampai 21 Oktober 2022, antara lain bersama Jinan, Shani, Gracia, dan Feni.',
      to: TIMELINE,
    },
  },
  {
    id: 'onna-no-ko',
    name: 'Onna no Ko no Dairokkan',
    items: ['dress-onna-no-ko', 'shoes-ankle-boots-putih', 'acc-topi-mini-emas', 'acc-kalung-mutiara-panggung'],
    bg: 'bg-tenda-peramal',
    listen: {
      title: 'Onna no Ko no Dairokkan',
      by: 'versi asli SKE48',
      album: 'Seifuku no Me',
      year: 2010,
      preview: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/b7/e3/a0/b7e3a083-3d6f-4330-4585-a29f52b6967e/mzaf_15230755342128339940.plus.aac.p.m4a',
      link: 'https://music.apple.com/jp/album/1588018068?i=1588018125',
    },
    moment: {
      text: 'Judulnya berarti indra keenam perempuan. Unit song di setlist Seifuku no Me, atau Tunas di Balik Seragam: Eli membawakannya dua belas kali, dari 29 Mei 2021 sampai 28 Januari 2022.',
      to: TIMELINE,
    },
  },
  {
    id: 'kareha',
    name: 'Kareha no Station',
    items: ['dress-kareha', 'shoes-boots-tali-hitam-tinggi'],
    bg: 'bg-stasiun-gugur',
    listen: {
      title: 'Kareha no Station',
      by: 'versi asli SKE48',
      album: 'Seifuku no Me',
      year: 2010,
      preview: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/18/b5/49/18b549c9-45c0-0e1e-b82c-4ba13b035354/mzaf_9752167519843215893.plus.aac.p.m4a',
      link: 'https://music.apple.com/jp/album/1588018068?i=1588018133',
    },
    moment: {
      text: 'Lagu solo Eli di setlist Seifuku no Me, atau Tunas di Balik Seragam. Judulnya berarti stasiun daun gugur. Ia membawakannya sembilan kali, semuanya di tahun 2024, dari 11 Februari sampai 21 Desember.',
      to: TIMELINE,
    },
  },
  {
    id: 'ai-no-iro',
    name: 'Ai no Iro',
    items: ['dress-ai-no-iro', 'shoes-flat-putih'],
    bg: 'bg-studio-lukis',
    listen: {
      title: 'Warna Cinta',
      album: 'Back Hip Circle (Saka Agari)',
      year: 2023,
      preview: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/53/8f/a2/538fa285-533b-da1a-6070-0ff4e41d5b3a/mzaf_2242826430428108776.plus.aac.p.m4a',
      link: 'https://music.apple.com/id/album/warna-cinta/6833902154?i=6833902462',
    },
    moment: {
      text: 'Unit song yang paling sering Eli bawakan di catatan kami: 74 kali di setlist Saka Agari, dari 7 Agustus 2019 sampai 13 November 2020. Show ke-100-nya, 15 Desember 2019, juga dengan lagu ini.',
      to: TIMELINE,
    },
  },
  // Batch pertama.
  {
    id: 'ntmu-isshou',
    name: 'Nice To Meet You',
    items: ['dress-ntmu-isshou', 'shoes-boots-hitam'],
    bg: 'bg-bukit-perjalanan',
    about: 'Rasa syukur bertemu sahabat terbaik, teman seperjalanan yang menguatkan di saat sulit.',
    listen: {
      title: 'Nice to meet you !',
      by: 'versi asli SKE48',
      album: 'Ramune no Nomikata',
      year: 2012,
      preview: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/d3/a2/e1/d3a2e174-0ace-6d03-8f9a-5e0574059b26/mzaf_10585087508234781935.plus.aac.p.m4a',
      link: 'https://music.apple.com/jp/album/nice-to-meet-you/535024232?i=535024402',
    },
    moment: {
      text: 'Unit song di setlist Ramune no Nomikata. Eli mulai membawakannya di show #RamuneRefilled pada 15 Januari 2023, paling sering bersama Muthe, Lia, Adel, dan Indira, lalu menjadi center-nya pada 1 Juni 2024.',
    },
  },
  {
    id: 'ame-no-pianist',
    name: 'Ame no Pianist',
    items: ['dress-ame-no-pianist', 'shoes-boots-tali-hitam'],
    bg: 'bg-piano-hujan',
    suasana: 'hujan',
    about: 'Patah hati pertama: diputus halus oleh pacar yang lebih dewasa, ditemani rintik hujan.',
    listen: {
      title: 'Sang Pianis Hujan',
      album: 'Sambil Menggandeng Erat Tanganku',
      year: 2020,
      preview: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/1e/53/76/1e537688-7321-9ff9-fc7c-20b61849ea03/mzaf_10011476502933517106.plus.aac.p.m4a',
      link: 'https://music.apple.com/id/album/sang-pianis-hujan-ame-no-pianist/1673233912?i=1673234172',
    },
    moment: {
      text: 'Unit song di setlist Te wo Tsunaginagara. Eli mulai membawakannya pada 1 Februari 2025, paling sering bersama Marsha dan Raisha, dan membawakannya lagi di show pertamanya sebagai member Team Dream, 10 April 2026.',
    },
  },
  {
    id: 'kinjirareta',
    name: 'Kinjirareta Futari',
    items: ['dress-kinjirareta', 'shoes-flat-putih'],
    bg: 'bg-danau-sunyi',
    about: 'Cinta terlarang yang tak direstui dunia; berdua mereka pergi ke danau yang sunyi.',
    listen: {
      title: 'Dua Orang yang Terlarang',
      album: 'Gadis Gadis Remaja',
      year: 2020,
      preview: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/0d/68/70/0d6870cb-c042-723c-0f72-d8224a889418/mzaf_4756847846399892378.plus.aac.p.m4a',
      link: 'https://music.apple.com/id/album/kinjirareta-futari-dua-orang-yang-terlarang/1707288847?i=1707289179',
    },
    moment: {
      text: 'Kinjirareta Futari, atau Dua Orang yang Terlarang, adalah duet Eli dan Greesel di Dream Bakudan, setlist pertama Team Dream. Mereka membawakannya sejak shonichi setlist itu pada 18 April 2026, sampai ke Teater Sementara Surabaya dan Yogyakarta.',
      to: TIMELINE,
    },
  },
  {
    id: 'manatsu',
    name: 'Manatsu no Christmas Rose',
    items: ['dress-manatsu', 'shoes-boots-tali-hitam-lancip'],
    bg: 'bg-teras-mawar-natal',
    suasana: 'salju',
    about: 'Mawar Natal di musim panas membuatnya teringat ciuman pertama dan cinta yang kandas.',
    listen: {
      title: 'Mawar Natal Musim Panas',
      album: 'Renai Kinshi Jourei',
      year: 2013,
      preview: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/86/a0/a9/86a0a901-3a46-61b6-1605-bb86be7eeeae/mzaf_2885070205418359877.plus.aac.p.m4a',
      link: 'https://music.apple.com/id/album/mawar-natal-musim-panas/1665436159?i=1665436506',
    },
    moment: {
      text: 'Unit song di setlist Renai Kinshi Jourei. Eli membawakannya selama lebih dari empat tahun, sejak 20 Maret 2021, dan menjadi center-nya mulai 4 September 2022.',
    },
  },
  {
    id: 'manazashi-sayonara',
    name: 'Manazashi Sayonara',
    items: ['dress-manazashi-sayonara', 'shoes-sandal-hak-hitam'],
    bg: 'bg-halte-hujan',
    suasana: 'hujan',
    about: 'Putus di tengah hujan: ia memilih melepas kekasihnya supaya tak makin melukainya.',
    listen: { title: 'Menatapmu, Sayonara', youtube: 'WL28NFtXS0I', channel: 'Bread Talking', end: 90 },
    moment: {
      text: 'Duet di setlist Ramune no Nomikata. Eli pertama membawakannya bersama Adel pada 2 Oktober 2024, lalu bersama Lulu, Indah, dan Oline. Show ke-400 Eli, 24 Juli 2026, juga dengan lagu ini.',
      to: TIMELINE,
    },
  },
  {
    id: 'rkj',
    name: 'Renai Kinshi Jourei',
    items: ['dress-rkj', 'shoes-boots-tali-hitam-lancip'],
    bg: 'bg-gang-rahasia',
    about: 'Diam-diam pacaran di geng yang melarang cinta, dan larangan itu justru menyulut asmara.',
    listen: {
      title: 'Aturan Anti Cinta',
      album: 'Renai Kinshi Jourei',
      year: 2013,
      preview: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/61/65/df/6165df1e-f341-9c48-86e6-a0ee7393f5b5/mzaf_914375744454333897.plus.aac.p.m4a',
      link: 'https://music.apple.com/id/album/aturan-anti-cinta/1665436159?i=1665436496',
    },
    moment: {
      text: 'Lagu yang menjadi judul setlist Renai Kinshi Jourei, dibawakan sebagai unit. Eli mulai membawakannya pada 9 Oktober 2021, mencapai show ke-200 dengan lagu ini pada 20 November 2021, dan menjadi center-nya mulai 12 September 2024.',
      to: TIMELINE,
    },
  },
  {
    id: 'sahabat-atau-cinta',
    name: 'Sahabat atau Cinta',
    items: ['dress-sahabat-atau-cinta', 'shoes-sandal-t-strap'],
    bg: 'bg-taman-dua-jalan',
    about: 'Dua sahabat jatuh hati pada orang yang sama, lalu harus memilih: persahabatan atau cinta.',
    listen: {
      title: 'Sahabat atau Cinta',
      album: 'Pertaruhan Cinta',
      year: 2025,
      preview: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/50/59/90/50599052-01a7-a2ab-7272-4af4e5e0932e/mzaf_14823116958183249264.plus.aac.p.m4a',
      link: 'https://music.apple.com/id/album/sahabat-atau-cinta/1844370935?i=1844371470',
    },
    moment: {
      text: 'Duet dari Pertaruhan Cinta, setlist original JKT48. Eli membawakannya sejak shonichi pada 12 Oktober 2025 bersama Kathrina, lalu bersama Christy, termasuk di show ulang tahunnya sendiri pada 21 Juni 2026.',
      to: TIMELINE,
    },
  },
  {
    id: 'usotsuki-na-dachou',
    name: 'Usotsuki na Dachou',
    items: ['dress-usotsuki-na-dachou', 'shoes-ankle-boots-putih'],
    bg: 'bg-sabana-unta',
    about: 'Ia tahu cowok yang ditaksirnya cuma pura-pura polos dan ramah ke semua, demi lari dari cinta.',
    listen: { title: 'Burung Unta si Pembohong', youtube: 'O0Ub8Jv1gPg', channel: 'Bread Talking', end: 90 },
    moment: {
      text: 'Unit song di setlist Ramune no Nomikata yang paling lama menemani Eli: lebih dari lima tahun, sejak 15 November 2020. Show ke-300-nya pada 7 Juli 2024 di Teater Sementara Surabaya juga dengan lagu ini, dan sejak Juni 2024 ia beberapa kali menjadi center-nya.',
      to: TIMELINE,
    },
  },
  {
    id: 'wimbledon',
    name: 'Wimbledon e Tsureteitte',
    items: ['dress-wimbledon', 'shoes-boots-tali-putih'],
    bg: 'bg-lapangan-tenis',
    about: 'Diam-diam naksir cowok petenis di kereta ke sekolah, ia bermimpi diajak ke Wimbledon.',
    listen: {
      title: 'Ajak Aku Pergi Menuju ke Wimbledon',
      album: 'Sambil Menggandeng Erat Tanganku',
      year: 2020,
      preview: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/74/86/19/748619cb-8565-faa7-be0b-51cc10212049/mzaf_2768239644832825714.plus.aac.p.m4a',
      link: 'https://music.apple.com/id/album/ajak-aku-pergi-menuju-ke-wimbledon-wimbledon-he-tsuretette/1673233912?i=1673234168',
    },
    moment: {
      text: 'Unit song kedua Eli, sesudah Romance Kakurenbo di setlist debutnya. Ia membawakannya di setlist Te wo Tsunaginagara dari 23 Februari sampai Juli 2019, sekitar dua bulan setelah debut theater.',
      to: TIMELINE,
    },
  },
];
