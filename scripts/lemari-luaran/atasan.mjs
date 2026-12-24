#!/usr/bin/env node
/**
 * Atasan yang digambar Armeniaca sebagai vektor, dengan alat gambar luaran.mjs:
 *
 *   node scripts/lemari-luaran/atasan.mjs [folder]     (bawaan: assets/lemari)
 *   npm run build-lemari
 *
 * Hoodie Es Krim: tertutup di depan, tudungnya turun, badannya es krim
 * bertabur meses yang meleleh ke keliman dan manset wafel.
 *
 * Blus Rimpel: bahu terbuka, rimpel di dada, kerah renda dan pita. Digambar
 * ulang mengikuti model blus gratis buatan ビンの工房 (booth.pm/ja/items/6855453,
 * boleh diubah dan dipakai di luar VRoid); tekstur aslinya tidak dipakai.
 *
 * Kardigan Pita: rajutan berkepang, tepinya rib bergaris, kancing hati, dan
 * bordir bunga aprikot, di atas blus berkerah bulat dengan pita besar.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bunga, pita } from './hiasan.mjs';
import { AX, bidang, cat, garis, lengan, lewat, lipat, n, ubah } from './luaran.mjs';

const OUT = resolve(process.argv[2] || resolve(dirname(fileURLToPath(import.meta.url)), '../../assets/lemari'));
const WAFEL = '#ecc48d';
const MESES = ['#f0708f', '#fff6e6', '#f6c844', '#7fb6ea', '#a98be0'];
const HOODIE = { mint: '#aee3d2', pink: '#f8bccd', lavender: '#cfbff0', putih: '#fdf4e0' };

const cermin = (g) => `<g transform="translate(${AX} 0)">${g('a')}</g><g transform="translate(${AX} 0) scale(-1 1)">${g('b')}</g>`;
/** Meses: butir kecil yang arahnya acak tapi tetap (tanpa Math.random). */
const meses = (titik, warna) => titik.map(([u, y], i) => {
  const r = ((i * 67 + 20) % 180) * (Math.PI / 180);
  const [dx, dy] = [Math.cos(r) * 4, Math.sin(r) * 4];
  return `<path d="M${n(u - dx)} ${n(y - dy)}L${n(u + dx)} ${n(y + dy)}" stroke="${warna[i % warna.length]}" stroke-width="4" stroke-linecap="round"/>`;
}).join('');

const hoodie = (hex) => {
  const c = cat(hex);
  const w = { ...cat(WAFEL), garis: c.garis };
  const taburan = MESES.filter((m) => m !== '#fff6e6' || hex !== HOODIE.putih);
  const H = 738;
  const kanan = [[112, 383], [104, 440], [108, 500], [108, 560], [110, 622], [122, 684], [130, H - 5]];
  const kiri = [...kanan].reverse().map(([u, y]) => [-u, y]);
  const badan = `${lewat(kanan)}Q0 ${H + 10} ${kiri[0].join(' ')}${lewat(kiri, 'L')}Q-84 362 -48 356Q-34 392 0 420Q34 392 48 356Q84 362 112 383Z`; // leher bebas
  // Tepi lelehan di atas wafel: tetes membulat [tengah, setengah lebar, ujung], celahnya melengkung ke atas.
  const tetes = [[-122, 14, 690], [-86, 13, 704], [-52, 11, 684], [-16, 14, 714], [20, 11, 690], [56, 14, 706], [92, 12, 686], [126, 13, 700]];
  const tepi = tetes.map(([u, r, y], k) => {
    const lanjut = tetes[k + 1];
    const kanan2 = lanjut ? `Q${n((u + r + lanjut[0] - lanjut[1]) / 2)} 652 ${lanjut[0] - lanjut[1]} 670` : '';
    return `${k ? '' : `M${u - r} 670`}L${u - r} ${y - r}C${u - r} ${n(y + r * 0.35)} ${u + r} ${n(y + r * 0.35)} ${u + r} ${y - r}L${u + r} 670${kanan2}`;
  }).join('');
  const leleh = `${tepi}L160 670V${H + 20}H-160V670Z`;
  let kisi = '';
  for (let k = -400; k < 400; k += 15) kisi += `M${k} ${H + 20}l110 -110M${k} ${H + 20}l-110 -110`;
  const tabur = [];
  for (let j = 0; j < 9; j++) for (let i = -3; i <= 3; i++) tabur.push([i * 31 + (j % 2 ? 15 : 0) + ((i * 7 + j * 5) % 9), 452 + j * 25 + ((i * 11 + j * 3) % 10)]);
  const diBadan = tabur.filter(([u, y]) => Math.abs(u) < 84 && !(y > 578 && Math.abs(u) < 86) && !(Math.abs(u) < 32 && y < 505));
  const kantong = 'M-46 590H46Q64 612 76 648Q0 662 -76 648Q-64 612 -46 590Z';
  const tubuh = `<g transform="translate(${AX} 0)"><clipPath id="t"><path d="${badan}"/></clipPath><path d="${badan}" fill="${c.dasar}"/><g clip-path="url(#t)">
<path d="M130 400L92 430Q90 500 94 560Q92 640 108 ${H + 10}H190V400ZM-130 400L-92 430Q-90 500 -94 560Q-92 640 -108 ${H + 10}H-190V400Z" fill="${c.teduh}"/>
<path d="${[1, -1].map((s) => lipat(s * 103, 470, s * 80, 490, s * 56, 484, 8 * s) + lipat(s * 106, 520, s * 84, 552, s * 60, 566, 7 * s) + lipat(s * 108, 600, s * 96, 640, s * 82, 658, 6 * s)).join('')}" fill="${c.teduh}"/>
${meses(diBadan, taburan)}
<path d="${leleh}" fill="${c.dalam}" opacity=".55" transform="translate(0 5)"/><path d="${leleh}" fill="${w.dasar}" transform="translate(0 1)"/>
<clipPath id="w"><path d="${leleh}"/></clipPath><g clip-path="url(#w)"><path d="${kisi}" stroke="${ubah(WAFEL, -0.22)}" stroke-width="1.8" fill="none"/><path d="${tepi}" stroke="${ubah(WAFEL, -0.3)}" stroke-width="7" fill="none" opacity=".45"/></g>
<path d="${tepi}" fill="none" stroke="${c.garis}" stroke-width="1.4"/></g>
<path d="${badan}" fill="none" stroke="${c.garis}" stroke-width="1.7" stroke-linejoin="round"/>
${bidang(kantong, c.dasar, c, 1.4)}<path d="M-74 640Q0 654 74 640L76 648Q0 662 -76 648Z" fill="${c.teduh}"/>${garis('M-41 595Q-58 615 -69 645M41 595Q58 615 69 645', c, 0.9)}
<path d="M0 634C-15 623 -11 611 -5 612C-2 612.500 -.6 614.500 0 616C.6 614.500 2 612.500 5 612C11 611 15 623 0 634Z" fill="#f0708f"/></g>`;
  const l = { longgar: 17, manset: 28, rib: true, trim: WAFEL, lenganHias: () => meses([[122, 440], [138, 474], [116, 500], [146, 520], [126, 552], [150, 584], [134, 612], [168, 632], [150, 660], [188, 672], [172, 706], [205, 726], [190, 752]], taburan) };
  const tudung = (k) => `${bidang('M0 436Q44 428 82 416Q106 404 119 384Q112 368 88 356Q58 341 33 345Q34 386 0 412Z', c.dasar, c)}<path d="M35 351Q58 355 78 372Q56 398 3 421L2 413Q33 388 35 351Z" fill="${c.dalam}"/><path d="M98 366Q92 392 60 415Q88 408 110 388Q108 376 98 366Z" fill="${c.teduh}"/>${garis('M78 372Q56 398 1 422M96 364Q88 392 58 415', c, 1.1)}
<path d="M22 424Q27 456 ${k === 'a' ? '23 494' : '25 482'}" stroke="${c.garis}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M22 424Q27 456 ${k === 'a' ? '23 494' : '25 482'}" stroke="#fffaf0" stroke-width="3.2" fill="none" stroke-linecap="round"/><circle cx="${k === 'a' ? 23 : 25}" cy="${k === 'a' ? 498 : 486}" r="5" fill="#f0708f" stroke="${c.garis}" stroke-width="1.2"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="2480" height="3507" viewBox="0 0 1240 1753.5">
<!-- Dibuat oleh scripts/lemari-luaran/atasan.mjs; ubah di sana. -->
${tubuh}${cermin((k) => lengan(l, c, k))}${cermin(tudung)}
</svg>\n`;
};

/** [kain, pita] per warna. */
const BLUS = { pink: ['#f8c9dc', '#5a5560'], lavender: ['#d9cbf4', '#7a62ae'], 'biru-muda': ['#c9e2f7', '#5b7fb5'], putih: ['#fbf7f5', '#e07a98'] };
const blus = (hex, pita) => {
 const c=cat(hex), p=cat('#fbf8fa'), t=cat(pita); p.teduh='#ddd6e2';p.dalam='#bcb2c6';p.garis=c.garis;
 const kn=[[42,366],[52,392],[74,428],[100,462],[102,500],[101,560],[103,612],[110,664],[118,696],[122,724]], kr=[...kn].reverse().map(([u,y])=>[-u,y]);
 const badan=`${lewat(kn)}Q0 738 ${kr[0].join(' ')}${lewat(kr,'L')}Q0 392 42 366Z`;
 const lp=[1,-1].map(s=>lipat(s*98,520,s*76,540,s*50,536,7*s)+lipat(s*94,580,s*74,606,s*48,612,7*s)+lipat(s*104,716,s*76,680,s*70,632,7*s)+lipat(s*64,730,s*52,690,s*50,650,6*s)+lipat(s*26,732,s*22,700,s*25,668,5*s)).join('');
 const tubuh=`<g transform="translate(${AX} 0)"><clipPath id="t"><path d="${badan}"/></clipPath><path d="${badan}" fill="${c.dasar}"/><g clip-path="url(#t)"><path d="M130 440L90 470Q84 560 80 612Q84 680 96 740H190V440ZM-130 440L-90 470Q-84 560 -80 612Q-84 680 -96 740H-190V440Z" fill="${c.teduh}"/><path d="${lp}" fill="${c.teduh}"/><path d="M-6 440V740" stroke="${c.dalam}" stroke-width="1.2" opacity=".8"/><path d="M6 440V740" stroke="${c.garis}" stroke-width="1" opacity=".5"/></g><path d="${badan}" fill="none" stroke="${c.garis}" stroke-width="1.7" stroke-linejoin="round"/>${[520,562,604,646,688].map(y=>`<circle cx="0" cy="${y}" r="4" fill="${p.dasar}" stroke="${c.garis}" stroke-width="1"/>`).join('')}</g>`;
 // Rimpel: gelombang di bawah, kerut di atas.
 const rimpel=(atas,bawah,k,w,wg)=>{ // atas/bawah: titik sepasang
   let d=lewat(atas),v='',g='';const N=bawah.length;
   d+=`L${bawah[N-1].map(n).join(' ')}`;
   for(let i=N-1;i>0;i--){const [x1,y1]=bawah[i],[x2,y2]=bawah[i-1];const mx=(x1+x2)/2,my=(y1+y2)/2;const l=Math.hypot(x2-x1,y2-y1),nx=(y2-y1)/l,ny=-(x2-x1)/l;const s=k*((i%2)?1:.55);d+=`Q${n(mx-nx*-s)} ${n(my-ny*-s)} ${n(x2)} ${n(y2)}`;}
   d+='Z';
   for(let i=1;i<N-1;i++){const f=i/(N-1);const j=f*(atas.length-1),a=Math.floor(j),e=j-a;const A2=atas[a],B2=atas[Math.min(a+1,atas.length-1)];const x=A2[0]+(B2[0]-A2[0])*e,y=A2[1]+(B2[1]-A2[1])*e;const [bx,by]=bawah[i];
     v+=`M${n(x)} ${n(y)}L${n(bx-5)} ${n(by)}L${n(bx+3)} ${n(by+1)}Z`;g+=`M${n(x+(bx-x)*.35)} ${n(y+(by-y)*.35)}L${n(bx)} ${n(by)}`;}
   return `<path d="${d}" fill="${w.dasar}"/><path d="${v}" fill="${w.teduh}"/><path d="${g}" stroke="${wg.garis}" stroke-width=".9" opacity=".6"/><path d="${d}" fill="none" stroke="${wg.garis}" stroke-width="1.6" stroke-linejoin="round"/>`;};
 const bagi=(p,m)=>{const o=[];for(let i=0;i<=m;i++){const j=i/m*(p.length-1),a=Math.min(Math.floor(j),p.length-2),e=j-a;o.push([p[a][0]+(p[a+1][0]-p[a][0])*e,p[a][1]+(p[a+1][1]-p[a][1])*e]);}return o;};
 const at=[[-160,452],[-126,449],[-98,456],[-60,462],[0,466],[60,462],[98,456],[126,449],[160,452]].map(([u,y])=>[u,y-10]);
 const bw=bagi([[-176,496],[-140,506],[-104,502],[-60,510],[0,516],[60,510],[104,502],[140,506],[176,496]],18);
 const dada=`<g transform="translate(${AX} 0)">${rimpel(at,bw,9,c,c)}<path d="${lewat(at)}" fill="none" stroke="${p.dasar}" stroke-width="3.4"/><path d="${lewat(at.map(([u,y])=>[u,y-2.4]))}" fill="none" stroke="${c.garis}" stroke-width="1.1"/></g>`;
 const yoke=`<g transform="translate(${AX} 0)"><path d="M-42 362Q0 384 42 362L52 392L74 426Q40 440 0 442Q-40 440 -74 426L-52 392Z" fill="${p.dasar}" stroke="${c.garis}" stroke-width="1.5" stroke-linejoin="round"/><path d="${[-46,-30,-15,15,30,46].map(u=>`M${n(u*.8)} ${n(382-Math.abs(u)*.18)}L${n(u*1.15)} 436`).join('')}" stroke="${p.dalam}" stroke-width="1.1"/></g>`;
 const krh=`<g transform="translate(${AX} 0)">${rimpel([[-40,352],[-20,364],[0,368],[20,364],[40,352]],bagi([[-49,372],[-26,385],[0,390],[26,385],[49,372]],10),5,p,c)}</g>`;
 const pt=`<g transform="translate(${AX} 398)"><path d="M-3 5Q-14 26 -20 56L-10 51L-4 60Q2 32 3 8ZM3 5Q14 26 20 52L11 49L5 57Q-1 32 -3 8Z" fill="${t.dasar}" stroke="${t.garis}" stroke-width="1.4" stroke-linejoin="round"/><path d="M0 0Q-18 -17 -37 -13Q-41 1 -36 14Q-18 15 0 0ZM0 0Q18 -17 37 -13Q41 1 36 14Q18 15 0 0Z" fill="${t.dasar}" stroke="${t.garis}" stroke-width="1.4" stroke-linejoin="round"/><path d="M-4 0Q-18 -5 -27 -3Q-18 3 -4 0ZM4 0Q18 -5 27 -3Q18 3 4 0Z" fill="${t.dalam}"/><rect x="-7" y="-7.500" width="14" height="15" rx="4.500" fill="${t.terang}" stroke="${t.garis}" stroke-width="1.3"/></g>`;
 // Lengan mulai di bawah bahu: sembunyikan bagian di atas rimpel.
 const lg=(k)=>`<clipPath id="p${k}"><path d="M60 ${456}H300V900H60Z"/></clipPath><g clip-path="url(#p${k})">${lengan({longgar:21,manset:30,trim:'#fbf8fa',lenganHias:()=>`<path d="${lipat(214,790,206,740,196,716,7)}${lipat(182,776,170,740,160,716,6)}" fill="${c.dalam}" opacity=".7"/>`},c,k)}</g>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="2480" height="3507" viewBox="0 0 1240 1753.5">
<!-- Dibuat oleh scripts/lemari-luaran/atasan.mjs; ubah di sana. -->
${tubuh}${yoke}${cermin(lg)}${dada}${krh}${pt}
</svg>\n`;
};

/** warna: [rajutan, rib, pita]. */
const KARDIGAN = {
  pink: ['#f7b7c8', '#fff7ef', '#e5718e'], lavender: ['#cbbaf0', '#fffaf6', '#8d72cc'], 'biru-muda': ['#aed2f3', '#fffaf4', '#5f8fd0'],
  mint: ['#aee0ce', '#fffaf2', '#ef8da4'], kuning: ['#f9dc93', '#fffaf0', '#e8895f'], putih: ['#fdf3e4', '#f6c3cf', '#e5718e'],
};
const hati = (x, y, s, warna, tepi) => `<path transform="translate(${n(x)} ${n(y)}) scale(${s})" d="M0 9C-13 0 -10 -9 -4.500 -8.500C-2 -8.300 -.6 -6.500 0 -5C.6 -6.500 2 -8.300 4.500 -8.500C10 -9 13 0 0 9Z" fill="${warna}" stroke="${tepi}" stroke-width="${n(1.1 / s)}" stroke-linejoin="round"/>`;
/** Kepang rajut di sepanjang titik-titik p: dua helai yang saling silang, diapit dua garis. */
const kepang = (p, w, c) => {
  const t = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b] = [p[i], p[i + 1]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let k = 0; k < l; k += 4) t.push([a[0] + ((b[0] - a[0]) * k) / l, a[1] + ((b[1] - a[1]) * k) / l, (b[1] - a[1]) / l, -(b[0] - a[0]) / l]);
  }
  const helai = (f) => lewat(t.map(([x, y, nx, ny], i) => [x + nx * f(i), y + ny * f(i)]));
  const [satu, dua] = [helai((i) => Math.sin(i * 0.62) * w), helai((i) => -Math.sin(i * 0.62) * w)];
  const tali = (d) => `<path d="${d}" stroke="${c.dalam}" stroke-width="6.4" fill="none"/><path d="${d}" stroke="${c.terang}" stroke-width="4.2" fill="none"/>`;
  return `<path d="${helai(() => w + 6)}${helai(() => -w - 6)}" stroke="${c.dalam}" stroke-width="1.1" fill="none" opacity=".8"/>${tali(satu)}${tali(dua)}`;
};

const kardigan = ([hex, rib, simpul]) => {
  const c = cat(hex);
  const t = cat(rib);
  const blus = { ...cat('#fffdfb'), garis: c.garis };
  const H = 740;
  const kanan = [[112, 383], [104, 440], [108, 500], [107, 560], [108, 622], [120, 684], [130, H - 5]];
  const kiri = [...kanan].reverse().map(([u, y]) => [-u, y]);
  const leher = 'M-53 357Q-40 440 0 492Q40 440 53 357';
  const badan = `${lewat(kanan)}Q0 ${H + 10} ${kiri[0].join(' ')}${lewat(kiri, 'L')}Q-84 362 -53 357Q-40 440 0 492Q40 440 53 357Q84 362 112 383Z`;
  let alur = '';
  for (let u = -112; u <= 112; u += 8) if (Math.abs(u) > 13 && Math.abs(Math.abs(u) - 44) > 13) alur += `M${u} 340V${H - 24}`;
  let ribs = '';
  for (let u = -126; u <= 126; u += 6) ribs += `M${u} ${H - 24}V${H + 10}`;
  // Tepi leher dan jalur kancing: garis tebal yang ditumpuk (garis luar, rib, setrip).
  const jalur = `${leher}M0 486V${H + 8}`;
  const pinggir = `<path d="${jalur}" stroke="${c.garis}" stroke-width="21" fill="none"/><path d="${jalur}" stroke="${rib}" stroke-width="18" fill="none"/>`;
  const tubuh = `<g transform="translate(${AX} 0)"><path d="M-56 356L-34 350Q-22 380 0 386Q22 380 34 350L56 356L30 470L0 506L-30 470Z" fill="${blus.dasar}"/><path d="M-50 372Q-34 440 -4 484L-14 482Q-46 440 -56 372ZM50 372Q34 440 4 484L14 482Q46 440 56 372Z" fill="${blus.teduh}" opacity=".55"/>${garis('M0 400V488', c, 0.9)}${`<circle cx="5" cy="467" r="2.3" fill="${blus.dasar}" stroke="${c.garis}" stroke-width=".8"/>`}
<clipPath id="k"><path d="${badan}"/></clipPath><path d="${badan}" fill="${c.dasar}"/><g clip-path="url(#k)"><path d="${alur}" stroke="${c.teduh}" stroke-width="1.3" fill="none" opacity=".75"/>
${[1, -1].map((s) => kepang([[s * 44, 452], [s * 44, H - 24]], 6.5, c)).join('')}
<path d="M130 400L93 430Q91 500 95 560Q93 640 106 ${H + 10}H190V400ZM-130 400L-93 430Q-91 500 -95 560Q-93 640 -106 ${H + 10}H-190V400Z" fill="${c.dalam}" opacity=".5"/>
<path d="${[1, -1].map((s) => lipat(s * 103, 470, s * 82, 488, s * 62, 482, 7 * s) + lipat(s * 107, 600, s * 94, 636, s * 74, 650, 6 * s)).join('')}" fill="${c.dalam}" opacity=".45"/>
<path d="M-140 ${H - 28}Q0 ${H - 16} 140 ${H - 28}V${H + 20}H-140Z" fill="${rib}" stroke="${c.garis}" stroke-width="1.4"/><path d="${ribs}" stroke="${t.teduh}" stroke-width="1" fill="none"/><path d="M-140 ${H - 15}Q0 ${H - 3} 140 ${H - 15}" stroke="${hex}" stroke-width="4" fill="none"/>
<path d="${leher}" stroke="${c.dalam}" stroke-width="28" fill="none" opacity=".35"/>${pinggir}</g>
<path d="${badan}" fill="none" stroke="${c.garis}" stroke-width="1.7" stroke-linejoin="round"/>${garis('M0 492V726', c, 0.8)}
${[514, 560, 606, 652, 698].map((y) => hati(0, y, 0.68, simpul, c.garis)).join('')}
${bunga(75, 462, 1.2, 10, '#fffaf4')}${bunga(80, 482, 0.75, 40, '#fffaf4')}${bunga(67, 481, 0.6, 70, '#fffaf4')}</g>`;
  const l = { longgar: 18, manset: 30, rib: true, trim: rib, setrip: [0.5], warnaSetrip: hex, lenganHias: () => kepang([[128, 416], [133, 480], [141, 550], [150, 612], [166, 664], [186, 712], [202, 780]], 6, c) };
  const kerah = (k) => {
    const luar = 'M36 344Q52 348 64 361C70 386 50 411 25 413C12 413 5 406 2 397'; // rendanya hanya di tepi luar
    const d = 'M1 390C8 376 29 368 34 343Q52 348 64 361C70 386 50 411 25 413C9 414 2 402 1 390Z';
    return `<path d="${luar}" fill="none" stroke="${c.garis}" stroke-width="9" stroke-linejoin="round" stroke-dasharray=".1 7.2" stroke-linecap="round"/><path d="${luar}" fill="none" stroke="${blus.dasar}" stroke-width="6.8" stroke-dasharray=".1 7.2" stroke-linecap="round"/>${bidang(d, blus.dasar, c, 1.4)}<path d="M36 349Q34 372 8 390Q4 393 4 399Q3 384 12 378Q31 366 34 345Z" fill="${blus.teduh}" opacity="${k === 'a' ? 0.8 : 0.6}"/>${garis('M59 364C63 384 47 404 26 407C14 408 8 401 6 394', c, 0.7)}`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="2480" height="3507" viewBox="0 0 1240 1753.5">
<!-- Dibuat oleh scripts/lemari-luaran/atasan.mjs; ubah di sana. -->
${tubuh}${cermin((k) => lengan(l, c, k))}${cermin(kerah)}<g transform="translate(${AX} 0)">${pita(0, 404, 0.98, simpul, c.garis)}</g>
</svg>\n`;
};

mkdirSync(OUT, { recursive: true });
const ATASAN = { 'hoodie-es-krim': [HOODIE, hoodie], 'blus-rimpel': [BLUS, (w) => blus(...w)], 'kardigan-pita': [KARDIGAN, kardigan] };
for (const [id, [warna, buat]] of Object.entries(ATASAN)) Object.entries(warna).forEach(([w, isi], i) => writeFileSync(resolve(OUT, `top_${id}${i ? `-${w}` : ''}.svg`), buat(isi)));
console.log(`${Object.keys(ATASAN).length} atasan di ${OUT}`);
