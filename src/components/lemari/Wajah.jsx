/**
 * Ekspresi Eli, digambar di atas base_body tanpa mengubah berkasnya.
 * Koordinat: kotak wajah 130 × 130 piksel kanvas web mulai (518, 200),
 * dibesarkan 12 kali. Tiap potongan menutup bagian aslinya dengan warna
 * kulit yang tepinya dilembutkan, lalu menggambar gantinya.
 */
import { useId } from 'react';
import { EKSPRESI } from '../../data/lemariWajah';

const KULIT = '#fbdcd3';
const DAHI = '#fde1d5';
const DAGU = '#fce0d5';
const RAMBUT = '#6b534f';
const TINTA = '#3b2226';

/** Penutup mata: kiri dan kanan dilihat dari layar. */
const TUTUP = {
  kiri: 'M44 462L70 424L176 362L232 316Q300 296 360 312Q450 340 520 440Q535 500 505 560Q450 636 330 640Q200 640 120 612Q66 560 44 490Z',
  kanan: 'M1005 440Q1070 340 1200 305Q1290 296 1352 318L1408 366L1488 436L1484 478Q1470 570 1410 612Q1310 640 1180 636Q1070 620 1025 550Z',
};
/** Helai rambut yang jatuh di depan mata kirinya. */
const Helai = () => (
  <>
    <path d="M268 262Q222 390 128 462Q60 505 0 528L0 470Q70 440 120 385Q170 320 196 262Z" fill={RAMBUT} />
    <path d="M268 262Q222 390 128 462Q60 505 0 528" fill="none" stroke={TINTA} strokeWidth="13" />
  </>
);
const SENYUM = {
  kiri: 'M52 590Q130 436 290 430Q440 434 524 582Q430 476 290 472Q150 480 78 606ZM100 520L50 520L88 548Z',
  kanan: 'M1006 582Q1090 434 1240 430Q1400 436 1480 590L1454 606Q1380 480 1240 472Q1100 476 1006 582ZM1432 520L1482 520L1444 548Z',
};

/** Kedua iris, untuk ditutup sebelum diganti bentuk lain. */
const IRIS = 'M182 362Q300 340 452 392Q474 500 404 622L240 612Q166 490 182 362ZM1080 384Q1200 338 1352 356Q1366 500 1292 606L1132 614Q1066 490 1080 384Z';
const HATI = 'M0 112Q-128 22 -112 -42Q-88 -104 -30 -84Q-6 -74 0 -44Q6 -74 30 -84Q88 -104 112 -42Q128 22 0 112Z';

const BINTANG = 'M0 -122L34 -44L118 -36L54 20L74 104L0 58L-74 104L-54 20L-118 -36L-34 -44Z';
const Iris = ({ x }) => (
  <g transform={`translate(${x} 492)`}>
    <ellipse rx="82" ry="104" fill="#8b6f6c" stroke={TINTA} strokeWidth="12" />
    <ellipse cy="22" rx="60" ry="70" fill="#b89a95" />
    <ellipse rx="36" ry="46" fill={TINTA} />
    <circle cx="26" cy="-44" r="24" fill="#fff" />
  </g>
);
const Tetes = ({ x, y, r }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <path d="M0 0Q40 62 36 92Q28 124 0 124Q-28 124 -36 92Q-40 62 0 0Z" fill="#cfeafa" stroke="#7fb4d6" strokeWidth="8" />
    <path d="M-14 84Q-12 104 6 106" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
  </g>
);

const MATA = {
  tutup: (f) => (
    <>
      <path d={TUTUP.kiri + TUTUP.kanan} fill={KULIT} filter={f} />
      <g fill={TINTA}>
        <path d="M40 498Q150 604 300 606Q430 598 528 508Q440 566 300 570Q160 566 62 476Z" />
        <path d="M1002 508Q1100 598 1230 606Q1380 604 1492 496L1470 474Q1370 566 1230 570Q1090 566 1002 508Z" />
        <path d="M96 556L70 596L118 578ZM176 594L160 636L204 604ZM1436 556L1462 596L1414 578ZM1356 594L1372 636L1328 604Z" />
      </g>
      <Helai />
    </>
  ),
  senyum: (f) => (
    <>
      <path d={TUTUP.kiri + TUTUP.kanan} fill={KULIT} filter={f} />
      <path d={SENYUM.kiri + SENYUM.kanan} fill={TINTA} />
      <Helai />
    </>
  ),
  kerling: (f) => (
    <>
      <path d={TUTUP.kanan} fill={KULIT} filter={f} />
      <path d={SENYUM.kanan} fill={TINTA} />
    </>
  ),
  /** Kelopak turun setengah: iris masih terlihat di bawahnya. */
  sayu: (f) => (
    <>
      <path d="M44 466L70 424L176 362L232 316Q300 290 360 304Q450 332 525 425L508 470Q420 436 300 434Q180 436 60 486Z" fill={KULIT} filter={f} />
      <path d="M1000 425Q1080 320 1210 292Q1290 288 1352 316L1408 366L1488 436L1486 462Q1360 432 1230 432Q1110 436 1018 470Z" fill={KULIT} filter={f} />
      <path d="M40 500Q150 432 300 426Q440 432 536 496L506 494Q420 462 300 460Q170 462 66 520Z" fill={TINTA} />
      <path d="M992 496Q1090 432 1230 424Q1390 428 1504 492L1470 512Q1370 462 1230 460Q1110 462 1022 494Z" fill={TINTA} />
      <path d="M150 366Q300 330 446 392M1080 392Q1220 330 1384 362" fill="none" stroke="#b98078" strokeWidth="8" strokeLinecap="round" />
      <Helai />
    </>
  ),
  basah: () => (
    <>
      {MATA.binar()}
      <path d="M205 586Q320 626 430 590Q400 630 322 634Q240 630 205 586ZM1096 584Q1210 620 1330 582Q1290 624 1212 628Q1130 624 1096 584Z" fill="#dff1fb" opacity=".95" />
      <Tetes x={128} y={622} r={0} /><Tetes x={1424} y={616} r={0} />
    </>
  ),
  hati: () => (
    <>
      <path d={IRIS} fill="#fdf1ea" />
      {[[322, 484], [1216, 478]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d={HATI} fill="#e8536f" stroke="#9c2b45" strokeWidth="9" strokeLinejoin="round" />
          <ellipse cx="-46" cy="-42" rx="24" ry="17" fill="#fff" transform="rotate(-32 -46 -42)" />
        </g>
      ))}
    </>
  ),
  spiral: () => (
    <>
      <path d={IRIS} fill="#fdf1ea" />
      {[322, 1216].map((x) => (
        <path key={x} transform={`translate(${x} 484)`} d="M4 4Q18 -18 -8 -26Q-42 -24 -38 12Q-28 52 18 48Q68 34 62 -20Q46 -78 -20 -76Q-90 -62 -88 14Q-72 98 14 100Q92 92 108 20" fill="none" stroke={TINTA} strokeWidth="16" strokeLinecap="round" />
      ))}
    </>
  ),
  /** Kedua iris melirik ke hidung. */
  juling: () => (
    <>
      <path d={IRIS} fill="#fdf1ea" />
      <Iris x={398} /><Iris x={1140} />
    </>
  ),
  /** Kedua iris melirik ke samping. */
  lirik: () => (
    <>
      <path d={IRIS} fill="#fdf1ea" />
      <Iris x={392} /><Iris x={1296} />
    </>
  ),
  /** Melirik dengan kelopak setengah turun. */
  curiga: (f) => <>{MATA.lirik()}{MATA.sayu(f)}</>,
  /** Dipejamkan rapat sampai jadi > <, dengan air mata tawa. */
  pejam: (f) => (
    <>
      <path d={TUTUP.kiri + TUTUP.kanan} fill={KULIT} filter={f} />
      <path d="M176 392Q330 440 450 490Q320 540 196 596M1364 392Q1210 440 1090 490Q1220 540 1344 596" fill="none" stroke={TINTA} strokeWidth="38" strokeLinecap="round" strokeLinejoin="round" />
      <Helai />
      <Tetes x={104} y={600} r={34} /><Tetes x={1440} y={594} r={-34} />
    </>
  ),
  /** Menangis lebay: dua aliran air mata. */
  banjir: (f) => (
    <>
      {MATA.tutup(f)}
      {[300, 1244].map((x) => (
        <g key={x} transform={`translate(${x} 596)`}>
          <path d="M-62 0Q0 22 62 0Q54 200 74 400Q82 470 40 462Q20 500 0 470Q-24 506 -42 462Q-84 470 -74 400Q-54 200 -62 0Z" fill="#c4e6f9" stroke="#7fb4d6" strokeWidth="9" strokeLinejoin="round" />
          <path d="M-26 50Q-20 200 -32 370M22 40Q18 130 26 230" fill="none" stroke="#fff" strokeWidth="13" strokeLinecap="round" />
        </g>
      ))}
    </>
  ),
  bintang: () => (
    <>
      {[[322, 486], [1216, 480]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d={BINTANG} fill="#ffc83d" stroke="#b5761a" strokeWidth="10" strokeLinejoin="round" />
          <circle cx="-26" cy="-34" r="16" fill="#fff" />
        </g>
      ))}
    </>
  ),
  /** Dua titik kosong. */
  titik: (f) => (
    <>
      <path d={TUTUP.kiri + TUTUP.kanan} fill={KULIT} filter={f} />
      <ellipse cx="330" cy="492" rx="40" ry="50" fill={TINTA} /><ellipse cx="1212" cy="488" rx="40" ry="50" fill={TINTA} />
      <Helai />
    </>
  ),
  /** Kilau tambahan di kedua iris. */
  binar: () => (
    <g fill="#fff">
      <circle cx="388" cy="444" r="40" />
      <circle cx="1284" cy="402" r="42" />
      <circle cx="262" cy="548" r="22" />
      <circle cx="1158" cy="546" r="22" />
      <path d="M330 520l9 22l22 9l-22 9l-9 22l-9-22l-22-9l22-9ZM1226 518l9 22l22 9l-22 9l-9 22l-9-22l-22-9l22-9Z" />
    </g>
  ),
};

/** Alis: yang tampak hanya bagian dalamnya; sisanya di balik rambut dan tidak disentuh. */
const TUTUP_ALIS_KANAN = 'M946 196Q960 90 1070 66L1236 52L1282 104Q1130 128 984 212Z';
const TUTUP_ALIS = `M418 66Q520 72 590 190Q580 226 540 216Q440 172 352 150L372 98Z${TUTUP_ALIS_KANAN}`;
const ALIS_NAIK_KANAN = 'M1264 74Q1130 44 1040 70Q986 90 962 132Q1016 104 1070 94Q1160 82 1280 102Z';
const ALIS = {
  sedih: (f) => (
    <>
      <path d={TUTUP_ALIS} fill={DAHI} filter={f} />
      <path d="M358 96Q440 92 500 72Q548 52 566 30Q568 66 520 100Q450 138 350 134Z" fill={TINTA} />
      <path d="M1276 90Q1170 92 1070 72Q1010 56 972 26Q972 66 1030 96Q1130 132 1286 116Z" fill={TINTA} />
    </>
  ),
  naik: (f) => (
    <>
      <path d={TUTUP_ALIS} fill={DAHI} filter={f} />
      <path d="M364 78Q450 58 510 74Q556 92 578 134Q530 106 480 98Q420 92 354 116Z" fill={TINTA} />
      <path d={ALIS_NAIK_KANAN} fill={TINTA} />
    </>
  ),
  tegas: (f) => (
    <>
      <path d={TUTUP_ALIS} fill={DAHI} filter={f} />
      <path d="M356 88Q480 106 596 208Q600 236 572 236Q470 164 346 136Z" fill={TINTA} />
      <path d="M1280 78Q1110 84 946 196Q938 224 964 226Q1090 152 1288 116Z" fill={TINTA} />
    </>
  ),
  /** Hanya alis kanan yang terangkat. */
  sebelah: (f) => (
    <>
      <path d={TUTUP_ALIS_KANAN} fill={DAHI} filter={f} />
      <path d={ALIS_NAIK_KANAN} fill={TINTA} transform="translate(0 -16)" />
    </>
  ),
};

const TUTUP_MULUT = 'M505 1160Q500 1105 560 1112Q780 1165 1000 1110Q1050 1108 1045 1160Q990 1330 780 1330Q570 1330 505 1160Z';
const garisMulut = { fill: 'none', stroke: TINTA, strokeWidth: 17, strokeLinecap: 'round', strokeLinejoin: 'round' };
const BIBIR = '#f7b1b1';
const MULUT = {
  tawa: (id) => (
    <>
      <clipPath id={`${id}m`}><path d="M580 1128Q780 1186 980 1128Q956 1300 780 1310Q604 1300 580 1128Z" /></clipPath>
      <g clipPath={`url(#${id}m)`}>
        <path d="M560 1100H1000V1330H560Z" fill="#a03c49" />
        <ellipse cx="780" cy="1312" rx="118" ry="66" fill="#f08f92" />
        <path d="M580 1110Q780 1190 980 1110V1146Q780 1216 580 1146Z" fill="#fffaf5" />
      </g>
      <path d="M560 1120Q572 1130 580 1128Q780 1186 980 1128Q990 1130 1000 1120M580 1128Q604 1300 780 1310Q956 1300 980 1128" {...garisMulut} strokeWidth="14" />
    </>
  ),
  murung: () => (
    <>
      <path d="M690 1226Q780 1206 870 1226Q850 1262 780 1264Q710 1262 690 1226Z" fill={BIBIR} opacity=".75" />
      <path d="M650 1208Q780 1160 910 1208" {...garisMulut} />
    </>
  ),
  kecil: () => (
    <>
      <path d="M716 1212Q780 1228 844 1212Q830 1250 780 1252Q730 1250 716 1212Z" fill={BIBIR} opacity=".8" />
      <path d="M676 1164Q716 1202 780 1186Q844 1202 884 1164" {...garisMulut} strokeWidth="15" />
    </>
  ),
  miring: () => (
    <>
      <path d="M680 1222Q790 1236 900 1196Q880 1254 790 1258Q710 1256 680 1222Z" fill={BIBIR} opacity=".8" />
      <path d="M600 1178Q780 1228 972 1112M944 1096Q984 1104 990 1140" {...garisMulut} />
    </>
  ),
  gemetar: () => (
    <>
      <path d="M676 1216Q780 1240 884 1216Q850 1256 780 1258Q710 1256 676 1216Z" fill={BIBIR} opacity=".8" />
      <path d="M596 1146Q640 1196 690 1178Q736 1202 780 1186Q824 1202 870 1178Q920 1196 964 1146" {...garisMulut} strokeWidth="15" />
    </>
  ),
  lidah: () => (
    <>
      <path d="M740 1186Q732 1296 812 1304Q892 1296 884 1180Z" fill="#f08f92" stroke={TINTA} strokeWidth="13" strokeLinejoin="round" />
      <path d="M812 1200V1256" stroke="#c9626c" strokeWidth="10" strokeLinecap="round" />
      <path d="M590 1128Q780 1232 976 1128M572 1138Q584 1122 602 1118M994 1138Q982 1122 964 1118" {...garisMulut} strokeWidth="15" />
    </>
  ),
  cemberut: () => (
    <>
      <path d="M700 1222Q780 1196 860 1222Q842 1262 780 1264Q718 1262 700 1222Z" fill={BIBIR} />
      <path d="M690 1212Q732 1166 780 1186Q828 1166 870 1212M736 1284Q780 1296 824 1284" {...garisMulut} strokeWidth="15" />
    </>
  ),
  datar: () => <path d="M690 1200Q780 1186 880 1172" {...garisMulut} />,
  gelombang: () => <path d="M610 1186Q640 1144 676 1180T746 1182T816 1182T886 1182T950 1176" {...garisMulut} strokeWidth="15" />,
  menguap: () => (
    <>
      <path d="M780 1112Q872 1116 868 1216Q858 1312 780 1314Q702 1312 692 1216Q688 1116 780 1112Z" fill="#a03c49" stroke={TINTA} strokeWidth="15" />
      <path d="M712 1266Q780 1218 848 1266Q826 1304 780 1306Q734 1304 712 1266Z" fill="#f08f92" />
    </>
  ),
  ngakak: (id) => (
    <>
      <clipPath id={`${id}n`}><path d="M540 1096Q780 1160 1020 1096Q1010 1380 780 1392Q550 1380 540 1096Z" /></clipPath>
      <g clipPath={`url(#${id}n)`}>
        <path d="M520 1080H1040V1400H520Z" fill="#a03c49" />
        <ellipse cx="780" cy="1390" rx="150" ry="92" fill="#f08f92" />
        <path d="M530 1080Q780 1164 1030 1080V1132Q780 1206 530 1132Z" fill="#fffaf5" />
      </g>
      <path d="M540 1096Q780 1160 1020 1096Q1010 1380 780 1392Q550 1380 540 1096Z" {...garisMulut} />
    </>
  ),
  mewek: () => (
    <>
      <path d="M612 1268Q606 1130 780 1124Q954 1130 948 1268Q908 1308 864 1276Q822 1304 780 1278Q738 1304 696 1276Q652 1308 612 1268Z" fill="#a03c49" stroke={TINTA} strokeWidth="16" strokeLinejoin="round" />
      <path d="M690 1262Q780 1196 870 1262Q822 1290 780 1266Q738 1290 690 1262Z" fill="#f08f92" />
    </>
  ),
  kuncup: () => (
    <>
      <path d="M734 1206Q742 1164 780 1182Q818 1164 826 1206Q816 1250 780 1250Q744 1250 734 1206Z" fill={BIBIR} stroke={TINTA} strokeWidth="13" strokeLinejoin="round" />
      <path d="M750 1210Q780 1200 810 1210" {...garisMulut} strokeWidth="10" />
    </>
  ),
  kucing: () => (
    <>
      <path d="M736 1206Q780 1290 824 1206Q794 1214 780 1180Q766 1214 736 1206Z" fill="#f08f92" stroke={TINTA} strokeWidth="13" strokeLinejoin="round" />
      <path d="M614 1130Q626 1214 700 1212Q768 1208 780 1150Q792 1208 860 1212Q934 1214 946 1130" {...garisMulut} />
    </>
  ),
  nyam: () => (
    <>
      <path d="M842 1192Q862 1282 922 1256Q972 1226 936 1146Z" fill="#f08f92" stroke={TINTA} strokeWidth="13" strokeLinejoin="round" />
      <path d="M590 1128Q780 1240 976 1122M572 1140Q584 1122 602 1118M994 1134Q982 1116 962 1112" {...garisMulut} strokeWidth="15" />
    </>
  ),
  segitiga: () => <path d="M780 1150Q800 1184 836 1226Q780 1240 724 1226Q760 1184 780 1150Z" fill="#a03c49" stroke={TINTA} strokeWidth="14" strokeLinejoin="round" />,
  bulat: () => (
    <>
      <path d="M780 1128Q862 1130 860 1210Q852 1290 780 1292Q708 1290 700 1210Q698 1130 780 1128Z" fill="#a03c49" stroke={TINTA} strokeWidth="15" />
      <path d="M716 1246Q780 1210 844 1246Q826 1284 780 1285Q734 1284 716 1246Z" fill="#f08f92" />
    </>
  ),
};

const PIPI = {
  hangat: () => <path d="M150 716L120 770M220 722L190 776M290 722L260 776M1270 722L1240 776M1340 722L1310 776M1410 716L1380 770" fill="none" stroke="#ef9a96" strokeWidth="11" strokeLinecap="round" opacity=".8" />,
  kumis: () => <path d="M330 850L90 806M330 906L76 920M340 962L110 1030M1230 850L1470 806M1230 906L1484 920M1220 962L1450 1030" fill="none" stroke={TINTA} strokeWidth="13" strokeLinecap="round" opacity=".85" />,
  /** Pipi ditiup: dua bulatan merah di dalam garis wajah. */
  gembung: (f) => (
    <>
      <ellipse cx="318" cy="900" rx="165" ry="150" fill="#f58f92" opacity=".62" filter={f} />
      <ellipse cx="1242" cy="900" rx="165" ry="150" fill="#f58f92" opacity=".62" filter={f} />
      <path d="M470 820Q528 930 454 1040M1090 820Q1032 930 1106 1040" fill="none" stroke={TINTA} strokeWidth="13" strokeLinecap="round" />
      <path d="M232 832Q258 796 304 794M1328 832Q1302 796 1256 794" fill="none" stroke="#fff" strokeWidth="20" strokeLinecap="round" />
    </>
  ),
  merona: (f) => (
    <>
      <ellipse cx="270" cy="750" rx="190" ry="92" fill="#f58f92" opacity=".5" filter={f} />
      <ellipse cx="1290" cy="750" rx="190" ry="92" fill="#f58f92" opacity=".5" filter={f} />
      <path d="M160 716L122 784M240 722L202 790M320 722L282 790M1240 722L1202 790M1320 722L1282 790M1400 716L1362 784" fill="none" stroke="#e8797f" strokeWidth="12" strokeLinecap="round" opacity=".85" />
    </>
  ),
};

/** Tanda kecil di samping kepala, bergaris tepi putih supaya terbaca di latar apa pun. */
const bertepi = { stroke: '#fffaf3', strokeWidth: 26, strokeLinejoin: 'round', strokeLinecap: 'round', paintOrder: 'stroke' };
const TANDA = {
  hati: () => (
    <g fill="#e8536f" {...bertepi}>
      <path d={HATI} transform="translate(1740 -330) rotate(14)" />
      <path d={HATI} transform="translate(-230 -260) rotate(-16) scale(.7)" />
    </g>
  ),
  tanya: () => (
    <g transform="translate(1700 -340) rotate(12)">
      {[['#fffaf3', 82], ['#7c2d34', 42]].map(([w, t]) => (
        <path key={w} d="M-62 -70Q-54 -140 14 -138Q84 -130 80 -66Q72 -18 10 6V50M10 118V120" fill="none" stroke={w} strokeWidth={t} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </g>
  ),
  keringat: () => (
    <g transform="translate(1690 -120) rotate(10)">
      <path d="M0 -130Q86 0 78 62Q62 126 0 126Q-62 126 -78 62Q-86 0 0 -130Z" fill="#a9d8f2" {...bertepi} />
      <path d="M-34 44Q-32 84 4 90" fill="none" stroke="#fff" strokeWidth="18" strokeLinecap="round" />
    </g>
  ),
  asap: () => (
    <g fill="#fffaf3" stroke="#b9837c" strokeWidth="11" strokeLinejoin="round">
      {['translate(2130 -60) scale(1.7)', 'translate(-570 -60) scale(-1.7 1.7)'].map((k) => (
        <path key={k} transform={k} d="M-70 70Q-130 60 -124 0Q-110 -60 -46 -50Q-10 -110 54 -74Q120 -70 110 -4Q116 64 46 68Q-10 110 -70 70Z" />
      ))}
    </g>
  ),
  onigiri: () => (
    <g transform="translate(2180 -330) rotate(10) scale(2)" strokeLinejoin="round">
      <path d="M0 -140Q40 -140 66 -96L146 44Q170 112 100 120H-100Q-170 112 -146 44L-66 -96Q-40 -140 0 -140Z" fill="#fffdf6" {...bertepi} />
      <path d="M0 -140Q40 -140 66 -96L146 44Q170 112 100 120H-100Q-170 112 -146 44L-66 -96Q-40 -140 0 -140Z" fill="#fffdf6" stroke={TINTA} strokeWidth="13" />
      <path d="M-62 26H62V120H-62Z" fill="#33483d" />
      <circle cx="-52" cy="-26" r="11" fill={TINTA} /><circle cx="52" cy="-26" r="11" fill={TINTA} />
      <path d="M-20 -14Q0 8 20 -14" fill="none" stroke={TINTA} strokeWidth="10" strokeLinecap="round" />
    </g>
  ),
  kilau: () => (
    <g fill="#f6b93b" {...bertepi}>
      <path d="M1740 -440Q1756 -310 1870 -290Q1756 -270 1740 -140Q1724 -270 1610 -290Q1724 -310 1740 -440Z" />
      <path d="M-220 -330Q-210 -240 -130 -226Q-210 -212 -220 -120Q-230 -212 -310 -226Q-230 -240 -220 -330Z" />
    </g>
  ),
  titik3: () => (
    <g transform="translate(2200 -360)">
      <path d="M-250 -130H250Q310 -130 310 -70V50Q310 110 250 110H-120L-270 210L-220 110H-250Q-310 110 -310 50V-70Q-310 -130 -250 -130Z" fill="#fffaf3" stroke={TINTA} strokeWidth="16" strokeLinejoin="round" />
      {[-140, 0, 140].map((x) => <circle key={x} cx={x} cy="-10" r="38" fill="#7c2d34" />)}
    </g>
  ),
  zzz: () => (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {[['#fffaf3', 66], ['#5f7fc4', 32]].map(([w, t]) => (
        <path key={w} d="M1500 -230h100l-100 110h100M1660 -480h150l-150 160h150" stroke={w} strokeWidth={t} />
      ))}
    </g>
  ),
};

const Lapis = ({ potong }) => {
  const id = useId().replace(/[^\w-]/g, '');
  const halus = `url(#${id}h)`;
  const luas = `url(#${id}l)`;
  return (
    <svg viewBox="0 0 1240 1753.5" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 h-full w-full">
      <defs>
        <filter id={`${id}h`} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="7" /></filter>
        <filter id={`${id}l`} x="-40%" y="-60%" width="180%" height="220%"><feGaussianBlur stdDeviation="42" /></filter>
      </defs>
      <g transform="translate(518 200) scale(0.083333)">
        {PIPI[potong.pipi]?.(luas)}
        {ALIS[potong.alis]?.(halus)}
        {MATA[potong.mata]?.(halus)}
        {potong.mulut && <path d={TUTUP_MULUT} fill={DAGU} filter={halus} />}
        {MULUT[potong.mulut]?.(id)}
        {TANDA[potong.tanda]?.()}
      </g>
    </svg>
  );
};

/** `diam` = tanpa kedip (kartu, cutscene, pratinjau). */
const Wajah = ({ ekspresi = 'senyum', diam = false }) => {
  const e = EKSPRESI.find((x) => x.id === ekspresi) || EKSPRESI[0];
  const bisaKedip = !diam && [undefined, 'sayu', 'binar', 'basah', 'lirik', 'curiga'].includes(e.mata);
  return (
    <>
      {(e.mata || e.mulut) && <Lapis potong={e} />}
      {bisaKedip && <div className="absolute inset-0 opacity-0 motion-safe:animate-[lm-kedip_5.6s_linear_infinite]"><Lapis potong={{ mata: 'tutup' }} /></div>}
    </>
  );
};

export default Wajah;
