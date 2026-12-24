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
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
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

mkdirSync(OUT, { recursive: true });
Object.entries(HOODIE).forEach(([id, hex], i) => writeFileSync(resolve(OUT, `top_hoodie-es-krim${i ? `-${id}` : ''}.svg`), hoodie(hex)));
Object.entries(BLUS).forEach(([id, w], i) => writeFileSync(resolve(OUT, `top_blus-rimpel${i ? `-${id}` : ''}.svg`), blus(...w)));
console.log(`${Object.keys(HOODIE).length + Object.keys(BLUS).length} berkas di ${OUT}`);
