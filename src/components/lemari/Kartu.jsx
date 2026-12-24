/**
 * Kartu "Simpan kartu": tiga bentuk (TEMPLATES) dalam dua ukuran (UKURAN).
 * Papannya digambar di luar layar pada 540 px lebar, lalu dipotret 2×.
 * Di ukuran Story, wajah dan tulisan dijauhkan dari tepi atas dan bawah,
 * tempat Instagram dan TikTok menaruh tombolnya.
 */
import React from 'react';
import { CANVAS_ASPECT, LEMARI_ITEMS, fullSrc, wideSrc } from '../../data/lemari';
import Stage from './Stage';
import { LapisStiker } from './Stiker';
import Wajah from './Wajah';

const SITE = 'armeniaca.online';
const SERIF = "'Fraunces Variable', 'Fraunces', Georgia, serif";
const SANS = "'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', system-ui, sans-serif";
/** Kalimat di kartu: miring, paling banyak dua baris. */
const KALIMAT = { marginTop: 6, fontStyle: 'italic', fontSize: 15, lineHeight: 1.3, opacity: 0.88, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' };
const dayFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
const itemById = new Map(LEMARI_ITEMS.map((i) => [i.id, i]));

export const TEMPLATES = [
  { id: 'klasik', label: 'Klasik', icon: 'ri-layout-4-line' },
  { id: 'polaroid', label: 'Polaroid', icon: 'ri-camera-3-line' },
  { id: 'tiket', label: 'Tiket Teater', icon: 'ri-ticket-2-line' },
];

export const LEBAR = 540;
export const UKURAN = [
  { id: 'post', label: 'Post 4:5', icon: 'ri-image-line', tinggi: 675, untuk: 'untuk post X atau Instagram' },
  { id: 'story', label: 'Story 9:16', icon: 'ri-smartphone-line', tinggi: 960, untuk: 'untuk Story, TikTok, atau Reels' },
];
export const tinggiKartu = (ukuran) => UKURAN.find((u) => u.id === ukuran)?.tinggi ?? UKURAN[0].tinggi;

// Di kanvas gambar: puncak kepala dan telapak kaki, dari atas (0..1).
const KEPALA = 0.05;
const KAKI = 0.94;

/**
 * Letak kanvas figur di bingkai setinggi `h`: kepala di `atas`, kaki di
 * `kaki` (0..1 dari h). `dekat` = kepala sampai pinggang. `latar` = kanvas
 * latar, cukup tinggi untuk menutup bingkai sampai ke tepi.
 */
export function letakFigur({ h, atas, kaki, dekat }) {
  const tinggi = dekat ? h * 2.3 : ((kaki - atas) * h) / (KAKI - KEPALA);
  const top = atas * h - KEPALA * tinggi;
  const bawah = top + tinggi;
  const latar = Math.max(tinggi, bawah);
  return { tinggi, top, latar: { tinggi: latar, top: bawah - latar } };
}

const Foto = ({ w, h, outfit, ekspresi, dekat, atas = 0.075, kaki = 0.965, style }) => {
  const bg = itemById.get(outfit.bg);
  const L = letakFigur({ h, atas, kaki, dekat });
  const tengah = { position: 'absolute', left: '50%', transform: 'translateX(-50%)', maxWidth: 'none' };
  return (
    <div style={{ position: 'relative', flexShrink: 0, width: w, height: h, overflow: 'hidden', background: '#efe2cf', ...style }}>
      {bg?.file && <img src={bg.wide ? wideSrc(bg.file) : fullSrc(bg.file)} alt="" style={{ ...tengah, top: L.latar.top, height: L.latar.tinggi, width: 'auto' }} />}
      <div style={{ ...tengah, top: L.top, height: L.tinggi, width: L.tinggi * CANVAS_ASPECT }}>
        <Stage outfit={outfit} animate={false} skip={bg?.file} className="h-full w-full" wajah={<Wajah ekspresi={ekspresi} diam />} />
      </div>
    </div>
  );
};

const Merek = ({ titik }) => (
  <span style={{ fontFamily: SERIF, fontWeight: 600, letterSpacing: 0 }}>Armeniaca<span style={{ color: titik }}>.</span></span>
);
/** Label kecil di atas foto; terbaca di latar terang maupun gelap. */
const Label = ({ children, style }) => (
  <span style={{ position: 'absolute', borderRadius: 99, background: 'rgba(253,246,238,0.92)', color: '#7c2d34', padding: '6px 13px', lineHeight: 1.1, ...style }}>{children}</span>
);

const Papan = ({ template, ukuran = 'post', outfit, ekspresi, dekat, setLabel, about, name, tanggal }) => {
  const H = tinggiKartu(ukuran);
  const story = ukuran === 'story';
  const title = setLabel || 'Gaya pilihanku';
  const today = tanggal || dayFmt.format(new Date());
  const judul = (besar) => ({ fontFamily: SERIF, fontWeight: 900, fontSize: title.length > 22 ? besar - 6 : besar, lineHeight: 1.05, letterSpacing: '-0.02em' });
  const papan = { width: LEBAR, height: H, fontFamily: SANS, boxSizing: 'border-box', overflow: 'hidden' };
  const foto = { outfit, ekspresi, dekat };

  if (template === 'polaroid') {
    const h = story ? 560 : 478;
    return (
      <div style={{ ...papan, background: '#e9dcc8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 468, background: '#fffdf8', padding: '20px 20px 0', boxSizing: 'border-box', boxShadow: '0 18px 40px rgba(58,40,24,0.25)', transform: 'rotate(-1.5deg)' }}>
          <Foto {...foto} w={428} h={h} />
          <div style={{ height: 136, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', color: '#3a2818' }}>
            <div style={{ ...judul(31), fontWeight: 600, fontStyle: 'italic' }}>{title}</div>
            {about && <div style={{ ...KALIMAT, fontSize: 13.5, maxWidth: 420 }}>{about}</div>}
            <div style={{ marginTop: 6, fontSize: 12.5, opacity: 0.75 }}>{name ? `oleh ${name} · ` : ''}{today}</div>
            <div style={{ marginTop: 5, fontSize: 11, fontWeight: 800, letterSpacing: '0.12em', color: '#7c2d34' }}>LEMARI ELI · {SITE}</div>
          </div>
        </div>
      </div>
    );
  }

  if (template === 'tiket') {
    const kecil = { fontSize: 11, fontWeight: 900, letterSpacing: '0.2em', color: '#e3bd6a' };
    return (
      <div style={{ ...papan, background: '#2a1416', color: '#f4ece4', padding: story ? '112px 20px 150px' : 18, display: 'flex' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#7c2d34', borderRadius: 18, overflow: 'hidden', border: '2px solid #c8952a', boxSizing: 'border-box' }}>
          <div style={{ height: 46, padding: '0 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 19 }}>
            <span style={kecil}>TIKET PANGGUNG</span>
            <Merek titik="#e3bd6a" />
          </div>
          <Foto {...foto} w={story ? 496 : 500} h={story ? 500 : 442} />
          <div style={{ flex: 1, minHeight: 0, padding: '0 20px', borderTop: '2px dashed rgba(227,189,106,0.7)', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div style={judul(30)}>{title}</div>
            {about && <div style={{ ...KALIMAT, fontSize: 13.5, marginTop: 4 }}>{about}</div>}
            <div style={{ marginTop: 6, display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 12.5 }}>
              <span>Bintang tamu: Eli{name ? ` · Gaya: ${name}` : ''}</span>
              <span style={{ flexShrink: 0 }}>{today}</span>
            </div>
            <div style={{ marginTop: 4, fontSize: 11.5, opacity: 0.8 }}>{SITE}/mini-games/lemari</div>
          </div>
        </div>
      </div>
    );
  }

  const fotoH = story ? 730 : 520;
  return (
    <div style={{ ...papan, background: '#fdf6ee', color: '#3a2818' }}>
      <div style={{ position: 'relative' }}>
        <Foto {...foto} w={LEBAR} h={fotoH} atas={story ? 0.17 : 0.075} />
        <Label style={{ left: 20, top: story ? 76 : 20, fontSize: 11.5, fontWeight: 900, letterSpacing: '0.2em', padding: '8px 13px' }}>LEMARI ELI</Label>
        <Label style={{ right: 20, top: story ? 76 : 20, fontSize: 18 }}><Merek titik="#7c2d34" /></Label>
      </div>
      <div style={{ height: story ? 130 : H - fotoH, padding: '0 28px', borderTop: '4px solid #c8952a', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={judul(33)}>{title}</div>
        {about && <div style={KALIMAT}>{about}</div>}
        <div style={{ marginTop: 8, display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 12.5 }}>
          <span>{name ? <>Didandani oleh <b>{name}</b> · </> : null}{today}</span>
          <span style={{ flexShrink: 0, fontWeight: 700, opacity: 0.75 }}>{SITE}</span>
        </div>
      </div>
    </div>
  );
};

/** Papan kartu dengan stiker pemain di atasnya. */
export const CardBoard = ({ stiker, ...kartu }) => (
  <div style={{ position: 'relative', width: LEBAR, height: tinggiKartu(kartu.ukuran), overflow: 'hidden' }}>
    <Papan {...kartu} />
    <LapisStiker stiker={stiker} />
  </div>
);

/** Salinan kecil kartu yang hidup, supaya bentuknya terlihat sebelum disimpan. `children(skala)` = pegangan di atasnya. */
const LEBAR_PRATINJAU = { post: 200, story: 156 };
const LEBAR_HIAS = { post: 280, story: 232 }; // lebih besar selama ada stiker untuk digeser
export const CardPreview = ({ besar = false, children, ...props }) => {
  const H = tinggiKartu(props.ukuran);
  const skala = ((besar ? LEBAR_HIAS : LEBAR_PRATINJAU)[props.ukuran] ?? LEBAR_PRATINJAU.post) / LEBAR;
  return (
    <div className="relative flex-shrink-0 overflow-hidden rounded-lg shadow-md ring-1 ring-black/5" style={{ width: LEBAR * skala, height: H * skala }}>
      <div aria-hidden="true" style={{ width: LEBAR, height: H, transform: `scale(${skala})`, transformOrigin: 'top left' }}>
        <CardBoard {...props} />
      </div>
      {children?.(skala)}
    </div>
  );
};
