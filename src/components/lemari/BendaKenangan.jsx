/** Gambar benda-benda Lemari Kenangan (data/lemariKenangan.js), kanvas 100 × 100, alasnya di y 94. */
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
      <circle cx="50" cy="38" r="5.5" fill="#eafaff" {...garis} strokeWidth="1.6" />
      <path d="M31 68H69V82H31Z" fill="#fffaf0" stroke={G} strokeWidth="1.6" />
      <path d="M37 75q4-5 8 0t8 0t8 0" fill="none" stroke="#e2607a" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M36 54Q38 50 42 48" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
    </>
  ),
  'pita-center': (
    <>
      <path d="M40 56L28 94L40 88L48 95L52 60ZM60 56L72 94L60 88L52 95L48 60Z" fill="#c33e55" {...garis} />
      <path d="M50 10l8 6l10-1l4 9l9 5l-1 10l5 9l-7 7l-1 10l-10 2l-7 8l-10-3l-10 3l-7-8l-10-2l-1-10l-7-7l5-9l-1-10l9-5l4-9l10 1Z" fill="#e2607a" {...garis} />
      <circle cx="50" cy="39" r="17" fill="#fff6df" {...garis} strokeWidth="1.8" />
      <path d="M50 28l3.3 7l7.7.9l-5.7 5.2l1.5 7.6l-6.8-3.8l-6.8 3.8l1.5-7.6L39 35.9l7.7-.900Z" fill="#e3b040" stroke={G} strokeWidth="1.3" strokeLinejoin="round" />
    </>
  ),
  'tiket-surabaya': (
    <g transform="rotate(8 50 64)">
      <path d="M8 42H92V58Q84 60 84 66T92 74V90H8V74Q16 72 16 66T8 58Z" fill="#8d2b3a" {...garis} />
      <path d="M22 48H66V84H22Z" fill="#fbeedd" stroke={G} strokeWidth="1.5" />
      <path d="M72 45v42" stroke="#f3d9a0" strokeWidth="2" strokeDasharray="3 3.5" />
      <text x="44" y="69" textAnchor="middle" fontSize="19" fontWeight="900" fontFamily="Fraunces, serif" fill="#7c2d34">300</text>
      <path d="M28 76h32M31 53h26" stroke="#c98f52" strokeWidth="2" strokeLinecap="round" />
    </g>
  ),
  payung: (
    <>
      <path d="M50 40V82Q50 92 59 92Q67 92 67 84" fill="none" stroke={G} strokeWidth="6.5" strokeLinecap="round" />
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
      <path d="M60 81.5Q52 86 43 88" stroke="#5f8ae0" strokeWidth="6" fill="none" />
      <path d="M38 96q-8-6-5-10q3-3 5 1q2-4 5-1q3 4-5 10ZM76 92q-8-6-5-10q3-3 5 1q2-4 5-1q3 4-5 10Z" fill="#f3c969" stroke={G} strokeWidth="1.5" strokeLinejoin="round" />
    </>
  ),
  buket: (
    <>
      <path d="M24 46L46 94H56L78 46Z" fill="#fbe3cf" {...garis} />
      <path d="M40 50L49 92M62 50L52 92" {...tipis} opacity=".45" />
      {[[30, 38, '#f4a9b8'], [50, 26, '#fbd0a6'], [70, 38, '#f4a9b8'], [40, 48, '#fff1dd'], [60, 48, '#e2607a']].map(([x, y, w]) => (
        <g key={`${x}`}>
          {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={x} cy={y - 7.5} rx="6" ry="7.5" fill={w} stroke={G} strokeWidth="1.4" transform={`rotate(${a} ${x} ${y})`} />)}
          <circle cx={x} cy={y} r="4" fill="#e3b040" stroke={G} strokeWidth="1.2" />
        </g>
      ))}
      <path d="M38 76Q50 82 64 76L60 84Q50 88 42 84Z" fill="#c33e55" {...garis} strokeWidth="1.8" />
    </>
  ),
  'mawar-natal': (
    <>
      <path d="M50 60Q46 80 50 94" fill="none" stroke="#4f8a4a" strokeWidth="5" strokeLinecap="round" />
      <path d="M49 82Q28 84 20 68Q40 62 49 78ZM51 86Q70 90 82 74Q64 66 51 80Z" fill="#6fae62" {...garis} strokeWidth="1.8" />
      {[0, 72, 144, 216, 288].map((a) => <path key={a} d="M50 38Q32 26 38 12Q44 4 50 8Q56 4 62 12Q68 26 50 38Z" fill="#fff4ee" {...garis} strokeWidth="1.8" transform={`rotate(${a} 50 38)`} />)}
      <circle cx="50" cy="38" r="8" fill="#e9c24d" {...garis} strokeWidth="1.6" />
      <path d="M46 36h.1M52 34h.1M54 40h.1M48 42h.1" stroke="#8a5a1e" strokeWidth="2.6" strokeLinecap="round" />
    </>
  ),
  lonceng: (
    <>
      <path d="M50 22Q28 24 28 52Q28 72 18 80H82Q72 72 72 52Q72 24 50 22Z" fill="#ecc04f" {...garis} />
      <path d="M36 74Q36 40 46 30" stroke="#fff0b8" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M18 80H82V86H18Z" fill="#c8952a" {...garis} strokeWidth="1.8" />
      <circle cx="50" cy="89" r="5.5" fill="#a8741c" {...garis} strokeWidth="1.8" />
      <path d="M50 22L26 8Q18 18 28 26ZM50 22L74 8Q82 18 72 26Z" fill="#c33e55" {...garis} strokeWidth="1.8" />
      <circle cx="50" cy="21" r="6" fill="#e2607a" {...garis} strokeWidth="1.8" />
    </>
  ),
  'bola-salju': (
    <>
      <circle cx="50" cy="46" r="34" fill="#cfe8f6" {...garis} />
      <path d="M20 58Q36 50 50 58T81 56A34 34 0 0 1 20 58Z" fill="#ffffff" />
      <path d="M50 24L62 44H56L66 60H34L44 44H38Z" fill="#4f8a5c" {...garis} strokeWidth="1.8" />
      <circle cx="50" cy="23" r="3" fill="#ecc04f" />
      {[[30, 34], [68, 30], [74, 46], [27, 50], [40, 20], [60, 16]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.2" fill="#fff" />)}
      <path d="M26 74H74L80 94H20Z" fill="#8d2b3a" {...garis} />
      <path d="M24 84h52" stroke="#e3b040" strokeWidth="2.4" />
      <path d="M26 34Q30 22 40 17" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    </>
  ),
  gembok: (
    <>
      <path d="M32 48V32Q32 14 50 14T68 32V48" fill="none" stroke={G} strokeWidth="12" />
      <path d="M32 48V32Q32 14 50 14T68 32V48" fill="none" stroke="#b9bfca" strokeWidth="7" />
      <path d="M50 94Q14 74 18 54Q22 40 38 42Q46 44 50 52Q54 44 62 42Q78 40 82 54Q86 74 50 94Z" fill="#c33e55" {...garis} />
      <circle cx="50" cy="62" r="5.5" fill="#3a1a1e" /><path d="M50 63L46 77H54Z" fill="#3a1a1e" />
      <path d="M26 56Q28 49 36 49" stroke="#f2a3b0" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    </>
  ),
  kunci: (
    <g transform="rotate(24 50 56)">
      <path d="M46 50H54V92H46ZM54 74H68V81H62V86H54Z" fill="#ecc04f" {...garis} />
      <path d="M50 54Q24 42 28 24Q32 12 43 16Q48 18 50 24Q52 18 57 16Q68 12 72 24Q76 42 50 54Z" fill="#ecc04f" {...garis} />
      <path d="M50 43Q36 35 38 27Q41 21 47 26L50 30L53 26Q59 21 62 27Q64 35 50 43Z" fill="#fff6df" {...garis} strokeWidth="1.8" />
    </g>
  ),
  'boneka-kelinci': (
    <>
      <path d="M36 40Q26 8 36 6Q46 6 46 38ZM64 40Q74 8 64 6Q54 6 54 38Z" fill="#fff3ea" {...garis} />
      <path d="M38 34Q33 14 37 13Q41 14 42 34ZM62 34Q67 14 63 13Q59 14 58 34Z" fill="#f4b3c0" />
      <path d="M32 74Q32 60 50 60T68 74Q70 94 50 94T32 74Z" fill="#fff3ea" {...garis} />
      <ellipse cx="50" cy="48" rx="24" ry="20" fill="#fff3ea" {...garis} />
      <circle cx="41" cy="47" r="2.8" fill={G} /><circle cx="59" cy="47" r="2.8" fill={G} />
      <path d="M50 52l-2.5-2.5h5ZM50 52v3q-3 4-6 1M50 55q3 4 6 1" fill="#e2607a" stroke={G} strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" />
      <ellipse cx="35" cy="54" rx="4" ry="2.5" fill="#f4b3c0" /><ellipse cx="65" cy="54" rx="4" ry="2.5" fill="#f4b3c0" />
      <path d="M50 68L38 62V75ZM50 68L62 62V75Z" fill="#c33e55" {...garis} strokeWidth="1.8" />
      <ellipse cx="38" cy="91" rx="9" ry="5" fill="#fff3ea" {...garis} strokeWidth="1.8" /><ellipse cx="62" cy="91" rx="9" ry="5" fill="#fff3ea" {...garis} strokeWidth="1.8" />
    </>
  ),
  'kartu-kenalan': (
    <g transform="rotate(-7 50 62)">
      <path d="M12 36H88V90H12Z" fill="#fffaf0" {...garis} />
      <path d="M12 36H88V48H12Z" fill="#7fc1d6" {...garis} strokeWidth="1.8" />
      <circle cx="31" cy="68" r="11" fill="#fbd0a6" {...garis} strokeWidth="1.8" />
      <path d="M27 66h.1M35 66h.1" stroke={G} strokeWidth="3" strokeLinecap="round" />
      <path d="M27 71q4 4 8 0" {...tipis} />
      <path d="M50 61h28M50 70h22M50 79h14" stroke="#c98f52" strokeWidth="3" strokeLinecap="round" />
      <path d="M78 84q-7-5-4.5-9q2.5-2.5 4.5 1q2-3.5 4.5-1q2.5 4-4.5 9Z" fill="#e2607a" stroke={G} strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M46 42h8" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  kue: (
    <>
      <path d="M10 88H90V94H10Z" fill="#dfe6ee" {...garis} strokeWidth="1.8" />
      <path d="M18 62H82V88H18Z" fill="#fbe3cf" {...garis} />
      <path d="M18 60H82V68Q77 77 72 68Q66 79 61 68Q55 77 50 68Q44 79 39 68Q33 77 28 68Q22 77 18 68Z" fill="#f4a9b8" {...garis} strokeWidth="1.8" />
      <path d="M32 42H68V60H32Z" fill="#fff6ea" {...garis} />
      <path d="M32 42H68V47Q62 54 56 47Q50 54 44 47Q38 54 32 47Z" fill="#e2607a" {...garis} strokeWidth="1.8" />
      {[40, 50, 60].map((x) => (
        <g key={x}>
          <path d={`M${x} 42V28`} stroke="#5f8ae0" strokeWidth="4" />
          <path d={`M${x} 27q-5-5 0-12q5 7 0 12Z`} fill="#ffc94d" stroke={G} strokeWidth="1.3" />
        </g>
      ))}
    </>
  ),
  'foto-berlima': (
    <g transform="rotate(6 50 60)">
      <path d="M10 26H90V94H10Z" fill="#fffdf8" {...garis} />
      <path d="M17 33H83V78H17Z" fill="#7a3f63" />
      {[[26, 62, '#f4a9b8'], [38, 58, '#7fc1d6'], [50, 53, '#ecc04f'], [62, 58, '#a9d39a'], [74, 62, '#c9b1ea']].map(([x, y, w]) => (
        <g key={x}>
          <path d={`M${x - 8} 78Q${x - 8} ${y + 8} ${x} ${y + 7}T${x + 8} 78Z`} fill={w} />
          <circle cx={x} cy={y} r="6" fill="#fbdcc4" />
          <path d={`M${x - 6.5} ${y + 1}Q${x - 7} ${y - 8} ${x} ${y - 7.5}T${x + 6.5} ${y + 1}Q${x} ${y - 5} ${x - 6.5} ${y + 1}Z`} fill="#5a3a30" />
        </g>
      ))}
      <path d="M36 86h28" stroke="#c33e55" strokeWidth="3" strokeLinecap="round" />
      <path d="M38 18H62V31H38Z" fill="#f7e4bd" opacity=".9" stroke={G} strokeWidth="1.2" />
    </g>
  ),
  piano: (
    <>
      <path d="M16 40Q16 16 44 14Q62 14 64 28Q66 38 84 40V66H16Z" fill="#a8405a" {...garis} />
      <path d="M24 38Q26 22 44 21Q56 21 58 32" stroke="#eda3b2" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M12 58H88V72H12Z" fill="#fffaf0" {...garis} />
      <path d="M22.9 58V72M33.7 58V72M44.6 58V72M55.4 58V72M66.3 58V72M77.1 58V72" stroke={G} strokeWidth="1.3" />
      <path d="M20 58h6v8h-6ZM31 58h6v8h-6ZM52.5 58h6v8h-6ZM63.3 58h6v8h-6ZM74 58h6v8h-6Z" fill="#2a1820" />
      <path d="M18 72H25L23 94H19ZM75 72H82L81 94H77ZM47 72H53V88H60V93H40V88H47Z" fill="#a8405a" {...garis} strokeWidth="1.8" />
    </>
  ),
  partitur: (
    <g transform="rotate(-6 50 58)">
      <path d="M18 18H72L84 30V94H18Z" fill="#fffaf0" {...garis} />
      <path d="M72 18V30H84Z" fill="#dfe6ee" {...garis} strokeWidth="1.8" />
      {[40, 66].map((y) => <path key={y} d={`M26 ${y}h50M26 ${y + 4}h50M26 ${y + 8}h50M26 ${y + 12}h50`} stroke="#b79c86" strokeWidth="1.2" />)}
      <path d="M36 50V36L50 33V47" fill="none" stroke={G} strokeWidth="2.2" />
      <ellipse cx="33" cy="50" rx="4" ry="3" fill={G} /><ellipse cx="47" cy="47" rx="4" ry="3" fill={G} />
      <path d="M66 52V38M40 78V64" stroke={G} strokeWidth="2.2" /><ellipse cx="63" cy="52" rx="4" ry="3" fill={G} /><ellipse cx="37" cy="78" rx="4" ry="3" fill={G} />
      <path d="M62 60q-9 13 0 18q9-5 0-18ZM52 74q-5 8 0 11q5-3 0-11Z" fill="#6fb4d8" stroke={G} strokeWidth="1.5" />
    </g>
  ),
  'lampu-bulan': (
    <>
      <path d="M62 10A34 34 0 1 0 80 62A28 28 0 0 1 62 10Z" fill="#ffe28a" {...garis} />
      <path d="M36 28Q26 42 32 58" stroke="#fff6cf" strokeWidth="4.5" fill="none" strokeLinecap="round" />
      <path d="M72 24l3 6.5l7 .800l-5.2 4.8l1.4 7l-6.2-3.5l-6.2 3.5l1.4-7l-5.2-4.8l7-.800Z" fill="#fff3c4" stroke={G} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M46 78H56V86H46Z" fill="#8a5a34" {...garis} strokeWidth="1.8" />
      <path d="M28 86H74V94H28Z" fill="#a9713f" {...garis} />
      <path d="M44 56h.1M58 60h.1" stroke={G} strokeWidth="3.4" strokeLinecap="round" /><path d="M48 63q4 3 7 .5" {...tipis} />
    </>
  ),
  'dua-cangkir': (
    <>
      <path d="M28 40q-5-7 0-13t0-13M70 46q-5-7 0-13t0-13" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" opacity=".75" />
      <path d="M12 48H46V74Q46 88 29 88T12 74Z" fill="#f4a9b8" {...garis} />
      <path d="M12 58H4Q2 74 14 74" fill="none" stroke={G} strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="29" cy="48" rx="17" ry="5" fill="#8a5a34" {...garis} strokeWidth="1.8" />
      <path d="M52 54H86V80Q86 94 69 94T52 80Z" fill="#7fa6e0" {...garis} />
      <path d="M86 64H94Q97 80 84 80" fill="none" stroke={G} strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="69" cy="54" rx="17" ry="5" fill="#8a5a34" {...garis} strokeWidth="1.8" />
      <path d="M29 78q-9-6-5.5-11q3-3 5.5 1q2.5-4 5.5-1q3.5 5-5.5 11Z" fill="#fff6ea" /><path d="M69 84q-9-6-5.5-11q3-3 5.5 1q2.5-4 5.5-1q3.5 5-5.5 11Z" fill="#fff6ea" />
    </>
  ),
  syal: (
    <>
      <path d="M62 50L78 90L62 94L50 58ZM38 50L22 90L38 94L52 58Z" fill="#e2607a" {...garis} />
      <path d="M29 73L45 77M26 81L42 85M71 73L55 77M74 81L58 85" stroke="#fff1dd" strokeWidth="4" />
      <path d="M22 90l2 5M30 92l1 4M70 92l-1 4M78 90l-2 5" stroke={G} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M14 40Q14 24 50 24T86 40Q86 58 50 58T14 40Z" fill="#e2607a" {...garis} />
      <path d="M27 38Q30 32 50 32T73 38Q70 45 50 45T27 38Z" fill="#8d2b3a" {...garis} strokeWidth="1.8" />
      <path d="M20 47l7-5M34 55l3-8M80 47l-7-5M66 55l-3-8" stroke="#fff1dd" strokeWidth="4" strokeLinecap="round" />
      <path d="M42 48H58V64H42Z" fill="#c33e55" {...garis} strokeWidth="1.8" />
    </>
  ),
  mahkota: (
    <>
      <path d="M14 82L8 38L30 56L50 22L70 56L92 38L86 82Z" fill="#ecc04f" {...garis} />
      <path d="M20 74L16 52L31 64" stroke="#fff0b8" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M13 80H87V93H13Z" fill="#c33e55" {...garis} />
      <circle cx="50" cy="20" r="6" fill="#f4a9b8" {...garis} strokeWidth="1.8" /><circle cx="8" cy="37" r="5" fill="#7fc1d6" {...garis} strokeWidth="1.8" /><circle cx="92" cy="37" r="5" fill="#7fc1d6" {...garis} strokeWidth="1.8" />
      <path d="M50 50q8 9 0 19q-8-10 0-19Z" fill="#e2607a" {...garis} strokeWidth="1.8" />
      <circle cx="28" cy="86.5" r="2.8" fill="#fff6df" /><circle cx="50" cy="86.5" r="2.8" fill="#fff6df" /><circle cx="72" cy="86.5" r="2.8" fill="#fff6df" />
    </>
  ),
  perahu: (
    <>
      <path d="M50 12V66" stroke={G} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M54 14Q80 34 80 58H54Z" fill="#fffaf0" {...garis} /><path d="M46 24Q26 40 24 58H46Z" fill="#f7c9d2" {...garis} />
      <path d="M12 64H88Q82 86 66 86H34Q18 86 12 64Z" fill="#a9713f" {...garis} />
      <path d="M18 72H82" stroke="#d9a468" strokeWidth="3" />
      <path d="M4 86q8-6 16 0t16 0t16 0t16 0t16 0t12 0V95H4Z" fill="#7fc1d6" stroke={G} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M14 91h12M42 91h14M70 91h12" stroke="#e4f6fb" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  kipas: (
    <>
      <path d="M50 90L10 54Q26 26 50 26T90 54Z" fill="#d8343c" {...garis} />
      <path d="M50 90L22 40M50 90L36 30M50 90V26M50 90L64 30M50 90L78 40" {...tipis} opacity=".6" />
      <path d="M12 52Q27 28 50 28T88 52" fill="none" stroke="#e8c268" strokeWidth="5" />
      <circle cx="50" cy="89" r="4" fill="#e8c268" {...garis} strokeWidth="1.8" />
    </>
  ),
  bantal: (
    <>
      <path d="M12 46Q50 36 88 46Q82 68 88 90Q50 98 12 90Q18 68 12 46Z" fill="#cfe0f7" {...garis} />
      <path d="M30 54l2 5 5 1-4 3 1 5-4-3-5 3 1-5-3-3 5-1ZM68 72l2 5 5 1-4 3 1 5-4-3-5 3 1-5-3-3 5-1Z" fill="#ffe08a" />
      <path d="M60 50a9 9 0 1 0 8 13a8 8 0 0 1-8-13Z" fill="#fffdf0" />
    </>
  ),
  'kotak-cat': (
    <>
      <path d="M8 58H92V90Q92 94 88 94H12Q8 94 8 90Z" fill="#fffaf0" {...garis} />
      {['#ef8d7d', '#f4c95d', '#8fc98a', '#7fb4e0', '#b79ae0'].map((w, i) => <circle key={w} cx={19 + i * 15.5} cy="76" r="6.2" fill={w} {...garis} strokeWidth="1.6" />)}
      <path d="M22 50L74 24" stroke="#b9793f" strokeWidth="6" strokeLinecap="round" />
      <path d="M72 20q12-9 18-6q0 8-12 14Z" fill="#ef8d9d" {...garis} strokeWidth="1.8" />
    </>
  ),
  'bunga-matahari': (
    <>
      <path d="M50 58Q53 78 50 94" fill="none" stroke="#5f9a4a" strokeWidth="6" strokeLinecap="round" />
      <path d="M51 82Q70 66 80 76Q70 90 51 84Z" fill="#7fbf63" {...garis} strokeWidth="1.8" />
      {[...Array(12)].map((_, i) => <ellipse key={i} cx="50" cy="16" rx="6.5" ry="12" fill="#ffd23f" {...garis} strokeWidth="1.6" transform={`rotate(${i * 30} 50 38)`} />)}
      <circle cx="50" cy="38" r="13" fill="#8a5a33" {...garis} />
      <path d="M44 33h.1M50 31h.1M56 33h.1M43 39h.1M50 38h.1M57 39h.1M46 45h.1M54 45h.1" stroke="#e0b070" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  'balon-seratus': (
    <>
      <path d="M30 56Q36 76 50 94M50 60V94M70 56Q64 76 50 94" {...tipis} />
      <ellipse cx="28" cy="38" rx="16" ry="20" fill="#f7a8b8" {...garis} />
      <ellipse cx="72" cy="38" rx="16" ry="20" fill="#a9d3f5" {...garis} />
      <ellipse cx="50" cy="34" rx="18" ry="23" fill="#ffe08a" {...garis} />
      <path d="M37 27l3-2v17M44 34a3.5 8 0 1 0 7 0a3.5 8 0 1 0-7 0M55 34a3.5 8 0 1 0 7 0a3.5 8 0 1 0-7 0" fill="none" stroke={G} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  'mawar-biru': (
    <>
      <path d="M50 54Q47 76 51 94" fill="none" stroke="#3f7a55" strokeWidth="5" strokeLinecap="round" />
      <path d="M49 78Q30 64 20 74Q30 88 49 81Z" fill="#5fa377" {...garis} strokeWidth="1.8" />
      <path d="M26 30Q24 58 50 60Q76 58 74 30Q62 34 50 22Q38 34 26 30Z" fill="#3f78b8" {...garis} />
      <path d="M34 26Q50 8 66 26Q64 42 50 44Q36 42 34 26Z" fill="#6aa5dc" {...garis} />
      <path d="M50 34q-8-1-7-8q6-7 13-1q2 5-4 5" {...tipis} strokeWidth="2" />
    </>
  ),
  sabuk: (
    <>
      <path d="M6 58H94V84H6Z" fill="#3a3840" {...garis} />
      <path d="M6 63H94M6 79H94" stroke="#7a7684" strokeWidth="1.5" strokeDasharray="4 3" />
      <rect x="34" y="51" width="32" height="40" rx="5" fill="none" stroke={G} strokeWidth="9" />
      <rect x="34" y="51" width="32" height="40" rx="5" fill="none" stroke="#c9ccd6" strokeWidth="5" />
      <path d="M36 71H68" stroke="#e6e8ee" strokeWidth="5" strokeLinecap="round" />
      <circle cx="78" cy="71" r="2.6" fill="#c9ccd6" /><circle cx="87" cy="71" r="2.6" fill="#c9ccd6" />
    </>
  ),
  'kaca-pembesar': (
    <>
      <path d="M62 66L84 90" stroke={G} strokeWidth="14" strokeLinecap="round" />
      <path d="M62 66L84 90" stroke="#e3b64e" strokeWidth="9" strokeLinecap="round" />
      <circle cx="42" cy="44" r="27" fill="#dff1fb" stroke={G} strokeWidth="10" />
      <circle cx="42" cy="44" r="27" fill="none" stroke="#e3b64e" strokeWidth="5.5" />
      <path d="M42 57Q26 47 32 38Q38 33 42 40Q46 33 52 38Q58 47 42 57Z" fill="#ef8d9d" {...garis} strokeWidth="1.6" />
    </>
  ),
  'lampu-sorot': (
    <>
      <path d="M40 40L2 14V72Z" fill="#fff3b0" opacity=".85" />
      <path d="M56 60L40 94M60 60L78 94M58 60V80" stroke={G} strokeWidth="4" strokeLinecap="round" />
      <path d="M40 26L72 30Q82 44 72 58L40 62Z" fill="#54505e" {...garis} />
      <ellipse cx="40" cy="44" rx="7" ry="18" fill="#ffe680" {...garis} />
      <path d="M76 36h8M78 44h8M76 52h8" {...tipis} strokeWidth="2.4" />
    </>
  ),
  'daun-gugur': (
    <>
      <ellipse cx="50" cy="91" rx="32" ry="4" fill={G} opacity=".14" />
      <g transform="rotate(24 50 56)">
        <path d="M50 14Q82 38 74 66Q66 82 50 82T26 66Q18 38 50 14Z" fill="#d9813f" {...garis} />
        <path d="M50 20V96M50 40L35 32M50 40L65 32M50 54L31 46M50 54L69 46M50 68L34 62M50 68L66 62" {...tipis} strokeWidth="2" />
      </g>
    </>
  ),
  'jam-stasiun': (
    <>
      <path d="M47 60H53V88H47Z" fill="#54505e" {...garis} strokeWidth="1.8" />
      <path d="M32 94Q34 86 50 86T68 94Z" fill="#54505e" {...garis} />
      <circle cx="50" cy="36" r="27" fill="#54505e" {...garis} />
      <circle cx="50" cy="36" r="21" fill="#fffaf0" {...garis} strokeWidth="1.6" />
      <path d="M50 18v4M50 50v4M32 36h4M64 36h4" {...tipis} strokeWidth="2.4" />
      <path d="M50 36V24M50 36L59 41" stroke={G} strokeWidth="3.2" strokeLinecap="round" />
    </>
  ),
};

const BendaKenangan = ({ id, className = '' }) => (
  <svg viewBox="0 0 100 100" className={className} aria-hidden="true">{GAMBAR[id]}</svg>
);
export default BendaKenangan;
