/**
 * Stiker untuk "Simpan kartu". Digambar sendiri di kotak 100 × 100: `siluet`
 * jadi tepi putihnya, `isi` gambarnya. Letaknya pecahan (0..1) dari kartu,
 * jadi tetap di tempat yang sama di semua bentuk dan ukuran kartu.
 */
import { useRef, useState } from 'react';
import { BESAR_MAX, BESAR_MIN, GRUP_STIKER, JENIS_STIKER, LEBAR_STIKER, geserStiker, ubahStiker } from '../../lib/lemariStiker';

const T = '#3b2a2c';
const HATI = 'M50 84C18 62 12 44 16 32C22 16 42 16 50 32C58 16 78 16 84 32C88 44 82 62 50 84Z';
const BINTANG = 'M50 12L61 38L89 40L67 58L74 86L50 70L26 86L33 58L11 40L39 38Z';
const wajahKecil = (y = 54) => (
  <>
    <circle cx="38" cy={y} r="4" fill={T} /><circle cx="62" cy={y} r="4" fill={T} />
    <circle cx="36.8" cy={y - 1.6} r="1.4" fill="#fff" /><circle cx="60.8" cy={y - 1.6} r="1.4" fill="#fff" />
    <ellipse cx="30" cy={y + 9} rx="5" ry="3" fill="#f58f92" opacity=".7" /><ellipse cx="70" cy={y + 9} rx="5" ry="3" fill="#f58f92" opacity=".7" />
  </>
);
const garis = { fill: 'none', stroke: T, strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round' };
const tulisan = (teks, warna, besar) => (
  <text x="50" y="59" textAnchor="middle" fontFamily="'Fraunces Variable', Fraunces, Georgia, serif" fontWeight="900" fontSize={besar} fill={warna}>{teks}</text>
);

const TELINGA = 'M22 34A14 14 0 1 1 42 22Q50 20 58 22A14 14 0 1 1 78 34Q88 48 84 64Q78 86 50 86Q22 86 16 64Q12 48 22 34Z';
const PETAK = 'M10 32H90V68H10Z';
/** Stiker sederhana: `d` garis luar yang diisi `warna`, lalu `isi` di atasnya. */
const BENTUK = {
  beruang: {
    d: TELINGA, warna: '#c0926b',
    isi: <><circle cx="28" cy="24" r="6.5" fill="#f3d0b4" /><circle cx="72" cy="24" r="6.5" fill="#f3d0b4" /><ellipse cx="50" cy="66" rx="15" ry="11.5" fill="#f8e3cf" />{wajahKecil(50)}<ellipse cx="50" cy="61" rx="4.4" ry="3.2" fill={T} /><path d="M50 64V68M44 69Q50 74 56 69" {...garis} /></>,
  },
  panda: {
    d: TELINGA, warna: '#fffdf8',
    isi: (
      <>
        <path d="M22 34A14 14 0 1 1 42 22Q29 25 22 34ZM78 34A14 14 0 1 0 58 22Q71 25 78 34Z" fill={T} />
        <ellipse cx="35" cy="52" rx="9.5" ry="11.5" fill={T} transform="rotate(24 35 52)" /><ellipse cx="65" cy="52" rx="9.5" ry="11.5" fill={T} transform="rotate(-24 65 52)" />
        <circle cx="37" cy="51" r="4.2" fill="#fff" /><circle cx="63" cy="51" r="4.2" fill="#fff" /><circle cx="37.6" cy="51.6" r="2.4" fill={T} /><circle cx="62.4" cy="51.6" r="2.4" fill={T} />
        <ellipse cx="50" cy="63" rx="4" ry="2.8" fill={T} /><path d="M44 69Q50 74 56 69" {...garis} />
        <ellipse cx="25" cy="67" rx="5" ry="3" fill="#f58f92" opacity=".7" /><ellipse cx="75" cy="67" rx="5" ry="3" fill="#f58f92" opacity=".7" />
      </>
    ),
  },
  rubah: {
    d: 'M16 12L40 30Q50 27 60 30L84 12L88 48Q82 66 50 88Q18 66 12 48Z', warna: '#ee8b45',
    isi: (
      <>
        <path d="M12 48Q34 50 50 74Q66 50 88 48Q82 66 50 88Q18 66 12 48Z" fill="#fff6ea" />
        <path d="M16 12L28 21L15 27ZM84 12L72 21L85 27Z" fill="#5b3324" />
        <circle cx="35" cy="50" r="4" fill={T} /><circle cx="65" cy="50" r="4" fill={T} /><circle cx="33.8" cy="48.5" r="1.4" fill="#fff" /><circle cx="63.8" cy="48.5" r="1.4" fill="#fff" />
        <ellipse cx="50" cy="80" rx="5" ry="3.8" fill={T} /><ellipse cx="28" cy="58" rx="4.6" ry="2.8" fill="#f58f92" opacity=".8" /><ellipse cx="72" cy="58" rx="4.6" ry="2.8" fill="#f58f92" opacity=".8" />
      </>
    ),
  },
  lebah: {
    siluet: <path d="M24 38Q18 12 38 14Q50 18 50 36Q52 14 68 12Q86 14 74 38Q92 44 90 60Q86 82 52 82Q14 82 12 60Q12 44 24 38Z" />,
    isi: (
      <>
        <ellipse cx="38" cy="30" rx="13" ry="18" fill="#dff1fb" transform="rotate(-18 38 30)" /><ellipse cx="64" cy="29" rx="13" ry="18" fill="#dff1fb" transform="rotate(18 64 29)" />
        <ellipse cx="51" cy="60" rx="38" ry="22" fill="#f8cf4a" />
        <path d="M54 38Q62 60 54 82L65 80.5Q73 60 65 39.5ZM74 43Q82 60 74 77L82 72Q91 60 82 48Z" fill={T} />
        <circle cx="26" cy="56" r="3.6" fill={T} /><circle cx="42" cy="56" r="3.6" fill={T} /><path d="M30 63Q34 67 38 63" {...garis} /><ellipse cx="20" cy="63" rx="3.6" ry="2.4" fill="#f58f92" /><ellipse cx="47" cy="63" rx="3.6" ry="2.4" fill="#f58f92" />
      </>
    ),
  },
  onigiri: { d: 'M50 12Q60 12 66 22L88 66Q94 82 78 84H22Q6 82 12 66L34 22Q40 12 50 12Z', warna: '#fffdf6', isi: <><path d="M35 62H65V84H35Z" fill="#33483d" />{wajahKecil(46)}<path d="M46 52Q50 56 54 52" {...garis} /></> },
  boba: {
    d: 'M56 6H64L60 24H78Q82 24 81 30L74 84Q73 90 66 90H34Q27 90 26 84L19 30Q18 24 22 24H52Z', warna: '#e9c39c',
    isi: (
      <>
        <path d="M56 6H64L60 24H52Z" fill="#e8536f" /><path d="M19 30Q18 24 22 24H78Q82 24 81 30L80 36H20Z" fill="#fffaf0" />
        {[[36, 82], [48, 83], [60, 82], [42, 73], [55, 73], [66, 74]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4.8" fill="#4a2b22" />)}
        {wajahKecil(50)}<path d="M45 57Q50 62 55 57" {...garis} />
      </>
    ),
  },
  donat: {
    siluet: <circle cx="50" cy="50" r="38" />,
    isi: (
      <>
        <path d="M50 12A38 38 0 1 0 50 88A38 38 0 1 0 50 12ZM50 39A11 11 0 1 1 50 61A11 11 0 1 1 50 39Z" fill="#dba56a" fillRule="evenodd" />
        <path d="M50 16Q80 16 83 46Q86 62 74 66Q68 80 56 76Q46 86 36 76Q22 78 22 64Q12 56 18 42Q24 16 50 16ZM50 37A13 13 0 1 0 50 63A13 13 0 1 0 50 37Z" fill="#f7a3b9" fillRule="evenodd" />
        <path d="M32 32l5 -4M60 25l6 3M74 42l1 6M66 62l-5 4M40 70l-6 -2M25 50l1 -6" {...garis} stroke="#fff6c9" strokeWidth="4" /><path d="M46 24l5 2M30 58l3 5M72 56l4 -2" {...garis} stroke="#8fd0e8" strokeWidth="4" />
      </>
    ),
  },
  eskrim: {
    siluet: <path d="M50 8Q76 10 76 36Q84 44 74 50L50 94L26 50Q16 44 24 36Q24 10 50 8Z" />,
    isi: <><path d="M28 48H72L50 94Z" fill="#e3a45c" /><path d="M38 48L60 74M52 48L65 64M62 48L40 74M48 48L35 64" {...garis} stroke="#b97832" strokeWidth="1.8" /><path d="M50 8Q76 10 76 36Q84 44 74 50Q66 56 60 49Q54 58 46 50Q38 57 30 50Q16 48 24 36Q24 10 50 8Z" fill="#fbd0dc" />{wajahKecil(32)}<path d="M46 38Q50 42 54 38" {...garis} /></>,
  },
  lightstick: {
    siluet: <path d="M40 8H60Q66 8 66 14V56H34V14Q34 8 40 8ZM38 54H62V92H38Z" />,
    isi: <><path d="M40 8H60Q66 8 66 14V56H34V14Q34 8 40 8Z" fill="#ff9ab8" /><path d="M42 16V48" {...garis} stroke="#fff" strokeWidth="5" /><path d="M36 56H64V64H36Z" fill="#c9ced8" /><path d="M39 64H61V88Q61 92 57 92H43Q39 92 39 88Z" fill="#5b4a5c" /><circle cx="50" cy="74" r="3.6" fill="#ffcf4d" /><path d="M22 18l6 4M18 36h7M78 18l-6 4M82 36h-7" {...garis} stroke="#f6b93b" strokeWidth="4" /></>,
  },
  mik: {
    siluet: <path d="M50 8A21 21 0 0 1 71 29Q71 44 60 50L56 90H44L40 50Q29 44 29 29A21 21 0 0 1 50 8Z" />,
    isi: <><path d="M40 48H60L56 90H44Z" fill="#7c2d34" /><circle cx="50" cy="29" r="21" fill="#c9ced8" /><path d="M35 17Q50 30 65 17M30 29Q50 42 70 29M50 8V50" {...garis} stroke="#8b93a3" strokeWidth="1.8" /><path d="M36 46H64V53H36Z" fill="#ffcf4d" /><circle cx="50" cy="64" r="2.8" fill="#fff" /></>,
  },
  not: { d: 'M36 20L80 10V66A13 11 0 1 1 71 56V32L45 38V76A13 11 0 1 1 36 66Z', warna: '#8f7bd6', isi: <path d="M41 26L75 18" {...garis} stroke="#d8cffa" strokeWidth="3.4" /> },
  mahkota: { d: 'M12 28L32 46L50 16L68 46L88 28L80 78H20Z', warna: '#ffcf4d', isi: <><path d="M21 68H79L78 78H22Z" fill="#e9a92e" /><circle cx="50" cy="54" r="6" fill="#e8536f" /><circle cx="33" cy="58" r="4" fill="#8fd0e8" /><circle cx="67" cy="58" r="4" fill="#8fd0e8" /></> },
  pelangi: {
    siluet: <path d="M8 70A42 42 0 0 1 92 70Q92 82 78 82H64Q56 80 58 70A8 8 0 0 0 42 70Q44 80 36 82H22Q8 82 8 70Z" />,
    isi: <>{[['#ee6f78', 37], ['#ffb14d', 30], ['#ffe07a', 23], ['#8fcf86', 16], ['#86bdea', 10]].map(([w, k]) => <path key={k} d={`M${50 - k} 70A${k} ${k} 0 0 1 ${50 + k} 70`} fill="none" stroke={w} strokeWidth="7.4" />)}<g fill="#fff" stroke="#cfe3f3" strokeWidth="1.6"><path d="M12 82Q4 80 6 72Q10 64 18 67Q26 60 34 67Q44 68 42 77Q40 83 34 82ZM66 82Q58 80 60 72Q64 64 72 67Q80 60 88 67Q98 68 96 77Q94 83 88 82Z" /></g></>,
  },
  bulan: { d: 'M62 10Q34 22 38 52Q44 78 76 78Q60 94 38 86Q12 74 14 46Q20 14 62 10Z', warna: '#ffe07a', isi: <><path d="M20 50Q24 54 28 50M34 58Q38 62 42 58" {...garis} /><path d="M27 63Q30 67 34 66" {...garis} /><path d="M72 22L76 32L87 33L78 40L81 51L72 45L63 51L66 40L57 33L68 32Z" fill="#f6b93b" stroke="#fffdf8" strokeWidth="3" paintOrder="stroke" /></> },
  wkwk: { d: 'M50 14Q92 14 92 46Q92 76 54 78L34 92L36 76Q8 72 8 46Q8 14 50 14Z', warna: '#a8dbf2', isi: <g transform="translate(0 -6)">{tulisan('WKWK', '#23506b', 18.5)}</g> },
  oshi: { d: 'M50 90C14 66 4 46 10 30C18 10 42 12 50 28C58 12 82 10 90 30C96 46 86 66 50 90Z', warna: '#e8536f', isi: <g transform="translate(0 -6)">{tulisan('OSHIKU', '#fff', 16.5)}</g> },
  cantik: { d: PETAK, warna: '#d8cffa', isi: <><path d="M14 36H86V64H14Z" fill="none" stroke="#8f7bd6" strokeWidth="1.8" strokeDasharray="4 3" /><g transform="translate(0 -3)">{tulisan('CANTIK', '#5a439f', 14.5)}</g></> },
  yeay: { d: 'M6 40Q50 14 94 40L88 74Q50 50 12 74Z', warna: '#8fcf86', isi: <g transform="translate(0 -5)">{tulisan('YEAY!', '#245a2c', 20)}</g> },
};

const GAMBAR = {
  hati: { siluet: <path d={HATI} />, isi: <><path d={HATI} fill="#e8536f" /><path d="M26 34Q30 25 38 27" {...garis} stroke="#fff" strokeWidth="5" /></> },
  bintang: { siluet: <path d={BINTANG} />, isi: <><path d={BINTANG} fill="#ffcf4d" stroke="#ffcf4d" strokeWidth="5" strokeLinejoin="round" />{wajahKecil(50)}<path d="M45 57Q50 62 55 57" {...garis} /></> },
  pita: {
    siluet: <path d="M50 46Q28 18 14 30Q8 50 18 66Q32 70 46 56L34 86L50 74L66 86L54 56Q68 70 82 66Q92 50 86 30Q72 18 50 46Z" />,
    isi: (
      <>
        <path d="M46 52L34 86L50 74L66 86L54 52Z" fill="#e77b98" />
        <path d="M50 46Q28 18 14 30Q8 50 18 66Q32 70 50 52Q68 70 82 66Q92 50 86 30Q72 18 50 46Z" fill="#f7a3b9" />
        <path d="M44 47Q30 38 22 40M44 53Q32 56 26 60M56 47Q70 38 78 40M56 53Q68 56 74 60" {...garis} stroke="#d0607f" />
        <circle cx="50" cy="50" r="8.5" fill="#e77b98" />
      </>
    ),
  },
  kilau: {
    siluet: <path d="M42 14Q46 46 76 52Q46 58 42 90Q38 58 8 52Q38 46 42 14ZM78 8Q80 24 94 27Q80 30 78 46Q76 30 62 27Q76 24 78 8Z" />,
    isi: <path d="M42 14Q46 46 76 52Q46 58 42 90Q38 58 8 52Q38 46 42 14ZM78 8Q80 24 94 27Q80 30 78 46Q76 30 62 27Q76 24 78 8Z" fill="#f6b93b" />,
  },
  kucing: {
    siluet: <path d="M20 16L38 30Q50 27 62 30L80 16L84 50Q86 84 50 84Q14 84 16 50Z" />,
    isi: (
      <>
        <path d="M20 16L38 30Q50 27 62 30L80 16L84 50Q86 84 50 84Q14 84 16 50Z" fill="#fff0dc" />
        <path d="M20 16L38 30Q24 34 17 46ZM62 30L80 16L83 46Q76 34 62 30Z" fill="#f2a65a" />
        <path d="M24 24L33 31L23 37ZM76 24L67 31L77 37Z" fill="#f7b9c0" />
        {wajahKecil()}
        <path d="M47 61H53L50 64ZM50 64Q46 70 42 66M50 64Q54 70 58 66" {...garis} fill="#e8536f" />
        <path d="M22 60L10 57M22 66L11 68M78 60L90 57M78 66L89 68" {...garis} strokeWidth="1.8" />
      </>
    ),
  },
  kelinci: {
    siluet: <path d="M34 40Q22 6 33 5Q45 6 45 36H55Q55 6 67 5Q78 6 66 40Q84 48 82 66Q78 88 50 88Q22 88 18 66Q16 48 34 40Z" />,
    isi: (
      <>
        <path d="M34 40Q22 6 33 5Q45 6 45 36H55Q55 6 67 5Q78 6 66 40Q84 48 82 66Q78 88 50 88Q22 88 18 66Q16 48 34 40Z" fill="#fffaf5" />
        <path d="M37 34Q29 12 34 11Q40 12 41 34ZM63 34Q71 12 66 11Q60 12 59 34Z" fill="#f7b9c0" />
        {wajahKecil(60)}
        <path d="M50 66V70M50 70Q45 75 41 71M50 70Q55 75 59 71" {...garis} />
        <circle cx="50" cy="66" r="2.6" fill="#e8536f" />
      </>
    ),
  },
  kodok: {
    siluet: <path d="M18 40A15 15 0 0 1 45 26H55A15 15 0 0 1 82 40Q92 52 86 66Q78 84 50 84Q22 84 14 66Q8 52 18 40Z" />,
    isi: (
      <>
        <path d="M18 40A15 15 0 0 1 45 26H55A15 15 0 0 1 82 40Q92 52 86 66Q78 84 50 84Q22 84 14 66Q8 52 18 40Z" fill="#86c66c" />
        <circle cx="32" cy="33" r="9.5" fill="#fffdf6" /><circle cx="68" cy="33" r="9.5" fill="#fffdf6" />
        <circle cx="34" cy="34" r="5.4" fill={T} /><circle cx="66" cy="34" r="5.4" fill={T} /><circle cx="32" cy="32" r="1.8" fill="#fff" /><circle cx="64" cy="32" r="1.8" fill="#fff" />
        <path d="M28 58Q50 78 72 58" {...garis} stroke="#2f5f2c" strokeWidth="3" />
        <ellipse cx="22" cy="58" rx="5" ry="3.4" fill="#f58f92" opacity=".75" /><ellipse cx="78" cy="58" rx="5" ry="3.4" fill="#f58f92" opacity=".75" />
      </>
    ),
  },
  bebek: {
    siluet: <path d="M46 14Q50 4 58 8Q84 18 80 46Q92 62 80 78Q68 90 48 90Q24 90 20 74Q14 58 22 46Q18 20 46 14Z" />,
    isi: (
      <>
        <path d="M22 60Q10 66 14 80Q26 82 32 72ZM78 60Q90 66 86 80Q74 82 68 72Z" fill="#fbc93a" />
        <ellipse cx="50" cy="70" rx="30" ry="20" fill="#ffdb5c" /><circle cx="50" cy="40" r="28" fill="#ffdb5c" />
        <path d="M50 13Q46 5 40 8M50 13Q52 4 60 6" {...garis} stroke="#d99a1c" />
        {wajahKecil(38)}
        <path d="M38 47Q50 38 62 47Q50 58 38 47Z" fill="#f28a35" /><path d="M39 47Q50 50 61 47" {...garis} stroke="#a04e12" strokeWidth="1.6" />
      </>
    ),
  },
  telapak: {
    siluet: <path d="M50 46Q74 48 78 70Q78 88 60 84Q50 80 40 84Q22 88 22 70Q26 48 50 46ZM8 46A9 12 0 1 1 28 46A9 12 0 1 1 8 46ZM27 26A9 13 0 1 1 47 26A9 13 0 1 1 27 26ZM53 26A9 13 0 1 1 73 26A9 13 0 1 1 53 26ZM72 46A9 12 0 1 1 92 46A9 12 0 1 1 72 46Z" />,
    isi: <g fill="#e98aa0"><path d="M50 46Q74 48 78 70Q78 88 60 84Q50 80 40 84Q22 88 22 70Q26 48 50 46Z" /><ellipse cx="18" cy="46" rx="9" ry="12" /><ellipse cx="37" cy="26" rx="9" ry="13" /><ellipse cx="63" cy="26" rx="9" ry="13" /><ellipse cx="82" cy="46" rx="9" ry="12" /></g>,
  },
  stroberi: {
    siluet: <path d="M50 10L58 20Q84 20 84 40Q80 70 50 90Q20 70 16 40Q16 20 42 20Z" />,
    isi: (
      <>
        <path d="M50 24Q84 14 84 40Q80 70 50 90Q20 70 16 40Q16 14 50 24Z" fill="#ec4a5e" />
        <path d="M50 10L57 20L74 16L66 28L74 36L58 33L50 42L42 33L26 36L34 28L26 16L43 20Z" fill="#6bb35a" />
        <path d="M28 46v4M50 50v4M72 46v4M38 60v4M62 60v4M50 73v4" {...garis} stroke="#ffe3a8" strokeWidth="3" />
      </>
    ),
  },
  bunga: {
    siluet: <><circle cx="50" cy="26" r="17" /><circle cx="73" cy="43" r="17" /><circle cx="64" cy="70" r="17" /><circle cx="36" cy="70" r="17" /><circle cx="27" cy="43" r="17" /></>,
    isi: <><g fill="#ffc2b0"><circle cx="50" cy="26" r="17" /><circle cx="73" cy="43" r="17" /><circle cx="64" cy="70" r="17" /><circle cx="36" cy="70" r="17" /><circle cx="27" cy="43" r="17" /></g><circle cx="50" cy="51" r="12" fill="#ffd75e" /><circle cx="46" cy="50" r="1.8" fill={T} /><circle cx="54" cy="50" r="1.8" fill={T} /><path d="M47 55Q50 58 53 55" {...garis} strokeWidth="1.6" /></>,
  },
  awan: {
    siluet: <path d="M26 74Q8 72 10 56Q12 44 26 44Q30 24 50 24Q68 24 73 42Q90 42 91 57Q90 74 74 74Z" />,
    isi: <><path d="M26 74Q8 72 10 56Q12 44 26 44Q30 24 50 24Q68 24 73 42Q90 42 91 57Q90 74 74 74Z" fill="#bfe0f7" />{wajahKecil(52)}<path d="M45 60Q50 65 55 60" {...garis} /></>,
  },
  gemes: { siluet: <path d="M12 34Q12 24 22 24H78Q88 24 88 34V62Q88 72 78 72H42L28 86L30 72H22Q12 72 12 62Z" />, isi: <><path d="M12 34Q12 24 22 24H78Q88 24 88 34V62Q88 72 78 72H42L28 86L30 72H22Q12 72 12 62Z" fill="#f7a3b9" />{tulisan('GEMES!', '#7c2d34', 17.5)}</> },
  lucu: { siluet: <path d="M50 8L60 20L76 14L78 30L94 36L86 50L94 64L78 70L76 86L60 80L50 92L40 80L24 86L22 70L6 64L14 50L6 36L22 30L24 14L40 20Z" />, isi: <><path d="M50 8L60 20L76 14L78 30L94 36L86 50L94 64L78 70L76 86L60 80L50 92L40 80L24 86L22 70L6 64L14 50L6 36L22 30L24 14L40 20Z" fill="#ffcf4d" /><g transform="rotate(-8 50 50)">{tulisan('LUCU!', '#9c2b45', 21)}</g></> },
  ...Object.fromEntries(Object.entries(BENTUK).map(([id, b]) => [id, { siluet: b.siluet || <path d={b.d} />, isi: <>{b.d && <path d={b.d} fill={b.warna} />}{b.isi}</> }])),
};

export const Stiker = ({ jenis, ...sisa }) => {
  const g = GAMBAR[jenis];
  if (!g) return null;
  return (
    <svg viewBox="-6 -6 112 112" aria-hidden="true" {...sisa}>
      <g fill="#fffdf8" stroke="#fffdf8" strokeWidth="11" strokeLinejoin="round">{g.siluet}</g>
      {g.isi}
    </svg>
  );
};

const letak = (s) => ({ position: 'absolute', left: `${s.x * 100}%`, top: `${s.y * 100}%`, transform: `translate(-50%, -50%) rotate(${s.putar}deg)` });

/** Stiker yang ikut tercetak, di atas papan kartu selebar 540 px. */
export const LapisStiker = ({ stiker = [] }) => stiker.map((s) => (
  <div key={s.id} data-atas data-stiker={s.jenis} style={{ ...letak(s), width: LEBAR_STIKER * s.besar, height: LEBAR_STIKER * s.besar }}>
    <Stiker jenis={s.jenis} style={{ display: 'block', width: '100%', height: '100%' }} />
  </div>
));

/** Pegangan stiker di atas pratinjau: geser, atau pilih untuk mengubahnya. `skala` = pratinjau dibanding papan. */
export const PeganganStiker = ({ stiker, skala, pilih, onPilih, onUbah }) => {
  const geser = useRef(null);
  const kotak = useRef(null);
  return (
    <div ref={kotak} className="absolute inset-0">
      {stiker.map((s) => {
        const sisi = Math.max(34, LEBAR_STIKER * s.besar * skala);
        return (
          <button
            key={s.id}
            type="button"
            aria-label={`Stiker ${JENIS_STIKER.find((j) => j.id === s.jenis).label}`}
            aria-pressed={pilih === s.id}
            className={`cursor-grab touch-none rounded-lg outline-none active:cursor-grabbing ${pilih === s.id ? 'ring-2 ring-[color:var(--retro-burgundy)] ring-offset-1' : 'focus-visible:ring-2 focus-visible:ring-[color:var(--retro-burgundy)]'}`}
            style={{ ...letak(s), width: sisi, height: sisi }}
            onPointerDown={(e) => {
              onPilih(s.id);
              e.currentTarget.setPointerCapture?.(e.pointerId);
              geser.current = { id: s.id, px: e.clientX, py: e.clientY, x: s.x, y: s.y };
            }}
            onPointerMove={(e) => {
              const g = geser.current;
              const r = kotak.current?.getBoundingClientRect();
              if (!g || g.id !== s.id || !r?.width) return;
              onUbah(geserStiker(stiker, s.id, g.x + (e.clientX - g.px) / r.width, g.y + (e.clientY - g.py) / r.height));
            }}
            onPointerUp={() => { geser.current = null; }}
            onPointerCancel={() => { geser.current = null; }}
            onFocus={() => onPilih(s.id)}
            onKeyDown={(e) => {
              const [dx, dy] = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] }[e.key] || [];
              if (dx === undefined && e.key !== 'Delete' && e.key !== 'Backspace') return;
              e.preventDefault();
              onUbah(dx === undefined ? stiker.filter((x) => x.id !== s.id) : geserStiker(stiker, s.id, s.x + dx, s.y + dy));
            }}
          />
        );
      })}
    </div>
  );
};

const alat = 'flex h-9 w-9 items-center justify-center rounded-full border border-[color:var(--retro-brown-dark)]/15 bg-white/80 text-lg text-[color:var(--retro-text-primary)] active:scale-95 disabled:opacity-35';
/** Laci stiker dan alat untuk stiker yang dipilih. */
export const LaciStiker = ({ stiker, pilih, penuh, onTambah, onUbah }) => {
  const [grup, setGrup] = useState('hewan');
  const s = stiker.find((x) => x.id === pilih);
  const ubah = (b) => onUbah(ubahStiker(stiker, pilih, b));
  return (
    <div className="w-full">
      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[color:var(--retro-text-muted)]">Stiker</p>
      <div role="group" aria-label="Kelompok stiker" className="mt-1.5 flex flex-wrap gap-1">
        {GRUP_STIKER.map((k) => (
          <button key={k.id} type="button" aria-pressed={grup === k.id} onClick={() => setGrup(k.id)} className={`flex-shrink-0 rounded-full px-2 py-1.5 text-[11px] font-bold transition-colors ${grup === k.id ? 'bg-[color:var(--retro-burgundy)] text-white' : 'bg-white/80 text-[color:var(--retro-text-primary)]'}`}>
            {k.label}
          </button>
        ))}
      </div>
      <div key={grup} className="mt-1.5 flex gap-1 overflow-x-auto pb-1 [scrollbar-width:thin]">
        {JENIS_STIKER.filter((j) => j.grup === grup).map((j) => (
          <button key={j.id} type="button" disabled={penuh} onClick={() => onTambah(j.id)} aria-label={`Tempel stiker ${j.label}`} title={j.label} className="h-12 w-12 flex-shrink-0 rounded-xl bg-[#ecd9bd] p-0.5 transition-transform hover:-translate-y-0.5 active:scale-90 disabled:opacity-40">
            <Stiker jenis={j.id} className="h-full w-full" />
          </button>
        ))}
      </div>
      {stiker.length > 0 && (
        <div className="mt-1.5 flex items-center gap-1.5">
          <button type="button" className={alat} disabled={!s || s.besar <= BESAR_MIN} onClick={() => ubah({ besar: s.besar / 1.2 })} aria-label="Kecilkan stiker" title="Kecilkan"><i className="ri-zoom-out-line" aria-hidden="true" /></button>
          <button type="button" className={alat} disabled={!s || s.besar >= BESAR_MAX} onClick={() => ubah({ besar: s.besar * 1.2 })} aria-label="Besarkan stiker" title="Besarkan"><i className="ri-zoom-in-line" aria-hidden="true" /></button>
          <button type="button" className={alat} disabled={!s} onClick={() => ubah({ putar: s.putar + 15 })} aria-label="Putar stiker" title="Putar"><i className="ri-refresh-line" aria-hidden="true" /></button>
          <button type="button" className={alat} disabled={!s} onClick={() => onUbah(stiker.filter((x) => x.id !== pilih))} aria-label="Hapus stiker" title="Hapus"><i className="ri-delete-bin-line" aria-hidden="true" /></button>
          <button type="button" className="ml-auto rounded-full px-2 py-1.5 text-[11px] font-bold text-[color:var(--retro-burgundy)] hover:underline" onClick={() => onUbah([])}>Hapus semua</button>
        </div>
      )}
      <p className="mt-1 text-[11px] text-[color:var(--retro-text-muted)]">{penuh ? 'Kartunya sudah penuh stiker.' : stiker.length ? 'Geser stikernya di kartu.' : 'Ketuk untuk menempel di kartu.'}</p>
    </div>
  );
};
