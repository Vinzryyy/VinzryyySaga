/**
 * Bangku yang bisa diduduki pengunjung di mode jalan. (x, z) dudukan, (ux, uz)
 * arah pandang. Bangku kanan Gerbang milik nenek (TownVillagers.jsx).
 */
import { BANDUNG, WARUNG, bandungToWorld } from '../linimasa/bandung';
import { BANGKU_SELATAN } from '../linimasa/selatan';
import { BANGKU_RAYA } from '../linimasa/lingkar';
import { BANGKU_TIMUR } from '../linimasa/timur';
import { linimasaActive } from '../linimasa/layout';
import { GEROBAK, HALTE_KOTA } from '../linimasa/tunasTata';
import { pantai } from './jelajah';
import { BALKON, PANDANG_LAUT, PINTU, bolehNaik } from '../linimasa/jejakLangit';
import { KURSI_PEMAIN, MEJA, diMeja } from '../../cerita/mejaPanjang';
import { getTas } from '../../cerita/tasPos';
import { KAMPUNG } from '../town/tataLetak';

const hadap = (x, z, rot, extra) => ({ x, z, ux: Math.sin(rot), uz: Math.cos(rot), ...extra });
const PI = Math.PI;
const diBandung = (x, z, r, id) => ({ ...hadap(0, 0, r + PI + BANDUNG.rotY), ...bandungToWorld(x, z), id, lini: true });
/** Bangku warung puncak serong ke lampu kota di barat. */
const SERONG_WARUNG = -0.62;
/** Batang kayu di pantai, menghadap laut (digambar KejutanPantai.jsx). */
export const KAYU = [72, 292].map((deg) => {
  const p = pantai(deg, 20.1);
  const r = Math.hypot(p.x, p.z);
  return { id: `duduk-pantai-${deg}`, ...p, ux: p.x / r, uz: p.z / r, dari: -0.5 };
});
const [KX, KZ] = diMeja(KURSI_PEMAIN.u, KURSI_PEMAIN.v);
export const BANGKU = [
  // Kursi pemain di meja panjang, sesudah cerita Tas Pos tamat; didekati dari belakangnya.
  { ...hadap(KX, KZ, MEJA.rot + PI), id: 'duduk-meja', dari: -0.35, label: 'Duduk di kursimu', syarat: () => getTas().tamat },
  // Sama dengan WOODEN_BENCH_DEFS (town/street.jsx).
  hadap(6.8, 2.75, -PI * 0.215, { id: 'duduk-panggung-a', min: 4500 }),
  hadap(5.5, 1.3, -PI * 0.043, { id: 'duduk-panggung-b', min: 4500 }),
  hadap(2.95, -1.6, -PI * 0.342, { id: 'duduk-pohon-a', min: 5500 }),
  hadap(-2.95, -1.6, PI * 0.342, { id: 'duduk-pohon-b', min: 5500 }),
  hadap(-4.75, -1.55, -PI * 0.5, { id: 'duduk-telaga', min: 6500 }),
  hadap(-1.8, 8.5, PI, { id: 'duduk-gerbang', min: 6500 }),
  // Bangku melingkar di pohon kampung (town/KotaHidup.jsx), sisi yang menghadap Pohon.
  hadap(KAMPUNG.x - 0.3, KAMPUNG.z + 0.3, -PI / 4, { id: 'duduk-kampung', min: 6000 }),
  diBandung(2.2, -3.9, 0, 'duduk-bandung-a'),
  diBandung(4.3, -3.9, 0, 'duduk-bandung-b'),
  ...BANGKU_TIMUR.map((b) => diBandung(b.x, b.z, b.r, b.id)),
  ...BANGKU_RAYA.map((b) => diBandung(b.x, b.z, b.r, b.id)),
  ...BANGKU_SELATAN.map((b) => diBandung(b.x, b.z, b.r, b.id)),
  // Kursi plastik gerobak bakso (menghadap mejanya) dan bangku halte di Pulau Tunas.
  { ...hadap(GEROBAK.kursi[0][0], GEROBAK.kursi[0][1], Math.atan2(GEROBAK.meja[0] - GEROBAK.kursi[0][0], GEROBAK.meja[1] - GEROBAK.kursi[0][1])), id: 'duduk-bakso', y: 0.5, dari: 0, lini: true },
  // Bangku panjang warung puncak, menghadap laut dan lampu kota.
  { ...diBandung(WARUNG.x + 0.2, WARUNG.z + 0.42, PI + SERONG_WARUNG, 'duduk-warung'), label: 'Duduk di warung puncak', y: WARUNG.y + 0.58, pitch: -0.1, dari: -0.28, lini: true },
  { ...hadap(HALTE_KOTA.x, HALTE_KOTA.z, HALTE_KOTA.r), id: 'duduk-halte', label: 'Duduk di halte', y: 0.56, lini: true },
  // Balkon mercusuar (cerita Langit Biru): didekati dari pintunya, naik di balik layar gelap.
  { ...BALKON, ...PANDANG_LAUT, id: 'duduk-mercusuar', label: 'Naik ke mercusuar', di: PINTU, tangga: true, syarat: bolehNaik, lini: true },
  ...KAYU,
];
let count = 0;
/** Siraman sekarang: bangku kota muncul bertahap. */
export const setSiraman = (n) => {
  count = n;
};
export const bangkuAda = (b) => (!b.lini || linimasaActive()) && (!b.syarat || b.syarat()) && count >= (b.min ?? 0);

export const BANGKU_LANDMARKS = BANGKU.map((b) => ({
  id: b.id,
  label: b.label ?? 'Duduk sebentar',
  // Batang pantai didekati dari darat (dari < 0), bangku dari depannya.
  x: b.di?.x ?? b.x + b.ux * (b.dari ?? 0.35),
  z: b.di?.z ?? b.z + b.uz * (b.dari ?? 0.35),
  radius: b.di ? 0.95 : 0.62,
  dulu: b.di ? 1 : 0,
  lini: b.lini,
  get mati() {
    return !bangkuAda(b);
  },
}));
