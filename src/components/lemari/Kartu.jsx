/**
 * Kartu "Simpan kartu": lima bentuk (TEMPLATES) dalam dua ukuran (UKURAN).
 * Papannya digambar di luar layar pada 540 px lebar, lalu dipotret 2×.
 * Di ukuran Story, wajah dan tulisan dijauhkan dari tepi atas dan bawah,
 * tempat Instagram dan TikTok menaruh tombolnya.
 */
import React from 'react';
import { CANVAS_ASPECT, LEMARI_ITEMS, fullSrc, wideSrc } from '../../data/lemari';
import { wajahBooth, warnaKartu } from '../../lib/lemariKartu';
import Stage from './Stage';
import { LapisStiker, Stiker } from './Stiker';
import Wajah from './Wajah';

const SITE = 'armeniaca.online';
const SERIF = "'Fraunces Variable', 'Fraunces', Georgia, serif";
const SANS = "'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', system-ui, sans-serif";
/** Kalimat di kartu: miring, paling banyak dua baris. */
const KALIMAT = { marginTop: 6, fontStyle: 'italic', fontSize: 15, lineHeight: 1.3, opacity: 0.88, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' };
const dayFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
const itemById = new Map(LEMARI_ITEMS.map((i) => [i.id, i]));

export const TEMPLATES = [
  { id: 'photobooth', label: 'Photobooth', icon: 'ri-layout-grid-line' },
  { id: 'imut', label: 'Imut', icon: 'ri-bear-smile-line' },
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
 * latar, cukup tinggi untuk menutup bingkai sampai ke tepi. `zoom` = tinggi
 * kanvas dibanding bingkai saat `dekat`.
 */
export function letakFigur({ h, atas, kaki, dekat, zoom = 2.3 }) {
  const tinggi = dekat ? h * zoom : ((kaki - atas) * h) / (KAKI - KEPALA);
  const top = atas * h - KEPALA * tinggi;
  const bawah = top + tinggi;
  const latar = Math.max(tinggi, bawah);
  return { tinggi, top, latar: { tinggi: latar, top: bawah - latar } };
}

/** `polos` = tanpa gambar latar; warnanya dari `style`. */
const Foto = ({ w, h, outfit, ekspresi, dekat, zoom, polos = false, atas = 0.075, kaki = 0.965, style }) => {
  const bg = itemById.get(outfit.bg);
  const L = letakFigur({ h, atas, kaki, dekat, zoom });
  const tengah = { position: 'absolute', left: '50%', transform: 'translateX(-50%)', maxWidth: 'none' };
  return (
    <div data-foto style={{ position: 'relative', flexShrink: 0, width: w, height: h, overflow: 'hidden', background: '#efe2cf', ...style }}>
      {bg?.file && !polos && <img src={bg.wide ? wideSrc(bg.file) : fullSrc(bg.file)} alt="" style={{ ...tengah, top: L.latar.top, height: L.latar.tinggi, width: 'auto' }} />}
      {/* Sumbu badannya di 47% kanvas; tanpa latar, badannya yang ditengahkan. */}
      <div style={{ ...tengah, ...(polos && { transform: 'translateX(-47%)' }), top: L.top, height: L.tinggi, width: L.tinggi * CANVAS_ASPECT }}>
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
  <span data-atas style={{ position: 'absolute', borderRadius: 99, background: 'rgba(253,246,238,0.92)', color: '#7c2d34', padding: '6px 13px', lineHeight: 1.1, ...style }}>{children}</span>
);

/** Bintik-bintik di latar kartu imut. */
const BINTIK = { backgroundImage: 'radial-gradient(#fff 6px, transparent 6.6px), radial-gradient(#fff 6px, transparent 6.6px)', backgroundSize: '44px 44px', backgroundPosition: '0 0, 22px 22px' };
/** Tepi bergelombang: bulatan di sekeliling kotak w × h. */
const Renda = ({ w, h, r = 13 }) => {
  const nx = Math.round(w / (r * 1.6));
  const ny = Math.round(h / (r * 1.6));
  const titik = [
    ...Array.from({ length: nx + 1 }, (_, i) => [[(w * i) / nx, 0], [(w * i) / nx, h]]).flat(),
    ...Array.from({ length: ny + 1 }, (_, i) => [[0, (h * i) / ny], [w, (h * i) / ny]]).flat(),
  ];
  return (
    <svg width={w + 2 * r} height={h + 2 * r} viewBox={`${-r} ${-r} ${w + 2 * r} ${h + 2 * r}`} style={{ position: 'absolute', left: -r, top: -r }} aria-hidden="true">
      <g fill="#fffdf8">{titik.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={r} />)}<rect width={w} height={h} /></g>
    </svg>
  );
};
/** Hiasan tetap di bentuk imut; stiker pemain ditempel di atasnya. */
const Hiasan = ({ jenis, x, y, besar, putar = 0 }) => (
  <Stiker data-atas jenis={jenis} style={{ position: 'absolute', left: x - besar / 2, top: y - besar / 2, width: besar, height: besar, transform: `rotate(${putar}deg)` }} />
);
const WARNA_BOOTH = ['#ffe3a8', '#cfe9f7', '#d9cffa', '#cdebc6', '#ffd0c2', '#cfe9f7', '#d9cffa', '#ffe3a8', '#ffc9d8'];

const Papan = ({ template, ukuran = 'post', outfit, ekspresi, dekat, setLabel, about, name, tanggal, warna, kotak: isi = 3, muka }) => {
  const H = tinggiKartu(ukuran);
  const story = ukuran === 'story';
  const title = setLabel || 'Gaya pilihanku';
  const today = tanggal || dayFmt.format(new Date());
  const judul = (besar) => ({ fontFamily: SERIF, fontWeight: 900, fontSize: title.length > 22 ? besar - 6 : besar, lineHeight: 1.05, letterSpacing: '-0.02em' });
  const papan = { width: LEBAR, height: H, fontFamily: SANS, boxSizing: 'border-box', overflow: 'hidden' };
  const foto = { outfit, ekspresi, dekat };

  if (template === 'imut' || template === 'photobooth') {
    const imut = template === 'imut';
    const kotak = imut ? { x: 54, y: story ? 158 : 58, w: 432, h: story ? 580 : 456 } : { x: 34, y: story ? 104 : 34, w: 472, h: story ? 634 : 494 };
    const teks = kotak.y + kotak.h + 22;
    const tema = warnaKartu(warna);
    const kolom = isi === 9 ? 3 : 2;
    const sela = isi === 4 ? 12 : 9;
    const badan = { w: 288, h: kotak.h - 24 }; // isi 3: seluruh badan di kiri, muka di kanan
    const sel = { w: (kotak.w - 20 - sela * (kolom - 1)) / kolom, h: (kotak.h - 24 - sela * (kolom - 1)) / kolom };
    if (isi === 3) Object.assign(sel, { w: kotak.w - 20 - badan.w - sela, h: (badan.h - 2 * sela) / 3 });
    const letakSel = (i) => (isi === 3
      ? { left: 10 + badan.w + sela, top: 12 + i * (sel.h + sela) }
      : { left: 10 + (i % kolom) * (sel.w + sela), top: 12 + Math.floor(i / kolom) * (sel.h + sela) });
    const zoom = isi !== 4 ? (story ? 3.8 : 4.6) : story ? 3.1 : 3.9;
    return (
      <div style={{ ...papan, ...BINTIK, backgroundColor: tema.latar, position: 'relative', color: tema.tinta }}>
        {imut && [0, 1].map((k) => (
          <div key={k} style={{ position: 'absolute', left: k ? 374 : 74, top: kotak.y - 52, width: 92, height: 92, borderRadius: '50%', background: '#fffdf8' }}>
            <div style={{ position: 'absolute', inset: 20, borderRadius: '50%', background: tema.telinga }} />
          </div>
        ))}
        <div style={{ position: 'absolute', left: kotak.x, top: kotak.y, width: kotak.w, height: kotak.h }}>
          <Renda w={kotak.w} h={kotak.h} />
          {imut ? (
            <Foto {...foto} w={kotak.w - 20} h={kotak.h - 20} atas={0.09} style={{ position: 'absolute', left: 10, top: 10, borderRadius: 26 }} />
          ) : (
            <>
              {isi === 3 && <Foto outfit={outfit} ekspresi={ekspresi} w={badan.w} h={badan.h} atas={0.1} style={{ position: 'absolute', left: 10, top: 12, borderRadius: 20 }} />}
              {wajahBooth(ekspresi, muka, isi).map((e, i) => (
            <Foto key={i} outfit={outfit} ekspresi={e} dekat polos zoom={zoom} atas={story ? 0.16 : isi === 4 ? 0.18 : 0.22} w={sel.w} h={sel.h} style={{ position: 'absolute', ...letakSel(i), borderRadius: isi === 4 ? 20 : 16, background: WARNA_BOOTH[i] }} />
              ))}
            </>
          )}
        </div>
        {imut ? (
          <>
            <Hiasan jenis="pita" x={270} y={kotak.y + 2} besar={92} />
            <Hiasan jenis="hati" x={50} y={kotak.y + kotak.h - 26} besar={62} putar={-14} />
            <Hiasan jenis="bintang" x={490} y={kotak.y + kotak.h - 30} besar={64} putar={12} />
          </>
        ) : (
          <>
            {isi === 4 && <Hiasan jenis="hati" x={270} y={kotak.y + kotak.h / 2} besar={70} />}
            <Hiasan jenis="pita" x={42} y={kotak.y + 6} besar={64} putar={-18} />
            <Hiasan jenis="kilau" x={500} y={kotak.y + kotak.h - 6} besar={58} putar={8} />
          </>
        )}
        <div style={{ position: 'absolute', left: 34, right: 34, top: teks, textAlign: 'center', background: 'rgba(255,253,248,0.94)', borderRadius: 24, padding: '9px 16px 11px' }}>
          <div style={judul(29)}>{title}</div>
          {about && <div style={{ ...KALIMAT, fontSize: 13, marginTop: 4 }}>{about}</div>}
          <div style={{ marginTop: 6, fontSize: 12 }}>{name ? <>Didandani oleh <b>{name}</b> · </> : null}{today} · <b>{SITE}</b></div>
        </div>
      </div>
    );
  }

  if (template === 'polaroid') {
    const h = story ? 560 : 478;
    return (
      <div style={{ ...papan, background: '#e9dcc8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div data-miring={-1.5} style={{ width: 468, background: '#fffdf8', padding: '20px 20px 0', boxSizing: 'border-box', boxShadow: '0 18px 40px rgba(58,40,24,0.25)', transform: 'rotate(-1.5deg)' }}>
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
