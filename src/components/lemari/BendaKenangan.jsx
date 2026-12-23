/** Gambar sembilan benda Lemari Kenangan (data/lemariKenangan.js), kanvas 100 × 100, alasnya di y 94. */
const G = '#4a2a2c';
const garis = { stroke: G, strokeWidth: 2.4, strokeLinejoin: 'round', strokeLinecap: 'round' };
const tipis = { ...garis, strokeWidth: 1.5, fill: 'none' };

const GAMBAR = {
  'bola-tenis': (
    <>
      <circle cx="50" cy="62" r="31" fill="#d8e35a" {...garis} />
      <path d="M24 78Q50 92 77 77Q66 96 47 93Q32 91 24 78Z" fill="#b4c03e" />
      <path d="M27 42Q50 58 32 87M73 41Q51 58 69 87" fill="none" stroke="#fffdf0" strokeWidth="4.5" strokeLinecap="round" />
      <ellipse cx="42" cy="42" rx="8" ry="4" fill="#f4f8b0" transform="rotate(-24 42 42)" />
    </>
  ),
  handuk: (
    <>
      <path d="M30 50H84Q94 50 94 72T84 94H30Z" fill="#fffdfa" {...garis} />
      <path d="M58 50h9q8 22 0 44h-9q8-22 0-44ZM72 50h5q8 22 0 44h-5q8-22 0-44Z" fill="#e58aa0" />
      <ellipse cx="30" cy="72" rx="20" ry="22" fill="#fffdfa" {...garis} />
      <path d="M31 73q-2-4 2-5q6 0 5 7q-2 8-10 7q-9-2-8-12q2-11 13-11q11 2 11 14q-1 12-12 14" {...tipis} strokeWidth="2" />
      <path d="M50 88l6 6M84 58q3 6 3 14" {...tipis} opacity=".4" />
    </>
  ),
  'karcis-kereta': (
    <g transform="rotate(-9 50 64)">
      <path d="M10 42H90V56Q82 58 82 65T90 74V88H10V74Q18 72 18 65T10 56Z" fill="#f7e4bd" {...garis} />
      <path d="M10 42H90V50H10Z" fill="#4e7fae" />
      <path d="M36 58h28q5 0 5 5v11q0 4-4 4H35q-4 0-4-4V63q0-5 5-5Z" fill="#4e7fae" {...garis} strokeWidth="1.8" />
      <path d="M36 62h11v7H36ZM53 62h11v7H53Z" fill="#dff0fb" />
      <circle cx="38" cy="74" r="1.8" fill="#ffe08a" /><circle cx="62" cy="74" r="1.8" fill="#ffe08a" />
      <path d="M36 83h28" {...tipis} />
    </g>
  ),
  'botol-ramune': (
    <>
      <path d="M40 16H60V26L57 34Q56 40 62 46Q70 52 70 62V86Q70 94 62 94H38Q30 94 30 86V62Q30 52 38 46Q44 40 43 34L40 26Z" fill="#a9dcea" {...garis} />
      <path d="M31 64Q50 58 69 64V86Q69 93 62 93H38Q31 93 31 86Z" fill="#6fc0d8" />
      <path d="M38 9H62V18H38Z" fill="#e2607a" {...garis} />
      <circle cx="50" cy="38" r="5.500" fill="#eafaff" {...garis} strokeWidth="1.6" />
      <path d="M31 68H69V82H31Z" fill="#fffaf0" stroke={G} strokeWidth="1.6" />
      <path d="M37 75q4-5 8 0t8 0t8 0" fill="none" stroke="#e2607a" strokeWidth="2.400" strokeLinecap="round" />
      <path d="M36 54Q38 50 42 48" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
    </>
  ),
  'pita-center': (
    <>
      <path d="M40 56L28 94L40 88L48 95L52 60ZM60 56L72 94L60 88L52 95L48 60Z" fill="#c33e55" {...garis} />
      <path d="M50 10l8 6l10-1l4 9l9 5l-1 10l5 9l-7 7l-1 10l-10 2l-7 8l-10-3l-10 3l-7-8l-10-2l-1-10l-7-7l5-9l-1-10l9-5l4-9l10 1Z" fill="#e2607a" {...garis} />
      <circle cx="50" cy="39" r="17" fill="#fff6df" {...garis} strokeWidth="1.8" />
      <path d="M50 28l3.300 7l7.700.900l-5.700 5.200l1.500 7.600l-6.800-3.800l-6.800 3.800l1.500-7.600L39 35.900l7.700-.900Z" fill="#e3b040" stroke={G} strokeWidth="1.300" strokeLinejoin="round" />
    </>
  ),
  'tiket-surabaya': (
    <g transform="rotate(8 50 64)">
      <path d="M8 42H92V58Q84 60 84 66T92 74V90H8V74Q16 72 16 66T8 58Z" fill="#8d2b3a" {...garis} />
      <path d="M22 48H66V84H22Z" fill="#fbeedd" stroke={G} strokeWidth="1.500" />
      <path d="M72 45v42" stroke="#f3d9a0" strokeWidth="2" strokeDasharray="3 3.500" />
      <text x="44" y="69" textAnchor="middle" fontSize="19" fontWeight="900" fontFamily="Fraunces, serif" fill="#7c2d34">300</text>
      <path d="M28 76h32M31 53h26" stroke="#c98f52" strokeWidth="2" strokeLinecap="round" />
    </g>
  ),
  payung: (
    <>
      <path d="M50 40V82Q50 92 59 92Q67 92 67 84" fill="none" stroke={G} strokeWidth="6.500" strokeLinecap="round" />
      <path d="M50 40V82Q50 92 59 92Q67 92 67 84" fill="none" stroke="#c99a62" strokeWidth="3" strokeLinecap="round" />
      <path d="M6 54Q10 16 50 14Q90 16 94 54Q86 46 78 54Q71 46 64 54Q57 46 50 54Q43 46 36 54Q29 46 22 54Q14 46 6 54Z" fill="#4d74cf" {...garis} />
      <path d="M50 14Q32 28 36 54M50 14Q68 28 64 54M50 14Q22 24 22 54M50 14Q78 24 78 54" {...tipis} opacity=".7" />
      <path d="M20 32Q28 22 38 19" stroke="#a9c0f5" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M50 14V8" {...garis} />
    </>
  ),
  'gelang-kembar': (
    <>
      <ellipse cx="38" cy="70" rx="26" ry="19" fill="none" stroke={G} strokeWidth="10" />
      <ellipse cx="38" cy="70" rx="26" ry="19" fill="none" stroke="#5f8ae0" strokeWidth="6" />
      <ellipse cx="63" cy="66" rx="26" ry="19" fill="none" stroke={G} strokeWidth="10" />
      <ellipse cx="63" cy="66" rx="26" ry="19" fill="none" stroke="#f0a3b8" strokeWidth="6" />
      <path d="M60 81.500Q52 86 43 88" stroke="#5f8ae0" strokeWidth="6" fill="none" />
      <path d="M38 96q-8-6-5-10q3-3 5 1q2-4 5-1q3 4-5 10ZM76 92q-8-6-5-10q3-3 5 1q2-4 5-1q3 4-5 10Z" fill="#f3c969" stroke={G} strokeWidth="1.500" strokeLinejoin="round" />
    </>
  ),
  buket: (
    <>
      <path d="M24 46L46 94H56L78 46Z" fill="#fbe3cf" {...garis} />
      <path d="M40 50L49 92M62 50L52 92" {...tipis} opacity=".45" />
      {[[30, 38, '#f4a9b8'], [50, 26, '#fbd0a6'], [70, 38, '#f4a9b8'], [40, 48, '#fff1dd'], [60, 48, '#e2607a']].map(([x, y, w]) => (
        <g key={`${x}`}>
          {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={x} cy={y - 7.5} rx="6" ry="7.500" fill={w} stroke={G} strokeWidth="1.400" transform={`rotate(${a} ${x} ${y})`} />)}
          <circle cx={x} cy={y} r="4" fill="#e3b040" stroke={G} strokeWidth="1.200" />
        </g>
      ))}
      <path d="M38 76Q50 82 64 76L60 84Q50 88 42 84Z" fill="#c33e55" {...garis} strokeWidth="1.800" />
    </>
  ),
};

const BendaKenangan = ({ id, className = '' }) => (
  <svg viewBox="0 0 100 100" className={className} aria-hidden="true">{GAMBAR[id]}</svg>
);
export default BendaKenangan;
